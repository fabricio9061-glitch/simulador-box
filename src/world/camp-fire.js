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

// Dónde para la carreta del mercader: [borde izquierdo del dibujo, su línea de abajo]. Al costado del almacén, el campamento o el castillo; si ahí hay
// un árbol, una piedra, agua o un edificio, en el lugar más despejado de alrededor. Se elige al llegar y queda en st.cart (lo usan el dibujo y world/solid.js).
export const cartSide = (st, p) => [p.x + (st.hall ? 44 : st.kind === 'camp' ? 30 : 34) / 16, p.y + (st.hall ? 1.2 : 0.9)];
export function cartSpot(grid, st, p) {
  if (st.cart) return st.cart;
  const [X, Y] = cartSide(st, p), L = 2 * p.x - X - 2.5; let best = [X, Y], low = Infinity;
  for (const [dy, far] of [[0, 0], [1, 0.3], [2, 0.6], [-1, 0.6], [3, 0.9]]) for (const [x, side] of [[X, 0], [L, 0.1], [X + 1, 0.4], [L - 1, 0.5], ...(dy > 1 ? [[p.x - 1.2, 0.2]] : [])]) {
    const y = Y + dy; let bad = far + side;
    for (let ty = Math.floor(y - 0.9); ty <= Math.floor(y - 0.08) + 2; ty++) for (let tx = Math.floor(x + 0.2); tx <= Math.floor(x + 2.4); tx++) {
      if (!grid.inside(tx, ty)) { bad += 9; continue; }
      const i = ty * grid.w + tx;
      if (ty > y - 0.08) { if (grid.tree[i]) bad += 1.5; continue; }        // la copa de uno de adelante la taparía
      if (!grid.terrainPassable(tx, ty) || grid.lakeWet?.[i] === 1 || grid.tree[i] || grid.ore?.[i] || grid.blocked[i] || grid.built[i] || grid.bush[i]) bad += 4;
      if (grid.farm[i]) bad += 2;
    }
    if (roofed(grid, x + 1.2, y)) bad += 4;
    if (bad < low) { low = bad; best = [x, y]; }
  }
  return st.cart = best;
}
