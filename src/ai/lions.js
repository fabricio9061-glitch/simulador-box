// El león, como vive de verdad (San Diego Zoo Wildlife Alliance; Lion Center de la Universidad de Minnesota):
// · En manada: leonas emparentadas que se quedan toda la vida, sus crías y uno a tres machos que vinieron de afuera.
// · Descansa unas veinte horas por día, todos juntos a la sombra. Sale a cazar cuando cae el sol; de día, solo con hambre.
// · Cazan en grupo lo grande. Se arriman caminando y corren recién al final: si no la agarran enseguida, se cansan y la dejan.
// · Ruge al anochecer y de noche: los suyos se juntan, y los de otra manada saben que ese lugar tiene dueño.
// · La leona se aparta para parir y esconde a las crías. Después las junta con las demás, y maman de cualquiera que tenga leche.
// · Los machos se van al hacerse grandes. Andan solos o con un compañero hasta que se animan a pelearle la manada a otros.
// · El que gana una manada muchas veces mata a las crías del anterior, y las madres se le van encima.
import { kinds } from '../core/kinds.js';
import { giveMilk } from '../world/reserves.js';
import { hooks } from '../world/mad.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { shelterAt } from '../world/animal-life.js';
import { dislike } from '../world/habitat.js';
import { engage, jolt, facing } from '../world/melee.js?v=947';
import { pickMove, gapFor, PREPARE } from './lion-moves.js?v=947';
import { tileOf, carcassNear } from './senses.js';
import { mindOf, dangerAt, remember } from './mind.js';
import { memoOf, count, treeBy, hidingYoung } from './ethology.js';
import { closeIn, spotFood, bodyFood, closeTo, FEET } from './reach.js';
import { goTo, walking } from './meerkats.js';
import { rankOf, kin } from './herd.js';
import { provoke } from './temper.js';
import { noteMark } from './territory.js';
import { samePride, prideOf } from './pride.js';

const FAR = 13, HEAR = 60, SEE = 13, NEW_KING = 5;                        // cuánto se aleja de los suyos antes de volver; hasta dónde se oye el rugido; a cuánto ve a un extraño; días que el recién llegado no quiere a las crías del otro
export const isLion = (w, e) => w.get(e, 'Species')?.id === 'lion';
const at = (w, e) => w.get(e, 'Position');
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const grown = (w, e) => lifeStage(w, e) !== 'young';
const male = (w, e) => w.get(e, 'Sex')?.sex === 'M';
const memo = (w, e) => memoOf(w.get(e, 'Brain'));
const days = (w, e) => (w.get(e, 'Age')?.ticks ?? 1e9) / TPD;
function* lions(w) { for (const e of kinds(w, 'lion', k => k === 'lion', 'Health', 'Brain')) if (!w.has(e, 'Carcass')) yield e; }
const mates = (w, e, r = 1e9) => { const p = at(w, e), out = []; for (const o of lions(w)) if (o !== e && samePride(w, e, o) && dist(at(w, o), p) < r) out.push(o); return out; };
const nearestOf = (w, e, list) => { const p = at(w, e); let best = null, bd = 1e9; for (const o of list) { const d = dist(at(w, o), p); if (d < bd) { bd = d; best = o; } } return best; };
const milkKid = (w, e) => days(w, e) < SPECIES.lion.adultDays * SPECIES.lion.wean;
// ¿Tiene leche? La que tiene una cría viva que todavía mama.
const hasMilk = (w, e) => { if (male(w, e) || !grown(w, e)) return false; for (const o of lions(w)) if (w.get(o, 'Family')?.mother === e && milkKid(w, o)) return true; return false; };
const might = (w, e) => rankOf(w, e) * (0.7 + 0.6 * mindOf(w, e).bold);
// La fuerza de un macho con los compañeros que tiene al lado.
const side = (w, e) => mates(w, e, 10).filter(o => male(w, o) && grown(w, o) && !w.get(o, 'Brain').asleep).reduce((s, o) => s + 0.8 * might(w, o), might(w, e));
const away = (w, e, tick) => { const r = w.get(e, 'Brain').retreat; return !!r && tick < r.until; };

