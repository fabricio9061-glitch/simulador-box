// El que se retuerce porque su cuerpo rechaza el Mutágeno (world/reject.js): la postura de los de cuatro patas y los de dos, y las sacudidas de todos.
// Es un gesto general: cada cuerpo lo hace con lo que tiene. El lomo se arquea y se hunde, la cabeza va de un lado a otro, abre la boca y aprieta los ojos.
import { isSnake } from '../data/snake-kinds.js?v=663';
export function throesPose(p, t, q, k) {
  const a = Math.sin(t * 7.1 + q * 9), b = Math.sin(t * 11.3 + q * 5), c = Math.sin(t * 5.3 + q * 7);
  return { pose: { h: 1 - p * (0.24 - 0.08 * b), f: 1 - p * (0.3 - 0.12 * a), sag: p * (-1.2 + 2 * c) * k, dx: [p * b * 1.2 * k, p * a * 1.6 * k], head: [p * (a * 3 - 1) * k, p * (3 + c * 4) * k], snout: p * (0.25 + 0.3 * a), fast: 1 },
    look: [p * a * 1.6, p * b * 1.2, p * c * 0.5], gape: p * (b > -0.3 ? 0.85 : 0.25), shut: p > 0.4 && c < 0.75 };
}
// Las sacudidas del cuadro entero, sobre sus pies: ctx ya está parado arriba y al medio del cuerpo; ih, su alto.
export function writhe(ctx, p, timeMs, seed, species, ih, scale) {
  const t = timeMs / 1000, way = species === 'human' ? 0.13 : isSnake(species) ? 0.32 : 0.07;
  ctx.translate(Math.round(Math.sin(t * 41 + seed) * p * 0.9) * scale, ih); ctx.rotate(Math.sin(t * 6.7 + seed) * way * p); ctx.translate(0, -ih);
}
