// Los cactus y las matas también se queman. Los cactus, por dentro son casi todo agua y no hacen una gran fogata: lo que se prende son las espinas, la piel se
// pone negra y el calor cocina la pulpa. Después cada uno sigue como en la vida real:
// · el cactus gigante no rebrota: queda negro de pie unos días, se cae y recién mucho después nace otro;
// · el nopal vuelve desde la raíz, con pencas nuevas;
// · la biznaga a veces se salva (si no se le quemó el corazón, arriba) y a veces se seca.
// Fuentes: USDA Forest Service, FEIS, fichas de Carnegiea gigantea y de Opuntia polyacantha. Lo de la biznaga lo decidimos nosotros.
// Las matas bajas (algodón, manzanilla, menta y aloe) arden enteras y vuelven:
// · la menta y el algodón rebrotan desde abajo de la tierra, y la manzanilla, de las semillas que quedaron en el suelo;
// · al aloe lo protegen sus hojas secas, que aíslan el tallo: casi siempre se salva el corazón y de ahí saca hojas (Bond 1983, sobre los
//   aloes del sur de África: scilit.com/publications/79e345ce8b3c2a60867bafb99e9893a2). Que se salven ocho de cada diez lo decidimos nosotros.
import { PLANTS } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { isCactus, ROT_TICKS, SAPLING_TICKS } from './trees.js';

const herbOf = id => PLANTS.find(p => p?.id === id).herb, BARREL = herbOf('barrel'), ALOE = herbOf('aloe'), LIVES_ON = { [BARREL]: 0.5, [ALOE]: 0.8 };   // cuántas se salvan; las demás vuelven siempre
const BLACK = 30, SPROUT = 40;                       // lo quemado del suelo (grid.burnt) baja de a 6 por día: 5 días negro, y los últimos con brotes
export const CACTUS_BACK = 48 * TICKS_PER_DAY;       // lo que tarda en haber otro cactus gigante (CACTUS_DAYS, trees.js)
const UP = CACTUS_BACK - 7 * TICKS_PER_DAY, DOWN = UP - 6 * TICKS_PER_DAY;

export const lowPlant = (grid, i) => !grid.tree[i] && grid.herb?.[i] > 0;
// Qué clase de fuego hace cada una (FUEL, fire.js).
export const herbFuel = (grid, i) => ({ cotton: 'cotton', aloe: 'aloe', mint: 'herb', chamomile: 'herb', shroom: 'herb' })[PLANTS.find(p => p?.herb === grid.herb[i])?.id] ?? 'pads';
// Cómo está una mata o un cactus bajo: null (sano), 'burn' (recién prendido), 'char' (negro) o 'sprout' (rebrotando).
export function plantBurn(grid, i) {
  if (!lowPlant(grid, i)) return null;
  const f = grid.fire?.[i] ?? 0, b = grid.burnt?.[i] ?? 0;
  if (f) return f > (grid.fireMax?.[i] ?? 0) * 0.6 ? 'burn' : 'char';
  return b <= BLACK ? null : b <= SPROUT && grid.herb[i] !== BARREL ? 'sprout' : 'char';
}
const survives = (grid, i) => hash(i % grid.w, (i / grid.w) | 0, (grid.map.seed ?? 0) + 977) < (LIVES_ON[grid.herb[i]] ?? 1);
// Un paso de la mata chamuscada: no le queda nada para juntar, y la biznaga o el aloe que no se salvó se seca del todo. Devuelve si se murió.
export function charStep(grid, i) {
  grid.fruit[i] = 0; grid.fallen[i] = 0;
  return !grid.fire?.[i] && grid.burnt[i] === BLACK + 1 && !survives(grid, i);
}
// Cactus gigante roto sin fuego (la ola, un tornado, un elefante, un hacha): la pulpa se seca en unos seis días y quedan las varas (true: ya está seco).
export const driedOut = left => left <= CACTUS_BACK - 6 * TICKS_PER_DAY;
export const stumpLook = (shape, x, y, left) => (shape === 'saguaro' ? (hash(x, y, 62) < 0.5 ? 1 : 0) + (driedOut(left) ? 2 : 0) : 0);   // para stumpFrame
// Qué se ve de un árbol quemado al que le faltan `left` ticks para volver: 'up' (negro, de pie), 'down' (caído), 'gone' (nada) o 'sprout'.
export function burntStage(grid, i, left) {
  if (left <= SAPLING_TICKS) return 'sprout';
  if (!isCactus(grid, i)) return left > ROT_TICKS ? 'up' : 'down';
  return left > UP ? 'up' : left > DOWN ? 'down' : 'gone';
}
