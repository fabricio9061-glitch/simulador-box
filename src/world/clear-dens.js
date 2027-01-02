// Partidas de antes: lo que había quedado encima de una cueva (hasta la v222) o de la montaña (hasta la v255) se corrige al
// cargar. Los campos y las murallas se levantan, el corral que la tapaba se desarma (trazan otro), los edificios se mudan a
// otro lugar del pueblo, y el pozo y la plaza se vuelven a hacer donde corresponde. El castillo o el campamento que tenía los
// pies en el agua (hasta la v267) se corre al claro libre más cercano.
import { BUILD, demolish } from './build.js';
import { onCave, onRock, rockIn, buildingTiles } from './ground.js';
import { campNear } from './camp-spot.js';
import { waterIn, CASTLE, HOUSE } from './dry-land.js';
import { planWalls } from './town.js';
import { hutSite } from './housing.js';
import { onCastle } from './townplan.js';
import { drawings } from './drawn-room.js';

const SHAPE = { well: [0, 0, -1, 0], plaza: [-2, 2, -2, 2] }, ART = [-1, 1, -2, 0];                // lo que se mira si pisa roca
const WALLS = new Set([BUILD.WALL, BUILD.PALISADE]);
const MOVABLE = new Set(['hut', 'barracks', 'mill', 'smithy', 'healer', 'granary', 'tavern', 'press', 'lookout', 'rack', 'market']);
const covers = (c, x, y) => Math.abs(x - c.x) <= 3 && y >= c.y - 2 && y <= c.y + 3;   // el dibujo del edificio tapa la cueva

// Los cultivos que habían quedado debajo de una casa, la hoguera o el pozo se levantan.
export function clearRoofs(grid, w) {
  const tiles = buildingTiles(grid, 0, w);
  for (const i of [...grid.farmList]) if (tiles.has(i)) demolish(grid, i % grid.w, (i / grid.w) | 0);
}
function moveHome(grid, w, v, e, x, y) {
  const at = v?.center && hutSite(grid, v, w.get(e, 'Structure').kind), p = w.get(e, 'Position'), W = grid.w;
  if (!at) return false;
  grid.blocked[y * W + x] = 0; grid.blocked[at[1] * W + at[0]] = 1;
  p.x = at[0] + 0.5; p.y = at[1] + 0.5; grid.buildVersion++;
  return true;
}

function castleAshore(w, grid, v) {
  const p = v.storage != null && w.get(v.storage, 'Position'), W = grid.w;
  if (!p || !v.center || !waterIn(grid, ...v.center, CASTLE)) return false;
  const [cx, cy] = v.center, homes = [], fixed = new Set();                 // las casas y talleres que estorban se mudan; el pozo, la plaza y el muelle no
  for (const e of w.query('Structure', 'Position')) {
    if (e === v.storage) continue;
    const q = w.get(e, 'Position'), x = Math.floor(q.x), y = Math.floor(q.y);
    if (MOVABLE.has(w.get(e, 'Structure').kind) && w.get(e, 'Structure').cave == null) homes.push([e, x, y]); else fixed.add(y * W + x);
  }
  const busy = new Set(homes.map(h => h[2] * W + h[1])), free = (x, y) => {
    for (let dy = -4; dy <= 2; dy++) for (let dx = -4; dx <= 4; dx++) {
      const i = (y + dy) * W + x + dx;
      if (!grid.inside(x + dx, y + dy)) continue;
      if (fixed.has(i) || grid.built[i] || grid.plan[i] || (grid.ore?.[i] && Math.abs(dx) < 4)) return false;
      if (grid.blocked[i] && i !== cy * W + cx && !busy.has(i)) return false;
    }
    return true;
  };
  const at = campNear(grid, cx, cy, 20, free);
  if (!at) return false;                                                    // no hay lugar libre cerca: se queda
  if (grid.blocked[cy * W + cx]) { grid.blocked[cy * W + cx] = 0; grid.blocked[at[1] * W + at[0]] = 1; }
  p.x = at[0] + 0.5; p.y = at[1] + 0.5; v.center = at; v.streets = null; v.noStreet = null; grid.buildVersion++;   // los senderos se vuelven a trazar hacia la puerta nueva
  for (const [e, x, y] of homes) if (Math.abs(x - at[0]) < 5 && y > at[1] - 5 && y < at[1] + 5) moveHome(grid, w, v, e, x, y);
  return true;
}

