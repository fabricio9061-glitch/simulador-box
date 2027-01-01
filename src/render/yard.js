// Lo que la aldea pone al aire libre: campamento, fogones, carreta, pozo, plaza, muelles y barcos. Materiales y piezas, en
// build-kit.js. Medidas que usan otros archivos y no cambian: campamento 64x48, carreta 40x32, plaza 80x80, fogón 32x32
// (centro en 16, 24), pozo 20x26, y el punto de apoyo de muelles y barcos.
import { MEAT_GOODS } from '../data/meats.js';
import { Art, M, dye, made, nz, rubble, crate, barrel, sack, boulder, timber, blaze, ring, roundLight, tiles } from './build-kit.js?v=902';
import { vnoise } from './noise.js';

const pit = (a, cx, cy, rx, ry, n, w, lit, f, W, H) => {
  const st = ring(cx, cy, rx, ry, n, w), put = ([x, y, s, k]) => boulder(a, x, y, w, 3, k, lit && s <= 0 ? 0.5 : 0);
  for (const s of st) if (s[2] <= 0) put(s);
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) { const e = ((x + 0.5 - cx) / (rx - 1)) ** 2 + ((y + 0.5 - cy) / (ry - 0.6)) ** 2, n1 = vnoise(x / 2, y / 1.4, 51); if (e <= 1) a.put(x, y, lit && e < 0.75 ? M.fire : M.coal, lit && e < 0.75 ? (n1 > 0.62 ? 2.6 : n1 > 0.45 ? 1.3 : 0) : n1 > 0.55 ? 4 : 2.6 - e); }
  a.line(cx - rx * 0.62, cy + 1, cx + rx * 0.62, cy - 2, lit ? M.bark : M.coal, 2.4, 1, 2); a.line(cx - rx * 0.62, cy - 2, cx + rx * 0.62, cy + 1, lit ? M.bark : M.coal, lit ? 3.6 : 3, 1, 2);
  if (lit) blaze(a, cx, cy, W, H, f);
  for (const s of st) if (s[2] > 0) put(s);
};
export const firePitFrame = (lit, f = 0) => made(`PIT|${lit ? f : 'x'}`, () => { const a = new Art(32, 32); pit(a, 16, 24, 11, 4.6, 12, 5, lit, f, 12, 18); return a.done(); });
export const bonfire = f => made(`FIRE|${f}`, () => { const a = new Art(32, 32); pit(a, 16, 26, 9, 3.6, 10, 4, true, f, 11, 17); return a.done(); });   // la fogata junto al castillo

// ---- campamento: carpa de lona, fogata, tronco para sentarse y provisiones ----
export const campFrame = (f, snow = 0, lit = true) => made(`CAMP|${lit ? f : 'x'}|${snow}`, () => campArt(f, lit).done(snow, 5));   // lit: false si la apagó la gran ola
export function campArt(f, lit = true) {
  const a = new Art(64, 48), fold = (x, y, u, v, k) => a.put(x, y, M.cloth, k + (vnoise(u / 2.4, v / 9, 15) - 0.5) * 1.6);
  a.poly([[38, 10], [48, 6], [61, 27], [51, 31]], (x, y) => { const v = y - 10 + (x - 38) * 0.4; fold(x, y, x - v * 0.55, v, 2.6 - v * 0.04); if (v < 14) { const i = a.i(x, y); a.top[i] = 1; } });   // el faldón en sombra
  a.poly([[38, 10], [51, 31], [25, 31]], (x, y) => fold(x, y, (x - 38) * 14 / (y - 6), y, 4 - Math.abs(x - 36) * 0.05));
  a.poly([[38, 14], [43, 31], [33, 31]], (x, y) => a.put(x, y, M.dark, y > 28 ? 2 : 1));   // la entrada, con las solapas recogidas
  a.line(37, 14, 30, 30, M.cloth, 5, 2, 1); a.line(39, 14, 45, 30, M.cloth, 2, 2, 1); a.box(31, 25, 3, 1, M.rope, 2); a.box(42, 25, 3, 1, M.rope, 1.6);
  a.line(38, 9, 48, 5, M.cloth, 4.6, 1, 1); a.line(51, 31, 61, 27, M.cloth, 1); a.box(37, 6, 2, 5, M.beam, 3); a.box(48, 3, 1, 4, M.beam, 2.4);
  a.line(25, 31, 19, 34, M.rope, 2); a.box(18, 33, 2, 2, M.beam, 3);
  crate(a, 49, 32, 9, 8, 4); crate(a, 52, 24, 7, 6, 3); sack(a, 42, 32);
  timber(a, 22, 38, 15);
  pit(a, 12, 40, 9, 3.6, 10, 4, lit, f, 10, 15);
  return a;
}

