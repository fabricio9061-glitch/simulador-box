import { TICKS_PER_DAY } from '../core/time.js';

const REGROW_DAYS = 3;
// El pasto vuelve a crecer hasta el máximo de su bioma. Se procesa por franjas para no recorrer todo cada tick.
export function vegetationSystem(grid, tick) {
  const STRIPES = 20, n = grid.grass.length, step = STRIPES / (REGROW_DAYS * TICKS_PER_DAY);
  for (let i = tick % STRIPES; i < n; i += STRIPES) {
    const max = grid.grassMax(i);
    if (grid.grass[i] < max) grid.grass[i] = Math.min(max, grid.grass[i] + step * max);
    else if (grid.grass[i] > max) grid.grass[i] = max;   // el bioma cambió al pintar
  }
}