// ---- la manada: quién entra, quién se va ----
// Lo piensa cada uno por su cuenta. La cría es de la manada de su madre; el macho que se hizo grande se va; los que quedaron sueltos se
// juntan si se cruzan.
function belong(ctx, e, M) {
  const { w, tick, rng } = ctx, mom = w.get(e, 'Family')?.mother;
  if (!grown(w, e)) { const p = mom != null && w.has(mom, 'Brain') ? prideOf(w, mom) : null; if (p != null) M.pride = M.born = p; return; }
  if (M.pride != null && M.born === M.pride && male(w, e) && !M.left && days(w, e) > SPECIES.lion.adultDays * 1.08 && rng() < 0.02) {
    M.left = tick; M.pride = null; M.band = e; M.roam = 1; count(ctx.grid, 'leonSeVa');
    for (const o of lions(w)) { const N = memo(w, o); if (o !== e && male(w, o) && grown(w, o) && N.born === M.born && N.pride === M.born && !N.left) { N.left = tick; N.pride = null; N.band = e; N.roam = 1; } }   // los hermanos se van juntos
    return;
  }
  if (M.pride != null || tick < (M.meetAt ?? 0)) return;
  M.meetAt = tick + 60;
  const p = at(w, e), near = [...lions(w)].filter(o => o !== e && grown(w, o) && dist(at(w, o), p) < 12);
  if (male(w, e)) {
    const pal = near.find(o => male(w, o) && prideOf(w, o) == null && !samePride(w, e, o));
    if (pal != null && mindOf(w, e).social > 0.35) { const N = memo(w, pal); M.band = N.band ??= pal; count(ctx.grid, 'leonesSeJuntan'); }   // dos machos sueltos se hacen compañeros
    const her = near.find(o => !male(w, o) && !kin(w, e, o)), id = her != null ? prideOf(w, her) : null;
    if (id != null && !kings(w, id).length) crown(ctx, e, id);          // una manada sin macho: se queda
    return;
  }
  const other = near.filter(o => !kin(w, e, o) || !male(w, o)).sort((a, b) => dist(at(w, a), p) - dist(at(w, b), p))[0]; if (other == null) return;
  const id = prideOf(w, other);
  if (id != null) { if (females(w, id) < 3) M.pride = id; return; }       // a una manada grande no la dejan entrar
  M.pride = memo(w, other).pride = tick * 1000 + e % 1000; count(ctx.grid, 'leonManadaNueva');
}
const kings = (w, id) => [...lions(w)].filter(o => prideOf(w, o) === id && male(w, o) && grown(w, o));
const females = (w, id) => [...lions(w)].filter(o => prideOf(w, o) === id && !male(w, o) && grown(w, o)).length;
// Se queda con la manada, él y sus compañeros. Las crías que había no son suyas.
function crown(ctx, e, id) {
  const { w, tick } = ctx, band = [e, ...mates(w, e).filter(o => male(w, o))];
  for (const o of band) { const N = memo(w, o); N.pride = id; N.tookAt = tick; N.band = e; N.spare = {}; N.roam = 0; }
  count(ctx.grid, 'leonTomaManada');
}
// Una cría de otro macho, chica, y el que manda llegó hace poco. Decide una vez por cría: no todos lo hacen.
function strangeCub(w, e, M, tick, rng) {
  if (M.tookAt == null || tick - M.tookAt > NEW_KING * TPD) return null;
  const p = at(w, e); let best = null, bd = 9;
  for (const o of lions(w)) {
    if (grown(w, o) || days(w, o) > 9 || prideOf(w, o) !== M.pride || hidingYoung(w, o)) continue;
    const f = w.get(o, 'Family')?.father; if (f === e || f != null && w.has(f, 'Brain') && samePride(w, e, f) && memo(w, f).tookAt === M.tookAt) continue;
    if ((M.spare ??= {})[o] == null) M.spare[o] = rng() < 0.35 + 0.5 * mindOf(w, e).bold ? 0 : 1;
    const d = dist(at(w, o), p); if (!M.spare[o] && d < bd) { bd = d; best = o; }
  }
  return best;
}
// Otro macho grande que no es de los suyos.
function rival(w, e, tick) {
  const p = at(w, e); let best = null, bd = SEE;
  for (const o of lions(w)) if (o !== e && male(w, o) && grown(w, o) && !samePride(w, e, o) && !away(w, o, tick)) { const d = dist(at(w, o), p); if (d < bd) { bd = d; best = o; } }
  return best;
}
// ¿Se anima? El que tiene manada defiende lo suyo; el de afuera mide a los otros antes.
function dares(w, e, foe, M) {
  const own = side(w, e), his = side(w, foe), h = w.get(e, 'Health');
  return h.hp > h.max * 0.6 && 0.5 + 0.4 * Math.log2(Math.max(0.05, own / Math.max(0.05, his))) + 0.35 * (mindOf(w, e).bold - 0.5) + (M.pride != null ? 0.25 : 0) > 0.5;
}
const sleepyHour = h => h >= 7 && h < 17.5;

