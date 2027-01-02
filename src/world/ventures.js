// De quién es lo que se comercia con otros pueblos. Lo pidió el dueño (31 dic): «que los tratos entre pueblos usen lo de cada uno».
// · El que sale lleva lo suyo, lo que otros le confían y, si hace falta, lo que es de todos. Cada dueño decide: tiene que sobrarle, y tiene que tenerle confianza (lots).
// · Allá pasa lo mismo: solo se vende lo que alguien quiere vender o lo que es de todos, y lo que dejan a cambio es de los que pusieron algo (closeSide).
// · A la vuelta se reparte (homecoming): lo que no se vendió es de quien era, y de lo que trajo, cada uno recibe según lo que puso. El que viajó se queda con una parte de lo ajeno, por el viaje.
// · Con todo compartido (forma 'share') nada de esto hace falta: es de todos. Entre pueblos del mismo reino se siguen regalando las cosas, salvo donde hay mercado o trueque.
// De la vida real: en Asiria varios ponían mercadería o plata para un viaje, se la daban a un comerciante y la ganancia se repartía (ancient-history-sites.com/assyrian/context/economy/trade). Cuánto, lo decidimos nosotros.
// T (Brain.trade) = { ...; by: { cosa: { dueño: cuántas } }, put: { dueño: cuánto valía lo suyo que se vendió } }. El dueño 0 es «de todos».
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { bundle, VALUE } from './market.js';
import { nameOf } from './family.js';
import { bond, opinion } from './social.js';
import { stockOf } from './stall.js?v=936';
import { extras } from './shops.js?v=936';
import { kindOf, usesCoins, wantsMetal } from './coinage.js?v=936';
import { capOf, count, folkIn, formOf, give, live, log, mine, note, nudge, owned } from './economy.js?v=936';

