// node --test herramientas/prueba-planes-mente.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';
import { World } from '../src/core/ecs.js';
import { planScores, planChose, planEnded, planText, plannedStep } from '../src/ai/inner.js';
import { jobStarted, jobEnded } from '../src/ai/human-mind.js';
import { newBrain } from '../src/world/being.js';
import { serialize, deserialize, toText } from '../src/core/save.js';

function individual(person = false, traits = {}) {
  const w = new World(), e = w.create(), b = newBrain({ home: [30, 5] });
  const n = { thirst: 0.2, hunger: 0.3, social: 0.8, energy: 1, sleep: 0.8 };
  w.add(e, 'Brain', b); w.add(e, 'Species', { id: person ? 'human' : 'deer' });
  w.add(e, 'Position', { x: 2, y: 5 }); w.add(e, 'Needs', n);
  w.add(e, 'Genes', { mind: { active: 0.5, curious: 0.5, social: 0.5, nervous: 0.5, bold: 0.5, ...traits } });
  if (person) { w.add(e, 'Person', { name: 'Mar' }); w.add(e, 'Inventory', { items: {}, cap: 8 }); }
  const ctx = { w, grid: {}, tick: 2400, clock: { hour: person ? 10 : 16 } };
  const think = S => { planScores(ctx, e, S); return S; };
  function choose(type) {
    if (b.job) planEnded(ctx, e, b.job, 'RUNNING');
    if (b.plan) planChose(ctx, e, b, type);
    b.job = { type }; jobStarted(ctx, e, b.job);
  }
  function finish(result) {
    ctx.tick += 30;
    jobEnded(ctx, e, b.job, result); planEnded(ctx, e, b.job, result); b.job = null;
  }
  return { w, e, ctx, b, n, think, choose, finish };
}

test('Un ciervo huye, vuelve a tener sed y sólo avanza al beber, comer y llegar de verdad', () => {
  const { w, e, ctx, b, n, think, choose, finish } = individual();
  think({ Drink: 0.8, Graze: 0.6 });
  assert.deepEqual(b.plan.steps, ['Drink', 'Graze', 'GoHome']);
  choose('Drink');
  assert.match(planText(b, ctx.tick), /tomar agua \(ahora\)/);
  assert.equal(think({ Flee: 1, Drink: 0.8 }).Drink, 0.8);
  choose('Flee'); finish('DONE');
  assert.equal(b.plan.i, 0);
  assert.doesNotMatch(planText(b, ctx.tick), /✓|ahora|Cumplió/);
  assert.ok(think({ Drink: 0.8 }).Drink > 0.8);
  choose('Drink'); n.thirst = 1; finish('DONE');
  assert.equal(b.plan.i, 1);
  assert.match(planText(b, ctx.tick), /tomar agua ✓/);
  think({ Graze: 0 }); assert.equal(b.plan.i, 1);
  choose('Graze'); n.hunger = 0.99; finish('DONE');
  assert.ok(think({ Wander: 0.1 }).GoHome > 0);
  choose('GoHome'); finish('DONE');  // se agotó el tiempo de caminar, sigue a 28 casillas
  assert.equal(b.plan.i, 2);
  assert.ok(!b.planDone);
  w.get(e, 'Position').x = 29;
  think({ Wander: 0.1 });
  assert.equal(b.plan, null);
  assert.match(planText(b, ctx.tick), /^Cumplió/);
});

test('Un camino fallido no salta pasos, no reactiva una tarea bloqueada ni da un éxito al vencer', () => {
  const { b, ctx, choose, think, finish } = individual();
  think({ Drink: 0.6, Graze: 0.3 }); choose('Drink'); finish('FAIL');
  assert.equal(plannedStep(b, ctx.tick), null);
  b.cooldown = { Drink: ctx.tick + 220 };
  ctx.tick += 185;
  assert.equal(think({ Drink: 0, Graze: 0.3 }).Drink, 0);
  assert.equal(b.plan.i, 0);
  ctx.tick = b.plan.until + 1;
  ctx.clock.hour = 21;
  think({ Drink: 0, Graze: 0 });
  assert.equal(planText(b, ctx.tick), '');
  assert.ok(!b.planDone);
});

test('Con la misma elección, el curioso prueba la fruta antes, ambos cambian si se acaba el pasto', () => {
  for (const curious of [0.1, 0.9]) {
    const { b, think, n } = individual(false, { curious });
    think({ Drink: 0.5, Graze: 0.4 });
    n.thirst = 1;
    think({ Graze: 0.4, EatBerries: 0.55 });
    assert.equal(b.plan.steps[1], curious > 0.5 ? 'EatBerries' : 'Graze');
    think({ Graze: 0, EatBerries: 0.55 });
    assert.equal(b.plan.steps[1], 'EatBerries');
    assert.equal(b.plan.i, 1);
  }
});

