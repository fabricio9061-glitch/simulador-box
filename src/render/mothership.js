// La nave nodriza y sus platillos (world/mothership.js), dibujados: la sombra en el suelo, la luz que sube y baja a los que se llevan,
// y el casco con sus luces dando vueltas. Se la ve de arriba y un poco de costado, como a los techos del pueblo: seis tonos de metal
// frío, la luz desde arriba a la izquierda y la cúpula de vidrio. El casco se pinta una sola vez por tamaño; lo que se mueve va encima.
import { tones } from './pixel-light.js';

const METAL = '#8d97b4', DARK = '#4b5476', GLASS = '#5fc4c4', ACCENT = ['#e8b04a', '#e8785a', '#7ac86a', '#b48ae0'];   // cada piloto, su color
const SIZE = { madre: { W: 180, H: 92, cx: 90, cy: 46, rx: 87, ry: 27, dome: [30, 21, 29, 23] }, plato: { W: 48, H: 32, cx: 24, cy: 18, rx: 22, ry: 7.5, dome: [9, 6.4, 13, 8] } };
const hulls = new Map();
function hull(kind, n) {
  const key = kind + n; let c = hulls.get(key); if (c) return c;
  const { W, H, cx, cy, rx, ry, dome: [dx, , dy, dh] } = SIZE[kind], big = kind === 'madre';
  c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), d = g.createImageData(W, H), P = new Uint32Array(d.data.buffer), M = tones(METAL), D = tones(DARK), G = tones(GLASS), A = tones(ACCENT[n]);
  const pick = (T, t) => T[Math.max(0, Math.min(5, Math.round(t)))], thick = big ? 11 : 4;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, r = Math.hypot(u, v), a = Math.atan2(v, u); let col = 0;
    for (let k = thick; k > 0 && !col; k--) {                              // el canto, que se ve abajo: se afina hacia la panza
      const s = 1 - (k / thick) ** 2 * 0.3, U = u / s, V = (y + 0.5 - cy - k) / (ry * s); if (Math.hypot(U, V) < 1) col = pick(D, 3.4 - U * 1.2 - k / thick * 2.6);
    }
    if (r < 1) {
      let t = 3.1 - u * 1.1 - v * 1.1;
      if (r > 0.94) t += v < 0 ? 0.9 : 0.4;                                // el filo
      else if (Math.abs(r - 0.7) < (big ? 0.018 : 0.05)) t -= 1.5;         // las juntas de las chapas
      else if (big && r > 0.72 && Math.abs(Math.sin(a * 9)) < 0.045 / r) t -= 1.1;
      else if (big && r > 0.72 && Math.floor((a + 9) * 9 / Math.PI) % 3 === 0) t -= 0.5;   // algunas, más gastadas
      col = pick(M, t);
      if (r < 0.66 && r > (big ? 0.6 : 0.52)) col = pick(A, 3.2 - u * 1.4 - v);   // la franja del piloto
      if (big && r < 0.6) { const q = r / 0.6; col = pick(M, 3.6 - u * 2.2 - v * 1.8 - (q > 0.93 ? 1.3 : 0)); }
    }
    const e = (x + 0.5 - cx) / dx, f = (y + 0.5 - dy) / (y + 0.5 < dy ? dh : ry * 0.36);   // la cúpula
    const R = Math.hypot(e, f);
    if (R < 1.14 && y + 0.5 >= dy && R >= 1) col = pick(D, 1.6 - e);        // donde se apoya
    if (R < 1) {
      let t = 2.7 - e * 1.5 - f * 1.3 - (R > 0.86 && e > 0 ? 0.8 : 0);
      if (Math.hypot(e + 0.38, (f + 0.45) * 1.3) < 0.2) t = 5; else if (e > 0.2 && Math.abs(R - 0.78) < 0.05) t += 1.2;   // el brillo, y el reflejo de atrás
      col = pick(G, t);
    }
    if (col) P[y * W + x] = col;
  }
  const S = P.slice(), edge = tones('#39406a');                            // el borde: azul hondo, más claro arriba
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (S[y * W + x]) continue; const at = (X, Y) => X >= 0 && Y >= 0 && X < W && Y < H && S[Y * W + X];
    if (at(x, y + 1)) P[y * W + x] = edge[3]; else if (at(x - 1, y) || at(x + 1, y) || at(x, y - 1)) P[y * W + x] = edge[1];
  }
  g.putImageData(d, 0, 0); hulls.set(key, c); return c;
}
export const shipPic = (kind = 'madre', n = 0) => hull(kind, n);

