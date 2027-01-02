// Cómo se lleva cada reino con los demás, para la ficha «Reinos» (ui/realm-card.js). Solo lee: junta en un lugar lo que ya decidieron
// la diplomacia (diplomacy.js), los reclamos (claims.js), los reyes (royal-needs.js), las rebeliones (revolt.js) y las caravanas (trade.js).
// La relación se guarda de los dos lados. En a.relations[b], «taken» es lo que la gente de b sacó en la tierra de a, y «rights», lo que a le deja sacar a b.
import { dayText } from '../core/calendar.js?v=916';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { allVillages, factionOf } from './kingdoms.js';
import { capitalsOf, realmId, realmName, townsOf, rankLabel } from './realm.js?v=916';
import { temperOf } from './society.js?v=916';
import { nameOf } from './family.js';
import { SOME, THE, grudgeText } from './claims.js?v=916';
import { ITEM_NAMES } from './build.js';
import { bundle, count, PARTNERS } from './market.js';
import { mixed, regard, rulerOf, rulerText } from './peoples.js?v=916';
import { ERRANDS } from './envoy.js?v=916';

const TRUCE = 6 * TPD, id = v => v.id ?? 0, name = v => factionOf(v).name, thing = k => ITEM_NAMES[k] ?? SOME[k] ?? k;
export const ago = (tick, at) => { const n = Math.floor(tick / TPD) - Math.floor(at / TPD); return n <= 0 ? 'hoy' : n === 1 ? 'ayer' : `hace ${n} días`; };
const since = (tick, at) => { const n = Math.floor((tick - at) / TPD); return n < 1 ? 'desde hace menos de un día' : `desde hace ${n} ${n === 1 ? 'día' : 'días'}`; };

// Un cambio ya hecho. D.give y D.get son lo que dio cada uno; en las partidas viejas, una sola cosa y la cantidad aparte.
export const dealText = D => (D.beasts ? `${D.by} dio ${D.beasts}${count(D.get) ? `, y ${D.with} dio ${bundle(D.get)}` : ''}` : typeof D.give === 'string' ? `${D.by} dio ${D.given} de ${thing(D.give)} y ${D.with} dio ${D.got} de ${thing(D.get)}` : !count(D.get) ? `${D.by} dio ${bundle(D.give)}` : !count(D.give) ? `${D.with} dio ${bundle(D.get)}` : `${D.by} dio ${bundle(D.give)}, y ${D.with} dio ${bundle(D.get)}`);

// Qué reinos se tocan en el mapa («1:4»). Solo se rehace cuando cambia la frontera.
let near = { key: null, set: new Set() };
function touching(grid) {
  const key = `${grid.map?.seed}|${grid.terrVersion}`;
  if (near.grid === grid && near.key === key) return near.set;
  const set = new Set(), T = grid.terr, R = grid.terrRealm ?? [], W = grid.w, of = i => (T[i] < 0 ? -1 : R[T[i]] ?? T[i]);
  if (T) for (let i = 0; i < T.length; i++) {
    const a = of(i); if (a < 0) continue;
    for (const j of [i % W < W - 1 ? i + 1 : -1, i + W < T.length ? i + W : -1]) if (j >= 0) { const b = of(j); if (b >= 0 && b !== a) { set.add(`${a}:${b}`); set.add(`${b}:${a}`); } }
  }
  near = { grid, key, set };
  return set;
}

export const moodWord = o => (o > 0.4 ? 'Se llevan muy bien' : o > 0.12 ? 'Se llevan bien' : o > -0.12 ? 'Ni bien ni mal' : o > -0.45 ? 'Se llevan mal' : 'Se llevan muy mal');

