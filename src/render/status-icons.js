// Lo que le pasa a alguien, dibujado en su ficha: enfermo (según de qué), en tratamiento, lastimado, nervioso, en crisis, lo que siente y dormido.
// hasta la v341 iba sobre la cabeza; el dueño lo pidió solo en la ficha (v342): en el mapa no se dibuja nada arriba de nadie.
// Una sola familia para todos. El ánimo es siempre una nube (gris con rayo, azul con lluvia, roja que chispea) o el remolino del que
// anda perdido; la salud es una cosa que se reconoce (termómetro, bicho verde, calavera, cruz, venda).
// Redibujados en 16x16 en la v744 (icon-kit.js). Un estado nuevo: su función en ART y quién lo lleva, en statesOf o en stateTags (main.js).
import { RED, GOLD, PAPER, LEAF, WATER, PINK, NOSE, SMELL, STRAW, MEAT, ell, seg, box, cloud, bolt, heartAt, starAt, skullAt, bakeIcon } from './icon-kit.js?v=944';

const { hypot, abs, max, min, sqrt, atan2, cos, sin, PI } = Math;
const GREY = ['#4a5674', '#66749a', '#8c9abc', '#b4c0d8', '#d8e0ee', '#f4f8fc'], BLUE = ['#26365e', '#3c5488', '#587ab0', '#7e9ed0', '#aec6e8', '#dcecfa'], STORM = ['#561a2c', '#7e2636', '#ae3a3e', '#d85c4a', '#f49068', '#ffcaa0'];
const MAGENTA = ['#56184a', '#84286c', '#b84294', '#e06cb4', '#f6a4d2', '#ffe0f0'], TOXIC = ['#23421f', '#3a6a2c', '#5c9438', '#86be4c', '#b8e070', '#e6f8b0'], ICE = ['#2c5a8a', '#4688ba', '#6cb0dc', '#9cd2f0', '#cceafa', '#ffffff'];
const cross = (x, y, cx, cy, w, l) => (abs(x - cx) < w && abs(y - cy) < l) || (abs(y - cy) < w && abs(x - cx) < l);
const splat = (x, y, cx, cy, r) => ell(x, y, cx, cy, r);
const flame = (x, y, k, base, pal, tone) => { const Y = (y - base) / k + 14.6, X = (x - 8) / k; if (Y < 1 || Y > 14.6) return null; const c = 1.4 * sin((Y - 2) * 0.55) * (1 - Y / 16), w = Y < 9.8 ? max(0, (Y - 1) / 8.8) ** 1.15 * 5.2 : sqrt(max(0, 27 - (Y - 9.8) ** 2)); return abs(X - c) < w ? [pal, tone - X * 0.14] : null; };
const zed = (x, y, a, b, n, t) => { const u = x - a, v = y - b; return u > 0 && u < n && v > 0 && v < n && (v < t || v > n - t || abs(u + v - n) < t * 0.75) ? [SMELL, 4.8 - v * 0.2] : null; };

