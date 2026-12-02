import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { BUILD, placePlan, demolish } from './build.js';
import { ROAD } from './roads.js';

// El pueblo crece: con 4 viviendas y 8 habitantes el almacén pasa a ser el ayuntamiento (un castillo en el centro),
// y con 10 habitantes (7 adultos) la aldea traza una empalizada de madera alrededor de todo lo construido, con un portón
// en cada lado y donde la cruzan los caminos de tierra. Con 16 habitantes y piedra guardada, la cambia por muralla de piedra.
const HALL_PEOPLE = 8, WALL_PEOPLE = 14, STONE_PEOPLE = 16, WALL_ADULTS = 10;

function log(village, tick, text) { (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); }
const posOf = (w, e) => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; };

// Muralla con forma de pueblo: cada edificio reclama un círculo de terreno a su alrededor (las casas 4 casillas,
// los campos un poco), se rellenan los huecos y el borde de esa mancha es donde va la empalizada.
// Así la muralla sigue al pueblo en vez de ser un cuadrado, y el agua cuenta como defensa natural.
const REACH = 26;                                             // más lejos que esto del centro no se amuralla
const WALL_KINDS = new Set([BUILD.PALISADE, BUILD.WALL, BUILD.GATE]);
const covered = (w, grid, village) => {
  const [cx, cy] = village.center, out = [];
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), k = st.kind;
    if (k === 'memorial' || k === 'dock' || k === 'pile') continue;
    const [x, y] = posOf(w, e);
    if ((st.village ?? Math.max(0, grid.terr?.[y * grid.w + x] ?? 0)) !== (village.id ?? 0)) continue;   // solo lo de esta aldea
    if (Math.hypot(x - cx, y - cy) <= REACH) out.push(e);
  }
  return out;
};

export function townMask(w, grid, village) {
  const W = grid.w, m = new Uint8Array(W * grid.h), [cx, cy] = village.center;
  let x0 = cx, x1 = cx, y0 = cy, y1 = cy;
  const disc = (x, y, r) => {
    const R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const tx = x + dx, ty = y + dy;
      if (dx * dx + dy * dy > r * r || !grid.inside(tx, ty) || !grid.terrainPassable(tx, ty)) continue;
      m[ty * W + tx] = 1;
      x0 = Math.min(x0, tx); x1 = Math.max(x1, tx); y0 = Math.min(y0, ty); y1 = Math.max(y1, ty);
    }
  };
  disc(cx, cy, 5.5);
  for (const e of covered(w, grid, village)) { const [x, y] = posOf(w, e); disc(x, y, w.get(e, 'Structure').kind === 'hut' ? 4.2 : 4.6); }
  for (const i of grid.farmList) { const x = i % W, y = (i / W) | 0; if (Math.hypot(x - cx, y - cy) <= REACH && Math.max(0, grid.terr?.[i] ?? 0) === (village.id ?? 0)) disc(x, y, 1.6); }
  // rellenar huecos: lo que no se alcanza desde afuera del recuadro queda adentro
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(grid.h - 1, y1 + 1);
  const seen = new Uint8Array(W * grid.h), stack = [];
  for (let x = x0; x <= x1; x++) stack.push(y0 * W + x, y1 * W + x);
  for (let y = y0; y <= y1; y++) stack.push(y * W + x0, y * W + x1);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || m[i]) continue;
    seen[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > x0) stack.push(i - 1); if (x < x1) stack.push(i + 1); if (y > y0) stack.push(i - W); if (y < y1) stack.push(i + W);
  }
  for (let y = y0 + 1; y < y1; y++) for (let x = x0 + 1; x < x1; x++) { const i = y * W + x; if (!m[i] && !seen[i] && grid.terrainPassable(x, y)) m[i] = 1; }
  return { m, box: [x0, y0, x1, y1] };
}

// Casillas de borde: dentro de la mancha y con alguna vecina (también en diagonal) afuera y en tierra firme.
function outline(grid, { m, box: [x0, y0, x1, y1] }) {
  const W = grid.w, out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x;
    if (!m[i]) continue;
    let edge = false;
    for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) {
      const tx = x + dx, ty = y + dy;
      if ((dx || dy) && grid.inside(tx, ty) && !m[ty * W + tx] && grid.terrainPassable(tx, ty)) { edge = true; break; }
    }
    if (edge) out.push(i);
  }
  return out;
}

