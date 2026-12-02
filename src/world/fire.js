import { TICKS_PER_DAY } from '../core/time.js';
import { cutTree } from './trees.js';
import { seasonIndex } from './seasons.js';

// Incendios: en verano, un día despejado, puede caer un rayo sobre un árbol. El fuego dura un rato en cada árbol,
// salta a los árboles vecinos y, al apagarse, deja un tocón y el suelo quemado. La lluvia y la nieve lo apagan
// y los aldeanos de la aldea más cercana van a apagarlo si está a menos de 22 casillas de su centro.
export const FIRE_LIFE = 320;                 // ticks que arde un árbol
const STEP = 10, SPREAD = 0.04;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const NEAR = [];
for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && Math.abs(dx) + Math.abs(dy) <= 3) NEAR.push([dx, dy]);

export function ignite(grid, i, tick) {
  if (!grid.tree[i] || grid.fire[i]) return false;
  grid.fire[i] = FIRE_LIFE; (grid.fireList ??= []).push(i); grid.fireSince ??= tick;
  return true;
}

// Rayo: una vez por día, a la siesta, en verano y sin lluvia, con un 30% de probabilidad.
function lightning(grid, rng, tick) {
  if (tick % TICKS_PER_DAY !== Math.floor(TICKS_PER_DAY * 0.6) || seasonIndex(tick) !== 1 || grid.weather !== 'clear' || rng() > 0.3) return null;
  for (let k = 0; k < 60; k++) {
    const i = Math.floor(rng() * grid.tree.length);
    if (!grid.tree[i]) continue;
    let trees = 0;                                           // que caiga en un bosque, no en un árbol suelto
    for (const [dx, dy] of N4) if (grid.tree[i + dy * grid.w + dx]) trees++;
    if (trees >= 2 && ignite(grid, i, tick)) return i;
  }
  return null;
}

export function fireSystem(grid, rng, tick) {
  if (!grid.fire) { grid.fire = new Uint16Array(grid.w * grid.h); grid.burnt = new Uint8Array(grid.w * grid.h); grid.fireList = []; }
  const struck = lightning(grid, rng, tick);
  if (tick % STEP) return struck != null ? { struck } : null;
  const wet = grid.weather === 'rain' || grid.weather === 'snow', list = grid.fireList, next = [];
  for (const i of list) {
    if (!grid.fire[i]) continue;
    grid.fire[i] = Math.max(0, grid.fire[i] - STEP * (wet ? 4 : 1));
    if (!grid.fire[i]) { cutTree(grid, i, tick, 12); grid.burnt[i] = 60; continue; }    // se consumió: tocón y suelo negro (unos 15 días)
    next.push(i);
    if (wet) continue;
    for (const [dx, dy] of NEAR) {                                   // salta a los árboles de al lado (y a veces a dos casillas)
      const x = i % grid.w + dx, y = ((i / grid.w) | 0) + dy, j = y * grid.w + x;
      if (grid.inside(x, y) && grid.tree[j] && !grid.fire[j] && rng() < SPREAD / (Math.abs(dx) + Math.abs(dy))) { grid.fire[j] = FIRE_LIFE; next.push(j); }
    }
  }
  grid.fireList = next;
  if (!next.length && grid.fireSince != null) { const s = grid.fireSince; grid.fireSince = null; return { out: true, since: s }; }
  if (tick % 600 === 0) for (let i = 0; i < grid.burnt.length; i++) if (grid.burnt[i]) grid.burnt[i]--;   // el suelo quemado se va aclarando
  return struck != null ? { struck } : null;
}

// Fuego más cercano a (x, y) dentro de r casillas (para los aldeanos que van a apagarlo).
export function nearestFire(grid, x, y, r = 22) {
  let best = -1, bd = r;
  for (const i of grid.fireList ?? []) {
    const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
