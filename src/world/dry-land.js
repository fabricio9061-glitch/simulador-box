// Nada se levanta con los pies en el agua. El dibujo de un edificio es más ancho y más alto que la casilla donde se apoya:
// se mira todo lo que tapa, [x0, x1, y0, y1] alrededor de esa casilla.
import { FIRST_LAND } from './biomes.js';

export const CASTLE = [-3, 3, -4, 1], CASTLE_AIR = [-4, 4, -5, 2];          // el castillo, y con una casilla de orilla alrededor
export const HOUSE = [-2, 2, -3, 1];
export const isWater = (grid, x, y) => !grid.inside(x, y) || grid.map.bio[y * grid.w + x] < FIRST_LAND || (grid.lakeId?.[y * grid.w + x] ?? -1) >= 0;   // un lago seco cuenta: vuelve a llenarse
export function waterIn(grid, x, y, [x0, x1, y0, y1]) {
  for (let ty = y + y0; ty <= y + y1; ty++) for (let tx = x + x0; tx <= x + x1; tx++) if (isWater(grid, tx, ty)) return true;
  return false;
}
