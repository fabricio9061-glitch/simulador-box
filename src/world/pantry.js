// La despensa de cada casa. Lo pidió el dueño (1 ene): «el almacen es para el comienzo pero realmente cada uno deberia guardar suministros en sus casas».
// · Al principio todo va al almacén: son pocos y no hay casas. El que tiene casa deja ahí una parte de la comida que junta, antes de seguir al almacén con el resto (Haul, en ai/jobs/villager-jobs.js),
//   y come primero de lo suyo (EatStored). Cuánto se queda y cuánto deja para todos lo decide cada uno (portion): cómo es, quién pasa hambre y cómo se reparten las cosas en su pueblo.
// · Si en su casa casi no queda nada y en el almacén sobra, alguien de la casa va a buscar (StockHome). También el que hereda lo de una casa que quedó vacía.
// · Al que no le queda nada en ningún lado toca la puerta de un vecino (knock): le convidan, le dicen que no, o, con mucha hambre y nadie mirando, se lo lleva igual.
// · Lo del almacén queda para lo común: obras, semillas, el trigo del molino, la grasa de las lámparas, y la comida de los que no tienen casa.
// Lo guardado es un `Inventory` en la casa: se guarda con la partida, y «Recursos» y el inventario de la casa (world/goods.js) lo ven solos. Es de los que viven ahí y nunca se mezcla con el almacén.
// Para dejar algo en la casa de alguien desde otro archivo: stow(w, casa, cosa, cuántas).
// De la vida real: donde se guarda y se hereda hay más diferencia entre ricos y pobres (pmc.ncbi.nlm.nih.gov/articles/PMC2792081); en los pueblos chicos la caza grande se reparte entre todos y lo
//   que junta cada familia se lo queda ella (en.wikipedia.org/wiki/Food_sharing). Los números los decidimos nosotros.
// st (Structure de la casa): kin = [los hijos y la pareja de los que viven, aunque vivan en otro lado], bare = desde cuándo no vive nadie, rot = { cosa: lo que se va echando a perder }
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { floatText } from '../core/fx.js';
import { countOf, put, take, total } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { foodIn, FOODS } from '../ai/jobs/villager-jobs.js';
import { ITEM_NAMES } from './build.js';
import { count, eco, formOf, freeIn, give, homeTax, live, log, longing, mine, note, owned } from './economy.js?v=922';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { bond, opinion } from './social.js';
import { SPOIL } from './workshops.js?v=922';

const grown = (w, e) => lifeStage(w, e) !== 'young';
const COMMON = new Set(['wheat', 'fat', 'oil']);                           // de todos: el trigo va al molino, a los corrales y a la siembra; la grasa y el aceite, a las lámparas
const goesHome = k => FOODS[k] != null && !COMMON.has(k);
// Cuánto tira cada sistema a tenerlo en casa: donde todo es de todos, lo justo; donde se compra y se vende, más.
const KEEP = { share: -0.12, gift: -0.05, barter: 0.08, market: 0.14, tribute: 0 }, SIZE = { share: 0.6, gift: 0.85, barter: 1, market: 1.15, tribute: 1 };

