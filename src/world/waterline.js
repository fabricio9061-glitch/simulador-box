// Dónde se ve el agua. La orilla dibujada no sigue las casillas: es una curva torcida (shoreAt, en render/water.js) que en las casillas
// de tierra pegadas al agua se mete hasta la mitad. Una casilla puede ser de tierra y aun así verse mojada.
// Esto contesta lo mismo que ve el jugador, para que nadie se eche con el cuerpo en el agua.
import { FIRST_LAND } from './biomes.js';
import { openUp } from './puddle.js';
import { noiseAt } from '../render/lava-texture.js?v=849';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const land = (grid, x, y) => { const i = clamp(y, 0, grid.h - 1) * grid.w + clamp(x, 0, grid.w - 1); return grid.map.bio[i] >= FIRST_LAND || ((grid.lakeId?.[i] ?? -1) >= 0 && !grid.lakeWet[i]) ? 1 : 0; };
// Cuánta tierra hay en la casilla, suavizada con sus vecinas (el mismo peso que usa el dibujo).
function softAt(grid, x, y) {
  let s = 0;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) s += (a ? 1 : 2) * (b ? 1 : 2) * land(grid, x + a, y + b);
  return 0.5 * land(grid, x, y) + s / 32 - (land(grid, x, y) ? 0 : puddle(grid, x, y, s));
}
const puddle = (grid, x, y, s) => { const k = grid.lakeId?.[clamp(y, 0, grid.h - 1) * grid.w + clamp(x, 0, grid.w - 1)] ?? -1; return k >= 0 && !grid.lakes[k].sea ? openUp(s) : 0; };
// ¿Hay agua a menos de r casillas de esa? (para no hacer la cuenta tierra adentro)
export function nearWater(grid, tx, ty, r = 2) {
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (!land(grid, tx + a, ty + b)) return true;
  return false;
}
// Cuánta tierra se ve en ese punto: 1 seco, 0 agua, la orilla en 0,5.
export function landAt(grid, fx, fy) {
  const wx = clamp(fx + (noiseAt(fx * 2.6 + 31, fy * 2.6) - 0.5) * 0.85 - 0.5, 0, grid.w - 1.001), wy = clamp(fy + (noiseAt(fx * 2.6, fy * 2.6 + 77) - 0.5) * 0.85 - 0.5, 0, grid.h - 1.001);
  const x = wx | 0, y = wy | 0, ax = wx - x, ay = wy - y;
  return (softAt(grid, x, y) * (1 - ax) + softAt(grid, x + 1, y) * ax) * (1 - ay) + (softAt(grid, x, y + 1) * (1 - ax) + softAt(grid, x + 1, y + 1) * ax) * ay;
}
// ¿Queda en seco un cuerpo echado con los pies en (x, y)? half: la mitad de su largo.
export function dryBody(grid, x, y, half) {
  if (!nearWater(grid, Math.floor(x), Math.floor(y))) return true;
  for (const [a, b] of [[0, 0], [-1, 0], [1, 0], [-0.6, -0.5], [0.6, -0.5]]) if (landAt(grid, x + a * half, y + b * half + 0.03) < 0.58) return false;
  return true;
}
// Lo mismo para quien se echa en esa casilla (los animales se dibujan con los pies FEET más abajo que su lugar).
const FEET = 0.35;
export const dryTile = (grid, tx, ty, half, feet = FEET) => !nearWater(grid, tx, ty) || [-0.2, 0.2].every(d => dryBody(grid, tx + 0.5, ty + 0.5 + feet + d, half + 0.2));   // (con lugar para acomodarse adentro de la casilla)
// La casilla seca más cercana donde echarse, o null. ok(tx, ty): si además le sirve.
export function dryNear(grid, x, y, half, ok, reach = 6, feet = FEET) {
  const cx = Math.floor(x), cy = Math.floor(y);
  let best = null, bd = reach + 1;
  for (let b = -reach; b <= reach; b++) for (let a = -reach; a <= reach; a++) {
    const tx = cx + a, ty = cy + b, d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y);
    if (d < bd && grid.inside(tx, ty) && ok(tx, ty) && dryTile(grid, tx, ty, half, feet)) { bd = d; best = [tx, ty]; }
  }
  return best;
}
