// El agua, con el mismo grano que la lava y el terreno de cerca (8 puntos por casilla). Se dibuja en tres partes:
// 1) El cuerpo (`body`), que no se mueve: una orilla redondeada y despareja, arena mojada, el fondo que se transparenta en lo
//    bajito (arena ondulada, pasto marino, piedras) y escalones de color hacia lo hondo. Se guarda para todo el mapa y solo se
//    rehace el pedazo que cambia cuando alguien pinta el terreno o un lago sube o baja.
// 2) La superficie: el oleaje de mar abierto y la red de luz que baila sobre el fondo. Son dibujos que se repiten sin costura.
// 3) La rompiente: cada ola del mar viene de afuera, se encrespa, rompe en espuma, sube por la arena y se retira. En los
//    lagos no hay olas: el agua apenas lame la orilla. Se calcula solo en la franja de la costa que está en pantalla.
import { TILE, aroundMap } from './terrain-render.js?v=873';
import { FIRST_LAND } from '../world/biomes.js';
import { frozenTile, seaFrozen } from '../world/ice-sea.js';
import { isleTile } from '../world/ice-isle.js';
import { openUp } from '../world/puddle.js';
import { bayer } from './noise.js';
import { noiseAt, plateAt } from './lava-texture.js?v=873';
import { TX, P, FRAMES, STEP, BAND, WASH, rgba, clamp, setWater, swellFrame, begin, advance } from './water-motion.js?v=873';
import { late } from '../core/budget.js?v=873';
import { bedOf, fullness, lineOf, seedOf } from '../world/brook.js';

// De la orilla a lo hondo. El mar es turquesa sobre la arena; el lago, más verdoso y oscuro.
const SEA = [[158, 216, 196], [118, 201, 199], [82, 180, 201], [58, 156, 196], [46, 131, 184], [39, 108, 166], [33, 88, 146], [28, 71, 127], [24, 59, 110]];
const LAKE = [[128, 184, 172], [94, 164, 172], [70, 144, 170], [54, 124, 160], [44, 105, 147], [36, 88, 130], [30, 74, 114]];
const ICE = [[206, 226, 234], [160, 198, 218], [116, 164, 196], [84, 134, 174], [64, 110, 153], [51, 92, 136], [42, 77, 120], [36, 66, 106], [30, 56, 94]];   // el mar helado: más gris y más frío
const canvasOf = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

// Paso de color ya mezclado: medio tono entre dos vecinos y la luz del fondo (-1 sombra, 0, 1 luz).
const tones = ramp => [-1, 0, 1].map(l => Uint32Array.from({ length: ramp.length * 2 - 1 }, (_, k) => {
  const a = ramp[k >> 1], b = ramp[(k + 1) >> 1], f = 1 + l * 0.055;
  return rgba(...a.map((v, i) => Math.round(clamp((v + b[i]) / 2 * f, 0, 255))));
}));
const T_SEA = tones(SEA), T_LAKE = tones(LAKE), T_ICE = tones(ICE), BRASH = [[112, 160, 190], [176, 208, 226], [216, 234, 243], [242, 248, 252]].map(c => rgba(...c));   // y los pedacitos de hielo que flotan: canto en sombra, y de gris a blanco

const MUD = [rgba(98, 74, 52), rgba(136, 106, 72), rgba(149, 118, 81), rgba(108, 82, 56)];   // húmedo, seco, seco claro, grieta

