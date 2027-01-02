// Pelear cuerpo a cuerpo: lo que comparten todos los que se pegan de cerca, sean soldados, vecinos, lobos u osos.
//
// Nadie pega de lejos. Primero camina hasta tenerlo a mano (engage): se para de costado, frente a frente, a la distancia que da lo que lleva
// (el puño, la espada, la lanza o los dientes) y lo ancho que es el otro. Si varios van contra el mismo, cada uno busca su lugar: uno al lado,
// otro un poco atrás y otro un poco adelante. Después tira el golpe (blowNow): el gesto empieza, y recién cuando el arma llega al otro se sabe
// si le dio. Si en el medio el otro se corrió, pega en el aire.
// Lo que siente el que recibe el golpe no está acá: un animal lo decide en ai/temper.js (handled) y una persona en world/military.js (giveUp).
import { findPath } from '../ai/pathfinding.js';
import { SPECIES } from '../data/species.js';
import { muzzleOf } from '../ai/reach.js';
import { halfLong } from './bodies-apart.js';
import { FEET } from './solid.js';
import { felt } from './felt.js';
import { openWay } from './height.js';
import { RACE_ARMS } from '../data/race-arms.js?v=924';

// El gesto con un arma (render/entity-render.js lo lee en brain.strike): cuánto dura, en ticks, y en qué tick llega. Con el puño, brain.swing (world/brawl.js).
export const STRIKE = 10;
const LANDS = { thrust: 6, chop: 7, fists: 4, club: 7, sweep: 7 };
const ARM = { fists: 0.5, chop: 0.42, thrust: 0.68, club: 0.52, sweep: 0.7 };                     // hasta dónde llega desde el medio del cuerpo, en casillas (medido en los dibujos)
const SMALL = { camazotz: 0.6, dragon: 0.8, polar: 0.46, seal: 0.36, leopard: 0.52, seaotter: 0.3, jaguar: 0.42, anteater: 0.4, caiman: 0.55, sloth: 0.2, turtle: 0.28 };
const ROWS = [0, 0.48, -0.48];
const isE = x => typeof x === 'number';
const at = (w, x) => isE(x) ? w.get(x, 'Position') : x;
const footY = (w, x) => isE(x) ? w.get(x, 'Position').y : x.y - FEET;     // las criaturas chicas se dibujan justo en su punto
const half = (w, x) => isE(x) ? halfLong(w, x) : (SMALL[x.k] ?? 0.18) * (x.young ? 0.6 : 1);

// Con qué pega una persona: 'thrust' (lanza), 'chop' (espada, hacha o pico) o 'fists'.
export function armKind(w, e) {
  const s = w.get(e, 'Soldier');
  if (RACE_ARMS[s?.weapon]) return RACE_ARMS[s.weapon].arm;
  if (s?.weapon) return s.weapon === 'lanza' ? 'thrust' : 'chop';
  return (w.get(e, 'Spear')?.uses ?? 0) > 0 ? 'thrust' : w.get(e, 'Tool') || (w.get(e, 'Knife')?.uses ?? 0) > 0 ? 'chop' : 'fists';
}
// A qué distancia le llega a ese: de costado, de medio a medio.
export const armReach = (w, e, x, arm) => (w.has(e, 'Person') ? ARM[arm ?? armKind(w, e)] : muzzleOf(w, e) * 0.9) + half(w, x) * 0.8;

