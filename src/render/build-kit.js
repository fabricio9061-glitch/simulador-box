// Con qué se dibujan las construcciones: un lienzo que guarda, por cada punto, su material y su tono (0 sombra honda, 3 el
// color, 5 brillo). Así la luz se suma por capas (la sombra del alero, el pie húmedo, lo que da al sol) y al final cada punto
// cae en uno de los seis tonos planos de su material: nunca sale un color de más. Los materiales tienen piezas desparejas
// (tejas, tablas, piedras de distinto tamaño) y el detalle se marca donde hace falta, no en toda la pared como una grilla.
import { readPixels } from './read-pixels.js';
import { vnoise } from './noise.js';
import { hueShade, tones } from './pixel-light.js?v=937';
import { outlined } from './sprites.js';

const P = s => s.split(' ').map(h => { const n = parseInt(h, 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; });
export const nz = (x, y, k = 0) => { let n = Math.imul(x * 374761393 + y * 668265263 + k * 69069 | 0, 1274126177); n ^= n >>> 15; return ((n >>> 0) % 1000) / 1000; };
// ---- materiales, de la sombra honda al brillo ----
export const M = {
  straw: P('5c4436 84623a ae8640 d0aa50 e6c86e f6e4a0'), shingle: P('3e2a34 5c3c36 7e533c a06e48 bd8b5a d8ae7a'),
  tile: P('4e2434 742f34 9c4034 c0563c d87650 eca074'), slate: P('2c3148 3f465e 565f78 727c93 929cae b6bfca'),
  moss: P('26403c 35583c 4b743f 679249 88ad58 b2ca78'), tar: P('2a2430 3c333a 524548 6a5a56 857268 a3907e'),
  plaster: P('6e6070 978578 bfab8e ddcba6 ece0c0 f8f1da'), white: P('706a80 9c948f c6bca8 e3dac4 f0ead8 fbf7ea'),
  stone: P('4a4c5c 626573 7f828c 9d9fa4 bbbab6 d6d3c8'), sand: P('5e5564 82766f a59880 c4b796 dbd0b0 eee6cc'),
  beam: P('33242c 47302f 5f4334 7a583e 94704c b08c62'), wood: P('3e2a30 5c4034 7c573a 9c7248 ba9058 d6b27a'),
  log: P('3c2a30 573c34 785238 9a6e46 b98c58 d4ae78'), red: P('401f30 5e2a34 843434 a84638 c4624a dc8a68'),
  iron: P('2a2c3a 3e4150 5a5e6c 7c818c a2a8b0 ccd2d6'), gold: P('5e4030 8c6030 bc8a34 e0b448 f2d470 fcf0b0'),
  glass: P('7a4a30 b0722e dc9c3a f2c45a fae08c fff4c8'), dark: P('1e1826 2a2030 3a2c38 4c3a40 5e4a4a 725c56'),
  soil: P('3a2c30 523c34 6c5038 886844 a08052 b89a68'), leaf: P('1f4639 2f6539 45863d 63a644 8cc455 bddd7a'),
  cloth: P('6e6272 9a8c84 c2b496 dccfae ece2c6 f8f2de'), rope: P('5a463a 7e6448 a68a5c c8ac78 dec698 f0e0bc'),
  brick: P('3c2030 5a2c34 7c3e38 9c5642 b87456 d09a78'), coal: P('18161e 22202a 302e38 444450 60626e 868a94'),
  snow: P('7886ac 98a8c8 b8c6de d6e0ee eaf0f6 ffffff'), cobble: P('5e5660 7a7070 988c80 b2a690 c6bca2 d8d0b8'),
  fire: P('7a2030 b83232 e05a34 f2923c fac85c fff0b0'), bark: P('33242c 50352f 745038 987048 bc9462 d4b080'),
  water: P('24405e 2f5f88 3d86b8 5fa6d0 8cc7e4 d4f0fa'),
  wet: P('261f2c 33282e 443530 54443a 66543f 7a664c'),
};
// Las construcciones de las razas se dibujan cada una en su módulo y guardan lo pintado (keeper). raw: que devuelvan los puntos con su material, sin pintar.
// on: { key, soot }, mientras se dibuja una chamuscada: el mismo dibujo pasa antes por soot (ruins.js).
export const skin = { raw: false, on: null };
export const bare = make => { const was = skin.raw; skin.raw = true; try { return make(); } finally { skin.raw = was; } };
export const keeper = most => { const cache = new Map(); return (k, mk) => { if (skin.raw) return mk(); const S = skin.on, key = S ? `${k}|${S.key}` : k; let c = cache.get(key); if (!c) { if (cache.size > most) cache.clear(); cache.set(key, c = S ? S.soot(bare(mk)) : mk()); } return c; }; };
export const dye = tones;                                                    // tela o pintura del color de la aldea

export class Art {
  constructor(w, h) { this.w = w; this.h = h; this.r = new Array(w * h).fill(null); this.t = new Float32Array(w * h); this.top = new Uint8Array(w * h); this.ox = 0; this.oy = 0; }
  i(x, y) { x += this.ox; y += this.oy; return x < 0 || y < 0 || x >= this.w || y >= this.h ? -1 : y * this.w + x; }
  put(x, y, r, t = 3) { const i = this.i(x, y); if (i >= 0) { this.r[i] = r; this.t[i] = t; this.top[i] = 0; } }
  roof(x, y, r, t) { const i = this.i(x, y); if (i >= 0) { this.r[i] = r; this.t[i] = t; this.top[i] = 1; } }   // da al cielo: ahí se junta la nieve
  sky(x, y, w, h = 1) { for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) { const i = this.i(x + k, y + j); if (i >= 0 && this.r[i]) this.top[i] = 1; } }
  box(x, y, w, h, r, t = 3) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, r, t); }
  add(x, y, w, h, dt) { for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) { const i = this.i(x + k, y + j); if (i >= 0 && this.r[i]) this.t[i] += dt; } }
  has(x, y) { const i = this.i(x, y); return i >= 0 && !!this.r[i]; }
  cut(x, y) { const i = this.i(x, y); if (i >= 0) this.r[i] = null; }
  line(x0, y0, x1, y1, r, t = 3, w = 1, h = 1) { const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let k = 0; k <= n; k++) this.box(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), w, h, r, t); }
  poly(pts, f) {
    const ys = pts.map(p => p[1]), y1 = Math.ceil(Math.max(...ys));
    for (let y = Math.floor(Math.min(...ys)); y < y1; y++) {
      const yc = y + 0.5, xs = [];
      pts.forEach(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= yc) !== (by <= yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax)); });
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) f(x, y);
    }
  }
  // Nieve (0 a 1): se junta en los techos y en lo de arriba de cada cosa, más tupida cerca de la cumbrera.
  done(snow = 0, seed = 1) {
    if (skin.raw) return this;                                             // lo pidieron sin pintar, para romperlo o tiznarlo (ruins.js)
    const { w, h } = this, c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), img = x.createImageData(w, h), px = new Uint32Array(img.data.buffer);
    for (let i = 0; i < w * h; i++) {
      let r = this.r[i], t = this.t[i]; if (!r) continue;
      if (snow && this.top[i]) { const n = vnoise((i % w) / 5, ((i / w) | 0) / 2.6, seed); if (n < snow * 0.98 - 0.12) { r = M.snow; t = 4 + (t - 3) * 0.45; } }
      px[i] = r[Math.max(0, Math.min(5, Math.round(t)))];
    }
    x.putImageData(img, 0, 0); return c;
  }
}

