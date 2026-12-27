// El sol fuerte (pestaña Divinidad), lo contrario de la lluvia: corta la lluvia y la tormenta, y trae un día de calor que seca.
// Vive en grid.sun: el tick hasta el que dura. Mientras está, el tiempo no se sortea (climate.js), el pasto y lo sembrado crecen menos,
// las lagunas bajan casi tan rápido como las llena la lluvia (lakes.js) y el monte queda seco: un rayo o una chispa prenden más fácil.
// Lo demás es lo de cualquier día de calor (grid.hot): sombra al mediodía, más sed, el fuego corre más. El dibujo está en render/sun.js.
import { TICKS_PER_DAY } from '../core/time.js';

const DAWN = TICKS_PER_DAY / 4, DRY = 4;                                  // las 6 de la mañana, y cuántos días sin lluvia parece

// Lo prende hasta la mañana siguiente; si ya quedaba poco día, hasta la otra. Si ya estaba, vuelve el tiempo templado. Devuelve si quedó prendido.
export function toggleSun(grid, tick) {
  if (grid.sun) { grid.sun = null; grid.hot = false; return false; }
  const at = tick % TICKS_PER_DAY, next = tick - at + DAWN + (at >= DAWN ? TICKS_PER_DAY : 0);
  grid.sun = next + (next - tick < TICKS_PER_DAY * 0.6 ? TICKS_PER_DAY : 0);
  grid.weather = 'clear'; grid.hot = true; grid.storm = null; grid.dryDays = Math.max(grid.dryDays ?? 0, DRY);
  return true;
}