export function lionScores(ctx, e, o) {
  const { w, grid, tick, clock, rng } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, adult = grown(w, e), p = at(w, e), day = sleepyHour(clock.hour);
  belong(ctx, e, M);
  if (o.FleeFire > 0 || w.has(e, 'Livestock') || hidingYoung(w, e)) return;
  if (o.Regroup > 0 && !(b.call && tick < b.call.until)) o.Regroup = 0;   // a los suyos los busca él: los de otra manada no le sirven de compañía
  // El macho de otra manada.
  if (adult && male(w, e) && !(o.Retreat > 0)) {
    const foe = job === 'LionDuel' ? b.job.foe : (M.duelAt ?? 0) > tick ? null : rival(w, e, tick);
    if (foe != null && w.has(foe, 'Health') && (M.pride != null || prideOf(w, foe) != null)) {
      if (job === 'LionDuel' || dares(w, e, foe, M)) o.LionDuel = 2;
      else { const q = at(w, foe); M.duelAt = tick + 500; b.retreat = { x: q.x, y: q.y, until: tick + 160 }; o.Retreat = 2.4; count(grid, 'leonNoSeAnima'); return; }
    }
    if (M.pride != null && o.LionDuel == null) { const c = job === 'OustCub' ? b.job.cub : strangeCub(w, e, M, tick, rng); if (c != null) o.OustCub = job === 'OustCub' ? 1.1 : 0.85; }
  }
  if (o.Flee > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9 || o.LionDuel > 0) return;
  // De día y sin mucha hambre no sale a cazar. A lo que ya está muerto sí va.
  if (adult && day && job !== 'Hunt' && n.hunger > 0.35 && !b.packHunt && !carcassNear(w, e, 14)) { o.Hunt = (o.Hunt ?? 0) * 0.3; o.Track = (o.Track ?? 0) * 0.3; }
  if (male(w, e) && b.packHunt && n.hunger > 0.45 && M.pride != null) o.Hunt = 0.3;   // con leonas en la manada, el macho sale poco: le alcanza con llegar cuando ya cayó
  if (job === 'Hunt' && b.job.eat) callToEat(ctx, e, M);
  if (!adult) return cubScores(ctx, e, o, M);
  const fine = n.hunger > 0.2 && (n.thirst ?? 1) > 0.2 && !b.aware;
  if (!fine) return;
  // Los suyos quedaron lejos: vuelve. El que no tiene manada sigue buscando una.
  const near = mates(w, e), pal = nearestOf(w, e, near), far = pal != null ? dist(at(w, pal), p) : 0;
  if (w.has(e, 'Pregnancy') && w.get(e, 'Pregnancy').dueAt - tick < 0.7 * TPD) { o.LionLair = job === 'LionLair' ? 0.95 : 0.8; return; }   // por parir: se aparta
  if (far > FAR && !(o.VisitKid > 0)) o.LionBack = job === 'LionBack' ? 0.6 : 0.45;
  if (M.pride == null && (M.roam || !near.length) && (job === 'LionRoam' || tick >= (M.roamAt ?? 0))) o.LionRoam = job === 'LionRoam' ? 0.6 : 0.4;
  if (!day && (job === 'Roar' || tick >= (M.roarAt ?? 0)) && (M.pride != null || rng() < 0.1)) o.Roar = job === 'Roar' ? 0.9 : male(w, e) ? 0.6 : 0.42;
  if (near.length && far < FAR && (job === 'HeadRub' || tick >= (M.rubAt ?? 0)) && rubPal(w, e, near) != null) o.HeadRub = job === 'HeadRub' ? 0.8 : 0.4;
  const rests = day ? 0.5 : n.hunger > 0.7 ? 0.24 : 0;
  if (rests && n.hunger > 0.3 && (n.thirst ?? 1) > 0.35 && (job === 'PrideRest' || tick >= (M.restAt ?? 0))) o.PrideRest = rests + (job === 'PrideRest' ? 0.15 : 0);
}
// Un cachorro que ya salió del escondite.
function cubScores(ctx, e, o, M) {
  const { w, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), job = b.job?.type, mom = w.get(e, 'Family')?.mother, p = at(w, e);
  if (milkKid(w, e)) {
    if (n.hunger < (job === 'Hunt' ? 0.97 : 0.8) && carcassNear(w, e, 10)) o.Hunt = 0.85;   // la carne la prueba desde muy chico
    const m = mom != null && w.has(mom, 'Health') ? mom : null, there = m != null && dist(at(w, m), p) < 9 && w.get(m, 'Needs').hunger > 0.2;
    if (n.hunger < (job === 'NurseAunt' ? 0.97 : 0.55) && (job === 'NurseAunt' || !there) && aunt(w, e) != null) { o.NurseAunt = job === 'NurseAunt' ? 1.2 : 0.95; }
  } else if (n.hunger > 0.3 && !(b.packHunt || carcassNear(w, e, 14))) o.Hunt = 0;   // todavía no sabe cazar solo: va con los grandes
  if (n.hunger < 0.25 || (n.thirst ?? 1) < 0.25 || b.aware) return;
  const near = mates(w, e).filter(q => grown(w, q)), pal = nearestOf(w, e, near);
  if (pal != null && dist(at(w, pal), p) > 8) o.LionBack = job === 'LionBack' ? 0.75 : 0.6;
  if ((job === 'TailPlay' || tick >= (M.tailAt ?? 0)) && n.energy > 0.4 && tailOf(w, e, near) != null) o.TailPlay = job === 'TailPlay' ? 0.7 : 0.3 + 0.2 * mindOf(w, e).active;
  if (sleepyHour(clock.hour) && pal != null && (job === 'PrideRest' || tick >= (M.restAt ?? 0))) o.PrideRest = job === 'PrideRest' ? 0.45 : 0.3;
}
const aunt = (w, e) => nearestOf(w, e, mates(w, e, 9).filter(o => o !== w.get(e, 'Family')?.mother && w.get(o, 'Needs').hunger > 0.3 && hasMilk(w, o)));
const tailOf = (w, e, near) => nearestOf(w, e, near.filter(o => { const j = w.get(o, 'Brain').job; return j?.type === 'PrideRest' && j.lie && dist(at(w, o), at(w, e)) < 7; }));
const rubPal = (w, e, near) => nearestOf(w, e, near.filter(o => { const b = w.get(o, 'Brain'); return !b.asleep && grown(w, o) && b.job?.type !== 'Hunt' && b.job?.type !== 'LionDuel' && dist(at(w, o), at(w, e)) < 7; }));

