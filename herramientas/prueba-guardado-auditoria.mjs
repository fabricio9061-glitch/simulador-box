// node herramientas/prueba-guardado-auditoria.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';
import { World } from '../src/core/ecs.js';
import { serialize, deserialize, toText } from '../src/core/save.js';
import { newBrain } from '../src/world/being.js';
import { newHedgehog } from '../src/world/hedgehog.js';
import { shake, freshness } from '../src/ai/shook.js';
import { toggleSun } from '../src/world/sun.js';
import { weatherSystem } from '../src/world/climate.js';

function guardar(clima = {}) {
  const world = new World(), e = world.create();
  const b = newBrain({ job: { type: 'Flee' }, ire: { foe: 2, v: 0.6, at: 910 },
    alarm: { k: 'wolf', at: 908 }, aware: { e: 2, until: 945 }, call: { x: 1, y: 1, until: 940 },
    retreat: { x: 1, y: 1, until: 930 }, mem: { danger: [{ k: 'wolf', at: 905 }] } });
  shake(b, { nervous: 0.5 }, 2, 'wolf', 1, 1, 910, 4);
  world.add(e, 'Brain', b);
  world.add(e, 'Person', { name: 'Mojarra', own: true });
  const erizo = newHedgehog('F', 1, 1, () => 0.3, { knows: ['isoca'], smellFear: { k: 'wolf', at: 910 } });
  const grid = { ...clima, critterState: {}, critters: [erizo, { k: 'jaguar', sex: 'M', x: 1, y: 1, ire: { foe: e, v: 0.6 }, lure: { e: 3, at: 900 } }] };
  const map = { W: 2, H: 2, seed: 2026, elev: new Float32Array(4), moist: new Float32Array(4) };
  const data = serialize({ params: { name: 'Isla Yacaré' }, map, grid, world, clock: { tick: 915 }, stats: { log: ['Isla Yacaré'] }, village: { faction: { name: 'Los Jureles' } } });
  return { save: JSON.parse(toText(data)), b, e };
}
function abrir(save) {
  const juego = deserialize(save, World);
  const grid = { farmReserved: new Set(), planReserved: new Set() };
  juego.applyGrid(grid);
  return { ...juego, grid };
}

test('Los animales recuerdan sustos, enojo y sabores sin repetir la tarea ni alargar el susto', () => {
  const { save, b, e } = guardar(), { world, grid, tick } = abrir(save), loaded = world.get(e, 'Brain');
  assert.equal(loaded.job, null);
  for (const k of ['ire', 'shook', 'aware', 'retreat', 'alarm', 'call', 'mem']) assert.deepEqual(loaded[k], b[k]);
  assert.equal(freshness(loaded, tick), freshness(b, tick));
  assert.equal(freshness(loaded, b.shook.until), 0);
  const [erizo, jaguar] = grid.critters;
  assert.deepEqual(erizo.knows, ['isoca']);
  assert.equal(erizo.smellFear.at, 910);
  assert.equal(jaguar.ire.foe, e);
  assert.equal(jaguar.lure.e, 3);
});

test('Sol fuerte sigue hasta el amanecer original y no se vuelve a sortear el clima al cargar', () => {
  const clima = {};
  toggleSun(clima, 905);
  const { grid } = abrir(guardar(clima).save);
  for (const k of ['weather', 'sun', 'hot', 'dryDays', 'storm']) assert.equal(grid[k], clima[k]);
  weatherSystem(grid, () => assert.fail('Se sorteó de nuevo'), 1000);
  weatherSystem(grid, () => 0, clima.sun);
  assert.equal(grid.sun, null);
  assert.equal(grid.weather, 'rain');
});

test('Se conservan una tormenta, el cero y el falso', () => {
  const storm = { from: 900, until: 1100, told: true, rain: true };
  const { grid } = abrir(guardar({ storm, dryDays: 0, hot: false, weather: 'clear' }).save);
  assert.deepEqual(grid.storm, storm);
  assert.equal(grid.hot, false);
  assert.equal(grid.dryDays, 0);
  weatherSystem(grid, () => assert.fail(), 1100);
  assert.equal(grid.weather, 'rain');
});

test('Respeta los nombres de hoy y sigue migrando recuerdos del primer formato sin clima', () => {
  const { save, e } = guardar();
  const juego = abrir(save);
  assert.equal(juego.params.name, 'Isla Yacaré');
  assert.equal(juego.world.get(e, 'Person').name, 'Mojarra');
  assert.equal(juego.village.faction.name, 'Los Jureles');
  assert.equal(juego.stats.log[0], 'Isla Yacaré');
  save.v = 1;
  delete save.yearDays;
  save.world.stores.Brain[0][1].mem.danger[0].k = 'yacaré';
  const viejo = abrir(save);
  assert.equal(viejo.params.name, 'Isla Yacaré');
  assert.equal(viejo.world.get(e, 'Brain').mem.danger[0].k, 'cocodrilo');
  weatherSystem(viejo.grid, () => 0.6, 1000);
  assert.equal(viejo.grid.weather, 'clear');
});
