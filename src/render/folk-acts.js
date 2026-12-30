// Los gestos de los mutantes que antes eran gente y quedaron en dos patas con los brazos enormes (el Socavón y los que siguen). Son los generales de gestures.js (pegar, empujar, agarrar,
// patear, morder, tirar; recibir el golpe lo hace gestures.js solo, leyendo el cuerpo), escritos una vez: cada cuerpo pasa sus medidas (S) y salen a su manera.
// S: { arm: cuánto estira el brazo · up: hasta dónde lo levanta · hip: el alto de la cadera · hang: [lejano, cercano], dónde le cuelgan las manos, desde el hombro · swing: cuánto se le
// hamacan al andar · ways: con qué pega y cuánto le gusta cada cosa · lean: cuánto se tira encima · jaw: cuánto sobresale la boca · trot: cuánto baja los brazos al correr }
import { tickNow } from '../ai/mind.js';

export const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k)), soft = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const frac = v => v - Math.floor(v), dice = n => frac(Math.sin(n * 127.1 + 3.7) * 43758.5453);
export const FOLK_MODE = { blow: 'smash', guard: 'guard', roar: 'roar', look: 'look', writhe: 'writhe', ache: 'ache', gaze: 'gaze', feast: 'eat', tug: 'stoop' };
const TAIL = [2.2, 2.2];
// Las posturas de alguien pesado en dos patas. hand: dónde le quedan las manos si nadie se las lleva a otro lado; over: lo que este cuerpo hace distinto.
export function folkPoses(hand, over = {}) {
  const up = (o = {}) => ({ h: 1, f: 1, legs: 'rear', hand, dx: [-1.4, 4], head: [5, -1], snout: 0.1, tail: TAIL, ...o });
  const P = {
    stand: up(), walk: up({ h: 0.95, f: 0.95, dx: [-1.6, 5.4], head: [5.4, -0.6] }), run: up({ h: 0.86, f: 0.84, dx: [-3, 9], head: [6, -0.4], fast: true }), alert: up({ h: 1.02, f: 1.03, dx: [-1, 2.6], head: [4.6, -2.4], snout: -0.05 }), stalk: up({ h: 0.84, f: 0.8, dx: [-2.4, 7], head: [6, 0.4] }),
    guard: up({ h: 0.92, f: 0.9, dx: [-2, 6], head: [5.6, -0.6], fast: true }), smash: up({ h: 0.95, f: 0.93, dx: [-1.6, 5.4], head: [5.2, -0.8], fast: true }), stoop: up({ h: 0.62, f: 0.62, dx: [-5, 8], fx: [1, 0], head: [5.6, 1.4], snout: 0.5, fast: true }),
    roar: up({ h: 1.02, f: 1.04, dx: [0, -0.6], head: [3.4, -3], snout: -0.6, fast: true }), ache: up({ h: 0.76, f: 0.72, dx: [-2.6, 5.4], fx: [1, 0], head: [4, 1.4], snout: 0.55, fast: true }), look: up({ h: 0.98, f: 0.97, dx: [-1.4, 4.4], head: [5, 0], snout: 0.35 }), gaze: up({ h: 0.94, f: 0.9, dx: [-1.8, 6], head: [5.6, 0] }),
    writhe: up({ h: 0.7, f: 0.68, dx: [-2.4, 4.4], fx: [1.4, 0], head: [4, 1], snout: 0.5, fast: true }), eat: up({ h: 0.52, f: 0.56, dx: [-6, 6.4], fx: [3, 0], head: [5, 1.8], snout: 0.4 }), drink: up({ h: 0.46, f: 0.44, dx: [-7, 9], fx: [1, 0], head: [5.8, 4], snout: 0.9 }),
    lie: up({ h: 0.36, f: 0.56, dx: [-5, -1], fx: [9, 0], head: [4, 0], snout: 0.35 }), sleep: { h: 0.36, f: 0.33, legs: 'rear', dx: [-8, 8], fx: [-2, 0], head: [5, 3], snout: 0.3, hand: [hand[0], 6], tail: TAIL, sag: -1 },
    reel: up({ h: 0.94, f: 0.96, dx: [-1, -2], head: [2.4, -2], snout: -0.3, fast: true }), swim: { h: 0.5, f: 0.6, dx: [-5, 6], legs: 'paddle', head: [5, -3], snout: -0.05, tail: TAIL },
  };
  for (const k in over) P[k] = { ...(P[k] ?? P.stand), ...over[k] };
  P.flee ??= P.run; return Object.assign(P, { graze: P.stoop, root: P.stoop, browse: P.alert, reach: P.alert, dig: P.stoop, bite: P.smash, butt: P.smash, rear: P.roar, lick: P.stand, listen: P.alert, sniff: P.alert, held: { ...P.stand, legs: 'hang' }, sink: P.guard, cower: P.ache, low: P.stalk, tall: P.alert, rub: P.stand, crow: P.roar, proud: P.alert });
}

