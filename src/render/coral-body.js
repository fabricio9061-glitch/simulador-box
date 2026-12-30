// Los corales (world/corals.js), vistos desde arriba y un poco de frente, bajo el agua. Cada colonia se pinta una vez en su lienzo y se
// vuelve a pintar solo cuando cambia: creció, abrió los pólipos, la taparon las algas, se quedó blanca. Un punto es 1/32 de casilla.
// Cada punto guarda su tono (0 a 5, luz arriba a la izquierda) y recién al final toma el color: el de sus algas, cada vez más blanco si las pierde.
import { TILE } from './terrain-render.js?v=732';
import { owns } from './pointed.js?v=732';
import { rimOf } from './pick-rim.js?v=732';
import { vnoise } from './noise.js';
import { hash } from '../core/rng.js';
import { CORAL, MESA, RAMAS, CEREBRO, fixed, coralR } from '../world/corals.js?v=732';
import { depthAt } from './water.js?v=732';

// Seis tonos por color, de la sombra a la luz; tres colores por forma.
const TONES = [
  [['#5a2f3c', '#8a4a3e', '#b96a40', '#dc9048', '#f2bc66', '#fff0c8'], ['#3c2f66', '#5a4690', '#7c62b8', '#a184d6', '#c8b0ee', '#f4ecff'], ['#1f4a5c', '#2a6e78', '#3c948c', '#62b89c', '#98d8b0', '#e4fbdc']],
  [['#30503e', '#477446', '#69984c', '#93b85a', '#c0d67c', '#ecf6bc'], ['#5c2c50', '#883e62', '#b45674', '#d67a88', '#f0a8a4', '#ffe4d4'], ['#2c3f6e', '#3c5c98', '#5480bc', '#78a4d4', '#a8cbe8', '#e4f4fc']],
  [['#4a3a28', '#6e5a2e', '#948038', '#b8a448', '#d8c86c', '#f4ecb0'], ['#5a2a30', '#86403a', '#ae5c46', '#cc8058', '#e6aa7c', '#fbdcb8'], ['#2a4c34', '#3a6e40', '#54924c', '#7cb25e', '#a8d084', '#def2c0']],
  [['#2a3f58', '#345e6e', '#448484', '#62a890', '#90ccA0', '#e0f8c8'], ['#542f4e', '#7c4468', '#a45e80', '#c88298', '#e8aeb4', '#ffe8dc'], ['#4e4030', '#746040', '#9c8454', '#c0a870', '#dcca98', '#f8f0d0']],
];
const BONE = [118, 132, 128], WHITE = [[128, 138, 156], [164, 172, 180], [196, 200, 200], [222, 222, 214], [240, 238, 228], [255, 254, 246]], GREEN = [[34, 66, 48], [52, 92, 54], [82, 124, 60], [124, 156, 72]], SEA = [38, 104, 138];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), RGB = TONES.map(f => f.map(t => t.map(rgb))), clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const PAD = 7;
// Un lienzo de tonos: -1 nada; 0 a 5 el cuerpo; 10 a 13 algas de afuera; 20 y 21 tentáculos.
function sheet(w, h) { const d = new Int8Array(w * h).fill(-1); return { w, h, d, at: (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : d[y * w + x]), set: (x, y, v) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < w && y < h) d[y * w + x] = v; } }; }

