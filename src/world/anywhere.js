// Soltar un ser donde quiera el jugador: en la lava, sobre el cono del volcán, en la nieve de la cumbre, en un muro o en
// medio del mar. Aparece justo ahí y sale por su cuenta, por el camino que menos le cuesta: corre por la lava (que lo quema:
// lava-life.js, volcano.js), baja de la cumbre a paso lento y, si llega al agua, nada (flood.js).
// Marca «out»: está donde normalmente no se pisa y todavía no salió. En los grandes y la gente va en Mover; en el resto, en la criatura.
import { FIRST_LAND } from './biomes.js';
import { MinHeap } from '../core/heap.js';
import { SPECIES } from '../data/species.js';
import { burst } from '../core/fx.js';
import { die } from './critter-mind.js';

const HOT = 0.02, N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
const SPD = { camazotz: 0.08, polar: 0.1, seal: 0.02, leopard: 0.02, seaotter: 0.03, kraken: 0.03, axolotl: 0.006, octopus: 0.01, urchin: 0.005, clam: 0.003, penguin: 0.03, jaguar: 0.12, monkey: 0.1, sloth: 0.03, anteater: 0.06, frog: 0.07, scorpion: 0.04, chameleon: 0.03, lizard: 0.06, fairy: 0.08, squirrel: 0.08, hedgehog: 0.05, mole: 0.04, crab: 0.05, turtle: 0.02, tortoise: 0.02, caiman: 0.05 };
const ROAMS = new Set(['polar', 'jaguar', 'tortoise', 'anteater']);
export const tileAt = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
export const wetAt = (grid, i) => i >= 0 && ((grid.lakeId?.[i] ?? -1) >= 0 ? !!grid.lakeWet?.[i] : grid.map.bio[i] < FIRST_LAND);
export const lavaOn = (grid, i) => i >= 0 && (grid.lava?.[i] ?? 0) > HOT;

// El camino más barato hasta un lugar donde se pueda estar. swim: el agua también le sirve (salta y sigue nadando).
function wayOff(grid, from, swim) {
  const W = grid.w, cost = new Map([[from, 0]]), prev = new Map(), q = new MinHeap(), done = new Set();
  q.push(from, 0);
  while (q.size && done.size < 9000) {
    const i = q.pop(); if (done.has(i)) continue; done.add(i);
    const x = i % W, y = (i / W) | 0;
    if (i !== from && !lavaOn(grid, i) && (grid.passable(x, y, false) || (swim && wetAt(grid, i)))) {
      const path = [];
      for (let k = i; k !== from; k = prev.get(k)) path.push(k);
      return path.reverse();
    }
    for (const [dx, dy] of N8) {
      const nx = x + dx, ny = y + dy; if (!grid.inside(nx, ny)) continue;
      const j = ny * W + nx, open = grid.passable(nx, ny, false);
      const c = lavaOn(grid, j) ? 6 : wetAt(grid, j) ? 5 : open ? 1 : grid.terrainPassable(nx, ny) ? 9 : 1.4;   // (9: un muro o una cerca)
      const t = cost.get(i) + c * (dx && dy ? 1.414 : 1);
      if (t < (cost.get(j) ?? Infinity)) { cost.set(j, t); prev.set(j, i); q.push(j, t); }
    }
  }
  return null;
}
// Un paso hacia afuera. pos: { x, y }; mem: donde guarda el camino.
function step(grid, pos, mem, i, v, swim, tick) {
  if (!mem.offWay?.length || tick >= (mem.offAt ?? 0)) { mem.offWay = wayOff(grid, i, swim); mem.offAt = tick + 30; }   // la lava se mueve: vuelve a mirar
  const g = mem.offWay?.[0]; if (g == null) return 0;
  const dx = g % grid.w + 0.5 - pos.x, dy = ((g / grid.w) | 0) + 0.5 - pos.y, d = Math.hypot(dx, dy) || 1, k = Math.min(d, v);
  pos.x += dx / d * k; pos.y += dy / d * k;
  if (Math.abs(dx) > 0.1) pos.face = dx > 0 ? 1 : -1;
  if (d - k < 0.1) mem.offWay.shift();
  return Math.atan2(dy, dx);
}
const clear = m => { m.out = 0; m.offWay = null; };