const lerp = (a, b, k) => a + (b - a) * k;
export function drawShips(ctx, grid, cam, tile, vw, vh, ms, tick, alpha, picked) {
  const N = grid.nave; if (!N) return;
  const t = tile * cam.z, p = t / 16;
  const list = N.crafts.filter(C => C.s !== 'dock').map(C => ({ C, S: SIZE[C.kind], x: cam.x + lerp(C.lx, C.x, alpha) * t, y: cam.y + lerp(C.ly, C.y, alpha) * t, z: lerp(C.lz, C.z, alpha) * t }));
  for (const { C, S, x, y, z } of list) {                                  // la sombra: más chica y más clara cuanto más alto
    if (x < -8 * t || x > vw + 8 * t || y < -4 * t || y > vh + 4 * t) continue;
    const k = Math.max(0, 1 - z / t / 22), R = S.rx * (0.55 + 0.4 * k) * p, Q = S.ry * 0.9 * p; ctx.fillStyle = `rgba(20,18,44,${(0.3 * k).toFixed(3)})`;
    const step = Math.max(1, Math.ceil(p)); for (let j = -Q; j < Q; j += step) { const w = Math.sqrt(Math.max(0, 1 - (j / Q) ** 2)) * R; ctx.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2), step); }
  }
  for (const { C, S, x, y, z } of list) {                                  // la luz: un cono con anillos que suben (o bajan, si lo está dejando)
    if (C.beam < 0.03 || x < -4 * t || x > vw + 4 * t || y < -2 * t || y - z > vh + t) continue;
    const big = C.kind === 'madre', step = Math.max(1, Math.round(p)), top = y - z + (S.ry * 0.6) * p, w0 = (big ? 15 : 6) * p, w1 = (big ? 26 : 13) * p, h = Math.max(1, y - top), dir = C.s === 'lower' ? 1 : -1;
    for (let j = 0; j < h; j += step) {
      const k = j / h, w = lerp(w0, w1, k), ring = Math.sin((j / p) * 0.42 - dir * ms / 130) > 0.72 ? 0.16 : 0, a = C.beam * (0.44 - k * 0.14 + ring);
      ctx.fillStyle = `rgba(196,244,236,${a.toFixed(3)})`; ctx.fillRect(Math.round(x - w), Math.round(top + j), Math.round(w * 2), step);
      ctx.fillStyle = `rgba(255,255,240,${(a * 0.55).toFixed(3)})`; ctx.fillRect(Math.round(x - w * 0.5), Math.round(top + j), Math.round(w), step);
    }
    const Q = w1 * 0.34; for (let j = -Q; j < Q; j += step) { const w = Math.sqrt(1 - (j / Q) ** 2) * w1; ctx.fillStyle = `rgba(226,255,240,${(0.42 * C.beam).toFixed(3)})`; ctx.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2), step); }
  }
  for (const { C, S, x: x0, y, z } of list.sort((a, b) => a.z - b.z || a.y - b.y)) {
    const hurt = (C.shake ?? 0) > tick, x = x0 + (hurt ? Math.sin(ms / 22) * 1.5 * p : 0), X = Math.round(x - S.cx * p), Y = Math.round(y - z - S.cy * p), W = Math.ceil(S.W * p), H = Math.ceil(S.H * p);
    if (X > vw || Y > vh || X + W < 0 || Y + H < 0) continue;
    ctx.drawImage(hull(C.kind, C.n), 0, 0, S.W, S.H, X, Y, W, H);
    const m = C.kind === 'madre' ? 18 : 8, q = Math.max(1, Math.round((C.kind === 'madre' ? 3 : 1.6) * p));   // las luces del canto, que dan la vuelta
    for (let i = 0; i < m; i++) {
      const a = i / m * Math.PI * 2 + 0.17, s = Math.sin(a); if (s < 0.02) continue;
      const on = !hurt && (i + Math.floor(ms / 150)) % 3 === 0, lx = x + Math.cos(a) * S.rx * 0.93 * p, ly = y - z + (s * S.ry * 0.95 + (C.kind === 'madre' ? 4 : 1.4)) * p;
      ctx.fillStyle = hurt ? '#6a3a4a' : on ? '#fff6c8' : ACCENT[C.n]; ctx.fillRect(Math.round(lx - q / 2), Math.round(ly - q / 2), q, Math.max(1, Math.round(q * 0.8)));
    }
    if (C === picked) {                                                     // elegida: el borde amarillo de siempre
      ctx.fillStyle = '#f2c94c'; const s = Math.max(1, Math.round(p)), n = Math.ceil(S.rx * p * 0.9);
      for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI, dn = Math.sin(a) > 0; ctx.fillRect(Math.round(x + Math.cos(a) * (S.rx + 2) * p), Math.round(y - z + (Math.sin(a) * (S.ry + 2) + (dn ? (C.kind === 'madre' ? 9 : 3) * Math.sin(a) : 0)) * p), s, s); }
    }
  }
}
// Las luces para la noche (shaders.js y weather.js): [x, y, radio, fuerza].
export function shipLights(grid) {
  const out = [];
  for (const C of grid.nave?.crafts ?? []) { if (C.s === 'dock') continue; const big = C.kind === 'madre'; out.push([C.x, C.y - C.z + (big ? 1 : 0.3), big ? 7 : 2.2, 0.55]); if (C.beam > 0.05) { out.push([C.x, C.y, big ? 4 : 2.6, 0.9 * C.beam]); out.push([C.x, C.y - C.z / 2, big ? 3.6 : 2.2, 0.6 * C.beam]); } }
  return out;
}
