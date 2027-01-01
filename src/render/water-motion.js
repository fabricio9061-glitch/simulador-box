// Lo que se mueve del agua: el oleaje, la red de luz del fondo y la rompiente, punto por punto. Es pura cuenta (no usa lienzos ni nada de la página), así
// que corre en un hilo aparte (water-worker.js) y no le saca tiempo al dibujo. Si el navegador no deja abrir el hilo, water.js la hace acá mismo de a pedazos.
import { hash } from '../core/rng.js';
import { noiseAt } from './lava-texture.js?v=866';

export const TX = 8, P = 256, FRAMES = 24, STEP = 140;    // puntos por casilla, lado de los dibujos que se repiten, cuadros y ms por cuadro
export const BAND = 22, WASH = 7;                         // hasta dónde llega la rompiente: puntos mar adentro y tierra adentro
export const rgba = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// El mapa, como lo deja water.js: rompiente, lagos y mar abierto por casilla; distancia a la orilla por punto; oleaje y fondo, dos puntos por casilla.
let W = 0, H = 0, band = null, lake = null, open = null, dist = null, deepMask = null, lowMask = null;
export function setWater(m) { ({ W, H, band, lake, open, dist, deepMask, lowMask } = m); }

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
  const a = performance.now(); do if (making[kind].next().done) { making[kind] = null; break; } while (performance.now() - a < 2);
  return done[k] ?? done[j];
}
export const swellFrame = k => ready(0, swells, makeSwell, k), netFrame = k => ready(1, nets, makeNet, k);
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
  const p = new Uint32Array(P * P), at = (x, y) => h[((y + P) % P) * P + ((x + P) % P)];
  for (let y = 0; y < P; y++) { if (!(y & 7)) yield; for (let x = 0; x < P; x++) {
    const v = at(x, y), up = at(x, y - 1), dn = at(x, y + 1), ridge = v >= up && v > dn;   // el filo de la ola: una línea finita, no una mancha
    if (ridge && v > 1.05) p[y * P + x] = v > 2.1 ? rgba(206, 234, 244, 165) : v > 1.55 ? rgba(158, 212, 232, 120) : rgba(120, 186, 218, 70);
    else if (v > 1.9 && up >= at(x, y - 2) && up > v) p[y * P + x] = rgba(120, 186, 218, 90);
    else if (v > 0.5) p[y * P + x] = up > v ? rgba(8, 28, 78, v > 1.2 ? 48 : 26) : rgba(130, 190, 222, 20);   // cara en sombra y lomo con luz
    else if (v < -1.3) p[y * P + x] = rgba(8, 28, 78, 20);                 // el valle entre olas
  } }
  swells[k] = p;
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

// Un color sobre otro, los dos con su transparencia (enteros con el rojo en el byte bajo).
function over(a, b) {
  const B = b >>> 24; if (B === 255 || !(a >>> 24)) return b; if (!B) return a;
  const A = (a >>> 24) * (255 - B) / 255, T = A + B, m = q => Math.round((((a >>> q) & 255) * A + ((b >>> q) & 255) * B) / T);
  return ((Math.round(T) << 24) | (m(16) << 16) | (m(8) << 8) | m(0)) >>> 0;
}
// Unas filas de la superficie (de la fila top, n filas): el oleaje donde es hondo y la luz del fondo donde es bajito. Se hace punto por punto y no con
// lienzos: con dibujos repetidos, máscaras y transparencias el navegador tardaba siete veces más. Donde no hay nada de las dos se saltea de a 4 puntos.
function surface(box, a, k, top, n) {
  const [x0, y0, x1] = box, w = (x1 - x0) * TX, X0 = x0 * TX, Y0 = y0 * TX, sw = swellFrame(k % FRAMES), { px: nt, side: N } = netFrame((k >> 1) % FRAMES), MW = W * 2, IW = W * TX, q = a / 255;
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

// ---- un cuadro entero, de a pasos ----
// job: { box, a, now }: qué casillas, cuánto oleaje se ve (0 a 255 menos cuanto más lejos) y la hora. buf: { w, h, px, raw } para volver a usar, o nada.
const STRIP = 140000;                                                    // puntos por cuadro
const roomy = v => Math.ceil(v / (TX * 8)) * TX * 8;
export function begin(job, buf) {
  const [x0, y0, x1, y1] = job.box, w = (x1 - x0) * TX, h = (y1 - y0) * TX;
  // El tamaño sigue a lo que se ve, con aire para no cambiarlo a cada paso de la cámara. Si solo creciera, después de mirar el mapa entero (o el menú, que
  // lo muestra) quedaría así para siempre, y en un celular se copiaría a la placa veinte veces más de lo que hay en la pantalla.
  if (!(buf?.w >= w && buf.h >= h && buf.w * buf.h <= w * h * 2.5)) { const a = roomy(w), b = roomy(h); buf = { w: a, h: b, px: new Uint32Array(a * b), raw: new Uint32Array(a * b) }; } else buf.px.fill(0);
  return { ...job, buf, top: 0, step: job.a ? 0 : 1 };
}
// Un paso. Devuelve true cuando el cuadro está entero en buf: px (color y transparencia) y raw (el color ya multiplicado, para la placa).
export function advance(job) {
  const [x0, y0, x1, y1] = job.box, w = (x1 - x0) * TX, h = (y1 - y0) * TX, buf = job.buf;
  out = buf.px; bw = buf.w;
  if (job.step === 0) {
    const n = Math.min(h - job.top, Math.max(32, Math.ceil(STRIP / w)));
    surface(job.box, job.a, Math.floor(job.now / STEP), job.top, n);
    if ((job.top += n) >= h) { job.top = 0; job.step = 1; }
    return false;
  }
  if (job.top < y1 - y0) { const n = Math.max(8, Math.ceil(2200 / (x1 - x0))); paintShore(x0, y0 + job.top, x1, Math.min(y1, y0 + job.top + n), x0, y0, job.now); job.top += n; return false; }
  const raw = buf.raw;
  for (let i = 0; i < out.length; i++) { const v = out[i], a = v >>> 24; raw[i] = a === 0 ? 0 : a === 255 ? v : ((a << 24) | (((v >>> 16) & 255) * a / 255 << 16) | (((v >>> 8) & 255) * a / 255 << 8) | ((v & 255) * a / 255)) >>> 0; }
  return true;
}