// La crecida que junta dos lagos (world/brook.js) es la misma agua: se pinta acá, con los tonos, el fondo, las ondas y la orilla del lago.
let runs = new Map(), ran = null;                                        // cada paso abierto con su cauce y las casillas que ocupa; por casilla, ¿pasa alguno?
function runOf(r, sig) {
  const line = lineOf(r, W), xs = line.map(q => q[0]), ys = line.map(q => q[1]), out = {}, bed = bedOf(line, fullness(r), seedOf(r), out);
  const lim = (v, top) => clamp(Math.floor(v / TX), 0, top - 1), x0 = lim(Math.min(...xs) - 11, W), x1 = lim(Math.max(...xs) + 11, W), y0 = lim(Math.min(...ys) - 11, H), y1 = lim(Math.max(...ys) + 11, H);
  return { sig, x0, y0, x1, y1, w: (x1 - x0 + 1) * TX, in: null, bed, out };
}
// Cuánto adentro del cauce cae cada uno de sus puntos (0: afuera). Se calcula una vez.
function bedRows(q) {
  if (q.in) return q.in;
  q.in = new Float32Array(q.w * (q.y1 - q.y0 + 1) * TX);
  for (let o = 0; o < q.in.length; o++) if (q.bed(q.x0 * TX + o % q.w, q.y0 * TX + ((o / q.w) | 0))) q.in[o] = Math.max(0, q.out.k - q.out.d);
  return q.in;
}
// Pone al día los pasos. Devuelve los pedazos del mapa donde alguno creció, bajó o se fue.
function syncRuns(rills, fresh) {
  const was = fresh ? new Map() : runs, todo = []; runs = new Map();
  for (const r of rills ?? []) {
    const k = `${r.a}-${r.b}`, sig = `${fullness(r)}|${r.path.length}|${r.path[1]}`, old = was.get(k);
    if (old?.sig === sig) { runs.set(k, old); was.delete(k); continue; }
    const q = runOf(r, sig); runs.set(k, q); todo.push(q);
  }
  todo.push(...was.values());                                             // los de antes: ahí vuelve a verse el suelo
  if (!todo.length && !fresh) return todo;
  if (ran?.length !== W * H) ran = new Uint8Array(W * H); else ran.fill(0);
  for (const q of runs.values()) { const a = bedRows(q); for (let o = 0; o < a.length; o++) if (a[o] > 0) ran[(q.y0 + ((o / q.w / TX) | 0)) * W + q.x0 + ((o % q.w) >> 3)] = 1; }
  return todo;
}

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
  const key = `${m.version ?? 0}|${sea}|${grid.lakeVersion ?? 0}|${(grid.rills ?? []).map(r => `${r.a}-${r.b}:${fullness(r)}:${r.path[1]}`)}`;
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
  const moved = syncRuns(grid.rills, fresh);
  let x0 = fresh ? 0 : W, y0 = fresh ? 0 : H, x1 = fresh ? W - 1 : -1, y1 = fresh ? H - 1 : -1;
  for (let i = 0; i < N; i++) {
    const land = m.bio[i] >= FIRST_LAND && !isleTile(m, i), L = id && id[i] >= 0 ? grid.lakes[id[i]] : null, ice = isleTile(m, i), c = ice ? 0 : land || (L && !wet[i]) ? 1 : L && !L.sea ? 2 : 0;   // 0 mar, 1 tierra o barro, 2 lago
    const mud = c === 1 && !land ? 1 : 0, ic = c === 0 && (ice ? seaFrozen(m) : frozenTile(m, i)) ? 1 : 0;   // la isla de hielo flota: para el agua es mar, sin playa ni rompiente
    if (c === code[i] && ic === icy[i] && m.elev[i] === elev[i] && mud === dry[i]) continue;
    code[i] = c; dry[i] = mud; icy[i] = ic; elev[i] = m.elev[i];
    const x = i % W, y = (i / W) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
  if (x1 < x0 && !moved.length) return stamp;
  stamp++;
  const redo = (a, b, c, d, far) => { a = Math.max(0, a - far); b = Math.max(0, b - far); c = Math.min(W - 1, c + far); d = Math.min(H - 1, d + far); settle(a, b, c, d); paintBody(a, b, c, d); };
  if (x1 >= x0) redo(x0, y0, x1, y1, 6);
  for (const q of moved) if (!fresh) redo(q.x0, q.y0, q.x1, q.y1, 3);      // cada paso por su lado: juntos podrían abarcar toda la isla
  const water = { W, H, band, lake, open, dist, deepMask, lowMask };
  setWater(water); if (thread()) hand.postMessage({ water });              // (al hilo le llega una copia)
  return stamp;
}
// Lo que se sabe de cada casilla mirando a sus vecinas: orilla suave, si es agua dulce y qué tan abierto es el mar.
function settle(x0, y0, x1, y1) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x;
    let s = 0, k = 0, lk = 0, sw = 0, op = 0, on = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const j = clamp(y + b, 0, H - 1) * W + clamp(x + a, 0, W - 1), w = (a ? 1 : 2) * (b ? 1 : 2);
      s += w * (code[j] === 1 ? 1 : 0); k += w; if (code[j] === 2) lk++; else if (!code[j]) sw++;
    }
    soft[i] = 0.5 * (code[i] === 1 ? 1 : 0) + 0.5 * s / k - (code[i] === 2 ? openUp(s) : 0);                // redondea sin borrar charcos ni islotes de una casilla
    lake[i] = code[i] === 2 || (code[i] === 1 && (lk > sw || near(dry, x, y) || ran[i] || (!sw && near(ran, x, y)))) ? 1 : 0;
    for (let b = -5; b <= 5; b += 2) for (let a = -5; a <= 5; a += 2) { const X = x + a, Y = y + b; on++; if (X < 0 || Y < 0 || X >= W || Y >= H || !code[Y * W + X]) op++; }
    open[i] = clamp((op / on - 0.25) / 0.45, 0, 1);                       // bahía cerrada: olitas; costa abierta: olas grandes
  }
}

