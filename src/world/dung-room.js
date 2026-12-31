// Que la bosta no quede encimada: ni con otra bosta ni con nada de lo que hay en el suelo (plantas, piedras, hongos, casas, cercas, campos, nidos, cuerpos).
// Cuenta el dibujo entero, como en no-overlap.js. El animal que la va a dejar busca un claro a un paso; si no hay, se aguanta hasta moverse. Si después le
// aparece algo encima, se corre al claro de al lado, y si no hay lugar se deshace y abona (un brote, por ejemplo, la aprovecha).
import { openSpot, openNear } from './open-spot.js';
import { tileAt, wetAt } from './anywhere.js';
import { freeAt } from './solid.js';
import { covered } from './drawn-room.js';
import { onDen, onDig } from './on-den.js';
import { halfOf } from './bodies-apart.js';

const AIR = 0.03;                                                       // el aire que queda entre una cosa y la otra
export const DUNG_LOW = 3 / 32;                                         // cuánto baja el dibujo desde su punto (render/insects.js)
export const dungScale = big => (big < 0.5 ? 0.8 : 0.65 + 0.25 * big);   // el tamaño con que se dibuja: lo usa también render/insects.js
// Lo que ocupa: [medio ancho, alto, cuánto baja], en casillas. Las bolitas miden 8 × 4 puntos y la torta 12 × 6 (dungFrame).
const SIZE = big => { const s = dungScale(big) / 32; return big < 0.5 ? [4 * s, 4 * s - DUNG_LOW, DUNG_LOW] : [6 * s, 6 * s - DUNG_LOW, DUNG_LOW]; };

// (onDig de la casilla de atrás: el abanico de tierra que sale de una madriguera o una osera)
const taken = (grid, i) => covered(grid, i) || onDen(grid, i) || onDig(grid, i - grid.w) || grid.built?.[i] || grid.blocked?.[i] || grid.farm?.[i] || grid.map.wild?.[i] || grid.rocky?.[i];
// Los cuerpos y lo que quedó tirado, como cajas [izquierda, derecha, arriba, abajo]. Se arma una vez por vuelta.
export function lyingBoxes(w, grid) {
  const out = [], tick = grid.tickNow ?? 0;
  const body = (x, y, h) => out.push([x - h, x + h, y - 0.25, y + 0.42]);
  for (const e of w.query('Carcass', 'Position')) { const p = w.get(e, 'Position'), c = w.get(e, 'Carcass'); body(p.x, p.y, halfOf(w, w.has(e, 'Species') ? e : c.crit ?? {})); }
  for (const s of grid.scraps ?? []) if (tick < s.until) body(s.x, s.y, halfOf(w, s));
  for (const s of [...(grid.spears ?? []), ...(grid.arrows ?? [])]) if (s.miss) out.push([s.x1 - 0.3, s.x1 + 0.3, s.y1 - 0.5, s.y1 + 0.1]);
  return out;
}
// ¿Entra entera una bosta de este tamaño en (x, y)? list: las demás; lying: lyingBoxes; self: ella misma, si ya está.
export function dungFits(w, grid, x, y, big, list, lying, self = null) {
  const me = SIZE(big), [h, up, low] = [me[0] + AIR, me[1] + AIR, me[2] + AIR];
  for (const px of [x - h, x + h]) for (const py of [y - up, y + low]) {
    const i = tileAt(grid, px, py); if (i < 0 || wetAt(grid, i) || !grid.terrainPassable(i % grid.w, (i / grid.w) | 0) || taken(grid, i)) return false;
  }
  for (const o of list) { if (o === self || o.m <= 0 || Math.abs(o.x - x) > 1) continue; const s = SIZE(o.big); if (Math.abs(o.x - x) < s[0] + h && o.y + s[2] > y - up && o.y - s[1] < y + low) return false; }
  for (const b of lying) if (x + h > b[0] && x - h < b[1] && y + low > b[2] && y - up < b[3]) return false;
  return freeAt(grid, w, x, y, h) && openSpot(grid, x, y, [h, up, low]);
}
// El claro más cercano, a menos de r casillas (el mismo lugar, si está libre). null si no hay.
export function dungSpot(w, grid, x, y, big, r, list, lying, self = null) {
  const ok = (a, b) => dungFits(w, grid, a, b, big, list, lying, self);
  return ok(x, y) ? [x, y] : openNear(grid, x, y, SIZE(big), r, ok);
}
const round = v => Math.round(v * 100) / 100;
export const putAt = (d, at) => { d.x = round(at[0]); d.y = round(at[1]); };
// Acomoda las que quedaron encimadas. fresh: recién abierta la isla; puede haber muchas de antes de esta regla, y se busca más lejos.
export function spaceDung(w, grid, lying, fresh = false) {
  const L = grid.bugLife?.dung ?? [];
  for (const d of L) {
    if (d.m <= 0 || dungFits(w, grid, d.x, d.y, d.big, L, lying, d)) continue;
    const at = dungSpot(w, grid, d.x, d.y, d.big, fresh ? 2.5 : 0.8, L, lying, d);
    if (at) putAt(d, at); else d.m = 0;
  }
}
// Las que están encimadas: tiene que dar vacío (overlaps, en no-overlap.js).
export function dungClashes(w, grid) {
  const L = grid.bugLife?.dung ?? [], lying = lyingBoxes(w, grid);
  return L.filter(d => d.m > 0 && !dungFits(w, grid, d.x, d.y, d.big, L, lying, d));
}
