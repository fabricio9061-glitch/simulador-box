// Nidos de las aves (y la presa que los padres les llevan), con el grano de sus cuerpos (32 puntos por casilla): el de ramas del águila, el del buitre y el de la garza, palito
// por palito, y la copa de barro de la golondrina, bolita por bolita. Cada uno son dos dibujos: el de atrás (el hueco y el borde del
// fondo) va antes que las aves y el de adelante después, así quedan metidas adentro. Sin contorno negro: el borde es su propia sombra.
import { TILE } from './terrain-render.js?v=920';
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { TWIGS } from '../ai/heron-mind.js';
import { holeOf } from '../world/trunk-hole.js';
import { LOADS } from '../world/squirrels.js';
import { badMark, mudId } from '../world/egg-fate.js';

const TWIG = ['#33241e', '#4a3428', '#644832', '#80603f', '#9c7a50', '#b89866', '#d2b888'], GREY = ['#3a3432', '#524a44', '#6e645a', '#8a7f72', '#a69a8a', '#c0b6a4', '#d8d0c0'];
const OLD = ['#2e2622', '#443830', '#5c4e42', '#766656', '#92806a', '#ac9a80', '#c4b498'];
const LINING = ['#8a7440', '#a88e50', '#c6ac68', '#dfca8c', '#f0e2b4'], MUD = ['#3c2c26', '#533e32', '#6c5240', '#876a50', '#a38464', '#bd9f7c', '#d4ba98'], DOWN = '#f4efe4', MOSS = ['#4c5c34', '#6a7c44', '#8c9c5c'];
const EGG = { heron: ['#7ea8a8', '#a4cac4', '#cfe6dc'], eagle: ['#a89c88', '#d8ccb4', '#f2ead8', '#96785a'], vulture: ['#a4988a', '#d6cabc', '#f0e8dc', '#7e4e3a'], owl: ['#b4b0a8', '#e2ded4', '#fffdf6'], swallow: ['#b8aca0', '#e8dccc', '#fbf4e8', '#a87860'] };   // sombra, medio, luz y pintas
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const KIND = {                                                              // bare: el que puso quien juega y todavía no es de nadie
  bare: { rx: 14, ry: 3.8, deep: 6.5, n: 120, pal: TWIG, lining: 26 },                                                              // medio ancho, medio alto de la boca, cuánto cuelga, palitos
  eagle: { rx: 17, ry: 4.6, deep: 9, n: 190, pal: TWIG, lining: 46 },
  heron: { rx: 13, ry: 3.6, deep: 5.5, n: 105, pal: TWIG, lining: 20 },
  owl: { rx: 17, ry: 4.8, deep: 8, n: 150, pal: OLD, lining: 16, old: true },   // el que dejó otra ave hace años: gris, chato, flojo y con musgo
  vulture: { rx: 16, ry: 4.4, deep: 3.4, n: 90, pal: GREY, lining: 16 },
  squirrel: { rx: 8, ry: 6, deep: 8, n: 0, pal: TWIG, lining: 0 },         // la bola de la ardilla (ball)
};
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); return [c, (X, Y, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), 1, 1); }, x]; };

