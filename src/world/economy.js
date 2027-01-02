// De quién son las cosas en cada pueblo, y cómo se las cambian. Lo pidió el dueño (31 dic): «comunismo, capitalismo etc», «hay que hacer un sistema de economia» «o intercambio».
// · El almacén es uno solo, pero donde no es todo de todos cada cosa tiene dueño: v.own[persona] = { g: { cosa: cuántas }, c: monedas }. Lo que no figura a nombre de nadie es de
//   todos. El que descarga se lo anota (deposit) y para comer usa lo suyo, después lo de su casa y después lo que es de todos (bite).
// · Al que no le queda nada pide (ask), y cada uno decide: se lo dan, se lo cambian, se lo venden, o le dicen que no. Con mucha hambre, alguno roba.
// · Cada uno le pone precio a las cosas según lo que le falta y lo que le gusta (worthTo): se cambia cuando a los dos les conviene (swap). Las monedas son una cuenta entre vecinos:
//   el que compra sin tener queda debiendo, hasta donde le tengan confianza. Lo que uno tiene de más es lo que otro debe: la suma siempre da cero.
// · Cuando inventan las monedas de metal (coinage.js), son una cosa más del almacén ('coin'), con dueño: se paga primero con ellas y el resto queda a cuenta. Las que no son de nadie son la caja del pueblo.
// · Ningún pueblo trae un sistema puesto. Cada uno tiene su idea (ideaOf) por cómo es, por cómo le va y un poco por su raza, y lo resuelven los que deciden ahí (polity.js).
// De la vida real: en la casa y entre parientes se da sin llevar la cuenta, y con los de afuera se cambia una cosa por otra en el momento (Sahlins,
//   en.wikipedia.org/wiki/Reciprocity_(cultural_anthropology)). Nunca se vio un pueblo que viviera solo del trueque: entre vecinos lo común es deberse favores (Humphrey y Graeber, en
//   cato.org/2016/03/15/myth-myth-barter), por eso acá las monedas empiezan como una cuenta de quién le debe a quién. Cuánto pesa cada cosa lo decidimos nosotros.
// v.econ (en la capital; los demás pueblos del reino lo siguen) = { k, at, by, n, of } · v.econs = los que tuvo · v.trades = { day, n, was } cuántos cambios hubo hoy y ayer
// Brain.hum.eco = { d: lo aprendido por sistema, told, last: lo último que le pasó, noAt: hasta cuándo no vuelve a pedir }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { taste } from '../ai/diet.js';
import { share as raceShare } from '../ai/own-way.js?v=944';
import { allVillages } from './kingdoms.js';
import { capitalOf, isCapital, townsOf } from './realm.js?v=944';
import { nameOf } from './family.js';
import { opinion, bond } from './social.js';
import { feel } from './feelings.js';
import { FOOD, VALUE, townView, wish } from './market.js';
import { DRY_MEATS, isRaw } from '../data/meats.js';
import { ITEM_NAMES } from './build.js';
import { deciders, headIn } from './polity.js?v=944';
import { coinIdea, metalOf, usesCoins } from './coinage.js?v=944';
import { shopRows, shopOfOne } from './shops.js?v=944';
import { evades, levy, mintLaw, taxRows } from './treasury.js?v=944';
import { homeFood, ownShare, pantries } from './pantry.js?v=944';

