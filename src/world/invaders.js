// Los de otro reino que vienen a atacar la aldea, y quiénes les hacen frente.
//
// Quién cuenta como atacante (invaders):
//   · En guerra: cualquiera del reino enemigo que se mete en el pueblo, salvo el que se rindió o el que ya no puede ni pelear.
//   · Sin guerra: solo el que le pegó a alguien de acá (struckBy). El que pasa, trae una caravana o viene de visita no es un peligro para nadie.
// Quién los enfrenta:
//   · El guardia siente que le toca (guardScore): deja la siesta, el entrenamiento y hasta un resfrío. Solo se queda si está muy lastimado, muy
//     enfermo o rendido de sueño. El que se había rendido en otra pelea, si ya se repuso un poco y vienen a su casa, vuelve a agarrar el arma.
//   · Los demás adultos lo piensa cada uno (repelScore): cuánto quiere al que están lastimando y lo valiente que es, contra lo fuerte que ve al otro
//     y cuántos lo acompañan. Uno solo y sin nada casi nunca va; tres vecinos con hacha detrás de un guardia, sí. El resto se encierra.
//   · El primero que los ve pega el grito (alarm), y lo oyen los que están cerca.
import { believes } from './tidings.js?v=953';
import { hitBy } from './life.js?v=953';
import { dread, hates, heart } from './renown.js?v=953';
import { HOUR } from '../core/calendar.js?v=953';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText, burst } from '../core/fx.js';
import { blowNow, engage, jolt } from './melee.js?v=953';
import { mindOf } from '../ai/mind.js';
import { fearFor } from '../ai/temper.js';
import { armedOf } from './armed.js';
import { attackOf, giveUp, yielded, hostilesNear } from './military.js';
import { nameOf } from './family.js';
import { factionOf } from './kingdoms.js';
import { opinion } from './social.js';
import { spotted } from './watch.js?v=953';

