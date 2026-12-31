// Las bombas y los meteoritos, dibujados: lo que cae (grid.falling, por ticks: en pausa se queda quieto), la explosión (grid.blasts, en
// tiempo real) y el brillo de noche de la tierra radiactiva. La simulación está en world/bombs.js; el cráter lo pinta ground.js.
// La explosión son bolas de fuego que se inflan, se enfrían y se hacen humo. Se pintan punto por punto en un lienzo chico, a 16 cuadros
// por segundo, con el tamaño de punto del suelo: así una dinamita y el hongo de la bomba gigante tienen el mismo grano.
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { FIRST_LAND } from '../world/biomes.js';
import { RAD_DAYS } from '../world/radiation.js?v=856';

const rgb = s => s.split(' ').map(h => { const n = parseInt(h, 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; });
const FIRE = rgb('5a2836 8e3834 c4552e e88436 f8ba52 fde596 fffbe0'), SMOKE = rgb('3a333e 544a50 736665 94857c b6a593 d6c7af ece0c8'), DUST = rgb('5c463e 7c6250 9c8066 bb9f7e d6bd98 ead8b6 f6ead0');
const SPRAY = rgb('4a86b4 6ea6cc 96c4de bcdcea dceef4 f0f8fa ffffff'), STEEL = rgb('272c40 384056 4e5870 6c778e 929db0 c2cad4'), BAND = rgb('8a4a26 b8702c dc9a38 f2c456 fbe28c fff3c0'), RED = rgb('6a2434 93303a b8443c d6644a ec9268 f8bf94');
const PAPER = rgb('8a6446 b58e60 dcbd88 f4e2b4'), ROCK = rgb('2e2630 4a3a3e 6a5450 8e7466 b49a84');
const G = 8, FPS = 16, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), ease = k => 1 - (1 - k) ** 3;

function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function pixels(w, h, paint) {
  const c = canvas(w, h), g = c.getContext('2d'), d = g.createImageData(w, h), px = new Uint32Array(d.data.buffer);
  paint((x, y, col) => { x = Math.floor(x); y = Math.floor(y); if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = col; });
  g.putImageData(d, 0, 0); return c;
}