// Redondo: una cúpula. El cerebro, con surcos que serpentean; el estrella, con pólipos en panal.
function dome(S, cx, cy, r, f, seed, open) {
  const ry = r * 0.84, lob = a => 1 + (vnoise(Math.cos(a) * 1.6 + 5, Math.sin(a) * 1.6 + 5, seed) - 0.5) * 0.3;
  for (let y = -Math.ceil(ry * 1.2); y <= ry * 1.2; y++) for (let x = -Math.ceil(r * 1.2); x <= r * 1.2; x++) {
    const k = lob(Math.atan2(y, x)), nx = x / (r * k), ny = y / (ry * k), q = nx * nx + ny * ny; if (q > 1) continue;
    const z = Math.sqrt(1 - q), lit = -nx * 0.42 - ny * 0.6 + z * 0.62; let t = 1.2 + lit * 3.1;
    const X = nx * (1 + (1 - z) * 0.45) * r, Y = ny * (1 + (1 - z) * 0.45) * r;   // las marcas se aprietan hacia el borde, como en una bola
    if (f === CEREBRO) {
      const n = vnoise(X / 6 + 40, Y / 6 + 40, seed) * 0.85 + vnoise(X / 3 + 9, Y / 3 + 9, seed + 3) * 0.15, g = Math.abs(((n * 4.4) % 1 + 1) % 1 - 0.5) * 2;
      t += g < 0.4 ? -1.9 : g > 0.7 ? 0.9 : 0.2; if (open && g < 0.4 && (x * 3 + y * 5) % 4 === 0) { S.set(cx + x, cy + y, 20); continue; }
    } else {
      const row = Math.round(Y / 3.4), ox = row & 1 ? 2 : 0, col = Math.round((X - ox) / 4), jx = X - ox - col * 4 + (hash(col, row, seed) - 0.5) * 1.5, jy = Y - row * 3.4 + (hash(row, col, seed + 1) - 0.5) * 1.5, d = Math.hypot(jx, jy);
      t += d < 0.75 ? (open ? 9 : 1.6) : d < 1.7 ? -0.7 : 0.1; if (t > 8) { S.set(cx + x, cy + y, 21); continue; }
    }
    S.set(cx + x, cy + y, clamp(Math.round(t), 0, 5));
  }
}
// Mesa: dos o tres platos de borde irregular, uno encima del otro, con costillas que salen del medio y el filo claro.
function table(S, cx, cy, r, seed) {
  const n = r > 11 ? 3 : r > 6 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const R = r * (1 - i * 0.24), ox = i ? (hash(i, 1, seed) - 0.5) * r * 0.45 : 0, oy = -i * 2.6 + (i ? (hash(i, 2, seed) - 0.5) * r * 0.2 : 0), edge = a => R * (0.86 + vnoise(Math.cos(a) * 2.2 + 7 + i * 5, Math.sin(a) * 2.2 + 7, seed) * 0.3);
    for (let pass = 0; pass < 2; pass++) for (let y = -Math.ceil(R); y <= R; y++) for (let x = -Math.ceil(R * 1.2); x <= R * 1.2; x++) {
      const a = Math.atan2(y / 0.68, x), d = Math.hypot(x, y / 0.68), e = edge(a); if (d > e) continue;
      if (!pass) { for (let q = 1; q <= 2; q++) S.set(cx + ox + x, cy + oy + y + q, q === 2 ? 0 : 1); continue; }   // el canto, en sombra
      const rib = Math.sin(a * (9 + Math.round(R / 3)) + vnoise(a * 3 + 9, d / 4, seed) * 2), rim = d > e - 1.3; let t = 3 + (-x / R) * 0.35 + (-y / R) * 0.5 + (rib > 0.55 ? 0.7 : rib < -0.6 ? -0.9 : 0) - (d < e * 0.22 ? 0.8 : 0);
      if (rim) t = y < R * 0.3 ? 5 : 4; S.set(cx + ox + x, cy + oy + y, clamp(Math.round(t), 1, 5));
    }
  }
}
// Cuerno de ciervo: ramas que nacen del medio y se abren para todos lados, las de atrás primero; las puntas, claras.
function antlers(S, cx, cy, r, seed) {
  let id = 0; const list = [];
  const grow = (x, y, a, len, w, up) => {
    const pts = [], me = id++; let ang = a, X = x, Y = y;
    for (let i = 0; i < len; i++) { ang += (hash(me, i, seed) - 0.5) * 0.24; X += Math.cos(ang); Y += Math.sin(ang) * 0.8; pts.push([X, Y, i / len]); }
    list.push({ pts, w, tip: up === 0, y: Y });
    if (up > 0) for (let k = 0; k < 2 + (hash(me, 90, seed) > 0.6 ? 1 : 0); k++) { const p = pts[Math.floor((0.35 + k * 0.28 + hash(me, 91 + k, seed) * 0.12) * (pts.length - 1))] ?? pts[pts.length - 1]; if (p) grow(p[0], p[1], ang + (k % 2 ? 1 : -1) * (0.55 + hash(me, 95 + k, seed) * 0.5), len * 0.55, Math.max(1, w - 1), up - 1); }
  };
  const n = r < 6 ? 5 : 8, kids = r < 4 ? 0 : 1;
  for (let i = 0; i < n; i++) { const a = i / n * 6.283 + (hash(i, 7, seed) - 0.5) * 0.5; grow(cx, cy, a, r * (Math.sin(a) > 0.3 ? 0.72 : 0.92), r > 7 ? 3 : 2, kids); }
  grow(cx, cy, -1.57 + (hash(3, 8, seed) - 0.5), r * 0.6, r > 7 ? 3 : 2, kids);
  list.sort((p, q) => p.y - q.y);
  for (const b of list) for (const side of [0, 1]) for (const [x, y, u] of b.pts) {
    const w = u > 0.75 ? Math.max(1, b.w - 1) : b.w, x0 = Math.round(x - w / 2), y0 = Math.round(y - w / 2);
    if (!side) { for (let j = 0; j <= w; j++) for (let i = 0; i <= w; i++) if (S.at(x0 + i, y0 + j) !== -1 || j === w) S.set(x0 + i, y0 + j, S.at(x0 + i, y0 + j) === -1 ? 0 : Math.min(1, S.at(x0 + i, y0 + j))); continue; }   // cada rama se separa de la de atrás con su sombra
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) S.set(x0 + i, y0 + j, clamp((u > 0.84 ? 5 : 2 + Math.round(u * 1.4)) + (j === 0 || i === 0 ? 1 : 0) - (w > 1 && j === w - 1 ? 1 : 0), 1, 5));
  }
}
function paint(f, r, seed, open, frame, weed, sore, spar, dead) {
  const w = Math.ceil(r * 2.5) + PAD * 2, h = Math.ceil(r * 2.2) + PAD * 2 + 4, cx = w >> 1, cy = (h >> 1) + 2, S = sheet(w, h);
  if (f === RAMAS) antlers(S, cx, cy, r, seed); else if (f === MESA) table(S, cx, cy, r, seed); else dome(S, cx, cy, r, f, seed, open && !dead);
  const body = S.d.slice(), solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && body[y * w + x] >= 0;
  // el borde, un tono más oscuro que la parte que toca, menos donde da la luz
  if (f > MESA) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && S.d[y * w + x] < 10 && (!solid(x + 1, y) || !solid(x, y + 1))) S.d[y * w + x] = Math.max(0, S.d[y * w + x] - 1);
  if (open && !dead) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {             // los tentáculos: una pelusa en el borde y puntitos arriba, que se mecen
    if (!solid(x, y)) continue; const q = hash(x, y, seed + 5);
    for (const [i, j] of [[1, 0], [-1, 0], [0, -1], [0, 1]]) if (!solid(x + i, y + j) && q < (f > MESA ? 0.6 : 0.4)) { const s = (x + y + frame) % 3 - 1; S.set(x + i, y + j, 21); if (q < 0.3) S.set(x + i * 2 + (i ? 0 : s), y + j * 2 + (j ? 0 : s), 20); }
    if (f <= MESA && q > 0.86) S.set(x, y - (frame ? 1 : 0), 21);
  }
  if (sore > 0) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && vnoise(x / 2.6 + 3, y / 2.6, seed + 11) > 1 - sore * 0.34) S.d[y * w + x] = 30;   // mordiscos y quemaduras: se ve la piedra blanca
  if (weed > 0) for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (solid(x, y) && vnoise(x / 3.4, y / 3.4 + 20, seed + 21) * 0.7 + y / h * 0.3 > 1 - weed * 0.72) { const t = hash(x, y, seed); S.set(x, y, 10 + (t > 0.7 ? 2 : t > 0.3 ? 1 : 0)); if (t > 0.62) { S.set(x, y - 1, 12); if (t > 0.84) S.set(x, y - 2, 13); } }
  if (spar) { const [dx, dy] = spar; for (let k = -2; k <= 2; k++) { const a = Math.atan2(dy, dx) + k * 0.24, n = PAD + 1; let x = cx + Math.cos(a) * r * 0.85, y = cy + Math.sin(a) * r * 0.75; for (let i = 0; i < n; i++) { x += Math.cos(a + Math.sin(i * 0.8 + k + frame * 1.5) * 0.7); y += Math.sin(a + Math.sin(i * 0.8 + k + frame * 1.5) * 0.7); S.set(x, y, 20); } } }
  return { S, cx, cy };
}
function color(S, f, tint, alg, dead, deep) {
  const c = document.createElement('canvas'); c.width = S.w; c.height = S.h; const g = c.getContext('2d'), img = g.createImageData(S.w, S.h), T = RGB[f][tint % 3], pale = dead ? 0 : (1 - alg) ** 1.2;
  const body = T.map((t, i) => mix(dead ? mix(WHITE[i], BONE, 0.45) : mix(t, WHITE[i], pale * 0.92), SEA, 0.16 + deep * 0.05 + (i < 2 ? 0.08 : 0))), soft = [mix(mix(T[3], WHITE[4], 0.45), SEA, 0.12), mix(mix(T[5], WHITE[5], 0.4), SEA, 0.06)], bare = mix([240, 238, 226], SEA, 0.16), green = GREEN.map(q => mix(q, SEA, 0.16));
  for (let i = 0; i < S.d.length; i++) { const v = S.d[i]; if (v < 0) continue; const q = v === 30 ? bare : v >= 20 ? soft[v - 20] : v >= 10 ? green[v - 10] : body[v]; img.data.set([q[0], q[1], q[2], v === 20 ? 200 : 255], i * 4); }
  g.putImageData(img, 0, 0); return c;
}
const kept = new WeakMap(), bones = new Map();
const OPEN = c => c.s === 'feed' || c.s === 'spar' || c.s === 'spawn';
function bodyOf(c, frame, deep) {
  const q = (v, n) => Math.round((v ?? 0) * n) / n, r = Math.max(2.4, Math.round(coralR(c) * 32 * 2) / 2), open = OPEN(c), foe = c.s === 'spar' && c.foe ? [q(c.foe[0] - c.x, 4), q(c.foe[1] - c.y, 4)] : null;
  const key = `${r}|${open ? 1 + frame : 0}|${q(c.weed, 10)}|${q(c.sore, 6)}|${q(c.alg, 12)}|${foe}|${deep}|${c.s === 'dry'}`, had = kept.get(c); if (had?.key === key) return had;
  const seed = 1 + Math.floor((c.ph ?? 0.5) * 997), { S, cx, cy } = paint(c.f, r, seed, open, open ? frame : 0, q(c.weed, 10), q(c.sore, 6), foe, false), img = color(S, c.f, c.tint ?? 0, q(c.alg, 12), false, deep);
  const out = { key, img, cx, cy, r, mask: had?.mask }; kept.set(c, out); return out;
}
// De cerca, en la mano, en seco y en el retrato del menú.
export function coralBody(c, s, t) { const b = bodyOf(c, 0, 0); return { img: b.img, ax: b.cx, ay: b.cy + Math.round(b.r * 0.7) }; }

