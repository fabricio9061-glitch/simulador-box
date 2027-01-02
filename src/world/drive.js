// Animales vivos para otro pueblo (v883). Nadie los aparece ni los borra: el que sale a comerciar los busca en su corral, los lleva caminando atrás suyo, y si hay trato los deja en el corral del otro.
// · Se llevan solo los que sobran: en casa queda siempre con qué criar (spareHerd, ranch.js). Y solo van adonde hay corral con lugar.
// · Allá vale más el que falta: la pareja del que está solo, o una clase que no tienen. Pagan con lo que les sobra, lo que al otro más le sirve.
// · Si no hay trato, vuelven a su corral. Si al que los lleva le pasa algo, quedan sueltos: son animales, se van (ranchSystem).
// De la vida real: las vacas y las ovejas se llevaban a vender caminando, «a pata», porque eran la única carga que se llevaba sola. Los números los decidimos nosotros.
// T (Brain.trade).herd = [animales que lleva o va a buscar]; los que ya van atrás tienen Livestock.led con leader.
import { displayName } from '../entities/spawn.js';
import { count, spare, VALUE, worth } from './market.js';
import { pensOf, penOf, spareHerd } from './ranch.js?v=915';

export const BEAST = { cow: 18, sheep: 9, goat: 9, pig: 9, chicken: 3 };      // en lo mismo que VALUE
const DROVE = 2;                                                            // cuántos se animan a llevar de una vez
const idOf = (w, c) => w.get(c, 'Species').id, ok = (w, c) => w.has(c, 'Health') && !w.has(c, 'Carcass') && w.has(c, 'Livestock');
const own = (grid, v) => pensOf(grid, v).filter(p => (grid.maker?.[p.gate] || (v.id ?? 0) + 1) - 1 === (v.id ?? 0));
const penned = (w, grid, v) => { const ids = new Set(own(grid, v).map(p => p.id)); return [...w.query('Livestock', 'Position')].filter(c => !w.get(c, 'Livestock').led && ok(w, c) && ids.has(penOf(grid, w.get(c, 'Position')))); };
export const roomIn = (grid, v) => own(grid, v).find(p => p.cows + (p.coming ?? 0) < p.cap) ?? null;

// Cuánto lo quieren en un pueblo, según lo que ya tienen en el corral. L: sus animales.
export function beastWorth(w, L, c) {
  const id = idOf(w, c), sex = w.get(c, 'Sex').sex, same = L.filter(o => idOf(w, o) === id), base = BEAST[id] ?? 7;
  return base * (!same.length ? 1.3 : !same.some(o => w.get(o, 'Sex').sex === sex) ? 1.7 : Math.max(0.5, 1 - 0.12 * same.length));
}
// Los que conviene llevar de v a u: [animales], a lo sumo dos.
export function pickHerd(w, grid, v, u) {
  if (v.race || u.race || v.ice || u.ice) return [];
  const pen = roomIn(grid, u); if (!pen) return [];
  const mine = penned(w, grid, v), theirs = penned(w, grid, u), out = [], busy = grid.cowReserved ?? new Set();
  let left = pen.cap - pen.cows - (pen.coming ?? 0);
  const S = spareHerd(w, mine).filter(c => !busy.has(c));
  while (out.length < DROVE && left-- > 0) {
    let best = null, s = 0; for (const c of S) if (!out.includes(c)) { const q = beastWorth(w, [...theirs, ...out], c); if (q > s) { s = q; best = c; } }
    if (best == null) break; out.push(best);
  }
  return out;
}
export const herdWorth = (w, grid, u, L) => { const T = penned(w, grid, u); return L.reduce((n, c) => n + beastWorth(w, T, c), 0); };
// «una oveja», «un toro y una vaca»
export const herdText = (w, L) => { const S = L.filter(c => w.has(c, 'Species')).map(c => `${w.get(c, 'Sex')?.sex === 'F' ? 'una' : 'un'} ${displayName(w, c).toLowerCase()}`); return S.length > 1 ? `${S.slice(0, -1).join(', ')} y ${S.at(-1)}` : S[0] ?? 'nada'; };

// Cuánto valen en su casa, donde sobran: por menos que eso, el que los trajo se los vuelve a llevar.
const homeWorth = (w, grid, v, L) => { const T = penned(w, grid, v).filter(c => !L.includes(c)); return L.reduce((n, c) => n + beastWorth(w, T, c), 0); };
// Lo que pagan: de lo que les sobra, lo que más le sirve al que los trajo, hasta lo que valen allá o lo que pueda cargar. null si no llega a lo que valen en casa: al que tiene hambre, el pan le vale más. gift: entre pueblos hermanos.
export function payFor(w, grid, A, B, v, u, L, room, gift = false) {
  const due = herdWorth(w, grid, u, L), T = { ...A, items: { ...A.items } }, U = { ...B, items: { ...B.items } }, pay = {}; let got = 0;
  while (count(pay) < room && got < due) {
    let k = null, s = 0; for (const q of Object.keys(VALUE)) { if (spare(U, q) < 1 || (B.sell && (B.sell[q] ?? 0) - (pay[q] ?? 0) < 1)) continue; const g = worth(T, q); if (g > worth(U, q) * 0.9 && g > s) { s = g; k = q; } }
    if (!k) break;
    pay[k] = (pay[k] ?? 0) + 1; got += s; T.items[k] = (T.items[k] ?? 0) + 1; U.items[k]--;
  }
  return gift || got >= Math.min(due, homeWorth(w, grid, v, L)) ? pay : null;
}

// ---- por el camino ----
export const following = (w, e, T) => (T.herd ?? []).filter(c => ok(w, c) && w.get(c, 'Livestock').led && w.get(c, 'Livestock').leader === e);
export function takeRope(w, grid, e, c, tick) {
  const ls = w.get(c, 'Livestock'); ls.led = true; ls.leader = e; ls.penned = false; const b = w.get(c, 'Brain'); b.nextThink = tick; b.asleep = false;
  grid.cowReserved?.delete(c);
}
export function letGo(w, grid, T) {
  for (const c of T.herd ?? []) { grid.cowReserved?.delete(c); const ls = w.get(c, 'Livestock'); if (ls?.led) { ls.led = false; ls.leader = null; } }   // adentro de un corral es de ese pueblo; afuera vuelve a ser salvaje
  T.herd = [];
}
// El que los llevaba ya no está, o está en otra cosa: nadie tira de la cuerda.
export function dropLost(w) {
  for (const c of w.query('Livestock')) {
    const ls = w.get(c, 'Livestock'); if (!ls.led) continue;
    const e = ls.leader, b = e != null && w.has(e, 'Health') && !w.has(e, 'Carcass') ? w.get(e, 'Brain') : null;
    if (b && ((b.job?.type === 'Tame' && b.job.herd?.includes(c)) || b.trade?.herd?.includes(c))) continue;
    ls.led = false; ls.leader = null;
  }
}
