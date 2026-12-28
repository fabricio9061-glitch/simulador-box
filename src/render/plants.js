// Árboles y matas, a la escala de los demás sprites (16 píxeles por casilla), en todas sus etapas.
// La copa no es una mancha con ruido: son bochas de follaje armadas con cientos de penachos de hojas. Cada penacho tiene su
// lomo con luz y su base en sombra, y se dibujan de arriba hacia abajo, así cada uno asoma sobre el de atrás como en un árbol
// de verdad. La luz viene de arriba a la izquierda; donde una bocha tapa a otra queda sombra. Colores: seis tonos por follaje,
// fríos en la sombra y tibios en la luz, cortados limpios (sin tramado). El borde sale del color de cada parte.
// · Cada tipo de árbol tiene su forma y sus colores, que cambian con el bioma: verde en casi todos, en flor los cerezos del
//   cerezal, y en la tierra nevada las ramas peladas o la hoja de pino con nieve apoyada.
// · Etapas: brote, arbolito, árbol, tocón (con la corteza de su especie), quemándose, tronco quemado en pie y caído.
// treeFrame y compañía dan el cuadro ya con su borde (dos píxeles más de ancho y de alto); con pick, el borde amarillo.
import { alike, readPixels } from './read-pixels.js';
import { cv, nz } from './hd.js';
import { vnoise } from './noise.js';
import { hueShade } from './pixel-light.js?v=585';
import { outlined } from './sprites.js';
import { HIVE_AT } from '../world/insects.js';
import { termiteHoles } from '../world/termite-tower.js';

const PICK = '#f2c94c';
const P = s => s.split(' ').map(h => { const n = parseInt(h, 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; });   // 'rrggbb' a píxel de 32 bits
// ---- colores: de la sombra más honda al brillo ----
const LEAF = {
  green0: P('1f4639 2f6539 45863d 63a644 8cc455 bddd7a'), green1: P('1d3f38 28583a 377839 50963f 76b54b a9d267'),
  maple0: P('284638 3c623a 567f3e 769d47 9dba59 cbd984'), maple1: P('203c3e 2c5343 3f6e46 598b4b 7da85a adc878'),
  gold0: P('3b4e30 566c34 778c3c 9bab48 bfc75e dfe18c'), gold1: P('3a4230 535b30 727a38 949846 b8b65e d9d388'),
  birch0: P('33603f 4a8344 6ca84b 95c75a bfe074 e6f5a4'), birch1: P('2a5343 3b7146 559449 7ab352 a5cf66 d3ea90'),
  orange: P('5a2b34 85402e b25d2c d6822f eea844 fad076'), rust: P('4c2a30 6e3d2c 965a30 b87c3a d6a14e ecc87c'),
  red: P('4a2036 74293a a43a36 cb553a e67f4b f6b076'), yellow: P('5e4a30 8c6a2e bc932f e0bc3e f4da66 fdf2a4'),
  turning: P('34482f 526330 7c8234 a89c3c cdb64c ead67a'),
  pine: P('142e34 1b433c 265a42 36734a 53905a 82b276'), acacia: P('32442f 495c32 667a38 879843 abb557 d0d27f'),
  dry: P('3e4432 575a34 777640 979250 b5ae68 d3cc90'), palm: P('1d4839 2b663c 40873f 62a848 90c75a c6e486'),
  apple0: P('2a4a3a 3d6c3c 5a8f42 7cb04c a3cc62 cfe58e'), apple1: P('1f4238 2c5e3a 417e3e 5e9c46 86b952 b4d472'), blossom: P('7a4668 a8628a d088a8 eaacc2 f8cfdc fff0f2'),
  citrus: P('123a34 1c5238 2a6e3c 3f8c42 62ab4a 96cc62'), olive: P('34483e 4c6350 6a8064 8a9e7a acba94 d2dab8'), banana: P('1b4038 28603c 3a7f3e 5a9f45 86c058 b6da7c'),
  mesquite0: P('3a4a34 566a3c 78904a 9cb25a c0ce74 dfe59c'), mesquite1: P('34423a 4c5c3c 6a7c46 8c9c56 b0ba6e d4d696'), date: P('24443e 3a6248 5a8452 82a662 b0c67e dbe2a6'),
  sickly: P('4c4a36 6e6a3e 94894a b5a656 d0c274 e8dea0'), forked: P('26332e 3a4a36 58683e 7b8447 a29f58 c8bf7c'),
  mahogany: P('12352f 1a4d39 266a3e 3b8a44 66ae4e a6d266'), ceiba: P('1f4632 336a38 55913e 80b346 acd158 d9ea86'), fern: P('1b4432 2b693a 448f40 6bb448 9bd25c d2ec8c'), baobab: P('33502f 4a7036 6c9340 92b24e bccd66 e0e494'),
  scorch: P('33222a 54302a 7e4628 a8642c cc8a3e e8b45e'), char: P('1a1519 28201f 392d2a 4d3f3a 65554e 80706a'),
};
const BARK = {
  oak: P('33242c 50352f 745038 987048 bc9462'), birch: P('6a6474 969096 c4beb8 e6e2d8 fbf9f2'), pine: P('32232c 54362f 7c4e38 a06c4a c08e66'),
  olive: P('3a3432 584c46 7a6c5e 9c8d78 beb096'), banana: P('3c3430 5a4c36 7a6a42 9c8c54 bcae70'), cherry: P('3a2228 5a3436 7e4a46 a0685a c08c76'),
  acacia: P('382a2e 57423a 7a6048 9c805e bea27c'), mesquite: P('2c2428 463634 62483c 80624c a28466'), date: P('46303a 6a4a40 90684c b48c60 d6b482'), palm: P('4a3432 6c4e3c 927050 b6946a d4b88c'),
  mahogany: P('30222a 4e302e 704638 8e6048 ae8060'), ceiba: P('4a4648 6c6862 8e8a7c b0ab98 d0cbb4'), fern: P('241c22 3a2a28 543c32 70543e 8c7050'), baobab: P('4c3a40 6e5854 94786c b49a86 d2bca2'), twig: P('3c303c 594650 79636a 9a8486 b9a6a2'), char: P('1a1417 271f1f 382d2a 4e413c 6b5d56'),
};
const SNOW = P('8e9ec2 b0bfdd cfdaed e6edf7 f6f9fd'), INKY = P('2e2a32')[0];
const barkOf = (shape, leaves) => BARK[leaves === 'char' ? 'char' : shape] ?? BARK.oak;

// Qué follaje muestra un árbol. look sale del bioma (lookOf, en world/frost.js): 0 en el cerezal, 3 en la nieve, 1 en los demás. h: número fijo del árbol, para que no cambien todos igual.
const FRUIT_LEAF = {                                                        // los frutales: en el cerezal (los que florecen, en flor), en los demás biomas y en la nieve
  apple: ['apple0', 'apple1', 'bare'], cherry: ['blossom', 'maple1', 'bare'], walnut: ['gold0', 'gold1', 'bare'],
  orange: ['citrus', 'citrus', 'citrus*'], olive: ['olive', 'olive', 'olive*'], banana: ['banana', 'banana', 'banana*'], mesquite: ['mesquite0', 'mesquite1', 'mesquite1'], date: ['date', 'date', 'date'], saguaro: ['saguaro+', 'saguaro', 'saguaro'],
  ceiba: ['ceiba', 'ceiba', 'ceiba'], mahogany: ['mahogany', 'mahogany', 'mahogany'], fern: ['fern', 'fern', 'fern'], baobab: ['baobab', 'baobab', 'bare'],   // la selva, verde todo el año
};
export function foliage(leaves, look, h) {
  if (leaves === 'dead') return h < 0.3 ? look === 3 ? 'bare' : 'snag' : h < 0.78 ? 'rust' : 'red';   // seco de pie
  if (leaves === 'withered') return h < 0.6 ? 'rust' : 'scorch';       // pino y acacia: no tienen dibujo pelado, se les seca la hoja encima
  if (leaves === 'sickly') return look === 3 ? 'bare' : 'sickly';   // los que crecen después en la tierra radiactiva
  if (leaves === 'forked') return look === 3 ? 'forked*' : 'forked';
  if (FRUIT_LEAF[leaves]) return FRUIT_LEAF[leaves][look === 3 ? 2 : look];
  const kind = leaves === 'autumn' ? 'maple' : leaves;                 // el de tonos rojizos
  if (kind === 'pine') return look === 3 ? 'pine*' : 'pine';           // el asterisco: con nieve encima
  if (kind === 'palm') return look === 3 ? 'palm*' : 'palm';
  if (kind === 'acacia') return look === 3 ? 'dry*' : 'acacia';
  if (look === 3) return 'bare';
  return kind + (look === 1 ? 1 : 0);
}

// ---- lienzo de píxeles ----
function pic(w, h) {
  const px = new Uint32Array(w * h);
  return {
    w, h, px,
    put(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = c; },
    at: (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? px[y * w + x] : 0),
    done() { const c = cv(w, h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0); return c; },
  };
}
const seeded = n => { let t = n >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; };
const seedOf = (s, v) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7) + v * 977;
const shadeMemo = new Map();
const shade = (c, k) => { const key = c * 4 + (k > 0.55 ? 1 : 0); let o = shadeMemo.get(key); if (o === undefined) { const [r, g, b] = hueShade(c & 255, (c >>> 8) & 255, (c >>> 16) & 255, k, 0.7); shadeMemo.set(key, o = (0xff000000 | (b << 16) | (g << 8) | r) >>> 0); } return o; };
// Borde suave: hacia la luz apenas más oscuro que la hoja, hacia abajo y la derecha en sombra. Lo translúcido (ceniza) no lleva.
function rimmed(p) {
  const o = pic(p.w + 2, p.h + 2), solid = (x, y) => { const c = y < (p.fine ?? 0) || y > (p.sink ?? 99) ? 0 : p.at(x, y); return c >>> 24 > 200 ? c : 0; };   // p.fine: hasta esa fila son ramitas finas, que con borde se empastan. p.sink: desde esa fila ya es suelo, y el suelo no lleva borde
  for (let y = -1; y <= p.h; y++) for (let x = -1; x <= p.w; x++) {
    const c = p.at(x, y); if (c >>> 24 > 200 || y > (p.sink ?? 99)) { o.put(x + 1, y + 1, c); continue; }
    const d = solid(x, y + 1), r = solid(x + 1, y), q = d || r || solid(x, y - 1) || solid(x - 1, y);
    o.put(x + 1, y + 1, q ? shade(q, d || r ? 0.62 : 0.48) : c);
  }
  return o.done();
}
const memo = new Map(), kept = (key, make) => { let c = memo.get(key); if (!c) memo.set(key, c = make()); return c; };
// Los puntos con que se hizo un dibujo (sin el borde de un punto): para no leerlos del lienzo, que algunos navegadores ensucian (in-trees.js).
const pixels = new WeakMap();
export const pixelsOf = img => pixels.get(img);
export const barkTones = (shape, leaves) => barkOf(shape, leaves);
const frame = (key, pick, make) => { const o = kept(key, () => { const p = make(), img = rimmed(p); pixels.set(img, p); return { raw: p.done(), img }; }); return pick ? outlined(o.raw, PICK) : o.img; };