// Los que no nacieron (world/egg-fate.js). bad: una letra por cada uno, 'r' el podrido (gris verdoso, con manchas) y 'x' el roto (media cáscara y la yema).
const fits = (eggs, bad, max) => bad.slice(0, Math.max(1, max - eggs));
const ROT = ['#4c5240', '#6c7258', '#8a8f70', '#343a30'];
const spoilt = (b, i, j, w, h, E) => (b === 'r' ? (i * 5 + j * 3) % 7 === 1 ? ROT[3] : ROT[clamp(2 - Math.round((i / w + j / h) * 1.3), 0, 2)] : j < h * 0.4 + (i & 1) ? (i + j & 1 ? '#f2bc3a' : '#d8922a') : j === h - 1 || !i || i === w - 1 ? E[2] : E[1]);
// sd de 10 para arriba: el nido a medio hacer (las decenas dicen en qué cuarto va).
function twigs(kind, sd, eggs, bad) {
  const K = KIND[kind], q = sd >= 10 ? Math.floor(sd / 10) / 4 : 1; sd %= 10;
  const { rx, ry, pal, old } = K, deep = K.deep * (0.35 + 0.65 * q), n = Math.round(K.n * q), lining = q < 1 ? 0 : K.lining, w = Math.ceil(rx * 2 + 14), h = Math.ceil(ry * 2 + deep + 12), cx = w / 2, cy = ry + 6, r = (i, k) => hash(i, k, sd);
  const [back, B] = sheet(w, h), [front, F] = sheet(w, h);
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {                 // la sombra que tira sobre las hojas, y el hueco
    const u = (X + 0.5 - cx) / rx, v = (Y + 0.5 - cy) / ry, s = Math.hypot(u / 1.02, (Y + 0.5 - cy - deep * 0.75) / (deep * 0.75 + 2));
    if (s < 1) B(X, Y, `rgba(20,26,22,${s > 0.82 ? 0.18 : 0.34})`);
    if (Math.hypot(u, v) < 0.9) B(X, Y, pal[v < -0.35 ? 1 : v < 0.2 ? 0 : 1]);
  }
  // un palito: sigue la vuelta del nido, algo torcido, y clarea en la punta que da la luz
  const stick = (dot, a, q, y0, len, tilt, t0) => {
    let lx = null, ly = null; const dir = Math.cos(a) > 0 ? -1 : 1;
    for (let k = 0; k < len; k++) {
      const b = a + dir * (k - len / 2) / (rx * 0.92) * (Math.sin(a) > 0 ? 1 : -1), X = Math.round(cx + Math.cos(b) * rx * q), Y = Math.round(cy + Math.sin(b) * ry * q + y0 + (k - len / 2) * tilt);
      if (X === lx && Y === ly) continue; lx = X; ly = Y;
      const t = t0 - Math.cos(b) * 1.1 + (k === 0 ? 0.9 : k > len - 2 ? -0.7 : 0);
      dot(X, Y, pal[clamp(Math.round(t), 0, 6)]);
      if (t0 > 3.4 && k > 0 && k < len - 1 && Y + 1 < h) dot(X, Y + 1, pal[clamp(Math.round(t - 2.1), 0, 6)]);         // los de arriba son gruesos: su sombra abajo
    }
  };
  for (let i = 0; i < n * 0.3; i++) stick(B, Math.PI + 0.25 + r(i, 1) * (Math.PI - 0.5), 0.86 + r(i, 2) * 0.22, -r(i, 3) * 1.6, 5 + r(i, 4) * 7, (r(i, 5) - 0.5) * 0.4, 2.2 + r(i, 6) * 1.8);
  for (let i = 0; i < lining; i++) {                                        // el forro: pasto seco y plumón, bien adentro
    const a = r(i, 11) * 6.283, q = 0.45 + r(i, 12) * 0.38, len = 2 + r(i, 13) * 4;
    for (let k = 0; k < len; k++) { const b = a + k / (rx * q); B(cx + Math.cos(b) * rx * q, cy + 0.4 + Math.sin(b) * ry * q, LINING[clamp(Math.round(1.2 + r(i, 14) * 2 + (Math.sin(b) > 0 ? 0.7 : -0.7)), 0, 4)]); }
  }
  const ew = kind === 'eagle' || kind === 'vulture' ? 6 : 4, eh = ew > 4 ? 5 : 4;
  bad = fits(eggs, bad, Math.floor(rx * 1.75 / (ew + 0.7))); const all0 = eggs + bad.length;
  if (all0) for (let j = -1; j <= eh; j++) for (let i = -1; i < all0 * (ew + 0.7) + 1; i++) B(cx - all0 * (ew + 0.7) / 2 + i, cy - 2 + j, pal[j < 1 ? 0 : 1]);   // el huequito donde se juntan
  for (let e = 0; e < all0; e++) for (let j = 0; j < eh; j++) for (let i = 0; i < ew; i++) if (!((i === 0 || i === ew - 1) && (j === 0 || j === eh - 1))) B(cx - ew / 2 + (e - (all0 - 1) / 2) * (ew + 0.7) + i, cy - 2 + (e & 1) + j, e >= eggs ? spoilt(bad[e - eggs], i, j, ew, eh, EGG[kind]) : EGG[kind][3] && r(i + j * 6, 60 + e) < 0.14 ? EGG[kind][3] : EGG[kind][clamp(2 - Math.round((i / ew + j / eh) * 1.3), 0, 2)]);
  // la panza: de abajo para arriba, los de arriba tapan a los de abajo
  const all = Array.from({ length: Math.round(n * 0.75) }, (_, i) => [r(i, 21), i]).sort((a, b) => b[0] - a[0]);
  for (let Y = Math.floor(cy); Y < h; Y++) for (let X = 0; X < w; X++) { const u = Math.abs(X + 0.5 - cx) / rx; if (u >= 0.95) continue; const top = cy + ry * Math.sqrt(1 - u * u), low = top + deep * (1 - u ** 2.4) * 0.86 + (vnoise(X / 2, 3, sd) - 0.5) * 2; if (Y > top - 1 && Y < low) F(X, Y, pal[Y > low - 2 ? 0 : 1]); }
  for (const [d, i] of all) { const a = 0.12 + r(i, 22) * (Math.PI - 0.24); stick(F, a, 1.02 - d * d * 0.32, d * deep * Math.sin(a) ** 0.6, 5 + r(i, 23) * 9, (r(i, 24) - 0.5) * 0.5, 4.1 - d * 2.6 + (r(i, 25) - 0.5) * 1.8); }
  for (let i = 0; i < 9 + rx * 0.4; i++) {                                  // las puntas que asoman para afuera
    const left = r(i, 31) < 0.5 ? -1 : 1, a = 0.15 + r(i, 32) * 1.1, X = cx + left * Math.cos(a) * rx * 0.95, Y = cy + Math.sin(a) * (ry + deep * 0.5), len = 3 + r(i, 33) * 4, up = (r(i, 34) - 0.62) * 1.1;
    for (let k = 0; k < len; k++) F(X + left * k, Y + up * k, pal[clamp(Math.round(3.6 - left - k * 0.2 + r(i, 35)), 0, 6)]);
  }
  if (old) for (let i = 0; i < 9; i++) {                                    // almohaditas de musgo entre las ramas
    const a = 0.2 + r(i, 51) * 2.7, X = cx + Math.cos(a) * rx * 0.95, Y = cy + Math.sin(a) * ry + r(i, 52) * deep * 0.7 * Math.sin(a), len = 2 + r(i, 53) * 2;
    for (let k = 0; k < len; k++) { F(X + k, Y, MOSS[k < 1 ? 2 : 1]); if (k && k < len - 1) F(X + k, Y + 1, MOSS[0]); }
  }
  for (let i = 0; i < 4; i++) { const a = 0.5 + r(i, 41) * 2.1, X = cx + Math.cos(a) * rx * 0.93, Y = cy + Math.sin(a) * ry * 0.93 - 1; F(X, Y, DOWN); if (i & 1) F(X + 1, Y - 1, DOWN); else F(X + 1, Y, LINING[4]); }   // plumón enganchado en el borde
  return { back, front, ax: cx, ay: cy };
}
// La copa de barro: pegada por atrás, con las bolitas que trajo de a una en el pico, más secas y claras arriba; el borde es lo más nuevo.
function mud(sd0, eggs, bad) {
  const sd = sd0 % 10, part = Math.floor(sd0 / 10);                          // part: a medio hacer (de 1 a 3), sube desde abajo
  const w = 28, h = 20, cx = 14, cy = 6, RX = 10.4, RY = 2.7, D = 9.4, r = (i, k) => hash(i, k, sd), [back, B] = sheet(w, h), [front, F] = sheet(w, h);
  const cell = (x, y) => {                                                  // en qué bolita cae el punto y en qué lado de ella
    let best = 9, at = null; const gy = Math.floor(y / 2.3);
    for (let j = gy - 1; j <= gy + 1; j++) { const gx = Math.floor((x + (j & 1) * 1.6) / 3.2); for (let i = gx - 1; i <= gx + 1; i++) { const px = (i + 0.5 + (hash(i, j, sd) - 0.5) * 0.7) * 3.2 - (j & 1) * 1.6, py = (j + 0.5 + (hash(i, j, sd + 1) - 0.5) * 0.6) * 2.3, d = Math.hypot(x - px, (y - py) * 1.3); if (d < best) { best = d; at = [i, j, x - px, y - py]; } } }
    return [best, ...at];
  };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const x = X + 0.5 - cx, y = Y + 0.5 - cy, u = x / RX, q = Math.hypot(u, y / RY), wob = (vnoise(X / 2.2, Y / 2.2, sd + 4) - 0.5) * 0.22;
    if (part && y < 9.4 - part * 2.6 + wob * 6) continue;
    const shade = Math.hypot(x / (RX + 2), (y - 3) / (D + 0.5)); if (shade < 1 && y > -2) B(X, Y, `rgba(24,18,20,${shade > 0.86 ? 0.14 : 0.3})`);   // la sombra contra la pared
    const [d, i, j, dx, dy] = cell(X, Y), lump = (hash(i, j, sd + 2) - 0.5) * 1.5 - (dx * 0.55 + dy * 0.8) - (d > 1.55 ? 0.7 : 0);
    if (q < 1.06 + wob) {
      if (q < 0.76) B(X, Y, y < -0.6 ? MUD[1] : MUD[0]); else (y > 0 ? F : B)(X, Y, MUD[clamp(Math.round(4.5 + lump * 0.8 - u), 1, 6)]);
      if (y <= 0 || q < 0.76) continue;
    }
    if (y < 0 || Math.abs(u) > 1 + wob) continue;
    const low = D * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.1)) * (1 + wob); if (y > low || q < 1) continue;
    const e = y / D; F(X, Y, MUD[clamp(Math.round(4.1 - u * 1.3 - e * 2.1 + lump - (low - y < 1.2 ? 0.9 : 0)), 0, 6)]);
  }
  if (part) return { back, front, ax: cx, ay: cy };
  for (let i = 0; i < 6; i++) {                                             // pajitas metidas en el barro, y un par de plumas en la boca
    const a = 0.4 + r(i, 5) * 2.3, X = cx + Math.cos(a) * RX * 0.85, Y = cy + 1.5 + r(i, 6) * 5 * Math.sin(a), len = 2 + r(i, 7) * 3, s = r(i, 8) < 0.5 ? -1 : 1;
    for (let k = 0; k < len; k++) F(X + s * k * 0.8, Y + k * 0.6, LINING[clamp(3 - k + (i & 1), 0, 4)]);
  }
  bad = fits(eggs, bad, 6); const all = eggs + bad.length;
  for (let e = 0; e < all; e++) { const X = cx - 1 + (e - (all - 1) / 2) * 3.2; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) if (j || i < 2) B(X + i, cy - 1.6 + (e & 1) * 0.6 + j, e >= eggs ? spoilt(bad[e - eggs], i, j, 3, 3, EGG.swallow) : EGG.swallow[r(i + j * 3, 60 + e) < 0.2 ? 3 : clamp(2 - ((i + j) >> 1), 0, 2)]); }
  B(cx - 5, cy - 1, DOWN); B(cx - 4, cy - 2, DOWN); B(cx - 6, cy - 2, DOWN); B(cx + 4, cy - 1, LINING[3]); B(cx + 5, cy - 2, LINING[3]); B(cx + 6, cy - 2, LINING[4]);
  return { back, front, ax: cx, ay: cy };
}

