// Lo que hace la gente con el dragón. Quién siente qué: world/dragon-folk.js.
// · WatchDragon: se queda duro, lo mira sin poder sacarle los ojos, le planta cara, o escapa (el que tiene casa cerca se encierra: world/shelter.js).
// · DareDragon: va hasta la guarida a plantársele. Cuando lo tiene adelante, unos aguantan y otros salen corriendo.
// · GiftDragon: saca carne de la que sobra y se la deja cerca de la guarida, para que no baje. El dragón se la come si tiene hambre (world/dragon.js).
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { hash } from '../../core/rng.js';
import { floatText } from '../../core/fx.js';
import { amount, meatIn, putAll, takeMeat } from '../../entities/meat.js';
import { goTo, walking } from '../meerkats.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { driftE } from '../inner.js';
import { clearSpot } from './plague-jobs.js';
import { feel } from '../../world/feelings.js';
import { nameOf } from '../../world/family.js';
import { flaming, dragonScare } from '../../world/dragon.js?v=943';
import { dragons, atHome, GIFT } from '../../world/dragon-folk.js?v=943';

const at = (w, e) => w.get(e, 'Position'), look = (w, e, q) => { const p = at(w, e); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; }, gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; }, calm = (ctx, e, job) => { const m = ctx.w.get(e, 'Mover'); job.act = null; m.run = m.sneak = false; };
const mine = (ctx, K) => dragons(ctx.grid).find(c => c.e === K?.o) ?? null;
const bolt = (ctx, e, job, q, r) => { const m = ctx.w.get(e, 'Mover'), path = clearSpot(ctx, e, [q], r, true); job.off = 1; if (path?.length) { m.path = path; m.run = true; } };
// Un lugar a unos pasos de la guarida, del lado de donde viene.
function nearDen(ctx, e, den, r) {
  const { w, grid } = ctx, p = at(w, e), a = Math.atan2(p.y - den[1], p.x - den[0]);
  for (const k of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3]) for (const q of [r, r + 1, r + 2]) { const x = Math.floor(den[0] + Math.cos(a + k) * q), y = Math.floor(den[1] + Math.sin(a + k) * q), i = y * grid.w + x; if (grid.inside(x, y) && grid.passable(x, y) && !grid.tree[i] && !grid.bush[i] && !grid.built[i] && !grid.farm[i] && goTo(ctx, e, x, y, { gates: true, maxNodes: 9000 })) return [x, y]; }
  return null;
}
export const DRAGON_FOLK_JOBS = {
  WatchDragon: {
    label: '¡Un dragón!',
    start(ctx, e, job) { const { w } = ctx, K = w.get(e, 'Brain').dragon; job.t = 0; job.st = K?.st; if (!K) return; if (job.st !== 'home') { w.get(e, 'Mover').path = []; look(w, e, K); } },
    step(ctx, e, job) {
      const { w, tick } = ctx, K = w.get(e, 'Brain').dragon, p = at(w, e), m = w.get(e, 'Mover'); if (!K) return 'FAIL'; const c = mine(ctx, K), q = c ?? K, d = gap(p, q), fire = c && flaming(c, tick) && d < 5; ++job.t;
      if (job.st === 'home' || fire || job.off || job.st === 'freeze' && job.t > 70) { if (!job.off) { bolt(ctx, e, job, q, 11); job.label = 'Escapa del dragón'; job.t = 100; } return walking(ctx, e) && job.t < 420 ? 'RUNNING' : 'DONE'; }
      look(w, e, q); if (job.t < 20) return 'RUNNING';
      if (job.st === 'freeze') { job.label = 'No se puede mover del miedo: hay un dragón'; job.act = 'cover'; return 'RUNNING'; }
      if (job.st === 'dare') { job.label = 'Le planta cara al dragón'; job.act = 'shake'; if (job.t === 24) floatText(p.x, p.y - 1.2, '¡Fuera!', '#f4e6c8', 'people'); return job.t < 130 && d < 16 ? 'RUNNING' : 'DONE'; }
      job.label = 'No puede sacarle los ojos de encima al dragón'; job.low = true; return job.t < 220 && d < 17 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { calm(ctx, e, job); const K = ctx.w.get(e, 'Brain').dragon; if (K) K.done = 1; },
  },
  DareDragon: {
    label: 'Va a plantársele al dragón',
    start(ctx, e, job) { const K = ctx.w.get(e, 'Brain').dragon; job.t = job.k = 0; if (K) K.dareAt = ctx.tick + TPD * 0.8; job.ok = !!K?.den && !!nearDen(ctx, e, K.den, 3); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, K = w.get(e, 'Brain').dragon, p = at(w, e), m = w.get(e, 'Mover'); if (!job.ok || !K || ++job.t > 1600) return 'FAIL'; if (job.off) { if (walking(ctx, e) && job.k++ < 400) return 'RUNNING'; return 'DONE'; }
      const c = mine(ctx, K) ?? dragons(grid)[0]; if (!job.face) {
        if (c && atHome(c) && gap(p, c) < 3.9) { job.face = 1; m.path = []; look(w, e, c); return 'RUNNING'; } if (walking(ctx, e)) return 'RUNNING';
        if (c && atHome(c) && gap(p, c) < 6) { job.face = 1; return 'RUNNING'; } job.label = 'Llegó a la guarida, y el dragón no está'; return ++job.k < 120 ? 'RUNNING' : 'DONE';
      }
      if (!c) return 'DONE'; look(w, e, c); job.k++; if (job.k < 26) { job.label = 'Tiene al dragón adelante'; return 'RUNNING'; }
      if (job.k === 26 || flaming(c, tick)) {                              // ahora sí: o aguanta o sale corriendo
        const a = mindOf(w, e); if (flaming(c, tick) || 0.1 + 0.65 * a.bold - 0.45 * a.nervous + 0.3 * hash(e, K.balked ?? 0, 6450) < 0.38) {
          K.balked = (K.balked ?? 0) + 1; bolt(ctx, e, job, c, 12); job.k = 0; job.label = 'Sale corriendo de la guarida'; feel(w, e, 'miedo', 'fue a plantársele al dragón y no aguantó', tick, 500); if (K.balked > 1) driftE(w, e, 'bold', -0.02, 'no aguantó delante del dragón', tick); tally(grid, 'dragonNoAguanta'); return 'RUNNING';
        }
        floatText(p.x, p.y - 1.2, '¡Mirame!', '#f4e6c8', 'people'); if (c.s === 'sleep') dragonScare(c, p, tick);   // el grito lo despierta
      }
      job.act = 'shake'; job.label = 'Se le planta al dragón y no retrocede'; if (job.k < 190) return 'RUNNING';
      K.stood = tick; K.done = 1; feel(w, e, 'orgullo', 'se le plantó al dragón', tick, TPD / 2); driftE(w, e, 'bold', 0.04, 'se le plantó al dragón', tick); tally(grid, 'dragonPlantado'); (grid.uniNews ??= []).push(`${nameOf(w, e)} fue hasta la guarida del dragón, se le plantó adelante y volvió para contarlo`); return 'DONE';
    },
    end: calm,
  },
  GiftDragon: {
    label: 'Busca carne para dejarle al dragón',
    start(ctx, e, job) { const { w, village: v } = ctx, K = w.get(e, 'Brain').dragon; job.t = 0; job.ok = !!K?.den && v?.storage != null && goTo(ctx, e, ...tileOf(at(w, v.storage)), { adjacent: true, gates: true, maxNodes: 6000 }); },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, K = w.get(e, 'Brain').dragon; if (!job.ok || !K || ++job.t > 2400) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      if (!job.load) { const S = v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null; if (!S || meatIn(S) < GIFT) return 'FAIL'; job.to = nearDen(ctx, e, K.den, 5); if (!job.to) return 'FAIL'; job.cuts = takeMeat(S, GIFT); job.load = amount(job.cuts); if (!job.load) return 'FAIL'; job.label = 'Le lleva carne al dragón para que no baje'; return 'RUNNING'; }
      const q = { x: job.to[0] + 0.5, y: job.to[1] + 0.6 }; if (gap(q, at(w, e)) > 2) return 'FAIL'; job.act = 'pat'; job.stay = (job.stay ?? 0) + 1; if (job.stay < 40) return 'RUNNING';
      (grid.dragonGifts ??= []).push({ x: q.x, y: q.y, n: job.load, by: e, at: tick }); job.load = 0; job.done = 1; K.gave = (K.gave ?? 0) + 1; feel(w, e, 'orgullo', 'le dejó carne al dragón para que no baje', tick, 300); tally(grid, 'dragonLeDejan'); return 'DONE';
    },
    end(ctx, e, job) { const { w, tick } = ctx, K = w.get(e, 'Brain').dragon, I = w.get(e, 'Inventory'); if (job.load && I) putAll(I, job.cuts); job.load = 0; if (K) K.giftAt = tick + TPD * (job.done ? 1.5 + hash(e, K.gave ?? 0, 6451) : 0.4); calm(ctx, e, job); },
  },
};
