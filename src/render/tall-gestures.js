// Los gestos generales (gestures.js) en los cuerpos que no son de cuatro patas: el que anda parado (el Atomosaurio, el Lobizón, el Engendro, Pie Grande), el que se para para
// pegar (el Coloso), el que tiene una cola con la que se puede pegar (Sobek, el Atomosaurio) y el de muchas patas (Aracne). Como allá, nadie le dice a cada especie cómo se hace:
// sale de sus medidas (anatomyOf: upright, ape, lash, many), así que un mutante nuevo con su cuerpo en beasts.js ya los sabe hacer.
import { clamp, ease, mix } from './gestures.js?v=941';

export const isUpright = (P, A) => A.front === 'hand' && P.legs.length === 4 && P.shX - P.hipX < P.shH * 0.32;
export const hasLash = P => (P.tail?.n ?? 0) >= 8 && P.tail.w[0] >= P.r[0] * 1.4;
// Qué hace cada uno. size: el otro contra él. null: que elija como los demás.
export function pickTall(A, size, r) {
  if (A.many) return r < 0.3 ? 'bite' : r < 0.55 ? 'grab' : r < 0.78 ? 'kick' : 'shove';
  if (A.jaws) return !A.lash ? null : r < 0.4 ? 'bite' : r < 0.85 ? 'grab' : 'shove';   // el de hocico largo y cuatro patas agarra con la boca: no tiene manos
  if (A.ape) return size < 0.4 ? (r < 0.35 ? 'kick' : r < 0.7 ? 'grab' : 'bite') : null;
  if (!A.upright) return null;
  if (A.lash && r > 0.8) return 'tail';
  if (size < 0.45) return r < 0.34 ? 'kick' : r < 0.56 ? 'grab' : 'bite';                   // al que le llega a la rodilla lo pisa, lo levanta o lo muerde
  return r < 0.24 ? 'shove' : r < 0.46 ? 'kick' : r < 0.64 ? 'grab' : 'bite';
}
// S: { A, P, K, u, go, wind, on, edge, half, tall, size, L }. null: lo hace como los demás.
export function tallGesture(way, S) {
  if (way === 'clinch') return clinchOf(S);
  if (way === 'tail') return tailOf(S);
  if (way === 'grab' && (S.A.upright || S.A.ape) && S.A.arm > S.P.shH * 0.45) return grabOf(S);
  if (S.A.many) return manyOf(way, S);
  if ((way === 'grab' || way === 'shove') && S.A.upright && S.A.arm <= S.P.shH * 0.45 && S.tall > S.P.shH * 0.35) return stubOf(way, S);
  if (way === 'kick' && (S.A.upright || S.A.ape)) return stomp(S);
  if (way === 'shove' && S.A.upright) return shoveOf(S);
  if (way === 'shove' && S.A.jaws) return snoutOf(S);
  return null;
}
// La mano o el pie hasta (x, y), sin estirarse más de lo que da. at: de dónde sale.
const to = (at, x, y, len) => { let vx = x - at[0], vy = y - at[1]; const l = Math.hypot(vx, vy) || 1, m = Math.min(1, len / l); vx *= m; vy *= m; return [at[0] + vx, Math.min(-0.5, at[1] + vy), Math.atan2(vy, vx)]; };

