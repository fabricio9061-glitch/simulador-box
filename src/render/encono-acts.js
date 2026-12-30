// Los gestos del Encono, sin el dibujo (encono-body.js). Los que comparte con los demás salen de folk-acts.js con estas medidas; acá está lo que solo hace él: escarbar y embestir,
// levantar a uno de una mano y tirarlo, esperar agachado y golpearse el pecho.
import { FOLK_MODE, FOLK_RISES, folkAct, folkMotion, from, lerp, soft } from './folk-acts.js?v=747';
import { tickNow } from '../ai/mind.js';

export const ENCONO_MODE = { ...FOLK_MODE, paw: 'paw', charge: 'charge', daze: 'ache', seize: 'smash', hoist: 'roar', pitch: 'smash', lurk: 'lurk', chest: 'alert', glare: 'guard' }, ENCONO_RISES = FOLK_RISES;
export const ENCONO_S = { arm: 27, up: 16, two: false, hang: [[9, 20], [1, 22]], swing: 4.6, lean: 1.15, trot: 2 };
export const enconoAct = (j, moving) => folkAct(j, moving, (q, go) => {
  switch (q?.type) {
    case 'EncCharge': return q.act;
    case 'EncRoar': case 'EncToss': case 'EncLurk': case 'EncRing': return go ? null : q.act ?? 'idle';
    case 'EncFeed': return go || !q.eating ? null : (q.bite ?? 0) % 66 < 44 ? 'tug' : 'feast';
  }
  return undefined;
});
export function enconoMotion(act, j, k, t, q, going, run, alpha = 0, brain = null, foe = null) {
  const F = brain?.eth?.fury ?? 0, rage = Math.floor(F * 3.99), T = tickNow() + alpha, W = o => ({ ...(o ?? {}), glow: rage });   // glow: cuánto se le encendieron las venas
  if (act === 'charge') { const v = Math.sin(t * 17), c = Math.cos(t * 17); return W({ strike: 3, gape: 0.4, pose: { h: 0.8 + Math.abs(v) * 0.05, f: 0.6, dx: [-5, 9], fx: [v * 9, 0], head: [8, 2.4], snout: 0.72 }, reach: B => [null, null, from(B, k, 3 + v * 11, 15 - Math.max(0, c) * 5), from(B, k, 1 - v * 11, 15 - Math.max(0, -c) * 5)] }); }   // en dos patas, tirado para adelante, los cuernos por delante
  if (going) return W(folkMotion(ENCONO_S, act, j, k, t, q, going, run, alpha, brain, foe));
  if (act === 'paw') { const v = Math.sin(t * 13); return W({ gape: 0.3, pose: { h: 0.82, f: 0.62, dx: [-4, 7], head: [7.4, 2], snout: 0.6 + v * 0.05 }, reach: B => [null, [B.spine[0][0] + (3 - v * 6) * k, -Math.max(0, Math.cos(t * 13)) * 4 * k], from(B, k, 8, 15), [B.spine[3][0] + 5 * k, -1.6 * k, 1.4]] }); }   // una mano clavada, y la pata que escarba
  if (act === 'daze') { const v = Math.sin(t * 4); return W({ gape: 0.5, pose: { h: 0.78, f: 0.74 + v * 0.03, dx: [-2 + v * 2, 4 + v * 2.4], fx: [1, 0], head: [4.6, 1 + v], snout: 0.4 + v * 0.16 }, reach: B => [null, null, [B.head[0] + 2 * k, B.head[1] - 5 * k], from(B, k, 6 + v * 2, 15)] }); }
  // Lo levanta de la cintura, con el puño cerrado por delante: embrace.js lo cuelga de esa mano (hoist). SHUT: la mano para arriba, pero cerrada.
  const SHUT = Math.PI * 2 - 1.5, held = v => ({ wrap: foe?.id != null, sized: true, hoist: { k: v, by: 3, a: 0.12 + Math.sin(t * 13) * 0.12, dy: -((foe?.tall ?? 21) * 0.04 + 2.6 * k) } });
  if (act === 'seize') { const u = soft((j?.t ?? 0) / 8), x = Math.max(9, ((foe?.d ?? 20) - 4) / k - 6); return W({ ...held(u), strike: 3, gape: 0.6, pose: { h: lerp(0.86, 1.02, u), f: lerp(0.8, 1.05, u), dx: [lerp(-2, -1, u), lerp(7, 0, u)] }, reach: B => [null, null, from(B, k, lerp(8, 11, u), lerp(12, 9, u)), from(B, k, lerp(x, 8, u), lerp(14, -17, u), SHUT)] }); }
  if (act === 'hoist') return W({ ...held(1), gape: 0.85, pose: { h: 1.02, f: 1.05, dx: [-1, 0], head: [3.4, -2.2], snout: -0.4 }, reach: B => [null, null, from(B, k, 11, 9), from(B, k, 8 + Math.sin(t * 9) * 0.5, -17, SHUT)] });   // en alto, para que lo vean todos
  if (act === 'pitch') { const u = soft((T - (j?.at ?? T)) / 5), b = soft((T - (j?.at ?? T) - 7) / 7); return W({ strike: 3, gape: 0.9, pose: { h: lerp(1, 0.9, u), f: lerp(1.04, 0.84, u - b * 0.6), dx: [-1.6, lerp(0, 7, u)] }, reach: B => [null, null, from(B, k, lerp(11, -4, u), lerp(9, 12, u)), from(B, k, lerp(8, 21, u) - b * 12, lerp(-17, 5, u) + b * 12, lerp(-1.5, 0.6, u))] }); }
  if (act === 'lurk') { const v = Math.sin(t * 1.2 + q * 6); return W({ gape: 0.08, pose: { h: 0.56, f: 0.44 + v * 0.02, dx: [-6, 7], fx: [2, 0], head: [6.6, 1], snout: 0.1 }, reach: B => [null, null, [B.spine[3][0] + 9 * k, -1.8 * k, 1.2], [B.spine[3][0] + 5 * k, -1.6 * k, 1.2]] }); }   // agachado, los puños en el suelo
  if (act === 'chest') { const v = Math.sin(t * 15), hit = s => (s > 0 ? [5.6 - s * 1.6, 7] : [5.6 - s * 11, 3 + s * 2]); return W({ gape: 0.7 + v * 0.1, pose: { h: 1.03, f: 1.05, dx: [0, 0], head: [4, -3], snout: -0.45 }, reach: B => { const a = hit(-v), b = hit(v); return [null, null, from(B, k, a[0] + 2, a[1], 2.6), from(B, k, b[0], b[1], 2.6)]; } }); }   // un puño y después el otro
  if (act === 'glare') return W({ gape: 0.2 + 0.2 * Math.max(0, Math.sin(t * 2)), reach: B => [null, null, from(B, k, 12, 12), from(B, k, 4, 18)] });
  return W(folkMotion(ENCONO_S, act, j, k, t, q, going, run, alpha, brain, foe));
}