test('Sin pesca, elige otra tarea por su propia experiencia. Tiene que conseguir y descargar la comida', () => {
  const { w, e, ctx, b, n, think, choose, finish } = individual(true);
  n.thirst = n.hunger = 0.9;
  b.hum = { y: { FishShore: { v: 3, n: 3 }, Forage: { v: 2, n: 2 }, PickFruit: { v: 1, n: 2 } } };
  think({ FishShore: 0.3, PickFruit: 0.75, Forage: 0.4 });
  choose('FishShore'); finish('DONE');
  assert.equal(b.plan.i, 0);
  think({ FishShore: 0.3, PickFruit: 0.75, Forage: 0.4 });
  assert.equal(b.plan.steps[0], 'Forage');
  assert.match(planText(b, ctx.tick), /juntar bayas/);
  choose('Forage'); w.get(e, 'Inventory').items.berries = 3; finish('DONE');
  assert.equal(b.plan.i, 1);
  choose('Haul'); finish('DONE'); assert.ok(!b.planDone);
  choose('Haul'); w.get(e, 'Inventory').items.berries = 0; finish('DONE');
  assert.ok(b.planDone);
});

test('La presa descargada por el propio cazador no genera un segundo viaje vacío', () => {
  const { b, n, think, choose, finish } = individual(true);
  n.thirst = n.hunger = 0.9;
  think({ HuntGame: 0.55 }); choose('HuntGame'); b.job.hum.gave = 0.66; finish('DONE');
  assert.equal(b.plan, null); assert.ok(b.planDone);
});

test('Al cargar sigue pendiente lo que estaba haciendo, sin tocar el plan vivo', () => {
  const { w, e, b, ctx, think, choose } = individual();
  think({ Drink: 0.8, Graze: 0.6 }); choose('Drink');
  const map = { W: 2, H: 2, elev: new Float32Array(4), moist: new Float32Array(4) };
  const data = serialize({ params: {}, map, grid: { critters: [], critterState: {} }, world: w, clock: { tick: ctx.tick }, stats: {}, village: {} });
  const { world } = deserialize(JSON.parse(toText(data)), World), saved = world.get(e, 'Brain');
  assert.equal(saved.job, null); assert.equal(saved.plan.on, false); assert.equal(b.plan.on, true);
  planScores({ ...ctx, w: world }, e, { Drink: 0, Graze: 0 });
  assert.equal(saved.plan.i, 0); assert.ok(!saved.planDone);
});

test('Al dejar su plan en pausa cada vecino aporta al mismo árbol y el avance queda si uno se va', async () => {
  const { digWith, diggers } = await import('../src/world/together.js');
  const { VILLAGER_JOBS: { Uproot } } = await import('../src/ai/jobs/villager-jobs.js');
  const { w, ctx, e, b, think } = individual(true);
  const tile = 6, grid = ctx.grid = { w: 4, tree: { [tile]: 1 }, stumpReserved: new Set([tile]) };
  const dig = () => ({ type: 'Uproot', ok: true, tile, phase: 'dig', what: 'tree', full: 100, left: 100 });
  const helper = () => {
    const id = w.create();
    w.add(id, 'Person', {}); w.add(id, 'Health', { hp: 1 }); w.add(id, 'Mover', { path: [] });
    w.add(id, 'Genes', { mind: { social: 0.97 } }); w.add(id, 'Brain', newBrain({}));
    return id;
  };
  w.add(e, 'Health', { hp: 1 }); w.add(e, 'Mover', { path: [] });
  think({ Forage: 0.5, Uproot: 0.8 });
  planChose(ctx, e, b, 'Uproot');
  b.job = dig();
  const second = helper(), third = helper(), fourth = helper();
  for (const id of [second, third]) {
    assert.equal(digWith(ctx, id, tile), e);
    w.get(id, 'Brain').job = dig();
  }
  assert.equal(digWith(ctx, fourth, tile), null);
  for (const id of [e, second, third]) assert.equal(Uproot.step(ctx, id, w.get(id, 'Brain').job), 'RUNNING');
  assert.equal(grid.halfDone.get(tile).part.toFixed(2), '0.97');
  Uproot.end(ctx, e, b.job); planEnded(ctx, e, b.job, 'RUNNING'); b.job = null;
  assert.equal(b.plan.i, 0);
  assert.equal(grid.stumpReserved.has(tile), true);
  assert.equal(diggers(w, tile, e).length, 2);
  Uproot.step(ctx, second, w.get(second, 'Brain').job);
  assert.equal(grid.halfDone.get(tile).part.toFixed(2), '0.96');
});
