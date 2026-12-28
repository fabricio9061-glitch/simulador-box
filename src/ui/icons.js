// Íconos chicos de la interfaz: los botones de arriba, el clima, el candado y las medallas de la ficha. Miden 16x16 (o 20x20) y se ven a
// ese tamaño, así cada punto cae en un píxel de la pantalla. Mismo arte que el mapa: tonos que cambian de color, luz arriba a la izquierda
// y sin contorno negro. Los de Terreno y Ver están en icons-land.js, los edificios en icons-town.js y los seres en icons-life.js.
import { hash } from '../core/rng.js';

const hx = s => s.split(' ').map(c => '#' + c);
const GOLD = hx('7a4a24 b27a28 d49a30 ecbb42 f8d766 fff0a8'), IRON = hx('3a4258 5c667e 8690a6 b0bac8 d6dee4 f8fcfa'), PAPER = hx('6a7898 97a5c4 c4cede e4eaec f8fbf8 ffffff');
const RED = hx('6a1e34 9a2c3c c8443e e4684c f49a72 ffd2ac'), PINK = hx('8a3056 b84a70 dc6e8c f096a8 fcc0c4 ffe8e4'), WATER = hx('1e4a72 2a6a9a 3f90c0 66b6da a0daec e4f8fa');
const LEAF = hx('24563a 3c7a3a 4f963f 6fb04a 98cc64 cdeb98'), WOOD = hx('3e2a28 5e4030 7e5a3c a07850 c09c6c dcc090'), BONE = hx('6a5a58 94806e bca88c dccdae f2e8d0 fffbee'), CLOUD = hx('5a688c 8a9ac2 b4c2de d8e2f0 f2f6f8 ffffff');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, { hypot, abs, max, min, floor } = Math;

// Cada ícono dice, para el punto (x, y), qué paleta y qué tono lleva (o nada).
const paint = (n, f, edge) => {
  const c = document.createElement('canvas'); c.width = c.height = n;
  const x = c.getContext('2d'), full = new Set();
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r = f(i + 0.5, j + 0.5, i, j); if (!r) continue; x.fillStyle = r[0][clamp(Math.round(r[1]), 0, 5)]; x.fillRect(i, j, 1, 1); full.add(j * n + i); }
  if (edge) { x.fillStyle = edge; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (!full.has(j * n + i) && ((i && full.has(j * n + i - 1)) || (i < n - 1 && full.has(j * n + i + 1)) || full.has((j - 1) * n + i) || full.has((j + 1) * n + i))) x.fillRect(i, j, 1, 1); }
  return c;
};
// Distancia de un punto al segmento (a, b)-(c, d), y de qué lado cae.
const seg = (x, y, a, b, c, d) => { const L = (c - a) ** 2 + (d - b) ** 2, t = clamp(((x - a) * (c - a) + (y - b) * (d - b)) / L, 0, 1); return [hypot(x - a - t * (c - a), y - b - t * (d - b)), t, ((x - a) * (d - b) - (y - b) * (c - a)) / Math.sqrt(L)]; };
const ball = (x, y, cx, cy, r) => { const u = (x - cx) / r, v = (y - cy) / r, d = hypot(u, v); return d < 1 ? 3 - u * 1.3 - v * 1.6 - (d > 0.8 ? 0.4 : 0) : null; };
const RIM = '#3a4a68';