const FROM = 5;                                                            // desde cuántos píxeles por casilla se ven
export function drawCorals(ctx, grid, cam, vw, vh, picked, ms) {
  const t = TILE * cam.z; if (t < FROM) return;
  const k = t / 32, m = t * 1.6, off = (x, y) => x < -m || y < -m || x > vw + m || y > vh + m, soft = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = k < 0.6;
  const put = (img, x, y, cx, cy) => ctx.drawImage(img, Math.round(x - cx * k), Math.round(y - cy * k), Math.ceil(img.width * k), Math.ceil(img.height * k));
  const shade = (x, y, r) => { ctx.fillStyle = 'rgba(10,38,66,0.26)'; ctx.beginPath(); ctx.ellipse(x + r * 0.14 * k, y + r * 0.42 * k, r * 1.05 * k, r * 0.66 * k, 0, 0, 6.283); ctx.fill(); };
  for (const q of grid.critterState?.coralBones ?? []) {                    // los esqueletos: piedra gris con algas
    const x = cam.x + q[1] * t, y = cam.y + q[2] * t; if (off(x, y)) continue;
    const id = q.join(); let b = bones.get(id); if (!b) { if (bones.size > 300) bones.clear(); const r = Math.max(2.4, CORAL[q[0]].r * q[3] * 32), p = paint(q[0], r, 1 + Math.floor(q[4] * 997), false, 0, 0.7, 0, null, true); bones.set(id, b = { img: color(p.S, q[0], 0, 0, true, 1), cx: p.cx, cy: p.cy, r }); }
    shade(x, y, b.r); put(b.img, x, y, b.cx, b.cy);
  }
  const seen = []; for (const c of grid.critters ?? []) if (c.k === 'coral' && !c.gone && !c.aloft && c.s !== 'dry') { const x = cam.x + c.x * t, y = cam.y + c.y * t; if (!off(x, y)) seen.push([c, x, y]); else c.rx = null; }
  seen.sort((a, b) => a[0].y - b[0].y);
  for (const [c, x, y] of seen) {
    owns('critter', c); c.rx = c.x; c.ry = c.y; c.rz = 0;
    if (!fixed(c)) {                                                        // la cría: un granito rosado que gira
      if (t < 12) continue; const P = Math.max(1, Math.round(k * 1.4)), a = Math.sin(ms / 260 + c.ph * 3) > 0 ? 1 : 0; if (c === picked) { ctx.fillStyle = '#f2c94c'; ctx.fillRect(Math.round(x) - 2 * P, Math.round(y) - 2 * P, 5 * P, 4 * P); }
      ctx.fillStyle = 'rgba(232,150,140,0.95)'; ctx.fillRect(Math.round(x) - P, Math.round(y) - P, 2 * P, 2 * P); ctx.fillStyle = 'rgba(255,224,206,0.95)'; ctx.fillRect(Math.round(x) + (a ? P : -2 * P), Math.round(y) - P, P, P); continue;
    }
    const b = bodyOf(c, Math.sin(ms / 900 + c.x * 0.9 + c.y * 0.6) > 0 ? 1 : 0, Math.min(3, Math.round(depthAt(c.x, c.y))));
    shade(x, y, b.r); if (c === picked) { const rim = rimOf(b.img); put(rim.c, x, y, b.cx + 1, b.cy + 1); } put(b.img, x, y, b.cx, b.cy);
    if (c.s === 'spawn' && t >= 9) {                                        // los paquetitos de huevos suben, rosados
      const n = 10 + Math.round(b.r), P = Math.max(1, Math.round(k * 1.4)); for (let i = 0; i < n; i++) { const u = (ms / 4200 + hash(i, 3, 7)) % 1, ex = x + ((hash(i, 1, 7) - 0.5) * b.r * 1.7 + Math.sin(u * 7 + i) * 3) * k, ey = y + ((hash(i, 2, 7) - 0.5) * b.r - u * 30) * k; ctx.fillStyle = `rgba(255,${150 + (i % 3) * 22},${150 + (i % 3) * 16},${(u < 0.12 ? u / 0.12 : 1 - (u - 0.12) / 0.88).toFixed(2)})`; ctx.fillRect(Math.round(ex), Math.round(ey), P, P); }
    }
  }
  owns(null); ctx.imageSmoothingEnabled = soft;
}
