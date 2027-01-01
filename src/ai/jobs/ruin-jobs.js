// Refugiarse en la casa (world/shelter.js) y arreglar una casa chamuscada o abandonada (world/ruins.js).
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { beside, homeOf } from '../bedtime.js';
import { take } from '../../entities/inventory.js';
import { practice } from '../../world/skills.js';
import { burst } from '../../core/fx.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { calmFor, shelterWhy } from '../../world/shelter.js?v=902';
import { mended, theRuin, toMend } from '../../world/ruins.js?v=902';

const arrived = (w, e) => !w.get(e, 'Mover').path.length;
const goBy = (ctx, e, to, maxNodes = 6000) => {
  const { w, grid } = ctx, path = findPath(grid, ...tileOf(w.get(e, 'Position')), ...tileOf(w.get(to, 'Position')), { adjacent: true, maxNodes });
  if (path) w.get(e, 'Mover').path = path;
  return !!path;
};
const IN = { peligro: 'Refugiándose en su casa', grito: 'Encerrándose en su casa por el grito', tornado: 'Refugiándose del tornado en su casa', tormenta: 'Esperando en casa a que pase la tormenta' };

const WITH = { stone: 'piedra', hide: 'cuero' };

export const RUIN_JOBS = {
  TakeCover: {
    label: 'Corriendo a refugiarse en su casa',
    start(ctx, e, job) {
      const { w } = ctx; job.hut = homeOf(w, e); job.why = shelterWhy(ctx, e); job.t = 0; job.until = 0;
      job.ok = job.hut != null && (beside(w, e, job.hut) || goBy(ctx, e, job.hut, 3000));
      if (job.ok) { w.get(e, 'Mover').run = job.why !== 'tormenta'; if (job.why === 'tormenta') job.label = 'Volviendo a casa por la tormenta'; }
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain');
      if (!job.ok || !w.has(job.hut, 'Structure') || w.get(job.hut, 'Structure').kind !== 'hut') return 'FAIL';
      if (!b.inside) {
        if (!arrived(w, e)) return ++job.t > 700 ? 'FAIL' : 'RUNNING';
        if (!beside(w, e, job.hut)) return 'FAIL';
        w.get(e, 'Mover').run = false; b.inside = true; job.until = tick + calmFor(w, e); job.label = IN[job.why];
      }
      return 'RUNNING';                                                   // sale cuando deja de tener ganas (shelterScore) y elige otra cosa
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false; if (b.inside) b.heardOut = ctx.tick + TICKS_PER_DAY / 3; b.inside = false; if (!job.ok) b.shutAt = ctx.tick + 200; },
  },

  Mend: {
    label: 'Arreglando la casa',
    start(ctx, e, job) {
      const T = toMend(ctx, e); job.t = 0; job.hit = false; job.ok = false; if (!T) return;
      Object.assign(job, { name: T.name, hut: T.hut, item: T.item, n: T.n, old: !!T.old, was: T.was, phase: 'fetch', store: ctx.village.storage });
      if (!T.n) { job.phase = 'work'; job.left = 200; }                        // los elfos no van a buscar nada: con las manos
      job.ok = goBy(ctx, e, T.n ? job.store : T.hut); job.label = !T.n ? `Va a hacer rebrotar ${T.name}` : `Va a buscar ${WITH[T.item] ?? 'madera'} para arreglar ${T.name ?? (T.was ? theRuin(T.was) : 'su casa')}`;
    },
    step(ctx, e, job) {
      const { w, rng } = ctx; job.hit = false;
      if (!job.ok || !w.has(job.hut, 'Structure') || ++job.t > 2600) return 'FAIL';
      if (!arrived(w, e)) return 'RUNNING';
      if (job.phase === 'fetch') {
        const inv = w.has(job.store, 'Inventory') && w.get(job.store, 'Inventory');
        if (!inv || (inv.items[job.item] ?? 0) < job.n) return 'FAIL';
        take(inv, job.item, job.n); job.phase = 'work'; job.left = job.old ? 180 + job.n * 40 : 160;
        job.label = job.was ? `Lleva ${WITH[job.item] ?? 'madera'} para arreglar ${job.name ?? theRuin(job.was)}` : 'Lleva madera para arreglar su casa';
        return goBy(ctx, e, job.hut) ? 'RUNNING' : 'FAIL';
      }
      const p = w.get(e, 'Position'), q = w.get(job.hut, 'Position'); if (Math.hypot(p.x - q.x, p.y - q.y) > 3.2) return 'FAIL';
      p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1;
      if (job.n) job.hit = true; else job.act = 'twine'; job.label = job.old ? (job.was === 'hut' ? 'Arreglando una casa abandonada para vivir' : `Arreglando ${theRuin(job.was)}`) : job.n ? 'Arreglando lo que quemó el fuego' : 'Haciendo rebrotar lo que quemó el fuego';
      if (--job.left % 40 === 0) burst(q.x, p.y, job.n ? 'dust' : 'leaf', rng);
      if (job.left % 60 === 0) practice(ctx, e, 'build', 0.006);
      const st = w.get(job.hut, 'Structure');
      if (!job.old && st.char) st.char = Math.max(0.02, st.char - st.char / Math.max(1, job.left));   // se va viendo cada vez mejor
      if (job.left > 0) return 'RUNNING';
      if (job.old && (st.kind !== 'ruin' || st.wear > 0.7)) return 'FAIL';
      mended(ctx, e, job.hut); return 'DONE';
    },
    end(ctx, e, job) { job.hit = false; job.act = null; },
  },
};
