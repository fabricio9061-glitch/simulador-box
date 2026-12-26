import { TICKS_PER_DAY } from '../core/time.js';
import { BERRY_MAX } from '../world/grid.js';
import { grassMul } from '../world/climate.js';
import { ashMul } from '../world/volcano.js';
import { richSoil } from '../world/savanna.js';

const REGROW_DAYS = 8;                                  // de pelado a alto: más de una semana
// El pasto vuelve a crecer hasta el máximo de su bioma. Se procesa por franjas para no recorrer todo cada tick.
export function vegetationSystem(grid, tick) {
  const STRIPES = 20, n = grid.grass.length, step = STRIPES / (REGROW_DAYS * TICKS_PER_DAY) * grassMul(grid);
  const rich = richSoil(grid);                          // alrededor de un termitero crece el doble de rápido
  for (let i = tick % STRIPES; i < n; i += STRIPES) {
    const max = grid.grassMax(i);
    if (grid.grass[i] < max) grid.grass[i] = Math.min(max, grid.grass[i] + step * max * ashMul(grid, i) * (rich.has(i) ? 2 : 1));
    else if (grid.grass[i] > max) grid.grass[i] = max;   // el bioma cambió al pintar
  }
}

// Las bayas maduran de nuevo: una por día y arbusto (los que quedan bajo agua al pintar no crecen).
export function berrySystem(grid, tick) {
  if (tick % 50) return;
  const step = 50 / TICKS_PER_DAY * 0.9;
  for (const i of grid.bushList) if (grid.berries[i] < BERRY_MAX && grid.grassMax(i) > 0 && !(grid.ash?.[i] > 25) && !(grid.burnt?.[i] > 30) && !grid.map.rad?.[i]) grid.berries[i] = Math.min(BERRY_MAX, grid.berries[i] + step);
}
