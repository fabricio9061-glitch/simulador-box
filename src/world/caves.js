// Cuevas de osos: bocas de piedra al pie de las montañas. Los osos duermen la siesta e hibernan adentro.
import { hash } from '../core/rng.js';
import { B } from './biomes.js';

const NAMES = ['Cueva Honda', 'Cueva del Musgo', 'Gruta Oscura', 'Cueva de la Peña', 'Cueva del Eco', 'Gruta del Oso', 'Cueva Fría', 'Cueva del Helecho', 'Gruta de Piedra', 'Cueva Escondida', 'Cueva del Risco', 'Gruta Vieja'];

// Elige lugares para las cuevas: casillas de colina o montaña por las que se camina, con roca más alta justo detrás (al norte),
// sin árbol, lejos de volcanes y separadas entre sí. Cerca de medio centenar de casillas por cueva en un mapa mediano: unas 6.
export function initCaves(grid) {
  const { w: W, h: H, map } = grid, { bio, elev, seed } = map;
  const want = Math.max(2, Math.round(W * H / 3000)), cand = [];
  for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
    const i = y * W + x, b = bio[i], up = bio[i - W];
    if (b !== B.hills && b !== B.mountain) continue;
    if (up !== B.mountain && up !== B.snow && !(up === B.hills && elev[i - W] > elev[i] + 0.02)) continue;   // pared de roca detrás
    if (!grid.passable(x, y, false) || !grid.passable(x, y + 1, false) || grid.tree?.[i]) continue;
    if ((grid.volcanoes ?? []).some(v => Math.hypot(v.x - x, v.y - y) < 9)) continue;
    cand.push([x, y, hash(x, y, seed + 515)]);
  }
  cand.sort((a, b) => a[2] - b[2]);
  const caves = [];
  for (const [x, y] of cand) {
    if (caves.length >= want) break;
    if (caves.some(c => Math.hypot(c.x - x, c.y - y) < 16)) continue;
    caves.push({ x, y, name: NAMES[caves.length % NAMES.length] });
    for (let dy = -3; dy <= 3; dy++) for (let dx = -4; dx <= 4; dx++) {        // claro frente a la boca: que los árboles no la tapen
      const tx = x + dx, ty = y + dy;
      if (grid.inside(tx, ty) && grid.tree?.[ty * W + tx]) grid.tree[ty * W + tx] = 0;
    }
  }
  grid.treeVersion = (grid.treeVersion ?? 0) + 1;
  grid.caves = caves;
  return caves;
}

export const caveAt = (grid, x, y) => (grid.caves ?? []).findIndex(c => c.x === x && c.y === y);

// La cueva más cercana a (x, y) hasta maxDist casillas: índice o -1.
export function nearestCave(grid, x, y, maxDist = 45) {
  let best = -1, bd = maxDist;
  (grid.caves ?? []).forEach((c, k) => { const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = k; } });
  return best;
}