const near = (a, x, y) => { for (let q = 0; q < 9; q++) if (a[clamp(y + ((q / 3) | 0) - 1, 0, H - 1) * W + clamp(x + q % 3 - 1, 0, W - 1)]) return true; return false; };
const lerpT = (a, fx, fy) => {
  const cx = clamp(fx - 0.5, 0, W - 1.001), cy = clamp(fy - 0.5, 0, H - 1.001), x0 = cx | 0, y0 = cy | 0, ax = cx - x0, ay = cy - y0, i = y0 * W + x0;
  return (a[i] * (1 - ax) + a[i + 1] * ax) * (1 - ay) + (a[i + W] * (1 - ax) + a[i + W + 1] * ax) * ay;
};

function paintBody(tx0, ty0, tx1, ty1) {
  // Se mide con unas casillas de más, para no perder una orilla que quedó justo afuera del pedazo, y se pinta solo lo pedido.
  const mx0 = Math.max(0, tx0 - 3), my0 = Math.max(0, ty0 - 3), bw = (Math.min(W - 1, tx1 + 3) - mx0 + 1) * TX, bh = (Math.min(H - 1, ty1 + 3) - my0 + 1) * TX, IW = W * TX, X0 = mx0 * TX, Y0 = my0 * TX;
  // Distancia a la orilla, hacia los dos lados (dos barridos).
  const d = new Float32Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) d[y * bw + x] = shoreAt((X0 + x + 0.5) / TX, (Y0 + y + 0.5) / TX) < 0.5 ? 99 : -99;
  const run = new Float32Array(bw * bh);                                  // cuánto adentro de una crecida (0: afuera)
  for (const q of runs.values()) {
    const a = bedRows(q), qx = q.x0 * TX - X0, qy = q.y0 * TX - Y0; if (qx >= bw || qy >= bh || qx + q.w <= 0) continue;
    for (let i = 0; i < a.length; i++) if (a[i] > 0) { const x = qx + i % q.w, y = qy + ((i / q.w) | 0); if (x < 0 || y < 0 || x >= bw || y >= bh) continue; const o = y * bw + x; d[o] = 99; if (a[i] > run[o]) run[o] = a[i]; }
  }
  const relax = (o, x, y, a, b) => {
    const nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= bw || ny >= bh) return;
    const v = d[o], n = d[o + b * bw + a], c = a && b ? 1.4 : 1;
    if (v > 0) { const k = n < 0 ? c * 0.5 : n + c; if (k < v) d[o] = k; } else { const k = n > 0 ? -c * 0.5 : n - c; if (k > v) d[o] = k; }
  };
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) { const o = y * bw + x; relax(o, x, y, -1, 0); relax(o, x, y, 0, -1); relax(o, x, y, -1, -1); relax(o, x, y, 1, -1); }
  for (let y = bh - 1; y >= 0; y--) for (let x = bw - 1; x >= 0; x--) { const o = y * bw + x; relax(o, x, y, 1, 0); relax(o, x, y, 0, 1); relax(o, x, y, 1, 1); relax(o, x, y, -1, 1); }

  const ctx = body.getContext('2d'), OX = tx0 * TX, OY = ty0 * TX, ow = (tx1 - tx0 + 1) * TX, img = ctx.createImageData(ow, (ty1 - ty0 + 1) * TX), p = new Uint32Array(img.data.buffer);
  const half = TX / 2;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const i = ty * W + tx, lk = lake[i];
    let has = 0;
    for (let q = 0; q < TX * TX; q++) {
      const X = tx * TX + (q % TX), Y = ty * TX + ((q / TX) | 0), at = (Y - Y0) * bw + X - X0, D = d[at], o = (Y - OY) * ow + X - OX;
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
      if (lk) f = 0.5 + Math.min(D * 0.36, 7) + dep * 4 + Math.min(run[at], 4.5) * 0.85 * (1 - dep);   // la crecida es angosta: sin esto quedaba toda del celeste de la orilla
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
      const a = q & 1, b = q >> 1, D = d[(ty * TX - Y0 + b * half + 2) * bw + tx * TX - X0 + a * half + 2], o = (ty * 2 + b) * W * 2 + tx * 2 + a;
      const dep = clamp((seaLvl - elev[i]) / 0.2, 0, 1), rim = Math.min(tx, ty, W - 1 - tx, H - 1 - ty) / 6;
      deepMask[o] = lowMask[o] = 0; if (D < 0) continue;
      deepMask[o] = lk ? clamp((D - 4) / 14, 0, 1) * 105 : clamp((D - 10) / 26, 0, 1) * (110 + 145 * Math.max(dep, 1 - rim)) * (icy[i] ? 0.35 : 1);   // entre el hielo casi no hay olas
      lowMask[o] = clamp(D / 4, 0, 1) * clamp(1.15 - dep * 1.9 - (lk ? 0.35 : 0), 0, 1) * clamp(rim, 0, 1) * 255;
    }
  }
  ctx.putImageData(img, OX, OY);
}

