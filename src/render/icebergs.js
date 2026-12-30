// Los icebergs en pantalla (los de verdad están en world/icebergs.js). Cada uno se pinta una sola vez, punto por punto, y se guarda: se vuelve a
// pintar cuando se achicó o lo eligieron. De arriba para abajo: la tapa nevada, justo donde pisan los animales; la pared de hielo azul que mira al sur;
// el agua que le lame el borde; y lo que sigue por debajo, que se ve verde azulado a través del agua.
import { TILE } from './terrain-render.js?v=705';
import { hash } from '../core/rng.js';
import { rgba } from './rig.js?v=705';
import { tuft } from './flesh.js?v=705';
import { bergsOf, radius, rim, firm } from '../world/icebergs.js?v=705';

export const Q = 32; const KEPT = new Map();                                          // puntos por casilla
export const SNOW = ['#8e9ec2', '#b0bfdd', '#cfdaed', '#e6edf7', '#f6f9fd'].map(rgba), WALL = ['#4f8fbe', '#6fb0d6', '#93cbe6', '#b9e1f1', '#dcf2fa'].map(rgba), PICK = rgba('#f2c94c');
const veil = (hex, a) => ((rgba(hex) & 0xffffff) | (Math.round(a * 255) << 24)) >>> 0;
export const DEEP = ['#3f9fb4', '#58bcc8', '#7fd6d8'].map(h => [0.2, 0.34, 0.5, 0.62].map(a => veil(h, a))), FOAM = veil('#eaf8ff', 0.85);

