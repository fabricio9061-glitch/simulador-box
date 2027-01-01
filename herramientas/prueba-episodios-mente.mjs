// node herramientas/prueba-episodios-mente.mjs
import assert from 'node:assert/strict';
import { World } from '../src/core/ecs.js';
import { makeRng } from '../src/core/rng.js';
import { TICKS_PER_DAY } from '../src/core/time.js';
import { RACES } from '../src/data/races.js';
import { bestMemory, dangerAt, remember, stillHot, strength } from '../src/ai/mind.js';
import { shake, shookAt } from '../src/ai/shook.js';
import { spawnAnimal } from '../src/entities/spawn.js';
import { being } from '../src/world/being.js';
import { mindTick } from '../src/world/critter-mind.js';
import { dragonStep } from '../src/world/dragon.js';

// Una pasada del dragón. Lo ven tres veces mientras avanza cinco casillas.
{
  const w = new World(), rng = makeRng(895);
  const bee = being({ k: 'bee', x: 14, y: 10 });
  const dragon = being({ k: 'dragon', x: 10, y: 10, z: 2, home: 110, s: 'raid', t: 1000,
    grudge: { until: 2000, v: 1 }, mark: { x: 18, y: 10, side: -1 } });
  const grid = { w: 40, built: [], critters: [bee, dragon] };
  mindTick(w, grid.critters, 0);
  const sheep = w.get(spawnAnimal(w, rng, 'sheep', 12, 10), 'Brain');
  const people = [null, ...Object.keys(RACES)].map(race => {
    const e = spawnAnimal(w, rng, 'human', 12, 10, { race });
    w.add(e, 'Soldier', {});
    return w.get(e, 'Brain');
  });
  for (let t = 0; t <= 60; t++) dragonStep(w, grid, rng, dragon, t, {});
  for (const b of [bee, sheep, ...people]) {
    const weight = b === bee ? 0.5 : b === sheep ? 0.7 : 0.6;
    assert.deepEqual(b.mem.danger, [{ x: 15, y: 10, at: 60, w: weight, k: 'dragon' }]);
    assert.ok(stillHot(b, { bold: 1 }, 15, 10, 150));
  }
  assert.equal(sheep.retreat.until, 220);
  assert.equal(bee.scareAt, 60);
}

// La comida y el agua se anotan cada 50 ticks mientras sigue en lo mismo.
{
  const w = new World(), monkey = being({ k: 'monkey', x: 5, y: 7, s: 'eat' });
  const toucan = being({ k: 'toucan', x: 9, y: 6, s: 'sip', dk: { ph: 'sip', wx: 9, wy: 7 } });
  for (let t = 0; t <= 300; t++) mindTick(w, [monkey, toucan], t);
  assert.deepEqual(monkey.mem.food, [{ x: 5, y: 7, at: 300 - monkey.e, w: 0.3 }]);
  assert.deepEqual(toucan.mem.water, [{ x: 9, y: 7, at: 300 - toucan.e, w: 0.4 }]);
  remember(monkey, 'food', 11, 7, 300, 0.6);
  assert.equal(bestMemory(monkey, 'food', 5, 7, 40, 300).x, 11, 'prefiere donde comió mejor');
  // Tras una pausa vuelven al primer lugar y se quedan un rato.
  for (let t = 440; t <= 500; t++) mindTick(w, [monkey, toucan], t);
  assert.deepEqual(monkey.mem.food[0], { x: 5, y: 7, at: 500 - monkey.e, w: 0.6, n: 2 });
  assert.deepEqual(toucan.mem.water[0], { x: 9, y: 7, at: 500 - toucan.e, w: 0.8, n: 2 });
}

// Le avisan, reconoce al lobo y recibe un golpe. El miedo inmediato sigue sumándose por separado.
{
  const b = {};
  remember(b, 'danger', 7, 8, 0, 0.3);
  remember(b, 'danger', 8, 8, 40, 0.8, 'wolf');
  shake(b, { nervous: 0.6 }, 2, 'wolf', 8, 8, 40, 5);
  remember(b, 'danger', 8, 8, 80, 0.2);
  assert.deepEqual(b.mem.danger, [{ x: 8, y: 8, at: 80, w: 0.8, k: 'wolf' }]);
  assert.ok(shookAt(b, 8, 8, 80) > 0);
  assert.equal(dangerAt(b, 8, 8, 80), 0.8 + shookAt(b, 8, 8, 80));
  remember(b, 'danger', 8, 8, 81, 0.6, 'bear');
  assert.equal(b.mem.danger[0].w, 1.4, 'otra causa sí refuerza el recuerdo del lugar');
  assert.equal(b.mem.danger[0].n, 2);
}

// Un recuerdo fuerte de una partida anterior conserva lo aprendido. Cuenta desde el último aviso.
{
  const m = { x: 2, y: 3, at: 100, w: 2.4, n: 3, k: 'wolf' }, b = { mem: { danger: [m] } };
  const faded = strength(m, 'danger', 219);
  remember(b, 'danger', 2, 3, 219, 0.4, 'wolf');
  assert.equal(m.w, Math.round(100 * faded) / 100);
  assert.equal(m.n, 3);
  remember(b, 'danger', 2, 3, 339, 0.4, 'wolf');
  assert.equal(m.n, 4);
  assert.ok(m.w > faded);
  assert.ok(strength(m, 'danger', 339 + TICKS_PER_DAY) > faded);
  remember(b, 'danger', 2, 3, 500, 0.1, 'wolf');
  assert.equal(m.n, 4, 'un aviso leve no alarga la memoria');
  remember(b, 'smell', 2, 3, 500, 0.5, 'wolf');
  remember(b, 'smell', 2, 3, 510, 0.5, 'wolf');
  assert.deepEqual(b.mem.smell, [{ x: 2, y: 3, at: 510, w: 1, n: 2, k: 'wolf' }]);
}
console.log('Bien. Una pasada, una comida y una visita al agua cuentan una vez cada una. Los encuentros nuevos refuerzan el recuerdo.');
