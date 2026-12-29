// Lo que hacen crecer los elfos (world/elf-folk.js): el árbol madre, la casa viva, el huerto de hierbas y el claro de la danza.
// A 32 puntos por casilla. Nada está cortado ni clavado: son troncos trenzados, raíces a la vista y hojas. Lo que crece se ve crecer: un brote, después las varas sueltas,
// y al final la copa cerrada. La luz cálida sale de flores y de las ventanas, no de lámparas.
import { Art, M, dye, framed, nz } from './build-kit.js?v=621';
import { HERBS } from '../world/elf-folk.js?v=621';

const PI = Math.PI, W = 176, H = 176, CX = 87, CY = 136, PALE = dye('#b9a184'), DEEP = dye('#4a7a4c'), FRESH = dye('#7fb35a'), PETAL = dye('#f2e2a8'), PINK = dye('#e6a2c0'), CAP = dye('#d8a47c'), WHITE = dye('#efe8d8'), GLOW = M.glass;
const cache = new Map(), keep = (k, mk) => { let c = cache.get(k); if (!c) { if (cache.size > 120) cache.clear(); cache.set(k, c = mk()); } return c; };
// Una vara viva: se afina hacia la punta, con la luz a la izquierda y vetas a lo largo.
function limb(A, pts, w0, w1, r = PALE) {
  let len = 0; const seg = pts.slice(1).map((p, i) => { const d = Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]); len += d; return d; }); let s = 0;
  seg.forEach((d, i) => { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = Math.max(1, Math.ceil(d)); for (let k = 0; k <= n; k++) { const u = (s + d * k / n) / len, w = Math.max(1, Math.round(w0 + (w1 - w0) * u)), x = x0 + (x1 - x0) * k / n, y = Math.round(y0 + (y1 - y0) * k / n), a = Math.round(x - w / 2); for (let j = 0; j < w; j++) A.put(a + j, y, r, 4.3 - (j + 0.5) / w * 2.6 + (nz(a + j, y >> 2, 5) - 0.5) * 0.7); } s += d; });
}
const curve = (x0, y0, x1, y1, bx, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [x0 + (x1 - x0) * u + Math.sin(u * PI) * bx, y0 + (y1 - y0) * u]; });
// Una mata de hojas redonda: arriba a la izquierda le da la luz, abajo queda honda, y el borde sale deshilachado.
function clump(A, cx, cy, rx, ry, r, seed, bloom = null, much = 0) {
  for (let y = -ry - 1; y <= ry + 1; y++) for (let x = -rx - 1; x <= rx + 1; x++) {
    const e = Math.hypot(x / rx, y / ry), n = nz((cx + x) >> 1, (cy + y) >> 1, seed); if (e > 0.88 + n * 0.2) continue;
    const l = 3.4 - x / rx * 0.8 - y / ry * 1.35 + (n - 0.5) * 1.5 + (nz(cx + x, cy + y, seed + 3) - 0.5) * 0.6 - (e > 0.8 && y > 0 ? 0.6 : 0); A.roof(Math.round(cx + x), Math.round(cy + y), r, l);
  }
  if (bloom) for (let k = 0; k < much; k++) { const a = nz(k, seed, 11) * PI * 2, q = Math.sqrt(nz(k, seed, 12)) * 0.86, x = Math.round(cx + Math.cos(a) * rx * q), y = Math.round(cy + Math.sin(a) * ry * q); A.box(x, y, 2, 2, bloom, 4.6); A.put(x, y, bloom, 5); A.put(x + 1, y + 1, bloom, 3); }
}
const tuft = (A, x, y, h = 4, r = FRESH) => { for (const k of [-2, 0, 2]) A.line(x + (k >> 1), y, x + k, y - h + Math.abs(k) / 2, r, 3.6 + k * 0.2); };
const root = (A, x, y, x1, y1, w = 5) => limb(A, [[x, y], [(x + x1) / 2, (y + y1) / 2 - 2], [x1, y1]], w, 1);
const lamp = (A, x, y, l = 5) => { A.line(x, y - l, x, y, M.moss, 3); A.box(x - 1, y, 4, 3, GLOW, 4); A.box(x, y + 1, 2, 1, GLOW, 5); A.box(x, y + 3, 2, 1, PETAL, 3); };   // una flor que alumbra, colgada