// Qué se lo ve haciendo (rig.js). own: lo de sus propias tareas; undefined si no es una de las suyas.
export function folkAct(j, moving, own) {
  const T = tickNow(), hit = j && (j.next != null && j.next - T < 12 || T - (j.hitAt ?? -99) < 10), a = own?.(j, moving, T); if (a !== undefined) return a;
  switch (j?.type) {
    case 'Morph': return j.act ?? 'idle';
    case 'Savage': case 'MutantSwim': return hit ? 'blow' : moving || !j.near ? undefined : 'guard';
    case 'Rampage': return j.close && !moving ? 'blow' : null;
    case 'Arena': { if (j.act) return j.act; if (moving) return null; const u = T - (j.hitAt ?? -99); return u > -12 && u < 10 ? 'blow' : u < 60 ? 'guard' : null; }   // el simulador de peleas (world/arena-kin.js)
  }
  return undefined;
}

// Con qué va a pegar esta vez: siempre lo mismo para el mismo golpe. Al que le llega a la rodilla, mucho a patadas; al más alto que él no lo patea.
const LOW = 15, HIGH = 46;
export function wayOf(S, n, foe, k) {
  const tall = (foe?.tall ?? 21) / k, W = Object.entries(S.ways).map(([w, v]) => [w, w === 'kick' ? v * (tall < LOW ? 2.4 : tall > HIGH ? 0 : 1) : w === 'grab' ? v * (tall > HIGH ? 0.3 : 1) : w === 'sweep' && tall < LOW ? 0 : v]);
  let r = dice(n) * W.reduce((a, q) => a + q[1], 0); for (const [w, v] of W) if ((r -= v) < 0) return w; return W[0][0];
}
// Las manos hasta (x, y) del dibujo, o hasta donde le dé el brazo.
const grip = (B, S, k, x, y, a) => { const [sx, sy] = B.spine[3]; let u = x - sx, v = y - sy; const m = Math.min(1, S.arm * k * 0.97 / (Math.hypot(u, v) || 1)); u *= m; v *= m; return a == null ? [sx + u, Math.min(-1, sy + v)] : [sx + u, Math.min(-1, sy + v), a]; };
export const from = (B, k, dx, dy, a) => { const [x, y] = B.spine[3], p = [x + dx * k, Math.min(-1, y + dy * k)]; return a == null ? p : [...p, a]; };
// Un golpe, del envión (u negativo) a que vuelve. foe: { d, half, tall }, en puntos del dibujo.
export function folkBlow(way, S, B0, k, u, foe, t) {
  const tall = (foe?.tall ?? 21), half = foe?.half ?? 5, d = foe?.d ?? 24 * k, X = Math.max(d - half, 7 * k), L = S.lean ?? 1, wind = u < -2.5 ? soft((u + 11) / 7) : 0, go = u < -2.5 ? 0 : u < 0 ? soft((u + 2.5) / 2.5) : u < 4 ? 1 : 1 - soft((u - 4) / 6), on = u >= 0 && u < 6, low = -Math.max(3 * k, tall * 0.55), sh = Math.sin(u * 2.2);
  if (way === 'smash') return { strike: 3, gape: go > 0.3 ? 0.95 : 0.5, pose: { dx: [-1.6, lerp(-1.4 * wind, 7.4 * L, go)], f: lerp(1 + 0.05 * wind, 0.84, go) }, reach: B => { const a = from(B, k, lerp(9, -5, wind), lerp(9, -S.up, wind)), b = grip(B, S, k, X + 2 * k, low), c = go ? [lerp(a[0] * 0.2 + (B.spine[3][0] + 13 * k) * 0.8, b[0], go), lerp(B.spine[3][1] - S.up * k * 0.8, b[1], go)] : a; return [null, null, S.two ? [c[0] + 1.6 * k, c[1] - 1.2 * k, go ? 0.9 : -1.6] : from(B, k, 9, go ? 10 : 2), [c[0], Math.min(-1, c[1]), go ? 0.9 : -1.6]]; } };   // de arriba para abajo
  if (way === 'sweep') return { strike: 3, gape: go > 0.3 ? 0.85 : 0.35, pose: { dx: [-1.6, lerp(-1 * wind, 7.6 * L, go)] }, reach: B => { const v = u < 0 ? go : Math.min(1.6, 1 + u * 0.12), a = from(B, k, lerp(8, -13, wind), lerp(12, 7, wind)), b = grip(B, S, k, X + 3 * k, -tall * 0.62); return [null, null, from(B, k, 8, 6), go ? [lerp(B.spine[3][0] - 12 * k, b[0], v), lerp(B.spine[3][1] + 8 * k, b[1] - (v > 1 ? (v - 1) * 9 * k : 0), v), v > 1 ? -0.4 : 0.1] : [...a, 2.4]]; } };   // de revés
  if (way === 'shove') return { strike: 3, gape: 0.35, pose: { dx: [lerp(-2.4 * wind, 3, go), lerp(-2.6 * wind, 9 * L, go)], f: lerp(1, 0.9, go) }, reach: B => { const a = (dy, dx) => from(B, k, lerp(11, 6, wind) + dx, dy), p = (y, dx) => { const g = grip(B, S, k, X + dx * k + (on ? 1.4 * k : 0), y); return g; }, m = (q, r) => [lerp(q[0], r[0], go), lerp(q[1], r[1], go), lerp(-0.9, -0.3, go)]; return [null, null, m(a(3, 1.4), p(-tall * 0.8, 1)), m(a(6, 0), p(-tall * 0.58, 0))]; } };   // las dos palmas y todo el peso atrás
  if (way === 'grab') return { strike: 3, gape: on ? 0.7 : 0.4, pose: { dx: [lerp(-1, 1, go) - (on ? Math.max(0, sh) * 1.4 : 0), lerp(0, 7 * L, go) - (on ? Math.max(0, sh) * 2 : 0)], f: 0.94, head: S.jaw && on ? [7, 0.6] : undefined }, reach: B => { const e = on ? sh * 1.4 * k : 0, lift = u > 1 ? Math.min(5, (u - 1) * 1.4) * k : 0, a = from(B, k, lerp(9, 11, wind), lerp(8, -4, wind)), b = from(B, k, lerp(8, 10, wind), lerp(14, 16, wind)), p = grip(B, S, k, X + half * 1.1, -tall * 0.88 - lift + e), q = grip(B, S, k, X + half * 0.7, -tall * 0.42 - lift + e), m = (c, r, h0, h1) => [lerp(c[0], r[0], go), lerp(c[1], r[1], go), lerp(h0, h1, go)]; return [null, null, m(a, p, -0.4, 1.3), m(b, q, 0.2, -0.9)]; } };   // una mano por arriba y otra por abajo: lo cierra, lo levanta y lo sacude
  if (way === 'kick') return { gape: 0.4, pose: { dx: [lerp(-1, -2.4, Math.max(wind, go)), lerp(1, -3, Math.max(wind, go))], f: 1 + 0.02 * go }, reach: B => { const [hx, hy] = [B.spine[0][0], B.spine[0][1]], len = S.hip * k * 1.04, y = -Math.max(2 * k, Math.min(tall * 0.55, S.hip * k * 0.72)), far = hx + Math.sqrt(Math.max(1, len * len - (y - hy) ** 2)), x = Math.min(far, X + 3 * k); return [null, go || wind > 0.2 ? [lerp(hx - 6 * k * wind, x, go), lerp(-S.hip * k * 0.34 * wind - 1, y, go)] : null, from(B, k, 11, 3), from(B, k, lerp(3, -9, go), 12)]; } };   // la planta del pie, de frente
  if (way === 'bite') return { gape: u < 0 ? 1 : on ? 0.12 + Math.max(0, sh) * 0.2 : 0.5, strike: 3, pose: { dx: [lerp(-1.6 * wind, 2, go), lerp(-1.4 * wind, 10 * L, go)], f: lerp(1.02, 0.86, go), head: [lerp(4, 8, go), lerp(-3, 2 + (on ? sh : 0), go)], snout: lerp(-0.35, 0.35, go) }, reach: B => [null, null, go > 0.3 ? grip(B, S, k, X + half, -tall * 0.7, 0.6) : from(B, k, 10, 2), go > 0.3 ? grip(B, S, k, X + half * 0.4, -tall * 0.4, -0.2) : from(B, k, 9, 8)] };   // lo sujeta y le clava los dientes
  return null;
}
// Lo que hacen todos. Devuelve undefined si no es de estos: eso lo pone cada cuerpo. blow: en qué momento del golpe va.
export function folkMotion(S, act, j, k, t, q, going, run, alpha, brain, foe) {
  const r = Math.sin(t * 1.5 + q * 6) * 0.5, s = Math.sin(t * 5 + q * 6), [hf, hn] = S.hang, now = tickNow() + alpha;
  if (going) { const w = S.swing * (run ? 1.8 : 1), sink = run ? S.trot ?? 0 : 0; return { reach: B => { const v = Math.sin(B.ph * Math.PI * 2); return [null, null, from(B, k, hf[0] + v * w, hf[1] - Math.abs(v) * 1.6 - sink), from(B, k, hn[0] - v * w, hn[1] - Math.abs(v) * 1.6 - sink)]; } }; }
  if (act === 'blow') {
    const u0 = now - (j?.hitAt ?? -99), wait = (j?.next ?? now + 1) - now, hit = u0 >= 0 && u0 < 10 && !(j?.next != null && wait < 11 && u0 > 9), u = hit ? u0 : Math.max(-11, Math.min(-0.01, -wait)), n = (j?.hits ?? 0) - (hit ? 1 : 0);
    return folkBlow(S.force ?? wayOf(S, n * 7.3 + q * 100 + (j?.foe ?? 0) % 97, foe, k), S, null, k, u, foe, t);
  }
  if (act === 'guard') return { gape: s > -0.3 ? 0.55 : 0.25, reach: B => [null, null, from(B, k, hf[0] + 6 + s * 0.6, hf[1] * 0.35), from(B, k, hn[0] + 9 - s * 0.7, hn[1] * 0.45)] };
  if (act === 'roar') return { gape: 0.85 + Math.sin(t * 9) * 0.1, reach: B => [null, null, from(B, k, 10, 8 + s), from(B, k, -9, 13 - s)] };
  if (act === 'look') return { gape: 0.15, reach: B => [null, null, from(B, k, 12, 6 + r), from(B, k, 13, 4 + r, -0.9)] };
  if (act === 'ache' || act === 'writhe') return { gape: s > 0 ? 0.85 : 0.2, reach: B => [null, null, [B.head[0] + 3 * k, B.head[1] - 2 * k + s], [B.head[0] - 3 * k, B.head[1] - 5 * k + s]] };
  if (act === 'gaze') return { gape: 0.1, reach: B => [null, null, from(B, k, hf[0], hf[1] + r), from(B, k, 13, 4 + r)] };
  if (act === 'feast') { const v = frac(t * 0.5 + q), m = soft(v < 0.35 ? v / 0.35 : v < 0.7 ? 1 : 1 - (v - 0.7) / 0.3); return { gape: m > 0.85 ? 0.3 + 0.4 * Math.max(0, Math.sin(t * 11)) : 0.1, reach: B => [null, null, from(B, k, 10, 10), [lerp(B.spine[3][0] + 11 * k, B.head[0] + 5 * k, m), lerp(-3 * k, B.head[1] + 5 * k, m)]] }; }
  if (act === 'tug') { const c = frac(t * 0.62 + q), e = c < 0.7 ? soft(c / 0.7) : 1 - soft((c - 0.7) / 0.3), v = Math.sin(t * 13) * 0.6 * e; return { gape: 0.3 + 0.4 * e, pose: { h: 0.66 - 0.06 * e, f: 0.62 + 0.16 * e, dx: [-4 - 4 * e, 8 - 7 * e + v], fx: [2 + 2 * e, 0] }, reach: B => [null, null, grip(B, S, k, 17 * k, -5 * k - 3 * k * e + v), grip(B, S, k, 15.5 * k, -3 * k - 3 * k * e + v)] }; }   // tira con las dos manos, clavado y echado para atrás
  if (act == null || ['idle', 'alert', 'stare', 'hes', 'air', 'sniff', 'track'].includes(act)) return { reach: B => [null, null, from(B, k, hf[0], hf[1] + r), from(B, k, hn[0], hn[1] + r)] };
  return undefined;
}
export const FOLK_RISES = new Set(['blow', 'roar', 'guard']);               // en el agua se levanta para esto (beasts.js)