// El borde: el tono oscuro y frío de la parte que toca, más suave hacia la luz. El pie no lleva: la casa sale del suelo.
const shadeOf = new Map();
const shade = (c, k) => { const key = c * 4 + (k > 0.6 ? 1 : 0); let o = shadeOf.get(key); if (o === undefined) { const [r, g, b] = hueShade(c & 255, (c >>> 8) & 255, (c >>> 16) & 255, k, 0.8); shadeOf.set(key, o = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0); } return o; };
const rims = new WeakMap(), PICK = '#f2c94c';
export function framed(src, picked) {
  if (picked) return outlined(src, PICK);
  let c = rims.get(src); if (c) return c;
  const w = src.width, h = src.height, W = w + 2, s = new Uint32Array(readPixels(src.getContext('2d')).data.buffer);
  c = document.createElement('canvas'); c.width = W; c.height = h + 2;
  const x = c.getContext('2d'), img = x.createImageData(W, h + 2), px = new Uint32Array(img.data.buffer), at = (i, j) => (i < 0 || j < 0 || i >= w || j >= h ? 0 : s[j * w + i]);
  for (let j = -1; j <= h; j++) for (let i = -1; i <= w; i++) {
    const v = at(i, j); if (v) { px[(j + 1) * W + i + 1] = v; continue; }
    const d = at(i, j + 1), r = at(i + 1, j), l = at(i - 1, j), q = d || r || l; if (!q) continue;
    if (!d && at(i, j - 1) && j > h - 5) continue;                             // al pie, nada
    px[(j + 1) * W + i + 1] = shade(q, d || r ? 0.66 : 0.5);
  }
  x.putImageData(img, 0, 0); rims.set(src, c); return c;
}
const kept = new Map();
export const made = (key, make) => { let c = kept.get(key); if (!c) kept.set(key, c = make()); return c; };

