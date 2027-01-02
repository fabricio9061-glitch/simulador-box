// Lo que tiene cada reino y lo que lleva encima cada persona, para la ficha «Recursos» de Civilizaciones (ui/goods-card.js) y la fila de la bolsa
// en la ficha de la gente. Solo lee: suma lo que de verdad hay en cada almacén, puesto, tienda, taberna y secadero, y en la bolsa de cada uno.
import { GOODS } from '../data/harvest.js';
import { countOf, total } from '../entities/inventory.js';
import { FOODS } from '../ai/jobs/villager-jobs.js';
import { ITEM_NAMES } from './build.js';
import { allTowns } from './census.js?v=928';
import { DRY_OF, hungOn } from './drying.js?v=928';
import { cash, freeIn, owned } from './economy.js?v=928';
import { HOES } from './hoe.js';
import { factionOf } from './kingdoms.js';
import { WEAPONS } from './military.js';
import { capitalsOf, realmId, realmName } from './realm.js?v=928';

const id = v => v.id ?? 0, add = (o, k, n) => { if (n > 0) o[k] = (o[k] ?? 0) + n; }, cap = t => t[0].toUpperCase() + t.slice(1);
const some = items => Object.entries(items ?? {}).filter(([, n]) => n > 0);

// En qué grupo va cada cosa. Lo que llena la panza (FOODS) cae solo en «Comida». Una cosa nueva que no esté acá sale en «Otras cosas»;
// para elegirle grupo alcanza con ponerle `group` en GOODS (data/harvest.js): group: 'farm'.
export const GROUPS = [['food', 'Comida', 'bread'], ['drink', 'Bebidas', 'milk'], ['farm', 'Para sembrar', 'seed'], ['build', 'Para construir', 'log'], ['metal', 'Minerales y monedas', 'rock'], ['cloth', 'Para vestirse y atar', 'tuft'], ['cure', 'Para curar', 'leaf'], ['tool', 'Herramientas y armas', 'axe'], ['other', 'Otras cosas', 'sack']];
const IN = { drink: 'mead beer', farm: 'seeds vseeds sunseed', build: 'wood stone clay rawbrick brick', metal: 'iron coal gold obsidian coin', cloth: 'hide wool feather cotton cord coat', cure: 'chamomile mint aloe', tool: 'axe pick saxe spick hoe bhoe whoe ihoe knife spear bow arrow net rod basket' };
const OF = Object.fromEntries(Object.entries(IN).flatMap(([g, L]) => L.split(' ').map(k => [k, g])));
export const groupOf = k => GOODS[k]?.group ?? OF[k] ?? (FOODS[k] != null ? 'food' : 'other');
// Su nombre según cuántas son: «3 hachas de piedra», «1 hacha de piedra».
const ONE = { uhorn: 'cuerno de unicornio', seeds: 'semilla', egg: 'huevo', bones: 'hueso', coin: 'moneda', rawpot: 'vasija secándose', pot: 'vasija', rawbrick: 'ladrillo secándose', brick: 'ladrillo', berries: 'baya', feather: 'pluma', net: 'red', axe: 'hacha', pick: 'pico', saxe: 'hacha de piedra', spick: 'pico de piedra', spear: 'lanza', knife: 'cuchillo', bow: 'arco', arrow: 'flecha', rod: 'caña de pescar', basket: 'cesta', hoe: 'azada de piedra', bhoe: 'azada de hueso', whoe: 'azada de madera', ihoe: 'azada de hierro', coat: 'abrigo', lamp: 'lámpara de grasa' };
export const called = (k, n) => (n === 1 ? ONE[k] ?? GOODS[k]?.one : null) ?? ITEM_NAMES[k] ?? k;
// { cosa: cuántas } → los grupos que tienen algo, cada uno con lo que más hay primero.
export function grouped(items) {
  const by = {}; for (const [k, n] of some(items)) if (ITEM_NAMES[k]) (by[groupOf(k)] ??= []).push([k, n]);
  return GROUPS.filter(([g]) => by[g]).map(([k, name, icon]) => ({ k, name, icon, n: by[k].reduce((a, q) => a + q[1], 0), list: by[k].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)) }));
}

