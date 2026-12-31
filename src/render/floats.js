// Lo que el Amasijo (ai/amasijo.js) tiene en el aire con la mente, píxel por píxel y a la misma medida que la gente: piedras, árboles arrancados, tablas de una casa y las piedritas que
// hace girar como estrellas. Y, en el suelo, los pedazos de él que vuelven arrastrándose. grid.floats: [{ k, x, y, z, lx, ly, lz, s, until }]; lo que nadie sostiene se borra solo.
import { TILE } from './terrain-render.js?v=830';

const dot = (ctx, S, X, Y, w, h, c) => { const x = Math.round(X * S), y = Math.round(Y * S); ctx.fillStyle = c; ctx.fillRect(x, y, Math.round((X + w) * S) - x, Math.round((Y + h) * S) - y); };   // al punto justo: si no, quedan rayitas entre los píxeles
// Un árbol de raíz, girado: a en radianes (0: parado). flat: ya cayó, y quedan el tronco y las ramas.
export function drawTree(ctx, x, y, S, a, flat) {
  const X = Math.round(x / S), Y = Math.round(y / S), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [Math.round(X + c * u + s * v), Math.round(Y + s * u - c * v)];
  if (flat) dot(ctx, S, X - 11, Y + 1, 23, 2, 'rgba(30,24,20,0.28)');
  for (const [u0, v0, u1, v1] of [[0, -9, -5, -13], [0, -9, 0, -15], [1, -9, 5, -12]]) for (let k = 0; k <= 5; k++) { const [p, q] = at(u0 + (u1 - u0) * k / 5, v0 + (v1 - v0) * k / 5); dot(ctx, S, p, q, 2, 1, k > 3 ? '#8a6440' : '#5e3d22'); }   // las raíces, con tierra
  for (let v = -11; v <= 6; v++) for (const u of [-3, 2]) { const [p, q] = at(u, v); dot(ctx, S, p, q, 1, 2, '#3a2a1c'); }   // el borde oscuro, como los demás árboles
  { const [p, q] = at(0, 10), R = flat ? 7 : 9; for (let v = -R; v <= R; v++) { const w = Math.round((R + 0.8) * Math.sqrt(1 - (v / (R + 0.5)) ** 2)); if (!flat) dot(ctx, S, p - w, q + v, w * 2 + 1, 1, '#1d3f28'); } }
  for (let v = -10; v <= 6; v++) for (let u = -2; u <= 1; u++) { const [p, q] = at(u, v); dot(ctx, S, p, q, 1, 1, u === -2 ? '#5e3d22' : u === 1 ? '#94704a' : (v * 5 + u) % 7 === 0 ? '#5e3d22' : '#7a5638'); dot(ctx, S, p, q + 1, 1, 1, '#6b4a30'); }
  const [cx, cy] = at(0, 10), r = flat ? 6 : 8; for (let v = -r; v <= r; v++) for (let u = -r - 1; u <= r + 1; u++) {
    const d = (u / (r + 0.8)) ** 2 + (v / r) ** 2 + ((u * 7 + v * 11 & 7) < 2 ? 0.2 : 0); if (d > 1 || flat && (u * 5 + v * 3 & 7) < 3) continue; const l = -v - u * 0.4 + ((u * 3 + v * 5 & 3) - 1.5); dot(ctx, S, cx + u, cy + v, 1, 1, l > 5 ? '#7cc255' : l > 1 ? '#4f9a3c' : l > -4 ? '#3a7d36' : '#28592f');
  }
}
function plank(ctx, x, y, S, a, s) { const X = Math.round(x / S), Y = Math.round(y / S), c = Math.cos(a), q = Math.sin(a) * 0.6, n = 5 + s % 3; for (let k = -n; k <= n; k++) { const p = Math.round(X + c * k), z = Math.round(Y + q * k); dot(ctx, S, p, z, 1, 1, k % 4 ? '#c79a5e' : '#e0ba80'); dot(ctx, S, p, z + 1, 1, 1, '#9a6a3a'); dot(ctx, S, p, z + 2, 1, 1, '#5e3d22'); } }
function pebble(ctx, x, y, S, s) { const X = Math.round(x / S), Y = Math.round(y / S); dot(ctx, S, X - 2, Y - 1, 5, 3, 'rgba(168,240,232,0.35)'); dot(ctx, S, X - 1, Y - 1, 3, 3, s % 2 ? '#7c7a78' : '#8d8a86'); dot(ctx, S, X - 1, Y - 1, 2, 1, '#e8fffb'); }
function bit(ctx, x, y, S, s) {                                             // un pedazo de él: se estira y se encoge al andar
  const X = Math.round(x / S), Y = Math.round(y / S), w = s >= 16 ? 5 : s >= 8 ? 3 : 4, h = s >= 16 ? 2 : s >= 8 ? 4 : 3; dot(ctx, S, X - w, Y + 1, w * 2 + 1, 1, 'rgba(30,24,20,0.28)');
  for (let v = -h; v <= 0; v++) for (let u = -w; u <= w; u++) { const d = (u / (w + 0.5)) ** 2 + (v / (h + 0.5)) ** 2; if (d > 1) continue; dot(ctx, S, X + u, Y + v, 1, 1, d > 0.72 ? '#4c4684' : v < -h * 0.5 ? '#a89ae0' : '#7f74bc'); } dot(ctx, S, X - 1, Y - h + 1, 2, 1, '#e8fffb'); dot(ctx, S, X + 1, Y - 1, 1, 1, '#e07ac8');
}
export function drawFloats(ctx, grid, cam, vw, vh, now, flying, boulder) {
  const t = TILE * cam.z, S = Math.max(1, t / 16), T = grid.tickNow ?? 0; if (grid.floats.some(f => f.until < T || f.until > T + 5)) grid.floats = grid.floats.filter(f => f.until >= T && f.until <= T + 5);
  if (cam.z < 1.2) return; const u = Math.max(0, Math.min(1, now - T)), L = [...grid.floats].sort((a, b) => a.y - b.y);
  for (const f of L) {
    if ((f.k === 'bit') === flying) continue; const gx = f.lx + (f.x - f.lx) * u, gy = f.ly + (f.y - f.ly) * u, z = f.lz + (f.z - f.lz) * u, x = cam.x + gx * t, y0 = cam.y + (gy + 0.3) * t, y = y0 - z * t; if (x < -t * 2 || y < -t * 2 || x > vw + t * 2 || y0 > vh + t * 4) continue;
    if (f.k === 'bit') { bit(ctx, x, y, S, f.s); continue; }
    if (z > 0.2) { const w = f.k === 'tree' ? 7 : f.k === 'pebble' ? 1 : 4; dot(ctx, S, Math.round(x / S) - w, Math.round(y0 / S), w * 2 + 1, 2, 'rgba(30,24,20,0.2)'); }
    if (f.k === 'tree') drawTree(ctx, x, y, S, Math.sin(now * 0.09 + f.s) * 0.35); else if (f.k === 'rock') boulder(ctx, x, y, S, now * 0.3 + f.s * 3, true); else if (f.k === 'plank') plank(ctx, x, y, S, now * 0.12 + f.s, f.s); else pebble(ctx, x, y, S, f.s);
  }
}
