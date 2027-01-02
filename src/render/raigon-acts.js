// Los gestos del Raigón, sin el dibujo (raigon-body.js). Los que comparte con los demás salen de folk-acts.js con estas medidas; acá está lo que solo hace él: hundir las manos en la tierra,
// tirar de las raíces, abrazar al agarrado, levantar una casa, plantarse al sol, hamacarse y taparse con tierra cuando se quema.
import { FOLK_MODE, FOLK_RISES, folkAct, folkMotion, from, lerp, soft } from './folk-acts.js?v=907';

export const RAIGON_MODE = { ...FOLK_MODE, plant: 'plant', delve: 'plant', heave: 'plant', reel: 'guard', sap: 'guard', sun: 'sun', sway: 'stand', douse: 'ache' }, RAIGON_RISES = FOLK_RISES;
export const RAIGON_S = { arm: 29, up: 18, two: false, hang: [[8, 23], [1, 25]], swing: 2.6, lean: 0.95, trot: 2 };
export const raigonAct = (j, moving) => folkAct(j, moving, (q, go) => {
  switch (q?.type) {
    case 'RaiReel': case 'RaiSap': case 'RaiSnare': return q.act;
    case 'RaiRoar': case 'RaiSun': case 'RaiKnot': case 'RaiUproot': case 'RaiDouse': case 'RaiGrove': return go ? null : q.act ?? 'idle';
  }
  return undefined;
});
export function raigonMotion(act, j, k, t, q, going, run, alpha = 0, brain = null, foe = null) {
  const lit = act === 'sap' ? 2 + (Math.sin(t * 5) > 0 ? 1 : 0) : (brain?.eth?.rage ?? 0) > 0.34 ? 1 : 0, W = o => ({ ...(o ?? {}), glow: lit }), own = B => B.spine[3], n = (j?.k ?? j?.t ?? 0) + alpha;
  if (going) return W(folkMotion(RAIGON_S, act, j, k, t, q, going, run, alpha, brain, foe));
  const down = (B, x, a = 1.35) => [own(B)[0] + x * k, -5 * k, a];             // la mano hundida: los dedos quedan bajo tierra
  if (act === 'plant') { const u = soft(n / 9), v = Math.sin(t * 16) * u; return W({ strike: 3, gape: 0.25, pose: { h: lerp(0.95, 0.72, u), f: lerp(0.95, 0.6, u), dx: [lerp(-1.4, -5, u), lerp(4, 8, u)], head: [6, -1], snout: 0.2 }, reach: B => [null, null, [lerp(own(B)[0] + 14 * k, down(B, 13)[0], u) + v, lerp(own(B)[1] + 4 * k, -5 * k, u), 1.2], [lerp(own(B)[0] + 12 * k, down(B, 7)[0], u) - v, lerp(own(B)[1] + 1 * k, -5 * k, u), 1.4]] }); }
  if (act === 'delve') { const v = Math.sin(t * 22) * 0.7; return W({ gape: 0.35, pose: { h: 0.71, f: 0.59, dx: [-5, 8 + v * 0.4], head: [6.4, -1.4], snout: 0.05 }, reach: B => [null, null, down(B, 13 + v * 0.3), down(B, 7 - v * 0.3)] }); }
  if (act === 'heave') { const c = t * 0.8 % 1, u = c < 0.65 ? soft(c / 0.65) : 1 - soft((c - 0.65) / 0.35), v = Math.sin(t * 24) * u * 0.6; return W({ strike: 3, gape: 0.4 + 0.5 * u, pose: { h: 0.72 + 0.12 * u, f: 0.6 + 0.2 * u, dx: [-5, 8 - 4 * u + v], head: [5, -2 - u], snout: 0.1 - 0.4 * u }, reach: B => [null, null, [own(B)[0] + 13 * k, (-5 - 5 * u) * k, 1.3], [own(B)[0] + 7 * k, (-5 - 6 * u) * k, 1.4]] }); }   // hace palanca desde abajo
  if (act === 'reel') { const c = t * 0.95 % 1, m = c < 0.5 ? soft(c * 2) : 1 - soft((c - 0.5) * 2), v = Math.sin(t * 19) * 0.4; return W({ strike: 3, gape: 0.3 + 0.3 * m, pose: { h: 0.92, f: 0.94 + 0.05 * m, dx: [-3 - m, lerp(7, -3, m) + v], fx: [1.6, 0], head: [5, -1], snout: 0 }, reach: B => [null, null, from(B, k, lerp(21, 8, m), lerp(9, 11, m), 0.1), from(B, k, lerp(9, 20, m), lerp(12, 9, m), 0.1)] }); }   // una mano y después la otra, echado para atrás
  if (act === 'sap') {                                                       // un brazo de cada lado y el otro en el medio, contra el hueco del pecho
    const v = Math.sin(t * 2.4), d = foe?.d ?? 24 * k, h = foe?.half ?? 5, y = -Math.max(5 * k, (foe?.tall ?? 21) * 0.6);
    return W({ wrap: foe?.id != null, sized: true, strike: 3, gape: 0.45 + v * 0.12, pose: { h: 0.86, f: 0.8 + v * 0.015, dx: [-2, 7], head: [6.6, 0.4], snout: 0.5 }, reach: () => [null, null, [d + h * 0.7, y - 2 * k, 1.9], [d + h * 0.5, y + 4 * k + v, 0.3]] });
  }
  if (act === 'sun') { const v = Math.sin(t * 0.9 + q * 6); return W({ gape: 0.05, pose: { h: 1.02, f: 1.05, dx: [-0.4, v * 0.8], head: [2.8, -4], snout: -0.6 }, reach: B => [null, null, from(B, k, 19 + v, -13 - v, -0.9), from(B, k, -17 - v, -13 + v, -2.2)] }); }   // los brazos abiertos para arriba, como ramas
  if (act === 'sway') { const v = Math.sin(t * 1.25 + q * 6), u = Math.cos(t * 1.25 + q * 6); return W({ gape: 0.2 + 0.15 * u, pose: { h: 0.98 + Math.abs(u) * 0.02, f: 0.98, dx: [v * 1.2, 2 + v * 6], fx: [0, 0], head: [4.4 + v * 1.6, -2.6], snout: -0.1 + v * 0.18 }, reach: B => [null, null, from(B, k, 15 + v * 5, -9 + u * 4, -0.7 + v * 0.3), from(B, k, -10 + v * 6, -6 - u * 4, -2 + v * 0.3)] }); }
  if (act === 'douse') { const c = t * 1.7 % 1, m = soft(c < 0.5 ? c * 2 : 2 - c * 2); return W({ strike: 3, gape: 0.9, pose: { h: 0.74, f: lerp(0.6, 0.84, m), dx: [-4, lerp(8, 1, m)], head: [4.6, -0.6], snout: 0.3 }, reach: B => [null, null, [lerp(own(B)[0] + 14 * k, B.spine[1][0] + 7 * k, m), lerp(-5 * k, own(B)[1] - 1 * k, m), lerp(1.3, -2, m)], [lerp(own(B)[0] + 8 * k, B.head[0] - 4 * k, m), lerp(-5 * k, B.head[1] - 7 * k, m), lerp(1.4, -2.4, m)]] }); }   // junta tierra y se la tira encima
  return W(folkMotion(RAIGON_S, act, j, k, t, q, going, run, alpha, brain, foe));
}