export function planWalls(w, grid, village) {
  const mask = townMask(w, grid, village), ring = outline(grid, mask), W = grid.w, owner = village.id ?? 0;
  const onRing = new Set(ring), [cx, cy] = village.center;
  // portones: donde un camino de tierra cruza la muralla y, si no hay, uno hacia cada punto cardinal
  const gates = new Set(ring.filter(i => grid.road[i] >= ROAD.DIRT));
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let x = cx, y = cy, hit = -1;
    for (let k = 0; k < REACH + 6 && grid.inside(x, y); k++, x += dx, y += dy) if (onRing.has(y * W + x)) { hit = y * W + x; break; }
    if (hit >= 0 && ![...gates].some(g => Math.hypot(g % W - hit % W, ((g / W) | 0) - ((hit / W) | 0)) < 5)) gates.add(hit);
  }
  // tramos viejos que quedaron adentro del pueblo nuevo: se derriban para abrir paso
  let removed = 0;
  for (const i of village.wallTiles ?? []) {
    if (onRing.has(i) || !mask.m[i]) continue;
    if (WALL_KINDS.has(grid.plan[i]) || WALL_KINDS.has(grid.built[i])) { demolish(grid, i % W, (i / W) | 0); removed++; }
  }
  let n = 0;
  for (const i of ring) {
    if (grid.blocked[i] || grid.farm[i]) continue;
    if (grid.built[i] && !WALL_KINDS.has(grid.built[i])) continue;              // una cerca de corral queda como está
    if (WALL_KINDS.has(grid.built[i]) || WALL_KINDS.has(grid.plan[i])) continue;  // ya hay muralla
    if (placePlan(grid, i % W, (i / W) | 0, gates.has(i) ? BUILD.GATE : BUILD.PALISADE, owner)) n++;
  }
  village.wallTiles = ring;
  village.wallFor = covered(w, grid, village);
  return { n, removed };
}

export function townSystem(w, grid, village, tick) {
  if (!village || tick % 600) return;
  const st = village.storage != null && w.get(village.storage, 'Structure')?.kind !== 'stash' && w.get(village.storage, 'Structure');
  const huts = village.huts.length;
  let people = 0, adults = 0;
  for (const e of w.query('Person', 'Health')) { people++; if (lifeStage(w, e) !== 'young') adults++; }
  if (st && !st.hall && huts >= 4 && people >= HALL_PEOPLE) {
    st.hall = true; st.name = 'Ayuntamiento';
    log(village, tick, 'La aldea levantó su ayuntamiento en el centro');
  }
  if (village.auto === false) return;
  if (!village.walled && huts >= 4 && people >= WALL_PEOPLE && adults >= WALL_ADULTS) {
    village.walled = true;
    if (planWalls(w, grid, village).n) log(village, tick, 'La aldea trazó una empalizada de madera siguiendo la forma del pueblo');
    return;
  }
  if (village.walled && tick % 2400 === 0) {                  // una vez por día: ¿quedaron casas o talleres afuera?
    const inside = new Set(village.wallFor ?? []);
    const outside = covered(w, grid, village).filter(e => !inside.has(e));
    if (outside.length) {
      const r = planWalls(w, grid, village);
      if (r.n) log(village, tick, `El pueblo creció fuera de la muralla: la amplían para cubrir ${outside.length > 1 ? `${outside.length} edificios nuevos` : 'un edificio nuevo'}`);
    }
  }
  const store = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  if (village.walled && !village.stoneWalls && people >= STONE_PEOPLE && (store?.items.stone ?? 0) >= 20) {   // la empalizada pasa a ser de piedra
    village.stoneWalls = true;
    let n = 0;
    for (const i of village.wallTiles ?? []) if (grid.built[i] === BUILD.PALISADE && placePlan(grid, i % grid.w, (i / grid.w) | 0, BUILD.WALL, village.id ?? 0)) n++;
    if (n) log(village, tick, 'La aldea empezó a cambiar la empalizada por una muralla de piedra');
  }
}