// ---- carreta del mercader: caja de tablas, toldo a rayas sobre arcos, ruedas con rayos y la vara ----
export const cartFrame = (snow = 0) => made(`CART|${snow}`, () => {
  const a = new Art(40, 32), R = dye('#c43c48');
  const wheel = (wx, wy, k) => { for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = Math.hypot(x, y); if (d > 5.3) continue; const spoke = x === 0 || y === 0 || Math.abs(x) === Math.abs(y); if (d > 3.7) a.put(wx + x, wy + y, M.wood, k + (x + y < -2 ? 1.2 : x + y > 3 ? -1.4 : 0)); else if (spoke) a.put(wx + x, wy + y, M.wood, k + 0.6); else a.put(wx + x, wy + y, M.dark, 1); } a.box(wx, wy, 1, 1, M.iron, 4); };
  wheel(15, 22, 1.2); wheel(31, 22, 1.2);
  a.poly([[31, 15], [36, 13], [36, 20], [31, 22]], (x, y) => a.put(x, y, M.wood, 1.4));
  for (let y = 15; y < 22; y++) for (let x = 5; x < 31; x++) a.put(x, y, M.wood, (y === 15 ? 4.4 : (y - 15) % 3 === 0 ? 1.6 : 3 + (nz(x >> 2, y / 3 | 0, 4) - 0.5) * 1.3) - (y === 21 ? 0.8 : 0));
  for (const x of [5, 17, 30]) { a.box(x, 15, 1, 7, M.beam, 2); a.put(x, 16, M.iron, 4); }
  for (let th = Math.PI; th >= 0; th -= 0.02) { const d = (1 - Math.cos(th)) / 2, h = Math.sin(th) * 10; for (let x = 6; x <= 30; x++) { const X = Math.round(x + 5 * d), Y = Math.round(15 - h - 2 * d - Math.sin((x - 6) / 8 * Math.PI) ** 2 * 0.6); a.roof(X, Y, ((x - 6) / 4 | 0) % 2 ? M.cloth : R, 1.4 + (th > 1.1 && th < 2.5 ? 2.8 : th > 0.6 ? 1.6 : 0.4) + (nz(x, 2, 7) - 0.5) * 0.8); } }
  a.poly([[31, 15], [32, 10], [34, 7], [36, 10], [36, 13]], (x, y) => a.put(x, y, M.dark, 1)); a.box(32, 12, 3, 2, M.rope, 3); a.box(33, 11, 2, 1, M.wood, 4);   // la carga asoma
  a.box(36, 19, 4, 1, M.wood, 3); a.box(39, 18, 1, 2, M.wood, 2);
  wheel(10, 23, 3); wheel(26, 23, 3);
  return a.done(snow, 4);
});

