// Las poses de pelea y de caza del león: qué se ve en cada momento (de lo que anota ai/lion-moves.js) y adónde van las manos.
// El golpe se ve venir: levanta la mano, la descarga justo cuando llega (job.next y job.hitAt) y la vuelve a apoyar.
import { tickNow } from '../ai/mind.js';

export const LION_MODE = { menace: 'menace', swat: 'swat', snap: 'snap', clinch: 'clinch', pounce: 'pounce', cling: 'cling', choke: 'choke', throat: 'throat', cower: 'cower' };
const PRE = 9, POST = 6;
const HOLDS = new Set(['pounce', 'cling', 'choke', 'throat']);
// En qué momento del golpe está, en ticks: negativo mientras lo prepara, 0 cuando llega. null: ninguno a la vista.
function blowAt(j, T) {
  const u = T - (j.hitAt ?? -99), v = T - (j.next ?? 1e9);
  if (u >= 0 && u < POST) return [j.did ?? 'swat', u];
  return j.move && v > -PRE ? [j.move, Math.min(0, v)] : null;
}
export function lionAct(j, moving) {
  const T = tickNow();
  if (j.type === 'Hunt') {
    if (HOLDS.has(j.move)) return j.move;
    if (j.move === 'round') return 'stalk';                              // da la vuelta hasta la cabeza de la que cayó
    return T - (j.hitAt ?? -99) < POST ? 'swat' : null;
  }
  if (j.type === 'LionDuel' && j.stage !== 'fight') return moving ? null : 'menace';
  return blowAt(j, T)?.[0] ?? (moving && j.type !== 'LionDuel' ? null : 'menace');
}

const mix = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
// La mano que pega, desde el hombro: [cuándo, adelante, abajo].
const SWAT = [[-9, 2, 8], [-5.5, 6.5, 1], [-2.6, 6.5, -5], [-0.4, 10.5, -2.5], [0.8, 10.5, 1.5], [2.2, 7.5, 6], [4.5, 3.5, 9], [6, 0, 10]];
function along(K, u) { let i = 0; while (i < K.length - 2 && u > K[i + 1][0]) i++; const [a, x0, y0] = K[i], [b, x1, y1] = K[i + 1], k = (u - a) / (b - a); return [mix(x0, x1, k), mix(y0, y1, k)]; }

