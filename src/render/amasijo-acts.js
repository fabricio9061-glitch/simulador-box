// Los gestos del Amasijo, sin el dibujo (amasijo-body.js). Los que comparte con los demás salen de folk-acts.js con estas medidas; acá está lo que solo hace él: levantar con la mente y
// tirar lo que levantó, envolver lo que come, hacerse una bola cuando se seca y llamar a las estrellas. Todo lo hace latiendo: se ensancha y se junta, como el moho de verdad.
import { FOLK_MODE, FOLK_RISES, folkAct, folkMotion, from, lerp, soft } from './folk-acts.js?v=879';
import { tickNow } from '../ai/mind.js';

export const AMASIJO_MODE = { ...FOLK_MODE, lift: 'mind', hold: 'mind', fling: 'smash', curl: 'curl', stars: 'stars', feast: 'engulf', tug: 'engulf' }, AMASIJO_RISES = FOLK_RISES;
export const AMASIJO_S = { arm: 25, up: 14, two: false, hang: [[11, 11], [8, 15]], swing: 3, lean: 1.2, trot: 1 };
export const amasijoAct = (j, moving) => folkAct(j, moving, (q, go) => {
  switch (q?.type) {
    case 'AmaLift': return q.act ?? 'idle';
    case 'AmaRoar': case 'AmaWreck': case 'AmaCurl': case 'AmaStars': return go ? null : q.act ?? 'idle';
    case 'AmaFeed': return go || !q.eating ? null : 'feast';
    case 'AmaCreep': return go ? null : 'gaze';
  }
  return undefined;
});
export function amasijoMotion(act, j, k, t, q, going, run, alpha = 0, brain = null, foe = null) {
  const mind = act === 'lift' ? 2 : act === 'hold' || act === 'fling' ? 3 : act === 'stars' || act === 'roar' ? 2 : (brain?.eth?.focus ?? 1) > 0.5 ? 1 : 0, dry = act === 'curl' || (brain?.eth?.crust ?? -1) >= tickNow() - 4, full = act === 'feast' ? 1 : 0;
  const W = o => ({ ...(o ?? {}), glow: 1 + mind + (dry ? 10 : 0) + full * 20 }), T = tickNow() + alpha, v = Math.sin(t * 2.1 + q * 6), s = Math.sin(t * 5 + q * 6);   // glow: 1 a 4, cuánto se le enciende la mente; +10, la costra; +20, lo que tiene adentro
  if (going) return W(folkMotion(AMASIJO_S, act, j, k, t, q, going, run, alpha, brain, foe));
  // La mente: los dos brazos abiertos hacia adelante, uno de cada lado, con los dedos separados, y la cabeza baja. Cuanto más alto está lo que levanta, más arriba las manos.
  if (act === 'lift' || act === 'hold') { const u = act === 'hold' ? 1 : soft((j?.t ?? j?.k ?? 8) / 14), z = act === 'hold' ? Math.sin(t * 23) * 0.5 : 0; return W({ gape: 0.1 + 0.15 * u, pose: { h: lerp(0.92, 1.04, u), f: lerp(0.9, 1.04, u), dx: [-1, lerp(4, 0, u)], head: [4.4, lerp(-2, -5, u)], snout: lerp(0.4, -0.2, u) }, reach: B => [null, null, from(B, k, 17 + z, lerp(6, -10, u) + z, -0.9), from(B, k, lerp(12, 15, u) - z, lerp(12, -4, u) - z, -0.7)] }); }
  if (act === 'fling') { const u = soft((T - (j?.at ?? T)) / 4), b = soft((T - (j?.at ?? T) - 9) / 8); return W({ strike: 3, gape: 0.8 - b * 0.4, pose: { h: lerp(1.04, 0.9, u), f: lerp(1.04, 0.86, u - b * 0.5), dx: [-1.4, lerp(0, 6, u - b * 0.5)], head: [5, -3], snout: 0.2 }, reach: B => [null, null, from(B, k, lerp(17, 21, u) - b * 9, lerp(-10, 4, u) + b * 6, lerp(-0.9, 0.3, u)), from(B, k, lerp(15, 21, u) - b * 11, lerp(-4, 8, u) + b * 5, lerp(-0.7, 0.4, u))] }); }   // las baja de golpe
  if (act === 'curl') return W({ gape: 0, pose: { h: 0.46, f: 0.42 + v * 0.006, dx: [-3, 1], fx: [2, 0], head: [2, 2], snout: 0.6 }, reach: B => [null, null, from(B, k, 6, 7), from(B, k, 3, 8)] });
  if (act === 'stars') return W({ gape: s > 0.2 ? 0.45 : 0.15, pose: { h: 1.03, f: 1.05, dx: [0, -0.6], head: [2.6, -5.6], snout: -0.6 }, reach: B => [null, null, from(B, k, 14 + v * 1.4, -13 + s * 0.6, -1.3), from(B, k, -11 - v * 1.4, -10 - s * 0.6, -1.9)] });
  if (act === 'feast' || act === 'tug') return W({ gape: 0.2, pose: { h: 0.6 + v * 0.03, f: 0.46 - v * 0.03, dx: [0, 9], fx: [3, 0], head: [4, 0.6], snout: 0.5 }, reach: B => [null, null, [B.spine[3][0] + (17 + v) * k, -2.4 * k, 1.2], [B.spine[3][0] + (13 - v) * k, -1.4 * k, 1]] });   // se derrama arriba
  const L = folkMotion(AMASIJO_S, act, j, k, t, q, going, run, alpha, brain, foe); return L ? W(L) : L === undefined ? { rest: true, glow: 1 + mind + (dry ? 10 : 0) } : L;
}
