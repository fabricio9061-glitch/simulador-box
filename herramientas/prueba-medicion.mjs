// node --test herramientas/prueba-medicion.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { blame, lateBy } from '../src/ui/meter.js';

const jam = [116, 9.5, 5, 14.8, 1000, 3000], f = (gap, sim, draw) => ({ gap, by: { sim, draw, work: sim + draw } });

test('Un cuadro tarde se le anota al mundo o al dibujo solo si su trabajo lo explica', () => {
  assert.equal(lateBy(f(24, 15, 4), 16.7), 'mundo');
  assert.equal(lateBy(f(30, 4, 20), 16.7), 'dibujo');
  assert.equal(lateBy(f(116, 9.5, 5), 16.7), 'placa');
  assert.equal(lateBy(f(33, 3, 3), 16.7), 'placa');
  assert.equal(lateBy({ gap: 40 }, 16.7), 'placa');
});

test('El salto dice si la página estaba libre u ocupada', () => {
  assert.match(blame(jam, []), /libre/);
  assert.match(blame([66, 12, 35, 47, 1000, 3000], []), /explica el salto/);
  assert.match(blame(jam, [{ startTime: 1200, duration: 300, scripts: [] }]), /libre/);
  const busy = blame(jam, [{ startTime: 1010, duration: 100, scripts: [{ duration: 80, sourceFunctionName: 'goOn' }, { duration: 5, invoker: 'x' }] }]);
  assert.match(busy, /ocupada 100 ms: código 85 \(goOn 80\), lo demás 15/);
  assert.match(blame(jam, [], false), /no dice más/);
});