// Lo que cambia de la postura en este momento: { pose (encima de la de su modo), reach (las manos), flat (orejas), gape, strike (la mano que va por delante de la cara) }.
// k: tamaño del león · foe: { d: a cuántos puntos está el otro, half: su medio largo, en puntos } · alpha: cuánto pasó desde el último tick.
export function lionMotion(act, j, k, foe, t, alpha = 0) {
  const T = tickNow() + alpha, d = foe?.d ?? 30, hand = (x, y, a) => [x, y, a];
  if (act === 'menace') return { flat: true, gape: Math.sin(t * 5) > -0.2 ? 0.55 : 0.2, lash: Math.sin(t * 7) * 0.9 };
  if (act === 'cower') return { flat: true, gape: 0.75 };
  if (act === 'pounce') return { gape: 0.5 };
  if (act === 'swat' || act === 'snap' || act === 'clinch') {
    const u = blowAt(j ?? {}, T)?.[1] ?? 0, lean = Math.max(-2, Math.min(5, (d - 34) / 2));
    if (act === 'swat') {
      const [hx, hy] = along(SWAT, u), up = u < -2.6, over = u > 3.5;
      return { flat: true, gape: u > -3 && u < 3 ? 0.8 : 0.4, strike: over ? null : 3, pose: over ? {} : up ? { f: 1.12, dx: [0, -1.6], head: [-0.8 * k, -3.6 * k] } : { f: 1.06, dx: [0, 2 + Math.max(0, lean) * 0.6], head: [-0.4 * k, -3.2 * k] },
        reach: B => { const [sx, sy] = B.spine[3]; return [null, null, null, hand(sx + hx * k, Math.min(-1, sy + hy * k), Math.atan2(hy, hx))]; } };
    }
    if (act === 'snap') return { flat: true, gape: u < -1 ? 0.9 : u < 1.5 ? 0.35 : 0.5, pose: u < -3 ? { dx: [0, -1.2], head: [1.2 * k, -2.6 * k] } : u < 3 ? { dx: [0, 2 + Math.max(0, lean)] } : {} };
    const w = Math.sin(t * 11), up = Math.min(1, Math.max(0, (u + 8) / 5)) * Math.min(1, Math.max(0, (POST - u) / 2.5));   // agarrados: se paran, forcejean y bajan
    return { flat: true, gape: 0.75 + w * 0.2, strike: 3, pose: { f: mix(1, 1.78, up), dx: [1.5 * up, (-3 + lean) * up + w * 0.5], head: [(3.4 + w * 0.8) * k, (-1.6 + Math.cos(t * 11) * 0.7) * k] },
      reach: up < 0.4 ? null : B => { const [sx, sy] = B.spine[3], c = Math.cos(t * 11) * 1.6; return [null, null, hand(sx + 9 * k, sy - (3 + c) * k, -0.3), hand(sx + 9 * k, sy + (1.5 + c) * k, 0.1)]; } };
  }
  if (act === 'cling' || act === 'choke') {
    const tall = (foe?.half ?? 15) * 0.95, shake = Math.sin(t * 13), x = d - (foe?.half ?? 15);     // x: donde empieza la presa
    if (act === 'cling') return { flat: true, gape: Math.sin(t * 5) > 0 ? 0.6 : 0.25, strike: 3, pose: { f: Math.min(1.6, 0.72 + tall / 10.8 * 0.6) / Math.sqrt(k), dx: [2, -1.5 + shake * 0.4], head: [(3.6 + shake * 0.5) * k, 0.6 * k] },
      reach: () => [null, null, hand(x + 7, -tall - 0.5, 0.6), hand(x + 5, -tall * 0.72 + shake * 0.5, 0.9)] };
    return { flat: true, gape: 0.3, strike: 3, pose: { f: Math.min(1.25, 0.6 + tall / 10.8 * 0.4), dx: [0, 1.5 + shake * 0.5], head: [(4.6 + shake * 0.6) * k, -0.4 * k] },
      reach: () => [null, null, null, hand(x + 6, -tall * 0.8, 0.4)] };
  }
  if (act === 'throat') { const pull = Math.max(0, Math.sin(t * 2.3)) ** 6; return { flat: true, gape: 0.35, pose: { dx: [0, -pull * 1.2] }, reach: B => [null, null, null, hand(B.spine[3][0] + 7 * k, -2.5, 0.6)], strike: 3 }; }
  return null;
}
// Las posturas, encima de las comunes (beasts.js: poses).
export const lionPoses = T => ({
  stalk: { h: 0.66, f: 0.54, head: [5, 0.8], snout: 0.12, sag: 0.4, tail: T.low },                       // agazapado, los hombros por encima de la cabeza
  menace: { h: 1.02, f: 0.93, fx: [0, 1.4], head: [4.4, 1.8], snout: 0.12, sag: 0.4, tail: T.rest },    // la cabeza gacha, las manos separadas, la cola a latigazos
  swat: { h: 0.97, f: 1.03, head: [3, -1.2], snout: 0.2, fast: true, tail: T.up },
  snap: { h: 0.95, f: 0.96, head: [5.6, -1], snout: 0.12, fast: true, tail: T.up },
  clinch: { h: 1.02, f: 1.7, dx: [1.5, -3], legs: 'rear', hand: [6, -1], head: [3.4, -1.6], snout: 0.05, fast: true, tail: T.rest },
  pounce: { h: 0.95, f: 1.3, legs: 'leap', head: [4, 0], snout: 0.25, tail: T.run, fast: true },
  cling: { h: 0.86, f: 1.5, dx: [2, -1.5], legs: 'rear', hand: [5, 0], head: [3.6, 0.6], snout: 0.6, fast: true, tail: T.rest },
  choke: { h: 0.9, f: 1.1, head: [4.6, -0.4], snout: 0.1, fast: true, tail: T.rest },
  throat: { h: 0.52, f: 0.44, legs: 'fold', fx: [1, 3.5], head: [6.5, 12], snout: 0.4, ground: true, tail: T.lie },
  crow: { h: 1, f: 1.05, head: [4.2, -2.6], snout: -0.35, tail: T.rest },                                   // ruge: el cuello estirado y la boca bien abierta
  cower: { h: 0.44, f: 0.36, legs: 'fold', fx: [2, 3], head: [2.6, 1.4], snout: -0.2, fast: true, tail: T.low },   // el que perdió: aplastado, mostrando los dientes
});