// ---- follaje ----
// Penachos: [dx, dy, cuánto más claro o más oscuro que su base]. Redondo (roble), en punta (arce), colgante (abedul), chato (acacia).
const TUFT = {
  round: ['.11..', '1100.', '1000-', '.00--', '..--.'], point: ['..1..', '.110.', '1100-', '.00--', '..-..'],
  hang: ['.1..', '110.', '100-', '.0--', '.0-.', '..-.'], flat: ['.111..', '11000-', '.00---'], small: ['.1.', '10-', '.-.'],
};
const stamps = {};
for (const [k, rows] of Object.entries(TUFT)) { const a = stamps[k] = [], w = rows[0].length >> 1, h = rows.length >> 1; rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') a.push([x - w, y - h, ch === '1' ? 1 : ch === '-' ? -1 : 0]); })); }
// lobes: [cx, cy, rx, ry] de atrás hacia adelante. gap: separación entre penachos. top y bottom: alto de toda la copa.
function crown(p, lobes, pal, rnd, { tuft = 'round', gap = 2.7, top = 2, bottom = 34, snow = 0 } = {}) {
  const { w, h } = p, tone = new Float32Array(w * h).fill(-9), cap = new Uint8Array(w * h);
  for (const [cx, cy, rx, ry] of lobes) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {           // la bocha de adelante le hace sombra a lo que tiene detrás
      if (tone[y * w + x] < -8) continue;
      const d = Math.hypot((x - cx - 1) / (rx + 2.2), (y - cy - 0.6) / (ry + 2.2)); if (d < 1.12) tone[y * w + x] -= d < 1 ? 1.5 : 0.8;
    }
    const pts = [];
    for (let y = cy - ry + 1; y <= cy + ry - 0.5; y += gap * 0.82) for (let x = cx - rx + 1; x <= cx + rx - 0.5; x += gap) {
      const X = x + (rnd() - 0.5) * gap * 0.9 + (Math.round((y - cy) / gap) & 1) * gap / 2, Y = y + (rnd() - 0.5) * gap * 0.7;
      const nx = (X - cx) / rx, ny = (Y - cy) / ry, rr = nx * nx + ny * ny; if (rr > 0.92) continue;
      const nz2 = Math.sqrt(1 - rr), g = (Y - top) / (bottom - top);
      pts.push([X, Y, 2.12 + (-nx * 0.62 - ny * 0.9) * 1.75 + (nz2 - 0.6) * 0.5 - (g - 0.42) * 2.1 + (rnd() - 0.5) * 0.9, ny]);
    }
    pts.sort((a, b) => a[1] - b[1]);
    for (const [X, Y, v, ny] of pts) for (const [dx, dy, k] of stamps[tuft]) {
      const x = Math.round(X) + dx, y = Math.round(Y) + dy; if (x < 0 || y < 0 || x >= w || y >= h) continue;
      tone[y * w + x] = v + k * (k > 0 ? 1.05 : 0.95); cap[y * w + x] = k > 0 && v > 2.2 && ny < 0.25 ? 1 : 0;
    }
  }
  for (let i = 0; i < w * h; i++) if (tone[i] > -8) {
    const t = Math.max(0, Math.min(5, Math.round(tone[i])));
    p.px[i] = snow && cap[i] && nz(i % w >> 1, i / w >> 1, 77) < snow ? SNOW[t > 3 ? 4 : t > 2 ? 3 : 2] : pal[t];
  }
}

// ---- madera ----
// Tronco de y0 a y1 que se ensancha en raíces que se meten en el suelo. style: 'groove' surcos, 'birch' marcas, 'scale' placas.
function trunk(p, rnd, cx, y0, y1, w0, w1, pal, style = 'groove', bend = () => 0) {
  const k = Math.floor(rnd() * 99);
  for (let y = y0; y <= y1; y++) {
    const f = (y - y0) / Math.max(1, y1 - y0), w = w0 + (w1 - w0) * f * f, mid = cx + bend(y);
    for (let x = Math.round(mid - w / 2); x < Math.round(mid + w / 2); x++) {
      const u = (x + 0.5 - (mid - w / 2)) / w; let v = 3.7 - u * 3.1;
      if (style === 'groove' && nz(x, 1, k) < 0.42 && nz(x, y >> 2, k + 1) < 0.72) v -= 1.2;
      if (style === 'scale' && (nz(x >> 1, (y + (x >> 1)) / 3 | 0, k) < 0.36)) v -= 1.1;
      if (y < y0 + 5) v -= 1.5 - (y - y0) * 0.25;                       // sombra de la copa
      let c = pal[Math.max(0, Math.min(4, Math.round(v)))];
      if (style === 'birch' && y > y0 + 2 && nz(x >> 1, y, k) < 0.2) c = INKY;
      p.put(x, y, c);
    }
  }
  const l = Math.round(cx - w1 / 2), r = Math.round(cx + w1 / 2) - 1;       // raíces: bajan en diagonal y se meten en la tierra, cada una a su altura
  p.put(l - 1, y1, pal[2]); p.put(l - 1, y1 - 1, pal[3]); p.put(r + 1, y1, pal[0]);
  if (w1 > 4) { p.put(l - 2, y1 + (k & 1), pal[2]); p.put(l + 1, y1 + 1, pal[2]); p.put(l + 2, y1 + 1, pal[1]); p.put(r, y1 + 1, pal[0]); if (k & 2) p.put(r + 2, y1 + 1, pal[0]); }
}
// Rama que se afina y se divide; devuelve las puntas. n: cuántas veces más se divide.
function bough(p, rnd, x, y, ang, len, w, n, pal, spread = 0.55, up = 0.05) {
  const steps = Math.ceil(len * 1.3), turn = (rnd() - 0.5) * 0.08;
  for (let s = 0; s < steps; s++) {
    x += Math.cos(ang) * len / steps; y += Math.sin(ang) * len / steps; ang += turn + (-Math.PI / 2 - ang) * up * 0.3;
    const W = Math.max(1, Math.round(w * (1 - s / steps * 0.35))), flat = Math.abs(Math.cos(ang)) > 0.75;
    for (let q = 0; q < W; q++) p.put(Math.round(x) + (flat ? 0 : q), Math.round(y) + (flat ? q : 0), pal[W === 1 ? 2 : q === 0 ? 3 : q === W - 1 ? 1 : 2]);
  }
  if (n <= 0) return;
  const m = rnd() < 0.45 ? 3 : 2;
  for (let q = 0; q < m; q++) bough(p, rnd, x, y, ang + (m === 3 ? q - 1 : q ? 1 : -1) * spread * (0.7 + rnd() * 0.6), len * (0.62 + rnd() * 0.22), w * 0.62, n - 1, pal, spread, up);
}
// Nieve apoyada sobre lo que no es vertical.
function settleSnow(p, keep = 0.8, from = 0) {
  const add = [];
  for (let y = from + 1; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.at(x, y) && !p.at(x, y - 1) && (p.at(x - 1, y) || p.at(x + 1, y)) && nz(x >> 1, y >> 1, 5) < keep) add.push([x, y - 1, p.at(x + 1, y) ? 4 : 2]);
  for (const [x, y, t] of add) p.put(x, y, SNOW[t]);
}
// Panal silvestre colgado de una rama (ax, ay = de dónde cuelga): capas de cera, luz a la izquierda y la boca abajo.
const WAX = P('7a4e1c a06a24 c48a2c e0a840 f4cc70 fbe4a0'), MOUTH = P('5a3412 3a220e b07626');
function hiveOn(p, ax, ay) {
  p.put(ax, ay, WAX[0]); p.put(ax, ay + 1, WAX[0]);
  for (let k = 0; k < 10; k++) for (let i = -5; i <= 5; i++) {
    const ny = (k - 4.6) / 5, wid = 4.6 * Math.sqrt(Math.max(0, 1 - ny * ny * 0.85)) * (k < 2 ? 0.55 + k * 0.22 : 1), nx = i / Math.max(0.5, wid);
    if (Math.abs(i) > wid) continue;
    const nzz = Math.sqrt(Math.max(0, 1 - Math.min(1, nx * nx * 0.8 + ny * ny * 0.6))), band = Math.round(k + nx * nx * 1.2) % 2;
    p.put(ax + i, ay + 1 + k, WAX[Math.max(0, Math.min(5, Math.round(2.4 - nx * 1.3 - ny * 0.7 + nzz * 0.9 - band * 0.8)))]);
  }
  for (let q = 0; q < 3; q++) for (let i = -1; i <= 1; i++) p.put(ax + i, ay + 7 + q, MOUTH[q]);
}

