// Los que nadan bajo el agua, vistos desde arriba: peces, tiburón, tortuga marina y ballena. Se ve el lomo, las aletas abiertas a los costados y la
// cola que ondula, y el cuerpo entero gira hacia donde nada. Cómo nada cada uno: spine().
// Fuera del agua (saltando, varados, muertos, en los íconos) los mismos animales se ven de costado: fish.js y rig-water.js.
import { illLook } from '../world/mad.js';
import { tickNow } from '../ai/mind.js';
import { holdPose, posed } from './pose.js?v=917';
import { put, bake, origin, clamp } from './rig-kit.js?v=917';
import { tones } from './pixel-light.js?v=917';
import { tuft } from './flesh.js?v=917';
import { SEA_COL } from './sea-turtle.js?v=917';
import { blight, pestOf } from './blight.js?v=917';
import { swimPose, act } from './swim-gestures.js?v=917';

const ST = new WeakMap(), GL = new WeakMap(), TAU = Math.PI * 2;
const turnTo = d => d - Math.round(d / TAU) * TAU;
// La hora del mundo, en pasos con decimales (paso actual + cuánto falta para el siguiente). La pone drawCritters en cada cuadro.
let world = 0, midway = false;
export const worldTime = (t, mid = false) => { world = t; midway = mid; };
// Dónde dibujarla. El mundo avanza a pasos (10 por segundo a x1, 100 a x10) y se dibuja un paso atrás, en el punto exacto entre los
// dos últimos que se vieron: así va parejo a cualquier velocidad. No medirlo con el reloj real: a x10 hay un paso nuevo en cada
// cuadro, el recorrido volvía a empezar siempre y la criatura quedaba clavada hasta que saltaba.
export const unglide = c => { GL.delete(c); };                             // que arranque de nuevo en su lugar exacto (en la mano, o recién salida de un escondite)
// Dónde va ahora uno que ya se está dibujando (null: va pegado a su lugar, sin suavizar).
export const glided = c => (GL.has(c) ? glide(c, c.x, c.y, c.z ?? 0) : null);
export function glide(c, x, y, z = 0) {
  const n = Math.floor(world);
  let s = GL.get(c);
  if (!s || n < s.n) { GL.set(c, s = { n, x, y, z, pn: n - 1, px: x, py: y, pz: z, rx: x, ry: y, rz: z }); return s; }
  if (n > s.n) { s.pn = s.n; s.px = s.x; s.py = s.y; s.pz = s.z; s.n = n; }
  if (midway) { x = s.x; y = s.y; z = s.z; }                              // el paso está a medias (core/slices.js): todavía se ve el anterior
  else { s.x = x; s.y = y; s.z = z; }
  const d = Math.hypot(x - s.px, y - s.py), gap = s.n - s.pn;
  if (d > 0.5 && d > gap * 0.6) { s.px = x; s.py = y; s.pz = z; }                    // apareció en otro lado (lo soltaron, salió de su cueva): no lo recorre
  const k = clamp((world - 1 - s.pn) / gap, 0, 1);
  s.rx = s.px + (x - s.px) * k; s.ry = s.py + (y - s.py) * k; s.rz = s.pz + (z - s.pz) * k;
  return s;
}
// La columna de la criatura en píxeles del dibujo, con el centro del cuerpo en (0, 0). U: píxeles por casilla; L: largo sin la
// cola. Tres cosas a la vez: el rumbo, que gira con inercia; la curva del cuerpo, que se dobla hacia donde gira (nunca más
// que bend, así no se quiebra); y la onda, chica en la cabeza y grande en la cola, que se agranda y se apura con el esfuerzo.
// trail: en vez de una sola curva, el cuerpo va por donde pasó la cabeza (follow): peces, tiburón, cocodrilo y ballena. base: cuánto colea paseando.
// turn: cuánto puede girar por segundo; wave: cuánto colea; env(u): en qué parte del cuerpo colea.
const EEL = u => 0.1 + 0.9 * u ** 1.8;
function spine(c, x, y, ms, U, L, n, fast, { turn = fast ? 9 : 3.6, wave = 1, bend = 0.95, env = EEL, amp = 0.6, trail = 0, base = 0.16 } = {}) {
  let s = ST.get(c);
  if (!s) ST.set(c, s = { ms, x, y, a: Math.atan2(c.hy ?? 0, c.hx ?? c.face ?? 1), w: 0, k: 0, v: 0, vx: 0, vy: 0, f: Math.random() * 6, e: 0.2 });
  else if (ms - s.ms > 400) { s.a = Math.atan2(c.hy ?? 0, c.hx ?? c.face ?? 1); s.w = s.k = 0; s.Q = null; s.x = x; s.y = y; }   // recién vuelve al agua (o a la pantalla): no arranca con el rumbo de antes
  const dt = clamp((ms - s.ms) / 1000, 0, 0.1), dx = x - s.x, dy = y - s.y, weak = 1 - 0.5 * weakBy(c);   // weak: con la peste colea flojo
  const td = Math.max(dt, clamp((world - (s.wt ?? world)) / 10, 0, 0.6)); s.wt = world;   // lo que pasó en el mundo: a x10 dobla y avanza diez veces más rápido, y el cuerpo tiene que seguirlo
  s.ms = ms; s.x = x; s.y = y;   // (s.t es de bake, en segundos)
  if (dt > 0) {
    const q = Math.min(1, td * 7), was = s.v;
    if (dx * dx + dy * dy < 4) { s.vx += (dx / td - s.vx) * q; s.vy += (dy / td - s.vy) * q; }
    s.v = Math.hypot(s.vx, s.vy);
    const to = c.hx != null ? Math.atan2(c.hy ?? 0, c.hx) : s.v > 0.06 ? Math.atan2(s.vy, s.vx) : s.a, o = fast ? 15 : 8;
    for (let k = 0, m = Math.ceil(td * 60); k < m; k++) { const h = td / m; s.w = clamp(s.w + (turnTo(to - s.a) * o * o - 2 * o * s.w) * h, -turn, turn); s.a += s.w * h; }
    const len = L / U, b = s.v / len, push = Math.max(0, (s.v - was) / td) / len;   // b: largos de cuerpo por segundo; push: el envión
    s.k += (clamp(s.w * Math.min(0.5, 1 / Math.max(0.1, b)), -bend, bend) - s.k) * Math.min(1, td * 8);
    s.e += (clamp((fast ? 0.7 : base) + b * 0.4 + push * 0.5, 0, 1) * weak - s.e) * Math.min(1, dt * 6);
    s.f += dt * TAU * Math.min(5, 0.35 + b * 1.2 + s.e * 0.9 + (fast ? 1.6 : 0)) * weak;
  }
  const P = [[0, 0]], seg = L / (n - 1), T = trail ? follow(s, x, y, n, seg / U, L * 0.45 / U, trail / (n - 1)) : (s.Q = null);
  for (let i = 1; i < n; i++) {
    const u = (i - 0.5) / (n - 1), th = (T ? T[i] : s.a + s.k * (0.5 - u)) + wave * s.e * amp * env(u) * Math.sin(s.f - u * TAU * 0.9), p = P[i - 1];
    P.push([p[0] - Math.cos(th) * seg, p[1] - Math.sin(th) * seg]);
  }
  const [mx, my] = at(P, 0.45);
  s.P = P.map(p => [p[0] - mx, p[1] - my]);
  s.flick = s.e * 0.75 * Math.sin(s.f - 1.12 * TAU);    // la aleta de la cola va atrasada y remata el coletazo
  return s;
}
// El cuerpo va por donde pasó la cabeza: cada vértebra sigue a la de adelante, a su distancia, y así se curva sobre el camino de
// verdad que hizo. En casillas. bend: cuánto se puede doblar cada coyuntura. Devuelve hacia dónde apunta cada tramo.
function follow(s, x, y, n, seg, ahead, bend) {
  const hx = x + Math.cos(s.a) * ahead, hy = y + Math.sin(s.a) * ahead;
  let Q = s.Q;
  if (!Q || Q.length !== n || Math.hypot(Q[0][0] - hx, Q[0][1] - hy) > seg * n) Q = s.Q = Array.from({ length: n }, (_, i) => [hx - Math.cos(s.a) * seg * i, hy - Math.sin(s.a) * seg * i]);
  Q[0] = [hx, hy];
  const T = [s.a]; let a = s.a;
  for (let i = 1; i < n; i++) {
    const p = Q[i - 1], q = Q[i];
    a += clamp(turnTo(Math.atan2(p[1] - q[1], p[0] - q[0]) - a), -bend, bend);
    q[0] = p[0] - Math.cos(a) * seg; q[1] = p[1] - Math.sin(a) * seg; T.push(a);
  }
  return T;
}
const weakBy = c => { const l = illLook(c, c.vt?.ill); return l?.old ? 0 : pestOf(l); };   // la marca que quedó no debilita
const fitNow = c => !!c.tox && tickNow() < c.tox.fit;                       // le dio un ataque (writhe.js): se da vuelta y se sacude
// Con la peste: el mismo cuadro, pálido y con las manchas en su lugar del cuerpo (blight.js). W(u): el medio ancho; ill: su enfermedad.
export const ailing = (c, s, P, W, mid, img, ill = c.vt?.ill) => { ill = illLook(c, ill); const k = pestOf(ill); return k ? blight(s, k, c.ph ?? 0.37, mid, (u, v) => { const [x, y, ax, ay] = at(P, u), w = W(u) * v; return [x - ay * w, y + ax * w]; }, W(0.36), ill.k, ill.old ? 0 : 1) : img; };
// Un punto del cuerpo: u de 0 (hocico) a 1 (nacimiento de la cola), con su dirección.
export function at(P, u) {
  const n = P.length - 1, k = Math.min(n - 1, Math.max(0, Math.floor(u * n))), f = u * n - k, a = P[k], b = P[k + 1];
  const z = P[Math.max(0, k - 1)], r = P[Math.min(n, k + 2)];             // la dirección va cambiando de a poco de un punto al otro: al doblarse, la piel no se abre
  const dx = (z[0] - b[0]) * (1 - f) + (a[0] - r[0]) * f, dy = (z[1] - b[1]) * (1 - f) + (a[1] - r[1]) * f, d = Math.hypot(dx, dy) || 1;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, dx / d, dy / d];   // x, y, hacia adelante
}
// El cuerpo: de la cabeza a la cola, de costado a costado. skin(u, v) da los tonos de esa parte de la piel (v: -1 … 1).
// g: cuánto abre la boca (0 … 1): el hocico se levanta hacia quien mira y se ve más corto, con la misma punta redonda.
const snoutAt = (u, g) => (g && u < 0.2 ? 0.2 - (0.2 - u) * (1 - 0.5 * g) : u);
function hull(P, L, W, skin, g = 0) {
  for (let i = 0, n = Math.ceil(L * 2.2 + W(0.35) * 5); i <= n; i++) {
    const u = i / n, [x, y, ax, ay] = at(P, snoutAt(u, g)), w = W(u);
    const m = Math.ceil(w * 2);
    for (let j = -m; j <= m; j++) {
      const v = j / m, T = skin(u, v), up = ax * v;        // up: cuánto mira para arriba ese costado (la luz)
      const lit = 3.3 - up * 1.1 - Math.max(0, Math.abs(v) - 0.6) * 1.4;
      put(x - ay * v * w, y + ax * v * w, T[clamp(Math.round(lit), 0, 5)]);
    }
  }
}
const moved = (q, G) => { q[0] += G.dx; q[1] += G.dy; return q; };
// La boca abierta de los que la tienen abajo (tiburón, orca, foca): por delante del hocico levantado asoma la mandíbula, rosada y con los dientes en el borde.
const GUM = '#b8545a', TOOTH = '#fbf6ec';
function maw(P, L, W, g, side, k = 0.2) {
  if (!g) return; const [x, y, ax, ay] = at(P, 0.17), n = L * 0.165 + g * L * 0.02, half = W(0.15) * 0.92, pink = wet(GUM, k), ivory = wet(TOOTH, k * 0.4);
  const spot = (d, o, col) => put(x + ax * d - ay * o, y + ay * d + ax * o, col), wide = d => half * Math.sqrt(Math.max(0, 1 - Math.max(0, d / n) ** 2.6));
  for (let d = 0; d <= n; d += 0.5) { const h = wide(d); for (let o = -h; o <= h; o += 0.5) spot(d, o, h - Math.abs(o) < 0.9 || d > n - 0.9 ? side[4] : pink[d < n * 0.62 ? 1 : 3]); }
  for (let q = -1.25; q <= 1.26; q += 0.42) { const d = Math.cos(q) * (n - 1.3), o = Math.sin(q) * (half - 0.9); spot(d, o, ivory[4]); }
}
// Una aleta: nace entre u0 y u1 del costado sd y sale len píxeles, echada para atrás (back). Rayos claros y oscuros.
function fin(P, u0, u1, w, sd, len, back, T) {
  const A = at(P, u0), B = at(P, u1), edge = p => [p[0] - p[3] * sd * w, p[1] + p[2] * sd * w], a = edge(A), b = edge(B);
  const tx = a[0] - A[3] * sd * len - A[2] * back, ty = a[1] + A[2] * sd * len - A[3] * back;
  for (let i = 0, n = Math.ceil(Math.hypot(tx - a[0], ty - a[1]) * 2); i <= n; i++) {
    const f = i / n, x0 = a[0] + (tx - a[0]) * f, y0 = a[1] + (ty - a[1]) * f, x1 = b[0] + (tx - b[0]) * f, y1 = b[1] + (ty - b[1]) * f, m = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2));
    for (let k = 0; k <= m; k++) put(x0 + (x1 - x0) * k / m, y0 + (y1 - y0) * k / m, T[k / m < 0.3 ? 4 : k / m > 0.8 ? 2 : 3]);
  }
}
// La cola, que ondula con el cuerpo: dos lóbulos que se abren hacia atrás.
function tail(P, len, open, T, flick = 0) {
  const [x, y, bx, by] = at(P, 1), cf = Math.cos(flick), sf = Math.sin(flick), ax = bx * cf - by * sf, ay = by * cf + bx * sf;
  for (const sd of [-1, 1]) for (let i = 0, n = Math.ceil(len * 2); i <= n; i++) {
    const f = i / n, w = 0.4 + f * open;
    for (let k = 0; k <= 1; k += 0.25) { const o = sd * w * (0.45 + 0.55 * k) * (f > 0.6 ? 1 : k), d = f * len; put(x - ax * d - ay * o, y - ay * d + ax * o, T[k > 0.8 ? 4 : k < 0.3 ? 2 : 3]); }
  }
}

