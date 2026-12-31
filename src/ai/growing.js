// Crecer y criar, cada uno a su tiempo. Lo comparten las especies que decidían todo en una fecha fija del año (perezosos, focas...).
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { YEAR } from '../core/calendar.js?v=839';
import { hash } from '../core/rng.js';

const own = (o, k) => hash(o.e ?? 0, 733, k);
export const ageOf = (c, tick) => (tick - (c.born ?? -1e9)) / YEAR;      // en años
export const adultAt = (c, tick, years) => !c.young && ageOf(c, tick) > years * (0.85 + own(c, 1) * 0.35);
export const kin = (a, b) => !!(a.fam && b.fam) && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || (a.fam[0] >= 0 && a.fam[0] === b.fam[0]));
// ¿Se anima a andar solo? at: más o menos a qué edad (años). El atrevido y bien comido, antes; el miedoso, después.
export const letsGo = (c, tick, at) => { const a = ageOf(c, tick) / at, m = mindOfC(c); return a > 0.7 && (a > 1.5 || (a - 0.7) + m.bold * 0.35 + (c.vf ?? 0.6) * 0.3 - m.nervous * 0.25 > 0.5); };
// ¿Está para tener cría? crowd: cuántos hay para lo que da el lugar (1: no entra ninguno más). from, to: qué parte del año le sirve; cada una tiene su momento adentro.
export function ready(f, tick, year, crowd, { years = 1.8, from = 0, to = 0.7 } = {}) {
  const y = (tick % YEAR) / YEAR;
  return f.sex === 'F' && !f.preg && !f.lab && f.bredYear !== year && adultAt(f, tick, years) && y >= from + own(f, 2) * (to - from) * 0.5 && y < to && crowd < 1 && (f.vf ?? 0.6) > 0.45 + crowd * 0.25 && !breedBlockC(f);
}
// Cuánto le gusta ese macho, de 0 a 1: que esté sano y bien comido, y su propio gusto.
export const taste = (f, m) => (m.vh ?? 1) * 0.25 + (m.vf ?? 0.6) * 0.3 + hash(f.e ?? 0, m.e ?? 0, 83) * 0.45;
export const snap = o => ({ e: o.e, mi: o.mi, gen: o.gen ?? 0 });        // lo que la cría hereda de cada uno (being.js: par)