// ---- árboles enteros (48 de alto, el pie en la fila 46) ----
export const VARIANTS = 5;
const OAK = [
  [[16, 24, 9, 7], [7, 22, 6, 6], [25, 22, 6, 6], [21, 15, 8, 7], [10, 14, 7, 7], [16, 8, 7, 6]],
  [[17, 25, 9, 6], [24, 21, 7, 6], [8, 23, 6, 5], [14, 17, 8, 7], [22, 12, 7, 6], [12, 9, 6, 6]],
  [[15, 25, 10, 6], [6, 20, 5, 5], [25, 23, 6, 5], [18, 17, 9, 7], [9, 13, 6, 6], [19, 8, 7, 5]],
  [[16, 23, 10, 7], [24, 24, 6, 5], [8, 25, 6, 5], [23, 15, 7, 7], [9, 16, 7, 6], [15, 10, 8, 7]],
  [[14, 25, 8, 6], [23, 24, 7, 6], [7, 19, 6, 6], [19, 18, 9, 7], [11, 11, 7, 6], [21, 9, 6, 5]],
];
const MAPLE = [                                                           // más alto y angosto, en forma de huevo
  [[16, 26, 9, 6], [8, 23, 6, 6], [24, 23, 6, 6], [16, 18, 9, 7], [11, 12, 6, 6], [20, 11, 6, 6], [16, 6, 5, 5]],
  [[15, 27, 9, 5], [23, 24, 6, 6], [8, 22, 6, 6], [18, 18, 8, 7], [12, 13, 6, 6], [18, 7, 6, 5]],
  [[17, 26, 9, 6], [9, 25, 6, 5], [24, 20, 6, 6], [13, 18, 8, 7], [20, 12, 6, 6], [14, 7, 5, 5]],
  [[16, 26, 10, 6], [7, 21, 5, 5], [25, 22, 5, 5], [17, 17, 8, 7], [12, 11, 6, 6], [18, 6, 5, 5]],
  [[16, 27, 8, 5], [23, 22, 7, 6], [9, 22, 7, 6], [15, 15, 8, 6], [18, 8, 6, 5]],
];
const BIRCH = [                                                           // fino, con ramas que cuelgan
  [[16, 27, 7, 6], [10, 23, 5, 7], [22, 22, 5, 7], [16, 17, 7, 7], [15, 9, 5, 7]],
  [[15, 27, 7, 5], [21, 24, 5, 7], [10, 21, 5, 7], [17, 15, 6, 7], [16, 8, 4, 6]],
  [[17, 27, 7, 6], [10, 25, 5, 6], [22, 19, 5, 7], [14, 16, 6, 7], [17, 8, 5, 6]],
  [[16, 28, 6, 5], [11, 22, 6, 7], [21, 24, 5, 6], [18, 15, 6, 7], [14, 9, 5, 6]],
  [[16, 26, 8, 6], [22, 21, 5, 6], [10, 19, 5, 6], [16, 13, 6, 7], [17, 7, 4, 5]],
];
const ACACIA = [                                                          // sombrilla: pisos chatos (cuadro de 40 de ancho)
  [[20, 18, 16, 4], [8, 16, 7, 3.4], [32, 15, 7, 3.6], [15, 12, 9, 4], [26, 11, 8, 4], [20, 8, 7, 3.4]],
  [[19, 17, 17, 4], [31, 17, 7, 3], [9, 14, 8, 3.6], [23, 12, 10, 4], [16, 8, 8, 3.6]],
  [[21, 18, 16, 3.6], [9, 17, 7, 3], [30, 13, 9, 4], [15, 12, 10, 4], [23, 8, 7, 3]],
];
function drawPine(p, rnd, pal, bark, snow, v) {
  trunk(p, rnd, 16, 36, 45, 3.4, 5, bark, 'scale');
  const tiers = v % 2 ? 6 : 5, slim = 1 - (v % 3) * 0.07, tip = 1 + (v === 3 ? 3 : 0);
  for (let k = tiers - 1; k >= 0; k--) {                                 // de abajo hacia arriba: cada piso tapa la base del de abajo
    const y0 = tip + k * (31 - tip) / tiers, hgt = 9.5 + k * 0.7, half = (4.2 + k * (12 / tiers)) * slim, sx = (rnd() - 0.5) * 1.4;
    const n = Math.max(3, Math.round(half / 1.9)), ph = rnd(), drop = Array.from({ length: n + 2 }, () => rnd() * 2.2);
    for (let x = Math.floor(16 - half - 1); x <= 16 + half + 1; x++) {
      const u = (x + 0.5 - 16 - sx * 0.3) / half; if (Math.abs(u) > 1) continue;
      const g = (u + 1) / 2 * n + ph, gi = Math.floor(g), gf = g - gi, tooth = 1 - Math.abs(gf - 0.42) * 2;   // cada rama cuelga en punta
      const yTop = y0 + Math.abs(u) * hgt * 0.92, yBot = y0 + hgt - Math.abs(u) * 0.6 + tooth * 2.4 - 1.4 + drop[gi] * 0.6;
      for (let y = Math.floor(yTop); y <= yBot; y++) {
        const f = (y - y0) / hgt;
        let t = 3.1 - u * 1.25 - f * 1.1 + (gf < 0.42 ? 0.55 : -0.65) + (y - yTop < 1.2 ? 0.7 : 0) - (yBot - y < 1 ? 0.9 : 0);
        if (f < 0.34 && k) t -= 1.5;                                      // debajo del piso de arriba, sombra
        const on = snow && (f > 0.36 || !k) && y - yTop < 3.6 - Math.abs(u) * 1.2 + (nz(gi, k, 3) - 0.5) * 2 - (gf > 0.7 ? 1.6 : 0) && nz(gi, k, 9) > 0.12;   // una capa sobre cada piso, que cuelga por las ramas
        p.put(x, y, on ? SNOW[Math.max(1, Math.min(4, Math.round(3.9 - u * 1.1 - (y - yTop) * 0.4)))] : pal[Math.max(0, Math.min(5, Math.round(t)))]);
      }
    }
  }
}
// Cactus gigante. El tronco es un cilindro con costillas: cada una con su filo de espinas claras y la hondura en sombra. Los brazos
// salen de costado, doblan y suben. dry: arrugado por la seca, más flaco; con la lluvia se hincha. bloom: la corona de flores.
const CACTUS = P('1f3f3c 2c5a48 3f7852 5a9660 84b574 b8d49a'), PARCHED = P('2e4038 46583e 62744a 80905a a4ae74 ccce9c'), SPINE = P('c2c98e 8fae72'), TOASTED = P('2a2624 453c2e 645637 837246 a08e5a bcaa74'), CINDER = P('1f191c 352c2c 50443f 6e6058 8e7f74 ae9f90'), PETAL = P('fffdf2 f2e6c8 f0c23c'), PITAYA = P('7a1a36 b4263f e24a5a ffb8a0');
const ARMS = [                                                             // [lado, dónde sale, cuánto se abre, hasta dónde sube]
  [[-1, 28, 8, 14], [1, 24, 8, 11]], [[1, 29, 8, 17]], [[-1, 25, 8, 9], [1, 30, 8, 20]], [], [[-1, 30, 9, 19], [1, 26, 8, 8], [-1, 20, 7, 11]],
];
function drawSaguaro(p, v, dry, bloom, much, burnt) {
  const pal = burnt === 'scorch' ? TOASTED : burnt ? CINDER : dry ? PARCHED : CACTUS, wide = dry ? 3 : 4, top = [4, 7, 3, 16, 5][v % 5], cx = 16;
  const tube = (x0, half, y0, y1, dark) => {                               // un tallo parado, con la punta redonda
    for (let y = y0; y <= y1; y++) {
      const c = y - y0 < half ? half * Math.sqrt(1 - ((half - (y - y0) - 0.5) / half) ** 2) : half, w = Math.max(1, Math.round(c + (y1 > 43 && y > 42 ? -0.6 : 0)));
      for (let i = -w; i < w; i++) {
        const u = (i + 0.5) / half, rib = ((i + 60) % 3); let t = 3 - u * 1.7 - (rib === 2 ? 1.15 : rib === 0 ? 0.35 : 0) - dark + (y - y0 < 2 ? 0.8 : 0) - (y > y1 - 3 && y1 > 43 ? 0.8 : 0);
        const low = burnt && nz((x0 + i) >> 1, y / 3 | 0, 21) + (y - 26) / 34;            // el fuego sube del pie: abajo negro, arriba queda algo tostado
        const skin = !burnt ? pal : low > (burnt === 'scorch' ? 0.75 : 0.22) ? CINDER : TOASTED;
        p.put(x0 + i, y, skin[Math.max(0, Math.min(skin.length - 1, Math.round(t)))]);
        if (!burnt && rib === 0 && (y * 5 + i * 7 + x0) % 11 < 3 && y > y0 + 1) p.put(x0 + i, y, SPINE[u < 0.2 ? 0 : 1]);
      }
    }
  };
  const tips = [[cx, top, wide]];
  for (const [side, from, out, up] of ARMS[v % 5]) {
    const x = cx + side * out, h = wide - 1, y1 = from + 1;                 // el codo: baja apenas y dobla para arriba
    for (let k = wide - 1; k <= out + h - 1; k++) for (let j = -h; j < h; j++) {
      const bend = k > out - 1 ? (k - out + 1) * 0.9 : 0, y = Math.round(y1 + j - bend); if (k > out && j > h - 1 - (k - out)) continue;
      p.put(cx + side * k - (side < 0 ? 1 : 0), y, pal[Math.max(0, Math.min(pal.length - 1, Math.round(2.9 - j / h * 1.7 - (side > 0 ? 0.6 : 0) - ((j + 9) % 2 ? 0.5 : 0) - (k < wide + 1 ? 0.7 : 0))))]);
    }
    tube(x, h, up, y1 - 1, side > 0 ? 0.35 : 0); tips.push([x, up, h]);
  }
  tube(cx, wide, top, 45, 0);
  for (const [a, b] of [[-wide - 1, 45], [wide, 45]]) p.put(cx + a, b, pal[1]);
  if (burnt === 'ember') for (const [x, y] of [[14, 41], [17, 38], [15, 34], [18, 43], [16, 29]]) { p.put(x, y, EMBER[2]); p.put(x, y + 1, EMBER[1]); p.put(x + 1, y + 1, EMBER[0]); }
  if (bloom) for (const [n, [x, y, h]] of tips.entries()) for (const a of h > 3 ? [-3, 0, 2] : n % 2 ? [-2, 1] : [-3, 0]) {   // flores sueltas en la punta, cada una con su corazón amarillo
    const Y = y - (a > -2 && a < 1 ? 1 : 0); p.put(x + a, Y - 1, PETAL[0]); p.put(x + a - 1, Y, PETAL[1]); p.put(x + a, Y, PETAL[2]); p.put(x + a + 1, Y, PETAL[1]);
  }
  for (const [n, [x, y, h]] of tips.entries()) for (let i = 0; i < [0, 1, 2, 3][much]; i++) { const X = x - h + (i * 3 + n) % (h * 2), Y = y - 1 + (Math.abs(X - x + 0.5) > h - 1.4 ? 1 : 0); p.put(X, Y, PITAYA[3]); p.put(X + 1, Y, PITAYA[2]); p.put(X, Y + 1, PITAYA[2]); p.put(X + 1, Y + 1, PITAYA[1]); }
}
// Palmera de dátiles: más alta y derecha que la de cocos, con el tronco áspero de cortes viejos y los racimos naranjas colgando.
function drawDate(p, rnd, pal, bark, v, much) {
  const bend = y => Math.sin((46 - y) / 16) * (v % 2 ? -1 : 1) * (0.6 + v % 3 * 0.5), cx = 16 + bend(14), cy = 13;
  for (let y = 14; y <= 45; y++) { const w = y > 43 ? 6 : y < 18 ? 5 : 4, x0 = Math.round(16 + bend(y) - w / 2); for (let i = 0; i < w; i++) p.put(x0 + i, y, bark[Math.max(0, Math.min(4, Math.round(3.6 - i / w * 2.8 - ((y + i * 2) % 4 === 0 ? 1.3 : 0) - (y < 21 ? 1 : 0))))]); if (y % 4 === 1) p.put(x0 - 1, y, bark[3]); }
  const O = P('8a4a22 c07a30 e6a844');
  const fronds = l => { for (const [a0, len, lift] of l) {                  // hojas de pluma, tiesas, que se arquean al final
    const a = a0 + (rnd() - 0.5) * 0.16, dx = Math.cos(a), dy = Math.sin(a);
    for (let t = 0; t <= len; t += 0.4) { const x = cx + dx * t, y = cy + dy * t + t * t * 0.034, k = t / len, leaf = 3.4 * Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.15)); for (let q = 1; q <= leaf; q++) if (Math.floor(t * 1.3 + q) % 2 || q < 2) p.put(Math.round(x + dx * q * 0.7), Math.round(y + q), pal[Math.max(0, Math.min(5, Math.round(1.9 + lift * 0.8 - q * 0.45 - dx * 0.6)))]); p.put(Math.round(x), Math.round(y), pal[Math.min(5, Math.round(3 + lift * 0.7 - (dx > 0.2 ? 0.8 : 0)))]); }
  } };
  fronds([[-2.2, 12, 0], [-0.9, 12, 0], [2.7, 11, 0], [0.45, 11, 0], [-1.57, 11, 0]]);
  if (much) for (const [a, b] of [[-3, 0], [3, 1], [0, 2]].slice(0, much)) for (let q = 0; q < 6; q++) { const X = Math.round(cx) + a, Y = cy + 3 + b + q; if (q < 2) p.put(X, Y, O[1]); else { p.put(X - 1, Y, O[q % 2 ? 2 : 1]); p.put(X, Y, O[q % 2 ? 1 : 2]); p.put(X + 1, Y, O[0]); } }
  fronds([[3.05, 14, 1], [0.08, 14, 1], [-2.65, 14, 2], [-0.48, 14, 2], [-2.0, 11, 2], [-1.1, 11, 1]]);
}
function drawPalm(p, rnd, pal, bark, snow, v, nuts = 2) {
  const lean = v % 2 ? -1 : 1, amp = 2.4 + (v % 3) * 0.6, bend = y => Math.sin((46 - y) / 11) * amp * lean;
  for (let y = 15; y <= 45; y++) {                                       // tronco con las marcas de las hojas viejas
    const w = y > 42 ? 5 : y < 19 ? 3 : 3.4, x0 = Math.round(16 + bend(y) - w / 2), ring = y % 3;
    for (let i = 0; i < Math.round(w); i++) p.put(x0 + i, y, bark[Math.max(0, Math.min(4, 4 - Math.round(i / w * 3.4) - (ring === 0 ? 1 : 0) - (y < 20 ? 1 : 0)))]);
    if (ring === 0) p.put(x0 - 1, y, bark[3]);
  }
  const cx = 16 + bend(15), cy = 14;
  const fronds = [[-2.3, 11, 0], [-0.75, 11, 0], [2.5, 9, 0], [0.6, 9, 0], [-1.55, 11, 1], [3.02, 14, 1], [0.12, 14, 1], [-2.7, 14, 2], [-0.42, 14, 2]];   // de atrás hacia adelante
  for (const [a0, len, lift] of fronds) {
    const a = a0 + (rnd() - 0.5) * 0.22, dx = Math.cos(a), dy = Math.sin(a), pt = t => [cx + dx * t, cy + dy * t + t * t * 0.052];
    for (let t = 0; t <= len; t += 0.4) {
      const [x, y] = pt(t), k = t / len, leaf = 5.4 * Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.2)) + 0.6, comb = Math.floor(t * 0.9) % 2;   // folíolos que cuelgan, de a pares
      for (let q = 1; q <= leaf - comb * 1.4; q++) p.put(Math.round(x + dx * q * 0.45), Math.round(y + q), pal[Math.max(0, Math.min(5, Math.round(1.6 + lift * 0.75 - q * 0.36 - dx * 0.55 - comb * 0.8)))]);
      if (Math.abs(dy) > 0.6) for (const s of [-1, 1]) for (let q = 1; q <= leaf * 0.55; q++) p.put(Math.round(x + s * q), Math.round(y + q * 0.8), pal[Math.max(0, Math.min(5, Math.round(2.6 + lift * 0.6 - (s > 0 ? 1.2 : 0) - comb * 0.8)))]);
    }
    for (let t = 0; t <= len; t += 0.4) { const [x, y] = pt(t); p.put(Math.round(x), Math.round(y), snow && t > 2 && t < len - 1 && lift ? SNOW[dx < 0 ? 4 : 3] : pal[Math.min(5, 3 + (lift ? 1 : 0) - (dx > 0.3 ? 1 : 0) + (t > len * 0.25 && t < len * 0.75 ? 1 : 0))]); }
  }
  for (const [a, b] of [[-3, 1], [1, 2], [-1, 3], [3, 1]].slice(0, nuts ? nuts + 1 : 0)) { const X = Math.round(cx) + a, Y = cy + b, c = BARK.palm; p.put(X, Y, c[3]); p.put(X + 1, Y, c[1]); p.put(X, Y + 1, c[1]); p.put(X + 1, Y + 1, c[0]); }   // cocos
}
// Los frutales, más bajos y redondos que los del bosque: cada uno con su copa.
const ORCHARD = {
  apple: [[[16, 27, 10, 6], [7, 25, 6, 5], [25, 25, 6, 5], [12, 19, 7, 6], [21, 18, 7, 6], [16, 14, 6, 4]], [[15, 27, 10, 6], [25, 26, 5, 5], [7, 23, 5, 5], [18, 19, 9, 6], [11, 16, 5, 5], [20, 13, 5, 4]]],
  cherry: [[[16, 26, 9, 5], [6, 22, 5, 5], [26, 21, 5, 5], [12, 17, 7, 6], [21, 15, 7, 6], [16, 10, 6, 5]], [[15, 26, 9, 5], [25, 23, 6, 5], [7, 20, 5, 5], [18, 17, 8, 6], [11, 13, 6, 5], [20, 9, 5, 4]]],
  orange: [[[16, 28, 9, 6], [8, 25, 5, 6], [24, 25, 5, 6], [16, 20, 9, 7], [13, 15, 6, 5], [20, 16, 6, 5]], [[16, 28, 9, 6], [9, 24, 6, 6], [24, 24, 5, 6], [17, 19, 9, 7], [16, 14, 7, 5]]],
  walnut: OAK,
  mesquite: [[[15, 30, 11, 4], [5, 27, 5, 4], [27, 27, 5, 4], [11, 23, 7, 4], [21, 22, 7, 4], [16, 18, 6, 3.4]], [[18, 30, 10, 4], [7, 29, 6, 4], [26, 25, 5, 4], [14, 23, 8, 4], [21, 19, 6, 3.6]]],
  olive: [[[11, 26, 7, 4], [24, 25, 7, 4], [6, 21, 5, 4], [17, 20, 8, 5], [26, 19, 5, 4], [11, 16, 6, 4], [20, 14, 6, 4]], [[22, 27, 7, 4], [9, 25, 7, 4], [26, 21, 5, 4], [14, 20, 8, 5], [21, 16, 7, 4], [11, 14, 5, 4]]],
};
const ripe = { apple: P('7a1c30 c23038 ee5a48 ffc0a8'), cherry: P('6a1230 b01c3c e23a50 ffb0b8'), orange: P('a84a1c e07c24 fba63c ffe09a'), walnut: P('4a4a28 7a8038 a4a850 d0d484'), olive: P('2a2038 4c3a5c 7a7a48 b4b878') };
// La fruta que cuelga: siempre en los mismos lugares, más o menos según cuánta le queda de verdad (0 a 3).
function hang(p, shape, v, much) {
  const rnd = seeded(seedOf(shape, v + 40)), C = ripe[shape], big = shape === 'apple' || shape === 'orange', spots = [], most = shape === 'olive' || shape === 'cherry' ? 26 : 15;
  for (let k = 0; k < 500 && spots.length < most; k++) {
    const x = 3 + Math.floor(rnd() * 26), y = 11 + Math.floor(rnd() * 21);
    if ([[0, 0], [2, 0], [-1, 0], [0, 2], [2, 2]].every(([a, b]) => p.at(x + a, y + b)) && spots.every(q => Math.hypot(q[0] - x, (q[1] - y) * 1.2) > (big ? 4.4 : 3.2))) spots.push([x, y]);
  }
  for (const [x, y] of spots.slice(0, Math.ceil(spots.length * [0, 0.3, 0.6, 1][much]))) {
    if (big) { for (const [a, b, c] of [[0, 0, 2], [1, 0, 2], [0, 1, 1], [1, 1, 1], [2, 1, 0], [1, 2, 0], [0, 2, 0], [2, 0, 1]]) p.put(x + a, y + b, C[c]); p.put(x, y, C[3]); }
    else if (shape === 'cherry') { p.put(x, y, C[3]); p.put(x + 1, y, C[1]); p.put(x, y + 1, C[1]); p.put(x + 2, y + 1, C[2]); p.put(x + 2, y + 2, C[0]); }
    else { p.put(x, y, C[3]); p.put(x + 1, y, C[1]); p.put(x, y + 1, C[1]); p.put(x + 1, y + 1, C[0]); }
  }
}
// ---- la selva ----
// Lianas que cuelgan de la copa: hilos torcidos de largo distinto, con hojitas de a ratos.
function lianas(p, rnd, pal, from, to, n, low) {
  for (let k = 0; k < n; k++) {
    const x = Math.round(from + (k + 0.2 + rnd() * 0.6) / n * (to - from)); let y = low; while (y > 4 && !p.at(x, y)) y--;       // arranca donde termina la copa
    const len = 5 + Math.floor(rnd() * 11), ph = rnd() * 6;
    for (let q = 0; q < len && y + q < p.h - 5; q++) { const X = x + Math.round(Math.sin(q / 4 + ph) * 0.8); p.put(X, y + q, pal[q < 3 ? 0 : 1]); if (q % 3 === 2) p.put(X + (q % 2 ? 1 : -1), y + q, pal[q % 2 ? 2 : 3]); }
  }
}
// Ceiba: la que asoma sobre las demás. Tronco claro y liso que abajo se abre en raíces como tablones, y copa ancha en pisos. Cuadro de 48x62, el pie en la fila 59.
const CEIBA = [
  [[24, 27, 13, 6], [10, 23, 8, 6], [38, 23, 8, 6], [17, 17, 10, 7], [31, 16, 10, 7], [24, 10, 9, 6]],
  [[23, 28, 13, 5], [38, 25, 7, 5], [9, 22, 7, 6], [28, 19, 12, 7], [15, 14, 9, 6], [30, 10, 9, 6]],
  [[25, 27, 14, 6], [9, 25, 7, 5], [39, 21, 7, 6], [19, 18, 11, 7], [33, 13, 8, 6], [21, 9, 9, 6]],
];
function drawCeiba(p, rnd, pal, bark, v) {
  const y1 = 59, wide = y => 5 + Math.max(0, (y - 42) / 17) ** 1.9 * 13;
  for (const [x, a, l] of [[22, -2.45, 15], [25, -0.7, 15], [24, -1.75, 12]]) bough(p, rnd, x, 35, a, l, 3, 1, bark, 0.45, 0.05);
  for (let y = 26; y <= y1; y++) {
    const w = wide(y), x0 = 24 - w / 2;
    for (let x = Math.round(x0); x < Math.round(x0 + w); x++) {
      const u = (x + 0.5 - x0) / w, fold = w > 7 ? Math.abs(Math.sin(u * Math.PI * 3.1 + 0.5)) : 1;                       // entre tablón y tablón, el hueco en sombra
      p.put(x, y, bark[Math.max(0, Math.min(4, Math.round(3.9 - u * 2.9 - (1 - fold) * 2.2 - (y < 38 ? 1.2 : 0) + (nz(x, y >> 2, v) < 0.2 ? -0.7 : 0))))]);
    }
  }
  for (const [x, c] of [[14, 3], [18, 2], [27, 1], [32, 0]]) p.put(x, y1 + 1, bark[c]);
  crown(p, CEIBA[v % CEIBA.length], pal, rnd, { gap: 2.8, top: 3, bottom: 36 });
  lianas(p, rnd, LEAF.mahogany, 7, 42, 5 + v % 3, 36);
}
// Baobab: un tronco gordísimo que guarda agua, liso y con pliegues, y arriba unas ramas cortas y retorcidas, como raíces dadas vuelta, con
// manojos chicos de hojas en las puntas.
const BAOBAB = [[[8, 17], [17, 9], [27, 7], [37, 12], [41, 20]], [[7, 14], [15, 7], [25, 10], [34, 6], [42, 16]], [[9, 12], [19, 6], [30, 9], [40, 13], [6, 21]]];
function drawBaobab(p, rnd, pal, bark, v, bare, snow, much = 0) {
  const y1 = 53, tips = BAOBAB[v % BAOBAB.length], fat = 13 + v % 3 * 1.5, half = y => fat * (0.62 + 0.42 * Math.sin(Math.min(1, (y - 18) / 24) * Math.PI * 0.62) + Math.max(0, (y - 45) / 8) ** 1.8 * 0.34) / 2;
  for (const [x, y] of tips) { const bx = 24 + (x - 24) * 0.3, a = Math.atan2(y - 23, x - bx); bough(p, rnd, bx, 24, a, Math.hypot(x - bx, y - 23), 3.4, 1, bark, 0.6, 0.02); }
  for (let y = 20; y <= y1; y++) {
    const w = half(y) * 2, x0 = 24 - w / 2;
    for (let x = Math.round(x0); x < Math.round(x0 + w); x++) {
      const u = (x + 0.5 - x0) / w, fold = Math.sin(u * 14 + Math.sin(y / 7 + v) * 0.9);
      p.put(x, y, bark[Math.max(0, Math.min(4, Math.round(3.9 - u * 3 - (fold < -0.6 ? 0.9 : 0) - (nz(x >> 1, y >> 2, v + 3) < 0.14 ? 0.8 : 0) - (y < 23 ? 0.6 : 0) - (y > 50 ? 0.5 : 0))))]);
    }
  }
  for (const [x, c] of [[13, 3], [17, 2], [30, 1], [35, 0]]) p.put(x, y1 + 1, bark[c]);
  if (bare) { p.fine = 20; if (snow) settleSnow(p, 0.5); return; }
  crown(p, tips.map(([x, y], k) => [x, y, 6.4 - (k + v) % 2, 3.4]), pal, rnd, { tuft: 'small', gap: 2.4, top: 2, bottom: 26 });
  const POD = P('463c28 74683e a2945a ccc088');                            // los frutos: vainas aterciopeladas que cuelgan de un cabo largo
  for (let k = 0; k < much * 2; k++) {
    const [tx, ty] = tips[(k * 2 + v) % 5], x = tx + (k < 5 ? (k % 2 ? 2 : -3) : 0), y = ty + 3 + k % 3, L = 2 + k % 2;
    for (let j = 0; j < L; j++) p.put(x + 1, y + j, bark[1]);
    for (let j = 0; j < 5; j++) for (let i = j === 0 || j === 4 ? 1 : 0; i < (j === 0 || j === 4 ? 2 : 3); i++) p.put(x + i, y + L + j, POD[Math.max(0, 3 - i - (j > 3 ? 1 : 0))]);
  }
}
// Termitero: una torre de barro con contrafuertes y puntas, comida por la lluvia. De 0 a 3, los grandes; de 4 a 7, los que recién empiezan.
const CLAY = P('46302e 684436 875c42 a67852 c49a6c dcbc90'), HOLE = P('1c1016 2c1a1c'), LOAM = P('604834 7a5e40 92734e a8885e'), STRAWS = P('a08a3c c4ac4e e2cc6c');
const SPIRES = [[[14, 27, 6.4], [8.5, 15, 4.4], [19.5, 18, 4.6], [14, 9, 9]], [[12, 24, 6], [18, 29, 5.2], [7, 12, 4], [14, 8, 9.4]], [[15, 30, 6], [9, 20, 5], [21, 12, 4], [14, 8, 9.2]], [[13, 21, 7], [19, 23, 4.6], [7.5, 17, 4.2], [14, 9, 9.4]]];
export const termiteFrame = (v, pick = false) => frame(`M|${v}`, pick, () => {
  const p = pic(28, 36), young = v % 8 > 3, k = v % 4, foot = 33, gash = v >> 3;
  const spires = young ? [[14, 11, 5.4], [9.5, 6, 3.6]] : SPIRES[k];
  const base = x => foot - Math.round(2.6 * Math.min(1, Math.abs(x - 13.5) / (young ? 6 : 10)) ** 2);   // el pie es redondo: no termina en una línea recta
  const edge = (x, y) => { let b = null; for (const [cx, h, r] of spires) { const f = (foot - y) / h; if (f < 0 || f > 1) continue; const w = r * (1 - f ** 1.7) ** 0.8 * (0.9 + nz(cx | 0, y >> 1, k + 5) * 0.25) + 0.4, u = (x + 0.5 - cx - Math.sin(y / 5 + cx) * 0.7) / w; if (Math.abs(u) < 1) { const s = 1 - u * u + (1 - f) * 0.1; if (!b || s > b[2]) b = [u, f, s]; } } return b; };
  const top = foot - spires[0][1];
  for (let y = 0; y <= foot; y++) for (let x = 0; x < 28; x++) {
    const e = edge(x, y); if (!e || y > base(x)) continue;
    const wet = !young && y < top + 5 + nz(x >> 1, 3, k) * 3 ? 1.3 : 0;     // la punta, recién hecha: el barro todavía mojado es más oscuro
    const t = 3.1 - e[0] * 1.7 + (e[1] - 0.5) * 0.9 + (nz(x >> 1, y, k + 11) - 0.5) * 1.5 - (nz(x, y >> 2, k + 13) < 0.16 ? 1.2 : 0) - (y > base(x) - 2 ? 0.8 : 0) - wet;
    const q = Math.max(0, Math.min(5, Math.round(t))), low = (y - base(x) + 9) / 9;   // low: 0 donde termina la torre, 1 en el suelo
    if (low > 0.62 && nz(x, y, k + 21) < (low - 0.62) * 1.7) continue;        // el pie se deshace en terrones: abajo se ve la tierra del suelo (diggings.js)
    p.put(x, y, low > 0 && nz(x, y, k + 23) < low * 1.5 ? LOAM[Math.min(3, q)] : CLAY[q]);   // y va tomando el color de esa tierra
  }
  p.sink = foot - 9;
  termiteHoles(v).forEach(([x, y], q) => {                                // las bocas: el hueco hondo y, abajo, el labio que agarra luz
    const H = q < 2 ? [[0, 0, 0], [1, 0, 0], [0, -1, 0], [1, -1, 0], [q ? 0 : 1, -2, 1], [q ? 2 : -1, 0, 1]] : [[0, 0, 0], [1, 0, 1], [0, -1, 1]];
    for (const [i, j, c] of H) p.put(x + i, y + j, HOLE[c]);
    for (let i = 0; i < 2; i++) p.put(x + i, y + 1, CLAY[4 - i]);
  });
  if (gash) {                                                             // el boquete que le abrió un cerdo hormiguero: hondo, con el barro roto alrededor y los terrones caídos al pie
    const s = gash === 1 ? -1 : 1, cx = 13.5 + s * (young ? 3.5 : 6), cy = young ? 28 : 26, rx = young ? 2.4 : 3.6, ry = young ? 3 : 5;
    for (let y = cy - 7; y < cy + 7; y++) for (let x = Math.floor(cx - 6); x < cx + 6; x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 + (nz(x, y, k + 31) - 0.5) * 0.7; if (!edge(x, y)) continue;
      if (d < 0.75) p.put(x, y, HOLE[d < 0.4 ? 0 : 1]); else if (d < 1.35) p.put(x, y, CLAY[y > cy ? 5 : 4]);
    }
    for (let i = 0; i < (young ? 7 : 14); i++) { const x = Math.round(cx + s * nz(i, 1, k + 41) * 6 - s), y = foot - 1 + Math.round(nz(i, 2, k + 41) * 2.4 - 0.6); p.put(x, y, CLAY[2 + Math.floor(nz(i, 3, k + 41) * 4)]); }
  }
  for (const [x, h, d] of young ? [[6, 3, -1], [20, 2, 1]] : [[2, 4, -1], [4, 3, 0], [6, 2, 1], [21, 3, -1], [23, 4, 1], [25, 2, 1]]) for (let j = 0; j < h; j++) p.put(x + (j > 1 ? d : 0), base(x) + 1 - j, STRAWS[Math.min(2, j)]);   // el pasto le crece contra el pie
  return p;
});
// Helecho gigante: tronco fino, oscuro y peludo, y arriba una corona chata de plumas que se arquean, con un brote enroscado en el medio.
function drawFern(p, rnd, pal, bark, v) {
  const top = [22, 25, 19, 27, 23][v % 5], bend = y => Math.sin((46 - y) / 13) * (v % 2 ? -1.6 : 1.4), cx = 16 + bend(top);
  for (let y = top; y <= 45; y++) { const w = y > 42 ? 5 : 3, x0 = Math.round(16 + bend(y) - w / 2); for (let i = 0; i < w; i++) p.put(x0 + i, y, bark[Math.max(0, Math.min(4, Math.round(3.3 - i * 1.1 - ((y + i) % 3 === 0 ? 1 : 0) - (y < top + 6 ? 1 : 0))))]); }
  for (const [a, len, lift] of [[-2.2, 11, 0], [-0.95, 11, 0], [2.95, 13, 0], [0.2, 13, 0], [-1.57, 10, 1], [-2.75, 14, 2], [-0.4, 14, 2]]) {
    const A = a + (rnd() - 0.5) * 0.2, dx = Math.cos(A), dy = Math.sin(A);
    for (let t = 0; t <= len; t += 0.4) {
      const x = cx + dx * t, y = top + dy * t * 0.8 + t * t * 0.045, k = t / len, leaf = 3.6 * Math.sin(Math.PI * Math.min(1, k * 0.8 + 0.2));
      for (let q = 1; q <= leaf; q++) if ((Math.floor(t * 1.4) + q) % 2 || q < 2) { p.put(Math.round(x), Math.round(y + q), pal[Math.max(0, Math.min(5, Math.round(1.7 + lift * 0.7 - q * 0.4 - dx * 0.6)))]); if (q < 2.4) p.put(Math.round(x), Math.round(y - q), pal[Math.max(0, Math.min(5, Math.round(2.8 + lift * 0.6 - dx * 0.6)))]); }
      p.put(Math.round(x), Math.round(y), pal[Math.min(5, Math.round(3 + lift * 0.7 - (dx > 0.2 ? 0.8 : 0)))]);
    }
  }
  const X = Math.round(cx); for (const [a, b, c] of [[0, -1, 3], [0, -2, 4], [1, -3, 4], [2, -2, 3]]) p.put(X + a, top + b - 1, pal[c]);
}
// Bananero: tallo de vainas secas y hojas anchas que salen de la punta, se arquean y cuelgan rajadas. El cacho cuelga con su flor morada.
// La misma luz que la palmera y el roble: claro arriba a la izquierda, y por debajo de cada hoja, sombra honda.
function drawBanana(p, rnd, pal, bark, snow, v, much) {
  const lean = v % 2 ? -1 : 1, amp = 1 + (v % 3) * 0.4, bend = y => Math.sin((46 - y) / 14) * amp * lean, cx = 16 + bend(18), cy = 17;
  const tone = t => Math.max(0, Math.min(5, Math.round(t)));
  for (let y = 18; y <= 45; y++) {                                       // tallo: más grueso abajo, con las vainas viejas que se superponen
    const w = y > 43 ? 6 : 3.6 + (y - 18) / 27 * 1.4, x0 = Math.round(16 + bend(y) - w / 2), n = Math.round(w), sheath = (y + v * 2) % 6;
    for (let i = 0; i < n; i++) p.put(x0 + i, y, bark[Math.max(0, Math.min(4, Math.round(3.6 - i / w * 3.1 - (sheath === 0 ? 1.2 : 0) - (y < 25 ? 1.3 : 0) + (sheath === 1 && i < 2 ? 0.5 : 0))))]);
  }
  const blade = ([a0, len, lift]) => {
    const a = a0 + (rnd() - 0.5) * 0.2, dx = Math.cos(a), dy = Math.sin(a), up = Math.abs(dx) < 0.45, pt = t => [cx + dx * t, cy + dy * t + t * t * (up ? 0.018 : 0.05)], rip = Math.floor(rnd() * 4);
    for (let t = 1; t <= len; t += 0.35) {
      const [x, y] = pt(t), k = t / len, half = 4.2 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 0.86 + 0.1)), 0.7), cut = (Math.floor(t * 0.8) + rip) % 4 === 0;
      if (up) for (let q = -Math.round(half * 0.62); q <= half * 0.62; q++) p.put(Math.round(x + q), Math.round(y + Math.abs(q) * 0.5), pal[tone(2.5 + lift * 0.6 - q * 0.45 - (cut && Math.abs(q) > 1 ? 1.2 : 0))]);
      else {
        for (let q = 1; q <= half * 0.4; q++) p.put(Math.round(x), Math.round(y - q), pal[tone(3 + lift * 0.6 - dx * 0.6)]);      // la mitad de arriba, a la luz
        for (let q = 0; q <= half - (cut ? 2 : 0); q++) p.put(Math.round(x + dx * q * 0.25), Math.round(y + q), pal[tone(1.7 + lift * 0.75 - q * 0.5 - dx * 0.6 - (cut ? 0.9 : 0) - (q > half - 1 ? 0.8 : 0))]);   // la de abajo cuelga
      }
    }
    for (let t = 1; t <= len; t += 0.4) { const [x, y] = pt(t); p.put(Math.round(x), Math.round(y), snow && lift && t > 3 ? SNOW[dx < 0 ? 4 : 3] : pal[tone(2.8 + lift * 0.6 - dx * 0.6)]); }   // la nervadura
  };
  for (const l of [[-2.05, 15, 0], [-1.05, 15, 0], [2.75, 10, 0], [0.4, 10, 0]]) blade(l);
  if (much) {                                                             // el cacho cuelga del lado del tallo, delante de las hojas de atrás
    const Y = P('7a5420 a87c2c d0a43c ecce6a'), x = Math.round(cx) + lean * 5, n = 2 + much * 2;
    for (let q = 0; q < 5; q++) p.put(Math.round(cx) + Math.round(lean * q), 21 + (q >> 1), bark[1]);
    for (let r = 0; r < n; r++) for (let i = -2; i <= 1; i++) if (r || Math.abs(i + 0.5) < 1) p.put(x + i, 24 + r, Y[Math.max(0, Math.min(3, (r % 2 ? 1 : 3) - (i > -1 ? 1 : 0)))]);
    p.put(x, 24 + n, bark[0]); for (const [i, j] of [[-1, 1], [0, 1], [-1, 2], [0, 2]]) p.put(x + i, 24 + n + j, P('4a1f3e 74305a')[i < 0 ? 1 : 0]);
  }
  for (const l of [[-1.6, 14, 0], [3.1, 13, 1], [0.03, 13, 1], [-2.5, 17, 2], [-0.64, 17, 2]]) blade(l);
}
function drawBare(p, rnd, shape, pal, twig, levels, snow) {               // ramas peladas
  const birch = shape === 'birch', lean = (rnd() - 0.5) * 0.2;
  bough(p, rnd, 15, 28, -1.57 + lean, birch ? 12 : 11, birch ? 2 : 3, levels, twig, birch ? 0.38 : 0.5, 0.05);
  bough(p, rnd, 14, 31, -2.45, birch ? 8 : 10, birch ? 1.4 : 2.4, levels, twig, 0.6, 0.12);
  bough(p, rnd, 17, 30, -0.7, birch ? 8 : 10, birch ? 1.4 : 2.4, levels, twig, 0.6, 0.12);
  p.fine = 27; if (snow) settleSnow(p, 0.4);
  trunk(p, rnd, 16, 27, 45, birch ? 2.6 : 3.6, birch ? 3.6 : 6, pal, birch ? 'birch' : 'groove');
}
export const isBare = leaves => leaves === 'bare' || leaves === 'snag';                // 'snag': seco de pie, sin hojas y sin nieve encima
function drawTreePic(shape, leaves, v, hive, much = 0) {
  const rnd = seeded(seedOf(shape, v)), snow = leaves.endsWith('*'), pal = LEAF[snow ? leaves.slice(0, -1) : leaves] ?? LEAF.green1, bark = barkOf(shape, leaves);
  if (shape === 'pine' && leaves.startsWith('forked')) {                    // sin punta que mande: varias guías cortas, torcidas y tupidas
    const p = pic(32, 48), tops = [[8, 30, 4.4], [24, 27, 4.4], [13, 21, 4.6], [19, 24 + v % 3 * 2, 4.4]];
    trunk(p, rnd, 16, 36, 45, 3.4, 5, bark, 'scale');
    for (const [x, y] of tops) bough(p, rnd, 16, 38, Math.atan2(y - 34, x - 16), 9, 2, 0, bark);
    crown(p, [...tops.map(([x, y, r]) => [x, y + 3, r, 7]), [16, 36, 8.5, 4.6], [10, 37, 5, 4], [22, 36, 5, 4]], pal, rnd, { tuft: 'point', gap: 2.1, top: 14, bottom: 42, snow: snow ? 0.7 : 0 });
    return p;
  }
  if (shape === 'pine') { const p = pic(32, 48); drawPine(p, rnd, pal, bark, snow, v); return p; }
  if (shape === 'palm') { const p = pic(32, 48); drawPalm(p, rnd, pal, bark, snow, v, much); return p; }
  if (shape === 'saguaro') { const p = pic(32, 48); drawSaguaro(p, v, leaves.includes('-'), leaves.includes('+'), much, leaves === 'scorch' || leaves === 'char' || leaves === 'ember' ? leaves : null); return p; }
  if (shape === 'date') { const p = pic(32, 48); drawDate(p, rnd, pal, bark, v, much); return p; }
  if (shape === 'banana') { const p = pic(32, 48); drawBanana(p, rnd, pal, bark, snow, v, much); return p; }
  if (shape === 'ceiba') { const p = pic(48, 62); drawCeiba(p, rnd, pal, bark, v); return p; }
  if (shape === 'baobab') { const p = pic(48, 56); drawBaobab(p, rnd, pal, bark, v, isBare(leaves), leaves === 'bare', much); return p; }
  if (shape === 'fern') { const p = pic(32, 48); drawFern(p, rnd, pal, bark, v); return p; }
  if (shape === 'mahogany') {                                                // la caoba de la bóveda: copa cerrada y oscura, con lianas
    const p = pic(32, 48); trunk(p, rnd, 16, 27, 45, 4, 6.4, bark, 'scale'); bough(p, rnd, 14, 33, -2.3, 9, 2, 0, bark); bough(p, rnd, 17, 32, -0.85, 9, 2, 0, bark);
    crown(p, (v % 2 ? OAK : MAPLE)[v], pal, rnd, { gap: 2.6 }); lianas(p, rnd, pal, 5, 28, 2 + v % 3, 38); return p;
  }
  if (shape === 'acacia') {
    const p = pic(40, 48), a = ACACIA[v % ACACIA.length];
    trunk(p, rnd, 20, 30, 45, 3, 5, bark);
    for (const [x, ang, len] of [[19, -2.3, 12], [20, -0.85, 12], [20, -1.75, 11]]) bough(p, rnd, x, 31, ang, len, 2.4, 1, bark, 0.4, 0.05);
    crown(p, a, pal, rnd, { tuft: 'flat', gap: 3, top: 4, bottom: 21, snow: snow ? 0.75 : 0 });
    if (hive) { bough(p, rnd, 21, 27, -0.55, 7, 1, 0, bark); hiveOn(p, 27, HIVE_AT.acacia[1]); }
    return p;
  }
  const p = pic(32, 48);
  if (shape === 'bush') {                                                    // mata alta de la pradera, sin tronco
    if (isBare(leaves)) { for (const [x, a] of [[14, -2.2], [16, -1.6], [18, -1], [15, -1.9], [17, -1.25]]) bough(p, rnd, x, 45, a, 6, 1.4, 2, BARK.twig, 0.45, 0.05); p.fine = 44; if (leaves === 'bare') settleSnow(p, 0.6); return p; }
    crown(p, [[16, 41, 10, 4.5], [8, 40, 5.5, 5], [24, 40, 5.5, 5], [20, 35, 6, 5], [12, 34, 6, 5]], pal, rnd, { gap: 2.4, top: 28, bottom: 46 }); return p;
  }
  const birch = shape === 'birch', twigs = birch ? BARK.twig : BARK[leaves === 'char' ? 'char' : 'oak'];
  if (ORCHARD[shape] && !isBare(leaves)) {
    const old = shape === 'olive' || shape === 'mesquite', thick = shape === 'walnut' || old, set = ORCHARD[shape];
    trunk(p, rnd, 16, 27, 45, thick ? 5 : 3.4, thick ? 7 : 5, bark, 'groove', old ? y => Math.sin((y + v * 5) / 3.4) * 1.3 : undefined);
    bough(p, rnd, 14, 34, -2.4, 10, 2, 0, bark); bough(p, rnd, 17, 33, -0.8, 10, 2, 0, bark);
    crown(p, set[v % set.length], pal, rnd, { tuft: old ? 'small' : shape === 'cherry' ? 'point' : 'round', gap: old ? 2.1 : 2.7, top: shape === 'walnut' ? 2 : 8, bottom: 34, snow: snow ? 0.6 : 0 });
    if (leaves === 'apple0') for (let k = 0; k < 90; k++) { const x = 3 + Math.floor(rnd() * 27), y = 10 + Math.floor(rnd() * 22); if (p.at(x, y) && p.at(x + 1, y + 1)) { p.put(x, y, P('fff8f4')[0]); if (k % 2) p.put(x + 1, y, P('f6c8d2')[0]); if (k % 3 === 0) p.put(x, y + 1, P('f0dce0')[0]); } }   // en flor
    if (much && ripe[shape]) hang(p, shape, v, much);
  } else if (isBare(leaves)) {
    drawBare(p, rnd, shape, bark, birch ? BARK.twig : bark, 2, leaves === 'bare');
  } else {
    trunk(p, rnd, 16, 27, 45, birch ? 2.6 : 4, birch ? 3.6 : 6, bark, birch ? 'birch' : 'groove');
    bough(p, rnd, 14, 33, -2.3, 9, birch ? 1 : 2, 0, twigs); bough(p, rnd, 17, 32, -0.85, 9, birch ? 1 : 2, 0, twigs);
    const maple = /^(maple|red)/.test(leaves);
    crown(p, (birch ? BIRCH : maple ? MAPLE : OAK)[v], pal, rnd, { tuft: birch ? 'hang' : maple ? 'point' : 'round', gap: birch ? 2.5 : 2.8 });
  }
  if (hive) { bough(p, rnd, 17, 34, -0.45, 8, birch ? 1 : 2, 0, twigs); hiveOn(p, ...(HIVE_AT[shape] ?? HIVE_AT.oak)); }
  return p;
}
// much: cuánta fruta le cuelga (0 nada a 3 cargado, world/harvest.js).
export const treeFrame = (shape, leaves, v = 0, hive = false, pick = false, much = 0) => frame(`T|${shape}|${leaves}|${v}|${hive ? 1 : 0}|${much}`, pick, () => drawTreePic(shape, leaves, v, hive, much));

