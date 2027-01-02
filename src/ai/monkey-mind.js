// La vida del mono, decidida por cada uno. Hasta la versión anterior todas las crías se bajaban del lomo el mismo día del año, todas las monas parían el mismo día
// y, si la tropa pasaba de catorce, cinco jóvenes al azar se iban juntos en una fecha fija. Ahora (lo del día a día ya lo decidían solos, en world/monkeys.js):
// · La cría se baja del lomo cuando se anima: antes la atrevida y bien comida, después la miedosa.
// · La mona elige con quién, de los que conoce, y cría cuando viene comiendo bien. Con la tropa apretada tiene que estar mejor todavía.
// · Se va de la tropa el que se harta: por hambre, porque le ganan todos, porque son muchos o por puro curioso. Los machos jóvenes, casi siempre, y
//   muchas veces de a varios, con hermanos o amigos (Jack y Fedigan: 7 de cada 10; laisbell.faculty.ucdavis.edu, Schoof y otros 2009). Las hembras se quedan con las suyas.
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { standing } from './rank.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=951';
import { hash } from '../core/rng.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, own = (o, k) => hash(o.e ?? 0, 557, k);
export const ageOf = (c, tick) => (tick - (c.born ?? -1e9)) / YEAR;
export const adult = (c, tick) => !c.young && !c.mom && ageOf(c, tick) > 1.7 + own(c, 1) * 0.7;
// Parientes: madre e hijo, o hermanos.
export const kin = (a, b) => !!(a.fam && b.fam) && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || (a.fam[0] >= 0 && a.fam[0] === b.fam[0]));
export const weaned = (c, tick) => { const a = ageOf(c, tick), m = mindOfC(c); return a > 0.45 && (a > 1.1 || (a - 0.45) * 1.1 + m.bold * 0.3 + (c.vf ?? 0.6) * 0.25 - m.nervous * 0.2 > 0.55); };
const bond = (a, b) => (a.pals?.[b.uid] ?? 0) + (kin(a, b) ? 0.4 : 0);

// ¿Está para criar? room: cuánta tropa entra en estos montes (0 a 1 y más).
export const canBreed = (f, year, yearAt, crowd, tick) => f.sex === 'F' && adult(f, tick) && !f.preg && !f.lab && f.bredYear !== year && yearAt > own(f, 2) * 0.5 && (f.vf ?? 0.6) > 0.5 + clamp(crowd) * 0.35 && crowd < 1 && !breedBlockC(f);
// Con quién: el que está cerca, le cae bien, viene sano y no se deja ganar. Cuanto más avanza el año, menos pide.
export function suitor(f, troop, tick, yearAt) {
  let best = null, bs = 0.55 - yearAt * 0.3; const keys = troop.map(c => c.uid).filter(Boolean);
  for (const m of troop) {
    if (m.sex !== 'M' || !adult(m, tick) || kin(f, m) || Math.hypot(m.x - f.x, m.y - f.y) > 4) continue;
    const r = standing(m, keys, tick), s = (r.known ? r.below / r.known : 0.4) * 0.3 + (f.pals?.[m.uid] ?? 0) * 0.35 + (m.vh ?? 1) * 0.15 + (m.vf ?? 0.6) * 0.15 + hash(f.e ?? 0, m.e ?? 0, 61) * 0.3;
    if (s > bs) { bs = s; best = m; }
  }
  return best;
}
// Cuánto le tira irse de su tropa. Se le junta de a poco (itch), y también se le pasa.
export function itches(o, troop, tick, dt) {
  const m = mindOfC(o), a = ageOf(o, tick), near = troop.filter(c => c !== o && !c.mom), r = standing(o, near.map(c => c.uid).filter(Boolean), tick), male = o.sex === 'M';
  const age = male ? (o.roved ? 0.12 : 0.4 * clamp((a - 1) / 1.5)) : 0;
  const tie = Math.max(0, ...near.map(c => bond(o, c))), kid = !male && troop.some(c => c.mom === o) ? 0.3 : 0;
  const urge = age + clamp((near.length - 11) / 8) * 0.5 + (r.known ? r.above / r.known : 0) * 0.2 + clamp(0.6 - (o.vf ?? 1)) * 0.7 + m.curious * 0.2 + m.bold * 0.1 - m.nervous * 0.15 - tie * 0.25 - kid;
  o.itch = Math.round(clamp((o.itch ?? 0) + (urge - 0.4) * dt / DAY * 0.7) * 1000) / 1000;
  return o.itch >= 1;
}
// Lo ven irse. El que también tenía ganas y lo quiere, se va con él; un hermano o un amigo del alma, aunque no lo hubiera pensado tanto.
export const joins = (p, o) => bond(p, o) * 0.8 + (p.itch ?? 0) * 0.7 - mindOfC(p).nervous * 0.15 > 0.6;
// A qué tropa se arrima: la más cerca, con lugar, y mejor si ya hay alguien conocido.
export function newGroup(o, troops, membersOf, max) {
  let best = null, bs = 0;
  for (const T of troops) {
    if (T.id === o.troop || T.id === o.wasTroop) continue;
    const mem = membersOf(T), d = Math.hypot(T.hx - o.x, T.hy - o.y); if (!mem.length || mem.length >= max || d > 90) continue;
    const s = 1 - d / 120 + Math.max(0, ...mem.map(c => bond(o, c))) * 0.5 + mem.filter(c => c.sex !== o.sex).length * 0.03 - mem.length / max * 0.3;
    if (s > bs) { bs = s; best = T; }
  }
  return best;
}
export function monkeyThought(c, tick) {
  if (c.young) return '';
  if (c.newAt != null && tick - c.newAt < DAY) return 'Dejé mi tropa. Acá todavía me miran raro.';
  if (c.preg) return 'Llevo una cría en la panza.';
  if ((c.itch ?? 0) > 0.75) return 'Esta tropa ya me queda chica. Un día de estos me voy.';
  return '';
}
