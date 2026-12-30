// La cría que muta (world/mutagen.js): no salta a ser un gigante adulto. Queda del tamaño que le toca a su edad, y sigue creciendo hasta alcanzar a los grandes, en el tiempo que le
// faltaba para hacerse adulta. En Brain.mutant.kid (o en Critter.kr.kid, la del mar y la que vuela) queda { at, until, y0 }: cuándo mutó, cuándo termina de crecer y cuánto medía entonces.
// Lo que mide (youth) entra solo en stature(), que es de donde sacan el tamaño todos los cuerpos. Lo que aguanta y lo que pega (vigor) va con el tamaño.
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';

const LEAST = 0.45, DAYS = { lizard: 5, spider: 4, caiman: 14, octopus: 7, bat: 6 };   // lo que mide la recién nacida contra el grande, y cuántos días le faltan a la más chica de las criaturas
// f: qué parte del camino a ser grande ya hizo (0 … 1); left: cuántos ticks le faltan.
export const newKid = (tick, f, left) => ({ at: tick, until: tick + Math.max(TPD, Math.round(left)), y0: LEAST + (1 - LEAST) * Math.min(1, Math.max(0, f)) });
export function kidBig(w, e, tick) {                                       // los animales grandes y la gente
  const sp = SPECIES[w.get(e, 'Species').id], t = w.get(e, 'Age')?.ticks ?? 1e12, all = sp.adultDays * TPD; return t < all ? newKid(tick, t / all, all - t) : undefined;
}
export function kidSmall(c, tick) {                                        // las criaturas chicas
  const f = c.k === 'spider' ? c.g ?? 1 : !c.young ? 1 : c.k === 'lizard' ? ((c.sz ?? 0.35) - 0.35) / 0.6 : c.k === 'octopus' ? ((c.sz ?? 0.25) - 0.25) / 0.75 : (tick - (c.born ?? tick)) / (DAYS[c.k] * TPD);
  return f < 1 && (c.young || c.k === 'spider') ? newKid(tick, f, (1 - Math.min(0.95, f)) * DAYS[c.k] * TPD) : undefined;
}
const kidOf = b => b?.mutant?.kid ?? b?.kid;
let now = 0;                                                               // el último tick que le pasaron: el que pregunta sin saber la hora usa ese
export function youth(b, tick = now) { now = tick; const K = kidOf(b); return K ? Math.min(1, K.y0 + (1 - K.y0) * Math.max(0, tick - K.at) / (K.until - K.at)) : 1; }
export const vigor = (b, tick) => youth(b, tick) ** 1.5;
export const isKid = (b, tick) => youth(b, tick) < 1;
export const size = (w, e, tick) => youth(w.get(e, 'Brain') ?? w.get(e, 'Critter')?.kr, tick);
// Cada tanto: a medida que crece aguanta más.
export function growUp(w, e, tick) {
  const K = w.get(e, 'Brain')?.mutant?.kid; if (!K) return; const H = w.get(e, 'Health'), to = Math.round(K.full * vigor(w.get(e, 'Brain'), tick)); if (to > H.max) { const k = to / H.max; H.max = to; H.hp *= k; const v = w.get(e, 'Vital'), M = w.get(e, 'Brain').eth; if (v) v.hpSeen = H.hp; if (M?.hp != null) M.hp = H.hp; }
}
export const kidText = b => (!b.morph && isKid(b) ? ' Todavía es una cría, y va a seguir creciendo.' : '');
