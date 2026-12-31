// Dar una mano en una obra, ir a una reunión y hacer las paces. Cuándo le nace a cada uno: world/together.js.
import { peaceWith } from '../../world/whisper.js?v=777';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { floatText, burst } from '../../core/fx.js';
import { put, take } from '../../entities/inventory.js';
import { nameOf } from '../../world/family.js';
import { practice } from '../../world/skills.js';
import { foodOn, gap, humOf, tally } from '../../world/brawl.js?v=777';
import { siteOf, lendTo, gaveHand, sorryFor, forgives, reconcile } from '../../world/together.js?v=777';

const TPD = TICKS_PER_DAY;
const arrived = (w, e) => !w.get(e, 'Mover').path.length;
const lookAt = (w, e, x) => { const p = w.get(e, 'Position'); p.dir = 'side'; if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1; };
// Un lugar libre alrededor de algo, de los que se ven (adelante y a los costados), que no haya elegido otro. Sale caminando para allá.
function standAt(ctx, e, job, x, y, spots) {
  const { w, grid } = ctx, taken = new Set(), [px, py] = tileOf(w.get(e, 'Position'));
  for (const o of w.query('Person', 'Brain')) if (o !== e) { const s = w.get(o, 'Brain').job?.seatAt; if (s != null) taken.add(s); }
  for (const [dx, dy] of spots) {
    const tx = x + dx, ty = y + dy, i = ty * grid.w + tx;
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty) || grid.blocked[i] || taken.has(i)) continue;
    const path = findPath(grid, px, py, tx, ty, { maxNodes: 5000 }); if (!path) continue;
    w.get(e, 'Mover').path = path; job.seatAt = i; return true;
  }
  return false;
}
const SIDES = [[1, 1], [-1, 1], [2, 1], [-2, 1], [1, 2], [-1, 2], [2, 0], [-2, 0], [0, 2]];
const RING = [[-2, 1], [2, 1], [-3, 0], [3, 0], [-1, 2], [1, 2], [-2, -1], [2, -1], [0, 3], [-3, 2], [3, 2], [-1, -2], [1, -2], [-4, 1], [4, 1], [-2, 3], [2, 3]];