// Una planta que se quema (v508): el mismo dibujo, y el fuego le va subiendo desde el pie (o bajando desde la punta, si le pegó un rayo). Por donde ya
// pasó queda negra, en el borde está tostada y con brasas, y lo que falta sigue como estaba. f: hasta dónde llegó, de 0 a 1 (climb, world/burn-up.js).
export const BURN_STEPS = 16;
const luma = c => (c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11;
function burningFrame(key, base, f, top, pick, toasted, black) {
  const q = Math.round(f * BURN_STEPS); if (!q) return outline0(base, pick);
  return frame(`F|${key}|${q}|${top ? 1 : 0}`, pick, () => {
    const s = pixelsOf(base), p = pic(s.w, s.h), { top: y0, foot } = spanOf(base), tones = []; p.fine = s.fine; p.sink = s.sink;
    for (const c of s.px) if (c >>> 24 > 200) tones.push(luma(c));
    tones.sort((a, b) => a - b); const lo = tones[Math.floor(tones.length * 0.05)] ?? 0, hi = tones[Math.floor(tones.length * 0.95)] ?? 255;
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const c = s.at(x, y); if (!c) continue;
      const u = (foot - y) / Math.max(1, foot - y0), h = top ? 1 - u : u, d = (q / BURN_STEPS) * 1.24 - 0.12 + (vnoise(x / 4, y / 5, 71) - 0.5) * 0.24 - h;   // d: cuánto hace que pasó el fuego por acá
      if (d < -0.1 || c >>> 24 <= 200) { p.put(x, y, c); continue; }
      const t = Math.max(0, Math.min(5, Math.round((luma(c) - lo) / Math.max(1, hi - lo) * 5)));
      const ember = d > -0.02 && d < 0.06 ? nz(x, y, 72) < 0.45 : d >= 0.06 && nz(x, y, 73) < 0.035;
      p.put(x, y, ember ? EMBER[Math.min(2, Math.floor(nz(x, y, 74) * 3))] : (d < 0.09 ? toasted : black)[Math.min(t, (d < 0.09 ? toasted : black).length - 1)]);
    }
    return p;
  });
}
const outline0 = (img, pick) => { const o = pixelsOf(img); return pick ? outlined(o.done(), PICK) : img; };
// Dónde empieza y termina un dibujo, y su ancho fila por fila: para saber de dónde salen las llamas (fire.js).
const spans = new WeakMap();
export function spanOf(img) {
  let o = spans.get(img); if (o) return o;
  const p = pixelsOf(img), L = [], R = []; let top = p.h, foot = 0;
  for (let y = 0; y < p.h; y++) { L[y] = p.w; R[y] = -1; for (let x = 0; x < p.w; x++) if (p.at(x, y) >>> 24 > 200) { if (x < L[y]) L[y] = x; R[y] = x; } if (R[y] >= 0) { if (y < top) top = y; foot = y; } }
  spans.set(img, o = { w: p.w, h: p.h, top, foot, L, R }); return o;
}
export const burningTree = (shape, leaves, v, hive, f, top, pick = false) => burningFrame(`T|${shape}|${leaves}|${v}|${hive ? 1 : 0}`, treeFrame(shape, leaves, v, hive), f, top, pick, shape === 'saguaro' ? TOASTED : LEAF.scorch, shape === 'saguaro' ? CINDER : LEAF.char);
export const burningBush = (n, look, v, f, pick = false) => burningFrame(`BB|${n}|${look}|${v}`, berryBushFrame(n, look, v), f, false, pick, LEAF.scorch, LEAF.char);

