// El líder que va a pedir algo, y el que cumple una condena. Cuándo y por qué: world/orders.js.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { jolt, squareUp, toeToToe } from '../../world/melee.js?v=917';
import { TICKS_PER_DAY } from '../../core/time.js';
import { burst } from '../../core/fx.js';
import { nameOf } from '../../world/family.js';
import { force } from '../../world/claims.js?v=917';
import { blow, gap, humOf, swing } from '../../world/brawl.js?v=917';
import { temperOf } from '../../world/society.js?v=917';
import { ASKS, commanded, mercy, plead, settled, shields, toCommand } from '../../world/orders.js?v=917';

const at = (w, e) => w.get(e, 'Position');
const face = (w, e, o) => { const p = at(w, e), q = at(w, o); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; };
// Se le acerca. true si ya está al lado, null si no hay cómo.
export function reach(ctx, e, o, job, run) {
  const { w, grid, tick } = ctx, m = w.get(e, 'Mover');
  if (gap(w, e, o) <= (job.beside ? 2.4 : 1.5)) { m.path.length = 0; m.run = false; return true; }
  if (!m.path.length || tick >= (job.repathAt ?? 0)) {
    const [x, y] = tileOf(at(w, e)), [tx, ty] = tileOf(at(w, o)), path = findPath(grid, x, y, tx, ty, { adjacent: true, maxNodes: 5000 });
    if (path && !path.length && gap(w, e, o) <= 2.4) { job.beside = true; return true; }   // en la casilla de al lado, en diagonal: ya está; lo que falta lo camina squareUp
    if (!path || (!path.length && (job.stuck = (job.stuck ?? 0) + 1) > 20)) return null;
    m.path = path; job.repathAt = tick + 18;
  }
  m.run = run; return false;
}

export const ORDER_JOBS = {
  Command: {
    label: 'Va a pedirle algo a alguien',
    start(ctx, e, job) { const T = toCommand(ctx, e); job.to = T?.who; job.what = T?.what; job.t = 0; job.k = 0; job.ok = !!T; if (T) job.label = `Va a pedirle a ${nameOf(ctx.w, T.who)} que ayude a ${ASKS[T.what]}`; },
    step(ctx, e, job) {
      const { w } = ctx, o = job.to;
      if (!job.ok || !w.has(o, 'Health') || ++job.t > 700) return 'FAIL';
      const b = w.get(o, 'Brain'); if (b.asleep || b.inside) return 'FAIL';
      if (job.k >= 40) { face(w, e, o); if (job.no) job.act = ctx.tick % 40 < 28 ? 'speak' : null; return ++job.k > (job.no ? 75 : 50) ? 'DONE' : 'RUNNING'; }   // se queda con la respuesta en la cara
      const near = reach(ctx, e, o, job, false); if (near === null) return 'FAIL';
      if (!near) { job.act = null; return 'RUNNING'; }
      face(w, e, o); job.act = 'speak'; job.label = `Le pide a ${nameOf(w, o)} que ayude a ${ASKS[job.what]}`;
      if (++job.k < 40) return 'RUNNING';
      job.no = !commanded(ctx, e, o, job.what); job.act = null; job.label = `${nameOf(w, o)} le dijo que ${job.no ? 'no' : 'sí'}`;
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; humOf(ctx.w.get(e, 'Brain')).cmdAt = ctx.tick + Math.round(TICKS_PER_DAY * (job.k >= 40 ? (temperOf(ctx.w, e) === 'tirano' ? 0.04 : 0.1) + 0.12 * (1 - mindOf(ctx.w, e).active) : 0.06)); },
  },

  Punish: {
    label: 'Va a cumplir una condena',
    start(ctx, e, job) { const S = (job.S = ctx.village?.sentence); job.to = S?.who; job.t = 0; job.k = 0; job.ok = S?.doer === e; if (job.ok) job.label = S.kind === 'kill' ? `Va a buscar a ${S.name}, por orden de quien manda` : `Va a echar a ${S.name} del pueblo`; },
    step(ctx, e, job) {
      const { w, tick, village: v, rng } = ctx, S = job.S, o = job.to;
      if (!job.ok || v?.sentence !== S) return 'FAIL';
      if (!w.has(o, 'Health')) { if (job.hits) settled(ctx, S, 'dead'); return 'DONE'; }
      if (++job.t > 1400) return 'FAIL';
      const ob = w.get(o, 'Brain'), h = w.get(o, 'Health');
      if (ob.inside || ob.asleep) { w.get(e, 'Mover').path.length = 0; return job.t % 200 ? 'RUNNING' : 'FAIL'; }   // está en su casa, con la puerta cerrada: lo espera
      if (!S.answer && gap(w, e, o) < 8) {                                // los ve venir
        S.answer = plead(w, S);
        if (S.answer === 'run') { if (gap(w, e, o) > 2.2) { settled(ctx, S, 'fled'); return 'DONE'; } S.answer = 'beg'; }   // lo tenía encima: no le da para correr
      }
      const near = reach(ctx, e, o, job, S.kind === 'kill'); if (near === null) return 'FAIL';
      if (!near) return 'RUNNING';
      face(w, e, o); w.get(o, 'Mover').path.length = 0;
      if (job.k++ === 0) { const P = shields(w, v, S); if (P.length >= 2) { settled(ctx, S, 'stopped', P); return 'DONE'; } }
      if (job.k < 34) { job.act = 'speak'; job.label = S.kind === 'kill' ? (S.answer === 'beg' ? `${S.name} le ruega por su vida` : `Tiene a ${S.name} enfrente`) : `Le dice a ${S.name} que se tiene que ir`; return 'RUNNING'; }
      job.act = null;
      if (S.kind === 'exile' && S.answer !== 'stand') { settled(ctx, S, 'gone'); return 'DONE'; }
      if (S.answer === 'beg' && !S.asked) { S.asked = true; if (mercy(w, S)) { settled(ctx, S, 'spared'); return 'DONE'; } }
      squareUp(ctx, e, o); squareUp(ctx, o, e); if (!toeToToe(w, e, o)) { job.next = Math.max(job.next ?? 0, tick + 5); return 'RUNNING'; }   // frente a frente, al alcance del puño
      if (job.mine == null) { if (tick < (job.next ?? 0)) return 'RUNNING'; job.mine = !(S.answer === 'stand' && rng() < force(w, o) / (force(w, e) + force(w, o))); job.lands = tick + 4; swing(w, job.mine ? e : o, tick); }   // a los golpes: la piña llega a mitad del gesto
      if (tick < job.lands) return 'RUNNING';
      const back = !job.mine; job.mine = null; job.next = tick + 14; job.hits = (job.hits ?? 0) + 1; job.label = `Peleando con ${S.name}`;
      const p = at(w, back ? e : o); jolt(ctx, back ? e : o, back ? o : e); burst(p.x, p.y - 0.5, 'dust', rng);
      if (back) { blow(w, o, e, tick, 0.14); if (w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.5) { settled(ctx, S, 'beaten'); return 'DONE'; } return 'RUNNING'; }
      if (S.kind === 'exile') { blow(w, e, o, tick, 0.1); if ((job.won = (job.won ?? 0) + 1) >= 3) { settled(ctx, S, 'gone'); return 'DONE'; } return 'RUNNING'; }
      blow(w, e, o, tick, 0.25, 0); h.cause = 'ejecución';
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; ctx.w.get(e, 'Mover').run = false; if (job.hits && job.S && !ctx.w.has(job.to, 'Health')) settled(ctx, job.S, 'dead'); },
  },
};
