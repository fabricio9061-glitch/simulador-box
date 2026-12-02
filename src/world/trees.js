import { B } from './biomes.js';
import { hash } from '../core/rng.js';
import { TICKS_PER_DAY } from '../core/time.js';

// Árboles del mapa: cuál crece en cada bioma, cuáles se talaron y cuándo vuelven a crecer.
// Devuelve [forma, follaje] o null. r y r2 son números al azar fijos de la casilla.
export function treeFor(b, r, r2) {
  if (b === B.forest) return r < 0.55 ? (r2 < 0.55 ? ['oak', 'green'] : r2 < 0.85 ? ['birch', 'birch'] : ['oak', 'autumn']) : null;
  if (b === B.meadow) return r < 0.06 ? (r2 < 0.6 ? ['oak', 'green'] : r2 < 0.8 ? ['birch', 'birch'] : ['bush', 'green']) : null;
  if (b === B.savanna) return r < 0.07 ? (r2 < 0.5 ? ['acacia', 'acacia'] : r2 < 0.75 ? ['oak', 'autumn'] : ['oak', 'gold']) : null;
  if (b === B.hills) return r < 0.22 ? (r2 < 0.75 ? ['pine', 'pine'] : ['oak', 'autumn']) : null;
  if (b === B.mountain) return r < 0.05 ? ['pine', 'pine'] : null;
  if (b === B.beach) return r < 0.025 ? ['palm', 'palm'] : null;
  return null;
}
export const treeKind = (map, i) => treeFor(map.bio[i], hash(i % map.W, (i / map.W) | 0, map.seed + 5), hash(i % map.W, (i / map.W) | 0, map.seed + 6));

export const REGROW_DAYS = 8;
export const SAPLING_TICKS = 2 * TICKS_PER_DAY;   // los últimos 2 días el tocón ya muestra un brote

// Marca los árboles según el bioma; los talados siguen talados hasta que les toque crecer.
export function plantTrees(grid) {
  const n = grid.w * grid.h;
  grid.tree ??= new Uint8Array(n);
  grid.treeCutUntil ??= new Float32Array(n);
  grid.treeVersion = (grid.treeVersion ?? 0) + 1;
  for (let i = 0; i < n; i++) grid.tree[i] = !grid.treeCutUntil[i] && treeKind(grid.map, i) && !grid.built?.[i] && !grid.farm?.[i] ? 1 : 0;
}

export function cutTree(grid, i, tick, days = REGROW_DAYS) {
  if (!grid.tree[i]) return false;
  grid.tree[i] = 0; grid.treeCutUntil[i] = tick + days * TICKS_PER_DAY; grid.treeVersion++;
  return true;
}

// Cada medio día: los árboles talados vuelven a crecer si la casilla sigue libre.
export function treeSystem(grid, tick) {
  if (tick % 1200) return;
  for (let i = 0; i < grid.tree.length; i++) {
    const t = grid.treeCutUntil[i];
    if (!t) continue;
    if (t > tick) { if (t - tick <= SAPLING_TICKS && t - tick > SAPLING_TICKS - 1200) grid.treeVersion++; continue; }   // asoma el brote
    if (grid.farm[i] || grid.built[i] || grid.plan[i]) continue;
    grid.treeCutUntil[i] = 0;
    if (treeKind(grid.map, i)) { grid.tree[i] = 1; grid.treeVersion++; }
  }
}
