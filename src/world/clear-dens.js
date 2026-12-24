// Partidas de antes de la v223: lo que había quedado encima de una cueva se corrige al cargar. Los campos y las murallas
// se levantan, el corral que la tapaba se desarma (trazan otro) y los edificios se mudan a otro lugar del pueblo.
import { BUILD, demolish } from './build.js';
import { onCave, buildingTiles } from './ground.js';
import { hutSite } from './housing.js';

const MOVABLE = new Set(['hut', 'barracks', 'mill', 'smithy', 'healer', 'granary', 'tavern']);
const covers = (c, x, y) => Math.abs(x - c.x) <= 3 && y >= c.y - 2 && y <= c.y + 3;   // el dibujo del edificio tapa la cueva

// Los cultivos que habían quedado debajo de una casa, la hoguera o el pozo se levantan.
export function clearRoofs(grid, w) {
  const tiles = buildingTiles(grid, 0, w);
  for (const i of [...grid.farmList]) if (tiles.has(i)) demolish(grid, i % grid.w, (i / grid.w) | 0);
}
export function clearDens(w, grid, villages) {
  if (!grid.caves?.length) return 0;
  const W = grid.w, fence = [];
  let n = 0;
  const off = i => { demolish(grid, i % W, (i / W) | 0); n++; };
  for (const i of [...grid.farmList]) if (onCave(grid, i % W, (i / W) | 0, 1)) off(i);
  for (const c of grid.caves) for (let y = c.y - 2; y <= c.y + 2; y++) for (let x = c.x - 2; x <= c.x + 2; x++) {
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
    if (!MOVABLE.has(st.kind) || !grid.caves.some(c => covers(c, x, y))) continue;
    const v = villages.find(q => (q.id ?? 0) === (st.village ?? 0)), at = v?.center && hutSite(grid, v.center);
    if (!at) continue;
    grid.blocked[y * W + x] = 0; grid.blocked[at[1] * W + at[0]] = 1;
    p.x = at[0] + 0.5; p.y = at[1] + 0.5; grid.buildVersion++; n++;
  }
  return n;
}
