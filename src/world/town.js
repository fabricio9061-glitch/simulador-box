import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { BUILD, placePlan, demolish } from './build.js';
import { ROAD } from './roads.js';
import { carveDens, carveRock, onRock } from './ground.js';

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

// Campos de cultivo y corrales de la aldea: la muralla los encierra, no solo a las casas.
const FIELD_REACH = 32;
function fieldTiles(grid, village) {
  const [cx, cy] = village.center, W = grid.w, out = [];
  const near = i => Math.hypot(i % W - cx, ((i / W) | 0) - cy) <= FIELD_REACH;
  for (const i of grid.farmList) if (near(i) && Math.max(0, grid.terr?.[i] ?? 0) === (village.id ?? 0)) out.push(i);   // solo los de esta aldea
  for (const pen of grid.pens ?? []) if (near(pen.gate)) for (const i of pen.tiles) out.push(i), out.push(pen.gate);
  return out;
}

// Muralla: rodea TODO el pueblo (casas, talleres y lo que haya entre medio) con una forma redondeada y cerrada.
// Se toma la envolvente convexa de un círculo alrededor de cada edificio; los campos de afuera quedan afuera,
// los de adentro adentro, y el agua cuenta como defensa natural (la muralla no pasa por el agua).
function hull(pts) {
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let k = pts.length - 1; k >= 0; k--) { const p = pts[k]; while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
const insidePoly = (poly, x, y) => {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
};
export function townMask(w, grid, village) {
  const W = grid.w, m = new Uint8Array(W * grid.h), [cx, cy] = village.center, pts = [];
  const ring = (x, y, r) => { for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; pts.push([x + 0.5 + Math.cos(a) * r, y + 0.5 + Math.sin(a) * r]); } };
  ring(cx, cy, 6);
  for (const e of covered(w, grid, village)) { const [x, y] = posOf(w, e), k = w.get(e, 'Structure').kind; ring(x, y, k === 'hut' ? 4 : 4.5); }
  for (const i of fieldTiles(grid, village)) ring(i % W, (i / W) | 0, 1.8);   // campos y corrales también quedan adentro
  const poly = hull(pts);
  let x0 = W, x1 = 0, y0 = grid.h, y1 = 0;
  for (const [x, y] of poly) { x0 = Math.min(x0, Math.floor(x)); x1 = Math.max(x1, Math.ceil(x)); y0 = Math.min(y0, Math.floor(y)); y1 = Math.max(y1, Math.ceil(y)); }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(grid.h - 1, y1 + 1);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (grid.terrainPassable(x, y) && insidePoly(poly, x + 0.5, y + 0.5)) m[y * W + x] = 1;
  const keep = new Set(fieldTiles(grid, village));
  for (const e of covered(w, grid, village)) { const [x, y] = posOf(w, e); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) keep.add((y + dy) * W + x + dx); }
  carveDens(grid, m, [x0, y0, x1, y1], village.center, keep);              // las cuevas quedan del lado de afuera
  carveRock(grid, m, [x0, y0, x1, y1]);                                    // y la montaña también
  const seen = new Uint8Array(m.length);                                   // los recovecos de pasto que quedaron sueltos entre la roca no se amurallan
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const part = [y * W + x];
    if (!m[part[0]] || seen[part[0]]) continue;
    seen[part[0]] = 1;
    for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) { const j = part[k] + d; if (m[j] && !seen[j]) { seen[j] = 1; part.push(j); } }
    if (!part.some(i => keep.has(i))) for (const i of part) m[i] = 0;
  }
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
  // si la montaña parte el pueblo en dos, cada parte cerrada tiene su portón
  const seen = new Set();
  for (const s of ring) {
    if (seen.has(s)) continue;
    const part = [s]; seen.add(s);
    for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) { const j = part[k] + d; if (mask.m[j] && !seen.has(j)) { seen.add(j); part.push(j); } }
    if (part.some(i => gates.has(i))) continue;
    const far = i => Math.hypot(i % W - cx, ((i / W) | 0) - cy), edge = part.filter(i => onRing.has(i) && !grid.blocked[i] && !grid.farm[i]);
    if (edge.length) gates.add(edge.reduce((a, b) => (far(b) < far(a) ? b : a)));
  }
  // tramos viejos que quedaron adentro del pueblo nuevo: se derriban para abrir paso
  let removed = 0;
  for (const i of village.wallTiles ?? []) {
    if (onRing.has(i) || !mask.m[i]) continue;
    if (WALL_KINDS.has(grid.plan[i]) || WALL_KINDS.has(grid.built[i])) { demolish(grid, i % W, (i / W) | 0); removed++; }
  }
  const byRock = i => [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => onRock(grid, i % W + dx, ((i / W) | 0) + dy)));
  let n = 0;
  for (const i of ring) {
    if (grid.farm[i] && byRock(i)) demolish(grid, i % W, (i / W) | 0);          // campo pegado a la montaña: la muralla pasa por su borde
    if (grid.blocked[i]) continue;                                            // un campo que cruza la muralla cede esa casilla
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
  if (village.walled && tick % TICKS_PER_DAY === 0) {                  // una vez por día: ¿quedaron casas o talleres afuera?
    const inside = new Set(village.wallFor ?? []);
    const outside = covered(w, grid, village).filter(e => !inside.has(e));
    const old = new Set(village.wallTiles ?? []), grown = outline(grid, townMask(w, grid, village)).filter(i => !old.has(i)).length;
    if (outside.length || grown > 8) {                        // casas nuevas afuera, o campos y corrales que quedaron afuera
      const r = planWalls(w, grid, village);
      if (r.n) log(village, tick, outside.length ? `El pueblo creció fuera de la muralla: la amplían para cubrir ${outside.length > 1 ? `${outside.length} edificios nuevos` : 'un edificio nuevo'}`
        : 'La aldea amplió la muralla para proteger los campos y el ganado');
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
