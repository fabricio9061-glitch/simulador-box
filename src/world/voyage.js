// Ir de verdad hasta un lugar, aunque haya que cruzar un lago o el mar: lo usa el que le hace caso a «Andá a un lugar» (whisper.js, ai/jobs/heed-jobs.js y
// heed-small.js). El camino mezcla tierra y agua: el agua pesa según lo que tarda en nadarla ese animal, así que rodea un lago si le conviene y cruza si no.
// Casi todos los animales de tierra saben nadar (ice-exit.js tiene a qué paso va cada uno). El elefante nada por horas con la trompa afuera, como un tubo para
// respirar (elephantvoices.org), y dos leones cruzaron de noche un canal de un kilómetro y medio (Ecology and Evolution, 2024). El gorila no: los grandes
// monos se hunden, y por eso los zoológicos los rodean con un foso. Ése llega hasta la orilla.
import { findPath } from '../ai/pathfinding.js';
import { SWIM, V } from './ice-exit.js?v=946';
import { clearWater, wetAt } from './otter-swim.js?v=946';
import { glideTo } from './steer.js';

const SINKS = new Set(['gorilla']);
export const canSwim = id => !SINKS.has(id);
export const swimSpeed = id => SWIM[id] ?? V;

// La misma isla vista por el que nada: cost es lo que cuesta cada casilla en esta búsqueda y todo lo demás sale de la isla (real). Es un objeto aparte a propósito:
// colgarla de la isla (Object.create) hacía que el navegador tirara cada tanto lo que ya había acelerado de todo el juego (v938).
class Sea {
  constructor(grid, cost) { this.real = grid; this.w = grid.w; this.h = grid.h; this.height = grid.height; this.cost = cost; }
  inside(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  passable(x, y, gates = true) { return this.cost(x, y, gates) !== Infinity; }
}
const seaOf = (grid, price) => new Sea(grid, (x, y, gates = true) => { const c = grid.cost(x, y, gates); return c === Infinity && wetAt(grid, x, y) && !(grid.lava?.[y * grid.w + x] > 0.02) ? price : c; });
// Para los que viven en el agua: 'agua' (solo por el agua), 'hondo' (sin arrimarse a la costa: ahí se varan) y 'dulce' (tierra y agua, menos el mar).
function onlyWet(grid, mode, ratio) {
  const wet = (x, y) => wetAt(grid, x, y), sea = (x, y) => !!grid.lakes?.[grid.lakeId[y * grid.w + x]]?.sea, price = Math.max(0.5, Math.min(8, ratio));
  const cost = mode === 'dulce' ? (x, y, gates = true) => (wet(x, y) ? sea(x, y) ? Infinity : price : grid.cost(x, y, gates))
    : mode === 'hondo' ? (x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (!wet(x + a, y + b)) return wet(x, y) ? 6 : Infinity; return 1; }   // de la costa puede salir, pero no elige ir pegado a ella
      : (x, y) => (wet(x, y) ? 1 : Infinity);
  return new Sea(grid, cost);
}
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];   // en el mismo orden que height.js
// De todo lo que puede alcanzar desde (fx, fy), la casilla que queda más cerca de (tx, ty).
function nearest(g, fx, fy, tx, ty, gates, ok = null) {
  const { w, h, height: H } = g, seen = new Uint8Array(w * h), q = [fy * w + fx]; seen[q[0]] = 1;
  let best = q[0], bd = Math.hypot(fx - tx, fy - ty);
  for (let n = 0; n < q.length; n++) {
    const i = q[n], x = i % w, y = (i / w) | 0, d = Math.hypot(x - tx, y - ty); if (d < bd && (!ok || ok(x, y))) { bd = d; best = i; }
    for (let k = 0; k < 8; k++) {
      const [a, b] = DIRS[k], X = x + a, Y = y + b, j = Y * w + X; if (!g.inside(X, Y) || seen[j] || !g.passable(X, Y, gates)) continue;
      if (H?.near[i] && !(H.edge[i] >> k & 1) && !H.cliff[i]) continue;
      if (a && b && !(g.passable(X, y, gates) && g.passable(x, Y, gates))) continue;
      seen[j] = 1; q.push(j);
    }
  }
  return [best % w, (best / w) | 0];
}
// El camino hasta (tx, ty) o, si no hay forma, hasta lo más cerca que pueda llegar (short). walk: a qué paso camina.
export function voyage(grid, fx, fy, tx, ty, { id, walk = 0.04, gates = false, swim = swimSpeed(id), mode = null }) {
  const g = mode === 'tierra' ? grid : mode ? onlyWet(grid, mode, walk / swim) : canSwim(id) ? seaOf(grid, Math.max(1.2, Math.min(8, walk / swim * 1.25))) : grid, opt = { maxNodes: grid.w * grid.h * 6, gates };
  const roomy = mode === 'hondo' ? (x, y) => g.cost(x, y) === 1 : null;
  let path = roomy && !roomy(tx, ty) ? null : findPath(g, fx, fy, tx, ty, opt); if (path) return { path, to: [tx, ty], short: false };
  const to = nearest(g, fx, fy, tx, ty, gates, roomy); path = to[0] === fx && to[1] === fy ? [] : findPath(g, fx, fy, to[0], to[1], opt) ?? [];
  return { path, to: path.length ? to : [fx, fy], short: true };
}
// Desde el agua, la casilla de tierra a la que se llega nadando menos. null: no hay ninguna.
export function ashore(grid, x, y) {
  const w = grid.w, s = Math.floor(y) * w + Math.floor(x), seen = new Uint8Array(w * grid.h), q = [s]; seen[s] = 1;
  for (let n = 0; n < q.length; n++) {
    const X = q[n] % w, Y = (q[n] / w) | 0; if (grid.passable(X, Y, false)) return [X, Y];
    for (let k = 0; k < 4; k++) { const a = X + DIRS[k][0], b = Y + DIRS[k][1], j = b * w + a; if (grid.inside(a, b) && !seen[j] && (grid.passable(a, b, false) || wetAt(grid, a, b))) { seen[j] = 1; q.push(j); } }
  }
  return null;
}
export const wetTile = (grid, t) => !!t && wetAt(grid, t[0], t[1]) && !grid.passable(t[0], t[1], false);