export function clearDens(w, grid, villages) {
  const W = grid.w, fence = [];
  let n = 0;
  for (const v of villages) if (!v.race && !v.ice && castleAshore(w, grid, v)) n++;   // las razas y los de la isla de hielo no hacen castillo: sus casas pueden ir cerca del centro (hasta la v932 los iglús cambiaban de lugar al abrir la partida)
  for (const v of villages) if (v.center && !v.race && !v.ice) for (const e of [...w.query('Structure', 'Position')]) {   // antes de la v346, una casa podía quedar encimada con el castillo
    const st = w.get(e, 'Structure'), q = w.get(e, 'Position'), x = Math.floor(q.x), y = Math.floor(q.y);
    if (e !== v.storage && MOVABLE.has(st.kind) && (st.village ?? 0) === (v.id ?? 0) && onCastle(x - v.center[0], y - v.center[1]) && moveHome(grid, w, v, e, x, y)) n++;
  }
  // Hasta la v655 una casa podía quedar encimada con otra construcción (build-room.js): se muda, una de cada par.
  const D = drawings(grid, w).filter(d => d.st.kind !== 'ruin' && !d.fire), meet = (a, b) => a.x + a.box[0] <= b.x + b.box[1] && b.x + b.box[0] <= a.x + a.box[1] && a.y + a.box[2] <= b.y + b.box[3] && b.y + b.box[2] <= a.y + a.box[3], went = new Set();
  for (const a of D) if (MOVABLE.has(a.st.kind) && !a.st.folk && !a.st.alien && !a.st.igloo && D.some(b => b !== a && !went.has(b) && meet(a, b))) {
    const v = villages.find(q => (q.id ?? 0) === (a.st.village ?? 0)); if (v && !v.race && !v.ice && moveHome(grid, w, v, a.e, a.x, a.y)) { went.add(a); n++; }
  }
  const off = i => { demolish(grid, i % W, (i / W) | 0); n++; };
  for (const i of [...grid.farmList]) if (onCave(grid, i % W, (i / W) | 0, 1) || onRock(grid, i % W, (i / W) | 0)) off(i);
  let walls = false;
  for (let i = 0; i < grid.built.length; i++) {                             // cercas y murallas sobre la montaña
    const k = grid.built[i] || grid.plan[i];
    if (!k || !onRock(grid, i % W, (i / W) | 0) || !(WALLS.has(k) || k === BUILD.FENCE || k === BUILD.GATE)) continue;
    if (k === BUILD.FENCE) fence.push(i);
    if (WALLS.has(k)) walls = true;
    off(i);
  }
  for (const c of grid.caves ?? []) for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) {
    const i = y * W + x;
    if (!grid.inside(x, y) || !(grid.built[i] || grid.plan[i])) continue;
    if (grid.built[i] === BUILD.FENCE || grid.plan[i] === BUILD.FENCE) fence.push(i);
    off(i);
  }
  while (fence.length) {                                                    // el resto de esa cerca, con su puerta
    const i = fence.pop(), x = i % W, y = (i / W) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const j = (y + dy) * W + x + dx;
      if (!grid.inside(x + dx, y + dy) || ![BUILD.FENCE, BUILD.GATE].some(k => grid.built[j] === k || grid.plan[j] === k)) continue;
      off(j); fence.push(j);
    }
  }
  for (const e of [...w.query('Structure', 'Position')]) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y);
    const v = villages.find(q => (q.id ?? 0) === (st.village ?? 0)), rock = rockIn(grid, x, y, SHAPE[st.kind] ?? ART) || (MOVABLE.has(st.kind) && waterIn(grid, x, y, HOUSE));
    if (v && SHAPE[st.kind] && rock) {                                      // el pozo y la plaza: los rehacen en otro lado
      if (st.kind === 'plaza') for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(x + dx, y + dy) && grid.built[(y + dy) * W + x + dx] === BUILD.PLAZA) demolish(grid, x + dx, y + dy);
      grid.blocked[y * W + x] = 0; w.destroy(e); v[st.kind] = null; grid.buildVersion++; n++;
      continue;
    }
    if (!MOVABLE.has(st.kind) || st.cave != null || st.igloo || !(rock || (grid.caves ?? []).some(c => covers(c, x, y)))) continue;
    if (moveHome(grid, w, v, e, x, y)) n++;
  }
  if (walls) for (const v of villages) if (v.walled && v.center) planWalls(w, grid, v, villages[0]);   // la muralla se cierra por el borde de la montaña
  return n;
}