// mojarra, trucha, sardina, caballa y lubina: el lomo, el costado, las aletas y el dibujo del lomo. Más vivos que de costado,
// porque el agua y la noche apagan el color.
export const TOPS = [
  { back: '#3f7a52', side: '#a4d49a', fin: '#ee8e48', dark: '#27523a', mark: 'bars', w: 0.2 },
  { back: '#6e6428', side: '#d6b250', fin: '#e07a38', dark: '#38300f', mark: 'spots', w: 0.155 },
  { back: '#2766b4', side: '#a8dcf6', fin: '#bfe2f2', dark: '#1a4684', mark: 'line', w: 0.15 },
  { back: '#15808a', side: '#74dcc8', fin: '#f6cc48', dark: '#0c4452', mark: 'tiger', w: 0.16 },
  { back: '#53687e', side: '#ccd8de', fin: '#e4b48a', dark: '#36465a', mark: 'line', w: 0.17 },
  { back: '#47525e', side: '#d8683c', fin: '#e8452e', dark: '#262e38', mark: 'spots', w: 0.24 },   // piraña: ancha, oscura y con la panza colorada
  { back: '#8a5244', side: '#c98a6c', fin: '#c4604a', dark: '#5e3630', mark: 'scales', w: 0.2 },    // pez loro hembra: rojiza y apagada
  { back: '#8f8a4e', side: '#e6dfae', fin: '#e8c04a', dark: '#4c4526', mark: 'dots', w: 0.25 },     // pez globo: cabezón y con pintitas
  { back: '#a48d62', side: '#c2ab7c', fin: '#b09a6e', dark: '#70593a', mark: 'sand', w: 0.36, flat: 1 },   // lenguado: chato, del color de la arena
  { back: '#5e4632', side: '#9c7a52', fin: '#7c5c3c', dark: '#34261c', mark: 'blot', w: 0.23 },     // mero: grueso, pardo y manchado
  { back: '#3f7f78', side: '#f09a36', fin: '#e8b84a', dark: '#245a66', mark: 'bars', w: 0.27, ear: '#1c1820' },   // pez sol: redondo, verde azulado y naranja
  { back: '#4a5048', side: '#8c9078', fin: '#5c6258', dark: '#2e332e', mark: 'blot', w: 0.19, barbs: 1 },   // bagre: cabeza ancha y bigotes
  { back: '#1f8f98', side: '#5cd0a4', fin: '#f07aa0', dark: '#f0a04a', mark: 'scales', w: 0.21 },   // pez loro macho: turquesa, verde y rosa
];
export const LORO_M = 12;                                                 // (el macho del pez loro cambia de color)
export const lookOf = c => (c.sp === 6 && c.sex === 'M' ? LORO_M : c.sp ?? 0);
// De noche el velo azul se come los colores: los mismos, más claros y más vivos, para que se siga viendo de qué especie es.
const vivid = (h, sat = 1.7, up = 34) => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], m = (c[0] + c[1] + c[2]) / 3; return '#' + c.map(v => Math.round(clamp((m + (v - m) * sat) * 1.25 + up, 0, 255)).toString(16).padStart(2, '0')).join(''); };
export const NIGHT = TOPS.map(F => ({ ...F, back: vivid(F.back), side: vivid(F.side), fin: vivid(F.fin), dark: vivid(F.dark) }));
// Las manchas del lomo, de a dos números: dónde a lo largo y a qué costado.
const SPOTS = [0.3, 0.2, 0.45, -0.22, 0.6, 0.15, 0.74, -0.1], DOTS = [0.3, -0.3, 0.36, 0.28, 0.5, 0, 0.6, -0.36, 0.64, 0.32, 0.78, 0];
const onSpot = (l, u, v, a, b) => { for (let k = 0; k < l.length; k += 2) if (((u - l[k]) / a) ** 2 + ((v - l[k + 1]) / b) ** 2 < 1) return true; return false; };
// El pez. L: largo en píxeles del dibujo, sin la cola; U: píxeles por casilla.
// kid: alevín (casi transparente, con los ojos grandes). ball: inflado (0 a 1). bury: enterrado en la arena (0 a 1).
export function fishAbove(c, x, y, ms, { sp = 0, L, U, fast, pick, night, tint = 0.3, fps = 30, kid = false, ball = 0, bury = 0 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}|${L}|${night}|${kid}`)) return was.held;
  const s = spine(c, x, y, ms, U, L, 9, fast, { turn: fast ? 9 : 4.5, amp: 0.8, trail: 1.9, base: 0.3 }), F = (night ? NIGHT : TOPS)[sp] ?? TOPS[0], P = s.P, H0 = Math.max(1.3, L * F.w) * (kid ? 0.8 : 1), H = H0 + ball * L * 0.24, D = Math.ceil(L * 1.9 + 8 + ball * 6) | 1, mid = D / 2;
  s.pick = pick; s.t = ms / 1000; s.fps = fps; s.soft = 'deep';
  const list = fitNow(c) && !kid ? Math.round(Math.sin(ms / 130 + (c.ph ?? 0) * 9) * 3) * 0.3 : weakBy(c) > 0.6 && !kid && !F.flat ? Math.round(Math.sin(ms / 1300 + (c.ph ?? 0) * 9) * 2) * 0.22 : 0;   // grave, no se puede tener derecho: se ladea y se le ve el costado
  const flap = Math.sin(ms / 300 + (c.ph ?? 0) * 9) * (1 - s.e), fold = fast ? 1 : Math.round(s.e * 3) / 3, key = P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + `${Math.round(flap * 2)}|${fold}|${Math.round(s.flick * 6)}|${L}|${night ? 1 : 0}|${tint}|${sp}${kid ? 'k' : ''}${ball},${bury},${list}`;
  const img = bake(s, key, D, D, () => {
    origin(mid, mid);
    const A = (kid ? 0.9 : 1) * (1 - bury * 0.62), pale = h => (kid ? mixHex(h, '#fbf2d2', 0.62) : h);
    const back = wet(pale(F.back), tint, 0.94 * A), side = wet(pale(F.side), tint + 0.06, 0.76 * A), dark = wet(kid ? pale(F.back) : F.dark, tint, 0.94 * A), T = wet(pale(F.fin), tint + 0.1, 0.62 * A);   // el lomo es lo que está más cerca de la superficie; los costados, las aletas y la cola se pierden en el agua
    const W = u => ball > 0 ? H * Math.max(0.12, Math.sqrt(Math.max(0, 1 - ((u - 0.42) / 0.5) ** 2))) : F.flat ? H * Math.max(0.16, Math.sin(Math.PI * Math.min(1, 0.08 + u * 0.9)) ** 0.8) : H * (u < 0.3 ? 0.3 + 0.7 * Math.sin(u / 0.3 * Math.PI / 2) : Math.max(0.24, Math.cos((u - 0.3) / 0.7 * Math.PI / 2) ** 0.8));
    tail(P, Math.max(2.5, L * 0.27), H * 0.85, T, s.flick);
    if (F.flat) for (const sd of [-1, 1]) for (let u = 0.12; u < 0.92; u += 0.4 / L) { const [px, py, ax, ay] = at(P, u), w = W(u) + 0.6 + 0.5 * Math.sin(u * 40 + s.f); put(px - ay * sd * w, py + ax * sd * w, T[Math.round(u * L) & 1 ? 3 : 4]); }   // la aleta que le da toda la vuelta
    if (F.barbs && L >= 9) for (const sd of [-1, 1]) for (const [a, m] of [[0.5, 0.26], [1.15, 0.2]]) { const [px, py, ax, ay] = at(P, 0.02), b = a + flap * 0.12; for (let d = 0; d <= L * m; d += 0.5) put(px - ay * sd * H * 0.5 + (ax * Math.cos(b) - ay * sd * Math.sin(b)) * d, py + ax * sd * H * 0.5 + (ay * Math.cos(b) + ax * sd * Math.sin(b)) * d, dark[3]); }   // los bigotes
    if (!F.flat) for (const sd of [-1, 1]) {
      if (L >= 9) fin(P, 0.3, 0.42, W(0.32) * 0.8, sd, L * (0.19 - fold * 0.09) + flap * 0.8, L * (0.09 + fold * 0.13), T);   // las de los costados: abiertas y remando quieto, pegadas al cuerpo en el envión
      if (L >= 14) fin(P, 0.62, 0.7, W(0.64) * 0.8, sd, L * 0.07, L * 0.07, T);
    }
    hull(P, L, W, (u, v0) => {
      const v = v0 + list, V = Math.abs(v);
      if (ball > 0) return V > 0.5 && u > 0.12 ? (Math.floor(u * 9) % 2 ? side : wet('#f4efd4', tint, 0.9)) : (Math.floor(u * 7) + Math.floor(v * 3 + 9)) % 3 === 0 ? dark : back;
      if (kid) return V > 0.55 ? side : back;
      if (F.mark === 'sand') { const n = tuft(u * L * 0.5 + 3, v * H * 0.8 + 7); return V > 0.86 ? side : n > 0.42 ? side : n < -0.42 ? dark : back; }
      if (V > 0.6 && u > 0.1) return side;                                  // pocas marcas y grandes, fijas al cuerpo: las chiquitas titilan al moverse
      if (F.mark === 'bars' && u > 0.28 && u < 0.86 && Math.floor((u - 0.28) * 7) % 2 === 0 && V < 0.5) return dark;
      if (F.mark === 'tiger' && u > 0.24 && u < 0.88 && Math.floor((u - 0.24) * 9 + V * 0.5) % 2 === 0) return dark;
      if (F.mark === 'spots' && onSpot(SPOTS, u, v, 0.055, 0.36)) return dark;
      if (F.mark === 'scales' && u > 0.22 && u < 0.9 && (u < 0.32 ? V < 0.5 : Math.floor(u * 11) % 2 === 0 && V > 0.18)) return dark;
      if (F.mark === 'dots' && u > 0.2 && onSpot(DOTS, u, v, 0.045, 0.17)) return dark;
      if (F.mark === 'blot' && tuft(u * L * 0.32 + sp * 5, v * H * 0.45 + 2) > 0.34) return dark;
      return back;
    });
    if (ball > 0.5) for (let u = 0.12; u < 0.85; u += 0.12) for (const sd of [-1, 1]) { const [px, py, ax, ay] = at(P, u), w = W(u) + 1; put(px - ay * sd * w, py + ax * sd * w, side[4]); }   // los pinches
    if (F.ear && !kid) for (const sd of [-1, 1]) { const [px, py, ax, ay] = at(P, 0.27), w = W(0.27) * 0.9; put(px - ay * sd * w, py + ax * sd * w, wet(F.ear, tint, 0.9)[2]); }   // la mancha negra detrás de la cabeza
    if (L >= 12 && !F.flat && ball < 0.5) for (let u = 0.4; u < 0.62; u += 0.5 / L) { const [px, py] = at(P, u); put(px, py, dark[3]); }   // la aleta del lomo, de canto: una línea
    const e = at(P, 0.13), w = W(0.13) * 0.8, ink = wet('#141018', tint * 0.6)[3];   // los ojos, uno a cada lado
    if (F.flat && !kid) { const q = at(P, 0.2); for (const o of [-0.1, 0.3]) { const k = o * W(0.2) * 1.4, X = (o < 0 ? e : q)[0] - e[3] * k, Y = (o < 0 ? e : q)[1] + e[2] * k; put(X, Y, wet('#141018', 0.1)[3]); put(X - 1, Y, wet('#f0e2a0', 0.2)[4]); } }   // el lenguado tiene los dos del mismo lado
    else for (const sd of [-1, 1]) { put(e[0] - e[3] * sd * w, e[1] + e[2] * sd * w, ink); if (kid) put(e[0] - e[3] * sd * (w + 0.8), e[1] + e[2] * sd * (w + 0.8), ink); }
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, u => H * (u < 0.5 ? 0.9 : 0.55), mid, img), ax: mid, ay: mid, s });
}
// El renacuajo (world/tadpoles.js). g: cuánto creció, de 0 a 1. Recién salido lleva las branquias afuera; después es un cabezón con la cola larga y
// transparente en los bordes; le salen las patas de atrás, después las de adelante, y al final la cola se le va achicando. De negro pasa a pardo con pintas doradas
// y, ya casi rana, a verde. still: planea con la cola quieta. Devuelve además dónde queda la boca (head).
const TAD_C = [['#2c2620', '#4c4236'], ['#3b3022', '#665238'], ['#5e4b2a', '#8e7440'], ['#5f7434', '#97a452']], TAD_N = TAD_C.map(q => q.map(h => vivid(h)));
export function tadAbove(c, x, y, ms, { g = 0.3, U, fast, still, night, pick, tint = 0.3, fps = 30 }) {
  const S = g < 0.12 ? 0 : g < 0.55 ? 1 : g < 0.82 ? 2 : 3, was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}|${S}|${night}|${tint}`)) return was.held;
  const m = Math.min(1, g / 0.75), shrink = S === 3 ? 1 - (g - 0.82) / 0.18 : 1;   // shrink: lo que le queda de cola
  const B = Math.round((3.6 + 5.6 * m) * 2) / 2, H = 1.2 + 2 * m - (S === 3 ? 0.4 : 0), T = Math.round((S === 3 ? 2 + 7 * shrink : 4.4 + 6.4 * m) * 2) / 2, L = B + T, b = B / L, D = Math.ceil(L * 2 + 10) | 1, mid = D / 2;
  const s = spine(c, x, y, ms, U, L, 9, fast, { turn: fast ? 9 : 5, wave: still ? 0.12 : 1, amp: 1, trail: 2.2, base: 0.34, env: u => (u < b * 0.8 ? 0.03 : 0.25 + 0.75 * (u - b * 0.8) / (1 - b * 0.8)) }), P = s.P;
  s.pick = pick; s.t = ms / 1000; s.fps = fps; s.soft = 'deep';
  const kick = S < 2 ? 0 : fast ? Math.round(Math.sin(ms / 70) * 2) / 2 : Math.round(Math.sin(ms / 900 + (c.ph ?? 0) * 7)) * 0.3, W = u => (u < b ? H * Math.max(0.35, Math.sin(Math.PI * Math.min(1, 0.16 + (u / b) * 0.76)) ** 0.7) : Math.max(0.5, (0.5 + H * 0.42) * Math.sin(Math.PI * Math.min(0.97, 0.3 + 0.68 * (u - b) / (1 - b)))));
  const bad = c.tox || c.stain, img = bake(s, P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + `|${B}|${T}|${S}|${kick}|${night ? 1 : 0}${bad ? 'x' : ''}|${tint}`, D, D, () => {
    origin(mid, mid);
    const C = bad ? ['#5a2c48', '#84466a'] : (night ? TAD_N : TAD_C)[S], back = wet(C[0], tint, 0.92), side = wet(C[1], tint + 0.06, 0.74), web = wet(C[1], tint + 0.14, 0.4), dot = wet(S === 3 ? '#c4c46a' : '#c89c4c', tint + 0.04, 0.84), ink = wet('#120e0c', tint * 0.6)[2];   // el agua lo tapa como a los peces
    // una pata: del costado sale hacia afuera (a), dobla la rodilla y termina en el pie
    const leg = (u, sd, a, l1, l2, foot) => { let [X, Y, ax, ay] = at(P, u); const w = W(u) * 0.75; X -= ay * sd * w; Y += ax * sd * w; const go = (an, l) => { const dx = ax * Math.cos(an) - ay * sd * Math.sin(an), dy = ay * Math.cos(an) + ax * sd * Math.sin(an); for (let d = 0; d < l; d += 0.5) { X += dx * 0.5; Y += dy * 0.5; put(X, Y, side[3]); } }; go(a, l1); go(a + (a > 1.6 ? 1.1 : -0.7), l2); if (foot) { put(X - ay * sd, Y + ax * sd, side[4]); put(X + ax * 0.9, Y + ay * 0.9, side[4]); } };
    if (S >= 2) for (const sd of [-1, 1]) leg(b * 0.88, sd, 1.75 + kick * 0.5, S === 3 ? 3 : 1 + 2 * (g - 0.55) / 0.27, S === 3 ? 3 : 1.6, S === 3 || g > 0.68);
    if (S === 3) for (const sd of [-1, 1]) leg(b * 0.36, sd, 1.2 - kick * 0.3, 1.8, 1.2, true);
    if (S === 0) for (const sd of [-1, 1]) { const q = at(P, b * 0.72), k = Math.sin(ms / 300 + sd) * 0.3; for (const [d, o] of [[0, 1.6], [-0.9, 2.2], [0.5, 2.5]]) put(q[0] + q[2] * (d + k) - q[3] * sd * (H * 0.7 + o - 0.8), q[1] + q[3] * (d + k) + q[2] * sd * (H * 0.7 + o - 0.8), wet('#b06a52', tint + 0.04, 0.7)[3]); }   // las branquias
    hull(P, L, W, (u, v) => { const V = Math.abs(v); if (u > b) return V > (S === 3 ? 0.6 : 0.42) ? web : side; if (S === 3 && V > 0.42 && V < 0.68) return dot; if (S === 2 && V < 0.85 && tuft(u * L * 0.9 + 3, v * H + 5) > 0.36) return dot; return V > 0.62 ? side : back; });
    const e = at(P, b * (S === 3 ? 0.2 : 0.26)), w = H * (S === 3 ? 0.8 : S ? 0.6 : 0.55);
    for (const sd of [-1, 1]) { const X = e[0] - e[3] * sd * w, Y = e[1] + e[2] * sd * w; if (S) put(X - e[3] * sd * 0.8, Y + e[2] * sd * 0.8, dot[4]); put(X, Y, ink); }
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, W, mid, img), ax: mid, ay: mid, s, head: at(P, 0) });
}
const mixHex = (a, b, k) => { const A = parseInt(a.slice(1), 16), B = parseInt(b.slice(1), 16), f = q => Math.round(((A >> q) & 255) * (1 - k) + ((B >> q) & 255) * k); return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1); };

