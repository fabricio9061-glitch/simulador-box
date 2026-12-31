// Colonias de individuos: el panal y el hormiguero no son un número. Cada abeja y cada hormiga de la colonia es una
// criatura de verdad (con su carácter, su memoria y su vida, critter-mind.js): las que están adentro esperan en el nido
// (home.pool) y las que salen andan por el mundo (grid.bugs). La cuenta de la colonia (h.bees, a.ants) es cuántas están
// vivas, adentro y afuera. Cuando la colonia crece nacen abejas u hormigas nuevas (hijas de la reina); cuando pasa
// hambre o frío se mueren algunas de verdad (cuentan en las estadísticas, con su causa). Un enjambre que se muda se lleva
// a las mismas abejas.
import { lifeLog, nature } from './critter-mind.js';

const alive = b => !b.gone || b.inside;
const dead = b => b._H && b._H.hp <= 0;

// La primera vez (o al cargar una partida, donde la colonia es solo un número): crea los individuos que dice la cuenta.
export function bindColony(grid, home, field, kind, owner, make) {
  if (home._m) return;
  const n = Math.max(0, Math.round(+home[field] || 0));
  const m = [];
  Object.defineProperty(home, '_m', { value: m, writable: true, configurable: true, enumerable: false });
  const old = home.pool ?? [];                                          // (las que ya esperaban adentro, de antes)
  Object.defineProperty(home, 'pool', { value: [], writable: true, configurable: true, enumerable: false });
  for (const b of old) if (!dead(b)) { b.inside = true; b.gone = true; b.pooled = true; m.push(b); home.pool.push(b); }
  for (const b of grid.bugs ?? []) if (b[owner] === home && !b.gone && !m.includes(b)) m.push(b);   // las que andan afuera
  Object.defineProperty(home, '_mk', { value: { field, kind, owner, make }, writable: true, configurable: true, enumerable: false });
  delete home[field];
  Object.defineProperty(home, field, {
    enumerable: true, configurable: true,
    get() { return count(home); },
    set(v) { resize(grid, home, v); },
  });
  const have = count(home);
  if (n > have) born(grid, home, n - have);
}
export function count(home) {
  const m = home._m;
  if (!m) return 0;
  let n = 0, drop = false;
  for (const b of m) { if (alive(b) && !dead(b)) n++; else drop = true; }
  if (drop) home._m = m.filter(b => alive(b) && !dead(b));
  return n;
}
// Nacen n nuevas, adentro del nido (hijas de la reina: heredan algo del carácter de las que ya están).
function born(grid, home, n) {
  const { make } = home._mk, tick = grid.tickNow ?? 0;
  const mom = home._m.find(b => b.core && b.mi && !dead(b)) ?? home._m.find(b => b.mi && !dead(b));
  for (let i = 0; i < n; i++) {
    const b = make(home);
    Object.assign(b, { inside: true, gone: true, pooled: true, born: tick });
    if (mom) b.par = [{ e: mom.e, mi: mom.mi, gen: mom.gen ?? 0 }, { e: mom.e, mi: mom.mi, gen: mom.gen ?? 0 }];
    if (mom && b.fam == null) b.fam = [mom.e ?? -1, mom.e ?? -1, (mom.gen ?? 0) + 1, 0];
    nature(b);
    home._m.push(b); home.pool.push(b);
    lifeLog.births.push(b.k);
  }
}
// La colonia baja a v: se mueren las que faltan (primero las de adentro, las más viejas; la reina y el rey, los últimos), con la causa que diga el nido.
function resize(grid, home, v) {
  const want = Math.max(0, Math.round(v)), have = count(home);
  if (want > have) { born(grid, home, want - have); return; }
  let k = have - want;
  const cause = home._cause ?? 'hambre';
  const order = home._m.filter(b => alive(b) && !dead(b)).sort((a, b) => (a.core ?? 0) - (b.core ?? 0) || (b.inside ? 1 : 0) - (a.inside ? 1 : 0) || (a.born ?? 0) - (b.born ?? 0));
  for (const b of order) { if (k-- <= 0) break; kill(grid, home, b, cause); }
}
export function kill(grid, home, b, cause) {
  if (b._H) { b._H.hp = 0; b._H.cause = cause; }
  else lifeLog.deaths.push([b.k, cause]);                               // (nunca salió: no tenía cuerpo en el mundo)
  const wasIn = b.inside;
  b.inside = false; b.pooled = false; b.gone = true;
  if (home.pool) home.pool = home.pool.filter(o => o !== b);
  if (wasIn && b._H) (grid.bugs ??= []).push(b);                        // así se registra su muerte como la de cualquiera
}
// Un enjambre o una mudanza: n de las mismas abejas pasan del nido viejo al nuevo (las de adentro).
// La reina se va con ellas, salvo que stay diga que se queda (el vuelo nupcial de las hormigas).
// will: cuántas ganas de irse tiene cada una; si no se dice, van en el orden en que están.
export function transfer(grid, from, to, n, stay = false, will = null) {
  if (!from._m || !to._m) return 0;
  const { owner } = to._mk;
  let moved = 0;
  for (const b of from._m.filter(b => alive(b) && !dead(b) && b.inside && !(stay && b.core)).sort((a, b) => (b.core ?? 0) - (a.core ?? 0) || (will ? will(b) - will(a) : 0))) {
    if (moved >= n) break;
    from.pool = from.pool.filter(o => o !== b); from._m = from._m.filter(o => o !== b);
    b[owner] = to; to._m.push(b); to.pool.push(b); moved++;
  }
  return moved;
}
// Una sale del nido: es una de las de adentro (si no queda ninguna adentro, no sale nadie).
// will: cuántas ganas tiene cada una. Sale la que más tiene, y si ninguna quiere (0 o menos), no sale nadie.
export function leave(home, bugs, setup, will = null) {
  while (home.pool?.length) {
    let i = home.pool.length - 1; while (i >= 0 && home.pool[i].core) i--;   // la reina no sale
    if (i < 0) return null;
    if (will) { let bw = 0; i = -1; for (let k = 0; k < home.pool.length; k++) { const b = home.pool[k], q = b.core ? 0 : dead(b) ? 9 : will(b); if (q > bw) { bw = q; i = k; } } if (i < 0) return null; }
    const [b] = home.pool.splice(i, 1);
    if (dead(b)) { b.inside = false; b.pooled = false; b.gone = true; bugs.push(b); continue; }
    b.inside = false; b.pooled = false; b.gone = false;
    Object.assign(b, setup());
    bugs.push(b);
    return b;
  }
  return null;
}
// Vuelve a entrar.
export function enter(home, b) {
  b.gone = true; b.inside = true; b.pooled = true;
  if (!home._m?.includes(b)) home._m?.push(b);
  if (!home.pool.includes(b)) home.pool.push(b);
}
// El nido se perdió: las que quedan se van con su vida (las de adentro salen y se dispersan: mueren sin colonia).
export function disband(grid, home, cause = 'sin colonia') {
  for (const b of home._m ?? []) if (alive(b) && !dead(b)) kill(grid, home, b, cause);
  home._m = []; home.pool = [];
}
