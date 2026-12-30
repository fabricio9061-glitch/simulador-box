// Lo que hace el pato cuando no le alcanza la comida del fondo.
// · Moscas: nada hacia las que vuelan bajito sobre el agua y la orilla y las atrapa a picotazos. Los patos de verdad comen muchísimos
//   mosquitos y efímeras cuando salen del agua, también de noche (USGS, pubs.usgs.gov/publication/70210093).
// · Irse: lo decide por lo que le pasó a él. Mete la cabeza varias veces y no saca nada: se acuerda de que esa agua está pelada
//   y, con hambre, vuela a otra laguna o a la costa del mar. Los de verdad viajan poco si hay agua cerca y lejos si no hay, y
//   vuelven casi siempre a los lugares que ya conocen (doi 10.1186/s40462-016-0092-7).
import { gnat } from './being.js';
import { inWater, SOAKS } from './fly-water.js';
import { die } from './critter-mind.js';
import { fed } from './vitals.js';
import { ate } from '../ai/diet.js';
import { algaeOf } from './algae.js';
import { tallyMove } from '../ai/moving.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from './critters.js';

const EMPTY = 4;                                                         // zambullidas sin sacar nada para darla por pelada
const FORGET = 1.5 * TICKS_PER_DAY;                                      // después de esto vuelve a probar
const REACH = 0.55, LOW = 0.9;                                           // hasta dónde llega con el pico, y hasta qué altura
const SEES = 30;                                                         // desde el aire ve si esa agua está verde o pelada

// ---- moscas ----
export function flyInReach(grid, d, r) {
  let best = null, bd = r;
  for (const b of grid.bugs ?? []) {
    if ((!gnat(b) && !inWater(b)) || b.gone || (b.z ?? 0) > LOW) continue;
    const q = Math.hypot(b.x - d.x, b.y - d.y); if (q < bd) { bd = q; best = b; }
  }
  return best;
}
// true si en este tick se ocupó de las moscas.
export function snapFlies(grid, rng, d, tick, water, clear) {
  if ((d.s !== 'idle' && d.s !== 'dabble' && d.s !== 'swim') || d.z > 0.05 || (tick + (d.e ?? 0)) % 8 || tick < (d.noFly ?? 0)) return false;
  if ((d.vf ?? 1) > (d.snap ? 0.95 : 0.8)) { d.snap = undefined; return false; }
  const eating = d.s === 'dabble' && d.caught != null;                   // algo está sacando del fondo: solo le tira a la que le pasa al lado
  let to = flyInReach(grid, d, REACH);
  if (to) {
    d.face = to.x >= d.x ? 1 : -1;
    if (rng() < 0.4) {
      die(to, 'pato'); fed(d, SOAKS[to.k].food * 0.8); ate(d, to.k, true, 0.1); d.ate = (d.ate ?? 0) + 1; d.nada = Math.max(0, (d.nada ?? 0) - 1);
      d.snap = tick; tallyMove(grid, 'patoMosca');
    }
    if (!eating) { d.s = 'idle'; d.t = Math.max(d.t ?? 0, 10); d.snap ??= tick; }
    return !eating;
  }
  if (eating) return false;
  const r = (d.vf ?? 1) < 0.5 ? 6 : 3.5; let bd = r;
  for (const b of grid.bugs ?? []) {
    if ((!gnat(b) && !inWater(b)) || b.gone || (b.z ?? 0) > LOW) continue;
    const q = Math.hypot(b.x - d.x, b.y - d.y); if (q >= bd) continue;
    const k = Math.max(0, 1 - REACH * 0.7 / q), x = d.x + (b.x - d.x) * k, y = d.y + (b.y - d.y) * k;   // se arrima hasta tenerla a tiro, sin salir del agua
    if (!water(grid, x, y) || !clear(grid, d.x, d.y, x, y)) continue;
    bd = q; to = [x, y];
  }
  if (!to) { d.snap = undefined; return false; }
  if (d.snap && tick - d.snap > 300) { d.snap = undefined; d.noFly = tick + 400; return false; }   // no le sale: deja de correrlas un rato
  d.snap ??= tick; d.s = 'swim'; [d.tx, d.ty] = to;
  return false;                                                          // (nada hacia ahí en este mismo tick)
}

// ---- lo que recuerda del agua: d.bare = [laguna, cuándo la encontró pelada, ...] (lista de números: así se guarda con la partida) ----
export function noteDip(d, id, tick) {
  if (d.s !== 'dabble') return;
  const k = barePos(d, id);
  if (d.caught != null) { d.nada = 0; if (k >= 0) d.bare.splice(k, 2); return; }
  d.nada = (d.nada ?? 0) + 1;
  if (d.nada < EMPTY) return;
  if (k >= 0) d.bare[k + 1] = tick; else (d.bare ??= []).push(id, tick);
  if (d.bare.length > 12) d.bare.splice(0, 2);
}
const barePos = (d, id) => { for (let k = 0; k < (d.bare?.length ?? 0); k += 2) if (d.bare[k] === id) return k; return -1; };
export const isBare = (d, id, tick) => { const k = barePos(d, id); return k >= 0 && tick - d.bare[k + 1] < FORGET; };

// Otra agua donde probar: la más cercana que no recuerde pelada. ok(x, y): se puede llegar (la nidada va caminando).
export function elsewhere(grid, d, from, tick, { livable, coastOf, ok }) {
  const far = ok ? 30 : (d.vf ?? 1) < 0.25 ? 110 : 60;
  let best = null, bs = far;
  for (const o of grid.lakes) {
    if (o === from || !livable(o) || o.size < 8 || isBare(d, o.id, tick)) continue;
    const near = [];
    for (const i of o.sea ? coastOf(grid, o).tiles : o.tiles) {
      if (!grid.lakeWet[i]) continue;
      const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, q = Math.hypot(x - d.x, y - d.y);
      if (q < bs) near.push([q, x, y]);
    }
    if (!near.length) continue;
    near.sort((a, b) => a[0] - b[0]);
    if (near[0][0] < SEES && algaeOf(grid, o) < 0.12) continue;           // la ve pelada desde el aire
    const at = ok ? near.slice(0, 40).find(p => ok(p[1], p[2])) : near[0];
    if (!at) continue;
    const known = (d.mem?.food ?? []).some(m => Math.hypot(m.x - at[1], m.y - at[2]) < 6), s = at[0] * (known ? 0.6 : 1) + (o.sea ? 4 : 0);   // donde ya comió, mejor; el mar tiene olas y tiburones
    if (s < bs) { bs = s; best = { L: o, x: at[1], y: at[2] }; }
  }
  return best;
}
export function flyTo(d, x, y, rng, why) {                              // why: a qué va ('laguna', 'mar' o 'nido'), para la ficha y lo que piensa
  d.s = 'fly'; d.sx = d.x; d.sy = d.y; d.tx = x; d.ty = y; d.p = 0; d.z0 = d.z || 0; d.hz = 1.6 + rng() * 0.6; d.snap = undefined; d.trip = why;
  d.dur = clamp(Math.round(Math.hypot(x - d.x, y - d.y) / 0.12), 20, 600);
}
