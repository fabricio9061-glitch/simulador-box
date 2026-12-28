// La isla de hielo: un témpano enorme, separado de la costa y rodeado de mar helado (ice-sea.js). Es la casa de los osos polares, las focas y los
// pingüinos, que van y vienen nadando a la tierra nevada cuando quieren. Los de verdad (los témpanos tabulares) son pedazos de barrera de hielo de
// varios kilómetros, chatos arriba y con paredes a pique; duran años, y alrededor el mar es más rico porque el hielo que se derrite lo abona.
// Es tierra firme y nevada en map.bio (B.frost), así el frío, la nieve y la costa fría funcionan solos, y va marcada en map.painted con B.iceisle.
// Encima no crece nada: es hielo. No hay árboles, pasto, piedras ni minerales. Hundida con el pincel, queda mar helado.
import { B, FIRST_LAND } from './biomes.js';
import { valueNoise } from './noise.js';

export const isleTile = (map, i) => map.painted?.[i] === B.iceisle && map.bio[i] >= FIRST_LAND;
export const isleAt = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && isleTile(grid.map, Y * grid.w + X); };
// Es hielo hasta abajo: ahí nadie cava, ni hace nido de tierra. Todo el que elija dónde cavar pasa por acá.
export const icy = (grid, i) => isleTile(grid.map, i);
export const isleTop = sea => sea + (1 - sea) * 0.12;                      // qué tan alta es: pareja, para caminarla sin cuestas
const APART = [20, 16, 12, 8], EDGE = 8, RAD = 17;                         // casillas de mar que la separan de la tierra y del borde del mapa, y su radio (en el mapa mediano)

// Le agrega mar al mapa del lado que mira a la nieve (una isla chica puede no tener: ahí, de cualquiera): así la isla de hielo queda lejos y la isla principal no cambia. Va antes de placeIceIsle.
export function widen(map, sea) {
  const { W, H, elev, painted: p } = map, S = W / 160; if (!p) return;
  let n = 0, cx = 0; for (let i = 0; i < W * H; i++) if (p[i] === B.frost && elev[i] >= sea) { n++; cx += i % W; }
  const add = Math.round((RAD * 2 + APART[0] + EDGE - 8) * S), left = (n ? cx / n < W / 2 : map.seed % 2) ? add : 0, W2 = W + add;
  for (const k of ['elev', 'moist', 'bio', 'painted']) {
    const a = map[k], b = new a.constructor(W2 * H);
    for (let y = 0; y < H; y++) { b.set(a.subarray(y * W, (y + 1) * W), y * W2 + left); const rim = a[y * W + (left ? 0 : W - 1)];
      if (k === 'moist') for (let x = 0; x < add; x++) b[y * W2 + (left ? x : W + x)] = rim;
      if (k === 'elev') for (let q = 0; q < add; q++) b[y * W2 + (left ? add - 1 - q : W + q)] = Math.min(rim, sea * 0.9) * Math.max(0, 1 - q / 14) ** 2; }   // el fondo se hunde de a poco: si no, se nota la costura
    map[k] = b;
  }
  for (const v of map.volcanoes ?? []) v.x += left;
  map.W = W2;
}

