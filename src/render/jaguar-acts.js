// Cómo pelea y cómo mata el jaguar: bajo, fuerte y corto. Su arma es la mordida, la más fuerte de los grandes felinos para su tamaño: no va a la
// garganta como el león, muerde el cráneo o la nuca (ielc.libguides.com/sdzg/factsheets/jaguar). Con qué pega lo decide ai/fight-moves.js y queda en c.spo:
//   snarl: agazapado, las orejas aplastadas, los dientes a la vista y la cola a latigazos · swat: el manotazo · crunch: entra, muerde el cuello y sacude.
//   clinch: los dos parados, agarrados con las manos · cazando, spring: el salto · skull: encima de la presa, los colmillos en la nuca.
import { boutAt } from './fight-acts.js?v=550';

export const nowTick = o => (o?.tick ?? 0) + (o?.alpha ?? 0);
// Dónde está el otro, en puntos de este dibujo (o.size: critter-rig.js).
export const foePoints = (f, o) => { if (!f?.foe) return null; const u = 32 / (o?.size || 1); return { d: f.foe.d * u, half: f.foe.half * u, kin: f.foe.kin }; };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, k) => a + (b - a) * clamp(k, 0, 1);
const PAW = [[-9, 2, 7], [-5.5, 3.5, -1], [-2.6, 4, -6], [-0.4, 8, -2], [0.9, 7.6, 2], [2.4, 5, 5.5], [4.5, 2, 7.5], [6, 0, 8]];   // la mano, desde el hombro: [cuándo, adelante, abajo]
function along(K, u) { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, x0, y0] = K[i], [b, x1, y1] = K[i + 1], k = (u - a) / (b - a); return [mix(x0, x1, k), mix(y0, y1, k)]; }

