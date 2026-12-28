// El agua, con el mismo grano que la lava y el terreno de cerca (8 puntos por casilla). Se dibuja en tres partes:
// 1) El cuerpo (`body`), que no se mueve: una orilla redondeada y despareja, arena mojada, el fondo que se transparenta en lo
//    bajito (arena ondulada, pasto marino, piedras) y escalones de color hacia lo hondo. Se guarda para todo el mapa y solo se
//    rehace el pedazo que cambia cuando alguien pinta el terreno o un lago sube o baja.
// 2) La superficie: el oleaje de mar abierto y la red de luz que baila sobre el fondo. Son dibujos que se repiten sin costura.
// 3) La rompiente: cada ola del mar viene de afuera, se encrespa, rompe en espuma, sube por la arena y se retira. En los
//    lagos no hay olas: el agua apenas lame la orilla. Se calcula solo en la franja de la costa que está en pantalla.
import { TILE, aroundMap } from './terrain-render.js?v=497';
import { FIRST_LAND } from '../world/biomes.js';
import { icyTile } from '../world/ice-sea.js';
import { isleTile } from '../world/ice-isle.js';
import { openUp } from '../world/puddle.js';
import { hash } from '../core/rng.js';
import { bayer } from './noise.js';
import { noiseAt, plateAt } from './lava-texture.js?v=497';
import { late } from '../core/budget.js?v=497';

const TX = 8, P = 256, FRAMES = 24, STEP = 140;    // puntos por casilla, lado de los dibujos que se repiten, cuadros y ms por cuadro
const BAND = 22, WASH = 7;                         // hasta dónde llega la rompiente: puntos mar adentro y tierra adentro
// De la orilla a lo hondo. El mar es turquesa sobre la arena; el lago, más verdoso y oscuro.
const SEA = [[158, 216, 196], [118, 201, 199], [82, 180, 201], [58, 156, 196], [46, 131, 184], [39, 108, 166], [33, 88, 146], [28, 71, 127], [24, 59, 110]];
const LAKE = [[128, 184, 172], [94, 164, 172], [70, 144, 170], [54, 124, 160], [44, 105, 147], [36, 88, 130], [30, 74, 114]];
const ICE = [[206, 226, 234], [160, 198, 218], [116, 164, 196], [84, 134, 174], [64, 110, 153], [51, 92, 136], [42, 77, 120], [36, 66, 106], [30, 56, 94]];   // el mar helado: más gris y más frío
const rgba = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Paso de color ya mezclado: medio tono entre dos vecinos y la luz del fondo (-1 sombra, 0, 1 luz).
const tones = ramp => [-1, 0, 1].map(l => Uint32Array.from({ length: ramp.length * 2 - 1 }, (_, k) => {
  const a = ramp[k >> 1], b = ramp[(k + 1) >> 1], f = 1 + l * 0.055;
  return rgba(...a.map((v, i) => Math.round(clamp((v + b[i]) / 2 * f, 0, 255))));
}));
const T_SEA = tones(SEA), T_LAKE = tones(LAKE), T_ICE = tones(ICE), BRASH = [[112, 160, 190], [176, 208, 226], [216, 234, 243], [242, 248, 252]].map(c => rgba(...c));   // y los pedacitos de hielo que flotan: canto en sombra, y de gris a blanco

const MUD = [rgba(98, 74, 52), rgba(136, 106, 72), rgba(149, 118, 81), rgba(108, 82, 56)];   // húmedo, seco, seco claro, grieta

let W = 0, H = 0, map = null, seaLvl = 0, verKey = '', stamp = 0;
let code = null, dry = null, elev = null, soft = null, lake = null, open = null, icy = null;      // por casilla: tierra o agua, ¿barro de lago que bajó?, altura, orilla suavizada, ¿lago?, qué tan abierto es el mar
let dist = null, band = null;                                             // por punto: distancia a la orilla (en cuartos; negativa = tierra). Por casilla: ¿tiene rompiente?
let body = null, deepMask = null, lowMask = null;                         // cuerpo del agua, dónde hay oleaje y dónde se ve el fondo (dos puntos por casilla, de 0 a 255)

// Cuánta tierra hay en un punto (0 agua, 1 tierra; la orilla está en 0,5). La curva se tuerce un poco para que no se noten las casillas.
export function shoreAt(fx, fy) {
  const wx = fx + (noiseAt(fx * 2.6 + 31, fy * 2.6) - 0.5) * 0.85 - 0.5, wy = fy + (noiseAt(fx * 2.6, fy * 2.6 + 77) - 0.5) * 0.85 - 0.5;
  const cx = clamp(wx, 0, W - 1.001), cy = clamp(wy, 0, H - 1.001), x0 = cx | 0, y0 = cy | 0, ax = cx - x0, ay = cy - y0, i = y0 * W + x0;
  const a = soft[i], b = soft[i + 1], c = soft[i + W], d = soft[i + W + 1];
  if (a === b && c === d && a === c) return a;
  return (a * (1 - ax) + b * ax) * (1 - ay) + (c * (1 - ax) + d * ax) * ay + (noiseAt(fx * 9, fy * 9 + 13) - 0.5) * 0.12;
}