// Un reino entero: quién manda, cuánta gente tiene y, de cada uno de los demás, cómo están, por qué y qué tratos hay.
export function realmTies(w, grid, root, rid, tick) {
  const caps = capitalsOf(root), cap = caps.find(c => id(c) === rid) ?? caps[0];
  if (!cap) return null;
  const pop = {}, army = {};
  for (const e of w.query('Person', 'Health', 'Home')) { const v = w.get(e, 'Home').village ?? 0; pop[v] = (pop[v] ?? 0) + 1; if (w.has(e, 'Soldier')) army[v] = (army[v] ?? 0) + 1; }
  const sum = (c, by) => townsOf(root, id(c)).reduce((n, v) => n + (by[id(v)] ?? 0), 0), king = cap.race ? rulerOf(w, cap) : cap.leader != null && w.has(cap.leader, 'Leader') ? cap.leader : null;
  const others = caps.filter(c => c !== cap).map(c => tie(w, grid, root, cap, c, tick));
  const rank = t => (t.state === 'war' ? 0 : t.state === 'ally' ? 1 : 2);
  others.sort((a, b) => rank(a) - rank(b) || Math.abs(b.opinion) - Math.abs(a.opinion));
  const at = new Set(townsOf(root, id(cap)).map(id)), trips = [];
  for (const v of allVillages(root)) {
    const T = v.caravan && w.get(v.caravan.trader, 'Brain')?.trade, to = T && allVillages(root).find(t => id(t) === T.to); if (!to || !(at.has(id(v)) || at.has(id(to)))) continue;
    const got = count(T.got ?? {}) > 0, bag = count(T.bag ?? {}) > 0, home = got || ['back', 'return', 'sailback'].includes(T.phase);
    trips.push({ who: v.caravan.trader, from: v, to, home, sea: !!T.sea, start: T.phase === 'load', load: home ? (got ? bundle(T.got) : bag ? bundle(T.bag) : '') : bag ? bundle(T.bag) : '', want: !home && !bag && T.want ? thing(T.want) : '', move: !!T.move });
  }
  return { cap, king, caps, trips, people: sum(cap, pop), soldiers: sum(cap, army), others, towns: townsOf(root, id(cap)).map(v => ({ v, n: pop[id(v)] ?? 0, houses: v.huts?.length ?? 0 })) };
}