// Los animales grandes y la gente, después de moverse.
export function ecsOut(w, grid, tick) {
  const lava = tick % 10 === 0 && grid.lavaList?.length;
  for (const e of w.query('Mover', 'Position')) {
    const m = w.get(e, 'Mover');
    if (m.aloft || (!m.out && !lava)) continue;
    const p = w.get(e, 'Position'), i = tileAt(grid, p.x, p.y), b = w.get(e, 'Brain');
    if (!m.out) { if (!lavaOn(grid, i) || m.path.length || b?.inDen || b?.inside) continue; m.out = 1; }   // la lava lo rodeó: sale como sea
    if (i < 0 || m.swim) continue;
    if (wetAt(grid, i)) { clear(m); m.swim = 1; burst(p.x, p.y, 'splash'); continue; }
    const hot = lavaOn(grid, i);
    if (!hot && grid.passable(i % grid.w, (i / grid.w) | 0)) { clear(m); if (b) b.nextThink = tick; continue; }
    const sp = SPECIES[w.get(e, 'Species').id], x0 = p.x, y0 = p.y;
    m.path.length = 0; m.lx = x0; m.ly = y0; m.vx = m.vy = 0; m.run = hot;
    m.hd = step(grid, p, m, i, hot ? sp.run * 0.45 : sp.walk * 0.7, true, tick);
    if (b) {                                                              // (la lava es espesa: se hunde y avanza a menos de la mitad)
      b.asleep = false; b.nextThink = Math.max(b.nextThink, tick + 2); b.label = hot ? '¡Quema! Corre a salir de la lava' : 'Busca por dónde salir';
    }
  }
}
// Las demás criaturas. Devuelve true si este paso lo usó en salir.
export function critterOut(grid, c, tick) {
  if (!c.out) return false;
  const i = tileAt(grid, c.x, c.y), hot = lavaOn(grid, i), wet = wetAt(grid, i);
  if (i < 0 || !SPD[c.k]) { clear(c); return false; }
  const sea = (c.k === 'frog' || c.k === 'axolotl') && wet && !!grid.lakes?.[grid.lakeId?.[i]]?.sea;   // la rana no vive en agua salada: nada a tierra
  if (!hot && !sea && (wet || grid.passable(i % grid.w, (i / grid.w) | 0, false))) {
    clear(c); c.lavaRun = 0;
    if (ROAMS.has(c.k)) { c.tx = c.x; c.ty = c.y; if (c.k !== 'anteater') { c.hx = c.x; c.hy = c.y; } }   // desde acá empieza su vida: su territorio es este
    return false;
  }
  c.z = 0;
  const a = step(grid, c, c, i, (SPD[c.k]) * (hot || sea ? 0.45 : 0.4), !sea, tick);
  if (!ROAMS.has(c.k)) { c.hx = Math.cos(a); c.hy = Math.sin(a); }       // (en estos hx, hy es el centro de su territorio)
  return true;
}
// Saltamontes, grillos y orugas que caen al agua patalean hasta la orilla (si está lejos, se ahogan); los del cono o la cumbre bajan.
export function bugOut(grid, b) {
  if (!b.out) return false;
  const i = tileAt(grid, b.x, b.y), wet = wetAt(grid, i);
  if (i < 0 || (!wet && grid.terrainPassable(i % grid.w, (i / grid.w) | 0))) { b.out = 0; return false; }
  if (++b.out > 700 && wet) { die(b, 'ahogada'); return true; }
  if (b.out % 40 === 2) {
    let bd = 8; b.shore = null;
    for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      const x = Math.floor(b.x) + dx, y = Math.floor(b.y) + dy, d = Math.hypot(x + 0.5 - b.x, y + 0.5 - b.y);
      if (d < bd && grid.inside(x, y) && !wetAt(grid, y * grid.w + x) && grid.terrainPassable(x, y)) { bd = d; b.shore = [x + 0.5, y + 0.5]; }
    }
  }
  b.z = 0;
  if (b.shore) { const dx = b.shore[0] - b.x, dy = b.shore[1] - b.y, d = Math.hypot(dx, dy) || 1; b.x += dx / d * 0.012; b.y += dy / d * 0.012; b.face = dx >= 0 ? 1 : -1; }
  return true;
}
// Dónde cayó, para el aviso: 'lava' | 'water' | 'out' (cumbre, cono o muro) | ''.
export function landedOn(grid, x, y) {
  const i = tileAt(grid, x, y);
  return lavaOn(grid, i) ? 'lava' : wetAt(grid, i) ? 'water' : grid.passable(x, y) ? '' : 'out';
}
