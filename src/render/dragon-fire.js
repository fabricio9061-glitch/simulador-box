// La llamarada del dragón: sale de la boca y va hasta donde apunta, en puntos gruesos como el resto. No es el fuego que queda prendido en el
// suelo (ese es world/fire.js): es lo que se ve en el aire mientras sopla. Va encima del cuerpo porque llega mucho más lejos que su lienzo.
import { hash } from '../core/rng.js';

const HEAT = ['#fffbe0', '#ffe98a', '#ffc23c', '#ff8a24', '#e2501c', '#a8301c'], SMOKE = ['rgba(70,58,58,0.55)', 'rgba(96,84,84,0.4)'];
// (x, y): la boca en la pantalla; (tx, ty): adónde apunta; S: tamaño de un punto del dibujo; u: por dónde va (0 a 1); seed: la de este dragón.
export function drawFlame(ctx, x, y, tx, ty, S, u, timeMs, seed) {
  const P = Math.max(1, Math.round(S)), dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const head = Math.min(1, u / 0.22), tail = u > 0.75 ? (u - 0.75) / 0.25 : 0, t = timeMs / 1000;
  const disc = (cx, cy, r, c) => { ctx.fillStyle = c; const R = Math.max(1, Math.round(r / P)); for (let j = -R; j <= R; j++) { const w = Math.floor(Math.sqrt(R * R - j * j + R * 0.6)); ctx.fillRect((Math.round(cx / P) - w) * P, (Math.round(cy / P) + j) * P, (w * 2 + 1) * P, P); } };
  const N = 34, dots = [];
  for (let i = 0; i < N; i++) {
    const k = (i / N + t * 1.9 + hash(i, seed, 5) * 0.03) % 1; if (k > head || k < tail) continue;
    const w = (1 + k * 10) * S, side = (hash(i, seed, 3) - 0.5) * 2, wob = Math.sin(t * 13 + i * 2.1) * 0.3, q = side * 0.7 + wob;
    dots.push([k, x + dx * k + nx * q * w, y + dy * k + ny * q * w - k * k * 5 * S, (1.3 + k * 5.6) * S * (1 - 0.35 * Math.abs(q)), Math.abs(q)]);
  }
  dots.sort((a, b) => b[0] - a[0]);
  for (const [k, px, py, r] of dots) if (k > 0.72) disc(px, py - 5 * S, r * 0.9, SMOKE[k > 0.86 ? 1 : 0]);
  for (const [k, px, py, r, q] of dots) disc(px, py, r + S, HEAT[Math.min(5, 3 + Math.floor(k * 2 + q))]);
  for (const [k, px, py, r, q] of dots) if (r > S * 1.2) disc(px, py + S * 0.5, r * 0.62, HEAT[Math.min(4, Math.floor(k * 3 + q * 1.2))]);
  if (!tail) disc(x, y, 1.6 * S, HEAT[0]);
}