// Dónde va en una isla nueva: en el mar abierto más cercano a la nieve donde entre entera. Devuelve si encontró lugar.
export function placeIceIsle(map, sea) {
  const { W, H, elev, seed, painted: p } = map, N = W * H; if (!p) return false;
  const S = H / 120, R = RAD * S, snow = [], d = new Float32Array(N).fill(1e9), ok = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  for (let i = 0; i < N; i++) if (elev[i] >= sea) { d[i] = 0; if (p[i] === B.frost) snow.push(i); }
  if (!snow.length) for (let i = 0; i < N; i++) if (d[i] === 0) snow.push(i);   // sin nieve, cerca de la tierra que haya
  if (!snow.length) return false;
  const near = (i, x, y, list) => { for (const [a, b, c] of list) if (ok(x + a, y + b)) d[i] = Math.min(d[i], d[(y + b) * W + x + a] + c); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) near(y * W + x, x, y, [[-1, 0, 1], [0, -1, 1], [-1, -1, 1.41], [1, -1, 1.41]]);
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) near(y * W + x, x, y, [[1, 0, 1], [0, 1, 1], [1, 1, 1.41], [-1, 1, 1.41]]);
  let best = null, top = -1e9, apart = 0;
  for (const g of APART) { const gap = g * S; if (best) break; apart = gap; for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) {
    const r = Math.min(R, (d[y * W + x] - gap) / 1.15, Math.min(x, y, W - 1 - x, H - 1 - y) - EDGE * S); if (r < R * (g > 8 ? 0.85 : 0.45)) continue;
    let s = 1e9; for (let k = 0; k < snow.length; k += 3) s = Math.min(s, Math.hypot(snow[k] % W - x, ((snow[k] / W) | 0) - y));
    const v = r / R * 40 - Math.max(0, s - r) * 0.9; if (v > top) { top = v; best = { x, y, r }; }
  } }
  if (!best) return false;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const dx = x - best.x, dy = (y - best.y) * 1.15, q = Math.hypot(dx, dy); if (q > best.r * 1.3) continue;
    const i = y * W + x, a = Math.atan2(dy, dx), rim = best.r * (0.86 + (valueNoise(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7 + 9, seed + 1201) - 0.5) * 0.55 + (valueNoise(x / 2.6, y / 2.6, seed + 1202) - 0.5) * 0.12);
    if (q < rim && d[i] >= apart - 1) { p[i] = B.iceisle; elev[i] = isleTop(sea); }
  }
  return true;
}

// Los picos: se levantan contra el borde norte, así tapan solo el mar que tienen atrás. Donde están no se puede pisar (map.peak). Salen siempre
// iguales de la forma de la isla, así que no se guardan: los rehace classify (terrain.js). { x, y: el pie; w: medio ancho; h: alto; s: semilla }
export function raisePeaks(map) {
  const { W, H } = map, N = W * H; map.peaks = []; map.peak = null;
  if (!map.painted?.includes(B.iceisle)) return;
  const on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && isleTile(map, y * W + x), rim = []; let all = 0;
  for (let i = 0; i < N; i++) if (isleTile(map, i)) {
    const x = i % W, y = (i / W) | 0; all++;
    if (!on(x, y - 1) && [1, 2, 3, 4].every(k => on(x, y + k)) && on(x - 1, y + 1) && on(x + 1, y + 1)) rim.push([valueNoise(x * 0.7, y * 0.7, map.seed + 1203) * 0.6 + 0.2, x, y]);
  }
  if (rim.length) {                                                      // el borde de un agujero (el que abre la lava o una bomba) no es el borde de la isla: ahí no crece un pico
    const open = new Uint8Array(N), T = []; const go = j => { if (!open[j] && !isleTile(map, j)) { open[j] = 1; T.push(j); } };
    for (let x = 0; x < W; x++) { go(x); go(N - 1 - x); } for (let y = 0; y < H; y++) { go(y * W); go(y * W + W - 1); }
    while (T.length) { const j = T.pop(); if (j % W) go(j - 1); if (j % W < W - 1) go(j + 1); if (j >= W) go(j - W); if (j < N - W) go(j + W); }
    for (let k = rim.length - 1; k >= 0; k--) { const [, x, y] = rim[k]; if (y && !open[(y - 1) * W + x]) rim.splice(k, 1); }
  }
  const mid = rim.reduce((s, r) => s + r[1], 0) / (rim.length || 1); rim.sort((a, b) => b[0] - Math.abs(b[1] - mid) * 0.03 - a[0] + Math.abs(a[1] - mid) * 0.03);   // el más alto, por el medio
  map.peak = new Uint8Array(N);
  for (const [v, x, y] of rim) {
    if (map.peaks.length >= Math.max(1, Math.round(all / 60))) break;
    if (map.peaks.some(q => Math.hypot(q.x - x, q.y - y) < 4.4)) continue;
    const big = map.peaks.length ? 0 : Math.min(1, all / 160), k = { x: x + 0.5, y: y + 1.25, w: 1.6 + v * 0.8 + big * 1.6, h: 2.2 + v * 1.3 + big * 2.2, s: Math.round(v * 1e4) };
    map.peaks.push(k);
    for (let Y = y - 2; Y <= y; Y++) for (let X = x - 4; X <= x + 4; X++) if (on(X, Y) && Math.abs(X + 0.5 - k.x) < k.w * 0.8) map.peak[Y * W + X] = 1;
  }
}
