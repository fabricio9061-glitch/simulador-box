// Las aves de tierra (buitre, águila, búho) y la comida que está en el agua. Ninguna flota ni hace pie en lo hondo: antes el buitre
// bajaba a un pez muerto y se quedaba comiendo, o esperando su turno, parado sobre el lago.
//   · lo chico que flota lo levanta al vuelo y lo lleva a la orilla: el buitre con el pico (de verdad solo carga cosas chicas y come en
//     tierra), el águila y el búho en las garras. A los pichones, el águila y el búho les llevan la presa; el buitre, el buche lleno.
//   · lo pesado que está a un paso de la orilla lo come ahí, con las patas en el agua baja.
//   · lo pesado que flota en lo hondo no es para ellas: lo dejan (o esperan en la orilla).
// Los estados son 'grab' (yendo a agarrarlo) y 'haul' (llevándolo). El cuerpo viaja de verdad: si lo suelta, cae donde está.
import { meatAt } from './bite.js';
import { FEET } from '../ai/reach.js';
import { KG } from '../ai/diet.js';
import { tileShape } from './solid.js';
import { onIce } from './icebergs.js?v=854';
import { burst } from '../core/fx.js';

const LIFT = { vulture: 1.6, eagle: 2.5, owl: 0.4 };                       // hasta cuántos kilos levanta
const HIGH = 0.75, FAR = 16;                                              // a qué altura lo lleva; hasta dónde busca una orilla (casillas)
const HANG = { vulture: 0.12, eagle: 0.2, owl: 0.2 };                      // cuánto cuelga por debajo de las patas

// ¿Hay agua ahí? (un puente, un muelle o una placa de hielo no cuentan)
export function wetAt(grid, x, y) {
  const X = Math.floor(x), Y = Math.floor(y); if (!grid.inside(X, Y)) return false;
  const i = Y * grid.w + X; return !!grid.lakeWet?.[i] && !grid.built?.[i] && !grid.terrainPassable(X, Y) && !onIce(grid, x, y);
}
// Hondo: sin tierra a un paso.
export const deepAt = (grid, x, y) => wetAt(grid, x, y) && wetAt(grid, x + 1, y) && wetAt(grid, x - 1, y) && wetAt(grid, x, y + 1) && wetAt(grid, x, y - 1);
const kgOf = car => (KG[car.id] ?? 30) * (car.crit?.sz ?? 1) * (car.meat / Math.max(1e-6, car.m0 ?? car.meat));
const light = (k, car) => kgOf(car) <= (LIFT[k] ?? 0);

// Dónde posarse más cerca de (x, y): tierra seca y despejada, con seco a los dos costados para poder comer parado. salt: para que no todos elijan la misma.
export function dryBy(grid, x, y, r = FAR, salt = 0) {
  let best = null, bd = 1e9; const X = Math.floor(x), Y = Math.floor(y);
  for (let k = 1; k <= r && k - 1 < bd; k++) for (let b = -k; b <= k; b++) for (let a = -k; a <= k; a += Math.abs(b) === k ? 1 : 2 * k) {
    const tx = X + a, ty = Y + b, d = Math.hypot(a, b) + ((tx * 7 + ty * 13 + Math.floor(salt * 31)) % 5) * (salt ? 0.5 : 0); if (d >= bd || !grid.inside(tx, ty)) continue;
    const dry = q => grid.passable(q, ty, false) && !wetAt(grid, q + 0.5, ty + 0.5) && !tileShape(grid, q, ty);
    if (dry(tx) && dry(tx - 1) && dry(tx + 1) && !grid.tree[(ty + 1) * grid.w + tx]) { bd = d; best = [tx + 0.5, ty + 0.6]; }   // (un árbol de adelante la taparía)
  }
  return best;
}
// ¿Puede comer ese cuerpo? En tierra o en la orilla, sí; en lo hondo, solo si lo levanta y tiene a dónde llevarlo.
export function canReach(grid, w, k, e) {
  const f = meatAt(w, e); if (!f || !deepAt(grid, f.x, f.y)) return !!f;
  return light(k, w.get(e, 'Carcass')) && !!dryBy(grid, f.x, f.y);
}
// Está en el agua y lo puede levantar: hay que ir a buscarlo.
export const toFetch = (grid, w, k, e) => { const f = meatAt(w, e); return !!f && wetAt(grid, f.x, f.y) && light(k, w.get(e, 'Carcass')) && !!dryBy(grid, f.x, f.y); };
// Alguien lo lleva por el aire ahora mismo.
export const carried = (grid, car) => (car?.air?.at ?? -9) >= (grid.tickNow ?? 0) - 1;

