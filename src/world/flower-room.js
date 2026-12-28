// Que las flores no nazcan encimadas. El girasol llega hasta la casilla de arriba y el dibujo de una mata o de un tronco se sale de la
// suya, así que pegados quedan clavados uno en el otro. Las flores bajas solo se pisan con una mata que tengan al lado o justo adelante.
import { covered } from './drawn-room.js';
import { onDen } from './on-den.js';
import { byHouse, plantTall, nearRoom } from './sunflowers.js';

export const isTall = kind => kind === 5;                                 // el girasol, en FLOWERS (insects.js)

// ¿La flor de esta especie se pisaría con lo que hay alrededor de la casilla i?
export function flowerClash(grid, i, kind) {
  const W = grid.w, { tree, bush, ore, herb, built, farm, flower } = grid;
  if (grid.treeCutUntil?.[i] > (grid.tickNow ?? 0)) return true;          // un tocón: ahí vuelve a crecer el árbol
  if (covered(grid, i)) return true;                                       // la taparía una carpa, una casa o la fogata
  if (onDen(grid, i)) return true;                                         // ni en la boca de una madriguera, ni sobre un hormiguero o un nido
  if (bush[i - 1] || bush[i + 1] || bush[i + W]) return true;
  if (!isTall(kind)) return isTall(flower[i + W]);                         // la cabeza del girasol de adelante le quedaría encima
  for (const d of [-W - 1, -W, -W + 1, -1, 1, W - 1, W, W + 1]) if (tree[i + d] || bush[i + d]) return true;
  if (byHouse(grid, i)) return true;
  for (const d of [-W, -1, 1, W]) if (ore?.[i + d] || herb?.[i + d]) return true;
  for (const d of [-W, -1, 1]) if (built[i + d] || farm[i + d]) return true;
  if (isTall(flower[i - W]) || isTall(flower[i - 1])) return true;           // una flor baja detrás no lo frena: le hace sombra y se va ella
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
    const j = pass ? -1 : nearRoom(grid, i, k, can, reach);
    if (j >= 0) plantTall(grid, j, k, has); else gone++;
  }
  if (gone) grid.flowerCount = Math.max(0, (grid.flowerCount ?? gone) - gone);
  return gone;
}
