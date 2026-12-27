// Echar al que vino a sacar algo en tierra ajena (cuándo y por qué: world/claims.js). Va hasta él, le reclama y el otro decide: irse, o plantarse
// y pelear a empujones y golpes. No se mata nadie: el que pierde se va golpeado y no se olvida.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { floatText, burst } from '../../core/fx.js';
import { nameOf } from '../../world/family.js';
import { factionOf } from '../../world/kingdoms.js';
import { bond } from '../../world/social.js';
import { mindOf } from '../mind.js';
import { jolt, squareUp, toeToToe } from '../../world/melee.js?v=434';
import { dropSite, grabAt } from '../../world/encroach.js?v=434';
import { blow, swing } from '../../world/brawl.js?v=434';
import { SOME, THE, force, log, offend, sentAway } from '../../world/claims.js?v=434';

const over = k => (k === 'game' || k === 'fish' ? THE[k] : SOME[k]);            // "se pelearon por la caza"
const spotOf = (w, e) => w.get(e, 'Position');
export const CLAIM_JOBS = {
  Expel: {
    label: 'Va a echar a un intruso',
    start(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain'); job.to = b.expel?.who; job.t = 0; job.k = 0; job.ok = job.to != null && ctx.w.has(job.to, 'Health');
      if (job.ok) job.label = `Va a echar a ${nameOf(ctx.w, job.to)}`;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, o = job.to, m = w.get(e, 'Mover');
      if (!job.ok || !w.has(o, 'Health') || ++job.t > 600) return 'FAIL';
      const ob = w.get(o, 'Brain'), A = ob.job?.abroad, p = spotOf(w, e), q = spotOf(w, o), d = Math.hypot(p.x - q.x, p.y - q.y);
      if (!A) return 'DONE';                                              // ya se fue
      if (d > (job.beside ? 2.4 : 1.5)) {
        if (!m.path.length || tick >= (job.repathAt ?? 0)) {
          const [x, y] = tileOf(p), [tx, ty] = tileOf(q), path = findPath(grid, x, y, tx, ty, { adjacent: true, maxNodes: 5000 });
          if (!path) return 'FAIL';
          if (!path.length && d <= 2.4) job.beside = true;                // en la casilla de al lado, en diagonal: ya está; lo que falta lo camina squareUp
          m.path = path; job.repathAt = tick + 25;
          if (!path.length && (job.stuck = (job.stuck ?? 0) + 1) > 8) return 'FAIL';
        }
        m.run = true;
        return 'RUNNING';
      }
      m.path.length = 0; m.run = false; w.get(o, 'Mover').path.length = 0;
      if (Math.abs(q.x - p.x) > 0.1) { p.face = q.x > p.x ? 1 : -1; q.face = -p.face; }
      A.held = tick + 5;                                                  // mientras le reclaman no sigue sacando
      if (job.k++ === 0) { job.label = `Le reclama a ${nameOf(w, o)}: ${A.item === 'berries' ? 'esa mata' : A.item === 'wheat' ? 'ese trigo' : A.item === 'game' || A.item === 'tame' ? 'ese animal' : A.item === 'fish' ? 'esta orilla' : 'esa tierra'} es de ${factionOf(ctx.village).name}`; floatText(p.x, p.y - 1.2, '¡Fuera de acá!', '#ffb08a', 'human'); }
      if (job.k < 35) return 'RUNNING';
      if (job.stand == null) {                                             // el otro lo piensa: ¿se va o se planta?
        job.stand = !w.has(o, 'Sick') && w.get(o, 'Health').hp > w.get(o, 'Health').max * 0.6 && mindOf(w, o).bold + (force(w, o) - force(w, e)) * 0.4 > 0.68;
        if (!job.stand) { this.leave(ctx, e, o, false); return 'DONE'; }
        job.label = `Peleando con ${nameOf(w, o)} por ${over(A.item)}`; job.next = tick + 6; job.hits = 0;
        (grid.eth ??= {}).peleaPorTierra = (grid.eth.peleaPorTierra ?? 0) + 1;
      }
      squareUp(ctx, e, o); squareUp(ctx, o, e); if (!toeToToe(w, e, o)) { job.next = Math.max(job.next, tick + 5); return 'RUNNING'; }   // frente a frente, al alcance del puño
      if (tick === job.next - 4) { job.turn = rng() < force(w, e) / (force(w, e) + force(w, o)) ? o : e; swing(w, job.turn === o ? e : o, tick); }   // quién recibe la próxima: el otro ya levanta el puño
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 22; job.hits++;
      const hit = job.turn ?? o, at = spotOf(w, hit);
      blow(w, hit === o ? e : o, hit, tick, 0.09); jolt(ctx, hit, hit === o ? e : o); job[hit] = (job[hit] ?? 0) + 1;
      burst(at.x, at.y - 0.5, 'dust', rng); floatText(at.x, at.y - 1, '¡Pum!', '#ff8a7a');
      if ((job[o] ?? 0) >= 3) { this.leave(ctx, e, o, true); return 'DONE'; }
      if ((job[e] ?? 0) >= 3) {                                           // no pudo con él
        bond(w, e, o, -0.2); this.fought(ctx, e, o, A, false); return 'DONE';
      }
      return 'RUNNING';
    },
    leave(ctx, e, o, fought) {
      const { w } = ctx, A = w.get(o, 'Brain').job.abroad;
      if (A.item === 'land') { const ov = ctx.byId?.[w.get(o, 'Home')?.village ?? 0]; if (ov) { const what = grabAt(ov, A.i)?.tiles ? 'el campo' : 'la casa'; dropSite(w, ctx.grid, ov, A.i, ctx.tick, true); for (const v of [ctx.village, ov]) log(v, ctx.tick, `${nameOf(w, e)} echó a ${nameOf(w, o)}, de ${factionOf(ov).name}: ${what} que hacían en tierra de ${factionOf(ctx.village).name} queda sin hacer`); } }
      sentAway(ctx, e, o); bond(w, o, e, -0.15, false);
      if (fought) this.fought(ctx, e, o, A, true);
    },
    fought(ctx, e, o, A, won) {
      const { w, tick, village } = ctx, ov = ctx.byId?.[w.get(o, 'Home')?.village ?? 0]; if (!ov) return;
      offend(w, ctx.byId[0] ?? village, village, ov, A.item, 0.6);
      for (const v of [village, ov]) log(v, tick, `${nameOf(w, e)} y ${nameOf(w, o)}, de ${factionOf(ov).name}, se pelearon por ${over(A.item)}: ${won ? `${nameOf(w, o)} se fue golpeado`.replace('golpeado', w.get(o, 'Sex')?.sex === 'F' ? 'golpeada' : 'golpeado') : `${nameOf(w, o)} no se dejó echar`}`);
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.expel = null; ctx.w.get(e, 'Mover').run = false; (b.cooldown ??= {}).Expel = ctx.tick + TICKS_PER_DAY / 40; },
  },
};