export const FEE = 0.25;                                                   // lo que se queda el que viaja, de lo ajeno
const ALL = 0;
export const asGift = v => !['market', 'barter'].includes(formOf(v));      // entre pueblos de un mismo reino: ¿se lo regalan?
export const trusts = (w, o, e) => opinion(w, o, e) > -0.05 + 0.2 * mindOf(w, o).nervous - 0.15 * mindOf(w, o).social;
// Lo que se puede llevar o vender, y de quién es: { cosa: [[dueño, cuántas], ...] }. e: quien lo lleva o lo vende; sin e, lo de cualquiera que tenga de sobra.
export function lots(w, v, e = null, gift = false) {
  const out = {}, stock = stockOf(w, v), held = {}, add = (k, o, n) => { if (n > 0) (out[k] ??= []).push([o, n]); }; if (!owned(v)) return null;
  for (const o in v.own ?? {}) for (const k in v.own[o].g) held[k] = (held[k] ?? 0) + v.own[o].g[k];
  const L = folkIn(w, v), P = L.filter(o => o === e || (!gift && lifeStage(w, o) !== 'young' && (e == null || trusts(w, o, e)))).sort((a, b) => (b === e) - (a === e) || (e == null ? 0 : opinion(w, b, e) - opinion(w, a, e)));
  for (const o of P) { const X = extras(w, v, o, L); for (const k in X) add(k, o, X[k]); }
  for (const k in stock) if (VALUE[k] != null) add(k, ALL, stock[k] - (held[k] ?? 0));
  const cap = capOf(v), m = kindOf(cap); if (usesCoins(cap) && wantsMetal(cap, { items: stock }, m, L.length)) delete out[m];   // el metal que les falta para las monedas no se va a otro pueblo
  return out;
}
export const sums = A => (A ? Object.fromEntries(Object.entries(A).map(([k, L]) => [k, L.reduce((n, [, q]) => n + q, 0)])) : null);
// Saca n de una cosa de sus dueños, en orden, y dice de quién salió cada una: { dueño: cuántas }.
function draw(v, A, k, n) {
  const from = {}; for (const lot of A[k] ?? []) { const q = Math.min(n, lot[0] === ALL ? lot[1] : Math.min(lot[1], mine(v, lot[0], k))); if (!(q > 0)) continue; if (lot[0] !== ALL) give(v, lot[0], k, -q); from[lot[0]] = (from[lot[0]] ?? 0) + q; lot[1] -= q; n -= q; if (n <= 0) break; }
  if (n > 0) from[ALL] = (from[ALL] ?? 0) + n; return from;                // si algo no cierra, sale de lo de todos: no se pierde nada
}
// Carga el fardo: anota de quién es cada cosa. A: lo que se podía llevar (lots), mirado antes de sacarlo del almacén.
export function consign(w, v, e, T, tick, A) {
  if (!owned(v) || !A) return []; T.by = {}; T.put = {}; for (const k in T.bag) T.by[k] = draw(v, A, k, T.bag[k]);
  const O = partners(T, e).filter(o => live(w, o)); for (const o of O) note(w, o, tick, 'trust', e); return O;
}
export const partners = (T, e) => [...new Set(Object.values(T.by ?? {}).flatMap(b => Object.keys(b)))].map(Number).filter(o => o !== ALL && o !== e);
// Reparte cosas según cuánto le toca a cada uno (en valor), de a una y empezando por la más cara: { dueño: { cosa: cuántas } }.
export function divide(bag, due) {
  const total = Object.values(due).reduce((a, b) => a + b, 0), worth = Object.entries(bag).reduce((n, [k, q]) => n + q * VALUE[k], 0), left = Object.fromEntries(Object.entries(due).map(([o, n]) => [o, total ? n / total * worth : 0])), out = {}, W = Object.keys(due); if (!W.length) return out;
  for (const k of Object.keys(bag).sort((a, b) => VALUE[b] - VALUE[a])) for (let n = bag[k]; n > 0; n--) { const o = W.reduce((a, b) => (left[b] > left[a] ? b : a)); left[o] -= VALUE[k]; const q = (out[o] ??= {}); q[k] = (q[k] ?? 0) + 1; }
  return out;
}
const credit = (v, S) => { for (const o in S) if (+o !== ALL) for (const k in S[o]) give(v, +o, k, S[o][k]); };
// Frente al otro: de quién era lo que dejó el que vino.
export function sold(T, given) {
  if (!T.by) return; T.put ??= {};
  for (const k in given) for (let n = given[k], B = T.by[k] ?? {}; n > 0; n--) { const o = Object.keys(B).reduce((a, b) => (a == null || B[b] > B[a] ? b : a), null); if (o == null) break; if (!--B[o]) delete B[o]; T.put[o] = (T.put[o] ?? 0) + VALUE[k]; }
}
// Del lado del pueblo que recibe: quién puso lo que se llevaron, y a quién le toca lo que quedó.
export function closeSide(w, u, host, A, d, tick) {
  if (!owned(u) || !A) return; const due = {}; for (const k in d.get) { const from = draw(u, A, k, d.get[k]); for (const o in from) due[o] = (due[o] ?? 0) + from[o] * VALUE[k]; }
  const S = divide(d.give, due); credit(u, S); for (const o in S) if (+o !== ALL && +o !== host && live(w, +o)) { note(w, +o, tick, 'abroad', host, bundle(S[o])); bond(w, +o, host, 0.03, false); nudge(w, +o, 'market', 0.01); }
  count(u, tick, 'far');
}
// De vuelta, con todo ya en el almacén.
export function homecoming(w, v, e, T, tick, U) {
  if (!T.by || !owned(v)) return; for (const k in T.by) for (const o in T.by[k]) if (+o !== ALL && live(w, +o) && v.own?.[o]) give(v, +o, k, T.by[k][o]);   // lo que no se vendió, a su dueño
  const got = Object.fromEntries(Object.entries(T.got).filter(([k, n]) => n > 0 && VALUE[k] != null)), due = {}; if (!Object.keys(got).length) return;
  for (const o in T.put) { const his = +o === e, q = T.put[o] * (his ? 1 : 1 - FEE); if (+o === ALL || (live(w, +o) && v.own?.[o])) due[o] = (due[o] ?? 0) + q; else due[ALL] = (due[ALL] ?? 0) + q; if (!his) due[e] = (due[e] ?? 0) + T.put[o] * FEE; }
  const S = divide(got, due), O = Object.keys(T.put).map(Number).filter(o => o !== ALL && o !== e && live(w, o)); credit(v, S);
  for (const o of O) { note(w, o, tick, S[o] ? 'share' : 'noshare', e, bundle(S[o] ?? {})); bond(w, o, e, S[o] ? 0.06 : 0.01, false); nudge(w, o, 'market', S[o] ? 0.03 : 0); }
  if (S[e]) note(w, e, tick, 'trip', null, bundle(S[e])); nudge(w, e, 'market', 0.04); count(v, tick, 'far');
  if (O.length) log(v, tick, `${nameOf(w, e)} repartió lo que trajo de ${U} con ${O.length > 2 ? `los ${O.length} que le habían confiado algo` : O.map(o => nameOf(w, o)).join(' y ')}`, true);
}
