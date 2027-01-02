// Los insectos que quedan en la isla de hielo (los soltaron ahí, o se los llevó el viento). No hay flores, pasto ni carne, y el frío los endurece en un
// rato: el que tiene alas se va volando sobre el mar. Qué se tomó de los de verdad:
// · Cruzan mares: en las plataformas del mar del Norte bajan nubes de moscas de las flores a descansar, con polen de la costa (npr.org).
// · El músculo del vuelo gasta casi todo en calor, y ese calor les templa el tórax por arriba del aire (Wikipedia, «Insect thermoregulation»):
//   por eso volando tardan más en entumecerse que posados.
// · El viento manda: a favor llegan rápido, en contra se cansan. El que se entumece o se queda sin fuerzas cae al mar.
// · El que no vuela no cruza: grillos, orugas y hormigas solo llegan a otra isla flotando arriba de algo. Se quedan, y si nadie los saca, se congelan.
//   La araña chica suelta un hilo y se la lleva el viento (spiders.js).
// Nadie los manda: cada uno se decide según su carácter y lo lejos que está la costa, y a oscuras o con lluvia no despega.
import { gnat } from './being.js';
import { hourOf } from '../core/calendar.js?v=925';
import { mindOfC } from './critter-mind.js';
import { isleTile } from './ice-isle.js';
import { wayBack } from './ice-exit.js';
import { coldTile, isNumb, COLD_TICK } from './bug-cold.js';
import { windAt } from './scent.js';
import { remember } from '../ai/mind.js';

const WING = { mosquito: 0.05, fly: 0.075, dragonfly: 0.11, butterfly: 0.065, beetle: 0.065, hopper: 0.075 };   // casillas por tick, volando derecho
const FLYS = { mosquito: 'buzz', fly: 'buzz', dragonfly: 'fly', butterfly: 'fly', beetle: 'fly', hopper: 'hop' };
const WARMTH = 0.35, SEA = 0.12, EFFORT = 0.00045, WIND = 0.022;          // cuánto del frío siente volando, cuánto sobre el mar, lo que gasta por tick, y lo que empuja el viento
const winged = b => WING[b.k] && !b.young && !b.sw && b.s !== 'pupa' && b.s !== 'dry' && b.s !== 'under' && !(b.k === 'beetle' && b.s === 'play');
const tileOf = (grid, b) => { const x = Math.floor(b.x), y = Math.floor(b.y); return grid.inside(x, y) ? y * grid.w + x : -1; };

// La tierra firme sin nieve más cercana, o la que haya. null si no hay.
export function farLand(grid, x, y) {
  const D = wayBack(grid); if (!D) return null;
  let best = -1, bd = Infinity;
  for (let i = 0; i < D.length; i++) {
    if (D[i] !== 0) continue;
    const X = i % grid.w, Y = (i / grid.w) | 0, d = Math.hypot(X + 0.5 - x, Y + 0.5 - y) + (coldTile(grid, X, Y) ? 40 : 0); if (d < bd) { bd = d; best = i; }
  }
  return best < 0 ? null : [best % grid.w + 0.5, ((best / grid.w) | 0) + 0.5];
}
// Cada tick, antes del frío (bug-cold.js). true: lo usó en irse. b.cross: { x, y } adonde va; se guarda con la partida.
export function bugExit(grid, b, tick) {
  if (!b.cross) {
    if (!WING[b.k] || (tick + Math.floor(b.x * 7)) % 20) return false;
    const i = tileOf(grid, b); if (i < 0 || !isleTile(grid.map, i)) { if (b.iced != null) b.iced = undefined; return false; }
    if (!winged(b) || isNumb(b) || grid.weather === 'rain' || (b.ve ?? 1) < 0.25) return false;
    const h = hourOf(tick); if (h < 6.5 || h >= 19) return false;
    b.iced ??= tick; const m = mindOfC(b), want = (b.cold ?? 0) * 6 + (tick - b.iced) / 200 + 0.4 * m.curious, fear = 0.5 + 0.7 * m.nervous - 0.4 * m.bold;
    if (want < fear) return false;
    const to = farLand(grid, b.x, b.y); if (!to) return false;
    remember(b, 'danger', b.x, b.y, tick, 0.6, 'frío');
    b.cross = { x: to[0], y: to[1] }; b.f = -1; b.perch = null; b.warm = null; if (gnat(b)) b.home = null; if (b.k === 'dragonfly') b.to = b.mate = null;
    tally(grid, 'bichoCruza');
  }
  const X = b.cross, dx = X.x - b.x, dy = X.y - b.y, d = Math.hypot(dx, dy) || 1, i = tileOf(grid, b), wd = grid.wind ?? windAt(grid, tick);
  const over = i >= 0 && grid.map.bio[i] != null && !isleTile(grid.map, i) && !grid.lakeWet?.[i] && grid.terrainPassable(i % grid.w, (i / grid.w) | 0);
  if (d < 0.6 || (over && !coldTile(grid, b.x, b.y))) { land(b, tick); tally(grid, 'bichoLlega'); return false; }
  const cold = coldTile(grid, b.x, b.y);
  b.cold = (b.cold ?? 0) + COLD_TICK * (cold ? WARMTH : SEA); b.ve = Math.max(0, (b.ve ?? 0.8) - EFFORT);
  if (isNumb(b) || b.ve < 0.03) {                                         // no da más: se cae
    b.cross = null; const wet = i >= 0 && !!grid.lakeWet?.[i]; b.z = 0; tally(grid, wet ? 'bichoAlMar' : 'bichoCae');
    if (!wet) return false;
    if (gnat(b)) { b.s = 'float'; b.wt = 0; } else b.out = 1;
    return true;
  }
  const v = Math.min(d, WING[b.k] * (0.65 + 0.35 * Math.min(1, b.ve / 0.3))), w = tick * 0.05 + (b.ph ?? 0), sway = Math.sin(w) * 0.25;
  const nx = b.x + (dx / d - dy / d * sway) * v + Math.cos(wd.a) * wd.s * WIND, ny = b.y + (dy / d + dx / d * sway) * v + Math.sin(wd.a) * wd.s * WIND;
  b.x = Math.max(0.1, Math.min(grid.w - 0.1, nx)); b.y = Math.max(0.1, Math.min(grid.h - 0.1, ny)); if (Math.abs(dx) > 0.1) b.face = dx > 0 ? 1 : -1;
  b.z = (b.z ?? 0) + Math.max(-0.03, Math.min(0.03, 0.75 + Math.sin(w * 1.7) * 0.2 - (b.z ?? 0)));   // bajo, casi rozando las olas, donde el viento frena menos
  b.s = FLYS[b.k]; b.tx = X.x; b.ty = X.y; b.hd = Math.atan2(dy, dx); if (b.k === 'butterfly') { b.alt = b.z; b.ph = (b.ph ?? 0) + 0.3; } if (b.k === 'beetle') b.goal = 'flee';
  if (b.k === 'hopper') { b.p = 0.5; b.fx = b.x; b.fy = b.y; b.dur = 8; b.hz = b.z; }
  return true;
}
function land(b, tick) {
  b.cross = null; b.iced = undefined; b.srch = 0;
  if (b.k === 'hopper') { b.p = 0; b.fx = b.x; b.fy = b.y; b.tx = b.x + 0.4 * (b.face ?? 1); b.ty = b.y; b.dur = 8; }   // el último tramo, planeando
  remember(b, 'food', b.x, b.y, tick, 0.2);
}
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
