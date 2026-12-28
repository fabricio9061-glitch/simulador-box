// Andar cerca del que tiene suerte y apartarse del que trae la mala. Quién decide qué: world/bless.js.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { nameOf } from '../../world/family.js';
import { bond } from '../../world/social.js';
import { clearSpot } from './plague-jobs.js';

const gates = (w, e) => w.get(e, 'Mover')?.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates;
const target = (w, e) => { const o = w.get(e, 'Brain').luckWho; return o != null && w.has(o, 'Health') && w.has(o, 'Position') && !w.get(o, 'Brain')?.inside ? o : null; };
export const LUCK_JOBS = {
  FollowLuck: {
    label: 'Sigue a quien le va bien',
    start(ctx, e, job) {
      const { w, rng } = ctx, o = target(w, e); job.o = o; job.left = 160 + Math.floor(rng() * 160); job.gap = 1.6 + rng() * 1.4;
      if (o != null) job.label = w.has(o, 'Person') ? `Anda con ${nameOf(w, o)}: cree que le trae suerte` : 'Sigue a uno de los suyos al que siempre le va bien';
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx; if (job.o == null || target(w, e) !== job.o) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.o, 'Position'), m = w.get(e, 'Mover'), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d <= job.gap) {
        m.path.length = 0; m.run = false; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1;
        const n = w.get(e, 'Needs'); if (n.fun != null) n.fun = Math.min(1, n.fun + 0.0008); if (n.social != null) n.social = Math.min(1, n.social + 0.001);
        if (!job.met && w.has(e, 'Person')) { job.met = true; bond(w, e, job.o, 0.03); }
        return --job.left > 0 ? 'RUNNING' : 'DONE';
      }
      if (tick >= (job.look ?? 0) || (!m.path.length && d > job.gap)) {
        if (tick < (job.look ?? 0) - 12) return --job.left > 0 ? 'RUNNING' : 'DONE';
        job.look = tick + 18; const [x, y] = tileOf(p), path = findPath(grid, x, y, Math.floor(q.x), Math.floor(q.y), { adjacent: true, gates: gates(w, e), maxNodes: 1500 });
        if (!path) return 'FAIL'; m.path = path; m.run = d > 9;
      }
      return --job.left > 0 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').luckBusy = ctx.tick + 700 + Math.floor(ctx.rng() * 1000); },
  },
  ShunLuck: {
    label: 'Se aparta',
    start(ctx, e, job) {
      const { w } = ctx, o = target(w, e), path = o != null ? clearSpot(ctx, e, [w.get(o, 'Position')], 7, gates(w, e)) : null;
      job.ok = !!path?.length; if (!job.ok) return;
      w.get(e, 'Mover').path = path; job.t = 0;
      job.label = !w.has(o, 'Person') ? 'Se aparta de uno al que siempre le pasa algo' : w.get(o, 'Brain').luck > 0 ? `Se aparta de ${nameOf(w, o)}: le da envidia` : `Se aparta de ${nameOf(w, o)}: cree que trae mala suerte`;
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : ctx.w.get(e, 'Mover').path.length && ++job.t < 300 ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Brain').luckBusy = ctx.tick + 260 + Math.floor(ctx.rng() * 300); },
  },
};
