// El pez fuera del agua: el que salta y el que quedó coleteando en la orilla. Es el mismo pez que se ve nadando desde arriba
// (from-above.js): su tamaño, sus colores y su píxel, sin contorno negro. Al salir se le ve el costado y la panza clara.
// · El salto: sale de cabeza por donde venía, el cuerpo sigue la curva del vuelo (cada parte pasa por donde pasó la cabeza),
//   arriba se dobla y entra de cabeza. Lo que todavía está abajo del agua se ve teñido, y donde corta la superficie hay espuma.
// · En la orilla: acostado, golpea con la cola y se arquea para un lado y para el otro.
import { put, bake, origin, clamp } from './rig-kit.js?v=857';
import { tones } from './pixel-light.js?v=857';
import { FISHES } from './fish.js?v=857';
import { at, wet, glide, ailing, TOPS, NIGHT } from './from-above.js?v=857';
import { LEAP } from '../world/pond-life.js';

const ST = new WeakMap(), DEEP = 0.22;                                    // casillas bajo el agua que todavía se alcanzan a ver
// La curva del vuelo en q (0 sale, 1 cae; antes y después, abajo del agua): corrida en x, en y y altura, en casillas.
const curve = (c, q) => [(c.jdx ?? 0) * LEAP.v * LEAP.n * q, (c.jdy ?? 0) * LEAP.v * LEAP.n * q, 4 * LEAP.z * q * (1 - q)];

