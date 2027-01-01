// El unicornio, como lo contaron (y no como el de los juguetes):
// · Ctesias (400 a. C.) y Eliano: un asno salvaje de la India, grande como un caballo. Arranca despacio y cuanto más corre más rápido va: ningún caballo
//   lo alcanza. Pelea con el cuerno, a patadas y a mordiscos. No abandona a la cría. El que toma de su cuerno queda a salvo del veneno.
// · Eliano: la voz más fuerte y destemplada de todas. Manso con los demás animales, arisco con los suyos; anda solo por los campos, y solo
//   en su época se junta con una hembra y pastan lado a lado. A uno grande nunca lo agarró nadie.
// · El Fisiólogo y los bestiarios de la Edad Media: los animales esperan en la orilla hasta que mete el cuerno y limpia el agua. Se acerca a una
//   muchacha sentada, le apoya la cabeza en la falda y se duerme. Su enemigo es el león, que se pone detrás de un árbol para que se le clave el cuerno.
// Acá nada lo obliga: cada unicornio decide si se arrima, si se planta o si corre; la muchacha decide si se sienta o sigue con lo suyo.
import { armsLength, slide } from './fight-moves.js?v=898';
import { phaseOf } from '../core/calendar.js?v=898';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { drinkableNear } from '../world/lakes.js';
import { feel } from '../world/feelings.js';
import { nameOf } from '../world/family.js';
import { dislike } from '../world/habitat.js';
import { fightBack } from './fight.js';
import { tileOf, threatNear } from './senses.js';
import { mindOf, remember } from './mind.js';
import { memoOf, count, treeBy } from './ethology.js';
import { waterFor } from './utility.js';
import { goTo, walking } from './meerkats.js';
import { uniSights, afterUni } from '../world/unicorn-folk.js?v=898';
import { slayer } from '../world/unicorn-curse.js?v=898';
import { pardonScore } from './jobs/unicorn-curse-jobs.js?v=898';

const isU = (w, e) => w.get(e, 'Species')?.id === 'unicorn';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), at = (w, e) => w.get(e, 'Position');
const grown = (w, e) => lifeStage(w, e) !== 'young', fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const alive = (w, e) => e != null && w.has(e, 'Health') && !w.has(e, 'Carcass');
const kin = (w, a, b) => w.get(a, 'Family')?.mother === b || w.get(b, 'Family')?.mother === a;
function* herd(w) { for (const e of w.query('Species', 'Health', 'Brain')) if (isU(w, e) && !w.has(e, 'Carcass')) yield e; }
const foalOf = (w, e) => { for (const o of herd(w)) if (w.get(o, 'Family')?.mother === e && !grown(w, o) && dist(at(w, o), at(w, e)) < 10) return o; return null; };
const season = tick => SPECIES.unicorn.mateSeasons.includes(phaseOf(tick));