// El hueco del loro y del tucán: un agujero viejo en el tronco, con el borde de corteza hinchado. Adelante, el labio de abajo, que
// tapa a los que se asoman. Los huevos se ven al fondo cuando la madre salió.
function hollow(sd, eggs, bad) {
  const w = 18, h = 18, cx = 9, cy = 9, [back, B] = sheet(w, h), [front, F] = sheet(w, h), BARK = ['#3a281c', '#54392a', '#74523a', '#93694a', '#b08860'];
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const x = X + 0.5 - cx, y = Y + 0.5 - cy, q = Math.hypot(x / 4.6, y / 5) + (vnoise(X / 2, Y / 2, sd) - 0.5) * 0.12;
    if (q > 1.32) continue;
    const lip = q > 1, col = lip ? BARK[clamp(Math.round(2.4 - y * 0.12 - x * 0.12 + (hash(X, Y, sd) - 0.5) * 1.4 + (y > 0 ? 1 : 0)), 0, 4)] : y < -2.5 ? '#120c0e' : y > 2.6 ? '#33221a' : '#1e1414';
    B(X, Y, col); if (lip && y > 1.5) F(X, Y, col); else if (!lip && y > 3.4) F(X, Y, '#33221a');
  }
  bad = bad.slice(0, Math.max(eggs ? 1 : 2, 3 - eggs)); const good = Math.min(3 - bad.length, eggs), all = good + bad.length;   // entran tres
  for (let e = 0; e < all; e++) { const X = cx - 1 + Math.round((e - (all - 1) / 2) * 3); if (e >= good) { for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) B(X + i, cy + 1 + j, spoilt(bad[e - good], i + 1, j + 1, 4, 4, EGG.owl)); continue; } B(X, cy + 1, '#fffdf6'); B(X + 1, cy + 1, '#ece4d6'); B(X, cy + 2, '#e2d8c8'); B(X + 1, cy + 2, '#c8bcaa'); }
  return { back, front, ax: cx, ay: cy };
}
// La bola de ramitas de la ardilla: redonda y cerrada, con hojas secas y musgo, y un agujero al frente. Adelante va el borde de abajo: la que se asoma queda adentro.
function ball(sd0) {
  const q = sd0 >= 10 ? Math.floor(sd0 / 10) / 4 : 1, sd = sd0 % 10, w = 26, h = 24, cx = 13, cy = 12, RX = 8.6 * (0.7 + 0.3 * q), RY = 7.8 * (0.62 + 0.38 * q), r = (i, k) => hash(i, k, sd + 31), [back, B] = sheet(w, h), [front, F] = sheet(w, h), top = q < 0.8 ? cy + 3 - q * 7 : -9, col = new Map();
  const put = (X, Y, c) => { X = Math.round(X); Y = Math.round(Y); if (Y >= top) col.set(Y * w + X, c); };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) { const u = (X + 0.5 - cx) / RX, v = (Y + 0.5 - cy) / RY, d = Math.hypot(u, v) + (vnoise(X / 2, Y / 2, sd) - 0.5) * 0.2; if (d < 1) put(X, Y, TWIG[clamp(Math.round(2.1 - v * 1.5 - u * 0.5), 0, 4)]); }
  for (let i = 0; i < 74 * q; i++) {                                      // los palitos, siguiendo la vuelta
    const a = r(i, 1) * 6.283, e = 0.3 + Math.sqrt(r(i, 2)) * 0.72, len = 3 + r(i, 3) * 5, bend = (r(i, 4) - 0.5) * 0.9, k0 = 3.2 - Math.sin(a) * e * 2.2 - Math.cos(a) * e * 0.8 + (r(i, 5) - 0.5) * 1.6;
    for (let k = 0; k < len; k++) { const b = a + (k - len / 2) / (RX * Math.max(0.5, e)), z = e + bend * (k - len / 2) / 14; if (z > 1.16) continue; put(cx + Math.cos(b) * RX * z, cy + Math.sin(b) * RY * z, TWIG[clamp(Math.round(k0 + (k === 0 ? 0.8 : 0)), 0, 6)]); }
  }
  for (let i = 0; i < 12 * q; i++) { const a = r(i, 11) * 6.283, e = 0.4 + r(i, 12) * 0.55, X = cx + Math.cos(a) * RX * e, Y = cy + Math.sin(a) * RY * e, leaf = r(i, 13) < 0.55; put(X, Y, leaf ? '#a8703a' : MOSS[1]); put(X + 1, Y, leaf ? '#c48c4c' : MOSS[2]); if (leaf) put(X, Y + 1, '#7c4e2a'); }
  for (const [k, c] of col) {
    const X = k % w, Y = (k / w) | 0, u = (X + 0.5 - cx) / 3.5, v = (Y + 0.5 - cy) / 3.1, d = Math.hypot(u, v), hole = q >= 0.5 && d < 1;
    B(X, Y, hole ? v < -0.3 ? '#1a1210' : '#2a1c16' : c); if (d >= 1 && v > 0.15 || hole && v > 0.72) F(X, Y, hole ? MOSS[1] : c);
  }
  return { back, front, ax: cx, ay: cy };
}
export const HOLE = new Set(['parrot', 'toucan']);