const SHARK = { back: '#56728a', side: '#86a2b4', fin: '#4e6980', dark: '#2c3e50' }, SHARK_UP = { back: '#e4ebee', side: '#9fb6c4', fin: '#c3d0d8', dark: '#6d8191' }, SL = 45, SD = 67;
const SW = u => u < 0.3 ? 1.5 + 5.3 * Math.sin(u / 0.3 * Math.PI / 2) ** 0.9 : Math.max(1, 6.8 * Math.cos((u - 0.3) / 0.7 * Math.PI / 2) ** 0.85);
// El tiburón: hocico en punta redondeada, pectorales anchas como alas, la aleta del lomo de canto y la cola en medialuna.
// c.belly: una orca lo dio vuelta (world/arena-free.js) y queda quieto, con la panza blanca para arriba.
export function sharkAbove(c, x, y, ms, { U, pick, fps = 30 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}${c.belly ? 'b' : ''}${!!act()}`)) return was.held;
  const C = c.belly ? SHARK_UP : SHARK, fast = c.s === 'hunt' || !!c._fish, s = spine(c, x, y, ms, U, SL, 12, fast, { turn: fast ? 4 : 1.6, wave: 0.85, trail: 1.5, base: 0.22 }), P = s.P, G = swimPose(s, P, 'shark', U), mid = SD / 2;
  s.soft = 'deep'; s.pick = pick; s.t = ms / 1000; s.fps = fps;
  const img = bake(s, P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + fast + G.g + (c.belly ? 'b' : ''), SD, SD, () => {
    origin(mid, mid);
    const back = wet(C.back, c.belly ? 0.2 : 0.42, 0.84), side = wet(C.side, 0.46, 0.6), T = wet(C.fin, 0.46, 0.5), dark = wet(C.dark, 0.4, 0.84);
    tail(P, 7, 5.5, T);
    for (const sd of [-1, 1]) { fin(P, 0.3, 0.45, SW(0.34) * 0.8, sd, fast ? 8 : 9.5, fast ? 12 : 10, T); fin(P, 0.68, 0.75, SW(0.7) * 0.8, sd, 3.5, 3, T); }
    maw(P, SL, SW, G.g, side);
    hull(P, SL, SW, (u, v) => Math.abs(v) + tuft(u * 14, v * 3 + 5) * 0.16 > 0.66 && u > 0.05 ? side : back, G.g);
    for (const sd of [-1, 1]) for (let g = 0; g < 4; g++) { const [gx, gy, ax, ay] = at(P, 0.23 + g * 0.028), w = SW(0.25); for (let k = 0.6; k <= 0.85; k += 0.12) put(gx - ay * sd * w * k, gy + ax * sd * w * k, dark[g & 1 ? 3 : 4]); }   // las branquias
    if (!c.belly) for (const [u0, u1, h] of [[0.4, 0.55, 1.2], [0.76, 0.81, 0.5]]) for (let u = u0; u <= u1; u += 0.008) { const [px, py, ax, ay] = at(P, u), w = h * (1 - Math.abs((u - u0) / (u1 - u0) - 0.35) * 1.3); for (let k = -w; k <= w; k += 0.5) put(px - ay * k, py + ax * k, k * ax < 0 ? back[4] : dark[3]); }   // las del lomo, de canto: un lado con luz y el otro en sombra
    const e = at(P, snoutAt(0.12, G.g)), w = SW(0.12) * 0.86;
    for (const sd of [-1, 1]) { put(e[0] - e[3] * sd * w, e[1] + e[2] * sd * w, wet('#0e1218', 0.3)[3]); }
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, SW, mid, img), ax: mid - G.dx, ay: mid - G.dy, s, fin: at(P, 0.47), tail: at(P, 1) });
}

// La foca: un huso que se dobla mucho, empuja con las aletas de atrás de lado a lado y lleva las de adelante pegadas. El arpa oscura, en el lomo.
const SEAL = { back: '#8d969e', side: '#b0b8bd', fin: '#5f666f', dark: '#464b53', head: '#4c5058' }, SEAL_K = { back: '#97a0a7', side: '#b9c0c4', fin: '#737b84', dark: '#6d757e', head: '#98a1a8' }, EL = 40, ED = 65;
const EW = u => (u < 0.1 ? 1.4 + 2.7 * Math.sin(u / 0.1 * Math.PI / 2) ** 0.7 : u < 0.2 ? 4.1 : u < 0.42 ? 4.1 + 2.5 * Math.sin((u - 0.2) / 0.22 * Math.PI / 2) : Math.max(1.5, 6.6 * Math.cos((u - 0.42) / 0.58 * Math.PI / 2) ** 0.9));
export function sealAbove(c, x, y, ms, { U, pick, fps = 30 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}${!!act()}`)) return was.held;
  const fast = !!c.fish || c.s === 'flee', s = spine(c, x, y, ms, U, EL, 12, fast, { turn: fast ? 6 : 2.4, wave: 0.8, trail: 2.2, base: 0.24 }), P = s.P, G = swimPose(s, P, 'seal', U), mid = ED / 2, C = c.young ? SEAL_K : SEAL;
  s.soft = 'deep'; s.pick = pick; s.t = ms / 1000; s.fps = fps;
  const img = bake(s, P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + fast + G.g + (c.young ? 1 : 0), ED, ED, () => {
    origin(mid, mid);
    const back = wet(C.back, 0.3, 0.92), side = wet(C.side, 0.36, 0.72), T = wet(C.fin, 0.38, 0.7), dark = wet(C.dark, 0.28, 0.92), head = wet(C.head, 0.24, 0.94);
    tail(P, 6, 2.6, T, s.flick);
    for (const sd of [-1, 1]) fin(P, 0.32, 0.42, EW(0.36) * 0.85, sd, fast ? 1.6 : 3.4, fast ? 7 : 5, T);
    maw(P, EL, EW, G.g, head);
    hull(P, EL, EW, (u, v) => { const V = Math.abs(v); if (u < 0.17) return head; if (V > 0.72) return side; const m = (u - 0.52) / 0.27; return !c.young && Math.abs(m) < 1 && Math.abs(V - (0.55 - 0.45 * m * m * (m < 0 ? 1.1 : 0.4))) < 0.2 ? dark : back; }, G.g);
    const n = at(P, snoutAt(0.015, G.g)), e = at(P, snoutAt(0.075, G.g)), ink = wet('#101216', 0.15)[3]; put(n[0], n[1], ink); for (const sd of [-1, 1]) put(e[0] - e[3] * sd * 2.9, e[1] + e[2] * sd * 2.9, ink);
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, EW, mid, img), ax: mid - G.dx, ay: mid - G.dy, s, head: moved(at(P, 0.06), G) });
}
// La foca leopardo: mucho más larga que la foca y más flaca, con la cabeza ancha de reptil, el cuello marcado y las aletas de adelante largas, con las que rema.
const LEO = { back: '#5d6b78', side: '#97a4ae', fin: '#4b5863', dark: '#36414c', head: '#566471' }, LL = 56, LD = 91;
const LW = u => (u < 0.12 ? 1.9 + 2.9 * Math.sin(u / 0.12 * Math.PI / 2) ** 0.7 : u < 0.2 ? 4.8 - (u - 0.12) * 11 : u < 0.42 ? 3.9 + 2.9 * Math.sin((u - 0.2) / 0.22 * Math.PI / 2) : Math.max(1.5, 6.8 * Math.cos((u - 0.42) / 0.58 * Math.PI / 2) ** 0.85));
const LEO_DOTS = [0.24, 0.2, 0.29, -0.4, 0.33, 0.45, 0.38, -0.1, 0.43, 0.3, 0.46, -0.5, 0.52, 0.05, 0.55, 0.5, 0.6, -0.3, 0.66, 0.25, 0.7, -0.45, 0.77, 0, 0.84, 0.3];
export function leopardAbove(c, x, y, ms, { U, pick, fps = 30 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}${c.s === 'lurk'}${!!act()}`)) return was.held;
  const fast = !!c.fish || c.s === 'flee' || c.s === 'hunt', still = c.s === 'lurk', s = spine(c, x, y, ms, U, LL, 13, fast, { turn: fast ? 5 : 2, wave: still ? 0.2 : 0.75, trail: 2.2, base: still ? 0.05 : 0.2 }), P = s.P, G = swimPose(s, P, 'leopard', U), mid = LD / 2, C = LEO, now = ms / 1000;
  s.beat = (s.beat ?? (c.ph ?? 0)) + (fast ? 7 : still ? 0.8 : 2.6) * Math.min(0.1, now - (s.bt2 ?? now)); s.bt2 = now; const f = Math.round(Math.sin(s.beat) * 3) / 3;
  s.soft = 'deep'; s.pick = pick; s.t = now; s.fps = fps;
  const img = bake(s, P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + fast + G.g + f + still, LD, LD, () => {
    origin(mid, mid);
    const k = still ? 0.16 : 0, back = wet(C.back, 0.28 + k, 0.92), side = wet(C.side, 0.34 + k, 0.76), T = wet(C.fin, 0.34 + k, 0.8), dark = wet(C.dark, 0.26 + k, 0.92), head = wet(C.head, 0.22, 0.95);
    tail(P, 7, 3, T, s.flick);
    for (const sd of [-1, 1]) fin(P, 0.3, 0.4, LW(0.34) * 0.85, sd, (fast ? 4 : 7) + f * 1.2, (fast ? 8 : 4) - f * 2, T);
    maw(P, LL, LW, G.g, head);
    hull(P, LL, LW, (u, v) => { const V = Math.abs(v); if (u < 0.15) return V > 0.8 ? side : head; if (V > 0.76) return side; return onSpot(LEO_DOTS, u, v, 0.014, 0.13) ? dark : back; }, G.g);
    const n = at(P, snoutAt(0.012, G.g)), e = at(P, snoutAt(0.08, G.g)), ink = wet('#101216', 0.1)[3]; for (const sd of [-1, 1]) { put(n[0] - n[3] * sd * 0.7, n[1] + n[2] * sd * 0.7, ink); put(e[0] - e[3] * sd * 3.3, e[1] + e[2] * sd * 3.3, ink); }
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, LW, mid, img), ax: mid - G.dx, ay: mid - G.dy, s, head: moved(at(P, 0.06), G) });
}
// La nutria: larga y finita, con la cabeza chata y ancha, las patas con membranas y una cola gruesa que se afina y la empuja. Mojada se ve
// casi negra. o.under: va por abajo, estirada y con las patas pegadas; si no, asoma la cabeza y el lomo, y rema con las patas.
const shadeHex = (h, k) => { const n = parseInt(h.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.min(255, Math.round(v * k)).toString(16).padStart(2, '0')).join(''); };
const NUT_L = 33, NUT_D = 67, NUT_W = u => (u < 0.07 ? 1.5 + 1.5 * Math.sin(u / 0.07 * Math.PI / 2) : u < 0.17 ? 3 : u < 0.24 ? 2.5 + (u - 0.17) * 8 : u < 0.56 ? 3.1 + 0.7 * Math.sin((u - 0.24) / 0.32 * Math.PI) : Math.max(0.6, 3.1 * (1 - (u - 0.56) / 0.44) ** 0.75));
export function otterAbove(c, x, y, ms, { U, pick, fps = 30, color = '#6b4a34', under = false, fast = false, fish = null, ill = c.vt?.ill, face = null, fat = 1 }) {   // face: el color de la cabeza, si no es el del cuerpo; fat: qué tan ancha es
  const wide = u => NUT_W(u) * fat;
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}|${color}|${under}|${!!fish}`)) return was.held;
  const s = spine(c, x, y, ms, U, NUT_L, 12, fast, { turn: fast ? 7 : 3, wave: under ? 1 : 0.5, trail: 2, base: 0.18 }), P = s.P, mid = NUT_D / 2, now = ms / 1000;
  s.beat = (s.beat ?? 0) + (under ? 5 : 8) * Math.min(3, 0.5 + s.v) * Math.min(0.1, now - (s.bt2 ?? now)); s.bt2 = s.t = now; s.soft = 'deep'; s.pick = pick; s.fps = fps;
  const f = under ? 0 : Math.round(Math.sin(s.beat) * 3) / 3, k = under ? 0.34 : 0.1;
  const img = bake(s, P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + f + color + under + (fish?.fin ?? ''), NUT_D, NUT_D, () => {
    origin(mid, mid);
    const back = wet(shadeHex(color, 0.74), k, 0.95), side = wet(shadeHex(color, 0.98), k + 0.08, 0.85), T = wet(shadeHex(color, 0.6), 0.32, 0.8), low = wet(shadeHex(color, 0.7), 0.36, 0.85), head = wet(face ?? shadeHex(color, 0.86), under ? 0.28 : 0.04, 0.97), ink = wet('#101010', 0.1)[3];
    for (const sd of [-1, 1]) { fin(P, 0.22, 0.28, 2.4, sd, under ? 1 : 2.4 + f * sd, under ? 3 : 1.4 - f * sd * 2, T); fin(P, 0.52, 0.59, 2.2, sd, under ? 2 : 2.4 - f * sd, under ? 4 : 3 + f * sd * 2, T); }
    hull(P, NUT_L, wide, (u, v) => (u < 0.18 ? head : u > 0.6 ? low : Math.abs(v) > 0.7 ? side : back));
    for (const sd of [-1, 1]) { const r = at(P, 0.15), e = at(P, 0.075); put(r[0] - r[3] * sd * 3, r[1] + r[2] * sd * 3, T[2]); put(e[0] - e[3] * sd * 1.7, e[1] + e[2] * sd * 1.7, ink); }
    const n = at(P, 0); put(n[0], n[1], ink);
    if (fish) { const F = wet(fish.side, 0.05, 1), B = wet(fish.back, 0.05, 1), t = wet(fish.fin, 0.05, 1); for (let d = -4.5; d <= 4.5; d += 0.5) { const w = Math.max(0.3, 1.5 * Math.cos(d / 5 * Math.PI / 2)); for (let q = -w; q <= w; q += 0.5) put(n[0] + n[2] * (1.4 + q) - n[3] * d, n[1] + n[3] * (1.4 + q) + n[2] * d, (q > 0 ? F : B)[3]); } for (const q of [-1.3, 0, 1.3]) put(n[0] + n[2] * (1.4 + q) - n[3] * 5.6, n[1] + n[3] * (1.4 + q) + n[2] * 5.6, t[3]); }   // el pez, atravesado en la boca
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, wide, mid, img, ill), ax: mid, ay: mid, s, head: at(P, 0.05) });
}
// El pingüino: vuela bajo el agua, batiendo las dos aletas a la vez. El cuerpo es duro; la cola corta y las patas hacen de timón.
const PENG = { back: '#2f3742', side: '#566270', fin: '#353e4a', beak: '#f07a2c', white: '#f4f3ee', foot: '#f08a34' }, GL2 = 19, GD = 39;
const GW = u => (u < 0.16 ? 1.2 + 1.5 * Math.sin(u / 0.16 * Math.PI / 2) : u < 0.42 ? 2.7 + 1.3 * Math.sin((u - 0.16) / 0.26 * Math.PI / 2) : Math.max(1, 4 * Math.cos((u - 0.42) / 0.58 * Math.PI / 2) ** 0.8));
export function penguinAbove(c, x, y, ms, { U, pick, fps = 30 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}`)) return was.held;
  const fast = !!c.fish || c.s === 'flee', s = spine(c, x, y, ms, U, GL2, 6, fast, { turn: fast ? 7 : 3, wave: 0.12, trail: 0.9, base: 0.1 }), P = s.P, mid = GD / 2, now = ms / 1000;
  s.beat = (s.beat ?? (c.ph ?? 0)) + (fast ? 11 : 5.5) * Math.min(0.1, now - (s.bt2 ?? now)); s.bt2 = now;
  s.soft = 'deep'; s.pick = pick; s.t = now; s.fps = fps;
  const f = Math.round(Math.sin(s.beat) * 4) / 4, up = !c.fish && !c.under;   // up: con el lomo y la cabeza afuera del agua; si no, sumergido
  const img = bake(s, P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + f + up, GD, GD, () => {
    origin(mid, mid);
    const back = wet(PENG.back, up ? 0 : 0.2, 0.98), side = up ? wet('#dfe8ee', 0.06, 0.95) : wet('#8d9bab', 0.22, 0.9), T = wet(PENG.fin, up ? 0.12 : 0.24, 0.92), beak = wet(PENG.beak, up ? 0 : 0.14, 1), foot = wet(PENG.foot, 0.3, 0.8), white = wet(PENG.white, up ? 0 : 0.12, 1);
    tail(P, 3, 1.4, T);
    const h = at(P, 1); for (const sd of [-1, 1]) { put(h[0] - h[3] * sd * 1.6, h[1] + h[2] * sd * 1.6, foot[3]); put(h[0] - h[3] * sd * 1.8 - h[2], h[1] + h[2] * sd * 1.8 - h[3], foot[3]); }
    for (const sd of [-1, 1]) fin(P, 0.34, 0.46, GW(0.38) * 0.8, sd, 7 - Math.abs(f) * 2, 2.6 + f * 2.4, T);
    hull(P, GL2, GW, (u, v) => (Math.abs(v) > 0.74 && u > 0.2 ? side : back));
    const n = at(P, 0); for (const d of [0.6, 1.4, 2.2]) put(n[0] + n[2] * d, n[1] + n[3] * d, beak[3]);
    const e = at(P, 0.15); for (const k of [-1.8, -0.9, 0, 0.9, 1.8]) put(e[0] - e[3] * k, e[1] + e[2] * k, white[3]);   // la vincha blanca, de ojo a ojo
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, GW, mid, img), ax: mid, ay: mid, s, head: at(P, 0.05) });
}

// La tortuga marina: el caparazón en forma de corazón con sus placas, la cabeza, las aletas de adelante, largas, que baten las dos
// juntas como alas, y las de atrás, cortas, que hacen de timón. Es dura: gira entera, no se dobla. Dormida deja de batir.
const SEA_N = Object.fromEntries(Object.entries(SEA_COL).map(([n, h]) => [n, n === 'ink' ? h : vivid(h, 1.25, -6)]));
const SHELL_L = 13, SHELL_W = 10.4, TD = 59;
const VERT = [[-8.6, 1.6], [-4.4, 2.6], [0.4, 3.1], [5.2, 3], [9.4, 2]];   // las placas del lomo: dónde va el medio de cada una y su media altura
export function turtleAbove(c, x, y, ms, { U, pick, doze = false, night = false, fps = 30, hurt = null }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}|${night}`)) return was.held;
  const s = spine(c, x, y, ms, U, 20, 3, false, { turn: 1.6, wave: 0 }), mid = TD / 2, C = night ? SEA_N : SEA_COL;
  s.pick = pick; s.fps = fps; s.soft = true;
  const now = ms / 1000, v = Math.hypot(s.vx, s.vy);
  s.beat = (s.beat ?? (c.ph ?? 0)) + (hurt?.u < 9 ? 8 : doze ? 0.25 : 1.1 + Math.min(3, v * 3)) * Math.min(0.1, now - (s.bt2 ?? now)); s.bt2 = s.t = now;
  const a = Math.round(s.a * 20) / 20, st = Math.round(Math.sin(s.beat * 2) * 4) / 4, go = Math.round(Math.cos(s.beat * 2) * 2) / 2, ca = Math.cos(a), sa = Math.sin(a);
  const img = bake(s, `${a}|${doze ? 'd' : `${st},${go}`}|${night ? 1 : 0}`, TD, TD, () => {
    origin(mid, mid);
    const P = (f, g) => [f * ca - g * sa, f * sa + g * ca], B = tones(C.base), K = tones(C.back), Q = tones(C.scale), E = tones(C.pale);
    // una aleta: de (f, g) sale en la dirección an (0 adelante, π/2 al costado) y se va curvando hacia atrás
    const blade = (f, g, sd, an, len, w, bend) => {
      const dt = 0.4; let q = an;
      for (let d = 0; d <= len; d += dt) {
        const e = d / len, h = w * (e < 0.35 ? 0.72 + e * 0.8 : Math.sqrt(1 - ((e - 0.35) / 0.65) ** 2) * 0.94 + 0.06); q += bend * dt / len;
        const dx = Math.cos(q), dy = Math.sin(q); f += dx * dt; g += dy * dt;
        for (let k = -h; k <= h; k += 0.4) {                             // k > 0: el borde de atrás
          const [X, Y] = P(f - dy * k, (g + dx * k) * sd), edge = h - Math.abs(k) < 0.8 || e > 0.94, spot = !edge && Math.floor(d / 2.6) % 2 === 0 && (d % 2.6) > 0.7;
          put(X, Y, edge ? E[k < 0 ? 3 : 2] : spot ? Q[4] : k < 0 ? B[4] : B[3]);
        }
      }
    };
    for (const sd of [-1, 1]) {
      blade(-9.5, 5, sd, 2.35 + st * 0.12, 7.5, 2.1, 0.5);
      blade(8, 6.4, sd, doze ? 1.95 : 1.3 + st * 0.55, doze ? 13 : 14.5 - Math.abs(go) * 1.6, 2.9, doze ? 0.7 : 0.75 + go * 0.25);
    }
    // cuello y cabeza, con sus placas; después el caparazón, píxel por píxel
    for (let Y = -TD >> 1; Y <= TD / 2; Y++) for (let X = -TD >> 1; X <= TD / 2; X++) {
      const px = X + 0.5, py = Y + 0.5, f = px * ca + py * sa, g = -px * sa + py * ca, G = Math.abs(g);
      if (f > 9 && f < 14 && G < 3) put(X, Y, K[3]);
      const hf = (f - 16) / 4.4, hg = g / (3.4 - Math.max(0, f - 16) * 0.24), hd = hf * hf + hg * hg;
      if (hd <= 1) {
        const lit = 3.4 - (py - 16 * sa) * 0.28, eye = Math.abs(f - 17.4) < 0.8 && Math.abs(G - 2.2) < 0.75, plate = hd < 0.55 && (Math.abs(f - 15.4) > 0.6 || G < 0.6) && G > 0.45;
        put(X, Y, eye ? tones(C.ink)[3] : f > 19 ? tones(C.beak)[3] : (plate ? Q : hd < 0.75 ? E : B)[clamp(Math.round(lit + (plate ? 1 : 0)), 1, 5)]);
      }
    }
    const S1 = tones(C.shell), S2 = tones(C.plate), J = tones(C.seam), M = tones(C.edge), N = tones(C.edgeD);
    for (let Y = -18; Y <= 18; Y++) for (let X = -18; X <= 18; X++) {
      const px = X + 0.5, py = Y + 0.5, f = px * ca + py * sa, g = -px * sa + py * ca, G = Math.abs(g), u = f / SHELL_L;
      if (Math.abs(u) > 1) continue;
      const w = SHELL_W * (u > 0.15 ? Math.sqrt(1 - ((u - 0.15) / 0.85) ** 2.4) : Math.max(0.05, 1 - ((0.15 - u) / 1.15) ** 2.1)), r = G / w;   // ancho en los hombros, en punta hacia la cola
      if (r > 1) continue;
      const out = Math.min((1 - r) * w, (1 - Math.abs(u)) * SHELL_L), lit = 3.5 - py / SHELL_W * 1.25 - r * r * 0.7;
      let T = S2, up = 0.2;
      if (out < 1.9) { const n = Math.floor((Math.atan2(g, f) / Math.PI + 1) * 11.5); T = n & 1 ? M : N; up = n & 1 ? 0.2 : 0.7; }
      else {
        let best = 9, k = 0; VERT.forEach(([m, h], i) => { const d = Math.abs(f - m) / h; if (d < best) { best = d; k = i; } });
        const half = VERT[k][1] * 1.05 * (1.25 - 0.45 * best * best);      // las del lomo, en hexágono
        const inV = G < half, ang = (f + G * 0.28 + 9.6) / 4.9, fr = ang - Math.floor(ang);
        const e = inV ? Math.min(half - G, (VERT[k][1] + 0.1) * Math.max(0, 1 - best) + 0.25) : Math.min(G - half, fr * 4.9, (1 - fr) * 4.9 + 0.6, out - 1.4);
        if (e < 0.75) { T = J; up = 0.6; } else if (e < 1.5) { T = S1; up = 0.3; } else up = inV ? 0.35 : 0;
      }
      put(X, Y, T[clamp(Math.round(lit + up), 0, 5)]);
    }
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, [[12 * ca, 12 * sa], [-12 * ca, -12 * sa]], u => SHELL_W * (u < 0.6 ? 0.8 : 0.5), mid, img), ax: mid, ay: mid, head: [16 * ca, 16 * sa], a });
}

