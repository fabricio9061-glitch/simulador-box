// Lo que saca del agua el que pesca (la nutria, ai/otters.js; el oso, ai/small-fare.js), pintado con su cuerpo y no apoyado encima.
// · Mientras sube a la orilla lo lleva atravesado en la boca, con la cabeza en alto y las dos puntas colgando, que se hamacan con el paso.
// · Para comerlo la nutria se sienta, lo agarra con las manos y empieza por la cabeza: muerde, tironea para arriba y mastica con el
//   hocico levantado. El pez se va acortando desde la cabeza, y en la punta comida se ve la carne.
// Medidas en puntos del cuerpo (body.js). fare: { how: 'carry' | 'eat', k, sp, L (largo en casillas), left (1 a 0, lo que falta) }.
import { FISHES } from './fish.js?v=895';
import { flesh, limb } from './flesh.js?v=895';
import { px, line, R } from './rig-kit.js?v=895';
import { tickNow } from '../ai/mind.js';

const RAW = '#c8585a', BONE = '#f0e6d8';
const OTHER = {                                                           // lo que pesca y no es un pez
  frog: { back: '#4f7a34', base: '#76a048', belly: '#dfe0a8', fin: '#5f8a3c', legs: 1 },
  crab: { back: '#8c3a26', base: '#c8583a', belly: '#e8a880', fin: '#a8442c', legs: 2 },
  axolotl: { back: '#c88a98', base: '#eab4bc', belly: '#f6d8d8', fin: '#d86a84', legs: 1 },
};
export function fareOf(brain) {
  const j = brain?.job, h = brain?.hold;
  if (j?.type === 'Hold' && h?.fare) return { how: 'eat', ...h.fare, left: Math.max(0.1, Math.min(1, (h.until - tickNow()) / 70)) * (h.fare.left ?? 1) };   // la cría, con lo que le dieron
  const m = j?.meal; if (!m || brain.sw || j.type !== 'Fish' && j.type !== 'PawFish') return null;
  const paw = j.type === 'PawFish', eat = paw ? j.phase === 'eat' : j.phase === 'bank' && !j.call;
  return { how: eat ? 'eat' : 'carry', k: paw ? 'pfish' : m.k, sp: m.sp, L: m.L, left: !eat ? paw ? 1 : m.left ?? 1 : Math.max(0.15, paw ? 1 - j.t / 70 : m.left ?? 1) };
}
export const fareKey = (f, B) => `c${f.how}${f.k}${f.sp}${Math.round(f.L * 8)},${Math.round(f.left * 14)},${B.biting ? 1 : 0}`;

// Qué hace el cuerpo de la nutria. k: su tamaño; t: segundos; q: su ritmo propio.
const hands = (P, k) => B => P.legs.map((J, i) => (J.front ? [B.spine[3][0] + (J.near ? 4.6 : 5.4) * k, B.spine[3][1] + (J.near ? 2.6 : 1.8) * k] : null));
export function fareMotion(f, P, k, t, q) {
  if (f.how === 'carry') return { bite: true, gape: 0.35, pose: { f: 1.12, head: [2.8 * k, -4.4 * k], snout: -0.05 } };   // la cabeza en alto, para no pisarlo
  const c = (t * 0.42 + q * 3) % 1, base = { h: 0.7, f: 1.5, dx: [0.6 * k, -1.6 * k], legs: null, sag: 0.2, ground: false, fast: false }, reach = hands(P, k);
  if (c < 0.32) { const u = Math.sin(t * 9); return { bite: true, reach, gape: u > 0 ? 0.5 : 0.15, pose: { ...base, head: [3.6 * k, (0.6 + u * 0.5) * k], snout: 0.6 } }; }   // muerde
  if (c < 0.58) { const e = Math.sin((c - 0.32) / 0.26 * Math.PI), u = Math.sin(t * 15) * 0.7; return { bite: true, reach, gape: 0.15, pose: { ...base, fast: true, f: 1.5 + 0.15 * e, dx: [0.6 * k, (-1.6 - 1.6 * e) * k], head: [(3.6 - 1.2 * e + u) * k, (0.6 - 4.2 * e) * k], snout: 0.6 - 0.5 * e } }; }   // tironea
  return { bite: false, reach, gape: Math.sin(t * 13) > 0 ? 0.45 : 0.05, pose: { ...base, f: 1.6, head: [2 * k, -3.4 * k], snout: -0.3 } };   // mastica con el hocico para arriba
}