// ---- el agua limpia ----
const WIDE = 6, LASTS = 0.8 * TPD, HARD = new Set(['peste', 'mutageno', 'zombie']);   // hasta dónde queda limpia y cuánto dura. La peste, el Mutágeno y el virus zombie no se van así: para eso está el Antídoto
export const pureAt = (grid, x, y, tick) => (grid.pure ?? []).find(q => tick < q.until && Math.hypot(q.x - x, q.y - y) < WIDE) ?? null;
// Lo que el agua limpia le saca a ese: el veneno entero, y la mitad de la enfermedad por vez. Devuelve si tenía algo.
export function wash(w, e, tick) {
  const h = w.get(e, 'Health'), v = w.get(e, 'Vital'), s = w.get(e, 'Sick'); let did = null;
  if (h?.venom > 0.5) { h.venom = 0; did = 'veneno'; }
  if (v?.ill && !HARD.has(v.ill.k)) { did ??= 'mal'; v.ill.sev -= 0.5; if (v.ill.sev <= 0) { (v.imm ??= {})[v.ill.k] = tick + 10 * TPD; v.ill = null; } }
  if (s && !HARD.has(s.kind)) { did ??= 'mal'; s.severity = Math.max(0.01, s.severity - 0.5); }
  return did;
}
const ails = (w, e) => w.get(e, 'Health')?.venom > 0.5 || (w.get(e, 'Vital')?.ill?.sev > 0.12 && !HARD.has(w.get(e, 'Vital').ill.k)) || (w.get(e, 'Sick')?.severity > 0.12 && !HARD.has(w.get(e, 'Sick').kind));
// Tomó en una orilla limpia (lo llaman los trabajos de tomar agua).
export function drankAt(ctx, e) {
  const { w, grid, tick, rng } = ctx; if (!grid.pure?.length) return;
  const p = at(w, e), q = pureAt(grid, p.x, p.y, tick); if (!q || isU(w, e)) return;
  q.n = (q.n ?? 0) + 1; const did = wash(w, e, tick); if (!did) return;
  count(grid, 'unicornioCura'); burst(p.x, p.y - 0.5, 'heal', rng); feel(w, e, 'alegria', did === 'veneno' ? 'el agua limpia le sacó el veneno' : 'el agua limpia le hizo bien', tick, 300);
}
// El enfermo o el envenenado que tiene cerca un agua limpia puede ir a tomar: la huele distinta. Va o no según cómo esté y su curiosidad.
export function pureScores(ctx, e, o) {
  const { w, grid, tick } = ctx; if (!grid.pure?.length || o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || !ails(w, e)) return;
  const b = w.get(e, 'Brain'), p = at(w, e), on = b.job?.type === 'PureDrink'; if (isU(w, e) || b.asleep || b.inside || b.inDen || w.get(e, 'Livestock')?.penned || (!on && tick < (b.pureAt ?? 0))) return;
  const q = grid.pure.find(q => tick < q.until && Math.hypot(q.x - p.x, q.y - p.y) < 16); if (!q) return;
  o.PureDrink = on ? 1.2 : 0.55 + 0.35 * mindOf(w, e).curious + (w.get(e, 'Health')?.venom > 0.5 ? 0.6 : 0);
}
// Cada tanto: el agua que se vuelve a ensuciar, y lo que mejora a las criaturas chicas que andan por esa orilla.
export function unicornSystem(w, grid, tick, rng = Math.random) {
  if (tick % 10 === 3) uniSights(w, grid, tick);                          // la gente que lo ve (world/unicorn-folk.js)
  if (!grid.pure?.length || tick % 20) return;
  grid.pure = grid.pure.filter(q => tick < q.until);
  for (const q of grid.pure) {
    if (rng() < 0.25) burst(q.wx + 0.5 + (rng() - 0.5) * 2, q.wy + 0.4 + (rng() - 0.5), 'grace', rng);
    for (const c of grid.critters ?? []) { const ill = c.vt?.ill; if (!ill || c.gone || HARD.has(ill.k) || Math.abs(c.x - q.x) > 3 || Math.abs(c.y - q.y) > 3) continue; ill.sev -= 0.03; if (ill.sev <= 0) { c.vt.ill = null; count(grid, 'unicornioCura'); burst(c.x, c.y - 0.3, 'heal', rng); } }
  }
}

