// Cuántos entran en una casa y qué hace el hijo que creció (lo pidió el dueño el 2 ene): cada mejora da más lugar para la familia, nadie se va por
// estar apretado con los suyos, la pareja nueva se va a vivir junta y el que quiere irse solo lo decide él.
// · El lugar es una guía para el que busca un hijo y para la ficha: no echa a nadie. Choza, 2 adultos y 2 hijos; de madera, 3 y 4; de piedra o ladrillo, 4 y 6.
// · En la vida real hay de las dos cosas: parejas que arman casa aparte y familias grandes bajo un techo (en.wikipedia.org/wiki/Neolocal_residence,
//   pmc.ncbi.nlm.nih.gov/articles/PMC7039508). Por eso no hay una regla para todos: pesan el carácter, el cariño y si los padres están viejos o mal.
import { mindOf } from '../ai/mind.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { frail } from './make-room.js?v=940';
import { opinion } from './social.js';

export const kidRoom = st => Math.max(2, 2 * ((st?.beds ?? 0) - 1));
const many = (n, a, b) => `${n} ${n === 1 ? a : b}`;
export const fits = st => `${many(st.beds, 'adulto', 'adultos')} y ${many(kidRoom(st), 'hijo', 'hijos')}`;
export const liveLine = st => { const n = st.owners?.length ?? 0; return `${!n ? 'No vive nadie' : n === 1 ? 'Vive 1' : `Viven ${n}`} · entran ${fits(st)}`; };
export const fullness = st => (st.owners?.length ?? 0) / Math.max(1, st.beds + kidRoom(st));

// Los padres con los que vive.
export function parentsIn(w, e, hut) {
  const f = w.get(e, 'Family'), L = hut != null ? w.get(hut, 'Structure')?.owners ?? [] : [];
  return [f?.mother, f?.father].filter(o => o != null && L.includes(o));
}
const own = e => (e * 0.6180339) % 1;                                    // lo suyo, que no cambia: a unos les tira la casa y a otros la propia
// Cuántas ganas tiene de tener su propia casa: más de 0, se va si hay una. De a dos les dan más ganas.
export function wantsOut(w, e, hut, paired = false) {
  const P = parentsIn(w, e, hut), age = (w.get(e, 'Age')?.ticks ?? 0) / (SPECIES.human.adultDays * TICKS_PER_DAY);
  if (!P.length || lifeStage(w, e) === 'young' || w.has(e, 'Grief') || frail(w, e) || (!paired && age < 1.25)) return -1;
  const m = mindOf(w, e), love = P.reduce((s, o) => s + opinion(w, e, o), 0) / P.length, need = P.some(o => lifeStage(w, o) === 'old' || frail(w, o));
  return (paired ? 0.3 : -0.2) + 0.4 * (own(e) - 0.5) + 0.5 * (m.bold - 0.5) + 0.4 * (m.curious - 0.5) - 0.35 * (m.social - 0.5) + 0.1 * Math.min(1.5, age - 1) - 0.3 * love - (need ? 0.25 : 0);
}