// ---- la manta del comerciante (ai/jobs/trade-jobs.js): una tela tejida en el suelo con lo que trajo, hasta tres clases de cosas ----
const DISH = { hide: ['hide', '#9c6a44'], coat: ['hide', '#6e5a50'], wool: ['wool', '#e8e0d0'], cotton: ['wool', '#f4f0e8'], feather: ['wool', '#c8ccd4'], iron: ['rock', '#8a7c78'], gold: ['rock', '#e0b448'], stone: ['rock', '#9d9fa4'], obsidian: ['rock', '#3e3a58'], coal: ['rock', '#33313c'], brick: ['rock', '#b05c42'], pot: ['jar', '#b8683e'], honey: ['jar', '#d8983a'], oil: ['jar', '#c8a24a'], blubber: ['jar', '#ecd6bc'], milk: ['jar', '#eae6da'], fish: ['fish', '#8aa6b8'], meat: ['meat', '#b04a42'], dmeat: ['meat', '#8c4a36'], ...Object.fromEntries(Object.entries(MEAT_GOODS).map(([k, g]) => [k, ['meat', g.color]])), fat: ['meat', '#ecd6bc'] };
const LONG = new Set(['axe', 'pick', 'saxe', 'spick', 'hoe', 'ihoe', 'bhoe', 'whoe', 'spear', 'bow', 'arrow', 'rod', 'knife', 'bones', 'cord', 'net']);
const shape = k => (k === 'wood' ? 'log' : LONG.has(k) ? 'tool' : DISH[k]?.[0] ?? 'food');
const HEAP = {
  log: a => { timber(a, 0, 5, 8, 3); timber(a, 1, 2, 7, 3.4); }, tool: a => { a.line(0, 7, 6, 2, M.beam, 3.6); a.line(1, 3, 7, 7, M.beam, 3); a.box(6, 1, 2, 2, M.iron, 4); a.box(0, 2, 2, 2, M.iron, 3.4); },
  hide: (a, r) => { for (let j = 0; j < 3; j++) { a.box(0, 7 - j * 2, 8, 2, r, 3.6 - j * 0.1); a.box(0, 8 - j * 2, 8, 1, r, 1.8); a.box(7, 7 - j * 2, 1, 1, r, 2.4); } a.box(1, 2, 6, 1, r, 4.4); a.box(3, 2, 1, 7, M.rope, 4); }, wool: (a, r) => { boulder(a, 0, 4, 5, 5, 1, 0, r); boulder(a, 3, 5, 5, 4, 1, 0, r); boulder(a, 2, 2, 5, 4, 2, 0, r); },
  rock: (a, r) => { boulder(a, 0, 5, 4, 4, 1, 0, r); boulder(a, 4, 5, 4, 4, 2, 0, r); boulder(a, 2, 2, 4, 4, 3, 0, r); }, jar: (a, r) => { for (const x of [0, 4]) { a.box(x, 4, 4, 4, r, 3); a.box(x, 4, 1, 4, r, 4.2); a.box(x + 3, 4, 1, 4, r, 1.8); a.box(x + 1, 3, 2, 1, r, 2.2); a.box(x, 2, 4, 1, r, 4); a.box(x + 1, 8, 2, 1, r, 1.6); } },
  fish: (a, r) => { for (const y of [3, 6]) { a.box(1, y, 5, 2, r, 3.4); a.box(1, y + 1, 5, 1, r, 4.6); a.box(0, y, 1, 1, r, 2.6); a.box(6, y, 1, 1, r, 2.4); a.box(7, y - 1, 1, 3, r, 2.8); a.put(1, y, M.dark, 1); } }, meat: (a, r) => { for (const [x, y] of [[0, 5], [3, 2]]) { a.box(x, y, 4, 3, r, 3); a.box(x, y, 4, 1, r, 4.2); a.box(x, y + 2, 4, 1, r, 1.8); a.box(x + 4, y + 1, 1, 1, M.white, 4); } },
  food: a => { for (const x of [0, 4]) { a.box(x, 5, 4, 3, M.straw, 2.6); a.box(x, 5, 4, 1, M.straw, 4.2); a.box(x, 7, 4, 1, M.straw, 1.4); } for (const [x, y] of [[0, 4], [2, 4], [1, 3], [5, 4], [7, 4], [6, 3]]) a.put(x, y, M.red, 4); },
};
export const wareFrame = (kinds, color) => made(`WARE|${kinds.join()}|${color}`, () => {
  const a = new Art(40, 18), R = dye(color);
  a.poly([[4, 4], [38, 4], [36, 17], [2, 17]], (x, y) => { const v = y - 4, band = v === 1 || v === 11, end = x < 5 - v * 0.16 || x > 36.4 - v * 0.16; a.put(x, y, band || end ? M.cloth : R, (band || end ? 3 : 2.3) + (vnoise(x / 3, y / 2, 21) - 0.5) * 0.9 + (v === 0 ? 0.6 : v === 12 ? -1 : 0)); });
  for (let x = 2; x < 36; x += 2) a.put(x, 17, M.rope, 3);                  // los flecos
  kinds.slice(0, 3).forEach((k, i) => { a.ox = (kinds.length === 1 ? 16 : kinds.length === 2 ? 9 + i * 14 : 5 + i * 11); a.oy = 5; for (let x = 1; x < 9; x++) { const n = a.i(x, 9); if (n >= 0 && a.r[n]) a.t[n] -= 1.2; } HEAP[shape(k)](a, DISH[k] ? dye(DISH[k][1]) : null); }); a.ox = a.oy = 0;
  return a.done();
});

// Lo que hay sobre el mostrador del puesto de mercado (houses.js: market): hasta cuatro montones, dos a cada lado del que atiende. Mismo lienzo que el puesto.
export const stallWares = kinds => made(`STALL|${kinds.join()}`, () => {
  const a = new Art(64, 64);
  kinds.forEach((k, i) => { if (!k) return; a.ox = [10, 18, 34, 26][i]; a.oy = [39, 39, 39, 41][i]; HEAP[shape(k)](a, DISH[k] ? dye(DISH[k][1]) : null); }); a.ox = a.oy = 0;
  return a.done();
});