// Dónde está cada parte del cuerpo saltando. Devuelve los puntos (hocico primero), su altura, y cuánto del salto pasó.
function arc(c, ms, U, len) {
  let s = ST.get(c); if (!s) ST.set(c, s = { clock: {} });
  if ((c.jp ?? 0) < (s.jp ?? 0)) s.clock = {};                             // otro salto
  s.jp = c.jp ?? 0;
  const p = clamp(glide(s.clock, s.jp * 2, 0, ms).rx / 2, 0, 1);           // parejo de un paso al otro
  // el recorrido del hocico, en píxeles del dibujo, con lo que lleva andado
  const T = []; let run = 0, px, py;
  for (let q = -0.5; q <= 1.5; q += 0.02) {
    const [x, y, z] = curve(c, q), X = x * U, Y = (y - z) * U;
    if (px != null) run += Math.hypot(X - px, Y - py);
    T.push([X, Y, z, run, y * U]); px = X; py = Y;
  }
  const near = q => T[clamp(Math.round((q + 0.5) / 0.02), 0, T.length - 1)][3], a = near(0), b = near(1) + len, head = a + (b - a) * p;   // empieza con el hocico en la superficie y termina cuando entró la cola
  const P = [], Z = [], G = [], n = 9;
  let j = T.length - 1;
  for (let i = 0; i < n; i++) {
    const r = head - len * i / (n - 1); while (j > 1 && T[j - 1][3] > r) j--;
    const A = T[j - 1], B = T[j], f = (r - A[3]) / Math.max(1e-6, B[3] - A[3]);
    P.push([A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f]); Z.push(A[2] + (B[2] - A[2]) * f); G.push(A[4] + (B[4] - A[4]) * f);
  }
  return { s, p, P, Z, G };
}
// Pinta el pez de costado sobre su columna P. belly: de qué lado queda la panza (1 o -1). deep(u): casillas bajo el agua (o < 0: afuera).
function side(P, L, sp, night, belly, flick, deep) {
  const F = (night ? NIGHT : TOPS)[sp] ?? TOPS[0], B = FISHES[sp] ?? FISHES[0], H = Math.max(1.6, L * F.w * 1.12);
  const tone = (h, u) => { const d = deep(u); return d > DEEP ? null : d > 0 ? wet(h, d > DEEP * 0.5 ? 0.75 : 0.5) : tones(h); };
  const W = u => H * (u < 0.34 ? 0.24 + 0.76 * Math.sin(u / 0.34 * Math.PI / 2) ** 0.85 : Math.max(0.24, Math.cos((u - 0.34) / 0.66 * Math.PI / 2) ** 0.75));
  // la cola: dos lóbulos con horquilla
  const [tx, ty, bx, by] = at(P, 0.99), cf = Math.cos(flick), sf = Math.sin(flick), ax = bx * cf - by * sf, ay = by * cf + bx * sf, TL = Math.max(3, L * 0.24), T = tone(F.fin, 1);
  if (T) for (const sd of [-1, 1]) for (let d = 0; d <= TL; d += 0.4) { const f = d / TL, out = H * (0.24 + f * 0.95); for (let k = f > 0.55 ? (f - 0.55) * 1.6 : 0; k <= 1; k += 0.2) put(tx - ax * d - ay * sd * out * k, ty - ay * d + ax * sd * out * k, T[k > 0.75 ? 4 : k < 0.3 ? 2 : 3]); }
  // la del lomo (alta adelante) y las dos de abajo
  const blade = (u0, u1, sd, h, back) => { for (let u = u0; u <= u1; u += 0.4 / L) { const C = tone(F.fin, u); if (!C) continue; const [x, y, dx, dy] = at(P, u), w = W(u) * 0.8, k = (u - u0) / (u1 - u0), up = h * Math.min(1, k * 4) * (1 - k * 0.65); for (let q = 0; q <= up; q += 0.5) { const o = (w + q) * sd * belly; put(x - dy * o - dx * q * back, y + dx * o - dy * q * back, C[Math.round(u * L) & 1 ? 2 : 4]); } } };
  blade(0.36, 0.64, -1, H * 0.62, 0.6); blade(0.5, 0.58, 1, H * 0.45, 1); blade(0.72, 0.8, 1, H * 0.4, 1);
  for (let i = 0, n = Math.ceil(L * 2.4 + H * 5); i <= n; i++) {           // el cuerpo: lomo oscuro, costado que brilla, panza clara
    const u = i / n, [x, y, dx, dy] = at(P, u), w = W(u), m = Math.ceil(w * 2);
    for (let j = -m; j <= m; j++) {
      const v = j / m, V = v * belly;                                      // V: -1 el lomo … 1 la panza
      let h = V < -0.34 ? F.back : V > 0.42 ? B.belly : F.side, lit = 3.1 - dx * v * 0.9 - Math.max(0, Math.abs(v) - 0.7) * 1.5;
      if (V >= -0.34 && V < -0.05 && u > 0.12 && u < 0.85) lit += 1;       // el brillo mojado, a lo largo
      if (u > 0.3 && u < 0.85) {
        if (F.mark === 'bars' && V < 0.25 && Math.floor((u - 0.3) * 7) % 2 === 0) h = V < -0.34 ? F.dark : F.back;
        if (F.mark === 'tiger' && V < 0 && Math.floor((u - 0.3) * 9) % 2 === 0) h = F.dark;
        if (F.mark === 'spots' && [[0.36, -0.5], [0.46, 0], [0.56, -0.55], [0.66, -0.05], [0.77, -0.4]].some(([a, o]) => ((u - a) / 0.045) ** 2 + ((V - o) / 0.24) ** 2 < 1)) h = F.dark;
        if (F.mark === 'line' && Math.abs(V + 0.05) < 0.14) h = F.back;
      }
      if (Math.abs(u - 0.26) < 0.6 / L && V > -0.5 && V < 0.6) h = F.back;   // la tapa de las branquias
      const C = tone(h, u); if (C) put(x - dy * v * w, y + dx * v * w, C[clamp(Math.round(lit), 0, 5)]);
    }
  }
  blade(0.3, 0.37, 0.12, H * 0.5, 1.3);                                    // la del costado, encima
  const [ex, ey, dx, dy] = at(P, 0.13), o = -W(0.13) * 0.25 * belly, E = tone('#141018', 0.13);
  if (E) { const X = ex - dy * o, Y = ey + dx * o; if (L >= 16) put(X + dx, Y + dy, tone('#f4ecc0', 0.13)[4]); put(X, Y, E[3]); }
}
const keyOf = P => P.map(p => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`).join();
const mid = P => { const [x, y] = at(P, 0.5); return [x, y]; };

// Saltando. (x, y): la pantalla donde salió; p: un píxel del dibujo; U: píxeles por casilla; L: largo sin la cola.
export function drawLeap(ctx, c, x, y, ms, { sp, L, U, p, night, pick, fps }) {
  const r = arc(c, ms, U, L), s = r.s, D = Math.ceil(L * 1.9 + 12) | 1, m = D >> 1, [cx, cy] = mid(r.P), Q = r.P.map(q => [q[0] - cx, q[1] - cy]);
  const X = q => Math.round((x + q * p) / p) * p, Y = q => Math.round((y + q * p) / p) * p, dot = (a, b, w, h, col) => { ctx.fillStyle = col; ctx.fillRect(X(a), Y(b), w * p, h * p); };
  const depth = u => { const f = clamp(u, 0, 1) * 8, i = Math.min(7, Math.floor(f)); return -(r.Z[i] + (r.Z[i + 1] - r.Z[i]) * (f - i)); };
  const high = Math.max(0, ...r.Z);
  if (high > 0.05) {                                                       // la sombra en el agua: un óvalo apenas más oscuro, más chico cuanto más alto
    const w = L * (0.42 - high * 0.2), g = (r.G[4]); ctx.fillStyle = 'rgba(8,28,58,0.2)';
    for (let k = -2; k <= 2; k++) { const q = Math.round(w * Math.sqrt(1 - (k / 2.6) ** 2)); ctx.fillRect(X(cx - q), Y(g + k), q * 2 * p, p); }
  }
  s.pick = pick; s.t = ms / 1000; s.fps = fps; s.soft = true;
  const flick = r.p < 0.45 ? Math.sin(ms / 45) * 0.5 * (1 - r.p / 0.45) : Math.sin(r.p * 9) * 0.18, belly = (c.jdx ?? 1) >= 0 ? 1 : -1;   // colea fuerte para salir y arriba se deja llevar
  const img = bake(s, `${keyOf(Q)}|${Math.round(flick * 6)}|${L}|${night ? 1 : 0}|${r.Z.map(z => Math.round(z * 14)).join()}`, D, D, () => { origin(m, m); side(Q, L, sp, night, belly, flick, depth); origin(0, 0); });
  ctx.drawImage(ailing(c, s, Q, () => L * 0.15, m, img), X(cx - m), Y(cy - m), img.width * p, img.height * p);
  // la espuma donde el cuerpo corta el agua y las gotas que se lleva
  for (let i = 1; i < 9; i++) {
    if (r.Z[i - 1] > 0 === r.Z[i] > 0) continue;
    const f = r.Z[i - 1] / (r.Z[i - 1] - r.Z[i]), fx = r.P[i - 1][0] + (r.P[i][0] - r.P[i - 1][0]) * f, fy = r.G[i - 1] + (r.G[i] - r.G[i - 1]) * f, w = Math.max(3, L * 0.2);
    for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283 + Math.floor(ms / 90) * 0.7, q = w * (0.75 + 0.4 * Math.abs(Math.sin(k * 5 + ms / 80))); dot(fx + Math.cos(a) * q, fy + Math.sin(a) * q * 0.45, k & 1 ? 2 : 1, 1, k % 3 ? 'rgba(232,246,255,0.85)' : 'rgba(170,214,240,0.8)'); }
  }
  const fly = (at0, bx, by, n, pow) => {                                   // gotas: salen para arriba, abren y caen
    const q = (r.p - at0) / 0.34; if (q <= 0 || q >= 1) return;
    for (let k = 0; k < n; k++) { const a = (k + 0.5) / n * 2 - 1, h = pow * (0.6 + 0.4 * Math.abs(Math.sin(k * 7.3 + 1))); dot(bx + a * L * 0.55 * q, by - 4 * h * q * (1 - q) + Math.abs(a) * 1.5, 1, k % 3 ? 1 : 2, `rgba(224,242,255,${(0.95 - q * 0.6).toFixed(2)})`); }
  };
  const end = curve(c, 1);
  fly(0.02, 0, 0, 7, L * 0.55); fly(0.66, end[0] * U, end[1] * U, 9, L * 0.7);
}
// Coleteando en la orilla: acostado, el cuerpo se arquea y se estira de golpe.
export function drawFlop(ctx, c, x, y, ms, { sp, L, p, night, pick, fps }) {
  let s = ST.get(c); if (!s) ST.set(c, s = { clock: {} });
  const T = ms / 1000 * 1.1 + (c.ph ?? 0), q = T % 1, hit = c.dead ? 0 : q < 0.45 ? Math.sin(q / 0.45 * Math.PI * 3) * (1 - q / 0.45) : 0, f = (c.face ?? 1) >= 0 ? 1 : -1, P = [];
  let a = hit * 0.7, X = 0, Y = 0; const seg = L / 8;
  for (let i = 0; i < 9; i++) { P.push([X, Y]); X -= Math.cos(a) * seg * f; Y += Math.sin(a) * seg; a -= hit * 0.2; }
  const [cx, cy] = mid(P), Q = P.map(v => [v[0] - cx, v[1] - cy]), D = Math.ceil(L * 1.9 + 12) | 1, m = D >> 1, lift = (c.z ?? 0) * 32;
  s.pick = pick; s.t = ms / 1000; s.fps = fps; s.soft = true;
  const w = Math.round(L * 0.45), sx = Math.round(x / p) * p, sy = Math.round(y / p) * p;
  ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(sx - w * p, sy + Math.round(L * 0.16) * p, w * 2 * p, p); ctx.fillRect(sx - (w - 2) * p, sy + Math.round(L * 0.16 + 1) * p, (w - 2) * 2 * p, p);
  const img = bake(s, `f${keyOf(Q)}|${L}|${night ? 1 : 0}|${f}`, D, D, () => { origin(m, m); side(Q, L, sp, night, f, hit * 0.8, () => -1); origin(0, 0); });
  ctx.drawImage(ailing(c, s, Q, () => L * 0.15, m, img), sx - m * p, sy - (m + Math.round(lift)) * p, img.width * p, img.height * p);
}
