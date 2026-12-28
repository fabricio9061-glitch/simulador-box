// Lo que hacen los que ven a uno que volvió de la muerte. Quién siente qué: world/risen.js.
// · MeetRisen: corre a abrazarlo (la gente) o se arrima a olerlo (los animales).
// · ShunRisen: se aparta, y no le saca los ojos de encima.
// · Dazed y SeekKin: el que volvió. Se queda mirando para todos lados, y después va a buscar a su familia.
// · GazeRisen: el que cree que es una señal se arrodilla cerca un momento; el que desconfía lo mira de lejos.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { floatText } from '../../core/fx.js';
import { nameOf } from '../../world/family.js';
import { met, kinNow } from '../../world/risen.js';
import { clearSpot } from './plague-jobs.js';

const gates = (w, e) => w.get(e, 'Mover')?.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates;
const target = (w, e) => { const o = w.get(e, 'Brain').risenWho; return o != null && w.has(o, 'Health') && !w.get(o, 'Brain')?.inside && !w.get(o, 'Mover')?.aloft ? o : null; };
const look = (w, e, q) => { const p = w.get(e, 'Position'); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; };
// Se acerca hasta gap casillas. Devuelve 'near', 'go' o 'FAIL'.
function approach(ctx, e, job, gap, run) {
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), q = w.get(job.o, 'Position'), m = w.get(e, 'Mover'), d = Math.hypot(q.x - p.x, q.y - p.y);
  if (d <= gap) { m.path.length = 0; m.run = false; return 'near'; }
  if (++job.walk > 900) return 'FAIL';
  if (tick >= (job.look ?? 0)) {
    job.look = tick + 16; const [x, y] = tileOf(p), path = findPath(grid, x, y, Math.floor(q.x), Math.floor(q.y), { adjacent: true, gates: gates(w, e), maxNodes: 6000 });
    if (!path) return 'FAIL';
    m.path = path; m.run = run;
  }
  return 'go';
}
const rest = (ctx, e, t) => { const b = ctx.w.get(e, 'Brain'); b.risenBusy = ctx.tick + t; ctx.w.get(e, 'Mover').run = false; };
export const RISEN_JOBS = {
  Dazed: {
    label: 'Respira hondo y mira alrededor',
    start(ctx, e, job) { job.t = 0; ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e, job) { const p = ctx.w.get(e, 'Position'); if (++job.t % 22 === 0) { p.dir = 'side'; p.face = -(p.face ?? 1); } return job.t < 85 ? 'RUNNING' : 'DONE'; },
    end() {},
  },
  SeekKin: {
    label: 'Busca a los suyos',
    start(ctx, e, job) { const { w } = ctx, b = w.get(e, 'Brain'); job.o = b.reborn?.who ? kinNow(w, e, b.reborn) : null; job.walk = 0; job.t = 0; if (job.o != null) job.label = `Va a buscar a ${nameOf(w, job.o)}`; },
    step(ctx, e, job) {
      const { w } = ctx; if (job.o == null || !w.has(job.o, 'Health') || w.get(job.o, 'Brain')?.inside) return 'FAIL';
      const a = approach(ctx, e, job, 1.7, false); if (a !== 'near') return a === 'go' ? 'RUNNING' : 'FAIL';
      look(w, e, w.get(job.o, 'Position')); return ++job.t < 90 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); if (b.reborn) b.reborn.done = 1; ctx.w.get(e, 'Mover').run = false; },
  },
  MeetRisen: {
    label: 'Va a ver al que volvió',
    start(ctx, e, job) {
      const { w } = ctx; job.o = target(w, e); job.walk = 0; job.t = 0; if (job.o == null) return;
      job.person = w.has(e, 'Person'); job.label = job.person ? `¡Corre a abrazar a ${nameOf(w, job.o)}!` : 'Se arrima a oler a uno de los suyos que volvió';
    },
    step(ctx, e, job) {
      const { w } = ctx; if (job.o == null || target(w, e) !== job.o) return 'FAIL';
      const a = approach(ctx, e, job, job.t ? 1.7 : 1.15, job.person); if (a !== 'near') return a === 'go' ? 'RUNNING' : 'FAIL';
      const q = w.get(job.o, 'Position'); look(w, e, q); job.act = job.person ? 'pat' : null;
      if (!job.t++) { met(w, e, job.o, ctx.tick); if (job.person) { const p = w.get(e, 'Position'); floatText(p.x, p.y - 1.3, '¡Volviste!', '#f4e6c8', 'people'); job.label = `Abraza a ${nameOf(w, job.o)}: no lo puede creer`; } const m = w.get(job.o, 'Mover'), oj = w.get(job.o, 'Brain'); if (job.person && !oj.asleep && !m.run) oj.nextThink = Math.max(oj.nextThink ?? 0, ctx.tick + 60); }
      return job.t < (job.person ? 110 : 60) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { rest(ctx, e, 200 + Math.floor(ctx.rng() * 200)); job.act = null; },
  },
  ShunRisen: {
    label: 'Se aparta del que volvió',
    start(ctx, e, job) {
      const { w } = ctx, o = target(w, e), path = o != null ? clearSpot(ctx, e, [w.get(o, 'Position')], 8, gates(w, e)) : null;
      job.ok = !!path?.length; if (!job.ok) return;
      job.o = o; job.t = 0; job.left = 40; w.get(e, 'Mover').path = path; w.get(e, 'Mover').run = true;
      job.label = w.has(o, 'Person') ? (w.get(o, 'Sex')?.sex === 'F' ? `Se aparta de ${nameOf(w, o)}: la vio muerta` : `Se aparta de ${nameOf(w, o)}: lo vio muerto`) : 'Se aparta de uno que no respiraba y se levantó';
    },
    step(ctx, e, job) {
      if (!job.ok || !ctx.w.has(job.o, 'Position')) return 'FAIL';
      if (ctx.w.get(e, 'Mover').path.length && ++job.t < 300) return 'RUNNING';
      ctx.w.get(e, 'Mover').run = false; look(ctx.w, e, ctx.w.get(job.o, 'Position')); return --job.left > 0 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { rest(ctx, e, 120 + Math.floor(ctx.rng() * 200)); },
  },
  GazeRisen: {
    label: 'Mira al que volvió',
    start(ctx, e, job) {
      const { w } = ctx; job.o = target(w, e); job.walk = 0; job.t = 0; if (job.o == null) return;
      const R = w.get(e, 'Brain').risen?.[job.o]; job.st = R?.st; job.left = job.st === 'awe' ? 150 : 110;
      job.label = job.st === 'awe' ? `Va a ver a ${nameOf(w, job.o)}: cree que es una señal` : R?.ruler ? `Mira de lejos a ${nameOf(w, job.o)}: teme perder su lugar` : `Mira de lejos a ${nameOf(w, job.o)}: no se fía`;
    },
    step(ctx, e, job) {
      const { w } = ctx; if (job.o == null || target(w, e) !== job.o) return 'FAIL';
      if (!job.t) { const a = approach(ctx, e, job, job.st === 'awe' ? 2.4 : 5, false); if (a !== 'near') return a === 'go' ? 'RUNNING' : 'FAIL'; }
      look(w, e, w.get(job.o, 'Position')); job.act = job.st === 'awe' && job.t < 90 ? 'grieve' : null;
      return ++job.t < job.left ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const R = ctx.w.get(e, 'Brain').risen?.[job.o]; if (R && job.t) R.done = 1; rest(ctx, e, 200 + Math.floor(ctx.rng() * 300)); job.act = null; },
  },
};
