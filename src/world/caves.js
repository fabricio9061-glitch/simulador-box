// Cuevas de piedra al pie de las montañas: ahí viven los murciélagos, y también el oso que la elige en vez de cavarse una osera
// (world/bear-cave.js).
import { mapArea } from './area.js';
import { hash } from '../core/rng.js';
import { B } from './biomes.js';

const NAMES = ['Cueva Honda', 'Cueva del Musgo', 'Gruta Oscura', 'Cueva de la Peña', 'Cueva del Eco', 'Gruta del Murciélago', 'Cueva Fría', 'Cueva del Helecho', 'Gruta de Piedra', 'Cueva Escondida', 'Cueva del Risco', 'Gruta Vieja'];

// Elige lugares para las cuevas: casillas de colina o montaña por las que se camina, con roca más alta justo detrás (al norte),
// sin árbol, lejos de volcanes y separadas entre sí. Cerca de medio centenar de casillas por cueva en un mapa mediano: unas 6.
export function initCaves(grid) {
  const { w: W, h: H, map } = grid, { bio, elev, seed } = map;
  const want = Math.max(2, Math.round(mapArea(W, H) / 3000)), cand = [];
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
      if (grid.inside(tx, ty) && grid.tree?.[ty * W + tx]) { grid.tree[ty * W + tx] = 0; if (grid.cleared) grid.cleared[ty * W + tx] = 1; }   // y no vuelve a salir al cambiar el terreno
    }
  }
  grid.treeVersion = (grid.treeVersion ?? 0) + 1;
  grid.caves = map.caves = caves;                                        // el terreno pinta la roca alrededor (render/mountain.js)
  return caves;
}

// Cómo es la cueva k: la forma de la boca (0 arco, 1 grieta angosta, 2 baja y ancha; así la dibuja render/caves.js), lo abrigada
// que es por adentro (0..1) y el tamaño del oso más grande que entra.
export const caveSeed = (grid, c) => Math.floor(hash(c.x, c.y, (grid.map.seed ?? 1) + 91) * 9999);
export function caveForm(grid, k) {
  const c = grid.caves[k], form = caveSeed(grid, c) % 3;
  return { form, warm: Math.min(1, [0.35, 0.85, 0.75][form] + 0.25 * hash(c.x, c.y, 613)), room: form === 1 ? 1.02 : 9 };
}

export const caveAt = (grid, x, y) => (grid.caves ?? []).findIndex(c => c.x === x && c.y === y);