// Lo que se le ve hacer: [qué, en qué momento]. null: lo de siempre.
export function jaguarAct(c, v, T) {
  const f = c.spo;
  if (!f) return c.s === 'pounce' && c.near != null && c.near < 1.4 ? ['spring', clamp(1 - (c.near - 0.1) / 1.3, 0, 1)] : c.s === 'eat' && c.grip > T ? ['skull', 0] : null;
  if (f.st === 'wait') return null;
  return boutAt(f, T) ?? (f.st === 'fight' || v < 0.35 ? ['snarl', 0] : f.st === 'come' && v < 1.6 ? ['prowl', 0] : null);
}
// Lo que cambia de la postura. foe: { d: a cuántos puntos está, half: su medio largo, kin: es otro jaguar } · beaten: en este golpe le dieron a él.
export function jaguarMotion(act, u, P, k, foe, t, q, beaten) {
  const far = foe?.d ?? 26 * k, half = foe?.half ?? 12 * k, meet = foe?.kin ? far / 2 : Math.max(far * 0.45, far - half - 2 * k), nx = P.shX + P.neck[0], shake = Math.sin(t * 16);
  const palm = (B, x, y) => [B.spine[3][0] + x * k, Math.min(-1, B.spine[3][1] + y * k), Math.atan2(y, x)];
  const to = (X, y, f, r = 1) => { const need = X - 4.2 * k - nx, hx = clamp(need, 1 * k, 5 * k), dx = clamp(need - hx, -3 * k, 7 * k); return { f, head: [mix(2.6 * k, hx, r), mix(0, y + P.shH * f - P.neck[1], r)], dx: [dx * r * 0.7, dx * r] }; };
  switch (act) {
    case 'snarl': case 'prowl': { const s = Math.sin(t * 2.2 + q * 6); return { flat: true, gape: Math.sin(t * 5.5 + q * 5) > -0.3 ? 0.9 : 0.5, lash: Math.sin(t * 7 + q * 4) * 0.9, pose: act === 'prowl' ? null : { head: [(3.6 + s * 0.4) * k, (1.5 + s * 0.4) * k] } }; }
    case 'swat': {
      const [hx, hy] = along(PAW, u), up = u < -2.4, over = u > 3.6, lean = clamp((meet - P.shX - 8 * k) / k, -1, 6);
      return { flat: true, gape: u > -4 && u < 3 ? 0.9 : 0.5, strike: over ? null : 3, pose: over ? null : up ? { f: 1.14, dx: [0, -1.4 * k], head: [1.2 * k, -2.6 * k], snout: 0 } : { f: 1.04, dx: [lean * 0.5 * k, (1 + lean) * k], fx: [0, lean * 0.6 * k], head: [1.4 * k, -2.4 * k], snout: 0.15 },
        reach: over ? null : B => [null, null, null, palm(B, hx, hy)] };
    }
    case 'crunch': {
      if (u < -2) return { flat: true, gape: 1, lash: 0.7, pose: { h: 0.82, f: 0.8, dx: [-1.6 * k, -2.2 * k], head: [2.4 * k, 0], snout: -0.05 } };          // se agazapa para entrar
      if (u < 6) return { flat: true, gape: u < 0 ? 1 : 0.1, pose: { h: 0.92, ...to(meet + 3 * k, -P.shH * 1.12 + (u > 0 ? shake * 0.9 * k : 0), 1), snout: u < 0 ? -0.1 : 0.4 } };   // muerde de arriba y sacude
      return { flat: true, gape: 0.5, pose: { h: 0.92, f: 0.94 } };
    }
    case 'clinch': {
      const up = clamp((u + 9) / 3.5, 0, 1) * clamp((9 - u) / 3, 0, 1), w = Math.sin(t * 9), bite = u > -0.5 && u < 5 && !beaten, X = clamp((meet - P.shX) / k - 8.5, -8, 2);
      return { tall: true, flat: true, gape: bite ? 0.15 : 1, strike: 3, pose: { f: mix(1, 1.95, up), dx: [5.5 * up * k, (mix(0, X, up) + w * 0.5) * k], fx: [6 * up * k, 0], head: [((bite ? 4.6 : 2) + w * 0.4) * k, (bite ? 0.2 : -2.6) * k], snout: bite ? 0.45 : -0.1 },
        reach: up < 0.4 ? null : B => [null, null, palm(B, 7, -2.6 + w * 1.4), palm(B, 7, 1.6 - w * 1.4)] };   // a los manotazos, pecho con pecho
    }
    case 'spring': {
      const e = u > 0.62;                                                 // sale despedido y, llegando, echa las manos y la boca adelante
      return { flat: true, gape: e ? 1 : 0.3, z: Math.sin(u * Math.PI) * 6 * k, strike: e ? 3 : null, pose: { h: u < 0.15 ? 0.8 : 1.05, f: mix(0.95, 1.35, u * 1.6), snout: e ? 0.4 : 0 }, reach: e ? B => [null, null, palm(B, 7.4, 0.5), palm(B, 7, 3)] : null };
    }
    case 'skull': {
      const tug = Math.max(0, Math.sin(t * 4.2 + q * 6)) ** 3;
      return { flat: true, gape: 0.1, strike: 3, pose: { h: 0.86 - tug * 0.05, f: 0.74, dx: [0, -tug * 1.2 * k], head: [(4.4 - tug) * k, (2.6 + shake * 0.35 - tug * 0.8) * k], snout: 0.85 }, reach: B => [null, null, null, [B.spine[3][0] + 5.5 * k, -2.6 * k, 0.8]] };
    }
  }
  return null;
}
export const jaguarPoses = T => ({
  snarl: { h: 0.92, f: 0.78, fx: [-0.5, 1.4], head: [3.6, 1.5], snout: 0.05, sag: 0.4, tail: T.stalk },   // el pecho abajo, el anca alta
  prowl: { h: 0.8, f: 0.76, head: [4, 1.4], snout: 0.05, sag: 0.6, tail: T.stalk },
  swat: { h: 0.96, f: 1, head: [1.8, -2], snout: 0.1, fast: true, tail: T.run }, crunch: { h: 0.92, f: 1, head: [3, 0], snout: 0.2, fast: true, tail: T.run },
  clinch: { h: 1.02, f: 1.9, legs: 'rear', hand: [6, 0], head: [2, -2.4], snout: 0, fast: true, tail: T.rest }, spring: { h: 1, f: 1.1, legs: 'leap', head: [4, -0.4], snout: 0, tail: T.run, fast: true },
  skull: { h: 0.86, f: 0.74, fx: [-1, 1], head: [4.4, 2.6], snout: 0.85, fast: true, tail: T.stalk },
});
