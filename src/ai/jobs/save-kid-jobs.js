// Alzar a un chico para sacarlo de un peligro (cómo se carga a otro: world/carry.js).
// Un chico está en peligro si tiene cerca una fiera, un enemigo, el fuego, la lava o la gran ola. El grande que lo ve o lo oye gritar decide: pesa cuánto lo quiere
// (un hijo, casi todo), su coraje, lo compañero que es y lo lejos que está, contra el miedo que le da ese peligro. Corre, lo alza y se lo lleva a upa: adentro de su casa
// si llega antes que el peligro, y si no, lejos. El chico grita y patalea si se lo quiere llevar alguien a quien le tiene miedo.
import { saved } from '../../world/renown.js?v=935';
import { TICKS_PER_DAY } from '../../core/time.js';
import { lifeStage } from '../../entities/spawn.js';
import { floatText } from '../../core/fx.js';
import { heldBy, lift, putDown } from '../../world/carry.js?v=935';
import { feel } from '../../world/feelings.js';
import { nameOf } from '../../world/family.js';
import { fireNear } from '../../world/fire.js';
import { hostilesNear } from '../../world/military.js?v=935';
import { opinion } from '../../world/social.js';
import { lavaNear } from '../../world/volcano.js';
import { inPath, waveWay } from '../../world/wave-mind.js?v=935';
import { beside, homeOf } from '../bedtime.js';
import { careFor } from '../human-mind.js?v=935';
import { mindOf } from '../mind.js';
import { escapePath, findPath } from '../pathfinding.js';
import { threatNear, tileOf } from '../senses.js';
import { thanks, upTo } from './carry-jobs.js?v=935';
import { goTo } from './ethology-jobs.js';

const EYES = 11, KIN = 20, GRAB = 7, LOAD = 0.88;                          // desde dónde lo nota cualquiera y desde dónde su familia; lo que tarda en alzarlo; lo que pesa un chico
const FEAR = { fiera: 0.45, enemigo: 0.55, fuego: 0.5, lava: 0.55, ola: 0.6 };
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const at = (w, e) => w.get(e, 'Position'), gap = (w, a, b) => Math.hypot(at(w, a).x - at(w, b).x, at(w, a).y - at(w, b).y), first = (w, e) => nameOf(w, e).split(' ')[0];
const spot = (grid, i) => ({ x: i % grid.w + 0.5, y: Math.floor(i / grid.w) + 0.5 });

