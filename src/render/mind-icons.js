// Los dibujos de los carteles del animal elegido (render/mind-overlay.js): lo que recuerda, lo que lo asusta, lo que ve, oye y huele.
// 16x16 puntos, y en el mapa van a un punto por píxel. Los colores y las formas que se repiten: icon-kit.js.
// Uno nuevo: en ART, una función que dice para el punto (x, y) qué escala y qué tono lleva (o nada).
import { RED, GOLD, PAPER, BONE, MEAT, LEAF, WOOD, WATER, HONEY, PINK, BERRY, SKIN, NOSE, SMELL, SOUND, BUG, IRON, STRAW, ell, seg, bakeIcon } from './icon-kit.js?v=914';

const { hypot, abs, max, min, sqrt, atan2, cos, sin, PI, floor } = Math;
// Una gota: la miel y el agua.
const drop = (x, y, pal) => { const u = x - 8, w = y < 9.6 ? max(0, (y - 1) / 8.6) ** 1.2 * 4.9 : sqrt(max(0, 24 - (y - 9.6) ** 2)); if (y < 1 || abs(u) > w || w < 0.5) return null;
  if (hypot((u + 2) * 1.2, (y - 9.4) * 0.62) < 1.1) return [pal, 5]; return [pal, 3 - u * 0.32 - (y - 9) * 0.16 - (u > w - 1.2 ? 0.7 : 0)]; };
// Un ojo: iris, y cuánto se abre. Con lo que lo inquieta, más abierto y ámbar.
const eye = (x, y, open, iris) => { const u = x - 8, v = y - 8, w = open * (1 - (u / 7) ** 2), d = hypot(u, v); if (abs(u) > 7 || abs(v) > w) return null;
  if (hypot(u + 1.2, v + 1.3) < 0.95) return [PAPER, 5]; if (d < 1.7) return [NOSE, 0]; if (d < 3.4) return [iris, 2.6 + v * 0.45 + (d < 2.4 ? 0.8 : 0)];
  return [PAPER, v < -w + 1.3 ? 2 : 4.4 - abs(u) * 0.14 - max(0, v) * 0.3]; };
// Arcos de sonido alrededor de (cx, cy), para el lado de dir.
const waves = (x, y, cx, cy, rs, dir, wide = 0.75) => { const u = (x - cx) * dir, v = y - cy, d = hypot(u, v); if (u < 0 || abs(atan2(v, u)) > wide) return null; const i = rs.findIndex(r => abs(d - r) < 0.55); return i < 0 ? null : [SOUND, 4.4 - i * 1.1]; };
const leafAt = (x, y, a, b, c, d, w) => { const [q, t, s] = seg(x, y, a, b, c, d), W = w * sin(PI * min(0.97, max(0.05, t)) ** 0.8); return t > 0.01 && t < 0.99 && q < W ? [LEAF, q < 0.4 ? 4.6 : s > 0 ? 3.5 : 2] : null; };

