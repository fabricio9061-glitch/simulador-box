// La mente del pato: cuándo busca pareja, cuándo hace el nido y cuándo el patito se larga solo. Hasta la v805 todas las patas de un lago ponían la misma mañana por sorteo, las
// parejas se formaban en una parte fija del año y los patitos se hacían grandes todos el mismo día. Ahora:
// · Ella busca pareja cuando no tiene cría que cuidar y está bien comida, y se queda sola si ninguno le gusta (ducks.org/conservation/waterfowl-research-science/mallard-life-cycle).
// · Cada una hace el nido en su momento: la que come bien, antes. Con el lago lleno, espera otro año. Si le comen los huevos, vuelve a probar mientras le den el cuerpo y las ganas.
// · El patito deja a la madre cuando se anima (growing.js).
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=933';
import { ready, taste, kin } from './growing.js';

export const FLEDGE = 0.27;                                              // más o menos a qué edad se va el patito (años)
const flying = d => d.gone || d.away || d.flock;
export const hasBrood = (grid, d) => onesOf(grid, 'duck').some(c => c.k === 'duck' && c.young && !c.gone && c.mom === d);
// ¿Anda buscando pareja?
export const looksForMate = (grid, d) => !d.eggs && (d.vf ?? 1) > 0.5 && !hasBrood(grid, d);
// Cuánto le gusta ese: que esté sano y bien comido, que les gane a los otros, y su propio gusto. Con el de su familia, no.
export const drakeWorth = (d, m, won) => kin(d, m) ? 0 : taste(d, m) * (1 - 0.6 * (m.vt?.ill?.sev ?? 0)) * (1 - 0.4 * (m.vt?.injury?.sev ?? 0)) + Math.max(0, won) * 0.25;
export const picky = d => 0.42 + mindOfC(d).nervous * 0.1 - mindOfC(d).social * 0.08;
// ¿Hace el nido ahora? crowd: cuántos patos hay para lo que da el lago.
export const nestsNow = (grid, d, tick, year, crowd) => !flying(d) && !d.eggs && !d.lost && (d.vf ?? 1) > 0.66 + mindOfC(d).nervous * 0.22 && !hasBrood(grid, d) && ready(d, tick, year, crowd, { years: 0.5, from: 0.06, to: 0.55 });
// Le comieron el nido: ¿prueba otra vez? Cada vez necesita estar más fuerte, y tarda más si ya estaban por nacer.
export const triesAgain = (d, tick) => tick - d.lost.at > (d.lost.stage > 0.5 ? 1.5 : 0.5) * DAY && (d.tries ?? 1) < 4 && (d.vf ?? 1) > 0.32 + (d.tries ?? 1) * 0.1 - mindOfC(d).bold * 0.1 && !breedBlockC(d);
export const givesUp = (d, tick) => (d.tries ?? 1) >= 4 || tick - d.lost.at > 3 * DAY || (tick % YEAR) / YEAR > 0.75;
// Con quién: su pareja, si está. Si no, el que más le guste del lago.
export const father = (d, males) => males.includes(d.mate) ? d.mate : males.filter(m => !m.mate || m.mate === d || !males.includes(m) || m.mate.gone).sort((a, b) => taste(d, b) - taste(d, a))[0] ?? null;