// ---- con quién se arrima ----
const BUSY = new Set(['HuntGame', 'Hunt', 'Defend', 'Flee', 'FleeFire', 'Hide', 'Rescue', 'Sleep', 'Labor', 'SitLap', 'March', 'Train', 'Extinguish', 'Stand', 'Repel']);
// Una mujer tranquila y sola: sin nadie al lado, sin armas en la mano y sin apuro. Se fija en cómo es, y prefiere a la que ya conoce.
function gentle(ctx, e) {
  const { w, tick } = ctx, p = at(w, e), M = memoOf(w.get(e, 'Brain')); let best = null, top = 0;
  for (const o of w.query('Person', 'Brain', 'Health')) {
    if (!fem(w, o) || lifeStage(w, o) !== 'adult' || w.has(o, 'Carcass') || w.has(o, 'Soldier') || slayer(w, o)) continue;
    const q = at(w, o), d = dist(p, q), b = w.get(o, 'Brain'); if (d > 18 || b.asleep || b.inside || b.mad || b.canoe != null || b.aware || BUSY.has(b.job?.type) || w.get(o, 'Mover')?.swim || b.lapNo > tick) continue;
    let crowd = 0; for (const x of w.query('Person', 'Brain')) if (x !== o && dist(at(w, x), q) < 3.5) crowd++;
    const m = mindOf(w, o), v = 0.5 + 0.4 * (1 - m.nervous) + (M.girl === o ? 0.8 : 0) - crowd * 0.3 - d * 0.02; if (v > top) { top = v; best = o; }
  }
  return top > 0.45 ? best : null;
}
// La muchacha: ¿se sienta con él o sigue con lo suyo? Lo decide una vez, con su carácter y lo que le hace falta.
export function lapScores(ctx, e, S) {
  const { w, tick, rng } = ctx, b = w.get(e, 'Brain'), L = b.lapBy, job = b.job?.type; if (!L) return;
  const near = alive(w, L.e) && (job === 'SitLap' || w.get(L.e, 'Brain').job?.type === 'SeekLap') && dist(at(w, L.e), at(w, e)) < 7, n = w.get(e, 'Needs');
  if (!near || tick > L.until && job !== 'SitLap' || S.Flee > 0 || S.FleeFire > 0 || S.Hide > 0) { b.lapBy = null; return; }
  if (job === 'SitLap') { S.SitLap = Math.min(n.hunger, n.thirst ?? 1) < 0.15 ? 0 : 2; return; }
  if (L.yes == null) {
    const m = mindOf(w, e), pal = b.lapPal === L.e ? 0.35 : 0, low = Math.min(n.hunger, n.thirst ?? 1, n.energy);
    L.yes = low > 0.3 && rng() < 0.3 + 0.35 * m.curious + 0.3 * (1 - m.nervous) + pal - (b.job?.carry ? 0.3 : 0); if (!L.yes) { b.lapNo = tick + 0.5 * TPD; count(ctx.grid, 'unicornioLeDicenNo'); }
  }
  if (L.yes) S.SitLap = 1.6;
}

// ---- lo que le pasa por la cabeza ----
// ¿Se planta o corre? Lo decide una vez por susto. Contra el león casi siempre embiste; la madre con su cría, también.
function stands(ctx, e, M, who) {
  const { w, tick, rng } = ctx; if (M.stood && tick < M.stood.until) return M.stood.yes;
  const m = mindOf(w, e), h = w.get(e, 'Health'), yes = h.hp > h.max * 0.35 && rng() < 0.3 + 0.45 * m.bold - 0.15 * m.nervous + (who === 'lion' ? 0.3 : 0) + (foalOf(w, e) != null ? 0.4 : 0);
  M.stood = { yes, until: tick + 500 }; return yes;
}
// El otro unicornio grande que tiene demasiado cerca.
function crowding(w, e) { let best = null, bd = foalOf(w, e) != null ? 9 : 6; for (const o of herd(w)) { if (o === e || !grown(w, o) || kin(w, e, o)) continue; const d = dist(at(w, o), at(w, e)); if (d < bd) { bd = d; best = o; } } return best; }
const mateBy = (w, e) => { let best = null, bd = 30; for (const o of herd(w)) { if (o === e || !grown(w, o) || kin(w, e, o) || fem(w, o) === fem(w, e)) continue; const d = dist(at(w, o), at(w, e)); if (d < bd) { bd = d; best = o; } } return best; };

