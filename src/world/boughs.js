// Las ramas que aguantan a alguien (v455): qué árbol tiene ramas de verdad, y en qué punto de la suya se acomoda cada uno.
// La boa caza así: espera quieta en una rama y ataca a lo que pasa por abajo (animaldiversity.org, Boa constrictor).
// El bananero es una hierba, y la palmera, el cactus y el helecho no tienen ramas: ahí no se echa nadie.
// El dibujo (render/in-trees.js) hace nacer la rama del tronco y la lleva hasta ese punto.
import { treeAt } from './trees.js';
import { treeJitter } from './insects.js';
import { hash } from '../core/rng.js';

const BARE_STEM = new Set(['banana', 'palm', 'date', 'saguaro', 'fern', 'bush']);   // 'bush': la mata alta de la pradera, que no tiene tronco
const kindAt = (grid, i) => (grid.tree[i] ? treeAt(grid, i)?.[0] : null);
export const branchy = (grid, i) => { const k = kindAt(grid, i); return !!k && !BARE_STEM.has(k); };
export const strong = (grid, i) => branchy(grid, i) && !grid.fire?.[i];   // aguanta a uno pesado
// A cuánto del centro del tronco se acomoda, en casillas: el del baobab es tan ancho que más cerca quedaría pegado a él.
export const reachOf = (grid, i, near) => (kindAt(grid, i) === 'baobab' ? near + 0.5 : near);
// La rama de la boa: [x, y, altura], entre las hojas de abajo de la copa.
export function boaBough(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0, side = hash(x, y, 6) < 0.5 ? -1 : 1;
  return [x + 0.5 + treeJitter(x, y) + side * reachOf(grid, i, 0.3), y + 0.95, kindAt(grid, i) === 'ceiba' ? 2.1 : 1.4];
}
// Dónde se posan las aves: a qué altura y a qué distancia del tronco. El pino es angosto arriba y los frutales son bajos: con la
// misma medida para todos quedaban en el aire, al lado de la copa.
const PERCH = { ceiba: [2.6, 1], baobab: [2.1, 2.2], pine: [1.55, 0.6], acacia: [1.75, 1], apple: [1.6, 1], cherry: [1.6, 1], orange: [1.6, 1], olive: [1.6, 1], mesquite: [1.6, 1], banana: [1.55, 0.7] };
export const perchFit = (grid, i) => PERCH[kindAt(grid, i)] ?? [1.9, 1];