// ---- superficies: (a, x, y, u, v, k, r) pinta el punto (x, y); u corre a lo largo, v baja, k es la luz de esa parte ----
const cut = (u, bw, row, s) => {                                              // en qué pieza cae u, con anchos desparejos: [cuál, cuánto lleva]
  const o = u + (row & 1 ? bw / 2 : 0) + 64 * bw; let n = Math.floor(o / bw);
  const e = m => m * bw + (nz(m, row, s) - 0.5) * bw * 0.55; if (o < e(n)) n--; else if (o >= e(n + 1)) n++;
  return [n, o - e(n)];
};
// Paja: capas gruesas de manojos, con el borde de abajo desparejo y en sombra, y mechones más claros o más gastados.
export const thatch = (a, x, y, u, v, k, r = M.straw) => {
  const j = v + vnoise(u / 2.3, 3.7, 5) * 2.6 + vnoise(u / 7, 1.2, 8) * 1.6, row = Math.floor(j / 6), f = j - row * 6;
  let t = k + (vnoise(u / 1.8, row * 2.7 + f * 0.1, 21) - 0.5) * 1.5 + (vnoise(u / 7, v / 5, 23) - 0.5) * 1;
  if (f >= 5) t -= 1.7; else if (f >= 4) t -= 0.8; else if (f < 2) t += 0.6;
  a.roof(x, y, r, t);
};
// Tejuelas y pizarras: piezas rectas de ancho desparejo; solo el canto de abajo marca la hilera, y no en todas.
export const shakes = (rh = 4, bw = 5, s = 2) => (a, x, y, u, v, k, r) => {
  const row = Math.floor(v / rh), f = Math.floor(v - row * rh), [n, w] = cut(u, bw, row, s), id = nz(n, row, s + 1);
  let t = k + (id < 0.2 ? -0.8 : id > 0.82 ? 0.8 : 0) + (vnoise(u / 9, v / 6, s + 9) - 0.5) * 0.9;
  if (f === rh - 1) t -= id < 0.25 ? 0.5 : 1.25; else if (f === 0 && k > 2.6 && id > 0.4) t += 0.6;
  if (w < 1 && f < rh - 1) t -= 0.85;
  a.roof(x, y, r, t);
};
// Tejas de barro: medias cañas con la punta redonda.
export const tiles = (a, x, y, u, v, k, r = M.tile) => {
  const row = Math.floor(v / 4), f = Math.floor(v - row * 4), o = Math.floor(u) + (row & 1 ? 2 : 0) + 64, n = o >> 2, q = o & 3, id = nz(n, row, 3);
  let t = k + (id < 0.16 ? -0.8 : id > 0.86 ? 0.8 : 0) + (vnoise(u / 8, v / 6, 13) - 0.5) * 0.9;
  if (f === 3) t -= q === 0 || q === 3 ? 1.6 : 0.7; else if (q === 3) t -= 0.7; else if (q === 1 && f < 2 && k > 2.4) t += 0.7;
  a.roof(x, y, r, t);
};
// Piedra de campo: cantos redondeados de distinto tamaño, sin hileras.
export const rubble = (a, x, y, u, v, k, r = M.stone, s = 7) => {
  let d1 = 99, d2 = 99, cx = 0, cy = 0, id = 0;
  const R = Math.floor(v / 4.2);
  for (let j = R - 1; j <= R + 1; j++) { const o = j & 1 ? 3.1 : 0, C = Math.floor((u + o) / 6.2); for (let i = C - 1; i <= C + 1; i++) {
    const sx = (i + 0.5 + (nz(i + 50, j + 50, s) - 0.5) * 0.6) * 6.2 - o, sy = (j + 0.5 + (nz(i + 50, j + 50, s + 1) - 0.5) * 0.5) * 4.2, d = Math.hypot((u + 0.5 - sx) * 0.72, v + 0.5 - sy);
    if (d < d1) { d2 = d1; d1 = d; cx = u + 0.5 - sx; cy = v + 0.5 - sy; id = nz(i + 50, j + 50, s + 2); } else if (d < d2) d2 = d; } }
  let t = k + (id < 0.28 ? -0.8 : id > 0.75 ? 0.75 : 0);
  if (d2 - d1 < 0.75) t = k - 1.5; else if (cx * 0.5 + cy < -1) t += 0.8; else if (cx * 0.5 + cy > 1.4) t -= 0.6;
  a.put(x, y, r, t);
};
// Sillar: bloques cortados, de largo desparejo. La junta casi no se ve; se marca el bloque que sobresale o está gastado.
export const ashlar = (rh = 5, bw = 8, s = 17) => (a, x, y, u, v, k, r = M.stone) => {
  const row = Math.floor(v / rh), f = Math.floor(v - row * rh), [n, w] = cut(u, bw, row, s), id = nz(n, row, s + 1);
  let t = k + (id < 0.22 ? -0.7 : id > 0.8 ? 0.7 : 0) + (vnoise(u / 11, v / 9, s) - 0.5) * 1.1;
  if (f === rh - 1) t -= id < 0.35 ? 0.35 : 0.95; else if (w < 1) t -= 0.8; else if (f === 0 && id > 0.55) t += 0.6;
  a.put(x, y, r, t);
};
export const plaster = (a, x, y, u, v, k, r = M.plaster) => { const n = vnoise(u / 5, v / 4, 33); a.put(x, y, r, k + (n > 0.68 ? 0.7 : n < 0.27 ? -0.7 : 0)); };
export const planks = (bw = 4, s = 5) => (a, x, y, u, v, k, r = M.wood) => {        // tablas paradas
  const [n, w] = cut(u, bw, 0, s), id = nz(n, 3, s);
  let t = k + (id - 0.5) * 1.3 + (vnoise(u * 1.1, v / 6, s + 4) > 0.7 ? -0.6 : 0);
  if (w < 1) t -= 1.2; else if (w < 2) t += 0.5;
  a.put(x, y, r, t);
};
export const logs = (a, x, y, u, v, k, r = M.log) => {                         // troncos acostados
  const row = Math.floor(v / 4), f = Math.floor(v - row * 4), n = vnoise(u / 4, row * 3.3 + f * 0.6, 44);
  a.put(x, y, r, k + [0.9, 0.3, -0.4, -1.6][f] + (n > 0.68 ? 0.6 : n < 0.3 ? -0.6 : 0));
};

