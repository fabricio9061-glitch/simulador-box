// La tarea del zombie grande (world/zombie.js): camina lento y a los tropezones hacia el vivo que tenga más cerca y lo muerde. No le teme a nada, ni al fuego.
// Sin nadie a la vista va hacia donde otro zombie persigue a alguien; el que era una persona vuelve, sin saber por qué, para el lado de su casa.
import { findPath } from '../pathfinding.js';
import { aName } from '../mind.js';
import { engage, jolt } from '../../world/melee.js?v=798';
import { alive } from '../../world/frenzy.js';
import { bite, dropFoe, hordeNear, pickLiving, zombieB, zombieOf } from '../../world/zombie.js';
import { nameOf } from '../../world/family.js';

const nameX = (w, F) => (typeof F === 'number' ? w.has(F, 'Person') ? nameOf(w, F) : aName(w.get(F, 'Species').id) : aName(F.k));
function shamble(ctx, e, job, M) {
  const { w, grid, rng, tick } = ctx, mv = w.get(e, 'Mover'), p = w.get(e, 'Position'); if (mv.path.length || tick < (job.turn ?? 0)) return;
  const h = hordeNear(w, p, 18, tick), home = !h && M.home && rng() < 0.4 && Math.hypot(M.home[0] - p.x, M.home[1] - p.y) > 5 ? M.home : null, g = h ?? home;
  const a = g ? Math.atan2(g[1] - p.y, g[0] - p.x) : 0, r = g ? Math.min(6, Math.hypot(g[0] - p.x, g[1] - p.y)) : 0;
  const t = grid.nearbyTile(rng, Math.floor(p.x + Math.cos(a) * r), Math.floor(p.y + Math.sin(a) * r), g ? 2 : 6); job.turn = tick + 30 + Math.floor(rng() * 90); if (!t) return;
  mv.path = findPath(grid, Math.floor(p.x), Math.floor(p.y), t[0], t[1], { gates: false, maxNodes: 500 }) ?? []; mv.run = false;
}
export const ZOMBIE_JOBS = {
  Zombie: {
    label: 'Zombie',
    start(ctx, e, job) { ctx.w.get(e, 'Mover').path.length = 0; job.next = 0; },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, b = w.get(e, 'Brain'), M = zombieOf(b), mv = w.get(e, 'Mover'); if (!M) return 'DONE';
      job.act = null; mv.run = false;
      if (tick < M.rise) { mv.path.length = 0; job.label = 'Se desplomó: algo le está cambiando el cuerpo'; return 'RUNNING'; }
      b.asleep = false;
      let F = M.foe == null ? null : w.has(M.foe, 'Critter') ? w.get(M.foe, 'Critter') : M.foe;
      if (F != null && (!alive(w, F) || zombieB(w, F) || (typeof F === 'number' ? w.get(F, 'Brain') : F)?.zv)) { dropFoe(M, tick); F = null; }
      if (F == null && tick >= (M.next ?? 0)) { M.next = tick + 16; F = pickLiving(w, grid, e, tick, 13); job.next = 0; job.flank = null; }
      job.foe = M.foe;
      if (F == null) { if (tick < (M.next ?? 0) - 40) { job.label = 'Parado, con la mirada perdida'; mv.path.length = 0; } else { job.label = 'Camina sin rumbo, a los tropezones'; shamble(ctx, e, job, M); } return 'RUNNING'; }
      job.label = `Va detrás de ${nameX(w, F)}`; job.act = 'reach';
      const near = engage(ctx, e, F, job, { walk: true, maxNodes: 600 });
      if (near === 'no' || ++M.chase > 500 || (F.z ?? 0) > 1) { dropFoe(M, tick, true); return 'RUNNING'; }
      if (near !== 'there') return 'RUNNING';
      if (!job.next) job.next = tick + 10;                                 // el manotazo se ve venir: el que está atento se corre
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 28 + Math.floor(rng() * 14); M.chase = 0; job.hitAt = tick;
      bite(w, grid, rng, tick, e, F); if (alive(w, F)) jolt(ctx, F, e, 0.12);
      return 'RUNNING';
    },
    end(ctx, e) { const m = ctx.w.get(e, 'Mover'); if (m) m.run = false; },
  },
};