// Lo que lleva encima: la bolsa y, si anda comerciando, el fardo. Las monedas suyas las guarda en el almacén, así que no van acá.
export function carriedBy(w, e) {
  const inv = w.get(e, 'Inventory'), T = w.get(e, 'Brain')?.trade, out = {}, pack = {};
  for (const [k, n] of some(inv?.items)) add(out, k, n);
  for (const b of [T?.bag, T?.got]) for (const [k, n] of some(b)) { add(out, k, n); add(pack, k, n); }
  const U = w.get(e, 'Brain')?.umeat?.n; if (U > 0) add(out, 'unicornMeat', U);   // la guarda aparte: nunca va al almacén (unicorn-curse.js)
  return { items: out, pack, n: inv ? total(inv) : 0, cap: inv?.cap ?? 0 };
}
// Lo que tiene puesto o en la mano: [la cosa o su dibujo, cómo se llama, cuánto le queda].
const uses = n => `${n} ${n === 1 ? 'uso' : 'usos'} más`;
export function wornBy(w, e) {
  const at = c => w.get(e, c), L = [], s = at('Soldier'), t = at('Tool'), h = at('Hoe'), g = at('Brain')?.gear;
  if (s?.weapon && WEAPONS[s.weapon]) L.push([s.weapon === 'lanza' || s.weapon === 'lanzaorca' ? 'spear' : s.weapon === 'ballesta' ? 'bow' : 'sword', cap(WEAPONS[s.weapon].name), s.weapon === 'ballesta' ? `${s.bolts ?? 0} virotes` : 'su arma de guerrero']);
  if (at('Spear')) L.push(['spear', 'Lanza de caza', uses(at('Spear').uses)]);
  if (at('Bow')) L.push(['bow', 'Arco', `${at('Bow').arrows} ${at('Bow').arrows === 1 ? 'flecha' : 'flechas'}`]);
  if (at('Knife')) L.push(['knife', 'Cuchillo', uses(at('Knife').uses)]);
  if (t) L.push([`${t.stone ? 's' : ''}${t.kind === 'axe' ? 'axe' : 'pick'}`, `${t.kind === 'axe' ? 'Hacha' : 'Pico'}${t.stone ? ' de piedra' : ''}`, uses(t.uses)]);
  if (h) L.push([h.kind, cap(HOES[h.kind].name), `le alcanza para ${h.uses} ${h.uses === 1 ? 'casilla' : 'casillas'}`]);
  if (at('Rod')) L.push(['rod', 'Caña de pescar', uses(at('Rod').uses)]);
  if (at('Net')) L.push(['net', 'Red de pescar', '']);
  if (s?.shield > 0 || g?.k === 'escudo') L.push(['shield', 'Escudo', '']);
  if (at('Basket')) L.push(['basket', 'Cesta', at('Basket').uses < 8 ? 'está por romperse' : `le entran ${at('Inventory')?.cap ?? 16} cosas`]);
  if (g?.k === 'esfera') L.push(['water', 'Esfera de vidrio', `trae el doble de agua, ${g.left} ${g.left === 1 ? 'viaje' : 'viajes'} más`]);
  if (at('Coat')) L.push(['coat', 'Abrigo', '']);
  return L;
}
export const purse = (w, v, e) => (v && owned(v) ? cash(v, e) : 0);