// Qué lo amenaza: { k, x, y, e } o null. near: más lejos ya no cuenta.
export function perilOf(ctx, c, near = 6.5) {
  const { w, grid, tick } = ctx, p = at(w, c);
  let i = fireNear(grid, p.x, p.y, 3.5); if (i >= 0) return { k: 'fuego', ...spot(grid, i) };
  i = lavaNear(grid, p.x, p.y, 3); if (i >= 0) return { k: 'lava', ...spot(grid, i) };
  if (grid.wave && inPath(grid, p.x, p.y)) return { k: 'ola', x: grid.wave.x, y: grid.wave.y };
  const t = threatNear(w, c); if (t && w.has(t.e, 'Position') && gap(w, c, t.e) < near) return { k: w.has(t.e, 'Person') ? 'enemigo' : 'fiera', x: at(w, t.e).x, y: at(w, t.e).y, e: t.e };
  let best = null, bd = near; for (const f of hostilesNear(w, ctx.village, tick, grid)) { const d = f !== c && w.has(f, 'Position') ? gap(w, c, f) : 99; if (d < bd) { bd = d; best = f; } }
  return best != null ? { k: w.has(best, 'Person') ? 'enemigo' : 'fiera', x: at(w, best).x, y: at(w, best).y, e: best } : null;
}
// Los chicos en peligro de este pueblo (se junta una vez para todos).
const seen = new Map();
function inPeril(ctx) {
  const { w, tick } = ctx, key = ctx.village?.id ?? -1, L = seen.get(key); if (L && L.w === w && tick >= L.at && tick - L.at < 8) return L.list;
  const list = [];
  for (const c of w.query('Person', 'Brain', 'Health', 'Position')) {
    if (lifeStage(w, c) !== 'young' || (w.get(c, 'Home')?.village ?? -1) !== key || w.has(c, 'Carcass')) continue;
    const b = w.get(c, 'Brain'), m = w.get(c, 'Mover'); if (b.inside || b.borne || b.silk || b.nb || b.job?.type === 'InArms' || b.mad?.z || b.mutant || m.aloft || m.washed || m.swim) continue;   // a los que ya tiene la madre en brazos no hay que alzarlos
    const D = perilOf(ctx, c); if (D) list.push({ c, D });
  }
  seen.set(key, { w, at: tick, list }); return list;
}
const parent = (w, e, c) => { const m = w.get(c, 'Family')?.mother; return m === e || (m != null && w.get(m, 'Family')?.partner === e); };
const caring = (w, e, c) => Math.max(careFor(w, e, c), parent(w, e, c) ? 0.8 + 0.4 * Math.max(0, opinion(w, e, c)) : 0);
// Cuánto se anima a ir por ese chico. Más de 0.5: va.
export function nerve(w, e, c, D) {
  const m = mindOf(w, e), h = w.get(e, 'Health'), d = gap(w, e, c);
  return 0.15 + 0.75 * caring(w, e, c) + 0.35 * m.social + 0.55 * m.bold - FEAR[D.k] * (1.25 - m.bold) - (1 - h.hp / h.max) * 0.5 - d * 0.015;
}
export function saveScores(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), list = b.asleep ? null : inPeril(ctx); if (!list?.length || b.canoe != null || b.over || b.job?.aboard || b.job?.type === 'CarryHome' || tick < (b.cooldown?.Rescue ?? 0)) return;
  const h = w.get(e, 'Health'), m = w.get(e, 'Mover'); if (lifeStage(w, e) === 'young' || h.hp < h.max * 0.3 || m.aloft || m.swim || w.has(e, 'Pregnancy') && w.get(e, 'Pregnancy').lab || tick - (b.babe ?? -99) < 40) return;
  let best = null, top = 0.5;
  for (const { c, D } of list) {
    const O = w.get(c, 'Brain'), S0 = O?.saver; if (!O || O.borne || c === e || O.saverNo === e || (S0 != null && S0 !== e && w.get(S0, 'Brain')?.job?.who === c && !(parent(w, e, c) && gap(w, e, c) < gap(w, S0, c) - 3))) continue;   // ya va otro
    if (gap(w, e, c) > (caring(w, e, c) > 0.6 ? KIN : EYES)) continue;
    const v = nerve(w, e, c, D); if (v > top) { top = v; best = c; }
  }
  if (best != null) { b.saves = best; S.Rescue = 3.4 + 0.3 * Math.min(1, top - 0.5); }
}
// Mientras lo hace, ¿sigue? Con el chico en brazos casi nadie lo suelta.
export function saving(ctx, e) {
  const { w } = ctx, j = w.get(e, 'Brain').job, h = w.get(e, 'Health'), c = j.who; if (c == null || !w.has(c, 'Health')) return false;
  if (j.arms) return h.hp > h.max * (caring(w, e, c) > 0.6 ? 0.05 : 0.22);
  return h.hp > h.max * (caring(w, e, c) > 0.6 ? 0.2 : 0.4);
}
// Adónde se lo lleva: { hut } o { path }.
function shelter(ctx, e, c, D) {
  const { w, grid } = ctx, p = at(w, e), [x, y] = tileOf(p), dH = (q, d) => Math.hypot(q.x - d.x, q.y - d.y);
  if (D.k === 'ola') { const path = waveWay(grid, e, x, y, true); return path?.length ? { path } : null; }
  const burns = D.k === 'fuego' || D.k === 'lava';
  for (const h of new Set([homeOf(w, c), homeOf(w, e)])) {
    if (h == null) continue; const q = at(w, h), me = dH(p, q), it = dH(D, q);
    if (me > 26 || (burns ? it < 9 || fireNear(grid, q.x, q.y, 5) >= 0 : it < me + 1.5)) continue;   // el peligro llegaría primero
    const path = findPath(grid, x, y, ...tileOf(q), { adjacent: true, maxNodes: 9000 }); if (path && !path.some(([X, Y], i) => i > 0 && i < 12 && dH({ x: X + 0.5, y: Y + 0.5 }, D) < 1.6)) return { hut: h, path };
  }
  const want = burns ? 8 : 13, path = escapePath(grid, x, y, (X, Y) => Math.min(want, dH({ x: X + 0.5, y: Y + 0.5 }, D)), { maxNodes: 1600, want }); return path?.length ? { path } : null;
}

