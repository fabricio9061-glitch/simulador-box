import { waterIn } from './dry-land.js';

// Lugar de la fogata junto al castillo: el primer costado que sea tierra libre (nunca sobre el agua ni sobre un cultivo),
// mejor si tampoco toca la orilla.
export function fireSpot(grid, p) {
  for (const shore of [false, true]) for (const [dx, dy] of [[-4.4, 0.9], [4.4, 0.9], [-2.5, 2.6], [2.5, 2.6], [0, 3.2], [-4.4, -1], [4.4, -1]]) {
    const x = p.x + dx, y = p.y + dy;
    if (!grid) return [x, y];
    const i = Math.floor(y) * grid.w + Math.floor(x);
    if (grid.terrainPassable(Math.floor(x), Math.floor(y)) && !grid.blocked[i] && !grid.farm?.[i - 1] && !grid.farm?.[i] && !grid.farm?.[i + 1] && (shore || !waterIn(grid, Math.floor(x), Math.floor(y), [-1, 1, -1, 1]))) return [x, y];
  }
  return [p.x - 4.4, p.y + 0.9];
}