export const FORMS = {
  share: { name: 'Todo compartido', icon: 'heart', how: 'Lo que junta cada uno es de todos, y cada uno saca lo que necesita', want: 'que todo sea de todos', tell: 'Lo que hay es de todos...' },
  gift: { name: 'Regalos y favores', icon: 'pals', how: 'Cada uno tiene lo suyo, y al que le falta le dan. No se cobra, pero el favor se recuerda', want: 'que cada uno tenga lo suyo y se ayuden', tell: 'Hoy por vos, mañana por mí...' },
  barter: { name: 'Trueque', icon: 'sack', how: 'Cada uno tiene lo suyo y cambia lo que le sobra por lo que le falta', want: 'cambiar una cosa por otra', tell: 'Te lo cambio por algo...' },
  market: { name: 'Mercado', icon: 'chest', how: 'Cada uno vende lo suyo y compra con lo que ganó. Si no le alcanza, queda debiendo', want: 'comprar y vender', tell: 'Yo lo vendería...' },
  tribute: { name: 'Tributo', icon: 'crown', how: 'Cada uno tiene lo suyo y le da una parte a quien manda, que decide a quién ayudar', want: 'darle una parte a quien manda', tell: 'Quien manda tiene que cuidar lo de todos...' },
};
const KS = Object.keys(FORMS), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r3 = v => Math.round(v * 1000) / 1000, half = v => Math.round(v * 2) / 2;
const LEAN = { orc: { tribute: 0.16, barter: 0.08, market: -0.08 }, dwarf: { market: 0.12, barter: 0.08 }, elf: { gift: 0.14, share: 0.08, market: -0.1, tribute: -0.1 }, alien: { share: 0.12, market: 0.05, tribute: -0.12 }, neander: { share: 0.16, gift: 0.16, market: -0.24, tribute: -0.14 } };
const EATS = new Set(FOOD), WORKS = new Set(['wood', 'stone', 'iron', 'coal', 'brick', 'gold', 'obsidian']);   // lo que se lleva una obra
export const DEBT = 10;                                                          // hasta cuánto le fían al que cae bien
const nm = k => ITEM_NAMES[k] ?? k, F = (w, e) => w.get(e, 'Sex')?.sex === 'F', grown = (w, e) => lifeStage(w, e) !== 'young', first = (w, e) => nameOf(w, e).split(' ')[0];
export const log = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); if (v.log.length > 30) v.log.shift(); };
let ROOT = null;                                                          // el mundo de ahora (lo pone econSystem)
const townOf = (w, e) => { const id = w.get(e, 'Home')?.village ?? 0; return ROOT ? allVillages(ROOT).find(t => (t.id ?? 0) === id) ?? null : null; };
export const capOf = v => (ROOT && v ? capitalOf(ROOT, v) : v);
export const formOf = v => capOf(v)?.econ?.k ?? 'share';
export const owned = v => !!v && formOf(v) !== 'share';                   // ¿cada cosa tiene dueño?
export const live = (w, e) => w.has(e, 'Person') && w.has(e, 'Brain') && w.has(e, 'Health') && !w.has(e, 'Carcass');
export const folkIn = (w, v) => [...w.query('Person', 'Health', 'Home', 'Brain', 'Needs')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass') && !w.get(e, 'Brain').mad?.z);
export const eco = (w, e) => ((w.get(e, 'Brain').hum ??= { y: {} }).eco ??= { d: {} });
export const leanTo = (w, e, k) => { const D = eco(w, e).d; if ((D[k] ?? 0) < 0.2) D[k] = r3((D[k] ?? 0) + 0.08); };   // le gustó lo que le propusieron (proposals.js)
export const nudge = (w, e, k, d) => { const D = eco(w, e).d; D[k] = r3(clamp((D[k] ?? 0) + d, -0.6, 0.6)); };
export const note = (w, e, tick, k, o, what) => { eco(w, e).last = { k, name: o != null ? first(w, o) : '', what, at: tick }; };

// Lo que uno hace para sí (acuñar, abrir su tienda, ir a comprar) no se lo encarga nadie, y el trabajo del pueblo siempre tiene algo más apurado: así no le llegaba nunca el turno (v860).
// Acá pesa como cualquier trabajo, y el que lo viene dejando para después tiene cada vez más ganas, hasta que un día lo hace. Si pasa un día entero sin querer, se le va de la cabeza.
// top: hasta dónde llegan esas ganas · wait: cuánto tiene que pasar para que lleguen.
export function longing(w, e, k, tick, s, top = 1.8, wait = TPD) {
  if (!(s > 0)) return 0; const M = (eco(w, e).wants ??= {}), q = M[k]; if (!q || tick - q.seen > TPD) { M[k] = { at: tick, seen: tick }; return Math.min(top, s * 1.6 + 0.08); }
  q.seen = tick; return Math.min(top, s * 1.6 + 0.08 + 0.8 * Math.min(1, (tick - q.at) / wait));
}
export const eased = (w, e, k) => { const M = eco(w, e).wants; if (M) delete M[k]; };   // ya lo hizo

// ---- las cuentas ----
export const acct = (v, e) => ((v.own ??= {})[e] ??= { g: {}, c: 0 });
export const mine = (v, e, k) => v.own?.[e]?.g[k] ?? 0;
export const give = (v, e, k, n) => { const g = acct(v, e).g; g[k] = (g[k] ?? 0) + n; if (g[k] <= 0) delete g[k]; };
const pass = (v, a, b, k, n) => { give(v, a, k, -n); give(v, b, k, n); };
// Paga con las monedas que tiene, enteras, y lo que falte queda anotado. Devuelve cuántas puso.
export const cash = (v, e) => mine(v, e, 'coin');
export const pay = (v, a, b, c, all) => { const q = usesCoins(capOf(v)) ? Math.min(cash(v, a), Math.floor(c)) : 0; if (q) { pass(v, a, b, 'coin', q); c = half(c - q); } if (c) owe(v, a, b, c, all); return q; };
const owe = (v, a, b, c, all) => { if (all && acct(v, a).c - c < -DEBT) return; acct(v, a).c = half(acct(v, a).c - c); acct(v, b).c = half(acct(v, b).c + c); };
export const foodOf = (v, e) => FOOD.reduce((n, k) => n + mine(v, e, k), 0);
const heldIn = (v, k) => { let n = 0; for (const e in v.own ?? {}) n += v.own[e].g[k] ?? 0; return n; };
export const freeIn = (v, store, k) => { const n = countOf(store, k); return n > 0 ? Math.max(0, n - heldIn(v, k)) : 0; };   // lo que no es de nadie: es de todos
// Los de su casa: la pareja, los hijos chicos y, si es chico, sus padres. Entre ellos no se lleva la cuenta.
export function houseOf(w, e, L) {
  const f = w.get(e, 'Family'), kid = !grown(w, e), out = [];
  for (const o of L) { if (o === e) continue; const g = w.get(o, 'Family'); if (f?.partner === o || ((g?.mother === e || g?.father === e) && !grown(w, o)) || (kid && (f?.mother === o || f?.father === o))) out.push(o); }
  return out;
}

// Lo que un comerciante o el que atiende deja en el almacén de lo que llevaba encima: es suyo.
export const keepsOwn = (v, e, k, n) => { if (n > 0 && owned(v) && VALUE[k] != null) give(v, e, k, n); };
// Lo que descarga en el almacén queda a su nombre. Si hay tributo, separa una parte, o la esconde.
// Del animal grande, lo que pasa de unas porciones queda para todos: en la vida real es lo que más se reparte (en.wikipedia.org/wiki/Food_sharing).
const PORTION = 6, dueTo = (w, R) => { const t = w.get(R, 'Person').temper; return t === 'tirano' ? 0.4 : t === 'generoso' ? 0.15 : 0.25; };
// Lo que dejó en su casa (pantry.js) también cuenta para el tributo: la parte sale de lo próximo que lleve al almacén.
export function homeTax(w, v, e, n) { const R = formOf(v) === 'tribute' ? headIn(v) : null; if (R == null || R === e || !live(w, R) || evades(w, v, e, R)) return; const A = acct(v, e); A.tax = r3(Math.min(8, (A.tax ?? 0) + n * dueTo(w, R))); }
export function deposit(w, v, e, all, tick) {
  if (!owned(v)) return; const R = formOf(v) === 'tribute' ? headIn(v) : null; let hid = false, gave = 0; const items = Object.fromEntries(Object.entries(all).map(([k, n]) => [k, isRaw(k) ? Math.min(n, PORTION) : n]));
  for (const [k, n] of Object.entries(items)) {
    if (!(n > 0) || VALUE[k] == null) continue; let part = 0; if (k === 'bread') { const rest = handLoaves(w, v, e, n); give(v, e, k, rest); continue; }   // el trigo ya pagó lo suyo cuando lo guardaron
    if (R != null && R !== e && live(w, R)) {
      const A = acct(v, e), due = n * dueTo(w, R) + (A.tax ?? 0);
      if (evades(w, v, e, R)) hid = true; else { part = Math.min(n, Math.floor(due)); A.tax = r3(due - part); }
    }
    if (part) { give(v, R, k, part); gave += part; } give(v, e, k, n - part);
  }
  if (gave) note(w, e, tick, 'tax', R, `${gave}`);
  if (hid && hash(e, Math.floor(tick / 300), 821) < 0.12) {              // quien manda se da cuenta algunas veces
    note(w, e, tick, 'hid', R); bond(w, R, e, -0.08, false); log(v, tick, `${nameOf(w, R)} descubrió que ${nameOf(w, e)} no le daba su parte`);
  }
}

// ---- el pan ----
// El que muele lleva trigo de varios: primero el suyo, después lo que no es de nadie y después el de los que más tienen. El pan vuelve a cada dueño, y el que lo hizo se queda con
// una parte por el trabajo, como los molineros de verdad (la maquila: en.wikipedia.org/wiki/Multure). Antes el trigo se descontaba y el pan quedaba entero a nombre del que horneaba.
const TOLL = 8;                                                          // de cada ocho panes de trigo ajeno, uno es para quien lo hizo
export function grainOf(w, v, e, store, n, tick) {
  if (!owned(v) || !store) return null; settleTown(w, v, store, tick); const out = {}, pull = (o, q) => { if (q > 0) { give(v, o, 'wheat', -q); out[o] = (out[o] ?? 0) + q; n -= q; } };
  pull(e, Math.min(n, mine(v, e, 'wheat'))); const free = Math.min(n, freeIn(v, store, 'wheat')); if (free > 0) { out.all = free; n -= free; }
  for (const o of Object.keys(v.own).sort((a, b) => mine(v, b, 'wheat') - mine(v, a, 'wheat'))) if (n > 0) pull(+o, Math.min(n, mine(v, o, 'wheat')));
  return out;
}
export function grainBack(w, v, whose, part) { if (owned(v)) for (const o in whose) { const q = Math.round(whose[o] * part); if (o !== 'all' && q > 0 && live(w, +o)) give(v, +o, 'wheat', q); } }
// Cuántos panes de los que trae son de cada uno. Se queda anotado en quien los lleva hasta que los guarda.
export function owedLoaves(w, e, whose, n) {
  if (!whose) return; const all = Object.values(whose).reduce((a, b) => a + b, 0), D = (w.get(e, 'Brain').loaves ??= {}); let others = 0;
  for (const o in whose) if (+o !== e && all) { const q = Math.round(whose[o] / all * n); if (q) { D[o] = (D[o] ?? 0) + q; others += q; } }
  for (let t = Math.floor(others / TOLL); t > 0; t--) { const o = Object.keys(D).reduce((a, b) => (D[b] > D[a] ? b : a)); D[o]--; }
}
function handLoaves(w, v, e, n) {                                          // los guarda a nombre de cada uno; devuelve los que son suyos
  const B = w.get(e, 'Brain'), D = B.loaves; if (!D) return n; B.loaves = undefined;
  for (const o of Object.keys(D)) { const q = Math.min(n, D[o]); if (q > 0) { if (o !== 'all' && live(w, +o)) give(v, +o, 'bread', q); n -= q; } }
  return n;
}

// ---- comer ----
// Cuánta comida tiene a mano. Al que le aprieta el hambre también le cuenta lo que podría pedir, salvo que recién le hayan dicho que no.
export function reach(w, v, e, store, all, tick) {
  if (!owned(v) || !store) return all; const n = near(w, v, e, store); if (n || !all) return Math.min(all, n);
  return (w.get(e, 'Needs').hunger < 0.5 || !grown(w, e)) && !(eco(w, e).noAt > tick) ? 1 : 0;
}
const near = (w, v, e, store) => { const L = folkIn(w, v); let n = foodOf(v, e); for (const o of houseOf(w, e, L)) n += foodOf(v, o); for (const k of FOOD) n += freeIn(v, store, k); return n; };
// Si le conviene juntar para sí aunque el pueblo tenga: unas comidas por cada uno de su casa.
export function short(w, v, e, store) { if (!owned(v) || !store) return false; const H = houseOf(w, e, folkIn(w, v)); return H.reduce((n, o) => n + foodOf(v, o), foodOf(v, e)) + homeFood(w, e) < 5 * (1 + H.length); }
// Va a comer una de estas cosas (en orden de gusto). Devuelve cuál, ya descontada de quien era, o null si no tiene ni le dieron.
export function bite(ctx, v, e, order, store) {
  const { w, tick } = ctx; if (!owned(v)) return order[0] ?? null;
  settleTown(w, v, store, tick);
  const L = folkIn(w, v), H = houseOf(w, e, L), own = order.find(k => mine(v, e, k) > 0); if (own) { give(v, e, own, -1); return own; }
  for (const k of order) { const o = H.find(q => mine(v, q, k) > 0); if (o != null) { give(v, o, k, -1); return k; } }
  const free = order.find(k => freeIn(v, store, k) > 0); if (free) return free;
  if (w.get(e, 'Needs').hunger > 0.6 && grown(w, e)) return null;         // ya no le aprieta: no anda pidiendo
  const got = ask(ctx, v, e, order, L, store); if (got) { give(v, e, got, -1); return got; }
  eco(w, e).noAt = tick + TPD / 5; return null;
}
// Lo que tiene de más para dar: lo suyo menos unas comidas para su casa.
const extra = (w, v, o, L) => foodOf(v, o) + Math.min(homeFood(w, o), 2 * (1 + houseOf(w, o, L).length)) - 2 * (1 + houseOf(w, o, L).length);
const goodwill = (w, v, o, e, L) => {                                     // cuánto le tira dárselo sin nada a cambio
  const m = mindOf(w, o), n = w.get(e, 'Needs').hunger, k = formOf(v), t = w.get(o, 'Person').temper;
  return 0.35 * m.social + 0.5 * opinion(w, o, e) + (grown(w, e) ? 0 : 0.45) + (n < 0.15 ? 0.4 : n < 0.3 ? 0.2 : 0) + (w.has(e, 'Sick') || w.has(e, 'Pregnancy') || lifeStage(w, e) === 'old' ? 0.15 : 0) + 0.3 * ((w.get(o, 'Brain').hum?.eco?.owe?.[e] ?? 0) > 0)
    + (t === 'generoso' ? 0.15 : t === 'tirano' ? -0.15 : 0) + ({ gift: 0.25, market: -0.12, barter: -0.02 }[k] ?? 0) + (k === 'tribute' && headIn(v) === o ? 0.2 : 0) - (extra(w, v, o, L) < 4 ? 0.25 : 0);
};
function ask(ctx, v, e, order, L, store) {
  const { w, tick } = ctx, form = formOf(v), P = L.filter(o => o !== e && grown(w, o) && order.some(k => mine(v, o, k) > 0)); if (!P.length) return null;
  const G = P.filter(o => extra(w, v, o, L) > 0 || (!grown(w, e) && w.get(e, 'Needs').hunger < 0.25)).map(o => [goodwill(w, v, o, e, L), o]).sort((a, b) => b[0] - a[0]), kOf = o => order.find(k => mine(v, o, k) > 0), T = view(w, v, L, store);
  const [will, o] = G[0] ?? [0, null];
  if (will > 0.5) {
    const k = kOf(o), n = Math.min(3, mine(v, o, k)); pass(v, o, e, k, n); bond(w, e, o, 0.08, false); bond(w, o, e, 0.02, false); const O = (eco(w, e).owe ??= {}); O[o] = (O[o] ?? 0) + 1; const back = eco(w, o).owe; if (back?.[e]) { back[e]--; if (!back[e]) delete back[e]; }
    note(w, e, tick, 'got', o, `${n} de ${nm(k)}`); note(w, o, tick, 'gave', e, `${n} de ${nm(k)}`); nudge(w, e, 'gift', 0.04); count(v, tick, 'gifts'); return k;
  }
  if (form !== 'gift') for (const [, q] of G) {                           // si no se lo regalan, algo a cambio
    const k = kOf(q); if (form === 'market' && buy(w, v, e, q, k, 3, T, tick, L)) return k;
    if (form !== 'market') { const d = deal(w, v, e, q, T, L, [k]); if (d) { close(w, v, e, q, d, tick); return k; } }
  }
  const h = w.get(e, 'Needs').hunger, m = mindOf(w, e), rich = P.sort((a, b) => foodOf(v, b) - foodOf(v, a))[0];
  if (grown(w, e) && h < 0.22 && m.bold * 0.6 + (1 - m.social) * 0.35 + (0.22 - h) * 2 - Math.max(0, opinion(w, e, rich)) * 0.4 > 0.62) {   // se muere de hambre y no le dan: se lo lleva igual
    const k = kOf(rich); pass(v, rich, e, k, 1); count(v, tick, 'thefts'); note(w, e, tick, 'stole', rich, nm(k));
    if (hash(e, tick, 822) < 0.45) { bond(w, rich, e, -0.25, false); feel(w, rich, 'enojo', 'le sacaron comida', tick, TPD / 4); note(w, rich, tick, 'robbed', e, nm(k)); nudge(w, rich, form, -0.04); log(v, tick, `${nameOf(w, rich)} descubrió a ${nameOf(w, e)} llevándose su comida, por hambre`); }
    return k;
  }
  if (h < 0.4) { note(w, e, tick, 'no', o ?? rich); if (o != null) bond(w, e, o, -0.05, false); nudge(w, e, form, -0.07); nudge(w, e, 'share', 0.07); nudge(w, e, 'gift', 0.04); }
  return null;
}
export const count = (v, tick, k = 'n') => { const d = Math.floor(tick / TPD), T = v.trades?.day === d ? v.trades : (v.trades = { day: d, was: v.trades?.day === d - 1 ? { n: v.trades.n, gifts: v.trades.gifts, thefts: v.trades.thefts, paid: v.trades.paid } : null, n: 0, gifts: 0, thefts: 0 }); T[k] = (T[k] ?? 0) + 1; };

// ---- cambiar y vender ----
const view = (w, v, L, store) => ({ T: townView(w, v, L.length, store?.items ?? {}), n: L.length });
// Cuánto vale una más de esa cosa para él: lo que le falta vale más, lo que le sobra menos, y la comida también según su gusto.
export function worthTo(w, v, e, k, V, L, plus = 0) {
  const has = mine(v, e, k) + plus; if (VALUE[k] == null) return 0;
  if (EATS.has(k)) { const w0 = 6 * (1 + houseOf(w, e, L).length); return VALUE[k] * clamp(taste(w.get(e, 'Brain'), k, 'human'), 0.4, 1.8) * Math.max(0.25, 2.5 / (1 + 1.5 * (foodOf(v, e) + homeFood(w, e) + plus) / w0)) * (has <= 0 ? 1.25 : 1); }   // cansa comer siempre lo mismo
  const want = wish(V.T, k); if (!want) return VALUE[k] * 0.15; return VALUE[k] * 0.8 * Math.max(0.25, 2.5 / (1 + 1.5 * has / Math.max(1, want / Math.max(3, V.n) * 1.5)));   // lo que no se come sirve para la casa y las obras
}
const goods = (v, e) => Object.keys(v.own?.[e]?.g ?? {}).filter(k => VALUE[k] != null && mine(v, e, k) > 0);
// El mejor cambio entre dos, si a los dos les conviene. only: lo que e vino a buscar.
function deal(w, v, e, o, V, L, only = null) {
  let best = null, bs = 0; const A = goods(v, e), B = (only ?? goods(v, o)).filter(k => mine(v, o, k) > 0);
  for (const a of A) for (const b of B) if (a !== b) for (const [x, y] of [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3], [3, 2], [2, 3]]) {
    if (mine(v, e, a) < x || mine(v, o, b) < y) continue;
    const g1 = worthTo(w, v, e, b, V, L) * y / (worthTo(w, v, e, a, V, L, -1) * x || 1e-6), g2 = worthTo(w, v, o, a, V, L) * x / (worthTo(w, v, o, b, V, L, -1) * y || 1e-6), s = Math.min(g1, g2);
    if (s > (EATS.has(a) || EATS.has(b) ? 1.12 : 1.4) && s > bs) { bs = s; best = { a, x, b, y }; }
  }
  return best;
}
function close(w, v, e, o, d, tick) {
  const m = Math.max(1, Math.min(3, Math.floor(mine(v, e, d.a) / d.x / 3), Math.floor(mine(v, o, d.b) / d.y / 3))), x = d.x * m, y = d.y * m;
  pass(v, e, o, d.a, x); pass(v, o, e, d.b, y); bond(w, e, o, 0.03); note(w, e, tick, 'swap', o, `${x} de ${nm(d.a)} por ${y} de ${nm(d.b)}`); note(w, o, tick, 'swap', e, `${y} de ${nm(d.b)} por ${x} de ${nm(d.a)}`); count(v, tick);
  for (const q of [e, o]) nudge(w, q, formOf(v) === 'market' ? 'market' : 'barter', 0.02);
}
// Le compra. El precio queda a mitad de camino entre lo que vale para cada uno; sin monedas, le fían según cuánto le confíen.
function buy(w, v, e, o, k, most, V, tick, L) {
  let n = 0, cost = 0; const trust = DEBT * clamp(0.5 + opinion(w, o, e), 0.15, 1);
  while (n < most && mine(v, o, k) > n) {
    const p1 = worthTo(w, v, e, k, V, L, n), p2 = worthTo(w, v, o, k, V, L, -n - 1), p = half((p1 + p2) / 2) || 0.5; if (p1 < p2 * 1.1 || acct(v, e).c + (usesCoins(capOf(v)) ? cash(v, e) : 0) - cost - p < -trust) break; n++; cost += p;
  }
  if (!n) return false; pass(v, o, e, k, n); const q = pay(v, e, o, cost), how = q >= cost ? coins(q) : q ? `${coins(q)} y ${coins(cost - q)} a cuenta` : `${coins(cost)} a cuenta`; bond(w, e, o, q ? 0.03 : 0.02); note(w, e, tick, 'buy', o, `${n} de ${nm(k)} por ${how}`); note(w, o, tick, 'sell', e, `${n} de ${nm(k)} por ${how}`); if (q) { const p = w.get(o, 'Position'); burst(p.x, p.y - 0.5, 'spark', () => hash(tick, o, 834)); count(v, tick, 'paid'); } nudge(w, o, 'market', 0.02); count(v, tick); return true;
}
export const coins = c => { const a = Math.abs(c), s = Number.isInteger(a) ? `${a}` : `${a.toFixed(1).replace('.', ',')}`; return a === 1 ? '1 moneda' : `${s} monedas`; };
// Dos que se encuentran y tienen con qué: devuelve lo que dice el que lo propuso, o null.
export function swap(ctx, e, o) {
  const { w, tick } = ctx, v = townOf(w, e), form = v && formOf(v); if (!form || form === 'share' || townOf(w, o) !== v || !grown(w, e) || !grown(w, o)) return null;
  const E = eco(w, e), O = eco(w, o); if (tick < (E.dealAt ?? 0) || tick < (O.dealAt ?? 0) || opinion(w, e, o) < -0.4 || opinion(w, o, e) < -0.4) return null;
  const L = folkIn(w, v), store = w.get(v.storage, 'Inventory'), V = view(w, v, L, store); if (!store) return null; settleTown(w, v, store, tick);
  if (form === 'gift') return treat(w, v, e, o, L, tick) ? 'Tomá, para vos' : null;
  let did = false;
  if (form === 'market') for (const [a, b] of [[e, o], [o, e]]) { const k = goods(v, b).map(q => [worthTo(w, v, a, q, V, L) - worthTo(w, v, b, q, V, L, -1) * 1.1, q]).sort((x, y) => y[0] - x[0])[0]; if (k?.[0] > 0 && buy(w, v, a, b, k[1], 4, V, tick, L)) { did = true; break; } }
  if (!did) { const d = deal(w, v, e, o, V, L); if (d) { close(w, v, e, o, d, tick); did = true; } }
  // Quería algo del otro, pero lo suyo al otro no le servía: con una venta se arreglaba. Es lo flojo del trueque, y el que lo vive se lo acuerda.
  if (!did && form === 'barter' && goods(v, o).some(k => worthTo(w, v, e, k, V, L) > worthTo(w, v, o, k, V, L, -1) * 1.3)) nudge(w, e, 'market', 0.004);
  E.dealAt = tick + (did ? 250 : 120); if (!did) return null; O.dealAt = tick + 120; return form === 'market' ? '¿Cuánto pedís?' : '¿Me lo cambiás?';
}
// Donde se ayudan: al que tiene poco le da de lo suyo, y al amigo le convida algo que le gusta y no tiene.
function treat(w, v, e, o, L, tick) {
  eco(w, e).dealAt = tick + 300; if (extra(w, v, e, L) < 3) return false; const need = foodOf(v, o) < 2, will = goodwill(w, v, e, o, L), T = w.get(o, 'Brain');
  if (will < (need ? 0.5 : 0.62)) return false; const k = goods(v, e).filter(q => EATS.has(q) && mine(v, e, q) > 1 && (need || mine(v, o, q) === 0)).sort((a, b) => taste(T, b, 'human') - taste(T, a, 'human'))[0]; if (!k) return false;
  const n = need ? Math.min(3, mine(v, e, k) - 1) : 1; pass(v, e, o, k, n); bond(w, o, e, 0.06, false); bond(w, e, o, 0.02, false); const O = (eco(w, o).owe ??= {}); O[e] = (O[e] ?? 0) + 1; const back = eco(w, e).owe; if (back?.[o]) { back[o]--; if (!back[o]) delete back[o]; }
  note(w, o, tick, 'got', e, `${n} de ${nm(k)}`); note(w, e, tick, 'gave', o, `${n} de ${nm(k)}`); nudge(w, o, 'gift', 0.03); count(v, tick, 'gifts'); return true;
}
// En la puerta del almacén, con el que ande cerca.
export function doorDeal(ctx, e) {
  const { w } = ctx, v = townOf(w, e); if (!owned(v)) return; const p = w.get(e, 'Position');
  const N = folkIn(w, v).filter(o => o !== e && !w.get(o, 'Brain').asleep && Math.hypot(w.get(o, 'Position').x - p.x, w.get(o, 'Position').y - p.y) < 7); for (const o of N.slice(0, 3)) if (swap(ctx, e, o)) return;
}