// ---- pozo: brocal redondo de piedra con agua honda, dos postes, techito de tejas, rodillo con soga y balde ----
export const wellFrame = (snow = 0) => made(`WELL|${snow}`, () => wellArt().done(snow, 3));
export function wellArt() {
  const a = new Art(20, 26);
  for (let y = 16; y < 26; y++) for (let x = 1; x < 19; x++) { const u = (x + 0.5 - 10) / 8.6; if (Math.abs(u) >= 1) continue; const c = Math.sqrt(1 - u * u) * 2; if (y + 0.5 < 15 + c || y + 0.5 > 23.6 + c) continue; rubble(a, x, y, Math.asin(u) * 9 + 30, y - 15 - c, roundLight(u) - (y > 23 ? 0.8 : 0), M.stone, 12); }
  for (let y = 13; y < 18; y++) for (let x = 1; x < 19; x++) { const u = (x + 0.5 - 10) / 8.6, v = (y + 0.5 - 15.4) / 2.4, d = u * u + v * v; if (d < 1) a.put(x, y, d < 0.5 ? (y > 15 ? M.slate : M.dark) : M.stone, d < 0.5 ? (y > 15 ? (x < 9 ? 3 : 1) : 0.4) : v < 0 ? 3.4 : 4.6 - u); }
  for (const x of [3, 15]) { a.box(x, 6, 1, 11, M.beam, 4.4); a.box(x + 1, 6, 1, 11, M.beam, 2); }
  a.box(5, 9, 10, 1, M.wood, 4); a.box(5, 10, 10, 1, M.wood, 2); a.box(8, 9, 4, 1, M.rope, 4.4); a.box(8, 10, 4, 1, M.rope, 2.4); a.box(17, 9, 2, 1, M.iron, 3); a.box(18, 9, 1, 3, M.iron, 2);
  a.box(10, 11, 1, 2, M.rope, 3.4); for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) a.put(8 + i, 13 + j, j === 1 ? M.iron : M.wood, (j ? 3.6 : 4.6) - i * 0.6);
  for (let r = 0; r < 7; r++) { const h = 2 + r * 1.35; for (let x = Math.round(10 - h); x < Math.round(10 + h); x++) tiles(a, x, r, x + (r > 3 ? 2 : 0), r, (x < 10 ? 4 : 2.4) - (r === 6 ? 1 : 0), M.tile); }
  a.box(9, 0, 2, 1, M.tile, 5); a.add(4, 7, 13, 1, -1);
  return a;
}

// ---- plaza: empedrado redondo de lajas gastadas; en el borde faltan piedras y entra el pasto ----
export const plazaFrame = () => made('PLAZA', () => {
  const a = new Art(80, 80), C = 40, seeds = new Map();
  const cell = (r, k) => { const key = r * 100 + k; let c = seeds.get(key); if (!c) { const n = Math.max(6, Math.round(2 * Math.PI * (r + 0.5) * 5.4 / 7.2)), q = ((k % n) + n) % n, ang = (q + 0.5 * (r & 1) + (nz(q, r, 41) - 0.5) * 0.5) / n * Math.PI * 2, d = (r + 0.5 + (nz(q, r, 42) - 0.5) * 0.4) * 5.4; seeds.set(key, c = { x: Math.cos(ang) * d, y: Math.sin(ang) * d, id: nz(q, r, 43), n, d, gone: (r === 6 && nz(q, r, 44) < 0.22) }); } return c; };
  for (let y = 0; y < 80; y++) for (let x = 0; x < 80; x++) {
    const X = x + 0.5 - C, Y = y + 0.5 - C, D = Math.hypot(X, Y); if (D > 39.5) continue;
    const ang = (Math.atan2(Y, X) + Math.PI * 2) % (Math.PI * 2), R = Math.floor(D / 5.4); let d1 = 99, d2 = 99, b = null;
    for (let r = Math.max(0, R - 1); r <= Math.min(6, R + 1); r++) { const n = cell(r, 0).n, k0 = Math.floor(ang / (Math.PI * 2) * n); for (let k = k0 - 1; k <= k0 + 1; k++) { const c = cell(r, k), d = Math.hypot(X - c.x, Y - c.y); if (c === b) continue; if (d < d1) { d2 = d1; d1 = d; b = c; } else if (d < d2) d2 = d; } }
    if (d1 > 5 || (D > 33 && d1 > 4.2)) continue;
    const joint = d2 - d1 < 0.9, u = X - b.x, v = Y - b.y;
    if (b.gone) { if (nz(x, y, 45) < 0.12) a.put(x, y, M.soil, 3.4); continue; }
    if (joint) { if (D > 34) { if (vnoise(x / 3, y / 3, 46) > 0.45) a.put(x, y, M.soil, 3); continue; } a.put(x, y, vnoise(x / 4, y / 4, 47) > 0.66 && D > 16 ? M.leaf : M.cobble, vnoise(x / 4, y / 4, 47) > 0.66 && D > 16 ? 2.6 : 1.8); continue; }
    a.put(x, y, D > 31 ? M.stone : M.cobble, (D > 31 ? 3.6 : D < 14 ? 2.6 : 3.2) + (b.id < 0.25 ? -0.8 : b.id > 0.75 ? 0.8 : 0) + (u + v * 1.4 < -2.4 ? 0.8 : u + v * 1.4 > 3 ? -0.7 : 0));
  }
  const bench = (x, y, w, h) => { for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) { const q = w > h ? j : i, l = w > h ? i : j; a.put(x + i, y + j, M.bark, [4.4, 3.4, 2.4, 1.2][q] + (vnoise(l / 3, q, 61) > 0.65 ? -0.7 : 0)); } a.add(x + 1, y + h, w, 1, -1.2); a.add(x + w, y + 1, 1, h, -1.2); if (w > h) a.box(x + w - 1, y, 1, 4, M.rope, 3); else a.box(x, y + h - 1, 4, 1, M.rope, 3); };
  bench(33, 10, 14, 4); bench(33, 66, 14, 4); bench(10, 33, 4, 14); bench(66, 33, 4, 14);
  return a.done();
});

