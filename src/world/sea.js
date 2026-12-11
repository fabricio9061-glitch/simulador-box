// Ayudas del mar abierto que usan el krill (krill.js) y las ballenas (whales.js): si un punto es mar, un lugar de mar
// abierto al azar y el borde del mapa por donde llega (o se va) algo de mar afuera.
import { seaOf, farAt } from './plankton.js';

export const DEEP = 6;                                                   // el krill vive mar adentro: a esta distancia de la costa (o más)
export const tileI = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
export function seaWetAt(grid, x, y) { const s = seaOf(grid), i = tileI(grid, x, y); return !!s && i >= 0 && grid.lakeId[i] === s.L.id && !!grid.lakeWet[i]; }
// Un lugar de mar abierto al azar (lejos de la costa).
export function openSpot(grid, rng, minFar = 7, near = null, r = 12) {
  const s = seaOf(grid); if (!s) return null;
  for (let k = 0; k < 80; k++) {
    let x, y;
    if (near) { x = near[0] + (rng() - 0.5) * 2 * r; y = near[1] + (rng() - 0.5) * 2 * r; }
    else { const i = s.L.tiles[Math.floor(rng() * s.L.tiles.length)]; x = i % grid.w + rng(); y = ((i / grid.w) | 0) + rng(); }
    if (seaWetAt(grid, x, y) && farAt(grid, x, y) >= (k < 60 ? minFar : 2)) return [x, y];
  }
  return null;
}
// El borde del mapa por donde llega (o se va) algo de mar afuera: la casilla de mar del borde más cercana.
export function edgeOf(grid, x, y) {
  let best = null, bd = 1e9;
  const W = grid.w, H = grid.h, test = (tx, ty) => { if (seaWetAt(grid, tx + 0.5, ty + 0.5)) { const d = Math.hypot(tx - x, ty - y) + (farAt(grid, tx + 0.5, ty + 0.5) < DEEP ? 400 : 0); if (d < bd) { bd = d; best = [tx + 0.5, ty + 0.5]; } } };   // (mejor por agua honda)
  for (let t = 0; t < W; t += 2) { test(t, 0); test(t, H - 1); }
  for (let t = 0; t < H; t += 2) { test(0, t); test(W - 1, t); }
  return best;
}
