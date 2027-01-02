// Plantarse: qué hace cada aldeano cuando un animal ataca a una persona (a él o a otro) o a un animal del pueblo.
//
// Nadie recibe la orden de pelear. Cada uno compara dos cosas:
//   · Ganas: cuánto le importa el atacado (él mismo, su hijo, su pareja, un amigo, uno que apenas conoce) y lo valiente que es.
//   · Miedo: lo fuerte que ve al animal comparado con él y con los que tiene al lado, lo que lleva en la mano, lo que aprendió
//     de esa clase de animal y lo herido que está.
// Si le ganan las ganas, se planta o va a ayudar; si no, escapa como siempre. Por eso uno solo y sin nada suele correr, y
// tres vecinos con hacha lo corren entre todos. El guardia, además, siente que cuidar al pueblo le toca a él: acude desde lejos
// y contra cualquiera que ataque. El animal también siente: con cada golpe le crece el miedo, y se va.
import { unfit } from '../world/motherhood.js?v=951';
import { careK } from './lived.js?v=951';
import { SPECIES } from '../data/species.js';
import { heart } from '../world/renown.js?v=951';
import { feat, forceOf } from '../world/mettle.js?v=951';
import { lifeStage } from '../entities/spawn.js';
import { armedOf } from '../world/armed.js';
import { attackOf } from '../world/military.js';
import { opinion } from '../world/social.js';
import { nameOf } from '../world/family.js';
import { burst, floatText } from '../core/fx.js';
import { mindOf, aName, perceives } from './mind.js';
import { blowNow, engage, jolt } from '../world/melee.js?v=951';
import { hurtF, bodyOf } from './fight.js';
import { fearFor, handled, idOf, at, aliveX, keyOf, byKey } from './temper.js';
import { driftE } from './inner.js';
import { count } from './ethology.js';
import { madOf } from '../world/mad.js';
import { GAME, hasSpear, pierced, spearDamage } from '../world/hunting.js';
import { grudge, liking, owedByFolk, paid, stake } from './kith.js';
import { staying } from '../world/safe-place.js?v=951';