// Sombra en el suelo, corrida hacia el sureste. Con la copa pelada, apenas la del tronco y las ramas.
export const shadowFrame = (shape, bare) => kept(`S|${shape}|${bare}`, () => {
  const rx = shape === 'ceiba' || shape === 'baobab' ? 19 : shape === 'fern' ? 9 : shape === 'acacia' ? 15 : shape === 'birch' ? 9 : shape === 'palm' || shape === 'date' ? 8 : shape === 'saguaro' ? 7 : 12, ry = 4, c = cv(rx * 2 + 4, ry * 2 + 4), x = c.getContext('2d');
  x.fillStyle = bare ? 'rgba(24,26,66,0.15)' : 'rgba(18,24,52,0.3)';
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++) if (Math.hypot((i + 0.5 - rx - 2) / rx, (j + 0.5 - ry - 2) / ry) + (nz(i / 3 | 0, j / 2 | 0, 31) - 0.5) * 0.3 < 1) x.fillRect(i, j, 1, 1);
  return c;
});

// ---- brotes, tocones y quemados (el pie en la fila de abajo menos dos) ----
const DIRT = [[84, 58, 34, 120], [122, 90, 58, 100], [106, 76, 48, 100]].map(([r, g, b, a]) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0);
const ASH = [[60, 54, 52, 118], [110, 102, 98, 108], [142, 134, 130, 98]].map(([r, g, b, a]) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0);
function spill(p, cx, cy, rx, ry, C) {                                       // tierra o ceniza que se deshace en el pasto
  for (let y = Math.floor(cy - ry - 1); y <= cy + ry + 1; y++) for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
    const d = Math.hypot((x + 0.5 - cx) / rx, (y + 0.5 - cy) / ry) + (nz(x >> 1, y, 12) - 0.5) * 0.5; if (d < 1) p.put(x, y, C[d < 0.45 ? 0 : nz(x >> 1, y, 13) < 0.5 ? 1 : 2]);
  }
}
// stage 0: brote recién salido; 1: arbolito con la forma de su especie.
export const saplingFrame = (shape = 'oak', leaves = 'green0', stage = 0, pick = false) => frame(`Y|${shape}|${leaves}|${stage}`, pick, () => {
  const p = pic(32, 32), rnd = seeded(seedOf(shape, 5 + stage)), snow = leaves.endsWith('*'), bare = isBare(leaves), pal = LEAF[snow ? leaves.slice(0, -1) : leaves] ?? LEAF.green0, bark = barkOf(shape, leaves);
  spill(p, 16, 29, stage ? 6 : 5, 2, DIRT);
  const y0 = stage ? 15 : 22;
  if (shape === 'pine') {
    p.put(16, 29, bark[2]); p.put(16, 28, bark[2]);
    const hgt = stage ? 17 : 8, n = stage ? 3 : 2;
    for (let y = 0; y < hgt; y++) { const f = y / hgt, half = (1 - Math.abs((f * n) % 1 - 1) * 0.55) * (0.6 + f * (stage ? 5.6 : 3)); for (let x = Math.round(16.5 - half); x < 16.5 + half; x++) p.put(x, 28 - hgt + y, snow && (f * n) % 1 < 0.35 && x < 18 ? SNOW[4] : pal[Math.max(0, Math.min(5, Math.round(3.6 - (x - 16) * 0.55 - ((f * n) % 1 > 0.75 ? 1.3 : 0) - ((f * n) % 1 < 0.2 && y > 2 ? 1.2 : 0))))]); }
    return p;
  }
  if (shape === 'saguaro') {                                              // el cactus nuevo es una bola con espinas, y después una columna
    const h = stage ? 5 : 3, H = stage ? 11 : 5; for (let y = 0; y < H; y++) { const w = Math.round(y < h ? h * Math.sqrt(1 - ((h - y - 0.5) / h) ** 2) : h) || 1; for (let i = -w; i < w; i++) p.put(16 + i, 29 - H + y, (i + 60) % 3 === 0 && y % 3 === 1 ? SPINE[0] : CACTUS[Math.max(0, Math.min(5, Math.round(3 - i / h * 1.7 - ((i + 60) % 3 === 2 ? 1 : 0))))]); }
    return p;
  }
  if (shape === 'palm' || shape === 'date' || shape === 'banana' || shape === 'fern') { for (const [dx, len] of stage ? [[-1, 8], [1, 8], [-0.5, 9], [0.5, 9], [0.05, 8]] : [[-0.8, 4], [0.8, 4], [0.1, 5]]) for (let t = 0; t <= len; t += 0.5) { const x = 16 + dx * t, y = 28 - t * (1.5 - Math.abs(dx) * 0.4) + t * t * 0.09; p.put(Math.round(x), Math.round(y), pal[t > len * 0.5 ? 4 : 3]); p.put(Math.round(x), Math.round(y) + 1, pal[1]); } return p; }
  for (let y = y0 + 3; y <= 29; y++) { p.put(16, y, bark[y < y0 + 6 ? 1 : 3]); if (stage && y > y0 + 8) p.put(17, y, bark[1]); }
  if (bare) { for (const [y, a] of [[y0 + 7, -2.2], [y0 + 5, -0.9], [y0 + 4, -1.6]]) bough(p, rnd, 16, y, a, stage ? 6 : 3, 1, stage, BARK.twig, 0.45, 0.05); p.fine = y0 + 8; settleSnow(p, 0.5, 0); return p; }
  if (stage) crown(p, shape === 'birch' ? [[16, 18, 4, 5], [16, 12, 3, 5]] : shape === 'acacia' ? [[16, 14, 8, 2.6], [15, 11, 5, 2.4]] : [[16, 19, 6, 4], [12, 16, 4, 4], [20, 15, 4, 4], [16, 11, 4, 4]], pal, rnd, { tuft: 'small', gap: 1.8, top: 7, bottom: 23 });
  else for (const [x, y, s] of [[14, 24, -1], [18, 23, 1], [15, 21, -1], [17, 20, 1], [16, 18, 0]]) { p.put(x, y, pal[4]); p.put(x + s, y, pal[s < 0 ? 5 : 3]); p.put(x + (s < 0 ? 0 : -0) + 0, y + 1, pal[2]); }
  return p;
});
const CUT = P('a87848 c89a60 e0ba80 f0d6a2');
// Cactus gigante roto: el pie quebrado y el pedazo que cayó al lado. Por dentro es pulpa clara y mojada, con un anillo de varas de madera, sin
// anillos de árbol ni raíces. dry: pasaron los días, la pulpa se secó y asoman las varas. v: de qué lado quedó el pedazo.
const RIBS = P('6a5644 94795a baa07a'), PULP = P('7f9a5c a9c07a cfdb9c e8ecc0'), HUSK = P('3a302a 5a4a3a 7c6a50 9a8766 b8a682');
function brokenCactus(v, dry) {
  const p = pic(40, 20), cx = 20, side = v ? -1 : 1, skin = dry ? HUSK : CACTUS, at = (x, y, c) => p.put(side > 0 ? x : 2 * cx - 1 - x, y, c);
  spill(p, 20 + side * 5, 17, 14, 2, DIRT);
  const tone = (u, rib) => skin[Math.max(0, Math.min(skin.length - 1, Math.round(3 - u * side * 1.7 - (rib === 2 ? 1.15 : rib === 0 ? 0.35 : 0))))];
  for (let i = -4; i < 4; i++) {                                          // el pie: costillas verdes y el borde quebrado, más alto de un lado
    const u = (i + 0.5) / 4, rib = (i + 60) % 3, top = 8 + [0, -2, 0, 1, 0, 2, 1, 3][i + 4], foot = 17 - (Math.abs(i + 0.5) > 3 ? 1 : 0);
    for (let y = top; y <= foot; y++) at(cx + i, y, y < top + 2 && Math.abs(u) < 0.9 ? (dry ? HUSK[y === top ? 1 : 0] : PULP[y === top ? 3 : i > 1 ? 1 : 2]) : dry && rib !== 2 && y < 13 ? RIBS[rib ? 1 : 2] : !dry && rib === 0 && (y * 5 + i * 7) % 11 < 3 ? SPINE[u < 0.2 ? 0 : 1] : tone(u, rib));
  }
  for (const [i, h] of [[-3, 2], [-1, 3], [2, 2]]) for (let q = 0; q < h + (dry ? 2 : 0); q++) at(cx + i, 8 + (i > 0 ? 1 : 0) - q, RIBS[q ? 2 : 1]);   // las varas que asoman
  for (let x = 26; x <= 37; x++) for (let q = 0; q < 6; q++) {              // el pedazo tirado, con la punta redonda y la pulpa del lado roto
    const end = 37 - [2, 1, 0, 0, 1, 2][q], from = 26 + [1, 0, 1, 0, 0, 1][q]; if (x > end || x < from) continue;
    const y = 12 + q, rib = q % 3, gap = dry && rib === 2 && x < 33; if (gap) continue;
    at(x, y, !dry && x < from + 2 && q > 0 && q < 5 ? PULP[q < 3 ? 3 : 1] : dry && x < 32 ? RIBS[q < 2 ? 2 : q < 4 ? 1 : 0] : !dry && rib === 1 && (x * 5 + q) % 11 < 3 ? SPINE[q < 3 ? 0 : 1] : skin[Math.max(0, Math.min(skin.length - 1, Math.round(4.2 - q * 0.6 - (rib === 2 ? 1 : 0))))]);
  }
  if (!dry) for (const [x, y] of [[25, 17], [24, 18], [15, 18], [28, 18]]) at(x, y, PULP[1]);   // pedacitos de pulpa
  return p;
}
// Lo que queda de un árbol cortado o quebrado. La palmera, el helecho y el bananero no son de madera con anillos: por dentro son fibra o vainas.
const FIBER = P('6a4c34 8e6c48 b08e60 ccae7c'), SHEATH = P('6e8a4a 9cb06a ccd49a eceac4');
export const stumpFrame = (shape = 'oak', snow = false, pick = false, v = 0) => frame(`K|${shape}|${snow}|${v}`, pick, () => {
  if (shape === 'saguaro') return brokenCactus(v & 1, v > 1);
  const soft = shape === 'palm' || shape === 'date' || shape === 'fern', stalk = shape === 'banana';
  const p = pic(32, 20), bark = barkOf(shape), thin = shape === 'birch' || shape === 'palm' || shape === 'acacia' || shape === 'banana' || shape === 'date' || shape === 'fern', rx = thin ? 4.2 : 5.6, cy = 9;
  spill(p, 16.5, 17, rx + 5, 2, DIRT);
  if (!soft && !stalk) for (const [a, b, d, e] of [[-1, 14, -6, 17], [1, 14, 6, 17], [-0.4, 15, -2.6, 18], [0.5, 15, 2.6, 18]]) for (let t = 0; t <= 1; t += 0.14) { const x = 16.5 + (a * rx * (1 - t) + d * t), y = b + (e - b) * t; p.put(Math.round(x), Math.round(y) - 1, bark[a < 0 ? 3 : 2]); p.put(Math.round(x), Math.round(y), bark[1]); }
  for (let y = cy; y <= 16; y++) for (let x = Math.round(16.5 - rx); x < 16.5 + rx; x++) {
    const u = (x + 0.5 - 16.5) / rx; if (y > 16 - u * u * 2) continue;
    p.put(x, y, soft && y % 3 === 0 ? bark[u < 0 ? 2 : 1] : shape === 'birch' && nz(x >> 1, y, 8) < 0.2 ? INKY : bark[Math.max(0, Math.min(4, Math.round(2.5 - u * 1.5 - (nz(x, 1, 21) < 0.4 ? 1 : 0))))]);
  }
  for (let y = 5; y <= 13; y++) for (let x = 9; x <= 24; x++) {               // el corte: anillos, con luz a la izquierda
    const d = Math.hypot((x + 0.5 - 16.5) / rx, (y + 0.5 - cy) / 2.8); if (d > 1) continue;
    const ring = Math.floor(d * (thin ? 4 : 5) + 0.3) % 2;
    p.put(x, y, d > 0.84 ? bark[x < 17 ? 4 : 2] : soft ? FIBER[Math.max(0, Math.min(3, (nz(x, y, 31) < 0.35 ? 0 : 2) + (x < 15 ? 1 : 0)))] : stalk ? SHEATH[ring ? 0 : x < 16 ? 3 : 2] : CUT[Math.max(0, Math.min(3, 2 - ring + (x < 15 ? 1 : 0) - (d < 0.18 ? 1 : 0)))]);
  }
  if (!soft && !stalk) for (let q = 0; q < 3; q++) p.put(17 + q, cy - (q >> 1), CUT[0]);             // la rajadura del secado
  if (snow) { for (let y = 5; y <= 12; y++) for (let x = 9; x <= 24; x++) { const d = Math.hypot((x + 0.5 - 16.3) / (rx + 0.4), (y + 0.5 - cy + 0.8) / 2.7); if (d < 1) p.put(x, y, SNOW[d > 0.7 && x > 17 ? 2 : y < 8 ? 4 : 3]); } return p; }
  const moss = LEAF.green1; for (const [x, y, t] of [[20, 14, 2], [19, 15, 3], [20, 15, 2], [21, 15, 1], [18, 16, 3], [20, 16, 1]]) if (!thin) p.put(x, y, moss[t]);
  for (const [a, b, w] of [[5, 16, 2], [26, 15, 2], [24, 18, 1], [8, 18, 1]]) for (let q = 0; q < w; q++) { p.put(a + q, b, (soft ? FIBER : stalk ? SHEATH : CUT)[2]); }   // astillas del hachazo
  return p;
});
// Árbol quemado en pie: ramas partidas y carbonizadas sobre su ceniza. hot: brasas en las grietas.
const EMBER = P('a8401a f08a30 ffd070');
export const snagFrame = (conifer, v = 0, hot = false, pick = false) => frame(`Q|${conifer ? 1 : 0}|${v}|${hot ? 1 : 0}`, pick, () => {
  const p = pic(32, 48), rnd = seeded(seedOf('snag', v + (conifer ? 9 : 0))), C = BARK.char;
  spill(p, 16, 44.5, 11, 2.6, ASH);
  if (conifer) {
    for (let y = 12 + v * 2, k = v; y < 37; y += 3 + (k % 2), k++) bough(p, rnd, 16, y, k % 2 ? 0.25 : Math.PI - 0.25, 2.5 + (y - 8) * 0.17 * (0.6 + rnd() * 0.6), 1, 0, C, 0, 0);
    trunk(p, rnd, 16, 7 + v * 2, 45, 1.6, 5, C, 'scale');
  } else {
    bough(p, rnd, 14, 27, -2.2, 12, 3, 1, C, 0.4, 0.05); bough(p, rnd, 17, 26, -0.95, 12, 3, 1, C, 0.4, 0.05); bough(p, rnd, 16, 24, -1.6 + (v - 1) * 0.15, 7, 2, v === 1 ? 1 : 0, C, 0.4, 0);
    trunk(p, rnd, 16, 22, 45, 4, 6.4, C, 'scale');
  }
  if (hot) for (const [x, y] of [[16, 30], [15, 36], [17, 40], [15, 42], [16, 34]]) { p.put(x, y, EMBER[2]); p.put(x, y + 1, EMBER[1]); p.put(x + 1, y + 1, EMBER[0]); }
  return p;
});
// Tronco quemado caído (v 0 y 1) o solo la base astillada (v 2).
export const fallenSnagFrame = (v = 0, pick = false) => frame(`F|${v}`, pick, () => {
  const p = pic(32, 20), rnd = seeded(70 + v), C = BARK.char;
  if (v === 2) {
    spill(p, 16, 17, 8, 2.2, ASH);
    for (let x = 12; x <= 19; x++) { const top = 7 + Math.round(nz(x >> 1, 1, 33) * 6); for (let y = top; y <= 17; y++) p.put(x, y, y === top ? CUT[0] : C[Math.max(0, Math.min(4, Math.round(3.4 - (x - 12) * 0.42 - (nz(x, y / 3 | 0, 5) < 0.4 ? 1 : 0))))]); }
    return p;
  }
  const x0 = v ? 9 : 4, x1 = v ? 24 : 27; spill(p, (x0 + x1) / 2, 17, (x1 - x0) / 2 + 3, 2.4, ASH);
  bough(p, rnd, x0 + 8, 12, -1.9, 5, 1, 0, C); if (!v) bough(p, rnd, x0 + 15, 12, -1.1, 6, 1.4, 0, C);
  for (let x = x0; x <= x1; x++) for (let q = 0; q < 5; q++) { const y = 12 + q - (v ? Math.round((x - x0) / 14) : 0); if (x > x1 - 2 && nz(x, q, 4) < 0.5) continue; p.put(x, y, C[Math.max(0, Math.min(4, Math.round(3.8 - q * 0.8 - (nz(x / 3 | 0, q, 6) < 0.35 ? 1 : 0))))]); }
  for (let q = 0; q < 5; q++) p.put(x0, 12 + q, q === 0 || q === 4 ? C[1] : CUT[q === 2 ? 0 : 1]);
  return p;
});

