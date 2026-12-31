// La mente del cocodrilo: con quién, cuándo pone y cuándo se larga solo. Hasta la v803 todas las hembras hacían el nido los mismos días del año con el macho que hubiera, los huevos
// nacían todos a los cuatro días justos y los cocodrilitos dejaban a la madre el mismo día. Ahora:
// · El macho se acerca, chapotea y gruñe; ella deja que se arrime o se va. Prefiere al grande y al que gana las peleas (ielc.libguides.com/sdzg/factsheets/nile_crocodile/reproduction).
// · Pone cuando viene comiendo bien, porque casi no come mientras cuida. Cuánta hambre aguanta echada sobre el nido depende de cada una.
// · El calor apura los huevos. El cocodrilito se va cuando se anima.
import { mindOfC } from '../world/critter-mind.js';
import { onesOf } from '../world/kinds.js';
import { ready, adultAt, kin, taste, ageOf } from './growing.js';
import { warmOf } from '../world/cold-blood.js?v=832';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=832';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), lakeOf = (grid, L) => onesOf(grid, 'caiman').filter(c => c.k === 'caiman' && !c.gone && c.L === L);
export const CARRY = 0.8 * DAY;                                          // de que lo acepta a que pone
const willing = (grid, f, tick, year, room) => !f.nest && !f.mv && ready(f, tick, year, lakeOf(grid, f.L).filter(c => !c.mom).length / (room + 1), { years: 1.9, to: 0.7 }) && !lakeOf(grid, f.L).some(c => c.mom === f);
// La hembra lista más cerca, si a él le da el cuerpo para eso.
export function lady(grid, o, tick, year, room) {
  if (o.sex !== 'M' || !adultAt(o, tick, 1.8) || (o.vf ?? 1) < 0.4) return null; let best = null, bd = 30;
  for (const f of lakeOf(grid, o.L)) if (f.sex === 'F' && !kin(o, f) && !(o.shunE === f.e && tick - (o.shunAt ?? 0) < DAY)) { const d = gap(f, o); if (d < bd && willing(grid, f, tick, year, room)) { bd = d; best = f; } }
  return best;
}
export const courting = (o, tick) => 0.42 + mindOfC(o).bold * 0.25 + Math.min(3, o.wins ?? 0) * 0.04 - (warmOf(o) < 0.5 ? 0.3 : 0);
// ¿Lo acepta? Lo mira a él y se acuerda del que ya fue su pareja.
export const accepts = (f, m, tick) => taste(f, m) + Math.min(3, m.wins ?? 0) * 0.07 + Math.min(1, ageOf(m, tick) / 8) * 0.12 + (f.mate === m ? 0.12 : 0) > 0.66 - (tick % YEAR) / YEAR * 0.3;
// Cuánta hambre aguanta sin dejar el nido.
export const holdOut = o => 0.22 + mindOfC(o).nervous * 0.14 - mindOfC(o).social * 0.08;
export function crocThought(c, tick) {
  if (c.young) return '';
  if (c.want === 'Court' && c.s === 'float') return 'Chapoteo y gruño bajito: que vea lo grande que soy.';
  if (c.preg != null) return 'Llevo los huevos. Busco una orilla con pasto y sol.';
  if (c.s === 'nest' && (c.vf ?? 1) < 0.45) return 'Hace días que no como. Todavía aguanto: no dejo el nido solo.';
  return '';
}
