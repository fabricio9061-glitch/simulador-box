import { MinHeap } from '../core/heap.js';
import { solidCost } from '../world/solid.js';
import { openWay, who } from '../world/height.js';
import { shun } from './shook.js?v=942';

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];
// El relieve: lo que cuesta ir de la casilla i a su vecina número k. Un paredón no se cruza (salvo quien trepa, despacio); una
// cuesta arriba pesa según quién la sube. El que está parado en mal lugar puede salir para cualquier lado.
const rise = (H, i, k) => {
  if (!(H.edge[i] >> k & 1)) return who.climb ? 6 : H.cliff[i] ? 2 : Infinity;
  const g = H.up.get(i); return g ? Math.max(0, g[0] * DIRS[k][0] + g[1] * DIRS[k][1]) * 2.5 * who.steep : 0;
};
const corner = (grid, x, y, gates) => grid.passable(x, y, gates) || (grid.inside?.(x, y) && !!grid.height?.cliff[y * grid.w + x]);   // junto a un paredón ya se miró punto por punto
const open = new MinHeap();
let shut = null, done = null;                                                          // con qué costo ya se miró cada casilla: si sale otra vez de la cola sin haber mejorado, se saltea
let g = null, came = null, stamp = null, gen = 0;
// Lo que cuesta cada casilla, guardado mientras dura una búsqueda (cada una se pregunta desde sus ocho vecinas y otra vez por cada esquina).
let price = null, bulk = null, asked = null;                             // price: el terreno; bulk: el objeto que tiene encima; asked: de qué búsqueda son
const SX = Int8Array.from(DIRS, d => d[0]), SY = Int8Array.from(DIRS, d => d[1]), SD = Float64Array.from(DIRS, d => d[2]);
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
// wade: lo que cuesta cruzar por el agua bajita (world/ford.js). Sin decirlo, lo que le cueste al que está pensando; fuera de una cabeza, no se cruza. El destino siempre es en seco.
export function findPath(grid, fx, fy, tx, ty, opts = {}) {
  if (!opts.adjacent && !grid.passable(tx, ty, opts.gates ?? true)) return null;
  const was = who.wade; who.wade = opts.wade ?? who.canWade;
  try { return search(grid, fx, fy, tx, ty, opts); } finally { who.wade = was; }
}
function search(grid, fx, fy, tx, ty, { adjacent = false, maxNodes = 3000, gates = true }) {
  const W = grid.w, N = grid.w * grid.h;
  if (!g || g.length !== N) { g = new Float32Array(N); done = new Float32Array(N); shut = new Uint32Array(N); came = new Int32Array(N); stamp = new Uint32Array(N); price = new Float64Array(N); bulk = new Float64Array(N); asked = new Uint32Array(N); gen = 0; }
  gen++;
  const idx = (x, y) => y * W + x;
  const h = (x, y) => { const dx = Math.abs(x - tx), dy = Math.abs(y - ty); return dx + dy - 0.586 * Math.min(dx, dy); };
  const T = grid.height && adjacent && !who.climb && grid.inside(tx, ty) && !grid.height.cliff[ty * W + tx] ? grid.height : null, at = T && idx(tx, ty);   // al lado, pero no con un paredón en el medio
  const reached = (x, y) => (adjacent ? Math.max(Math.abs(x - tx), Math.abs(y - ty)) <= 1 && (!T || openWay(grid, T.sx[idx(x, y)], T.sy[idx(x, y)], T.sx[at], T.sy[at])) : x === tx && y === ty);
  open.clear();
  const s = idx(fx, fy);
  stamp[s] = gen; g[s] = 0; came[s] = -1;
  open.push(s, h(fx, fy));
  let seen = 0;
  const steep = grid.height, hot = heatMap(grid.real ?? grid), solid = solidCost(grid.real ?? grid, who.crush), goal = grid.inside?.(tx, ty) ? idx(tx, ty) : -1;   // piedras, árboles, casas...: se rodean (world/solid.js)
  const cliff = grid.inside ? grid.height?.cliff : null, near = steep?.near;
  const ask = n => {
    if (asked[n] === gen) return price[n];
    asked[n] = gen; const c = price[n] = grid.cost(n % W, (n / W) | 0, gates);
    bulk[n] = solid && c !== Infinity && n !== goal ? solid(n) : 0;
    if (shun.on) { const d = Math.hypot(n % W + 0.5 - shun.x, ((n / W) | 0) + 0.5 - shun.y); if (d < shun.r) bulk[n] += shun.k * (1 - d / shun.r) + 1; }   // por ahí anda de quien se escapó: rodea
    return c;
  };
  while (open.size && seen < maxNodes) {
    const cur = open.pop(), cx = cur % W, cy = (cur / W) | 0;
    if (shut[cur] === gen && done[cur] <= g[cur]) continue;
    shut[cur] = gen; done[cur] = g[cur]; seen++;
    if (reached(cx, cy)) return rebuild(cur, s, W);
    const gc = g[cur], hill = near?.[cur];
    for (let k = 0; k < 8; k++) {
      const dx = SX[k], dy = SY[k], nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= W || ny >= grid.h) continue;
      const n = ny * W + nx, slope = hill ? rise(steep, cur, k) : 0;
      if (slope === Infinity) continue;
      const c = ask(n);
      if (c === Infinity) continue;
      if (dx && dy && ((ask(cur + dx) === Infinity && !cliff?.[cur + dx]) || (ask(cur + dy * W) === Infinity && !cliff?.[cur + dy * W]))) continue;   // no cortar esquinas (junto a un paredón ya se miró punto por punto)
      const ng = gc + SD[k] * (c + slope + (hot?.get(n) ?? 0) + bulk[n]);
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
  const W = grid.w, steep = grid.height, hot = heatMap(grid), solid = solidCost(grid), G = new Map(), C = new Map(), s = fy * W + fx, q = new MinHeap();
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
    for (let k = 0; k < 8; k++) {
      const [dx, dy, d] = DIRS[k], nx = cx + dx, ny = cy + dy, slope = steep?.near[cur] ? rise(steep, cur, k) : 0, cost = slope === Infinity ? slope : grid.cost(nx, ny, gates) + slope;
      if (cost === Infinity || (dx && dy && (!corner(grid, cx + dx, cy, gates) || !corner(grid, cx, cy + dy, gates)))) continue;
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
