// Los mismos gestos de gestures.js (morder, empujar, agarrar) para los que nadan y se ven desde arriba (from-above.js). No tienen patas ni cuello: tienen una
// columna. Se arquean, tiran la cabeza hacia el otro, sacuden, tironean, o le dan con la cola. También acá sale de sus medidas (SWIMMERS), no de la especie:
//   L: largo sin la cola · teeth: tiene dientes · fluke: la cola va acostada y pega fuerte · flex y whip: cuánto dobla de adelante y de atrás · roll: agarra y gira · ram: qué tanto embiste
// De verdad: el tiburón levanta el hocico, saca la mandíbula y sacude la cabeza de lado a lado; la orca embiste y da coletazos; la ballena franca no tiene
// dientes y se defiende con la cola; el cocodrilo no mastica: prende y gira sobre sí mismo hasta arrancar; la foca muerde con el cuello, que dobla muchísimo.
import { clamp, mix, ease, PRE } from './gestures.js?v=917';
import { swimBlowOf } from '../world/swim-blows.js';
import { feltOf } from '../world/felt.js';
import { halfX } from '../world/frenzy.js';

export const SWIMMERS = {
  shark: { L: 45, teeth: 1, flex: 0.95, whip: 0.8, ram: 0.12 }, orca: { L: 60, teeth: 1, fluke: 1, flex: 0.7, whip: 1, ram: 0.35 }, whale: { L: 96, fluke: 1, flex: 0.5, whip: 0.95, ram: 1 },
  seal: { L: 40, teeth: 1, flex: 1.35, whip: 0.8, ram: 0.2 }, leopard: { L: 56, teeth: 1, flex: 1.25, whip: 0.8, ram: 0.1 }, caiman: { L: 78, teeth: 1, flex: 0.85, whip: 0.9, roll: 1, ram: 0 },
};
export const LASTS = { bite: 6, shove: 7, grab: 9, tail: 8, hurt: 9 };
const TAU = Math.PI * 2, turn = d => d - Math.round(d / TAU) * TAU, hash = n => (Math.imul(Math.floor(n) ^ 0x5bd1, 2654435761) >>> 0) / 4294967296;

// rel: para qué lado le queda el otro (0 adelante, π atrás) · big: cuánto mide el otro contra él
export function swimWay(A, rel, big, n) {
  const r = hash(n), back = Math.abs(rel) > 1.25;
  if (!A.teeth) return back ? 'tail' : 'shove';
  if (A.fluke && back) return 'tail';
  if (r < A.ram && big > 0.35) return 'shove';
  return A.roll ? (big > 0.18 && r < 0.75 ? 'grab' : 'bite') : r < 0.68 ? 'bite' : 'grab';
}
// Qué está haciendo ahora. En casillas, desde el medio de su cuerpo. u: el reloj del golpe (0 llega). zu: el del zombie. null: nada.
export const swimAct = (w, c, now, zu = null) => ownAct(w, c, now, zu) ?? hurtAct(w, c, now);
// No está pegando y le acaban de pegar: se dobla en ce para el otro lado y sale de un coletazo, como hacen los peces cuando algo los toca.
function hurtAct(w, c, now) {
  const f = SWIMMERS[c.k] && w ? feltOf(c, now) : null; if (!f || f.u >= LASTS.hurt) return null; const o = f.by != null ? w.get(f.by, 'Critter') ?? (w.has(f.by, 'Position') ? f.by : null) : null, half = o ? Math.min(1.2, halfX(w, o)) : 0.4, big = half / Math.max(0.1, halfX(w, c));
  return big < 0.12 ? null : { way: 'hurt', u: f.u, x: f.x - (c.rx ?? c.x), y: f.y - (c.ry ?? c.y), half, n: f.at, big };
}
function ownAct(w, c, now, zu) {
  const A = SWIMMERS[c.k]; if (!A || !w) return null; let who, q, u, way = null, at;
  if (zu != null) { who = c.mad.foe ?? c.mad.last; u = zu; way = 'bite'; at = 0; if (u >= LASTS.bite) return null; }
  else {
    const b = swimBlowOf(c); if (b) { who = b.who; q = b.q; way = b.way; at = b.at; u = now - b.at; if (!(u >= -1.5 && u < 10)) { if (now - b.aim > 2.5 || now < b.from - 2) u = null; else u = Math.min(-2.6, -PRE + (now - b.from)); } }
    if (u == null) { const F = c.wrath || c.spo ? c.spo?.who ?? c.ire?.foe : null; if (F == null) return null; who = F; q = null; way = null; at = c.hitAt ?? 0; u = now - at; const v = now - (c.wrath?.next ?? c.spo?.next ?? 1e12); if (!(u >= 0 && u < 9)) { if (v > -PRE && v < 3) u = Math.min(0, v); else return null; } }
  }
  const o = typeof who === 'number' ? w.get(who, 'Critter') ?? w.get(who, 'Position') : who; if (o && !o.gone && o.x != null) q = { x: o.rx ?? o.x, y: o.ry ?? o.y }; if (!q) return null;
  const x = q.x - (c.rx ?? c.x), y = q.y - (c.ry ?? c.y), half = Math.min(1.2, who != null && (typeof who !== 'number' || w.has(who, 'Position')) ? halfX(w, who) : 0.2);
  return { way, u, x, y, half, n: at + (c.ph ?? 0) * 997, big: half / Math.max(0.1, halfX(w, c)) };
}
let ACT = null; export const setAct = a => { ACT = a; }, act = () => ACT;