// El árbol madre: tronco ancho de varias varas juntas, un hueco con la comida y una copa de tres pisos. g: cuánto creció.
function heartArt(g, food) {
  const A = new Art(W, H), foot = CY + 10, k = 0.42 + g * 0.58, h = Math.round(74 * k), w = 13 + 15 * k, top = foot - h;
  for (const [a, b] of [[-1.5, 2], [-0.95, 6], [0.95, 6], [1.55, 1]]) root(A, CX + a * w * 0.3, foot - 6, CX + a * w, foot + b, 4 + 4 * k);
  for (let j = 0; j < h; j++) { const u = j / h, r = w * (0.5 - 0.2 * Math.sin(Math.min(1, u * 1.25) * PI / 2) + (u > 0.72 ? (u - 0.72) * 0.7 : 0) + (u < 0.12 ? (0.12 - u) * 1.4 : 0)), tw = Math.sin(u * 3 + 0.4) * 2.4 * k; for (let x = -Math.round(r); x <= r; x++) { const v = x / r, ply = Math.sin(v * 5.4 + u * 4.2); A.put(Math.round(CX + x + tw), foot - j, PALE, 3.2 - v * 1.1 + ply * 0.75 + (nz(x, j >> 3, 5) - 0.5) * 0.7 - (j > h - 12 * k ? 0.8 : 0)); } }   // varios troncos que se enroscaron y se hicieron uno
  for (const s of [-1, 1]) limb(A, curve(CX + s * w * 0.2, foot - h * 0.62, CX + s * w * 0.95, top - 2, -s * 3), w * 0.3, w * 0.16);
  const C = [[-34, -4, 24, 17, DEEP], [35, -2, 24, 17, DEEP], [0, 0, 30, 18, DEEP], [-23, -20, 25, 18, M.leaf], [24, -19, 25, 18, M.leaf], [-1, -34, 28, 20, M.leaf], [-12, -44, 15, 11, FRESH], [13, -42, 12, 9, FRESH]];
  C.forEach(([x, y, rx, ry, r], i) => clump(A, Math.round(CX + x * k), Math.round(top + 3 + y * k), Math.round(rx * k), Math.round(ry * k), r, i * 7 + 1, g > 0.35 ? (i % 2 ? PETAL : WHITE) : null, Math.round(g * (i < 3 ? 5 : 9))));
  const hw = Math.round(w * 0.27), hy = foot - 4; for (let j = 0; j < hw * 2.6; j++) { const u = j / (hw * 2.6), r = Math.round(hw * Math.sqrt(Math.max(0, 1 - u * u)) * (u < 0.1 ? 0.9 : 1)); A.box(CX - r - 1, Math.round(hy - j), 1, 1, PALE, 5); A.box(CX + r + 1, Math.round(hy - j), 1, 1, PALE, 1.4); for (let x = -r; x <= r; x++) A.put(CX + x, Math.round(hy - j), M.dark, 0.6 + (j < 3 ? 1.2 : 0)); }
  for (let i = 0; i < Math.min(food, 6); i++) { const x = CX - 5 + (i % 3) * 4 + (i > 2 ? 2 : 0), y = hy - 2 - (i > 2 ? 3 : 0), r = [M.red, dye('#d8a040'), dye('#8a5a9a')][i % 3]; A.box(x, y, 3, 3, r, 3.4); A.put(x, y, r, 5); }
  if (g > 0.5) for (const [x, y] of [[-30, 8], [28, 10], [-13, 13], [14, 14]]) lamp(A, Math.round(CX + x * k), Math.round(top + 6 + y * k), 6);
  for (const x of [-26, -19, 21, 28]) tuft(A, Math.round(CX + x * k), foot + 5); return A.done(0);
}
// La casa viva. g: cuánto creció; knots: cuántas veces le guiaron las ramas.
function homeArt(g, knots, warm) {
  const A = new Art(W, H), foot = CY + 12, k = Math.max(0.12, g), h = Math.round(14 + 40 * k), top = foot - h, R0 = 30 * Math.min(1, 0.35 + k * 0.65), V = [-1, -0.72, -0.42, 0.42, 0.72, 1];
  for (const s of [-1, 1]) if (k > 0.4) root(A, CX + s * R0 * 0.8, foot - 3, CX + s * (R0 + 10), foot + 3, 5);
  if (knots > 1) for (let j = 0; j < h - 4; j++) { const u = j / h, r = Math.round(R0 * (0.92 - u * u * 0.32)); for (let x = -r; x <= r; x++) A.put(CX + x, foot - j, PALE, 2.5 - x / r * 0.9 + (((x + ((j / 5) | 0) * 3) % 6 + 6) % 6 < 2 ? -0.9 : 0.3) + (nz(x >> 1, j >> 2, 4) - 0.5) * 0.6 - (j < 3 ? 0.7 : 0)); }
  V.forEach((a, i) => { const s = Math.sign(a), lean = knots > 0 ? -s * R0 * 0.36 * Math.min(1, k * 1.2) : s * 5 * k; limb(A, curve(CX + a * R0, foot + (Math.abs(a) > 0.9 ? 0 : 2), CX + a * R0 * 0.8 + lean * Math.abs(a), top + (i % 2) * 3, s * 3 * k), 3 + 4 * k, 1.5 + 2 * k); });
  if (knots > 0) for (let q = 0; q < knots * 2; q++) { const y = foot - 12 - q * 7, r = R0 * (0.93 - q * 0.035); if (y > top + 2) for (const s of [-1, 1]) A.line(CX + s * r, y + (q % 2 ? 4 : 0), CX + s * r * 0.36, y + (q % 2 ? 0 : 4), PALE, s < 0 ? 4.6 : 3.4, 1, 2); }
  if (g < 0.34) { for (const a of V) tuft(A, Math.round(CX + a * R0), top + 2, 6); for (let x = -22; x <= 22; x++) if (nz(x, 2, 8) > 0.45) A.put(CX + x, foot + 4, M.soil, 3); return A.done(0); }
  const L = [[-26, 2, 20, 12, DEEP], [27, 3, 20, 12, DEEP], [0, 0, 26, 12, DEEP], [-15, -10, 22, 13, M.leaf], [17, -9, 21, 13, M.leaf], [0, -19, 21, 12, M.leaf], [-7, -25, 11, 7, FRESH]], full = Math.min(1, (g - 0.2) / 0.8);
  L.slice(0, Math.max(2, Math.ceil(full * L.length))).forEach(([x, y, rx, ry, r], i) => clump(A, Math.round(CX + x * k), Math.round(top + 1 + y * k), Math.max(5, Math.round(rx * k)), Math.max(4, Math.round(ry * k)), r, i * 5 + 40, g >= 1 ? PINK : null, 4));
  if (knots > 1) {                                                        // la puerta, en arco, y dos ventanas como gotas
    const lit = warm ? GLOW : M.dark; for (let j = 0; j < 27; j++) { const r = Math.round(8 * Math.sqrt(Math.max(0, 1 - ((j - 12) / 15 > 0 ? ((j - 12) / 15) ** 2 : 0)))); A.box(CX - r - 2, foot - j, 2, 1, PALE, 5); A.box(CX + r + 1, foot - j, 2, 1, PALE, 1.8); for (let x = -r; x <= r; x++) A.put(CX + x, foot - j, M.dark, 0.7 + (warm ? Math.max(0, 1 - j / 14) * 1.6 : j < 3 ? 1 : 0)); }
    if (warm) for (let j = 0; j < 14; j++) for (let x = -4; x <= 4; x++) if (Math.hypot(x / 4.5, (j - 8) / 7) < 1) A.put(CX + x, foot - 4 - j, GLOW, 2.6 - Math.hypot(x / 4.5, (j - 8) / 7) * 1.4);
    for (const s of [-1, 1]) for (let j = 0; j < 9; j++) { const r = Math.round(3.2 * Math.sin((j + 1) / 10 * PI)); A.box(CX + s * 18 - r - 1, foot - 24 + j, r * 2 + 2, 1, PALE, 1.6); A.box(CX + s * 18 - r, foot - 24 + j, r * 2, 1, lit, warm ? 4 : 0.8); }
    if (g >= 1) { lamp(A, CX - 13, foot - 37, 4); lamp(A, CX + 11, foot - 36, 5); A.box(CX - 9, foot + 1, 18, 2, M.moss, 3.6); A.box(CX - 7, foot + 3, 14, 1, M.moss, 2.6); }
  }
  for (const x of [-36, 34, -28]) tuft(A, CX + x, foot + 4); return A.done(0);
}
// El huerto: un cantero de raíces trenzadas, con matas de tres hierbas. n: cuántas hay para cortar.
function herbsArt(g, n, wet) {
  const A = new Art(W, H), cy = CY + 6, r = 34;
  for (let x = -r; x <= r; x++) for (let y = -13; y <= 13; y++) { const e = Math.hypot(x / r, y / 13); if (e < 0.93) A.put(CX + x, cy + y, wet ? M.wet : M.soil, 3 + (nz(x >> 1, y >> 1, 4) - 0.5) * 1.6 - (((y + 40) % 7) < 2 ? 0.8 : 0)); }
  const L = Array.from({ length: HERBS }, (_, i) => [-22 + (i % 4) * 15 + (i > 3 ? -5 : 2), i > 3 ? 6 : -3, i]);
  for (const s of [0, 1]) for (let i = 0; i < 44; i++) { const a = PI + i / 43 * PI, x = Math.cos(a) * r, y = Math.sin(a) * 13 + Math.sin(i * 0.8 + s * PI) * 1.4; A.box(Math.round(CX + x) - 1, Math.round(cy + y), 3, 2, PALE, 3.6 - x / r + s * 0.5); }
  for (const [x, y, i] of L) {
    const ready = i < Math.floor(n), k = g < 1 ? g : ready ? 1 : i === Math.floor(n) ? 0.35 + (n % 1) * 0.6 : 0.3, X = CX + x, Y = cy + y, hgt = Math.round(5 + 9 * k);
    if (i % 3 === 0) { for (const a of [-3, 0, 3]) { A.line(X, Y, X + a, Y - hgt, M.moss, 4); if (ready) { A.box(X + a - 1, Y - hgt - 2, 3, 3, WHITE, 4.6); A.put(X + a, Y - hgt - 1, M.gold, 4); } } }
    else if (i % 3 === 1) { for (let j = 0; j < hgt; j += 3) for (const s of [-1, 1]) A.box(X + (s < 0 ? -3 : 1), Y - j - 1, 3, 2, FRESH, s < 0 ? 4.6 : 3); A.line(X, Y, X, Y - hgt, DEEP, 3); }
    else { for (const a of [-5, -2, 2, 5]) A.line(X, Y, X + a, Y - hgt + Math.abs(a), dye('#8ec8a0'), 4 - a * 0.15, 2); if (ready) for (const a of [-2, 2]) A.box(X + a, Y - hgt - 1, 2, 3, PINK, 4.4); }
  }
  for (const s of [0, 1]) for (let i = 0; i < 50; i++) { const a = i / 49 * PI, x = Math.cos(a) * r, y = Math.sin(a) * 13 + Math.sin(i * 0.8 + s * PI) * 1.6; A.box(Math.round(CX + x) - 1, Math.round(cy + y), 3, 3, PALE, 4 - x / r + s * 0.5); A.box(Math.round(CX + x) - 1, Math.round(cy + y) + 3, 3, 1, PALE, 1.4); }
  return A.done(0);
}
// El claro: pasto corto y un círculo de hongos. Va al ras del suelo, porque adentro se baila.
function gladeArt(g) {
  const A = new Art(W, H), cy = CY, n = Math.round(26 * g);
  for (let x = -74; x <= 74; x++) for (let y = -38; y <= 38; y++) { const e = Math.hypot(x / 74, y / 38) + (nz(x >> 2, y >> 1, 2) - 0.5) * 0.12; if (e < 0.98 && (g >= 1 || nz(x >> 1, y >> 1, 9) < g + 0.2)) A.put(CX + x, cy + y, M.leaf, (e > 0.9 ? 2.4 : 3.5) + (nz(x >> 1, y, 7) - 0.5) * 0.9 - (Math.abs(e - 0.68) < 0.09 ? 0.7 : 0) + (e < 0.25 ? 0.6 : 0)); }
  for (let k = 0; k < 30 * g; k++) { const a = nz(k, 3, 21) * PI * 2, q = 0.15 + nz(k, 4, 22) * 0.4, x = Math.round(CX + Math.cos(a) * 74 * q), y = Math.round(cy + Math.sin(a) * 38 * q); A.box(x, y, 2, 1, k % 3 ? WHITE : PINK, 4.8); }
  Array.from({ length: 26 }, (_, i) => { const a = i / 26 * PI * 2 + 0.1; return [Math.round(CX + Math.cos(a) * 73), Math.round(cy + Math.sin(a) * 36), i]; }).filter(s => s[2] < n).sort((a, b) => a[1] - b[1]).forEach(([x, y, i]) => {
    const b = i % 3 === 0 ? 1 : 0, h = 4 + b * 3, r = 3 + b * 2, c = i % 4 === 1 ? WHITE : CAP; A.box(x - 1, y - h, 3, h + 1, WHITE, 3.6); A.box(x + 1, y - h, 1, h + 1, WHITE, 2); for (let j = 0; j < 3 + b; j++) { const w = Math.round(r * Math.sqrt(1 - ((3 + b - 1 - j) / (3.4 + b)) ** 2)); A.box(x - w, y - h - 3 - b + j, w * 2 + 1, 1, c, 4.8 - j * 0.8); } A.put(x - 1, y - h - 2 - b, c, 5); if (b) { A.put(x + 2, y - h - 2, WHITE, 5); A.put(x - 3, y - h - 1, WHITE, 5); }
  });
  return A.done(0);
}
const kindOf = st => (st.kind === 'work' ? st.of : st.heart ? 'heart' : st.kind === 'hut' ? 'home' : st.kind), step = (v, n) => Math.round(Math.max(0, Math.min(1, v)) * n) / n;
export function elfArt(st, inv = null) {
  const half = st.kind === 'work', k = kindOf(st), g = half ? step(Math.max(0.06, st.g ?? 0), 14) * 0.96 : 1;
  if (k === 'home') { const n = half ? st.knots ?? 0 : 3, lit = !half && (st.owners?.length ?? 0) > 0; return keep(`h${g}.${n}.${lit}`, () => homeArt(g, n, lit)); }
  if (k === 'herbs') { const n = half ? 0 : Math.floor((st.n ?? 0) * 2) / 2, wet = (st.wet ?? 0) > 0.03; return keep(`e${g}.${n}.${wet}`, () => herbsArt(g, n, wet)); }
  if (k === 'glade') return keep('g' + g, () => gladeArt(g));
  const G = step(st.g ?? 1, 20), f = Math.min(6, Math.ceil(Object.values(inv?.items ?? {}).reduce((a, b) => a + b, 0) / 5)); return keep(`m${G}.${f}`, () => heartArt(G, f));
}
export const elfIcon = k => framed(elfArt(k === 'half' ? { kind: 'work', of: 'home', g: 0.6, knots: 1 } : k === 'home' ? { kind: 'hut', owners: [1] } : k === 'heart' ? { heart: true, g: 1 } : { kind: k, n: 7, wet: 1 }, { items: { apple: 20 } }));

