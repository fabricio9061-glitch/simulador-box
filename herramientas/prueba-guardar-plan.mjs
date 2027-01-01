// node herramientas/prueba-guardar-plan.mjs
import '../src/world/vitals.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { World } from '../src/core/ecs.js';
import { serialize, deserialize, toText } from '../src/core/save.js';
import { being } from '../src/world/being.js';
import { bindHive } from '../src/world/insects.js';
import { unpackSwarms } from '../src/world/swarms.js';
import { planText } from '../src/ai/inner.js';

const tick = 915;
function guardar(grid) {
  const map = { W: 2, H: 2, seed: 2026, elev: new Float32Array(4), moist: new Float32Array(4) };
  return serialize({ map, world: new World(), clock: { tick }, grid: { critterState: {}, ...grid } });
}
function abrir(save) {
  const grid = { farmReserved: new Set(), planReserved: new Set() };
  deserialize(JSON.parse(toText(save)), World).applyGrid(grid);
  return grid;
}

test('Una criatura guarda hasta dónde llegó sin arrastrar referencias al mundo', () => {
  const plan = { steps: ['Hunt', 'Rest'], i: 1, text: 'Cazar y descansar', on: true, until: 1200, at: 800, base: 0.4217 };
  const erizo = being({ k: 'hedgehog', sex: 'F', x: 1, y: 1, planAt: 1100, plan: { ...plan, steps: plan.steps.slice() } });
  erizo.plan.presa = erizo;
  const save = guardar({ critters: [erizo] });
  erizo.plan.i = 0;
  erizo.plan.steps.pop();
  const [vuelve] = abrir(save).critters;
  assert.deepEqual(vuelve.plan, plan);
  assert.equal(vuelve.planAt, 1100);
  assert.equal(planText(vuelve, tick), planText({ plan }, tick));
});

test('Cada araña conserva su plan o el que cumplió, incluidos los ceros y la espera', () => {
  const plan = { steps: ['Weave', 'Hunt'], i: 0, text: 'Tejer y cazar', on: false, until: 1240, at: 900, base: 0 };
  const a = being({ k: 'spider', x: 1, y: 1, plan, planAt: 0 });
  const b = being({ k: 'spider', x: 0, y: 0, planDone: { at: 892, text: plan.text }, planAt: 1000 });
  const save = guardar({ bugs: [a, b] });
  b.planDone.text = 'Otro plan';
  const [primera, segunda] = abrir(save).bugs;
  assert.deepEqual(primera.plan, plan);
  assert.equal(primera.planAt, 0);
  assert.equal(segunda.plan, undefined);
  assert.deepEqual(segunda.planDone, { at: 892, text: plan.text });
  assert.equal(segunda.planAt, 1000);
  assert.ok(planText(segunda, tick));
});

test('También viaja con cada insecto al abrir el panal y al reunir el enjambre', () => {
  const h = { x: 0, y: 0, bees: 1 };
  bindHive({}, h);
  h.pool[0].planDone = { text: 'Volver al panal', at: 843 };
  const hormiga = being({ k: 'ant', x: 1, y: 1, sw: { id: 7 }, planAt: 1192 });
  const grid = abrir(guardar({ hives: [h], bugs: [hormiga] }));
  bindHive(grid, grid.hives[0]);
  unpackSwarms(grid);
  assert.deepEqual(grid.hives[0].pool[0].planDone, h.pool[0].planDone);
  assert.equal(grid.bugs[0].planAt, hormiga.planAt);
});

test('Los datos inválidos se omiten sin perder a la criatura', () => {
  const c = being({ k: 'frog', sex: 'F', x: 1, y: 1, planAt: Infinity });
  c.plan = { steps: ['Hunt', c], i: 0, text: 'Cazar', on: false, until: 1000 };
  c.planDone = { at: NaN, text: 'Cazar' };
  const [guardada] = guardar({ critters: [c] }).critters.list;
  assert.equal(guardada.k, 'frog');
  for (const k of ['plan', 'planAt', 'planDone']) assert.ok(!(k in guardada));
});

test('Una partida anterior sin planes sigue abriendo y no inventa ninguno', () => {
  const save = guardar({ critters: [being({ k: 'duck', sex: 'F', x: 1, y: 1, planAt: 1170 })], bugs: [being({ k: 'spider', x: 1, y: 1 })] });
  save.v = 1;
  delete save.yearDays;
  const grid = abrir(save);
  assert.equal(grid.critters[0].planAt, 1170);
  assert.equal(grid.bugs[0].planAt, undefined);
  for (const c of [...grid.critters, ...grid.bugs]) assert.equal(planText(c, tick), '');
});
