// Ir adonde le dijo una voz (world/whisper.js), o alejarse de donde le dijo que hay peligro. Camina por su cuenta, y al llegar mira alrededor.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { arrivedAt } from '../../world/whisper.js?v=541';

const LOOK = 90;                                                         // cuánto se queda mirando el lugar
const voice = (ctx, e) => ctx.w.get(e, 'Brain').whisp;
function route(ctx, e, job) {
  const { w, grid } = ctx, v = voice(ctx, e), [x, y] = tileOf(w.get(e, 'Position')), M = w.get(e, 'Mover');
  const path = findPath(grid, x, y, v.x, v.y, { maxNodes: 20000, gates: M.gates ?? !!SPECIES[w.get(e, 'Species')?.id]?.opensGates });
  M.path = path ?? []; M.run = v.k === 'danger'; job.tries = (job.tries ?? 0) + 1;
  return path != null;
}
export const HEED_JOBS = {
  Heed: {
    label: 'Va adonde le dijo una voz',
    start(ctx, e, job) {
      const v = voice(ctx, e); job.ok = v?.x != null; job.look = 0;
      if (job.ok) { job.label = v.k === 'danger' ? 'Se aleja: siente que acá hay peligro' : 'Va adonde le dijo una voz'; job.ok = route(ctx, e, job); }
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, v = voice(ctx, e), p = w.get(e, 'Position'), M = w.get(e, 'Mover');
      if (!v || v.done || v.x == null) return 'DONE';
      if (!job.ok) { arrivedAt(w, e, tick, false); return 'FAIL'; }
      if (Math.hypot(p.x - v.x - 0.5, p.y - v.y - 0.5) < 1.6) {
        M.path.length = 0; M.run = false; job.label = 'Llegó y mira alrededor';
        if (v.k === 'danger') job.label = 'Mira para atrás, por si viene algo';
        if (++job.look % 30 === 0) p.face = -(p.face || 1);
        if (job.look < LOOK) return 'RUNNING';
        arrivedAt(w, e, tick, true); return 'DONE';
      }
      if (!M.path.length && (job.tries > 5 || !route(ctx, e, job))) { arrivedAt(w, e, tick, false); return 'FAIL'; }   // algo le cortó el paso: busca otro camino unas veces
      return 'RUNNING';
    },
    end(ctx, e) { const M = ctx.w.get(e, 'Mover'); if (M) M.run = false; },
  },
};
