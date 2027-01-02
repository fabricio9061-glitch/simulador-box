// El lugar de un pueblo que empieza o que se corre. Va aparte de ground.js porque townplan.js ya lo usa: juntos hacían un ciclo y el juego no abría.
import { CASTLE, CASTLE_AIR, HOUSE, waterIn } from './dry-land.js';
import { HOUSE_BOX, inTheWay, nearDen, rockIn } from './ground.js';
import { findPath } from '../ai/pathfinding.js';
import { landField } from './townplan.js';

// Dónde se instala un pueblo: lo más cerca posible de donde llegó su gente, en un claro sin roca, agua ni cuevas donde entre una casa. Si a unos pasos hay uno
// más grande, ahí. Cerca es caminando, con la misma cuenta que la frontera (landField): del otro lado de una laguna, el pueblo quedaba en otra parte y la gente afuera.
// free: si el lugar está libre (cuando el pueblo ya existe y hay que correrlo).
export function campNear(grid, x, y, reach = 24, free = null) {
  const { D } = landField(grid, [x, y], reach * 1.5), L = [];
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (grid.inside(x + dx, y + dy)) { const d = D[(y + dy) * grid.w + x + dx]; if (d < Infinity) L.push([d, x + dx, y + dy]); }
  L.sort((a, b) => a[0] - b[0]);
  for (const [box, dry, far] of [[[-6, 6, -7, 5], CASTLE_AIR, 4], [HOUSE_BOX, CASTLE, Infinity], ...(free ? [] : [[HOUSE_BOX, HOUSE, Infinity]])]) for (const [d, tx, ty] of L) {
    if (d > far) break;
    if (grid.passable(tx, ty) && !nearDen(grid, tx, ty) && !inTheWay(grid, tx, ty) && !rockIn(grid, tx, ty, box) && !waterIn(grid, tx, ty, dry) && (!free || free(tx, ty)) && (!d || findPath(grid, x, y, tx, ty, { maxNodes: 3000 }))) return [tx, ty];
  }
  if (free) return null;
  return [x, y];                                                            // pura montaña alrededor: se quedan donde están
}