// ---- volúmenes ----
// Pared de frente y costado que se va hacia atrás y arriba. face(a, x, y, u, v, k, costado).
export function walls(a, { fx0, fx1, top, base, dx, dy, k = 3.4 }, face) {
  const foot = (y, b) => (b - y <= 1 ? -1 : b - y <= 3 ? -0.45 : 0);
  for (let x = fx1; x < fx1 + dx; x++) { const o = Math.round((x - fx1 + 0.5) * dy / dx); for (let y = top + o; y < base + o; y++) face(a, x, y, (x - fx1) * 1.15, y - o - top, k - 1.5 - (x - fx1) / dx * 0.4 + foot(y, base + o), true); }
  for (let y = top; y < base; y++) for (let x = fx0; x < fx1; x++) face(a, x, y, x - fx0, y - top, k - (x - fx0) / (fx1 - fx0) * 0.5 + foot(y, base), false);
}
// Techo a dos aguas con el alero al frente: el faldón (algo vencido en el medio), su grueso a la derecha y la cumbrera.
export function gable(a, g, tex, r, { edge = r, sag = 1, rag = 0, thick = 2, k = 3.3, ridge = true } = {}) {
  const { fx0, fx1, top, dx, dy, H, ov = 3, eave = 1 } = g, ry = Math.round(top + dy / 2 - H), ey = top + eave, L = fx1 - fx0 + 2 * ov, sh = dx / 2;
  for (let j = 1; j <= 3; j++) for (let x = fx0; x < fx1; x++) { const i = a.i(x, ey + j - 1); if (i >= 0 && a.r[i]) a.t[i] -= j < 3 ? 1.5 : 0.7; }   // la sombra del alero
  const bx = fx1 + dx + 1, by = top + dy, X1 = fx1 + sh + ov;                  // el otro faldón, de canto: solo su grueso
  for (let q = 0; q <= 40; q++) { const f = q / 40, x = Math.round(X1 + (bx - X1) * f), y = ry + (by - ry) * f; for (let j = 0; j < thick + 1; j++) a.put(x - 1, Math.round(y) + j, edge, j ? 0.8 : 2); }
  for (let y = ry; y <= ey + 2; y++) for (let i = 0; i < L; i++) {
    const v0 = (y - ry) / (ey - ry), x = Math.round(fx0 - ov + sh * (1 - Math.min(1, v0)) + i), s = Math.round(Math.sin(i / L * Math.PI) * sag), v = y - ry - s;
    const end = ey - ry + (rag ? Math.round(vnoise(i / 1.8, 9, 61) * rag + vnoise(i / 6, 4, 62) * rag - rag * 0.7) : 0) - (rag && (i < 2 || i > L - 3) ? 1 : 0);
    if (v < 0 || v >= end || (rag && v < 1 && (i === 0 || i === L - 1))) continue;
    const f = v / (ey - ry);
    tex(a, x, y, i, v, k + 0.45 - f * 0.9 + (0.5 - i / L) * 0.7 - (v >= end - 1 ? 0.9 : 0), r);
  }
  for (let q = 0; q <= 40; q++) { const f = q / 40, x = Math.round(X1 + (fx1 + ov - X1) * f), y = Math.round(ry + (ey - 1 - ry) * f); a.put(x - 1, y, edge, 1.6); a.put(x - 2, y, edge, 4); }   // el canto que da a la derecha
  if (ridge) for (let i = 0; i < L; i++) { const s = Math.round(Math.sin(i / L * Math.PI) * sag), x = Math.round(fx0 - ov + sh + i), t = (nz(i >> 2, 3, 71) - 0.5) * 0.9; a.roof(x, ry + s - 1, edge, 4.4 + t - i / L * 0.6); a.roof(x, ry + s, edge, (i % 5 === 4 ? 2 : 3) + t - i / L * 0.5); }
  return { ry, ey };
}
// El triángulo de la pared del costado, debajo del techo.
export function gableEnd(a, g, face, k = 1.9) { const ry = g.top + g.dy / 2 - g.H; a.poly([[g.fx1, g.top + 1], [g.fx1 + g.dx / 2, ry + 1], [g.fx1 + g.dx, g.top + g.dy + 1]], (x, y) => { face(a, x, y, x - g.fx1, y - ry, k - (x - g.fx1) / g.dx * 0.4 - (y < ry + 5 ? 0.6 : 0), true); }); }
// Pared redonda: luz a la izquierda del centro, sombra a la derecha.
export const roundLight = u => (u < -0.8 ? 2.7 : u < -0.5 ? 3.5 : u < -0.05 ? 4 : u < 0.35 ? 3.1 : u < 0.72 ? 2.1 : 1.4);
export function tower(a, cx, top, base, rt, rb, e, tex, r) {
  for (let y = Math.floor(top); y <= base + e; y++) {
    const f = Math.min(1, Math.max(0, (y - top) / (base - top))), R = rt + (rb - rt) * f;
    for (let x = Math.floor(cx - R); x <= Math.ceil(cx + R); x++) {
      const u = (x + 0.5 - cx) / R; if (Math.abs(u) >= 1) continue;
      const c = Math.sqrt(1 - u * u) * e; if (y + 0.5 < top + c || y + 0.5 > base + c) continue;
      const v = y - top - c; tex(a, x, y, Math.asin(u) * R, v, roundLight(u) - 0.3 + (base + c - y < 2 ? -0.8 : 0) - (v < 3 ? 1 : 0), r);
    }
  }
}
// Techo en punta (p < 1: abovedado). El alero termina en festón.
export function cone(a, cx, tip, base, R, e, tex, r, p = 1) {
  for (let y = tip; y <= base + e; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
    let f = (y + 0.5 - tip) / (base - tip), u = 0;
    for (let q = 0; q < 3; q++) { const w = Math.max(0.5, R * Math.pow(Math.min(1, Math.max(0.01, f)), p)); u = (x + 0.5 - cx) / w; if (Math.abs(u) >= 1) break; f = (y + 0.5 - tip) / (base - tip + Math.sqrt(1 - u * u) * e); }
    if (Math.abs(u) >= 1 || f > 1) continue;
    tex(a, x, y, Math.asin(u) * R * 0.9 + 40, f * (base - tip + 2), roundLight(u) - 0.1 - (f > 0.93 ? 0.8 : 0), r);
  }
}

