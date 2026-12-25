// Lo que se ve de una quemadura: cuánto quedó chamuscado cada uno y hasta cuándo sigue prendido. Es solo para el dibujo
// (render/burning.js): el daño lo ponen fire.js, fire-life.js, volcano.js y lava-life.js.
// o es la salud de un animal grande o de un aldeano (Health), o la criatura misma.
import { TICKS_PER_DAY } from '../core/time.js';

const HEAL = 1.5 * TICKS_PER_DAY;                                       // lo que tarda en crecer de nuevo el pelo o la pluma
export const searNow = (o, tick) => (o?.sear ? Math.max(0, o.sear - (tick - o.searAt) / HEAL) : 0);
export function singe(o, tick, k, burn = 40) {
  o.sear = Math.min(1, searNow(o, tick) + k); o.searAt = tick; o.aflame = tick + burn;
}
// El que murió quemado: su cuerpo sigue ardiendo un rato.
export const burntBody = (cause, tick) => (cause === 'lava' || cause === 'fuego' || cause === 'explosión' || cause === 'meteorito' || cause === 'rayo' ? { aflame: tick + 90 } : null);
