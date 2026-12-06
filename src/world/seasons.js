import { TICKS_PER_DAY } from '../core/time.js';

// Estaciones y clima. Un año son 4 estaciones de 6 días: primavera, verano, otoño e invierno (se empieza en primavera).
// El trigo crece más rápido en verano y con lluvia, y no crece en invierno; las bayas no maduran en invierno y el pasto
// crece lento. En invierno nieva y el suelo se cubre de blanco, los árboles de hoja pierden las hojas y en otoño se ponen
// naranjas y dorados. Cada mañana se sortea el tiempo del día: despejado, lluvia o nieve según la estación.
export const SEASON_DAYS = 6;
export const SEASONS = [
  { id: 'spring', name: 'Primavera', grow: 1.1, berry: 1, grass: 1.2, rain: 0.35, snow: 0 },
  { id: 'summer', name: 'Verano', grow: 1.35, berry: 1.2, grass: 1, rain: 0.12, snow: 0 },
  { id: 'autumn', name: 'Otoño', grow: 0.85, berry: 1.4, grass: 0.8, rain: 0.4, snow: 0 },
  { id: 'winter', name: 'Invierno', grow: 0, berry: 0, grass: 0.3, rain: 0, snow: 0.6 },
];
export const WEATHER = { clear: 'despejado', rain: 'lluvia', snow: 'nieve' };
export const seasonIndex = tick => Math.floor(tick / TICKS_PER_DAY / SEASON_DAYS) % 4;
export const seasonOf = tick => SEASONS[seasonIndex(tick)];
const into = tick => (tick / TICKS_PER_DAY) % SEASON_DAYS;          // días desde que empezó la estación

// Cuánta nieve hay en el suelo (0 a 1): se acumula el primer día de invierno y se derrite el primero de primavera.
export function snowCover(tick) {
  const s = seasonIndex(tick), d = into(tick);
  if (s === 3) return Math.min(1, d / 1.2);
  if (s === 0 && tick >= TICKS_PER_DAY * SEASON_DAYS) return Math.max(0, 1 - d / 1.2);
  return 0;
}
// Multiplicadores para los sistemas de crecimiento.
export const growMul = grid => (SEASONS[grid.season ?? 0].grow) * (grid.weather === 'rain' ? 1.3 : 1);
export const berryMul = grid => SEASONS[grid.season ?? 0].berry;
export const grassMul = grid => SEASONS[grid.season ?? 0].grass * (grid.weather === 'rain' ? 1.3 : 1);

// Hojas según la estación: en otoño los árboles de hoja se ponen naranjas o dorados; en invierno quedan pelados
// y a los pinos les queda nieve encima.
const BROAD = new Set(['green', 'autumn', 'gold', 'birch']);
export function seasonLeaves(leaves, season, h) {
  if (season === 2 && BROAD.has(leaves)) return h < 0.5 ? 'autumn' : 'gold';
  if (season === 3) return BROAD.has(leaves) ? 'bare' : leaves === 'pine' ? 'snowpine' : leaves;
  return leaves;
}

// Una vez por hora revisa si cambió la estación; a las 6 de la mañana sortea el tiempo del día.
export function weatherSystem(grid, rng, tick) {
  if (tick % 100) return null;
  const s = seasonIndex(tick);
  let news = null;
  if (grid.season !== s) {
    const first = grid.season == null;
    grid.season = s; grid.treeVersion = (grid.treeVersion ?? 0) + 1;    // los árboles cambian de color
    if (!first) news = `Llegó ${s === 0 ? 'la' : 'el'} ${SEASONS[s].name.toLowerCase()}`;
  }
  if (tick % TICKS_PER_DAY === TICKS_PER_DAY / 4 || grid.weather == null) {
    const S = SEASONS[s], r = rng(), prev = grid.weather;
    grid.weather = r < S.snow ? 'snow' : r < S.snow + S.rain ? 'rain' : 'clear';
    grid.dryDays = grid.weather === 'clear' ? (grid.dryDays ?? 0) + 1 : 0;   // días seguidos sin lluvia: el bosque se va secando
    if (!news && grid.weather !== prev && grid.weather !== 'clear') news = grid.weather === 'rain' ? 'Empezó a llover' : 'Está nevando';
    // Verano: algunas tardes calurosas se arma una tormenta eléctrica (de las 15 a las 19 más o menos).
    if (s === 1 && grid.weather === 'clear' && rng() < 0.15) {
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