// ---- que las cuentas den ----
// Si en el almacén hay menos de lo anotado (se lo llevó una obra, se pudrió, lo comieron los ratones), se descuenta del que más tiene. Donde hay mercado, al que
// puso material para una obra se lo pagan con la caja del pueblo o entre todos; en los demás, se lo agradecen.
// Lo que está en el puesto del pueblo, o en manos del que lo lleva y lo trae, no se perdió: sigue siendo de quien era.
function onLoan(w, v, k) {
  const st = v.stall != null && w.get(v.stall, 'Structure'); if (!st) return 0; const j = st.keeper != null ? w.get(st.keeper, 'Brain')?.job : null; return countOf(w.get(v.stall, 'Inventory'), k) + (j?.booth === v.stall ? (j.bag?.[k] ?? 0) + (j.hold?.[k] ?? 0) : 0);
}
function settleTown(w, v, store, tick) {
  if (!v.own || !store) return; const lost = {}, fixed = {};
  const ks = new Set(); for (const e in v.own) for (const k in v.own[e].g) ks.add(k);
  for (const k of ks) {
    let over = heldIn(v, k) - countOf(store, k) - onLoan(w, v, k); if (over <= 0) continue;
    const H = Object.keys(v.own).filter(e => mine(v, e, k) > 0);
    while (over-- > 0) { const e = H.reduce((a, b) => (mine(v, b, k) > mine(v, a, k) ? b : a)); give(v, e, k, -1); (lost[e] ??= {})[k] = (lost[e][k] ?? 0) + 1; }
  }
  for (const e in lost) for (const k in lost[e]) {
    if (EATS.has(k)) { fixed[e] = Math.max(fixed[e] ?? 0, 0) + lost[e][k]; continue; }
    if (!WORKS.has(k) || !live(w, +e)) continue; const n = lost[e][k];
    if (formOf(v) === 'market') { const box = Math.min(freeIn(v, store, 'coin'), Math.floor(n * VALUE[k])); if (box) give(v, +e, 'coin', box);   // primero, de la caja del pueblo
      const P = folkIn(w, v).filter(o => o !== +e && grown(w, o)), c = half((n * VALUE[k] - box) / Math.max(1, P.length)); if (c > 0) for (const o of P) pay(v, o, +e, c, true); }
    note(w, +e, tick, 'work', null, `${n} de ${nm(k)}`);
  }
  for (const e in fixed) for (const k of ['bread', ...DRY_MEATS, 'dfish']) { const n = Math.min(fixed[e], freeIn(v, store, k)); if (n > 0 && live(w, +e)) { give(v, +e, k, n); fixed[e] -= n; } }   // el trigo molido vuelve como pan, y lo secado también es suyo
}
// Lo del que murió o se fue queda para su casa; si no tiene a nadie, para todos. Lo que debía o le debían se reparte.
function heirs(w, v, L, tick) {
  const here = new Set(L); for (const s of Object.keys(v.own ?? {})) {
    const e = +s, A = v.own[s]; if (here.has(e)) { const kids = L.filter(o => { const f = w.get(o, 'Family'); return f && (f.partner === e || f.mother === e || f.father === e); }); A.kin = kids; continue; }
    if (w.has(e, 'Person') && !w.has(e, 'Carcass') && w.get(e, 'Brain')?.mad == null && (w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0)) continue;
    delete v.own[s]; const K = (A.kin ?? []).filter(o => here.has(o)); if (K.length) { let i = 0; for (const k in A.g) for (let n = A.g[k]; n > 0; n--) give(v, K[i++ % K.length], k, 1); }
    const T = K.length ? K : L; if (A.c && T.length) { let c = A.c; for (let i = 0; i < T.length; i++) { const p = i === T.length - 1 ? c : half(A.c / T.length); acct(v, T[i]).c = half(acct(v, T[i]).c + p); c = half(c - p); } }
    if (K.length && Object.keys(A.g).length) for (const o of K) note(w, o, tick, 'heir', null);
  }
}

