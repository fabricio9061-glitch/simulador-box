import { finishSteps } from '../core/slices.js';
// La forma de los corrales: redondeada y despareja, cada uno distinto, como una cerca hecha a ojo siguiendo el terreno. Antes eran todos
// el mismo rectángulo. La cerca se cierra por los lados (nunca solo en diagonal), así no se escapa nadie por una esquina; que se vea
// curva y no en escalones es cosa del dibujo (render/walls.js).
import { BUILD } from './build.js';
import { hash } from '../core/rng.js';
import { canPasture, nearDen } from './ground.js';
import { detectPens } from './ranch.js?v=941';
import { fellYard, yardOf } from './pen-yard.js';
import { keptAt } from './kept.js?v=941';

const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], ROUND = [...SIDES, [1, 1], [1, -1], [-1, 1], [-1, -1]];
const K = (x, y) => (y + 50) * 100 + x + 50, XY = k => [k % 100 - 50, ((k / 100) | 0) - 50];
const grown = set => { const out = new Set(); for (const k of set) { const [x, y] = XY(k); for (const [a, b] of ROUND) { const j = K(x + a, y + b); if (!set.has(j)) out.add(j); } } return out; };

// De lo de adentro, la forma entera: { inside, ring, air, gates }, en casillas alrededor del centro. null si la cerca quedaría con nudos.
function shapeOf(inside) {
  const ring = grown(inside), gates = [];
  for (const k of ring) {
    const [x, y] = XY(k), on = SIDES.map(([a, b]) => ring.has(K(x + a, y + b)));
    if (on.filter(Boolean).length !== 2) return null;
    if (on[0] !== on[1]) continue;                                            // una esquina: ahí no va la puerta
    const out = SIDES.find(([a, b]) => !ring.has(K(x + a, y + b)) && !inside.has(K(x + a, y + b)));
    if (out) gates.push([x, y, out[0], out[1]]);
  }
  const walk = [[...ring][0]], seen = new Set(walk);                           // una sola vuelta, sin islas
  for (const k of walk) { const [x, y] = XY(k); for (const [a, b] of SIDES) { const j = K(x + a, y + b); if (ring.has(j) && !seen.has(j)) { seen.add(j); walk.push(j); } } }
  if (seen.size !== ring.size || SIDES.some(([a, b]) => !gates.some(g => g[2] === a && g[3] === b))) return null;
  return { inside: [...inside].map(XY), ring: [...ring].map(XY), air: [...grown(new Set([...inside, ...ring]))].map(XY), gates };
}
const shapes = {};
export function penShapes(small = false) { return shapes[small] ?? finishSteps(penShapes.parts(small)); }
penShapes.parts = function* (small = false) {                                     // small: para cuando no hay un claro grande
  if (shapes[small]) return shapes[small];
  const seen = new Set(), out = [], [from, to] = small === 'tiny' ? [11, 14] : small ? [15, 20] : [21, 28];   // tiny: entre la playa, el campo y las casas casi nunca queda un claro grande, y el pueblo se quedaba sin animales
  if (small === true) out.push(shapeOf(new Set([-1, 0, 1, 2].flatMap(y => [-2, -1, 0, 1, 2].filter(x => Math.abs(x) < 2 || y === 0 || y === 1).map(x => K(x, y))))));   // la que siempre entra donde entraba el rectángulo de antes
  for (let s = 0; s < 600 && out.length < 40; s++) {
    if (s % 4 === 0) yield;
    const r = k => hash(s, k, 377), a = 0.1 + r(1) * 0.14, b = 0.05 + r(2) * 0.12, fa = r(3) * 6.28, fb = r(4) * 6.28, R = (small === 'tiny' ? 1.7 : small ? 2.2 : 2.75) + r(5) * 0.4, ox = r(6) - 0.5, oy = r(7) - 0.5, set = new Set();
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const t = Math.atan2(y - oy, x - ox); if (Math.hypot((x - ox) / 1.08, y - oy) < R * (1 + a * Math.cos(2 * t + fa) + b * Math.cos(3 * t + fb))) set.add(K(x, y)); }
    const key = [...set].join(); if (set.size < from || set.size > to || seen.has(key)) continue;
    seen.add(key); const f = shapeOf(set); if (f) out.push(f);
  }
  shapes[small] = out;    // no publicar la lista a medio armar
  return out;
}
// Tierra donde puede ir una parte de un corral nuevo.
export function penFree(grid, x, y) {
  if (!grid.inside(x, y) || !grid.terrainPassable(x, y)) return false;
  const i = y * grid.w + x;
  return canPasture(grid, x, y) && !nearDen(grid, x, y) && !keptAt(grid, x, y) && !grid.blocked[i] && !grid.built[i] && !grid.plan[i] && grid.farm[i] === 0 && !(grid.road?.[i] > 1) && grid.street?.[i] !== 2;
}
// El aire de alrededor de la cerca: ahí sí puede pasar un camino.
const airFree = (grid, x, y) => { const i = y * grid.w + x; return grid.road?.[i] > 1 && grid.street?.[i] !== 2 ? grid.passable(x, y) && !grid.plan[i] && !grid.farm[i] : penFree(grid, x, y); };
// Una forma que entre con el centro en (x, y), con una casilla de aire alrededor, o null. La primera que prueba depende del lugar.
export function fitPen(grid, x, y, free = penFree, tries = 6, small = false) {
  const all = penShapes(small), air = free === penFree ? airFree : free;
  for (let k = 0; k < Math.min(tries, all.length); k++) {
    const f = all[(Math.floor(hash(x, y, 378) * all.length) + k) % all.length], ok = ([a, b]) => free(grid, x + a, y + b);
    if (f.inside.every(ok) && f.ring.every(ok) && f.air.every(([a, b]) => air(grid, x + a, y + b))) return f;
  }
  return null;
}
// La puerta: en un tramo derecho y del lado del pueblo.
export function penGate(f, x, y, [cx, cy]) {
  const d = Math.hypot(cx - x, cy - y) || 1, score = ([a, b, ox, oy]) => (ox * (cx - x) + oy * (cy - y)) / d * 3 - Math.abs(a * oy) * 0.3 - Math.abs(b * ox) * 0.3;
  return f.gates.reduce((m, g) => (score(g) > score(m) ? g : m));
}
export const penTiles = (grid, f, x, y) => { const at = ([a, b]) => (y + b) * grid.w + x + a, inside = f.inside.map(at), ring = f.ring.map(at); return { inside, ring, yard: yardOf(grid.w, inside, ring) }; };