const kept = new Map();
const art = (kind, sd, eggs, bad = '') => { const key = `${kind}${sd},${eggs}${bad}`; if (!kept.has(key)) kept.set(key, kind === 'swallow' ? mud(sd, eggs, bad) : kind === 'squirrel' ? ball(sd) : HOLE.has(kind) ? hollow(sd, eggs, bad) : twigs(kind, sd, eggs, bad)); return kept.get(key); };

// Los nidos que hay ahora: [clase, x, y (en casillas, ya con la altura), número del dibujo, huevos]. El águila y el buitre vuelven siempre
// al mismo; la garza lo arma para criar. Se rehace cada tanto: no cambia de un cuadro al otro.
let list = [], listOf = null, listAt = -1, listV;
function here(grid, middle) {
  const now = grid.tickNow ?? 0; if (listOf === grid && listV === grid.nestV && now >= listAt && now - listAt < 20) return list;
  const by = new Map();
  for (const c of grid.critters ?? []) {
    if (HOLE.has(c.k) && !c.gone && c.home >= 0 && grid.tree[c.home]) {   // el hueco de la pareja
      const key = 'h' + c.home, n = c.eggs?.n && c.eggs.home === c.home && !c.sit ? c.eggs.n : 0, o = by.get(key); if (o) { o[4] ||= n; continue; }
      const [x, y, z] = holeOf(grid, c.home); by.set(key, [c.k, x, y - z, c.home % 5, n, true, c.home]); continue;
    }
    if (c.gone || !KIND[c.k] || c.home == null || c.home < 0 || (c.k === 'squirrel' && (c.mom || !(c.drey > 0))) || (c.k === 'heron' && !c.eggs && !(c.twigs > 0) && !(c.young && c.nest)) || ((c.k === 'owl' || c.k === 'eagle') && (c.floater || (c.young && !c.nest)))) continue;
    if (c.k !== 'vulture' && !grid.tree[c.home]) continue;
    const key = c.k + c.home, o = by.get(key); if (o) { o[4] ||= c.eggs?.n ?? 0; continue; }
    by.set(key, [c.k, ...middle(grid, c.k, c.home), c.home % 5 + (c.twigs > 0 && c.twigs < TWIGS && !c.eggs ? 10 * Math.ceil(c.twigs / TWIGS * 3) : 0) + (c.k === 'squirrel' && c.drey < LOADS ? 10 * Math.ceil(c.drey / LOADS * 3) : 0), c.eggs?.n ?? 0, true, c.home]);
  }
  for (const n of grid.bareNests ?? []) if (grid.tree[n.i] && !by.has('heron' + n.i)) by.set('bare' + n.i, ['bare', ...middle(grid, 'bare', n.i), n.i % 5, 0, true, n.i]);
  for (const b of grid.critterState?.badEggs ?? []) if (b.nest?.startsWith('heron') && !by.has(b.nest)) { const i = +b.nest.slice(5); if (grid.tree[i]) by.set(b.nest, ['heron', ...middle(grid, 'heron', i), i % 5, 0, true, i]); }   // la garza deja el nido, y los huevos perdidos quedan
  for (const [key, n] of by) n[8] = badMark(grid, key);
  listOf = grid; listAt = now; listV = grid.nestV; return (list = [...by.values()]);
}
// Todos los nidos de ahora, también los de golondrina: [clase, x, y, número del dibujo, huevos, está en un árbol, en cuál, y el número en la lista si es de golondrina].
export function nestsNow(grid, middle) {
  const mud = (grid.swallowNests ?? []).map((n, j) => [n, j]).filter(([n]) => (n.built || n.mud > 0) && !n.gone).map(([n, j]) => ['swallow', n.x, n.y - n.z - 1 / 32, Math.floor(hash(Math.floor(n.x * 7), Math.floor(n.y * 7), 3) * 5) + (n.built ? 0 : 10 * Math.ceil(n.mud / 10 * 3)), n.eggs ?? 0, n.on === 'tree2', n.ti, j, badMark(grid, mudId(n))]);
  return mud.length ? [...here(grid, middle), ...mud] : here(grid, middle);
}
// Las dos capas de un nido sin huevos, y hasta dónde se hunden las patas del pichón (sink): para el retrato del que vive en él (portrait.js).
export const nestLayers = (kind, sd) => { const a = art(kind, sd, 0), K = KIND[kind]; return { back: a.back, front: a.front, ax: a.ax, ay: a.ay, deep: K?.deep ?? 0, sink: K ? K.ry + 1.5 : kind === 'swallow' ? 4.2 : 1 }; };
// El dibujo entero de un nido (las dos capas juntas), para marcarlo cuando se lo elige.
const whole = new Map();
export function nestPic([kind, , , sd, eggs, , , , bad = '']) {
  const key = `${kind}${sd},${eggs}${bad}`; let c = whole.get(key);
  if (!c) { const a = art(kind, sd, eggs, bad), img = document.createElement('canvas'); img.width = a.back.width; img.height = a.back.height; const x = img.getContext('2d'); x.drawImage(a.back, 0, 0); x.drawImage(a.front, 0, 0); whole.set(key, c = { img, ax: a.ax, ay: a.ay }); }
  return c;
}
export const nestKey = n => `${n[0]}${n[1]},${n[2]}`;
export function drawNest(ctx, cam, vw, vh, [kind, X, Y, sd, eggs, , , , bad], front) {
  const t = TILE * cam.z, s = t / 32, x = cam.x + X * t, y = cam.y + Y * t; if (x < -60 * s || y < -60 * s || x > vw + 60 * s || y > vh + 60 * s) return;
  const a = art(kind, sd, eggs, bad), img = front ? a.front : a.back; ctx.drawImage(img, Math.round(x - a.ax * s), Math.round(y - a.ay * s), Math.ceil(img.width * s), Math.ceil(img.height * s));
}
// front: el borde de adelante, que se dibuja después de las aves. middle(grid, clase, casilla) dice dónde se posan. skip: los que ya se
// dibujaron con su árbol (in-trees.js).
export function drawBirdNests(ctx, grid, cam, vw, vh, front, middle, skip) {
  for (const n of nestsNow(grid, middle)) if (!skip?.has(nestKey(n))) drawNest(ctx, cam, vw, vh, n, front);
}