// Lo pinta entre el cuerpo y la cabeza: el hocico queda por delante del pez. tip: largo del hocico.
export function paintFare(B, P, f, tip) {
  const C = OTHER[f.k] ?? FISHES[f.sp] ?? FISHES[0], other = !!C.legs, k = P.k ** 2;
  const full = other ? 4.5 : Math.min(Math.max(5.5, Math.min(12, 5 + f.L * 5.5)), (P.shX - P.hipX) * 1.6), len = Math.max(2, full * f.left), r = (other ? 1.7 : 0.9 + full * 0.1) * (C.tall ? 1 + (C.tall - 1) * 0.5 : 1);
  const ca = Math.cos(B.ha), sa = Math.sin(B.ha), mx = B.head[0] + ca * tip * 0.72 - sa * 0.9, my = B.head[1] + sa * tip * 0.72 + ca * 0.9;
  const S = [], n = 7, cut = f.left < 0.93; let at;                        // u: 0 la cabeza (o donde va comiendo), 1 la cola
  const paw = B.legs.find((L, i) => P.legs[i].front && P.legs[i].near), held = f.how === 'eat' && paw && !P.legs[0].pillar && P.shH < 6;   // la nutria lo tiene en las manos; el oso lo aprieta contra el suelo
  if (f.how === 'carry') { const sw = Math.sin(B.ph * Math.PI * 2) * 0.6; at = u => { const v = u - 0.3; return [mx + v * len * 0.9, my + Math.abs(v) ** 1.7 * len * (v > 0 ? 0.85 : 0.4) + sw * Math.max(0, v)]; }; }
  else {
    const want = held && !B.biting ? [paw.fx - 0.4, paw.fy - 1.6] : [mx - 0.6, Math.min(my, -r - 0.3)];
    B.fareAt ??= want; B.fareAt = B.fareAt.map((v, i) => v + (want[i] - v) * 0.5); const [x0, y0] = B.fareAt, dy = Math.min(Math.max(0, -r - 0.3 - y0), len * 0.6), dx = Math.sqrt(len * len - dy * dy);
    at = u => [x0 + u * dx, y0 + dy * (1 - (1 - u) ** 1.5)];               // la cabeza en la boca, la cola apoyada adelante
  }
  const rad = u => r * (cut ? 0.95 - u * 0.6 : Math.max(0.35, Math.sin(Math.PI * Math.min(1, 0.22 + u * 0.72))));
  const [tx, ty] = at(1), [ux, uy] = at(0.82), a = Math.atan2(ty - uy, tx - ux);
  if (!other) for (const s of [-0.55, 0, 0.55]) limb(tx - Math.cos(a) * 0.6, ty - Math.sin(a) * 0.6, tx + Math.cos(a + s) * r * 1.7, ty + Math.sin(a + s) * r * 1.7, 1.4, 1, C.fin, 0, false);   // la cola en abanico
  else for (const u of C.legs > 1 ? [0.1, 0.4, 0.7, 1] : [0.35, 0.95]) for (const s of [-1, 1]) { const [x, y] = at(u); if (f.left > u * 0.8) line(x, y, x + s * 1.2, y + r + 0.8, C.fin, 1); }
  for (let i = 0; i <= n; i++) { const [x, y] = at(i / n); S.push([x, y, rad(i / n)]); }
  flesh(S, { base: C.base, back: C.back, belly: C.belly, backAt: -0.35, bellyAt: 0.3 }, { bias: 0.08, seam: true });
  const [hx, hy] = at(0);
  if (cut && f.how === 'eat') { R(Math.round(hx - 0.5), Math.round(hy - rad(0)), 1, Math.max(2, Math.round(rad(0) * 2)), RAW); px(Math.round(hx - 0.5), Math.round(hy), BONE); }   // por donde la viene comiendo
  else if (!cut) { const [ex, ey] = at(0.16); px(Math.round(ex - 0.5), Math.round(ey - r * 0.4), '#efeadc'); }
  if (f.how !== 'eat') return;
  if (held) { const u = Math.min(0.6, 2.2 / len), [x, y] = at(u); R(Math.round(x - 1), Math.round(y - r * 0.2), 2, 2, P.col.paw ?? P.col.back); }   // la mano, encima del pez
  if (!B.biting) { px(Math.round(mx), Math.round(my), RAW); }              // el bocado que mastica
}
// De lejos no hay cuerpo articulado: el pez, chico, en la punta del hocico. x, y: la boca; s: lo que mide un punto.
export function farFare(ctx, f, x, y, face, s) {
  const C = OTHER[f.k] ?? FISHES[f.sp] ?? FISHES[0], n = Math.max(1, Math.round((C.legs ? 2 : Math.min(4, 2 + f.L * 1.6)) * f.left)), q = Math.max(1, Math.ceil(s)), X = Math.round(x), Y = Math.round(f.how === 'eat' ? y + s : y);
  for (let i = 0; i < n; i++) { ctx.fillStyle = C.back; ctx.fillRect(Math.round(X + face * i * s), Y, q, q); ctx.fillStyle = C.base; ctx.fillRect(Math.round(X + face * i * s), Math.round(Y + s), q, q); }
  if (!C.legs) { ctx.fillStyle = C.fin; ctx.fillRect(Math.round(X + face * n * s), Math.round(Y + s * 0.5), q, q); }
}
