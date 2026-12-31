// Cuánto asusta ESE que se acerca, a esta criatura chica. Antes todas huían a la misma distancia de una vaca, de una persona y de un zorro.
//   · Del que se la come, antes que de nadie. De un pastor que nunca comió a uno de los suyos, recién cuando lo tiene encima.
//   · Al que la lastimó a ella lo reconoce y le escapa de lejos; al que la ayudó, o es su amigo, lo deja arrimarse (ai/kith.js).
//   · Lo que aprendió de esa clase de animal, por lo que le pasó o lo que vio (ai/learning.js).
//   · La costumbre: si una clase de animal pasa cerca muchas veces y no le hace nada, la deja acercarse más (world/harmless.js). El que ataca a uno de los suyos la borra.
// Las aves de las ciudades, que ven gente todo el día, la dejan acercarse más que las del campo (newsroom.ucla.edu/releases/why-are-some-wild-animals-more-tolerant-to-human-interaction-than-others).
import { FOODWEB } from '../data/foodweb.js';
import { grudge, liking } from './kith.js';
import { fearOf } from './learning.js';

export const MOST_K = 1.6;                                                // lo más que se agranda la distancia
const OWN = new Set(['hedgehog', 'lizard', 'chameleon', 'tortoise']);   // estos lo cuentan a su manera (unbothered, world/harmless.js; c.used, world/tortoises.js)
const MEET = 300, MOST = 9, LEFT = new WeakMap();
const eats = (hunter, prey) => !!FOODWEB[hunter]?.eats.includes(prey);
const kindOf = o => (o.kind === 'person' ? 'human' : o.kind === 'boat' ? 'boat' : o.id ?? o.k);
// 1: la distancia de siempre. o: { e, id o k, kind }
export function whoK(c, o, tick) {
  const id = kindOf(o), foe = id !== 'human' && eats(id, c.k);   // (a la gente también se acostumbra, aunque alguna cace)
  let k = foe ? 1.1 : o.kind === 'grazer' ? 0.6 : o.kind === 'hunter' ? 0.85 : 1;
  if (!foe && c.calm?.[id]) k *= 1 - 0.06 * Math.min(MOST, c.calm[id]) * (1 - fearOf(c, id, tick));
  k *= 1 + 0.5 * fearOf(c, id, tick);
  const e = o.e ?? o.c?.e; if (c.kith && e != null) k *= (1 + 0.6 * grudge(c, e, tick)) * (1 - 0.7 * liking(c, e, tick));
  return Math.max(0.2, Math.min(MOST_K, k));
}
// Lo vio cerca, y no se asustó ni le pasó nada: de a poco se acostumbra. Cuenta una vez por cruce, y más despacio la nerviosa.
export function getsUsed(c, o, tick, nervous) {
  const id = kindOf(o); if (OWN.has(c.k) || id === 'boat' || id !== 'human' && eats(id, c.k) || tick - (c.scareAt ?? -1e9) < MEET && c.scareAt <= tick || fearOf(c, id, tick) > 0.3) return;
  const L = LEFT.get(c); if (L && L.id === id && tick - L.at < MEET && tick >= L.at) { L.at = tick; return; }
  LEFT.set(c, { id, at: tick }); (c.calm ??= {})[id] = Math.min(MOST, Math.round(((c.calm[id] ?? 0) + 1 - 0.7 * nervous) * 10) / 10);
}
// Lo que dice la ficha: a quiénes ya deja acercarse.
export const usedToWho = c => Object.keys(c.calm ?? {}).filter(k => c.calm[k] >= 3).sort((a, b) => c.calm[b] - c.calm[a]).slice(0, 3);