// Pone al día el agua con el mapa y los lagos. Devuelve un número que cambia cuando cambió la orilla.
export function syncWater(m, sea, grid) {
  const key = `${m.version ?? 0}|${sea}|${grid.lakeVersion ?? 0}`;
  if (m === map && key === verKey) return stamp;
  const fresh = m !== map || sea !== seaLvl || m.W !== W || m.H !== H;
  if (m !== map) job = null;
  verKey = key; map = m; seaLvl = sea; W = m.W; H = m.H;
  const N = W * H, id = grid.lakeId, wet = grid.lakeWet;
  if (fresh || code?.length !== N) {
    code = new Uint8Array(N); dry = new Uint8Array(N); elev = new Float32Array(N); soft = new Float32Array(N); lake = new Uint8Array(N); open = new Float32Array(N); icy = new Uint8Array(N); band = new Uint8Array(N);
    dist = new Int8Array(N * TX * TX);
    body = canvasOf(W * TX, H * TX); deepMask = new Uint8ClampedArray(N * 4); lowMask = new Uint8ClampedArray(N * 4);
  }
  let x0 = fresh ? 0 : W, y0 = fresh ? 0 : H, x1 = fresh ? W - 1 : -1, y1 = fresh ? H - 1 : -1;
  for (let i = 0; i < N; i++) {
    const land = m.bio[i] >= FIRST_LAND && !isleTile(m, i), L = id && id[i] >= 0 ? grid.lakes[id[i]] : null, ice = isleTile(m, i), c = ice ? 0 : land || (L && !wet[i]) ? 1 : L && !L.sea ? 2 : 0;   // 0 mar, 1 tierra o barro, 2 lago
    const mud = c === 1 && !land ? 1 : 0, ic = c === 0 && (ice || icyTile(m, i)) ? 1 : 0;   // la isla de hielo flota: para el agua es mar, sin playa ni rompiente
    if (c === code[i] && ic === icy[i] && m.elev[i] === elev[i] && mud === dry[i]) continue;
    code[i] = c; dry[i] = mud; icy[i] = ic; elev[i] = m.elev[i];
    const x = i % W, y = (i / W) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < x0) return stamp;
  stamp++;
  const far = 6; x0 = Math.max(0, x0 - far); y0 = Math.max(0, y0 - far); x1 = Math.min(W - 1, x1 + far); y1 = Math.min(H - 1, y1 + far);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x;
    let s = 0, k = 0, lk = 0, sw = 0, op = 0, on = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const j = clamp(y + b, 0, H - 1) * W + clamp(x + a, 0, W - 1), w = (a ? 1 : 2) * (b ? 1 : 2);
      s += w * (code[j] === 1 ? 1 : 0); k += w; if (code[j] === 2) lk++; else if (!code[j]) sw++;
    }
    soft[i] = 0.5 * (code[i] === 1 ? 1 : 0) + 0.5 * s / k - (code[i] === 2 ? openUp(s) : 0);                // redondea sin borrar charcos ni islotes de una casilla
    lake[i] = code[i] === 2 || (code[i] === 1 && (lk > sw || near(dry, x, y))) ? 1 : 0;
    for (let b = -5; b <= 5; b += 2) for (let a = -5; a <= 5; a += 2) { const X = x + a, Y = y + b; on++; if (X < 0 || Y < 0 || X >= W || Y >= H || !code[Y * W + X]) op++; }
    open[i] = clamp((op / on - 0.25) / 0.45, 0, 1);                       // bahía cerrada: olitas; costa abierta: olas grandes
  }
  paintBody(x0, y0, x1, y1);
  return stamp;
}

const near = (a, x, y) => { for (let q = 0; q < 9; q++) if (a[clamp(y + ((q / 3) | 0) - 1, 0, H - 1) * W + clamp(x + q % 3 - 1, 0, W - 1)]) return true; return false; };
const lerpT = (a, fx, fy) => {
  const cx = clamp(fx - 0.5, 0, W - 1.001), cy = clamp(fy - 0.5, 0, H - 1.001), x0 = cx | 0, y0 = cy | 0, ax = cx - x0, ay = cy - y0, i = y0 * W + x0;
  return (a[i] * (1 - ax) + a[i + 1] * ax) * (1 - ay) + (a[i + W] * (1 - ax) + a[i + W + 1] * ax) * ay;
};

