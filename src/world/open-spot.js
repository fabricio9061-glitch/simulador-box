// Lugares despejados: ¿el que se pare acá quedaría pegado al dibujo de algo? La huella de solid.js solo cuida los pies: un bicho chico
// parado detrás de una piedra o contra un cactus queda encimado igual. Acá cuenta el dibujo entero de cada cosa, como en no-overlap.js.
import { hash } from '../core/rng.js';
import { covered } from './drawn-room.js';

// Cuánto ocupa el dibujo, en casillas desde la esquina de la suya: [izquierda, derecha, arriba, abajo].
const TREE = [-0.3, 1.3, -1.85, 1.05], BUSH = [-0.05, 1.05, -0.2, 1], HERB = [-0.1, 1.1, -0.35, 1.05], FLOWER = [0.05, 0.95, 0.1, 1], HILL = [-0.1, 1.1, 0.1, 1.05], DEN = [-0.2, 1.2, 0, 1.05];
const hits = (b, x, y, me, bx, by) => x + me[0] > bx + b[0] && x - me[0] < bx + b[1] && y + me[2] > by + b[2] && y - me[1] < by + b[3];
// me: [medio ancho, alto, cuánto baja del pie] del que se quiere parar en (x, y).
export function openSpot(grid, x, y, me) {
  const X = Math.floor(x), Y = Math.floor(y), W = grid.w, s = grid.map.seed ?? 1;
  if (grid.rocky?.[Y * W + X] || covered(grid, Y * W + X)) return false;
  for (let ty = Y - 2; ty <= Y + 2; ty++) for (let tx = X - 2; tx <= X + 2; tx++) {
    if (!grid.inside(tx, ty)) continue;
    const i = ty * W + tx;
    if (grid.ore?.[i]) {                                                   // la piedra mide dos casillas de ancho y está corrida de la suya (oreFoot, en render/diggings.js)
      const cx = 0.5 + Math.round((hash(tx, ty, s + 78) - 0.5) * 6) / 16, foot = 0.875 + Math.round((hash(tx, ty, s + 80) - 0.5) * 7) / 16;
      if (hits([cx - 1, cx + 1, foot - 1.35, foot + 0.1], x, y, me, tx, ty)) return false;
    }
    const b = grid.tree[i] || grid.treeCutUntil?.[i] ? TREE : grid.bush[i] ? BUSH : grid.herb?.[i] ? HERB : grid.flower?.[i] ? FLOWER : null;
    if (b && hits(b, x, y, me, tx, ty)) return false;
  }
  for (const a of grid.anthills ?? []) if (!a.dead && Math.abs(a.x - x) < 3 && hits(HILL, x, y, me, a.x, a.y)) return false;
  for (const a of grid.burrows ?? []) if (!a.gone && Math.abs(a.x - x) < 3 && hits(DEN, x, y, me, a.x, a.y)) return false;
  return true;
}
// El lugar despejado más cercano a (x, y), a menos de r casillas y por donde ok deje. null si no hay.
export function openNear(grid, x, y, me, r, ok) {
  for (let d = 0.2; d <= r; d += 0.2) for (let k = 0, n = Math.ceil(d * 12); k < n; k++) {
    const a = k / n * Math.PI * 2 + d * 5, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    if (ok(px, py) && openSpot(grid, px, py, me)) return [px, py];
  }
  return null;
}

// ---- caminar entre las cosas sin pasar pegado a ninguna ----
const clearLine = (free, x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.2); for (let k = 1; k < n; k++) if (free(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n) !== 1) return false; return true; };
// El camino de (x0, y0) a (x1, y1), de a media casilla, que rodea los dibujos y solo pasa junto a uno si no hay otra. pass(x, y): si se puede
// pisar. Devuelve los puntos intermedios y la llegada, o null si no encontró cómo.
export function openRoute(grid, x0, y0, x1, y1, me, pass) {
  const seen = new Map(), key = (a, b) => a * 8192 + b;
  const free = (x, y) => (!pass(x, y) ? 0 : openSpot(grid, x, y, me) ? 1 : 2);   // 0: no se pisa · 1: despejado · 2: pegado a algo
  if (clearLine(free, x0, y0, x1, y1)) return [[x1, y1]];
  const at = (a, b) => { const k = key(a, b); let n = seen.get(k); if (!n) seen.set(k, n = { a, b, f: free(a / 2, b / 2), g: Infinity, from: null, done: false }); return n; };
  const far = Math.hypot(x1 - x0, y1 - y0) * 2, first = at(Math.round(x0 * 2), Math.round(y0 * 2)), open = [first], goal = n => Math.hypot(n.a - x1 * 2, n.b - y1 * 2);
  first.g = 0; let end = null;
  for (let turn = 0; open.length && turn < 900; turn++) {
    let bi = 0; for (let k = 1; k < open.length; k++) if (open[k].g + goal(open[k]) < open[bi].g + goal(open[bi])) bi = k;
    const n = open.splice(bi, 1)[0]; n.done = true;
    if (goal(n) < 0.8) { end = n; break; }
    for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) {
      if (!da && !db) continue;
      const m = at(n.a + da, n.b + db); if (m.done || !m.f || goal(m) > far + 8) continue;
      const g = n.g + Math.hypot(da, db) * (m.f === 2 ? 6 : 1); if (g >= m.g) continue;
      if (m.g === Infinity) open.push(m);
      m.g = g; m.from = n;
    }
  }
  if (!end) return null;
  const pts = [[x1, y1]]; for (let n = end.from; n?.from; n = n.from) pts.unshift([n.a / 2, n.b / 2]);
  const way = []; let x = x0, y = y0;                                      // sin zigzag: va derecho hasta donde se ve despejado
  for (let k = 0; k < pts.length;) { let j = k; while (j + 1 < pts.length && clearLine(free, x, y, ...pts[j + 1])) j++; way.push(pts[j]); [x, y] = pts[j]; k = j + 1; }
  return way;
}
