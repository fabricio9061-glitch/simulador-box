// Ir a la orilla a buscar barro (world/pottery.js). Lo cavan con la azada, si tienen, o con las manos; al volver lo dejan en el almacén (Haul).
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { burst } from '../../core/fx.js';
import { put, total, countOf } from '../../entities/inventory.js';
import { muddy, takeClay, PIT_CLAY } from '../../world/pottery.js';

const room = inv => (inv.cap ?? 8) - total(inv);
export const CLAY_JOBS = {
  DigClay: {
    label: 'Yendo a la orilla a buscar barro',
    start(ctx, e, job) {
      const { w, grid, village } = ctx, p = w.get(e, 'Position'), [a, b] = tileOf(p); job.ok = false; job.t = 0; job.phase = 'go';
      const spots = (village?.clay?.near ?? []).filter(([x, y]) => muddy(grid, x, y)).sort((s, t) => Math.hypot(s[0] - a, s[1] - b) - Math.hypot(t[0] - a, t[1] - b));
      for (const [x, y] of spots.slice(0, 3)) {
        const path = findPath(grid, a, b, x, y, { gates: true, maxNodes: 6000 }); if (!path) continue;
        w.get(e, 'Mover').path = path; job.tile = y * grid.w + x; job.at = [x, y]; job.ok = true; return;
      }
      (w.get(e, 'Brain').cooldown ??= {}).DigClay = ctx.tick + 900;
      if (village?.clay) village.clay.lookAt = 0;                            // ahí ya no hay: que busquen otra orilla
    },
    step(ctx, e, job) {
      const { w, grid, village, tick, rng } = ctx, inv = w.get(e, 'Inventory');
      if (!job.ok) return 'FAIL';
      if (w.get(e, 'Mover').path.length) return 'RUNNING';
      const [x, y] = tileOf(w.get(e, 'Position'));
      if (x !== job.at[0] || y !== job.at[1]) return 'FAIL';
      job.phase = 'dig'; job.label = 'Cavando barro en la orilla';
      if (++job.t % 24 === 0) burst(x + 0.7, y + 0.8, 'dust', rng);
      if (job.t % (w.has(e, 'Hoe') ? 55 : 80)) return 'RUNNING';
      if (!muddy(grid, x, y)) return countOf(inv, 'clay') ? 'DONE' : 'FAIL';
      put(inv, 'clay', PIT_CLAY); takeClay(grid, x, y, tick, village);
      return room(inv) < 2 || countOf(inv, 'clay') >= 6 ? 'DONE' : 'RUNNING';
    },
  },
};
