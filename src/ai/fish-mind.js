// La mente del pez para criar. Hasta la v808 los peces de cada lago desovaban todos el mismo día, con el primer macho de la lista. Ahora cada hembra tiene su momento, y si no juntó
// reservas ese año no desova (pasa mucho de verdad: pmc.ncbi.nlm.nih.gov/articles/PMC3384173). Va con el macho que más le gusta de los que tiene cerca.
import { breedBlockC } from './vitality.js';
import { taste } from './growing.js';
import { hash } from '../core/rng.js';
import { YEAR } from '../core/calendar.js?v=951';

const own = (o, k) => hash(o.e ?? 0, 911, k), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// ¿Está en su época? Cada uno arranca cuando le toca; len: qué parte del año le dura.
export const inSeason = (c, tick, len) => ((tick / YEAR - own(c, 1) * 0.35) % 1 + 1) % 1 < len;
const grown = c => !c.gone && !c.young && (c.sz ?? 1) >= 0.8;
// La carpa pone varias veces mientras coma bien; las otras del lago, una sola vez por año.
export const lakeRipe = (m, tick) => grown(m) && m.sex === 'F' && (m.vf ?? 0.6) > 0.36 + own(m, 2) * 0.16 && inSeason(m, tick, m.sp ? 0.4 : 0.6) && tick - (m.laid ?? -1e9) > (m.sp ? 0.6 : 0.5) * YEAR && !breedBlockC(m);
export const seaRipe = (m, tick) => grown(m) && m.sex === 'F' && (m.vf ?? 0.6) > 0.42 + own(m, 2) * 0.16 && (m.eggAt ?? 0) <= tick && (m.sp === 2 || inSeason(m, tick, 0.7)) && !breedBlockC(m);   // la sardina, casi todo el año
export function mateFor(m, fish, r) {
  let best = null, bs = -1e9;
  for (const o of fish) if (o.sex === 'M' && o.sp === m.sp && grown(o)) { const d = gap(o, m); if (d < r) { const s = taste(m, o) - d * 0.03; if (s > bs) { bs = s; best = o; } } }
  return best;
}
