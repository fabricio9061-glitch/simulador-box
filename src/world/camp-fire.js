import { waterIn } from './dry-land.js';

// Lugar de la fogata junto al castillo: el primer costado que sea tierra libre (nunca sobre el agua ni sobre un cultivo),
// mejor si tampoco toca la orilla.
// ¿La fogata quedaría pegada al dibujo de una casa, un taller o el pozo? (grid.roofs, de drawn-room.js)
const roofed = (grid, x, y) => { const a = Math.floor(x - 0.9), b = Math.floor(x + 0.9), c = Math.floor(y) - 1, d = Math.floor(y); return !!grid.roofs?.some(r => a <= r[1] && b >= r[0] && c <= r[3] && d >= r[2]); };
const NEAR = [[-4.4, 0.9], [4.4, 0.9], [-2.5, 2.6], [2.5, 2.6], [0, 3.2], [-4.4, -1], [4.4, -1]];
const FAR = [[-1.3, 4.2], [1.3, 4.2], [-3.6, 4], [3.6, 4], [-5.4, 2.6], [5.4, 2.6], [-5.6, -2.4], [5.6, -2.4]];   // un paso más afuera, si el pueblo ya llenó los costados: antes el fuego quedaba metido en el pozo
export function fireSpot(grid, p) {
  for (const [shore, tight, spots] of [[false, false, NEAR], [true, false, NEAR], [false, false, FAR], [true, false, FAR], [true, true, NEAR]]) for (const [dx, dy] of spots) {
    const x = p.x + dx, y = p.y + dy;
    if (!grid) return [x, y];
    const i = Math.floor(y) * grid.w + Math.floor(x);
    if (grid.terrainPassable(Math.floor(x), Math.floor(y)) && !grid.blocked[i] && !grid.farm?.[i - 1] && !grid.farm?.[i] && !grid.farm?.[i + 1] && (tight || !roofed(grid, x, y)) && (shore || !waterIn(grid, Math.floor(x), Math.floor(y), [-1, 1, -1, 1]))) return [x, y];
  }
  return [p.x - 4.4, p.y + 0.9];
}
