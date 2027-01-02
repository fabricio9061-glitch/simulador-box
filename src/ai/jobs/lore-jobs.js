// Enseñar y aprender los saberes de una raza (world/race-lore.js). El que sabe camina al lado del que no sabe y le explica mientras trabaja; si nadie vivo lo
// sabe pero quedó tallado, alguien va y lo lee.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { lifeStage } from '../../entities/spawn.js';
import { carvedLost, headOf, keptIn, lessonFor, loreOf, pupilOf, studied } from '../../world/race-lore.js?v=937';
import { nameOf } from '../../world/family.js';
import { folkOf } from '../../world/alien-folk.js?v=937';

const goTo = (ctx, e, tx, ty) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { adjacent: true, maxNodes: 4000 }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };

// slab: la piedra donde están tallados, si la raza talla.
export function loreScores(ctx, e, S, slab = null) {
  const { w, tick, village: v } = ctx, b = w.get(e, 'Brain'), job = b.job?.type, cd = b.cooldown ?? {}, n = w.get(e, 'Needs'), hour = ctx.clock.hour, m = mindOf(w, e);
  if (lifeStage(w, e) === 'young' || n.hunger < 0.35 || (n.thirst ?? 1) < 0.3 || hour < 7 || hour > 19) return;
  if (job === 'TeachLore') S.TeachLore = 0.7;
  else if (b.lore && tick >= (cd.noTeachLore ?? 0)) { const o = pupilOf(w, v, e, folkOf(w, v)); if (o != null) S.TeachLore = 0.4 + m.social * 0.2 + (headOf(w, v) === e ? 0.15 : 0); }
  if (slab != null && (job === 'ReadLore' || (tick >= (cd.noReadLore ?? 0) && carvedLost(v).some(k => loreOf(v)[k].need.every(q => b.lore?.[q]))))) S.ReadLore = 0.35 + m.curious * 0.3;
}

export const LORE_JOBS = {
  TeachLore: {
    label: 'Buscando a quién enseñarle',
    start(ctx, e, job) {
      const { w, village: v } = ctx, o = pupilOf(w, v, e, folkOf(w, v)); job.t = 0; job.ok = false; if (o == null) { rest(ctx, e, 'TeachLore', 500); return; }
      job.to = o; job.k = lessonFor(w, v, e, o); job.ok = goTo(ctx, e, ...tileOf(w.get(o, 'Position'))); if (!job.ok) { rest(ctx, e, 'TeachLore', 500); return; }
      w.get(o, 'Brain').teacher = e; job.label = `Va a enseñarle algo a ${nameOf(w, o)}`;
    },
    step(ctx, e, job) {
      const { w, tick, village: v } = ctx, o = job.to; if (!job.ok || !w.has(o, 'Health') || w.has(o, 'Carcass') || ++job.t > 1400) return 'FAIL'; const B = w.get(o, 'Brain'), p = w.get(e, 'Position'), q = w.get(o, 'Position'), mv = w.get(e, 'Mover'), far = v.race === 'alien' ? 7 : 2.6;   // los aliens explican con las luces de las antenas: se entiende desde lejos
      if (B.asleep || B.inside || ['Flee', 'Stand', 'GrudgeHunt', 'Hide'].includes(B.job?.type)) return 'DONE';   // queda por donde iba: sigue otro día
      if (gap(p, q) > far) { job.act = null; if (!mv.path.length || tick % 60 === 0) { if (!goTo(ctx, e, ...tileOf(q))) return 'FAIL'; } return 'RUNNING'; }
      if (mv.path.length && gap(p, q) > (far > 3 ? 4 : 1.5)) return 'RUNNING'; mv.path.length = 0; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; job.act = (tick + e) % 110 < 75 ? 'speak' : null; job.label = `Enseñándole a ${nameOf(w, o)} ${loreOf(v)[job.k].name}`;
      const n = w.get(e, 'Needs'); n.fun = Math.min(1, (n.fun ?? 1) + 0.0004);
      return studied(w, v, o, job.k, 1 / 280, tick, e) || B.lore?.[job.k] ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; const B = job.to != null ? ctx.w.get(job.to, 'Brain') : null; if (B?.teacher === e) B.teacher = undefined; rest(ctx, e, 'TeachLore', Math.round(TPD * 0.05)); },
  },
  ReadLore: {
    label: 'Yendo a leer lo que dejaron tallado',
    start(ctx, e, job) { const { w, village: v } = ctx, b = w.get(e, 'Brain'); job.k = carvedLost(v).find(k => loreOf(v)[k].need.every(q => b.lore?.[q])); job.on = v.slab; job.t = 0; job.label = keptIn(v.race).going; job.ok = job.k != null && w.has(v.slab, 'Position') && goTo(ctx, e, ...tileOf(w.get(v.slab, 'Position'))); if (!job.ok) rest(ctx, e, 'ReadLore', 600); },
    step(ctx, e, job) {
      const { w, tick, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Position') || ++job.t > 2500) return 'FAIL'; if (w.get(e, 'Mover').path.length) return 'RUNNING'; const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'); if (gap(p, q) > 3) return 'FAIL';
      p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; job.label = `${keptIn(v.race).doing} ${loreOf(v)[job.k].name}`; return studied(w, v, e, job.k, 1 / 700, tick) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { rest(ctx, e, 'ReadLore', 200); },
  },
};
