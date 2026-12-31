// Las criaturas chicas tenían reloj y calendario de especie: todas las lagartijas salían a las 6:48, todos los erizos a las 18:36, y todos criaban y se dormían en la misma
// parte del año. Acá cada uno tiene los suyos (31 dic: «Nada forzado»). Igual que los cangrejos en ai/shore-mind.js.
// · La hora: cada uno sale un poco antes o después. El que tiene hambre se arriesga más temprano y se queda más; el miedoso, al revés.
// · El celo: cada uno entra a su tiempo, y al que comió bien le dura más.
// · La pareja: la hembra mira al que tiene delante y elige; el macho también tiene su gusto. La que hace mucho que no cría pide menos.
// · El crecimiento: el que come bien crece antes.
import { mindOfC } from '../world/critter-mind.js';
import { hash } from '../core/rng.js';
import { YEAR } from '../core/calendar.js?v=813';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { taste } from './growing.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, own = (o, k) => hash(o.e ?? 0, 733, k);
// ¿Está en sus horas? from y to: las de su especie. Si from es más tarde que to, es de noche.
export function ownHours(o, env, from, to) {
  const m = mindOfC(o), push = clamp((0.5 - (o.vf ?? 1)) / 0.5) * 1.4 + (m.bold - m.nervous) * 0.5, a = from + (own(o, 1) - 0.5) * 1.2 - push, b = to + (own(o, 2) - 0.5) * 1.2 + push;
  return from > to ? env.hour >= a || env.hour < b : env.hour >= a && env.hour < b;
}
// ¿Está en celo? share: qué parte del año le dura a su especie.
export function inMood(o, tick, share) {
  const y = (tick % YEAR) / YEAR, a = own(o, 3) * 0.2; return y >= a && y < a + share * (0.9 + own(o, 4) * 0.2) + ((o.vf ?? 0.6) - 0.6) * 0.25;
}
// ¿Lo acepta? since: desde cuándo espera. Nadie espera para siempre: cada día pide un poco menos.
export function accepts(f, m, tick, since = f.againAt ?? f.born ?? tick) {
  return taste(f, m) > 0.5 + own(f, 5) * 0.2 - 0.28 * clamp((tick - since) / YEAR);
}
// A cuál va: la más cerca, pero la que le gusta le parece menos lejos.
export const farFor = (o, f, d) => d / (0.4 + taste(o, f));
// Cuánto creció en un día, si a su especie le lleva `days` ticks llegar a grande desde `from`.
export const grew = (c, from, ticks) => (1 - from) * DAY / ticks * clamp(0.45 + (c.vf ?? 0.6) * 0.85, 0.5, 1.25);