// ---- lo que piensa cada uno ----
export const wealthOf = (w, e) => { const v = townOf(w, e); return owned(v) ? Math.max(0, wealth(v, e)) : 0; };   // cuánto juntó, si cada uno tiene lo suyo
export const leansOn = (w, e) => { const v = townOf(w, e); return owned(v) && grown(w, e) && ((v.own?.[e]?.c ?? 0) < -1 || foodOf(v, e) + ownShare(w, e) < 1); };   // debe, o come de lo que otros le dan
const wealth = (v, e) => { const A = v.own?.[e]; return A ? Object.entries(A.g).reduce((n, [k, q]) => n + q * (k === 'coin' ? 1 : VALUE[k] ?? 0), 0) + A.c : 0; };
export function ideaOf(w, e, v, L = folkIn(w, v)) {
  const cap = capOf(v), now = cap?.econ?.k ?? null, m = mindOf(w, e), t = w.get(e, 'Person')?.temper, race = w.get(e, 'Person')?.race, D = w.get(e, 'Brain').hum?.eco?.d ?? {}, R = headIn(v), pol = cap?.polity?.k;
  const G = L.filter(o => grown(w, o)), avg = G.reduce((n, o) => n + wealth(v, o), 0) / Math.max(1, G.length), me = wealth(v, e), rich = owned(v) && avg > 1 ? clamp((me / avg - 1) / 2, -0.5, 1) : 0, h = w.get(e, 'Needs').hunger;
  const s = {
    share: 0.24 + 0.32 * m.social + 0.14 * m.nervous - 0.25 * rich + (h < 0.35 ? 0.1 : 0) + (t === 'generoso' ? 0.06 : 0),
    gift: 0.2 + 0.34 * m.social + 0.14 * (1 - m.nervous) + (t === 'generoso' ? 0.1 : 0),
    barter: 0.22 + 0.24 * m.active + 0.16 * m.bold + 0.1 * (1 - m.social) + 0.06 * rich,
    market: 0.16 + 0.3 * m.curious + 0.22 * m.active + 0.12 * (1 - m.social) + 0.2 * rich,
    tribute: 0.08 + 0.24 * m.nervous + 0.2 * (1 - m.curious) + (pol === 'crown' || pol === 'force' ? 0.1 : -0.12) + (R === e ? (t === 'tirano' ? 0.4 : t === 'generoso' ? 0.05 : 0.2) : R != null ? 0.2 * opinion(w, e, R) : -0.2),
  };
  // Entre pocos, cada uno se acuerda de quién dio y quién no. Cuantos más son, menos se conocen, y comprar y vender se hace más práctico: en la vida real pasa lo mismo
  // (Henrich y otros, 2010, «Markets, religion, community size»: pubmed.ncbi.nlm.nih.gov/20299588).
  const many = clamp((L.length - 12) / 20, 0, 1); s.market += 0.1 * many; s.gift -= 0.05 * many; s.share -= 0.05 * many;
  for (const k of KS) s[k] += (LEAN[race]?.[k] ?? 0) * raceShare(e) + (hash(e, k.charCodeAt(0) * 5 + k.length, 823) - 0.5) * 0.34 + (D[k] ?? 0) + (k === now ? 0.1 : 0);
  const O = [...KS].sort((a, c) => s[c] - s[a]); return { k: O[0], s, gap: s[O[0]] - s[O[1]] };
}
// De charla en charla (ai/human-mind.js).
export function tellEcon(w, e, o, trust, tick) {
  const v = townOf(w, e); if (!v || !grown(w, e) || !grown(w, o) || tick < (w.get(e, 'Brain').hum?.eco?.told ?? 0)) return null;
  const L = folkIn(w, v), a = ideaOf(w, e, v, L), b = ideaOf(w, o, v, L); if (a.gap < 0.06 || a.k === b.k) return null;
  eco(w, e).told = tick + TPD / 3; nudge(w, o, a.k, 0.08 * trust * (0.5 + 0.5 * mindOf(w, e).social) * (1.35 - 0.7 * mindOf(w, o).bold)); return { t: 'econ', k: a.k };
}