export function unicornScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, adult = grown(w, e), p = at(w, e);
  if (o.FleeFire > 0 || w.has(e, 'Livestock')) return;
  const t = o.Flee > 0 || job === 'HornCharge' ? threatNear(w, e) : null, who = t && w.get(t.e, 'Species')?.id;
  if (adult && (job === 'HornCharge' && b.job.stuck > 0 || t && (!w.has(t.e, 'Person') || afterUni(w, t.e, e) && w.get(e, 'Health').hp < w.get(e, 'Health').max) && (t.d < 7 || job === 'HornCharge') && stands(ctx, e, M, who))) { for (const k in o) o[k] = 0; o.HornCharge = 4; return; }
  if (o.Flee > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9) return;
  // Antes de tomar limpia el agua con el cuerno. Si esa orilla ya está limpia, toma y listo.
  if (adult && o.Drink > 0) { const q = waterFor(ctx, e); if (q && !pureAt(grid, q[0], q[1], tick)) { o.DipHorn = o.Drink + 0.05; o.Drink = 0; } } else if (job === 'DipHorn') o.DipHorn = 0.9;
  const fine = n.hunger > 0.4 && (n.thirst ?? 1) > 0.3 && n.energy > 0.2 && !b.aware && !clock.isNight; if (!adult) return;
  if (fine && pardonScore(ctx, e, o, M)) return;                         // le están pidiendo perdón (world/unicorn-curse.js)
  if (job === 'LapRest') { o.LapRest = Math.min(n.hunger, n.thirst ?? 1) < 0.15 ? 0 : 1.6; o.Sleep = 0; return; }
  if (M.lap != null) { o.LapRest = 1.6; return; }
  if (job === 'SeekLap') o.SeekLap = fine ? 1.1 : 0;
  else if (fine && tick >= (M.lapAt ?? 0)) { const g = gentle(ctx, e); if (g != null) o.SeekLap = 0.45 + 0.3 * mindOf(w, e).curious; else M.lapAt = tick + 90; }
  if (season(tick)) { if (fine && tick >= (M.sideAt ?? 0)) { const q = mateBy(w, e); if (q != null && dist(at(w, q), p) > 2.5) o.SideBySide = 0.5; else M.sideAt = tick + 60; } return; }
  if (job === 'AloneAgain' || tick >= (M.apartAt ?? 0)) { const c = job === 'AloneAgain' ? 1 : crowding(w, e); if (c != null) o.AloneAgain = job === 'AloneAgain' ? 0.7 : 0.5; else M.apartAt = tick + 40; }
}

