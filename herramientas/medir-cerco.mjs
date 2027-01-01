// node herramientas/medir-cerco.mjs [carpeta de otra versión del juego]
// Caso de estrés para comparar versiones. Mide la IA de 16 parejas quietas, sin dibujo ni movimiento.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const base = process.argv[2] ? pathToFileURL(resolve(process.argv[2], 'src') + '/') : new URL('../src/', import.meta.url);
const abrir = nombre => import(new URL(nombre + '.js', base));
await abrir('world/vitals');
const { World } = await abrir('core/ecs'), { makeRng } = await abrir('core/rng');
const { Grid } = await abrir('world/grid'), { B } = await abrir('world/biomes');
const { spawnAnimal } = await abrir('entities/spawn'), { mindOf } = await abrir('ai/mind'), { aiSystem } = await abrir('systems/ai');

const W = 128, H = 128, seed = 2026, rng = makeRng(seed), w = new World();
const bio = new Uint8Array(W * H).fill(B.meadow);
for (let x = 20; x < W; x += 32) for (let y = 0; y < H; y++) bio[y * W + x] = B.deep;
const grid = new Grid({ W, H, seed, bio, elev: Float32Array.from(bio, k => k === B.deep ? 0.01 : 0.5), moist: new Float32Array(W * H).fill(0.5) });
grid.bushList = []; grid.bush.fill(0); grid.berries.fill(0); grid.map.peak = new Uint8Array(W * H);
const ciervos = [];
for (let x = 15; x < W; x += 32) for (let y = 15; y < H; y += 32) {
  const e = spawnAnimal(w, rng, 'deer', x, y), wolf = spawnAnimal(w, rng, 'wolf', x - 2, y);
  mindOf(w, e).bold = 0.33; w.get(e, 'Position').face = -1;
  w.get(wolf, 'Needs').hunger = 0.2; w.get(wolf, 'Brain').nextThink = Infinity;
  const b = w.get(e, 'Brain'); b.nextThink = 100;
  ciervos.push({ b, anterior: null });
  // El camino largo cruza agua profunda. El único primer paso libre lleva al lobo.
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) {
    if (dy || dx === 1) grid.map.peak[(y + dy) * W + x + dx] = 1;
  }
}
const ctx = { w, grid, rng, clock: { isNight: false }, tick: 99 };

function medir(pasos) {
  let intentos = 0, pico = 0, ms = 0;
  for (let paso = 0; paso < pasos; paso++) {
    ctx.tick++;
    const inicio = performance.now();
    aiSystem(ctx);
    ms += performance.now() - inicio;
    let ahora = 0;
    for (const c of ciervos) {
      const tarea = c.b.job;
      if (!tarea || tarea === c.anterior) continue;
      assert.ok(tarea.type === 'Flee' && !tarea.ok, 'el escenario dejó de ser un cerco sin salida');
      c.anterior = tarea;
      ahora++;
    }
    intentos += ahora;
    pico = Math.max(pico, ahora);
  }
  return { intentos, pico, msPorPaso: +(ms / pasos).toFixed(3) };
}
medir(300);
const series = Array.from({ length: 7 }, () => medir(120));
console.log('Medianas de 7 series de 120 pasos, después de 300 de calentamiento');
console.table(Object.fromEntries(Object.keys(series[0]).map(k => [k, series.map(s => s[k]).sort((a, b) => a - b)[3]])));
