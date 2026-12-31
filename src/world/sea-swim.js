// Moverse por el fondo bajito de la costa: nadar de un lugar a otro rodeando la tierra, y elegir dónde quedarse.
// Lo usan las nutrias marinas (sea-otters.js) y los pulpos (octopus.js).
import { glideTo } from './steer.js';
import { seaAt } from './cold-shore.js';
import { seaBed, seaPath } from './sea-bed.js';
import { dangerAt } from '../ai/mind.js';

// ¿Se llega derecho, con lugar para el cuerpo? (al salir puede estar pegada a la orilla)
export function clear(grid, x0, y0, x1, y1) {
  const L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L / 0.2);
  for (let k = 1; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, u = k / n * L, m = u < 0.6 || L - u < 0.4 ? 0 : 0.22;
    if (!seaAt(grid, x, y) || (m && !(seaAt(grid, x - m, y) && seaAt(grid, x + m, y) && seaAt(grid, x, y - m) && seaAt(grid, x, y + m)))) return false;
  }
  return true;
}
// Nada hasta (tx, ty), rodeando la tierra si hace falta, sin salirse nunca del agua. true: llegó; 'lost': no hay por dónde.
export function swimTo(grid, o, tx, ty, v, turn = 0.09) {
  const wet = (x, y) => seaAt(grid, x, y), key = Math.round(tx * 4) + Math.round(ty * 4) * 10000;
  if (o.wayTo !== key) { o.wayTo = key; o.rub = 0; o.way = clear(grid, o.x, o.y, tx, ty) ? null : seaPath(grid, o.x, o.y, tx, ty) ?? 'no'; }
  if (o.way === 'no') { o.wayTo = null; o.way = null; return 'lost'; }
  while (o.way?.length > 1 && clear(grid, o.x, o.y, o.way[1][0], o.way[1][1])) o.way.shift();
  const p = o.way?.length ? o.way[0] : [tx, ty], x = o.x, y = o.y;
  // Doblando en curva roza la orilla y vuelve al medio de su casilla: si le pasa dos veces, sale derecho; si ni así, por ahí no hay paso.
  if (o.rub > 40) { o.wayTo = null; o.way = null; o.rub = 0; return 'lost'; }
  if (o.rub > 1) {
    const dx = p[0] - x, dy = p[1] - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, v / d), nx = x + dx * k, ny = y + dy * k;
    if (wet(nx, ny)) { o.x = nx; o.y = ny; o.hx = dx / d; o.hy = dy / d; if (Math.abs(dx) > 0.05) o.face = dx > 0 ? 1 : -1; o.sv = v; if (d > v) return false; o.rub = 0; if (o.way?.length > 1) { o.way.shift(); return false; } if (o.way?.length) { o.way = null; return false; } return true; }
  }
  const r = glideTo(o, p[0], p[1], v, turn, wet);
  if (!wet(o.x, o.y)) {                                                  // rozó la orilla: se despega hacia el medio de su casilla
    if (o.sv > 0) o.rub = (o.rub ?? 0) + 1; const cx = Math.floor(x) + 0.5, cy = Math.floor(y) + 0.5, d = Math.hypot(cx - x, cy - y) || 1, k = Math.min(1, v / d); o.x = x + (cx - x) * k; o.y = y + (cy - y) * k; o.sv = 0; if (d < 0.1 && !(o.rub > 1)) { const n = o.rub; o.way = clear(grid, o.x, o.y, tx, ty) ? null : seaPath(grid, o.x, o.y, tx, ty) ?? 'no'; o.rub = n; } return false;
  }
  if (!r) return false;
  if (o.way?.length > 1) { o.way.shift(); return false; }
  if (o.way?.length) { o.way = null; return false; }
  return true;
}
// El mejor lugar cerca para flotar o dormir. like(i, x, y): cuánto le gusta.
export function place(grid, rng, o, r, like) {
  const b = seaBed(grid); let best = null, top = -1e9; if (!b?.open.length) return null;
  for (let n = 0; n < 40; n++) {
    const i = b.open[Math.floor(rng() * b.open.length)], x = i % grid.w + 0.25 + rng() * 0.5, y = ((i / grid.w) | 0) + 0.3 + rng() * 0.4, d = Math.hypot(x - o.x, y - o.y);
    if (d > r || !seaAt(grid, x, y)) continue;
    const s = like(i, x, y, b) - (o.ex != null ? Math.min(4, Math.hypot(o.ex - x, o.ey - y) / 4) : 0) - d * 0.12 - dangerAt(o, x, y, 0) * 3 + rng() * 0.6; if (s > top) { top = s; best = [x, y]; }
  }
  return best;
}
// Lo mismo, buscando alrededor de él: `place` prueba lugares de toda la costa y, con un paso corto, casi nunca acierta uno que quede cerca.
export function placeNear(grid, rng, o, r, like) {
  const b = seaBed(grid); let best = null, top = -1e9; if (!b?.open.length) return null;
  for (let n = 0; n < 40; n++) {
    const a = rng() * 6.283, q = r * Math.sqrt(rng()), x = o.x + Math.cos(a) * q, y = o.y + Math.sin(a) * q, X = Math.floor(x), Y = Math.floor(y), i = Y * grid.w + X;
    if (!grid.inside(X, Y) || !(b.far[i] >= 2 && b.far[i] <= 4) || !seaAt(grid, x, y)) continue;
    const s = like(i, x, y, b) - (o.ex != null ? Math.min(4, Math.hypot(o.ex - x, o.ey - y) / 4) : 0) - q * 0.12 - dangerAt(o, x, y, 0) * 3 + rng() * 0.6; if (s > top) { top = s; best = [x, y]; }
  }
  return best;
}
