// El otro: qué tan alto es aquel a quien uno le pega, lo empuja o lo agarra. Lo usan los gestos (gestures.js) para apuntarle al cuerpo.
import { isSnake } from '../data/snake-kinds.js?v=932';
import { SPECIES } from '../data/species.js';
import { hasBody, heightOf } from './beasts.js?v=932';
import { lifeStage } from '../entities/spawn.js';
import { halfX } from '../world/frenzy.js';
import { feltOf } from '../world/felt.js';
import { forceOf } from './gestures.js?v=932';

// El alto de cada criatura, en casillas.
export const TALL = { camazotz: 2.6, dragon: 1.4, kraken: 3.2, octopus: 0.5, axolotl: 0.15, seaotter: 0.28, seal: 0.29, leopard: 0.36, penguin: 0.5, polar: 0.6, parrot: 0.5, toucan: 0.33, sloth: 0.46, heron: 0.51, monkey: 0.42, owl: 0.3, eagle: 0.42, vulture: 0.42, duck: 0.28, frog: 0.19, swallow: 0.15, scorpion: 0.15, chameleon: 0.22, lizard: 0.12, fairy: 0.42, squirrel: 0.26, hedgehog: 0.2, mole: 0.16, crab: 0.22, turtle: 0.26, tortoise: 0.2, jaguar: 0.57, anteater: 0.42, stranded: 0.2, bat: 0.17, caiman: 0.36 };
// En puntos del mundo (32 por casilla). id: el número de cualquiera, grande, chico o persona · half: su medio largo, en los mismos puntos.
export function tallOf(w, id, half) {
  const c = w.get(id, 'Critter'); if (c) return (TALL[c.k] ? TALL[c.k] * 29 * (c.young ? 0.6 : 1) : half * 0.9) + (c.z ?? 0) * 32;
  const sp = w.get(id, 'Species')?.id;
  if (sp === 'human') { const r = w.get(id, 'Person')?.race; return (r === 'dwarf' ? 19 : r === 'neander' ? 20 : r === 'orc' || r === 'elf' ? 24 : 21) * (lifeStage(w, id) === 'young' ? 0.72 : 1); }
  if (isSnake(sp)) return 2.5;
  return hasBody(sp) ? heightOf(sp, (SPECIES[sp].scale ?? 1) * (lifeStage(w, id) === 'young' ? 0.65 : w.get(id, 'Sex')?.sex === 'F' ? SPECIES[sp].fem ?? 1 : 1)) : half * 1.25;
}
// El golpe que acaba de recibir (world/felt.js), para que el cuerpo lo acuse (gestures.js: takeBlow): cuándo, de qué lado y qué tan fuerte, según lo que mide el que le pegó
// contra él. x: el número de un animal o persona, o la criatura · face: para dónde mira. null: ninguno.
export function hurtOn(w, x, face, now) {
  const f = feltOf(x, now), id = typeof x === 'number' ? x : x.e; if (!f || id == null) return null;
  const crit = i => w.get(i, 'Critter') ?? null, me = crit(id) ?? w.get(id, 'Position'), by = f.by != null && (crit(f.by) || w.has(f.by, 'Species')) ? f.by : null; if (!me) return null;
  const up = i => (crit(i)?.z ?? 0) * 32, mine = halfX(w, crit(id) ?? id) * 32, own = tallOf(w, id, mine) - up(id), half = by == null ? mine : halfX(w, crit(by) ?? by) * 32, tall = by == null ? own : tallOf(w, by, half) - up(by);   // sin contar la altura a la que vuela o está trepado
  return { u: f.u, k: forceOf(half * tall / Math.max(1, mine * own) * (by != null && w.has(by, 'Person') ? 2.5 : 1)), front: (f.x - me.x) * (face ?? 1) >= 0 ? 1 : -1, high: Math.max(0, Math.min(1, (tall / own - 1.15) / 1.2)), tall };   // (la gente pega con lo que lleva en la mano: más de lo que pesa)
}