const WIDE = { home: 38, herbs: 0, heart: 30, glade: 0 };
export function drawElf(ctx, x, y, t, st, inv, sel, timeMs) {
  const S = t / 32, k = kindOf(st), y0 = y + 0.35 * t, f = framed(elfArt(st, inv), sel), r = WIDE[k] * (k === 'heart' ? 0.5 + (st.g ?? 1) * 0.8 : st.kind === 'work' ? 0.4 + (st.g ?? 0) * 0.6 : 1);
  if (r) { ctx.fillStyle = 'rgba(40,46,92,0.24)'; ctx.beginPath(); ctx.ellipse(x + 8 * S, y0 + 11 * S, r * 1.05 * S, r * 0.34 * S, 0, 0, PI * 2); ctx.fill(); }
  ctx.drawImage(f, x - (CX + 1) * S, (k === 'glade' ? y : y0) - (CY + 1) * S, f.width * S, f.height * S);
  if (k === 'heart' && (st.g ?? 1) > 0.5) for (let i = 0; i < 6; i++) {    // pétalos que se sueltan y bajan
    const v = (timeMs / 7000 + i / 6) % 1, a = Math.min(1, v * 6, (1 - v) * 4); ctx.fillStyle = `rgba(250,238,190,${0.85 * a})`; ctx.fillRect(Math.round(x + (Math.sin(i * 2.4) * 40 + Math.sin(v * 9 + i) * 6) * S), Math.round(y0 - (74 - v * 78) * S), Math.max(1, 1.6 * S), Math.max(1, 1.6 * S));
  }
}