const facing = (p, x) => { if (Math.abs(x - p.x) > 0.05) p.face = x > p.x ? 1 : -1; };
// Una orilla con el agua al costado, para que se lo vea meter el cuerno: la más cercana a la que ya conoce.
function bank(grid, q) {
  if (!q) return null; const wet = (x, y) => grid.inside(x, y) && grid.lakeWet?.[y * grid.w + x]; let best = q, bd = 7;
  for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const x = q[0] + a, y = q[1] + b, d = Math.hypot(a, b); if (d < bd && grid.inside(x, y) && grid.passable(x, y, false) && !wet(x, y) && !grid.tree[y * grid.w + x] && (wet(x + 1, y) && wet(x + 2, y) || wet(x - 1, y) && wet(x - 2, y))) { bd = d; best = [x, y]; } }
  return best;
}
export const UNICORN_JOBS = {
  DipHorn: {
    label: 'Va a limpiar el agua con el cuerno',
    start(ctx, e, job) { const q0 = waterFor(ctx, e), q = bank(ctx.grid, q0); job.t = 0; job.ok = !!q && (goTo(ctx, e, q[0], q[1], { maxNodes: 6000 }) || goTo(ctx, e, q0[0], q0[1], { maxNodes: 6000 })); if (!job.ok) ctx.w.get(e, 'Brain').water = null; },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, p = at(w, e), [x, y] = tileOf(p);
      if (!job.t) {                                                      // dónde queda el agua desde la orilla
        if (!drinkableNear(grid, x, y)) { w.get(e, 'Brain').water = null; return 'FAIL'; }
        const wet = (a, b) => grid.inside(x + a, y + b) && grid.lakeWet?.[(y + b) * grid.w + x + a], s = [[1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 1], [0, -1]].find(([a, b]) => wet(a, b)) ?? [0, 0]; job.wx = x + s[0]; job.wy = y + s[1]; if (s[0]) p.face = s[0]; job.side = s[1] ? 0 : s[0];
      }
      if (job.side) slide(ctx, e, x + 0.5 + job.side * 0.32, p.y, 0.02);      // hasta el borde mismo
      job.label = 'Mete el cuerno en el agua y la limpia'; job.t++;
      if (job.t % 24 === 10) { burst(job.wx + 0.5, job.wy + 0.4, 'splash', rng); burst(job.wx + 0.5, job.wy + 0.2, 'grace', rng); }
      if (job.t < 110) return 'RUNNING';
      (grid.pure ??= []).push({ x: p.x, y: p.y, wx: job.wx, wy: job.wy, until: tick + LASTS, by: e, n: 0 }); count(grid, 'unicornioLimpia'); remember(w.get(e, 'Brain'), 'water', x, y, tick, 1); w.get(e, 'Brain').nextThink = tick; return 'DONE';
    },
  },
  PureDrink: {                                                             // (lo hace cualquiera que esté enfermo o envenenado)
    label: 'Va a tomar del agua que limpió el unicornio',
    start(ctx, e, job) { const { w, grid, tick } = ctx, p = at(w, e), q = (grid.pure ?? []).filter(q => tick < q.until).sort((a, b) => dist(a, p) - dist(b, p))[0]; job.t = 0; job.ok = !!q && (Math.hypot(q.x - p.x, q.y - p.y) < 1.2 || goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { maxNodes: 2500 }) || goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 2500 })); if (q) job.wx = q.wx; },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      const n = ctx.w.get(e, 'Needs'); if (!job.t) facing(at(ctx.w, e), job.wx + 0.5); job.label = 'Toma del agua que limpió el unicornio'; if (n) n.thirst = Math.min(1, (n.thirst ?? 1) + 0.012);
      if (++job.t < 50) return 'RUNNING'; drankAt(ctx, e); return 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').pureAt = ctx.tick + 500; },
  },
  // Se acerca despacio, se queda a unos pasos y mira. Si ella se sienta, va.
  SeekLap: {
    label: 'Mira de lejos a una muchacha tranquila',
    start(ctx, e, job) { const g = gentle(ctx, e); job.who = g; job.t = 0; job.at = 0; job.ok = g != null; },
    step(ctx, e, job) {
      const { w, tick } = ctx, o = job.who; if (!job.ok || !alive(w, o) || ++job.t > 1400) return 'FAIL';
      const p = at(w, e), q = at(w, o), d = dist(p, q), B = w.get(o, 'Brain'); if (B.inside || B.asleep || B.lapNo > tick) { memoOf(w.get(e, 'Brain')).shy = tick; return 'FAIL'; }
      job.label = `Se acerca despacio a ${nameOf(w, o)}`;
      if (B.job?.type === 'SitLap' && B.job.who === e) { if (!walking(ctx, e)) { w.get(e, 'Brain').nextThink = tick; job.go = true; return 'DONE'; } return 'RUNNING'; }
      if (d < 4.2) { ctx.w.get(e, 'Mover').path.length = 0; facing(p, q.x); if (B.lapBy?.e !== e) { B.lapBy = { e, until: tick + 260 }; B.nextThink = tick; job.ask = job.t; } else if (job.t - job.ask > 250) return 'FAIL'; job.label = `Mira a ${nameOf(w, o)}, a unos pasos`; return 'RUNNING'; }
      if (tick >= job.at || !walking(ctx, e)) { job.at = tick + 40; if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 2500 })) return 'FAIL'; }
      return 'RUNNING';
    },
    end(ctx, e, job) { const M = memoOf(ctx.w.get(e, 'Brain')); if (job.go) M.lap = job.who; else M.lapAt = ctx.tick + 0.35 * TPD; },
  },
  LapRest: {
    label: 'Se echa al lado y le apoya la cabeza en la falda',
    start(ctx, e, job) { const M = memoOf(ctx.w.get(e, 'Brain')); job.who = M.lap; job.t = 0; job.seat = true; job.ok = job.who != null; M.lap = null; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, o = job.who, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'); if (!job.ok || !alive(w, o)) return 'FAIL';
      const J = w.get(o, 'Brain').job; if (J?.type !== 'SitLap') return job.zz ? 'DONE' : 'FAIL';
      const p = at(w, e), q = at(w, o), side = J.side ?? (J.side = p.x >= q.x ? 1 : -1), tx = q.x + side * REACH * (w.get(e, 'Genes')?.size ?? 1), ty = q.y + 0.04;
      if (!job.lie) {
        if (++job.t > 400) return 'FAIL';
        if (dist(p, { x: tx, y: ty }) > 0.07) { w.get(e, 'Mover').path.length = 0; const d = dist(p, { x: tx, y: ty }); if (d > 1.6) { if (!goTo(ctx, e, Math.floor(tx), Math.floor(ty), { maxNodes: 900 })) return 'FAIL'; return 'RUNNING'; } p.face = tx > p.x ? 1 : -1; slide(ctx, e, tx, ty, 0.03); return 'RUNNING'; }
        p.face = -side; job.lie = true; J.lap = true; job.t = 0; job.long = 320 + rng() * 260; b.resting = true; return 'RUNNING';
      }
      p.face = -side; b.resting = true; job.t++;
      const M = memoOf(b), pet = w.get(o, 'Person')?.name ?? 'ella';
      job.label = job.zz ? `Duerme con la cabeza en la falda de ${pet}` : `Apoya la cabeza en la falda de ${pet}`;
      if (!job.zz && job.t > 90) {
        job.zz = true; count(grid, 'unicornioFalda'); if (M.girl !== o) (grid.uniNews ??= []).push(`Un unicornio apoyó la cabeza en la falda de ${nameOf(w, o)} y se quedó dormido`); M.girl = o; w.get(o, 'Brain').lapPal = e;
        feel(w, e, 'alegria', `se durmió en la falda de ${pet}`, tick, 400); feel(w, o, 'alegria', 'un unicornio se le durmió en la falda', tick, TPD / 4); burst(q.x, q.y - 1.1, 'heart', rng);
      }
      if (job.zz) { if (n.sleep != null) n.sleep = Math.min(1, n.sleep + 0.0006); n.energy = Math.min(1, n.energy + 0.0008); }
      return job.t > job.long ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.resting = false; memoOf(b).lapAt = ctx.tick + (0.7 + 0.6 * ctx.rng()) * TPD; },
  },
  // La persona: se sienta en el suelo y se queda quieta mientras él duerme.
  SitLap: {
    label: 'Se sienta despacio: hay un unicornio mirándola',
    start(ctx, e, job) { const { w } = ctx, L = w.get(e, 'Brain').lapBy; job.t = 0; job.wait = 0; job.who = L?.e; job.sit = job.seat = true; w.get(e, 'Mover').path.length = 0; if (alive(w, L?.e)) { const p = at(w, e), q = at(w, L.e), x = Math.floor(p.x), y = Math.floor(p.y), ok = s => ctx.grid.inside(x + s, y) && ctx.grid.passable(x + s, y) && !ctx.grid.blocked[y * ctx.grid.w + x + s], s = q.x >= p.x ? 1 : -1; job.side = ok(s) ? s : ok(-s) ? -s : 0; } },
    step(ctx, e, job) {
      const { w } = ctx, u = job.who; if (!alive(w, u) || !job.side) return 'FAIL';
      const p = at(w, e), J = w.get(u, 'Brain').job; p.face = job.side; p.dir = 'side'; job.t++;
      if (job.lap && J?.type !== 'LapRest') return 'DONE';
      if (!job.lap) { if (J?.type !== 'SeekLap' && J?.type !== 'LapRest' && ++job.wait > 60 || job.t > 700) return 'FAIL'; return 'RUNNING'; }
      job.label = J.zz ? 'Quietita: tiene un unicornio dormido en la falda' : 'Un unicornio le apoyó la cabeza en la falda';
      return 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.lapBy = null; b.lapNo = ctx.tick + (job.lap ? 0.6 : 0.3) * TPD; },
  },
  // En su época, y solo ahí: pasta al lado del otro.
  SideBySide: {
    label: 'En su época: se arrima a pastar al lado de otro',
    start(ctx, e, job) { const { w } = ctx, q = mateBy(w, e); job.who = q; job.ok = q != null && goTo(ctx, e, ...tileOf(at(w, q)), { adjacent: true, maxNodes: 3000 }); },
    step(ctx, e, job) { if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING'; count(ctx.grid, 'unicornioPareja'); return 'DONE'; },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).sideAt = ctx.tick + 150; },
  },
  AloneAgain: {
    label: 'Se aleja: le gusta andar solo',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, o = crowding(w, e), p = at(w, e), q = o != null ? at(w, o) : null; job.ok = false; if (!q) return;
      if (rng() < 0.5) { floatText(p.x, p.y - 1.7, '¡Hrronk!'); job.label = 'Le resopla al otro: que se corra'; w.get(o, 'Brain').nextThink = ctx.tick; }
      const a0 = Math.atan2(p.y - q.y, p.x - q.x), [x, y] = tileOf(p); for (let k = 0; k < 10 && !job.ok; k++) { const a = a0 + (rng() - 0.5) * (1 + k * 0.4), tx = Math.round(x + Math.cos(a) * 11), ty = Math.round(y + Math.sin(a) * 11); if (grid.inside(tx, ty) && !dislike(grid, 'unicorn', x, y, tx, ty, w.get(e, 'Brain').likes)) job.ok = goTo(ctx, e, tx, ty, { maxNodes: 700 }); }
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).apartAt = ctx.tick + 400; },
  },
  // Embiste con el cuerno al que lo quiere cazar (a una persona, recién cuando ya lo hirió). El león, si tiene un árbol al lado, a veces se pone detrás, y el cuerno queda clavado.
  HornCharge: {
    label: '¡Baja el cuerno y embiste!',
    start(ctx, e, job) { const { w, grid } = ctx, p = at(w, e); job.t = 0; job.far = 0; job.stuck = 0; job.next = ctx.tick + 12; job.move = 'hook'; w.get(e, 'Mover').path.length = 0; count(grid, 'unicornioEmbiste'); floatText(p.x, p.y - 1.8, '¡Hiiooonk!'); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), M = memoOf(w.get(e, 'Brain')), h = w.get(e, 'Health'), mv = w.get(e, 'Mover'); job.t++;
      if (job.stuck > 0) { mv.path.length = 0; job.label = 'Se le clavó el cuerno en un árbol: tira para sacarlo'; if (job.stuck % 20 === 0) burst(job.tx + 0.5, job.ty - 0.4, 'leaf', rng); if (--job.stuck > 0) return 'RUNNING'; floatText(p.x, p.y - 1.8, '¡Hrronk!'); M.stood = null; return 'DONE'; }
      if (h.hp < h.max * 0.3 || job.t > 900) { M.stood = { yes: false, until: tick + 500 }; return 'DONE'; }   // muy lastimado: ahora sí, corre
      const t = threatNear(w, e); if (!t) return ++job.far > 30 ? 'DONE' : 'RUNNING';
      job.far = 0; const f = t.e, q = at(w, f), d = dist(p, q), L = armsLength(w, e, f) + 0.25, B = w.get(f, 'Brain'), gone = B?.job?.type === 'Retreat' || B?.job?.type === 'Flee' || tick < (B?.retreat?.until ?? 0); job.foe = f;
      if (gone && d > 3) { M.stood = null; return 'DONE'; }              // ya se va: no lo persigue
      if (d > L + 0.5) {                                                 // corre derecho a él, cada vez más rápido
        if (!walking(ctx, e) || tick >= (job.at ?? 0)) { job.at = tick + 15; if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 900 })) return 'FAIL'; } mv.run = true; job.next = Math.max(job.next, tick + 7); return 'RUNNING';
      }
      mv.path.length = 0; mv.run = false; facing(p, q.x); slide(ctx, e, q.x - p.face * L, q.y, 0.04); job.label = 'Lo enfrenta con el cuerno';
      if (tick < job.next) return 'RUNNING';
      const id = w.get(f, 'Species').id, i = id === 'lion' ? treeBy(grid, ...tileOf(q), 2, () => true) : -1;
      if (i >= 0 && rng() < 0.18 + 0.3 * mindOf(w, f).curious) {          // el león lo esquivó y se puso detrás del árbol
        job.tx = i % grid.w; job.ty = (i / grid.w) | 0; facing(p, job.tx + 0.5); job.stuck = 130; job.hitAt = tick; job.did = 'ram'; count(grid, 'unicornioClavado'); floatText(q.x, q.y - 1, '¡Lo esquivó detrás del árbol!'); burst(job.tx + 0.5, job.ty - 0.3, 'wood', rng); return 'RUNNING';
      }
      const r = fightBack(w, rng, tick, f, e, { cornered: true }); job.hitAt = tick; job.did = job.move; job.move = rng() < 0.6 ? 'hook' : rng() < 0.6 ? 'ram' : 'stomp'; job.next = tick + 30 + rng() * 14;
      if (r) { burst(q.x, q.y, 'dust', rng); count(grid, `unicornioGolpea_${id}`); if (r.dead) { count(grid, 'unicornioMata'); return 'DONE'; } if (r.quit && B) { B.retreat = { x: p.x, y: p.y, until: tick + 260 }; B.packHunt = null; (B.cooldown ??= {}).Hunt = tick + 900; remember(B, 'danger', p.x, p.y, tick, 0.6, 'unicorn'); B.nextThink = tick; count(grid, 'unicornioLoCorre'); } }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};
