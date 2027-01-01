// Comer de cerca, para las criaturas chicas (y para el que las caza a ellas). La misma regla que ai/reach.js: el bocado llega
// recién cuando la boca toca la comida. Acá están el paso final (arrimarse al costado y mirarla), el zarpazo con el que un
// zorro o una serpiente atrapan algo chico, y el vuelo al nido con la comida para los pichones.
import { shareOf } from '../ai/parrot-mind.js';
import { SPECIES } from '../data/species.js';
import { waitsFood } from './brood.js';
import { bodyFood, muzzleOf, FEET } from '../ai/reach.js';

// Del medio del cuerpo a la boca, en casillas (render: cada una con su tamaño).
const MOUTH = { camazotz: 0.4, dragon: 1.05, polar: 0.5, jaguar: 0.42, caiman: 0.58, vulture: 0.3, heron: 0.44, scorpion: 0.2, chameleon: 0.14, lizard: 0.13, fairy: 0.08, squirrel: 0.13, hedgehog: 0.14, mole: 0.12, crab: 0.12, eagle: 0.2, owl: 0, monkey: 0.2 };
export const mouthOf = o => (MOUTH[o.k] ?? 0.2) * (o.young ? 0.6 : 1);
// El cuerpo que flota se ve acostado, un poco más arriba de donde apoya: ahí lo muerde el que se ve desde arriba (el cocodrilo).
export const afloat = f => ({ x: f.x, y: f.y - 0.14, r: (f.r ?? 0) * 0.4 });
export const meatAt = (w, e) => (w?.has(e, 'Carcass') ? bodyFood(w, e) : null);
// Da un paso hacia el costado de la comida f ({ x, y, r }); true cuando ya la tiene en la boca. ok(x, y): por dónde puede ir.
export function mouthTo(o, f, v, ok = null) {
  const s = o.x <= f.x ? -1 : 1, L = mouthOf(o) + (f.r ?? 0);
  let tx = f.x + s * L, ty = f.y + 0.03;
  if (ok && !ok(tx, ty)) { if (ok(f.x - s * L, ty)) tx = f.x - s * L; else { tx = f.x; ty = f.y; } }   // de ese lado no se puede: del otro, o encima
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  if (d <= Math.max(v, 0.04)) { o.x = tx; o.y = ty; if (Math.abs(f.x - tx) > 0.02) { o.face = f.x > tx ? 1 : -1; if (o.hx != null && o.k !== 'jaguar') { o.hx = o.face; o.hy = 0; } } return true; }   // el que se ve desde arriba en el agua, también de frente a la presa
  o.x += dx / d * v; o.y += dy / d * v; if (o.k !== 'jaguar') { o.hx = dx / d; o.hy = dy / d; }   // (en el jaguar, hx y hy son el centro de su zona)
  if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1;
  return false;
}

// Un animal grande atrapa algo chico que tiene al lado: se le tira encima y queda con la boca en la presa, comiéndosela un
// momento. Devuelve false si no puede llegar (hay agua o una pared en el medio): entonces no lo atrapó.
export function pounceOn(w, grid, e, x, y, tick, chew = 0) {
  const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), b = w.get(e, 'Brain'); if (!p) return false;
  if (b && (b.inDen || b.inside || b.asleep)) return false;
  const L = muzzleOf(w, e), side = p.x <= x ? -1 : 1, gates = !!SPECIES[w.get(e, 'Species').id].opensGates;
  for (const s of [side, -side]) {
    const nx = x + s * L, ny = y - FEET + 0.05, tx = Math.floor(nx), ty = Math.floor(ny);
    if (!(tx === Math.floor(p.x) && ty === Math.floor(p.y)) && !grid.passable(tx, ty, gates)) continue;
    p.x = nx; p.y = ny; p.face = -s;
    if (m) { m.path.length = 0; m.run = false; m.vx = m.vy = 0; }
    if (chew && b) b.hold = { until: tick + chew, label: 'Come lo que atrapó', score: 1.7 };
    return true;
  }
  return false;
}

// La comida para los pichones viaja: el padre termina de cazar, vuela al nido y recién ahí se la da. o.kidMeal: cuánto les
// lleva. all: la reparte entre todos (buitres y garzas, que la devuelven del buche); si no, es para el más hambriento.
export const nestlings = (grid, o) => (grid.critters ?? []).filter(c => waitsFood(c, o));   // los pichones, o la madre que empolla (brood.js)
export function toNest(grid, o, then) {                                  // ¿tiene algo para llevar? Sale para el nido
  if (!(o.kidMeal > 0)) return false;
  if (!nestlings(grid, o).length) { o.kidMeal = 0; return false; }
  o.s = 'bring'; o.then = then; o.t = 0;
  return true;
}
// Un viaje largo se hace por lo alto: antes iban en línea recta de un punto bajo a otro, rozando el suelo y el agua como si caminaran por arriba.
export function cruise(o, tx, ty, tz, v, fly3) {
  const d = Math.hypot(tx - o.x, ty - o.y); if (d < 3) return fly3(o, tx, ty, tz, v);
  const high = Math.max(tz, Math.min(2.6, 0.6 + d * 0.35)), k = Math.min(1, 1.2 / d);
  fly3(o, o.x + (tx - o.x) * k, o.y + (ty - o.y) * k, (o.z ?? 0) < high - 0.2 ? (o.z ?? 0) + 0.7 : Math.max(high, (o.z ?? 0) - 0.3), v);
  return false;
}
export function bringStep(grid, o, at, fly3, feed, v, all = false) {     // devuelve true mientras va volando
  if (o.s !== 'bring') return false;
  const kids = nestlings(grid, o);
  if (kids.length && !cruise(o, at[0] - 0.22, at[1] + 0.02, at[2], v, fly3)) return true;
  o.face = 1;
  if (all) for (const c of kids) feed(c, o.kidMeal * shareOf(o, c, kids));
  else if (kids.length) { const old = o.k === 'eagle' ? kids.reduce((a, c) => (c.young && c.nest && (!a || c.born < a.born) ? c : a), null) : null, first = c => (c.vf ?? 1) - (c === old && (c.vf ?? 1) < 0.8 ? 0.25 : 0); feed(kids.reduce((a, c) => (first(c) < first(a) ? c : a)), o.kidMeal); }   // al que más hambre tiene; entre aguiluchos, el mayor gana de mano
  if (kids.length) (grid.eth ??= {}).comidaAlNido = (grid.eth.comidaAlNido ?? 0) + 1;
  o.kidMeal = 0; o.s = o.then ?? 'nest'; o.then = null; o.t = 30;
  return kids.length > 0;
}