// Dobla la columna P (de la cabeza a la cola, con el medio en 0,0). U: puntos por casilla. → { g: cuánto abre la boca, roll: cuánto giró sobre sí mismo, dx, dy: cuánto se corre entero }
export function swimPose(s, P, kind, U) {
  const a = ACT, A = SWIMMERS[kind], no = { g: 0, roll: 0, dx: 0, dy: 0, on: false }; if (!a || !A) { s.way = null; return no; }
  const n = P.length, m = Math.round((n - 1) * 0.42), h = Math.atan2(P[m - 1][1] - P[m + 1][1], P[m - 1][0] - P[m + 1][0]), tx = a.x * U, ty = a.y * U, to = Math.atan2(ty, tx), rel = turn(to - h), u = a.u;
  if (!s.way || (a.way && s.way !== a.way) || (u < 0 && s.wayU >= 0)) { s.way = a.way ?? swimWay(A, rel, a.big, a.n); s.side = rel < 0 ? -1 : 1; s.behind = turn(to - h - Math.PI) < 0 ? -1 : 1; } s.wayU = u;
  const way = s.way, end = LASTS[way], held = end * 0.62; if (u >= end) return no;
  const wind = u < -2.5 ? ease((u + PRE) / 4) : u < 0 ? 1 - ease((u + 2.5) / 2.5) : 0, go = u < -2.5 ? 0 : u < 0 ? ease((u + 2.5) / 2.5) : u < held ? 1 : 1 - ease((u - held) / (end - held)), on = u >= 0 && u < held;
  const aim = clamp(rel, -A.flex, A.flex), hold = a.half * U; let front, tail, push, g = 0, roll = 0, spin = 0;
  if (way === 'hurt') {
    const r = (u < 1.5 ? ease((u + 0.5) / 2) : 1 - ease((u - 1.5) / (end - 1.5))) * clamp(0.45 + a.big * 0.5, 0.4, 1), sd = rel < 0 ? -1 : 1, flick = u > 2 ? Math.sin((u - 2) * 1.1) * 0.7 : 0;
    front = -sd * A.flex * 0.75 * r; tail = sd * A.whip * (0.8 - 1.6 * flick) * r; push = 0; spin = -sd * 0.2 * r; g = A.teeth ? 0.5 * r : 0; a.off = 0.06 * A.L * r;
  } else if (way === 'tail') {                                                   // junta la cola para el otro lado, gira y se la descarga encima
    let back = turn(to - h - Math.PI); if (Math.abs(back) > 2 && back * s.behind < 0) back += TAU * s.behind;   // (gira siempre para el mismo lado)
    const sd = back < 0 ? -1 : 1, want = clamp(back, -A.whip, A.whip), hit = Math.abs(want) < 0.45 ? sd * 0.45 : want;
    spin = clamp(back - want * 0.6, -1.7, 1.7) * go; tail = -sd * A.whip * 0.8 * wind + (hit + sd * 0.25 * Math.max(0, Math.sin(Math.max(0, u) * 1.1))) * go; front = -sd * A.flex * (0.35 * wind - 0.45 * go) * -1; push = 0;
  } else {
    const shake = on && way !== 'shove' ? Math.sin(u * 2.7) : 0, tug = on && way === 'grab' ? Math.max(0, Math.sin(u * 1.5)) : 0;
    front = aim * (0.55 * wind + go) + shake * 0.3 * A.flex; tail = (s.side * 0.55 * wind - s.side * 0.2 * go) * A.whip - shake * 0.32 * A.whip;   // se arma como una ese y se estira de golpe; al sacudir, la cola hace fuerza para el otro lado
    spin = clamp(rel * 0.5, -0.8, 0.8) * go;                               // al que tiene al costado, además, se le da vuelta con todo el cuerpo
    push = -0.07 * A.L * wind - tug * 0.07 * A.L + (way === 'shove' && on ? Math.sin(Math.min(1, u / 2) * Math.PI) * 0.05 * A.L : 0);
    if (way !== 'shove') g = u < -2.5 ? 0.35 + 0.5 * wind : u < 0 ? 1 : on ? 0.25 : 0.5 * go;
    if (way === 'grab' && A.roll && on) { roll = TAU * ease(u / held); g = 0; front *= 0.6; }                                        // el giro de la muerte
  }
  if (spin || front || tail) {
    const Q = P.map(p => [p[0], p[1]]), seg = (i, j, r) => { const dx = Q[j][0] - Q[i][0], dy = Q[j][1] - Q[i][1], c = Math.cos(r), d = Math.sin(r); return [dx * c - dy * d, dx * d + dy * c]; }, c0 = Math.cos(spin), d0 = Math.sin(spin); P[m] = [Q[m][0] * c0 - Q[m][1] * d0, Q[m][0] * d0 + Q[m][1] * c0];
    for (let i = m; i > 0; i--) { const v = seg(i, i - 1, spin + front * ((m - i + 1) / m) ** 0.8); P[i - 1] = [P[i][0] + v[0], P[i][1] + v[1]]; }
    for (let i = m; i < n - 1; i++) { const v = seg(i, i + 1, spin + tail * ((i - m + 1) / (n - 1 - m)) ** 0.8); P[i + 1] = [P[i][0] + v[0], P[i][1] + v[1]]; }
  }
  // Lo que le falta para tocarlo lo pone corriéndose entero, hasta donde da el envión; si ya lo pasó, no se le mete adentro.
  const T = way === 'tail' ? P[n - 1] : P[0], gx = tx - T[0], gy = ty - T[1], far = Math.hypot(gx, gy) || 1, want = far - hold - (way === 'tail' ? 0.14 * A.L : way === 'shove' ? 0 : -1.5), k = way === 'hurt' ? -a.off : go > 0 ? clamp(want, -0.12 * A.L, 0.22 * A.L) * go : 0, e = h + aim * 0.6;
  return { g: A.teeth ? Math.round(g * 5) / 5 : 0, roll: Math.round(roll * 5) / 5 % 6.2, dx: gx / far * k + Math.cos(e) * push, dy: gy / far * k + Math.sin(e) * push, on: true };
}
