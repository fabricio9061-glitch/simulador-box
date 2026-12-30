// Los gestos del Socavón, sin el dibujo (socavon-body.js). Los de pegar, empujar, agarrar, patear, morder y tirar salen de folk-acts.js con estas medidas; acá está lo que solo hace él: cavar,
// salir de la tierra, golpear el suelo con los dos puños y el canto de la mina.
import { FOLK_MODE, FOLK_RISES, folkAct, folkMotion, from, lerp, soft } from './folk-acts.js?v=697';
import { tickNow } from '../ai/mind.js';

export const SOCAVON_MODE = { ...FOLK_MODE, pound: 'smash', dig: 'stoop', rise: 'roar', knock: 'stoop' }, SOCAVON_RISES = FOLK_RISES;
export const SOCAVON_S = { arm: 25, up: 15, hip: 15.5, two: true, hang: [[11, 21], [2.6, 22]], swing: 3.6, lean: 1, trot: 1, ways: { smash: 3, shove: 2, grab: 1.6, sweep: 1.4, kick: 1.4, bite: 0.7 } };
export const socavonAct = (j, moving) => folkAct(j, moving, (q, go) => {
  switch (q?.type) {
    case 'SocRoar': case 'SocSlam': case 'SocDig': case 'SocSink': case 'SocSleep': return q.act ?? (go ? null : 'idle');
    case 'SocFeed': return go || !q.eating ? null : (q.bite ?? 0) % 66 < 44 ? 'tug' : 'feast';
    case 'SocSong': return go ? null : q.act ?? null;
  }
  return undefined;
});
export function socavonMotion(act, j, k, t, q, going, run, alpha = 0, brain = null, foe = null) {
  const crust = Math.floor((brain?.eth?.crust ?? 0) * 3.99), W = o => o && { ...o, glow: crust }, now = tickNow() + alpha;   // glow: cuántas piedras le salieron ya de las heridas
  if (going) return W(folkMotion(SOCAVON_S, act, j, k, t, q, going, run, alpha, brain, foe));
  if (act === 'pound') { const u = now - (j?.hitAt ?? -99), hit = u >= 0 && u < 13, b = hit ? 0 : soft(1 - ((j?.next ?? now) - now) / 12), v = hit ? soft(u / 3) : 0; return W({ strike: 3, gape: hit ? 1 : 0.5, pose: hit ? { h: lerp(1, 0.7, v), f: lerp(1, 0.6, v), dx: [-3, 6], head: [5, 1], snout: 0.2 } : { h: 1.02, f: lerp(1, 1.07, b), dx: [-1, lerp(3, -2, b)], head: [3.6, -2], snout: -0.4 }, reach: B => (hit ? [null, null, [B.spine[3][0] + 11 * k, lerp(-20, -1.5, u / 1.5) * k, 1.4], [B.spine[3][0] + 7 * k, lerp(-20, -1, u / 1.5) * k, 1.4]] : [null, null, from(B, k, lerp(10, 3, b), lerp(10, -16, b), -1.5), from(B, k, lerp(8, -2, b), lerp(12, -15, b), -1.6)]) }); }
  if (act === 'dig') { const v = Math.sin(t * 16), c = Math.cos(t * 16); return W({ gape: 0.3, pose: { h: 0.6, f: 0.5 + v * 0.03, dx: [-5, 8], head: [5.4, 2.4], snout: 0.8 }, reach: B => [null, null, [B.spine[3][0] + (6 + v * 6) * k, -Math.max(1, c * 6) * k, 1.2], [B.spine[3][0] + (4 - v * 6) * k, -Math.max(1, -c * 6) * k, 1.2]] }); }   // con las dos manos, como un topo
  if (act === 'rise') return W({ strike: 3, gape: 1, pose: { h: 1.02, f: 1.06, dx: [-1, 1], head: [3.4, -3], snout: -0.6 }, reach: B => [null, null, from(B, k, 9, -15, -1.2), from(B, k, 3, -17, -1.6)] });   // sale con los puños para arriba
  if (act === 'knock') { const u = j?.u, b = u == null ? 0.25 : u < 0 ? soft(1 + (u + alpha) / 7) : 1 - soft((u + alpha) / 2); return W({ gape: 0.12, pose: { h: 0.62, f: 0.66, dx: [-4, 5], head: [4.6, 1.4 - b * 1.2], snout: 0.35 }, reach: B => [null, null, [B.spine[3][0] + 11 * k, -2 * k], [B.spine[3][0] + 9 * k, (-2 - 13 * b) * k, 1.2]] }); }   // en cuclillas, un puño contra el suelo
  return W(folkMotion(SOCAVON_S, act, j, k, t, q, going, run, alpha, brain, foe) ?? null);
}
