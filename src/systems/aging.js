import { hash } from '../core/rng.js';
import { luckOf, times } from '../world/luck.js';
import { sustained } from '../world/unicorn-curse.js?v=912';
import { endCause } from '../world/lifespan.js?v=912';

// Suma edad. La vejez no llega de golpe: desde el 80% de los años que suele vivir su especie, cada día es un poco más
// probable morirse (la curva de Gompertz de los animales de verdad: el riesgo se duplica cada pocos días de vejez). Así
// la mitad llega más o menos a la edad de su especie, alguno la pasa un poco y ninguno vive más de un cuarto de más.
// a.max es la vida que le toca a cada uno, y la mueve cómo vive: world/lifespan.js.
// Por tick: C·b·e^(b·(f−1))/max, con f la edad sobre la de su especie; C = 0,76 hace que a f = 1 haya muerto la mitad.
const GB = 12, GC = 0.763;
export function agingSystem(w) {
  const ages = w.stores.get('Age'), healths = w.stores.get('Health');     // son miles (con las criaturas y los insectos): directo de sus listas
  if (!ages || !healths) return;
  for (const [e, a] of ages) {
    if (!healths.has(e)) continue;
    const f = ++a.ticks / a.max;
    if (f < 0.8 || sustained(w.get(e, 'Brain'))) continue;
    if (f > 1.25 || hash(e, a.ticks, 9137) < GC * GB * Math.exp(GB * (f - 1)) / a.max * times(luckOf(w, e), 0.45, 1.8)) { const h = w.get(e, 'Health'); h.hp = 0; h.cause = endCause(w, e); }
  }
}