// La patada de frente: junta la rodilla contra el pecho, se echa para atrás y estira la pierna. Si el otro le llega abajo de la rodilla, lo pisa: levanta el pie y lo baja encima.
function stomp({ A, P, K, u, go, wind, edge, half, tall, L }) {
  const n = P.legs.findIndex(J => !J.front && J.near), low = tall < A.hind * 0.85, ape = A.ape, back = ape ? 0 : -P.shH * 0.09, y = low ? -Math.max(0.6, tall * 0.35 * (1 - go)) : -clamp(tall * 0.5, 2, P.hipH * 0.95);
  const need = clamp((low ? edge + half * 0.7 : edge) - P.legs[n].x - A.hind * (low ? 0.35 : 0.8), -K, P.shH * 0.7), up = u < -2.5 ? wind : 1 - go, dx = need * (u < -2.5 ? wind * 0.4 : Math.max(0.4, go) * (u > 0 ? go : 1));
  const near = !ape && tall > P.shH * 0.4 && A.arm > P.shH * 0.45, arms = (J, B) => { if (ape) return [P.shX + A.arm * 0.5, -P.shH * 1.15]; if (!near) return null; const s = B.spine[3]; return to(s, edge + half * (J.near ? 0.5 : 0.9), -clamp(tall * (J.near ? 0.62 : 0.85), 2, P.shH), (J.a + J.b + J.c) * 0.97); };   // al que tiene cerca lo agarra con las manos mientras le pega con el pie; si no, las lleva adelante para no caerse
  return { ...L, gape: 0.5, strike: null, pose: { h: ape ? 1.1 : 1 + 0.02 * go, f: ape ? 1.5 : 0.98, legs: 'rear', hand: ape ? [A.arm * 0.4, A.arm * 0.3] : [A.arm * 0.45, A.arm * 0.35], dx: [dx, dx + (ape ? -P.shX * 0.9 : back)], fx: [dx * 0.8, 0], head: [A.headR * 0.55, -A.headR * 0.55], snout: 0.3, fast: true },
    reach: B => { const top = B.legs[n].top ?? [P.hipX, -P.hipH], lift = [top[0] + A.hind * 0.42, top[1] + A.hind * 0.42], end = low ? [edge + half * 0.7, y] : [edge + 1.2 * K, y]; const f = u < -2.5 ? to(top, mix(P.legs[n].x, lift[0], wind), mix(-0.6, lift[1], wind), A.hind * 0.98) : u < 0 || go > 0.05 ? to(top, mix(u < 0 ? lift[0] : P.legs[n].x, end[0], go), mix(u < 0 ? lift[1] : -0.6, end[1], go), A.hind * 0.98) : null; if (f && low) f[2] = 0; return P.legs.map((J, i) => (i === n && f && up + go > 0.1 ? f : J.front ? arms(J, B) : null)); } };
}
// El empujón del que anda parado: junta las manos al pecho y las estira, con todo el cuerpo atrás. Contra uno bajo dobla la cintura; no se pone en puntas de pie.
function shoveOf(S) {
  const { A, P, K, u, go, wind, on, edge, tall, size, L } = S; if (A.arm < P.shH * 0.45) return ramOf(S);
  const f = clamp(0.62 + size * 0.42, 0.68, 1), y = -clamp(tall * 0.66, 2, P.shH * 1.02), lean = clamp(edge - P.shX - A.arm * 0.72 + (on ? K : 0), -K, P.shH * 0.5), n = P.legs.findIndex(J => J.front && J.near);
  const k = u < -2.5 ? 0 : go, dx = mix(-P.shH * 0.07 * wind, lean, k);
  return { ...L, gape: 0.45, strike: n, pose: { h: mix(0.96, 0.92, k), f: mix(1 - 0.05 * wind, f, k), dx: [dx * 0.45, dx], fx: [dx * 0.4, 0], head: [A.headR * 0.8, -A.headR * mix(0.5, 0.2, k)], snout: mix(0, (1 - f) * 0.9, k), fast: true },
    reach: B => P.legs.map((J, i) => { if (!J.front) return null; const s = B.spine[3], len = (J.a + J.b + J.c) * 0.96, near = J.near ? 1 : 0; return to(s, mix(s[0] + A.girth * 0.9, edge + K * 0.6, k), mix(s[1] + A.girth * (0.3 + near * 0.35), y * (near ? 0.8 : 1.04), k), len); }) };
}
// Una mano lo tiene (la de atrás, apenas por debajo del cuello) y la otra pega: se arma al costado y sale a la cara o a las costillas. El que anda en cuatro patas se para para poder usarlas.
function clinchOf({ A, P, K, u, go, wind, edge, tall, size, L, t = 0, n = 0 }) {
  const up4 = !A.upright, f = up4 ? clamp(0.95 + size * 0.5, 1.15, 1.65) : clamp(0.7 + size * 0.36, 0.74, 1), up = up4 ? Math.max(0, f - 1.05) : 0, tug = Math.sin(t * 7) * 0.5 * K, near = P.legs.findIndex(J => J.front && J.near);
  const lean = clamp(edge - P.shX - A.arm * 0.7, -(up4 ? A.long * 0.5 : K), up4 ? A.long * 0.6 : P.shH * 0.5) + (go * 1.4 - wind) * K, face = -clamp(tall * (n % 3 === 1 ? 0.55 : 0.88), 1.5, P.shH * f * 1.5);
  return { ...L, gape: 0.5 + 0.3 * go, strike: near, pose: { h: 0.96, f, legs: up4 ? 'rear' : undefined, dx: [up * 2 * K + lean * 0.45, lean], fx: [up * 5 * K + (up4 ? 0 : lean * 0.4), 0], head: [(up4 ? 1.6 : 0) * K + (up4 ? 0 : A.headR * 0.8), up4 ? -1.8 * K : -A.headR * 0.4], snout: up4 ? 0.05 : (1 - f) * 0.9, fast: true },
    reach: B => P.legs.map(J => { if (!J.front) return null; const s = B.spine[3], len = (J.a + J.b + J.c) * 0.97; if (!J.near) return to(s, edge + 1.4 * K - tug, -clamp(tall * 0.72, 1.5, P.shH * f * 1.35), len); const c = [s[0] - A.arm * (0.1 + 0.35 * wind), s[1] + A.arm * (0.35 - 0.3 * wind)]; return to(s, mix(c[0], edge + 1.2 * K, go), mix(c[1], face, go), len); }) };
}
// Agarra con las dos manos, a la vista: una lo toma de este lado y la otra lo rodea por atrás; lo aprieta y lo sacude. La cabeza queda arriba, lejos del otro. Al bajito se agacha a buscarlo.
function grabOf({ A, P, K, u, go, wind, on, edge, half, tall, size, L }) {
  const up4 = !A.upright, f = up4 ? clamp(0.95 + size * 0.5, 1.1, 1.65) : clamp(0.66 + size * 0.4, 0.7, 1), up = up4 ? Math.max(0, f - 1.05) : 0, tug = on ? Math.sin(u * 1.5) * K : 0, k = u < -2.5 ? 0 : go, wide = Math.min(half * 1.1, A.arm * 0.55), slim = half * 2 < A.arm * 0.7;   // slim: el brazo de atrás le da la vuelta y los dedos asoman del otro lado; al ancho le pasa por encima del lomo
  const lean = clamp(edge + wide * 0.5 - P.shX - A.arm * 0.72, -K, up4 ? A.long * 0.6 : P.shH * 0.5), dx = mix(-P.shH * 0.06 * wind, lean - Math.max(0, tug) * 1.2, k);
  return { ...L, gape: 0.35 + 0.25 * k, strike: P.legs.findIndex(J => J.front && J.near), pose: { h: mix(1, 0.94, k), f: mix(1, f, u < -2.5 ? wind * 0.4 : Math.max(0.4, k)), legs: up4 ? 'rear' : undefined, dx: [up * 2 * K + dx * 0.45, dx], fx: [up * 5 * K + (up4 ? 0 : dx * 0.4), 0], head: [(up4 ? 1.2 : 0) * K + A.headR * 0.4, up4 ? -2.2 * K : -A.headR * 0.75], snout: up4 ? 0.1 : (1 - f) * 0.8, fast: true },
    reach: B => P.legs.map(J => { if (!J.front) return null; const s = B.spine[3], len = (J.a + J.b + J.c) * 0.97, open = [s[0] + A.arm * (J.near ? 0.55 : 0.7), s[1] - A.arm * (J.near ? 0.05 : 0.35)], hold = J.near ? [edge + wide * 0.7 - tug, -clamp(tall * 0.45, 1.5, P.shH * f)] : slim ? [edge + half * 2 + 1.6 * K - tug, -clamp(tall * 0.86, 1.5, P.shH * f * 1.25)] : [edge + wide * 1.5 - tug, -clamp(tall + 0.8 * K, 1.5, P.shH * f * 1.25)]; return to(s, mix(open[0], hold[0], k), mix(open[1], hold[1], k), len); }) };
}
// El de brazos cortos (el Atomosaurio) contra uno que le llega al pecho: se agacha hasta que las manos lo alcanzan, con la cabeza levantada para que se vean. Agarrando lo aprieta y tironea; empujando estira los brazos y hace fuerza con las piernas.
function stubOf(way, { A, P, K, u, go, wind, on, edge, tall, L }) {
  const grab = way === 'grab', k = u < -2.5 ? 0 : go, y = -clamp(tall * 0.72, 2, P.shH), f = clamp((-y + A.arm * 0.35) / P.shH, 0.42, 1), pull = on ? Math.sin(u * (grab ? 1.5 : 1.1)) * K : 0;
  const lean = clamp(edge - P.shX - A.arm * (grab ? 0.45 : 0.7) + (grab ? -Math.max(0, pull) : pull * 0.6), -K, P.shH * 0.85), dx = mix(-P.shH * 0.08 * wind, lean, k);
  return { ...L, gape: grab ? 0.5 : 0.25, strike: P.legs.findIndex(J => J.front && J.near), pose: { h: mix(1, 0.86, k), f: mix(1 + 0.03 * wind, f, k), dx: [dx * 0.55, dx], fx: [dx * 0.5, 0], head: [mix(2 * K, 2.2 * K, k), mix(-2 * K, -P.neckR - 3.4 * K, k)], snout: mix(0, 0.18, k), hand: [A.arm * 0.5, A.arm * 0.4], fast: true },
    reach: B => (k < 0.1 ? null : P.legs.map(J => { if (!J.front) return null; const s = B.spine[3], len = (J.a + J.b + J.c) * 0.99; return to(s, mix(s[0] + A.arm * 0.5, edge + (grab ? (J.near ? 2.5 : 4) : 1) * K, k), mix(s[1] + A.arm * 0.4, y * (J.near ? 0.8 : 1.12), k), len); })) };
}
// El de brazos cortitos (el Atomosaurio) no llega con las manos: baja la cabeza y empuja con la frente y el cuello, haciendo fuerza con las piernas.
function ramOf({ A, P, K, u, go, wind, on, edge, tall, L }) {
  const y = -clamp(tall * 0.6, P.headR + 0.5, P.shH), f = clamp((-y + P.headR * 1.6) / P.shH, 0.44, 0.92), hx = 3 * K + P.neckR * 0.8, dx = clamp(edge - A.nx - hx - A.headR * 0.7, -K, P.shH * 0.75) * go, hy = clamp(y - (-P.shH * f + A.ny), -3 * K, P.neckR + 5 * K), heave = on ? Math.sin(u * 1.2) * K : 0;
  return { ...L, gape: 0.1, pose: { h: mix(1 - 0.08 * wind, 0.86, go), f: mix(1 - 0.1 * wind, f, go), dx: [mix(-P.shH * 0.05 * wind, dx * 0.5, go), mix(-P.shH * 0.1 * wind, dx, go) + heave], fx: [dx * 0.45, 0], head: [mix(2 * K, hx, go), mix(-K, hy, go)], snout: mix(0.5 * wind, 0.95, go), hand: [A.arm * 0.5, A.arm * 0.4], fast: true } };
}
// El de hocico largo empuja con el costado de la cabeza: la baja, clava las patas y hace fuerza para adelante y arriba.
function snoutOf({ A, P, K, u, go, wind, on, edge, tall, L }) {
  const y = clamp(-tall * 0.4, -A.shH * 1.4, -P.headR), dx = clamp(edge - A.nx - A.tip * 0.75, -A.long * 0.3, A.long * 0.6) * go, heave = on ? Math.sin(u * 1.1) * 0.8 : 0;
  return { ...L, gape: 0, pose: { h: 1 - 0.1 * wind + 0.06 * go, f: 1 - 0.12 * wind + 0.1 * go, dx: [mix(-1.6 * K * wind, dx, go), mix(-2.4 * K * wind, dx, go)], head: [mix(2 * K, 4 * K, go), clamp(y + A.shH, -2.5 * K, 2.5 * K) - heave * K], snout: mix(0.25 * wind, -0.12 - heave * 0.1, go), fast: true } };
}
// El coletazo: se da vuelta, enrosca la cola para un lado y la larga de golpe.
function tailOf({ A, P, K, u, go, wind, edge, L }) {
  const turn = u > -6.5 && u < 5, len = P.tail.n * P.tail.len, dx = clamp(-edge - P.hipX + len * 0.62, -4 * K, 5 * K) * (turn ? 1 : 0), low = A.upright;
  return { ...L, turn, gape: 0.6, lash: u < -2.5 ? 1.1 * wind : u < 4 ? -0.8 * go : 0, pose: { h: mix(1, 0.94, go), f: low ? mix(1, 0.8, turn ? 1 : 0) : 0.96, dx: [dx * 0.6, dx * 0.6 + (low && turn ? P.shH * 0.2 : 0)], head: [A.headR, -A.headR * 0.4], snout: 0, fast: true } };
}
// El de muchas patas: las de adelante hacen de manos. Muerde teniéndolo contra el suelo, empuja con las cuatro, lo abraza y tironea, o le clava una pata.
function manyOf(way, { A, P, K, u, go, wind, on, edge, half, tall, size, L }) {
  const F = P.legs.map((J, i) => i).filter(i => P.legs[i].front), q = P.shH, up = [[1.3, -2.9], [1.9, -2.5], [2.2, -1.7], [2.5, -1.2]], hi = Math.min(-2, -tall), tug = on && way === 'grab' ? Math.max(0, Math.sin(u * 1.5)) : 0;
  const END = { bite: [[0.9, 0.15], [1.4, 0.1], [0.5, 0.7], [0.9, 0.62]], shove: [[0, 0.95], [0, 0.72], [0, 0.55], [0, 0.4]], grab: [[1.5, 1.02], [1.3, 0.9], [1.7, 0.35], [1.4, 0.2]], kick: [[0.5, 0.75], [0, 0], [0, 0], [0, 0]] }[way], jab = way === 'kick' ? F[F.length - 1] : -1;   // [cuánto se mete en el otro (0 a 2, su largo), a qué altura de él]
  const f = u < -2.5 ? 1 + 0.35 * wind : mix(1.35, way === 'bite' ? clamp(0.55 + size * 0.45, 0.72, 1.3) : way === 'kick' ? 1.1 : 1.05, go), dx = clamp(edge - P.shX - q * (way === 'bite' ? 0.6 : 1.1), -q * 0.3, q * 0.7) * go - tug * K * 1.4;
  return { ...L, gape: way === 'bite' ? (u < 0 ? 1 : 0.2) : way === 'grab' ? 0.8 : 0.5, pose: { h: mix(1 - 0.18 * wind, 1.02, go), f, dx: [mix(-q * 0.1 * wind, dx, go) - tug * K, mix(-q * 0.16 * wind, dx, go)], head: [2.6 * K, (way === 'bite' ? 1.2 : -0.4) * K], snout: way === 'bite' ? 0.3 * go : -0.3, fast: true },
    reach: () => P.legs.map((J, i) => {
      const n = F.indexOf(i); if (n < 0 || way === 'kick' && i !== jab) return null; const m = way === 'kick' ? 0 : F.length - 1 - n, U = up[way === 'kick' ? 0 : m % up.length], E = END[m % END.length], a = [P.shX + U[0] * q, U[1] * q], b = [edge + E[0] * half + K, Math.min(-0.5, hi * E[1])];
      return u < -2.5 ? [mix(J.x, a[0], wind), mix(-0.5, a[1], wind)] : u < 0 ? [mix(a[0], b[0], go), mix(a[1], b[1], go)] : [mix(J.x, b[0] - tug * K * 1.6, go), mix(-0.5, b[1], go)];
    }) };
}
