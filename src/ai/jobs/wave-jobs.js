// Lo que hace el curioso cuando el mar se retira antes de la gran ola (world/wave-mind.js): baja al fondo que quedó al aire, mira y junta un pez.
import { onesOf } from '../../world/kinds.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { put } from '../../entities/inventory.js';
import { die } from '../../world/critter-mind.js';

export const WAVE_JOBS = {
  SeeSeabed: {
    label: 'Baja a ver el fondo del mar',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, V = grid.wave, p = w.get(e, 'Position'), [x, y] = tileOf(p); job.ok = false; job.t = 0; if (!V) return;
      const fish = onesOf(grid, 'pfish').filter(c => c.k === 'pfish' && !c.gone && c.s === 'flop' && Math.hypot(c.x - p.x, c.y - p.y) < 12).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
      job.fish = fish[Math.floor(rng() * Math.min(3, fish.length))] ?? null;
      const bare = V.bed.filter(i => !grid.lakeWet[i] && Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y) < 14), to = job.fish ? Math.floor(job.fish.y) * grid.w + Math.floor(job.fish.x) : bare[Math.floor(rng() * bare.length)];
      if (to == null) return;
      const path = findPath(grid, x, y, to % grid.w, (to / grid.w) | 0, { adjacent: true, gates: true, maxNodes: 3000 }); if (!path) { job.fish = null; return; }
      w.get(e, 'Mover').path = path; job.ok = true; if (job.fish) job.label = 'Va a juntar un pez que dejó el mar';
    },
    step(ctx, e, job) {
      const { w, tick } = ctx; if (!job.ok) return 'FAIL';
      if (w.get(e, 'Mover').path.length) return ++job.t > 260 ? 'DONE' : 'RUNNING';
      const p = w.get(e, 'Position'), c = job.fish;
      if (c && !c.gone && Math.hypot(c.x - p.x, c.y - p.y) < 1.7) { const inv = w.get(e, 'Inventory'); if (inv && put(inv, 'fish', 1) > 0) die(c, 'pescado'); job.fish = null; job.t = 0; }
      job.label = 'Mira el fondo del mar, que quedó al aire'; if (tick % 40 === e % 40) p.face = -(p.face ?? 1);
      return ++job.t > 70 ? 'DONE' : 'RUNNING';
    },
    end() {},
  },
};