const ART = {
  danger: (x, y) => {                                                     // la señal de peligro
    const u = abs(x - 8), w = (y - 0.6) * 0.53 + 0.4; if (y < 1 || y > 14.4 || u > min(w, 7 - (y > 13.4 ? 0.9 : 0))) return null;
    if (y > 5 && y < 10 && u < (y < 8 ? 1.05 : 0.95)) return [PAPER, 4.6]; if (y > 11 && y < 13 && u < 1.05) return [PAPER, 4];
    return [RED, y > 13.4 ? 1 : 3 - (x - 8) * 0.08 + (w - u < 1.15 ? (x < 8 ? 1.2 : -1) : 0)]; },
  fire: (x, y) => {                                                       // el fuego
    const f = (k, dy) => { const Y = (y - dy) / k, X = (x - 8) / k; if (Y > 14.6) return false; const c = 1.5 * sin((Y - 2) * 0.55) * (1 - Y / 16), w = Y < 9.8 ? max(0, (Y - 1) / 8.8) ** 1.15 * 5.4 : sqrt(max(0, 29 - (Y - 9.8) ** 2)); return Y > 1 && abs(X - c) < w; };
    if (f(0.42, 8)) return [GOLD, 5]; if (f(0.68, 4.4)) return [GOLD, 3.4 - (x - 8) * 0.1]; if (f(1, 0)) return [RED, 3.4 - (x - 8) * 0.16];
    const s = ell(x, y, 3.6, 8, 1.1, 2.6); return s != null ? [RED, 3] : null; },
  watch: (x, y) => { for (const a of [-2.25, -1.57, -0.89]) { const [d] = seg(x, y, 8 + cos(a) * 6.3, 8.6 + sin(a) * 6, 8 + cos(a) * 7.9, 8.6 + sin(a) * 7.6); if (d < 0.6) return [GOLD, 4]; } return eye(x, y + -0.8, 5, GOLD); },
  see: (x, y) => eye(x, y, 4.3, LEAF),
  alarm: (x, y) => {                                                      // la campana, que está sonando
    const w = waves(x, y, 8, 8, [6.9], x < 8 ? -1 : 1, 0.55); const u = x - 8, a = abs(u);
    if (hypot(u, y - 2.3) < 1.3) return [GOLD, 3]; if (hypot(u, y - 13.4) < 1.5 && y > 12.6) return [GOLD, 1.4];
    const W = y < 5.6 ? sqrt(max(0, 12.5 - (y - 6.4) ** 2)) : 3.5 + max(0, y - 9) * 0.55; if (y > 2.9 && y < 11.2 && a < W) return [GOLD, u < -W + 2.2 && u > -W + 1 && y > 4.5 ? 5 : 3.4 - u * 0.42 - (y > 10.2 ? 0.4 : 0)];
    if (y > 11 && y < 13 && a < 5.9) return [GOLD, y < 12 ? 4.4 - u * 0.15 : 1.8]; return w; },
  hear: (x, y) => {                                                       // una oreja, y el sonido que le llega
    const X = x - 6.2, up = hypot(X, (y - 5.9) * 1.02), lobe = hypot(x - 5.5, y - 11.9), body = seg(x, y, 7.4, 8.4, 5.5, 12)[0];
    const inside = up < 5 || lobe < 2.7 || body < 2.5; if (!inside) return waves(x, y, 6.6, 7, [6.4, 8.6], 1, 0.62);
    const curl = up > 1.9 && up < 3.1 && !(X < -0.4 && y > 6.4), canal = hypot(x - 5.4, y - 8.1) < 1.35; if (canal) return [SKIN, 0]; if (curl) return [SKIN, 1.3];
    return [SKIN, 3.6 - X * 0.2 - (y - 7) * 0.1]; },
  nose: (x, y) => {                                                       // un hocico de frente, y el olor que le llega
    for (const [cx, p] of [[4.6, 0], [11, 0]]) if (y > 0.9 && y < 5 && abs(x - cx - sin(y * 1.5 + p) * 1.1) < 0.8) return [SMELL, 4.6 - y * 0.3];
    const u = abs(x - 8); const n = ell(x, y, 8, 8.9, 3.7, 2.5) ?? (y > 8.5 && y < 12.2 && u < (12.2 - y) * 0.85 ? 1.4 : null);
    if (n != null) return hypot(u - 1.9, (y - 9.5) * 1.1) < 0.85 ? [NOSE, 0] : hypot(x - 6.6, (y - 7.6) * 1.6) < 1.1 ? [NOSE, 5] : [NOSE, n - 0.7];
    if (u < 0.55 && y > 11 && y < 13.2) return [NOSE, 1]; const m = max(ell(x, y, 5, 11.4, 3.9, 3.4) ?? -9, ell(x, y, 11, 11.4, 3.9, 3.4) ?? -9), top = ell(x, y, 8, 9, 5, 3.4);
    return m > -9 ? [SKIN, m + 0.6 - (x - 8) * 0.05] : top != null ? [SKIN, 2.6] : null; },
  meat: (x, y) => {                                                       // una pata con su hueso
    if (hypot(x - 2.3, y - 11.7) < 1.55 || hypot(x - 4.3, y - 13.7) < 1.55) return [BONE, 4.4 - (x + y - 15) * 0.4]; const m = max(ell(x, y, 9.8, 6, 5.2, 4.9) ?? -9, ell(x, y, 7.4, 8.8, 3.3, 3) ?? -9);
    if (m > -9) return hypot((x - 8.2) * 0.9 + (y - 4) * 0.5, (y - 4) - (x - 8.2) * -0.4) < 1.1 ? [MEAT, 5] : [MEAT, m]; const [d, , s] = seg(x, y, 3.4, 12.6, 7, 9); return d < 1.2 ? [BONE, s > 0 ? 4.4 : 2.4] : null; },
  berry: (x, y) => {                                                      // dos bayas con su hoja
    const l = leafAt(x, y, 8.2, 3.8, 14.4, 2.2, 2.1); if (l) return l;
    for (const [cx, cy, r] of [[5, 10.6, 3.9], [11.3, 11, 3.5]]) { const q = ell(x, y, cx, cy, r); if (q != null) return hypot(x - cx + 1.3, y - cy + 1.4) < 0.95 ? [BERRY, 5] : [BERRY, q]; }
    return seg(x, y, 5.2, 7.5, 8, 2.4)[0] < 0.6 || seg(x, y, 11, 8, 8, 2.4)[0] < 0.6 ? [WOOD, 3] : null; },
  shroom: (x, y) => {                                                     // una seta, con otra chica al lado
    for (const [cx, cy, r, h] of [[6.6, 7, 5.4, 14.4], [12.4, 10.6, 2.9, 14.4]]) { const u = x - cx, d = hypot(u / r, (y - cy) / (r * 0.95)); if (y <= cy && d < 1) return hypot(u + r * 0.4, y - cy + r * 0.5) < r * 0.24 ? [WOOD, 5] : [WOOD, 3.6 - u * 0.24 - (y - cy) * 0.12];
      if (y > cy && y < cy + 1.2 && abs(u) < r - 0.6) return [BONE, 1.4]; if (y > cy && y < h && abs(u) < r * 0.3) return [BONE, u < 0 ? 4.8 : 3]; } return null; },
  grass: (x, y) => {                                                      // una mata de pasto
    let best = null; for (const [b, tx, ty, c] of [[5, 1.4, 6.4, 2], [11, 14.6, 6, 1.6], [6.2, 4.2, 3, 3], [10, 11.6, 2.6, 2.4], [8, 8.2, 1.2, 3.6]]) { const t = (14.4 - y) / (14.4 - ty); if (t < 0 || t > 1) continue; const cx = b + (tx - b) * t * t, w = 1.55 * (1 - t) ** 0.6 + 0.25; if (abs(x - cx) < w) best = [LEAF, c + (x < cx ? 0.9 : -0.5) + t * 0.5]; } return best; },
  wheat: (x, y) => {                                                      // una espiga
    for (const [cy, side] of [[4.6, 1], [4.6, -1], [7.3, 1], [7.3, -1], [10, 1], [10, -1]]) { const X = (x - 8) * side, k = X * 0.72 + (y - cy) * 0.7, q = -X * 0.7 + (y - cy) * 0.72; if (hypot((k - 1.3) / 1.35, (q + 1.2) / 2.3) < 1) return [GOLD, side < 0 ? 4.2 - k * 0.4 : 2.9 - k * 0.3]; }
    if (hypot((x - 8) / 1.25, (y - 2.4) / 2) < 1) return [GOLD, x < 8 ? 5 : 3.6]; return y > 3 && y < 15 && abs(x - 8) < 0.6 ? [GOLD, 1.6] : null; },
  honey: (x, y) => drop(x, y, HONEY),
  water: (x, y) => drop(x, y, WATER),
  flower: (x, y) => {                                                     // una flor de néctar
    const c = ell(x, y, 8, 6.4, 2.1); if (c != null) return [GOLD, c + 0.4]; for (let i = 0; i < 5; i++) { const a = i * PI * 0.4 - PI / 2, q = ell(x, y, 8 + cos(a) * 3.4, 6.4 + sin(a) * 3.4, 2.4); if (q != null) return [PINK, q + 0.7 - (hypot(x - 8, y - 6.4) < 2.9 ? 1.2 : 0)]; }
    return leafAt(x, y, 8.4, 14, 13, 11.4, 1.5) ?? (abs(x - 8) < 0.6 && y > 10 && y < 15 ? [LEAF, 2] : null); },
  leaf: (x, y) => leafAt(x, y, 3.4, 12.8, 14.6, 1.6, 4.3) ?? (seg(x, y, 1.6, 14.4, 5, 11.2)[0] < 0.75 ? [LEAF, 1] : null),
  twig: (x, y) => {                                                       // una ramita con brotes: lo que come el alce
    for (const [a, b, c, d, w] of [[6, 9.6, 1.6, 6.4, 1.6], [8.6, 7.2, 6.4, 1.6, 1.7], [9.4, 7.4, 14.6, 8.8, 1.6], [11, 5, 14.8, 1.4, 1.7]]) { const l = leafAt(x, y, a, b, c, d, w); if (l) return l; } const [d, t, s] = seg(x, y, 2.4, 13.8, 11.4, 4.8); return d < 1.15 - t * 0.35 ? [WOOD, s > 0 ? 4 : 2] : null; },
  bug: (x, y) => {                                                        // un escarabajo visto de arriba
    const u = x - 8, a = abs(u); const e = ell(x, y, 8, 9.4, 4.2, 5); if (e != null && y > 6.6) return a < 0.5 ? [BUG, 0.6] : hypot(u + 1.9, y - 8.4) < 1 ? [BUG, 5] : [BUG, e + 0.3]; const h = ell(x, y, 8, 5.2, 2.7, 2.2); if (h != null) return [BUG, h - 1.6];
    for (const [p, q, r, s] of [[2.6, 7.6, 6.6, 5.6], [3.6, 10, 7, 10.2], [3, 12.2, 5.9, 14.4], [1, 3.6, 2.9, 1.3]]) if (seg(a, y, p, q, r, s)[0] < 0.55) return [BUG, 1.4]; return null; },
  fish: (x, y) => {                                                       // un pez de costado
    const u = (x - 6.6) / 5.6, w = 4 * (1 - abs(u) ** 2.1); if (hypot(x - 4, y - 7.2) < 0.75) return [NOSE, 0]; if (abs(u) < 1 && abs(y - 8) < w) return [WATER, y > 9.6 ? 4.8 : 3.4 - (y - 8) * -0.1 - (abs(x - 6.4 + (y - 8) ** 2 * 0.12) < 0.5 ? 1.2 : 0) - (y < 6 ? 0.9 : 0)];
    if (x > 11 && x < 15 && abs(y - 8) < 0.6 + (x - 11) * 1.05 && abs(y - 8) > (x - 13) * 0.9) return [WATER, y < 8 ? 2.6 : 1.8]; return y > 2.6 && y < 5.5 && x > 5 && x < 5.4 + (y - 2) * 1.2 ? [WATER, 1.6] : null; },
  egg: (x, y) => { const v = y - 8.6, w = 4.9 * sqrt(max(0, 1 - (v / 6.4) ** 2)) * (1 + v * 0.032), u = x - 8; if (abs(u) > w) return null; for (const [a, b] of [[9.6, 6], [6, 10.6], [10.4, 11.4]]) if (hypot(x - a, y - b) < 0.8) return [BONE, 1.4]; return [BONE, hypot(u + 1.7, v + 2.4) < 1.2 ? 5 : 3.5 - u * 0.28 - v * 0.17]; },
  carrion: (x, y) => {                                                    // un hueso pelado, con lo poco que le queda
    for (const [a, b] of [[2.9, 10.9], [5.1, 13.1], [10.9, 2.9], [13.1, 5.1]]) if (hypot(x - a, y - b) < 1.75) return [BONE, 4.2 - ((x - a) + (y - b)) * 0.5];
    const m = ell(x, y, 8.6, 8.4, 2.7, 2.3); if (m != null && x + y > 15) return [MEAT, m]; const [d, , s] = seg(x, y, 4, 12, 12, 4); return d < 1.35 ? [BONE, s > 0.3 ? 4.6 : 2.6] : null; },
  smoke: (x, y) => {                                                      // humo en el viento
    for (const [cy, a, b, r, up] of [[5.4, 1.6, 10.6, 2, 1], [8.4, 3, 12, 0, 0], [11.2, 1.6, 8.4, 1.7, -1]]) { if (x > a && x < b && abs(y - cy) < 0.75) return [PAPER, 4 - (y - cy)]; if (r && x >= b - 0.2 && abs(hypot(x - b, y - cy + r * up) - r) < 0.75) return [PAPER, 3]; if (r && x < b && x > b - 2.2 && abs(y - cy + 2 * r * up) < 0.75) return [PAPER, 2.4]; } return null; },
  // Los temas de la ficha (los botones de abajo).
  think: (x, y) => {                                                      // lo que piensa: un globo de nube
    if (hypot(x - 4.6, y - 13) < 1.3) return [PAPER, 3.4]; if (hypot(x - 2.6, y - 14.6) < 0.8) return [PAPER, 3]; if (abs(y - 6.6) < 0.95) for (const c of [5, 8, 11]) if (abs(x - c) < 0.95) return [PAPER, 0];
    let t = null; for (const [a, b, r] of [[4.6, 7, 3.5], [8, 5.2, 4.1], [11.6, 6.8, 3.4], [8.4, 8.2, 3.6]]) { const q = ell(x, y, a, b, r); if (q != null) t = max(t ?? 0, q); } return t == null ? null : [PAPER, min(5, t + 0.7)]; },
  self: (x, y) => {                                                       // cómo es: su huella
    for (const [a, b, r, q] of [[2.8, 7.2, 1.6, 2], [6, 3.6, 1.7, 2.3], [10, 3.6, 1.7, 2.3], [13.2, 7.2, 1.6, 2]]) { const e = ell(x, y, a, b, r, q); if (e != null) return [WOOD, e + 0.6]; } const m = max(ell(x, y, 8, 10, 3.5, 3.1) ?? -9, ell(x, y, 5.9, 12, 2.6, 2.3) ?? -9, ell(x, y, 10.1, 12, 2.6, 2.3) ?? -9); return m > -9 ? [WOOD, m + 0.4] : null; },
  sword: (x, y) => { const [d, t, s] = seg(x, y, 5.6, 10.4, 14.4, 1.6); if (d < 1.55 - (t > 0.86 ? (t - 0.86) * 8 : 0)) return [IRON, abs(s) < 0.45 ? 2 : s > 0 ? 5 : 3.2]; const [g, , q] = seg(x, y, 3, 7.8, 8.2, 13); if (g < 1.15) return [GOLD, 3 + (q < 0 ? 1.3 : -0.8)]; if (hypot(x - 2, y - 14) < 1.4) return [GOLD, 4]; return seg(x, y, 2.4, 13.6, 5.4, 10.6)[0] < 0.9 ? [WOOD, 2.6] : null; },
  pals: (x, y) => {                                                       // los suyos: uno grande y su cría
    const face = (cx, cy, r, pal, e1, m1) => { const u = x - cx, v = y - cy, a = abs(u); if (abs(a - e1) < 0.5 && abs(v + 0.5) < 0.5 + (r > 4 ? 0.5 : 0)) return [NOSE, 0]; if (a < 1 && abs(v - m1) < 0.5) return [NOSE, 1];
      if (hypot(u / 1.25, v - m1 - 0.4) < r * 0.4) return [pal, 5]; const e = ell(x, y, cx, cy, r, r * 0.94); if (e != null) return [pal, e]; const o = hypot(a - r * 0.78, v + r * 0.72); return o < r * 0.2 ? [PINK, 2] : o < r * 0.42 ? [pal, u < 0 ? 3.4 : 2] : null; };
    return face(11.5, 11.5, 3.3, STRAW, 1.5, 0.5) ?? (hypot(x - 11.5, y - 11.5) < 4.3 ? [WOOD, 0] : face(6, 6.5, 4.9, WOOD, 2, 1.5)); },
  fruit: (x, y) => {                                                      // lo que come: una manzana
    const l = leafAt(x, y, 8.4, 3.8, 13, 1.4, 1.6); if (l) return l; if (seg(x, y, 8, 5.4, 7.6, 1.8)[0] < 0.7) return [WOOD, 2]; if (hypot(x - 8, (y - 4.2) * 1.2) < 1) return [RED, 1];
    const m = max(ell(x, y, 5.6, 9.2, 4, 5) ?? -9, ell(x, y, 10.4, 9.2, 4, 5) ?? -9); return m < -8 ? null : hypot(x - 4.6, (y - 7.4) * 0.7) < 1 ? [RED, 5] : [RED, 3.3 - (x - 8) * 0.24 - (y - 9) * 0.16]; },
  home: (x, y) => {                                                       // dónde vive: una casa
    const u = x - 8, a = abs(u); if (y > 1.4 && y < 8.4 && a < (y - 0.8) * 0.98) return [RED, (y - 0.8) * 0.98 - a < 1.2 ? (u < 0 ? 4.4 : 2.4) : 3.2 - u * 0.16 - (floor(y) % 2 ? 0.7 : 0)]; if (x > 11 && x < 13 && y > 1.6 && y < 6) return [RED, 1.4];
    if (a > 5.4 || y < 8 || y > 14.4) return null; if (x > 6.6 && x < 9.4 && y > 9.6) return [WOOD, x < 7.5 ? 2.4 : 1]; if (y > 9.6 && y < 11.8 && x > 10.4 && x < 12.4) return [GOLD, 4]; return [STRAW, y < 9 ? 2 : 3.9 - u * 0.17]; },
  life: (x, y) => {                                                       // su vida: un reloj de arena
    const u = x - 8, a = abs(u), v = y - 8; if (abs(v) > 5.2 && abs(v) < 7.2 && a < 5.8) return [WOOD, (v < 0 ? y < 2 : y < 14) ? 4.4 - u * 0.1 : 2.2]; const w = 0.9 + max(0, abs(v) - 0.6) * 0.88; if (abs(v) > 5.2 || a > min(4.4, w)) return null;
    if (a > min(4.4, w) - 0.9 && abs(v) > 1) return [WATER, u < 0 ? 5 : 3.6]; return (v < 0 ? v > -2.8 : v > 4.6 - (4 - a) * 0.75) || a < 0.6 ? [GOLD, 3.6 - u * 0.35] : [WATER, 4.4]; },
};

const canvases = new Map();
export function mindIcon(name) {
  if (!canvases.has(name)) canvases.set(name, bakeIcon(ART[name] ?? ART.danger));
  return canvases.get(name);
}
// El mismo dibujo con su color cambiado (carne ahumada, pescado seco, una fruta cualquiera).
const DYE = { fruit: RED, shroom: WOOD, meat: MEAT, fish: WATER };
export const tintedIcon = (name, to) => bakeIcon(ART[name], DYE[name], to);
export const MIND_ICONS = Object.keys(ART);