const ART = {
  pause: () => paint(16, (x, y) => { const k = x < 8 ? x - 3 : x - 9; return y > 2 && y < 14 && k > 0 && k < 4 ? [PAPER, k < 1 ? 5 : k > 3 ? 1 : 3.6 - (y > 13 ? 1.6 : 0) + (y < 3 ? 1 : 0)] : null; }, RIM),
  play: () => paint(16, (x, y) => { const w = 10 - abs(y - 8) * 1.75, k = x - 4; return k > 0 && w > 0 && k < w ? [LEAF, k < 1 ? 5 : y > 8 ? (k > w - 2 ? 1.6 : 2.7) : k > w - 2 ? 5 : 4] : null; }, RIM),
  back: () => paint(16, (x, y) => {                                         // cerrar el menú: la flecha que vuelve
    if (x > 1 && x < 6 && abs(y - 5.5) < x - 1) return [PAPER, y < 5 ? 5 : y > 7 ? 2.6 : 4];
    const d = hypot(x - 9.5, y - 9), ring = x > 9.5 ? d : x > 5 ? abs(y - 9) : 9; return ring > 2.4 && ring < 4.7 && (x > 5.9 || y < 9) && (y < 9 || x > 6) ? [PAPER, y < 5 ? 5 : y > 12.5 ? 2.4 : 4] : null;
  }),
  names: () => paint(16, (x, y) => {                                        // agrandar: cuadritos con su renglón de nombre
    const u = (x - 1) % 5, v = (y - 1) % 7; if (x < 1 || x > 15 || y < 1 || y > 14) return null;
    return u < 4 && v < 3 ? [GOLD, 4.4 - v * 0.7] : u < 4 && v >= 4 && v < 5 ? [PAPER, 3] : null;
  }),
  drop: () => paint(16, (x, y) => { const k = min(abs(x - y), abs(x + y - 16)); return x > 2 && x < 14 && y > 2 && y < 14 && k < 2.1 ? [RED, y < 5 ? 4 : y > 11 ? 2 : 3] : null; }),
  gear: () => paint(20, (x, y) => {
    const u = x - 10, v = y - 10, d = hypot(u, v), a = Math.atan2(v, u), r = Math.cos(a * 8) > -0.1 ? 9.4 : 7; if (d > r || d < 2.9) return null;
    const l = -(u + v) / d / 1.42; if (d > 7) return [IRON, 2.7 + l * 1.7];
    return [IRON, d < 4.1 ? 2.4 - l * 1.9 : d > 6.1 ? 3.3 + l * 1.6 : 2.7 + l * 0.5 + (hash(floor(x), floor(y), 5) - 0.5) * 0.5];
  }),
  full: () => paint(20, (x, y) => {                                         // volver a mostrar los menús: la isla entre dos barras
    if (x < 1 || x > 19) return null; if ((y > 1 && y < 5) || (y > 15 && y < 19)) return [PAPER, y < 2 || (y > 15 && y < 16) ? 5 : (y > 4 && y < 5) || y > 18 ? 1 : 3];
    if (y < 5 || y > 15) return null; const d = 0.9 - hypot((x - 9.5) / 6.6, (y - 10) / 4.4) + (hash(floor(x / 2), floor(y / 2), 8) - 0.5) * 0.34; return d < 0 ? [WATER, 1.7 + (hash(floor(x / 3), floor(y), 3) > 0.7 ? 1.3 : 0)] : d < 0.2 ? [BONE, 4] : [LEAF, 3 + (hash(floor(x), floor(y), 4) - 0.5) * 2.4];
  }),
  dice: () => paint(20, (x, y) => {                                         // un dado de hueso, con tres caras
    const u = x - 10, top = 5.6 - abs(u) * 0.5; if (abs(u) > 8.6) return null;
    const t = y - 6.2; if (abs(t) < top) { const pip = hypot(u, t * 1.7) < 1.9; return pip ? [RED, 2] : [BONE, abs(t) > top - 1 && t < 0 ? 5 : 4.3]; }
    const s = y - 6.2 - top; if (t < 0 || s > 8.4 || s < 0) return null;
    const m = abs(u) / 8.6, p = [[0.25, 0.75], [0.75, 0.25], [0.5, 0.5]], pips = u < 0 ? p.slice(0, 2) : p;
    if (pips.some(([a, b]) => hypot((m - a) * 8.6, s - b * 8.4) < 1.25)) return [RED, u < 0 ? 2 : 1];
    return [BONE, (u < 0 ? 3 : 1.7) - (s > 7.4 ? 0.8 : 0) + (abs(u) < 1 ? 0.9 : 0)];
  }),
  lock: () => paint(16, (x, y) => {
    const u = x - 8; if (y > 7) { if (abs(u) > 5.5 || y > 15 || (abs(u) > 4.9 && y > 14)) return null; if (hypot(u, y - 10.4) < 1.5 || (abs(u) < 0.9 && y > 10 && y < 13.4)) return [WOOD, 0]; return [GOLD, 3.4 - u * 0.24 - (y - 10) * 0.2 + (y < 8 ? 1.2 : 0)]; }
    const d = y < 5 ? hypot(u, y - 5) : abs(u); return d < 4.1 && d > 2.2 ? [IRON, 3 - u * 0.4 + (y < 3 ? 0.8 : 0)] : null;
  }),
  rain: () => paint(16, (x, y, i, j) => {
    if (y > 9.6) { const k = (i + (j >> 1)) % 4; return i > 1 && i < 14 && k === 0 && (j + (i >> 2) * 2) % 5 < 3 ? [WATER, 4 - (j - 9) * 0.25] : null; }
    let t = null; for (const [a, b, r] of [[4.4, 6.6, 3.2], [8.4, 4.4, 4], [12, 6.8, 3]]) { const q = ball(x, y, a, b, r); if (q != null) t = max(t ?? 0, q); } return t == null ? null : [CLOUD, t - 0.6];
  }),
  snow: () => paint(16, (x, y) => {                                         // un copo de seis brazos
    const u = x - 8, v = y - 8, d = hypot(u, v), a = Math.atan2(u, -v), s = Math.PI / 3, q = abs(((a % s) + s * 1.5) % s - s / 2), p = d * Math.sin(q), l = d * Math.cos(q); if (l > 7.6) return null;
    return p < 0.62 || (l > 3.4 && abs(p - (l - 3.4) * 0.62) < 0.55 && p < 2.1) || d < 1.6 ? [CLOUD, 5 - (u + v) * 0.09 - (d < 1.6 ? 0 : 0.6)] : null;
  }),
  crown: () => paint(16, (x, y) => {
    const u = x - 8, a = abs(u); if (y > 10.8 && y < 14 && a < 6.6) return hypot(a - (a > 2.5 ? 4.5 : 0), y - 12.4) < 0.9 ? [a > 2.5 ? WATER : RED, 3.4] : [GOLD, 3 - u * 0.17 + (y < 11.8 ? 1.4 : 0) - (y > 13 ? 1.3 : 0)];
    for (const [cx, cy] of [[0, 2.4], [6.4, 4.4]]) if (hypot(a - cx, y - cy) < 1.35) return [GOLD, 5 - (y > cy ? 1.4 : 0)];
    const top = a < 3.4 ? 3.4 + a * 1.75 : 9.4 - (a - 3.4) * 1.5; return a < 6.8 && y > top && y <= 10.8 ? [GOLD, 3.4 - u * 0.2 - (y - 6) * 0.12 + (y - top < 1.2 ? 1 : 0)] : null;
  }),
  sword: () => paint(16, (x, y) => {
    const [d, t, s] = seg(x, y, 5.6, 10.4, 14.4, 1.6); if (d < 1.55 - (t > 0.86 ? (t - 0.86) * 8 : 0)) return [IRON, abs(s) < 0.45 ? 2 : s > 0 ? 5 : 3.2];
    const [g, , q] = seg(x, y, 3, 7.8, 8.2, 13); if (g < 1.15) return [GOLD, 3 + (q < 0 ? 1.3 : -0.8)]; if (hypot(x - 2, y - 14) < 1.5) return [GOLD, 4]; const [h] = seg(x, y, 2.4, 13.6, 5.4, 10.6); return h < 1.1 ? [WOOD, 3.4 - (floor(x * 1.5) % 2) * 1.4] : null;
  }),
  heal: () => paint(16, (x, y) => {                                         // el mortero no se lee a este tamaño: cruz de hojas en un disco claro
    const u = x - 8, v = y - 8, d = hypot(u, v); if (d > 7.4) return null; const a = min(abs(u), abs(v)), b = max(abs(u), abs(v));
    if (a < 1.6 && b < 5) return [LEAF, 3 - (u + v) * 0.28]; return [PAPER, d > 6.4 ? (u + v < 0 ? 5 : 1) : 3.7 - (u + v) * 0.12];
  }),
  skull: () => paint(16, (x, y) => {
    const u = x - 8, a = abs(u); if (hypot((a - 2.8) / 1.75, (y - 7.6) / 1.9) < 1 || (a < 1 && y > 9 && y < 10.8 && a < (y - 8.6) * 0.6)) return [BONE, 0];
    if (hypot(u / 6.4, (y - 6.8) / 5.8) < 1) return [BONE, 4.2 - u * 0.2 - (y - 6) * 0.22]; if (y > 10 && y < 14.6 && a < 3.6) return [BONE, y > 12 && floor(x) % 2 === 0 ? 1 : 3.2 - u * 0.2]; return null;
  }),
  sick: () => paint(16, (x, y) => {                                         // termómetro con fiebre
    const [d, t, s] = seg(x, y, 4.4, 11.6, 12.6, 3.4), b = hypot(x - 4.2, y - 11.8); if (b < 2.3) return [RED, 3 - (x - 4.2 + y - 11.8) * 0.6]; if (b < 3.4) return [PAPER, x + y < 16 ? 5 : 1.6];
    if (d < 0.75 && t < 0.72) return [RED, 2.6]; return d < 2 ? [PAPER, s > 1 ? 5 : s < -1 ? 1.4 : 3.4] : null;
  }),
  tear: () => paint(16, (x, y) => {
    const u = x - 8, w = y < 9.4 ? max(0, (y - 1) / 8.4) ** 1.25 * 4.9 : Math.sqrt(max(0, 24 - (y - 9.4) ** 2)); if (y < 1 || abs(u) > w || w < 0.4) return null;
    return hypot(u + 1.9, (y - 10) * 0.7) < 1.2 ? [WATER, 5] : [WATER, 2.9 - u * 0.3 - (y - 9) * 0.1 + (w - u > 0 && u > w - 1.1 ? -0.7 : 0)];
  }),
  heart: () => paint(16, (x, y) => {
    const u = (x - 8) / 6.1, v = (9 - y) / 5.7, q = (u * u + v * v - 1) ** 3 - u * u * v * v * v * 1.15; if (q > 0) return null;
    return hypot(x - 5, y - 5.6) < 1.3 ? [PINK, 5] : [PINK, 2.9 - u * 1.1 + v * 1.1];
  }),
  star: () => paint(16, (x, y) => {
    const u = x - 8, v = y - 8.5, d = hypot(u, v), s = Math.PI * 2 / 5, a = ((Math.atan2(u, -v) % s) + s * 1.5) % s - s / 2, R = 7.7, r = 3.7, q = abs(a), X = d * Math.sin(q), Y = d * Math.cos(q), ex = r * Math.sin(s / 2), ey = r * Math.cos(s / 2);
    if ((X - 0) * (ey - R) - (Y - R) * ex < 0) return null; return [GOLD, 3.3 + (a < 0 ? 1.1 : -0.7) - (u + v) * 0.09];   // cada punta, con su lado de luz y su lado de sombra
  }),
};

const canvases = new Map(), urls = new Map();
// El ícono como lienzo (para dibujarlo en el mapa).
export function iconCanvas(name) {
  if (!ART[name]) return null;
  if (!canvases.has(name)) canvases.set(name, ART[name]());
  return canvases.get(name);
}
export function iconURL(name) {
  if (!urls.has(name)) urls.set(name, iconCanvas(name)?.toDataURL() ?? null);
  return urls.get(name);
}
