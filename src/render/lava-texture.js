// Texturas de la lava, calculadas una sola vez: ruido suave y placas de costra (celdas con sus grietas).
// Se repiten sin costura, así leer un punto es solo mirar una tabla.
import { hash } from '../core/rng.js';

const N = 128, M = N - 1, CELL = 8, G = N / CELL;
let noise = null, crack = null, ident = null, light = null;

function build() {
  noise = new Float32Array(N * N); crack = new Float32Array(N * N); ident = new Float32Array(N * N); light = new Float32Array(N * N);
  const layer = (x, y, cell, s) => {                               // ruido suave que se repite cada N puntos
    const g = N / cell, fx = x / cell, fy = y / cell, x0 = Math.floor(fx), y0 = Math.floor(fy), ax = fx - x0, ay = fy - y0, u = ax * ax * (3 - 2 * ax), v = ay * ay * (3 - 2 * ay);
    const h = (a, b) => hash(a % g, b % g, s);
    return (h(x0, y0) * (1 - u) + h(x0 + 1, y0) * u) * (1 - v) + (h(x0, y0 + 1) * (1 - u) + h(x0 + 1, y0 + 1) * u) * v;
  };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const o = y * N + x;
    noise[o] = layer(x, y, 8, 9101) * 0.65 + layer(x, y, 4, 9102) * 0.35;
    const wx = x + (layer(x, y, 8, 9103) - 0.5) * 7, wy = y + (layer(x, y, 8, 9104) - 0.5) * 7;   // torcidas: que no parezcan un mosaico
    const cx = Math.floor(wx / CELL), cy = Math.floor(wy / CELL);
    let d1 = 1e9, d2 = 1e9, id = 0, lx = 0, ly = 0;
    for (let gy = cy - 2; gy <= cy + 2; gy++) for (let gx = cx - 2; gx <= cx + 2; gx++) {
      const a = ((gx % G) + G) % G, b = ((gy % G) + G) % G;
      const px = (gx + 0.1 + hash(a, b, 9105) * 0.8) * CELL - wx, py = (gy + 0.1 + hash(a, b, 9106) * 0.8) * CELL - wy, d = Math.hypot(px, py);
      if (d < d1) { d2 = d1; d1 = d; id = hash(a, b, 9107); lx = px; ly = py; } else if (d < d2) d2 = d;
    }
    crack[o] = (d2 - d1) / CELL; ident[o] = id;
    light[o] = Math.max(0, Math.min(1, 0.5 + (lx + ly * 1.3) / CELL * 0.55));   // cada placa agarra la luz arriba a la izquierda
  }
}
const at = (x, y) => (Math.floor(y) & M) * N + (Math.floor(x) & M);
export const noiseAt = (x, y) => { if (!noise) build(); return noise[at(x, y)]; };
// Placa en un punto: crack = lejanía de la grieta (0 en la grieta), id = cuál es (0-1), lit = cuánta luz recibe (0-1).
const out = { crack: 0, id: 0, lit: 0 };
export function plateAt(x, y) { if (!noise) build(); const o = at(x, y); out.crack = crack[o]; out.id = ident[o]; out.lit = light[o]; return out; }
