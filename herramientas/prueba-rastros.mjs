// node --test herramientas/prueba-rastros.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { BODY, CARRION, MARK, SMOKE, deposit, initScent, smellAround } from '../src/world/scent.js';
import { B } from '../src/world/biomes.js';

test('El olfato conserva el orden por fila, celda y anillo, incluso entre huecos y en los bordes', () => {
  const grid = { w: 21, h: 13, map: { bio: new Uint8Array(21 * 13).fill(B.meadow) } };
  initScent(grid);
  for (const [e, x, y, kind] of [
    [1, 20, 12, BODY], [2, 10, 6, BODY], [3, 1, 12, BODY], [4, 0, 0, BODY],
    [5, 10, 6, BODY], [6, 10, 6, CARRION], [7, 1, 1, MARK], [8, 20, 12, SMOKE]
  ]) deposit(grid, x, y, 1, 10, e, 'lobo', kind);
  function scan(types, r = 30) {
    const heard = [];
    const n = smellAround(grid, 10, 6, r, 10, { s: 0, x: 0, y: 0 }, o => heard.push(o.id), 0.05, types);
    assert.equal(n, heard.length);
    return heard;
  }
  assert.deepEqual(scan(null), [4, 2, 5, 3, 1, 7, 6, 8]);
  assert.deepEqual(scan([CARRION, SMOKE]), [6, 8]);
  assert.deepEqual(scan([BODY, MARK]), [4, 2, 5, 3, 1, 7]);
  assert.deepEqual(scan(null, 2), [2, 5, 6]);
  assert.deepEqual(scan([]), []);
});