// La ballena: enorme y ancha, la cabeza un tercio del cuerpo, con las callosidades blancas y los dos orificios para soplar;
// las aletas del pecho como paletas y la cola acostada, que se ve entera. Como la mueve de arriba abajo, desde acá no colea
// de costado: la cola se acorta y se alarga. Al girar, el cuerpo se curva.
// open: boca abierta (0 … 1), se ven las barbas a los dos lados; belly: panza arriba; tint: cuánto la tapa el agua (0 … 1);
// surf: cuánto asoma el lomo, seco (0 … 1); lo demás sigue hundido, como en el cocodrilo; still: no se mueve (muerta, a la deriva).
const WHALE = { back: '#4a5966', side: '#66788a', fin: '#3e4c59', dark: '#29343f', cal: '#d9d3bf', baleen: '#b09a74', mouth: '#5a3a3e', belly: '#8c99a3', white: '#dedacb' }, WL = 96, WD = 149, SEA = [32, 92, 128];
const WET = new Map();
// k: cuánto lo tiñe el agua; a: cuánto se ve (menos de 1, se transparenta el agua de verdad que tiene al lado, con sus olas).
// (Se arma el nombre con textos: en lo que se pide punto por punto, guardarlo con once().)
const once = f => { const m = {}; return n => (m[n] ??= f(n)); };
export function wet(h, k, a = 1) {                                         // un color visto a través del agua
  if (a < 1) { const id = `${h}${k}|${a}`; let v = WET.get(id); if (!v) WET.set(id, v = wet(h, k).map(q => ((q & 0xffffff) | (Math.round(a * 255) << 24)) >>> 0)); return v; }
  const id = h + k; let v = WET.get(id);
  if (!v) { const n = parseInt(h.slice(1), 16); WET.set(id, v = tones('#' + [n >> 16, (n >> 8) & 255, n & 255].map((x, i) => Math.round(x + (SEA[i] - x) * k).toString(16).padStart(2, '0')).join(''))); }
  return v;
}
const WW = (u, open) => (u < 0.2 ? 2 + 14 * Math.sin(u / 0.2 * Math.PI / 2) ** 0.62 : u < 0.42 ? 16 : Math.max(2.2, 16 * Math.cos((u - 0.42) / 0.58 * Math.PI / 2) ** 0.9)) * (1 + (u < 0.3 ? open * 0.16 : 0));
export function whaleAbove(c, x, y, ms, { U, pick, open = 0, belly = false, tint = 0, surf = 0, still = false, seed = 1 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, 20, `${pick}|${belly}|${still}${!!act()}`)) return was.held;
  const s = spine(c, x, y, ms, U, WL, 12, false, { turn: 1, wave: still ? 0 : 0.25, trail: 1.1 }), P = s.P, G = still ? { dx: 0, dy: 0 } : swimPose(s, P, 'whale', U), mid = WD / 2;
  s.pick = pick; s.t = ms / 1000; s.fps = 20; s.soft = 'deep';
  s.beat = (s.beat ?? 0) + (still ? 0 : (0.6 + Math.min(2.4, Math.hypot(s.vx, s.vy) * 3)) * Math.min(0.1, s.t - (s.bt2 ?? s.t))); s.bt2 = s.t;
  const beat = Math.round(Math.sin(s.beat * 2) * 5) / 5, op = Math.round(open * 4) / 4, k = Math.round(tint * 8) / 8, out = Math.round(surf * 5) / 5;
  const key = `${P.map(p => `${Math.round(p[0])},${Math.round(p[1])}`).join()}|${beat}|${op}|${k}|${belly ? 1 : 0}${out}`;
  const img = bake(s, key, WD, WD, () => {
    origin(mid, mid);
    const T = once(n => wet(WHALE[n], k, 0.92)), low = once(n => wet(WHALE[n], Math.min(0.85, k + 0.06), 0.68)), bare = once(n => tones(WHALE[n])), F = wet(WHALE.fin, Math.min(0.85, k + 0.08), 0.52);   // el lomo, los costados y lo más hundido: aletas y cola
    const dry = u => u < 0.64 ? out * 0.62 * Math.sin((u + 0.04) / 0.68 * Math.PI) ** 0.5 : 0;   // hasta dónde llega lo que asoma: de la cabeza al medio del lomo
    const top = (n, u, v) => out && Math.abs(v) < dry(u) ? bare(n) : T(n);
    flukes(P, 15 + beat * 3.5, 18, F);
    for (const sd of [-1, 1]) paddle(P, 0.31, WW(0.31, 0) * 0.85, sd, 19, 0.75 + beat * 0.08, F);
    hull(P, WL, u => WW(u, op), (u, v) => {
      const V = Math.abs(v), n = tuft(u * 26, v * 5 + 5);
      if (belly) return tuft(u * 11 + seed % 50, v * 2.4) > 0.05 && V < 0.8 ? top('white', u, v) : V > 0.7 ? low('belly') : top('belly', u, v);
      if (op > 0 && u < 0.27 && V > 0.42) return V > 0.86 ? low('side') : V < 0.72 ? T(Math.floor(u * WL) % 2 ? 'baleen' : 'dark') : T('mouth');   // la boca abierta: las barbas a los costados
      if (V + n * 0.12 > 0.74) return low('side');
      return top(V < 0.55 + n * 0.1 && n > 0.42 ? 'side' : 'back', u, v + n * 0.05);
    });
    if (!belly) {
      const spot = (u, v, w, h) => { const [px, py, ax, ay] = at(P, u), W = WW(u, 0), r = tuft(u * 90, v * 9 + seed % 31); for (let i = -w; i <= w; i += 0.5) for (let j = -h; j <= h; j += 0.5) if ((i / w) ** 2 + (j / h) ** 2 < 0.85 + r * 0.3) put(px + ax * i - ay * (v * W + j), py + ay * i + ax * (v * W + j), top('cal', u, v)[i * ay + j * ax > h * 0.3 ? 2 : j < 0 ? 4 : 3]); };
      spot(0.03, 0, 2.6, 2.4); spot(0.085, 0.05, 1.5, 1.2);                // las callosidades: la de la punta, las del medio y las de arriba de los ojos
      for (const sd of [-1, 1]) { spot(0.2, sd * 0.68, 1.7, 1); spot(0.12 + (seed % 5) * 0.006, sd * 0.5, 1.1, 0.8); if ((seed >> 2) % 3) spot(0.07, sd * 0.62, 1, 0.8); }
      for (const sd of [-1, 1]) { const [bx, by, ax, ay] = at(P, 0.225); for (let q = 0; q < 4; q += 0.5) put(bx - ax * q - ay * sd * (1 + q * 0.5), by - ay * q + ax * sd * (1 + q * 0.5), top('dark', 0.225, 0)[1]); }   // los dos orificios, en V
      for (let u = 0.52; u < 0.92; u += 0.004) { const [px, py] = at(P, u); if (tuft(u * 60, 3) > -0.1) put(px, py, T('side')[4]); }   // el espinazo, donde el cuerpo se afina
    }
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, u => WW(u, 0), mid, img), ax: mid - G.dx, ay: mid - G.dy, blow: moved(at(P, 0.225), G), tail: moved(at(P, 1), G), P });
}
// La orca: negra, con las manchas blancas de los ojos y la montura gris detrás de la aleta. La aleta del lomo sale para arriba cuando asoma: en el
// macho grande es altísima y derecha; en la hembra, baja y echada para atrás. La cola va acostada, como la de la ballena.
// bull: macho grande; surf: cuánto asoma (0 … 1).
const ORCA = { back: '#232a33', side: '#38424e', fin: '#1d242c', white: '#f1f3ee', gray: '#98a4ae' }, OL = 60, OD = 111;
const OW = u => (u < 0.24 ? 2 + 5.6 * Math.sin(u / 0.24 * Math.PI / 2) ** 0.75 : u < 0.46 ? 7.6 : Math.max(1.4, 7.6 * Math.cos((u - 0.46) / 0.54 * Math.PI / 2) ** 0.85));
export function orcaAbove(c, x, y, ms, { U, pick, tint = 0.3, surf = 0, bull = false, fps = 30 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}|${bull}${!!act()}`)) return was.held;
  const fast = c.s === 'hunt' || (c.sv ?? 0) > 0.05, s = spine(c, x, y, ms, U, OL, 12, false, { turn: fast ? 3.4 : 1.5, wave: 0.2, trail: 1.4 }), P = s.P, G = swimPose(s, P, 'orca', U), mid = OD / 2;
  s.pick = pick; s.t = ms / 1000; s.fps = fps; s.soft = 'deep';
  s.beat = (s.beat ?? (c.ph ?? 0)) + (0.9 + Math.min(5, Math.hypot(s.vx, s.vy) * 1.6)) * Math.min(0.1, s.t - (s.bt2 ?? s.t)); s.bt2 = s.t;
  const beat = Math.round(Math.sin(s.beat * 2) * 4) / 4, k = Math.round(tint * 8) / 8, out = Math.round(surf * 5) / 5;
  const img = bake(s, `${P.map(p => `${Math.round(p[0] * 1.5)},${Math.round(p[1] * 1.5)}`).join()}|${beat}|${k}|${out}|${bull ? 1 : 0}${G.g}`, OD, OD, () => {
    origin(mid, mid);
    const T = once(n => wet(ORCA[n], k * (n === 'white' ? 0.42 : n === 'gray' ? 0.8 : 1), n === 'white' ? 1 : 0.95)), bare = once(n => tones(ORCA[n])), F = wet(ORCA.fin, Math.min(0.8, k + 0.08), 0.74), dry = u => (u > 0.12 && u < 0.72 ? out * 0.66 * Math.sin((u - 0.12) / 0.6 * Math.PI) ** 0.5 : 0);
    const top = (n, u, v) => (out && Math.abs(v) < dry(u) ? bare(n) : T(n));
    flukes(P, 9 + beat * 2.2, 11.5, F);
    for (const sd of [-1, 1]) paddle(P, 0.27, OW(0.27) * 0.82, sd, bull ? 11.5 : 9.5, 0.85 + beat * 0.07, F);
    maw(P, OL, OW, G.g, T('white'), k * 0.5);
    hull(P, OL, OW, (u, v) => {
      const V = Math.abs(v), n = tuft(u * 24, v * 3 + 2) * 0.05;
      if (((u - 0.165) / 0.068) ** 2 + ((V - 0.62) / 0.25) ** 2 < 1) return top('white', u, v);                // la mancha blanca arriba del ojo
      if (((u - 0.56) / 0.085) ** 2 + ((V - 0.3) / 0.3) ** 2 < 1 + n * 4 && V > 0.06 + (u - 0.5) * 0.6) return top('gray', u, v);   // la montura gris, detrás de la aleta
      if (u > 0.6 && u < 0.78 && V > 0.84 - (u - 0.6) * 0.8) return T('white');                             // el blanco del costado, que apenas se ve desde arriba
      return top(V > 0.74 + n ? 'side' : 'back', u, v);
    }, G.g);
    { const [bx, by] = at(P, 0.215); put(bx, by, T('side')[1]); put(bx, by + 1, T('side')[4]); }                     // el orificio para soplar, uno solo
    const H = (bull ? 15 : 7.5) * (0.25 + 0.75 * out), D = out > 0.3 ? tones(ORCA.fin) : wet(ORCA.fin, k * 0.8, 0.94);    // la aleta del lomo
    for (let u = 0.385; u <= 0.52; u += 0.006) {
      const [px, py, ax] = at(P, u), f = (u - 0.385) / 0.135, h = f < 0.55 ? H * (f / 0.55) ** 0.9 : H * (1 - (f - 0.55) / 0.45) ** 0.6, sh = bull ? 1 : 2.4;
      for (let j = 0; j <= h; j += 0.5) put(px - ax * sh * (j / H), py - j, D[f < 0.2 ? 4 : f > 0.72 ? 2 : 3]);
    }
    origin(0, 0);
  });
  return posed(ST.get(c), { img: ailing(c, s, P, OW, mid, img), ax: mid - G.dx, ay: mid - G.dy, blow: moved(at(P, 0.215), G), tail: moved(at(P, 1), G), P });
}
// La cola de la ballena: dos medias lunas acostadas, con la muesca al medio.
function flukes(P, len, span, T) {
  const [x, y, ax, ay] = at(P, 1);
  for (const sd of [-1, 1]) for (let o = 0; o <= span; o += 0.5) {
    const f = o / span, a = -3 + 13 * f ** 1.25 * len / 15, b = a + len * 0.85 * (1 - f) ** 0.75 * (f < 0.16 ? 0.55 + f * 2.8 : 1);   // borde de adelante y de atrás
    for (let d = a; d <= Math.max(a + 0.5, b); d += 0.5) put(x - ax * d - ay * sd * o, y - ay * d + ax * sd * o, T[d < a + 1.5 ? 4 : d > b - 1.5 ? 2 : 3]);
  }
}
// La aleta del pecho: una paleta ancha, echada para atrás (ang).
function paddle(P, u, w, sd, len, ang, T) {
  const [x, y, ax, ay] = at(P, u), x0 = x - ay * sd * w, y0 = y + ax * sd * w, dx = -ax * Math.sin(ang) - ay * sd * Math.cos(ang), dy = -ay * Math.sin(ang) + ax * sd * Math.cos(ang);
  for (let d = 0; d <= len; d += 0.5) { const f = d / len, h = 5.2 * Math.sin(Math.PI * (0.25 + f * 0.68)); for (let j = -h; j <= h; j += 0.5) { const q = j * sd; put(x0 + dx * d - dy * j, y0 + dy * d + dx * j, T[q < -h * 0.5 ? 2 : q > h * 0.6 ? 4 : 3]); } }
}

// El cocodrilo en el agua: el hocico largo, los ojos y la nariz que asoman, dos filas de escudos en el lomo, las patas echadas
// hacia atrás, pegadas al cuerpo cuando nada y apenas sueltas cuando flota, y la cola, larguísima, que es la que empuja. Dos dibujos: abajo, el cuerpo entero
// teñido por el agua; arriba, lo que sale del agua, seco (acechando, solo los ojos y la nariz; atacando o comiendo, la cabeza y el lomo).
const CROC = { back: '#5c6936', side: '#7f8a4a', dark: '#38431f', scute: '#8d9954', leg: '#525e30', pale: '#d6cf9c', eye: '#f0cc3c', mouth: '#d08a7c', tooth: '#fbf6e4' };
const CROC_Y = { ...CROC, back: '#5f5a2a', side: '#8a8446', dark: '#3a3618', scute: '#d8c048', leg: '#5a5528' };
const CL = 78, CD = 111, TAILS = u => u < 0.42 ? 0.05 : 0.05 + 1.15 * ((u - 0.42) / 0.58) ** 1.1;
const CW = u => u < 0.045 ? 1.5 + 0.9 * Math.sin(u / 0.045 * Math.PI / 2) : u < 0.12 ? 1.9 + (u - 0.045) * 14 : u < 0.2 ? 2.95 + 1.35 * Math.sin((u - 0.12) / 0.08 * Math.PI / 2) : u < 0.25 ? 4.3 - (u - 0.2) * 16
  : u < 0.4 ? 3.5 + 3.1 * Math.sin((u - 0.25) / 0.15 * Math.PI / 2) : u < 0.58 ? 6.6 - 3 * ((u - 0.4) / 0.18) ** 1.8 : Math.max(0.6, 3.6 * (1 - (u - 0.58) / 0.42) ** 0.75);
export function caimanAbove(c, x, y, ms, { U, pick, gape = 0, show = 'float', fps = 30 }) {
  const was = ST.get(c); if (was && holdPose(was, ms / 1000, fps, `${pick}|${show}${!!act()}`)) return was.held;
  const fast = c.s === 'lunge', s = spine(c, x, y, ms, U, CL, 16, fast, { turn: fast ? 6 : 1.7, wave: show === 'hib' ? 0 : 1, trail: c.haul?.back ? 0 : 1.3, base: 0.26, env: TAILS }), P = s.P, G = swimPose(s, P, 'caiman', U), mid = CD / 2, C = c.young ? CROC_Y : CROC;
  const swim = clamp(s.v * 14, 0, 1), up = s.up ??= {};
  s.fold = (s.fold ?? 0) + (swim - (s.fold ?? 0)) * 0.08;
  const fold = Math.round(s.fold * 6) / 6, g = Math.round((G.on ? G.g : gape) * 4) / 4, R = G.roll, key = `${P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join()}|${fold}|${g}|${c.young ? 1 : 0}|${R}`;
  s.pick = pick; up.pick = false; s.soft = up.soft = true; s.t = up.t = ms / 1000; s.fps = up.fps = fps;
  const paint = dry => {
    origin(mid, mid);
    const T = n => (dry ? tones(C[n]) : wet(C[n], 0.34)), back = T('back'), side = T('side'), dark = T('dark'), sc = T('scute');
    const head = show === 'out', limit = u => !dry ? 9 : show === 'stalk' ? 0 : u < 0.2 ? (head ? 9 : u > 0.13 ? 0.62 : 0) : u < 0.27 ? (head ? 0.8 : 0.35) : u < 0.62 ? (R ? 0.85 : 0.5) * Math.sin((u - 0.2) / 0.42 * Math.PI) ** 0.5 : 0;   // hasta dónde llega lo seco
    if (!dry) for (const sd of [-1, 1]) { limb(P, 0.35, sd * (Math.cos(R) < 0 ? -1 : 1), 6 * Math.max(0.35, Math.abs(Math.cos(R))), 2.2 + fold * 0.55, T('leg')); limb(P, 0.53, sd * (Math.cos(R) < 0 ? -1 : 1), 7 * Math.max(0.35, Math.abs(Math.cos(R))), 2.35 + fold * 0.45, T('leg')); }
    if (g > 0 && (!dry || head)) jaws(P, g, T('back'), T('side'), tones(C.mouth), tones(C.tooth));
    for (let i = 0, n = CL * 3; i <= n; i++) {
      const u = i / n; if (g > 0 && u < 0.13) continue;
      const [px, py, ax, ay] = at(P, u), w = CW(u), m = limit(u);
      for (let j = -Math.ceil(w * 2); j <= Math.ceil(w * 2); j++) {
        const v = j / Math.ceil(w * 2); if (Math.abs(v) >= m) continue;
        const q = R ? Math.asin(v) + R : 0, V = R ? Math.abs(Math.sin(q)) : Math.abs(v);                                   // girando: qué parte de la piel queda arriba
        const n2 = tuft(u * 40, (R ? Math.sin(q) : v) * 4 + 3), band = u > 0.64 && Math.floor(u * 13) % 2 === 0, K = R && Math.cos(q) < 0.1 ? T('pale') : band && V < 0.55 + n2 * 0.3 ? dark : V + n2 * 0.14 > 0.7 ? side : back;
        put(px - ay * v * w, py + ax * v * w, K[clamp(Math.round(3.2 - ax * v * 1.2 - Math.max(0, Math.abs(v) - 0.7) * 2), 0, 5)]);
      }
    }
    if (show !== 'stalk' || !dry) for (let u = 0.285; u < 0.9; u += u < 0.6 ? 0.058 : 0.045) {   // los escudos: dos filas de lomitas, que en la cola se juntan en una cresta
      if (dry && u > 0.57) break;
      const [px, py, ax, ay] = at(P, u), o = u < 0.6 ? CW(u) * 0.36 : 0;
      for (const sq of o ? [-1, 1] : [0]) { const f = Math.asin(o ? sq * 0.36 : 0) + R, sd = R ? Math.sin(f) / 0.36 * (o ? 1 : 0) : sq; if (R && Math.cos(f) < 0.15) continue; const X = px - ay * sd * o, Y = py + ax * sd * o; for (let k = 0; k <= 1.2; k += 0.6) put(X + ax * k, Y + ay * k, sc[k ? 3 : 4]); put(X - ax * 0.9, Y - ay * 0.9, back[1]); }
    }
    if ((!dry || show !== 'hib') && Math.cos(R) > 0.6) for (const sd of [-1, 1]) {
      const [ex, ey, ax, ay] = at(P, 0.158), o = 2.5, X = ex - ay * sd * o, Y = ey + ax * sd * o;
      for (let a = -1.4; a <= 1.4; a += 0.7) for (let b = -1; b <= 1; b += 0.5) put(X + ax * a - ay * b, Y + ay * a + ax * b, T('side')[ax * b < 0 ? 5 : 3]);   // la loma del ojo
      put(X, Y, tones(C.eye)[4]); put(X + ax, Y + ay, tones('#1a160e')[3]);
      if (g === 0) { const [nx, ny, bx, by] = at(P, 0.02); for (let k = 0; k < 1.5; k += 0.5) put(nx - by * sd * (0.5 + k), ny + bx * sd * (0.5 + k), k ? sc[4] : dark[1]); }   // la nariz
    }
    origin(0, 0);
  };
  const under = bake(s, `${key}|${show}`, CD, CD, () => paint(false)), top = show === 'hib' ? null : bake(up, `${key}|${show}|t`, CD, CD, () => paint(true));
  return posed(ST.get(c), { img: ailing(c, s, P, CW, mid, under), top: top && ailing(c, up, P, CW, mid, top), ax: mid - G.dx, ay: mid - G.dy, P, nose: moved(at(P, 0), G), eyes: at(P, 0.158), v: s.v });
}
// Una pata: el muslo, la pierna y la mano abierta. ang: 0 hacia adelante, π hacia atrás, pegada al cuerpo.
function limb(P, u, sd, len, ang, T) {
  const [x, y, ax, ay] = at(P, u), w = CW(u) * 0.75, dir = q => [ax * Math.cos(q) - ay * sd * Math.sin(q), ay * Math.cos(q) + ax * sd * Math.sin(q)];
  let X = x - ay * sd * w, Y = y + ax * sd * w;
  for (const [n, q, h] of [[len * 0.5, ang, 1.5], [len * 0.4, ang + 0.25, 1.1]]) { const [dx, dy] = dir(q); for (let d = 0; d < n; d += 0.5) { X += dx * 0.5; Y += dy * 0.5; for (let k = -h; k <= h; k += 0.5) put(X - dy * k, Y + dx * k, T[k * dx < 0 ? 4 : 2]); } }
  for (const q of [-0.6, 0, 0.6]) { const [dx, dy] = dir(ang + 0.25 + q); for (let d = 0; d < 2.4; d += 0.5) put(X + dx * d, Y + dy * d, T[3]); }
}
// Las fauces abiertas, vistas desde arriba. La boca se abre de arriba abajo, nunca hacia los costados: la mandíbula de abajo queda
// quieta y se ve entera, rosada, con los dientes en el borde; la de arriba se levanta hacia quien mira, así que se ve más corta y
// más ancha, y le hace sombra a la otra.
function jaws(P, g, back, side, pink, tooth) {
  const [x, y, ax, ay] = at(P, 0.14), n = CL * 0.14, wide = d => 2.5 - 1 * d / n + (d > n - 1.5 ? -(d - n + 1.5) * 0.8 : 0), spot = (d, o, col) => put(x + ax * d - ay * o, y + ay * d + ax * o, col);
  const up = n * (1 - 0.5 * g);                                            // hasta dónde llega, desde acá, la de arriba levantada
  for (let d = -1; d <= n; d += 0.5) { const h = wide(d); for (let o = -h; o <= h; o += 0.5) spot(d, o, h - Math.abs(o) < 0.8 || d > n - 0.8 ? side[3] : pink[d < up + 1.5 ? 1 : Math.abs(o) < 0.6 ? 4 : 3]); }
  for (let d = up + 1; d < n; d += 1.8) for (const sd of [-1, 1]) spot(d, sd * (wide(d) - 0.4), tooth[4]);
  for (let d = -1; d <= up; d += 0.5) { const h = wide(d * n / up) + 0.5 * g; for (let o = -h; o <= h; o += 0.5) { const l = 3.4 - ax * o / h * 1.2 + (d > up - 1.2 ? 0.8 : 0); spot(d, o, (Math.abs(o) > h * 0.7 ? side : back)[clamp(Math.round(l), 1, 5)]); } }
  for (const sd of [-1, 1]) spot(up - 0.8, sd * 0.9, tooth[0]);            // la nariz, en la punta de la que se levanta
}
