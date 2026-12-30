// El aliento atómico del atomosaurio (ai/atomo.js): no es una llamarada. Es un rayo fino y derecho, blanco en el medio y con el violeta del Mutágeno alrededor,
// con anillos que corren por él, chispas que saltan para los costados y un estallido donde pega. Todo en puntos del tamaño de los demás dibujos.
import { hash } from '../core/rng.js';
const HALO = 'rgba(158,62,190,0.35)', OUT = '#a03cc0', MID = '#f070e0', CORE = '#fff4fd';
// De (x, y), la boca, a (tx, ty), en píxeles de la pantalla. S: cuánto mide un punto. u: por dónde va, de 0 a 1. sky: se pierde en el cielo.
export function drawAtomic(ctx, x, y, tx, ty, S, u, ms, sky) {
  const P = Math.max(1, Math.round(S)), t = ms / 1000, grow = Math.min(1, u / 0.16), fade = u > 0.86 ? 1 - (u - 0.86) / 0.14 : 1, dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, n = Math.max(2, Math.round(L * grow / P));
  const dot = (px, py, r, c) => { ctx.fillStyle = c; const R = Math.max(0, Math.round(r)); if (!R) { ctx.fillRect(Math.round(px / P) * P, Math.round(py / P) * P, P, P); return; } for (let j = -R; j <= R; j++) { const w = Math.floor(Math.sqrt(R * R - j * j + R * 0.6)); ctx.fillRect((Math.round(px / P) - w) * P, (Math.round(py / P) + j) * P, (w * 2 + 1) * P, P); } };
  const wide = k => (1.5 + 0.5 * Math.sin(k * 0.35 - t * 40) + (k < 6 ? (k - 6) * 0.12 : 0)) * fade * (sky ? 1 - 0.6 * k / n : 1), end = sky ? n * 0.75 : n;
  for (const [w, c, step] of [[3.6, HALO, 5], [2.1, OUT, 1], [1.35, MID, 1], [0.6, CORE, 1]]) for (let k = 0; k < n; k += step) {
    if (sky && k > end && hash(k, Math.floor(t * 20), 7) < (k - end) / (n - end)) continue;                // en el cielo se deshace
    dot(x + dx * k * P / L, y + dy * k * P / L, wide(k) * w, c);
  }
  for (let i = 0; i < 7; i++) {                                           // los anillos que corren hacia la punta
    const k = (i / 7 + t * 2.6) % 1; if (k > grow || sky && k > 0.8) continue; const r = (3.2 + k * 1.6) * fade * P, X = x + dx * k, Y = y + dy * k;
    for (let q = -2; q <= 2; q++) dot(X + nx * r * q / 2 - dx / L * Math.abs(q) * P * 0.7, Y + ny * r * q / 2 - dy / L * Math.abs(q) * P * 0.7, 0, Math.abs(q) === 2 ? OUT : '#ffc4f4');
  }
  for (let i = 0; i < 14; i++) {                                          // chispas
    const a = Math.floor(t * 9 + i * 0.37), k = hash(i, a, 3) * grow, v = (t * 9 + i * 0.37) % 1, s = hash(i, a, 5) - 0.5; dot(x + dx * k + nx * s * v * 22 * P, y + dy * k + ny * s * v * 22 * P, 0, i % 3 ? MID : CORE);
  }
  dot(x, y, 2.2 * fade, MID); dot(x, y, 1.1 * fade, CORE);
  if (grow < 1 || sky) return;
  for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2 + t * 5, v = (t * 6 + i * 0.29) % 1; dot(tx + Math.cos(a) * v * 9 * P, ty + Math.sin(a) * v * 6 * P, (1 - v) * 2.4 * fade, i % 2 ? MID : OUT); }
  dot(tx, ty, (4.6 + Math.sin(t * 38)) * fade, OUT); dot(tx, ty, (3.2 + Math.sin(t * 38)) * fade, MID); dot(tx, ty, 1.8 * fade, CORE);
}
