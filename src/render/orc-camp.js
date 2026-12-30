// Lo que arman los orcos (world/orc-folk.js): el tótem con los trofeos y la comida al pie, el toldo de cueros, el asador con su tambor y el círculo de lucha.
// A 32 puntos por casilla, con los materiales de las casas de la gente (build-kit.js). Nada tiene cimientos: son varas, cueros cosidos, hueso y soga. A medio
// hacer se ven primero las varas y después los cueros; mudándose, todo va doblado sobre dos varas que se arrastran.
import { Art, M, dye, framed, nz } from './build-kit.js?v=717';
import { drawTow } from './ice-camp.js?v=717';
import { costOf } from '../world/orc-folk.js?v=717';
import { BONE, GX, GY, HIDE, LX, LY, PALE, RED, hordeArt, hordeLoad, pole, skull, smokerArt, wheel } from './orc-horde.js?v=717';

const PI = Math.PI, W = 176, H = 128, CX = 87, CY = 88, RAW = dye('#b04a40'), DONE = dye('#8a4e2e'), SKIN = dye('#d8b88a');
const cache = new Map(), keep = (k, mk) => { let c = cache.get(k); if (!c) { if (cache.size > 160) cache.clear(); cache.set(k, c = mk()); } return c; };
const meat = (A, x, y, raw) => { const m = raw ? RAW : DONE; A.box(x, y, 7, 4, m, 3); A.box(x + 1, y - 1, 5, 1, m, 4.4); A.box(x, y + 3, 7, 1, m, 1.6); if (raw) A.box(x + 2, y + 1, 3, 1, PALE, 4.6); A.box(x + 7, y + 1, 3, 1, BONE, 4); A.box(x + 9, y, 1, 3, BONE, 4.6); };