// Sale a buscarlo. e: el cuerpo; sin e, lo que ya tiene en las garras (o.ate: el pez que acaba de pescar).
export function grabStart(o, e) { o.haul = { e }; o.s = 'grab'; }
export function carryAshore(grid, o, then = 'eat') {
  const to = dryBy(grid, o.x, o.y); if (!to) return false;
  o.haul = { to, then }; o.s = 'haul'; return true;
}
// Un paso, yendo o llevándolo. Devuelve 'run' mientras vuela, 'there' cuando ya está en tierra con la comida, 'lost' si ya no la tiene, y null si no está en eso.
export function haulStep(grid, w, o, tick, fly3, v) {
  if (o.s !== 'grab' && o.s !== 'haul') { if (o.haul) o.haul = null; return null; }
  const H = o.haul, car = H?.e != null ? w?.get(H.e, 'Carcass') : null, f = car && meatAt(w, H.e);
  if (!H || (H.e != null && (!car || car.meat <= 0.1)) || (H.n = (H.n ?? 0) + 1) > 900) { o.haul = null; return 'lost'; }
  if (o.s === 'grab') {
    if (carried(grid, car) && car.air.by !== o.e) { o.haul = null; return 'lost'; }   // le ganó otro
    if (!fly3(o, f.x, f.y + 0.02, 0.2, v)) return 'run';
    H.to = dryBy(grid, f.x, f.y); if (!H.to) { o.haul = null; return 'lost'; }
    o.s = 'haul'; if (wetAt(grid, f.x, f.y)) burst(f.x, f.y, 'splash');
    (grid.eth ??= {}).aveSacaDelAgua = (grid.eth.aveSacaDelAgua ?? 0) + 1;
  }
  const [tx, ty] = H.to, d = Math.hypot(tx - o.x, ty - o.y), z = Math.min(HIGH, 0.05 + d * 0.5), step = v * (car ? 0.75 : 0.9), up = (o.z ?? 0) < z - 0.15 && d > 1.5;
  const there = up ? (fly3(o, o.x + (tx - o.x) / d * 0.5, o.y + (ty - o.y) / d * 0.5, z, step), false) : fly3(o, tx, ty, d < 0.3 ? 0 : z, step);   // primero gana altura, después baja en la orilla
  if (car) {
    const q = w.get(H.e, 'Position'), x = o.x + (o.face ?? 1) * (o.k === 'vulture' ? 0.28 : 0.02), y = o.y + 0.02 - (car.crit ? 0 : FEET);
    car.pull = { x: q.x, y: q.y, at: tick }; car.air = { z: Math.max(0, (o.z ?? 0) - (HANG[o.k] ?? 0.1)), was: carried(grid, car) ? car.air.z : 0, at: tick, by: o.e };
    q.x = x; q.y = y; if (there) car.air = null;
  }
  if (!there) return 'run';
  o.haul = null; return 'there';
}
// ¿Va por el aire en este paso?
export const airborne = (car, tick) => !!car?.air && !!car.pull && car.air.at === tick && car.pull.at === tick;
// A cuánto del suelo se ve el cuerpo que alguien lleva volando, entre un paso y el otro.
export const airOf = (car, tick, alpha = 1) => (car?.air && car.air.at >= tick - 1 ? car.air.was + (car.air.z - car.air.was) * Math.min(1, alpha) : 0);
