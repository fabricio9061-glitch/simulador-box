// La grieta de una lagartija: dónde queda la boca del refugio en cada casilla, y dónde se trepa a tomar sol encima. Aparte y sin depender de casi nada,
// porque lo usan la lagartija (lizards.js), los refugios (beds.js) y el dibujo (render/lizard-body.js).
import { hash } from '../core/rng.js';
import { treeJitter } from './insects.js';
import { ORE_HITS } from './ores.js';
// En qué está: 'rock' al pie de una piedra, 'bark' entre las raíces de un árbol, 'bush' bajo una mata, 'cleft' una rajadura en la sierra, 'soil' un huequito en la tierra.
export const creviceKind = (grid, i) => (grid.ore?.[i] ? 'rock' : grid.tree[i] ? 'bark' : grid.bush?.[i] ? 'bush' : grid.rocky?.[i] ? 'cleft' : 'soil');
const stone = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0, s = grid.map.seed ?? 1; return [x + 0.5 + Math.round((hash(x, y, s + 78) - 0.5) * 6) / 16, y + 0.875 + Math.round((hash(x, y, s + 80) - 0.5) * 7) / 16]; };   // el pie de la piedra: igual que oreFoot (render/diggings.js)
export function creviceAt(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0, side = (x * 7 + y * 13) % 2 ? 1 : -1, k = creviceKind(grid, i);
  if (k === 'rock') { const [a, b] = stone(grid, i); return [a + side * 0.42, b + 0.09]; }
  if (k === 'bark') return [x + 0.5 + treeJitter(x, y) + side * 0.17, y + 1.03];
  return k === 'bush' ? [x + 0.5 + side * 0.12, y + 1.05] : [x + 0.5, y + 0.6];
}
// Arriba, al sol: [x, y del pie, altura, ¿agarrada de la corteza, cabeza arriba?]. null si ahí no hay adónde subirse.
export function perchOf(grid, i) {
  const k = creviceKind(grid, i), x = i % grid.w, y = (i / grid.w) | 0;
  if (k === 'rock') { const [a, b] = stone(grid, i); const left = grid.oreLeft[i] / ORE_HITS[grid.ore[i]]; return [a, b + 0.09, left >= 1 ? 0.82 : left > 0.45 ? 0.62 : 0.36, false]; }   // cuanto más picada, más baja
  return k === 'bark' ? [x + 0.5 + treeJitter(x, y), y + 1.03, 0.5, true] : null;
}