// El toldo: varas atadas arriba y cueros de distintos animales cosidos entre sí, con la puerta abierta y dos colmillos a los lados.
const PATCH = [[-26, 8], [-9, 6], [10, 9], [27, 6], [-22, 24], [-4, 26], [16, 23], [30, 26], [-14, 41], [4, 44], [20, 40], [-30, 40], [33, 42]];
// big (0 a 1): el toldo grande, con costillas que lo sostienen por afuera, más alto y con el tiro del humo.
function tentArt(done, big = 0) {
  const A = new Art(W, H), foot = CY + 12, h = 62 + Math.round(big * 11), hide = Math.max(0, (done - 0.4) / 0.6), hw = v => 5 + big * 3 + v * (33 + big * 5) + Math.sin(v * PI) * (-3 + big * 9);
  for (const [a, b] of [[-9, 37], [5, -30], [-3, 16], [9, -39], [0, -12]]) pole(A, CX + a, foot - h - 12, CX + b, foot - 2);
  for (let j = 0; j < h; j++) {
    const v = j / h, y = foot - h + j; if (v < 1 - hide) continue; const r = hw(v), sag = Math.round((1 - Math.abs(Math.cos(v * 4))) * 0.8);
    for (let x = -Math.round(r); x <= r; x++) {
      let a = 0, b = 1e9, c = 1e9; PATCH.forEach(([px, py], i) => { const d = Math.hypot((x - px) * 0.9, j - py - 2); if (d < b) { c = b; b = d; a = i; } else if (d < c) c = d; });
      const seam = c - b < 1.1, mat = a % 4 === 1 ? PALE : HIDE;
      A.roof(CX + x, y + (Math.abs(x) > r - 3 ? sag : 0), mat, seam ? ((x + j) % 4 ? 1.7 : 4.8) : 3.3 - x / r * 1.0 + (nz(a, 7) - 0.5) * 0.8 + (nz(x >> 1, j >> 1, 9) - 0.5) * 0.7 - (j > h - 5 ? 0.8 : 0) + (x < -r + 1.6 ? 0.9 : 0));
    }
  }
  if (hide > 0.5) {
    for (let j = 0; j < 31; j++) { const r = 1 + j / 31 * 10; for (let x = -Math.round(r); x <= r; x++) A.put(CX - 3 + x, foot - 31 + j, M.dark, 0.5 + (j > 26 ? 0.8 : 0)); }
    for (let j = 0; j < 30; j++) { const r = 2 + j / 31 * 10; A.box(Math.round(CX - 3 + r), foot - 30 + j, 3, 1, PALE, 4.4 - j * 0.03); A.box(Math.round(CX - 5 - r), foot - 30 + j, 2, 1, HIDE, 1.8); }   // la solapa, doblada
    for (let j = 0; j < 4; j++) { const y = foot - h + 13 + j, r = hw((13 + j) / h); for (let x = -Math.round(r); x <= r; x++) if (j % 3 || (x & 3) > 1) A.put(CX + x, y, RED, 3.6 - x / r); }                       // una franja pintada con tierra roja
  }
  if (big > 0.2) for (const s of [-1, 1]) for (const [k, n] of [[0.92, 0], [0.6, 0.5]]) if (big > 0.3 + n) for (let j = 0; j < h - 4; j++) { const v = 1 - j / h, x = Math.round(CX + s * hw(v) * k); A.box(x, foot - j, j < 20 ? 3 : 2, 1, BONE, (s < 0 ? 4.6 : 3.7) - (j < 2 ? 1 : 0)); }
  if (big >= 1) { skull(A, CX - 3, foot - 42, 'boar'); A.box(CX + 8, foot - h - 4, 6, 9, M.dark, 1.2); A.box(CX + 7, foot - h - 5, 8, 2, HIDE, 4.4); }
  A.box(CX - 5, foot - h - 3, 11, 4, M.rope, 3); A.box(CX - 5, foot - h - 3, 11, 1, M.rope, 4.6); A.box(CX - 5, foot - h - 1, 11, 1, M.rope, 1.6);
  if (done >= 1) { for (const s of [-1, 1]) for (let j = 0; j < 19; j++) A.box(Math.round(CX - 3 + s * (15 - (j / 18) ** 2 * 5)), foot - j, j < 9 ? 3 : 2, 1, BONE, (s < 0 ? 4.4 : 3.4) - (j < 2 ? 1 : 0)); }
  else { for (let i = 0; i < 3; i++) { A.box(CX + 38, foot - 3 - i * 3, 14 - i * 2, 3, i % 2 ? PALE : HIDE, 3); A.box(CX + 38, foot - 3 - i * 3, 14 - i * 2, 1, i % 2 ? PALE : HIDE, 4.4); } }
  for (const s of [-1, 1]) { A.box(CX + s * 40, foot - 3, 2, 5, M.log, 3); A.line(CX + s * 38, foot - 8, CX + s * 41, foot - 2, M.rope, 3); }
  return A.done(0);
}
// El tótem: un tronco tallado con una cara de colmillos, cuernos arriba, los trofeos colgados y la comida al pie, sobre cueros.
function totemArt(hung, food, hides, lying) {
  const A = new Art(W, H), foot = CY + 10, h = 74, top = foot - h;
  if (!lying) for (let x = -20; x <= 20; x++) for (let y = 0; y < 9; y++) if ((x / 20.5) ** 2 + ((y - 4) / 5) ** 2 < 1 + (nz(x >> 2, y, 2) - 0.5) * 0.3) A.put(CX + x, foot - 4 + y, HIDE, 2.6 - x * 0.03 + (nz(x >> 1, y >> 1, 5) - 0.5));
  for (let j = 0; j < h; j++) { const w = 13 - (j < 3 ? 2 : 0) + (j > h - 6 ? 2 : 0); for (let x = 0; x < w; x++) A.put(CX - 6 + x - (w > 13 ? 1 : 0), top + j, M.log, 3.9 - x * 0.22 + (nz(x, j >> 3, 3) - 0.5) * 0.9 - (nz(x, 1, 8) > 0.7 ? 0.6 : 0)); }
  for (const s of [-1, 1]) for (let k = 0; k < 15; k++) A.box(CX + s * (6 + k) - (s < 0 ? 0 : 0), Math.round(top + 5 - (k / 14) ** 2 * 12), 1, k < 7 ? 4 : k < 12 ? 3 : 2, BONE, s < 0 ? 4.3 : 3.5);
  // la cara
  A.box(CX - 6, top + 8, 13, 2, RED, 4); A.box(CX - 5, top + 11, 4, 4, M.dark, 0.8); A.box(CX + 2, top + 11, 4, 4, M.dark, 0.8); A.box(CX - 4, top + 12, 2, 2, M.gold, 4.4); A.box(CX + 3, top + 12, 2, 2, M.gold, 4.4); A.box(CX - 1, top + 11, 3, 8, M.log, 5); A.box(CX + 1, top + 13, 1, 6, M.log, 2);
  A.box(CX - 5, top + 20, 11, 6, M.dark, 0.8); A.box(CX - 5, top + 20, 11, 1, RED, 3); for (const x of [-4, 3]) { A.box(CX + x, top + 18, 2, 7, BONE, 5); A.box(CX + x + 1, top + 19, 1, 6, BONE, 3.4); } for (const x of [-1, 1]) A.box(CX + x, top + 23, 1, 3, BONE, 4);
  for (const y of [29, 31, 52, 54]) for (let x = 0; x < 13; x++) A.put(CX - 6 + x, top + y, RED, 4 - x * 0.2); for (let x = 0; x < 12; x++) A.box(CX - 6 + x, top + 36 + Math.abs((x % 6) - 3), 1, 2, M.dark, 1.4);
  for (const y of [30, 53]) { A.box(CX - 7, top + y, 15, 1, M.rope, 4); }
  // los trofeos, de a pares, colgados de dos palos
  if (hung.length) { const L = hung.slice(-6); for (const [i, id] of L.entries()) { const s = i % 2 ? 1 : -1, r = i >> 1, x = CX + s * (13 + (r & 1) * 5), y = top + 30 + r * 13; if (!lying) { A.line(CX + s * 6, y - 3, x + s * 3, y - 4, M.log, 3, 1, 2); A.box(x, y - 3, 1, 3, M.rope, 3); } skull(A, x, y, id); } }
  if (!lying) {
    for (let i = 0; i < hides; i++) { A.box(CX - 30, foot + 1 - i * 3, 14, 3, i % 2 ? PALE : HIDE, 3); A.box(CX - 30, foot + 1 - i * 3, 14, 1, i % 2 ? PALE : HIDE, 4.5); }
    for (let i = 0; i < food; i++) meat(A, CX + 8 + (i % 3) * 8 - (i > 2 ? -4 : 0), foot + 1 - (i > 2 ? 5 : 0), i % 2 === 0);
    A.box(CX + 15, foot - 25, 2, 24, M.log, 3); A.box(CX + 13, foot - 27, 6, 3, M.dark, 1.4); for (let k = 0; k < 6; k++) A.box(CX + 13 + k, foot - 28 - (k * 5 % 4) - (k > 1 && k < 5 ? 3 : 0), 1, 3 + (k * 5 % 4) + (k > 1 && k < 5 ? 3 : 0), M.fire, 3 + (k * 7 % 3));   // la antorcha
  }
  return A.done(0);
}
// El asador: piedras en ronda, dos horquetas con la vara, la carne ensartada y el tambor al costado.
function pitArt(lit, spit, done) {
  const A = new Art(W, H), foot = CY + 10, n = Math.round(14 * Math.min(1, done * 1.6));
  for (let x = -22; x <= 22; x++) for (let y = -8; y <= 8; y++) { const r = Math.hypot(x / 22, y / 8.5); if (r < 1) A.put(CX + x, foot - 2 + y, r < 0.8 ? M.coal : M.soil, r < 0.8 ? 1.4 + (nz(x, y, 6) - 0.5) * 1.6 : 2.4); }
  for (let i = 0; i < n; i++) { const a = -PI / 2 + i / 14 * PI * 2, x = Math.round(CX + Math.cos(a) * 21), y = Math.round(foot - 2 + Math.sin(a) * 8); A.box(x - 3, y - 2, 7, 5, M.stone, 3 - Math.cos(a) * 0.5); A.box(x - 2, y - 3, 5, 1, M.stone, 4.6); A.box(x - 3, y + 2, 7, 1, M.stone, 1.6); }
  if (lit) for (let x = -14; x <= 14; x++) { const hgt = (1 - Math.abs(x) / 15) * 17 * (0.65 + nz(x, 3) * 0.6); for (let j = 0; j < hgt; j++) A.put(CX + x, foot + 1 - j, M.fire, 5.2 - j / 4.2 - Math.abs(x) * 0.08); }
  for (let k = 0; k < 4; k++) A.line(CX - 12 + k * 6, foot + 3, CX - 6 + k * 5, foot - 1, M.bark, lit ? 2 : 3, 2);
  if (done > 0.6) { for (const s of [-1, 1]) { pole(A, CX + s * 25 - 3, foot + 3, CX + s * 25 + 3, foot - 32); pole(A, CX + s * 25 + 3, foot + 3, CX + s * 25 - 3, foot - 32); A.box(CX + s * 25 - 2, foot - 17, 5, 3, M.rope, 3.4); } }
  if (done > 0.8) { A.box(CX - 34, foot - 28, 69, 2, M.log, 3); A.box(CX - 34, foot - 28, 69, 1, M.log, 4.6);
    for (let i = 0; i < spit; i++) { const x = CX - 16 + i * 12, m = DONE; for (let a = -5; a <= 5; a++) { const r = Math.round(Math.sqrt(1 - (a / 5.6) ** 2) * 6); for (let j = -r; j <= r; j++) A.put(x + a, foot - 26 + j, m, 3.4 - j * 0.18 + (nz(x + a >> 1, j >> 1, 4) - 0.5) * 1.4 + (lit && j > 3 ? 1.4 : 0)); } A.box(x - 1, foot - 21, 3, 5, BONE, 4); } }
  if (done >= 1) {                                                        // el tambor: un tronco ahuecado con un cuero tirante
    const x0 = CX + 38, y0 = foot + 6; for (let j = 0; j < 17; j++) for (let x = 0; x < 20; x++) if (j < 14 || Math.abs(x - 9.5) < 10 - (j - 13) * 2) A.put(x0 + x, y0 - 16 + j, M.log, 3.9 - x * 0.12 + (nz(x, 2, 5) - 0.5) * 0.8);
    for (let k = 0; k < 5; k++) { A.line(x0 + k * 4, y0 - 15, x0 + 2 + k * 4, y0 - 6, M.rope, 4); A.line(x0 + 2 + k * 4, y0 - 6, x0 + 4 + k * 4, y0 - 15, M.rope, 3); }
    A.box(x0, y0 - 7, 20, 2, RED, 3.4); for (let x = -10; x <= 10; x++) for (let y = -4; y <= 4; y++) if (Math.hypot(x / 10.6, y / 4.4) < 1) A.roof(x0 + 9 + x, y0 - 17 + y, SKIN, Math.hypot(x / 10.6, y / 4.4) > 0.82 ? 2 : 4.2 - x * 0.04); A.box(x0 + 7, y0 - 18, 5, 2, RED, 4);
  }
  return A.done(0);
}
// El círculo: tierra pisada y estacas alrededor, algunas con un cráneo. Se dibuja al ras del suelo, porque adentro se pelea.
function ringArt(done) {
  const A = new Art(W, H), cy = CY, n = Math.round(18 * done);
  for (let x = -74; x <= 74; x++) for (let y = -32; y <= 32; y++) { const r = Math.hypot(x / 74, y / 32) + (nz(x >> 2, y >> 1, 2) - 0.5) * 0.08; if (r < 0.96) A.put(CX + x, cy + y, M.soil, (r > 0.86 ? 2.7 : 3.5) + (nz(x >> 1, y >> 1, 7) - 0.5) * 0.9 - (Math.abs(r - 0.52) < 0.03 ? 0.8 : 0)); }
  const S = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * PI * 2 + 0.17; return [Math.round(CX + Math.cos(a) * 74), Math.round(cy + Math.sin(a) * 32), i]; });
  for (const [x, y, i] of S.filter(s => s[2] < n).sort((a, b) => a[1] - b[1])) { const h = 15 + (i * 7 % 5), l = i % 3 - 1; A.line(x, y + 2, x + l, y - h, M.log, 3.2, 3); A.line(x, y + 2, x + l, y - h, M.log, 4.6, 1); A.box(x + l + 1, y - h - 2, 1, 2, M.log, 5); A.box(x + l - 1, y - h + 5, 4, 2, RED, 3.4); if (i % 6 === 1) skull(A, x + l + 1, y - h - 5, i % 4 ? 'cow' : 'wolf'); }
  return A.done(0);
}
const kindOf = st => (st.horde || st.of === 'horde1' || st.of === 'horde' ? 'horde' : st.of === 'bigtent' ? 'tent' : st.kind === 'work' ? st.of : st.totem ? 'totem' : st.kind === 'hut' ? 'tent' : st.kind);
export function orcArt(st, inv = null) {
  const half = st.kind === 'work', k = kindOf(st), done = half ? Math.max(0.15, st.parts / costOf(st.of) * 0.97) : 1, d = done.toFixed(2);
  const U = st.up, u = U ? Math.max(0.05, U.parts / costOf(U.of) * 0.97).toFixed(2) : 0;
  if (k === 'tent') { const big = U ? +u : (st.level ?? 1) > 1 || st.of === 'bigtent' ? 1 : 0; return keep(`t${d}.${big}`, () => tentArt(done, big)); }
  if (k === 'horde') { const warm = !half && (st.owners?.length ?? 0) > 0, full = st.of === 'horde', lvl = half ? (full ? Math.min(3, 1 + Math.floor(done * 3)) : 1) : st.horde + (U ? 1 : 0), g = half ? (full ? +(done * 3 - lvl + 1).toFixed(2) : done) : U ? +u : 1; return keep(`h${lvl}.${g}.${warm}`, () => hordeArt(lvl, g, warm)); }
  if (k === 'smoker') { const n = half ? 0 : Math.ceil(st.hung ?? 0), r = half ? 0 : st.ready ?? 0, lit = !half && n > 0; return keep(`s${d}.${n}.${r}`, () => smokerArt(done, n, r, lit)); }
  if (k === 'pit') { const n = half ? 0 : Math.min(3, Math.ceil(st.meat ?? 0)); return keep(`p${d}.${st.lit ? 1 : 0}.${n}`, () => pitArt(!half && st.lit, n, done)); }
  if (k === 'ring') return keep('r' + d, () => ringArt(done));
  const L = st.hung ?? [], g = q => inv?.items?.[q] ?? 0, f = Math.min(5, Math.ceil((g('meat') + g('dmeat')) / 4)), c = Math.min(4, Math.ceil(g('hide') / 2)); return keep(`m${L.join()}.${f}.${c}`, () => totemArt(L, f, c));
}
// La rastra: dos varas que se cruzan adelante y el bulto atado atrás. Con el tótem, el tronco tallado va acostado.
function loadArt(k, cart = false) {
  const A = new Art(80, 48); pole(A, 6, 32, 66, 14); pole(A, 10, 42, 66, 16); for (const x of [18, 28, 38]) A.line(x, 29 - (x - 18) * 0.3, x + 3, 39 - (x - 18) * 0.45, M.rope, 3);
  if (k === 'totem') { for (let i = 0; i < 46; i++) for (let j = 0; j < 9; j++) A.put(8 + i, Math.round(26 - i * 0.28) + j, M.log, 4.4 - j * 0.35 + (nz(i >> 3, j, 3) - 0.5)); for (const i of [6, 8, 26, 28]) A.box(8 + i, Math.round(26 - i * 0.28), 1, 9, RED, 3.4); A.box(46, 17, 3, 3, M.dark, 1); A.box(46, 21, 6, 1, BONE, 4.6); A.line(50, 13, 58, 4, BONE, 4, 2); for (const x of [18, 38]) A.box(x, 34 - x * 0.28 - 6, 2, 11, M.rope, 4); }
  else for (let i = 0; i < 30; i++) for (let j = 0; j < 13; j++) { const e = Math.hypot((i - 14.5) / 15.5, (j - 6) / 7); if (e < 1) A.put(12 + i, Math.round(24 - i * 0.28) + j, k === 'tent' ? (j % 5 < 2 ? PALE : HIDE) : k === 'pit' ? M.log : PALE, 3.8 - j * 0.22 + (nz(i >> 1, j >> 1, 4) - 0.5) * 0.8 - (i % 11 === 6 ? 1.6 : 0)); }
  if (cart) { wheel(A, 22, 36, k === 'horde' ? 10 : 8); if (k === 'horde') wheel(A, 44, 32, 9); }   // con la rueda, la rastra es un carro
  return A.done(0);
}
export const orcIcon = k => framed(k === 'load' ? keep('l', () => loadArt('tent')) : orcArt(k === 'half' ? { kind: 'work', of: 'tent', parts: 5 } : k === 'tent' ? { kind: 'hut' } : k === 'bigtent' ? { kind: 'hut', level: 2 } : k === 'horde1' || k === 'horde2' || k === 'horde' ? { kind: 'hut', horde: k === 'horde1' ? 1 : k === 'horde2' ? 2 : 3, owners: [1] } : k === 'smoker' ? { kind: 'smoker', hung: 4, ready: 2 } : k === 'totem' ? { totem: true, hung: ['bear', 'cow', 'wolf', 'boar'] } : { kind: k, lit: true, meat: 3 }, { items: { meat: 16, hide: 6 } }));