// Al abrir una partida: los corrales de antes de la v382, todos de 7 por 6, toman una forma de las nuevas en el mismo lugar, con sus
// animales y sus huevos adentro. Si alrededor no hay lugar, al menos pierden las cuatro esquinas.
export function roundPens(w, grid, villages) {
  detectPens(grid); grid.pensVersion = grid.buildVersion;
  const W = grid.w; let n = 0;
  for (const p of [...grid.pens]) {
    const xs = p.tiles.map(i => i % W), ys = p.tiles.map(i => (i / W) | 0), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (p.tiles.length !== 20 || x1 - x0 !== 4 || y1 - y0 !== 3) continue;
    const old = new Set(); let wood = true;
    for (let y = y0 - 1; y <= y1 + 1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) { const i = y * W + x; old.add(i); if ((x < x0 || x > x1 || y < y0 || y > y1) && grid.built[i] !== BUILD.FENCE && grid.built[i] !== BUILD.GATE) wood = false; }
    if (!wood) continue;                                                      // comparte pared con otra cosa: queda como está
    const free = (g, x, y) => old.has(y * W + x) || penFree(g, x, y);
    let f = null, cx = x0 + 2, cy = y0 + 1;
    for (const [a, b] of [[0, 0], [0, 1], [1, 0], [-1, 0], [1, 1], [-1, 1], [0, -1]]) if ((f = fitPen(grid, x0 + 2 + a, y0 + 1 + b, free, 40))) { cx += a; cy += b; break; }
    if (!f) {
      const set = new Set(p.tiles.filter(i => !((i % W === x0 || i % W === x1) && (((i / W) | 0) === y0 || ((i / W) | 0) === y1))).map(i => K(i % W - cx, ((i / W) | 0) - cy)));
      f = shapeOf(set); if (!f) continue;
    }
    const near = villages.filter(v => v?.center).sort((a, b) => Math.hypot(a.center[0] - cx, a.center[1] - cy) - Math.hypot(b.center[0] - cx, b.center[1] - cy))[0];
    const g = penGate(f, cx, cy, near?.center ?? [p.gate % W, (p.gate / W) | 0]), t = penTiles(grid, f, cx, cy), into = new Set(t.inside);
    for (const i of old) grid.built[i] = BUILD.NONE;
    for (const i of t.ring) grid.built[i] = BUILD.FENCE;
    grid.built[(cy + g[1]) * W + cx + g[0]] = BUILD.GATE;
    fellYard(grid, t.yard);
    for (const e of w.query('Position')) {
      if (!w.has(e, 'Livestock') && !w.has(e, 'Egg')) continue;
      const q = w.get(e, 'Position'), i = Math.floor(q.y) * W + Math.floor(q.x);
      if (!old.has(i) || into.has(i)) continue;
      const j = t.inside.reduce((m, k) => (Math.hypot(k % W + 0.5 - q.x, ((k / W) | 0) + 0.5 - q.y) < Math.hypot(m % W + 0.5 - q.x, ((m / W) | 0) + 0.5 - q.y) ? k : m));
      q.x = j % W + 0.5; q.y = ((j / W) | 0) + 0.5;
    }
    grid.buildVersion++; n++;
  }
  if (n) { detectPens(grid); grid.pensVersion = grid.buildVersion; }
  return n;
}