export const REACH = 0.86;                                                // a cuánto se echa para que la cabeza le quede en la falda

// Cuanto más corre, más rápido va (ai/vitality.js): arranca pesado y a los segundos no lo alcanza nadie.
export function rush(m, run) { m.rush = run ? Math.min(1, (m.rush ?? 0) + 0.008) : 0; return run ? 0.72 + 0.6 * m.rush : 1; }

export function unicornThought(w, e) {
  if (!isU(w, e)) return ''; const j = w.get(e, 'Brain').job;
  switch (j?.type) {
    case 'DipHorn': return 'Esta agua no está limpia. Ya la arreglo.';
    case 'SeekLap': return 'Ella no hace ruido. ¿Me dejará acercarme?';
    case 'LapRest': return j.zz ? 'Mmm...' : 'Acá no me va a pasar nada.';
    case 'SideBySide': return 'Por unos días, no me molesta la compañía.';
    case 'AloneAgain': return 'Este campo es chico para dos. Yo me voy por mi lado.';
    case 'HornCharge': return j.stuck > 0 ? '¡El cuerno! ¡No sale!' : foalOf(w, e) != null ? '¡A la cría no la toca nadie!' : 'Que venga. Tengo con qué recibirlo.';
  }
  return '';
}
export function lapThought(w, e) { const j = w.get(e, 'Brain')?.job; return j?.type === 'PureDrink' ? 'Donde metió el cuerno, el agua cura. Eso dicen.' : j?.type !== 'SitLap' ? '' : j.lap ? 'No me muevo. Nadie me lo va a creer.' : 'Un unicornio... Si me siento despacio, capaz que viene.'; }
export function unicornText(w, e) {
  if (!isU(w, e)) return null; const M = memoOf(w.get(e, 'Brain')), g = alive(w, M.girl) ? w.get(M.girl, 'Person')?.name : null;
  return `Anda a solas y es manso con los demás animales. Limpia el agua con el cuerno antes de tomar.${g ? ` Se durmió en la falda de ${g}, y se acuerda.` : ''}`;
}
