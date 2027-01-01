// Lo grande de los orcos (world/orc-folk.js): el gran toldo de huesos, que después sube a un carro y termina siendo la ciudad que camina, y el ahumadero.
// Se ve de costado, como va a salir andando: la proa de colmillos a la izquierda. Los toldos chicos y lo demás están en orc-camp.js.
import { Art, M, dye, nz } from './build-kit.js?v=890';

const PI = Math.PI;
export const HIDE = dye('#a8774a'), PALE = dye('#c6a274'), BONE = dye('#e6dcc0'), RED = dye('#b0432f');
// Un cráneo de frente: cuernos o no, según de quién fue. w: ancho.
const HORNS = { cow: 1, moose: 2, deer: 2, boar: 3, cerdoli: 3 }, BIG = new Set(['bear', 'lion', 'moose', 'cow']);
export function skull(A, x, y, id) {
  const b = BIG.has(id) ? 1 : 0, w = 5 + b * 2, X = x - (w >> 1); A.box(X, y, w, 4 + b, BONE, 4); A.box(X, y, w, 1, BONE, 5); A.box(X + 1, y + 4 + b, w - 2, 2, BONE, 3); A.box(X + w - 1, y + 1, 1, 3 + b, BONE, 2.6);
  A.box(X + 1, y + 2, 1 + b, 2, M.dark, 0.6); A.box(X + w - 2 - b, y + 2, 1 + b, 2, M.dark, 0.6); A.put(x, y + 4 + b, M.dark, 1);
  const h = HORNS[id];
  if (h === 1) for (const s of [-1, 1]) { const q = s < 0 ? X : X + w - 1; A.box(q + s, y, 1, 2, BONE, 3); A.box(q + s * 2, y - 2, 1, 3, BONE, 4); }
  else if (h === 2) for (const s of [-1, 1]) { const q = s < 0 ? X : X + w - 1; A.line(q, y, q + s * 4, y - 5, BONE, 3.4); A.box(q + s * 2, y - 5, 1, 3, BONE, 4); A.box(q + s * 4, y - 7, 1, 2, BONE, 4); }
  else { const t = h === 3 ? 0 : 1; A.box(X + t, y + 5 + b - (h === 3 ? 1 : 0), 1, h === 3 ? 3 : 2, BONE, 5); A.box(X + w - 1 - t, y + 5 + b - (h === 3 ? 1 : 0), 1, h === 3 ? 3 : 2, BONE, 4); }
}
export const pole = (A, x0, y0, x1, y1, w = 2) => { A.line(x0, y0, x1, y1, M.log, 3, w); A.line(x0, y0, x1, y1, M.log, 4.4, 1); };

