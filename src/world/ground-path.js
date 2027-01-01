// Caminos por tierra para las criaturas que andan por el suelo sin ser entidades (monos, y quien lo necesite): si en línea
// recta no hay agua, ni un barranco, ni una cerca, van derecho; si no, rodean por donde se puede caminar (A*). Así nadie
// camina sobre un lago ni sobre el mar.
import { openWay } from './height.js';
import { SMALL_WADE, fordAt, fordXY } from './ford.js';
import { findPath } from '../ai/pathfinding.js';

// ¿Se puede ir derecho de (x0, y0) a (x1, y1) caminando? (mira cada 0.25 casillas)
export function lineDry(grid, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 0.25));
  for (let k = 1; k <= n; k++) if (!grid.passable(Math.floor(x0 + (x1 - x0) * k / n), Math.floor(y0 + (y1 - y0) * k / n), false)) return false;
  return openWay(grid, x0, y0, x1, y1);
}

// Lo mismo, pero por donde se hace pie en el agua.
function lineWade(grid, x0, y0, x1, y1) {
  const d = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(d / 0.25));
  for (let k = 0; k <= n; k++) if (!fordXY(grid, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)) return false;
  return true;
}

// Los puntos del camino por tierra de (x0, y0) a (x1, y1), sin el destino: [] si se va derecho, null si no hay camino (el
// destino está en el agua o del otro lado). Cada punto es [x, y, 0], a ras del suelo; se saltean los que no hacen falta
// o: la criatura que va a caminarlo; si se la pasa, también puede cruzar por el agua bajita (queda en o.ford), y prefiere rodearla si el rodeo es corto.
// (si desde uno se ve derecho uno más adelante, va directo), así no camina en zigzag de casilla en casilla.
export function groundVia(grid, x0, y0, x1, y1, maxNodes = 8000, o = null) {
  if (lineDry(grid, x0, y0, x1, y1)) return [];
  const tx = Math.floor(x1), ty = Math.floor(y1);
  if (!grid.passable(tx, ty, false)) return null;
  const p = findPath(grid, Math.floor(x0), Math.floor(y0), tx, ty, { gates: false, maxNodes, wade: SMALL_WADE[o?.k] ?? 0 });
  if (!p) return null;
  if (SMALL_WADE[o?.k]) o.ford = fordXY(grid, x0, y0) || p.some(([x, y]) => fordAt(grid, y * grid.w + x)) ? 1 : 0;
  p.pop();                                                                 // la última casilla es la del destino
  const out = [], H = grid.height, at = ([x, y]) => (H?.near[y * grid.w + x] ? [H.sx[y * grid.w + x], H.sy[y * grid.w + x]] : [x + 0.5, y + 0.5]);   // junto a un paredón, por el lugar libre
  let cx = x0, cy = y0, i = 0;
  while (i < p.length && !lineDry(grid, cx, cy, x1, y1)) {
    let j = Math.min(p.length - 1, i + 12);                                // el punto más adelantado que se ve derecho
    while (j > i && !lineDry(grid, cx, cy, ...at(p[j])) && !(o?.ford && lineWade(grid, cx, cy, ...at(p[j])))) j--;
    [cx, cy] = at(p[j]);
    out.push([cx, cy, 0]);
    i = j + 1;
  }
  return out;
}
