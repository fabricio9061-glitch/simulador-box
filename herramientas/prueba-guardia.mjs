// node --test herramientas/prueba-guardia.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import '../src/world/vitals.js';
import { World } from '../src/core/ecs.js';
import { Grid } from '../src/world/grid.js';
import { B } from '../src/world/biomes.js';
import { WATCH_JOBS } from '../src/world/watch.js';
import { dutyScores } from '../src/world/motherhood.js';
import { TICKS_PER_DAY } from '../src/core/time.js';

test('Al iniciar la guardia se comprueba quién está disponible en ese paso', () => {
  const w = new World(), W = 20, H = 20, n = W * H;
  const grid = new Grid({ W, H, seed: 23, bio: new Uint8Array(n).fill(B.meadow),
    elev: new Float32Array(n).fill(0.61), moist: new Float32Array(n).fill(0.5) });
  grid.terr = new Int8Array(n);
  const ctx = { w, grid, village: { id: 0, center: [10, 10] }, clock: { isNight: true }, tick: 500, rng: () => 0.5 };
  function soldier() {
    const e = w.create();
    w.add(e, 'Position', { x: 10, y: 10 });
    w.add(e, 'Health', { hp: 100, max: 100 });
    w.add(e, 'Brain', {});
    w.add(e, 'Person', {});
    w.add(e, 'Soldier', {});
    w.add(e, 'Species', { id: 'human' });
    w.add(e, 'Mover', { path: [] });
    return e;
  }
  const guard = soldier(), other = soldier(), b = w.get(other, 'Brain');
  const home = w.create();
  w.add(home, 'Structure', { village: 0, kind: 'hut' });
  w.add(home, 'Position', { x: 15, y: 10 });
  function startsOnEdge() {
    const job = { type: 'Watch' };
    WATCH_JOBS.Watch.start(ctx, guard, job);
    assert.ok(job.ok);
    assert.equal(job.dark, true);
    return job.edge;
  }
  assert.equal(startsOnEdge(), true);
  b.job = { type: 'Watch', edge: true };
  assert.equal(startsOnEdge(), false);
  b.babe = ctx.tick;
  const scores = { Watch: 1, Patrol: 1, Escort: 1 };
  dutyScores(ctx, other, scores);
  assert.deepEqual(scores, { Watch: 0, Patrol: 0, Escort: 0 });
  assert.equal(startsOnEdge(), true);
  ctx.tick += 40;
  assert.equal(startsOnEdge(), false);
  w.add(other, 'Pregnancy', { dueAt: ctx.tick + TICKS_PER_DAY - 1 });
  assert.equal(startsOnEdge(), true);
});