export const TOGETHER_JOBS = {
  LendHand: {
    label: 'Va a dar una mano',
    start(ctx, e, job) {
      const { w, grid } = ctx; job.to = lendTo(ctx, e); job.k = 0; job.t = 0;
      const s = job.to != null && siteOf(w, grid, job.to);
      job.ok = !!s && standAt(ctx, e, job, s.x, s.y, SIDES);
      if (job.ok) { job.key = s.key; job.x = s.x; job.name = s.name; job.label = `Va a darle una mano a ${nameOf(w, job.to)}`; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx;
      if (!job.ok) return 'FAIL';
      if (job.over) return 'DONE';
      const s = w.has(job.to, 'Brain') && siteOf(w, grid, job.to); job.hit = false;
      if (!s || s.key !== job.key || ++job.t > 1600) return job.k ? 'DONE' : 'FAIL';
      if (!arrived(w, e)) return 'RUNNING';
      const lead = w.get(job.to, 'Brain').job; lookAt(w, e, job.x + 0.5);
      if (lead.phase === 'fetch' || !arrived(w, job.to)) { job.label = `Espera a ${nameOf(w, job.to)} con el material`; return 'RUNNING'; }
      job.label = `Levanta ${job.name} con ${nameOf(w, job.to)}`; job.hit = true;
      if (++job.k === 1) floatText(w.get(e, 'Position').x, w.get(e, 'Position').y - 1.2, '¡Te doy una mano!');
      if (job.k % 2 === 0) { if (lead.type === 'Build') { if (lead.left > 1) lead.left--; } else w.get(lead.hut, 'Structure').upgrade.work++; }   // rinde la mitad que el que sabe qué va dónde
      if (job.k % 40 === 0) burst(job.x + 0.5, w.get(e, 'Position').y, 'dust', rng);
      if (job.k % 60 === 0) practice(ctx, e, 'build', 0.006);
      return 'RUNNING';
    },
    end(ctx, e, job) {
      job.hit = false; if (!job.over && job.k >= 80 && ctx.w.has(job.to, 'Brain')) gaveHand(ctx.w, e, job.to);   // se tuvo que ir antes, pero ayudó igual
      if (job.k) tally(ctx.grid, 'daUnaMano');
    },
  },

  Council: {
    label: 'Va a la reunión',
    start(ctx, e, job) {
      const C = ctx.village?.council; job.t = 0; job.at = C?.at;
      job.ok = !!C && standAt(ctx, e, job, Math.floor(C.x), Math.floor(C.y), RING);
      if (C?.by === e) { job.label = 'Llama a los demás a una reunión'; floatText(w0(ctx, e).x, w0(ctx, e).y - 1.2, '¡Eh, vengan!'); }
    },
    step(ctx, e, job) {
      const { w, village } = ctx, C = village?.council;
      if (!job.ok) return 'FAIL';
      if (!C || C.at !== job.at) return 'DONE';
      if (++job.t > 1600) return 'FAIL';
      if (!arrived(w, e)) return 'RUNNING';
      job.here = true; job.act = null;
      if (C.phase === 'gather') { lookAt(w, e, C.x); job.label = C.by === e ? 'Espera a que lleguen los demás' : 'Espera a que empiece la reunión'; return 'RUNNING'; }
      if (C.speaker === e) {
        lookAt(w, e, C.x); job.topic = C.topic; job.act = ctx.tick % 60 < 46 ? 'speak' : null;
        job.label = C.topic ? { casa: 'Dice que falta techo', comida: 'Dice que la comida no alcanza', lena: 'Dice que falta leña para el frío' }[C.topic] : 'Dice que está bien así';
      } else if (C.speaker != null && w.has(C.speaker, 'Position')) { lookAt(w, e, w0(ctx, C.speaker).x); job.label = `Escucha lo que dice ${nameOf(w, C.speaker)}`; }
      return 'RUNNING';
    },
    end(ctx, e, job) { job.here = false; job.act = null; },
  },

  MakeUp: {
    label: 'Va a hacer las paces',
    start(ctx, e, job) { job.to = sorryFor(ctx, e); job.t = 0; job.k = 0; job.ok = job.to != null; if (job.ok) job.label = `Busca a ${nameOf(ctx.w, job.to)} para hacer las paces`; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, o = job.to, m = w.get(e, 'Mover');
      if (!job.ok || !w.has(o, 'Health') || ++job.t > 900) return 'FAIL';
      const b = w.get(o, 'Brain'); if (b.asleep || b.inside) return 'FAIL';
      if (gap(w, e, o) > 1.5) {
        job.act = null;
        if (!m.path.length || tick >= (job.repathAt ?? 0)) {
          const [x, y] = tileOf(w0(ctx, e)), [tx, ty] = tileOf(w0(ctx, o)), path = findPath(grid, x, y, tx, ty, { adjacent: true, maxNodes: 4000 });
          if (!path || !path.length && (job.stuck = (job.stuck ?? 0) + 1) > 20) return 'FAIL';
          m.path = path; job.repathAt = tick + 20;
        }
        return 'RUNNING';
      }
      m.path.length = 0; lookAt(w, e, w0(ctx, o).x); job.act = 'speak'; job.label = `Le pide a ${nameOf(w, o)} que hagan las paces`;
      if (++job.k === 1) floatText(w0(ctx, e).x, w0(ctx, e).y - 1.2, 'Perdón...');
      if (job.k < 40) return 'RUNNING';
      const f = foodOn(w, e), yes = forgives(w, o, e, !!f); job.said = true;
      if (!yes) { tally(grid, 'noPerdona'); return 'DONE'; }
      if (f && take(w.get(e, 'Inventory'), f, 1) && !put(w.get(o, 'Inventory'), f, 1)) put(w.get(e, 'Inventory'), f, 1);   // le lleva algo de comer
      reconcile(ctx, e, o);
      return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.said && peaceWith(ctx.w.get(e, 'Brain')) != null) ctx.w.get(e, 'Brain').whisp.asked = true; humOf(ctx.w.get(e, 'Brain')).sorryAt = ctx.tick + Math.round((job.said ? 1.5 : 0.15) * TPD); },
  },
};
function w0(ctx, e) { return ctx.w.get(e, 'Position'); }