const ART = {
  nervioso: (x, y) => cloud(x, y, GREY) ?? bolt(x, y, 6.6, 8.6),
  apatia: (x, y) => { const c = cloud(x, y, BLUE); if (c) return c; for (const [a, b] of [[4, 10], [8, 11.4], [12, 10]]) if (abs(x - a + (y - b) * 0.35) < 0.8 && y > b && y < b + 3) return [WATER, 4.6 - (y - b) * 0.6]; return null; },
  furia: (x, y) => cloud(x, y, STORM) ?? bolt(x, y, 3.8, 8.6, 0.85) ?? bolt(x, y, 9.8, 8.6, 0.85),
  vagar: (x, y) => { const u = x - 8, v = y - 8, d = hypot(u, v), a = atan2(v, u); if (d > 7.2) return null; const k = ((d - a * 0.56 + 9) % 3.52); return k < 1.95 || d < 1 ? [SMELL, 3.9 - (u + v) * 0.16] : [SMELL, 0.6]; },   // el remolino del que anda perdido
  gripe: (x, y) => {                                                      // el termómetro con fiebre
    const b = hypot(x - 4.4, y - 11.6), [d, t, s] = seg(x, y, 4.6, 11.4, 12.8, 3.2); if (hypot(x - 3.7, y - 10.9) < 0.8) return [RED, 5]; if (b < 2.2) return [RED, 3 - (x - 4.4 + y - 11.6) * 0.4]; if (d < 0.75 && t < 0.74) return [RED, 3];
    return b < 3.3 || d < 2 ? [PAPER, s > 0.9 ? 5 : s < -0.9 ? 1.4 : 3.6] : null; },
  infeccion: (x, y) => {                                                  // un bicho verde de los que enferman
    const u = x - 8, v = y - 8, d = hypot(u, v); for (const [a, b, r] of [[6.4, 6.6, 1.2], [10, 7.6, 0.9], [7.4, 10.2, 0.95]]) if (hypot(x - a, y - b) < r) return [TOXIC, 0.8]; const e = ell(x, y, 8, 8, 4.6); if (e != null) return [TOXIC, e + 0.4];
    for (let i = 0; i < 8; i++) { const a = i * PI / 4 + 0.2; if (hypot(u - cos(a) * 6.4, v - sin(a) * 6.4) < 0.95) return [TOXIC, 4]; if (d < 6.4 && abs(u * sin(a) - v * cos(a)) < 0.55 && u * cos(a) + v * sin(a) > 0) return [TOXIC, 2]; } return null; },
  peste: (x, y) => skullAt(x, y, PAPER, TOXIC),
  zombie: (x, y) => skullAt(x, y, TOXIC, RED),
  mutageno: (x, y) => {                                                   // un frasco rosado que burbujea
    if (box(x, y, 5.4, 1, 10.6, 2.8)) return [STRAW, y < 2 ? 4 : 2]; const u = abs(x - 8), w = y < 6.4 ? 1.7 : min(5.6, 1.7 + (y - 6.4) * 0.72); if (y < 2.8 || y > 14.4 || u > w) return null; if (y < 8.6) return [PAPER, x < 7.4 ? 5 : 3.2];
    for (const [a, b] of [[6.4, 11.6], [9.4, 10], [10.4, 12.6]]) if (hypot(x - a, y - b) < 0.85) return [MAGENTA, 5]; return u > w - 1 ? [PAPER, x < 8 ? 4.6 : 2.6] : [MAGENTA, y < 9.6 ? 4 : 3 - (x - 8) * 0.2]; },
  mancha: (x, y) => {                                                     // la mancha que chorrea
    if (hypot(x - 6, y - 4.6) < 1.1) return [MAGENTA, 5]; const e = ell(x, y, 8, 5.8, 6.4, 4); if (e != null) return [MAGENTA, e]; for (const [a, b, w] of [[4.2, 10.6, 1.05], [8, 13.4, 1.2], [11.6, 11.2, 1.05]]) if (y > 6 && y < b + 1 && abs(x - a) < w * (y > b ? 0.7 : 1)) return [MAGENTA, 3.4 - (x - a)]; return null; },
  radiacion: (x, y) => {                                                  // el trébol, en un disco amarillo
    const u = x - 8, v = y - 8.2, d = hypot(u, v), a = ((atan2(v, u) + PI * 2 + PI / 6) % (PI * 2 / 3)); if (d > 7) return null; if (d < 1.35 || (d > 2.3 && d < 5.7 && a < PI / 3)) return [NOSE, 1]; return [GOLD, d > 6.2 ? (u + v < 0 ? 4.6 : 1.4) : 3.6 - (u + v) * 0.1]; },
  tratado: (x, y) => { const d = hypot(x - 8, y - 8); return cross(x, y, 8, 8, 1.5, 4.4) ? [LEAF, 3.2 - (x + y - 16) * 0.2] : d < 7 ? [PAPER, d > 6 ? (x + y < 16 ? 5 : 1.4) : 3.9 - (x + y - 16) * 0.1] : null; },
  herido: (x, y) => {                                                     // una venda
    const [d, t, s] = seg(x, y, 3.6, 12.4, 12.4, 3.6); if (d > 2.9) return null; const k = (t - 0.5) * 12.4; if (abs(k) < 2.5) { for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) if (hypot(k - a, s - b) < 0.62) return [STRAW, 1]; return [PAPER, s > 1.4 ? 5 : 3.4]; } return [STRAW, s > 1.6 ? 5 : s < -1.6 ? 1.8 : 3.4]; },
  suerte: (x, y) => {                                                     // una herradura
    const u = x - 8, a = abs(u), arc = y > 7.6 ? hypot(u, y - 7.8) : a + (7.6 - y) * 0.14; if ((arc < 6.3 && arc > 2.9 && y > 1.6) || (y > 1.4 && y < 3.4 && a > 2.4 && a < 6.6)) { for (const [p, q] of [[4.1, 4.8], [4.4, 8], [2.7, 11.4]]) if (hypot(a - p, y - q) < 0.7) return [GOLD, 0.4]; return [GOLD, arc > 5.2 ? (u < 0 ? 4.8 : 2.2) : 3.4 - u * 0.12]; } return null; },
  malasuerte: (x, y) => {                                                 // el mal de ojo
    const u = x - 8, v = y - 7.6, w = 4.9 * (1 - (u / 7) ** 2), d = hypot(u, v); if (abs(u) < 7 && abs(v) < w) { if (hypot(u + 1, v + 1.2) < 0.85) return [PAPER, 5]; if (abs(u) < 0.95 && abs(v) < 2.9) return [NOSE, 0]; if (d < 3.1) return [RED, 3.4 + v * 0.3]; return [SMELL, v < -w + 1.3 ? 1 : 5]; }
    for (const a of [4, 8, 12]) if (abs(x - a) < 0.8 && y > 12.4 - abs(a - 8) * 0.3 && y < 14.6 - abs(a - 8) * 0.2) return [SMELL, 3]; return null; },
  volvio: (x, y) => { const h = hypot((x - 8) / 5.2, (y - 3) / 1.9); if (h < 1 && h > 0.58) return [GOLD, y < 3 ? 5 : 3.6]; return flame(x, y, 0.36, 14.6, GOLD, 5) ?? flame(x, y, 0.68, 14.8, GOLD, 2.9); },   // una llama que prendió otra vez, con su aro de luz
  alegria: (x, y) => {                                                    // el sol
    const u = x - 8, v = y - 8, d = hypot(u, v), a = atan2(v, u); const e = ell(x, y, 8, 8, 4); if (e != null) return [GOLD, e + 0.8]; const k = ((a + PI * 2) % (PI / 4)), q = min(k, PI / 4 - k); return d > 5 && d < 7.4 && q * d < 0.85 ? [GOLD, d < 6.2 ? 4 : 3] : null; },
  amor: (x, y) => heartAt(x, y, RED),
  duelo: (x, y) => { const r = 8 + (y < 6 ? (y - 3) * 0.45 : y < 9 ? 1.4 - (y - 6) * 0.9 : -1.3 + (y - 9) * 0.45); if (abs(x - r) < 0.75) return null; const h = heartAt(x + (x < r ? 0.5 : -0.5), y, BLUE); return h && [BLUE, h[1] - (x > r && x < r + 1.8 ? 0.8 : 0)]; },   // partido
  tristeza: (x, y) => { for (const [cx, cy, k] of [[6, 9.2, 1], [12.2, 5, 0.6]]) { const u = (x - cx) / k, v = (y - cy) / k, w = v < 0.6 ? max(0, (v + 7.4) / 8) ** 1.25 * 4.1 : sqrt(max(0, 17 - (v - 0.6) ** 2)); if (v > -7.4 && abs(u) < w) return hypot(u + 1.7, v - 0.8) < 1.15 ? [WATER, 5] : [WATER, 3.2 - u * 0.32 - v * 0.1]; } return null; },
  enojo: (x, y) => flame(x, y, 0.42, 14.4, GOLD, 5) ?? flame(x, y, 0.68, 14.6, GOLD, 3) ?? flame(x, y, 1, 14.8, RED, 3.3),
  miedo: (x, y) => {                                                      // el sobresalto
    const u = abs(x - 8); if (y > 3.6 && y < 9 && u < 1.1) return [PAPER, 5]; if (y > 10 && y < 12 && u < 1.1) return [PAPER, 5]; const s = starAt(x, y, SMELL, 8, 8, 8.4, 5.2, 8); return s && [SMELL, 2.4 - (x + y - 16) * 0.12]; },
  asco: (x, y) => { const c = cloud(x, y, TOXIC, 5.6); if (c) return c; for (const [a, p] of [[4.4, 0], [8, 1.6], [11.6, 0]]) if (y > (p ? 0.8 : 1.8) && y < 7 && abs(x - a - sin(y * 1.3 + p) * 0.9) < 0.7) return [TOXIC, 4]; return null; },
  orgullo: (x, y) => starAt(x, y, GOLD),
  curioso: (x, y) => {                                                    // la pregunta
    const d = hypot(x - 8, y - 5.4), a = atan2(y - 5.4, x - 8); if (d < 4.4 && d > 1.9 && !(a > 1 && a < PI) ) return [GOLD, 3.8 - (x - 8) * 0.25]; if (box(x, y, 6.8, 7.4, 9.2, 10.6) || (seg(x, y, 8, 8.6, 9.6, 7.4)[0] < 1.2)) return [GOLD, 3.2 - (x - 8) * 0.4]; return hypot(x - 8, y - 13.2) < 1.45 ? [GOLD, 3.8 - (x - 8) * 0.6] : null; },
  aburrido: (x, y) => {                                                   // un ojo que se cierra solo
    const u = x - 8, v = y - 8, w = 4.4 * (1 - (u / 7) ** 2), d = hypot(u, v - 0.6); if (abs(u) > 7 || abs(v) > w) return null; if (v < 0.2) return [SMELL, v > -0.9 ? 1 : 2.8 - u * 0.12]; return d < 1.5 ? [NOSE, 0] : d < 3 ? [BLUE, 2.6] : [PAPER, 4 - abs(u) * 0.14]; },
  invisible: (x, y) => {                                                  // un ojo tachado: nadie lo ve
    const [d] = seg(x, y, 2.4, 13.6, 13.6, 2.4); if (d < 0.9) return [RED, 4 - (x - 8) * 0.14]; if (d < 1.75) return null;
    const u = x - 8, v = y - 8, w = 5.6 * (1 - (u / 7.8) ** 2), e = hypot(u, v); if (abs(u) > 7 || abs(v) > w) return null; return e < 3.5 ? [WATER, 2.4 - (u + v) * 0.35] : [PAPER, 4.4 - v * 0.3]; },
  calor: (x, y) => {                                                      // el termómetro lleno, al sol
    const b = hypot(x - 5.2, y - 12), in1 = b < 2 || (abs(x - 5.2) < 0.75 && y > 4 && y < 12); if (hypot(x - 4.5, y - 11.3) < 0.7) return [RED, 5]; if (in1) return [RED, 3]; if (b < 3 || (hypot(x - 5.2, max(0, 3 - y)) < 1.9 && y < 12)) return [PAPER, x < 4.6 ? 5 : 2.6];
    const u = x - 11.8, v = y - 5, d = hypot(u, v); if (d < 1.9) return [GOLD, 4 - u * 0.4]; return (d > 2.6 && d < 3.7) && (min(abs(u), abs(v)) < 0.6 || abs(abs(u) - abs(v)) < 0.75) ? [GOLD, 3.4] : null; },
  frio: (x, y) => {                                                       // un copo
    const u = abs(x - 8), v = abs(y - 8), t = 4.4 - (x + y - 16) * 0.1; if ((u < 1 && v < 7) || (v < 1 && u < 7) || (abs(u - v) < 0.6 && u < 5)) return [ICE, t]; return (abs(u + 4.2 - v) < 0.6 && u < 2.6 && v < 7) || (abs(v + 4.2 - u) < 0.6 && v < 2.6 && u < 7) ? [ICE, t - 1] : null; },
  cria: (x, y) => {                                                       // el biberón
    if (hypot(x - 8, (y - 2.4) * 0.8) < 1.35) return [STRAW, 3.6 - (x - 8) * 0.6]; if (box(x, y, 4.8, 4, 11.2, 6)) return [PINK, y < 5 ? 4 : 2]; const u = abs(x - 8), w = 3.9 - (y > 13.6 ? 0.8 : 0); if (y < 6 || y > 14.6 || u > w) return null;
    if (x > 8.6 && x < 10.8 && [8.6, 10.6, 12.6].some(k => abs(y - k) < 0.5)) return [PINK, 2]; return y < 8 ? [WATER, x < 6 ? 5 : 4.4] : [PAPER, x < 5.6 ? 5 : x > 10.8 ? 2 : 4]; },
  z: (x, y) => ART.Z(x, y),
  Z: (x, y) => {                                                          // dormido: la luna y sus zetas
    const a = hypot(x - 6.4, y - 9), b = hypot(x - 9, y - 7.2); if (a < 5.6 && b > 4.5) return [GOLD, 3.9 - (x - 4) * 0.2 - (y - 8) * 0.12]; return zed(x, y, 7, 6.4, 4, 1.05) ?? zed(x, y, 10.4, 0.9, 5, 1.1); },
};

// Qué se le ve a un aldeano: primero la salud, después el ánimo.
export function statesOf(sick, mood, tick) {
  const out = [];
  if (sick) out.push(sick.treatedUntil > tick ? 'tratado' : ART[sick.kind] ? sick.kind : 'infeccion');
  if (mood?.break) out.push(ART[mood.break.kind] ? mood.break.kind : 'apatia');
  else if (mood?.stress > 0.75) out.push('nervioso');
  return out;
}

// La dirección del dibujo, para la ficha.
const urls = new Map();
export function stateURL(k) {
  if (!ART[k]) k = 'infeccion';
  if (!urls.has(k)) urls.set(k, bakeIcon(ART[k]).toDataURL());
  return urls.get(k);
}
export const STATES = Object.keys(ART);
