import { TICKS_PER_DAY } from '../core/time.js';

// El clima. No hay estaciones: el tiempo es templado todo el año, algunos días llueve y algunos hace calor. El frío y la nieve están en un
// solo lugar, la tierra nevada (frost.js): ahí, cuando en el resto de la isla llueve, nieva. Cada mañana se sortea el tiempo del día.
//
// Lo que sí queda es la edad y la época de cría de cada animal. Un año son 24 días, partidos en 4 tandas de 6 (phaseOf, de 0 a 3): en la 0
// ponen huevos o paren los más, en la 1 crecen, en la 2 los jóvenes se van a vivir solos y en la 3 paren las osas y las ballenas. Es solo un
// almanaque para que cada especie críe una vez por año: no cambia el tiempo, la comida ni cómo se ve nada.
export const PHASE_DAYS = 6, YEAR_DAYS = PHASE_DAYS * 4;
export const phaseOf = tick => Math.floor(tick / TICKS_PER_DAY / PHASE_DAYS) % 4;
const RAIN = 0.25, HOT = 0.3;                         // de cada cien días: 25 de lluvia; de los despejados, 30 de calor

// ¿Es un día de calor? Se nota al mediodía: los animales buscan sombra y, si hace rato que no llueve, puede haber incendios.
export const hotNow = (grid, hour) => !!grid.hot && hour >= 11 && hour < 16.5;
const wetMul = grid => (grid.weather === 'rain' ? 1.3 : grid.sun ? 0.7 : 1);   // sun: el sol fuerte de Divinidad (sun.js)
// Multiplicadores para los sistemas de crecimiento.
export const growMul = wetMul, grassMul = grid => 0.95 * wetMul(grid);

// Una vez por hora; a las 6 de la mañana sortea el tiempo del día.
export function weatherSystem(grid, rng, tick) {
  if (tick % 100) return null;
  let news = null;
  if (grid.weather === 'snow') grid.weather = 'rain';                   // partidas de cuando había invierno
  if (grid.sun && tick >= grid.sun) grid.sun = null;
  if (grid.sun) { if (tick % TICKS_PER_DAY === TICKS_PER_DAY / 4) grid.dryDays = (grid.dryDays ?? 0) + 1; return null; }   // el sol fuerte: hoy no se sortea
  if (tick % TICKS_PER_DAY === TICKS_PER_DAY / 4 || grid.weather == null) {
    const prev = grid.weather;
    grid.weather = rng() < RAIN ? 'rain' : 'clear';
    grid.hot = grid.weather === 'clear' && rng() < HOT;
    grid.dryDays = grid.weather === 'clear' ? (grid.dryDays ?? 0) + 1 : 0;   // días seguidos sin lluvia: el bosque se va secando
    if (grid.weather !== prev && grid.weather === 'rain') news = 'Empezó a llover';
    // Algunas tardes de calor se arma una tormenta eléctrica (de las 15 a las 19 más o menos).
    if (grid.hot && rng() < 0.15) {
      const from = tick + Math.round(TICKS_PER_DAY * (8.5 + rng() * 2) / 24);
      grid.storm = { from, until: from + Math.round(TICKS_PER_DAY * (2.5 + rng() * 2) / 24), rain: rng() < 0.55, told: false };
    }
  }
  const st = grid.storm;
  if (st && tick >= st.from && !st.told) { st.told = true; news = grid.dryDays >= 4 ? 'Se armó una tormenta eléctrica sobre el bosque seco' : 'Se armó una tormenta eléctrica'; }
  if (st && tick >= st.until) {                                         // pasa la tormenta: a veces termina en lluvia
    grid.storm = null;
    if (st.rain) { grid.weather = 'rain'; grid.dryDays = 0; news = 'La tormenta terminó en lluvia'; }
  }
  return news;
}
