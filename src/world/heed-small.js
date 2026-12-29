// «Andá a un lugar» para los animales de tierra más chicos que se mueven con su propio paso (el jaguar, el mono, la tortuga...). Los grandes y la gente: ai/jobs/heed-jobs.js.
// Camina y nada por el mismo camino que ellos (voyage.js), mira alrededor y se queda a vivir por ahí: ese pasa a ser su lugar.
import { begin, GO, stuck } from './frenzy.js';
import { wetAt } from './otter-swim.js?v=605';
import { ashore, swimSpeed, swimStep, voyage, wetTile } from './voyage.js?v=605';
import { burst } from '../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';

const WALK = new Set(['jaguar', 'monkey', 'sloth', 'anteater', 'tortoise', 'crab', 'scorpion', 'mole', 'hedgehog', 'chameleon']);
const POINTS = new Set(['mole', 'hedgehog', 'scorpion', 'chameleon', 'crab']);   // en estos hx, hy es hacia dónde mira; en los demás, el centro de su territorio
export const canGo = c => WALK.has(c?.k) && !(c.mom && !c.mom.gone);       // la cría va con su madre
const trips = new WeakMap();                                               // el viaje de cada uno (no se guarda: al abrir la partida vuelve a buscar el camino)
export const heedDoing = c => { const v = c.whisp; return v?.k === 'go' && v.yes && !v.done && trips.has(c) ? (v.home ? 'nadando de vuelta a la orilla' : c.swim ? 'nadando adonde le dijo una voz' : 'yendo adonde le dijo una voz') : null; };

function route(grid, c, T) {
  const v = c.whisp, R = voyage(grid, Math.floor(c.x), Math.floor(c.y), v.x, v.y, { id: c.k, walk: T.v });
  if (!T.from || Math.hypot(T.from[0] - c.x, T.from[1] - c.y) > 2) { T.from = [c.x, c.y]; T.tries = 0; }
  T.way = R.path; v.short = R.short; T.tries++; T.near = 1e9; T.still = 0;
}
// ¿Desfallece y para a comer, tomar o dormir antes de seguir? food: lo peor entre comida y agua. A lo sumo medio día por parada: si no encontró, sigue igual.
export function rests(v, food, energy, tick) {
  if (v.pause ? food < 0.35 || energy < 0.35 : (food < 0.08 || energy < 0.03) && (v.pauseTo == null || tick > v.pauseTo + TPD / 2)) { if (!v.pause) { v.pause = true; v.pauseTo = tick + TPD / 2; } if (tick < v.pauseTo) return true; }
  v.pause = false; return false;
}
// Un paso. true: lo usó en obedecer. arrived: qué hacer al llegar (whisper.js).
export function heedStep(grid, rng, c, tick, arrived) {
  const v = c.whisp; let T = trips.get(c);
  if (!(v?.yes && !v.done && v.k === 'go' && canGo(c)) || c.nb || c.lab) { if (T) { trips.delete(c); if (c.k === 'mole') c.stroke = false; } return false; }
  if (!T) {
    if (stuck(c)) return false;                                           // recién nacido, o adentro de algo de donde no puede salir: apenas pueda
    begin(c, {}, rng); c.mv = null; T = { v: GO[c.k].dry[1] * (c.k === 'jaguar' ? 0.45 : 0.6), look: 0, s: null }; trips.set(c, T); route(grid, c, T);
  }
  const wet = wetAt(grid, c.x, c.y) && !grid.passable(Math.floor(c.x), Math.floor(c.y), false);   // (sobre un puente va caminando)
  if (!wet && !T.s && T.way.length > 3 && rests(v, Math.min(c.vf ?? 1, c.vw ?? 1), 1, tick)) { trips.delete(c); return false; }   // desfallece: primero come o toma, y después sigue
  c.s = GO[c.k].dry[0]; c.t = Math.max(c.t ?? 0, 5);
  if ((c.z ?? 0) > 0.05) { c.z = Math.max(0, c.z - 0.06); return true; }   // baja del árbol
  c.z = 0;
  const to = T.way[0];
  if (to && (wet || T.s || wetTile(grid, to))) {
    const s = T.s ??= { x: c.x, y: c.y, hx: c.face ?? 1, hy: 0, sv: 0 }, r = swimStep(grid, s, T.way, swimSpeed(c.k) * ((c.ve ?? 1) < 0.03 ? 0.45 : 1));
    c.x = s.x; c.y = s.y; if (Math.abs(s.hx) > 0.25) c.face = s.hx > 0 ? 1 : -1; if (POINTS.has(c.k)) { c.hx = s.hx; c.hy = s.hy; }
    const now = r !== 'land' && wetAt(grid, c.x, c.y); if (now !== !!c.swim) burst(c.x, c.y, 'splash', rng);
    c.swim = now ? 2 : 0; if (c.k === 'mole') c.stroke = now; c.tx = c.x; c.ty = c.y;
    if (now) c.ve = Math.max(0, (c.ve ?? 0.8) - 0.00016); if (r === 'land') T.s = null;
    return true;
  }
  if (to) {
    const X = to[0] + 0.5, Y = to[1] + 0.5, dx = X - c.x, dy = Y - c.y, d = Math.hypot(dx, dy), k = Math.min(d, T.v * (c.sk ?? 1));
    if (d < (T.way.length > 1 ? 0.4 : 0.15)) { T.way.shift(); T.near = 1e9; T.still = 0; return true; }
    if (d < T.near - 0.02) { T.near = d; T.still = 0; } else if (++T.still > 50) { if (T.tries < 10) route(grid, c, T); else { T.way = []; v.short = true; } return true; }
    if (!grid.passable(to[0], to[1], false)) { route(grid, c, T); return true; }
    c.x += dx / d * k; c.y += dy / d * k; c.tx = X; c.ty = Y; if (Math.abs(dx) > 0.1) c.face = dx > 0 ? 1 : -1; if (POINTS.has(c.k)) { c.hx = dx / d; c.hy = dy / d; }
    return true;
  }
  c.tx = c.x; c.ty = c.y;                                                 // ya está ahí
  if (!v.home && ++T.look < 90) { if (T.look % 30 === 0) c.face = -(c.face || 1); return true; }
  const s = wet && !v.home && ashore(grid, c.x, c.y);
  if (s) { v.home = true; v.sx = v.x; v.sy = v.y; [v.x, v.y] = s; route(grid, c, T); return true; }
  trips.delete(c); c.t = 20; if (c.k === 'mole') c.stroke = false; if (!wet) c.swim = 0; if (!POINTS.has(c.k)) { c.hx = c.x; c.hy = c.y; }   // su territorio empieza acá
  arrived(c, tick); return true;
}
