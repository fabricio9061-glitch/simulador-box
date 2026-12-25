// Los que nadan bajo el agua, vistos desde arriba: peces y tiburón. Se ve el lomo, las aletas abiertas a los costados y la
// cola que ondula, y el cuerpo entero gira hacia donde nada. La columna es la cadena de swimmers.js, que pasa por donde pasó
// la cabeza. Fuera del agua (saltando, varados, muertos, en los íconos) los mismos animales se ven de costado: fish.js y rig-water.js.
import { put, bake, origin, clamp } from './rig-kit.js?v=258';
import { tones } from './pixel-light.js?v=258';
import { tuft } from './flesh.js?v=258';
import { swimChain } from './swimmers.js?v=258';

const ST = new WeakMap();
// La columna de la criatura en píxeles del dibujo, con el medio del cuerpo en (0, 0). U: píxeles por casilla; L: largo sin la
// cola. El rumbo gira de a poco hacia donde se mueve de verdad: nadie da media vuelta de golpe.
function spine(c, x, y, ms, U, L, n, fast) {
  let s = ST.get(c);
  if (!s) ST.set(c, s = { t: ms, x, y, a: (c.hx ?? c.face ?? 1) >= 0 ? 0 : Math.PI, vx: 0, vy: 0 });
  const dt = clamp((ms - s.t) / 1000, 0, 0.1), dx = x - s.x, dy = y - s.y;
  s.t = ms; s.x = x; s.y = y;
  if (dt > 0 && dx * dx + dy * dy < 4) {
    const k = Math.min(1, dt * 6); s.vx += (dx / dt - s.vx) * k; s.vy += (dy / dt - s.vy) * k;
    if (Math.hypot(s.vx, s.vy) > 0.06) {                                 // (en casillas por segundo) quieto, mantiene el rumbo
      let d = Math.atan2(s.vy, s.vx) - s.a; d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI;
      const m = dt * (fast ? 9 : 4); s.a += clamp(d * Math.min(1, dt * 8), -m, m);
    }
  }
  const ux = Math.cos(s.a), uy = Math.sin(s.a), X = x * U, Y = y * U;
  s.P = swimChain(c, X + ux * L / 2, Y + uy * L / 2, n, L / (n - 1), dt * 1000, fast, 1, [ux, uy]).map(p => [p[0] - X, p[1] - Y]);
  return s;
}
// Un punto del cuerpo: u de 0 (hocico) a 1 (nacimiento de la cola), con su dirección.
function at(P, u) {
  const n = P.length - 1, k = Math.min(n - 1, Math.max(0, Math.floor(u * n))), f = u * n - k, a = P[k], b = P[k + 1];
  const q = P[Math.max(0, k - 1)], r = P[Math.min(n, k + 2)], dx = q[0] - r[0], dy = q[1] - r[1], d = Math.hypot(dx, dy) || 1;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, dx / d, dy / d];   // x, y, hacia adelante
}
// El cuerpo: de la cabeza a la cola, de costado a costado. skin(u, v) da los tonos de esa parte de la piel (v: -1 … 1).
function hull(P, L, W, skin) {
  for (let i = 0, n = Math.ceil(L * 2.2); i <= n; i++) {
    const u = i / n, [x, y, ax, ay] = at(P, u), w = W(u);
    for (let j = -Math.ceil(w * 2); j <= Math.ceil(w * 2); j++) {
      const v = j / Math.ceil(w * 2), T = skin(u, v), up = ax * v;        // up: cuánto mira para arriba ese costado (la luz)
      const lit = 3.3 - up * 1.1 - Math.max(0, Math.abs(v) - 0.6) * 1.4;
      put(x - ay * v * w, y + ax * v * w, T[clamp(Math.round(lit), 0, 5)]);
    }
  }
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
function tail(P, len, open, T) {
  const [x, y, ax, ay] = at(P, 1);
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
];
// De noche el velo azul se come los colores: los mismos, más claros y más vivos, para que se siga viendo de qué especie es.
const vivid = h => { const n = parseInt(h.slice(1), 16), c = [n >> 16, (n >> 8) & 255, n & 255], m = (c[0] + c[1] + c[2]) / 3; return '#' + c.map(v => Math.round(clamp((m + (v - m) * 1.7) * 1.25 + 34, 0, 255)).toString(16).padStart(2, '0')).join(''); };
const NIGHT = TOPS.map(F => ({ ...F, back: vivid(F.back), side: vivid(F.side), fin: vivid(F.fin), dark: vivid(F.dark) }));
// El pez. L: largo en píxeles del dibujo, sin la cola; U: píxeles por casilla.
export function fishAbove(c, x, y, ms, { sp = 0, L, U, fast, pick, night, fps = 30 }) {
  const s = spine(c, x, y, ms, U, L, 8, fast), F = (night ? NIGHT : TOPS)[sp] ?? TOPS[0], P = s.P, H = Math.max(1.3, L * F.w), D = Math.ceil(L * 1.9 + 8) | 1, mid = D / 2;
  s.pick = pick; s.t = ms / 1000; s.fps = fps;
  const flap = Math.sin(ms / (fast ? 70 : 260) + (c.ph ?? 0) * 9), key = P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + `${Math.round(flap)}|${L}|${night ? 1 : 0}`;
  const img = bake(s, key, D, D, () => {
    origin(mid, mid);
    const back = tones(F.back), side = tones(F.side), dark = tones(F.dark), T = tones(F.fin);
    const W = u => H * (u < 0.3 ? 0.3 + 0.7 * Math.sin(u / 0.3 * Math.PI / 2) : Math.max(0.24, Math.cos((u - 0.3) / 0.7 * Math.PI / 2) ** 0.8));
    tail(P, Math.max(2, L * 0.24), H * 0.85, T);
    for (const sd of [-1, 1]) {
      if (L >= 9) fin(P, 0.3, 0.42, W(0.32) * 0.8, sd, L * (fast ? 0.1 : 0.17) + flap * 0.4, L * (fast ? 0.2 : 0.12), T);   // las de los costados: se pliegan al apurarse
      if (L >= 14) fin(P, 0.62, 0.7, W(0.64) * 0.8, sd, L * 0.07, L * 0.07, T);
    }
    hull(P, L, W, (u, v) => {
      const V = Math.abs(v);
      if (V > 0.62 && u > 0.08) return side;
      if (F.mark === 'bars' && u > 0.3 && Math.floor(u * 9) % 2) return dark;
      if (F.mark === 'tiger' && u > 0.24 && Math.floor(u * L * 0.5 + V) % 2) return dark;
      if (F.mark === 'spots' && u > 0.2 && tuft(u * L * 0.9 + 3, v * H * 0.9 + 7) > 0.28) return dark;
      return back;
    });
    if (L >= 9) for (let u = 0.4; u < 0.72; u += 0.5 / L) { const [px, py] = at(P, u); put(px, py, T[u < 0.5 ? 4 : 3]); }   // la aleta del lomo, de canto: una línea
    const e = at(P, 0.13), w = W(0.13) * 0.8, ink = tones('#141018')[3];   // los ojos, uno a cada lado
    for (const sd of [-1, 1]) put(e[0] - e[3] * sd * w, e[1] + e[2] * sd * w, ink);
    origin(0, 0);
  });
  return { img, ax: mid, ay: mid, s };
}

const SHARK = { back: '#56728a', side: '#86a2b4', fin: '#4e6980', dark: '#2c3e50' }, SL = 45, SD = 67;
const SW = u => u < 0.3 ? 1.5 + 5.3 * Math.sin(u / 0.3 * Math.PI / 2) ** 0.9 : Math.max(1, 6.8 * Math.cos((u - 0.3) / 0.7 * Math.PI / 2) ** 0.85);
// El tiburón: hocico en punta redondeada, pectorales anchas como alas, la aleta del lomo de canto y la cola en medialuna.
export function sharkAbove(c, x, y, ms, { U, pick, fps = 30 }) {
  const fast = c.s === 'hunt', s = spine(c, x, y, ms, U, SL, 12, fast), P = s.P, mid = SD / 2;
  s.pick = pick; s.t = ms / 1000; s.fps = fps;
  const img = bake(s, P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join() + fast, SD, SD, () => {
    origin(mid, mid);
    const back = tones(SHARK.back), side = tones(SHARK.side), T = tones(SHARK.fin), dark = tones(SHARK.dark);
    tail(P, 7, 5.5, T);
    for (const sd of [-1, 1]) { fin(P, 0.3, 0.45, SW(0.34) * 0.8, sd, fast ? 8 : 9.5, fast ? 12 : 10, T); fin(P, 0.68, 0.75, SW(0.7) * 0.8, sd, 3.5, 3, T); }
    hull(P, SL, SW, (u, v) => Math.abs(v) + tuft(u * 14, v * 3 + 5) * 0.16 > 0.66 && u > 0.05 ? side : back);
    for (const sd of [-1, 1]) for (let g = 0; g < 4; g++) { const [gx, gy, ax, ay] = at(P, 0.23 + g * 0.028), w = SW(0.25); for (let k = 0.6; k <= 0.85; k += 0.12) put(gx - ay * sd * w * k, gy + ax * sd * w * k, dark[g & 1 ? 3 : 4]); }   // las branquias
    for (const [u0, u1, h] of [[0.4, 0.55, 1.2], [0.76, 0.81, 0.5]]) for (let u = u0; u <= u1; u += 0.008) { const [px, py, ax, ay] = at(P, u), w = h * (1 - Math.abs((u - u0) / (u1 - u0) - 0.35) * 1.3); for (let k = -w; k <= w; k += 0.5) put(px - ay * k, py + ax * k, k * ax < 0 ? T[5] : dark[2]); }   // las del lomo, de canto: un lado con luz y el otro en sombra
    const e = at(P, 0.12), w = SW(0.12) * 0.86;
    for (const sd of [-1, 1]) { put(e[0] - e[3] * sd * w, e[1] + e[2] * sd * w, tones('#0e1218')[3]); }
    origin(0, 0);
  });
  return { img, ax: mid, ay: mid, s, fin: at(P, 0.47), tail: at(P, 1) };
}