const FRESH = 150, CORE = 18;                 // cuánto dura un golpe en la memoria, y hasta dónde llega el pueblo sin mirar la frontera
const at = (w, e) => w.get(e, 'Position'), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
const realmOf = (grid, id) => grid?.terrRealm?.[id] ?? id;
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const log = (v, tick, text) => { if (!v) return; (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
export const warWith = (village, vid) => vid !== (village?.id ?? 0) && village?.relations?.[vid]?.state === 'war';

// ¿Es adentro del pueblo? Su propia tierra, y lo que está cerca del centro si no es de otro reino. pad: cuánto más afuera todavía cuenta.
export function inTown(grid, village, p, pad = 0) {
  if (!village?.center) return false;
  const [cx, cy] = village.center, me = village.id ?? 0, x = Math.floor(p.x), y = Math.floor(p.y), T = grid?.terr;
  if (T && grid.inside(x, y)) {
    const t = T[y * grid.w + x]; if (t === me) return true;
    if (t >= 0 && realmOf(grid, t) !== realmOf(grid, me)) return false;
    for (let a = 0; pad && a < 8; a++) {                                  // a unos pasos de su tierra
      const i = x + Math.round(Math.cos(a * Math.PI / 4) * pad), j = y + Math.round(Math.sin(a * Math.PI / 4) * pad);
      if (grid.inside(i, j) && T[j * grid.w + i] === me) return true;
    }
  }
  return Math.hypot(p.x - cx, p.y - cy) < CORE + pad;
}

// Alguien le pegó a otro (world/brawl.js y el saqueo): queda anotado en el golpeado. No cuenta si el golpeado fue quien empezó.
export function struckBy(w, by, to, tick) {
  const b = w.get(to, 'Brain'), j = b?.job;
  if (!b || by == null || j?.type === 'Raid' || (j?.type === 'March' && b.march?.what === 'raid') || j?.type === 'Breakdown' || j?.type === 'Frenzy' || (j?.type === 'Brawl' && j.lead)) return;
  b.struck = { by, at: tick }; hitBy(w, to, by, tick);
}

export const homing = M => !!M && /^(back|return|sailback|salvage)$/.test(M.phase);     // ya se vuelve
const ATTACKS = new Set(['Raid', 'Brawl', 'Frenzy', 'Defend', 'Succor', 'Capture', 'WalkFree']);
// Entre razas viven pegados. El guerrero que recorre su propia frontera, junta palos o planta su árbol no vino a atacar a nadie; el preso que se escapa, sí cuenta.
const armedForWar = (w, e, b) => (b?.march?.what === 'raid' && !['arm', 'build', 'muster'].includes(b.march.phase)) || ATTACKS.has(b?.job?.type);
export function invaders(w0, grid, village, tick) {
  if (!village?.center) return [];
  const w = w0.real ?? w0, c = village._invaders;
  if (c && c.w === w && tick >= c.tick && tick - c.tick < 10) return c.list.filter(e => w.has(e, 'Health') && !yielded(w, e, tick));
  const list = [], me = village.id ?? 0, add = e => { if (!list.includes(e)) list.push(e); };
  for (const e of w.query('Person', 'Health', 'Position', 'Home')) {
    const vid = townOf(w, e);
    if (vid === me) {                                                     // uno de los nuestros: ¿le pegó alguien de afuera? (lo de antes de firmar la paz no cuenta)
      const s = w.get(e, 'Brain')?.struck, x = s && tick >= s.at && tick - s.at < FRESH ? s.by : null;
      if (x != null && w.has(x, 'Health') && w.has(x, 'Home') && !yielded(w, x, tick) && realmOf(grid, townOf(w, x)) !== realmOf(grid, me) && s.at > (village.relations?.[townOf(w, x)]?.since ?? -1) && inTown(grid, village, at(w, x))) add(x);
      continue;
    }
    if (!warWith(village, vid) || yielded(w, e, tick)) continue;
    const h = w.get(e, 'Health'), b = w.get(e, 'Brain');
    if ((!w.has(e, 'Soldier') && h.hp < h.max * 0.35) || b?.job?.type === 'Caravan' || b?.envoy || b?.captive || b?.asleep || homing(b?.march)) continue;   // un civil malherido ya no es amenaza, ni el que está atado o durmiendo
    if ((village.race || w.get(e, 'Person').race) && !armedForWar(w, e, b)) continue;   // entre razas, el que anda juntando bayas cerca de la frontera no vino a atacar a nadie
    if (inTown(grid, village, at(w, e), spotted(village, e, tick) ? 6 : 0)) add(e);   // al que ya vio venir el guardia de la frontera (watch.js) no hace falta esperarlo
  }
  Object.defineProperty(village, '_invaders', { value: { w, tick, list }, writable: true, enumerable: false, configurable: true });   // no se guarda
  return list;
}
// ¿Todavía es un enemigo? Si en el medio firmaron la paz, o el que pegaba se calmó, se deja de pelear.
export const stillFoe = (ctx, x) => warWith(ctx.village, townOf(ctx.w, x)) || invaders(ctx.w, ctx.grid, ctx.village, ctx.tick).includes(x);
// De los que entraron, contra quién se levanta este. El que no se enteró de la guerra no le hace nada al que pasa tranquilo; al que ataca, o si oyó el grito, sí.
function foesOf(ctx, e, L) {
  const { w, tick, village: v } = ctx, b = w.get(e, 'Brain'); if (!L.length || (b.alertUntil ?? 0) > tick) return L;
  return L.filter(x => armedForWar(w, x, w.get(x, 'Brain')) || w.has(x, 'Soldier') || b.struck?.by === x || believes(w, e, ctx.root ?? v, v, ctx.byId?.[townOf(w, x)], tick) === 'war' || !warWith(v, townOf(w, x)));
}
export function invaderNear(ctx, e, r) {
  const p = at(ctx.w, e); let best = null, bd = r;
  for (const x of foesOf(ctx, e, invaders(ctx.w, ctx.grid, ctx.village, ctx.tick))) { const d = far(p, at(ctx.w, x)); if (d < bd) { bd = d; best = x; } }
  return best;
}

const hitNow = (b, tick) => b.struck && tick - b.struck.at < 40;
// El grito del primero que los ve.
function alarm(ctx, e, L) {
  const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), p = at(w, e);
  if (tick < (v.cryAt ?? 0) || ((b.asleep || b.inside) && !hitNow(b, tick))) return;   // al dormido lo despierta el golpe
  const x = L.find(o => far(p, at(w, o)) < 12); if (x == null) return;
  const q = at(w, x); v.cryAt = tick + 200; v.threatUntil = Math.max(v.threatUntil ?? 0, tick + 2 * TICKS_PER_DAY); tally(grid, 'avisaInvasion');
  floatText(p.x, p.y - 1.2, '¡Nos atacan!', '#ff8a7a', 'human');
  for (const o of w.query('Person', 'Brain', 'Position')) if (townOf(w, o) === (v.id ?? 0) && far(at(w, o), p) < 22) {
    const ob = w.get(o, 'Brain'); ob.alertUntil = Math.max(ob.alertUntil ?? 0, tick + 200); ob.alertAt = [Math.floor(q.x), Math.floor(q.y)];
    if (w.has(o, 'Soldier')) ob.nextThink = Math.min(ob.nextThink ?? tick, tick + 4);
  }
  if (tick - (v.raidedAt ?? -1e9) > TICKS_PER_DAY / 2) log(v, tick, `${nameOf(w, e)} dio la alarma: gente de ${ctx.byId?.[townOf(w, x)] ? factionOf(ctx.byId[townOf(w, x)]).name : 'otro reino'} entró a atacar`);
  v.raidedAt = tick;
}

// ---- el guardia ----
// Dormido no se entera de nada: lo despierta el grito del que está de guardia (o de cualquiera que los vea), un golpe, o que le pasen al lado.
const roused = (ctx, e, b, L) => (b.alertUntil ?? 0) > ctx.tick || hitNow(b, ctx.tick) || L.concat(hostilesNear(ctx.w, ctx.village, ctx.tick, ctx.grid)).some(x => far(at(ctx.w, e), at(ctx.w, x)) < (b.inside ? 3 : 5));
// ¿Sale contra el animal que anda por el pueblo? Lo piensa él: lo fuerte que lo ve comparado con él y con los que tiene al lado, contra lo
// valiente que es y lo que sabe pelear. Uno solo no va a molestar a un león echado: lo mira de lejos. Entre varios, sí. Si el animal ya
// está atacando a alguien, eso lo decide ai/stand.js.
function daresBeast(ctx, e, b) {
  const { w, tick, grid } = ctx, p = at(w, e); let x = null, bd = 1e9;
  for (const o of hostilesNear(w, ctx.village, tick, grid)) { const d = far(p, at(w, o)); if (d < bd) { bd = d; x = o; } }
  if (x == null) return false;
  const going = b.job?.type === 'Defend', yes = fearFor(w, e, x, tick, 0) < 0.45 + 0.6 * mindOf(w, e).bold + (w.get(e, 'Soldier')?.xp ?? 0) / 400 + (going ? 0.15 : 0);
  if (!yes) tally(grid, 'guardiaNoSale'); return yes;
}
// Cuántas ganas tiene de salir a defender (tarea Defend). beasts: hay lobos u osos rondando.
export function guardScore(ctx, e, beasts) {
  const { w, grid, tick, village } = ctx, h = w.get(e, 'Health'), b = w.get(e, 'Brain'), L = foesOf(ctx, e, invaders(w, grid, village, tick));
  if (h.hp < h.max * 0.3 || (b.asleep && !roused(ctx, e, b, L))) return 0;
  if (!L.length) {                                                       // por un lobo no vuelve el que está lejos, marchando a la guerra
    if (b.job?.type === 'Watch' && (b.alertUntil ?? 0) < tick && !hostilesNear(w, village, tick, grid).some(x => spotted(village, x, tick))) return 0;   // está de ronda: si la ve, primero la espanta (watch.js)
    const p = at(w, e), c = village?.center;
    return beasts && c && Math.hypot(p.x - c[0], p.y - c[1]) < 28 && !yielded(w, e, tick) && daresBeast(ctx, e, b) ? 1.7 : 0;
  }
  alarm(ctx, e, L);
  if (yielded(w, e, tick)) {
    if (h.hp < h.max * 0.5 || !b.yielded || tick - b.yielded.at < 4 * HOUR) return 0;  // todavía no se repuso
    b.yielded = null; tally(grid, 'vuelveADefender');
  }
  return (w.get(e, 'Sick')?.severity ?? 0) > 0.6 ? 0 : 2.1;
}
// Con el enemigo adentro no se guarda cama por poco (ai/utility.js), y solo sigue durmiendo el que no da más (ai/bedtime.js).
export const underAttack = ctx => invaders(ctx.w, ctx.grid, ctx.village, ctx.tick).length > 0;

// ---- los vecinos ----
const might = (w, e) => { const h = w.get(e, 'Health'), s = w.get(e, 'Soldier'); return Math.max(0.1, h.hp / h.max) * (s ? 1.5 + s.xp / 120 : 0.7) * (1 + armedOf(w, e) * 0.35); };
function care(w, e, v) {
  if (v === e) return 1;
  const f = w.get(e, 'Family'), g = w.get(v, 'Family');
  const kin = g?.mother === e || g?.father === e ? 1.35 : f?.partner === v ? 1.15 : f?.mother === v || f?.father === v || (f?.mother != null && f.mother === g?.mother) ? 1 : 0;
  return Math.max(kin, 0.5 + 0.5 * opinion(w, e, v) + 0.25 * mindOf(w, e).social + (lifeStage(w, v) === 'young' ? 0.25 : 0));
}
export function repelScore(ctx, e, o) {
  const { w, grid, tick, village } = ctx, b = w.get(e, 'Brain');
  if (w.has(e, 'Soldier') || lifeStage(w, e) === 'young') return 0;
  const L = foesOf(ctx, e, invaders(w, grid, village, tick)); if (!L.length) return 0;
  alarm(ctx, e, L);
  const h = w.get(e, 'Health'), m = mindOf(w, e), up = hitNow(b, tick) || ((b.alertUntil ?? 0) > tick && m.bold > 0.55);   // en la cama o adentro de su casa: sale si le pegan, o si oyó el grito y es valiente
  if (h.hp < h.max * 0.5 || o.FleeFire > 0 || w.has(e, 'Pregnancy') || yielded(w, e, tick) || (w.get(e, 'Sick')?.severity ?? 0) > 0.4 || ((b.asleep || b.inside) && !up)) return 0;
  const p = at(w, e), now = b.job?.type === 'Repel' ? b.job.foe : null; let best = 0, foe = null, who = null;
  const folk = [...w.query('Person', 'Health', 'Position', 'Brain')].filter(q => townOf(w, q) === (village.id ?? 0)), brave = heart(w, e, folk.filter(o => !w.get(o, 'Brain').asleep && far(at(w, o), p) < 9));
  for (const x of L) {
    const q = at(w, x), d = far(p, q); if (d > (x === now ? 16 : 11) || tick < (b.unreach?.x === x ? b.unreach.until : 0)) continue;
    if (w.get(x, 'Brain').job?.type === 'WalkFree' && w.get(e, 'Brain').struck?.by !== x) continue;   // un preso que se escapa va para su casa, no ataca: de eso se ocupan los guardias
    let hurt = null, love = 0.45 + 0.2 * m.social;                        // si no lastimó a nadie: es su pueblo igual
    for (const v of folk) { const s = w.get(v, 'Brain').struck; if (s?.by === x && tick - s.at < FRESH) { const c = care(w, e, v); if (c > love) { love = c; hurt = v; } } }
    let ours = might(w, e), theirs = 0;
    for (const v of folk) if (v !== e) {                                   // con los que ya pelean cuenta seguro; con los que tiene al lado, a medias
      const vb = w.get(v, 'Brain'), k = ['Defend', 'Repel'].includes(vb.job?.type) && far(at(w, v), q) < 9 ? 0.8 : !vb.asleep && !vb.inside && lifeStage(w, v) !== 'young' && far(at(w, v), p) < 7 ? 0.35 : 0;
      if (k) ours += might(w, v) * k;
    }
    let near = 0; for (const y of L) if (far(at(w, y), q) < 5) near++;
    const on = folk.filter(v => v !== e && w.get(v, 'Brain').job?.foe === x && ['Defend', 'Repel'].includes(w.get(v, 'Brain').job.type)).length, spare = Math.max(0, on - 2 - near);   // ya son varios contra ese: siente que no hace falta
    for (const y of L) if (far(at(w, y), q) < 5) theirs += might(w, y) * (1 + 0.6 * dread(w, e, y));
    const want = love * (0.6 + 0.9 * m.bold) - 0.6 * Math.min(2.2, theirs / ours) + (x === now ? 0.2 : 0) - (hurt == null ? 0.15 : 0.05) * spare + 0.2 * brave - (hates(w, e, x) ? -0.25 : 0) - d * 0.01;
    if (want > best) { best = want; foe = x; who = hurt; }
  }
  if (best < 0.25) return 0;
  b.repel = { foe, who }; o.Flee = 0; o.TakeCover = 0; o.Hide = 0;
  return 1.9 + 0.3 * Math.min(1, best);
}

// Al que vino a pegar sin que haya guerra no se lo mata: cuando ya no puede, lo echan.
export function sendOff(ctx, e, x) {
  const { w, grid, tick, village } = ctx, b = w.get(x, 'Brain'), h = w.get(x, 'Health');
  if (!b || h.hp > h.max * 0.6) return false;
  b.yielded = { at: tick, to: e }; b.brawl = null; b.nextThink = tick; if (b.job) b.job.ok = false;
  const M = w.get(x, 'Mood'); if (M?.break) { M.break = null; M.stress = Math.min(M.stress, 0.5); }
  tally(grid, 'echanAlQuePega');
  const ov = ctx.byId?.[townOf(w, x)];
  for (const v of [village, ov]) log(v, tick, `${nameOf(w, e)} echó a ${nameOf(w, x)}${ov ? `, de ${factionOf(ov).name}` : ''}, que había ido a pegarle a la gente de ${factionOf(village).name}`);
  return true;
}

export const REPEL_JOBS = {
  // Un vecino que no es soldado le hace frente a un atacante, con lo que tenga a mano.
  Repel: {
    label: 'Defendiendo la aldea',
    start(ctx, e, job) {
      const r = ctx.w.get(e, 'Brain').repel; job.foe = r?.foe ?? null; job.who = r?.who ?? null; job.t = 0; job.next = 0; job.a = armedOf(ctx.w, e);
      if (job.foe != null) tally(ctx.grid, 'vecinoDefiende');
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village } = ctx, x = job.foe;
      if (x == null || !w.has(x, 'Health') || ++job.t > 700) return 'DONE';
      const q = at(w, x), h = w.get(e, 'Health'), f = w.get(x, 'Health'), b = w.get(e, 'Brain'), war = warWith(village, townOf(w, x));
      if (yielded(w, x, tick) || !stillFoe(ctx, x) || h.hp < h.max * 0.4 || !inTown(grid, village, q, 3)) return 'DONE';   // se rindió, se fue, o ya no puede más
      job.label = `${job.who != null && job.who !== e && w.has(job.who, 'Person') ? `Defiende a ${nameOf(w, job.who)} de` : 'Le hace frente a'} ${nameOf(w, x)}, ${job.a >= 1 ? 'con el arma en la mano' : job.a > 0 ? 'con la herramienta en la mano' : 'a las piñas'}`;
      job.act = false;
      const near = engage(ctx, e, x, job, { maxNodes: 1200 });
      if (near === 'no') { b.unreach = { x, until: tick + 120 }; return 'FAIL'; }
      job.act = near === 'there';
      if (blowNow(ctx, e, job, near === 'there', 22 + Math.floor(rng() * 8)) !== 'hit') return 'RUNNING';
      const dmg = (4 + 7 * Math.min(1.4, job.a)) * (0.7 + 0.6 * rng());
      f.hp = Math.min(f.hp, Math.max(f.max * 0.25, f.hp - dmg)); f.cause = 'pelea';   // lo corren entre todos, no lo matan
      jolt(ctx, x, e); burst(q.x, q.y - 0.5, 'dust', rng); floatText(q.x, q.y - 1, '¡Zas!', '#ffb070'); tally(grid, 'vecinoPega');
      return giveUp(w, x, e, tick) || (!war && sendOff(ctx, e, x)) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.repel = null; b.swing = null; ctx.w.get(e, 'Mover').run = false; },
  },
};
export function repelThought(w, e) {
  const j = w.get(e, 'Brain')?.job, v = j?.who;
  return v != null && v !== e && w.has(v, 'Person') ? `¡A ${nameOf(w, v).split(' ')[0]} no ${fem(w, v) ? 'la' : 'lo'} toca nadie!` : '¡Fuera de nuestro pueblo!';
}
