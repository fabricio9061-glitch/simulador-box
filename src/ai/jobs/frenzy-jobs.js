// Fuera de sí (world/frenzy.js), los grandes y la gente: elige a uno, se le tira encima, le pega unas veces, lo deja y va por otro.
import { forceOf } from '../../world/mettle.js?v=950';
import { findPath } from '../pathfinding.js';
import { aName, mindOf } from '../mind.js';
import { SPECIES } from '../../data/species.js';
import { fighter, pickMove, spareFor } from '../fight-moves.js?v=950';
import { handled } from '../temper.js';
import { engage, blowNow, jolt } from '../../world/melee.js?v=950';
import { blow, rampage, rageArm, swing, wrong } from '../../world/brawl.js?v=950';
import { bodyOf, hurtF } from '../fight.js';
import { bond } from '../../world/social.js';
import { nameOf } from '../../world/family.js';
import { lifeStage } from '../../entities/spawn.js';
import { burst, floatText } from '../../core/fx.js';
import { hooks, madOf } from '../../world/mad.js';
import { alive, at, isBug, lash, leaveFoe, pickFoe } from '../../world/frenzy.js';

const nameX = (w, F) => (typeof F === 'number' ? w.has(F, 'Person') ? nameOf(w, F) : aName(w.get(F, 'Species').id) : aName(F.k));
function wander(ctx, e, job) {                                             // va y viene sin rumbo
  const { w, grid, rng, tick } = ctx, mv = w.get(e, 'Mover'), p = w.get(e, 'Position'); if (mv.path.length || tick < (job.turn ?? 0)) return;
  const t = grid.nearbyTile(rng, Math.floor(p.x), Math.floor(p.y), 6); job.turn = tick + 12 + Math.floor(rng() * 30); if (!t) return;
  mv.path = findPath(grid, Math.floor(p.x), Math.floor(p.y), t[0], t[1], { gates: mv.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates, maxNodes: 500 }) ?? []; mv.run = rng() < 0.6;
}
// Un golpe de una persona fuera de sí a otra: lastima y no mata, como en una crisis de furia (villager-jobs.js, Breakdown).
function hitNeighbor(ctx, e, V, M) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), q = w.get(V, 'Position'), vb = w.get(V, 'Brain'), armed = rageArm(w, e);
  blow(w, e, V, tick, armed ? 0.14 : 0.08, armed ? 0.18 : 0.3); wrong(w, V, e, 'golpe', tick, 0.25); jolt(ctx, V, e);
  if (mindOf(w, V).bold > 0.55 && lifeStage(w, V) !== 'old' && !w.has(V, 'Pregnancy') && !vb.asleep && rng() < 0.5) { swing(w, V, tick); q.face = -p.face; q.dir = 'side'; w.get(V, 'Mover').path.length = 0; blow(w, V, e, tick, 0.05); }
  else if (!vb.asleep && !w.has(V, 'Soldier')) { vb.retreat = { x: p.x, y: p.y, until: tick + 80 }; vb.nextThink = tick; }
  const S = w.get(V, 'Mood'); if (S && S.stress < 0.75) S.stress += 0.05;
  rampage(grid, e, V, tick); bond(w, V, e, -0.12, false);
  burst(q.x, q.y - 0.5, 'dust', rng); floatText(q.x, q.y - 1, '¡Pum!', '#ff8a7a');
  M.hits++; if (M.hits === 1) M.n++; if (M.hits >= M.most) leaveFoe(M, tick);
}
// A un animal, con lo que lleve en la mano: le duele y decide si devuelve el golpe o se va.
function hitBeast(ctx, e, F, M) {
  const { w, grid, tick, rng } = ctx, q = at(w, F), max = typeof F === 'number' ? w.get(F, 'Health').max : bodyOf(F), dmg = (rageArm(w, e) ? 11 : 4.5) * forceOf(w, e) * (0.7 + 0.6 * rng());
  burst(q.x, q.y - 0.3, 'dust', rng); floatText(q.x, q.y - 0.9, '¡Zas!', '#ffb070'); jolt(ctx, F, e);
  const dead = hurtF(w, F, max < 15 ? Math.min(dmg, max * 0.4) : dmg, 'los aldeanos'); hooks.saw?.(w, grid, tick, e, F, dead); if (!dead) handled(w, grid, rng, F, e, dmg / max, tick);
  M.hits++; if (M.hits === 1) M.n++; if (dead || M.hits >= M.most) leaveFoe(M, tick);
}
export const FRENZY_JOBS = {
  Frenzy: {
    label: 'Fuera de sí: se le tira a todo',
    start(ctx, e, job) { const { w } = ctx, m = w.get(e, 'Mover'), p = w.get(e, 'Position'); m.path.length = 0; job.home = [p.x, p.y]; job.next = 0; },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, b = w.get(e, 'Brain'), M = madOf(b, tick), mv = w.get(e, 'Mover'), person = w.has(e, 'Person'), fem = w.get(e, 'Sex')?.sex === 'F';
      if (!M) return 'DONE';
      if (job.held) {                                                     // lo sujetaron: forcejea un rato y se va calmando
        if (!job.spent) { job.spent = true; M.foe = null; mv.run = false; mv.path.length = 0; M.until = Math.min(M.until, tick + 160); job.foe = null; job.label = fem ? 'Fuera de sí: la sujetaron y se va calmando' : 'Fuera de sí: lo sujetaron y se va calmando'; }
        return 'RUNNING';
      }
      const n = w.get(e, 'Needs'); if (n) n.energy = Math.max(0.05, n.energy - 0.0002);
      let F = M.foe == null ? null : w.has(M.foe, 'Critter') ? w.get(M.foe, 'Critter') : M.foe;
      if (F != null && !alive(w, F)) { leaveFoe(M, tick); F = null; }
      if (F == null && tick >= (M.next ?? 0)) { M.next = tick + 14; F = pickFoe(w, grid, e, tick, 14); job.lands = 0; job.move = null; job.next = 0; job.flank = null; }
      job.foe = M.foe;
      if (F == null) { job.label = 'Fuera de sí: va y viene sin rumbo'; wander(ctx, e, job); return 'RUNNING'; }
      job.label = `Fuera de sí: se le tira a ${nameX(w, F)}`;
      const small = typeof F !== 'number' && isBug(F), man = typeof F === 'number' && w.has(F, 'Person');
      const near = engage(ctx, e, F, job, { gap: !small && fighter(w, e) ? spareFor(w, F) : 0, maxNodes: 900 });
      if (near === 'no' || ++M.chase > 200 || (F.z ?? 0) > 1) { leaveFoe(M, tick, true); return 'RUNNING'; }   // no hay cómo llegarle: busca a otro
      if (person) {
        if (blowNow(ctx, e, job, near === 'there', 24, small || man && !rageArm(w, e) ? 'fists' : undefined) !== 'hit') return 'RUNNING';
        M.chase = 0; if (man) hitNeighbor(ctx, e, F, M); else if (small) lash(w, grid, rng, tick, e, F); else hitBeast(ctx, e, F, M);
      } else {
        if (near !== 'there') return 'RUNNING';
        if (!job.move && fighter(w, e)) job.move = pickMove(ctx, e, F);
        if (!job.next) job.next = tick + 5;                               // toma impulso: el primer golpe se ve venir
        if (tick < job.next) return 'RUNNING';
        job.next = tick + 20 + Math.floor(rng() * 8); M.chase = 0;
        lash(w, grid, rng, tick, e, F); if (alive(w, F)) jolt(ctx, F, e, 0.12);
        if (fighter(w, e)) { job.did = job.move; job.move = alive(w, F) ? pickMove(ctx, e, F) : null; }
      }
      if (M.foe == null) M.next = tick + 10 + Math.floor(rng() * 20);
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false; b.swing = null; if (ctx.grid.brawls) ctx.grid.brawls = ctx.grid.brawls.filter(f => !(f.mad && f.a === e)); },
  },
};
