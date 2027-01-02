// Los daños del animal zombie: se arman solos sobre cualquier cuerpo, porque salen de sus partes (el lomo, las patas, la cabeza de body.js).
// Cada uno tiene los suyos, siempre los mismos: qué costado abierto, qué pata arrastra, el ojo blanco o vacío, la oreja rota, dónde le falta pelo.
// · hurting(z) avisa a quién se está dibujando (critter-rig.js y beasts.js lo ponen antes del cuerpo y lo sacan después); hurt() lo leen los que pintan.
// · Una especie nueva hecha con body.js ya los tiene. La que se pinta de otra manera los recibe sobre su silueta (blobHurt), desde bake().
// · El hueso y la carne van sin el tinte verde: bake() los guarda aparte (out.raw) y marks.js los vuelve a poner encima.
import { R, line, peek, HURTS } from './rig-kit.js?v=944';
import { voval } from './flesh.js?v=944';
import { tones } from './pixel-light.js?v=944';
import { hurt } from './hurt-now.js?v=944';

export const BONE = '#eadfc2', OLD = '#b3a47e', MEAT = '#8e2a2c', DEEP = '#4a161b', RAW = '#b5474a';
const inks = [BONE, OLD, MEAT, DEEP, RAW, '#f6f4ea'], known = new Set();
for (const c of inks) for (const t of tones(c)) known.add(t);
export const isRaw = v => known.has(v);
const GIANT = new Set(['coloso', 'atomo', 'sobek', 'aracne', 'lobizon', 'engendro', 'raigon', 'amasijo', 'encono', 'socavon']);
const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (peek(x, y)) R(x, y, 1, 1, c); };   // solo donde hay cuerpo
const row = (x, y, w, c) => { for (let i = 0; i < w; i++) dot(x + i, y, c); };

// Una herida abierta con las costillas a la vista: rx, ry su medio ancho y su medio alto.
// g: cuántas veces más grande que un animal común es un gigante (world/mutagen.js): las costillas se le ensanchan y se separan igual.
function cage(x, y, rx, ry, lean = 0, g = 1) {
  for (let j = Math.ceil(-ry); j <= ry; j++) { const w = rx * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) + ((j * 7 + Math.round(x)) & 1) * 0.7; for (let i = Math.round(-w); i <= w; i++) dot(x + i, y + j, Math.abs(i) > w - 1 || j < 1 - ry ? MEAT : DEEP); }
  const wide = g > 1.5 ? Math.round(g * 0.85) : 1, step = wide > 1 ? wide * 2 + 1 : rx > 3.4 ? 3 : 2, n = Math.max(2, Math.floor(rx * 2 / step));
  for (let k = 0; k < n; k++) { const X = x + (k - (n - 1) / 2) * step, h = ry * Math.sqrt(Math.max(0.1, 1 - ((X - x) / (rx + 0.6)) ** 2)); for (let j = Math.round(-h + 0.3); j <= h - 0.3; j++) for (let q = 0; q < wide; q++) dot(X + q - (wide >> 1) + lean * (j / ry) + (j > h * 0.35 ? 1 : 0), y + j, j > h * 0.4 || (wide > 2 && q === wide - 1) ? OLD : BONE); }   // cada una baja curvándose hacia adelante
}
const torn = (x, y, r) => { for (let j = Math.ceil(-r); j <= r; j++) { const w = r * Math.sqrt(Math.max(0, 1 - (j / r) ** 2)); for (let i = Math.round(-w * 1.25); i <= w; i++) dot(x + i, y + j, j < -r * 0.3 ? MEAT : RAW); } };   // el pelo, las plumas o las escamas arrancados: la carne viva

