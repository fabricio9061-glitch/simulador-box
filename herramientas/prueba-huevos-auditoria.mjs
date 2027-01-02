// node herramientas/prueba-huevos-auditoria.mjs
// Casos deterministas en memoria. No se abre el navegador ni se escribe una partida.
import assert from 'node:assert/strict';
import '../src/world/vitals.js'; // inicializa el ciclo de módulos de las criaturas antes de cargar las tareas
const { HATCH, axoEggsTick, axoEggAge, axolotlDay } = await import('../src/world/axolotls.js');
const { VILLAGER_JOBS: { CollectEgg } } = await import('../src/ai/jobs/villager-jobs.js');
const { hatchSystem } = await import('../src/systems/reproduction.js');
const { World } = await import('../src/core/ecs.js');
const { deadIn, layOdds, paleEggs, PALE } = await import('../src/world/egg-fate.js');
const { pondDay, newPondFish } = await import('../src/world/pond-life.js');
const { GLOBO, NEST, fishWays, leaveNest } = await import('../src/world/fish-ways.js');
const { TICKS_PER_DAY: DAY } = await import('../src/core/time.js');
const rng = () => 0.5;

// El huevo puede pudrirse mientras el aldeano camina al corral.
{
  const w = new World(), egg = w.create(), e = w.create();
  const g = w.add(egg, 'Egg', { species: 'chicken', penned: true, laidAt: 0, hatchAt: 2 * DAY, fertile: true });
  w.add(egg, 'Position', { x: 1.5, y: 1.5 });
  const inv = w.add(e, 'Inventory', { cap: 8, items: {} });
  const mover = w.add(e, 'Mover', { path: [[1, 1]] });
  const ctx = { w, tick: g.hatchAt - 20, rng: () => 0.09, grid: { inside: () => false, ranch: { eggs: [egg] } } };
  const job = { egg, ok: true };
  assert.equal(CollectEgg.step(ctx, e, job), 'RUNNING');
  ctx.tick = g.hatchAt;
  hatchSystem(ctx, { births: {} });
  assert.equal(g.bad, 'rot');
  mover.path = [];
  assert.equal(CollectEgg.step(ctx, e, job), 'FAIL');
  assert.deepEqual(inv.items, {});
  assert.ok(w.has(egg, 'Egg'));
  const next = {};
  CollectEgg.start(ctx, e, next);
  assert.equal(next.ok, false, 'No puede elegirlo de una lista vieja del corral');
  w.add(egg, 'Egg', { fertile: false });
  inv.items.berries = inv.cap;
  assert.equal(CollectEgg.step(ctx, e, job), 'FAIL');
  assert.ok(w.has(egg, 'Egg'), 'Si no entra, el huevo queda en el suelo');
  inv.items.berries--;
  assert.equal(CollectEgg.step(ctx, e, job), 'DONE');
  assert.equal(inv.items.egg, 1);
  assert.ok(!w.has(egg, 'Egg'));
}

// Los ajolotes nacen en medio día. Lo blanco coincide con el dibujo y solo hay noticia si nace alguno.
{
  const o = { x: 1, y: 1, at: 160, n: 1, L: 0, dud: layOdds('axolotl', { vf: 0.6 }) };
  const cs = { axoEggs: [o] }, list = [];
  const grid = { w: 3, inside: () => true, lakes: [{ id: 0 }], lakeId: Array(9).fill(0), lakeWet: Array(9).fill(1), critterState: cs };
  const end = o.at + HATCH;
  assert.equal(deadIn(o, 1), 1);
  assert.equal(axoEggAge(o, o.at + HATCH / 2), 0.5);
  for (const tick of [o.at, o.at + PALE * HATCH, o.at + PALE * HATCH + 1, end - 20]) {
    assert.equal(paleEggs(o, 1, tick, HATCH), Number(axoEggAge(o, tick) > PALE));
  }
  assert.equal(paleEggs(o, 1, end - 20), 0, 'En peces y ranas el umbral sigue medido en días');
  axoEggsTick(grid, rng, list, end - 20);
  assert.equal(cs.axoEggs.length, 1);
  axoEggsTick(grid, rng, list, end);
  assert.equal(list.length, 0);
  assert.equal(grid.eth.huevoPodrido, 1);
  assert.equal(axolotlDay(grid, list, end, cs), null);
  cs.axoEggs = [{ ...o, dud: 0 }];
  axoEggsTick(grid, rng, list, end);
  assert.equal(list.length, 1);
  assert.match(cs.axoNews, /^Nació un ajolote/);
}

// El recuento puede ocurrir al terminar la guardia o varias horas después.
function globo(mode) {
  const w = 12, indices = Array.from({ length: w * w }, (_, i) => i);
  const L = { sea: true, id: 0, tiles: indices.filter(i => i % w !== 0) };
  const at = 1080, n = 6;
  const dad = newPondFish(L, 4, 4, GLOBO, 'M', rng, { bx: 4, by: 4, gd: at + NEST[GLOBO].guard * DAY });
  const dud = layOdds('fish', { vf: 0.6 });
  const r = { n, n0: n, sp: GLOBO, x: 4, y: 4, at, dud };
  const list = [dad], cs = { roe: { 0: [r] } };
  const grid = { lifeless: true, w, h: w, inside: (x, y) => Math.min(x, y) >= 0 && Math.max(x, y) < w,
    lakes: [L], critterState: cs, lakeWet: indices.map(() => 1), lakeId: indices.map(i => i % w ? 0 : -1),
    map: { bio: indices.map(() => 0) }, critters: list };
  if (mode === 'larga') dad.gd++;
  const recuento = at + DAY + (mode === 'tarde' ? DAY / 3 : 0);
  pondDay(grid, rng, list, recuento, {}, cs);
  assert.equal(r.dud, dud);
  if (mode === 'tarde') {
    fishWays(grid, rng, dad, dad.gd, L, null, false);
    assert.equal(dad.bx, null);
  }
  if (mode === 'abandono') leaveNest(dad);
  pondDay(grid, rng, list, recuento + DAY, {}, cs);
  assert.equal(!!r.left, mode === 'abandono');
  assert.equal(r.dud, dud + (mode === 'abandono' ? 0.35 : 0));
  assert.equal(list.length - 1, n - deadIn(r, n));
  return list.length - 1;
}
const onTime = globo('a término'), later = globo('tarde'), left = globo('abandono');
assert.equal(onTime, later);
assert.equal(onTime, globo('larga'));
assert.ok(onTime > left);
console.log(`Bien. Corral y ajolotes verificados. De 6 huevos de globo nacieron ${onTime} con guardia completa y ${left} con abandono.`);
