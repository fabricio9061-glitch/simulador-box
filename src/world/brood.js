// Los huevos de búhos, águilas y buitres. La hembra los pone en el nido (o.eggs: cuántos, cuándo y en qué nido) y se queda echada
// encima; el macho caza y le trae la comida, igual que después a los pichones (bite.js). Si pasa mucha hambre o sed deja el nido
// un rato y vuelve. A los dos días nacen (critter-life.js). Si se pierde el árbol, se pierden los huevos.
import { TICKS_PER_DAY } from '../core/time.js';

import { mindOfC } from './critter-mind.js';

export const INCUBATE = 2 * TICKS_PER_DAY;
export const broods = c => c.eggs?.home != null;                        // (la pata y la garza llevan sus huevos de otra manera)
export const atNest = (c, p) => !c.gone && c.k === p.k && c.home === p.home && ((c.young && c.nest) || broods(c));   // hay huevos o pichones en el nido de p
export const waitsFood = (c, p) => c !== p && !c.gone && c.k === p.k && c.home === p.home && ((c.young && (c.nest || (c.k === 'eagle' || c.k === 'vulture') && c.s === 'nest' || c.k === 'owl' && c.begs)) || c.sit);   // (el que ya vuela sigue pidiendo desde el árbol)   a quién le trae comida p
const BUSY = new Set(['eat', 'bring', 'swoop', 'dive', 'lift', 'drop', 'cache', 'grab', 'haul']);   // primero termina lo que tiene entre las garras
// Un paso de la que empolla. a, b: los dos lugares del nido. true si se ocupó del nido (no hace otra cosa).
export function broodStep(o, a, b, fly3, asleep) {
  if (!o.eggs) { o.sit = undefined; return false; }
  if (o.eggs.home !== o.home) { o.eggs = null; o.sit = undefined; return false; }
  const vf = o.vf ?? 1, vw = o.vw ?? 1;
  const grit = 0.2 + (1 - mindOfC(o).social) * 0.2;                         // una aguanta más hambre que otra sin levantarse
  if (vf < grit || vw < 0.2) o.off = true; else if (vf > 0.55 && vw > 0.6) o.off = undefined;
  if (o.off || BUSY.has(o.s)) { o.sit = false; return false; }
  const x = (a[0] + b[0]) / 2;
  if (!fly3(o, x, a[1], a[2], 0.1)) { o.s = 'home'; o.tx = x; o.ty = a[1]; o.tz = a[2]; o.sit = false; o.prey = null; o.preyE = null; return true; }
  o.s = asleep; o.sit = true; return true;
}
