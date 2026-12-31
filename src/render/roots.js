// Las raíces del Raigón (world/roots.js) dibujadas: la tierra que se levanta por donde pasan, los nudos que deja enterrados, y las que suben por las piernas del agarrado. Punto por punto, al
// tamaño fino de los animales, con los tonos de la corteza del cuerpo (raigon-body.js). Lo que va encima de cada uno se ordena con él (entity-render.js).
import { TILE } from './terrain-render.js?v=837';
import { halfLong } from '../world/bodies-apart.js';
import { STAY } from '../world/roots.js?v=837';
import { hash } from '../core/rng.js';

const P = 32, BARK = ['#38281c', '#5c4430', '#7d5f42', '#a3825a'], SOIL = ['#4a3222', '#6a4a30', '#8a6440'];
// Una raíz de w0 a w1 puntos de grueso, por los puntos de L (en pantalla). k: cuánto mide un punto.
function cable(g, L, w0, w1, k, edge = true) {
  let n = 0; const seg = L.slice(1).map((p, i) => { const d = Math.hypot(p[0] - L[i][0], p[1] - L[i][1]) / k; n += d; return d; });
  for (const pass of edge ? [0, 1] : [1]) { let s = 0; seg.forEach((d, i) => { const [x0, y0] = L[i], [x1, y1] = L[i + 1], up = Math.abs(y1 - y0) > Math.abs(x1 - x0), m = Math.max(1, Math.ceil(d)); for (let q = 0; q <= m; q++) { const u = (s + d * q / m) / (n || 1), w = Math.max(1, Math.round(w0 + (w1 - w0) * u)), x = Math.round((x0 + (x1 - x0) * q / m) / k), y = Math.round((y0 + (y1 - y0) * q / m) / k), a = -Math.floor(w / 2);
    if (!pass) { g.fillStyle = BARK[0]; g.fillRect((x + a - 1) * k, (y + a - (up ? 0 : 1)) * k, (up ? w + 2 : 1) * k, (up ? 1 : w + 2) * k); }
    else for (let j = 0; j < w; j++) { const f = w === 1 ? 0.5 : j / (w - 1); g.fillStyle = BARK[f < 0.34 ? 3 : f < 0.75 ? 2 : 1]; if (w > 2 && (Math.floor(u * n) + j) % 7 === 0) g.fillStyle = BARK[1]; if (up) g.fillRect((x + a + j) * k, y * k, k, k); else g.fillRect(x * k, (y + a + j) * k, k, k); } } s += d; }); }
}
const bend = (x0, y0, x1, y1, s, by, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const u = i / n, dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, w = (Math.sin(u * 9 + s) * 0.6 + Math.sin(u * 4.3 + s * 2) * 0.6) * by * Math.sin(u * Math.PI); return [x0 + dx * u - dy / l * w, y0 + dy * u + dx / l * w]; });
// Al ras del suelo: antes que todos los seres.
export function drawRootGround(ctx, grid, cam, vw, vh, alpha = 1) {
  const T = TILE * cam.z, k = Math.max(1, T / P), now = (grid.tickNow ?? 0) + (alpha < 1 ? alpha : 0), to = (x, y) => [cam.x + x * T, cam.y + (y + 0.3) * T], seen = (x, y) => x > -4 * T && y > -4 * T && x < vw + 4 * T && y < vh + 4 * T;
  for (const q of grid.rootKnots ?? []) {
    const [x, y] = to(q.x, q.y - 0.3); if (!seen(x, y)) continue; const live = q.hit || now - (q.got ?? -99) < 20, j = live ? Math.sin(now * 1.9 + q.id) * 1.2 : 0;
    ctx.fillStyle = SOIL[0]; for (let i = 0; i < 16; i++) { const a = hash(i, q.id, 1) * 6.283, r = Math.sqrt(hash(i, q.id, 2)) * 11; ctx.fillRect(Math.round(x + Math.cos(a) * r * k), Math.round(y + Math.sin(a) * r * 0.55 * k), Math.ceil(2 * k), Math.ceil(k)); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + hash(i, q.id, 3), r = 8 + hash(i, q.id, 4) * 6; cable(ctx, bend(x, y, x + Math.cos(a) * (r + j) * k, y + Math.sin(a) * r * 0.55 * k, i + q.id, 3 * k, 5), 2.6, 1, k); }
    cable(ctx, [[x - 3 * k, y + k], [x, y - (3 + (live ? 2 : 0)) * k], [x + 3 * k, y + k]], 3, 2, k);
  }
  for (const r of grid.rootRuns ?? []) {                                    // el lomo de tierra que avanza, con pedazos de raíz asomando
    const u = Math.max(0, Math.min(1, (now - r.at) / r.n)), old = now - r.at - r.n, fade = old > 0 ? Math.max(0, 1 - old / STAY) : 1, A = to(r.x0, r.y0), Z = to(r.x1, r.y1); if (!seen(...A) && !seen(...Z)) continue;
    const full = bend(...A, ...Z, r.s, 0.3 * T, 24), n = Math.max(1, Math.floor(u * 24)), L = full.slice(0, n + 1); ctx.globalAlpha = Math.min(1, fade * 1.6);
    for (let i = 0; i < L.length; i++) for (let j = 0; j < 7; j++) { const h = hash(i * 7 + j, r.s, 5), w = hash(j, i, r.s); ctx.fillStyle = SOIL[j % 3]; ctx.fillRect(Math.round(L[i][0] + (h - 0.5) * 14 * k), Math.round(L[i][1] + (w - 0.45) * 7 * k), Math.ceil((2 + (j & 1)) * k), Math.ceil(k * (1 + (j % 3 === 2 ? 0 : 1)))); }
    for (let i = 1; i + 2 < L.length; i += 4) { const a = L[i], b = L[i + 2]; cable(ctx, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 3 * k], b], 3, 2, k); }
    if (u >= 1 && old < 9) for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + r.s, h = Math.sin(Math.min(1, old / 4) * 1.57) * (old > 5 ? 1 - (old - 5) / 4 : 1), x = Z[0] + Math.cos(a) * 11 * k, y = Z[1] + Math.sin(a) * 5 * k; cable(ctx, bend(x, y, x - Math.cos(a) * 7 * k, y - 20 * h * k, i, 3 * k, 6), 3, 1, k); }   // salen todas juntas y se cierran
    ctx.globalAlpha = 1;
  }
}
// Las que lo tienen agarrado: suben de la tierra y le dan vueltas. Más vueltas y más gruesas cuanto más aprietan.
export function drawGrip(ctx, w, e, p, cam, S, ms, his) {
  const c = typeof e === 'number' ? null : e, T = TILE * cam.z, k = Math.max(1, T / P), hl = c ? 0.2 : halfLong(w, e), man = !c && w.has(e, 'Person'), tall = Math.min(1.1, c ? 0.28 : man ? 0.72 : hl * 1.3), wide = man ? 0.24 : hl * 0.9, x = cam.x + p.x * T, y = cam.y + (p.y + 0.38) * T, id = c ? c.e ?? 0 : e, q = S.still ? 0 : Math.sin(ms / 45) * 0.9 * k, grow = Math.min(1, (0.35 + (S.tight ?? 0.3) * 0.65));
  if (his && S.reel != null && Math.hypot(his.x - p.x, his.y - p.y) > 0.9) { const f = p.x > his.x ? 1 : -1, hx = cam.x + (his.x + f * 0.95) * T, hy = cam.y + (his.y - 0.75) * T; for (const s of [0, 1]) cable(ctx, bend(hx, hy + s * 6 * k, x - f * wide * T, y - (3 + s * 5) * k, id + s, (2 + Math.sin(ms / 70 + s) * 1.5) * k, 14), 4, 2.4, k); }   // tirantes, de sus manos a las piernas del otro
  const legs = 4; for (let i = 0; i < legs; i++) { const s = i % 2 ? 1 : -1, a = hash(i, id, 4); cable(ctx, bend(x + s * (wide + 0.16 + a * 0.2) * T, y + (a - 0.3) * 5 * k, x + s * wide * 0.5 * T + q, y - tall * T * (0.2 + 0.25 * a), i + id, 3 * k, 6), 3, 1.6, k); }
  const turns = Math.round(2 + grow * 4); for (let i = 0; i < turns; i++) { const v = (0.1 + i / 6 * 0.95) * tall, hw = wide * (man ? 1 - v * 0.15 : 0.82), s = i % 2 ? 1 : -1, yy = y - v * T; cable(ctx, [[x - hw * T * s + q, yy + 2 * k], [x + q * 0.6, yy + (i % 3 - 1) * k + 2 * k], [x + hw * T * s + q, yy - 3 * k]], 2.6 + grow, 2, k); }
  if (grow > 0.6) for (const s of [-1, 1]) { const X = Math.round(x + s * wide * 0.8 * T + q), Y = Math.round(y - tall * 0.75 * T); ctx.fillStyle = '#4f8a3e'; ctx.fillRect(X, Y, 2 * k, k); ctx.fillStyle = '#86b84a'; ctx.fillRect(X + (s > 0 ? k : 0), Y - k, k, k); }   // le brotan hojitas
}