export const SAVE_KID_JOBS = {
  Rescue: {
    label: 'Corre a buscar a un chico',
    start(ctx, e, job) {
      const { w } = ctx, c = job.who = w.get(e, 'Brain').saves, D = c != null && w.has(c, 'Brain') ? perilOf(ctx, c) : null; job.t = job.trip = 0; job.ok = !!D; if (!D) return;
      job.D = D; job.phase = 'go'; w.get(c, 'Brain').saver = e; job.label = parent(w, e, c) ? `¡Corre a buscar a ${nameOf(w, c)}!` : `Corre a salvar a ${nameOf(w, c)}`; const p = at(w, e); floatText(p.x, p.y - 1, `¡${first(w, c)}!`, '#ffd36b', 'people');
      tally(ctx.grid, 'vaPorChico');
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), c = job.who; if (!job.ok || !w.has(c, 'Health') || ++job.t > 1200) return 'FAIL';
      const C = w.get(c, 'Brain'), q = at(w, c); m.run = true;
      if (job.phase === 'go') {
        if (C.inside || C.borne || C.job?.type === 'InArms') { tally(grid, 'chicoSeMetio'); return 'DONE'; }                                  // se metió solo en una casa, o ya lo alzó otro
        if (job.t % 20 === 0 && !(job.D = perilOf(ctx, c, 9))) { tally(grid, 'chicoYaPaso'); return 'DONE'; }                             // ya pasó
        if (gap(w, e, c) > 0.8) {
          if (gap(w, e, c) < 1.6) { if (job.near !== undefined && --job.near < 0) { /* no se le puede acercar más */ } else { if (job.near === undefined) job.near = 30; upTo(ctx, e, c); m.run = true; return 'RUNNING'; } }
          else { if (m.path.length && job.t % 12) return 'RUNNING'; if (!goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 5000 }) && ++job.trip > 4) return 'FAIL'; m.run = true; return 'RUNNING'; }
        }
        if (!parent(w, e, c) && opinion(w, c, e) < -0.35) { C.saverNo = e; C.nextThink = tick; tally(grid, 'chicoNoQuiere'); return 'FAIL'; }   // le tiene miedo: se escapa solo
        m.path.length = 0; job.phase = 'lift'; job.left = GRAB; job.act = 'pat';
      }
      if (job.phase === 'lift') {
        if (gap(w, e, c) > 1.7) { job.phase = 'go'; job.act = null; job.near = undefined; return 'RUNNING'; } if (--job.left > 0) return 'RUNNING';
        job.act = null; lift(w, e, c, 'hug', tick); job.arms = true; job.phase = 'plan'; job.trip = 0; tally(grid, 'alzaChico'); job.label = `Se lleva a upa a ${nameOf(w, c)}`;
      }
      if (heldBy(w, e) !== c) return 'DONE';
      m.haul = LOAD;
      if (job.phase === 'plan') {
        const D = perilOf(ctx, e, 10) ?? (job.trip ? null : job.D); if (!D || job.trip++ > 6) return done(ctx, e, job); const G = shelter(ctx, e, c, job.D = D); if (!G) return job.trip > 1 ? done(ctx, e, job) : 'FAIL';
        m.path = G.path; job.to = G.hut ?? null; job.phase = 'run'; return 'RUNNING';
      }
      if (job.phase === 'run') {
        if (m.path.length) { if (job.t % 25 === 0 && job.to == null) { const D = perilOf(ctx, e, 5); if (D && Math.hypot(D.x - job.D.x, D.y - job.D.y) > 4) job.phase = 'plan'; } return 'RUNNING'; }
        if (job.to != null && beside(w, e, job.to)) { m.run = false; m.haul = 0; b.inside = true; job.hut = job.to; job.phase = 'in'; job.left = 60 + Math.round(120 * (1 - mindOf(w, e).bold)); job.label = `A salvo en casa con ${nameOf(w, c)}`; return 'RUNNING'; }
        job.phase = 'plan'; return 'RUNNING';
      }
      m.haul = 0; if (--job.left > 0) return 'RUNNING';                                                          // adentro, abrazados hasta que pasa
      return done(ctx, e, job);
    },
    end(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), C = job.who != null && w.has(job.who, 'Brain') ? w.get(job.who, 'Brain') : null; m.haul = 0; m.run = false; job.act = null;
      if (job.arms) putDown(w, grid, e, tick); if (C) { if (C.saver === e) C.saver = undefined; if (b.inside) C.inside = false; }
      b.inside = false; job.arms = false; b.saves = undefined; (b.cooldown ??= {}).Rescue = tick + (job.done ? 40 : 120);
    },
  },
};
function done(ctx, e, job) {
  const { w, tick, grid, village: v } = ctx, c = job.who, fem = w.get(c, 'Sex')?.sex === 'F'; job.done = true; tally(grid, 'salvaChico'); saved(w, e);
  thanks(ctx, c, e, `sacó a ${first(w, c)} de un peligro`); feel(w, c, 'alegria', `${first(w, e)} l${fem ? 'a' : 'o'} salvó`, tick, 500);
  const what = { fiera: 'de una fiera', enemigo: 'de un enemigo', fuego: 'del fuego', lava: 'de la lava', ola: 'de la gran ola' }[job.D?.k] ?? 'de un peligro', mom = w.get(c, 'Family')?.mother;
  if (mom != null && mom !== e && w.has(mom, 'Brain')) thanks(ctx, mom, e, `salvó a ${first(w, c)}`);            // la madre tampoco se olvida
  if (v) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${nameOf(w, e)} alzó a ${nameOf(w, c)} y l${fem ? 'a' : 'o'} salvó ${what}` }); if (v.log.length > 30) v.log.shift(); }
  return 'DONE';
}
export function saveThought(w, e) {
  const j = w.get(e, 'Brain').job; if (j?.type !== 'Rescue' || j.who == null || !w.has(j.who, 'Person')) return ''; const o = first(w, j.who);
  return j.phase === 'in' ? `Ya está, ${o}. Acá no nos encuentra nadie.` : j.arms ? `¡Te tengo, ${o}! No mires para atrás.` : j.D?.k === 'fuego' ? `¡${o} está al lado del fuego! Lo saco.` : `¡${o}! ¡No te muevas, ya voy!`;
}
