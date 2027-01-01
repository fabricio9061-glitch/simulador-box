// La mente de la orca y de la ballena franca: con quién, cuándo nace la cría y cuándo se larga sola. Hasta la v804 la orca quedaba preñada por un sorteo del día, sin otra familia
// cerca; las ballenas se cortejaban solo en media parte del año, parían todas en la última y las crías se iban al cumplir el año justo. Ahora:
// · Orca: nunca con las de su familia. Las familias se juntan un rato, cada una elige a uno de afuera y después sigue con su madre (ocean.org/blog/killer-whale-culture-from-matrilines-to-mating-rituals).
//   Si alguna tiene ganas y no hay otra familia, la que guía las lleva mar afuera, a escuchar si pasa una.
// · Ballena: cada una tiene su momento, y para otra cría primero tiene que juntar grasa, porque la leche sale de ahí. Tarda distinto en parir.
// · Las crías dejan de mamar o se van cuando se animan (growing.js).
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { hash } from '../core/rng.js';
import { YEAR } from '../core/calendar.js?v=901';
import { ageOf, kin, taste, ready } from './growing.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), own = (o, k) => hash(o.e ?? 0, 577, k);
// ---- orca
export const orcaKeen = (f, tick, year, pod) => ageOf(f, tick) < 42 && tick - (f.calved ?? -1e9) > (2.6 + own(f, 1)) * YEAR && !pod.some(c => c.mom === f) && ready(f, tick, year, pod.length / 7, { years: 14, to: 1 });
export const podKeen = (pod, tick, year) => pod.find(f => orcaKeen(f, tick, year, pod)) ?? null;
// Los de otra familia que tiene cerca, y si alguno le gusta. A cada uno lo juzga ella.
export function orcaMate(grid, f, tick) {
  let best = null, bs = 0.5 - mindOfC(f).social * 0.12;
  for (const m of onesOf(grid, 'orca')) if (m.k === 'orca' && !m.gone && m.sex === 'M' && m.pod !== f.pod && ageOf(m, tick) > 13 && gap(m, f) < 12 && !kin(f, m)) { const s = taste(f, m); if (s > bs) { bs = s; best = m; } }
  return best;
}
// ---- ballena
export const whaleCarry = f => (0.8 + own(f, 2) * 0.2) * YEAR;
// ¿Está para otra cría? Descansó, tiene grasa de sobra y anda en su momento del año.
export const whaleKeen = (f, tick) => !f.preg && !f.lab && (f.restUntil ?? 0) < tick && (f.vf ?? 1) > 0.5 && (f.fat ?? 0.5) > 0.42 + own(f, 3) * 0.12 && ((tick / YEAR - own(f, 4) * 0.5) % 1 + 1) % 1 < 0.6;