const HELP = 11, FIRM = 0.35;                                                         // hasta dónde llega a ayudar
const spot = (w, e) => w.get(e, 'Position'), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Los que están atacando ahora a una persona o a un animal del pueblo, sean del tamaño que sean (se junta una vez para todos).
// x: quién ataca; v: a quién; p: dónde. Una especie nueva no necesita nada: alcanza con que ataque.
let L = { at: -1, w: null, list: [] };
const ours = (w, v) => typeof v === 'number' && w.has(v, 'Position') && (w.has(v, 'Person') || w.has(v, 'Livestock') || owedByFolk(v));   // (o el animal al que alguien le debe un favor: ai/kith.js)
export function attackers(w, tick) {
  if (L.w === w && tick >= L.at && tick - L.at < 5) return L.list;
  const list = [], add = (x, v) => { if (ours(w, v) && far(at(w, x), w.get(v, 'Position')) < 9) list.push({ x: keyOf(x), v }); };
  for (const o of w.query('Species', 'Brain', 'Position', 'Health')) {
    const b = w.get(o, 'Brain'); if (w.has(o, 'Person') || b.asleep || !aliveX(w, o) || (b.retreat && tick < b.retreat.until)) continue;
    if (madOf(b, tick)) { if (b.mad.foe != null) add(o, b.mad.foe); continue; }   // fuera de sí (world/frenzy.js)
    if (SPECIES[idOf(w, o)]?.mutant) { if (b.job?.foe != null && !b.job.pz) add(o, b.job.foe); continue; }   // un mutante que va contra alguien
    if (b.ire && (b.job?.type === 'Charge' && !b.job.bluff || tick - (b.gored ?? -1e9) < 90)) add(o, b.ire.foe);
    else if (b.job?.type === 'Hunt' && b.job.target != null && !w.has(b.job.target, 'Carcass')) add(o, b.job.target);
  }
  for (const o of w.query('Critter')) {
    const c = w.get(o, 'Critter'); if (!c || c.k === 'mosquito' || !aliveX(w, c) || (c.z ?? 0) > 1.6) continue;   // (a un mosquito nadie le hace frente: sale volando antes)
    if (madOf(c, tick)) { if (c.mad.foe != null) add(c, c.mad.foe); }
    else if (c.wrath?.st === 'charge') add(c, c.ire?.foe); else if (c.prey?.e != null && !w.has(c.prey.e, 'Carcass')) add(c, c.prey.e);
  }
  return (L = { at: tick, w, list }).list;
}
// Cuánto le importa el atacado.
export function careFor(w, e, v) {
  if (v === e) return 1;
  const owed = w.has(v, 'Person') ? 0 : stake(w, e, v)[0]; if (owed || !w.has(v, 'Person') && !w.has(v, 'Livestock')) return owed && 0.4 + 1.2 * owed;   // ese lo ayudó una vez: le importa casi como un amigo; si no, no es asunto suyo
  if (!w.has(v, 'Person')) return 0.55 + 0.2 * mindOf(w, e).social;      // una gallina o una cabra del pueblo: es comida de todos
  const f = w.get(e, 'Family'), g = w.get(v, 'Family');
  const kin = g?.mother === e || g?.father === e ? 1.35 * careK(w.get(e, 'Brain')) : f?.partner === v ? 1.15 : f?.mother === v || f?.father === v || (f?.mother != null && f.mother === g?.mother) ? 1 : 0;
  return Math.max(kin, 0.5 + 0.5 * opinion(w, e, v) + 0.25 * mindOf(w, e).social + (lifeStage(w, v) === 'young' ? 0.25 : 0));
}
const DUTY = 0.8, POST = 24;                                             // el guardia: lo que le pesa cuidar a los suyos, y hasta dónde acude
export function standScore(ctx, e, o) {
  const { w, tick, village } = ctx, foes = attackers(w, tick); if (!foes.length) return 0;   // nadie ataca a nadie: lo de casi siempre
  const b = w.get(e, 'Brain'), guard = w.has(e, 'Soldier'), hp = w.get(e, 'Health');
  if (b.asleep && !guard || b.inside && !guard || lifeStage(w, e) === 'young' || o.FleeFire > 0 || (w.get(e, 'Sick')?.severity ?? 0) > 0.3 || hp.hp < hp.max * 0.35) return 0;
  const p = spot(w, e), m = mindOf(w, e), now = b.job?.type === 'Stand', bare = armedOf(w, e) <= 0, c = village?.center, firm = staying(village, tick) ? FIRM * (0.4 + m.bold) : 0;   // decidieron quedarse y defenderse (world/safe-place.js)
  const near = pals(w, e, p), alone = !near.some(o => far(p, spot(w, o)) < 5), brave = 0.25 * heart(w, e, near.filter(o => far(p, spot(w, o)) < 9));   // «nos quedamos y nos defendemos» vale entre varios: uno solo no se planta por eso
  let best = 0, pick = null; const tender = w.has(e, 'Person') && unfit(w, e, tick);
  for (const { x, v } of foes) {
    const X = byKey(w, x); if (!aliveX(w, X) || (b.unreach?.x === x && tick < b.unreach.until)) continue;
    const q = at(w, X), d = far(p, q), mine = now && b.job.foe === x;
    if (guard && c ? d > POST || (Math.hypot(q.x - c[0], q.y - c[1]) > POST && d > HELP) : d > HELP) continue;   // el guardia acude desde la otra punta del pueblo
    if (v !== e && !mine && !guard && far(p, q) > 5 && !(typeof X === 'number' && perceives(w, e, X, d, q)) && tick >= (b.alertUntil ?? 0)) continue;   // ni lo vio ni oyó el grito
    if (tender && !mine && (d > 2.2 || (v !== e && w.get(v, 'Family')?.mother !== e))) continue;   // con el bebé en brazos no va a pelear por otros, y si todavía puede escapar con él, escapa
    const dread = fearFor(w, e, X, tick, 0), old = 0.7 * grudge(b, x, tick) * (m.bold - 0.35);   // el rencor anima solo contra el que puede: a un oso que ya lo lastimó no se le planta por eso
    const want = careFor(w, e, v) * (0.75 + 0.9 * m.bold) + (guard && v !== e ? DUTY : 0) + (alone ? 0 : firm) + brave - 1.1 * dread - (bare ? 0.35 : 0) + (mine ? 0.2 : 0) + old * (old > 0 ? Math.max(0, 1 - 2 * dread) : 1) - 0.6 * liking(b, x, tick) - d * 0.01;
    // (a ese ya lo conoce: el valiente que se la tiene jurada se le planta con más ganas, al miedoso le tiemblan las piernas)
    if (want > best) { best = want; pick = { foe: x, who: v }; }
  }
  if (best < 0.5) return 0;
  b.stand = pick; o.Flee = 0; o.Hide = 0;
  return 1.8 + 0.5 * Math.min(1, best);
}
// Los grandes de su pueblo que están despiertos y podrían pararse a su lado.
export const pals = (w, e, p, r = 26) => { const vid = w.get(e, 'Home')?.village ?? 0, out = [];
  for (const o of w.query('Person', 'Brain', 'Position')) if (o !== e && far(p, spot(w, o)) < r && (w.get(o, 'Home')?.village ?? 0) === vid && lifeStage(w, o) !== 'young' && !w.get(o, 'Brain').asleep && !w.get(o, 'Brain').inside && !w.has(o, 'Carcass')) out.push(o);
  return out; };
