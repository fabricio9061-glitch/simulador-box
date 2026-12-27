// El calendario: todo lo que el juego sabe del tiempo sale de acá y de time.js (cuántos pasos tiene un día). Ningún otro archivo escribe a
// mano 24 días, 3600 pasos ni 150 por hora: si mañana cambia el largo del año, se cambia PHASE_DAYS y listo.
//
// Tres clases de tiempo, que no se mezclan:
//   · lo que hace el cuerpo (caminar, talar, un golpe) va en pasos y no depende del calendario;
//   · la vida de las personas y los animales grandes, el hambre, los embarazos y los cultivos van en días (TICKS_PER_DAY);
//   · la vida de las criaturas chicas y las épocas de cría van en años (YEAR) y en tandas del año (phaseOf y phaseDay).
import { TICKS_PER_DAY } from './time.js';

export const PHASES = 4, PHASE_DAYS = 6;                                  // el año se parte en 4 tandas de estos días
export const YEAR_DAYS = PHASES * PHASE_DAYS, YEAR = YEAR_DAYS * TICKS_PER_DAY;
export const HOUR = TICKS_PER_DAY / 24;                                   // pasos que tiene una hora
export const phaseOf = tick => Math.floor(tick / TICKS_PER_DAY / PHASE_DAYS) % PHASES;
export const yearOf = tick => Math.floor(tick / YEAR);
export const hourOf = tick => (tick % TICKS_PER_DAY) / TICKS_PER_DAY * 24;
// Las épocas de cría se escriben en sextos de tanda (0 al empezar, 3 en la mitad, 5 al terminar). PD[n] dice qué día de la tanda es ese,
// dure lo que dure: comparando con un número suelto, en un año corto ese día no llega nunca y la especie deja de criar.
export const PD = [0, 1, 2, 3, 4, 5].map(n => Math.floor(n * PHASE_DAYS / 6));
