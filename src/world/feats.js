// Los hechos que miran los logros (core/achievements.js): nacimientos, muertes, casas, reyes, frío. Acá solo se mira el mundo, nada cambia.
import { CAUSE, FOODWEB } from '../data/foodweb.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { LIST, flush, has, state, win } from '../core/achievements.js?v=508';
import { allVillages } from './kingdoms.js';
import { isCapital, realmId, townsOf } from './realm.js?v=508';
import { BUILD } from './build.js';
import { coldAt } from './frost.js';
import { weedAt } from './sea-bed.js';

// Devuelve los logros recién ganados.
export function check({ grid, params, clock }) {
  const f = { did: state.did, freed: state.freed.length, eth: grid.eth ?? {} };
  const fresh = LIST.filter(a => !has(a.id) && win(a, a.test(f), params.name ?? '', clock.day));
  if (fresh.length) flush();
  return fresh;
}