// Cactus gigante quemado, ya caído: la pulpa se deshizo y asoman las varas de madera que lo sostenían.
export const fallenCactusFrame = (v = 0, pick = false) => frame(`FC|${v}`, pick, () => {
  const p = pic(32, 20), C = CINDER, x0 = v ? 8 : 4, x1 = v ? 25 : 28; spill(p, 16, 17, (x1 - x0) / 2 + 3, 2.4, ASH);
  for (let x = x0; x <= x1; x++) for (let q = 0; q < 6; q++) {
    const bare = x > x1 - 7 + nz(q, v, 8) * 4, end = x > x1 - nz(q, v, 9) * 4; if (end || (bare && q % 2)) continue;
    p.put(x, 11 + q, bare ? RIBS[q < 2 ? 2 : q < 4 ? 1 : 0] : C[Math.max(0, Math.min(4, Math.round(3.9 - q * 0.6 - (q % 2 ? 1.1 : 0) - (nz(x / 3 | 0, q, 6) < 0.25 ? 0.8 : 0))))]);
  }
  for (let q = 1; q < 5; q++) p.put(x0 - 1, 11 + q, C[q % 2 ? 1 : 3]);
  return p;
});

// ---- arbusto de bayas (lienzo de 32x24, el pie en la fila 21; la mata ocupa unos 20x13: poco más de una casilla) ----
// n: racimos maduros que le quedan de verdad. En la nieve se le caen casi todas las hojas; lo que no comieron sigue colgado.
const BERRY = P('7a1a36 b3263a e04a50 ffc4bc'), BERRY_AT = [[11, 13], [18, 11], [15, 16], [21, 16], [8, 17]];
const BUSH = [LEAF.green0, LEAF.green1, P('3a3a34 5a5232 82703a a88c44 c8a856 e2cc84')];                            // la tercera: hojas secas que quedan en la nieve
export const berryBushFrame = (n, look = 1, v = 0, pick = false) => frame(`BB|${n}|${look}|${v}`, pick, () => {
  const p = pic(32, 24), rnd = seeded(4242 + v * 31);
  if (look === 3) {
    for (const [x, a] of [[13, -2.5], [15, -2.05], [16, -1.6], [17, -1.1], [19, -0.65]]) bough(p, rnd, x, 21, a, 5 + rnd() * 2, 1.3, 1, BARK.twig, 0.42, 0.04);
    p.fine = 20; settleSnow(p, 0.5);
    for (let k = 0; k < 7; k++) { const x = 8 + Math.floor(rnd() * 16), y = 12 + Math.floor(rnd() * 7); if (p.at(x, y)) { p.put(x, y, BUSH[2][3]); p.put(x + 1, y, BUSH[2][1]); } }
  } else {
    for (const x of [14, 18]) p.put(x, 21, BARK.oak[1]);
    const w = v === 1 ? 1 : 0;
    crown(p, [[16, 17, 7.5, 3.8], [10 + w, 17.2, 4, 3.6], [22 - w, 17.2, 4, 3.6], [13, 13.5, 4.5, 3.8], [19, 13 + w, 4.5, 3.8]], BUSH[look], rnd, { tuft: 'small', gap: 2.1, top: 8, bottom: 24 });
  }
  for (let k = 0; k < Math.min(n, 5); k++) for (const [i, j] of [[0, 0], [2, 1]]) {   // racimo: dos bayas redondas
    const x = BERRY_AT[k][0] + i + (v === 2 ? 1 : 0), y = BERRY_AT[k][1] + j;
    p.put(x, y, BERRY[i ? 2 : 3]); p.put(x + 1, y, BERRY[1]); p.put(x, y + 1, BERRY[1]); p.put(x + 1, y + 1, BERRY[0]);
  }
  return p;
});
// Arbusto quebrado por la ola: los tallos cortos, con la punta clara donde se partieron, y unas hojas caídas. mend: rebrotando.
export const tornBushFrame = (mend, look = 1, v = 0, pick = false) => frame(`BT|${mend ? 1 : 0}|${look}|${v}`, pick, () => {
  const p = pic(32, 24), rnd = seeded(311 + v * 17), g = BUSH[look === 3 ? 2 : look], C = BARK.oak; spill(p, 16, 20, 7, 1.8, DIRT);
  for (const [x, a, h] of [[12, -2.2, 4], [14, -1.8, 6], [16, -1.5, 4.5], [18, -1.2, 6.5], [20, -0.8, 4]]) { const L = h + rnd() * 2, X = Math.round(x + Math.cos(a) * L), Y = Math.round(20 + Math.sin(a) * L); for (let t = 0; t <= L; t += 0.5) { const X = Math.round(x + Math.cos(a) * t), Y = Math.round(20 + Math.sin(a) * t); p.put(X, Y, C[3]); p.put(X + 1, Y, C[1]); } p.put(X, Y - 1, CUT[3]); p.put(X + 1, Y, CUT[1]); }
  for (let k = 0; k < 9; k++) { const x = 6 + Math.floor(rnd() * 20), y = 18 + Math.floor(rnd() * 4); p.put(x, y, g[k % 2 ? 3 : 4]); p.put(x + 1, y, g[2]); }   // hojas en el suelo
  if (mend) for (let k = 0; k < 12; k++) { const x = 9 + Math.floor(rnd() * 14), y = 12 + Math.floor(rnd() * 7); p.put(x, y, g[4]); p.put(x + 1, y, g[3]); p.put(x, y + 1, g[2]); p.put(x + 1, y - 1, g[5]); }
  p.fine = 17; return p;
});
export const burntBushFrame = (sprout, pick = false) => frame(`BX|${sprout ? 1 : 0}`, pick, () => {
  const p = pic(32, 24), rnd = seeded(88), g = LEAF.green0;
  spill(p, 16, 20, 7, 2, ASH);
  for (const [x, a] of [[14, -2.35], [16, -1.7], [18, -0.9]]) bough(p, rnd, x, 21, a, 5.2, 1.5, 1, BARK.char, 0.5, 0.06);
  p.fine = 17;
  if (sprout) for (const [x, y] of [[12, 18], [14, 17], [18, 18], [20, 17], [16, 19]]) { p.put(x, y, g[4]); p.put(x + 1, y, g[3]); p.put(x, y + 1, g[2]); p.put(x + 1, y - 1, g[5]); }
  return p;
});

// ---- de lejos: el mismo dibujo a la mitad (8 puntos por casilla, el grano del suelo) ----
// De cada cuadrito de 2x2 queda un color que ya estaba (el que más se repite), así no se ensucian los tonos.
const halves = new WeakMap();
export function half(img) {
  let c = halves.get(img); if (c) return c;
  const w = img.width >> 1, h = img.height >> 1, s = new Uint32Array(readPixels(img.getContext('2d')).data.buffer), p = pic(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const q = [0, 1, img.width, img.width + 1].map(o => s[y * 2 * img.width + x * 2 + o]), full = q.filter(v => v >>> 24 > 30);
    if (full.length < 2) continue;
    p.px[y * w + x] = full.find((v, k) => full.findIndex(o => alike(o, v)) !== k) ?? full[full.length >> 1];
  }
  halves.set(img, c = p.done()); return c;
}
