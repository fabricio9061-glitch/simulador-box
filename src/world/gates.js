// Que nadie quede encerrado: desde el centro del pueblo se tiene que poder ir caminando a cada campo, valle o pueblo vecino del mismo reino
// que la muralla separa. Donde no se puede, se abre un portón en el lugar más corto (si hay dos murallas pegadas, uno en cada una, enfrentados).
import { BUILD, placePlan } from './build.js';
import { allVillages } from './kingdoms.js';
import { sameRealm } from './realm.js?v=353';

const POCKET = 60, THICK = 4;                                 // un rincón de menos de 60 casillas no necesita portón; hasta 4 murallas seguidas
const isWall = k => k === BUILD.PALISADE || k === BUILD.WALL;

export function openWays(grid, village, root = village) {
  const W = grid.w, N = W * grid.h, old = new Set(village.oldWall ?? []), mine = new Set(village.wallTiles ?? []), owner = new Map();
  for (const t of allVillages(root)) for (const i of t.wallTiles ?? []) if (t !== village && !owner.has(i)) owner.set(i, t);
  const gate = i => grid.built[i] === BUILD.GATE || grid.plan[i] === BUILD.GATE;
  const wall = i => !gate(i) && !old.has(i) && (isWall(grid.built[i]) || isWall(grid.plan[i]));
  const free = i => !wall(i) && grid.built[i] !== BUILD.FENCE && grid.terrainPassable(i % W, (i / W) | 0);
  const canOpen = i => wall(i) && !grid.blocked[i] && !grid.farm[i] && (mine.has(i) || (owner.has(i) && sameRealm(owner.get(i), village)));
  const near = i => { const x = i % W, o = []; if (x) o.push(i - 1); if (x < W - 1) o.push(i + 1); if (i >= W) o.push(i - W); if (i + W < N) o.push(i + W); return o; };
  const part = new Int32Array(N).fill(-1), size = [];         // tierra que se camina sin cruzar una muralla
  for (let s = 0; s < N; s++) {
    if (part[s] >= 0 || !free(s)) continue;
    const id = size.length, q = [s]; part[s] = id;
    for (const i of q) for (const j of near(i)) if (part[j] < 0 && free(j)) { part[j] = id; q.push(j); }
    size.push(q.length);
  }
  const [cx, cy] = village.center, home = part[cy * W + cx];
  if (home < 0) return 0;
  const reached = new Set([home]), worth = i => (grid.street?.[i] === 2 ? 8 : 0) + Math.min(10, grid.wear[i] ?? 0) - Math.hypot(i % W - cx, ((i / W) | 0) - cy) * 0.2;
  let made = 0;
  for (let round = 0; round < 8; round++) {
    const from = new Map(); let edge = [], best = null;
    for (let i = 0; i < N; i++) if (canOpen(i) && near(i).some(j => reached.has(part[j]))) { from.set(i, -1); edge.push(i); }
    for (let k = 0; k < THICK && edge.length && !best; k++) {
      const next = [];
      for (const i of edge) for (const j of near(i)) {
        if (part[j] >= 0 && !reached.has(part[j]) && size[part[j]] >= POCKET && (!best || worth(i) > worth(best[0]))) best = [i, part[j]];
        if (from.has(j) || reached.has(part[j]) || !(canOpen(j) || (part[j] >= 0 && size[part[j]] < POCKET))) continue;
        from.set(j, i); next.push(j);
      }
      edge = next;
    }
    if (!best) break;
    for (let i = best[0]; i >= 0; i = from.get(i)) {
      if (!wall(i)) continue;
      const t = mine.has(i) ? village : owner.get(i);
      if (placePlan(grid, i % W, (i / W) | 0, BUILD.GATE, t.id ?? 0)) { (t.gates ??= []).push(i); made++; }
    }
    reached.add(best[1]);
  }
  return made;
}