export const GW = 272, GH = 208, GX = 135, GY = 168;
const clamp = x => Math.max(0, Math.min(1, x)), part = (v, a, b) => clamp((v - a) / (b - a));
// Una rueda de tablones con llanta de hueso, su sombra y los clavos.
export function wheel(A, cx, cy, r) {
  for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
    const d = Math.hypot(x, y); if (d > r + 0.3) continue; const lit = -(x + y) / r * 0.6;
    if (d > r - 3) A.put(cx + x, cy + y, M.beam, 2.6 + lit + (d > r - 1 ? -0.6 : 0.4)); else if (d < r * 0.26) A.put(cx + x, cy + y, d < r * 0.12 ? M.dark : BONE, d < r * 0.12 ? 1 : 4 + lit);
    else { const n = Math.floor((x + 40) / 5); A.put(cx + x, cy + y, M.wood, 3 + lit + (nz(n, r, 4) - 0.5) - ((x + 40) % 5 === 0 ? 1.4 : 0) - (d > r - 4.4 ? 1.1 : 0)); }
  }
  for (const k of [-1, 1]) A.box(cx - Math.round(r * 0.62), cy + Math.round(k * r * 0.42) - 1, Math.round(r * 1.24), 2, M.log, 3.6 - k * 0.5);   // los dos travesaños que juntan los tablones
}
// Una costilla enorme: sale del suelo y se curva hacia adentro.
function rib(A, x0, y0, h, lean, s, th = 4) { for (let j = 0; j < h; j++) { const u = j / h, x = Math.round(x0 + s * (Math.sin(u * PI * 0.62) * lean * -0.35 + u * u * lean)), t = Math.max(1, Math.round(th * (1 - u * 0.7))); A.box(x, y0 - j, t, 1, BONE, (s > 0 ? 4.5 : 3.6) - (j < 3 ? 1 : 0)); A.put(x + t - 1, y0 - j, BONE, 2.6); } }
// Cueros cosidos en una superficie: hw(v) es el medio ancho a cada altura.
function hides(A, cx, foot, h, hw, seed, from = 0, lit = 3.4) {
  const P = Array.from({ length: Math.round(h * 0.32) }, (_, i) => [(nz(i, 1, seed) * 2 - 1) * hw(0.9), nz(i, 2, seed) * h]);
  for (let j = 0; j < h; j++) {
    const v = j / h, y = foot - h + j, r = hw(v); if (v < from) continue;
    for (let x = -Math.round(r); x <= r; x++) {
      let a = 0, b = 1e9, c = 1e9; for (let i = 0; i < P.length; i++) { const d = Math.hypot((x - P[i][0]) * 0.8, j - P[i][1]); if (d < b) { c = b; b = d; a = i; } else if (d < c) c = d; }
      const seam = c - b < 1, u = x / r; A.roof(cx + x, y, a % 4 === 1 ? PALE : HIDE, seam ? ((x + j) % 4 ? 1.8 : 4.6) : lit - u * 0.9 + (nz(a, 7, seed) - 0.5) * 0.9 + (nz((x + 200) >> 1, j >> 1, 9) - 0.5) * 0.6 - (j > h - 5 ? 0.9 : 0) + (u < -0.92 ? 0.9 : 0) - (v < 0.06 ? -0.8 : 0));
    }
  }
}
const mouth = (A, x, foot, h, w) => { for (let j = 0; j < h; j++) { const r = w * (0.25 + 0.75 * Math.sqrt(j / h)); for (let k = -Math.round(r); k <= r; k++) A.put(x + k, foot - h + j, M.dark, j > h - 5 ? 1.2 : 0.5); A.box(Math.round(x + r), foot - h + j, 3, 1, PALE, 4.2); A.box(Math.round(x - r - 2), foot - h + j, 2, 1, HIDE, 1.8); } };
const glow = (A, x, foot, h, w) => { for (let j = 0; j < h; j++) { const r = w * (1 - (j / h) ** 1.6) * (0.75 + nz(j, 3, 2) * 0.35); for (let k = -Math.round(r); k <= r; k++) A.put(x + k, foot - j, M.fire, 4.4 - Math.abs(k) * 0.5 - j * 0.12); } };   // el fuego de adentro
function torch(A, x, y, h = 16) { A.box(x, y - h, 2, h, M.log, 3); A.box(x - 2, y - h - 2, 6, 3, M.iron, 2); for (let k = 0; k < 6; k++) { const q = 3 + (k * 5 % 4) + (k > 1 && k < 5 ? 3 : 0); A.box(x - 2 + k, y - h - 2 - q, 1, q, M.fire, 3 + (k * 7 % 3)); } }
function flag(A, x, y, h, s = 1) { A.box(x, y - h, 2, h, M.log, 3.2); A.box(x, y - h - 3, 2, 3, BONE, 5); for (let i = 0; i < 17; i++) { const o = Math.round(Math.sin(i * 0.5) * 1.4); for (let j = 0; j < 12 - (i > 11 ? (i % 4 < 2 ? 0 : 3) : 0); j++) A.put(x + (s > 0 ? 2 + i : -1 - i), y - h + 1 + j + o, RED, 3.7 - i * 0.07 - (Math.cos(i * 0.5) < 0 ? 0.7 : 0)); A.put(x + (s > 0 ? 2 + i : -1 - i), y - h + 6 + o, BONE, i > 3 && i < 11 && i % 2 ? 5 : 0.0001 + 3); } }
function deck(A, x0, x1, y, t = 6) { for (let x = x0; x <= x1; x++) for (let j = 0; j < t; j++) { const n = Math.floor((x + 400) / 23); A.put(x, y + j, M.log, [4.8, 3.8, 3.2, 2.8, 2, 1.1][Math.min(5, j)] + (nz(n, j >> 1, 5) - 0.5) * 0.8 - ((x + 400) % 23 === 0 ? 1.4 : 0)); } for (let x = x0 + 6; x < x1; x += 23) A.box(x, y - 1, 3, t + 2, M.rope, 3.4); }
// Una torre de palos cruzados con su techito de cuero y un tambor arriba. g: cuánto subió.
function towerUp(A, x, y, g, s) {
  const h = Math.round(74 * g); if (h < 6) return; for (const k of [-9, 8]) { A.line(x + k, y, x + k * 0.7, y - h, M.log, k < 0 ? 3.8 : 2.8, 3); }
  for (let j = 0; j + 18 < h; j += 18) { A.line(x - 8, y - j - 2, x + 8, y - j - 16, M.log, 3.4, 2); A.line(x + 8, y - j - 2, x - 8, y - j - 16, M.log, 2.4, 2); A.box(x - 2, y - j - 10, 5, 3, M.rope, 3.6); }
  if (g < 0.95) return; deck(A, x - 14, x + 15, y - h, 5); for (let k = -13; k <= 12; k += 5) { A.box(x + k, y - h - 9, 3, 10, M.log, 3.8 - k * 0.04); A.box(x + k + 1, y - h - 11, 1, 2, M.log, 5); }
  for (const k of [-12, 12]) A.box(x + k, y - h - 24, 2, 16, M.log, 3); hides(A, x + 1, y - h - 21, 17, v => 3 + v * 15, 30 + s, 0, 3.6); A.box(x, y - h - 41, 2, 5, BONE, 5); skull(A, x + 1, y - h - 1, s ? 'cow' : 'bear');
}
// lvl: 1 el gran toldo, 2 sobre ruedas, 3 la ciudad que camina. g: cuánto va de esa etapa.
export function hordeArt(lvl, g, warm) {
  const A = new Art(GW, GH), base = GY + 12, one = lvl === 1 ? g : 1, two = lvl < 2 ? 0 : lvl === 2 ? g : 1, three = lvl < 3 ? 0 : g, up = Math.round(27 * part(two, 0.45, 0.6)), foot = base - up, wide = Math.round(80 + 30 * part(three, 0, 0.3));
  if (three > 0.35) for (const [x, s] of [[-91, 0], [91, 1]]) towerUp(A, GX + x, foot - 4, part(three, 0.35, 0.8), s);
  // el toldo: costillas primero, cueros después
  const h = 78, hw = v => 12 + 46 * Math.sin(Math.min(1, v * 1.05) * PI / 2) ** 0.8, hide = part(one, 0.4, 0.95), top = foot - 5;
  if (hide < 1) for (let i = 0; i < 5; i++) { const x = -48 + i * 24, k = part(one, i * 0.05, 0.25 + i * 0.05); if (k > 0) { rib(A, GX + x, top, Math.round((86 - Math.abs(i - 2) * 6) * k), -x * 0.75, 1, 5); } }
  if (one > 0.3) { A.box(GX - 30, top - h + 1, 61, 4, M.log, 3.4); A.box(GX - 30, top - h + 1, 61, 1, M.log, 4.8); }
  if (hide > 0) hides(A, GX, top, h, hw, 41, 1 - hide);
  if (hide > 0.6) {
    for (let j = 0; j < 5; j++) { const y = top - h + 26 + j, r = hw((26 + j) / h); for (let x = -Math.round(r); x <= r; x++) if (j === 0 || j === 4 || ((x + 200) >> 2) % 2) A.put(GX + x, y, RED, 3.7 - x / r * 0.8); }
    for (const x of [-46, -26, 22, 42]) rib(A, GX + x, top, 62 - Math.abs(x) * 0.3, -x * 0.5, 1, 4);     // las costillas de afuera, que aprietan los cueros
    mouth(A, GX - 2, top, 40, 13); if (warm) glow(A, GX - 2, top - 2, 16, 6);
    for (const s of [-1, 1]) for (let j = 0; j < 44; j++) A.box(Math.round(GX - 3 + s * (21 - (j / 43) ** 2 * 17)), top - j, j < 14 ? 5 : j < 30 ? 4 : 2, 1, BONE, (s < 0 ? 4.6 : 3.6) - (j < 2 ? 1 : 0));   // la puerta: dos colmillos
    skull(A, GX - 1, top - 53, 'moose'); for (let i = 0; i < 7; i++) { const x = GX - 24 + i * 8; A.box(x, top - h - 3 - (i % 2) * 2, 2, 7, BONE, 4.4); }
    A.box(GX + 17, top - h - 9, 8, 11, M.dark, 1.4); A.box(GX + 16, top - h - 10, 10, 2, HIDE, 4.4);     // el tiro del humo
  }
  if (one >= 1) for (const s of [-1, 1]) torch(A, GX + s * 30 - 2, top + (two ? 0 : 6), 18);
  if (two > 0) {
    if (up) { deck(A, GX - wide, GX + wide, foot - 5, 7); for (let x = -wide + 4; x < wide; x += 9) A.box(GX + x, foot + 2, 3, 5, x % 2 ? BONE : M.log, 3); A.box(GX - wide + 6, foot + 5, wide * 2 - 12, 4, M.beam, 2.4); }
    const W = three > 0.15 ? [-88, -46, 46, 88] : [-62, 62, -31, 31]; W.forEach((x, i) => { if (two > i * 0.08 + 0.62) wheel(A, GX + x, base - 13, 15); else if (up) A.box(GX + x - 2, foot + 2, 4, up - 2, M.log, 3); });   // calzado con palos hasta que tiene ruedas
    if (two > 0.7) { for (let i = 0; i < 6; i++) { A.box(GX - 13 + (three > 0.15 ? 0 : 0), foot + 3 + i * 4, 24, 2, M.log, 4.4 - i * 0.2); } for (const x of [-15, 11]) A.box(GX + x, foot + 1, 2, up - 2, M.log, 3); }   // la escalera
    if (two > 0.85) for (const s of three > 0.15 ? [-1] : [-1, 1]) { const x = GX + s * (wide - 4); A.line(x, foot + 1, x + s * 18, foot - 9, BONE, 4.4, 3, 2); A.line(x, foot - 3, x + s * 14, foot - 18, BONE, 4, 2, 2); }   // la proa
  }
  if (three > 0.6) { flag(A, GX - 40, foot - 60, 34, -1); flag(A, GX + 38, foot - 60, 34, 1); }
  if (three > 0.85) {                                                     // los tambores grandes y la cerca de huesos
    for (const x of [-68, 66]) { for (let j = 0; j < 20; j++) for (let k = -11; k <= 11; k++) A.put(GX + x + k, foot - 24 + j, M.log, 3.6 - k * 0.09 + (nz(k + 20, 2, 5) - 0.5) * 0.7 - (j > 17 ? 1 : 0)); for (let k = -11; k < 11; k += 5) { A.line(GX + x + k, foot - 22, GX + x + k + 2, foot - 11, M.rope, 4); A.line(GX + x + k + 2, foot - 11, GX + x + k + 5, foot - 22, M.rope, 3); } A.box(GX + x - 11, foot - 11, 23, 2, RED, 3.4); for (let k = -11; k <= 11; k++) for (let j = -4; j <= 4; j++) if (Math.hypot(k / 11.6, j / 4.4) < 1) A.roof(GX + x + k, foot - 25 + j, PALE, Math.hypot(k / 11.6, j / 4.4) > 0.8 ? 2 : 4.6 - k * 0.04); }
    for (const x of [-50, 50]) skull(A, GX + x, foot - 1, x < 0 ? 'lion' : 'boar');
  }
  return A.done(0);
}
// El gran toldo de viaje, plegado arriba de su carro: los cueros atados, las costillas asomando atrás y, si ya era la ciudad, las torres acostadas, los tambores
// y su bandera. El que tira va a la derecha, adonde apuntan las varas. El origen está en (LX, LY).
export const LX = 82, LY = 76;
export function hordeLoad(lvl) {
  const A = new Art(124, 104), y = 58, top = lvl > 2 ? 34 : 29;
  for (const s of [0, 5]) pole(A, 84, y + 4 - s, 112, 51 - s * 0.4, 3);
  for (const x of [20, 46, 72]) wheel(A, x + 5, 69, 9);                     // las ruedas del otro lado
  if (lvl > 2) flag(A, 13, y, 44, -1);
  for (const [x, h] of [[22, 20], [27, 27], [32, 32]]) rib(A, x, y - 4, h, -13, 1, 4);
  hides(A, 47, y, top, v => 9 + 23 * Math.sqrt(v), 23, 0, 3.7);
  for (const k of [-17, 0, 17]) for (let j = 0; j < top; j++) A.box(Math.round(47 + k * (0.45 + 0.55 * Math.sqrt(j / top))), y - top + j, 2, 1, M.rope, 4 - k * 0.03);
  for (let j = 0; j < 4; j++) { const r = 9 + 23 * Math.sqrt(0.4 + j / top); for (let x = -Math.round(r); x <= r; x++) if (j === 0 || j === 3 || ((x + 200) >> 2) % 2) A.put(47 + x, y - Math.round(top * 0.6) + j, RED, 3.7 - x / r * 0.8); }
  if (lvl > 2) for (const k of [0, 1]) { pole(A, 12, y - 6 - k * 6, 82, y - 9 - k * 6, 3); for (let x = 18; x < 78; x += 12) A.line(x, y - 6 - k * 6, x + 6, y - 12, M.rope, 3.4); }
  deck(A, 8, 90, y, 6); for (const x of [14, 40, 66]) wheel(A, x + 5, 75, 11);
  if (lvl > 2) { for (let j = 0; j < 15; j++) for (let k = -8; k <= 8; k++) A.put(80 + k, y - 15 + j, M.log, 3.6 - k * 0.12 - (j > 12 ? 1 : 0)); A.box(72, y - 5, 17, 2, RED, 3.4); for (let k = -8; k <= 8; k++) for (let j = -3; j <= 3; j++) if (Math.hypot(k / 8.5, j / 3.4) < 1) A.roof(80 + k, y - 16 + j, PALE, Math.hypot(k / 8.5, j / 3.4) > 0.8 ? 2 : 4.6 - k * 0.05); }
  skull(A, 91, y - 1, 'moose');
  return A.done(0);
}
// El ahumadero: tres varas, un faldón de cuero que guarda el humo y las tiras de carne colgadas arriba.
export function smokerArt(done, hung, ready, lit) {
  const A = new Art(176, 128), X = 87, foot = 98, h = 54;
  for (let x = -24; x <= 24; x++) for (let y = -6; y <= 6; y++) if (Math.hypot(x / 24, y / 6.4) < 1) A.put(X + x, foot + y, M.soil, 2.6 + (nz(x >> 1, y, 3) - 0.5));
  for (const [a, b] of [[-26, 6], [26, -6], [2, 0]]) if (done > 0.1) pole(A, X + a, foot + (a === 2 ? -4 : 2), X + b, foot - h - 6, 3);
  if (done > 0.45) for (const [y, r] of [[30, 13], [43, 8]]) { A.box(X - r, foot - y, r * 2 + 1, 2, M.log, 3); A.box(X - r, foot - y, r * 2 + 1, 1, M.log, 4.6); }
  if (done > 0.7) {
    for (let j = 0; j < 22; j++) { const r = 14 + j * 0.45; for (let x = -Math.round(r); x <= r; x++) A.roof(X + x, foot - 22 + j, Math.floor((x + 60) / 13) % 3 ? HIDE : PALE, 3.6 - x / r * 0.9 - ((x + 60) % 13 === 0 ? 1.4 : 0) - (j > 19 ? 0.8 : 0) + (nz((x + 60) >> 1, j >> 1, 6) - 0.5) * 0.7 + (j < 1 ? 0.9 : 0)); }
    for (let j = 0; j < 13; j++) { const r = 2 + j * 0.4; for (let x = -Math.round(r); x <= r; x++) A.put(X + x, foot - 13 + j, lit ? M.fire : M.dark, lit ? 1.6 + j * 0.22 - Math.abs(x) * 0.2 : 0.6); }
  }
  if (done > 0.9) A.box(X - 5, foot - h - 4, 11, 4, M.rope, 3.6);
  const DRY = dye('#8c4a36'), RAW = dye('#b84c44'); for (let i = 0; i < Math.min(8, Math.ceil(hung + ready)); i++) { const row = i < 5 ? 0 : 1, x = X - (row ? 6 : 11) + (row ? i - 5 : i) * 5, y = foot - (row ? 41 : 28), c = i < ready ? DRY : RAW; A.box(x, y, 3, 8 + (i % 3), c, 3.6); A.box(x, y, 1, 7, c, 4.6); A.box(x + 2, y + 2, 1, 6, c, 2); }
  return A.done(0);
}
