// La mente del jaguar para criar. Hasta la v809 todas las hembras quedaban preñadas el mismo día del año, del macho más cercano aunque no se hubieran visto, y los cachorros se iban
// todos la misma mañana. Ahora (ielc.libguides.com/sdzg/factsheets/jaguar/reproduction):
// · La hembra en celo recorre mucho y ruge fuerte. El macho que la oye decide si va: con hambre o miedoso, a lo mejor no.
// · Andan juntos un tiempo. Ella lo va tomando confianza y lo acepta, o lo saca a zarpazos y sigue llamando.
// · El cachorro se va cuando se anima (growing.js).
import { onesOf } from '../world/kinds.js';
import { mindOfC } from '../world/critter-mind.js';
import { hash } from '../core/rng.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { ready, adultAt, kin, taste } from './growing.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), all = grid => onesOf(grid, 'jaguar').filter(c => c.k === 'jaguar' && !c.gone);
export const CARRY = 1.6 * DAY;
// ¿Está en celo? Le viene cada tanto, y no con cachorros ni flaca. room: cuántos entran en la isla.
export const inHeat = (grid, f, tick, year, room) => f.sex === 'F' && !f.due && f.toBear == null && f.litter == null && ((tick / DAY + hash(f.e ?? 0, 271, 1) * 1.8) % 1.8) < 1
  && ready(f, tick, year, all(grid).filter(c => !c.young).length / (room + 1), { years: 2, from: -1, to: 1 }) && !all(grid).some(c => c.mom === f);
export const dayHunger = o => 0.42 + mindOfC(o).bold * 0.16;               // con cuánta hambre sale también de día
export const famished = o => (o.vf ?? 1) < dayHunger(o) && (o.ve ?? 1) > 0.2;   // el hambre no lo deja dormir
export const roars = f => 0.4 + mindOfC(f).bold * 0.25;
// Rugió: los machos que la oyen lo guardan. De noche se oye lejísimos.
export function heardBy(grid, f, tick) { for (const m of all(grid)) if (m.sex === 'M' && !m.young && gap(m, f) < 130 && !kin(f, m)) m.lure = { x: f.x, y: f.y, e: f.e, at: tick }; }
// ¿Va con ella? Devuelve la hembra a la que sigue o hacia donde la oyó.
export function pull(grid, o, tick) {
  const L = o.lure; if (!L || tick - L.at > 1.6 * DAY || !adultAt(o, tick, 2) || (o.shunE === L.e && tick - (o.shunAt ?? 0) < 1.5 * DAY)) return null;
  const f = all(grid).find(c => c.e === L.e); if (!f || f.due || f.toBear != null || f.sex === o.sex) return null;
  return gap(f, o) < 9 ? { x: f.x, y: f.y, f } : { x: L.x, y: L.y, f: null };
}
// Él le contesta con otro rugido: ella sabe por dónde viene.
export function answer(grid, m, tick) { const f = all(grid).find(c => c.e === m.lure?.e); if (f && gap(f, m) < 130) f.lure = { x: m.x, y: m.y, e: m.e, at: tick }; }
export const restless = (o, tick) => !!o.lure && !o.young && tick - o.lure.at < 0.4 * DAY && (o.ve ?? 1) > 0.35 + mindOfC(o).nervous * 0.15;
export const wants = o => 0.35 + mindOfC(o).bold * 0.3 - Math.max(0, 0.6 - (o.vf ?? 1)) * 0.8;
// Al lado: cada rato que pasan juntos ella lo conoce más. 1: lo acepta; -1: lo echa; 0: todavía no sabe.
export function weighs(f, m, tick) {
  if (f.wooing !== m.e) { f.wooing = m.e; f.wooAt = tick; return 0; }
  const time = tick - f.wooAt, like = taste(f, m); if (time > 0.12 * DAY && like > 0.62 - Math.min(0.3, time / DAY * 0.6) - mindOfC(f).social * 0.05) return 1;
  return time > 0.3 * DAY && like < 0.3 ? -1 : 0;
}
