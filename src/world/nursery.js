import { canMilk, milk } from './reserves.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { goTo, seaAt } from './cold-shore.js';
import { lineDry } from './ground-path.js';
import { bergAt } from './icebergs.js?v=913';
import { fed } from './vitals.js';

// Dónde paren y cómo cuidan a las recién nacidas la osa polar y la jaguar.
// · Las de verdad se apartan antes de parir: la osa, tierra adentro y lejos del agua; la jaguar, a lo más tupido del monte. Los cachorros nacen
//   ciegos y no la siguen: pasan los primeros meses escondidos ahí. La osa no se mueve de al lado; la jaguar sale a cazar y vuelve a darles de mamar.
// · Antes nacían donde estuviera la madre en ese momento (la osa, a veces nadando) y la seguían desde el primer paso.
// · En la isla de hielo nadie hace guaridas (regla del dueño): la osa se echa sobre la nieve, sin cueva.
// o.toBear: el día en que le toca (pasos); o.lair: el lugar que eligió; o.litter: cuándo nacieron. En la cría, lair: dónde la dejó su madre.
const STAY = { polar: 1.2, jaguar: 1.3 }, HUNGRY = { polar: 0.3, jaguar: 0.5 }, LABOR = 420, GIVE_UP = 2, THIRSTY = 0.3;   // en días; con qué hambre se va a buscar comida; pasos del parto
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const expect = (o, tick) => { o.toBear = tick; o.lair = o.labor = null; };
export const tiny = (o, tick) => !!o.lair && !!o.young && tick - (o.born ?? 0) < STAY[o.k] * TICKS_PER_DAY;

const near = (grid, x, y, r, test) => { let n = 0; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const X = Math.floor(x) + i, Y = Math.floor(y) + j; if (grid.inside(X, Y) && test(X, Y)) n++; } return n; };
// Hielo que flota no sirve: se mueve y se deshace.
const ground = (grid, x, y) => grid.inside(Math.floor(x), Math.floor(y)) && grid.passable(Math.floor(x), Math.floor(y), false) && !seaAt(grid, x, y) && !bergAt(grid, x, y) && !grid.fire?.[Math.floor(y) * grid.w + Math.floor(x)];
const wet = grid => (X, Y) => seaAt(grid, X + 0.5, Y + 0.5) || grid.lakeWet?.[Y * grid.w + X];
function look(grid, rng, o) {
  const cat = o.k === 'jaguar'; let best = null, bs = 0;
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(o.x + (rng() - 0.5) * 26) + 0.5, y = Math.floor(o.y + (rng() - 0.5) * 26) + 0.6;
    if (!ground(grid, x, y) || (cat && !lineDry(grid, o.x, o.y, x, y))) continue;
    const shore = near(grid, x, y, 2, wet(grid)), s = 10 - shore - gap(o, { x, y }) * 0.1 + (cat ? near(grid, x, y, 2, (X, Y) => grid.tree[Y * grid.w + X]) * 0.6 : near(grid, x, y, 4, wet(grid)) * -0.15);
    if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}
const walkTo = (grid, o, [x, y], v, swim) => goTo(grid, o, x, y, v, swim);

// La madre, cuando no está cazando ni comiendo. bear(): nacen. Devuelve true si se ocupó de esto.
export function mothering(grid, rng, o, tick, v, swim, bear) {
  if (o.toBear != null) {
    if (((o.vf ?? 1) < 0.25 || (o.vw ?? 1) < THIRSTY || o.dk) && o.labor == null) return false;   // primero come y toma agua
    if (tick - o.toBear > GIVE_UP * TICKS_PER_DAY) { o.toBear = o.lair = o.labor = null; return false; }   // no encontró dónde
    if (!o.lair) { if (tick % 20) return false; o.lair = look(grid, rng, o); if (!o.lair) return false; }
    if (gap(o, { x: o.lair[0], y: o.lair[1] }) > 0.3) {
      o.s = 'walk'; o.labor = null;
      if (walkTo(grid, o, o.lair, v, swim) === 'lost') o.lair = null;
      return true;
    }
    o.s = 'rest'; o.t = 60; o.labor ??= tick;
    if (tick - o.labor < LABOR) return true;
    if (!ground(grid, o.x, o.y)) { o.lair = o.labor = null; return true; }
    o.toBear = o.labor = null; o.litter = tick; bear(); return true;
  }
  if (o.litter == null) return false;
  if (tick - o.litter >= STAY[o.k] * TICKS_PER_DAY || (tick % 60 === 0 && !o.lab && !grid.critters.some(c => c.mom === o && !c.gone))) { o.litter = o.lair = null; o.out = false; return false; }
  o.out = (o.vf ?? 1) < (o.out ? 0.8 : o.k === 'polar' && (o.fat ?? 0) > 0.25 ? 0.14 : HUNGRY[o.k]) || (o.vw ?? 1) < (o.out ? 0.8 : THIRSTY);   // con hambre o con sed sale (la osa gorda aguanta con su grasa), y vuelve cuando comió y tomó (sin agua tampoco hay leche)
  if (o.out || !o.lair) return false;
  if (gap(o, { x: o.lair[0], y: o.lair[1] }) > 0.3) { o.s = 'walk'; if (walkTo(grid, o, o.lair, v * 1.3, swim) === 'lost') o.t = 0; return true; }
  o.s = 'rest'; o.t = 60; return true;
}
// La recién nacida: no camina todavía. Duerme y mama, pegada a su madre o sola entre las matas hasta que vuelva.
export function pupStep(grid, o, m, tick) {
  if (!tiny(o, tick)) { o.lair = null; return false; }
  if (!ground(grid, o.x, o.y) || gap(o, { x: o.lair[0], y: o.lair[1] }) > 1.5) { o.lair = null; return false; }   // se inundó, se prendió fuego o la llevaron a otro lado: va con su madre
  o.s = 'rest'; o.goal = null; o.play = null;
  if (tick % 100 === 0 && gap(o, m) < 1.4 && (o.vf ?? 1) < 0.9 && canMilk(m, 0.15)) { fed(o, 0.05); milk(m, 0.004); }
  return true;
}
// El lugar de cada una, contra la panza de la madre.
export const cradle = (o, k) => ({ x: o.x + (k ? 0.42 : -0.38), y: o.y + 0.2, lair: [...(o.lair ?? [o.x, o.y])] });
export const nurseryText = (c, tick) => (c.toBear != null ? (c.labor != null ? 'echada: está por parir' : c.lair ? 'buscando un lugar tranquilo para parir' : null)
  : c.litter != null ? (c.out ? c.dk ? 'salió a tomar agua: sus recién nacidos la esperan escondidos' : 'salió a cazar: sus recién nacidos la esperan escondidos' : c.s === 'rest' ? 'echada con sus recién nacidos: no los deja solos' : 'volviendo con sus recién nacidos') : tiny(c, tick) ? 'recién nacido: todavía no camina, duerme y mama' : null);