// De una vez (el que recién aparece, el elegido, el que se rajó) o de a pocas filas: uno grande que se derrite tarda varios milésimos, y mientras tanto se ve el dibujo de antes.
const paint = (b, picked) => { const g = painting(b, picked); for (;;) { const r = g.next(); if (r.done) return r.value; } };
let job = null;                                                          // { g, id, at }: el que se está repintando, y cuándo le tocó por última vez
function slowly(id, b, picked) {
  const now = performance.now(); if (job && now - job.at > 500) job = null;   // salió de la pantalla o ya no está: que no les corte el paso a los otros
  job ??= { id, g: painting({ ...b }, picked) };
  if (job.id !== id) return null;                                        // de a uno
  for (job.at = now; ;) { const r = job.g.next(); if (r.done) { job = null; return r.value; } if (performance.now() - now > 1) return null; }
}
function* painting(b, picked) {
  const R = radius(b), big = firm(b), H = b.flat ? 3 : big ? Math.round(6 + Math.min(8, R * 2.6)) : 2, half = Math.ceil((R * 1.32 + 0.3) * Q), up = Math.ceil(R * 1.32 * b.q * Q) + (b.flat ? 6 : big ? 84 : 6), W = half * 2, T = up + Math.ceil((R * 1.32 * b.q + 0.35) * Q) + H + 4;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = T;
  const g = cv.getContext('2d'), img = g.createImageData(W, T), px = new Uint32Array(img.data.buffer), s = b.sd * 40;
  const D = new Float32Array(W * T);                                     // qué tan adentro del hielo cae cada punto, con el borde quebrado como un pedazo roto
  for (let y = 0; y < T; y++) { yield; for (let x = 0; x < W; x++) {
    const dx = (x + 0.5 - half) / Q, dy = (y + 0.5 - up) / Q / b.q, d = Math.hypot(dx, dy);
    D[y * W + x] = d / (rim(b, Math.atan2(dy, dx)) || 1) + tuft(x * 0.16 + s, y * 0.2) * 0.05 / Math.max(0.6, R);
  } }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= T ? 9 : D[y * W + x]);
  for (let y = 0; y < T; y++) { yield; for (let x = 0; x < W; x++) {
    const i = y * W + x, d = D[i], n = tuft(x * 0.11 + s, y * 0.17 + 3), f = tuft(x * 0.5 + 9, y * 0.5 + s);
    if (d <= 1) {                                                        // la tapa: nieve, más clara del lado del sol, con hondonadas celestes
      let k = 3 + (n > 0.3 ? 1 : 0) - (n < -0.34 ? 1 : 0); const edge = at(x, y + 2) > 1 || at(x + 2, y + 1) > 1, sun = at(x - 2, y - 2) > 1;
      if (sun) k = 4; else if (edge) k = 4; else if (at(x, y + 5) > 1) k = Math.min(k, 3);
      const cr = Math.abs(tuft(x * 0.045 + s, y * 0.08 - 7)); if (big && cr < 0.018 && d < 0.86 && !edge) k = 1; else if (big && cr < 0.045 && d < 0.88) k = Math.min(k, 2);   // las grietas
      if (b.flat) {                                                      // la placa: nieve pareja, con cordones donde chocó con otra y charcos celestes
        const r = Math.abs(tuft(x * 0.05 + s * 1.7, y * 0.075 + 4)), r2 = Math.abs(tuft(x * 0.05 + s * 1.7, (y + 2) * 0.075 + 4)), pond = tuft(x * 0.06 - s, y * 0.1 + 11);
        k = edge || sun ? 4 : n > 0.12 ? 4 : n < -0.4 ? 2 : 3;
        if (d < 0.8 && pond > 0.5) { px[i] = WALL[pond > 0.56 ? 3 : 4]; continue; }
        if (d < 0.9 && r < 0.03) k = 4; else if (d < 0.9 && r2 < 0.035) k = 1;
      }
      if (b.crk && d < 0.985) {                                          // rajado por una explosión: grietas hondas que lo cruzan
        const X = (x - half) / Q / R, Y = (y - up) / Q / R / b.q; let c = 0;
        for (let j = 0; j < b.crk; j++) { const a = b.sd + j * 1.25, v = X * Math.cos(a) + Y * Math.sin(a) + tuft(x * 0.07 + j * 9, y * 0.07 + s) * 0.24 - (j - 0.5) * 0.12, w = 0.05 / Math.max(0.8, R); if (Math.abs(v) < w) c = 2; else if (v > 0 && v < w * 2.2) c = Math.max(c, 1); }
        if (c) { px[i] = c > 1 ? WALL[0] : WALL[3]; continue; }
      }
      px[i] = SNOW[k]; continue;
    }
    let h = 0; for (let k = 1; k <= H; k++) if (at(x, y - k) <= 1) { h = k; break; }
    if (h) {                                                             // la pared: hielo azul, con vetas verticales, más oscura abajo
      const v = tuft(x * 0.28 + s, h * 0.12), k = 3.4 - h / H * 2.3 + (v > 0.15 ? 1 : v < -0.2 ? -1 : 0); px[i] = h === H || (h === H - 1 && f > 0.1) ? FOAM : WALL[Math.max(0, Math.min(4, Math.round(k)))]; continue;
    }
    const e = at(x, y - H) - 1, w = 0.07 + (R > 1 ? 0.16 : 0.1) + n * 0.1;  // lo de abajo del agua: se pierde hacia lo hondo
    if (e < 0.02 && f > -0.25) px[i] = FOAM; else if (e < w) { const u = e / w; px[i] = DEEP[f > 0.2 ? 2 : n > 0 ? 1 : 0][Math.max(0, 3 - Math.floor(u * 4))]; }
  } }
  yield;
  if (big && !b.flat && R > 1.05) ridge(b, px, W, T, half, up, R, s);
  if (picked) { const src = px.slice(), solid = (x, y) => x >= 0 && y >= 0 && x < W && y < T && src[y * W + x] >>> 24 === 255; for (let y = 0; y < T; y++) for (let x = 0; x < W; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) px[y * W + x] = PICK; }
  g.putImageData(img, 0, 0);
  return { cv, ax: half, ay: up, key: b.m };
}
// El pico del fondo: una loma de hielo con facetas. La cara que mira al sol es blanca y la otra celeste.
function ridge(b, px, W, T, half, up, R, s) {
  const w = R * (0.56 + hash(Math.floor(s), 1, 5) * 0.18) * Q, base = up - R * b.q * 0.52 * Q, top = Math.min(84, 14 + R * 25), c = (hash(Math.floor(s), 2, 5) - 0.5) * R * 0.4 * Q, m = (hash(Math.floor(s), 3, 5) - 0.5) * 0.5;
  for (let x = -Math.ceil(w); x <= w; x++) {
    const u = x / w, a = Math.max(0, 1 - Math.abs(u - m) / (u < m ? 1 + m : 1 - m)), bump = Math.max(0, 1 - Math.abs(u + 0.55 * Math.sign(m || 1)) / 0.4) * 0.55, h = Math.round(top * Math.max(a ** 1.25, bump) + tuft(x * 0.3 + s, 2) * 2.5 * a), foot = base + Math.sqrt(Math.max(0, 1 - u * u)) * 4;
    for (let k = -1; k < h; k++) {
      const X = Math.round(half + c + x), Y = Math.round(foot - k), v = tuft(X * 0.22 + k * 0.13 + s, k * 0.16), lit = u < m + v * 0.2 + (1 - k / top) * 0.12, edge = u < m && k >= h - 3;
      if (X < 0 || Y < 0 || X >= W || Y >= T) continue;
      px[Y * W + X] = lit ? (edge || v > -0.12 ? SNOW[4] : v < -0.34 ? SNOW[2] : SNOW[3]) : k >= h - 1 ? SNOW[4] : v > 0.24 ? WALL[3] : v < -0.16 ? WALL[1] : WALL[2];
    }
    const Y = Math.round(foot + 1), X = Math.round(half + c + x); if (h > 2) for (let q = 0; q < (u > m ? 4 : 2); q++) if (X + q < W && X + q >= 0 && Y + q < T && Y > 0) px[(Y + q) * W + X + q] = SNOW[q > 1 ? 2 : 1];   // la sombra al pie
  }
}
export function drawBergs(ctx, grid, cam, vw, vh, timeMs, pick = null) {
  const L = bergsOf(grid); if (!L.length) { job = null; if (KEPT.size) KEPT.clear(); return; }
  const t = TILE * cam.z, P = t / Q;
  ctx.imageSmoothingEnabled = false;
  for (const b of [...L].sort((p, q) => p.y - q.y)) {
    const x = cam.x + b.x * t, y = cam.y + b.y * t, r = (b.r * 1.5 + 1.3) * t;
    if (x < -r || y < -r || x > vw + r || y > vh + r) continue;
    const id = b.id + (pick === b ? 'p' : ''); let k = KEPT.get(id);
    const thaw = k && Math.abs(k.key - b.m) > (b.flat ? 0.06 : 0.025);
    if (!k || k.sd !== b.sd || k.crk !== b.crk || thaw) { const q = !k || k.sd !== b.sd || k.crk !== b.crk ? (job?.id === id && (job = null), paint(b, pick === b)) : slowly(id, b, pick === b); if (q) { k = q; k.sd = b.sd; k.crk = b.crk; KEPT.set(id, k); } }
    const tilt = b.rock > 0 ? Math.sin(timeMs / 230) * b.rock * 0.055 : 0, w = Math.ceil(k.cv.width * P), h = Math.ceil(k.cv.height * P);
    if (!tilt) { ctx.drawImage(k.cv, Math.round(x - k.ax * P), Math.round(y - k.ay * P), w, h); continue; }
    ctx.save(); ctx.translate(Math.round(x), Math.round(y + Math.sin(timeMs / 310) * b.rock * 2 * P)); ctx.rotate(tilt); ctx.drawImage(k.cv, Math.round(-k.ax * P), Math.round(-k.ay * P), w, h); ctx.restore();   // se bambolea
  }
  if (KEPT.size > L.length + 20) for (const id of KEPT.keys()) if (!L.some(b => String(b.id) === id)) KEPT.delete(id);
  drawWave(ctx, grid, cam, t, P, timeMs);
}
// La ola que levantan las orcas: una cresta larga que avanza con ellas, con espuma arriba, y pasa por encima del hielo.
function drawWave(ctx, grid, cam, t, P, timeMs) {
  const v = grid.critterState?.wash?.wave; if (!v) return;
  const s = Math.max(1, Math.ceil(P * 1.5)), n = Math.ceil(v.w * 2 * 11);
  for (let row = 0; row < 9; row++) for (let i = 0; i <= n; i++) {
    const u = i / n * 2 - 1, bow = (1 - u * u) * 0.55, o = bow - row * 0.13 + tuft(i * 0.35 + 5, row + timeMs / 260) * 0.12, h = hash(i, row, Math.floor(timeMs / 90));
    if (h < (row < 2 ? 0.12 : 0.2 + row * 0.09) || Math.abs(u) > 1 - row * 0.05) continue;
    const X = v.x + v.dx * o - v.dy * u * v.w, Y = v.y + v.dy * o + v.dx * u * v.w;
    ctx.fillStyle = row === 0 ? 'rgba(120,190,220,0.6)' : row < 3 ? `rgba(246,252,255,${0.95 - row * 0.08})` : `rgba(190,226,242,${0.66 - row * 0.07})`;
    ctx.fillRect(Math.round(cam.x + X * t), Math.round(cam.y + Y * t - (row < 3 ? (1 - u * u) * 8 * P : 0)), s * (row < 3 ? 3 : 2), s * (row < 3 ? 2 : 1));
  }
}
