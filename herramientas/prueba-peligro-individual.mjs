// node --test herramientas/prueba-peligro-individual.mjs
import '../src/world/vitals.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../src/core/ecs.js';
import { serialize, deserialize, toText } from '../src/core/save.js';
import { makeRng } from '../src/core/rng.js';
import { Grid } from '../src/world/grid.js';
import { B } from '../src/world/biomes.js';
import { initLakes } from '../src/world/lakes.js';
import { spawnAnimal } from '../src/entities/spawn.js';
import { dangerAt, mindOf, remember, setNow, teachYoung } from '../src/ai/mind.js';
import { threatNear } from '../src/ai/senses.js';
import { shake } from '../src/ai/shook.js';
import { waterFor } from '../src/ai/utility.js';
import { JOBS } from '../src/ai/jobs/animal-jobs.js';
import { movementSystem } from '../src/systems/movement.js';

// El ciervo ve a uno o dos lobos junto al agua. Al irse, medimos en qué orilla bebe.
const cerca = [17, 15], lejos = [26, 15];
function lagunas(turnos, espera) {
  const W = 44, H = 34, seed = 2026, bio = new Uint8Array(W * H).fill(B.meadow);
  for (const x of [17, 26]) for (let j = 16; j < 20; j++) for (let i = x; i < x + 3; i++) bio[j * W + i] = B.deep;
  const grid = new Grid({ W, H, seed, bio, elev: Float32Array.from(bio, k => k === B.deep ? 0.06 : 0.5), moist: new Float32Array(W * H).fill(0.5) });
  grid.bush.fill(0); grid.bushList = []; initLakes(grid);
  const w = new World(), rng = makeRng(seed), e = spawnAnimal(w, rng, 'deer', 17, 12);
  const b = w.get(e, 'Brain'), m = mindOf(w, e), n = w.get(e, 'Needs'), p = w.get(e, 'Position');
  const ctx = { w, grid, tick: 100, rng, clock: { isNight: false } };
  n.thirst = 0.3; m.nervous = 0.5; p.face = -1;
  setNow(100, false);
  assert.deepEqual(waterFor(ctx, e), cerca);
  b.water = null;
  const lobos = [16, 38].map(x => spawnAnimal(w, rng, 'wolf', x, 14));
  for (const o of lobos) { w.get(o, 'Needs').hunger = 0.15; w.get(o, 'Brain').job = { type: 'Hunt', target: e }; }
  for (const cual of turnos) {
    lobos.forEach((o, i) => { w.get(o, 'Position').x = i === cual ? 16.5 : 38.5; });
    for (let t = 0; t < 30; t++) {
      setNow(ctx.tick++, false);
      const a = threatNear(w, e), q = w.get(lobos[cual], 'Position');
      assert.equal(a?.e, lobos[cual]); assert.equal(a.intent, 'acecha');
      shake(b, m, a.e, 'wolf', q.x, q.y, ctx.tick, 5);
    }
  }
  lobos.forEach(o => { w.get(o, 'Position').x = 40.5; });
  ctx.tick += espera; setNow(ctx.tick, false);
  const peligro = dangerAt(b, ...cerca, ctx.tick), job = b.job = { type: 'Drink' };
  JOBS.Drink.start(ctx, e, job);
  for (let i = 0; i < 500 && n.thirst <= 0.3; i++) {
    setNow(++ctx.tick, false);
    assert.notEqual(JOBS.Drink.step(ctx, e, job), 'FAIL');
    movementSystem(w, grid, ctx.tick);
  }
  assert.ok(n.thirst > 0.3);
  return { orilla: [Math.floor(p.x), Math.floor(p.y)], peligro, encuentros: b.mem.danger[0].n ?? 1 };
}

test('Con el susto fresco evita la orilla. Cuando se calma distingue un lobo de dos', () => {
  assert.deepEqual(lagunas([0], 10).orilla, lejos);
  const uno = lagunas([0, 0, 0], 315), dos = lagunas([0, 1], 315), vuelve = lagunas([0, 1, 0], 315);
  assert.equal(uno.encuentros, 1); assert.deepEqual(uno.orilla, cerca);
  assert.equal(dos.encuentros, 2); assert.deepEqual(dos.orilla, lejos);
  assert.equal(vuelve.encuentros, 2); assert.deepEqual(vuelve.orilla, lejos);
  assert.ok(dos.peligro > uno.peligro);
});

test('Los avisos anónimos no inventan individuos y cada ser aprende de lo que vio', () => {
  const b = {};
  const ver = (t, id) => remember(b, 'danger', 7, 8, t, 0.5, 'wolf', id);
  ver(0); ver(10, 21); ver(20); ver(30, 21);
  assert.equal(b.mem.danger[0].n ?? 1, 1);
  ver(40, 22);
  assert.equal(b.mem.danger[0].n, 2);
  const child = {};
  teachYoung(b, child, 55);
  remember(child, 'danger', 7, 8, 60, 0.5, 'wolf', 23);
  assert.equal(child.mem.danger[0].n ?? 1, 1);
  ver(160, 21); ver(170, 22);
  assert.equal(b.mem.danger[0].n, 4);
});

test('Puede reconocer al lobo que corre cuando se da vuelta para mirar', () => {
  const w = new World(), rng = makeRng(2026), e = spawnAnimal(w, rng, 'deer', 10, 14);
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  const lobos = [8, 38].map(x => spawnAnimal(w, rng, 'wolf', x, 14));
  for (const o of lobos) {
    w.get(o, 'Needs').hunger = 0.15;
    w.get(o, 'Brain').job = { type: 'Hunt', target: e };
    Object.assign(w.get(o, 'Mover'), { run: true, path: [[10, 14]], vx: 0.1, vy: 0 });
  }
  p.face = 1;
  setNow(100, false);
  assert.equal(threatNear(w, e).intent, 'oído');
  assert.equal(b.mem.danger[0].seen, undefined);
  p.face = -1;
  setNow(101, false);
  assert.equal(threatNear(w, e).e, lobos[0]);
  assert.deepEqual(b.mem.danger[0].seen, [lobos[0]]);
  assert.equal(b.mem.danger[0].n ?? 1, 1);
  w.get(lobos[0], 'Position').x = 38.5;
  w.get(lobos[1], 'Position').x = 8.5;
  setNow(102, false);
  assert.equal(threatNear(w, e).e, lobos[1]);
  assert.equal(b.mem.danger[0].n, 2);

  // Guardar y volver a mirar al primero en el mismo encuentro tampoco suma un tercero.
  const map = { W: 44, H: 30, seed: 2026, elev: new Float32Array(44 * 30), moist: new Float32Array(44 * 30) };
  const data = serialize({ world: w, map, clock: { tick: 102 }, grid: { critterState: {} } });
  const { world } = deserialize(JSON.parse(toText(data)), World);
  const cargado = world.get(e, 'Brain');
  assert.deepEqual(cargado.mem.danger[0].seen, lobos);
  assert.equal(cargado.aware.identified, true);
  world.get(lobos[0], 'Position').x = 8.5;
  world.get(lobos[1], 'Position').x = 38.5;
  setNow(103, false);
  assert.equal(threatNear(world, e).e, lobos[0]);
  assert.equal(cargado.mem.danger[0].n, 2);
});