// ---- decidir ----
// Cambia el sistema. Al dejar de ser todo de todos, reparten lo guardado (donde manda uno por la fuerza o un tirano, se queda con más); al volver, se junta otra vez.
function change(w, v, k, by, n, of, tick) {
  const was = formOf(v); v.econ = { k, at: tick, by, n, of }; (v.econs ??= []).push({ k, by, day: Math.floor(tick / TPD) + 1 }); if (v.econs.length > 10) v.econs.shift();
  for (const t of townsOf(ROOT, v.id ?? 0)) {
    if (k === 'share') { t.own = null; continue; } if (was !== 'share') { if (was === 'market') for (const e in t.own ?? {}) t.own[e].c = 0; continue; }
    const L = folkIn(w, t), store = t.storage != null ? w.get(t.storage, 'Inventory') : null, R = headIn(t), greedy = R != null && L.includes(R) && (w.get(R, 'Person').temper === 'tirano' || (k === 'tribute' && w.get(R, 'Person').temper !== 'generoso')); t.own = {}; if (!store || !L.length) continue;
    const Q = greedy ? [R, R, ...L] : L; let i = 0; for (const f of FOOD) for (let c = countOf(store, f); c > 0; c--) give(t, Q[i++ % Q.length], f, 1);   // los materiales quedan para las obras de todos
    log(t, tick, greedy ? `Repartieron la comida guardada, y ${nameOf(w, R)} se quedó con una parte más grande` : 'Repartieron la comida guardada en partes iguales');
  }
}
function daily(w, grid, v, tick) {
  const towns = townsOf(ROOT, v.id ?? 0), all = towns.flatMap(t => folkIn(w, t)), L = all.filter(e => grown(w, e)); for (const e of all) { const D = w.get(e, 'Brain').hum?.eco?.d; if (D) for (const k in D) { D[k] = r3(D[k] * 0.95); if (Math.abs(D[k]) < 0.01) delete D[k]; } }
  if (!v.polity || L.length < 3 || (!v.econ && tick - v.polity.at < TPD / 2)) return;                    // primero quién decide, y a la otra noche esto
  coinIdea(w, grid, v, L, tick, t => log(v, tick, t, true)); mintLaw(w, v, L, tick);
  const own = new Map(L.map(e => [e, townOf(w, e) ?? v])), idea = new Map(L.map(e => [e, ideaOf(w, e, own.get(e))])), pop = k => L.reduce((n, e) => n + idea.get(e).s[k], 0) / L.length, now = v.econ?.k ?? null;
  const D = deciders(w, v).filter(e => idea.has(e)), J = D.length ? D : L, listen = e => (w.get(e, 'Person').temper === 'tirano' ? 0.3 : w.get(e, 'Person').temper === 'generoso' ? 1.8 : 1.1);   // los que deciden escuchan a los demás, cada uno a su modo
  const V = {}; for (const e of J) { const k = KS.reduce((a, b) => (idea.get(e).s[b] + (J.length < L.length ? listen(e) * pop(b) : 0) > idea.get(e).s[a] + (J.length < L.length ? listen(e) * pop(a) : 0) ? b : a)); V[k] = (V[k] ?? 0) + 1; }
  const top = Object.entries(V).sort((a, b) => b[1] - a[1] || pop(b[0]) - pop(a[0])), [k, n] = top[0], like = L.filter(e => idea.get(e).k === k).length, who = J.length === 1 ? nameOf(w, J[0]) : null;
  if (!now) { change(w, v, k, who ? 'one' : 'talk', like, L.length, tick); return log(v, tick, who ? `${who} decidió ${FORMS[k].want}: lo ${like === 1 ? 'prefiere' : 'prefieren'} ${like} de ${L.length}` : `Hablaron de quién son las cosas y quedó ${FORMS[k].want}: lo ${like === 1 ? 'prefiere' : 'prefieren'} ${like} de ${L.length}`, true); }
  if (k === now) return;
  if (tick - v.econ.at < 3 * TPD || n * 2 <= J.length || !(J.length > 1 || idea.get(J[0]).s[k] + listen(J[0]) * pop(k) > idea.get(J[0]).s[now] + listen(J[0]) * pop(now) + 0.08)) return;
  change(w, v, k, who ? 'one' : 'vote', like, L.length, tick); log(v, tick, who ? `${who} cambió las reglas: desde hoy quiere ${FORMS[k].want}` : `Cambiaron de quién son las cosas: ahora toca ${FORMS[k].want}, y lo ${like === 1 ? 'prefiere' : 'prefieren'} ${like} de ${L.length}`, true);
}
// Los que trabajan para todos y no traen nada al almacén: en el mercado les pagan entre todos; con tributo, quien manda les da de lo suyo si quiere.
function wages(w, v, L, store, tick) {
  const form = formOf(v), R = headIn(v), S = L.filter(e => grown(w, e) && (w.has(e, 'Soldier') || w.has(e, 'Healer') || e === R || w.get(e, 'Brain').task === 'builder')), P = L.filter(e => grown(w, e)); if (!S.length || P.length < 3) return;
  if (form === 'market') for (const e of S) {
    const box = Math.min(Math.ceil(P.length / 2), freeIn(v, store, 'coin')); if (box) { give(v, e, 'coin', box); note(w, e, tick, 'wage', null, coins(box)); continue; }   // de la caja del pueblo, si hay
    for (const o of P) if (o !== e) pay(v, o, e, 0.5, true);              // si no, entre todos; al que ya debe mucho no le cobran más
  }
  if (form === 'tribute' && R != null && live(w, R)) for (const e of [...S, ...L.filter(q => foodOf(v, q) < 2 && !S.includes(q))]) {
    if (e === R || extra(w, v, R, L) < 3 || foodOf(v, e) > 6 || (!S.includes(e) && goodwill(w, v, R, e, L) < 0.35)) continue; const k = FOOD.find(f => mine(v, R, f) > 2); if (!k) break;
    pass(v, R, e, k, 2); bond(w, e, R, 0.04, false); note(w, e, tick, 'got', R, `2 de ${nm(k)}`);
  }
}
// Una vez por día, el que debe y tiene monedas salda, empezando por aquel a quien más le deben.
function settleDebts(w, v, L) {
  if (!usesCoins(capOf(v))) return; for (const e of L) { let d = Math.min(Math.floor(-acct(v, e).c), cash(v, e));
    while (d > 0) { const o = L.reduce((a, b) => (b !== e && acct(v, b).c > (a == null ? 0.9 : acct(v, a).c) ? b : a), null); if (o == null) break; const q = Math.min(d, Math.floor(acct(v, o).c)); pass(v, e, o, 'coin', q); owe(v, o, e, q); d -= q; } }
}
export function econSystem(w, root, tick, grid = null) {
  if (!root) return; ROOT = root; if (tick % 100 !== 50) return; const day = Math.floor(tick / TPD);
  if (!root.econ0) { root.econ0 = 1; for (const v of allVillages(root)) if (isCapital(v) && !v.econ && v.polity && v.polity.at < tick - TPD / 2) v.econ = { k: 'share', at: tick, by: 'old' }; }   // partidas de antes: hasta ahora era todo de todos
  for (const v of allVillages(root)) {
    const store = v.storage != null ? w.get(v.storage, 'Inventory') : null; if (!store || !v.center) continue;
    if (owned(v)) { v.own ??= {}; const L = folkIn(w, v); heirs(w, v, L, tick); settleTown(w, v, store, tick); if (hourOf(tick) >= 8 && v.wageDay !== day) { v.wageDay = day; if (usesCoins(capOf(v))) levy(w, v, L, store, tick); wages(w, v, L, store, tick); settleDebts(w, v, L); } }
    const h = hourOf(tick); if (isCapital(v) && h >= 19.5 && h < 22 && v.econDay !== day) { v.econDay = day; daily(w, grid, v, tick); }
  }
}

