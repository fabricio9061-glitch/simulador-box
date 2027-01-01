// Los íconos de adentro de la ficha: secciones, renglones, recuerdos y cosas guardadas. 16x16 puntos (v744), la misma familia que las marcas
// del mapa (render/mind-icons.js) y los estados (render/status-icons.js); los colores y las formas que se repiten, en render/icon-kit.js.
// Uno nuevo: su función en ART. Si acá no está, se busca entre los de las marcas. En DYE, qué escala se cambia al teñirlo.
import { mindIcon, tintedIcon, MIND_ICONS } from '../render/mind-icons.js?v=881';
import { RED, GOLD, PAPER, BONE, LEAF, WOOD, WATER, PINK, NOSE, IRON, STRAW, ell, seg, box, cloud, bolt, heartAt, starAt, skullAt, ramp, bakeIcon } from '../render/icon-kit.js?v=881';

const { hypot, abs, max, min, sqrt, atan2, cos, sin, PI, floor } = Math;
const CLAY = ramp('#b86848'), BREW = ramp('#f4f2ea'), FLUFF = ramp('#dfe3e6'), SACK = ramp('#b98c58'), ORE = ramp('#8d99a8'), CRUST = ramp('#d0904a');
const CARROT = ramp('#ee8a34'), SQUASH = ramp('#e07a2c'), HEAD = ramp('#a4d08a'), PODS = ramp('#8fc44e');
const arrow = (x, y, pal) => { const u = abs(x - 8); return (y > 1.4 && y < 8.4 && u < (y - 1) * 0.92) || (y >= 8.4 && y < 14 && u < 2.1) ? [pal, 3.6 - (x - 8) * 0.24] : null; };
const curl = (x, y, cy, a, b, r, up) => (x > a && x < b && abs(y - cy) < 0.75) || (x >= b && abs(hypot(x - b, y - cy + r * up) - r) < 0.75);

