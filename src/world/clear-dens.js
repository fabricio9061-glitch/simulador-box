// Partidas de antes: lo que había quedado encima de una cueva (hasta la v222) o de la montaña (hasta la v255) se corrige al
// cargar. Los campos y las murallas se levantan, el corral que la tapaba se desarma (trazan otro), los edificios se mudan a
// otro lugar del pueblo, y el pozo y la plaza se vuelven a hacer donde corresponde.
import { BUILD, demolish } from './build.js';
import { onCave, onRock, rockIn, buildingTiles } from './ground.js';
import { planWalls } from './town.js';
import { hutSite } from './housing.js';

const SHAPE = { well: [0, 0, -1, 0], plaza: [-2, 2, -2, 2] }, ART = [-1, 1, -2, 0];                // lo que se mira si pisa roca
const WALLS = new Set([BUILD.WALL, BUILD.PALISADE]);
const MOVABLE = new Set(['hut', 'barracks', 'mill', 'smithy', 'healer', 'granary', 'tavern']);
const covers = (c, x, y) => Math.abs(x - c.x) <= 3 && y >= c.y - 2 && y <= c.y + 3;   // el dibujo del edificio tapa la cueva

// Los cultivos que habían quedado debajo de una casa, la hoguera o el pozo se levantan.
export function clearRoofs(grid, w) {
  const tiles = buildingTiles(grid, 0, w);
  for (const i of [...grid.farmList]) if (tiles.has(i)) demolish(grid, i % grid.w, (i / grid.w) | 0);
}
export function clearDens(w, grid, villages) {
  const W = grid.w, fence = [];
  let n = 0;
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
    const v = villages.find(q => (q.id ?? 0) === (st.village ?? 0)), rock = rockIn(grid, x, y, SHAPE[st.kind] ?? ART);
    if (v && SHAPE[st.kind] && rock) {                                      // el pozo y la plaza: los rehacen en otro lado
      if (st.kind === 'plaza') for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(x + dx, y + dy) && grid.built[(y + dy) * W + x + dx] === BUILD.PLAZA) demolish(grid, x + dx, y + dy);
      grid.blocked[y * W + x] = 0; w.destroy(e); v[st.kind] = null; grid.buildVersion++; n++;
      continue;
    }
    if (!MOVABLE.has(st.kind) || !(rock || (grid.caves ?? []).some(c => covers(c, x, y)))) continue;
    const at = v?.center && hutSite(grid, v, st.kind);
    if (!at) continue;
    grid.blocked[y * W + x] = 0; grid.blocked[at[1] * W + at[0]] = 1;
    p.x = at[0] + 0.5; p.y = at[1] + 0.5; grid.buildVersion++; n++;
  }
  if (walls) for (const v of villages) if (v.walled && v.center) planWalls(w, grid, v, villages[0]);   // la muralla se cierra por el borde de la montaña
  return n;
}