function tie(w, grid, root, a, b, tick) {
  const r = a.relations?.[id(b)] ?? { opinion: 0, state: 'neutral', since: 0 }, q = b.relations?.[id(a)] ?? {}, A = name(a), B = name(b);
  const mine = townsOf(root, id(a)), theirs = townsOf(root, id(b)), why = [], deals = [], add = (icon, text, title = '') => why.push([icon, text, title]);
  const war = r.state === 'war', done = [], left = until => { const n = Math.max(1, Math.ceil((until - tick) / TPD)); return n === 1 ? 'un día' : `${n} días`; };

  // ---- los tratos: lo que está en marcha, y después los cambios que ya hicieron ----
  if (r.state === 'ally') deals.push(['pals', 'cada uno puede sacar cosas en la tierra del otro', 'Alianza:']);
  for (const [who, lets, R] of [[B, A, r.rights], [A, B, q.rights]]) if (R && R.until > tick) deals.push(['scroll', `la gente de ${who} puede sacar ${SOME[R.item] ?? thing(R.item)} en la tierra de ${lets}, por ${left(R.until)} más`, 'Permiso:']);
  for (const [from, to] of [[mine, theirs], [theirs, mine]]) for (const v of from) {
    const u = v.wish && v.wish.until > tick && to.find(t => id(t) === v.wish.from), c = v.caravan;
    if (u) deals.push(['chest', `${name(v)} necesita ${thing(v.wish.item)} y se lo encargó a ${name(u)}`, 'Encargo:']);
    const T = c && w.get(c.trader, 'Brain')?.trade, d = T && c.left && to.find(t => id(t) === c.to), got = T && count(T.got) > 0;
    if (d) deals.push(['sack', got ? `${nameOf(w, c.trader)} vuelve de ${name(d)} a ${name(v)} con ${bundle(T.got)}` : count(T.bag) ? `${nameOf(w, c.trader)} va de ${name(v)} a ${name(d)} con ${bundle(T.bag)}` : T.want ? `${nameOf(w, c.trader)} va de ${name(v)} a ${name(d)} a buscar ${thing(T.want)}` : `${nameOf(w, c.trader)} vuelve de ${name(d)} a ${name(v)} con las manos vacías`, c.sea ? 'Barco en camino:' : 'Comerciante en camino:']);
    for (const D of v.deals ?? []) { const t = to.find(o => id(o) === D.to); if (t) done.push({ ...D, by: name(v), with: name(t) }); }
  }
  for (const [v, u] of [[a, b], [b, a]]) if (v.envoy?.to === id(u) && w.has(v.envoy.who, 'Person')) {
    const T = w.get(v.envoy.who, 'Brain')?.envoy, who = nameOf(w, v.envoy.who); if (T) deals.push(['flag', T.phase === 'back' ? `${who} vuelve de ${name(u)} a contar qué le dijeron` : `${who}, de ${name(v)}, ${{ load: 'se prepara para ir a', talk: 'está en' }[T.phase] ?? 'va a'} ${name(u)} para ${ERRANDS[T.what].what}`, 'Enviado:']);
  }
  for (const [v, u] of [[a, b], [b, a]]) if (v.sparing?.for === id(u) && v.sparing.until > tick) deals.push(['leaf', `${name(v)} corta menos árboles porque se lo pidió ${name(u)}, por ${left(v.sparing.until)} más`, 'Promesa:']);
  done.sort((x, y) => y.at - x.at);
  for (const D of done.slice(0, 3)) deals.push(['bread', dealText(D), `Cambio ${ago(tick, D.at)}:`]);

  // ---- por qué están así ----
  const cause = war && r.cause ? `por ${THE[r.cause.item] ?? thing(r.cause.item)}` : '', broke = a.brokeFrom === id(b) ? [A, B] : b.brokeFrom === id(a) ? [B, A] : null;
  if (mixed(a, b) && (r.met || q.met)) for (const G of [regard(w, grid, a, b, tick), regard(w, grid, b, a, tick)]) for (const [icon, text] of G.why.sort((x, y) => Math.abs(y[2]) - Math.abs(x[2])).slice(0, 3)) add(icon, text);
  if (broke) add('danger', `${broke[0]} se rebeló contra ${broke[1]} y quiere ser libre`);
  if (cause) add('sword', `${r.cause.by === id(a) ? A : B} empezó la guerra ${cause}: a su gente le falta`);
  if (war) {
    for (const [v, lost] of [[A, r.lost], [B, q.lost]]) if (lost > 0.04) add('blood', `${v} ya perdió a ${Math.round(lost * 100)} de cada 100 de los suyos`);
    for (const [from, to] of [[mine, theirs], [theirs, mine]]) for (const v of from) if (v.raid && v.raid.until > tick) { const t = to.find(o => id(o) === v.raid.target); if (t) add('sword', `${name(v)} mandó soldados a atacar ${name(t)}`); }
  }
  for (const [who, from, R] of [[B, A, r], [A, B, q]]) {
    const { land = 0, field = 0, ...rest } = R.taken ?? {}, g = grudgeText({ taken: rest }), times = n => (n === 1 ? 'una vez' : `${n} veces`);
    if (g) add('danger', `gente de ${who} sacó en la tierra de ${from}: ${g}`);
    if (land) add('home', `${who} construyó en la tierra de ${from} ${times(land)}`);
    if (field) add('wheat', `${who} se quedó con campos sembrados de ${from} ${times(field)}`);
  }
  if (!broke && (a.mother === id(b) || b.mother === id(a))) add('heart', `son familia: ${a.mother === id(b) ? A : B} lo fundó gente de ${a.mother === id(b) ? B : A}`);
  if (done.length) add('sack', `comercian: ${done.length === 1 ? 'ya hicieron un cambio' : `ya hicieron ${done.length} cambios`}`);
  if (!war && r.peaceAt != null && tick - r.peaceAt < TRUCE) add('leaf', `firmaron la paz ${ago(tick, r.peaceAt)} y todavía la cuidan`);
  if (!war && touching(grid).has(`${id(a)}:${id(b)}`)) add('home', 'son vecinos: sus fronteras se tocan y eso trae roces');
  for (const v of [a, b]) if (v.leader != null && w.has(v.leader, 'Leader')) {
    const t = temperOf(w, v.leader), F = w.get(v.leader, 'Sex')?.sex === 'F', who = `${F ? 'la' : 'el'} ${rankLabel(w, v.leader)} ${nameOf(w, v.leader)}, de ${name(v)},`;
    if (t === 'tirano') add('tense', `${who} es ${F ? 'una tirana' : 'un tirano'} y empeora las cosas`);
    else if (t === 'generoso') add('calm', `${who} es ${F ? 'generosa' : 'generoso'} y ayuda a que se lleven bien`);
  }

  if (!war && (r.trades ?? 0) >= PARTNERS) add('chest', 'son socios: van y vienen a comerciar, y a ninguno le conviene pelearse');

  const past = (r.past ?? []).slice(-5).reverse().map(p => [p.state === 'war' ? 'sword' : p.state === 'ally' ? 'pals' : p.prev === 'war' ? 'leaf' : 'tense', p.state === 'war' ? 'empezó una guerra' : p.state === 'ally' ? 'se hicieron aliados' : p.prev === 'war' ? 'firmaron la paz' : 'rompieron la alianza', `${dayText(p.at / TPD + 1)}:`]);
  const met = mixed(a, b) ? r.met || q.met || r.state !== 'neutral' : r.seeded || r.opinion || r.state !== 'neutral' || past.length || why.length || deals.length;
  return { c: b, id: id(b), name: realmName(b), color: factionOf(b).color, state: r.state, opinion: r.opinion ?? 0, met: !!met, mood: met ? moodWord(r.opinion ?? 0) : 'Todavía no se conocen',
    since: r.state === 'neutral' ? '' : since(tick, r.since ?? 0), cause: broke ? `por la rebelión de ${broke[0]}` : cause, why, deals, past };
}