const ART = {
  calm: (x, y) => {                                                       // el sol que asoma detrás de una nube
    let t = null; for (const [a, b, r] of [[4, 11.6, 2.6], [7.4, 10.2, 3.1], [11.4, 11.4, 2.7], [7.6, 12, 2.4]]) { const q = ell(x, y, a, b, r); if (q != null) t = max(t ?? 0, q); } if (t != null && y < 14) return [PAPER, y > 13 ? 1.6 : t + 0.6];
    const u = x - 10, v = y - 6, d = hypot(u, v), k = (atan2(v, u) + PI * 2) % (PI / 4), q = min(k, PI / 4 - k); return d < 3.6 ? [GOLD, 3.8 - (u + v) * 0.25] : d > 4.5 && d < 6 && q * d < 0.8 ? [GOLD, 3.2] : null; },
  tense: (x, y) => cloud(x, y, IRON) ?? bolt(x, y, 6.6, 8.6),
  heart: (x, y) => heartAt(x, y, PINK),
  star: (x, y) => starAt(x, y, GOLD),
  book: (x, y) => {                                                       // lo que sabe: un libro abierto
    const u = x - 8, a = abs(u), lift = sin(min(1, a / 7) * PI) * 1.3, top = 4 - lift, low = 12.4 - lift; if (a > 7.2) return null; if (y > low && y < low + 1.6) return [RED, u < 0 ? 3 : 1.6]; if (y < top || y > low) return null; if (a < 0.5) return [PAPER, 0.6];
    if (a > 1.7 && a < 5.8) for (const k of [2, 4, 6]) if (abs(y - top - k) < 0.5) return [PAPER, 1.2]; return [PAPER, u < 0 ? 4.6 - (a < 1.6 ? 1.2 : 0) : 3.8 - (a < 1.6 ? 1.4 : 0)]; },
  shield: (x, y) => { const u = x - 8, w = y < 7 ? 5.8 : 5.8 * sqrt(max(0, 1 - ((y - 7) / 7.6) ** 2)); if (y < 1.6 || abs(u) > w) return null; if (abs(u) > w - 1.2 || y < 2.8) return [IRON, u < 0 ? 4 : 2.2]; if (hypot(u, y - 7) < 1.7) return [GOLD, 3.8 - u * 0.5]; return [WOOD, (floor(x / 2) % 2 ? 2.6 : 3.4) - u * 0.12]; },
  chest: (x, y) => {                                                      // lo guardado: un cofre
    if (!box(x, y, 1.6, 3, 14.4, 13.4) || (y < 4 && (x < 2.6 || x > 13.4))) return null; if (box(x, y, 6.6, 6.6, 9.4, 10)) return hypot(x - 8, y - 8.6) < 0.7 ? [NOSE, 0] : [GOLD, y < 7.6 ? 5 : 3.4]; if (x < 3.4 || x > 12.6) return [IRON, x < 8 ? 3.6 : 2]; if (y > 7 && y < 8) return [WOOD, 0.4]; return [WOOD, y < 7 ? 4.2 - (y - 3) * 0.35 : 2.8 - (y > 12.4 ? 1 : 0)]; },
  axe: (x, y) => {                                                        // el filo, a la izquierda
    const [d, t, s] = seg(x, y, 4.4, 14, 10.8, 2.4); const u = x - 9, v = y - 5.4, k = u * -0.86 - v * 0.44, q = u * -0.44 + v * 0.86; if (k > -0.6 && k < 5.6 && abs(q) < 1.9 + max(0, k) * 0.42) return [IRON, k > 4.4 ? 5 : 3.2 - q * 0.4]; return d < 1.1 ? [WOOD, s > 0 ? 3.8 : 2] : null; },
  pick: (x, y) => { const r = hypot(x - 8, y - 12.6), a = abs(x - 8); if (r < 10.4 + (a < 1.6 ? 0.4 : 0) && r > 8 + max(0, a - 3) * 0.36 && y < 8.6) return [IRON, 4.2 - (x - 1) * 0.16 - (r < 9 ? 1 : 0)]; return a < 1 && y > 3 && y < 15 ? [WOOD, x < 8 ? 3.8 : 2.2] : null; },
  scroll: (x, y) => {                                                     // lo que se cuenta: un pergamino
    for (const [cy, a, b] of [[2.9, 2.4, 13.6], [13, 2.4, 13.6]]) if (box(x, y, a, cy - 1.4, b, cy + 1.4)) return x < a + 1.2 || x > b - 1.2 ? [WOOD, 2.6] : [STRAW, y < cy ? 4.8 : 2]; if (!box(x, y, 3.8, 4, 12.2, 12)) return null; return [6, 8, 10].some(k => abs(y - k + 0.5) < 0.5) && x > 5 && x < (y > 9 ? 9 : 11) ? [STRAW, 0.4] : [STRAW, 4.2 - (x - 8) * 0.1]; },
  skull: (x, y) => skullAt(x, y, BONE, NOSE),
  // lo que usa la gente (la bolsa y «Recursos»)
  spear: (x, y) => { const [d, t, s] = seg(x, y, 2, 14, 14.6, 1.4); if (t > 0.7) return d < 2.1 * (1 - (t - 0.7) / 0.3) + 0.3 ? [IRON, s > 0 ? 4.8 : 2.8] : null; return d < 0.95 ? [t > 0.62 ? STRAW : WOOD, s > 0 ? 3.8 : 2.2] : null; },
  knife: (x, y) => { const [d, t, s] = seg(x, y, 2.4, 13.6, 13.6, 2.4); if (t < 0.36) return d < 1.35 ? [WOOD, s > 0 ? 3.8 : 2.2] : null; return t < 0.44 ? d < 2.1 ? [GOLD, 3] : null : d < 2.1 - max(0, t - 0.72) * 7 && s < 1.2 ? [IRON, s < -0.9 ? 2.6 : 4.6] : null; },
  bow: (x, y) => { const r = hypot(x - 3, y - 8), q = x > 5.4; if (q && abs(r - 9.2) < 0.95 && abs(y - 8) < 7) return [abs(y - 8) < 1.6 ? STRAW : WOOD, r > 9.2 ? 2.4 : 4]; return abs(x - 5.6) < 0.5 && abs(y - 8) < 6.8 ? [PAPER, 3.6] : null; },
  arrow: (x, y) => { const [d, t, s] = seg(x, y, 2, 14, 14, 2); if (t > 0.78) return d < 2.3 * (1 - (t - 0.78) / 0.22) + 0.2 ? [IRON, s > 0 ? 4.8 : 2.8] : null; if (t < 0.26) return d < 2.2 && d > 0.3 ? [RED, s > 0 ? 4 : 2.4] : d < 0.6 ? [WOOD, 3] : null; return d < 0.75 ? [WOOD, 3.4] : null; },
  net: (x, y) => { const u = x - 8, w = 6.6 * sqrt(max(0, 1 - ((y - 4) / 10.4) ** 2)); if (y < 2 || y > 14.4 || abs(u) > w) return null; if (y < 3.6) return [WOOD, 3.6]; return abs(abs(u) - w) < 1 || (floor(x + y) % 4 === 0) || (floor(x - y + 32) % 4 === 0) ? [STRAW, 3.4 - u * 0.15] : null; },
  rod: (x, y) => { const [d, t, s] = seg(x, y, 1.6, 14.4, 12.6, 1.8); if (d < 0.9 - t * 0.25) return [WOOD, t < 0.25 ? 2 : s > 0 ? 4 : 2.8]; if (abs(x - 12.8) < 0.5 && y > 2 && y < 10.4) return [PAPER, 4]; return hypot(x - 12.8, y - 11.4) < 1.5 ? [RED, y < 11.4 ? 4 : 2] : null; },
  basket: (x, y) => { const u = x - 8, h = hypot(u / 5.2, (y - 7.4) / 5.8); if (y < 7.4) return abs(h - 0.9) < 0.11 ? [WOOD, 3.8 - u * 0.1] : null; const w = 6.6 - (y - 7.4) * 0.28; if (abs(u) > w || y > 14.2) return null; return y < 8.8 ? [CRUST, 4.6] : [CRUST, (floor(x / 2) + floor(y / 2)) % 2 ? 3.6 - u * 0.1 : 1.8]; },
  cord: (x, y) => { const r = hypot((x - 7.6) / 1.15, y - 7.6); if (r < 5.9 && r > 1.9) return [STRAW, floor(r * 1.4 + 0.3) % 2 ? 4 : 1.8]; return box(x, y, 11.4, 9, 13.2, 15) ? [STRAW, x < 12.3 ? 3.8 : 2] : null; },
  hoe: (x, y) => { const [d, , s] = seg(x, y, 3.4, 14.6, 10.6, 2.8); if (box(x, y, 9.4, 1.6, 14.6, 4.2) || (box(x, y, 12, 4, 14.8, 7.4) && x - 11 > (y - 4) * 0.4)) return [IRON, y < 2.8 ? 5 : x > 13.6 ? 2 : 3.4]; return d < 1.05 ? [WOOD, s > 0 ? 3.8 : 2] : null; },
  hide: (x, y) => { const u = abs(x - 8), v = y - 8, w = 4.4 + cos(v * 0.95) * -1.1 + (abs(v) > 4 ? 1.5 : 0); if (y < 1.8 || y > 14.2 || u > w) return null; if (abs(v) > 5 && u < 1.6) return null; return [SACK, u > w - 1.1 ? 1.8 : 3.4 - (x - 8) * 0.18 - v * 0.08 + (hypot(x - 9.4, y - 6.4) < 1.5 ? -1.2 : 0)]; },
  coat: (x, y) => { const u = abs(x - 8), low = 13.8; if (y < 2 || y > low) return null; if (u < 1.8 && y < 4.4) return y > 2.6 || u > 1 ? [FLUFF, 4] : null; const body = u < 4.1 + (y > 10 ? 0.5 : 0) && y > 2.6, arm = u >= 3.6 && u < 4.2 + (y - 2.6) * 0.55 && u > (y - 2.6) * 0.52 + 1 && y > 3 && y < 10.6 && u < 7.4; if (!body && !arm) return null; if (y > 12.4 && body) return [FLUFF, 3.4]; return u < 0.5 ? [SACK, 0.8] : [SACK, 3.4 - (x - 8) * 0.25 - (arm && !body ? 0.6 : 0)]; },
  drake: (x, y) => {                                                      // la cabeza de un dragón, de perfil
    if (hypot(x - 8, y - 6.4) < 0.95) return x < 8 ? [GOLD, 5] : [NOSE, 0]; for (const [a, b, c, d] of [[9.4, 4.4, 14.4, 1.2], [11.4, 6.4, 15, 4.6]]) { const [q, t] = seg(x, y, a, b, c, d); if (q < 1.2 - t * 0.7) return [BONE, 3.4]; } if (hypot(x - 2.6, y - 7.6) < 0.6) return [NOSE, 0];
    if (y > 9.2 && y < 10.2 && x < 7) return [NOSE, 1]; if (y > 9.9 && y < 11.2 && (abs(x - 3) < 0.6 || abs(x - 5) < 0.6)) return [PAPER, 5]; const m = max(ell(x, y, 9, 7, 3.7, 3.9) ?? -9, ell(x, y, 5, 8, 4, 2.2) ?? -9, ell(x, y, 6.4, 11, 3.6, 1.5) ?? -9, ell(x, y, 11.6, 12, 3.2, 4) ?? -9); return m > -9 && y < 15 ? [RED, m] : null; },
  crown: (x, y) => { const u = x - 8, a = abs(u); if (y > 10.8 && y < 13.6 && a < 6.6) return hypot(a - (a > 2.5 ? 4.5 : 0), y - 12.2) < 0.9 ? [a > 2.5 ? WATER : RED, 3.6] : [GOLD, 3 - u * 0.15 + (y < 11.8 ? 1.4 : 0)]; for (const [p, q] of [[0, 2.6], [6.2, 4.4]]) if (hypot(a - p, y - q) < 1.3) return [GOLD, 5 - (y > q ? 1.4 : 0)]; const top = a < 3.4 ? 3.4 + a * 1.75 : 9.4 - (a - 3.4) * 1.5; return a < 6.8 && y > top && y <= 10.8 ? [GOLD, 3.4 - u * 0.2 + (y - top < 1.2 ? 1 : 0)] : null; },
  info: (x, y) => { const u = x - 8, v = y - 8, d = hypot(u, v); if (d > 7) return null; if (hypot(u, y - 4) < 1.15 || (abs(u) < 1.1 && y > 6.1 && y < 12)) return [PAPER, 5]; return [WATER, d > 6 ? (u + v < 0 ? 4 : 1) : 2.8 - (u + v) * 0.12]; },
  plan: (x, y) => {                                                       // su plan: una meta con su bandera
    if (box(x, y, 7, 1.6, 8.2, 12.4)) return [WOOD, x < 7.6 ? 4 : 2]; if (x > 8 && x < 14.4 && abs(y - 4.8) < 3 * (1 - (x - 8) / 6.8)) return [RED, y < 4.8 ? 4 : 2.4]; const d = hypot((x - 7.6) / 6, (y - 12.6) / 2.2); return d < 1 ? [LEAF, d > 0.7 ? 2 : 3.6] : null; },
  flag: (x, y) => { if (hypot(x - 3.4, y - 1.8) < 1.1) return [GOLD, 4]; if (box(x, y, 2.6, 2, 4.2, 15)) return [WOOD, x < 3.4 ? 4 : 2]; const w = sin((x - 4) * 0.62) * 0.9; return x > 4 && x < 14 && y > 2.8 + w && y < 9.8 + w ? [RED, 3 + cos((x - 4) * 0.62) * 1.2 + (y < 3.9 + w ? 0.6 : 0)] : null; },
  want: (x, y) => {                                                       // lo que quiere: una estrella fugaz
    const s = starAt(x, y, GOLD, 10.4, 5.6, 5.2, 2.5); if (s) return s; for (const [a, b, c, d] of [[7, 7, 1.6, 12.4], [9, 9.4, 5, 14.4], [5.6, 4.6, 2, 8]]) { const [q, t] = seg(x, y, a, b, c, d); if (q < 0.85 - t * 0.3) return [WATER, 4.8 - t * 1.6]; } return null; },
  bone: (x, y) => { for (const [a, b] of [[2.9, 10.9], [5.1, 13.1], [10.9, 2.9], [13.1, 5.1]]) if (hypot(x - a, y - b) < 1.75) return [BONE, 4.2 - ((x - a) + (y - b)) * 0.5]; const [d, , s] = seg(x, y, 4, 12, 12, 4); return d < 1.35 ? [BONE, s > 0.3 ? 4.6 : 2.6] : null; },
  seed: (x, y) => { for (const [a, b] of [[5, 5], [11.2, 6.4], [6.6, 11.8]]) { const u = (x - a) * 0.8 + (y - b) * 0.6, v = -(x - a) * 0.6 + (y - b) * 0.8, w = 2 * (1 - max(0, -v) / 5); if (hypot(u / w, v / 3) < 1) return [GOLD, u < -0.5 ? 4.8 : u > 0.8 ? 1.6 : 3]; } return null; },
  carrot: (x, y) => {                                                     // en diagonal, con el plumerito arriba
    for (const [a, b] of [[13, 1.6], [14.6, 4], [10.4, 2]]) { const [q] = seg(x, y, 10.6, 5.6, a, b); if (q < 0.9) return [LEAF, a < 12 ? 4 : 2.8]; } const [d, t, s] = seg(x, y, 10.2, 5.8, 2.4, 13.8); return d < 3.1 - t * 2.3 ? [CARROT, floor(t * 5) % 2 && abs(s) > 0.7 ? 1.8 : s > 0 ? 4.2 : 2.6] : null; },
  cabbage: (x, y) => { const e = ell(x, y, 8, 7.4, 4.9, 5); if (e != null) return abs(x - 8) < 0.5 && y < 10 ? [PAPER, 4] : abs(hypot(x - 8, y - 12) - 5.4) < 0.5 ? [HEAD, 1.4] : [HEAD, e + 0.8]; const u = hypot((x - 8) / 7, (y - 9.6) / 5); return u < 1 ? [LEAF, u > 0.9 ? 1.4 : y < 8 ? 3.8 : 2.6] : null; },
  squash: (x, y) => { if (box(x, y, 7.2, 1.4, 9.2, 4.6)) return [LEAF, x < 8 ? 3.4 : 1.8]; const u = x - 8, e = hypot(u / 6.8, (y - 9.2) / 5); return e > 1 ? null : [SQUASH, abs(abs(u) - 2.2) < 0.5 || abs(abs(u) - 5) < 0.4 ? 1.4 : 3.8 - u * 0.2 - (y - 9) * 0.25]; },
  pod: (x, y) => { const r = hypot(x - 2, y - 1), c = abs(r - 9.6); if (x + y < 9 || x < 2 || y < 2.6 || c > 2.3) return null; for (const a of [0.36, 0.64, 0.92, 1.2]) if (hypot(x - 2 - cos(a) * 9.6, y - 1 - sin(a) * 9.6) < 1.25) return [PODS, 5]; return [PODS, r > 10.8 ? 1.4 : 3]; },
  algae: (x, y) => { for (const [b, h, p] of [[4, 4.6, 0], [8, 1.4, 1.6], [12, 5, 3]]) { const c = b + sin(y * 0.8 + p) * 1.05; if (y > h && y < 14.6 && abs(x - c) < min(1.35, 0.5 + (y - h) * 0.4)) return [LEAF, x < c ? 3.8 : 1.8]; } return null; },
  blood: (x, y) => { const u = x - 8, w = y < 9.6 ? max(0, (y - 1) / 8.6) ** 1.2 * 4.9 : sqrt(max(0, 24 - (y - 9.6) ** 2)); if (y < 1 || abs(u) > w || w < 0.5) return null; return hypot((u + 2) * 1.2, (y - 9.4) * 0.62) < 1.1 ? [RED, 5] : [RED, 2.8 - u * 0.32 - (y - 9) * 0.12]; },
  bread: (x, y) => { const e = hypot((x - 8) / 7, (y - 8.6) / 4.6); if (e > 1 || y > 12.6) return null; for (const k of [4.6, 8, 11.4]) if (abs(x - k + (y - 7) * 0.45) < 0.65 && y > 5.4 && y < 9.4) return [STRAW, 5]; return [CRUST, 3.7 - (x - 8) * 0.12 - (y - 7) * 0.32]; },
  milk: (x, y) => {                                                       // una jarra: leche, hidromiel, cerveza o aceite
    if (box(x, y, 5.4, 1.2, 9.8, 2.9)) return [WOOD, y < 2 ? 4 : 2]; const u = abs(x - 7.6), w = y < 6 ? 1.8 : min(4.6, 1.8 + (y - 5.6) * 1.2); if (y > 2.8 && y < 14.6 && u < w) return u > w - 1 ? [PAPER, x < 7 ? 5 : 2] : y < 7 ? [PAPER, 3] : [BREW, y < 8 ? 4.4 : 3 - (x - 7.6) * 0.2]; const d = hypot(x - 12, y - 9.4); return x > 11.6 && d < 2.9 && d > 1.5 ? [PAPER, 2.6] : null; },
  log: (x, y) => { const e = hypot((x - 4) / 2.6, (y - 8) / 4); if (e < 1) return [STRAW, e < 0.28 ? 1.4 : e < 0.55 ? 4 : e < 0.76 ? 2 : 3.8]; return x > 3.6 && x < 14.6 && abs(y - 8) < 4 ? [WOOD, 4 - (y - 4) * 0.42 - (floor(y) % 3 === 0 && floor(x / 3) % 2 ? 1 : 0)] : null; },
  rock: (x, y) => { const u = x - 8, top = u < -1 ? 4 - (u + 1) * 1.05 : 3.4 + max(0, u - 1.4) * 1.1; if (y < top || y > 13.4 || abs(u) > 7) return null; if (y - top < 1.6 && u < 2.4) return [ORE, 4.8]; return [ORE, u + (y - 8) * 0.4 > 2 ? 1.4 : u < -1.6 - (y - 8) * 0.3 ? 3.7 : 2.8]; },
  pot: (x, y) => { const u = x - 8; if (y > 1.6 && y < 3.4 && abs(u) < 3.8) return [CLAY, y < 2.5 ? 4.6 : 1.4]; const w = y < 5 ? 2.5 : 5.6 * sqrt(max(0, 1 - ((y - 9.2) / 5.8) ** 2)); if (y < 3.3 || y > 14.4 || abs(u) > w) return null; return abs(y - 8.4) < 0.55 ? [STRAW, 4 - u * 0.2] : [CLAY, 3.1 - u * 0.32]; },
  brick: (x, y) => { if (!box(x, y, 1.4, 3, 14.6, 13)) return null; const r = floor((y - 3) / 3.4), m = (y - 3) % 3.4, k = (x - 1.4 + (r % 2) * 3.3) % 6.6; return m > 2.4 || k > 5.6 ? [STRAW, 1.4] : [CLAY, m < 1 ? 4.2 : 2.8]; },
  coin: (x, y) => {                                                       // dos monedas de oro, una encima de la otra
    const a = hypot(x - 10, y - 10.4), b = hypot(x - 6, y - 5.8); if (b < 4.4) return [GOLD, b > 3.4 ? (x + y < 11.8 ? 5 : 2.2) : abs(x - 6) + abs(y - 5.8) < 1.8 ? 1.8 : 4.2]; if (b < 5.2 && a < 4.6) return null; return a < 4.6 ? [GOLD, a > 3.5 ? (x + y < 20.4 ? 4.6 : 1.6) : abs(x - 10) + abs(y - 10.4) < 1.8 ? 1.4 : 3.4] : null; },
  sack: (x, y) => { const u = x - 8; if (y > 4.4 && y < 5.8 && abs(u) < 2.4) return [STRAW, 4]; if (y > 1.4 && y <= 4.4) return abs(u) < 2 + (4.4 - y) * 0.6 - (abs(u) > 1 && y < 2.4 ? 1.4 : 0) ? [SACK, 3.8 - u * 0.5] : null; const w = 6 * sqrt(max(0, 1 - ((y - 10.6) / 5) ** 2)); return y > 5.6 && y < 14.6 && abs(u) < w ? [SACK, 3.2 - u * 0.3 - (abs(u - 1.6 - (y - 6) * 0.2) < 0.5 && y < 10 ? 1 : 0)] : null; },
  tuft: (x, y) => { let t = null; for (const [a, b, r] of [[4.6, 9.8, 3.2], [8, 5.8, 3.7], [11.6, 9.4, 3.2], [8, 11, 3.4]]) { const q = ell(x, y, a, b, r); if (q != null && (t == null || a > 5)) t = q; } return t == null ? null : [FLUFF, t + 0.4]; },
  gene: (x, y) => {                                                       // lo heredado
    const a = 8 + sin((y - 1) * 0.5) * 4.6, b = 8 - sin((y - 1) * 0.5) * 4.6, over = cos((y - 1) * 0.5) > 0; if (y < 1 || y > 15) return null; const A = abs(x - a) < 1.15, B = abs(x - b) < 1.15; if (A && (over || !B)) return [RED, 3.6]; if (B) return [WATER, 3.4]; return floor(y) % 3 === 1 && x > min(a, b) && x < max(a, b) ? [PAPER, 2.4] : null; },
  up: (x, y) => arrow(x, y, RED),
  down: (x, y) => arrow(x, 15.4 - y, LEAF),
  wind: (x, y) => curl(x, y, 6, 1.6, 9.6, 2, 1) || curl(x, y, 11, 3.4, 9, 1.7, -1) ? [PAPER, 4.6 - (y - 4) * 0.12] : curl(x, y, 8.5, 4, 14, 0, 0) ? [PAPER, 2.6] : null,
  heal: (x, y) => { const u = abs(x - 8), v = abs(y - 8), d = hypot(u, v); return min(u, v) < 1.5 && max(u, v) < 4.4 ? [LEAF, 3.2 - (x + y - 16) * 0.2] : d < 7 ? [PAPER, d > 6 ? (x + y < 16 ? 5 : 1.4) : 3.9 - (x + y - 16) * 0.1] : null; },
};
const DYE = { flag: RED, rock: ORE, pot: CLAY, brick: CLAY, sack: SACK, tuft: FLUFF, milk: BREW, pod: PODS, seed: GOLD, coat: SACK };
const urls = new Map();
// La dirección del dibujo. tint: de qué color va lo que se tiñe (una bandera, una fruta, una piedra, una bolsa).
export function cardIcon(name, tint = '') {
  const key = name + tint;
  if (!urls.has(key)) urls.set(key, (ART[name] ? bakeIcon(ART[name], tint && DYE[name], tint && ramp(tint)) : !MIND_ICONS.includes(name) ? null : tint ? tintedIcon(name, ramp(tint)) : mindIcon(name))?.toDataURL() ?? null);
  return urls.get(key);
}
export const CARD_ICONS = Object.keys(ART);