// ---- muelle: pasarela de tablones sobre pilotes que entra al agua desde la orilla ----
// dir: hacia dónde está el agua (E, W, N, S); len: casillas de agua que cubre. Devuelve { c, u, ax, ay }: el dibujo, la capa de
// sombra y espuma que va debajo, y el punto que va sobre el centro de la casilla de tierra.
export const WET = 'rgba(12,32,52,0.32)', FOAM = 'rgba(225,240,250,0.75)';
export function plank(a, x, y, w, h, k) {                                             // una tabla: su tono, su veta y el centro gastado de tanto pisarla
  const n = nz(k, 7, 31), L = Math.max(w, h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const l = w > h ? i : j, q = w > h ? j : i; a.put(x + i, y + j, M.wood, 3.1 + (n - 0.5) * 1.6 + (Math.abs(l + 0.5 - L / 2) < L * 0.24 ? 0.5 : 0) + (vnoise(l / 2.5, k * 3 + q, 32) > 0.72 ? -0.8 : 0) - (q === (w > h ? h : w) - 1 ? 0.7 : 0)); }
}
export const pile = (a, U, x, y, h, wet) => { a.box(x, y, 1, h, M.beam, 3); a.box(x + 1, y, 1, h, M.beam, 1); if (wet) { a.box(x, y + h - 3, 2, 2, M.leaf, 1); a.box(x, y + h - 1, 2, 1, M.beam, 0); U(x - 1, y + h - 1, 4, 1, FOAM); } };
const bollard = (a, x, y) => { a.box(x, y, 2, 4, M.beam, 2); a.box(x, y, 2, 1, M.beam, 4.6); a.box(x, y + 1, 1, 3, M.beam, 3.4); };
const coil = (a, x, y) => { for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const d = Math.hypot(u, v); if (d <= 2.3) a.put(x + u, y + v, M.rope, d > 1.5 ? (u + v < 0 ? 4.4 : 2) : d > 0.7 ? 3.2 : 1); } };
export const under = (w, h) => { const u = document.createElement('canvas'); u.width = w; u.height = h; const x = u.getContext('2d'); return [u, (px, py, pw, ph, col) => { x.fillStyle = col; x.fillRect(px, py, pw, ph); }]; };
function pierE(len) {                                                          // pasarela hacia el este (la del oeste es su espejo)
  const A = 2, L = 8 + len * 16 - 3, D = L - A, WD = 10, H = 3, Q = 6, mx = 1, ty = 4, a = new Art(D + 4, ty + WD + H + Q + 2), [u, U] = under(a.w, a.h), x1 = mx + D - 1, wx = mx + 8 - A;
  U(wx, ty + WD + H, x1 + 2 - wx, Q - 1, WET);
  a.box(mx, ty, D, WD, M.dark, 1);
  for (let x = mx, k = 0; x <= x1; x += 4, k++) { const o = nz(k, 2, 33) < 0.3 ? 1 : 0; plank(a, x, ty - (nz(k, 4, 33) < 0.25 ? 1 : 0), Math.min(3, x1 - x + 1), WD + o, k); if (k % 2 === 0) { a.put(x + 1, ty + 1, M.iron, 1); a.put(x + 1, ty + WD - 2, M.iron, 1); } }
  a.box(mx, ty + WD, D, 1, M.beam, 4); a.box(mx, ty + WD + 1, D, 2, M.beam, 1.8);
  for (let x = x1 - 1; x >= wx + 1; x -= 8) pile(a, U, x, ty + WD + H - 1, Q, true);
  U(mx, ty + WD + H, Math.max(0, wx - mx), 1, 'rgba(60,40,20,0.3)');
  bollard(a, x1 - 1, ty - 3); bollard(a, x1 - 1, ty + WD - 4); coil(a, x1 - 6, ty + 3);
  return { c: a.done(), u, ax: mx - A, ay: ty + WD / 2 + H };
}
function pierNS(len, south) {
  const A = 2, L = 8 + len * 16 - 3, D = L - A, WD = 10, H = 3, Q = 6, mx = 3, ty = 5, a = new Art(WD + 7, ty + D + H + Q + 2), [u, U] = under(a.w, a.h), y1 = ty + D - 1;
  const wet = south ? y => y >= ty - A + 8 : y => y < ty + L - 8;
  for (let y = ty + 2; y <= y1 + H; y++) if (wet(y)) U(mx + WD, y, 2, 1, WET);
  for (let y = south ? y1 - 4 : ty + 3; south ? y >= ty : y <= y1; y += south ? -8 : 8) if (wet(y)) { pile(a, U, mx - 2, y, H + 3, true); pile(a, U, mx + WD, y, H + 3, true); }
  a.box(mx, ty, WD, D, M.dark, 1);
  for (let y = ty, k = 0; y <= y1; y += 4, k++) { const o = nz(k, 2, 34) < 0.3 ? 1 : 0; plank(a, mx - o, y, WD + o + (nz(k, 4, 34) < 0.3 ? 1 : 0), Math.min(3, y1 - y + 1), k); if (k % 2 === 0) { a.put(mx + 1, y + 1, M.iron, 1); a.put(mx + WD - 2, y + 1, M.iron, 1); } }
  a.box(mx, y1 + 1, WD, 1, M.beam, 4); a.box(mx, y1 + 2, WD, H - 1, M.beam, 1.8);
  if (south) { U(mx, y1 + 1 + H, WD + 1, Q - 1, WET); pile(a, U, mx, y1 + H, Q, true); pile(a, U, mx + WD - 2, y1 + H, Q, true); bollard(a, mx, y1 - 4); bollard(a, mx + WD - 2, y1 - 4); coil(a, mx + 5, y1 - 7); }
  else { U(mx, y1 + 1 + H, WD, 1, 'rgba(60,40,20,0.3)'); bollard(a, mx, ty - 2); bollard(a, mx + WD - 2, ty - 2); coil(a, mx + 5, ty + 5); }
  return { c: a.done(), u, ax: mx + WD / 2, ay: south ? ty - A + H : ty + L + H };
}
export const pierFrame = (dir, len) => made(`PIER|${dir}|${len}`, () => {
  if (dir === 'N' || dir === 'S') return pierNS(len, dir === 'S');
  const e = pierE(len); if (dir === 'E') return e;
  const flip = src => { const [c] = under(src.width, src.height), x = c.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(src, 0, 0); return c; };
  return { c: flip(e.c), u: flip(e.u), ax: e.c.width - e.ax, ay: e.ay };
});

