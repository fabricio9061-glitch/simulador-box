// node --test herramientas/prueba-mutageno.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';
import '../src/data/lobizon.js';
import { World, TownView } from '../src/core/ecs.js';
import { makeRng } from '../src/core/rng.js';
import { kinds } from '../src/core/kinds.js';
import { rollOf } from '../src/core/roll.js';
import { spawnAnimal } from '../src/entities/spawn.js';
import { mutate, morphTick, revert } from '../src/world/mutagen.js';
import { threatNear } from '../src/ai/senses.js';
import { setNow } from '../src/ai/mind.js';

test('El vecino ve al lobizón sin que se mueva y ambas listas se actualizan también con el antídoto', () => {
  const w = new World(), rng = makeRng(2026);
  const a = spawnAnimal(w, rng, 'wolf', 3, 3), b = spawnAnimal(w, rng, 'wolf', 4, 3);
  const town = new TownView(w, 0), pos = w.get(b, 'Position');
  w.get(a, 'Position').face = 1;
  function check(wolves, beasts) {
    for (const view of [w, town]) for (const [id, expected] of [['wolf', wolves], ['lobizon', beasts]]) {
      const want = k => k === id;
      assert.deepEqual(kinds(view, id, want, 'Brain', 'Health'), expected);
      assert.deepEqual(rollOf(view, 'especie ' + id, want).filter((_, i) => i % 2 === 0), expected);
    }
    assert.equal(w.get(b, 'Position'), pos);
  }
  setNow(20, false);
  assert.equal(threatNear(w, a), null);
  check([a, b], []);
  assert.equal(mutate(w, {}, {e:b}, 30), 'ok');
  check([a], [b]);
  assert.ok(morphTick(w, b, 310, rng).grown);
  setNow(311, false);
  assert.equal(threatNear(w, a)?.e, b);
  assert.equal(revert(w, {}, {e:b}, 312), 'vuelve');
  check([a], [b]);   // sigue mutado mientras se achica
  assert.ok(morphTick(w, b, 600, rng).back);
  check([a, b], []);
});
