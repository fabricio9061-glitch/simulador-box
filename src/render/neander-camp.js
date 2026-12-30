// Lo que arman los neandertales (world/neander-folk.js): el hogar, con sus piedras en ronda, la leña y lo que guardan al lado, y el refugio de ramas y cueros, sujeto con piedras y
// huesos. A 32 puntos por casilla, con los mismos materiales que lo demás (build-kit.js). A medio hacer se ven primero las ramas y después los cueros.
import { Art, M, dye, framed, nz } from './build-kit.js?v=735';
import { costOf } from '../world/neander-folk.js?v=735';

const PI = Math.PI, W = 120, H = 96, CX = 59, CY = 66, HIDE = dye('#8a6242'), DARK = dye('#5f4634'), PALE = dye('#b8946a'), BONE = dye('#e6dcc0'), RAW = dye('#b04a40'), DONE = dye('#8a4e2e');
const cache = new Map(), keep = (k, mk) => { let c = cache.get(k); if (!c) { if (cache.size > 80) cache.clear(); cache.set(k, c = mk()); } return c; };
const rock = (A, x, y, w = 7, h = 5) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((i - (w - 1) / 2) / (w / 2 + 0.1)) ** 2 + ((j - (h - 1) / 2) / (h / 2 + 0.2)) ** 2 <= 1.05) A.put(x + i, y + j, M.stone, 4.4 - j * 0.55 - i * 0.16); };
const chop = (A, x, y, m) => { A.box(x, y, 6, 4, m, 3); A.box(x + 1, y - 1, 4, 1, m, 4.4); A.box(x, y + 3, 6, 1, m, 1.6); A.box(x + 6, y + 1, 3, 1, BONE, 4.4); };