// ---- barcos en tres cuartos, con la proa a la derecha. Devuelven { c, ax, ay }: el punto de la línea de flotación ----
function hull(a, { xs, xb, wl, g, b, depth, r, band = 2 }) {
  for (let x = xs; x <= xb; x++) {
    const gy = Math.round(g(x)), by = Math.round(b(x)), f = Math.round(gy - depth(x)), end = (x - xs) / (xb - xs);
    for (let y = f; y < gy; y++) a.put(x, y, M.beam, y === f ? 4.4 : y >= gy - 1 ? 0.8 : 1.8);   // el interior, visto desde arriba
    for (let y = gy; y < by; y++) {
      const t = y - gy, low = (y - gy) / Math.max(1, wl - gy), k = 3.8 - low * 1.5 - (end > 0.82 ? 0.6 : 0) + (end < 0.12 ? 0.3 : 0);
      if (t === 0) a.put(x, y, M.wood, 4.8); else if (t <= band) a.put(x, y, r, k - (t === band ? 0.9 : 0)); else if (y >= wl - 1) a.put(x, y, M.wet, y >= wl ? 1 : 2.4);
      else a.put(x, y, M.log, k + ((t - band) % 3 === 0 ? -1.2 : 0) + (nz((x + (t - band) / 3 * 5) >> 3, (t - band) / 3 | 0, 3) - 0.5) * 1.2);
    }
  }
}
function sail(a, inside, x0, x1, y0, y1, r, bands) {                           // la lona hinchada: luz a la izquierda, pliegues y franjas del color de la aldea
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { if (!inside(x, y)) continue; const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0), k = 4.5 - Math.max(0, u - 0.35) * 3.6 + (vnoise(u * 3 + v, v * 1.4, 77) - 0.5) * 1.2 - (v < 0.1 ? 1 : 0) - (v > 0.9 ? 0.6 : 0); a.put(x, y, bands(v) ? r : M.cloth, bands(v) ? k - 0.6 : k); }
}
export const boatArt = (kind, color = '#d23a4a') => made(`BOAT|${kind}|${color}`, () => {
  const r = dye(color);
  if (kind === 'raft') {
    const a = new Art(26, 20), wl = 17;
    for (let k = 0; k < 4; k++) { const y = 8 + k * 2, o = Math.round(nz(k, 3, 9) * 2); for (let x = 2 + o; x < 24 - (k & 1); x++) { a.put(x, y, M.bark, 4.2 + (nz(x >> 1, k, 9) < 0.25 ? -0.9 : 0)); a.put(x, y + 1, M.bark, 2.2); } a.box(2 + o, y, 1, 2, M.rope, 3); a.box(23 - (k & 1), y, 1, 2, M.rope, 2.4); }
    a.box(3, 16, 20, 1, M.wet, 1.4); for (const x of [6, 18]) for (let y = 8; y <= 16; y++) a.put(x, y, M.rope, y % 2 ? 4 : 2);
    a.box(13, 0, 1, 12, M.beam, 3); sail(a, (x, y) => x > 7 + Math.abs(y - 6) * 0.2 && x < 19, 7, 18, 2, 8, r, v => v > 0.4 && v < 0.65); a.box(7, 1, 12, 1, M.wood, 4); a.box(14, 0, 3, 1, r, 4);
    a.line(16, 13, 24, 9, M.wood, 4); a.box(23, 8, 3, 2, M.wood, 3.4);
    return { c: a.done(), ax: 13, ay: wl };
  }
  if (kind === 'cargo') {                                                      // barco de carga: castillo de popa, dos palos con velas cuadras y cajas en cubierta
    const a = new Art(52, 42), wl = 38, g = x => x >= 22 ? 30 - 5 * ((x - 22) / 25) ** 2 : 30 - 2 * ((22 - x) / 20) ** 2;
    hull(a, { xs: 2, xb: 47, wl, r, band: 3, g, b: x => x > 38 ? wl - ((x - 38) / 9) ** 2 * 13 : x < 7 ? wl - ((7 - x) / 5) ** 2 * 8 : wl, depth: x => Math.max(0, 6 * Math.sin(Math.PI * (x - 2) / 45)) });
    for (const x of [16, 24, 32]) { a.box(x, 34, 2, 2, M.dark, 0.6); a.box(x, 33, 2, 1, M.wood, 4.4); }
    a.line(47, 24, 51, 20, M.wood, 3.4); a.line(47, 23, 36, 3, M.rope, 1.8); a.line(14, 17, 20, 4, M.rope, 1.8);
    for (const [x, y] of [[20, 3], [35, 1]]) { a.box(x, y, 1, 27 - y, M.beam, 4.2); a.box(x + 1, y, 1, 27 - y, M.beam, 2); }
    crate(a, 23, 22, 5, 5, 2); crate(a, 29, 23, 4, 4, 2);
    for (let y = 20; y < 30; y++) for (let x = 3; x < 14; x++) a.put(x, y, M.log, 3.6 - (x - 3) * 0.12 - (x % 3 === 2 ? 1.1 : 0) - (y === 20 ? 1 : 0)); a.box(2, 18, 13, 1, M.wood, 4.6); a.box(2, 19, 13, 1, M.wood, 2);
    a.box(2, 15, 13, 1, M.wood, 4.2); for (let x = 2; x < 15; x += 3) a.box(x, 16, 1, 2, M.wood, 2.6); a.box(6, 23, 4, 4, M.beam, 1); a.box(7, 24, 2, 2, M.glass, 4.4);
    const sq = (x0, w, y0, h) => { const x1 = x0 + w - 1, y1 = y0 + h - 1; sail(a, (x, y) => { const q = Math.round(Math.sin((y - y0) / (h - 1) * Math.PI) * 1.5); return x >= x0 - q && x <= x1 + q; }, x0 - 2, x1 + 2, y0, y1, r, v => (v > 0.28 && v < 0.44) || (v > 0.62 && v < 0.78)); a.box(x0 - 1, y0 - 1, w + 2, 1, M.wood, 3.6); };
    sq(14, 13, 6, 12); sq(29, 13, 4, 13);
    a.box(37, 0, 5, 1, r, 4); a.box(37, 1, 4, 1, r, 3); a.box(37, 2, 2, 1, r, 2);
    return { c: a.done(), ax: 25, ay: wl, rim: x => Math.round(g(x)) };
  }
  if (kind === 'whaler') {                                                     // ballenero: tres palos, el puesto del vigía, el horno de ladrillo con sus ollas y un bote colgado del costado
    const a = new Art(72, 56), wl = 52, g = x => x >= 34 ? 42 - 6 * ((x - 34) / 31) ** 2 : 42 - 3 * ((34 - x) / 32) ** 2;
    hull(a, { xs: 2, xb: 65, wl, r, band: 3, g, b: x => x > 54 ? wl - ((x - 54) / 11) ** 2 * 15 : x < 8 ? wl - ((8 - x) / 6) ** 2 * 9 : wl, depth: x => Math.max(0, 7 * Math.sin(Math.PI * (x - 2) / 63)) });
    a.line(65, 35, 71, 30, M.wood, 3.4); a.line(71, 29, 54, 4, M.rope, 1.8); a.line(4, 33, 14, 8, M.rope, 1.8);
    for (const [x, y] of [[15, 7], [33, 2], [52, 4]]) { a.box(x, y, 1, 37 - y, M.beam, 4.2); a.box(x + 1, y, 1, 37 - y, M.beam, 2); }
    const sq = (x0, w, y0, h) => { const x1 = x0 + w - 1, y1 = y0 + h - 1; sail(a, (x, y) => { const q = Math.round(Math.sin((y - y0) / (h - 1) * Math.PI) * 1.5); return x >= x0 - q && x <= x1 + q; }, x0 - 2, x1 + 2, y0, y1, r, v => v > 0.4 && v < 0.6); a.box(x0 - 1, y0 - 1, w + 2, 1, M.wood, 3.6); };
    sq(9, 12, 11, 12); sq(26, 14, 8, 9); sq(26, 15, 19, 8); sq(46, 13, 9, 15);
    a.box(31, 4, 6, 1, M.wood, 4.6); a.box(31, 5, 6, 2, M.log, 2.6);           // el puesto del vigía
    a.box(19, 32, 10, 8, M.brick, 3); a.box(19, 32, 10, 1, M.brick, 4.6); for (let y = 34; y < 40; y += 2) for (let x = 19 + (y >> 1) % 2 * 2; x < 29; x += 4) a.put(x, y, M.brick, 1.4);   // el horno
    a.box(20, 29, 4, 3, M.iron, 2); a.box(25, 29, 4, 3, M.iron, 2); a.box(20, 29, 4, 1, M.iron, 4); a.box(25, 29, 4, 1, M.iron, 4); a.box(21, 36, 2, 3, M.fire, 3.4); a.box(25, 36, 2, 3, M.fire, 3.4);
    barrel(a, 37, 32, 5, 7); barrel(a, 42, 33, 5, 7);
    for (let x = 34; x <= 50; x++) { const e = (x - 42) / 8.5, h = Math.round(3 * (1 - e * e)); for (let y = 44; y <= 44 + h; y++) a.put(x, y, M.white, y === 44 ? 4.8 : 3.4 - (y - 44) * 0.7); }   // el bote
    a.line(35, 40, 35, 44, M.rope, 3); a.line(49, 40, 49, 44, M.rope, 3);
    a.box(35, 0, 6, 1, r, 4); a.box(35, 1, 5, 1, r, 3); a.box(35, 2, 2, 1, r, 2);
    return { c: a.done(), ax: 34, ay: wl };
  }
  // bote de pesca: casco de tablas con una franja pintada, dos bancos, vela latina y la red en la popa
  const a = new Art(32, 30), wl = 27, g = x => x >= 14 ? 21 - 4 * ((x - 14) / 14) ** 2 : 21 - 1.5 * ((14 - x) / 11) ** 2, depth = x => Math.max(0, 4.2 * Math.sin(Math.PI * (x - 2) / 26));
  hull(a, { xs: 2, xb: 28, wl, r, g, b: x => x > 22 ? wl - ((x - 22) / 6) ** 2 * 10 : x < 6 ? wl - ((6 - x) / 3.5) ** 2 * 6 : wl, depth });
  for (const x of [9, 18]) for (let y = Math.round(g(x) - depth(x)) + 1; y < Math.round(g(x)); y++) a.box(x, y, 2, 1, M.wood, 3.6);
  for (let k = 0; k < 8; k++) a.put(4 + (k % 4), 17 + (k >> 2), M.rope, k % 2 ? 1.6 : 3.4);
  a.box(13, 3, 1, 16, M.beam, 4.2); a.box(14, 3, 1, 16, M.beam, 2);
  sail(a, (x, y) => x - 15 < (y - 3) * 0.8, 15, 25, 4, 14, r, v => v > 0.45 && v < 0.68); a.line(15, 16, 25, 15, M.wood, 4);
  a.box(13, 1, 4, 1, r, 4); a.box(13, 2, 3, 1, r, 2.4);
  return { c: a.done(), ax: 15, ay: wl, rim: x => Math.round(g(x)) };   // rim: el borde del costado, que tapa las piernas del que va sentado
});