// Cayó algo grande: el que está comiendo gruñe y los suyos con hambre van.
function callToEat(ctx, e, M) {
  const { w, tick, grid } = ctx, t = w.get(e, 'Brain').job.target; if (M.called === t || !(w.get(t, 'Carcass')?.meat > 12)) return;
  M.called = t; const q = at(w, t); let k = 0;
  for (const o of mates(w, e, HEAR)) { const b = w.get(o, 'Brain'); if (b.asleep && w.get(o, 'Needs').hunger > 0.4 || w.get(o, 'Needs').hunger > 0.85 || hidingYoung(w, o) || b.job?.type === 'Hunt') continue; b.call = { x: Math.floor(q.x), y: Math.floor(q.y), until: tick + 900, by: 'lion', why: 'comida' }; b.asleep = false; b.nextThink = tick; k++; }
  if (k) { count(grid, 'leonLlamaAComer'); floatText(at(w, e).x, at(w, e).y - 1.4, '¡Rrou!', '#ffe0a0'); }
}
// Afloja: se va herido, y si era el que mandaba, la manada queda para el otro.
function giveUp(ctx, loser, win) {
  const { w, tick, grid } = ctx, b = w.get(loser, 'Brain'), M = memoOf(b), id = M.pride, q = at(w, win), W = memo(w, win);
  b.ire = null; b.foeHit = undefined; b.retreat = { x: q.x, y: q.y, until: tick + 300 }; b.beatenUntil = tick + 3 * TPD; M.duelAt = tick + 2 * TPD; b.nextThink = tick; b.asleep = false; W.duelAt = tick + 120;
  remember(b, 'danger', q.x, q.y, tick, 0.8, 'lion'); count(grid, 'leonPierdeDuelo'); floatText(at(w, loser).x, at(w, loser).y - 1, 'Se va herido', '#c8c8c8');
  b.hes = { until: tick + 11, cower: true };                              // se agacha y muestra los dientes, y recién ahí se va; el otro ruge
  w.get(win, 'Brain').hold = { until: tick + 32, label: 'Ruge: el lugar es suyo', score: 9, face: loser, roar: true }; w.get(win, 'Brain').nextThink = tick + 4;
  if (id != null && W.pride == null) {
    M.pride = null; M.band = loser; M.roam = 1; M.lost = tick; M.born = null;
    const left = kings(w, id).filter(o => w.get(o, 'Health').hp > w.get(o, 'Health').max * 0.6);   // el compañero que queda entero todavía la puede defender
    if (!left.length) { for (const o of kings(w, id)) { const N = memo(w, o); N.pride = null; N.band = loser; N.roam = 1; N.lost = tick; } crown(ctx, win, id); }
  }
}