// ---- qué hay ----
export const isHome = (w, h) => h != null && w.has(h, 'Structure') && !w.get(h, 'Structure').loose && !!w.get(h, 'Structure').owners;
export const homeOfOne = (w, e) => { const h = w.get(e, 'Home')?.hut; return isHome(w, h) ? h : null; };
export const pantryOf = (w, h) => (h != null && w.has(h, 'Structure') ? w.get(h, 'Inventory') ?? null : null);
export const homeFood = (w, e) => foodIn(pantryOf(w, homeOfOne(w, e)));     // la comida que hay en su casa
export const ownShare = (w, e) => { const h = homeOfOne(w, e), n = foodIn(pantryOf(w, h)); return n ? n / Math.max(1, w.get(h, 'Structure').owners.length) : 0; };
export const pantries = (w, v) => { let n = 0; for (const h of v?.huts ?? []) n += foodIn(pantryOf(w, h)); return n; };   // la de todas las casas del pueblo
export const townFood = (w, v, store) => foodIn(store) + pantries(w, v);
// Cuánto quieren tener: unos tres días de comida por persona. El previsor, más.
export function wanted(w, h, v) {
  let n = 0; for (const o of w.get(h, 'Structure').owners) if (w.has(o, 'Brain')) n += grown(w, o) ? 4 + 3 * mindOf(w, o).nervous : 3;
  return Math.round(n * (SIZE[formOf(v)] ?? 1));
}
// Deja algo en una casa. Devuelve cuántas entraron.
export function stow(w, h, k, n) {
  if (!isHome(w, h) || !(n > 0)) return 0; let inv = w.get(h, 'Inventory'); const cap = 30 + 15 * (w.get(h, 'Structure').level ?? 1);
  if (!inv) { inv = { items: {}, cap }; w.add(h, 'Inventory', inv); } inv.cap = cap; return put(inv, k, n);
}

// ---- guardar ----
// De lo que lleva encima, cuánto deja en su casa. 0: esta vez va todo al almacén.
export function portion(ctx, e, h) {
  const { w, village: v } = ctx, bag = w.get(e, 'Inventory'), n = Object.keys(bag.items).reduce((a, k) => a + (goesHome(k) ? countOf(bag, k) : 0), 0), gap = wanted(w, h, v) - foodIn(pantryOf(w, h)); if (n < 2 || gap < 1) return 0;
  const m = mindOf(w, e), t = w.get(e, 'Person')?.temper, kids = w.get(h, 'Structure').owners.some(o => w.has(o, 'Brain') && !grown(w, o)), low = v?.lowFood ?? 0;
  const s = 0.6 + 0.25 * m.nervous - 0.25 * m.social + (kids ? 0.12 : 0) + (KEEP[formOf(v)] ?? 0) + (t === 'generoso' ? -0.1 : t === 'tirano' ? 0.1 : 0) + low * (0.14 - 0.3 * m.social);   // si falta comida, el que se da con todos deja más para los demás y el otro se guarda
  if (s < 0.25) return 0; const k = Math.min(gap, n, Math.max(3, Math.round(n * Math.min(s, 1)))); return total(bag) - k <= 2 && gap >= n ? n : k < 2 ? 0 : k;   // por una o dos cosas no hace otro viaje
}
// ¿Le queda de camino? Devuelve su casa, o null.
export function stopAt(ctx, e, to) {
  const { w, village: v } = ctx; if (!v || v.evac || v.move || !w.has(e, 'Person')) return null; const h = homeOfOne(w, e); if (h == null || w.get(h, 'Structure').igloo && v.lowFood) return null;
  const a = w.get(e, 'Position'), b = w.get(h, 'Position'), c = w.get(to, 'Position'), D = (p, q) => Math.hypot(p.x - q.x, p.y - q.y); return D(a, b) + D(b, c) - D(a, c) < 26 && portion(ctx, e, h) > 0 ? h : null;
}
// Ya adentro: primero lo que menos hay en casa, para que no sea siempre lo mismo. Devuelve cuántas dejó.
export function keep(ctx, e, h, n = portion(ctx, e, h)) {
  const { w, village: v } = ctx, bag = w.get(e, 'Inventory'), put1 = {}; let done = 0;
  while (done < n) {
    const P = pantryOf(w, h), k = Object.keys(bag.items).filter(k => goesHome(k) && countOf(bag, k) > 0).sort((a, b) => countOf(P, a) - countOf(P, b) || countOf(bag, b) - countOf(bag, a))[0];
    if (!k || !stow(w, h, k, 1)) break; take(bag, k, 1); put1[k] = (put1[k] ?? 0) + 1; done++;
  }
  if (done) { homeTax(w, v, e, done); const E = (ctx.grid.eth ??= {}); E.guardaEnCasa = (E.guardaEnCasa ?? 0) + done; } return done;
}