// Quién está peleando contra quién, para repartirse los lugares. No se guarda: se vuelve a armar solo.
const RING = new Map();
function rowFor(w, e, x, side, tick) {
  const key = isE(x) ? x : x.e; let L = RING.get(key);
  if (!L) { if (RING.size > 60) RING.clear(); RING.set(key, L = []); }
  L = L.filter(r => r.e !== e && tick >= r.at && tick - r.at < 8); RING.set(key, L);
  const row = ROWS.findIndex((_, k) => !L.some(r => r.side === side && r.row === k)), mine = { e, side, row: row < 0 ? e % 3 : row, at: tick };
  L.push(mine); return ROWS[mine.row];
}
// ¿El lugar de frente, de ese lado, ya lo ocupa otro, y del otro lado no hay nadie?
const crowded = (e, x, side, tick) => { const L = (RING.get(isE(x) ? x : x.e) ?? []).filter(r => r.e !== e && tick >= r.at && tick - r.at < 8); return L.some(r => r.side === side) && !L.some(r => r.side !== side); };
// El camino para pasar al otro costado sin atravesarlo: por atrás o por adelante. null: no hay por dónde.
function around(grid, p, x, y, tx, gates) {
  const X = Math.floor(x), Y = Math.floor(y), up = p.y < y ? -1 : 1, bx = Math.floor(tx), by = Y;
  if (!free(grid, tx, y, gates) || !openWay(grid, x, y + FEET, tx, y + FEET)) return null;
  for (const s of [up, -up]) {
    if (!free(grid, X, Y + s, gates)) continue;
    const a = findPath(grid, Math.floor(p.x), Math.floor(p.y), X, Y + s, { gates, maxNodes: 80 }), b = a && findPath(grid, X, Y + s, bx, by, { gates, maxNodes: 80 });
    if (b?.length && ![...a, ...b.slice(0, -1)].some(([i, j]) => i === X && j === Y)) { const way = [...a, ...b]; way.spot = [tx, y]; return way; }
  }
  return null;
}
const free = (grid, x, y, gates) => grid.inside(Math.floor(x), Math.floor(y)) && grid.passable(Math.floor(x), Math.floor(y), gates);
// Un pasito derecho, si se puede pisar ahí.
function nudge(ctx, e, x, y, v) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy), gates = w.get(e, 'Mover')?.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates; if (d < 0.03) return;
  const k = Math.min(v, d) / d, nx = p.x + dx * k, ny = p.y + dy * k;
  if (free(grid, nx, ny, gates) && openWay(grid, p.x, p.y + FEET, nx, ny + FEET)) { p.x = nx; p.y = ny; }
}
export const facing = (w, e, x) => { const p = w.get(e, 'Position'), q = at(w, x); if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; if (w.has(e, 'Person')) p.dir = 'side'; };

