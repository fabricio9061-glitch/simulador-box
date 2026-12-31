// Mira si quien juega ganó algún logro (core/achievements.js). Lo que se mira es lo que hizo: did y freed (los anotan main.js y world/deeds.js)
// y grid.eth, la cuenta de lo que pasó en el mundo, para los pocos que dependen de algo que él soltó.
import { LIST, flush, has, state, win } from '../core/achievements.js?v=822';

// Devuelve los logros recién ganados.
export function check({ grid, params, clock }) {
  const f = { did: state.did, freed: state.freed.length, eth: grid.eth ?? {} };
  const fresh = LIST.filter(a => !has(a.id) && win(a, a.test(f), params.name ?? '', clock.day));
  if (fresh.length) flush();
  return fresh;
}
