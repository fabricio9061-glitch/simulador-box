// Tareas de los aldeanos: recolectar bayas, llevarlas al almacén, comer y dormir en su choza.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { FARM, farmWork } from '../../world/farm.js';
import { KINDS, ITEM_NAMES, RESOURCES, findResource, regrowTicks, finishPlan } from '../../world/build.js';

export const FOODS = { berries: 0.12, wheat: 0.16 };   // cuánto quita el hambre cada unidad
const WORK_TICKS = { till: 40, sow: 20, harvest: 30 };
const WORK_LABEL = { till: 'Arando', sow: 'Sembrando', harvest: 'Cosechando' };

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
const posOf = (w, e) => tileOf(w.get(e, 'Position'));
const BERRY_FOOD = FOODS.berries;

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

export const foodIn = inv => (inv ? Object.keys(FOODS).reduce((a, f) => a + countOf(inv, f), 0) : 0);

// Casilla de granja con trabajo pendiente más cercana que nadie tenga tomada.
export function findFarmWork(ctx, e, x, y, seedsAvailable) {
  const { grid } = ctx;
  let best = -1, bd = Infinity;
  for (const i of grid.farmList) {
    const work = farmWork(grid, i);
    if (!work || (work === 'sow' && !seedsAvailable)) continue;
    const r = grid.farmReserved.get(i);
    if (r != null && r !== e) continue;
    const d = Math.hypot((i % grid.w) - x, ((i / grid.w) | 0) - y) - (work === 'harvest' ? 6 : 0);   // cosechar primero
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// Plano más cercano que se pueda avanzar con lo que hay (en la mano o en el almacén).
export function findPlan(ctx, e, x, y, carry, store) {
  const { grid } = ctx;
  let best = -1, bd = Infinity;
  for (const i of grid.planList) {
    const r = grid.planReserved.get(i);
    if (r != null && r !== e) continue;
    const k = KINDS[grid.plan[i]], missing = k.need - grid.planHave[i];
    if (missing > 0 && countOf(carry, k.item) + countOf(store, k.item) < 1) continue;
    const d = Math.hypot((i % grid.w) - x, ((i / grid.w) | 0) - y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// Talar o picar: va junto a un árbol o una roca, trabaja y se lleva el material.
const gather = item => ({
  label: RESOURCES[item].label,
  start(ctx, e, job) {
    const { w, grid, tick } = ctx, [x, y] = posOf(w, e);
    job.tile = findResource(grid, item, x, y, tick);
    if (job.tile < 0) { job.ok = false; return; }
    grid.usedUntil[job.tile] = tick + 400;                       // reservada mientras trabaja
    job.ok = goTo(ctx, e, job.tile % grid.w, (job.tile / grid.w) | 0, { adjacent: true, maxNodes: 4000 });
    job.left = RESOURCES[item].ticks;
  },
  step(ctx, e, job) {
    if (!job.ok) return 'FAIL';
    if (!arrived(ctx, e)) return 'RUNNING';
    if (--job.left > 0) return 'RUNNING';
    put(ctx.w.get(e, 'Inventory'), item, RESOURCES[item].amount);
    ctx.grid.usedUntil[job.tile] = ctx.tick + regrowTicks(item);
    job.done = true;
    return 'DONE';
  },
  end(ctx, e, job) { if (job.tile >= 0 && !job.done) ctx.grid.usedUntil[job.tile] = 0; },
});

// Aparta a quien esté parado donde se levanta una cerca o un muro.
function evict(w, grid, i) {
  const tx = i % grid.w, ty = (i / grid.w) | 0;
  for (const o of w.query('Position', 'Mover')) {
    const p = w.get(o, 'Position');
    if (Math.floor(p.x) !== tx || Math.floor(p.y) !== ty) continue;
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      if (grid.passable(tx + dx, ty + dy, false)) { p.x = tx + dx + 0.5; p.y = ty + dy + 0.5; w.get(o, 'Mover').path.length = 0; break; }
    }
  }
}

export const VILLAGER_JOBS = {
  Chop: gather('wood'),
  Mine: gather('stone'),

  // Construir un plano: traer el material del almacén si hace falta, entregarlo y levantar la obra.
  Build: {
    label: 'Construyendo',
    start(ctx, e, job) {
      const { w, grid } = ctx, [x, y] = posOf(w, e), inv = w.get(e, 'Inventory');
      job.st = w.get(e, 'Home')?.storage;
      const store = job.st != null ? w.get(job.st, 'Inventory') : null;
      job.tile = findPlan(ctx, e, x, y, inv, store);
      if (job.tile < 0) { job.ok = false; return; }
      grid.planReserved.set(job.tile, e);
      const k = KINDS[grid.plan[job.tile]], missing = k.need - grid.planHave[job.tile];
      job.kind = grid.plan[job.tile];
      job.phase = missing > countOf(inv, k.item) && store ? 'fetch' : 'go';
      job.ok = job.phase === 'fetch' ? goTo(ctx, e, ...posOf(w, job.st), { adjacent: true, maxNodes: 4000 }) : this.toSite(ctx, e, job);
      job.left = k.ticks;
    },
    toSite(ctx, e, job) {
      const g = ctx.grid;
      return goTo(ctx, e, job.tile % g.w, (job.tile / g.w) | 0, { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid } = ctx, i = job.tile, k = KINDS[job.kind];
      if (grid.plan[i] !== job.kind) return 'FAIL';                   // lo derribaron
      const name = k.name.toLowerCase();
      job.label = job.phase === 'fetch' ? `Buscando ${ITEM_NAMES[k.item]} para ${k.art} ${name}` : `Construyendo ${k.art} ${name}`;
      if (!arrived(ctx, e)) return 'RUNNING';
      const inv = w.get(e, 'Inventory');
      if (job.phase === 'fetch') {
        const missing = k.need - grid.planHave[i] - countOf(inv, k.item);
        put(inv, k.item, take(w.get(job.st, 'Inventory'), k.item, Math.max(0, missing)));
        job.phase = 'go';
        job.ok = this.toSite(ctx, e, job);
        return 'RUNNING';
      }
      if (grid.planHave[i] < k.need) grid.planHave[i] += take(inv, k.item, k.need - grid.planHave[i]);
      if (grid.planHave[i] < k.need) return 'FAIL';                    // faltó material
      if (--job.left > 0) return 'RUNNING';
      finishPlan(grid, i);
      if (job.kind !== 3) evict(w, grid, i);
      return 'DONE';
    },
    end(ctx, e, job) { if (job.tile >= 0 && ctx.grid.planReserved.get(job.tile) === e) ctx.grid.planReserved.delete(job.tile); },
  },

  // Arar, sembrar o cosechar una casilla de granja.
  Farm: {
    label: 'Trabajando en la granja',
    start(ctx, e, job) {
      const { w, grid } = ctx, [x, y] = posOf(w, e), st = w.get(e, 'Home')?.storage;
      const seeds = st != null ? countOf(w.get(st, 'Inventory'), 'seeds') : 0;
      job.tile = findFarmWork(ctx, e, x, y, seeds > 0);
      if (job.tile < 0) { job.ok = false; return; }
      job.work = farmWork(grid, job.tile);
      grid.farmReserved.set(job.tile, e);
      job.ok = goTo(ctx, e, job.tile % grid.w, (job.tile / grid.w) | 0, { maxNodes: 4000 });
      job.left = WORK_TICKS[job.work];
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid } = ctx, i = job.tile;
      if (farmWork(grid, i) !== job.work) return 'FAIL';               // alguien la cambió
      job.label = WORK_LABEL[job.work] + (arrived(ctx, e) ? '' : ' (yendo)');
      if (!arrived(ctx, e)) return 'RUNNING';
      if (--job.left > 0) return 'RUNNING';
      if (job.work === 'till') grid.farm[i] = FARM.TILLED;
      else if (job.work === 'sow') {
        const st = w.get(e, 'Home')?.storage;
        if (st == null || !take(w.get(st, 'Inventory'), 'seeds', 1)) return 'FAIL';
        grid.farm[i] = FARM.SOWN; grid.growth[i] = 0;
      } else {                                                          // cosechar: trigo y semillas
        const inv = w.get(e, 'Inventory');
        put(inv, 'wheat', 3); put(inv, 'seeds', 2);
        grid.farm[i] = FARM.TILLED; grid.growth[i] = 0;
      }
      return 'DONE';
    },
    end(ctx, e, job) { if (job.tile >= 0 && ctx.grid.farmReserved.get(job.tile) === e) ctx.grid.farmReserved.delete(job.tile); },
  },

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
    label: 'Llevando cosas al almacén',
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
      for (const item of Object.keys(inv.items)) put(w.get(st, 'Inventory'), item, take(inv, item, countOf(inv, item)));
      return 'DONE';
    },
  },

  // Come lo que lleva encima; si no, va al almacén y come allí.
  EatStored: {
    label: 'Comiendo',
    start(ctx, e, job) {
      const { w } = ctx, inv = w.get(e, 'Inventory');
      job.next = 0;
      if (foodIn(inv) > 0) { job.from = inv; job.ok = true; w.get(e, 'Mover').path.length = 0; return; }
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
      const item = Object.keys(FOODS).find(f => countOf(job.from, f) > 0);
      if (!item || !take(job.from, item, 1)) return n.hunger > 0.5 ? 'DONE' : 'FAIL';
      n.hunger = Math.min(1, n.hunger + FOODS[item]);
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