// ---- traer del almacén ----
// De dónde puede traer: { from, left } o null. Primero lo que heredó y después lo del almacén: lo suyo si cada cosa tiene dueño, o lo de todos si sobra.
export function supplyFor(ctx, e) {
  const { w, village: v, tick } = ctx, h = homeOfOne(w, e); if (h == null || !v || v.evac || v.move || v.storage == null || !grown(w, e)) return null;
  const want = wanted(w, h, v), has = foodIn(pantryOf(w, h)); if (has > want * 0.45) return null;
  for (const o of v.huts ?? []) { if (o === h || !isHome(w, o)) continue; const st = w.get(o, 'Structure'); if (!st.owners.length && foodIn(pantryOf(w, o)) > 0 && (st.kin?.includes(e) || tick - (st.bare ?? tick) > TPD)) return { from: o, h }; }   // primero su familia; al otro día, cualquiera
  const store = w.get(v.storage, 'Inventory'), people = ctx.villagers ?? 6; if (!store || foodIn(store) < people) return null;   // con el almacén casi vacío, lo que queda es para el que no tiene
  return spareOf(w, v, e, store, people) >= 2 ? { from: v.storage, h } : null;
}
function spareOf(w, v, e, store, people) {
  let n = 0; const all = foodIn(store) > people * 2;
  for (const k in store.items) if (goesHome(k)) n += owned(v) ? Math.min(countOf(store, k), mine(v, e, k) + (all ? freeIn(v, store, k) : 0)) : all ? countOf(store, k) : 0;
  return n;
}
// Agarra para su casa. Devuelve cuántas.
export function loadUp(ctx, e, from, h) {
  const { w, village: v } = ctx, src = w.get(from, 'Inventory'), bag = w.get(e, 'Inventory'); if (!src || !bag) return 0; const store = from === v?.storage, people = ctx.villagers ?? 6; let got = 0, room = Math.min(6, wanted(w, h, v) - foodIn(pantryOf(w, h)));
  while (got < room) {
    const all = !store || foodIn(src) > people * 2, own = k => (store && owned(v) ? mine(v, e, k) : 0), P = pantryOf(w, h), held = k => countOf(P, k) + countOf(bag, k);
    const k = Object.keys(src.items).filter(k => goesHome(k) && countOf(src, k) > 0 && (own(k) > 0 || (all && (!store || !owned(v) || freeIn(v, src, k) > 0)))).sort((a, b) => held(a) - held(b) || countOf(src, b) - countOf(src, a))[0];
    if (!k || !put(bag, k, 1)) break; if (own(k) > 0) give(v, e, k, -1); take(src, k, 1); got++;
  }
  return got;
}
// Ganas de ir: más si en casa no queda nada, si hay chicos o si es de los que se preocupan. Que vaya uno solo por casa.
export function stockScore(ctx, e, { job, room, hungry }) {
  const { w } = ctx, b = w.get(e, 'Brain'); if (job === 'StockHome') return b.job?.ok === false ? 0 : 0.42; if (hungry || room < 3 || !grown(w, e)) return 0;
  if (!(b.stockAt > ctx.tick)) { b.stockAt = ctx.tick + 90 + e % 30; b.stockGo = !!supplyFor(ctx, e); } if (!b.stockGo) return 0;
  const h = homeOfOne(w, e); if (h == null) return 0; const O = w.get(h, 'Structure').owners; if (O.some(o => o !== e && w.has(o, 'Brain') && w.get(o, 'Brain').job?.type === 'StockHome')) return 0;
  return longing(w, e, 'larder', ctx.tick, 0.08 + 0.08 * mindOf(w, e).nervous + (O.some(o => w.has(o, 'Brain') && !grown(w, o)) ? 0.04 : 0) + (homeFood(w, e) ? 0 : 0.03), 0.62, TPD / 2);   // el que lo viene dejando para después tiene cada vez más ganas
}

