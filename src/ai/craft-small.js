// Las mañas de las criaturas chicas y de los cazadores que no son animales grandes (ai/craft.js): el jaguar, el oso polar y
// el cocodrilo cambian desde cuán cerca se largan; el búho, si espera en la rama o sale a buscar volando bajo; y todas las
// presas, cuánto antes escapan.
import { wayOf, learnWay } from './craft.js';
import { mindOfC } from '../world/critter-mind.js';
import { fearOf } from './learning.js';

const JUMP = ['own', 'near', 'far'], OWL = ['own', 'wing'], RUN = ['own', 'early'];
const count = (grid, k) => { if (grid) (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
// ---- escapar ----
// Lo atacaron y zafó por poco.
export function closeCall(c, k, tick) { learnWay(c, 'run', k, wayOf(c, 'run', k), 0.4, 'late', RUN, tick, Math.random, mindOfC(c).curious); }
// Cuánto antes escapa: el que lo aprendió de uno anda con más cuidado con todos.
export function earlyC(c) { const W = c.learn?.way?.run; if (W) for (const k in W) if (W[k].now === 'early') return 1.3; return 1; }
// ---- cazar ----
// Desde cuán cerca se larga encima de esa presa.
export const leapAt = (o, kind, base) => { const y = wayOf(o, 'hunt', kind); return y === 'near' ? base * 0.72 : y === 'far' ? base * 1.45 : base; };
// Arrimarse más tiene su riesgo: cuanto más rato pasa al lado, más fácil es que la presa lo note. c: la mente de la presa.
export function noticed(o, kind, d, base, prey, by, tick, rng) {
  if (wayOf(o, 'hunt', kind) !== 'near' || d > base || (tick + (o.e ?? 0)) % 10 || !prey) return false;
  return rng() < 0.03 + 0.2 * fearOf(prey, by, tick);
}
// Largarse de lejos le da tiempo a reaccionar; de cerca, no.
export const leapOdds = (kind, o, base) => Math.max(0.7, Math.min(1.15, 1 + 0.45 * (1 - leapAt(o, kind, base) / base)));
export function leapOver(grid, o, kind, ok, why, tick, rng) { if (kind !== 'carrion' && learnWay(o, 'hunt', kind, wayOf(o, 'hunt', kind), ok ? 1 : 0, why, JUMP, tick, rng, mindOfC(o).curious)) count(grid, 'cambiaCaza'); }
// El búho: ¿le rinde más salir volando? (por el ratón, que es lo que más caza)
export const wingy = o => (wayOf(o, 'hunt', 'mouse') === 'wing' ? 1.8 : (o.learn?.way?.hunt?.mouse ? 0.7 : 1));
export function owlOver(grid, o, kind, flying, ok, tick, rng) { if (learnWay(o, 'hunt', kind, flying ? 'wing' : 'own', ok ? 1 : 0, null, OWL, tick, rng, mindOfC(o).curious)) count(grid, 'cambiaCaza'); }
