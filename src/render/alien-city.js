// La torre de los aliens (world/alien-folk.js): tres raíces de tierra derretida que suben juntas con vainas arriba; después dos jardines que flotan a los costados, y
// al final toda entera en el aire. Va en dos dibujos, el suelo y lo de arriba, para que lo de arriba pueda mecerse. A 32 puntos por casilla.
import { Art, M, dye, nz } from './build-kit.js?v=636';
import { bubble, EARTH, GLOW, HULL, PI, SE, SHELL } from './alien-shell.js?v=636';

export const SX = 131, SY = 192;                                           // el pie, dentro del dibujo
const SW = 264, SH = 236, FOOT = SY + 2, SOIL = dye('#7a5c4a');
// Un plato en el aire: arriba plano, abajo una panza que se afina, con un aro de luz en el canto. top: de qué es el piso.
function dish(A, cx, cy, rx, deep, top = SHELL, done = 1) {
  const ry = rx * 0.36; rx = Math.round(rx * done);
  for (let j = 0; j < deep + ry; j++) { const v = j / (deep + ry), w = Math.round(rx * Math.sqrt(Math.max(0, 1 - v * v)) ** 1.5); for (let x = -w; x <= w; x++) { const u = x / Math.max(1, w); A.put(cx + x, Math.round(cy + j), SHELL, 2.7 - u * 1.3 - v * 1.2 + (Math.abs(((u * 4 + 8) % 1) - 0.5) < 0.09 ? -0.7 : 0) + (nz((cx + x) >> 2, (cy + j) >> 2, 6) - 0.5) * 0.4); } }
  for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -rx; x <= rx; x++) { const e = (x / rx) ** 2 + (y / ry) ** 2; if (e > 1) continue; A.put(cx + x, Math.round(cy + y), e > 0.86 ? SHELL : top, e > 0.86 ? 4.3 - x / rx * 0.9 : (top === SHELL ? 3.35 : 2.4) + (nz((cx + x) >> 1, y >> 1, 8) > 0.74 ? 0.6 : 0)); }
  for (let k = 0; k < 60; k++) { const a = k / 60 * PI, x = Math.round(cx + Math.cos(a) * rx * 0.97), y = Math.round(cy + Math.sin(a) * ry + 3); if (k % 6 < 3) A.box(x - 1, y, 2, 2, GLOW, 4.6); }
}
// Las tres raíces que se trenzan. y0: el pie; y1: la punta; w: lo que se abren abajo.
function braid(A, cx, y0, y1, w, thick, done = 1) {
  const n = y0 - y1, m = Math.round(n * done), S = [];
  for (let j = 0; j < m; j++) { const v = j / n; for (const f of [0, 1, 2]) { const a = f / 3 * 2 * PI + v * 5.5; S.push([Math.sin(a), cx + Math.cos(a) * (w * (1 - v) ** 2.4 + thick * 0.62), y0 - j + Math.sin(a) * w * (1 - v) ** 2.4 * SE * 0.6, thick * (1 - v * 0.38), j]); } }
  S.sort((a, b) => a[0] - b[0]); for (const [z, x, y, r, j] of S) for (let i = -Math.round(r); i <= Math.round(r); i++) A.put(Math.round(x + i), Math.round(y), done < 1 && j > m - 4 ? GLOW : SHELL, done < 1 && j > m - 4 ? 5 : 3.1 - i / r * 1.3 + z * 0.6 + (nz(j >> 2, i, 7) - 0.5) * 0.4);
}
export function spireGround(lvl, g) {
  const A = new Art(SW, SH), loose = lvl > 2 ? g : 0;
  for (let y = -15; y <= 15; y++) for (let x = -38; x <= 38; x++) { const e = Math.hypot(x / 38, y / 15) + (nz(x >> 2, y >> 1, 3) - 0.5) * 0.16; if (e < 0.95) A.put(SX + x, FOOT + y, e > 0.62 ? EARTH : SOIL, 3 - x / 38 * 0.7 + (nz(x >> 1, y >> 1, 4) - 0.5) * 1.1 - (e < 0.62 ? 0.9 : 0)); }
  if (loose > 0.55) {                                                      // cuando se suelta queda el hueco, con un aro que alumbra
    for (let y = -9; y <= 9; y++) for (let x = -24; x <= 24; x++) { const e = Math.hypot(x / 24, y / 9); if (e < 1) A.put(SX + x, FOOT + y, e > 0.8 ? SHELL : GLOW, e > 0.8 ? 3.9 - x / 24 - (y < 0 ? 0.8 : 0) : e > 0.5 ? 3.4 : 4.8); }
    for (const a of [0.35, 1.2, 1.95, 2.8]) { const x = Math.round(SX + Math.cos(a) * 29), y = Math.round(FOOT + Math.sin(a) * 11); A.box(x - 2, y - 7, 5, 8, SHELL, 3.2); A.box(x - 2, y - 7, 2, 8, SHELL, 4.4); A.box(x - 1, y - 9, 3, 2, GLOW, 4.8); }
  }
  return A.done(0);
}
const HOLD = [[-14, -2], [0, 3], [14, -2]];
export function spireAir(lvl, g, plants, shroom) {
  const A = new Art(SW, SH), one = lvl === 1 ? g : 1, two = lvl < 2 ? 0 : lvl === 2 ? g : 1, three = lvl < 3 ? 0 : g, free = three > 0.55, up = free ? 26 : 0, deck = FOOT - 62 - up;
  if (three > 0.12) {                                                      // el piso de más arriba, detrás de la torre
    const k = Math.min(1, three / 0.5); dish(A, SX, deck - 58, 30, 12, SHELL, k); if (k >= 1) { bubble(A, SX - 14, deck - 60, 11, 1.1); bubble(A, SX + 15, deck - 59, 10, 1.1); }
  }
  if (free) { for (let j = 0; j < 36; j++) { const v = j / 36, r = Math.round(15 * (1 - v) ** 0.8) + 1; for (let i = -r; i <= r; i++) A.put(SX + i, deck + 18 + j, SHELL, 3 - i / r * 1.3 - v * 0.5 + (Math.sin(i * 0.7 + j * 0.35) > 0.75 ? -0.8 : 0)); if (j % 9 === 4) A.box(SX - r, deck + 18 + j, r * 2 + 1, 2, GLOW, 4.4); } }   // la quilla
  else braid(A, SX, FOOT + 2, deck, 25, 7, Math.min(1, one / 0.5));
  const disc = one < 0.5 ? 0 : Math.min(1, (one - 0.5) / 0.3); if (disc) dish(A, SX, deck, 47, 17, SHELL, disc);
  if (one > 0.8) {
    braid(A, SX, deck - 2, deck - 74 - (three > 0.12 ? 12 : 0), 7, 4);        // la aguja del medio, con la luz en la punta
    const ty = deck - 80 - (three > 0.12 ? 12 : 0); for (let j = -7; j <= 7; j++) for (let i = -7; i <= 7; i++) { const e = Math.hypot(i, j) / 7; if (e <= 1) A.put(SX + i, ty + j, GLOW, e < 0.45 ? 5 : 4.2 - (i + j) / 14); }
    bubble(A, SX - 25, deck + 3, 17, 1.2); bubble(A, SX + 26, deck + 2, 16, 1.2);
    for (let j = 0; j < 15; j++) { const r = Math.round(5 * Math.sqrt(Math.max(0, 1 - Math.max(0, (j - 8) / 7) ** 2))); A.box(SX - r - 1, deck + 13 - j, 1, 1, SHELL, 5); A.box(SX - r, deck + 13 - j, r * 2 + 1, 1, GLOW, 2.6 + j * 0.1); A.box(SX + r + 1, deck + 13 - j, 1, 1, SHELL, 1.4); }
  }
  if (two > 0.05) for (const s of [-1, 1]) {                               // los jardines: no los sostiene nada; un hilo de luz los une a la torre
    const cx = SX + s * 80, cy = FOOT - 44 - up + (s > 0 ? -9 : 0), k = Math.min(1, two / 0.6); dish(A, cx, cy, 33, 15, two > 0.6 ? M.wet : SHELL, k); if (two < 0.7) continue;
    for (let i = 0; i <= 14; i++) { const u = i / 14, x = Math.round(SX + s * (45 + u * 5)), y = Math.round(deck + 4 + (cy - deck - 2) * u + Math.sin(u * PI) * 5); A.box(x, y, 2, 2, GLOW, i % 3 ? 4 : 5); }
    HOLD.forEach(([dx, dy], i) => { const p = plants[i + (s > 0 ? 3 : 0)]; if (p > 0) shroom(A, cx + dx, cy + dy, p); });
    for (const [dx, h] of [[-25, 9], [24, 8], [-5, 5]]) { A.line(cx + dx, cy + 9, cx + dx, cy + 9 + h, M.moss, 3.4); A.box(cx + dx - 1, cy + 9 + h, 3, 2, GLOW, 4.6); }
  }
  return A.done(0);
}
