// Ir adonde le dijo una voz (world/whisper.js), o alejarse de donde le dijo que hay peligro. Va por su cuenta, por tierra y a nado (world/voyage.js), y al
// llegar mira alrededor. Si el lugar era en medio del agua, después vuelve nadando a la orilla. Los más chicos: world/heed-small.js.
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { lifeStage } from '../../entities/spawn.js';
import { burst } from '../../core/fx.js';
import { wetAt } from '../../world/otter-swim.js?v=629';
import { ashore, swimSpeed, swimStep, voyage, wetTile } from '../../world/voyage.js?v=629';
import { arrivedAt } from '../../world/whisper.js?v=629';

const LOOK = 90, TRIES = 12;                                              // cuánto se queda mirando el lugar, y cuántas veces seguidas busca otro camino sin avanzar
const voice = (ctx, e) => ctx.w.get(e, 'Brain').whisp;
function route(ctx, e, job) {
  const { w, grid } = ctx, v = voice(ctx, e), p = w.get(e, 'Position'), [x, y] = tileOf(p), M = w.get(e, 'Mover'), id = w.get(e, 'Species').id, sp = SPECIES[id];
  if (!job.from || Math.hypot(job.from[0] - p.x, job.from[1] - p.y) > 2) { job.from = [p.x, p.y]; job.tries = 0; }
  const R = voyage(grid, x, y, v.x, v.y, { id, walk: sp.walk, gates: M.gates ?? !!sp.opensGates });
  job.way = R.path; job.to = R.to; v.short = R.short; M.path = []; job.tries++;
}
function wetOut(ctx, e, job) {                                            // deja de nadar. Si lo cortan en el medio, flood.js lo lleva a la orilla
  const { w, grid, tick } = ctx, M = w.get(e, 'Mover'), p = w.get(e, 'Position'), b = w.get(e, 'Brain');
  if (!job.sw && !M.stroke) return;
  job.sw = null; b.sw = null; M.stroke = false; if (M.aloft) return;
  const wet = wetAt(grid, p.x, p.y); M.swim = wet ? 2 : 0; if (!wet) { b.wetAt = tick; burst(p.x, p.y, 'splash'); }
}
function swim(ctx, e, job) {
  const { w, grid, rng } = ctx, p = w.get(e, 'Position'), M = w.get(e, 'Mover'), b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), id = w.get(e, 'Species').id;
  const s = job.sw ??= { x: p.x, y: p.y, hx: p.face ?? 1, hy: 0, sv: 0 }, was = M.swim;
  const v = swimSpeed(id) * (lifeStage(w, e) === 'young' ? 0.8 : 1) * (n.energy < 0.03 ? 0.45 : n.energy < 0.2 ? 0.75 : 1), r = swimStep(grid, s, job.way, v);   // el agotado flota y avanza de a poco
  p.x = s.x; p.y = s.y; if (Math.abs(s.hx) > 0.25) p.face = s.hx > 0 ? 1 : -1;
  if (r === 'land') { wetOut(ctx, e, job); return; }
  const wet = wetAt(grid, p.x, p.y);
  M.path.length = 0; M.vx = M.vy = 0; M.run = false; M.stroke = true; M.swim = !wet ? 0 : w.has(e, 'Person') ? 2 : 1;
  if (id === 'otter') b.sw = wet ? s : null;                              // (la nutria tiene su dibujo de nadar)
  if (wet && !was) burst(p.x, p.y, 'splash', rng);
  if (wet) n.energy = Math.max(0, n.energy - 0.00016);
  job.label = voice(ctx, e).home ? 'Vuelve nadando a la orilla' : n.energy < 0.03 ? 'Está agotado: flota y avanza de a poco' : 'Nada adonde le dijo una voz';
}
export const HEED_JOBS = {
  Heed: {
    label: 'Va adonde le dijo una voz',
    start(ctx, e, job) {
      const v = voice(ctx, e), b = ctx.w.get(e, 'Brain'); job.look = 0; job.tries = 0; job.way = [];
      b.asleep = b.resting = b.inside = b.inDen = false;                  // se levanta y sale
      if (v?.x != null) route(ctx, e, job);
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, v = voice(ctx, e), p = w.get(e, 'Position'), M = w.get(e, 'Mover');
      if (!v || v.done || v.x == null) return 'DONE';
      if (job.sw || wetAt(grid, p.x, p.y) && !grid.passable(Math.floor(p.x), Math.floor(p.y))) { if (job.way.length) { swim(ctx, e, job); return 'RUNNING'; } }
      else if (M.path.length) { M.run = v.k === 'danger'; job.label = v.k === 'danger' ? 'Se aleja: siente que acá hay peligro' : 'Va adonde le dijo una voz'; return 'RUNNING'; }
      else {
        const L = job.leg;                                                // terminó un tramo por tierra: ¿llegó, o algo le cortó el paso?
        if (L && Math.hypot(p.x - L[0] - 0.5, p.y - L[1] - 0.5) > 1.3) {
          if (job.tries < TRIES) { if ((job.hold = (job.hold ?? 0) + 1) < 15) return 'RUNNING'; job.hold = 0; job.leg = null; route(ctx, e, job); return 'RUNNING'; }
          job.way = []; v.short = true;
        }
        job.leg = null;
        if (job.way.length) {
          let k = 0; while (k < job.way.length && !wetTile(grid, job.way[k])) k++;
          if (!k) { swim(ctx, e, job); return 'RUNNING'; }
          M.path = job.way.splice(0, k); job.leg = M.path.at(-1); return 'RUNNING';
        }
      }
      M.path.length = 0; M.run = false;                                    // ya está ahí
      if (!v.home) {
        job.label = v.k === 'danger' ? 'Mira para atrás, por si viene algo' : 'Llegó y mira alrededor';
        if (++job.look % 30 === 0) p.face = -(p.face || 1);
        if (job.look < LOOK) return 'RUNNING';
        const s = job.sw && ashore(grid, p.x, p.y);                      // en medio del agua no se queda: a la orilla más cercana
        if (s) { v.home = true; v.sx = v.x; v.sy = v.y; [v.x, v.y] = s; route(ctx, e, job); return 'RUNNING'; }
      }
      arrivedAt(w, { e }, tick, true); return 'DONE';
    },
    end(ctx, e, job) { const M = ctx.w.get(e, 'Mover'); if (!M) return; M.run = false; M.path.length = 0; wetOut(ctx, e, job); },
  },
};
