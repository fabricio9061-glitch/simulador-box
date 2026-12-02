// Tareas de los animales. Cada una es una pequeña máquina de estados:
// start(ctx, e, job) prepara; step(ctx, e, job) devuelve 'RUNNING' | 'DONE' | 'FAIL'; end(ctx, e, job) limpia.
import { findPath } from '../pathfinding.js';
import { SPECIES } from '../../data/species.js';
import { threatNear, carcassNear, preyNear, tileOf } from '../senses.js';

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;

export const JOBS = {
  Wander: {
    label: 'Paseando',
    start(ctx, e, job) {
      const [x, y] = tileOf(ctx.w.get(e, 'Position'));
      const hungry = ctx.w.get(e, 'Needs').hunger < 0.6;      // con hambre explora más lejos
      const t = ctx.grid.nearbyTile(ctx.rng, x, y, hungry ? 14 : 6);
      job.ok = t && goTo(ctx, e, t[0], t[1], { maxNodes: 1200 });
      job.wait = 20 + Math.floor(ctx.rng() * 60);
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      return --job.wait > 0 ? 'RUNNING' : 'DONE';
    },
  },

  Sleep: {
    label: 'Durmiendo',
    start(ctx, e) { ctx.w.get(e, 'Brain').asleep = true; ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e) {
      const n = ctx.w.get(e, 'Needs'), sp = SPECIES[ctx.w.get(e, 'Species').id];
      const restTime = sp.nocturnal ? !ctx.clock.isNight : ctx.clock.isNight;
      return n.energy >= 0.98 && !restTime ? 'DONE' : n.energy >= 1 && n.hunger < 0.3 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').asleep = false; },
  },

  Flee: {
    label: 'Huyendo',
    start(ctx, e, job) {
      const t = threatNear(ctx.w, e);
      if (!t) { job.ok = false; return; }
      const p = ctx.w.get(e, 'Position'), q = ctx.w.get(t.e, 'Position');
      const d = Math.hypot(p.x - q.x, p.y - q.y) || 1, ux = (p.x - q.x) / d, uy = (p.y - q.y) / d;
      let target = null;
      for (const ang of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {     // probar direcciones cerca de "lejos del lobo"
        const c = Math.cos(ang), s = Math.sin(ang);
        const tx = Math.round(p.x + (ux * c - uy * s) * 8), ty = Math.round(p.y + (ux * s + uy * c) * 8);
        if (ctx.grid.passable(tx, ty)) { target = [tx, ty]; break; }
      }
      job.ok = target && goTo(ctx, e, target[0], target[1], { maxNodes: 600 });
      ctx.w.get(e, 'Mover').run = true;
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : arrived(ctx, e) ? 'DONE' : 'RUNNING'; },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  // Vacas: buscar la mejor casilla con pasto cerca, ir y comer.
  Graze: {
    label: 'Pastando',
    start(ctx, e, job) {
      const { grid, rng } = ctx, [x, y] = tileOf(ctx.w.get(e, 'Position'));
      let best = null, bs = 0.2;
      const here = y * grid.w + x;
      if (grid.grass[here] > 0.3) best = [x, y];
      else for (let k = 0; k < 50; k++) {
        const r = 1 + rng() * 9, a = rng() * 6.283, tx = Math.round(x + Math.cos(a) * r), ty = Math.round(y + Math.sin(a) * r);
        if (!grid.passable(tx, ty)) continue;
        const s = grid.grass[ty * grid.w + tx] - r * 0.03;
        if (s > bs) { bs = s; best = [tx, ty]; }
      }
      job.ok = best && goTo(ctx, e, best[0], best[1], { maxNodes: 800 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { grid, w } = ctx, [x, y] = tileOf(w.get(e, 'Position')), i = y * grid.w + x, n = w.get(e, 'Needs');
      const bite = Math.min(grid.grass[i], 0.003);
      grid.grass[i] -= bite; n.hunger = Math.min(1, n.hunger + bite * 1.6);
      if (n.hunger >= 0.97) return 'DONE';
      return grid.grass[i] < 0.03 ? 'DONE' : 'RUNNING';     // se acabó aquí: volver a pensar
    },
  },

  // Lobos: comer un cadáver cercano o perseguir y atacar una presa.
  Hunt: {
    label: 'Cazando',
    start(ctx, e, job) {
      const sp = SPECIES[ctx.w.get(e, 'Species').id];
      const smell = sp.sight * (ctx.w.get(e, 'Needs').hunger < 0.5 ? 2.5 : 1.5);
      const c = carcassNear(ctx.w, e, smell);
      job.target = c ? c.e : preyNear(ctx.w, e, smell)?.e;
      job.repathAt = 0; job.giveUpAt = ctx.tick + 350; job.nextBite = 0;
    },
    step(ctx, e, job) {
      const { w } = ctx, t = job.target;
      if (t == null || !w.has(t, 'Position')) return 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(t, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      const [ax, ay] = tileOf(p), [bx, by] = tileOf(q), touching = Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1;
      const mover = w.get(e, 'Mover'), carcass = w.get(t, 'Carcass');
      job.label = carcass ? 'Comiendo' : 'Cazando';
      if (touching) {                                         // casilla vecina (también en diagonal)
        mover.path.length = 0; mover.run = false;
        if (carcass) {                                          // comer
          const n = w.get(e, 'Needs'), bite = Math.min(carcass.meat, 0.08);
          carcass.meat -= bite; n.hunger = Math.min(1, n.hunger + bite / 12);
          return n.hunger >= 0.97 || carcass.meat <= 0 ? 'DONE' : 'RUNNING';
        }
        if (ctx.tick >= job.nextBite) {                         // atacar
          const sp = SPECIES[w.get(e, 'Species').id], h = w.get(t, 'Health');
          h.hp -= sp.attack * w.get(e, 'Genes').size; h.cause = 'depredador';
          job.nextBite = ctx.tick + 10;
        }
        return 'RUNNING';
      }
      if (!carcass && ctx.tick > job.giveUpAt) return 'FAIL';   // se escapó
      if (ctx.tick >= job.repathAt || !mover.path.length) {
        const [tx, ty] = tileOf(q);
        if (!goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 1500 })) return 'FAIL';
        job.repathAt = ctx.tick + 15;
      }
      mover.run = !carcass && d < 9;
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};