// ---- en palabras ----
const BY = { talk: 'Lo hablaron y lo eligieron', vote: 'Votaron cambiar', one: 'Lo decidió quien manda, y lo preferían', old: 'Desde siempre' };
export function econRows(w, v, tick) {
  const cap = capOf(v), P = cap?.econ, L = folkIn(w, v), G = L.filter(e => grown(w, e)); if (!G.length) return null;
  const votes = {}; for (const e of G) { const k = ideaOf(w, e, v, L).k; votes[k] = (votes[k] ?? 0) + 1; }
  const larder = pantries(w, v), rows = P ? [[FORMS[P.k].icon, FORMS[P.k].how, ''], ['book', `${BY[P.by]}${P.of > 1 ? ` (${P.n} de ${P.of})` : ''}`, P.by === 'old' ? '' : `Día ${Math.floor(P.at / TPD) + 1}:`]] : [['think', 'Por ahora es todo de todos: lo hablan la noche después de decidir quién manda', '']];
  if (owned(v)) {
    const T = v.trades, a = (T?.n ?? 0) + (T?.was?.n ?? 0), g = (T?.gifts ?? 0) + (T?.was?.gifts ?? 0), r = (T?.thefts ?? 0) + (T?.was?.thefts ?? 0), W = [...G].sort((x, y) => wealth(v, y) - wealth(v, x));
    rows.push(['sack', [a && `${a} ${a === 1 ? 'cambio' : 'cambios'}`, g && `${g} ${g === 1 ? 'ayuda' : 'ayudas'}`, r && `${r} ${r === 1 ? 'robo' : 'robos'} por hambre`].filter(Boolean).join(', ') || 'nada todavía', 'Entre hoy y ayer:']);
    const C = cap.coin, store = w.get(v.storage, 'Inventory'), all = countOf(store, 'coin'); if (C) rows.push(['coin', `de ${metalOf(cap).name}, con ${C.mark}. Las propuso ${C.by}${C.made ? '' : `. Todavía no hicieron ninguna: falta ${metalOf(cap).name}`}`, 'Sus monedas:']); if (all) rows.push(['chest', `${coins(all)}${freeIn(v, store, 'coin') ? `; ${freeIn(v, store, 'coin')} en la caja del pueblo` : ', todas con dueño'}`, 'Cuántas hay:']);
    rows.push(...taxRows(w, v, cap, tick), ...shopRows(w, v));
    if (W.length > 1 && wealth(v, W[0]) > 0) rows.push(['chest', nameOf(w, W[0]), 'Quien más tiene:']); const poor = G.filter(e => foodOf(v, e) + homeFood(w, e) < 1).length; if (poor) rows.push(['bread', `${poor} de ${G.length}`, 'Sin comida propia:']);
  }
  if (larder) rows.push(['home', `${larder} de comida, y cada familia come primero de lo suyo`, 'Guardado en las casas:']);
  return { sum: P ? FORMS[P.k].name : 'Todavía no lo decidieron', rows, want: Object.entries(votes).sort((a, b) => b[1] - a[1]).map(([k, n]) => [FORMS[k].icon, `${n} de ${G.length}`, `${FORMS[k].want[0].toUpperCase()}${FORMS[k].want.slice(1)}:`]), past: (cap.econs ?? []).slice(0, -1).slice(-4).reverse().map(q => ['book', FORMS[q.k].name, `Día ${q.day}:`]) };
}
const lastText = (q, f) => ({ got: `${q.name} le dio ${q.what} sin pedirle nada`, gave: `le dio a ${q.name} ${q.what}`, swap: `cambió con ${q.name} ${q.what}`, buy: `le compró a ${q.name} ${q.what}`, sell: `le vendió a ${q.name} ${q.what}`, dear: `fue a la tienda de ${q.name} y no se llevó nada`, no: `pidió comida y ${q.name} le dijo que no`, stole: `se llevó ${q.what} de ${q.name} a escondidas, por hambre`,
  robbed: `${q.name} le sacó ${q.what}`, tax: `le dio su parte a ${q.name}`, hid: `${q.name} descubrió que no le daba su parte`, work: `puso ${q.what} para una obra del pueblo`, wage: `cobró ${q.what} por su trabajo para todos`, mint: `${q.name} le hizo ${q.what} con su metal`, levy: `pagó ${q.what} de impuesto`, dodge: `${q.name ? `${q.name} descubrió` : 'descubrieron'} que escondía monedas para no pagar, y tuvo que poner ${q.what}`, aid: `recibió ${q.what} de la caja del pueblo, porque no tenía nada`, trust: `le confió algo suyo a ${q.name}, que salió a comerciar`, share: `recibió ${q.what} por lo que le había confiado a ${q.name}`, noshare: `le había confiado algo a ${q.name}, y del viaje no le tocó nada`, trip: `trajo ${q.what} de otro pueblo`, abroad: `${q.name} le vendió algo a un comerciante de afuera, y le quedó ${q.what}`, heir: 'recibió lo de un pariente que ya no está' }[q.k]);
