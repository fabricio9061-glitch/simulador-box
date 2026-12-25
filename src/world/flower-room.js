// Que las flores no nazcan encimadas. El girasol llega hasta la casilla de arriba y el dibujo de una mata o de un tronco se sale de la
// suya, así que pegados quedan clavados uno en el otro. Las flores bajas solo se pisan con una mata que tengan al lado o justo adelante.
import { hash } from '../core/rng.js';
import { underBuildings } from './ground.js';

export const isTall = kind => kind === 5;                                 // el girasol, en FLOWERS (insects.js)

// ¿La flor de esta especie se pisaría con lo que hay alrededor de la casilla i?
export function flowerClash(grid, i, kind) {
  const W = grid.w, { tree, bush, ore, herb, built, farm, flower } = grid;
  if (grid.treeCutUntil?.[i] > (grid.tickNow ?? 0)) return true;          // un tocón: ahí vuelve a crecer el árbol
  if (bush[i - 1] || bush[i + 1] || bush[i + W]) return true;
  if (!isTall(kind)) return isTall(flower[i + W]);                         // la cabeza del girasol de adelante le quedaría encima
  for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (tree[i + d] || bush[i + d]) return true;
  if (underBuildings(grid, i)) return true;                               // el dibujo de una casa es mucho más ancho y alto que su pie
  for (const d of [-W, -1, 1, W]) if (ore?.[i + d] || herb?.[i + d]) return true;
  for (const d of [-W, -1, 1]) if (built[i + d] || farm[i + d]) return true;
  if (isTall(flower[i - W]) || isTall(flower[i - 1])) return true;           // una flor baja detrás no frena al girasol: le hace sombra y se va ella
  return !isTall(flower[i]) && (isTall(flower[i + 1]) || isTall(flower[i + W]));   // al plantar se miran los cuatro lados; entre dos que ya están, se va el de abajo o el de la derecha
}
// Acomoda las que quedaron encimadas: el girasol se corre al lugar libre más cercano, y si no hay, se va; la flor baja se va. Al crear el
// mundo, al cargar una partida de antes y cuando cambia el terreno. can(grid, i, kind): ¿puede crecer ahí? (canFlower, en insects.js)
export function spaceFlowers(grid, can, reach = 7) {
  if (!grid.flower) return 0;
  const W = grid.w, { flower, nectar } = grid;
  let gone = 0;
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < flower.length; i++) {   // primero los girasoles y después las bajas
    const k = flower[i]; if (!k || isTall(k) !== !pass || !flowerClash(grid, i, k)) continue;
    const has = nectar[i]; flower[i] = 0; nectar[i] = 0;
    const j = pass ? -1 : near(grid, i, k, can, reach);
    if (j >= 0) plantTall(grid, j, k, has); else gone++;
  }
  if (gone) grid.flowerCount = Math.max(0, (grid.flowerCount ?? gone) - gone);
  return gone;
}
// Un girasol nuevo en i: tapa a la flor baja que hubiera ahí o justo detrás.
export function plantTall(grid, i, k, nectar = 0) {
  grid.flower[i] = k; grid.nectar[i] = nectar;
  if (grid.flower[i - grid.w] && !isTall(grid.flower[i - grid.w])) { grid.flower[i - grid.w] = 0; grid.nectar[i - grid.w] = 0; }
}
// ¿Ya hay muchos girasoles juntos? Las raíces y las hojas caídas del girasol frenan a los demás, también a sus propias semillas.
export function crowded(grid, i) {
  let n = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (isTall(grid.flower[i + dy * grid.w + dx])) n++;
  return n >= 5;
}
export function near(grid, i, k, can, reach) {
  const x0 = i % grid.w, y0 = (i / grid.w) | 0; let best = -1, bd = 1e9;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const x = x0 + dx, y = y0 + dy, d = Math.hypot(dx, dy) + hash(x, y, 91) * 1.5, j = y * grid.w + x;   // un poco al azar, que no queden en fila
    if (d < bd && x > 0 && y > 0 && x < grid.w - 1 && y < grid.h - 1 && !isTall(grid.flower[j]) && can(grid, j, k)) { bd = d; best = j; }
  }
  return best;
}