function paintBody(tx0, ty0, tx1, ty1) {
  const bw = (tx1 - tx0 + 1) * TX, bh = (ty1 - ty0 + 1) * TX, IW = W * TX, X0 = tx0 * TX, Y0 = ty0 * TX;
  // Distancia a la orilla, hacia los dos lados (dos barridos).
  const d = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) d[y * bw + x] = shoreAt((X0 + x + 0.5) / TX, (Y0 + y + 0.5) / TX) < 0.5 ? 99 : -99;
  const relax = (o, x, y, a, b) => {
    const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= bw || ny >= bh) return;
    const v = d[o], n = d[o + b * bw + a], c = a && b ? 1.4 : 1;
    if (v > 0) { const k = n < 0 ? c * 0.5 : n + c; if (k < v) d[o] = k; } else { const k = n > 0 ? -c * 0.5 : n - c; if (k > v) d[o] = k; }
  };
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const o = y * bw + x; relax(o, x, y, -1, 0); relax(o, x, y, 0, -1); relax(o, x, y, -1, -1); relax(o, x, y, 1, -1); }
  for (let y = bh - 1; y >= 0; y--) for (let x = bw - 1; x >= 0; x--) { const o = y * bw + x; relax(o, x, y, 1, 0); relax(o, x, y, 0, 1); relax(o, x, y, 1, 1); relax(o, x, y, -1, 1); }

  const ctx = body.getContext('2d'), img = ctx.createImageData(bw, bh), p = new Uint32Array(img.data.buffer);
  const half = TX / 2;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const i = ty * W + tx, lk = lake[i];
    let has = 0;
    for (let q = 0; q < TX * TX; q++) {
      const X = tx * TX + (q % TX), Y = ty * TX + ((q / TX) | 0), o = (Y - Y0) * bw + X - X0, D = d[o];
      dist[Y * IW + X] = clamp(Math.round(D * 4), -128, 127);
      if (D > -WASH && D < BAND) has = 1;
      const n1 = noiseAt(X * 0.5, Y * 0.5), n2 = noiseAt(X * 1.5 + 50, Y * 1.5), dd = bayer(X, Y);
      if (D < 0 && (dry[i] || lk) && lerpT(dry, (X + 0.5) / TX, (Y + 0.5) / TX) + (n1 - 0.5) * 0.7 > 0.5) {   // lecho de un lago que bajó: barro, húmedo junto al agua y agrietado lejos
        const wetMud = -D < 3 + (n1 - 0.5) * 5, m = wetMud ? 0 : -D > 6 && plateAt(X * 1.6, Y * 1.6).crack < 0.07 && n2 > 0.42 ? 3 : 1 + (n2 + dd * 0.12 > 0.55 ? 1 : 0);
        p[o] = MUD[m]; continue;
      }
      if (D < 0) {                                                        // tierra mojada: oscura junto al agua, se pierde hacia adentro
        const w = (lk ? 1.6 : 3.4) + (n1 - 0.5) * 3 + dd * 0.8;
        if (-D < w) p[o] = -D < w * 0.55 ? (lk ? rgba(70, 58, 40, 120) : rgba(132, 98, 58, 118)) : (lk ? rgba(78, 66, 44, 70) : rgba(146, 110, 62, 66));
        continue;
      }
      const fx = (X + 0.5) / TX, fy = (Y + 0.5) / TX, dep = clamp((seaLvl - lerpT(elev, fx, fy)) / 0.2, 0, 1);
      const rim = Math.min(X, Y, IW - 1 - X, H * TX - 1 - Y) / (TX * 7);   // hacia el borde del mapa, igual que el mar de afuera
      const cold = lk ? 0 : lerpT(icy, fx, fy), ice = cold > 0 && cold + (n1 - 0.5) * 0.9 + dd * 0.12 > 0.5, ramp = lk ? T_LAKE : ice ? T_ICE : T_SEA, top = ramp[0].length - 1;
      let f;                                                               // tono, en medios pasos
      if (lk) f = 0.5 + Math.min(D * 0.36, 7) + dep * 4;
      else { f = 0.3 + Math.min(D * 0.27, 5.2) + dep * 12.5; if (rim < 1) f = f * rim + top * (1 - rim); }
      const show = clamp(1 - (f - 5) / 6, 0, 1);                           // cuánto se ve el fondo
      let lit = 0;
      f += (n1 - 0.5) * (1.6 + show * 1.4) + dd * 0.2;
      if (show > 0.05) {
        const weed = noiseAt(X * 0.42 + 90, Y * 0.42 + 33);
        if (weed > 0.63 - (lk ? 0.05 : 0) && f > 2.4) { f += 1.7 * show; if (n2 > 0.6) f += 0.8 * show; }   // pasto marino y piedras: manchas oscuras
        else {
          const r = Math.sin(Y * 1.15 + X * 0.22 + n1 * 14);               // arena peinada por el agua
          if (r > 0.72) lit = 1; else if (r < -0.8) lit = -1;
          if (show < 0.4) lit = 0;
        }
      }
      if (!lit) { const g = noiseAt(X * 0.5 + 1.5, Y * 0.5 + 1.5) - n1; if (g > 0.075) lit = -1; else if (g < -0.075) lit = 1; }   // lomas y pozos del fondo, con la luz de arriba a la izquierda
      p[o] = ramp[lit + 1][clamp(Math.round(f), 0, top)];
      if (cold > 0.3 && D > 3) {                                          // el hielo suelto entre las placas: en manchones, con agua abierta en el medio
        const much = (noiseAt(X * 0.13 + 21, Y * 0.17 + 65) - 0.5) * 2.1 + cold * 0.36 - 0.05, q = plateAt(X * 0.95 + 11, Y * 1.3 + 40), id = q.id, in2 = 0.2 + id * 0.3;
        if (id < much && q.crack > in2) { const lit = q.lit, foot = plateAt(X * 0.95 + 11, Y * 1.3 + 41.3).crack <= in2; p[o] = BRASH[foot ? 0 : lit > 0.6 ? 3 : lit > 0.35 ? 2 : 1]; }
      }
    }
    band[i] = has;
    for (let q = 0; q < 4; q++) {                                          // dónde va cada dibujo de la superficie
      const a = q & 1, b = q >> 1, D = d[((ty - ty0) * TX + b * half + 2) * bw + (tx - tx0) * TX + a * half + 2], o = (ty * 2 + b) * W * 2 + tx * 2 + a;
      const dep = clamp((seaLvl - elev[i]) / 0.2, 0, 1), rim = Math.min(tx, ty, W - 1 - tx, H - 1 - ty) / 6;
      deepMask[o] = lowMask[o] = 0; if (D < 0) continue;
      deepMask[o] = lk ? clamp((D - 4) / 14, 0, 1) * 105 : clamp((D - 10) / 26, 0, 1) * (110 + 145 * Math.max(dep, 1 - rim)) * (icy[i] ? 0.35 : 1);   // entre el hielo casi no hay olas
      lowMask[o] = clamp(D / 4, 0, 1) * clamp(1.15 - dep * 1.9 - (lk ? 0.35 : 0), 0, 1) * clamp(rim, 0, 1) * 255;
    }
  }
  ctx.putImageData(img, X0, Y0);
}

