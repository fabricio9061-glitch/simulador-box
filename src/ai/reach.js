// Arrimarse a la comida: nadie come de lejos. Antes de cada bocado el animal camina hasta quedar pegado, de costado y con
// la boca sobre la comida (el cuerpo de la presa, un huevo, una mata, la panza de la madre), y se queda mirándola. Si varios
// comen de lo mismo, cada uno busca su lugar alrededor. Recién cuando la boca llega puede comer.
import { findPath } from './pathfinding.js';
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { size } from '../world/mutant-kid.js?v=954';
import { onWall, openWay, who } from '../world/height.js';

// Del medio del cuerpo a la punta de la boca con la cabeza gacha, en casillas (medido en los dibujos: render/beasts.js).
const MUZZLE = { socavon: 1.2, encono: 1.3, raigon: 1.25, amasijo: 1.2, engendro: 1.25, lobizon: 0.75, aracne: 0.95, sobek: 2.9, atomo: 3.1, bigfoot: 0.62, coloso: 2.1, lion: 0.58, gorilla: 0.56, dog: 0.36, cat: 0.24, meerkat: 0.26, otter: 0.34, aardvark: 0.5, ratel: 0.36, wolf: 0.47, fox: 0.33, bear: 0.6, snake: 0.34, viper: 0.27, cobra: 0.42, boa: 0.5, boar: 0.47, pig: 0.45, cerdoli: 0.46, deer: 0.48, moose: 0.66, unicorn: 0.58, goat: 0.36, sheep: 0.36, cow: 0.57, rabbit: 0.22, mouse: 0.18, chicken: 0.2, human: 0.22, elephant: 1.05 };
const CUB = 0.7;                                                          // la cría es más corta
export const muzzleOf = (w, e) => (MUZZLE[w.get(e, 'Species')?.id] ?? 0.4) * (w.has(e, 'Age') && lifeStage(w, e) === 'young' ? CUB : 1) * size(w, e);
// Los animales grandes se dibujan con los pies un poco más abajo que su posición; las criaturas chicas, justo en ella.
export const FEET = 0.35;
// La comida: { x, y } es dónde se la ve apoyada en el suelo; r, cuánto ocupa a cada lado.
const HALF = { camazotz: 0.6, socavon: 0.7, encono: 0.68, raigon: 0.66, amasijo: 0.72, engendro: 0.62, lobizon: 0.42, aracne: 0.6, sobek: 1.9, atomo: 1.9, bigfoot: 0.45, coloso: 1.7, dragon: 1.05, lion: 0.5, gorilla: 0.4, dog: 0.32, cat: 0.2, meerkat: 0.18, otter: 0.3, aardvark: 0.38, ratel: 0.3, cow: 0.5, bear: 0.5, deer: 0.45, moose: 0.6, unicorn: 0.52, wolf: 0.42, boar: 0.34, pig: 0.34, cerdoli: 0.34, human: 0.4, sheep: 0.32, goat: 0.3, jaguar: 0.45, polar: 0.55, seal: 0.5, leopard: 0.75, seaotter: 0.35, kraken: 1.7, axolotl: 0.2, octopus: 0.3, caiman: 0.6, anteater: 0.4, whale: 2.6, orca: 1.2, elephant: 0.95, turtle: 0.35, fox: 0.28, snake: 0.25, viper: 0.2, cobra: 0.32, boa: 0.42 };
export function bodyFood(w, t) {
  const q = w.get(t, 'Position'), car = w.get(t, 'Carcass'), id = w.get(t, 'Species')?.id ?? car?.crit?.k ?? car?.id;
  return { x: q.x, y: q.y + (car?.crit ? 0 : FEET), r: (HALF[id] ?? 0.12) * 0.45 * (SPECIES[id]?.mutant && car?.small ? car.small : 1) };   // la boca entra hasta la panza, no se queda en el borde
}
export const spotFood = (x, y, r = 0.03) => ({ x, y, r });
export const bushFood = (grid, i) => ({ x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 1, r: 0.34 });   // contra las ramas de afuera, y del lado de adelante (si no, la mata lo tapa)
export const treeFood = (grid, i) => ({ x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 0.9, r: 0.12 });

