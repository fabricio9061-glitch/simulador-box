// Jerarquía que sale de la cabeza de cada animal, no de una tabla: cada uno se acuerda, uno por uno, de cómo le fue con
// cada compañero de su grupo (le ganó, le perdió, se lo cedió). Con eso decide, cada vez que se cruzan por algo
// (el mismo pasto, la misma fruta, el mismo lugar para dormir), si se lo deja o se lo pelea. Así se forma el orden, como
// en los animales de verdad:
// · Al principio hay peleas (cabezazos, empujones, picotazos); después casi no: el que perdió se acuerda y se aparta solo
//   (en los grupos estables casi todo es «ceder el lugar», no pelear). Es el orden de picoteo que describió
//   Schjelderup-Ebbe en las gallinas (1922) y que hoy se mide con puntajes tipo Elo, que suben y bajan con cada encuentro.
// · Ganar da confianza y perder la quita (el «efecto ganador y perdedor»): el que viene ganando se anima a más.
// · Cambia: el viejo que se va gastando o el que queda rengo empieza a perder y el de abajo le gana el lugar.
// · Pesa distinto en cada especie. En las vacas cuenta más la edad que el peso (las viejas mandan); el gallo le gana a las
//   gallinas; en los lobos no hay «alfa» peleado: la manada es una familia y los hijos se someten a sus padres sin pelear
//   (Mech, 1999). Las crías no se pelean: ceden.
// · Seguir a alguien también lo decide cada uno con lo que sabe: el lobo sigue a sus padres; la vaca, la oveja, la cabra
//   y el chancho siguen a la más vieja que conoce y sabe dónde hay agua (en el ganado guía la experiencia, no el que
//   manda); los ciervos no siguen a nadie en especial: se mueven cuando la mayoría se mueve (Conradt y Roper, 2003); la
//   gallina sigue al gallo. Los monos siguen a quien les gana o al más viejo de la tropa, y la tropa va adonde va el
//   que más siguen.
// Memoria: dom = { [quién]: { s (−1 perdió … +1 ganó), n (veces), at (cuándo) } }; ws: la racha (efecto ganador).
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { hash } from '../core/rng.js';

const FADE = 25 * TICKS_PER_DAY;                    // a los días sin verse se va borrando
export const AGAIN = 400;                           // dos que ya se midieron no vuelven a medirse enseguida
// Lo que recuerda de otro (se borra de a poco si no se ven).
export function view(m, key, tick) {
  const r = m?.[key];
  if (!r) return 0;
  return r.s * Math.exp(-Math.max(0, tick - r.at) / FADE);
}
export const metRecently = (m, key, tick) => !!m?.[key] && tick - m[key].at < AGAIN;
function note(holder, key, d, tick) {
  const m = (holder.dom ??= {}), r = (m[key] ??= { s: 0, n: 0, at: tick });
  r.s = Math.round(clamp(view(m, key, tick) + d, -1, 1) * 100) / 100; r.n++; r.at = tick;
  const keys = Object.keys(m);                       // conoce a unos cuantos, no a todos: olvida al que hace más que no ve
  if (keys.length > 16) { let old = keys[0]; for (const k of keys) if (m[k].at < m[old].at) old = k; delete m[old]; }
}
const streak = (h, tick) => (h.ws ?? 0) * Math.exp(-Math.max(0, tick - (h.wsAt ?? tick)) / (4 * TICKS_PER_DAY));
function won(h, tick, k) { h.ws = Math.round(clamp(streak(h, tick) + k, -1, 1) * 100) / 100; h.wsAt = tick; }

// Se cruzan dos del mismo grupo por algo que quieren los dos. A y B: { h (donde guarda su memoria), key (cómo lo
// nombra el otro), rhp (fuerza para pelear), bold, submits (se somete sin pelear: cría, o hijo ante su padre) }.
// Devuelve { win, lose, kind: 'cede' | 'pelea' } o null si no pasa nada.
export function encounter(A, B, tick, seed) {
  if (A.submits && B.submits) return null;
  const va = view(A.h.dom, B.key, tick), vb = view(B.h.dom, A.key, tick);
  const settle = (w, l, kind, d) => {
    note(w.h, l.key, d, tick); note(l.h, w.key, -d, tick);
    if (kind === 'pelea') { won(w.h, tick, 0.25); won(l.h, tick, -0.25); }
    return { win: w, lose: l, kind, upset: kind === 'pelea' && view(w.h.dom, l.key, tick) - d < -0.2 };
  };
  if (A.submits) return settle(B, A, 'cede', 0.2);
  if (B.submits) return settle(A, B, 'cede', 0.2);
  // Cada uno decide con lo que recuerda: si ya sabe que pierde, cede; si no, se anima según su carácter y su racha.
  const nerve = (X, v) => v * 0.9 + (X.bold - 0.5) * 0.5 + streak(X.h, tick) * 0.4 + (hash(seed, tick, 7) - 0.5) * 0.3;
  const na = nerve(A, va), nb = nerve(B, vb);
  if (na < -0.3 && na <= nb) return settle(B, A, 'cede', 0.15);
  if (nb < -0.3) return settle(A, B, 'cede', 0.15);
  // Pelea (o se miden: cabezazo, empujón, picotazo): gana el más fuerte, con algo de suerte y de confianza.
  const p = 1 / (1 + Math.exp(-((A.rhp - B.rhp) / Math.max(0.05, (A.rhp + B.rhp) * 0.12) + (streak(A.h, tick) - streak(B.h, tick)) * 0.8)));
  return hash(seed, tick, 11) < p ? settle(A, B, 'pelea', 0.5) : settle(B, A, 'pelea', 0.5);
}
// Su lugar en el grupo, según lo que él mismo sabe: cuántos de los que tiene cerca le ganan y a cuántos les gana.
export function standing(h, keys, tick) {
  let above = 0, below = 0, known = 0;
  for (const k of keys) { const v = view(h.dom, k, tick); if (Math.abs(v) < 0.1) continue; known++; if (v < 0) above++; else below++; }
  return { above, below, known, place: above + 1 };
}
export const winsText = (s, fem) => s.known ? `${s.below ? `le gana a ${s.below === 1 ? 'uno' : s.below}` : ''}${s.below && s.above ? ' y ' : ''}${s.above ? `${s.above === 1 ? 'uno le gana' : `${s.above} le ganan`}` : ''}` : '';
// Una pelea que pasó por otro lado (la del celo): los dos se acuerdan de quién ganó.
export function remember1v1(hw, kw, hl, kl, tick) { note(hw, kl, 0.6, tick); note(hl, kw, -0.6, tick); won(hw, tick, 0.3); won(hl, tick, -0.3); }
