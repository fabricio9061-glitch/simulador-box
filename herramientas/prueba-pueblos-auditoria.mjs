// node herramientas/prueba-pueblos-auditoria.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js'; // inicializa primero el ciclo de módulos de las criaturas
import { World } from '../src/core/ecs.js';
import { TICKS_PER_DAY as DAY } from '../src/core/time.js';
import { countOf, take, total } from '../src/entities/inventory.js';
import { housingSystem, finishUpgrade } from '../src/world/housing.js';
import { scoped } from '../src/world/kingdoms.js';
import { FARM, initFarms, VISITS } from '../src/world/farm.js';
import { CROPS } from '../src/data/harvest.js';
import { VILLAGER_JOBS } from '../src/ai/jobs/villager-jobs.js';
import { SETTLE_JOBS } from '../src/ai/jobs/settle-jobs.js';

function human(w, home, days = 80) {
  const e = w.create();
  w.add(e, 'Home', home);
  w.add(e, 'Age', { ticks: days * DAY, max: 500000 });
  w.add(e, 'Species', { id: 'human' });
  return e;
}

test('Cada pueblo tiene sus dos días de espera entre mejoras', () => {
  const w = new World(), grid = { planList: [], farmList: [] };
  const towns = [0, 1].map(id => {
    const storage = w.create(), huts = [w.create(), w.create()];
    w.add(storage, 'Inventory', { items: { berries: 40, wood: 20 }, cap: Infinity });
    for (const hut of huts) {
      const owners = [80, 80, 1].map(age => human(w, { village: id, storage, hut }, age));
      w.add(owners[2], 'Family', { mother: owners[0] });
      w.add(hut, 'Structure', { kind: 'hut', owners, beds: 2, level: 1 });
    }
    return { id, storage, huts, rooted: true, auto: false };
  });
  const run = tick => { for (const v of towns) housingSystem(scoped(w, v.id), grid, v, tick); };
  run(900);
  for (const v of towns) {
    assert.equal(v.upgrading, v.huts[0]);
    finishUpgrade(w, grid, v, v.upgrading);
  }
  run(900 + 2 * DAY - 300);
  for (const v of towns) assert.equal(v.upgrading, null);
  run(900 + 2 * DAY);
  for (const v of towns) assert.equal(v.upgrading, v.huts[1]);
});

function field(crops, storageX = 5) {
  const w = new World(), grid = { w: 12, h: 12, passable: () => true, cost: () => 1 };
  const storage = w.create(), e = human(w, { storage, village: 0 }), village = { id: 0, storage };
  const bag = { cap: 8, items: {} }, store = { cap: Infinity, items: { wood: 10, seeds: 3, vseeds: 3, berries: 6 } };
  w.add(storage, 'Position', { x: storageX + 0.5, y: 6.5 });
  w.add(storage, 'Inventory', store);
  w.add(e, 'Inventory', bag);
  w.add(e, 'Position', { x: 4.5, y: 5.5 });
  w.add(e, 'Mover', { path: [] });
  w.add(e, 'Brain', {});
  w.add(e, 'Needs', { hunger: 1, energy: 1, thirst: 1 });
  initFarms(grid);
  for (const crop of crops) {
    const i = 5 * grid.w + 4 + grid.farmList.length;
    grid.farmList.push(i);
    grid.farm[i] = FARM.RIPE;
    grid.crop[i] = CROPS.findIndex(c => c.id === crop);
    grid.pollen[i] = VISITS;
  }
  const ctx = { w, grid, village, tick: 900, rng: () => 0.9 };
  function run(task) {
    const job = {}, m = w.get(e, 'Mover'), p = w.get(e, 'Position');
    task.start(ctx, e, job);
    let state = 'RUNNING';
    for (let j = 0; j < 300; j++) {
      ctx.tick++;
      if (m.path.length) {
        const [x, y] = m.path.shift(); p.x = x + 0.5; p.y = y + 0.5;
      } else {
        state = task.step(ctx, e, job);
        if (state !== 'RUNNING' || job.phase === 'wait') break;
      }
    }
    task.end(ctx, e, job);
    return job.phase === 'wait' ? 'wait' : state;
  }
  return {
    bag, store, grid,
    harvest: () => run(VILLAGER_JOBS.Farm),
    pack() {
      village.trek = { members: [e], ready: [], go: false };
      assert.equal(run(SETTLE_JOBS.Settle), 'wait');
    },
  };
}

test('El granjero deja el algodón al preparar el viaje y cada recurso se conserva', () => {
  const { bag, store, harvest, pack } = field(['cotton', 'cotton', 'cotton']);
  assert.equal(harvest(), 'DONE');
  assert.equal(bag.items.cotton, 12); // gavilla en brazos además de la bolsa
  pack();
  assert.equal(store.items.cotton, 12);
  assert.equal(total(bag), bag.cap);
  assert.equal(bag.items.wood, 5);
  for (const [k, n] of Object.entries({ cotton: 12, wood: 10, seeds: 3, vseeds: 3, berries: 6 })) {
    assert.equal(countOf(bag, k) + countOf(store, k), n, k);
  }
});

test('Una extracción negativa o una bolsa sin lugar no aumenta el almacén', () => {
  const { bag, store, pack } = field([]);
  const before = { ...store.items };
  assert.equal(take(store, 'wood', -4), 0);
  bag.items.wool = 12;
  pack();
  assert.deepEqual(store.items, before);
  assert.equal(bag.items.wool, 12);
});

test('Con lugar para ocho y nueve de cosecha, descarga primero y guarda todo', () => {
  const { bag, store, grid, harvest } = field(['bean']);
  bag.items.cotton = 24;
  assert.equal(harvest(), 'DONE');
  assert.equal(store.items.cotton, 24);
  assert.equal(bag.items.bean, 7);
  assert.equal(bag.items.vseeds, 2);
  assert.equal(grid.farm[grid.farmList[0]], FARM.TILLED);
});

test('Si no puede descargar, las habas quedan maduras en el campo', () => {
  const { bag, grid, harvest } = field(['bean'], 10);
  bag.items.cotton = 24;
  // El aldeano está en la casilla sembrada. La puerta del almacén queda del otro lado del agua.
  grid.cost = x => x === 7 ? Infinity : 1;
  assert.equal(harvest(), 'FAIL');
  assert.equal(grid.farm[grid.farmList[0]], FARM.RIPE);
  assert.equal(bag.items.cotton, 24);
  assert.equal(grid.farmReserved.size, 0);
});