// ---- acopio (20x20): lo que hay guardado, a la vista: troncos apilados, piedras y bolsas sobre tierra pisada ----
export const pileGround = () => made('PILE', () => {                            // al ras del suelo: sin borde, para que no parezca un montículo
  const a = new Art(20, 20);
  for (let y = 5; y < 20; y++) for (let x = 0; x < 20; x++) { const e = ((x - 9.5) / 9.6) ** 2 + ((y - 12.5) / 7) ** 2; if (e + (vnoise(x / 2.4, y / 1.8, 3) - 0.5) * 1.3 < 0.62) a.put(x, y, M.soil, 3.4 + (vnoise(x / 2.4, y / 2, 9) > 0.6 ? 0.7 : 0)); }
  return a.done();
});
export const pileFrame = (logs, stones, sacks) => made(`PILE|${logs}|${stones}|${sacks}`, () => {
  const a = new Art(20, 20);
  for (let k = 0; k < sacks; k++) sack(a, 11 - k * 7, 1 + k);
  for (let k = 0; k < logs; k++) timber(a, 1 + (k === 2 ? 2 : 0) + (k === 1 ? 1 : 0), 15 - k * 3, 11, 3 - (k & 1) * 0.4);
  for (let k = 0; k < stones; k++) boulder(a, [13, 14, 9][k], [15, 11, 17][k], [6, 5, 5][k], [4, 4, 3][k], k + 2);
  return a.done();
});