// ---- lo que cae ----
const kept = new Map(), once = (k, make) => { let c = kept.get(k); if (!c) kept.set(k, c = make()); return c; };
// La bomba de punta para abajo. r: medio ancho, en puntos de 16 por casilla.
const bombArt = big => once('bomb' + big, () => { const rx = big ? 8.5 : 4.6, ry = big ? 11 : 7, W = 24, H = 34, cy = H - ry - 1; return pixels(W, H, put => {
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - W / 2) / rx, v = (y + 0.5 - cy) / ry, d = u * u + (v > 0 ? v * v : Math.abs(v) ** 2.6);
    if (d <= 1) { put(x, y, (big && v > 0.1 && v < 0.34 ? BAND : STEEL)[clamp(Math.round(3 - u * 2.2 - v * 0.5 - (d > 0.7 && u > 0 ? 0.7 : 0)), 0, 5)]); continue; }
    const t = (y + 0.5 - (cy - ry - 5)) / 7; if (t > 0 && t < 1) { const w = rx * (0.95 - t * 0.55), a = Math.abs(x + 0.5 - W / 2); if (a < w && (a < 1.2 || a > w - 2.2 || t < 0.3)) put(x, y, STEEL[x + 0.5 < W / 2 ? 4 : 1]); }   // las aletas
  }
}); });
const sticks = () => once('tnt', () => pixels(16, 14, put => {               // tres cartuchos atados, acostados
  for (const [cy, t] of [[4.5, 3.4], [10, 1.8], [7.4, 2.8]]) for (let y = 0; y < 14; y++) for (let x = 1; x < 15; x++) {
    const v = (y + 0.5 - cy) / 2.9; if (Math.abs(v) > 1) continue;
    put(x, y, x > 6 && x < 9 ? PAPER[clamp(Math.round(2 - v * 1.2), 0, 3)] : x > 13 ? PAPER[clamp(Math.round(2.4 - v), 0, 3)] : RED[clamp(Math.round(t - v * 1.6), 0, 5)]);
  }
}));
const rock = (r, turn) => once(`r${r}|${turn}`, () => pixels(r * 2 + 4, r * 2 + 4, put => {
  const c = r + 2, a = turn * Math.PI / 4;
  for (let y = 0; y < c * 2; y++) for (let x = 0; x < c * 2; x++) {
    const u = (x + 0.5 - c) / r, v = (y + 0.5 - c) / r, p = u * Math.cos(a) + v * Math.sin(a), q = v * Math.cos(a) - u * Math.sin(a), d = Math.hypot(u, v) + (vnoise(p * 2 + 5, q * 2 + 5, 7) - 0.5) * 0.55;
    if (d > 1) continue;
    const pit = vnoise(p * 3.2 + 9, q * 3.2 + 9, 8), front = -u * 0.6 + v * 0.8;                       // adelante va al rojo vivo
    put(x, y, front > 0.62 - pit * 0.35 ? FIRE[clamp(Math.round(3.2 + front * 2), 2, 5)] : ROCK[clamp(Math.round(2.4 + u * 0.8 - v * 1.2 + (pit > 0.62 ? -1.2 : 0.3)), 0, 4)]);
  }
}));
const FROM = { dynamite: [0, 0], bomb: [0, -13], nuke: [0, -17], meteor: [10, -15], shard: [9, -14] };
export function drawFalling(ctx, grid, cam, tile, vw, vh, ms, tick) {
  const t = tile * cam.z, p = t / 16;
  ctx.imageSmoothingEnabled = false;
  for (const f of grid.falling ?? []) {
    if (tick < f.born || !FROM[f.k]) continue;
    const k = clamp((tick - f.born) / (f.hit - f.born), 0, 1), x = cam.x + f.x * t, y = cam.y + f.y * t, [ox, oy] = FROM[f.k], fall = f.k === 'meteor' || f.k === 'shard' ? k : k * k;
    if (x < -14 * t || x > vw + 14 * t || y < -4 * t || y > vh + 20 * t) continue;
    if (f.k === 'dynamite') {
      const hop = tick - f.born < 6 ? Math.abs(Math.cos((tick - f.born) / 6 * Math.PI * 1.5)) * (6 - tick + f.born) * 2.4 * p : 0, X = Math.round(x - 8 * p), Y = Math.round(y - 9 * p - hop);   // cae de la mano y rebota
      ctx.fillStyle = 'rgba(24,20,38,.3)'; ctx.fillRect(Math.round(x - 7 * p), Math.round(y + 3 * p), Math.round(15 * p), Math.ceil(2 * p));
      ctx.drawImage(sticks(), X, Y, Math.round(16 * p), Math.round(14 * p));
      const n = Math.round(9 * (1 - k)), q = Math.max(1, Math.round(p));   // la mecha se acorta
      ctx.fillStyle = '#4a3a3a'; for (let j = 0; j < n; j++) ctx.fillRect(Math.round(X + (14 + j * 0.8) * p), Math.round(Y + (2 - Math.sin(j / 3) * 3) * p), q, q);
      const sx = X + (14 + n * 0.8) * p, sy = Y + (2 - Math.sin(n / 3) * 3) * p, on = Math.floor(ms / 50);
      for (let j = 0; j < 6; j++) { const a = hash(j, on, 3) * 6.28, d = hash(j, on, 4) * 4 * p; ctx.fillStyle = j % 3 ? '#fde596' : '#ffffff'; ctx.fillRect(Math.round(sx + Math.cos(a) * d), Math.round(sy + Math.sin(a) * d), q, q); }
      continue;
    }
    const big = f.k === 'nuke', w = (big ? 11 : f.k === 'shard' ? 4 : 7) * (0.4 + 0.6 * k) * p;                 // la sombra crece donde va a caer
    ctx.fillStyle = `rgba(24,20,38,${(0.12 + 0.26 * k).toFixed(2)})`;
    for (let j = -3; j <= 3; j++) { const h = Math.sqrt(1 - (j / 3.6) ** 2) * w; ctx.fillRect(Math.round(x - h), Math.round(y + j * w * 0.13), Math.round(h * 2), Math.ceil(w * 0.14)); }
    const X = x + ox * t * (1 - fall), Y = y + oy * t * (1 - fall);
    if (oy && !ox) { const img = bombArt(big), sway = Math.round(Math.sin(k * 9) * (1 - k) * 2) * p; ctx.drawImage(img, Math.round(X - 12 * p + sway), Math.round(Y - 34 * p), Math.round(24 * p), Math.round(34 * p)); continue; }
    const r = f.k === 'meteor' ? 8 : 4, L = Math.hypot(ox, oy), ux = ox / L, uy = oy / L, q = Math.max(1, Math.round(p * 2));
    for (let j = 26; j >= 0; j--) {                                        // la cola: bolas de fuego que se van haciendo humo
      const e = j / 26, d = e * r * 9 * p, wob = (vnoise(j / 3 - ms / 70, f.seed % 50, 9) - 0.5) * r * 1.5 * e * p, s = Math.max(q, Math.round(r * 1.7 * (1 - e * 0.75) * p / q) * q), c = e < 0.12 ? '#fffbe0' : e < 0.26 ? '#fde596' : e < 0.42 ? '#f8ba52' : e < 0.6 ? '#e88436' : e < 0.78 ? '#c4552e' : '#6a5450';
      ctx.globalAlpha = e > 0.78 ? 0.5 : 0.95; ctx.fillStyle = c;
      const cx = Math.round((X + ux * d - uy * wob) / q) * q, cy = Math.round((Y + uy * d + ux * wob) / q) * q, h = s >> 1;
      ctx.fillRect(cx - h, cy - Math.round(h * 0.55), s, Math.round(h * 1.1)); ctx.fillRect(cx - Math.round(h * 0.55), cy - h, Math.round(h * 1.1), s);
    }
    ctx.globalAlpha = 1;
    const img = rock(r, Math.floor(ms / 70) % 8); ctx.drawImage(img, Math.round(X - img.width / 2 * p), Math.round(Y - img.height / 2 * p), Math.round(img.width * p), Math.round(img.height * p));
  }
}

