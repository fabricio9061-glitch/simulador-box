// Vadear: hasta dónde se mete en un lago un ave de patas largas (la garza). Lo que cuenta es el agua que se ve (waterline.js),
// no la casilla: la orilla dibujada es una curva, y una casilla de agua puede ser playa o ya no hacer pie.
// La hondura se mide por la distancia a la orilla, en casillas. El dibujo hunde las patas con la misma medida (critters.js).
import { landAt } from './waterline.js';

export const WADE_MAX = 0.75;                                             // más allá, el agua le llega a la panza
const DIRS = Array.from({ length: 16 }, (_, k) => [Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)]), FAR = 2, Q = 8;
const memo = new WeakMap();                                               // lo ya medido, hasta que cambie el terreno o el nivel de un lago

// A cuántas casillas de la orilla está ese punto, adentro del agua: 0 en seco, FAR si es más.
export function waterDepth(grid, x, y) {
  const ver = `${grid.map.version ?? 0}|${grid.lakeVersion ?? 0}`;
  let m = memo.get(grid);
  if (!m || m.ver !== ver) memo.set(grid, m = { ver, d: new Map() });
  const qx = Math.floor(x * Q), qy = Math.floor(y * Q), key = qy * grid.w * Q + qx;
  let d = m.d.get(key);
  if (d === undefined) m.d.set(key, d = measure(grid, (qx + 0.5) / Q, (qy + 0.5) / Q));
  return d;
}
function measure(grid, x, y) {
  if (landAt(grid, x, y) >= 0.5) return 0;
  for (let r = 1; r < FAR * Q; r++) for (const [a, b] of DIRS) if (landAt(grid, x + a * r / Q, y + b * r / Q) >= 0.5) return r / Q;
  return FAR;
}
// ¿Puede ir caminando derecho? Ni por lo hondo ni a través de algo.
export function wadeClear(grid, x0, y0, x1, y1) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 5));
  for (let k = 1; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, d = waterDepth(grid, x, y), tx = Math.floor(x), ty = Math.floor(y);
    if (d > WADE_MAX || (!d && !grid.passable(tx, ty, false))) return false;
  }
  return true;
}
// Yendo de la tierra (x, y) hacia el agua w, dónde pararse con las patas mojadas; null si ahí la orilla no se presta.
export function wadeSpot(grid, x, y, w, rng) {
  const want = 0.15 + rng() * 0.4;                                        // unas se meten más, otras menos
  let best = null, bd = 9;
  for (let f = 0.2; f <= 1.4; f += 0.1) {
    const px = x + (w[0] - x) * f, py = y + (w[1] - y) * f, d = waterDepth(grid, px, py);
    if (d > 0 && d <= WADE_MAX && Math.abs(d - want) < bd) { bd = Math.abs(d - want); best = [px, py]; }
  }
  return best;
}
