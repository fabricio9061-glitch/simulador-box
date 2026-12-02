import { MinHeap } from '../core/heap.js';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
const open = new MinHeap();
let g = null, came = null, stamp = null, gen = 0;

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
  while (open.size && seen++ < maxNodes) {
    const cur = open.pop(), cx = cur % W, cy = (cur / W) | 0;
    if (reached(cx, cy)) return rebuild(cur, s, W);
    const gc = g[cur];
    for (const [dx, dy, d] of DIRS) {
      const nx = cx + dx, ny = cy + dy, cost = grid.cost(nx, ny, gates);
      if (cost === Infinity) continue;
      if (dx && dy && (!grid.passable(cx + dx, cy, gates) || !grid.passable(cx, cy + dy, gates))) continue;   // no cortar esquinas
      const n = idx(nx, ny), ng = gc + d * cost;
      if (stamp[n] === gen && ng >= g[n]) continue;
      stamp[n] = gen; g[n] = ng; came[n] = cur;
      open.push(n, ng + h(nx, ny));
    }
  }
  return null;
}

function rebuild(end, start, W) {
  const path = [];
  for (let c = end; c !== start && c !== -1; c = came[c]) path.push([c % W, (c / W) | 0]);
  return path.reverse();
}