const WIDE = { tent: 38, pit: 26, totem: 16, ring: 0, smoker: 24, horde: 62 };
export function drawOrc(ctx, x, y, t, st, inv, sel, timeMs, hand, p) {
  const S = t / 32, k = kindOf(st), y0 = y + 0.35 * t;
  if (st.loose) {                                                          // mira hacia el que lo arrastra
    const big = k === 'horde' && st.horde > 1, f = framed(big ? keep('L' + st.horde, () => hordeLoad(st.horde)) : keep('l' + k + (st.cart ? 'c' : ''), () => loadArt(k, st.cart)), sel), left = hand ? hand.x < p.x : false; ctx.save(); ctx.translate(x, y0); if (left) ctx.scale(-1, 1); ctx.fillStyle = 'rgba(40,46,92,0.22)'; ctx.beginPath(); ctx.ellipse((big ? -30 : -6) * S, (big ? 6 : 1) * S, (big ? 50 : 26) * S, 7 * S, 0, 0, PI * 2); ctx.fill();
    ctx.drawImage(f, -(big ? LX + 1 : 36) * S, -(big ? LY + 1 : 36) * S, f.width * S, f.height * S); ctx.restore();
    if (hand) drawTow(ctx, x + (hand.x - p.x) * t, y + (hand.y - p.y) * t - 0.36 * t, x + (left ? -1 : 1) * (big ? 30 : 31) * S, y0 - (big ? 25 : 20) * S, S); return;   // la soga: del hombro del que tira a la punta de las varas
  }
  const f = framed(orcArt(st, inv), sel), big = k === 'horde', r = big && (st.horde > 1 || st.of === 'horde') ? (st.horde > 2 ? 112 : 84) : WIDE[k], ax = big ? GX : CX, ay = big ? GY : CY;
  if (r) { ctx.fillStyle = 'rgba(40,46,92,0.24)'; ctx.beginPath(); ctx.ellipse(x + (big ? 4 : 8) * S, y0 + (big ? 11 : 9) * S, r * 1.05 * S, r * (big ? 0.13 : 0.36) * S, 0, 0, PI * 2); ctx.fill(); }
  ctx.drawImage(f, x - (ax + 1) * S, (k === 'ring' ? y : y0) - (ay + 1) * S, f.width * S, f.height * S);
  if (k === 'pit' && st.lit) {
    const b = Math.sin(timeMs / 150) * 0.5 + Math.sin(timeMs / 91) * 0.5; ctx.fillStyle = `rgba(255,186,88,${0.26 + b * 0.07})`; ctx.beginPath(); ctx.ellipse(x, y0 + 2 * S, (24 + b * 2) * S, (15 + b) * S, 0, 0, PI * 2); ctx.fill();
    for (let i = 0; i < 4; i++) { const v = (timeMs / 2800 + i / 4) % 1; ctx.fillStyle = `rgba(110,104,112,${0.26 * (1 - v)})`; ctx.beginPath(); ctx.arc(x + Math.sin(v * 5 + i) * 4 * S + v * 7 * S, y0 - (20 + v * 40) * S, (3 + v * 7) * S, 0, PI * 2); ctx.fill(); }
  } else if (k === 'smoker' && st.hung > 0) for (let i = 0; i < 4; i++) { const v = (timeMs / 4200 + i / 4) % 1; ctx.fillStyle = `rgba(196,192,198,${0.32 * (1 - v)})`; ctx.beginPath(); ctx.arc(x + Math.sin(v * 5 + i) * 4 * S + v * 6 * S, y0 - (22 + v * 46) * S, (3 + v * 6) * S, 0, PI * 2); ctx.fill(); }
  else if (big && st.kind !== 'work' && st.owners?.length) for (let i = 0; i < 3; i++) { const v = (timeMs / 4000 + i / 3) % 1; ctx.fillStyle = `rgba(150,146,152,${0.3 * (1 - v)})`; ctx.beginPath(); ctx.arc(x + (21 + Math.sin(v * 4 + i) * 3 + v * 8) * S, y0 - ((st.horde > 1 ? 102 : 74) + v * 26) * S, (3 + v * 6) * S, 0, PI * 2); ctx.fill(); }
  else if (k === 'tent' && st.kind !== 'work' && st.owners?.length) for (let i = 0; i < 3; i++) { const v = (timeMs / 3800 + i / 3) % 1; ctx.fillStyle = `rgba(206,204,208,${0.2 * (1 - v)})`; ctx.beginPath(); ctx.arc(x + Math.sin(v * 4 + i) * 3 * S, y0 - (62 + v * 22) * S, (2 + v * 5) * S, 0, PI * 2); ctx.fill(); }
}