// ---- superficie ----
const swells = [], nets = [];
let sin = null, bend = null;
// Oleaje: trenes de olas cruzados. Donde se suman queda una cresta clara con su sombra debajo.
const TRAINS = [[2, 9, 1, 1], [-3, 11, 1, 0.8], [5, 13, 1, 0.55], [-6, 17, 2, 0.4], [1, 5, 1, 0.5]];
// Cada cuadro del oleaje se hace una sola vez, pero lleva su tiempo: al entrar a una isla los 48 trababan el juego. Se arman de a unas filas y,
// mientras no está el que toca, se ve el último que ya estaba.
const making = [null, null];
function ready(kind, done, make, k) {
  if (done[k]) return done[k];
  let j = k; while (!done[j]) { j = (j + FRAMES - 1) % FRAMES; if (j === k) break; }
  if (j === k) { for (const _ of make(k)); return done[k]; }             // el primero, entero
  making[kind] ??= make(k);
  const a = performance.now(); do if (making[kind].next().done) { making[kind] = null; break; } while (performance.now() - a < 2 && !late(9));
  return done[k] ?? done[j];
}
const swellFrame = k => ready(0, swells, makeSwell, k), netFrame = k => ready(1, nets, makeNet, k);
function* makeSwell(k) {
  if (!sin) {
    sin = Float32Array.from({ length: P }, (_, i) => Math.sin(i / P * Math.PI * 2));
    bend = new Float32Array(P * P); for (let y = 0; y < P; y++) for (let x = 0; x < P; x++) bend[y * P + x] = (noiseAt(x * 0.5 + 7, y * 0.5) - 0.5) * 11;
  }
  const h = new Float32Array(P * P);
  for (let y = 0; y < P; y++) { if (!(y & 7)) yield; for (let x = 0; x < P; x++) {
    const yy = y + bend[y * P + x]; let v = 0;
    for (const [a, b, m, w] of TRAINS) v += w * sin[(((a * x + b * yy - m * k * P / FRAMES) | 0) % P + P) % P];
    h[y * P + x] = v;
  } }
  const c = canvasOf(P, P), g = c.getContext('2d'), img = g.createImageData(P, P), p = new Uint32Array(img.data.buffer), at = (x, y) => h[((y + P) % P) * P + ((x + P) % P)];
  for (let y = 0; y < P; y++) { if (!(y & 7)) yield; for (let x = 0; x < P; x++) {
    const v = at(x, y), up = at(x, y - 1), dn = at(x, y + 1), ridge = v >= up && v > dn;   // el filo de la ola: una línea finita, no una mancha
    if (ridge && v > 1.05) p[y * P + x] = v > 2.1 ? rgba(206, 234, 244, 165) : v > 1.55 ? rgba(158, 212, 232, 120) : rgba(120, 186, 218, 70);
    else if (v > 1.9 && up >= at(x, y - 2) && up > v) p[y * P + x] = rgba(120, 186, 218, 90);
    else if (v > 0.5) p[y * P + x] = up > v ? rgba(8, 28, 78, v > 1.2 ? 48 : 26) : rgba(130, 190, 222, 20);   // cara en sombra y lomo con luz
    else if (v < -1.3) p[y * P + x] = rgba(8, 28, 78, 20);                 // el valle entre olas
  } }
  g.putImageData(img, 0, 0);
  c.px = p; swells[k] = c;
}
// Red de luz del sol en el fondo: los bordes de celdas que se mueven despacio.
function* makeNet(k) {
  const N = P / 2, G = 13, S = N / G, p = new Uint32Array(N * N), pts = [];
  for (let b = 0; b < G; b++) for (let a = 0; a < G; a++) { const q = k / FRAMES * Math.PI * 2 + hash(a, b, 511) * 6.28; pts.push([(a + 0.5 + Math.cos(q) * 0.3 + (hash(a, b, 512) - 0.5) * 0.5) * S, (b + 0.5 + Math.sin(q) * 0.3 + (hash(a, b, 513) - 0.5) * 0.5) * S]); }
  for (let y = 0; y < N; y++) { if (!(y & 3)) yield; for (let x = 0; x < N; x++) {
    const wx = x + (noiseAt(x, y + 20) - 0.5) * 9, wy = y + (noiseAt(x + 60, y) - 0.5) * 9, cx = Math.floor(wx / S), cy = Math.floor(wy / S);
    let d1 = 1e9, d2 = 1e9;
    for (let b = cy - 1; b <= cy + 1; b++) for (let a = cx - 1; a <= cx + 1; a++) {
      const q = pts[((b % G + G) % G) * G + (a % G + G) % G], dx = q[0] + Math.floor(a / G) * N - wx, dy = (q[1] + Math.floor(b / G) * N - wy) * 1.45, d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
    }
    const e = d2 - d1 + (noiseAt(x * 1 + 30, y) - 0.4) * 5;               // la línea se corta y cambia de grueso
    if (e < 0.2) p[y * N + x] = rgba(232, 255, 240, 88); else if (e < 0.9) p[y * N + x] = rgba(214, 250, 236, 36);
  } }
  nets[k] = { px: p, side: N };
}

