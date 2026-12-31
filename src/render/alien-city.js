// La torre de los aliens (world/alien-folk.js), toda apoyada en la tierra: abajo una casa redonda con la puerta al ras del suelo, y de su techo sube la aguja con la luz.
// Después suma dos jardines, a los costados, y al final es una ciudad: dos casas de vidrio atrás y el cielo de su mundo dibujado en el piso con luces.
// A 32 puntos por casilla. Lo que ocupa cada parte está en world/solid.js (alienFeet): si se mueve algo acá, va también allá.
import { Art, M, dye, nz } from './build-kit.js?v=812';
import { bubble, CE, EARTH, GLOW, PI, SE, SHELL, shell } from './alien-shell.js?v=812';

export const SX = 131, SY = 192;                                           // el pie, dentro del dibujo
const SW = 264, SH = 236, SOIL = dye('#7a5c4a'), R = 38, Q = 0.95;
export const BEDS = [[-83, 0], [83, 0]], ROOMS = [[-52, -36], [52, -36]];   // los jardines y las casas de vidrio, desde el pie
const oval = (A, cx, cy, rx, ry, f) => { for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const e = Math.hypot(x / rx, y / ry); if (e <= 1) f(Math.round(cx + x), Math.round(cy + y), e, x / rx, y / ry); } };
const soil = (A, cx, cy, r) => oval(A, cx, cy + 2, r, r * SE, (x, y, e, u) => { if (e + (nz(x >> 2, y >> 1, 3) - 0.5) * 0.2 < 0.95) A.put(x, y, e > 0.85 ? EARTH : SOIL, 2.8 - u * 0.7 + (nz(x >> 1, y >> 1, 4) - 0.5) * 1.1); });
// Las tres raíces que se trenzan. y0: el pie; y1: la punta; w: lo que se abren abajo.
function braid(A, cx, y0, y1, w, thick, done = 1) {
  const n = y0 - y1, m = Math.round(n * done), S = [];
  for (let j = 0; j < m; j++) { const v = j / n; for (const f of [0, 1, 2]) { const a = f / 3 * 2 * PI + v * 6.5; S.push([Math.sin(a), cx + Math.cos(a) * (w * (1 - v) ** 2.4 + thick * 0.62), y0 - j + Math.sin(a) * w * (1 - v) ** 2.4 * SE * 0.6, thick * (1 - v * 0.5), j]); } }
  S.sort((a, b) => a[0] - b[0]); for (const [z, x, y, r, j] of S) for (let i = -Math.round(r); i <= Math.round(r); i++) A.put(Math.round(x + i), Math.round(y), (done < 1 && j > m - 4) || (j > 34 && j % 24 < 2) ? GLOW : SHELL, done < 1 && j > m - 4 ? 5 : 3.1 - i / r * 1.3 + z * 0.6 + (nz(j >> 2, i, 7) - 0.5) * 0.4);
}
const orb = (A, cx, cy, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const e = Math.hypot(i, j) / r; if (e <= 1) A.put(cx + i, cy + j, GLOW, e < 0.45 ? 5 : 4.2 - (i + j) / (r * 2)); } };
// Un jardín: un cantero redondo con pared baja y el canto encendido.
function bed(A, cx, cy, k, plants, wet, shroom) {
  const rx = Math.round(33 * (0.5 + k * 0.5)), ry = rx * SE, h = Math.round(10 * k); soil(A, cx, cy, 36);
  for (let x = -rx; x <= rx; x++) { const y0 = Math.round(cy + ry * Math.sqrt(1 - (x / rx) ** 2)); for (let j = 0; j <= h; j++) A.put(cx + x, y0 - j, SHELL, 2.9 - x / rx * 1.2 - (j < 2 ? 0.9 : 0) - (((x + 99) % 13) === 0 ? 0.6 : 0)); }
  oval(A, cx, cy - h, rx, ry, (x, y, e, u, v) => A.put(x, y, e > 0.86 ? SHELL : wet ? M.wet : SOIL, e > 0.86 ? (k < 1 ? 3 : 4.2) - u * 0.8 : 2.4 + (v < -0.55 ? -0.9 : 0) + (nz(x >> 1, y >> 1, 8) > 0.74 ? 0.7 : 0)));
  if (k < 1) return;
  for (let i = 1; i < 12; i++) { const a = i / 12 * PI; A.box(Math.round(cx + Math.cos(a) * rx * 0.98) - 1, Math.round(cy + Math.sin(a) * ry) - 5, 3, 2, GLOW, 4.6); }
  [[-15, -5], [14, -5], [0, 6]].forEach(([dx, dy], i) => { if (plants[i] > 0) shroom(A, cx + dx, cy - h + dy, plants[i]); });
}
// El cielo de su mundo: piedras de luz metidas en la tierra, unidas por rayas. Se pisan. La estrella más grande es la suya.
const STARS = [[-46, 26, 2], [-28, 34, 2], [-13, 29, 1], [14, 31, 2], [27, 37, 1], [44, 25, 3], [58, 31, 1]], LINES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 5]];
function stars(A, k) {
  const n = Math.round(STARS.length * k);
  for (const [a, b] of LINES) if (a < n && b < n) { const [x0, y0] = STARS[a], [x1, y1] = STARS[b], m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let i = 0; i < m; i++) if (i % 4 < 2) A.put(Math.round(SX + x0 + (x1 - x0) * i / m), Math.round(SY + y0 + (y1 - y0) * i / m), GLOW, 3.4); }
  for (const [x, y, r] of STARS.slice(0, n)) { oval(A, SX + x, SY + y, r + 3, r + 1.5, (X, Y, e) => A.put(X, Y, e > 0.72 ? SHELL : GLOW, e > 0.72 ? 3.6 : 4.8)); }
}
// lvl: 1 la torre, 2 con jardines, 3 la ciudad. g: cuánto va hecho de ese nivel (0 a 1).
// open: la puerta abierta; lit: hay alguien adentro, y se ve en las ventanas.
export function spireArt(lvl, g, plants, wet, shroom, open, lit) {
  const A = new Art(SW, SH), one = lvl === 1 ? g : 1, two = lvl < 2 ? 0 : lvl === 2 ? g : 1, three = lvl < 3 ? 0 : g, tall = three > 0.75 ? 122 : 98;
  if (three > 0.05) for (const [dx, dy] of ROOMS) { soil(A, SX + dx, SY + dy, 27); bubble(A, SX + dx, SY + dy, 24, 1.1, Math.min(1, three / 0.6)); }
  soil(A, SX, SY, R + 6);
  const body = Math.min(1, one / 0.55), top = Math.round(SY - R * Q * CE);
  if (one > 0.55) braid(A, SX, top + 9, SY - R - tall + (three > 0.75 ? 0 : 4), 13, 5, Math.min(1, (one - 0.55) / 0.35));   // sale del techo
  shell(A, SX, SY, R, Q, body, (x, y, X, Y, h, d) => {
    const lon = Math.atan2(X, -Y), win = h > 0.42 && h < 0.62 && Math.abs(((lon / 0.62 + 0.5) % 1 + 1) % 1 - 0.5) < 0.27 && Math.abs(lon) > 0.32;
    if (h < 0.1) A.put(x, y, EARTH, 2 + d * 2); else if (win) A.put(x, y, GLOW, lit ? 3.4 + d * 1.5 : 0.7 + d * 1.6); else A.put(x, y, h > 0.27 && h < 0.31 ? GLOW : SHELL, h > 0.27 && h < 0.31 ? 3.6 : 1.9 + d * 2.8 + (nz(x >> 2, y >> 2, 5) - 0.5) * 0.35);
  });
  if (one > 0.55) {                                                        // las raíces abrazan el techo
    const grow = Math.min(1, (one - 0.55) / 0.35); for (const a of [-1.15, -0.4, 0.45, 1.2]) for (let i = 0; i < 26 * grow; i++) { const u = i / 26, r = R * Math.sin(u * 1.05) , x = Math.round(SX + Math.sin(a + u * 0.35) * r), y = Math.round(SY + Math.cos(a + u * 0.35) * r * SE - R * Q * CE * Math.cos(u * 1.05)), t = Math.round(4 - u * 2.6); for (let k = -t; k <= t; k++) A.put(x + k, y, SHELL, 4 - k / t * 1.2); }
  }
  if (body >= 1) {                                                         // la puerta, al ras del suelo, y su umbral
    const y0 = Math.round(SY + R * SE); for (let j = 0; j < 23; j++) { const r = Math.round(8 * Math.sqrt(Math.max(0, 1 - Math.max(0, (j - 13) / 10) ** 2))); A.box(SX - r - 2, y0 - j, 2, 1, SHELL, 4.9); if (open) A.box(SX - r, y0 - j, r * 2 + 1, 1, GLOW, 4.9 - j * 0.07); else { A.box(SX - r, y0 - j, r * 2 + 1, 1, EARTH, 2.3 + j * 0.06); if (j < 20) A.box(SX, y0 - j, 1, 1, GLOW, 4); if (j === 9) A.box(SX - 4, y0 - j, 3, 2, GLOW, 4.6); } A.box(SX + r + 1, y0 - j, 2, 1, SHELL, 1.8); }
    oval(A, SX, y0 + 3, 11, 3.5, (x, y, e, u) => A.put(x, y, SHELL, 4.2 - u * 0.7 - (e > 0.8 ? 1 : 0)));
  }
  if (one > 0.9) { const ty = SY - R - tall - 4; orb(A, SX, ty, 8); for (const s of [-1, 1]) for (let j = 0; j < 13; j++) A.box(Math.round(SX + s * (4 + Math.sin(j / 12 * PI) * 8)) - 1, ty + 9 - j, 2, 1, SHELL, s < 0 ? 4.6 : 2.6); }   // la luz, en su horquilla
  if (three > 0.75) for (const [s, h] of [[-1, 34], [1, 52]]) { const x = SX + s * 15, y = SY - R - h; for (let i = 0; i < 12; i++) A.box(SX + s * (4 + i), y + 10 - Math.round(i * 0.7), 2, 3, SHELL, 3.4 - s * 0.8); orb(A, x, y, 5); }   // dos luces más, en ramas de la aguja
  if (two > 0.05) BEDS.forEach(([dx, dy], i) => {
    if (two > 0.6) for (let x = 0; x < 12; x++) if (x % 5 < 3) A.box(SX + Math.sign(dx) * (39 + x), SY + 5, 1, 2, GLOW, 3.8);   // el agua va por el suelo
    bed(A, SX + dx, SY + dy, Math.min(1, two / 0.7), plants.slice(i * 3, i * 3 + 3), wet, shroom);
  });
  if (three > 0.6) stars(A, Math.min(1, (three - 0.6) / 0.35));
  return A.done(0);
}
