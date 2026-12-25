import { MinHeap } from '../core/heap.js';
import { solidCost } from '../world/solid.js';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const open = new MinHeap();
let g = null, came = null, stamp = null, gen = 0;
// Las llamas: pisarlas cuesta carísimo (solo si no hay otra salida) y pasar pegado, bastante. Se arma una vez por estado del fuego.
let heat = null, heatOf = null, heatN = 0, heatAt = -1;
function heatMap(grid) {
  const L = grid.fireList;
  if (!L?.length) return null;
  if (heatOf === L && heatN === L.length && heatAt === (grid.tickNow ?? 0) >> 3) return heat;
  heat = new Map(); heatOf = L; heatN = L.length; heatAt = (grid.tickNow ?? 0) >> 3;
  for (const i of L) if (grid.fire[i]) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * grid.w + dx, c = dx || dy ? 3 : 40; if ((heat.get(j) ?? 0) < c) heat.set(j, c); }
  return heat;
}

// A* sobre la cuadrícula con 8 direcciones. Devuelve [[x,y], ...] sin la casilla de origen, o null.
// gates: puede cruzar puertas. adjacent: basta con llegar al lado del destino (para alcanzar a otro animal).
export function findPath(grid, fx, fy, tx, ty, { adjacent = false, maxNodes = 3000, gates = true } = {}) {
  const W = grid.w, N = grid.w * grid.h;
  if (!g || g.length !== N) { g = new Float32Array(N); came = new Int32Array(N); stamp = new Uint32Array(N); gen = 0; }
  gen++;
  const idx = (x, y) => y * W + x;
  const h = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return dx + dy - 0.586 * Math.min(dx, dy); };
  const reached = (x, y) => (adjacent ? Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1 : x === tx && y === ty);
  if (!adjacent && !grid.passable(tx, ty, gates)) return null;
  open.clear();
  const s = idx(fx, fy);
  stamp[s] = gen; g[s] = 0; came[s] = -1;
  open.push(s, h(fx, fy));
  let seen = 0;
  const hot = heatMap(grid), solid = solidCost(grid), goal = grid.inside?.(tx, ty) ? idx(tx, ty) : -1;   // piedras, árboles, casas...: se rodean (world/solid.js)
  while (open.size && seen++ < maxNodes) {
    const cur = open.pop(), cx = cur % W, cy = (cur / W) | 0;
    if (reached(cx, cy)) return rebuild(cur, s, W);
    const gc = g[cur];
    for (const [dx, dy, d] of DIRS) {
      const nx = cx + dx, ny = cy + dy, cost = grid.cost(nx, ny, gates);
      if (cost === Infinity) continue;
      if (dx && dy && (!grid.passable(cx + dx, cy, gates) || !grid.passable(cx, cy + dy, gates))) continue;   // no cortar esquinas
      const n = idx(nx, ny), ng = gc + d * (cost + (hot?.get(n) ?? 0) + (solid && n !== goal ? solid(n) : 0));
      if (stamp[n] === gen && ng >= g[n]) continue;
      stamp[n] = gen; g[n] = ng; came[n] = cur;
      open.push(n, ng + h(nx, ny));
    }
  }
  return null;
}

// Escapar del fuego: de todos los lugares a los que puede llegar, el más barato (sin pisar llamas si se puede) que esté a salvo.
// safe(x, y): cuán lejos del fuego queda (casillas). Devuelve el camino, o null si no se puede mover.
export function escapePath(grid, fx, fy, safe, { maxNodes = 700, want = 5, gates = true } = {}) {
  const W = grid.w, hot = heatMap(grid), solid = solidCost(grid), G = new Map(), C = new Map(), s = fy * W + fx, q = new MinHeap();
  let best = -1, bs = -Infinity, seen = 0;
  const burning = !!grid.fire?.[s], X = new Set();                      // X: a los que solo se llega cruzando llamas
  let calm = s, cs = safe(fx, fy) * 3;                                    // el mejor lugar sin cruzarlas (puede ser donde está)
  G.set(s, 0); C.set(s, -1); q.push(s, 0);
  while (q.size && seen++ < maxNodes) {
    const cur = q.pop(), cx = cur % W, cy = (cur / W) | 0, gc = G.get(cur), f = safe(cx, cy);
    if (!X.has(cur) && cur !== s && f * 3 - gc * 0.15 > cs) { cs = f * 3 - gc * 0.15; calm = cur; }
    if (cur !== s) {
      if (f >= want) { best = cur; break; }
      const v = f * 3 - gc * 0.15; if (v > bs && !grid.fire?.[cur]) { bs = v; best = cur; }   // si no hay ninguno a salvo del todo, el menos malo
    }
    for (const [dx, dy, d] of DIRS) {
      const nx = cx + dx, ny = cy + dy, cost = grid.cost(nx, ny, gates);
      if (cost === Infinity || (dx && dy && (!grid.passable(cx + dx, cy, gates) || !grid.passable(cx, cy + dy, gates)))) continue;
      const n = ny * W + nx, ng = gc + d * (cost + (hot?.get(n) ?? 0) + (solid?.(n) ?? 0));
      if (G.has(n) && ng >= G.get(n)) continue;
      G.set(n, ng); C.set(n, cur); q.push(n, ng); if (X.has(cur) || grid.fire?.[n]) X.add(n); else X.delete(n);
    }
  }
  if (!burning && (best < 0 || X.has(best)) && safe(calm % W, (calm / W) | 0) >= 1.5) best = calm;   // rodeado, pero en un claro: mejor esperar ahí que cruzar el fuego
  if (best < 0) return null;
  const path = [];
  for (let c = best; c !== s && c !== -1; c = C.get(c)) path.push([c % W, (c / W) | 0]);
  return path.reverse();
}

function rebuild(end, start, W) {
  const path = [];
  for (let c = end; c !== start && c !== -1; c = came[c]) path.push([c % W, (c / W) | 0]);
  return path.reverse();
}