// ---- rompiente ----
const FOAM = rgba(246, 252, 250, 240), FOAM2 = rgba(226, 244, 244, 170), LACE = rgba(214, 240, 240, 105), CREST = rgba(176, 226, 232, 120), FACE = rgba(16, 74, 120, 74), FILM = rgba(142, 204, 204, 120), FILM2 = rgba(150, 200, 196, 70), LAP = rgba(206, 234, 228, 130), LAP2 = rgba(186, 222, 222, 72);
// Pinta la rompiente de las casillas x0..x1, y0..y1 encima de lo que ya hay en `out` (bw puntos de ancho, que empieza en la casilla left, top).
let out = null, bw = 0;
const lay = (o, c) => { out[o] = over(out[o], c); };
function paintShore(x0, y0, x1, y1, left, top, now) {
  const IW = W * TX, t = now / 1000;
  for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) {
    const i = ty * W + tx;
    if (!band[i]) continue;
    const lk = lake[i];
    for (let py = 0; py < TX; py++) for (let px = 0; px < TX; px++) {
      const X = tx * TX + px, Y = ty * TX + py, D = dist[Y * IW + X] / 4;
      if (D <= -WASH || D >= BAND) continue;
      const o = (Y - top * TX) * bw + X - left * TX, w = (noiseAt(X * 0.27, Y * 0.27) - 0.5) * 12 + (noiseAt(X * 0.9 + 9, Y * 0.9) - 0.5) * 2.5;
      if (lk) {                                                            // lago: ondas suaves y un filo de luz en la orilla
        if (D < 0 || D > 13) continue;
        const c = (D + w * 0.7) / 6.5 + t / 5.5, k = Math.floor(c), u = c - k, a = noiseAt(X * 0.3 + k * 37, Y * 0.3 + k * 53);
        if (D < 1.6) { if (a + Math.sin(c * 6.28) * 0.18 > 0.42) lay(o, LAP); } else if (u < 0.16 && a > 0.52 + D * 0.012) lay(o, LAP2);
        continue;
      }
      const fx = clamp(tx + (px - 3.5) / TX, 0, W - 1.001), fy = clamp(ty + (py - 3.5) / TX, 0, H - 1.001), ax = fx - (fx | 0), ay = fy - (fy | 0), j = (fy | 0) * W + (fx | 0);
      const op = (open[j] * (1 - ax) + open[j + 1] * ax) * (1 - ay) + (open[j + W] * (1 - ax) + open[j + W + 1] * ax) * ay;
      // cada ola tiene su número (k): conserva su fuerza y su forma mientras avanza hacia la orilla
      const c = (Math.max(D, 0) + w) / 16 + t / 4.6, k = Math.floor(c), u = c - k, a = noiseAt(X * 0.24 + k * 37, Y * 0.24 + k * 53);
      const force = (a - 0.28) * 1.5 * (0.45 + 0.75 * op);
      if (D < 0) {                                                         // la ola sube por la arena, rápido, y se retira despacio
        const run = u < 0.22 ? u / 0.22 : 1 - (u - 0.22) / 0.6, reach = run * (1.2 + Math.max(0, force) * 7);
        if (-D < reach) lay(o, -D > reach - 1.3 && u < 0.62 ? (u < 0.34 ? FOAM : FOAM2) : u < 0.5 ? FILM : FILM2);
        continue;
      }
      const near = clamp(1 - (D - 2) / 17, 0, 1), s = force + near * (0.16 + 0.26 * op) - 0.3;
      if (s > 0) {
        const th = 0.05 + 0.13 * near * Math.min(1, s * 2.2), fine = noiseAt(X * 2.1 + k * 11, Y * 2.1 + t * 1.5);
        if (u < th) { lay(o, near > 0.45 ? (fine > 0.3 ? FOAM : FOAM2) : near > 0.2 && fine > 0.45 ? FOAM2 : CREST); continue; }
        if (near > 0.3 && u < th + 0.5 * near * Math.min(1, s * 1.6)) { const q = (u - th) / 0.5; if (fine > 0.44 + q * 0.42) { lay(o, q < 0.22 ? FOAM2 : LACE); continue; } }   // la espuma queda atrás y se deshace en encaje
        if (u > 0.89) { lay(o, FACE); continue; }                     // la cara de la ola, en sombra
      }
      if (D < 1.2) lay(o, FOAM2);
    }
  }
}