// Un paso por el agua (o entrando y saliendo). s: el cuerpo que nada, { x, y, hx, hy, sv }. Devuelve 'swim', 'land' (ya pisa tierra) o 'there' (era el último punto).
export function swimStep(grid, s, path, v, turn = 0.13) {
  if (!path.length) return 'there';
  const here = wetAt(grid, s.x, s.y);
  if (here) while (path.length > 1 && wetTile(grid, path[1]) && (Math.hypot(path[0][0] + 0.5 - s.x, path[0][1] + 0.5 - s.y) < 0.8 || clearWater(grid, s.x, s.y, path[1][0] + 0.5, path[1][1] + 0.5))) path.shift();
  const X = path[0][0] + 0.5, Y = path[0][1] + 0.5, d = Math.hypot(X - s.x, Y - s.y), goal = wetTile(grid, path[0]);
  if (here && goal) {
    if (glideTo(s, X, Y, v, turn, (a, b) => wetAt(grid, a, b)) || d < 0.3) path.shift();
    return path.length ? 'swim' : 'there';
  }
  const k = Math.min(d, v); if (d > 1e-4) { s.hx = (X - s.x) / d; s.hy = (Y - s.y) / d; s.x += s.hx * k; s.y += s.hy * k; }   // el tramo entre la tierra y el agua, derecho
  if (d - k < 0.02) path.shift();
  return !goal && !wetAt(grid, s.x, s.y) ? 'land' : path.length ? 'swim' : 'there';
}
