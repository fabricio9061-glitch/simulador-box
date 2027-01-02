// node --test herramientas/prueba-planificacion.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';   // inicia el ciclo de módulos de las criaturas
import { World } from '../src/core/ecs.js';
import { Grid } from '../src/world/grid.js';
import { B } from '../src/world/biomes.js';
import { BUILD, placePlan } from '../src/world/build.js';
import { hutSite } from '../src/world/housing.js';
import { penShapes } from '../src/world/pen-shape.js';
import { finishSteps } from '../src/core/slices.js';
import { claimLand, chooseField, landField, toBarrier } from '../src/world/townplan.js';

function meadow(W, H) {
  const n = W * H;
  return new Grid({ W, H, seed: 23, bio: new Uint8Array(n).fill(B.meadow),
    elev: new Float32Array(n).fill(0.61), moist: new Float32Array(n).fill(0.5) });
}

test('La distancia al agua y la roca respeta los cuatro bordes y el límite de la búsqueda', () => {
  for (const [W, H] of [[1, 1], [9, 1], [1, 11], [13, 8]]) {
    const g = meadow(W, H);
    assert.ok(toBarrier(g, 5).every(d => d === 6));
    g.basalt = new Uint8Array(W * H);
    const obstacles = [0, W * H - 1, Math.floor(W * H / 3)];
    g.map.bio[0] = B.ocean;
    for (const i of obstacles.slice(1)) g.basalt[i] = 1;
    for (const limit of [0, 1, 3, 5, 6]) {
      const dist = toBarrier(g, limit);
      for (let i = 0; i < dist.length; i++) {
        const expected = Math.min(limit + 1, ...obstacles.map(j => Math.abs(i % W - j % W) + Math.abs(Math.floor(i / W) - Math.floor(j / W))));
        assert.equal(dist[i], expected, 'casilla ' + i + ' del mapa ' + W + ' × ' + H);
      }
    }
  }
});

test('Las diagonales no cortan las esquinas ni cruzan una frontera y el camino se actualiza al abrirse', () => {
  const g = meadow(7, 6);
  g.map.bio[16] = g.map.bio[22] = B.ocean;
  g.terr = new Int8Array(42).fill(-1);
  g.terr[10] = 1;
  const { D, prev } = landField(g, [1, 1], 5, 0);
  assert.equal(D[10], Infinity);
  assert.equal(D[23], Infinity);
  assert.equal(prev[11], 4);
  assert.equal(landField(g, [1, 1], 5, 1).D[10], 2);
  g.map.bio[16] = B.meadow;
  assert.equal(landField(g, [1, 1], 5, 0).prev[23], 16);
});

test('La aldea elige los mismos terrenos que en la v941 y ve cada plano nuevo antes de decidir el siguiente', () => {
  const g = meadow(60, 52), w = g._cw = new World(), storage = w.create();
  const v = { id: 0, center: [30, 26], huts: [], storage };
  w.add(storage, 'Structure', { kind: 'camp', village: 0 });
  w.add(storage, 'Position', { x: 30.5, y: 26.5 });
  g.tree.fill(0); g.bush.fill(0); g.tickNow = 1200;
  const terrain = {};
  for (const expected of [[30, 20], [26, 20], [34, 20], [30, 32]]) {
    const it = hutSite.parts(g, v, 'hut', terrain), count = g.planList.length;
    let step, pauses = 0;
    while (!(step = it.next()).done) {
      assert.equal(g.planList.length, count, 'la búsqueda aún no coloca nada');
      pauses++;
    }
    assert.ok(pauses > 2, 'se puede ceder el cuadro durante la búsqueda');
    assert.deepEqual(step.value, hutSite(g, v));
    assert.deepEqual([...step.value], expected);
    assert.ok(placePlan(g, ...expected, BUILD.HUT, 0));
  }
  assert.deepEqual(chooseField(g, v), [20, 26]);
  assert.deepEqual([...hutSite(g, v, 'mill')], [21, 22]);
  g.terr = new Int8Array(g.w * g.h).fill(-1);
  for (let i = 0; i < g.terr.length; i++) if (i % g.w >= 36) g.terr[i] = 1;
  assert.deepEqual(chooseField(g, v), [22, 36]);
  assert.deepEqual(chooseField(g, v), [18, 16]);
});

test('Las fronteras de la v941 se conservan y el mapa de obras no cambia a mitad del cálculo', () => {
  const W = 28, H = 12, g = meadow(W, H);
  for (let y = 0; y < 10; y++) g.map.bio[y * W + 10] = B.ocean;
  const previous = g.madeAt = new Map();
  const it = claimLand.parts(g, [{ id: 0, center: [5, 4] }, { id: 1, center: [22, 7] }], () => 6);
  let step, pauses = 0;
  while (!(step = it.next()).done) {
    assert.equal(g.madeAt, previous);
    pauses++;
  }
  assert.ok(pauses >= 3);
  assert.notEqual(g.madeAt, previous);
  const rows = Array.from({ length: H }, (_, i) =>
    [...step.value.slice(i * W, (i + 1) * W)].map(x => x < 0 ? '.' : x).join(''));
  assert.deepEqual(rows, [
    '.000000000..................',
    '.000000000............1.....',
    '0000000000..........11111...',
    '0000000000........111111111.',
    '0000000000........111111111.',
    '0000000000.......11111111111',
    '0000000000.......11111111111',
    '0000000000......111111111111',
    '0000000000.......11111111111',
    '0000000000.0.....11111111111',
    '0000000000000.....1111111110',
    '000000000000......1111111110'
  ]);
});

test('Ninguna búsqueda recibe un catálogo de corrales a medio hacer', () => {
  for (const size of [false, true, 'tiny']) {
    const it = penShapes.parts(size);
    assert.equal(it.next().done, false);
    assert.equal(it.next().done, false);
    const all = penShapes(size);
    assert.equal(all.length, 40);
    assert.deepEqual(finishSteps(it), all);
    assert.deepEqual(penShapes(size), all);
  }
});