// Un reino entero: { caps, cap, towns, n, days, items, spots }. spots[cosa]: en qué pueblo y en qué lugar está, o quién la lleva.
const SHORT = /^(falta|casi no queda|no queda|queda poca)/;                          // de lo que le falta a un pueblo (census.js), lo que es cosa de recursos
export function realmGoods(w, grid, root, rid) {
  const all = allTowns(w, grid, root), caps = capitalsOf(root).filter(c => all.some(t => realmId(t.v) === id(c))), me = caps.find(c => id(c) === rid) ?? caps[0]; if (!me) return null;
  const towns = all.filter(t => realmId(t.v) === id(me)), at = new Map(towns.map(t => [t.id, t])), items = {}, held = {}, spots = {}, n = towns.reduce((a, t) => a + t.n, 0);
  const put = (k, q, t, place, who = null) => { if (!ITEM_NAMES[k] || !(q > 0)) return; const L = spots[k] ??= [], s = L.find(s => s.t === t && s.place === place && s.who === who); if (s) s.n += q; else L.push({ t, place, who, n: q }); add(who == null ? items : held, k, q); };
  for (const e of w.query('Structure')) {
    const st = w.get(e, 'Structure'), t = at.get(st.village ?? 0); if (!t) continue;
    for (const [k, q] of some(w.get(e, 'Inventory')?.items)) put(k, q, t, st.name);
    if (st.uflesh?.n > 0) put('unicornMeat', st.uflesh.n, t, st.name);
    if (st.kind === 'rack') for (const p of hungOn(st)) put(p.d >= 1 ? DRY_OF[p.k] : p.k, 1, t, st.name);
  }
  for (const t of towns) for (const e of t.people) for (const [k, q] of some(carriedBy(w, e).items)) put(k, q, t, '', e);
  for (const L of Object.values(spots)) L.sort((a, b) => (a.who != null) - (b.who != null) || b.n - a.n);
  const lacks = towns.flatMap(t => t.lacks.filter(q => SHORT.test(q[1])).map(q => [q[0], q[1], q[2], t])).sort((a, b) => b[2] - a[2]);
  const common = k => { const T = towns.filter(t => owned(t.v) && countOf(t.inv, k)); return T.length ? { free: T.reduce((a, t) => a + freeIn(t.v, t.inv, k), 0), all: T.reduce((a, t) => a + countOf(t.inv, k), 0) } : null; };
  return { me, caps: caps.map(c => ({ id: id(c), name: factionOf(c).name, color: factionOf(c).color })), id: id(me), name: realmName(me), color: factionOf(me).color, towns, n, days: n ? towns.reduce((a, t) => a + t.days * t.n, 0) / n : 0, items, held, spots, lacks, common };
}

// Una casa: { kept, work, have, yours, coins, folk, all }. kept: lo guardado en la casa misma, su despensa (world/pantry.js);
// work: lo que ya trajeron para agrandarla; have: lo que llevan encima los que viven ahí; yours: lo suyo del almacén, donde cada uno tiene lo suyo; folk: cada uno con lo que lleva.
export function houseGoods(w, h, v) {
  const st = w.get(h, 'Structure'), kept = {}, work = {}, have = {}, yours = {}, folk = []; let coins = 0, tools = 0;
  for (const [k, n] of some(w.get(h, 'Inventory')?.items)) add(kept, k, n);
  if (st.uflesh?.n > 0) add(kept, 'unicornMeat', st.uflesh.n);               // la guardó aparte alguno de la casa (unicorn-curse.js)
  for (const [k, n] of some(st.upgrade?.have)) if (ITEM_NAMES[k]) add(work, k, n);
  for (const e of st.owners ?? []) {
    if (!w.has(e, 'Person') || !w.has(e, 'Health')) continue;
    const B = carriedBy(w, e), W = wornBy(w, e); folk.push({ e, B, W }); tools += W.length; coins += purse(w, v, e);
    for (const [k, n] of some(B.items)) add(have, k, n);
    if (v && owned(v)) for (const [k, n] of some(v.own?.[e]?.g)) if (k !== 'coin' && ITEM_NAMES[k]) add(yours, k, n);
  }
  const sum = o => Object.values(o).reduce((a, n) => a + n, 0);
  return { kept, work, have, yours, coins, folk, shared: !v || !owned(v), all: sum(kept) + sum(work) + sum(have) + sum(yours) + tools };
}
