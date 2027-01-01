// La vida del loro y del tucán, decidida por cada uno. Hasta la versión anterior un reparto diario le daba a cada macho la hembra más cercana, todas ponían en las
// mismas fechas, los huevos nacían por calendario y los pichones salían y se iban a una edad fija. Ahora (el día a día ya lo decidían solos, en world/jungle-birds.js):
// · Los solos se buscan, andan juntos y se van tomando cariño. Hacen pareja recién cuando los dos quieren, y con algunos no pasa nunca.
// · La hembra pone cuando viene comiendo bien, un huevo cada tanto. En el tucán empollan los dos (ielc.libguides.com/sdzg/factsheets/toco-toucan).
// · Los loros crían mejor al primero: al que nació bastante después le toca menos comida (vetmed.tamu.edu/news/press-releases/scarlet-macaws-play-favorites).
// · Cada pichón sale del hueco cuando se anima, y se va de con sus padres cuando ya se arregla solo.
import { mindOfC } from '../world/critter-mind.js';
import { breedBlockC } from './vitality.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=894';
import { hash } from '../core/rng.js';
import { favourite, fond } from './kith.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, own = (o, k) => hash(o.e ?? 0, 613, k), ageOf = (c, tick) => (tick - (c.born ?? -1e9)) / YEAR;
export const awake = (o, env) => env.hour >= 5.4 + own(o, 1) * 0.9 && env.hour < 18.5 + own(o, 2) * 0.9;
export const adult = (o, tick) => !o.young && ageOf(o, tick) > 1.2 + own(o, 3) * 0.6;
export const single = (o, tick) => adult(o, tick) && !(o.mate && !o.mate.gone);
export const kin = (a, b) => !!(a.fam && b.fam) && (a.fam[0] === b.e || a.fam[1] === b.e || b.fam[0] === a.e || b.fam[1] === a.e || (a.fam[0] >= 0 && a.fam[0] === b.fam[0]));
// Lo que le gusta el otro: cada uno tiene su gusto, y un poco pesa que esté sano y bien comido.
const taste = (a, b) => hash(a.e ?? 0, b.e ?? 0, 71) * 0.7 + (b.vh ?? 1) * 0.15 + (b.vf ?? 0.6) * 0.3;
// Pasaron un rato (dt pasos) cerca: se van tomando cariño, o no. true si los dos ya quieren.
export function grow(a, b, dt) {
  for (const [p, q] of [[a, b], [b, a]]) {
    const P = (p.pals ??= {}), k = q.e ?? 0; P[k] = Math.round(clamp((P[k] ?? 0) + (taste(p, q) - 0.45) * dt / DAY * (1 + mindOfC(p).social), 0, 1) * 1000) / 1000;
    const ks = Object.keys(P); if (ks.length > 6) { let lo = ks[0]; for (const x of ks) if (P[x] < P[lo]) lo = x; delete P[lo]; }
  }
  return a.pals[b.e ?? 0] > 0.45 && b.pals[a.e ?? 0] > 0.45;
}
// A quién quiere tener cerca: su pareja; el solo, al solo que más le gusta; el joven, a los suyos.
export function company(o, others, tick) {
  if (o.mate && !o.mate.gone) { const F = Math.hypot(o.mate.x - o.x, o.mate.y - o.y) < 2 && !o.eggs && !o.mate.eggs ? favourite(o, others, tick) : null; return F ? F.c : o.mate; }   // con su pareja al lado, puede ir con un amigo (kith.js)
  let best = null, bs = -1e9; const alone = single(o, tick);
  for (const c of others) {
    const d = Math.hypot(c.x - o.x, c.y - o.y), s = (o.pals?.[c.e ?? 0] ?? 0) + 0.8 * fond(o, c.e, tick) + (alone && c.sex !== o.sex && single(c, tick) && !kin(o, c) ? 0.6 + taste(o, c) * 0.5 : 0) + (o.young && c.home === o.home ? 1 : 0) - d * 0.03;
    if (s > bs) { bs = s; best = c; }
  }
  return best;
}
// crowd: cuántos hay para los árboles que hay (1: no entra ninguno más).
export function canLay(f, year, yearAt, crowd, tick) {
  return f.sex === 'F' && adult(f, tick) && !!f.mate && !f.mate.gone && !f.eggs && f.bredYear !== year && yearAt > 0.05 + own(f, 4) * 0.35 && yearAt < 0.7 && crowd < 1 && (f.vf ?? 0) > 0.5 + crowd * 0.3 && (f.mate.vf ?? 0) > 0.4 && !breedBlockC(f);
}
export const fledges = (c, tick, at) => { const a = ageOf(c, tick) / at, m = mindOfC(c); return a > 0.8 && (a > 1.8 || (a - 0.8) + m.bold * 0.4 + (c.vf ?? 0.6) * 0.3 - m.nervous * 0.3 > 0.5); };
export const goesAway = (c, tick, at) => { const a = ageOf(c, tick) / at, m = mindOfC(c); return a > 0.7 && (a > 1.8 || (a - 0.7) + (m.bold + m.curious) * 0.25 + (c.vf ?? 0.6) * 0.2 - m.social * 0.25 > 0.5); };
// Cuánto de la comida que trae le da a cada pichón. El que nació bastante después que el primero recibe menos, según el padre.
export function shareOf(o, c, kids) {
  if (o.k !== 'parrot') return 1;
  const first = Math.min(...kids.filter(q => q.young).map(q => q.born ?? 0)), late = c.young ? clamp(((c.born ?? 0) - first) / DAY - 0.2, 0, 1) : 0;
  return 1 - late * (0.6 - mindOfC(o).social * 0.3);
}
export function birdThought(c, tick) {
  if (c.young && c.nest) return '';
  if (c.sit && c.sex === 'M') return 'Me toca a mí darles calor mientras ella come.';
  if (!c.young && c.want === 'Social' && single(c, tick) && Object.values(c.pals ?? {}).some(v => v > 0.15)) return 'Ese me cae bien. Me quedo cerca.';
  return '';
}