// Se le arrima hasta tenerlo a mano. Devuelve 'there' (le llega), 'going' (va para ahí) o 'no' (no hay por dónde).
// opts.gap: cuánto más lejos se para · opts.arm: con qué pega · opts.maxNodes: cuánto busca el camino · opts.walk: sin correr.
export function engage(ctx, e, x, job, opts = {}) {
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), q = at(w, x), qy = footY(w, x), m = w.get(e, 'Mover'), gates = m.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates;
  const gap = opts.gap ?? 0, L = armReach(w, e, x, opts.arm) + gap, dx = p.x - q.x, dy = p.y - qy, d = Math.hypot(dx, dy);
  if (d < 2.6) {
    if (job.flank == null && Math.abs(dx) > 0.3 && crowded(e, x, Math.sign(dx), tick)) {      // de este lado ya hay otro: lo rodea
      const s = -Math.sign(dx), way = around(grid, p, q.x, qy, q.x + s * L, gates); if (way) { job.flank = tick + 45; m.path = way; m.run = true; rowFor(w, e, x, s, tick); return 'going'; }
      job.flank = 0;
    }
    if (job.flank > tick && m.path.length && !(m.path.length === 1 && d < 1)) { rowFor(w, e, x, -Math.sign(dx) || 1, tick); m.run = true; return 'going'; }
    const side0 = Math.abs(dx) > 0.12 || !job.side ? (dx < 0 || (dx === 0 && e % 2) ? -1 : 1) : job.side;
    const side = [side0, -side0].find(s => free(grid, q.x + s * L, qy, gates) && openWay(grid, q.x, qy + FEET, q.x + s * L, qy + FEET)) ?? 0;
    if (!side) {                                                           // ninguno de los dos costados se pisa (agua, pared): desde donde se pueda
      if (d < L + 0.45) { m.path.length = 0; m.run = false; facing(w, e, x); return 'there'; }
    } else {
      job.side = side;
      const row = rowFor(w, e, x, side, tick), tx = q.x + side * L, ty = free(grid, q.x + side * L, qy + row, gates) ? qy + row : qy, tight = (half(w, e) + half(w, x)) * (isE(x) && w.has(x, 'Person') ? 1.1 : 0.75) + gap;
      if (dx * side > 0 && Math.abs(dx) <= L + 0.1 && Math.abs(dy) <= 0.6 && openWay(grid, p.x, p.y + FEET, q.x, qy + FEET)) {
        m.path.length = 0; m.run = false; m.vx = m.vy = 0; facing(w, e, x);
        if (Math.abs(dx) < (gap ? L - 0.05 : tight)) nudge(ctx, e, tx, p.y, 0.03);            // si el otro se le vino encima, no retrocede salvo que se tapen
        return 'there';
      }
      if (tick >= (job.stepAt ?? 0) || !m.path.length) {
        const cx = Math.floor(p.x), cy = Math.floor(p.y), gx = Math.floor(tx), gy = Math.floor(ty), path = gx === cx && gy === cy ? [[gx, gy]] : findPath(grid, cx, cy, gx, gy, { gates, maxNodes: 200 });
        if (path) { if (!path.length) path.push([gx, gy]); path.spot = [tx, ty]; m.path = path; job.stepAt = tick + 4; job.pathAt = 0; }
        else if (tick >= (job.stepAt ?? 0)) return 'no';
      }
      m.run = !opts.walk; return 'going';
    }
  }
  if (tick >= (job.pathAt ?? 0) || !m.path.length) {
    const path = findPath(grid, Math.floor(p.x), Math.floor(p.y), Math.floor(q.x), Math.floor(qy), { adjacent: true, gates, maxNodes: opts.maxNodes ?? 700 });
    if (!path) return 'no';
    m.path = path; job.pathAt = tick + 10;
  }
  m.run = !opts.walk;
  return 'going';
}

// Tira el golpe y dice qué pasó: 'hit' en el tick en que llega, 'miss' si el otro ya no estaba, o null. every: cuánto descansa entre uno y otro.
export function blowNow(ctx, e, job, near, every, arm = armKind(ctx.w, e)) {
  const { w, tick } = ctx, b = w.get(e, 'Brain');
  if (job.lands) { if (tick < job.lands) return null; job.lands = 0; return near ? 'hit' : 'miss'; }
  if (!near || tick < (job.next ?? 0)) return null;
  job.next = tick + every; job.lands = tick + LANDS[arm]; b[arm === 'fists' ? 'swing' : 'strike'] = tick;
  return null;
}
// El que lo recibe se sacude y da un paso atrás.
export function jolt(ctx, x, from, k = 0.1) {
  const { w, tick } = ctx; if (!isE(x) || !w.has(x, 'Position')) return;
  const p = w.get(x, 'Position'), q = at(w, from), b = w.get(x, 'Brain'), s = p.x < q.x ? -1 : 1; if (b) b.reel = tick; felt(x, from, q, tick);
  if (!b?.asleep && !b?.inside && !b?.inDen) nudge(ctx, x, p.x + s * k, p.y, k);
}

// Dos personas a las piñas: frente a frente, uno a cada lado, cada uno da su pasito y nunca adonde no se puede pisar.
export const NEAR = 0.8;                                                  // a esa distancia se alcanzan con el puño
export function squareUp(ctx, e, o, want = NEAR) {
  const { w } = ctx, p = w.get(e, 'Position'), q = w.get(o, 'Position'), side = p.x < q.x || (p.x === q.x && e < o) ? -1 : 1;
  p.face = -side; p.dir = 'side';
  nudge(ctx, e, (p.x + q.x) / 2 + side * want / 2, (p.y + q.y) / 2, 0.05);
}
export const toeToToe = (w, e, o) => { const p = w.get(e, 'Position'), q = w.get(o, 'Position'); return Math.abs(p.x - q.x) < NEAR + 0.15 && Math.abs(p.y - q.y) < 0.3; };