// ---- pedir en otra casa ----
const close = (w, h, o) => { const a = w.get(h, 'Position'), b = w.get(o, 'Position'); return !!b && Math.hypot(a.x - b.x, a.y - b.y) < 7; };
const hosts = (w, h) => w.get(h, 'Structure').owners.filter(o => live(w, o) && grown(w, o));
// La casa donde le conviene tocar: con comida, cerca, y de alguien que lo quiera. null si no hay o si recién le dijeron que no.
export function doorFor(ctx, e) {
  const { w, village: v, tick } = ctx; if (!v?.huts?.length || w.get(e, 'Needs').hunger > 0.5 || eco(w, e).noAt > tick) return null; const p = w.get(e, 'Position'), my = homeOfOne(w, e); let best = null, bs = Infinity;
  for (const h of v.huts) {
    if (h === my || !isHome(w, h) || foodIn(pantryOf(w, h)) < 2) continue; const H = hosts(w, h); if (!H.length) continue; const q = w.get(h, 'Position'), s = Math.hypot(q.x - p.x, q.y - p.y) - 12 * Math.max(...H.map(o => opinion(w, o, e))) + (H.some(o => close(w, h, o)) ? 0 : 10);
    if (s < bs && s < 60) { bs = s; best = h; }
  }
  return best;
}
// Cuánto le tira convidar: cómo es, cuánto lo quiere, cuánta hambre ve y cuánto le queda en casa.
function welcome(w, v, h, o, e) {
  const m = mindOf(w, o), n = w.get(e, 'Needs').hunger, t = w.get(o, 'Person').temper, left = foodIn(pantryOf(w, h)) / Math.max(1, w.get(h, 'Structure').owners.length);
  return 0.35 * m.social + 0.5 * opinion(w, o, e) + (grown(w, e) ? 0 : 0.45) + (n < 0.15 ? 0.4 : n < 0.3 ? 0.2 : 0) + (w.has(e, 'Sick') || w.has(e, 'Pregnancy') || lifeStage(w, e) === 'old' ? 0.15 : 0) + 0.3 * ((w.get(o, 'Brain').hum?.eco?.owe?.[e] ?? 0) > 0)
    + (t === 'generoso' ? 0.15 : t === 'tirano' ? -0.15 : 0) + ({ share: 0.3, gift: 0.25, market: -0.12, barter: -0.02 }[formOf(v)] ?? 0) - (left < 2 ? 0.25 : 0);
}
// En la puerta. 'got': le convidaron, 'stole': se lo llevó, 'no': no le dieron. Lo que consigue le queda encima.
export function knock(ctx, e, h) {
  const { w, village: v, tick } = ctx, P = pantryOf(w, h), bag = w.get(e, 'Inventory'), no = d => { eco(w, e).noAt = tick + d; return 'no'; }; if (!isHome(w, h) || !foodIn(P) || !bag) return no(TPD / 12);
  const H = hosts(w, h), L = (H.some(o => close(w, h, o)) ? H.filter(o => close(w, h, o)) : H).map(o => [welcome(w, v, h, o, e), o]).sort((a, b) => b[0] - a[0]), [will, o] = L[0] ?? [0, null]; if (o == null) return no(TPD / 12); const there = close(w, h, o);
  const grab = most => { let n = 0; const what = {}; while (n < most) { const k = Object.keys(P.items).filter(k => FOODS[k] != null && countOf(P, k) > 0).sort((a, b) => countOf(P, b) - countOf(P, a))[0]; if (!k || !put(bag, k, 1)) break; take(P, k, 1); what[k] = (what[k] ?? 0) + 1; n++; } const k = Object.keys(what)[0]; return n ? [n, k] : null; };
  const nm = k => ITEM_NAMES[k] ?? k, q = w.get(e, 'Position'), at = w.get(h, 'Position');
  if (will > (there ? 0.5 : 0.62)) {                                      // si no hay nadie, entra solo el que sabe que se lo darían
    const g = grab(foodIn(P) >= 6 ? 3 : 2); if (!g) return no(TPD / 12); bond(w, e, o, 0.08, false); bond(w, o, e, 0.02, false); const O = (eco(w, e).owe ??= {}); O[o] = (O[o] ?? 0) + 1; const back = eco(w, o).owe; if (back?.[e]) { back[e]--; if (!back[e]) delete back[e]; }
    note(w, e, tick, 'got', o, `${g[0]} de ${nm(g[1])}`); note(w, o, tick, 'gave', e, `${g[0]} de ${nm(g[1])}`); count(v, tick, 'gifts'); if (there) floatText(at.x, at.y - 1.2, 'Pasá, comé algo', '#8fd45f'); const E = (ctx.grid.eth ??= {}); E.convida = (E.convida ?? 0) + 1; return 'got';
  }
  const n = w.get(e, 'Needs').hunger, m = mindOf(w, e);
  if (grown(w, e) && n < 0.22 && m.bold * 0.6 + (1 - m.social) * 0.35 + (0.22 - n) * 2 - Math.max(0, opinion(w, e, o)) * 0.4 > (there ? 0.8 : 0.58)) {   // se muere de hambre y nadie le da: se lo lleva, y más si no hay nadie
    const g = grab(2); if (!g) return no(TPD / 12); count(v, tick, 'thefts'); note(w, e, tick, 'stole', o, nm(g[1])); const E = (ctx.grid.eth ??= {}); E.robaCasa = (E.robaCasa ?? 0) + 1;
    if (hash(e, tick, 899) < (there ? 0.75 : 0.3)) { for (const d of H) { bond(w, d, e, -0.25, false); feel(w, d, 'enojo', 'le robaron en su casa', tick, TPD / 4); note(w, d, tick, 'robbed', e, nm(g[1])); } log(v, tick, `${nameOf(w, e)} entró a la casa de ${nameOf(w, o)} y se llevó comida, por hambre`); } return 'stole';
  }
  note(w, e, tick, 'no', o); bond(w, e, o, -0.05, false); if (there) floatText(q.x, q.y - 1.2, mindOf(w, o).social < 0.5 ? 'Dicen que no les queda nada' : 'Hoy no les alcanza', '#f0c0a0'); return no(TPD / 8);   // el arisco esconde lo que tiene
}