// ---- piezas ----
export function door(a, x, top, base, w, r = M.beam, { arch = false, step = true, k = 3.4 } = {}) {
  a.box(x - 1, top - 1, w + 2, base - top + 1, M.beam, 1); a.box(x - 1, top - 1, 1, base - top + 1, M.beam, 3); a.box(x - 1, top - 1, w + 2, 1, M.beam, 3.4);
  for (let i = 0; i < w; i++) for (let y = top; y < base; y++) { const n = Math.floor(i / 2.7); a.put(x + i, y, r, k + (nz(n, 1, 9) - 0.5) * 1.2 + (Math.floor((i + 1) / 2.7) > n ? -1.2 : 0) - (y < top + 2 ? 1 : 0) - (base - y < 3 ? 0.6 : 0)); }
  if (arch) { a.put(x, top, M.beam, 1); a.put(x + w - 1, top, M.beam, 1); }
  for (const y of [top + 3, base - 4]) { a.box(x, y, w >> 1, 1, M.iron, 1.4); a.put(x, y, M.iron, 3); }
  a.put(x + w - 2, (top + base) >> 1, M.gold, 4); a.put(x + w - 2, ((top + base) >> 1) + 1, M.gold, 2);
  if (step) { a.box(x - 2, base, w + 4, 1, M.stone, 4.4); a.box(x - 2, base + 1, w + 4, 1, M.stone, 2.4); a.put(x - 2, base, M.stone, 3); }
}
export function win(a, x, y, w, h, { shut = null, box = null } = {}) {
  a.box(x - 1, y - 1, w + 2, h + 2, M.beam, 1.4); a.box(x - 1, y - 1, w + 2, 1, M.beam, 2.6);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a.put(x + i, y + j, M.glass, i + j < 2 ? 5 : i + j < (w + h) * 0.45 ? 4 : i + j < (w + h) * 0.8 ? 3 : 2);
  if (w > 4) a.box(x + (w >> 1), y, 1, h, M.beam, 2); if (h > 4) a.box(x, y + (h >> 1), w, 1, M.beam, 2);
  if (shut) for (const s of [x - 4, x + w + 1]) for (let j = -1; j <= h; j++) for (let i = 0; i < 3; i++) a.put(s + i, y + j, shut, (i === 0 ? 4 : i === 2 ? 2.2 : 3) - (j % 2 ? 0 : 0.5));
  a.box(x - 1, y + h, w + 2, 1, M.wood, 4.2); a.add(x - 1, y + h + 1, w + 2, 1, -1.1);
  if (box) flowers(a, x - 1, y + h, w + 2, box);
}
export function flowers(a, x, y, w, cols) {                                    // cantero de ventana, con las plantas desbordando
  a.box(x, y + 1, w, 2, M.wood, 2.6); a.box(x, y + 1, w, 1, M.wood, 3.6);
  for (let i = 0; i < w; i++) { a.put(x + i, y, M.leaf, 2 + nz(i, x, 81) * 2.4); if (nz(i, x, 82) < 0.4) a.put(x + i, y + 1, M.leaf, 2.4); if (i % 2 === 0) a.put(x + i, y - (nz(i, x, 83) < 0.4 ? 1 : 0), cols[(i >> 1) % cols.length], 4); }
}
export function sideWin(a, g, at, y, w = 5, h = 5) {                           // ventana del costado, sesgada como la pared
  for (let k = 0; k < w; k++) {
    const x = g.fx1 + at + k, y0 = Math.round(y + g.dy * (at + k + 0.5) / g.dx);
    a.box(x, y0 - 1, 1, h + 2, M.beam, k ? 1 : 0.6); if (k && k < w - 1) for (let j = 0; j < h; j++) a.put(x, y0 + j, M.glass, w > 4 && k === (w >> 1) ? 0.6 : j < 2 ? 3 : 2);
    a.put(x, y0 + h, M.wood, 2.4);
  }
}
export function footing(a, g, h = 2, r = M.stone) {                             // cimiento de piedras sueltas, que asoman desparejas
  let x = g.fx0 - 1, n = 0;
  while (x < g.fx1 + g.dx) {
    const w = 3 + Math.floor(nz(n, 2, 91) * 3), t = 2.8 + nz(n, 3, 92) * 1.4, up = nz(n, 4, 93) < 0.4 ? 1 : 0;
    for (let i = 0; i < w && x + i < g.fx1 + g.dx; i++) { const X = x + i, side = X >= g.fx1, o = side ? Math.round((X - g.fx1 + 0.5) * g.dy / g.dx) : 0; for (let j = -up; j < h; j++) a.put(X, g.base + o + j, r, t - (side ? 1.4 : 0) + (j === -up ? 0.7 : j === h - 1 ? -0.9 : 0) - (i === w - 1 ? 0.9 : 0)); }
    x += w; n++;
  }
}
export function chimney(a, cx, cy, w, h, r = M.stone, glow = false) {
  const x0 = cx - (w >> 1);
  for (let y = cy; y < cy + h; y++) for (let i = 0; i < w; i++) { const row = (y - cy) >> 1, j = (i + (row & 1 ? 1 : 0)) % 3 === 0; a.put(x0 + i, y, r, 3.8 - i / (w - 1) * 2.2 + (nz(i >> 1, row, 95) - 0.5) * 1.3 - (j ? 0.3 : 0) - (y < cy + 2 ? 0.8 : 0)); }
  a.box(x0 - 1, cy - 1, w + 2, 2, r, 3.6); a.box(x0 - 1, cy, w + 2, 1, r, 2); a.box(x0 - 1, cy - 1, 2, 1, r, 4.6); a.sky(x0 - 1, cy - 1, w + 2);
  a.box(x0 + 1, cy - 1, w - 2, 1, glow ? M.fire : M.dark, glow ? 2 : 0);
  for (let i = 0; i < 4; i++) a.add(x0 + w + (i >> 1), cy + h - 6 + i, 2, 3, -0.8);   // su sombra sobre el techo
}
export function crate(a, x, y, w, h, d = 4, r = M.wood) {
  const e = -Math.round(d / 2);
  a.poly([[x + w, y], [x + w + d, y + e], [x + w + d, y + h + e], [x + w, y + h]], (X, Y) => a.put(X, Y, r, 1.6));
  a.poly([[x, y], [x + d, y + e], [x + w + d, y + e], [x + w, y]], (X, Y) => a.roof(X, Y, r, 4.4));
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a.put(x + i, y + j, r, (i === 0 || j === 0 ? 4.6 : i === w - 1 || j === h - 1 ? 1.6 : (j - 1) % 3 === 2 ? 1.4 : 2.8));
  a.line(x + 1, y + h - 2, x + w - 2, y + 1, r, 4.4);
}
export function barrel(a, x, y, w, h, water = false) {
  for (let i = 0; i < w; i++) { const u = (i + 0.5) / w * 2 - 1, belly = Math.abs(u) > 0.8; for (let j = belly ? 2 : 1; j < h - (belly ? 1 : 0); j++) a.put(x + i, y + j, j === 2 || j === h - 3 ? M.iron : M.wood, roundLight(u) - (j === 2 || j === h - 3 ? 1 : 0.2) - (i % 2 && j !== 2 ? 0.4 : 0)); }
  a.box(x + 1, y, w - 2, 2, M.wood, 4.2); a.box(x + 1, y + 1, w - 2, 1, M.wood, 3); a.box(x + 2, y, w - 4, 1, water ? M.slate : M.dark, water ? 3 : 1); if (!water) a.sky(x + 1, y, w - 2);
}
export function sack(a, x, y, r = M.cloth) {                                    // bolsa de 8x9, llena y atada
  for (let j = 3; j < 9; j++) { const hw = [2, 3, 3.6, 4, 4, 3.4][j - 3]; for (let i = 0; i < 8; i++) { const u = (i + 0.5 - 4) / hw; if (Math.abs(u) > 1) continue; a.put(x + i, y + j, r, 3.6 - u * 1.1 - (j - 5) * 0.35 + (nz(i, j, x) < 0.15 ? -0.6 : 0)); } }
  a.box(x + 3, y + 2, 2, 1, M.rope, 1.6); a.box(x + 2, y + 1, 4, 1, r, 3.4); a.put(x + 1, y, r, 4); a.put(x + 4, y, r, 4); a.put(x + 6, y, r, 2.6); a.box(x + 5, y + 4, 1, 3, r, 1.8);
}
export function boulder(a, x, y, w = 5, h = 3, k = 0, warm = 0, r = M.stone) {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = (i + 0.5) / w * 2 - 1, v = (j + 0.5) / h * 2 - 1; if (u * u + v * v > 1.25) continue;
    a.put(x + i, y + j, warm && v < 0.4 && Math.abs(u) < 0.7 ? M.brick : r, 3 - u * 0.8 - v * 1.3 + (nz(k, 5, 70) - 0.5) + (warm ? 1 : 0));
  }
}
export function timber(a, x, y, n, k = 3) {                                     // tronco acostado, con la punta cortada a la derecha
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) a.put(x + i, y + j, M.bark, k + [1, 0.2, -0.7, -1.7][j] + (vnoise(i / 3, j + x, 12) > 0.66 ? 0.6 : 0));
  a.box(x + n - 2, y, 2, 4, M.rope, 3.4); a.box(x + n - 1, y + 1, 1, 2, M.rope, 2); a.box(x + n - 2, y + 3, 2, 1, M.rope, 1.6);
}
// Llamas de 4 cuadros: lenguas que ondulan, claras en el centro.
function tongue(a, cx, by, w, h, f, k, seed) {
  for (let j = 0; j < h; j++) {
    const t = j / h, half = w / 2 * (t < 0.22 ? 0.75 + t * 1.1 : Math.pow((1 - t) / 0.78, 1.25)), wob = Math.sin(t * 5.5 + f * 1.57 + seed) * t * 1.7;
    for (let x = Math.round(cx - half + wob); x < Math.round(cx + half + wob); x++) { const e = Math.abs(x + 0.5 - cx - wob) / Math.max(0.5, half); a.put(x, by - j, M.fire, k + (e > 0.7 ? -0.7 : e < 0.35 ? 0.7 : 0) - t * 0.5); }
  }
}
export function blaze(a, cx, by, W, H, f) {
  const g = [0, 2, 1, 3][f];
  tongue(a, cx - W * 0.3, by, W * 0.5, H * 0.55 + g, f, 1.6, 2); tongue(a, cx + W * 0.3, by, W * 0.5, H * 0.5 + 3 - g, f, 1.6, 4);
  tongue(a, cx, by, W, H + g, f, 2, 0); tongue(a, cx, by, W * 0.62, H * 0.7 + g, f, 3.4, 1); tongue(a, cx, by, W * 0.34, H * 0.4 + g, f, 4.8, 3);
  const [sx, sy] = [[-3, 1.05], [2, 1.12], [0, 1.2], [4, 0.95]][f]; a.put(Math.round(cx + sx), Math.round(by - H * sy - g), M.fire, 4);
}
export const ring = (cx, cy, rx, ry, n, w) => Array.from({ length: n }, (_, k) => { const q = k / n * Math.PI * 2 + 0.2; return [Math.round(cx + Math.cos(q) * rx - w / 2), Math.round(cy + Math.sin(q) * ry - 1.5), Math.sin(q), k]; });
