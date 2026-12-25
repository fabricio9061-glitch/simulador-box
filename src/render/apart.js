// Las plantas bajas se dibujan un poco corridas de su casilla, para que no se note la cuadrícula. Acá ese corrimiento se frena donde al
// lado hay algo macizo (un tronco, una piedra, una mata, una carpa): la planta se aparta y no queda pintada encima del pie del otro.
import { solidAt } from '../world/drawn-room.js';

// box: lo que ocupa el dibujo { x0, x1, y0 }, en píxeles de arte dentro de su casilla. Devuelve [dx, dy].
export function nudge(grid, i, dx, dy, box) {
  const W = grid.w, l = solidAt(grid, i - 1), r = solidAt(grid, i + 1);
  const min = 1 - box.x0, max = 15 - box.x1;
  if (l && r) dx = Math.round((min + max) / 2); else if (l) dx = Math.max(dx, min); else if (r) dx = Math.min(dx, max);
  if (solidAt(grid, i - W)) dy = Math.min(6, Math.max(dy, 3 - box.y0));      // el tronco de atrás pisa dos píxeles de esta casilla
  return [dx, dy];
}
