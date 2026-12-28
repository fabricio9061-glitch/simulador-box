// Alejarse del que tiene la peste. A quién le nace, y a quién no: world/plague.js (shunScore, dread).
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { nameOf } from '../../world/family.js';
import { sickAround } from '../../world/plague.js';

const FAR = 6;
// Un lugar cerca, lejos de todos los enfermos que ve.
export function clearSpot(ctx, e, from, r = 9, gates = true) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), [x, y] = tileOf(p); let best = null, bs = -Infinity;
  for (let k = 0; k < 24; k++) {
    const a = k / 24 * 6.283, d = r - (k % 3) * 2, tx = Math.floor(x + Math.cos(a) * d), ty = Math.floor(y + Math.sin(a) * d);
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty) || grid.blocked[ty * grid.w + tx] || grid.farm[ty * grid.w + tx]) continue;
    let s = -d * 0.05; for (const q of from) s += Math.min(FAR + 2, Math.hypot(q.x - tx, q.y - ty));
    if (s > bs) { bs = s; best = [tx, ty]; }
  }
  if (!best) return null;
  return findPath(grid, x, y, best[0], best[1], { gates, maxNodes: 2500 });
}
export const PLAGUE_JOBS = {
  ShunSick: {
    label: 'Se aleja de un enfermo',
    start(ctx, e, job) {
      const near = sickAround(ctx, e, FAR), who = ctx.w.get(e, 'Brain').pest?.who, path = near.length ? clearSpot(ctx, e, near) : null;
      job.ok = !!path?.length; if (!job.ok) return;
      ctx.w.get(e, 'Mover').path = path; job.t = 0;
      job.label = who != null && ctx.w.has(who, 'Person') ? `Se aleja de ${nameOf(ctx.w, who)}: teme contagiarse` : 'Se aleja de un animal con peste';
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : ctx.w.get(e, 'Mover').path.length && ++job.t < 400 ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Brain').shunAt = ctx.tick + 120 + Math.floor(ctx.rng() * 120); },
  },
};