// El refugio: bajo y redondeado, con la boca al sur. Los cueros son de distintos animales y se pisan unos a otros.
const PATCH = [[-24, 14, 0], [-8, 8, 1], [10, 9, 2], [26, 15, 0], [-31, 28, 2], [-13, 24, 0], [15, 25, 1], [31, 29, 2], [2, 16, 0]];
function shelterArt(done) {
  const A = new Art(W, H), foot = CY + 12, h = 40, R = 38, hide = Math.max(0, (done - 0.45) / 0.55), top = v => R * Math.sqrt(Math.max(0, 1 - (1 - v) ** 2.3));
  for (const [a, b] of [[-36, -6], [-25, -1], [-13, 3], [13, -3], [25, 1], [36, 6]]) for (let k = 0; k <= 30; k++) { const u = k / 30, x = CX + a + (b - a) * u ** 1.7, y = foot - 1 - Math.sin(u * PI / 2) * (h + 1); A.box(Math.round(x), Math.round(y), 2, 2, M.log, 3.8 - (a > 0 ? 0.8 : 0)); }
  if (done > 0.3) for (const v of [0.35, 0.66]) { const r = top(v) - 1; for (let x = -Math.round(r); x <= r; x++) A.put(CX + x, foot - h + Math.round(h * v) + Math.round((x / r) ** 2 * 3), M.bark, 3.4 - x / r); }
  for (let j = 0; j < h; j++) {
    const v = (j + 1) / h, r = top(v); if (v < 1 - hide) continue;
    for (let x = -Math.round(r); x <= r; x++) {
      let a = 0, b = 1e9, c = 1e9; PATCH.forEach(([px, py], i) => { const d = Math.hypot((x - px) * 0.85, j - py - 4); if (d < b) { c = b; b = d; a = i; } else if (d < c) c = d; });
      const m = [HIDE, DARK, PALE][PATCH[a][2]], edge = c - b < 1.2;
      A.roof(CX + x, foot - h + j, m, (edge ? 1.9 : 3.5) - x / R * 1.1 - v * 0.7 + (1 - v) * 0.9 + (nz(x >> 1, j >> 1, a) - 0.5) * 0.9 + (nz(x, j >> 2, 5) > 0.82 ? -0.5 : 0));
    }
  }
  if (hide > 0.6) { for (let j = 0; j < 24; j++) { const r = 11 * Math.sqrt(Math.max(0, 1 - (1 - (j + 1) / 24) ** 2.4)); for (let x = -Math.round(r); x <= r; x++) A.put(CX + x, foot - 24 + j, M.dark, 0.5 + (j > 19 ? 0.9 : 0)); A.box(Math.round(CX - r) - 2, foot - 24 + j, 2, 1, PALE, 4.4); A.box(Math.round(CX + r) + 1, foot - 24 + j, 2, 1, DARK, 2.6); } }   // la boca, con el cuero corrido
  if (done >= 1) { A.line(CX - 15, foot - 24, CX - 4, foot - 28, BONE, 4.2, 2); A.line(CX + 15, foot - 24, CX + 4, foot - 28, BONE, 3.6, 2); for (const [x, y] of [[-20, -h + 8], [18, -h + 7]]) A.line(CX + x, foot + y, CX + x + 7, foot + y + 9, M.log, 4, 2); }   // dos costillas en la entrada y ramas que aprietan los cueros
  if (done > 0.15) for (const [i, x] of [-40, -32, -24, -17, 12, 19, 27, 35].entries()) rock(A, CX + x, foot - 3 + (i % 3 === 1 ? 1 : 0), 7 + (i % 2), 5);
  if (done >= 1) { A.line(CX - 45, foot + 2, CX - 37, foot - 3, BONE, 4.4, 2); A.box(CX - 46, foot + 1, 3, 3, BONE, 4.8); }
  else for (let i = 0; i < 3; i++) { A.box(CX + 42, foot - 2 - i * 3, 13 - i, 3, i % 2 ? PALE : HIDE, 3); A.box(CX + 42, foot - 2 - i * 3, 13 - i, 1, i % 2 ? PALE : HIDE, 4.4); }
  return A.done(0);
}
// El hogar. lit: prendido; roast: carne lista; raw: la que se está asando; wood, hides y food: lo que guardan.
function hearthArt(lit, roast, raw, wood, hides, food) {
  const A = new Art(W, H), foot = CY + 8;
  for (let x = -24; x <= 24; x++) for (let y = -10; y <= 10; y++) { const r = Math.hypot(x / 24, y / 10.4) + (nz(x >> 1, y >> 1, 2) - 0.5) * 0.12; if (r < 1) A.put(CX + x, foot - 1 + y, r < 0.72 ? M.coal : M.soil, r < 0.72 ? 1.5 + (nz(x, y, 6) - 0.5) * 1.8 : 2.4); }
  const S = Array.from({ length: 12 }, (_, i) => [Math.round(CX + Math.cos(i / 12 * PI * 2 + 0.2) * 20) - 3, Math.round(foot - 2 + Math.sin(i / 12 * PI * 2 + 0.2) * 8) - 2, i]);
  for (const [x, y, i] of S) if (y < foot - 3) rock(A, x, y, 7 + i % 2, 5);
  for (const [a, b] of [[-11, 7], [9, -8], [-3, 11]]) A.line(CX + a, foot + 3, CX + b, foot - 5, M.bark, lit ? 2.2 : 3.2, 3);
  if (lit) for (let x = -12; x <= 12; x++) { const t = (1 - Math.abs(x) / 13) * 19 * (0.6 + nz(x, 3) * 0.7); for (let j = 0; j < t; j++) A.put(CX + x, foot + 1 - j, M.fire, 5.2 - j / 4.4 - Math.abs(x) * 0.09); }
  for (const [x, y, i] of S) if (y >= foot - 3) rock(A, x, y, 7 + i % 2, 5);
  for (let i = 0; i < Math.min(4, roast + raw); i++) { const x = CX - 19 + i * 11, m = i < raw ? RAW : DONE; A.line(x, foot + 10, x + 4, foot - 9, M.log, 4, 1, 1); A.box(x + 1, foot - 10, 6, 6, m, 3.4); A.box(x + 2, foot - 11, 4, 1, m, 4.8); A.box(x + 1, foot - 5, 6, 1, m, 1.6); }   // clavada en palitos, contra la brasa
  for (let i = 0; i < wood; i++) { const y = foot + 1 - (i >> 1) * 4, x = CX - 49 + (i % 2) * 3; A.box(x, y, 18, 4, M.bark, 3); A.box(x, y, 18, 1, M.bark, 4.4); A.box(x, y + 3, 18, 1, M.bark, 1.6); A.box(x + 16, y, 3, 4, M.log, 4.6); }
  for (let i = 0; i < hides; i++) { A.box(CX + 29, foot - 8 - i * 3, 15, 3, i % 2 ? PALE : HIDE, 3); A.box(CX + 29, foot - 8 - i * 3, 15, 1, i % 2 ? PALE : HIDE, 4.5); }
  if (food) { for (let x = -10; x <= 10; x++) for (let y = -3; y <= 3; y++) if ((x / 10.4) ** 2 + (y / 3.4) ** 2 <= 1) A.put(CX + 40 + x, foot + 4 + y, HIDE, 2.8 - x * 0.05); for (let i = 0; i < food; i++) chop(A, CX + 32 + (i % 3) * 5, foot + 1 + (i > 2 ? 3 : 0), i % 2 ? DONE : RAW); }   // la carne, sobre un cuero
  return A.done(0);
}
export function neanderArt(st, inv = null) {
  if (st.kind === 'work' || st.kind === 'hut') { const d = st.kind === 'work' ? Math.max(0.16, st.parts / costOf(st.of) * 0.97) : 1; return keep('s' + d.toFixed(2), () => shelterArt(d)); }
  const g = q => inv?.items?.[q] ?? 0, n = [st.lit ? 1 : 0, Math.min(4, Math.floor(st.meat ?? 0)), st.raw ? Math.min(3, st.raw) : 0, Math.min(8, Math.ceil(g('wood') / 3)), Math.min(4, Math.ceil(g('hide') / 2)), Math.min(5, Math.ceil((g('meat') + g('dmeat')) / 4))];
  return keep('h' + n.join('.'), () => hearthArt(...n));
}
export const neanderIcon = k => framed(neanderArt(k === 'half' ? { kind: 'work', of: 'shelter', parts: 5 } : k === 'shelter' ? { kind: 'hut' } : { hearth: true, lit: true, meat: 2 }, { items: { wood: 9, hide: 4, dmeat: 8 } }));
export function drawNeander(ctx, x, y, t, st, inv, sel, timeMs) {
  const S = t / 32, y0 = y + 0.35 * t, home = !st.hearth, f = framed(neanderArt(st, inv), sel);
  ctx.fillStyle = 'rgba(40,46,92,0.22)'; ctx.beginPath(); ctx.ellipse(x + (home ? 7 : 2) * S, y0 + 9 * S, (home ? 42 : 28) * S, (home ? 9 : 10) * S, 0, 0, PI * 2); ctx.fill();
  ctx.drawImage(f, x - (CX + 1) * S, y0 - (CY + 1) * S, f.width * S, f.height * S);
  const smoke = (n, up, k, dx, ms) => { for (let i = 0; i < n; i++) { const v = (timeMs / ms + i / n) % 1; ctx.fillStyle = `rgba(150,146,152,${k * (1 - v)})`; ctx.beginPath(); ctx.arc(x + (dx + Math.sin(v * 5 + i) * 4 + v * 7) * S, y0 - (up + v * 36) * S, (3 + v * 7) * S, 0, PI * 2); ctx.fill(); } };
  if (st.lit) { const b = Math.sin(timeMs / 150) * 0.5 + Math.sin(timeMs / 91) * 0.5; ctx.fillStyle = `rgba(255,186,88,${0.24 + b * 0.07})`; ctx.beginPath(); ctx.ellipse(x, y0 + 1 * S, (23 + b * 2) * S, (14 + b) * S, 0, 0, PI * 2); ctx.fill(); smoke(4, 18, 0.26, 0, 2800); }
}
