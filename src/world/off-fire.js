// Saca de encima de un fuego a los que no se pueden levantar solos (fire-ring.js dice dónde está cada uno). Corre al final de cada paso:
// · el que muere parado al lado cae para afuera: el cuerpo queda junto a las piedras y no encima;
// · la criatura chica que se durmió pegada se corre un poquito, sin despertarse del todo;
// · a la gente y los animales grandes los levanta ai/dry-bed.js; el que no puede caminar se arrastra con crawlOff.
import { besideFire, fireRings, overFire } from './fire-ring.js';
import { halfLong, halfOf } from './bodies-apart.js';
import { FEET, freeAt, walker } from './solid.js';
import { inBed } from './critter-mind.js';

// Medio largo del cuerpo echado: una persona acostada ocupa el doble que parada (bodies-apart.js da el ancho del que está de pie).
export const lyingHalf = (w, e) => halfLong(w, e) * (w.get(e, 'Species').id === 'human' ? 2 : 1);

// Un paso hacia afuera desde (x, y), los pies. Devuelve [x, y] o null si ya está bien.
function stepOff(grid, w, x, y, half, v) {
  const r = overFire(grid, w, x, y, half); if (!r) return null;
  const L = besideFire(r, x, y, half).filter(([a, b]) => grid.passable(Math.floor(a), Math.floor(b), false) && !overFire(grid, w, a, b, half)), to = L.find(([a, b]) => freeAt(grid, w, a, b, 0.05)) ?? L[0];
  if (!to) return null;
  const dx = to[0] - x, dy = to[1] - y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, v / d);
  return [x + dx * k, y + dy * k];
}
export function crawlOff(w, grid, e) {
  const p = w.get(e, 'Position'), q = stepOff(grid, w, p.x, p.y + FEET, lyingHalf(w, e), 0.05); if (!q) return false;
  p.x = q[0]; p.y = q[1] - FEET; return true;
}

const LAID = new Set(['rest', 'sleep', 'bask', 'nurse', 'still', 'lie']), laid = c => inBed(c) === true || LAID.has(c.s);
const GRAVE = new Set(['carry', 'dig', 'call', 'bye']);                   // lo llevan, o ya está donde lo despiden: la pira es a propósito
export function offFire(w, grid, tick) {
  if (!fireRings(grid, w).list.length) return;
  for (const e of w.query('Carcass', 'Position')) {
    const car = w.get(e, 'Carcass'), p = w.get(e, 'Position');
    if (car.pull?.at === tick || car.aloft || car.whale != null || GRAVE.has(car.fare?.phase)) continue;   // alguien lo lleva
    const big = w.has(e, 'Species'), up = big ? FEET : 0, half = (big ? lyingHalf(w, e) : car.crit ? halfOf(w, car.crit) : 0.2) * (car.small > 0 && big && !w.has(e, 'Age') ? car.small : 1), q = stepOff(grid, w, p.x, p.y + up, half, 2);
    if (q) { car.pull = { x: p.x, y: p.y, at: tick }; p.x = q[0]; p.y = q[1] - up; }
  }
  const { near } = fireRings(grid, w);                                   // casi todas están lejos de cualquier fuego: a esas no hay nada que mirarles
  for (const c of grid.critters ?? []) {
    if (!near.has(Math.floor(c.y) * grid.w + Math.floor(c.x)) || c.gone || c.aloft || c.out || !walker(c) || !laid(c)) continue;
    const q = stepOff(grid, w, c.x, c.y, halfOf(w, c), 0.12); if (q) { c.x = q[0]; c.y = q[1]; if (c.tx != null) { c.tx = c.x; c.ty = c.y; } }
  }
}