export const LION_JOBS = {
  // La siesta larga: al lado de los suyos, a la sombra.
  PrideRest: {
    label: 'Busca la sombra para echarse con los suyos',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, p = at(w, e), [x, y] = tileOf(p), near = mates(w, e, 24).filter(o => { const j = w.get(o, 'Brain').job; return j?.type === 'PrideRest' && j.lie || w.get(o, 'Brain').asleep; });
      const pal = nearestOf(w, e, near), c = pal != null ? tileOf(at(w, pal)) : null; job.t = 0; job.lie = false; job.ok = false;
      if (c) {
        if (dist(at(w, pal), p) < 2.6) { job.ok = true; ctx.w.get(e, 'Mover').path = []; return; }
        for (let k = 0; k < 9 && !job.ok; k++) { const tx = c[0] + Math.round((rng() - 0.5) * 4), ty = c[1] + Math.round((rng() - 0.5) * 3); if (grid.passable(tx, ty) && !grid.tree[ty * grid.w + tx] && !(tx === c[0] && ty === c[1])) job.ok = goTo(ctx, e, tx, ty, { maxNodes: 900 }); }
      }
      if (!job.ok) { const i = treeBy(grid, x, y, 14, () => true); job.ok = i >= 0 ? goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 900 }) : true; }
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'); if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (!job.lie) { job.lie = true; const k = mates(w, e, 4).length; count(grid, k ? 'leonSiestaJuntos' : 'leonSiestaSolo'); job.label = k ? 'Echado con los suyos' : 'Echado a la sombra'; if (!male(w, e) || !grown(w, e)) job.label = job.label.replace('Echado', w.get(e, 'Sex')?.sex === 'F' ? 'Echada' : 'Echado'); }
      b.resting = true; n.energy = Math.min(1, n.energy + 0.0004); if (n.social != null && job.t % 20 === 0 && mates(w, e, 4).length) n.social = Math.min(1, n.social + 0.02);
      return ++job.t > 1100 || tick < (b.flinch ?? 0) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.resting = false; memoOf(b).restAt = ctx.tick + (job.lie ? 40 : 200); },
  },
  // Vuelve con los suyos.
  LionBack: {
    label: 'Vuelve con su manada',
    start(ctx, e, job) { job.at = 0; job.t = 0; },
    step(ctx, e, job) {
      const { w, tick } = ctx, near = mates(w, e).filter(o => !hidingYoung(w, o)), pal = nearestOf(w, e, grown(w, e) ? near : near.filter(o => grown(w, o)));
      if (pal == null || ++job.t > 2400) return 'FAIL';
      if (dist(at(w, pal), at(w, e)) < 4) { count(ctx.grid, 'leonVuelve'); return 'DONE'; }
      if (tick < job.at && walking(ctx, e)) return 'RUNNING';
      job.at = tick + 50; const [x, y] = tileOf(at(w, pal)); return goTo(ctx, e, x, y, { adjacent: true, maxNodes: 4000 }) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { if (!job.t) (ctx.w.get(e, 'Brain').cooldown ??= {}).LionBack = ctx.tick + 200; },
  },
  // El que no tiene manada anda lejos, y si oyó rugir va a ver.
  LionRoam: {
    label: 'Anda sin manada, buscando una',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), [x, y] = tileOf(at(w, e)); job.ok = false; let best = null, bs = -1e9;
      for (let k = 0; k < 14; k++) {
        const t = grid.nearbyTile(rng, x, y, 34); if (!t) continue; const d = Math.hypot(t[0] - x, t[1] - y);
        const s = d * 0.04 - dislike(grid, 'lion', x, y, t[0], t[1], b.likes) * 2 - dangerAt(b, t[0], t[1]) * 2 - (M.heard ? Math.hypot(t[0] - M.heard.x, t[1] - M.heard.y) * 0.05 * (mindOf(w, e).bold - 0.35) * 2 : 0);
        if (d > 8 && s > bs) { bs = s; best = t; }
      }
      if (best) job.ok = goTo(ctx, e, best[0], best[1], { maxNodes: 5000 });
      if (job.ok) count(grid, 'leonErrante');
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { memo(ctx.w, e).roamAt = ctx.tick + 300 + Math.round(ctx.rng() * 500); },
  },
  // Ruge parado, con la cabeza en alto. Los suyos contestan y se acercan; los demás toman nota.
  Roar: {
    label: 'Ruge para que se sepa que acá vive su manada',
    start(ctx, e, job) { job.t = 0; ctx.w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, p = at(w, e); job.t++; job.up = job.t % 60 < 42;
      if (job.t % 60 === 5) {
        floatText(p.x, p.y - 1.6, male(w, e) ? '¡Rroooaaar!' : '¡Rroooar!', '#ffe0a0');
        if (job.t < 10) for (const o of lions(w)) {
          const d = dist(at(w, o), p), b = w.get(o, 'Brain'); if (o === e || d > HEAR || hidingYoung(w, o)) continue;
          const N = memoOf(b);
          if (samePride(w, e, o)) { if (d > FAR && !b.asleep) b.call = { x: Math.floor(p.x), y: Math.floor(p.y), until: tick + 600, by: 'lion', why: 'solo' }; if (rng() < 0.5) N.roarAt = Math.min(N.roarAt ?? 0, tick + 40); }
          else { N.heard = { x: Math.floor(p.x), y: Math.floor(p.y), at: tick }; noteMark(b, p.x, p.y, tick, e); count(grid, 'leonOyeAOtro'); if (prideOf(w, o) != null && rng() < 0.6) N.roarAt = Math.min(N.roarAt ?? 0, tick + 60); }
        }
      }
      if (job.t < 175) return 'RUNNING';
      count(grid, 'leonRuge'); return 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roarAt = ctx.tick + Math.round((0.18 + ctx.rng() * 0.3) * TPD); },
  },
  // Saludo: se frotan la cabeza.
  HeadRub: {
    label: 'Se arrima a uno de los suyos',
    start(ctx, e, job) { const { w } = ctx; job.pal = rubPal(w, e, mates(w, e, 9)); job.t = 0; job.n = 0; },
    step(ctx, e, job) {
      const { w, grid } = ctx; if (job.pal == null || !w.has(job.pal, 'Health') || ++job.n > 260) return 'FAIL';
      const p = at(w, e), q = at(w, job.pal);
      if (!job.rub && dist(p, q) > 1.15) { if (!walking(ctx, e) || job.n % 20 === 0) { const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 500 })) return 'FAIL'; } if (dist(p, q) > 1.7 || walking(ctx, e)) return 'RUNNING'; }
      job.rub = true; w.get(e, 'Mover').path = []; facing(w, e, job.pal); job.label = 'Se frota la cabeza con uno de los suyos';
      if (++job.t < 60) return 'RUNNING';
      for (const x of [e, job.pal]) { const n = w.get(x, 'Needs'), v = w.get(x, 'Vital'); if (n.social != null) n.social = Math.min(1, n.social + 0.2); if (v?.stress) v.stress = Math.max(0, v.stress - 0.1); }
      count(grid, 'leonSaluda'); return 'DONE';
    },
    end(ctx, e, job) { const t = ctx.tick + Math.round((0.15 + ctx.rng() * 0.35) * TPD); memo(ctx.w, e).rubAt = t; if (job.rub && ctx.w.has(job.pal, 'Brain')) memo(ctx.w, job.pal).rubAt = t; },
  },
  // Por parir: un lugar tapado, lejos de los demás.
  LionLair: {
    label: 'Se aparta para tener a sus crías',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), [x, y] = tileOf(at(w, e)); job.t = 0;
      if (!M.lair) {
        const others = mates(w, e, 40).map(o => at(w, o)); let best = [x, y], bs = -1e9;
        for (let k = 0; k < 50; k++) {
          const tx = x + Math.round((rng() - 0.5) * 30), ty = y + Math.round((rng() - 0.5) * 30); if (!grid.inside(tx, ty) || !grid.passable(tx, ty)) continue;
          const i = ty * grid.w + tx, lone = others.length ? Math.min(12, ...others.map(q => Math.hypot(q.x - tx, q.y - ty))) : 12;
          const s = (shelterAt(grid, tx, ty) ?? 0) * 1.5 + (grid.grass[i] ?? 0) + lone * 0.16 - dangerAt(b, tx, ty) * 2 - dislike(grid, 'lion', x, y, tx, ty, b.likes) * 2; if (s > bs) { bs = s; best = [tx, ty]; }
        }
        M.lair = best;
      }
      job.ok = goTo(ctx, e, M.lair[0], M.lair[1], { maxNodes: 2500 }); if (!job.ok) M.lair = null;
    },
    step(ctx, e, job) {
      const { w } = ctx; if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      if (!job.lie) { job.lie = true; count(ctx.grid, 'leonaSeAparta'); } job.label = 'Echada en su escondite: está por parir';
      return !w.has(e, 'Pregnancy') || ++job.t > 900 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { if (!ctx.w.has(e, 'Pregnancy')) memo(ctx.w, e).lair = null; },
  },
  // Mama de otra leona de la manada: la suya no está, o no tiene más.
  NurseAunt: {
    label: 'Busca a otra leona que tenga leche',
    start(ctx, e, job) { job.aunt = aunt(ctx.w, e); job.t = 0; job.at = 0; },
    step(ctx, e, job) {
      const { w, tick } = ctx, a = job.aunt, n = w.get(e, 'Needs'); if (a == null || !w.has(a, 'Health') || ++job.t > 500) return 'FAIL';
      const q = at(w, a), belly = spotFood(q.x, q.y + FEET, 0.02), an = w.get(a, 'Needs');
      if (job.near || closeTo(w, e, belly, 1.6)) {
        w.get(a, 'Brain').hold = { until: tick + 15, label: 'Le da de mamar a una cría de la manada', score: 1, face: e };
        const r = closeIn(ctx, e, belly, job); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING';
        if (!job.fed) { job.fed = true; count(ctx.grid, 'leonaAmamantaAjeno'); } job.label = 'Mama de otra leona de la manada';
        n.hunger = Math.min(1, n.hunger + 0.012); giveMilk(an, 0.003, 0.05);
        return n.hunger >= 0.97 || an.hunger < 0.15 ? 'DONE' : 'RUNNING';
      }
      if (tick >= job.at) { const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 700 })) return 'FAIL'; job.at = tick + 20; }
      return 'RUNNING';
    },
    end(ctx, e, job) { if (!job.fed) (ctx.w.get(e, 'Brain').cooldown ??= {}).NurseAunt = ctx.tick + 200; },
  },
  // Practica con la cola del que duerme.
  TailPlay: {
    label: 'Acecha la cola de uno que descansa',
    start(ctx, e, job) { const { w } = ctx; job.pal = tailOf(w, e, mates(w, e, 9).filter(o => grown(w, o))); job.t = 0; job.n = 0; job.jump = -99; },
    step(ctx, e, job) {
      const { w, grid, rng, tick } = ctx; if (job.pal == null || !w.has(job.pal, 'Health') || ++job.n > 420) return 'FAIL';
      const p = at(w, e), q = at(w, job.pal), f = q.face ?? 1, tail = { x: q.x - f * 0.75, y: q.y + 0.15 }, d = dist(p, tail);
      if (d > 0.75 && !job.on) { if (!walking(ctx, e) || job.n % 25 === 0) { const [x, y] = tileOf(tail); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 300 })) return 'FAIL'; } if (d > 1.3 || walking(ctx, e)) return 'RUNNING'; }
      job.on = true; w.get(e, 'Mover').path = []; if (Math.abs(tail.x - p.x) > 0.05) p.face = tail.x > p.x ? 1 : -1;
      if (++job.t % 45 === 20) { job.jump = tick; if (rng() < 0.4) burst(p.x, p.y, 'dust', rng); }
      job.leap = tick - job.jump < 9; job.label = 'Le salta a la cola y la muerde';
      if (job.t < 170) return 'RUNNING';
      const n = w.get(e, 'Needs'), m = w.get(job.pal, 'Brain'); if (n.social != null) n.social = Math.min(1, n.social + 0.25);
      if (rng() < 0.3 * (1 - mindOf(w, job.pal).social)) { const t = at(w, job.pal); floatText(t.x, t.y - 1.2, '¡Rrr!', '#e8d0a0'); m.flinch = tick + 3; }   // se cansó del juego
      count(grid, 'leonJuegaCola'); return 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).tailAt = ctx.tick + 400 + Math.round(ctx.rng() * 900); },
  },
  // Dos machos por la manada: se plantan, rugen y, si ninguno afloja, se pelean a zarpazos.
  LionDuel: {
    label: 'Le sale al cruce a otro macho',
    start(ctx, e, job) { const { w, tick } = ctx; job.foe = rival(w, e, tick); job.t = 0; job.stage = 'go'; job.next = 0; if (job.foe != null) count(ctx.grid, 'leonDuelo'); },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, f = job.foe; if (f == null || !w.has(f, 'Health') || away(w, f, tick) || samePride(w, e, f)) return 'DONE';
      const p = at(w, e), q = at(w, f), d = dist(p, q), h = w.get(e, 'Health'), fb = w.get(f, 'Brain');
      if (++job.t > 1400 || d > 22) return 'DONE';
      if (job.stage === 'go') {
        if (d > 3) { w.get(e, 'Mover').run = d < 8; if (!walking(ctx, e) || job.t % 20 === 0) { const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 1500 })) return 'FAIL'; } return 'RUNNING'; }
        job.stage = 'roar'; job.at = tick; w.get(e, 'Mover').path = []; floatText(p.x, p.y - 1.5, '¡Rroaar!', '#ffb070'); if (fb.asleep) { fb.asleep = false; fb.nextThink = tick; }
      }
      if (job.stage === 'roar') {
        facing(w, e, f); job.label = 'Ruge y muestra los dientes'; if (tick - job.at < 70) return 'RUNNING';
        if (!dares(w, e, f, memo(w, e))) { giveUp(ctx, e, f); return 'DONE'; }
        job.stage = 'fight'; job.next = tick + PREPARE + Math.floor(rng() * 8); pickMove(ctx, e, f, job);
      }
      job.label = 'Pelea a zarpazos por la manada';
      const r = engage(ctx, e, f, job, { gap: gapFor(job, tick) }); if (r === 'no') return 'FAIL';
      if (r === 'there' && tick >= job.next) {
        job.next = tick + 26 + Math.floor(rng() * 14); job.hitAt = tick; job.did = job.move; pickMove(ctx, e, f, job); const fh = w.get(f, 'Health');
        fh.hp -= fh.max * (0.03 + 0.04 * rng()) * Math.min(1.6, might(w, e) / Math.max(0.3, might(w, f))); fh.cause = 'león'; if (fh.hp > 0) hooks.struck?.(w, tick, f, e, 0.05); jolt(ctx, f, e); burst(q.x, q.y, 'dust', rng);
        if (fh.hp > 0 && fh.hp < fh.max * (0.42 + 0.25 * mindOf(w, f).nervous)) { giveUp(ctx, f, e); return 'DONE'; }
      }
      return h.hp < h.max * 0.3 ? (giveUp(ctx, e, f), 'DONE') : 'RUNNING';
    },
    end(ctx, e) { const { w } = ctx; w.get(e, 'Mover').run = false; const M = memo(w, e); M.duelAt = Math.max(M.duelAt ?? 0, ctx.tick + 60); },
  },
  // El que recién ganó la manada va por una cría que no es suya. Las leonas se le tiran encima, y muchas veces lo hacen desistir.
  OustCub: {
    label: 'Se le acerca a una cría que no es suya',
    start(ctx, e, job) { const { w, tick, rng } = ctx; job.cub = strangeCub(w, e, memo(w, e), tick, rng); job.t = 0; job.next = 0; job.hp = w.get(e, 'Health').hp; },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, c = job.cub, h = w.get(e, 'Health'); if (c == null || !w.has(c, 'Health') || ++job.t > 700) return 'DONE';
      if (job.t % 15 === 1) for (const o of mates(w, c, 10)) if (o !== e && !male(w, o) && grown(w, o)) {                                                         // las que lo ven se enojan: cuánto, cada una según su carácter
        const mom = w.get(c, 'Family')?.mother === o; if (!mom && !hasMilk(w, o)) continue; provoke(w, o, e, mom ? 0.95 : 0.6, tick, 'caza', c);
        if (dist(at(w, o), at(w, e)) < 1.9 && rng() < (mom ? 0.75 : 0.4)) { h.hp -= h.max * (0.02 + 0.03 * rng()); h.cause = 'león'; jolt(ctx, e, o); facing(w, o, e); burst(at(w, e).x, at(w, e).y, 'dust', rng); }
      }
      if (h.hp < job.hp - h.max * (0.05 + 0.12 * mindOf(w, e).bold)) {                                                                             // le dolió: la deja en paz, y a las otras también
        const M = memo(w, e), q = at(w, c); for (const k of Object.keys(M.spare ?? {})) M.spare[k] = 1; w.get(e, 'Brain').retreat = { x: q.x, y: q.y, until: tick + 180 }; count(grid, 'leonasDefienden'); return 'DONE';
      }
      const r = engage(ctx, e, c, job); if (r === 'no') return 'FAIL'; if (r !== 'there' || tick < job.next) return 'RUNNING';
      job.next = tick + 30; job.hitAt = tick; const ch = w.get(c, 'Health'); ch.hp -= ch.max * (0.25 + 0.2 * rng()); ch.cause = 'león'; w.get(c, 'Brain').asleep = false; jolt(ctx, c, e);
      if (ch.hp <= 0) { count(grid, 'leonMataCria'); return 'DONE'; }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; (ctx.w.get(e, 'Brain').cooldown ??= {}).OustCub = ctx.tick + 500; },
  },
};