// Lo que un padre lleva colgando de las garras al nido (o.ate): [lomo, sombra, panza, largo, alto, cola].
const PREY = {
  twig: ['#80603f', '#644832', '#b89866', 11, 1, 0],
  mouse: ['#8a7458', '#5e4c3a', '#cbb898', 6, 3, 5], rabbit: ['#a08460', '#6e583e', '#e0d0b0', 9, 4, 1], frog: ['#6c9a44', '#45682e', '#cfd89a', 5, 3, 0], bat: ['#5a4a48', '#3a2e30', '#7e6a64', 6, 3, 0],
  duck: ['#8c7050', '#5c4832', '#d8c8a8', 10, 4, 2], chicken: ['#e4dccc', '#b0a48e', '#f8f4ea', 9, 5, 2], owl: ['#9a6a3c', '#5a3a20', '#ecd9b0', 8, 4, 2], snake: ['#7c8a3e', '#525e2a', '#c8c484', 13, 2, 3], fish: ['#7e98a8', '#56707e', '#dce6e6', 8, 3, 2],
  crab: ['#d0603a', '#94402a', '#eca078', 5, 3, 0], monkey: ['#7a5638', '#523824', '#c8a078', 9, 4, 5], hopper: ['#8ab040', '#5c7a2c', '#c0d080', 4, 1, 0], cricket: ['#4e3c2c', '#33261c', '#7a6048', 4, 1, 0], meat: ['#a84a3c', '#74302a', '#d88a70', 6, 3, 0],
};
export function drawCatch(ctx, x, y, S, id, face) {
  const [back, dark, belly, len, h, tail] = PREY[id] ?? PREY.meat, mid = (len - 1) / 2, dot = (a, b, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a * face * S - (face < 0 ? S : 0)), Math.round(y + b * S), Math.ceil(S), Math.ceil(S)); };
  for (let i = 0; i < len; i++) {                                         // el cuerpo flojo: las puntas cuelgan
    const u = (i - mid) / (mid + 0.5), sag = Math.round(u * u * (len > 5 ? 2 : 1)), tall = Math.max(1, Math.round(h * Math.sqrt(1 - u * u * 0.75)));
    for (let j = 0; j < tall; j++) dot(i - mid, sag + j, j === tall - 1 && tall > 1 ? belly : u > 0.7 || (i * 7 + j * 3) % 5 === 0 ? dark : back);
  }
  for (let i = 1; i <= tail; i++) dot(-mid - Math.min(i, 2), 2 + i, dark);
}