// ---- dibujar ----
let front = null, spare = null, job = null;                   // lo que se ve, los puntos para volver a usar y el cuadro que se está armando
// El hilo aparte (water-worker.js). undefined: todavía no se intentó; null: no se puede, y se arma acá de a un paso por cuadro.
let hand;
function thread() {
  if (hand !== undefined) return hand;
  try {
    hand = new Worker(new URL('./water-worker.js?v=873', import.meta.url), { type: 'module' });
    hand.onmessage = ({ data }) => { if (job?.away && data.id === job.id) { job.buf = data.buf; show(); } else spare ??= data.buf; };
    hand.onerror = () => { hand = null; if (job?.away) job = null; };
  } catch { hand = null; }
  return hand;
}
let jobs = 0;
const calm = z => clamp((z - 0.9) / 1.3, 0, 1);                           // de lejos el mar queda liso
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
  if (!job && key !== front?.key && box[2] > box[0] && box[3] > box[1]) {
    const j = { key, id: ++jobs, box, a, now: Math.floor(now / STEP) * STEP };
    if (front?.map === map && thread()) { const buf = spare; spare = null; hand.postMessage({ job: j, buf }, buf ? [buf.px.buffer, buf.raw.buffer] : []); job = { ...j, away: true }; }
    else { job = begin(j, spare); job.wait = 0; spare = null; }
  }
  if (job && !job.away && (front?.map !== map || ++job.wait > 3 || !late(5))) do { job.wait = 0; if (advance(job)) show(); } while (job && front?.map !== map);   // un mundo nuevo se arma de una vez
  if (!front || front.map !== map) return;
  const [x0, y0, x1, y1] = front.box, w = (x1 - x0) * TX, h = (y1 - y0) * TX;
  ctx.imageSmoothingEnabled = cam.z < 1;
  ctx.drawImage(ctx.quads != null ? front.cv : filled(), 0, 0, w, h, cam.x + x0 * z, cam.y + y0 * z, (x1 - x0) * z, (y1 - y0) * z);
  ctx.imageSmoothingEnabled = false;
}
// El cuadro nuevo ya está: reemplaza al anterior. La placa copia los puntos de gpuRaw; el lienzo se pinta solo si alguien lo va a leer (filled).
function show() {
  const { buf, box, key, now } = job, old = front;
  let cv = old?.cv; if (!cv || cv.width !== buf.w || cv.height !== buf.h) { cv = canvasOf(buf.w, buf.h); cv.gpuTwo = true; cv.gpuAt = old?.cv.gpuAt; }   // gpuTwo: cada cuadro es de otro lugar del mapa (gpu.js). gpuAt: con otro tamaño, así la placa suelta las texturas de antes
  cv.gpuRaw = new Uint8Array(buf.raw.buffer); cv.gpuPx = cv.gpuBits = null; cv.gpuV = (cv.gpuV | 0) + 1;
  front = { cv, buf, box, key, map, now, filled: false }; spare = old?.buf ?? spare; job = null;
}
function filled() {
  if (!front.filled) { const { cv, buf } = front, { gpuRaw, gpuV } = cv; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(buf.px.buffer), buf.w, buf.h), 0, 0); Object.assign(cv, { gpuRaw, gpuV, gpuPx: null, gpuBits: null }); front.filled = true; }
  return front.cv;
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
export const onRun = (X, Y) => !!ran?.[(Y >> 3) * W + (X >> 3)];            // ¿por esa casilla pasa la crecida entre dos lagos?
export const waterStamp = () => stamp;                                      // cambia cuando cambió la orilla
// El agua de ese momento (espuma y lámina) sobre un rectángulo del suelo, para pintarla encima de lo que dibuja otro (nests.js).
export function washOver(g, X, Y, w, h, k) {
  const [x0, y0] = front.box; g.imageSmoothingEnabled = false;
  g.drawImage(filled(), X - x0 * TX, Y - y0 * TX, w, h, 0, 0, w * k, h * k);
}

// Mar abierto alrededor del mapa: el mismo fondo hondo y el mismo oleaje, sin costura.
let deep = null;
const rolls = new Map();                                                 // cada cuadro del oleaje, en un lienzo que se repite
function swellCanvas(p) {
  let c = rolls.get(p); if (!c) { c = canvasOf(P, P); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(p.buffer), P, P), 0, 0); rolls.set(p, c); }
  return c;
}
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
  if (a > 0) { ctx.globalAlpha = a; put(swellCanvas(swellFrame(Math.floor(now / STEP) % FRAMES))); }
  ctx.restore();
}
export const waterBody = () => body;
