// Las piedras del Socavón (socavon-body.js) y lo que deja al cavar. Cada piedra es de caras planas, como una roca recién partida: la cara que mira al cielo recibe la luz y la que
// mira al suelo queda en sombra, con los mismos seis tonos de todo lo demás (pixel-light.js).
import { put, lens, fine, R } from './rig-kit.js?v=820';
import { tones } from './pixel-light.js?v=820';
import { flesh } from './flesh.js?v=820';

// pts: el contorno, en el sentido de las agujas del reloj · c: el color · o.top: cuánto ocupa la cara de adelante (0 a 0,8) · o.dim: más oscura
export function slab(pts, c, o = {}) {
  if (lens() > 1) { fine(k => slab(pts.map(p => [p[0] * k, p[1] * k]), c, o)); return; }
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, cx = 0, cy = 0; const n = pts.length, T = tones(c), dim = o.dim ?? 0, top = o.top ?? 0.5;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); cx += x / n; cy += y / n; }
  const E = pts.map(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % n], l = Math.hypot(bx - ax, by - ay) || 1, nx = (by - ay) / l, ny = -(bx - ax) / l; return [ax, ay, nx, ny, Math.max(0.01, (ax - cx) * nx + (ay - cy) * ny), T[Math.max(0, Math.min(5, Math.round(2.6 - ny * 1.9 - nx * 0.5) - dim))]]; });
  const front = T[Math.max(0, 3 - dim)];
  for (let j = Math.floor(y0); j <= Math.ceil(y1); j++) for (let i = Math.floor(x0); i <= Math.ceil(x1); i++) {
    const x = i + 0.5, y = j + 0.5; let m = 0, k = 0, out = false;
    for (let q = 0; q < n; q++) { const e = E[q], d = ((x - cx) * e[2] + (y - cy) * e[3]) / e[4]; if (d > 1) { out = true; break; } if (d > m) { m = d; k = q; } }
    if (!out) put(i, j, m < top ? front : E[k][5]);
  }
}
// Una piedra cualquiera de radio r, siempre la misma para el mismo número.
export function rock(x, y, rx, ry, a, c, seed = 1, o) {
  const n = 6 + seed % 2, pts = []; for (let i = 0; i < n; i++) { const h = Math.sin(seed * 12.9 + i * 78.2) * 43758.5, f = 0.84 + 0.2 * (h - Math.floor(h)), b = i / n * Math.PI * 2, u = Math.cos(b) * rx * f, v = Math.sin(b) * ry * f; pts.push([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]); }
  slab(pts, c, o);
}
// Un cristal: dos caras largas y la punta. (x, y): de dónde sale; a: para dónde apunta.
export function crystal(x, y, a, l, r, c, lit) {
  const u = Math.cos(a), v = Math.sin(a), p = (f, s) => [x + u * l * f - v * r * s, y + v * l * f + u * r * s];
  slab([p(0, -0.8), p(0.72, -0.9), p(1, 0), p(0.72, 0)], lit, { top: 0.9 }); slab([p(0, 0), p(0.72, 0), p(1, 0), p(0.72, 0.9), p(0, 0.8)], c, { top: 0.6 });
}
export { flesh, R };