// ---- dibujar ----
let front = null, back = null, job = null;                    // lo que se ve, lo que se está armando y por qué paso va
const calm = z => clamp((z - 0.9) / 1.3, 0, 1);                           // de lejos el mar queda liso
// Un color sobre otro, los dos con su transparencia (enteros con el rojo en el byte bajo).
function over(a, b) {
  const B = b >>> 24; if (B === 255 || !(a >>> 24)) return b; if (!B) return a;
  const A = (a >>> 24) * (255 - B) / 255, T = A + B, m = q => Math.round((((a >>> q) & 255) * A + ((b >>> q) & 255) * B) / T);
  return ((Math.round(T) << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
}
// Unas filas de la superficie (de la fila top, n filas): el oleaje donde es hondo y la luz del fondo donde es bajito. Se hace punto por punto y no con
// lienzos: con dibujos repetidos, máscaras y transparencias el navegador tardaba siete veces más. Donde no hay nada de las dos se saltea de a 4 puntos.
function surface(box, a, k, top, n) {
  const [x0, y0, x1] = box, w = (x1 - x0) * TX, X0 = x0 * TX, Y0 = y0 * TX, sw = swellFrame(k % FRAMES).px, { px: nt, side: N } = netFrame((k >> 1) % FRAMES), MW = W * 2, IW = W * TX, q = a / 255;
  for (let y = top; y < top + n; y++) {
    const Y = Y0 + y, v = (Y + 0.5) / 4 - 0.5, r0 = Math.max(0, Math.floor(v)), r1 = Math.min(H * 2 - 1, r0 + 1), f = Math.max(0, v - r0), m0 = r0 * MW, m1 = r1 * MW, so = (Y % P) * P, no = (Y % N) * N, out0 = y * bw - X0;
    for (let c = X0 / 4 - 1, last = (X0 + w) / 4; c < last; c++) {        // entre el medio de una columna de la máscara y el de la que sigue
      const L = c < 0 ? 0 : c, R = c + 1 >= MW ? MW - 1 : c + 1;
      const d0 = deepMask[m0 + L] * (1 - f) + deepMask[m1 + L] * f, d1 = deepMask[m0 + R] * (1 - f) + deepMask[m1 + R] * f, l0 = lowMask[m0 + L] * (1 - f) + lowMask[m1 + L] * f, l1 = lowMask[m0 + R] * (1 - f) + lowMask[m1 + R] * f;
      if (!(d0 || d1 || l0 || l1)) continue;
      for (let i = 0; i < 4; i++) {
        const X = c * 4 + 2 + i; if (X < X0 || X >= X0 + w || dist[Y * IW + X] < 0) continue;
        const u = (i + 0.5) / 4, s = sw[so + X % P], b = nt[no + X % N], sa = (s >>> 24) * (d0 + (d1 - d0) * u) * q, ba = (b >>> 24) * (l0 + (l1 - l0) * u) * q;
        if (sa < 0.5 && ba < 0.5) continue;
        const A = (s & 0xffffff) | (Math.round(sa) << 24), B = (b & 0xffffff) | (Math.round(ba) << 24);
        out[out0 + X] = ba < 0.5 ? A : sa < 0.5 ? B : over(A >>> 0, B >>> 0);
      }
    }
  }
}
const STRIP = 140000;                                                    // puntos por cuadro
const mapBox = (cam, vw, vh) => { const z = TILE * cam.z; return [Math.max(0, Math.floor(-cam.x / z / 4) * 4), Math.max(0, Math.floor(-cam.y / z / 4) * 4), Math.min(W, Math.ceil((vw - cam.x) / z / 4) * 4), Math.min(H, Math.ceil((vh - cam.y) / z / 4) * 4)]; };

// El agua quieta. Va después del pasto y la nieve, así la orilla los corta.
export function drawWaterBody(ctx, cam, vw, vh) {
  const [x0, y0, x1, y1] = mapBox(cam, vw, vh), z = TILE * cam.z;
  if (x1 <= x0 || y1 <= y0) return;
  ctx.imageSmoothingEnabled = cam.z < 1; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(body, x0 * TX, y0 * TX, (x1 - x0) * TX, (y1 - y0) * TX, cam.x + x0 * z, cam.y + y0 * z, (x1 - x0) * z, (y1 - y0) * z);
  ctx.imageSmoothingEnabled = false;
}
// Lo que se mueve: oleaje, luz del fondo y rompiente. Se rehace unas 7 veces por segundo (de lejos, la mitad), de a un paso
// por cuadro para no trabar, y recién cuando está entero reemplaza al anterior. Se estira al dibujarlo.
export function drawWaterMotion(ctx, cam, now, vw, vh) {
  const box = mapBox(cam, vw, vh), z = TILE * cam.z, n = Math.floor(now / STEP / (cam.z < 1.3 ? 2 : 1)), a = calm(cam.z);
  const key = `${n}|${box.join('|')}|${a}|${stamp}`;
  if (!job && key !== front?.key && box[2] > box[0] && box[3] > box[1]) job = { key, box, a, step: -1, top: 0, wait: 0, now: Math.floor(now / STEP) * STEP };
  if (job && (front?.map !== map || ++job.wait > 3 || !late(5))) do workStep(); while (job && front?.map !== map);               // un mundo nuevo se arma de una vez
  if (!front || front.map !== map) return;
  const [x0, y0, x1, y1] = front.box, w = (x1 - x0) * TX, h = (y1 - y0) * TX;
  ctx.imageSmoothingEnabled = cam.z < 1;
  ctx.drawImage(front.cv, 0, 0, w, h, cam.x + x0 * z, cam.y + y0 * z, (x1 - x0) * z, (y1 - y0) * z);
  ctx.imageSmoothingEnabled = false;
}
function workStep() {
  const [x0, y0, x1, y1] = job.box, w = (x1 - x0) * TX, h = (y1 - y0) * TX;
  job.wait = 0;
  if (job.step < 0) {
    back ??= {};
    if (!(back.img?.width >= w && back.img.height >= h)) { const a = Math.max(back.img?.width ?? 0, w), b = Math.max(back.img?.height ?? 0, h); back.cv = canvasOf(a, b); back.img = new ImageData(a, b); back.px = new Uint32Array(back.img.data.buffer); }
    back.px.fill(0); job.step = job.a ? 0 : 1;
  }
  out = back.px; bw = back.img.width;
  if (job.step === 0) {
    const n = Math.min(h - job.top, Math.max(32, Math.ceil(STRIP / w)));
    surface(job.box, job.a, Math.floor(job.now / STEP), job.top, n);
    if ((job.top += n) >= h) { job.top = 0; job.step = 1; }
    return;
  }
  if (job.top < y1 - y0) { const n = Math.max(8, Math.ceil(2200 / (x1 - x0))); paintShore(x0, y0 + job.top, x1, Math.min(y1, y0 + job.top + n), x0, y0, job.now); job.top += n; return; }
  back.cv.getContext('2d').putImageData(back.img, 0, 0);
  const raw = back.raw?.length === out.length ? back.raw : back.raw = new Uint32Array(out.length);   // para la placa (gpu.js)
  for (let i = 0; i < out.length; i++) { const v = out[i], a = v >>> 24; raw[i] = a === 0 ? 0 : a === 255 ? v : ((a << 24) | (((v >>> 16) & 255) * a / 255 << 16) | (((v >>> 8) & 255) * a / 255 << 8) | ((v & 255) * a / 255)) >>> 0; }
  back.cv.gpuRaw = new Uint8Array(raw.buffer);
  const old = front; front = { ...back, box: job.box, key: job.key, map, now: job.now }; back = old ? { cv: old.cv, img: old.img, px: old.px, raw: old.raw } : null; job = null;
}

// La ola que sube por la arena, vista desde un punto de tierra (en puntos del suelo): cuánto lo pasó (más de 0, lo tapa). null si
// ahí no llega ninguna o no está en pantalla. Es la misma cuenta de paintShore, con el mismo reloj que el dibujo.
export function washAt(X, Y) {
  if (!front || front.map !== map) return null;
  X = Math.floor(X); Y = Math.floor(Y);
  const tx = X >> 3, ty = Y >> 3, [x0, y0, x1, y1] = front.box;
  if (tx < x0 || ty < y0 || tx >= x1 || ty >= y1 || !band[ty * W + tx] || lake[ty * W + tx]) return null;
  const D = dist[Y * W * TX + X] / 4; if (D <= -WASH) return null;
  if (D >= 0) return 2;
  const w = (noiseAt(X * 0.27, Y * 0.27) - 0.5) * 12 + (noiseAt(X * 0.9 + 9, Y * 0.9) - 0.5) * 2.5, c = w / 16 + front.now / 1000 / 4.6, k = Math.floor(c), u = c - k;
  const force = (noiseAt(X * 0.24 + k * 37, Y * 0.24 + k * 53) - 0.28) * 1.5 * (0.45 + 0.75 * open[ty * W + tx]);
  return (u < 0.22 ? u / 0.22 : 1 - (u - 0.22) / 0.6) * (1.2 + Math.max(0, force) * 7) + D;
}
export const inWater = (X, Y) => X < 0 || Y < 0 || X >= W * TX || Y >= H * TX || dist[Y * W * TX + X] >= 0;   // un punto del suelo, ¿es agua?
export const depthAt = (fx, fy) => fx < 0 || fy < 0 || fx >= W || fy >= H ? 9 : Math.max(0, dist[Math.floor(fy * TX) * W * TX + Math.floor(fx * TX)] / 4 / TX);   // a cuántas casillas de la orilla, agua adentro (0 en seco)
export const waterStamp = () => stamp;                                      // cambia cuando cambió la orilla
// El agua de ese momento (espuma y lámina) sobre un rectángulo del suelo, para pintarla encima de lo que dibuja otro (nests.js).
export function washOver(g, X, Y, w, h, k) {
  const [x0, y0] = front.box; g.imageSmoothingEnabled = false;
  g.drawImage(front.cv, X - x0 * TX, Y - y0 * TX, w, h, 0, 0, w * k, h * k);
}

// Mar abierto alrededor del mapa: el mismo fondo hondo y el mismo oleaje, sin costura.
let deep = null;
export function drawOpenWater(ctx, cam, now, vw, vh) {
  const z = TILE * cam.z, u = z / TX, out = aroundMap(ctx, cam, W * z, H * z, vw, vh);
  if (!out.length) return;
  if (!deep) {
    deep = canvasOf(P, P); const g = deep.getContext('2d'), img = g.createImageData(P, P), p = new Uint32Array(img.data.buffer), top = T_SEA[0].length - 1;
    for (let Y = 0; Y < P; Y++) for (let X = 0; X < P; X++) {
      const n1 = noiseAt(X * 0.5, Y * 0.5), q = noiseAt(X * 0.5 + 1.5, Y * 0.5 + 1.5) - n1, f = top + (n1 - 0.5) * 1.6 + bayer(X, Y) * 0.2;
      p[Y * P + X] = T_SEA[q > 0.075 ? 0 : q < -0.075 ? 2 : 1][clamp(Math.round(f), 0, top)];
    }
    g.putImageData(img, 0, 0);
  }
  ctx.save(); ctx.imageSmoothingEnabled = cam.z < 1;
  const m = new DOMMatrix([u, 0, 0, u, cam.x, cam.y]), a = calm(cam.z);
  const put = c => { const pat = ctx.createPattern(c, 'repeat'); pat.setTransform(m); ctx.fillStyle = pat; for (const r of out) ctx.fillRect(...r); };
  put(deep);
  if (a > 0) { ctx.globalAlpha = a; put(swellFrame(Math.floor(now / STEP) % FRAMES)); }
  ctx.restore();
}
export const waterBody = () => body;
