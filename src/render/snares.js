// Las telas de Aracne (world/snares.js), a ras del suelo, y la seda en los que quedaron pegados. Todo punto por punto, al tamaño fino de los animales: hilos claros, casi
// transparentes, con gotitas que brillan. Los hilos largos suben hasta los troncos de donde se agarran. Lo que va encima de cada uno se ordena con él (entity-render.js).
import { TILE } from './terrain-render.js?v=929';
import { halfLong } from '../world/bodies-apart.js';
import { hash } from '../core/rng.js';

const P = 32, HALF = 4.6;                                                 // puntos por casilla; hasta dónde llega el dibujo desde el centro
const PALE = '#eef2fa', DIM = '#c3cad8', DEEP = '#8f97ab';
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
// Una línea de puntos, que cuelga un poco (sag) y puede tener huecos (hole: de 0 a 1).
function thread(g, x0, y0, x1, y1, color, a, sag = 0, hole = 0, seed = 0) {
  const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); g.fillStyle = color; g.globalAlpha = a; let lx = null, ly = null;
  for (let i = 0; i <= n; i++) { const u = i / n, x = Math.round(x0 + (x1 - x0) * u), y = Math.round(y0 + (y1 - y0) * u + sag * 4 * u * (1 - u)); if (x === lx && y === ly) continue; lx = x; ly = y; if (hole && hash(Math.floor(i / 5), seed, 31) < hole) continue; g.fillRect(x, y, 1, 1); }
}
const SEEN = new Map();
// La tela dibujada: cambia de a pasos con lo que lleva tejido y con lo rota que está.
function picture(q) {
  const u = Math.round(q.built * 40) / 40, t = Math.round(q.tear * 8) / 8, key = `${q.id}|${q.x}|${q.y}|${u}|${t}`; const old = SEEN.get(q.id); if (old?.key === key) return old.c;
  const S = Math.ceil(HALF * 2 * P), c = canvas(S, S), g = c.getContext('2d'), o = S / 2, n = q.ties.length, rays = Math.min(n, Math.ceil(u / 0.35 * n)), R = q.r * P, hole = t * 0.7;
  const tip = q.ties.map(([dx, dy, up]) => [o + dx * P, o + (dy - up) * P]), rim = q.ties.map(([dx, dy]) => { const d = Math.hypot(dx, dy) || 1; return [dx / d * R, dy / d * R * 0.82]; });
  g.globalAlpha = 0.1; g.fillStyle = '#1c2430'; for (let k = 0; k < rays; k++) thread(g, o, o + 2, o + rim[k][0], o + rim[k][1] + 2, '#1c2430', 0.16);   // la sombra en el pasto
  for (let k = 0; k < rays; k++) { thread(g, o, o, o + rim[k][0], o + rim[k][1], PALE, 0.72, 0, hole * 0.5, k); thread(g, o + rim[k][0], o + rim[k][1], tip[k][0], tip[k][1], PALE, 0.62, 3, hole * 0.4, k + 40); thread(g, o + rim[k][0], o + rim[k][1] + 1, tip[k][0], tip[k][1] + 2, DIM, 0.3, 4, 0.3, k + 60); }
  if (u >= 0.3) for (let k = 0; k < n; k++) thread(g, o + rim[k][0], o + rim[k][1], o + rim[(k + 1) % n][0], o + rim[(k + 1) % n][1], PALE, 0.6, 0, hole, k + 80);   // el marco
  const turns = 8, done = Math.max(0, (u - 0.35) / 0.65);                 // la espiral, de afuera para adentro
  for (let j = 0; j < turns * n; j++) { const v = j / (turns * n); if (v > done) break; const k = j % n, a = 1 - v * 0.86, b = 1 - (v + 1 / (turns * n)) * 0.86, k2 = (k + 1) % n, x0 = o + rim[k][0] * a, y0 = o + rim[k][1] * a, x1 = o + rim[k2][0] * b, y1 = o + rim[k2][1] * b;
    if (hole && hash(j, q.id, 17) < hole) continue; const mx = (o - (x0 + x1) / 2) * 0.05, my = (o - (y0 + y1) / 2) * 0.05, X = (x0 + x1) / 2 + mx, Y = (y0 + y1) / 2 + my; thread(g, x0, y0, X, Y, j % 3 ? PALE : DIM, 0.5); thread(g, X, Y, x1, y1, j % 3 ? PALE : DIM, 0.5);
    if (hash(j, q.id, 23) < 0.4) { g.globalAlpha = 0.95; g.fillStyle = '#ffffff'; g.fillRect(Math.round(X), Math.round(Y), 1, 1); } }   // una gota de pegamento
  if (u > 0.2) { g.globalAlpha = 0.8; g.fillStyle = PALE; g.fillRect(o - 2, o - 1, 4, 2); g.fillRect(o - 1, o - 2, 2, 4); }
  g.globalAlpha = 1; if (SEEN.size > 60) SEEN.clear(); SEEN.set(q.id, { key, c }); return c;
}
// Las telas del suelo: antes que todos los seres. Cuando alguien tironea, tiembla.
export function drawSnares(ctx, w, cam, grid, vw, vh, ms) {
  const T = TILE * cam.z, now = grid.tickNow ?? 0; let pulled = null;
  for (const q of grid.snares) {
    const x = cam.x + q.x * T, y = cam.y + (q.y + 0.35) * T; if (x < -5 * T || y < -5 * T || x > vw + 5 * T || y > vh + 5 * T) continue;
    pulled ??= new Set([...w.query('Brain')].map(e => w.get(e, 'Brain').silk).filter(s => s && s.wrap < 1).map(s => s.q)); const k = pulled.has(q.id) || now - q.got < 12 ? Math.sin(ms / 28) * 0.8 : 0;
    ctx.drawImage(picture(q), x - HALF * T + k * T / P, y - HALF * T, HALF * 2 * T, HALF * 2 * T);
  }
}
// La seda que vuela: un chorro de hilos que se abre al llegar.
export function drawSilkShots(ctx, cam, grid, ms, alpha = 1) {
  const T = TILE * cam.z, px = Math.max(1, T / P);
  for (const s of grid.silkShots) {
    const u = Math.max(0, Math.min(1, ((grid.tickNow ?? 0) + (alpha < 1 ? alpha : 0) - s.at) / s.n)), at = v => [cam.x + (s.x0 + (s.x1 - s.x0) * v) * T, cam.y + (s.y0 + (s.y1 - s.y0) * v - Math.sin(v * Math.PI) * 0.7) * T];
    for (let k = -2; k <= 2; k++) for (let i = 0; i < 26; i++) { const v = u * i / 25, [x, y] = at(v), w = k * (1.5 + 5 * v * u) + Math.sin(i * 0.9 + k + ms / 70); ctx.globalAlpha = 0.35 + 0.6 * v; ctx.fillStyle = k % 2 ? DIM : PALE; ctx.fillRect(Math.round(x), Math.round(y + w * px), Math.ceil(px * 1.6), Math.ceil(px)); }
  }
  ctx.globalAlpha = 1;
}
const COCOON = new Map();
function cocoon(n, seed) {                                                // n: medio largo en puntos
  const key = `${n}|${seed}`; let c = COCOON.get(key); if (c) return c; const h = Math.max(4, Math.round(n * 0.46)), W = n * 2 + 8, H = h * 2 + 6; c = canvas(W, H); const g = c.getContext('2d'), cx = W / 2, cy = H / 2;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - cx) / n, v = (y + 0.5 - cy) / h, fat = 1 - 0.16 * u, r = u * u + (v / fat) ** 2 + (hash(x >> 1, y >> 1, seed) - 0.5) * 0.1; if (r > 1) continue;
    const band = Math.floor((x + y * 1.4 + Math.sin(y * 0.5) * 2) / 3) % 3, back = Math.floor((x - y * 1.1) / 4) % 4 === 0, lit = -v * 0.7 - u * 0.15 + (band === 0 ? 0.28 : 0) - (back ? 0.2 : 0);
    g.fillStyle = r > 0.86 && v > 0 ? '#747c92' : lit > 0.45 ? '#f6f8fd' : lit > 0.08 ? '#dfe4ee' : lit > -0.4 ? '#bcc4d4' : '#969fb4'; g.fillRect(x, y, 1, 1);
  }
  for (let k = 0; k < 7; k++) { const a = hash(k, seed, 3) * 6.28, x = cx + Math.cos(a) * n * 0.92, y = cy + Math.sin(a) * h * 0.9; thread(g, x, y, x + Math.cos(a) * 4, y + Math.abs(Math.sin(a)) * 3, DIM, 0.8); }
  g.globalAlpha = 1; COCOON.set(key, c); return c;
}
const long = (w, e) => Math.min(1.6, halfLong(w, e) * 1.25 + 0.16);
// El envuelto: un capullo del largo de su cuerpo. Si sigue vivo, se sacude de a ratos.
export function drawCocoon(ctx, w, e, p, cam, ms, picked) {
  const T = TILE * cam.z, n = Math.max(6, Math.round(long(w, e) * P)), c = cocoon(n, e % 5), dead = w.has(e, 'Carcass'), eaten = dead ? 1 - Math.min(1, w.get(e, 'Carcass').meat / (w.get(e, 'Carcass').full ?? Math.max(w.get(e, 'Carcass').meat, 1))) : 0, k = T / P;
  const jerk = !dead && (ms / 1000 + e * 0.37) % 3.4 < 0.5 ? Math.sin(ms / 34) : 0, W = c.width * k, H = c.height * k * (1 - 0.45 * eaten), x = cam.x + p.x * T, y = cam.y + (p.y + 0.4) * T;
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(Math.round(x - W * 0.42), Math.round(y - 2 * k), Math.round(W * 0.86), Math.ceil(3 * k));
  if (picked) { ctx.fillStyle = '#ffe28a'; ctx.fillRect(Math.round(x - W * 0.4), Math.round(y + 2 * k), Math.round(W * 0.8), Math.ceil(k)); }
  ctx.save(); ctx.translate(Math.round(x + jerk * k), Math.round(y)); ctx.rotate(jerk * 0.03); ctx.drawImage(c, -W / 2, -H, W, H); ctx.restore();
}
// Las hebras encima del que está pegado o a medio envolver: del suelo al cuerpo, y las vueltas que ya le dio.
export function drawStrands(ctx, w, e, p, cam, S, ms) {
  const c = typeof e === 'number' ? null : e, T = TILE * cam.z, k = Math.max(1, T / P), hl = c ? 0.22 : halfLong(w, e), tall = Math.min(1.1, c ? 0.3 : w.has(e, 'Person') ? 0.85 : hl * 1.7), x = cam.x + p.x * T, y = cam.y + (p.y + 0.35) * T, id = c ? c.e ?? 0 : e, q = Math.sin(ms / 45) * 0.8 * k;
  const line = (x0, y0, x1, y1, col, a) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / k)); ctx.fillStyle = col; ctx.globalAlpha = a; for (let i = 0; i <= n; i++) ctx.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), Math.ceil(k), Math.ceil(k)); };
  for (let i = 0; i < 7; i++) { const a = hash(i, id, 4), b = hash(i, id, 6), s = i % 2 ? 1 : -1; line(x + s * (hl + 0.12 + a * 0.3) * T, y + (b - 0.6) * 0.25 * T, x + s * hl * (0.25 + 0.5 * b) * T + q, y - tall * (0.15 + 0.6 * a) * T, PALE, 0.85); }
  const turns = 2 + Math.round(S.wrap * 13); for (let i = 0; i < turns; i++) { const v = S.wrap > 0 ? (i + 0.5) / 15 : 0.3 + i * 0.25, yy = y - tall * v * T, hw = (w && !c && w.has(e, 'Person') ? 0.24 : hl) * (0.9 - 0.25 * v); line(x - hw * T + q, yy, x + hw * T + q, yy - 0.09 * T * (i % 2 ? 1 : -1), i % 3 ? PALE : DIM, 0.92); if (S.wrap > 0) line(x - hw * T + q, yy + k, x + hw * T + q, yy + k - 0.09 * T * (i % 2 ? 1 : -1), DEEP, 0.5); }
  ctx.globalAlpha = 1;
}