// ---- la explosión ----
const LIFE = { dynamite: 950, bomb: 1700, nuke: 9000, meteor: 1700, shard: 1100, plato: 1300, madre: 2300 };
// Las bolas de cada momento: [x, y, radio, calor (0 a 1), paleta fría]. En puntos del suelo, con el 0 en el centro de la explosión.
function puffs(b, k, s) {
  const out = [], R = b.r * G, h = (j, n) => hash(j, n, b.seed);
  if (b.wet && b.k !== 'nuke') {                                           // en el agua: una columna que sube y se desarma
    const up = Math.sin(Math.min(1, k * 1.15) * Math.PI);
    for (let j = 0; j < 16; j++) { const e = j / 15, w = (h(j, 1) - 0.5) * R * 0.7 * (0.3 + e); out.push([w, -e * up * R * 1.7, R * (0.2 + 0.12 * h(j, 2)) * (1.1 - e * 0.5) * (1 - k * 0.4), 0, SPRAY]); }
    return out;
  }
  if (b.k !== 'nuke') {
    const n = b.r > 4 ? 18 : 11, grow = ease(Math.min(1, k * 2.6)), cold = b.wet ? SPRAY : SMOKE;
    for (let j = 0; j < n; j++) {
      const a = h(j, 1) * 6.28, d = Math.sqrt(h(j, 2)) * R * 0.62 * grow, late = h(j, 3) * 0.22, heat = 1 - (k - late) * 2.6;
      out.push([Math.cos(a) * d, Math.sin(a) * d * 0.6 - R * 0.22 - k * R * (0.5 + h(j, 4) * 0.7), R * (0.2 + 0.2 * h(j, 5)) * (0.35 + 0.65 * grow) * (1 - clamp((k - 0.55 - late) / 0.4, 0, 1) * 0.85), heat, cold]);
    }
    if (!b.air) for (let j = 0; j < n * 3; j++) {                                       // el polvo que corre por el suelo: una franja baja y despareja que se queda atrás
      const a = (j + h(j, 7)) / (n * 3) * 6.28, d = R * (0.2 + (0.5 + 0.34 * h(j, 8)) * grow), r = R * (0.07 + 0.09 * h(j, 6)) * (1 - clamp(k * 1.5 - 0.1 - h(j, 9) * 0.3, 0, 1));
      out.push([Math.cos(a) * d, Math.sin(a) * d * 0.55 - r * 0.4, r, 0, b.wet ? SPRAY : DUST]);
    }
    return out.sort((p, q) => p[1] + p[2] * 0.4 - q[1] - q[2] * 0.4);
  }
  // la gigante: una bola de fuego que sube y arrastra un tallo de polvo; arriba se abre y se enrosca. Abajo, el polvo corre por el suelo
  const rise = ease(clamp(s / 5.2, 0, 1)), top = -R * 1.15 * rise, cap = R * (0.24 + 0.36 * ease(clamp(s / 4.2, 0, 1))), hot = 1 - s / 3.6, end = clamp((s - 6.4) / 2.6, 0, 1), thin = 1 - end * 0.9, cold = b.wet ? SPRAY : DUST;
  for (let j = 0; j < 90; j++) {
    const a = (j + h(j, 7)) / 90 * 6.28, run = ease(clamp(s / 3.4, 0, 1)), d = R * (0.16 + (0.52 + 0.3 * h(j, 8)) * run), r = R * (0.035 + 0.055 * h(j, 9)) * (1 - clamp((s - 1.5 - h(j, 10)) / 1.7, 0, 1));
    out.push([Math.cos(a) * d, Math.sin(a) * d * 0.55 - r * 0.5, r, 0.5 - s, cold, -9 + Math.sin(a)]);
  }
  if (s > 0.5) for (let j = 0; j < 40; j++) {                             // el tallo: remolinos que se enciman, más ancho abajo
    const e = j / 39; if (e * 0.95 > rise + 0.05) continue;
    out.push([Math.sin(e * 5 + s * 0.8 + b.seed) * R * 0.022 + (h(j, 11) - 0.5) * R * (0.1 + 0.34 * (1 - e) ** 4), top * e, R * (0.068 + 0.03 * h(j, 12) + 0.025 * (1 - e) ** 3 + 0.05 * e ** 3) * thin, hot * 1.1 - 0.5 + e * 0.35, SMOKE, -5 + h(j, 13)]);
  }
  for (let j = 0; j < 30; j++) {                                           // el sombrero: un anillo que gira sobre sí mismo, por dentro para arriba
    const a = j / 30 * 6.28 + 0.2, roll = s * 1.3 + h(j, 3) * 6.28, d = cap * (0.66 + 0.24 * Math.cos(roll)), y = top - cap * (0.1 + 0.2 * Math.sin(roll)) + Math.sin(a) * cap * 0.2;
    out.push([Math.cos(a) * d, y, cap * (0.24 + 0.09 * h(j, 4)) * thin, hot + 0.1 - 0.16 * h(j, 5) + Math.sin(roll) * -0.12, SMOKE, Math.sin(a)]);
  }
  for (let j = 0; j < 12; j++) { const a = h(j, 1) * 6.28, d = cap * 0.5 * Math.sqrt(h(j, 2)); out.push([Math.cos(a) * d, top - cap * 0.36 + Math.sin(a) * d * 0.3, cap * (0.34 + 0.08 * h(j, 6)) * thin, hot + 0.22, SMOKE, 0.3 + h(j, 9) * 0.3]); }
  return out.sort((p, q) => p[5] - q[5]);
}
let buf = null;
function paintBlast(b, age) {
  const k = age / LIFE[b.k], s = age / 1000, R = b.r * G, half = Math.ceil(R * 1.2), up = Math.ceil(R * (b.k === 'nuke' ? 2 : 2.1)), down = Math.ceil(R * 0.8), W = half * 2, H = up + down;
  if (!b.cv) { b.cv = canvas(W, H); b.img = b.cv.getContext('2d').createImageData(W, H); }
  const px = new Uint32Array(b.img.data.buffer), f = Math.floor(age / 1000 * FPS); px.fill(0);
  if (!buf || buf.length < W * H) buf = new Float32Array(W * H);
  for (const [cx, cy, r, heat, cold] of puffs(b, k, s)) {
    if (r < 0.8) continue;
    const ox = cx + half, oy = cy + up, sd = (cx * 3 + cy * 5) | 0;
    for (let y = Math.max(0, Math.floor(oy - r * 1.15)); y <= Math.min(H - 1, oy + r * 1.15); y++) for (let x = Math.max(0, Math.floor(ox - r * 1.15)); x <= Math.min(W - 1, ox + r * 1.15); x++) {
      const u = (x + 0.5 - ox) / r, v = (y + 0.5 - oy) / r, q = u * u + v * v; if (q > 1.32) continue;
      const n = vnoise(x / 3.4 + b.seed, y / 3 + f * 0.22, 21) - 0.5, d = Math.sqrt(q) + n * 0.42; if (d > 1) continue;
      const lit = 3.3 - u * 1.2 - v * 1.5 - (d > 0.8 ? 0.7 : 0) + n * 1.8, core = heat * 7.2 - d * 2.2 + n * 2.4;       // core: qué tan al rojo está; lit: la luz sobre el humo
      px[y * W + x] = core > 0.6 ? FIRE[clamp(Math.round(core), 0, 6)] : cold[clamp(Math.round(lit), 0, 6)];
    }
  }
  b.cv.getContext('2d').putImageData(b.img, 0, 0); b.half = half; b.up = up;
}
export function drawBlasts(ctx, grid, cam, tile, vw, vh, now) {
  const list = grid.blasts; if (!list?.length) return;
  const t = tile * cam.z, p = t / G; let flash = 0;
  for (const b of list) {
    b.t ??= now;
    const age = now - b.t, life = LIFE[b.k], x = cam.x + b.x * t, y = cam.y + b.y * t, R = b.r * t;
    if (age >= life || x < -R * 1.5 || x > vw + R * 1.5 || y < -R || y > vh + R * 2.5) continue;
    const fl = b.k === 'nuke' ? 900 : b.r > 4 ? 220 : 120; if (age < fl) flash = Math.max(flash, (b.k === 'nuke' ? 0.8 : b.r > 4 ? 0.26 : 0.1) * (1 - age / fl));
    const wave = age / (b.k === 'nuke' ? 1900 : 420);                       // la onda que corre por el suelo
    if (wave < 1 && !b.air) {
      const rr = R * (0.2 + 1.1 * ease(wave)), q = Math.max(1, Math.round(p)), n = Math.min(420, Math.ceil(rr * 6.3 / q));
      ctx.fillStyle = `rgba(255,248,226,${(0.6 * (1 - wave)).toFixed(3)})`;
      for (let j = 0; j < n; j++) { const a = j / n * 6.283; ctx.fillRect(Math.round((x + Math.cos(a) * rr) / q) * q, Math.round((y + Math.sin(a) * rr * 0.62) / q) * q, q * (b.r > 4 ? 2 : 1), q); }
    }
    const f = Math.floor(age / 1000 * FPS); if (f !== b.f) { b.f = f; paintBlast(b, f / FPS * 1000); }
    ctx.imageSmoothingEnabled = false; ctx.globalAlpha = clamp((life - age) / (life * 0.22), 0, 1);
    ctx.drawImage(b.cv, Math.round(x - b.half * p), Math.round(y - b.up * p), Math.round(b.cv.width * p), Math.round(b.cv.height * p)); ctx.globalAlpha = 1;
  }
  if (flash > 0) { ctx.fillStyle = `rgba(255,250,232,${flash.toFixed(3)})`; ctx.fillRect(0, 0, vw, vh); }
  if (list.some(b => now - b.t >= LIFE[b.k])) grid.blasts = list.filter(b => now - b.t < LIFE[b.k]);
}
// Cuánto se corre la vista por una explosión cerca, en píxeles enteros. Con «reducir movimiento» en el equipo, nada.
const still = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export function quake(grid, cam, tile, vw, vh, now) {
  let x = 0, y = 0; if (still?.matches) return [0, 0];
  for (const b of grid.blasts ?? []) {
    const big = b.k === 'nuke', long = big ? 2600 : 420, age = now - (b.t ?? now); if (age > long || (b.r < 4)) continue;
    const t = tile * cam.z, off = Math.max(0, Math.abs(cam.x + b.x * t - vw / 2) - vw / 2, Math.abs(cam.y + b.y * t - vh / 2) - vh / 2) / t, k = (big ? 7 : 4) * (1 - age / long) ** 2 / (1 + off / (big ? 30 : 6));
    x += Math.sin(age / 21) * k; y += Math.cos(age / 17) * k;
  }
  for (const b of grid.thuds ?? []) {                                       // el puño o la pisada de un gigante (ai/coloso.js)
    const age = now - (b.t ??= now); if (age > 300) continue; const t = tile * cam.z, off = Math.max(0, Math.abs(cam.x + b.x * t - vw / 2) - vw / 2, Math.abs(cam.y + b.y * t - vh / 2) - vh / 2) / t, k = b.r * (1 - age / 300) ** 2 / (1 + off / 4);
    y += Math.cos(age / 15) * k;
  }
  return [Math.round(x), Math.round(y)];
}

