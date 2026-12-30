// La isla de hielo en pantalla (world/ice-isle.js): el mismo hielo que los icebergs, a 32 puntos por casilla, pero del tamaño de una isla. Se pinta
// entera una vez y se guarda; se rehace solo si cambió su forma. De arriba para abajo: la nieve de la tapa, con ondas de viento, grietas y
// charcos celestes; los picos del borde norte; la pared azul que da al sur; y lo que sigue bajo el agua.
import { TILE } from './terrain-render.js?v=710';
import { tuft } from './flesh.js?v=710';
import { isleTile } from '../world/ice-isle.js';
import { FIRST_LAND } from '../world/biomes.js';
import { SNOW, WALL, DEEP, FOAM, Q } from './icebergs.js?v=710';

const PAD = 2, OVER = 4, CLIFF = 15, M = 8;                                     // casillas de margen, las de arriba para los picos, y el alto de la pared
let seen = null, version = -1, isles = [];
// Las islas del mapa, cada una con sus casillas. key: su forma, para no volver a pintar la que sigue igual.
function find(map) {
  const { W, H } = map, N = W * H, mark = new Uint8Array(N), out = [];
  if (map.painted) for (let i = 0; i < N; i++) if (!mark[i] && isleTile(map, i)) {
    const T = [i]; mark[i] = 1; let x0 = W, y0 = H, x1 = 0, y1 = 0, key = 0;
    for (let k = 0; k < T.length; k++) {
      const j = T[k], x = j % W, y = (j / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); key = (key * 31 + j) | 0;
      for (const q of [x ? j - 1 : -1, x < W - 1 ? j + 1 : -1, j - W, j + W]) if (q >= 0 && q < N && !mark[q] && isleTile(map, q)) { mark[q] = 1; T.push(q); }
    }
    out.push({ x0: x0 - PAD, y0: y0 - OVER, w: x1 - x0 + 1 + PAD * 2, h: y1 - y0 + 1 + OVER + PAD, key: `${key}|${T.length}|${i}`, T, cv: null });
  }
  return out;
}
// was: la misma isla antes del cambio. Si el cuadro y los picos siguen iguales, se repinta solo el pedazo que cambió (un agujero de la lava): entera tarda.
function paint(map, I, was) {
  const { W: MW, H: MH } = map, own = new Set(I.T), cw = I.w + 2, soft = new Float32Array(cw * (I.h + 2)), on = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && own.has(y * MW + x) ? 1 : 0;   // solo las suyas: otra isla adentro de su cuadro se pinta aparte
  for (let y = 0; y < I.h + 2; y++) for (let x = 0; x < cw; x++) {       // la forma, redondeada
    const X = I.x0 + x - 1, Y = I.y0 + y - 1; let s = 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += on(X + a, Y + b) * (a ? 1 : 2) * (b ? 1 : 2);
    soft[y * cw + x] = on(X, Y) * 0.4 + s / 16 * 0.6;
  }
  const FW = I.w * Q, FT = I.h * Q; let bx0 = 0, by0 = 0, bx1 = FW, by1 = FT, cv = null; I.top = (map.peaks ?? []).filter(p => on(Math.floor(p.x), Math.floor(p.y))); I.sig = JSON.stringify(I.top);
  if (was?.cv && was.mask && was.x0 === I.x0 && was.y0 === I.y0 && was.w === I.w && was.h === I.h && was.sig === I.sig) {
    const old = new Set(was.T); let a = 1e9, b = 1e9, c = -1, d = -1;
    for (const i of [...I.T.filter(i => !old.has(i)), ...was.T.filter(i => !own.has(i))]) { const x = i % MW - I.x0, y = (i / MW | 0) - I.y0; a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    cv = was.cv; bx0 = Math.max(0, a - 3) * Q; by0 = Math.max(0, b - 3) * Q; bx1 = Math.min(I.w, c + 4) * Q; by1 = Math.min(I.h, d + 5) * Q;
  }
  if (!cv) { cv = document.createElement('canvas'); cv.width = FW; cv.height = FT; }
  const lx = Math.max(0, bx0 - 8), ly = Math.max(0, by0 - CLIFF - 3), W = Math.min(FW, bx1 + 8) - lx, T = Math.min(FT, by1 + 8) - ly;   // lo que se calcula: el pedazo y un margen, porque cada punto mira a sus vecinos
  const g = cv.getContext('2d'), img = g.createImageData(W, T), px = new Uint32Array(img.data.buffer), F = new Float32Array(W * T), CUT = 0.4;
  const ox = I.x0 * Q + lx, oy = I.y0 * Q + ly;                                    // los dibujos van pegados al mapa: al agrandarla con el pincel no se corren
  for (let y = 0; y < T; y++) for (let x = 0; x < W; x++) {
    const X = x + ox, Y = y + oy, u = (x + lx + 0.5) / Q + 0.5 + tuft(X * 0.022, Y * 0.022 + 5) * 0.55 + tuft(X * 0.09 + 3, Y * 0.09) * 0.1, v = (y + ly + 0.5) / Q + 0.5 + tuft(X * 0.022 + 40, Y * 0.022) * 0.55 + tuft(X * 0.09, Y * 0.09 + 8) * 0.1;
    const a = Math.max(0, Math.min(cw - 2, Math.floor(u))), b = Math.max(0, Math.min(I.h, Math.floor(v))), fx = Math.max(0, Math.min(1, u - a)), fy = Math.max(0, Math.min(1, v - b)), i = b * cw + a;
    F[y * W + x] = (soft[i] * (1 - fx) + soft[i + 1] * fx) * (1 - fy) + (soft[i + cw] * (1 - fx) + soft[i + cw + 1] * fx) * fy;
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= T ? 0 : F[y * W + x]);
  for (let x = 0; x < W; x++) for (let y = 0, last = -99; y < T; y++) {
    const i = y * W + x, d = F[i], X = x + ox, Y = y + oy;
    if (d > CUT) {
      last = y;
      const edge = at(x, y + 2) <= CUT || at(x + 2, y + 1) <= CUT, sun = at(x - 2, y - 2) <= CUT, deep = d > 0.86, n = tuft(X * 0.03, Y * 0.05 + 3), f = tuft(X * 0.5 + 9, Y * 0.5);
      const wave = tuft(X * 0.02 + Y * 0.05, Y * 0.16 - X * 0.03), crack = Math.abs(tuft(X * 0.011 + 7, Y * 0.02 - 7)), crack2 = Math.abs(tuft(X * 0.011 + 7, (Y + 2) * 0.02 - 7)), pond = tuft(X * 0.019 - 4 + tuft(X * 0.05, Y * 0.07) * 0.5, Y * 0.034 + 11 + tuft(X * 0.05 + 9, Y * 0.07) * 0.5);
      let k = n > 0.18 ? 4 : n < -0.34 ? 2 : 3;
      if (wave > 0.46) k = Math.min(4, k + 1); else if (wave < -0.5) k = Math.max(2, k - 1);                       // las ondas que deja el viento
      if (f > 0.62) k = Math.min(4, k + 1);
      if (sun || edge) k = 4; else if (at(x, y + 6) <= CUT) k = Math.min(k, 3);
      if (deep && pond > 0.57) { px[i] = pond < 0.59 ? SNOW[1] : WALL[pond > 0.7 ? 2 : pond > 0.63 ? 3 : 4]; continue; }   // agua derretida
      if (d > 0.7 && crack < 0.011) { px[i] = WALL[1]; continue; }
      if (d > 0.7 && crack2 < 0.013) k = 1; else if (d > 0.7 && crack < 0.03) k = 4;
      px[i] = SNOW[k]; continue;
    }
    const ti = (Y / Q | 0) * MW + (X / Q | 0); if (X >= 0 && Y >= 0 && X < MW * Q && Y < MH * Q && map.bio[ti] >= FIRST_LAND && !own.has(ti)) continue;   // el hielo termina contra roca o tierra (un volcán que lo atravesó): ahí no hay pared ni agua
    const h = y - last;
    if (h <= CLIFF) {                                                    // la pared: vetas paradas, repisas y el pie en sombra
      const v = tuft(X * 0.2, h * 0.09), lay = tuft(X * 0.03, h * 0.5 + 20), k = 3.6 - h / CLIFF * 2.7 + (v > 0.15 ? 1 : v < -0.2 ? -1 : 0) - (lay > 0.4 ? 0.8 : 0);
      px[i] = h === CLIFF || (h === CLIFF - 1 && tuft(X * 0.5, 1) > 0.1) ? FOAM : WALL[Math.max(0, Math.min(4, Math.round(k)))]; continue;
    }
    const e = at(x, y - CLIFF), n = tuft(X * 0.07, Y * 0.1 + 3), f = tuft(X * 0.5 + 9, Y * 0.5), m = 0.04 + n * 0.03;    // lo de abajo del agua
    const w = Math.max(e, d);
    if (w > CUT - 0.05 && f > -0.3) px[i] = FOAM; else if (w > m) { const u = (w - m) / (CUT - m); px[i] = DEEP[f > 0.2 ? 2 : n > 0 ? 1 : 0][Math.min(3, Math.floor(u * 4))]; }
  }
  for (const p of [...I.top].sort((a, b) => a.y - b.y)) peak(px, W, T, (p.x - I.x0) * Q - lx, (p.y - I.y0) * Q - ly, p.w * Q, p.h * Q, p.s);
  g.putImageData(img, lx, ly, bx0 - lx, by0 - ly, bx1 - bx0, by1 - by0);
  // Lo que se ve en cada octavo de casilla: 1 la tapa, 2 la pared, 0 el agua. El dibujo no sigue el borde de las casillas (shore-hop.js).
  const mw = I.w * M, m = cv === was?.cv ? was.mask : new Uint8Array(mw * I.h * M), step = Q / M;
  for (let y = by0 / step; y < by1 / step; y++) for (let x = bx0 / step; x < bx1 / step; x++) {
    const X = Math.floor((x + 0.5) * step) - lx, Y = Math.floor((y + 0.5) * step) - ly; m[y * mw + x] = 0; if (at(X, Y) > CUT) { m[y * mw + x] = 1; continue; }
    for (let k = 1; k <= CLIFF + 2; k++) if (at(X, Y - k) > CUT) { m[y * mw + x] = 2; break; }
  }
  I.mask = m; return cv;
}
export function iceSeen(map, x, y) {
  if (seen === map) for (const I of isles) if (I.mask && x >= I.x0 && y >= I.y0 && x < I.x0 + I.w && y < I.y0 + I.h) { const k = I.mask[Math.floor((y - I.y0) * M) * I.w * M + Math.floor((x - I.x0) * M)]; if (k) return k; }
  return 0;
}
// Un pico: varias agujas juntas, con la cara del sol blanca y la otra celeste, y la nieve amontonada al pie.
function peak(px, W, T, cx, foot, w, top, s) {
  const put = (X, Y, c) => { if (X >= 0 && Y >= 0 && X < W && Y < T) px[Y * W + X] = c; };
  const horns = [[0.02, 1, 0.62], [-0.52, 0.56, 0.42], [0.5, 0.66, 0.44], [0.8, 0.3, 0.2]].map(([c, h, r], k) => [c + tuft(s + k * 3, 1) * 0.1, h * (0.9 + tuft(s + k * 5, 2) * 0.15), r]);
  for (let x = -Math.ceil(w); x <= w; x++) {
    const u = x / w; let h = 0, mid = 0; for (const [c, q, r] of horns) { const v = q * Math.max(0, 1 - Math.abs(u - c) / r) ** 1.15; if (v > h) { h = v; mid = c; } }
    const base = foot + Math.sqrt(Math.max(0, 1 - u * u)) * 9, H = Math.round(h * top + tuft(x * 0.22 + s, 2) * 4 * h), X = Math.round(cx + x);
    for (let k = -2; k < H; k++) {
      const Y = Math.round(base - k), v = tuft(X * 0.13 + k * 0.08 + s, k * 0.1), f = tuft(X * 0.45, k * 0.4 + s), lit = u < mid + v * 0.12 + (1 - k / top) * 0.05;
      if (k < 4 + v * 7) { put(X, Y, SNOW[lit ? 4 : 2]); continue; }     // la nieve del pie
      const facet = tuft(X * 0.07 + k * 0.05 + s, k * 0.035 + 6), rimmed = k >= H - 3 || Math.abs(u - mid) < 0.035;   // el filo, siempre brillante
      put(X, Y, rimmed ? SNOW[4] : lit ? SNOW[facet > 0.12 ? 3 : facet < -0.25 ? 1 : 2] : WALL[facet > 0.22 ? 3 : facet < -0.12 ? (f > 0.2 ? 1 : 0) : v < -0.25 ? 1 : 2]);
    }
    if (h > 0.03) for (let q = 1; q < (u > 0 ? 16 : 6); q++) put(X + q, Math.round(base + 2 + q * 0.6), SNOW[q > 10 ? 2 : 1]);   // la sombra
  }
}
export const forgetIsles = () => { seen = null; };                         // pintarlas enteras de nuevo (para probar que el pedazo queda igual)
export const isleBoxes = () => isles;                                     // { x0, y0, w, h } de cada isla, en casillas (lava.js)
export function drawIsles(ctx, grid, cam, vw, vh) {
  const { map } = grid;
  if (seen !== map || version !== map.version) {
    const was = seen === map ? isles : []; seen = map; version = map.version; isles = find(map);
    for (const I of isles) { const o = was.find(o => o.key === I.key); I.cv = o?.cv ?? null; I.mask = o?.mask ?? null; I.sig = o?.sig; I.was = o ? null : was.find(o => o.cv && o.x0 === I.x0 && o.y0 === I.y0 && o.w === I.w && o.h === I.h) ?? null; }
  }
  const t = TILE * cam.z; ctx.imageSmoothingEnabled = false;
  for (const I of isles) {
    const x = cam.x + I.x0 * t, y = cam.y + I.y0 * t, w = I.w * t, h = I.h * t; if (x > vw || y > vh || x + w < 0 || y + h < 0) continue;
    if (!I.cv) { I.cv = paint(map, I, I.was); I.was = null; }
    ctx.drawImage(I.cv, Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
  }
}