const HOLD = a => a >= 1 ? 'con el arma en la mano' : a > 0 ? 'con la herramienta en la mano' : 'a las piñas';
export const STAND_JOBS = {
  Stand: {
    label: 'Se planta',
    start(ctx, e, job) {
      const { w } = ctx, s = w.get(e, 'Brain').stand; if (!s) return;
      job.foe = s.foe; job.who = s.who; job.t = 0; job.next = 0; job.seen = ctx.tick; job.a = armedOf(w, e);
      if (s.who !== e && !w.has(s.who, 'Person') && stake(w, e, s.who)[1]) paid(w, e, s.who, ctx.tick);   // le devuelve el favor (ai/kith.js)
      count(ctx.grid, `${s.who === e ? 'sePlanta' : w.has(e, 'Soldier') ? 'guardia' : 'ayuda'}:${idOf(w, byKey(w, s.foe))}`);
    },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, X = job.foe != null ? byKey(w, job.foe) : null, mv = w.get(e, 'Mover'), p = spot(w, e), b = w.get(e, 'Brain');
      if (!aliveX(w, X)) return 'DONE';
      const q = at(w, X), d = far(p, q), hp = w.get(e, 'Health');
      const still = attackers(w, tick).find(z => z.x === job.foe); if (still) { job.seen = tick; job.who = still.v; }
      if (tick - job.seen > 40 || ++job.t > 900 || hp.hp < hp.max * 0.35) return 'DONE';   // ya se va: no lo persigue
      const kind = aName(idOf(w, X)), who = w.has(job.who, 'Person') ? nameOf(w, job.who) : w.has(job.who, 'Species') ? aName(idOf(w, job.who)) : 'los suyos';
      job.label = job.who === e ? `Le hace frente a ${kind}, ${HOLD(job.a)}` : `Defiende a ${who} de ${kind}, ${HOLD(job.a)}`;
      job.act = false;
      if (job.who === e && d > 2.5 && b.job.t < 60) { mv.path.length = 0; mv.run = false; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; return 'RUNNING'; }   // lo espera plantado
      const near = engage(ctx, e, X, job, { maxNodes: w.has(e, 'Soldier') ? 2000 : 700 });
      if (near === 'no') { b.unreach = { x: job.foe, until: tick + 120 }; return 'FAIL'; }   // está en el agua o arriba de un árbol
      job.act = near === 'there';
      if (blowNow(ctx, e, job, near === 'there', 24 + Math.floor(rng() * 10)) !== 'hit') return 'RUNNING';
      jolt(ctx, X, e);
      hit(w, grid, rng, tick, e, X, job);
      if (typeof X === 'number' && !aliveX(w, X) && GAME.has(idOf(w, X)) && !w.has(X, 'Livestock') && ctx.village) { (ctx.village.kills ??= []).push(X); if (b.quarry?.e === X) b.felled = X; }   // la presa que se le vino encima: queda para carnear
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false; b.stand = null; b.swing = null; },
  },
};
export function hit(w, grid, rng, tick, e, X, job) {
  // A uno chico (pato, gallina) lo espanta, no lo mata de un golpe.
  const id = idOf(w, X), max = typeof X === 'number' ? w.get(X, 'Health').max : bodyOf(X), q = at(w, X), sol = w.get(e, 'Soldier');
  // A la presa que venía persiguiendo y se le dio vuelta le clava la lanza de caza igual que cazando, no la espanta a golpes
  const prey = typeof X === 'number' && w.get(e, 'Brain').quarry?.e === X && hasSpear(w, e); if (prey) pierced(w, e, X, tick);
  const blow = (prey ? spearDamage(true, w.get(e, 'Spear').stone) * 0.6 : sol ? attackOf(sol) : 4 + 9 * Math.min(1.4, job.a)) * (0.7 + 0.6 * rng()) * (w.get(e, 'Genes')?.size ?? 1) * forceOf(w, e), dmg = max < 15 ? Math.min(blow, max * 0.3) : blow, dead = hurtF(w, X, dmg, sol ? 'soldados' : 'los aldeanos');
  if (dead) feat(w.get(e, 'Brain'), id, w.get(e, 'Health').max, max);
  if (sol) sol.xp += dead ? 10 : 1; if (sol && dead) sol.kills++;
  burst(q.x, q.y - 0.3, 'dust'); floatText(q.x, q.y - 0.9, '¡Zas!', '#ffb070'); count(grid, `golpea:${id}`);
  if (!dead && !handled(w, grid, rng, X, e, dmg / max, tick)) return;    // aguanta y sigue
  count(grid, `${dead ? 'loMatan' : 'loCorren'}:${id}`);
  driftE(w, e, 'bold', 0.02, `${dead ? 'venció' : 'corrió'} a ${aName(id)}`, tick);
}
// A cuál de los que atacan se le puede tirar con el arco: a cualquiera que esté en la tierra (ai/jobs/bow-jobs.js).
export const shootable = (w, tick) => attackers(w, tick).filter(a => (w.has(a.v, 'Person') || w.has(a.v, 'Livestock')) && (typeof byKey(w, a.x) === 'number' || ['dragon', 'camazotz'].includes(w.get(a.x, 'Critter')?.k))).map(a => a.x);   // (y al dragón, mientras tenga a su presa cerca del suelo)
export function arrowed(w, grid, rng, e, x, dmg, tick) {
  const c = w.get(x, 'Critter'); if (c) return !hurtF(w, c, dmg, 'cazado') && handled(w, grid, rng, c, e, dmg / bodyOf(c), tick);
  return handled(w, grid, rng, x, e, dmg / w.get(x, 'Health').max, tick);
}
export function standThought(w, e) {
  const j = w.get(e, 'Brain')?.job, X = j?.foe != null ? byKey(w, j.foe) : null; if (j?.type !== 'Stand' || !aliveX(w, X)) return null;
  const it = aName(idOf(w, X)).replace(/^una? /, '');
  return j.who === e ? `¡Atrás, ${it}! ¡No me voy a dejar!` : w.has(j.who, 'Person') ? `¡Aguantá, ${nameOf(w, j.who)}! ¡Ya voy!` : w.has(j.who, 'Livestock') ? `¡Fuera, ${it}! ¡Ese animal es del pueblo!` : `¡Fuera, ${it}! Ese animal me ayudó una vez: ahora me toca a mí.`;
}