// ---- todos los días ----
// Lo que se echa a perder, quiénes son de la familia y desde cuándo está vacía.
export function pantrySystem(w, v, tick) {
  if (!v?.huts || tick % TPD) return;
  for (const h of v.huts) {
    if (!w.has(h, 'Structure')) continue; const st = w.get(h, 'Structure'), P = w.get(h, 'Inventory'), O = (st.owners ?? []).filter(o => w.has(o, 'Person'));
    if (O.length) { st.bare = undefined; const S = new Set(); for (const o of w.query('Person', 'Family')) { const f = w.get(o, 'Family'); if (!O.includes(o) && (O.includes(f.mother) || O.includes(f.father) || O.includes(f.partner))) S.add(o); } st.kin = S.size ? [...S] : undefined; } else st.bare ??= tick;
    if (!P) continue; const good = (v.ice || st.igloo ? 0.12 : (st.level ?? 1) > 1 ? 0.7 : 1), rot = (st.rot ??= {});   // una casa buena es fresca y seca
    for (const k in P.items) { const r = SPOIL[k], n = P.items[k]; if (!r || !(n > 0)) continue; rot[k] = (rot[k] ?? 0) + n * r * good; const d = Math.min(n, Math.floor(rot[k])); rot[k] -= d; P.items[k] = n - d; }
  }
}
