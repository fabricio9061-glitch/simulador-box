// Los cactus también se queman. Por dentro son casi todo agua y no hacen una gran fogata: lo que se prende son las espinas, la piel se
// pone negra y el calor cocina la pulpa. Después cada uno sigue como en la vida real:
// · el cactus gigante no rebrota: queda negro de pie unos días, se cae y recién mucho después nace otro;
// · el nopal vuelve desde la raíz, con pencas nuevas;
// · la biznaga a veces se salva (si no se le quemó el corazón, arriba) y a veces se seca.
// Fuentes: USDA Forest Service, FEIS, fichas de Carnegiea gigantea y de Opuntia polyacantha. Lo de la biznaga lo decidimos nosotros.
import { PLANTS } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { isCactus, ROT_TICKS, SAPLING_TICKS } from './trees.js';

const herbOf = id => PLANTS.find(p => p?.id === id).herb, NOPAL = herbOf('nopal'), BARREL = herbOf('barrel');
const BLACK = 30, SPROUT = 40;                       // lo quemado del suelo (grid.burnt) baja de a 6 por día: 5 días negro, y los últimos con brotes
export const CACTUS_BACK = 48 * TICKS_PER_DAY;       // lo que tarda en haber otro cactus gigante (CACTUS_DAYS, trees.js)
const UP = CACTUS_BACK - 7 * TICKS_PER_DAY, DOWN = UP - 6 * TICKS_PER_DAY;

export const lowCactus = (grid, i) => !grid.tree[i] && (grid.herb?.[i] === NOPAL || grid.herb?.[i] === BARREL);
// Cómo está un nopal o una biznaga: null (sano), 'burn' (recién prendido), 'char' (negro) o 'sprout' (con pencas nuevas).
export function cactusState(grid, i) {
  if (!lowCactus(grid, i)) return null;
  const f = grid.fire?.[i] ?? 0, b = grid.burnt?.[i] ?? 0;
  if (f) return f > (grid.fireMax?.[i] ?? 0) * 0.6 ? 'burn' : 'char';
  return b <= BLACK ? null : b <= SPROUT && grid.herb[i] === NOPAL ? 'sprout' : 'char';
}
const survives = (grid, i) => hash(i % grid.w, (i / grid.w) | 0, (grid.map.seed ?? 0) + 977) < 0.5;
// Un paso de la mata chamuscada: no le queda fruta y la biznaga que no se salvó se seca del todo. Devuelve si se murió.
export function charStep(grid, i) {
  grid.fruit[i] = 0; grid.fallen[i] = 0;
  return grid.herb[i] === BARREL && !grid.fire?.[i] && grid.burnt[i] === BLACK + 1 && !survives(grid, i);
}
// Qué se ve de un árbol quemado al que le faltan `left` ticks para volver: 'up' (negro, de pie), 'down' (caído), 'gone' (nada) o 'sprout'.
export function burntStage(grid, i, left) {
  if (left <= SAPLING_TICKS) return 'sprout';
  if (!isCactus(grid, i)) return left > ROT_TICKS ? 'up' : 'down';
  return left > UP ? 'up' : left > DOWN ? 'down' : 'gone';
}