// Sobre el tronco, antes de las patas de este lado.
export function flank(B, P, S) {
  const Z = hurt(); if (!Z) return; Z.done = true;
  const k = Z.sp === 'elephant' ? 0.5 : 0.75 + Z.a * 0.8, i = Math.floor(k), f = k - i, x = S[i][0] + (S[i + 1][0] - S[i][0]) * f, y = S[i][1] + (S[i + 1][1] - S[i][1]) * f, r = S[i][2], long = Math.hypot(S[3][0] - S[0][0], S[3][1] - S[0][1]);
  const g = GIANT.has(Z.sp) ? (P.k ?? 1) ** 2 : 1; Z.hole = [x, y + r * 0.06, Math.min(r * 1.05, long * 0.3), r * 0.62];   // hole: lo que quede ahí adentro no se dibuja (los bultos del coloso)
  if (r > 2.1) cage(...Z.hole, 0, g); else torn(x, y, r * 0.55);
  if (r > 2.6) { const q = S[Z.b < 0.5 ? 0 : 3]; torn(q[0] + (Z.c - 0.5) * r * 0.7, q[1] - q[2] * 0.62, r * 0.32); }
}
// Encima de todo menos la cabeza: el anca o la paleta de adelante, pelada; y lo propio de cada especie.
export function over(B, P) {
  const Z = hurt(); if (!Z) return;
  const near = B.legs.filter((L, i) => P.legs[i].near && !P.legs[i].pillar), L = near[Math.floor(Z.d * near.length)], w = P.legs[0].m ?? P.legs[0].w ?? 2;
  if (L && w > 2.4) torn(L.top[0] - 0.4, L.top[1] + P.legs[0].a * 0.35, Math.min(2, w * 0.27));
  if (P.legs.length === 2) { const [a, b] = [B.spine[1], B.spine[2]]; torn((a[0] + b[0]) / 2 + (Z.c - 0.5) * 2, (a[1] + b[1]) / 2 - 0.3, Math.max(1, P.r[2] * 0.42)); dot((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, BONE); }   // el ave: el ala desplumada, con el hueso
  const [nx, ny] = B.nb, [hx, hy] = B.head, r = P.neckR;
  if (Z.sp === 'wolf') { const x = (nx + hx) / 2 - 1, y = (ny + hy) / 2 + r * 0.35; torn(x, y, r * 0.62); for (let i = 0; i < 3; i++) dot(x - 1.6 + i * 1.5, y - 0.6 + i * 0.2, BONE); }   // el cogote abierto, con las vértebras
  if (Z.sp === 'bear' && L) { const [x, y] = B.spine[3]; for (let i = 0; i < 3; i++) { line(x - 3.4 + i * 2, y - 2.6, x - 4.6 + i * 2, y + 1.8, i === 1 ? RAW : MEAT, 1); } }   // tres zarpazos en el hombro
  if (Z.sp === 'lion') { const m = P.sex === 'M' && !P.baby, x = nx - (m ? 2.2 : 0.5), y = ny; torn(x, y + (m ? 1.6 : 0.6), m ? 2.2 : 1.7); if (m) { torn(x - 1.4, y - 3, 1.5); dot(x, y + 1, BONE); dot(x + 1, y + 2, BONE); } }   // la melena arrancada a mechones
}
// La cara, después de dibujarla: el hocico pelado hasta el hueso en los que más se ven.
export function face(B, P, x, y, a) {
  const Z = hurt(); if (!Z) return; const sn = P.head.snout, k = P.baby ? 0.68 : 1, c = Math.cos(a), s = Math.sin(a), at = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  if (Z.sp === 'bear') { for (const [u, v, q] of [[0.4, -2, OLD], [1.4, -1.8, BONE], [2.4, -1.2, BONE], [3.4, -0.7, BONE], [4.2, -0.4, OLD], [0.2, -1, BONE], [3, 0.2, MEAT], [4, 0.6, MEAT]]) dot(...at(u * k, v * k), q); }   // media calavera
  if ((Z.sp === 'wolf' || Z.sp === 'bear' || Z.sp === 'lion') && sn) { const n = Math.round(sn[2] * k); for (let i = 0; i < n; i++) dot(...at(sn[0] + i + 0.4, sn[1] + sn[4] * 0.45 - B.gape * 0.8), i & 1 ? MEAT : BONE); }   // sin labio: los dientes siempre a la vista
  if (Z.sp === 'elephant') {
    const q = (P.k ?? 1) ** 2 / 2, T = B.tk ?? [3, 21, 4, 9, 2.5], open = T[4] / 6, ex = x - (4.4 + 2.2 * open) * q, ey = y + 1.6 * q, rx = (5.4 + 3.2 * open) * q, ry = (8.8 + open) * q;
    for (const [u, v, h] of [[-0.95, 0.1 + Z.a * 0.3, 1.9], [-0.55, 0.95, 1.7], [-0.75, -0.6, 1.2]]) { const X = ex + rx * u, Y = ey + ry * v; voval(X, Y, h * q + 0.6, h * q + 0.4, P.col.belly, { plain: true }); for (let i = -1; i < 2; i++) dot(X + (1.4 * q + 0.8), Y + i * q, MEAT); }   // la oreja comida por el borde
    torn(x + 6.6 * q, y + 7.4 * q, 1.7 * q); torn(x + 1 * q, y - 5 * q, 1.8 * q); dot(x + 1 * q, y - 5 * q, BONE);
  }
}
// La serpiente, vista de arriba: un tramo sin piel, con el espinazo y las costillas. S: los puntos del cuerpo [x, y, radio].
export function spineBare(S) {
  const Z = hurt(); if (!Z) return; Z.done = true; const n = S.length, from = Math.floor(n * (0.24 + Z.a * 0.26)), to = Math.min(n - 2, from + Math.floor(n * 0.17));
  const seen = new Set(); for (let i = from; i <= to; i += 0.5) { const k = Math.floor(i), A = S[k], B = S[k + 1], x = A[0] + (B[0] - A[0]) * (i - k), y = A[1] + (B[1] - A[1]) * (i - k), l = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, ax = -(B[1] - A[1]) / l, ay = (B[0] - A[0]) / l;
    for (let v = -A[2] * 0.8; v <= A[2] * 0.8; v += 0.5) { const X = Math.floor(x + ax * v), Y = Math.floor(y + ay * v), id = X * 512 + Y; if (Math.abs(v) < 0.6) { seen.add(id); dot(X, Y, BONE); } else if (!seen.has(id)) dot(X, Y, k % 3 === 0 ? OLD : k === from || k === to ? MEAT : DEEP); } }
}
// Los que no se arman con body.js: la herida va en lo más gordo de la silueta. buf: lo pintado, w × h; X0, Y0: dónde empieza.
export function blobHurt(buf, BW, w, h) {
  let best = 0, bx = 0, by = 0, area = 0, x0 = w, x1 = 0; const top = [], bot = [];
  for (let x = 0; x < w; x++) { let run = 0, st = 0, m = 0, mt = 0; for (let y = 0; y <= h; y++) { if (y < h && buf[y * BW + x]) { if (!run) st = y; run++; area++; } else { if (run > m) { m = run; mt = st; } run = 0; } } top[x] = mt; bot[x] = m; if (m) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); } }
  if (area < 70) return;
  const mid = (x0 + x1) / 2; for (let x = x0; x <= x1; x++) { const v = bot[x] * (1 - Math.abs(x - mid) / (x1 - x0 + 1)); if (v > best) { best = v; bx = x; by = top[x] + bot[x] * 0.5; } }
  const Z = hurt(), t = bot[bx], r = Math.min(4.6, t * 0.26, (x1 - x0) * 0.2);
  if (r < 1.4) torn(bx, by, Math.max(1, r)); else cage(bx - 1 + Z.a * 2, by, r * 1.25, r);
}
HURTS.blob = blobHurt; HURTS.isRaw = isRaw;
