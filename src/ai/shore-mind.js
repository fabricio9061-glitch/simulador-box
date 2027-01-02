// La mente de la playa. Hasta la v802 los cangrejos salían y se metían todos a la misma hora, todas las cangrejas soltaban los huevos el mismo día del año (se hubieran juntado
// con un macho o no) y las tortugas marinas ponían cada dos años justos. Ahora cada uno decide:
// · El cangrejo tiene su hora. Con hambre se arriesga más temprano y se queda más; el miedoso, al revés.
// · La cangreja mira al que la saluda y su cueva, y elige o sigue de largo. Lleva los huevos en la panza unas dos semanas y una noche baja a soltarlos al agua
//   (home.nps.gov/foma/learn/nature/fiddler-crabs.htm).
// · La tortuga marina vuelve a poner cuando juntó grasa para eso, y por eso pasan de dos a siete años entre una vez y la otra
//   (pmc.ncbi.nlm.nih.gov/articles/PMC7844227). Busca arena seca cerca de donde ya le fue bien, y si ve a alguien en la playa se vuelve al mar sin poner.
import { mindOfC } from '../world/critter-mind.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=917';
import { hash } from '../core/rng.js';
import { dangerAt } from './mind.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, own = (o, k) => hash(o.e ?? 0, 619, k);
const ageOf = (c, tick) => (tick - (c.born ?? -1e9)) / YEAR;
export const CARRY = 1.6 * DAY;                                          // cuánto lleva los huevos en la panza

// ---- cangrejos ----
export function crabHour(o, env) {
  if (env.wet) return true;
  const m = mindOfC(o), push = clamp((0.55 - (o.vf ?? 1)) / 0.55) * 1.6 + m.bold * 0.6 - m.nervous * 0.6;
  return env.hour >= 17.2 + own(o, 1) * 1.2 - push || env.hour < 7.8 + own(o, 2) * 1.2 + push;
}
// ¿Le gusta? Un macho sano, fuerte y con la cueva sin agua. Cuanto más avanza el año, menos pide. power: cuánto pesa (wild-ethology.js: might).
export function likesHim(f, m, power, yearAt) {
  return clamp(power, 0, 1.4) * 0.3 + (m.vh ?? 1) * 0.15 + (m.vf ?? 0.6) * 0.15 - Math.min(0.3, (m.flood ?? 0) * 0.3) + hash(f.e ?? 0, m.e ?? 0, 59) * 0.4 > 0.52 - yearAt * 0.25;
}
export const crabReady = (f, year, tick) => f.sex === 'F' && !f.young && f.preg == null && f.mateY !== year && (f.vf ?? 0.6) > 0.35 && ageOf(f, tick) > 0.7;
export const crabDue = (f, env, tick) => f.preg != null && tick - f.preg > CARRY * (0.85 + own(f, 3) * 0.3) && (env.hour >= 19 || env.hour < 5);
export const crabGrown = (c, tick) => ageOf(c, tick) > 0.85 - (c.vf ?? 0.6) * 0.4;   // el que come bien muda y crece antes

// ---- tortuga marina ----
// Cuánta grasa juntó desde la última vez: pasa el tiempo y come. Con 1 ya puede.
export function fatten(o, dt) { o.fat = Math.round(clamp((o.fat ?? own(o, 4)) + dt / YEAR * clamp((o.vf ?? 0.6) - 0.3, 0, 0.7) * 0.75) * 10000) / 10000; return o.fat; }
export const layNight = (o, env, tick) => (o.fat ?? 0) >= 1 && ageOf(o, tick) > 3.5 && (env.hour >= 20.5 + own(o, 5) * 1.5 || env.hour < 3 + own(o, 6) * 1.5) && tick > (o.layNo ?? 0);
// Dónde: arena seca, cerca, mejor donde ya puso, lejos de los otros nidos y de donde se asustó. near: a cuántas casillas del mar está cada una.
export function layPlace(grid, rng, o, beach, nests, tick) {
  let best = -1, bs = -1e9;
  for (const j of beach.tiles) {
    if (beach.wet.has(j)) continue; const x = j % grid.w + 0.5, y = ((j / grid.w) | 0) + 0.5, d = Math.hypot(x - o.x, y - o.y); if (d > 34) continue;
    const s = -d * 0.12 - dangerAt(o, x, y, tick) * 5 + (beach.near.get(j) ?? 1) * 0.5 - (nests.some(n => !n.done && Math.hypot(n.x - x, n.y - y) < 2.5) ? 4 : 0) + (o.nestAt2 ? Math.max(0, 2 - Math.hypot(o.nestAt2[0] - x, o.nestAt2[1] - y) * 0.15) : 0) + rng() * 1.5;
    if (s > bs) { bs = s; best = j; }
  }
  return best;
}