export function lionThought(w, e) {
  if (!isLion(w, e)) return '';
  const b = w.get(e, 'Brain'), j = b.job, f = !male(w, e), M = b.eth ?? {};
  switch (j?.type) {
    case 'PrideRest': return !grown(w, e) ? 'Entre tanta panza tibia se duerme bien.' : mates(w, e, 4).length ? 'Con este sol no hay apuro. Acá estamos todos.' : 'Hace calor. Me quedo a la sombra hasta que baje el sol.';
    case 'LionBack': return grown(w, e) ? 'Los míos quedaron lejos. Vuelvo con ellos.' : '¡Espérenme!';
    case 'LionRoam': return M.lost ? 'Perdí mi manada. Habrá que buscar otro lugar.' : f ? 'Estoy sola. En algún lado tiene que haber otras.' : 'Ya soy grande: me toca buscar una manada para mí.';
    case 'Roar': return 'Que se oiga hasta el otro lado: acá estamos nosotros.';
    case 'HeadRub': return 'Te conozco. Sos de los míos.';
    case 'LionLair': return 'Falta poco. Quiero un rincón tapado donde nadie me encuentre.';
    case 'NurseAunt': return 'Mamá no está, pero ella también tiene leche.';
    case 'TailPlay': return 'Esa cola se mueve... ¡es mía!';
    case 'LionDuel': return M.pride != null ? 'Este lugar tiene dueño. Que venga a sacármelo.' : 'Si le gano, la manada es mía.';
    case 'OustCub': return 'Esa cría es del que estaba antes.';
    case 'Hunt': return j.tired ? 'Corrí todo lo que pude. Se me fue.' : '';
  }
  return '';
}
// Para la ficha: con quiénes vive.
export function lionText(w, e, tick) {
  if (!isLion(w, e)) return '';
  const M = w.get(e, 'Brain').eth ?? {}, f = !male(w, e), all = mates(w, e);
  if (M.pride == null) return !grown(w, e) ? '' : all.length ? `Anda sin manada, con ${all.length === 1 ? 'un compañero' : `${all.length} compañeros`}.` : `Anda ${f ? 'sola' : 'solo'}, sin manada.`;
  const a = all.filter(o => grown(w, o)), F = a.filter(o => !male(w, o)).length, m = a.length - F, k = all.length - a.length, one = (n, s, p) => n === 1 ? `1 ${s}` : `${n} ${p}`;
  const list = [F && one(F, 'leona', 'leonas'), m && one(m, 'macho', 'machos'), k && one(k, 'cría', 'crías')].filter(Boolean), txt = list.length > 1 ? `${list.slice(0, -1).join(', ')} y ${list.at(-1)}` : list[0];
  const took = M.tookAt != null && !f ? ` Se quedó con esta manada hace ${Math.max(1, Math.round((tick - M.tookAt) / TPD))} ${Math.round((tick - M.tookAt) / TPD) > 1 ? 'días' : 'día'}.` : '';
  return txt ? `Vive en una manada con ${txt}.${took}` : `De su manada queda ${f ? 'ella sola' : 'él solo'}.`;
}
