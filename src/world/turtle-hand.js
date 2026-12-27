// La mano que ayuda a una tortuga de tierra patas para arriba: se la toca, o se la levanta, y queda parada. c.tip (0 a 1) es cuánto se
// dio vuelta ya: lo mueven la mano mientras la tiene (powers.js, también en pausa) o, si fue un toque, el paso de la tortuga (tortoises.js).
import { burst } from '../core/fx.js';

export const onItsBack = c => c?.k === 'tortoise' && c.s === 'flip' && !c.gone && !c.dead;
// Empieza a darla vuelta. false si no estaba patas para arriba o si la mano ya la está girando.
export function giveHand(c) {
  if (!onItsBack(c) || c.tip) return false;
  c.tip = 0.01; c.hands = (c.hands ?? 0) + 1; burst(c.x, c.y, 'dust');
  return true;
}
export function tipOver(c, by) { c.tip += by; if (c.tip >= 1) onItsFeet(c); }
export function onItsFeet(c) { c.tip = 0; if (c.s !== 'flip') return; c.s = 'walk'; c.t = 40; c.tx = c.x; c.ty = c.y; c.via = null; }
