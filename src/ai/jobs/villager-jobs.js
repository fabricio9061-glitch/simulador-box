// Tareas de los aldeanos: recolectar bayas, llevarlas al almacén, comer y dormir en su choza.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { countOf, put, take, total } from '../../entities/inventory.js';

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
const posOf = (w, e) => tileOf(w.get(e, 'Position'));
const BERRY_FOOD = 0.12;            // cuánto quita el hambre una baya

// Arbusto con bayas más cercano a (x, y) que nadie esté cosechando.
export function findBush(ctx, x, y, maxDist = 40) {
  const { grid } = ctx, reserved = grid.bushReserved ??= new Map();
  let best = -1, bd = maxDist;
  for (const i of grid.bushList) {
    if (grid.berries[i] < 1 || (reserved.has(i) && reserved.get(i) !== ctx.self)) continue;
    const d = Math.hypot((i % grid.w) - x, ((i / grid.w) | 0) - y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

export const VILLAGER_JOBS = {
  Forage: {
    label: 'Recolectando bayas',
    start(ctx, e, job) {
      const [x, y] = posOf(ctx.w, e);
      ctx.self = e;
      job.bush = findBush(ctx, x, y);
      if (job.bush < 0) { job.ok = false; return; }
      ctx.grid.bushReserved.set(job.bush, e);
      job.ok = goTo(ctx, e, job.bush % ctx.grid.w, (job.bush / ctx.grid.w) | 0, { maxNodes: 4000 });
      job.next = 0;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { grid, w, tick } = ctx, inv = w.get(e, 'Inventory');
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 12;
      if (grid.berries[job.bush] < 1) return 'DONE';
      grid.berries[job.bush] -= 1;
      const n = w.get(e, 'Needs');
      if (n.hunger < 0.35) n.hunger = Math.min(1, n.hunger + BERRY_FOOD);   // con mucha hambre se la come
      else if (!put(inv, 'berries', 1)) return 'DONE';
      return total(inv) >= inv.cap ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { if (job.bush >= 0 && ctx.grid.bushReserved?.get(job.bush) === e) ctx.grid.bushReserved.delete(job.bush); },
  },

  Haul: {
    label: 'Llevando bayas al almacén',
    start(ctx, e, job) {
      const st = ctx.w.get(e, 'Home')?.storage;
      if (st == null || !ctx.w.has(st, 'Inventory')) { job.ok = false; return; }
      const [sx, sy] = posOf(ctx.w, st);
      job.ok = goTo(ctx, e, sx, sy, { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w } = ctx, inv = w.get(e, 'Inventory'), st = w.get(e, 'Home').storage;
      put(w.get(st, 'Inventory'), 'berries', take(inv, 'berries', countOf(inv, 'berries')));
      return 'DONE';
    },
  },

  // Come lo que lleva encima; si no, va al almacén y come allí.
  EatStored: {
    label: 'Comiendo',
    start(ctx, e, job) {
      const { w } = ctx, inv = w.get(e, 'Inventory');
      job.next = 0;
      if (countOf(inv, 'berries') > 0) { job.from = inv; job.ok = true; w.get(e, 'Mover').path.length = 0; return; }
      const st = w.get(e, 'Home')?.storage;
      if (st == null) { job.ok = false; return; }
      job.from = w.get(st, 'Inventory');
      const [sx, sy] = posOf(w, st);
      job.ok = goTo(ctx, e, sx, sy, { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      if (ctx.tick < job.next) return 'RUNNING';
      job.next = ctx.tick + 15;
      const n = ctx.w.get(e, 'Needs');
      if (!take(job.from, 'berries', 1)) return n.hunger > 0.5 ? 'DONE' : 'FAIL';
      n.hunger = Math.min(1, n.hunger + BERRY_FOOD);
      return n.hunger >= 0.95 ? 'DONE' : 'RUNNING';
    },
  },

  // Va a su choza y duerme en su cama; sin choza, duerme donde está.
  Rest: {
    label: 'Yendo a dormir',
    start(ctx, e, job) {
      const hut = ctx.w.get(e, 'Home')?.hut;
      job.going = false;
      if (hut != null && ctx.w.has(hut, 'Structure')) {
        const [hx, hy] = posOf(ctx.w, hut);
        job.going = goTo(ctx, e, hx, hy, { adjacent: true, maxNodes: 4000 });
      }
    },
    step(ctx, e, job) {
      const { w, clock } = ctx, brain = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (job.going && !arrived(ctx, e)) return 'RUNNING';
      if (!brain.asleep) { brain.asleep = true; job.label = job.going ? 'Durmiendo en su choza' : 'Durmiendo al aire libre'; }
      const sp = SPECIES[w.get(e, 'Species').id], restTime = sp.nocturnal ? !clock.isNight : clock.isNight;
      return n.energy >= 0.98 && !restTime ? 'DONE' : n.energy >= 1 && n.hunger < 0.3 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').asleep = false; },
  },
};
