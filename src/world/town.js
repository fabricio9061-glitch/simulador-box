import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { BUILD, placePlan } from './build.js';
import { ROAD } from './roads.js';

// El pueblo crece: con 4 viviendas y 8 habitantes el almacén pasa a ser el ayuntamiento (un castillo en el centro),
// y con 10 habitantes (7 adultos) la aldea traza una empalizada de madera alrededor de todo lo construido, con un portón
// en cada lado y donde la cruzan los caminos de tierra. Con 16 habitantes y piedra guardada, la cambia por muralla de piedra.
const HALL_PEOPLE = 8, WALL_PEOPLE = 10, STONE_PEOPLE = 16, WALL_ADULTS = 7, MARGIN = 2, MAX_SIDE = 40;

function log(village, tick, text) { (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); }
const posOf = (w, e) => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; };

// Rectángulo que encierra viviendas, talleres, almacén y cultivos cercanos al centro.
export function townBounds(w, grid, village) {
  const [cx, cy] = village.center;
  let x0 = cx - 3, x1 = cx + 3, y0 = cy - 3, y1 = cy + 3;
  const add = (x, y, r = 0) => {
    if (Math.abs(x - cx) > MAX_SIDE / 2 || Math.abs(y - cy) > MAX_SIDE / 2) return;
    x0 = Math.min(x0, x - r); x1 = Math.max(x1, x + r); y0 = Math.min(y0, y - r); y1 = Math.max(y1, y + r);
  };
  for (const e of w.query('Structure', 'Position')) {
    const k = w.get(e, 'Structure').kind;
    if (k === 'memorial' || k === 'dock') continue;
    add(...posOf(w, e), k === 'pile' ? 0 : 2);
  }
  for (const i of grid.farmList) add(i % grid.w, (i / grid.w) | 0);
  return [x0 - MARGIN, y0 - MARGIN, x1 + MARGIN, y1 + MARGIN];
}

export function planWalls(w, grid, village) {
  const [x0, y0, x1, y1] = townBounds(w, grid, village);
  const mx = (x0 + x1) >> 1, my = (y0 + y1) >> 1;
  let n = 0;
  const put = (x, y, mid) => {
    if (!grid.inside(x, y)) return;
    const i = y * grid.w + x;
    if (grid.built[i] || grid.plan[i] || grid.blocked[i]) return;
    const gate = mid || grid.road[i] >= ROAD.DIRT;
    if (placePlan(grid, x, y, gate ? BUILD.GATE : BUILD.PALISADE, village.id ?? 0)) n++;
  };
  for (let x = x0; x <= x1; x++) { put(x, y0, x === mx); put(x, y1, x === mx); }
  for (let y = y0 + 1; y < y1; y++) { put(x0, y, y === my); put(x1, y, y === my); }
  return n;
}

export function townSystem(w, grid, village, tick) {
  if (!village || tick % 600) return;
  const st = village.storage != null && w.get(village.storage, 'Structure');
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
    if (planWalls(w, grid, village)) log(village, tick, 'La aldea trazó una empalizada de madera a su alrededor');
    return;
  }
  const store = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  if (village.walled && !village.stoneWalls && people >= STONE_PEOPLE && (store?.items.stone ?? 0) >= 20) {   // la empalizada pasa a ser de piedra
    village.stoneWalls = true;
    let n = 0;
    for (let i = 0; i < grid.built.length; i++) if (grid.built[i] === BUILD.PALISADE && grid.terr?.[i] === (village.id ?? 0) && placePlan(grid, i % grid.w, (i / grid.w) | 0, BUILD.WALL, village.id ?? 0)) n++;
    if (n) log(village, tick, 'La aldea empezó a cambiar la empalizada por una muralla de piedra');
  }
}