const ROWS = [0.06, -0.2, 0.32];                                           // de costado; si está ocupado, un poco más atrás o adelante
function taken(w, e, x, y) {                                               // ya hay otro parado ahí (o va para ahí)
  for (const o of w.query('Mover', 'Position')) {
    if (o === e || w.has(o, 'Carcass')) continue;
    const m = w.get(o, 'Mover'), p = w.get(o, 'Position'), s = m.path.length ? m.path.spot : [p.x, p.y];
    if (s && Math.abs(s[0] - x) < 0.3 && Math.abs(s[1] - y) < 0.2) return true;
  }
  return false;
}
// El mejor lugar para comer de ahí: de los dos costados, el que le queda más a mano y está libre.
function pickSlot(ctx, e, f, bad, extra) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), L = muzzleOf(w, e) + f.r + extra, gates = w.get(e, 'Mover').gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates;
  const [cx, cy] = [Math.floor(p.x), Math.floor(p.y)], c = [];
  const free = (x, y) => grid.inside(x, y) && (x === cx && y === cy || grid.passable(x, y, gates));
  ROWS.forEach((dy, row) => { for (const s of [-1, 1]) {
    const x = f.x + s * L, y = f.y - FEET + dy;
    let best = null;
    if (free(Math.floor(x), Math.floor(y))) best = [x, y, 0];
    else for (let ty = Math.floor(f.y - FEET) - 1; ty <= Math.floor(f.y - FEET) + 1; ty++) for (let tx = Math.floor(f.x) - 1; tx <= Math.floor(f.x) + 1; tx++) {   // ese costado no se pisa (agua, pared, tronco): lo más cerca que se pueda parar
      if (!free(tx, ty)) continue;
      const qx = Math.max(tx + 0.04, Math.min(tx + 0.96, x)), qy = Math.max(ty + 0.04, Math.min(ty + 0.96, y)), off = Math.hypot(qx - x, qy - y);
      if (!best || off < best[2]) best = [qx, qy, off];
    }
    const H = grid.height, ti = best && Math.floor(best[1]) * grid.w + Math.floor(best[0]);
    if (best && H?.near[ti] && !who.climb && (onWall(grid, best[0], best[1] + FEET) || !openWay(grid, H.sx[ti], H.sy[ti], best[0], best[1] + FEET))) best = null;   // ahí hay un paredón
    if (best) c.push({ x: best[0], y: best[1], v: Math.hypot(best[0] - p.x, best[1] - p.y) + best[2] * 4 + row * 0.15 });
  } });
  for (const s of c) if (taken(w, e, s.x, s.y)) s.v += 6;
  c.sort((a, b) => a.v - b.v);
  for (const s of c) {
    if (bad?.some(b => Math.hypot(b[0] - s.x, b[1] - s.y) < 0.1)) continue;
    const tx = Math.floor(s.x), ty = Math.floor(s.y), path = tx === cx && ty === cy ? [[tx, ty]] : findPath(grid, cx, cy, tx, ty, { gates, maxNodes: 160 });
    if (!path) continue;
    if (!path.length) path.push([tx, ty]);
    path.spot = [s.x, s.y];                                                // el punto justo de la última casilla (systems/movement.js)
    return { x: s.x, y: s.y, path };
  }
  return null;
}
const look = (w, e, x) => { const p = w.get(e, 'Position'); if (Math.abs(x - p.x) > 0.02) p.face = x > p.x ? 1 : -1; if (w.has(e, 'Person')) p.dir = 'side'; };
// Lo arrima hasta que la boca toca la comida f (en job.near guarda el lugar elegido). Devuelve:
//   'there' ya está pegado y mirándola: puede comer · 'going' está caminando los últimos pasos · 'no' no hay forma de llegar.
// opts.run: a la carrera · opts.gap: cuánto más lejos se para (el que trabaja con las manos).
export function closeIn(ctx, e, f, job, opts = {}) {
  const { w, tick } = ctx, p = w.get(e, 'Position'), m = w.get(e, 'Mover');
  let n = job.near;
  if (n && (Math.hypot(n.fx - f.x, n.fy - f.y) > 0.15 || tick - n.at > 5)) n = job.near = null;   // la comida se movió (o vuelve después de hacer otra cosa)
  if (n && !m.path.length) {
    const d = Math.hypot(n.x - p.x, n.y - p.y);
    if (d < 0.12 || (d < 0.4 && n.t > 6)) {                                // llegó (o un tronco no lo deja arrimarse más)
      n.at = tick; n.ok = true;
      look(w, e, f.x);
      m.run = false;
      return 'there';
    }
  }
  if (n && n.t < 90 && m.path.length && m.path.spot) { n.t++; n.at = tick; m.run = !!opts.run; return 'going'; }
  const bad = n ? [...(n.bad ?? []), [n.x, n.y]] : null;
  if (bad && bad.length > 5) { job.near = null; return 'no'; }
  const s = pickSlot(ctx, e, f, bad, opts.gap ?? 0);
  if (!s) { job.near = null; m.path.length = 0; return 'no'; }
  m.path = s.path; m.run = !!opts.run;
  job.near = { x: s.x, y: s.y, fx: f.x, fy: f.y, at: tick, t: 0, bad };
  return 'going';
}
// Para saber desde dónde conviene dejar el camino y buscar el lugar justo.
export const closeTo = (w, e, f, r = 2) => { const p = w.get(e, 'Position'); return Math.hypot(f.x - p.x, f.y - FEET - p.y) < r; };
// Cuánto alcanza el mordisco a una presa viva: con el cuello estirado y nada más (de dos casillas no se muerde a nadie).
export const biteReach = (w, e, t) => muzzleOf(w, e) + (HALF[w.get(t, 'Species')?.id] ?? 0.15) + 0.35;
// Se le tira encima: la última corrida, derecho hasta la presa que ya tiene en la casilla de al lado. false: no se puede pisar ahí.
export function lunge(ctx, e, t) {
  const { w, grid } = ctx, p = w.get(e, 'Position'), q = w.get(t, 'Position'), m = w.get(e, 'Mover');
  const tx = Math.floor(q.x), ty = Math.floor(q.y), gates = m.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates;
  if (!grid.passable(tx, ty, gates) || (!who.climb && !openWay(grid, p.x, p.y + FEET, q.x, q.y + FEET))) return false;   // ni a través de un paredón
  const path = [[tx, ty]], d = Math.hypot(q.x - p.x, q.y - p.y) || 1, k = Math.min(0.3, d);
  path.spot = [q.x + (p.x - q.x) / d * k, q.y + (p.y - q.y) / d * k];
  if (Math.floor(path.spot[0]) !== tx || Math.floor(path.spot[1]) !== ty) path.spot = [q.x, q.y];
  m.path = path; m.run = true;
  return true;
}
// Junto a otro que está vivo y se mueve (la vaca que ordeñan, la que le dan de comer): lo sigue hasta tenerlo a mano.
export function besideLive(ctx, e, t) {
  const { w } = ctx, p = w.get(e, 'Position'), q = w.get(t, 'Position');
  if (Math.hypot(q.x - p.x, q.y - p.y) > biteReach(w, e, t) && lunge(ctx, e, t)) { w.get(e, 'Mover').run = false; return false; }
  w.get(e, 'Mover').path.length = 0; look(w, e, q.x);
  return true;
}
