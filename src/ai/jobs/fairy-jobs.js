// Lo que hace la gente con las hadas. Quién siente qué: world/fairy-folk.js.
// · WatchFairy: se queda mirando de lejos, o baja la vista y se va.
// · GiftFairy: saca leche, miel, pan o bayas de lo que sobra y se lo deja al pie del árbol o junto a la ronda.
// · LongFairy: el que las extraña vuelve al caer la tarde al lugar donde las vio y se queda esperando (v872).
// · RingDance: se mete en la ronda y baila con ellas hasta que termina o no da más.
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { take, countOf } from '../../entities/inventory.js';
import { goTo, walking } from '../meerkats.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { driftE } from '../inner.js';
import { clearSpot } from './plague-jobs.js';
import { feel } from '../../world/feelings.js';
import { fairies, openRing, dancersAt, tell } from '../../world/fairies.js?v=888';
import { offerFrom } from '../../world/fairy-folk.js?v=888';

const at = (w, e) => w.get(e, 'Position'), look = (w, e, q) => { const p = at(w, e); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; };
const gone = (ctx, e, job) => { const K = ctx.w.get(e, 'Brain').fairy, m = ctx.w.get(e, 'Mover'); job.act = null; m.run = m.sneak = false; if (K) K.done = 1; };
// Dónde se lo deja: cerca de donde las vio o le contaron, al lado del árbol de una o de la ronda.
function spot(ctx, e) {
  const { w, grid } = ctx, K = w.get(e, 'Brain').fairy, p = at(w, e), L = [...(grid.fairyRings ?? []).filter(r => r.n > 0).map(r => [r.x, r.y + 3]), ...fairies(grid).filter(c => c.home >= 0).map(c => [c.home % grid.w + 0.5, ((c.home / grid.w) | 0) + 1.5])].filter(q => Math.hypot(q[0] - K.x, q[1] - K.y) < 16 && Math.hypot(q[0] - p.x, q[1] - p.y) < 45);
  L.sort((a, b) => Math.hypot(a[0] - K.x, a[1] - K.y) - Math.hypot(b[0] - K.x, b[1] - K.y)); const c = L[0] ?? [K.x, K.y];
  for (let r = 0; r < 4; r++) for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const x = Math.floor(c[0]) + a, y = Math.floor(c[1]) + b, i = y * grid.w + x; if (Math.max(Math.abs(a), Math.abs(b)) === r && grid.inside(x, y) && grid.passable(x, y, false) && !grid.tree[i] && !grid.bush[i] && !grid.herb?.[i] && !grid.built[i] && !grid.farm[i] && !(grid.fairyGifts ?? []).some(g => Math.floor(g.x) === x && Math.floor(g.y) === y)) return [x, y]; }
  return null;
}
export const FAIRY_JOBS = {
  WatchFairy: {
    label: 'Se queda helado: vio un hada',
    start(ctx, e, job) { const { w } = ctx, K = w.get(e, 'Brain').fairy; w.get(e, 'Mover').path = []; job.t = 0; job.st = K?.st; if (K) look(w, e, K); },
    step(ctx, e, job) {
      const { w } = ctx, K = w.get(e, 'Brain').fairy, m = w.get(e, 'Mover'); if (!K) return 'FAIL'; if (++job.t < 24) return 'RUNNING';
      if (job.st === 'fear') { if (!job.off) { job.off = 1; job.label = 'Se aleja sin darse vuelta: vio un hada'; const path = clearSpot(ctx, e, [K], 8, true); if (path?.length) m.path = path; } return walking(ctx, e) && job.t < 260 ? 'RUNNING' : 'DONE'; }
      job.label = 'Mira a las hadas sin hacer ruido'; job.low = true; look(w, e, K); return job.t < 200 ? 'RUNNING' : 'DONE';
    },
    end: gone,
  },
  GiftFairy: {
    label: 'Busca algo para dejarles a las hadas',
    start(ctx, e, job) { const { w, village: v } = ctx, F = offerFrom(ctx, e); job.t = 0; if (!F || !w.get(e, 'Brain').fairy) return; job.item = F.k; if (F.mine) { job.ph = 'took'; job.ok = true; } else { job.ph = 'get'; job.ok = goTo(ctx, e, ...tileOf(at(w, v.storage)), { adjacent: true, gates: true, maxNodes: 6000 }); } },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, K = w.get(e, 'Brain').fairy; if (!job.ok || !K || ++job.t > 1500) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      if (job.ph === 'get' || job.ph === 'took') {
        const I = job.ph === 'took' ? w.get(e, 'Inventory') : v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null; if (!I || countOf(I, job.item) < 1) return 'FAIL';
        job.to = spot(ctx, e); if (!job.to || !goTo(ctx, e, ...job.to, { adjacent: true, gates: true, maxNodes: 7000 })) return 'FAIL'; if (!take(I, job.item, 1)) return 'FAIL'; job.load = job.item; job.ph = 'go'; job.label = `Les lleva ${{ milk: 'leche', honey: 'miel', bread: 'pan', berries: 'bayas' }[job.item]} a las hadas`; return 'RUNNING';
      }
      const q = { x: job.to[0] + 0.5, y: job.to[1] + 0.6 }; if (Math.hypot(q.x - at(w, e).x, q.y - at(w, e).y) > 2.4) return 'FAIL'; look(w, e, q); job.act = 'pat'; job.stay = (job.stay ?? 0) + 1; if (job.stay < 40) return 'RUNNING';
      (grid.fairyGifts ??= []).push({ x: q.x, y: q.y, k: job.load, n: 2, by: e, at: tick }); job.load = null; job.done = 1; K.gifts = (K.gifts ?? 0) + 1; feel(w, e, 'orgullo', 'les dejó algo a las hadas', tick, 200); tell(grid, 'hadaOfrenda'); return 'DONE';
    },
    end(ctx, e, job) { const { w, tick } = ctx, K = w.get(e, 'Brain').fairy, I = w.get(e, 'Inventory'); if (job.load && I) { I.items[job.load] = (I.items[job.load] ?? 0) + 1; job.load = null; } if (K) K.giftAt = tick + TPD * (job.done ? 1 + 1.2 * (1 - mindOf(w, e).social) : 0.3); job.act = null; },
  },
  LongFairy: {
    label: 'Vuelve al lugar donde vio a las hadas',
    start(ctx, e, job) { const K = ctx.w.get(e, 'Brain').fairy; job.t = 0; if (!K) return; job.n = K.n; K.longAt = ctx.tick + TPD * 0.8; K.longing = 1; job.ok = goTo(ctx, e, Math.floor(K.x), Math.floor(K.y), { adjacent: true, gates: true, maxNodes: 7000 }); },
    step(ctx, e, job) {
      const { w, grid, clock } = ctx, K = w.get(e, 'Brain').fairy; if (!job.ok || !K) return 'FAIL'; if (K.n > job.n) return 'DONE'; if (walking(ctx, e)) return ++job.t < 1200 ? 'RUNNING' : 'FAIL';
      if (!job.here) { job.here = 1; tell(grid, 'hadaLasEspera'); } job.low = true; job.label = 'Espera a las hadas, sin moverse'; job.w = (job.w ?? 0) + 1; if (job.w % 140 === 70) { const p = at(w, e); p.face = -(p.face || 1); } return job.w < 420 && clock.hour >= 17.5 && clock.hour < 22 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) {                                                     // no vinieron: le da pena, y a la cuarta se va haciendo a la idea
      const { w, tick } = ctx, K = w.get(e, 'Brain').fairy; if (!K) return; K.longing = 0; if (!job.here || K.n > job.n) return; K.miss = (K.miss ?? 0) + 1; feel(w, e, 'tristeza', 'esperó a las hadas y no vinieron', tick, 400);
      if (K.miss > 3) { K.left = 'play'; driftE(w, e, 'curious', 0.02, 'dejó de esperar a las hadas', tick); }
    },
  },
  RingDance: {
    label: 'Se acerca a la ronda de las hadas',
    start(ctx, e, job) { const { w, grid, tick } = ctx, K = w.get(e, 'Brain').fairy, r = openRing(grid, at(w, e), 15, tick); job.t = 0; if (!r || !K) return; job.ring = r.id; K.danceAt = Math.floor(tick / TPD); job.ok = goTo(ctx, e, Math.floor(r.x), Math.floor(r.y), { maxNodes: 1500 }); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, r = openRing(grid, at(w, e), 15, tick), p = at(w, e), n = w.get(e, 'Needs'); if (!job.ok) return 'FAIL'; if (!r || r.id !== job.ring || !dancersAt(grid, r).length || n.energy < 0.12) return job.in ? 'DONE' : 'FAIL';
      if (!job.in) { if (Math.hypot(p.x - r.x, p.y - r.y) > 1.1 && walking(ctx, e) && ++job.t < 300) return 'RUNNING'; if (Math.hypot(p.x - r.x, p.y - r.y) > 2) return 'FAIL'; w.get(e, 'Mover').path = []; job.in = 1; job.t = 0; job.label = 'Baila con las hadas y no puede parar'; w.get(e, 'Brain').fairy.danced = 1; tell(grid, 'hadaBailaConGente'); }
      job.act = 'dance'; p.dir = 'side'; if (++job.t % 40 === 0) p.face = -(p.face || 1); n.energy = Math.max(0, n.energy - 0.00025); if (job.t % 200 === 0) feel(w, e, 'alegria', 'baila con las hadas', tick, 300); return 'RUNNING';
    },
    end: gone,
  },
};