// Para la ficha de cada uno: qué tiene, cuánto le deben o debe, qué fue lo último y qué piensa.
export function ownRows(w, e, tick) {
  const v = townOf(w, e); if (!v || !capOf(v)?.econ) return null; const rows = [], q = w.get(e, 'Brain').hum?.eco?.last, f = F(w, e); let sum = 'Todo es de todos';
  if (owned(v)) {
    const A = v.own?.[e] ?? { g: {}, c: 0 }, L = Object.entries(A.g).filter(([k, n]) => n > 0 && k !== 'coin').sort((a, b) => b[1] - a[1]), food = foodOf(v, e); sum = L.length ? L.slice(0, 2).map(([k, n]) => `${n} de ${nm(k)}`).join(', ') : 'No tiene nada guardado';
    rows.push(['sack', L.length ? L.slice(0, 8).map(([k, n]) => `${n} de ${nm(k)}`).join(', ') : 'nada', 'Suyo en el almacén:']);
    if (cash(v, e)) rows.push(['coin', coins(cash(v, e)), 'En la bolsa:']); if (v.minter === e && capOf(v).coin?.law) rows.push(['plan', 'hace las monedas del pueblo', 'Su oficio:']); { const t = shopOfOne(w, v, e), st = t != null && w.get(t, 'Structure'); if (st) rows.push(['star', st.sales ? `${st.sales} ${st.sales === 1 ? 'venta' : 'ventas'}, ${coins(st.took)}` : 'todavía no vendió nada', 'Su tienda:']); } if (formOf(v) === 'market') rows.push(['chest', A.c > 0 ? `le deben ${coins(A.c)}` : A.c < 0 ? `debe ${coins(A.c)}` : 'no debe ni le deben nada', 'Su cuenta:']); if (!food && !homeFood(w, e) && grown(w, e)) rows.push(['bread', 'come de lo de su casa, de lo que es de todos o pide', 'Sin comida propia:']);
    if (q && tick - q.at < 2 * TPD) { const s = lastText(q, f); if (s) rows.push(['book', s, 'Lo último:']); }
  }
  if (grown(w, e)) { const I = ideaOf(w, e, v); rows.push([FORMS[I.k].icon, `${I.gap < 0.06 ? 'no lo tiene muy claro, pero prefiere' : 'prefiere'} ${FORMS[I.k].want}${I.k === formOf(v) ? ', y en su pueblo es así' : ''}`, 'Qué piensa:']); }
  return { sum, rows };
}
