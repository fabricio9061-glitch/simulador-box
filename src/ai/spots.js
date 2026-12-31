// Los lugares donde a cada uno le fue bien cazando (o.spots: x, y, cuánto rinde de 0 a 1 y cuándo lo supo). Los usan el tiburón y la golondrina.
import { TICKS_PER_DAY as DAY } from '../core/time.js';
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, r2 = v => Math.round(v * 100) / 100;
const NEAR = 9, SPOTS = 12;
const worth = (P, i, tick) => 0.4 + (P[i + 2] - 0.4) * Math.exp(-(tick - P[i + 3]) / (4 * DAY));   // lo que no ve hace días se le va borrando
export function learnSpot(o, x, y, by, tick) {
  const P = o.spots ??= []; let at = -1, bd = NEAR;
  for (let i = 0; i < P.length; i += 4) { const d = Math.hypot(P[i] - x, P[i + 1] - y); if (d < bd) { bd = d; at = i; } }
  if (at < 0) { if (by <= 0) return; P.push(r2(x), r2(y), r2(clamp(0.45 + by)), tick); if (P.length > SPOTS * 4) P.splice(0, 4); return; }
  P[at + 2] = r2(clamp(worth(P, at, tick) + by)); P[at + 3] = tick;
  if (by > 0) { P[at] = r2(P[at] * 0.7 + x * 0.3); P[at + 1] = r2(P[at + 1] * 0.7 + y * 0.3); }
}
export function bestSpot(o, tick, far = 150) {                                              // adónde volver a cazar, si no está ya ahí
  const P = o.spots ?? []; let best = null, bs = 0.3;
  for (let i = 0; i < P.length; i += 4) { const d = Math.hypot(P[i] - o.x, P[i + 1] - o.y); if (d < NEAR * 0.7) continue; const s = worth(P, i, tick) - d / far; if (s > bs) { bs = s; best = [P[i], P[i + 1]]; } }
  return best;
}