// ---- la tierra radiactiva, de noche ----
// Un resplandor verdoso que respira sobre los manchones, y motas que suben despacio. De día apenas se ven las motas.
export function drawGlow(ctx, grid, cam, tile, vw, vh, ms, dark) {
  const rad = grid.map.rad, t = tile * cam.z; if (!rad || t < 7) return;
  const W = grid.w, x0 = Math.max(0, Math.floor(-cam.x / t)), x1 = Math.min(W - 1, Math.ceil((vw - cam.x) / t)), y0 = Math.max(0, Math.floor(-cam.y / t)), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1), q = Math.max(1, Math.round(t / 16));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = rad[y * W + x]; if (!v || grid.map.bio[y * W + x] < FIRST_LAND) continue;
    const h = hash(x, y, 81), k = Math.min(1, v / RAD_DAYS); if (h > (0.1 + k * 0.2) * (1 + dark)) continue;
    const u = (ms / (4200 + h * 9000) + hash(x, y, 82)) % 1, a = Math.sin(u * Math.PI) * (0.24 + dark * 0.76), X = cam.x + (x + hash(x, y, 83) + Math.sin(u * 6 + h * 40) * 0.16) * t, Y = cam.y + (y + 0.9 - u * 1.5) * t;
    ctx.fillStyle = `rgba(214,236,96,${(a * 0.28).toFixed(3)})`; ctx.fillRect(Math.round(X) - q, Math.round(Y) - q, q * 3, q * 3);
    ctx.fillStyle = `rgba(240,250,170,${a.toFixed(3)})`; ctx.fillRect(Math.round(X), Math.round(Y), q, q);
  }
}
