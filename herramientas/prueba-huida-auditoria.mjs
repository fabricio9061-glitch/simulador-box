// node herramientas/prueba-huida-auditoria.mjs
import assert from 'node:assert/strict';
import '../src/world/vitals.js';
import { World } from '../src/core/ecs.js';
import { makeRng } from '../src/core/rng.js';
import { Grid } from '../src/world/grid.js';
import { B } from '../src/world/biomes.js';
import { spawnAnimal } from '../src/entities/spawn.js';
import { mindOf } from '../src/ai/mind.js';
import { aiSystem } from '../src/systems/ai.js';
import { movementSystem } from '../src/systems/movement.js';

// Sin matas entre los dos. El ciervo ve al lobo y por su carácter apunta a diez casillas de distancia.
function pradera(rio) {
  const W = 34, H = 30, seed = 2026, rng = makeRng(seed), w = new World();
  const bio = new Uint8Array(W * H).fill(B.meadow);
  if (rio != null) for (let i = rio; i < bio.length; i += W) bio[i] = B.deep;
  const grid = new Grid({ W, H, seed, bio, elev: Float32Array.from(bio, k => k === B.deep ? 0.01 : 0.5), moist: new Float32Array(W * H).fill(0.5) });
  grid.bushList = []; grid.bush.fill(0); grid.berries.fill(0);
  const e = spawnAnimal(w, rng, 'deer', 10, 14), wolf = spawnAnimal(w, rng, 'wolf', 8, 14);
  w.get(wolf, 'Needs').hunger = 0.2;
  mindOf(w, e).bold = 0.33;
  const p = w.get(e, 'Position'); p.face = -1;
  const step = tick => {
    aiSystem({ w, tick, grid, rng, clock: { isNight: false } });
    movementSystem(w, grid, tick);
  };
  return { grid, step, p, b: w.get(e, 'Brain'), m: w.get(e, 'Mover'), hunter: w.get(wolf, 'Brain'), q: w.get(wolf, 'Position') };
}

// En campo abierto mantiene su primera elección. Si entre ambos puntos hay agua profunda, elige tierra alcanzable.
for (const rio of [null, 20, 11]) {
  const { step, p, b, m, hunter } = pradera(rio);
  for (let tick = 100; tick <= 106; tick++) {
    step(tick);
    assert.equal(hunter.job?.type, 'Hunt');
    assert.equal(b.job?.type, 'Flee');
    assert.ok(m.run && m.path.length);
    if (rio == null) assert.deepEqual(m.path.at(-1), [21, 15]);
    else assert.ok(m.path.every(([x]) => x < rio));
  }
  if (rio === 11) assert.ok(Math.abs(p.y - 14.5) > 0.25, 'sale de costado si está en la orilla');
  else assert.ok(p.x > 10.75, 'se aleja del lobo');
}

// Encerrado sigue atento y vuelve a pensar sin los 60 pasos de espera de una tarea fallida.
{
  const { grid, step, b, m } = pradera(20);
  grid.map.peak = new Uint8Array(grid.w * grid.h);
  for (let x = 9; x <= 11; x++) for (let y = 13; y <= 15; y++) if (x !== 10 || y !== 14) grid.map.peak[y * grid.w + x] = 1;
  step(100);
  const trapped = b.job;
  assert.equal(trapped?.type, 'Flee');
  assert.equal(m.path.length, 0);
  for (let t = 101; t <= 103; t++) { step(t); assert.equal(b.job, trapped); }
  grid.map.peak[15 * grid.w + 10] = 0;
  for (let t = 104; t <= 107; t++) step(t);
  assert.equal(b.job?.type, 'Flee');
  assert.ok(m.run && m.path.length);
  assert.deepEqual(m.path[0], [10, 15]);
}
// Sólo queda una salida hacia el lobo. Detrás del ciervo hay un río que no se puede cruzar.
function cerco() {
  const ctx = pradera(20), { grid, hunter } = ctx;
  hunter.nextThink = Infinity;
  grid.map.peak = new Uint8Array(grid.w * grid.h);
  for (let x = 9; x <= 11; x++) for (let y = 13; y <= 15; y++) if (y !== 14 || x === 11) grid.map.peak[y * grid.w + x] = 1;
  return ctx;
}
{
  const { grid, step, b, m } = cerco();
  let anterior, intentos = 0;
  for (let t = 100; t < 220; t++) {
    step(t);
    assert.equal(b.job?.type ?? anterior?.type, 'Flee');
    if (b.job && anterior !== b.job) { intentos++; anterior = b.job; }
    assert.ok(!m.run && !m.path.length);
  }
  assert.ok(intentos >= 2 && intentos <= 6, `hizo ${intentos} búsquedas completas en 120 pasos sin cambios`);
  grid.map.peak[15 * grid.w + 10] = 0;
  for (let t = 220; t <= 223; t++) step(t);
  assert.ok(m.run && m.path.length);
  assert.deepEqual(m.path[0], [10, 15]);
}
{
  const { step, b, q } = cerco();
  step(100);
  const antes = b.job;
  assert.equal(antes?.type, 'Flee');
  q.x += 1;
  for (let t = 101; t <= 104; t++) step(t);
  assert.notEqual(b.job, antes, 'si el lobo se acerca, reconsidera la huida enseguida');
}
console.log('Huida correcta en campo abierto, con agua profunda, acorralado, al moverse el lobo y al abrirse una salida.');
