// Lo que crece en la tierra radiactiva, como en Chernóbil: no queda muerta para siempre, vuelve otra cosa. Primero una costra de hongo
// negro al pie de los troncos secos; después setas y ajenjo, que es lo que quiere decir «chornobyl»; el pasto se anima y, a la semana,
// donde hubo bosque salen abedules amarillentos y pinos de varias puntas, porque la radiación les quema el brote que los haría derechos.
// map.radDays: hace cuántos días está envenenada cada casilla · map.wild: qué le creció. Se guardan. Al sanar, los árboles quedan
// (son un abedul o un pino como cualquiera, grid.planted) y lo demás se va.
import { TICKS_PER_DAY } from '../core/time.js';
import { FIRST_LAND } from './biomes.js';
import { valueNoise } from './noise.js';
import { hash } from '../core/rng.js';
import { herbFree } from './no-overlap.js';
import { cutTree, SAPLING_TICKS, WILD, treeAt } from './trees.js';

export { WILD };
export const WILD_NAME = { [WILD.crust]: 'costra de hongo negro', [WILD.caps]: 'setas', [WILD.worm]: 'ajenjo', [WILD.litter]: 'agujas secas que no se pudren', [WILD.birch]: 'abedul enfermo', [WILD.pine]: 'pino de varias puntas' };
const HALF = TICKS_PER_DAY / 2, FROM = { crust: 2, caps: 4, worm: 5, tree: 8 };   // a partir de qué día asoma cada cosa
const isTree = k => k >= WILD.birch;

export function wasteLife(grid, rng, tick) {
  const map = grid.map, { rad, wild } = map;
  if (tick % HALF || (!rad && !wild)) return;
  const W = grid.w, n = W * grid.h, s = map.seed ?? 0, winter = (grid.season ?? 0) === 3, day = tick % TICKS_PER_DAY === 0;
  if (!rad) { map.wild = null; map.radDays = null; grid.treeVersion++; return; }
  const age = map.radDays ??= new Uint8Array(n), wl = map.wild ??= new Uint8Array(n);
  let trees = false;
  for (let i = 0; i < n; i++) {
    if (!rad[i]) { if (wl[i]) { trees ||= isTree(wl[i]); wl[i] = 0; } age[i] = 0; continue; }
    if (day && age[i] < 250) age[i]++;
    const d = age[i], x = i % W, y = (i / W) | 0;
    if (x < 1 || y < 1 || x > W - 2 || y > grid.h - 2 || map.bio[i] < FIRST_LAND || d < FROM.crust) continue;
    if (grid.built[i] || grid.blocked[i] || grid.farm[i] || grid.road?.[i] || grid.craterAt?.[i]) { wl[i] = 0; continue; }
    if (isTree(wl[i])) continue;
    // El bosque que vuelve: donde había un tronco seco, o donde se quemó o se cayó.
    const stood = grid.tree[i], fell = grid.treeCutUntil[i] > tick;
    if (stood || fell) {
      if (fell && grid.snag?.[i]) grid.treeCutUntil[i] += HALF * 0.75;        // la madera muerta casi no se pudre: faltan los hongos y los bichos que la deshacen
      if (wl[i]) wl[i] = 0;
      if (d < FROM.tree || winter || rng() > 0.03 || !treeAt(grid, i)) continue;
      if (stood && !cutTree(grid, i, tick)) continue;
      wl[i] = valueNoise(x / 6, y / 6, s + 171) + rng() * 0.3 > 0.66 ? WILD.pine : WILD.birch;
      grid.planted[i] = wl[i] === WILD.pine ? 3 : 2; grid.cleared[i] = 0; grid.treeCutUntil[i] = tick + SAPLING_TICKS; if (grid.snag) grid.snag[i] = 0;
      trees = true; continue;
    }
    if (wl[i] || !herbFree(grid, i) || [1, -1, W, -W].some(q => map.bio[i + q] < FIRST_LAND)) continue;   // al borde del agua, no: ahí se ve arena
    const trunk = grid.tree[i - 1] || grid.tree[i + 1] || grid.tree[i - W] || grid.treeCutUntil[i - 1] || grid.treeCutUntil[i + 1] || grid.treeCutUntil[i - W], r = rng();
    if (trunk && r < 0.12) { const q = rng(); wl[i] = q < 0.3 ? WILD.litter : d >= FROM.caps && !winter && q < 0.65 ? WILD.caps : WILD.crust; }
    else if (!winter && d >= FROM.worm && !grid.tree[i + W] && hash(x, y, s + 173) < 0.6 && r < (valueNoise(x / 5, y / 5, s + 172) - 0.45) * 0.4) wl[i] = WILD.worm;
  }
  if (trees) grid.treeVersion++;
}
