// Las tiendas propias: cada una es de alguien, vende lo suyo y le pone precio. Lo pidió el dueño (31 dic): «monedas de verdad, tiendas propias».
// · Solo donde se compra y se vende (economy.js, forma 'market'). La abre el que junta de más y se da con la gente, si ve lugar: nadie se lo manda y nadie se lo pide.
// · Es un mostrador como el puesto de mercado (stall.js: mismo dibujo y mismos pasos para pararse atrás), con st.shop y st.owner. El puesto del pueblo es v.stall; las tiendas, v.shops.
// · Lo del mostrador es suyo y está ahí de verdad (el Inventory de la tienda). A la mañana lo trae del almacén. Lo que queda se tapa hasta el otro día, y si no se vende lo cambia por otra cosa. Si a un vecino que anda cerca le sobra algo que
//   se vende bien, se lo compra para revenderlo.
// · El precio (askOf) sale de cuánto falta esa cosa en el pueblo, de cuántas monedas hay y de cómo es el que vende. Si se le termina, al otro día pide más; si le sobra, baja.
// · El que compra mira todas las que están abiertas y va a la que más le conviene. Regatean: al amigo se le hace precio. Paga con monedas y lo que falta queda a cuenta, si le tienen confianza.
// · Si atendió unas diez horas sin vender nada, cierra. El mostrador queda en pie, y otro puede abrir ahí. Si el dueño muere, sigue alguien de su casa.
// De la vida real: en Grecia el artesano vendía lo suyo al lado del taller, y otros compraban para revender (los kapeloi); el precio se regateaba y dependía de cuánto había
//   (ancient-history-sites.com/greek/daily-life/markets-and-shopping). En los pueblos medievales se compraba fiado (brewminate.com, «Peasant economic agency»). Los números los decidimos nosotros.
// st (Structure) = { kind: 'market', shop: 1, owner, by: quién la abrió, day, ask: { cosa: precio }, mood: { cosa: cuánto se corrió de lo normal }, sales, took: lo que cobró, lastSale, slow: cuánto atendió desde la última venta, swapAt: cuánto era cuando cambió la mercadería, at }
import { hourOf, HOUR } from '../core/calendar.js?v=936';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { countOf, put, take, total } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { townDone } from '../data/race-town.js?v=936';
import { clearing } from './alien-folk.js?v=936';
import { hutSite } from './housing.js';
import { allVillages } from './kingdoms.js';
import { frontOf, keeperIn, keeperOf, onCounter, slipIn, toBooth, walk } from './stall.js?v=936';
import { FOOD, VALUE, bundle, count, townView, worth } from './market.js';
import { practice, skill } from './skills.js';
import { nameOf } from './family.js';
import { bond, opinion } from './social.js';
import { feel } from './feelings.js';
import { ITEM_NAMES } from './build.js';
import { stockIn } from './shop-stock.js?v=936';
import { acct, cash, coins, count as tick1, eco, foodOf, folkIn, formOf, give, eased, houseOf, live, log, longing, mine, note, pay, worthTo, DEBT, nudge } from './economy.js?v=936';
import { ate } from './stress.js';
import { GOOD_FOODS } from '../data/harvest.js';
import { meatTable } from '../data/meats.js';

const MEAL = { fish: 0.35, bread: 0.4, wheat: 0.12, berries: 0.1, egg: 0.2, milk: 0.2, honey: 0.25, fat: 0.25, ...GOOD_FOODS, ...meatTable(0.45) };
const OPEN = 8, CLOSE = 18, EATS = new Set(FOOD), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), half = v => Math.round(v * 2) / 2, grown = (w, e) => lifeStage(w, e) !== 'young';
const at = (w, e) => w.get(e, 'Position'), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), tile = p => [Math.floor(p.x), Math.floor(p.y)], F = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})[k] = ctx.tick + t; };
const isOpen = tick => { const h = hourOf(tick); return h >= OPEN && h < CLOSE; };
const storeOf = (w, v) => (v?.storage != null ? w.get(v.storage, 'Inventory') ?? null : null);
const S = (w, t) => w.get(t, 'Structure');
export const isShop = (w, t) => t != null && !!w.get(t, 'Structure')?.shop;
export const shopsIn = (w, v) => (v.shops ?? []).filter(t => isShop(w, t) && S(w, t).kind === 'market' && !S(w, t).loose);
export const shopOfOne = (w, v, e) => shopsIn(w, v).find(t => S(w, t).owner === e) ?? null;
// Lo que queda al cerrar se tapa y se deja ahí hasta mañana, como en cualquier puesto. Si ya lleva media tarde sin vender nada de eso, lo devuelve al almacén y al otro día trae otra cosa.
const stale = st => (st.slow ?? 0) - (st.swapAt ?? 0) >= 4 * HOUR;
// Si justo hay alguien mirando o pagando, no le cierra en la cara.
const waits = (w, t) => { for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (j?.type === 'ShopVisit' && j.on === t && j.left != null) return true; } return false; };
// Con qué la arma cada raza, y qué se le ve hacer.
const WORKS = { human: { item: 'wood', n: 4, act: 'hammer', dust: 'wood' }, dwarf: { item: 'stone', n: 4, act: 'hammer', dust: 'stone' }, orc: { item: 'wood', n: 4, act: 'hammer', dust: 'wood' }, elf: { n: 0, act: 'twine', dust: 'leaf' }, alien: { n: 0, act: 'beam', dust: 'spark' } };
const how = v => WORKS[v.race ?? 'human'] ?? null;
const DYES = ['#c8893c', '#4a9a7a', '#8a5ab0', '#c05a7a', '#4a7ab8', '#a0a83c', '#b85a3c'];

// ---- los precios ----
// Cuánto pide hoy por una de esa cosa. T: el pueblo entero (townView). Con pocas monedas todo baja, y con muchas sube.
export function askOf(w, v, t, k, T, L) {
  const st = S(w, t), e = st.owner, m = mindOf(w, e), tm = w.get(e, 'Person')?.temper, per = countOf(storeOf(w, v), 'coin') / Math.max(1, T.people), level = per ? clamp(Math.pow(per / 6, 0.25), 0.75, 1.4) : 1;
  const V = { T, n: L.length }, A = L.filter(o => o !== e && grown(w, o)), them = A.reduce((a, o) => a + worthTo(w, v, o, k, V, L), 0) / Math.max(1, A.length);   // conoce a sus vecinos: más o menos sabe cuánto lo necesitan
  const greed = 1 + 0.22 * (1 - m.social) + (tm === 'tirano' ? 0.12 : tm === 'generoso' ? -0.12 : 0); return Math.max(0.5, half((0.5 * worth(T, k) + 0.4 * them) * level * greed * (st.mood?.[k] ?? 1)));
}
const view = (w, v, L) => townView(w, v, L.length, stockIn(w, v));
function price(w, v, t, T, L) { const st = S(w, t); st.ask = {}; for (const k in onCounter(w, t)) if (countOf(w.get(t, 'Inventory'), k) > 0) st.ask[k] = askOf(w, v, t, k, T, L); }
const shift = (st, k, f) => { (st.mood ??= {})[k] = Math.round(clamp((st.mood[k] ?? 1) * f, 0.5, 2) * 100) / 100; };

// ---- abrir ----
// Lo que le sobra: la comida que pasa de unos días para los suyos, y casi todo lo demás. { cosa: cuántas }
export function extras(w, v, e, L) {
  const out = {}, H = 1 + houseOf(w, e, L).length; let food = foodOf(v, e) - 3 * H;
  for (const k of Object.keys(v.own?.[e]?.g ?? {})) { if (VALUE[k] == null) continue; const n = EATS.has(k) ? Math.min(mine(v, e, k), Math.max(0, food)) : mine(v, e, k); if (n > 0) { out[k] = n; if (EATS.has(k)) food -= n; } }
  return out;
}
export const worthOf = (T, bag) => Object.entries(bag).reduce((a, [k, n]) => a + n * worth(T, k), 0);
const seenAt = new WeakMap();                                              // mirar las cuentas de todos cuesta: se recuerda un rato
function cached(v, key, tick, f) { let M = seenAt.get(v); if (!M || tick - M.at > 60 || tick < M.at) seenAt.set(v, M = { at: tick }); return key in M ? M[key] : (M[key] = f()); }
export const forgetShops = v => seenAt.delete(v);

// Recién llegados, con las cosas en el suelo. El portón, el tótem, el corazón y la cápsula de las otras razas también son 'stash', pero esos ya son un pueblo; y en el hielo queda el montón aunque haya iglúes.
const bare = (w, v) => { const q = w.get(v.storage, 'Structure'); return !q || (q.kind === 'stash' && (v.huts?.length ?? 0) < 2 && !(q.capsule || q.gate || q.totem || q.heart || q.hearth)); };
// raras: las que ya hay; una cada cuatro personas grandes, y las vacías se aprovechan primero.
export function openScore(ctx, e, v, L, T) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), W = how(v), E = eco(w, e); if (!W || b.trade || b.envoy || b.tie || w.has(e, 'Soldier') || w.has(e, 'Sick') || tick < (E.noShop ?? 0) || !grown(w, e) || v.camp || bare(w, v) || !(v.huts?.length)) return 0;
  const all = shopsIn(w, v), adults = L.filter(o => grown(w, o)).length, free = all.find(t => S(w, t).owner == null); if (all.some(t => S(w, t).owner === e) || (free == null && all.length >= Math.max(1, Math.floor(adults / 4)))) return 0;
  if (free == null && W.item && !E.half && mine(v, e, W.item) + Math.max(0, spareWood(w, v, W.item)) < W.n) return 0;
  for (const o of L) if (o !== e && w.get(o, 'Brain').job?.type === 'OpenShop') return 0;
  const m = mindOf(w, e), extra = worthOf(T, extras(w, v, e, L)), will = 0.3 * m.social + 0.22 * m.active + 0.12 * m.curious + 0.35 * skill(w, e, 'trade') + Math.min(0.3, extra / 40) + 0.15 * (hash(e, Math.floor(tick / TPD), 841) - 0.5) - 0.1 * all.filter(t => S(w, t).owner != null).length;
  return extra < 5 || will < 0.42 ? 0 : 0.52 + 0.5 * (will - 0.42);
}
export const spareWood = (w, v, k) => { let own = 0; for (const e in v.own ?? {}) own += v.own[e].g[k] ?? 0; return countOf(storeOf(w, v), k) - own - 3; };   // de lo que es de todos, dejando algo

export function makeShop(w, grid, v, e, [x, y], tick) {
  const t = w.create(), race = v.race; w.add(t, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(t, 'Structure', { ...(race ? townDone(race).market : { kind: 'market', beds: 0 }), ...(race === 'alien' ? { alien: true } : race ? { folk: race } : { color: DYES[Math.floor(hash(e, x + y * 97, 842) * DYES.length)] }), owners: [], village: v.id ?? 0, deals: 0 });
  w.add(t, 'Inventory', { items: {}, cap: 40 }); grid.blocked[y * grid.w + x] = 1; grid.buildVersion = (grid.buildVersion ?? 0) + 1; (v.shops ??= []).push(t); own(w, v, t, e, tick); return t;
}
function own(w, v, t, e, tick) {
  const st = S(w, t); Object.assign(st, { shop: 1, owner: e, name: `Tienda de ${nameOf(w, e).split(' ')[0]}`, by: st.by ?? nameOf(w, e), day: st.day ?? Math.floor(tick / TPD) + 1, at: tick, lastSale: tick, mood: {}, ask: {}, slow: 0, swapAt: 0 }); forgetShops(v);
}

// ---- las ganas ----
export function shopScores(ctx, e, Sc) {
  const { w, grid, tick, village: v } = ctx; if (!v || v.race === 'neander' || formOf(v) !== 'market' || !v.own || v.evac || v.move || Sc.Flee > 0 || Sc.FleeFire > 0 || Sc.Hide > 0 || Sc.Defend > 0 || !grown(w, e)) return;
  const store = storeOf(w, v), b = w.get(e, 'Brain'), job = b.job?.type, cd = b.cooldown ?? {}, n = w.get(e, 'Needs'); if (!store) return;
  if (job === 'ShopKeep' && ['bring', 'store'].includes(b.job.phase)) { Sc.ShopKeep = 1.3; return; }   // con las cosas encima, termina de llevarlas
  if (job === 'OpenShop') { Sc.OpenShop = Math.max(b.job.phase === 'fetch' ? 0.66 : 0.8, n.hunger > 0.32 && (n.thirst ?? 1) > 0.32 && n.energy > 0.2 ? longing(w, e, 'OpenShop', tick, 0.6) : 0); return; }   // con la madera encima ya no lo deja por cualquier cosa
  if (w.has(e, 'Sick') || b.host || b.trade || b.envoy || b.guest) return;
  const mineT = shopOfOne(w, v, e), day = isOpen(tick) && !grid.storm, fine = n.hunger > (job === 'ShopKeep' ? 0.32 : 0.42) && (n.thirst ?? 1) > (job === 'ShopKeep' ? 0.32 : 0.42) && n.energy > (job === 'ShopKeep' ? 0.18 : 0.3) && (n.warm ?? 1) > (job === 'ShopKeep' ? 0.27 : 0.45);   // con frío, primero se calienta: si no, se iba y volvía a cada rato
  if (mineT != null && !(S(w, mineT).char > 0.3)) {
    const left = count(onCounter(w, mineT)); if (left && !day && !(job === 'ShopKeep' && waits(w, mineT))) { if (stale(S(w, mineT)) && tick >= (cd.ShopKeep ?? 0)) Sc.ShopKeep = ctx.clock.isNight ? 0.34 : 0.55; }
    else if ((day || (job === 'ShopKeep' && !grid.storm && waits(w, mineT))) && fine && tick >= (cd.ShopKeep ?? 0)) { const m = mindOf(w, e), has = left || cached(v, `x${e}`, tick, () => count(extras(w, v, e, folkIn(w, v)))) >= 2 || cached(v, 'xs', tick, () => { const L = folkIn(w, v); return L.reduce((n, o) => n + (grown(w, o) ? count(extras(w, v, o, L)) : 0), 0); }) >= 6;   // si a él no le sobra nada, sale a comprarle a los que sí, para revender
      if (has) Sc.ShopKeep = (b.task === 'keeper' ? (job === 'ShopKeep' ? 0.82 : 0.62) : 0) + 0.46 + 0.12 * m.social + 0.15 * skill(w, e, 'trade') + (tick - (S(w, mineT).lastSale ?? 0) < TPD / 2 ? 0.08 : 0); }
  }
  if (job === 'ShopVisit' && b.job.left != null) { Sc.ShopVisit = 1.3; return; }   // ya está en el mostrador: termina de comprar
  if (!day) return;
  if (mineT == null && fine && tick >= (cd.OpenShop ?? 0) && isOpen(tick + 2 * HOUR)) { const L = folkIn(w, v), s = cached(v, `o${e}`, tick, () => openScore(ctx, e, v, L, cached(v, 'T', tick, () => view(w, v, L)))); if (s) Sc.OpenShop = longing(w, e, 'OpenShop', tick, s); }
  if (job === 'ShopVisit') { Sc.ShopVisit = longing(w, e, 'ShopVisit', tick, 0.56, 1.8, TPD / 5); return; }
  if (tick < (cd.ShopVisit ?? 0) || !isOpen(tick + HOUR) || (n.thirst ?? 1) < 0.3 || n.energy < 0.25) return;
  const A = shopsIn(w, v).filter(t => S(w, t).owner !== e && keeperIn(w, t) != null); if (!A.length) return;
  const K = b.shopEye?.at > tick - 90 ? b.shopEye : (b.shopEye = { at: tick, ...bestShop(w, v, e, A) }); if (K.t == null) return;
  if ([...w.query('Person', 'Brain')].filter(o => o !== e && w.get(o, 'Brain').job?.type === 'ShopVisit' && w.get(o, 'Brain').job.on === K.t).length > 1) return;
  Sc.ShopVisit = longing(w, e, 'ShopVisit', tick, 0.46 + Math.min(0.24, 0.08 * K.gain) + 0.08 * mindOf(w, e).social + (n.hunger < 0.6 && K.food ? 0.22 : 0), 1.8, TPD / 5);   // la tienda abre unas horas: el que quiere algo no lo deja para mañana
}
// ---- qué le conviene ----
// Lo que haría en esa tienda: { k, n, cost, gain } o null. Al amigo le hacen precio, y el que sabe regatear saca un poco más.
export function offer(w, v, e, t, L, V) {
  const st = S(w, t), o = st.owner, box = w.get(t, 'Inventory'), off = clamp(1 - 0.1 * Math.max(0, opinion(w, o, e)) + 0.06 * (skill(w, o, 'trade') - skill(w, e, 'trade')) + (opinion(w, o, e) < -0.4 ? 0.15 : 0), 0.8, 1.2);
  const can = Math.max(0, cash(v, e)) + Math.max(0, acct(v, e).c + DEBT * clamp(0.5 + opinion(w, o, e), 0.15, 1)), room = Math.min(4, Math.max(0, (w.get(e, 'Inventory')?.cap ?? 8) - total(w.get(e, 'Inventory')))); let best = null;
  if (opinion(w, e, o) < -0.6) return null;                                // a ese no le compra
  for (const k in st.ask ?? {}) {
    const p = st.ask[k] * off; let n = 0, cost = 0, gain = 0; while (n < room && countOf(box, k) > n) { const g = worthTo(w, v, e, k, V, L, n) - p; if (g <= 0 || half(cost + p) > can) break; n++; cost += p; gain += g; }
    if (n && (!best || gain > best.gain)) best = { k, n, cost: Math.max(0.5, half(cost)), gain };
  }
  return best;
}
function bestShop(w, v, e, A) {
  const L = folkIn(w, v), V = { T: view(w, v, L), n: L.length }, p = at(w, e); let r = { t: null, gain: 0 };
  for (const t of A) { const o = offer(w, v, e, t, L, V); if (!o) continue; const g = o.gain - 0.05 * gap(p, at(w, t)); if (o.gain > 0.3 && (r.t == null || g > r.g)) r = { t, g, gain: o.gain, food: EATS.has(o.k) }; } return r;
}

// ---- lo que se ve hacer ----
export const SHOP_JOBS = {
  // Arma el mostrador, o abre en uno que quedó vacío.
  OpenShop: {
    label: 'Buscando dónde poner una tienda',
    start(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, W = v && how(v); job.ok = false; job.t = 0; if (!W || !storeOf(w, v)) return; job.old = shopsIn(w, v).find(t => S(w, t).owner == null) ?? null; job.town = v.id ?? 0;
      const H = eco(w, e).half; eco(w, e).half = null;   // la dejó a medias por algo: sigue donde estaba, si nadie ocupó el lugar
      if (job.old == null && H && tick - H.at < TPD && !grid.blocked[H.y * grid.w + H.x] && !grid.plan[H.y * grid.w + H.x]) { job.site = [H.x, H.y]; job.left = H.left; job.paid = true; }
      else if (job.old == null) { const s = v.race ? clearing(w, grid, v, 4, true) : hutSite(grid, v, 'market'); if (!s) return void (eco(w, e).noShop = tick + 2 * TPD); job.site = [s[0], s[1]]; }
      job.phase = job.old == null && W.item && !job.paid ? 'fetch' : 'go'; if (job.phase === 'fetch') job.label = 'Yendo a buscar con qué armar su tienda'; job.ok = job.phase === 'fetch' ? walk(ctx, e, tile(at(w, v.storage)), { adjacent: true }) : this.toSite(ctx, e, job); if (!job.ok) rest(ctx, e, 'OpenShop', 900);
    },
    toSite(ctx, e, job) { job.label = 'Yendo a armar su tienda'; return walk(ctx, e, job.old != null ? tile(at(ctx.w, job.old)) : job.site, { adjacent: true }); },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx; if (!job.ok || !v || (v.id ?? 0) !== job.town || ++job.t > 3000) return 'FAIL'; if (w.get(e, 'Mover').path.length) return 'RUNNING'; const W = how(v), p = at(w, e), store = storeOf(w, v);
      if (job.phase === 'fetch') {
        if (gap(p, at(w, v.storage)) > 4.2) return 'FAIL'; job.act = 'pat'; if ((job.wait = (job.wait ?? 26) - 1) > 0) return 'RUNNING'; job.act = null;
        const a = Math.min(W.n, mine(v, e, W.item)), b = Math.min(W.n - a, Math.max(0, spareWood(w, v, W.item))); if (a + b < W.n || countOf(store, W.item) < W.n) return 'FAIL';
        take(store, W.item, W.n); if (a) give(v, e, W.item, -a); job.mine = a; job.got = W.n; const c = Math.min(cash(v, e), Math.floor(b * VALUE[W.item])); if (c) give(v, e, 'coin', -c);   // lo que era de todos se lo paga a la caja, si tiene
        job.phase = 'go'; job.slab = W.item === 'stone'; return this.toSite(ctx, e, job) ? 'RUNNING' : 'FAIL';
      }
      const [x, y] = job.old != null ? tile(at(w, job.old)) : job.site; if (gap(p, { x: x + 0.5, y: y + 0.5 }) > 3.2) return 'FAIL'; if (job.old == null && (grid.blocked[y * grid.w + x] || grid.plan[y * grid.w + x])) return 'FAIL'; if (job.old != null && S(w, job.old)?.owner != null) return 'FAIL';
      job.slab = false; p.dir = 'side'; p.face = Math.sign(x + 0.5 - p.x) || p.face; job.act = W.act; job.label = job.old != null ? 'Arreglando un mostrador vacío para abrir su tienda' : 'Armando su tienda'; job.left ??= job.old != null ? 90 : 260; if (job.left % 28 === 0) burst(x + rng(), y + 0.3, W.dust, rng); if (--job.left > 0) return 'RUNNING';
      job.act = null; job.got = 0; job.up = true; let t = job.old; if (t != null) own(w, v, t, e, tick); else { t = makeShop(w, grid, v, e, job.site, tick); if (gap(p, at(w, t)) < 0.6) p.y += 1; }
      eased(w, e, 'OpenShop'); feel(w, e, 'orgullo', 'abrió su propia tienda', tick, TPD / 3); practice(ctx, e, 'trade', 0.05); log(v, tick, `${nameOf(w, e)} abrió su propia tienda${job.old != null ? ', en un mostrador que había quedado vacío' : ''}`, true); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; job.slab = false; const { w, tick, village: v } = ctx, s = storeOf(w, v), W = v && how(v); if (!job.up && job.old == null && job.left != null && job.site) { eco(w, e).half = { x: job.site[0], y: job.site[1], left: job.left, at: tick }; job.got = 0; } if (job.got && s && W?.item) { put(s, W.item, job.got); if (job.mine && v.own) give(v, e, W.item, job.mine); job.got = 0; } rest(ctx, e, 'OpenShop', job.left != null ? 60 : 200); },
  },
  // Atiende: trae lo suyo, se queda unas horas atrás del mostrador y al cerrar guarda lo que quedó.
  ShopKeep: {
    label: 'Yendo a atender su tienda',
    start(ctx, e, job) {
      const { w, tick, village: v } = ctx, t = v && shopOfOne(w, v, e); job.ok = false; if (t == null || !storeOf(w, v)) return; job.booth = t; job.bag = null; job.town = v.id ?? 0; job.left = Math.round((3 + 3 * ctx.rng()) * HOUR); const left = count(onCounter(w, t));
      if (left && !isOpen(tick) && stale(S(w, t))) { job.phase = 'pack'; job.label = 'Yendo a guardar lo de su tienda'; job.ok = toBooth(ctx, e, job, t); }
      else if (left) { job.phase = 'mind'; job.label = 'Volviendo a su tienda'; job.ok = toBooth(ctx, e, job, t); }
      else { job.phase = 'load'; job.label = 'Yendo a buscar qué vender'; S(w, t).keeper = e; job.ok = this.toStore(ctx, e, job); } if (!job.ok) rest(ctx, e, 'ShopKeep', 400);
    },
    toStore(ctx, e, job) { job.seat = null; job.slip = null; return walk(ctx, e, tile(at(ctx.w, ctx.village.storage)), { adjacent: true }); },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, t = job.booth, m = w.get(e, 'Mover'), n = w.get(e, 'Needs'), inv = w.get(e, 'Inventory'), store = storeOf(w, v); if (!job.ok || !store || (v.id ?? 0) !== job.town || !isShop(w, t) || S(w, t).owner !== e || S(w, t).loose || keeperOf(w, t) !== e) return 'FAIL';
      const p = at(w, e), st = S(w, t), box = w.get(t, 'Inventory');
      if (job.phase === 'load') {
        if (m.path.length) return 'RUNNING'; if (gap(p, at(w, v.storage)) > 4.2) return 'FAIL'; for (const k of Object.keys(inv.items)) { const q = take(inv, k, countOf(inv, k)); put(store, k, q); if (VALUE[k] != null) give(v, e, k, q); }
        const L = folkIn(w, v), T = view(w, v, L); this.resell(ctx, e, v, t, L, T); const X = extras(w, v, e, L); job.bag = {}; let room = Math.max(4, inv.cap); const V = { T, n: L.length }, seen = {};
        const wanted = k => seen[k] ??= (p => L.reduce((n, o) => n + (o !== e && grown(w, o) ? Math.max(0, worthTo(w, v, o, k, V, L) - p) : 0), 0) + 0.05 * p)(askOf(w, v, t, k, T, L));   // lleva lo que a los vecinos les hace falta: los conoce
        for (const k of Object.keys(X).filter(k => worth(T, k) >= 0.25 * VALUE[k] && worth(T, k) > 0.1).sort((a, b) => wanted(b) - wanted(a)).slice(0, 4)) { const q = take(store, k, Math.min(X[k], room, 5)); if (!q) continue; put(inv, k, q); give(v, e, k, -q); job.bag[k] = q; room -= q; if (room <= 0) break; }
        if (!count(job.bag)) { rest(ctx, e, 'ShopKeep', 2 * HOUR); return 'DONE'; } job.phase = 'bring'; job.label = `Llevando a su tienda ${bundle(job.bag)}`; return toBooth(ctx, e, job, t) ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'store') {
        if (m.path.length) return 'RUNNING'; if (gap(p, at(w, v.storage)) > 4.2) return 'FAIL'; for (const k in job.bag) { const q = take(inv, k, job.bag[k]); put(store, k, q); if (q) give(v, e, k, q); } job.bag = null; forgetShops(v); return 'DONE';
      }
      const into = slipIn(ctx, e, job, t); if (into === null) return 'FAIL'; if (!into) return 'RUNNING'; p.dir = 'down';
      if (job.phase === 'bring') {
        if ((job.t = (job.t ?? 0) + 1) % 14) { job.act = 'pat'; return 'RUNNING'; } const k = Object.keys(job.bag)[0]; if (k) { put(box, k, take(inv, k, Math.min(job.bag[k], countOf(inv, k)))); delete job.bag[k]; } if (count(job.bag)) return 'RUNNING';
        job.bag = null; job.act = null; job.phase = 'mind'; { const L = folkIn(w, v); price(w, v, t, view(w, v, L), L); } return 'RUNNING';
      }
      if (job.phase === 'mind') {
        const empty = !count(box.items); --job.left; if (!(((job.left <= 0 || !isOpen(tick)) && !waits(w, t)) || grid.storm || empty || n.hunger < 0.3 || (n.thirst ?? 1) < 0.3 || n.energy < 0.16 || (n.warm ?? 1) < 0.25)) {
          if (tick >= (job.look ?? 0)) { job.look = tick + 60 + Math.floor(ctx.rng() * 60); job.gaze = Math.floor(ctx.rng() * 4); { const L = folkIn(w, v); price(w, v, t, view(w, v, L), L); } job.label = `Atendiendo su tienda: vende ${bundle(box.items)}`; if (tick % 3 === 0) practice(ctx, e, 'trade', 0.002); }
          if (job.gaze > 1) { p.dir = 'side'; p.face = job.gaze > 2 ? 1 : -1; } job.act = null; st.slow = (st.slow ?? 0) + 1; if (st.slow % HOUR === 0 && !waits(w, t)) { for (const k in box.items) shift(st, k, 0.95); job.look = tick; } return 'RUNNING';   // pasa una hora y nadie se lo lleva: lo va bajando
        }
        if (empty) { job.label = 'Vendió todo'; return 'DONE'; } if (isOpen(tick) && !grid.storm && job.left > 0) return 'DONE';   // va a comer o a tomar agua y vuelve: lo deja ahí
        for (const k in box.items) shift(st, k, 0.92);                     // lo que no se vendió, mañana más barato
        if (!stale(st)) { job.label = 'Tapando lo que quedó hasta mañana'; return 'DONE'; }
        job.phase = 'pack'; job.t = 0; job.label = 'Cerrando su tienda';
      }
      if (job.phase === 'pack') {
        if ((job.t = (job.t ?? 0) + 1) < 30) { job.act = 'pat'; return 'RUNNING'; } job.act = null; job.bag = {}; for (const k in box.items) { const q = put(inv, k, box.items[k]); box.items[k] -= q; if (q) { job.bag[k] = q; } if (!box.items[k]) delete box.items[k]; } st.swapAt = st.slow ?? 0;
        if (!count(job.bag)) { for (const k of Object.keys(inv.items)) { job.bag[k] = countOf(inv, k); } if (!count(job.bag)) return 'DONE'; } job.phase = 'store'; job.label = `Llevando al almacén ${bundle(job.bag)}`; return this.toStore(ctx, e, job) ? 'RUNNING' : 'FAIL';
      }
      return 'FAIL';
    },
    // Al vecino que anda cerca y le sobra algo que se vende bien, se lo compra para revender.
    resell(ctx, e, v, t, L, T) {
      const { w, tick } = ctx, p = at(w, e), V = { T, n: L.length }; let left = 2;
      for (const o of L) {
        if (left <= 0) return; if (o === e || !grown(w, o) || w.get(o, 'Brain').asleep || w.get(o, 'Brain').inside || gap(at(w, o), p) > 16 || shopOfOne(w, v, o) != null || opinion(w, o, e) < -0.3) continue; const X = extras(w, v, o, L); let b = null;
        for (const k in X) { const q = Math.min(4, X[k]), pay1 = worthTo(w, v, o, k, V, L, -q) * 1.15, g = askOf(w, v, t, k, T, L) * 0.8 - pay1; if (q >= 2 && g > 0 && (!b || g * q > b.g)) b = { k, q, g: g * q, cost: Math.max(0.5, half(pay1 * q)) }; }
        if (!b || b.cost > cash(v, e) + Math.max(0, acct(v, e).c + DEBT * clamp(0.5 + opinion(w, o, e), 0.15, 1))) continue;
        give(v, o, b.k, -b.q); give(v, e, b.k, b.q); pay(v, e, o, b.cost); bond(w, o, e, 0.02); const what = `${b.q} de ${ITEM_NAMES[b.k] ?? b.k} por ${coins(b.cost)}`; note(w, o, tick, 'sell', e, what); note(w, e, tick, 'buy', o, `${what}, para revender`); tick1(v, tick); left--;
      }
    },
    end(ctx, e, job) {
      const { w, tick, village: v } = ctx, t = job.booth, st = t != null && w.has(t, 'Structure') ? S(w, t) : null; job.act = null; if (st?.keeper === e) st.keeper = null; if (job.left <= 0) rest(ctx, e, 'ShopKeep', 3 * HOUR);
      if (job.seat && w.has(e, 'Position')) { const p = at(w, e), [x, y] = tile(p); if (ctx.grid.blocked[y * ctx.grid.w + x]) for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) if (ctx.grid.passable(x + dx, y + dy)) { p.x = x + dx + 0.5; p.y = y + dy + 0.5; break; } }
    },
  },
  // Va a comprar: camina hasta el mostrador, mira, regatea y paga.
  ShopVisit: {
    label: 'Yendo a comprar',
    start(ctx, e, job) {
      const { w, grid, village: v } = ctx, t = job.on = w.get(e, 'Brain').shopEye?.t ?? null; job.t = 0; job.ok = false; if (t == null || !isShop(w, t)) return; job.label = `Yendo a comprar a la ${S(w, t).name.toLowerCase().replace(/ de (.)/, (_, c) => ` de ${c.toUpperCase()}`)}`;
      const f = frontOf(w, grid, t); job.ok = !!f && walk(ctx, e, f); if (!job.ok) rest(ctx, e, 'ShopVisit', 2 * HOUR);
    },
    step(ctx, e, job) {
      const { w, tick, village: v } = ctx, t = job.on; if (!job.ok || !v?.own || !isShop(w, t) || ++job.t > 1500) return 'FAIL'; if (w.get(e, 'Mover').path.length) return 'RUNNING';
      const o = keeperIn(w, t), p = at(w, e), q = at(w, t), st = S(w, t); if (gap(p, q) > 3) return 'FAIL'; if (o == null) { rest(ctx, e, 'ShopVisit', HOUR); return 'FAIL'; }
      if (Math.abs(q.x - p.x) > 0.7) { p.dir = 'side'; p.face = Math.sign(q.x - p.x); } else p.dir = 'up'; job.left ??= 80; job.act = job.left < 26 ? 'reach' : null; job.phase = job.left < 26 ? 'pay' : 'look'; job.label = job.left > 45 ? 'Mirando qué hay en la tienda' : `Regateando con ${nameOf(w, o)}`; if (--job.left > 0) return 'RUNNING';
      const L = folkIn(w, v), d = offer(w, v, e, t, L, { T: view(w, v, L), n: L.length }); w.get(e, 'Brain').shopEye = null;
      eased(w, e, 'ShopVisit'); if (!d) { rest(ctx, e, 'ShopVisit', 4 * HOUR); note(w, e, tick, 'dear', o); nudge(w, e, 'market', -0.01); return 'DONE'; }   // le pareció caro, o justo se lo llevó otro
      const box = w.get(t, 'Inventory'), n = take(box, d.k, d.n), put1 = pay(v, e, o, d.cost); if (!countOf(box, d.k)) { delete box.items[d.k]; delete st.ask[d.k]; shift(st, d.k, 1.12); }   // se le terminó: la próxima pide más
      let left = n; const N = w.get(e, 'Needs'); while (left > 0 && MEAL[d.k] && N.hunger < 0.7) { ate(w, e, d.k); N.hunger = Math.min(1, N.hunger + MEAL[d.k]); left--; } if (left) put(w.get(e, 'Inventory'), d.k, left);   // si tiene hambre, lo come ahí; el resto se lo lleva
      const what = `${n} de ${ITEM_NAMES[d.k] ?? d.k} por ${put1 >= d.cost ? coins(put1) : put1 ? `${coins(put1)} y ${coins(d.cost - put1)} a cuenta` : `${coins(d.cost)} a cuenta`}`; note(w, e, tick, 'buy', o, what); note(w, o, tick, 'sell', e, what); bond(w, e, o, 0.03); bond(w, o, e, 0.04);
      st.sales = (st.sales ?? 0) + 1; st.deals = st.sales; st.took = (st.took ?? 0) + d.cost; st.lastSale = tick; st.slow = 0; st.swapAt = 0; tick1(v, tick); tick1(v, tick, 'shop'); if (put1) { burst(q.x, q.y - 0.6, 'spark', () => hash(tick, e, 843)); tick1(v, tick, 'paid'); } nudge(w, o, 'market', 0.02); nudge(w, e, 'market', 0.01); practice(ctx, o, 'trade', 0.02); rest(ctx, e, 'ShopVisit', 3 * HOUR); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },
};
export function shopThought(w, e) {
  const j = w.get(e, 'Brain').job; if (j.type === 'OpenShop') return 'Si a mí me sobra, a otro le falta.'; if (j.type === 'ShopVisit') return j.phase === 'pay' ? 'Un poco menos y lo llevo.' : 'A ver qué tiene hoy, y a cuánto.';
  return { load: '¿Qué me llevo para vender hoy?', bring: 'Lo lindo, adelante.', pack: 'Por hoy está. Mañana lo dejo más barato.', store: 'Esto vuelve conmigo.' }[j.phase] ?? '¿Pasará alguien por acá?';
}

// ---- cada pueblo, de tanto en tanto ----
export function shopSystem(w, grid, root, tick) {
  if (!root || tick % 100 !== 70) return;
  for (const v of allVillages(root)) {
    if (!v.shops?.length) continue; v.shops = v.shops.filter(t => isShop(w, t) && S(w, t).kind === 'market'); const L = folkIn(w, v), store = storeOf(w, v);
    for (const t of v.shops) {
      const st = S(w, t), e = st.owner; if (st.felled && store) { put(store, 'wood', st.felled); st.felled = 0; } if (e == null) continue; const gone = !L.includes(e) || !live(w, e), sad = formOf(v) !== 'market';
      if (!gone && !sad && (st.slow ?? 0) < 10 * HOUR && tick - (st.lastSale ?? tick) < 6 * TPD) continue; if (!gone && keeperOf(w, t) === e) continue;
      const home = (o, k, n) => { if (!store) return; put(store, k, n); if (v.own && o != null) give(v, o, k, n); }, kin = gone ? (st.kin ?? []).find(o => L.includes(o) && grown(w, o) && shopOfOne(w, v, o) == null) : null, I = w.get(t, 'Inventory');
      if (kin != null && !sad) { own(w, v, t, kin, tick); log(v, tick, `${nameOf(w, kin)} siguió con la tienda que tenían en su casa`, true); continue; }
      for (const k in I.items) if (I.items[k] > 0) home(gone ? null : e, k, I.items[k]); I.items = {};   // lo que quedó vuelve al almacén
      st.owner = null; st.keeper = null; st.ask = {}; st.name = 'Tienda cerrada'; if (!gone) { eco(w, e).noShop = tick + 4 * TPD; log(v, tick, sad ? `${nameOf(w, e)} cerró su tienda: ahora en el pueblo las cosas son de otra manera` : `${nameOf(w, e)} cerró su tienda: nadie le compraba`); if (!sad) nudge(w, e, 'market', -0.05); } forgetShops(v);
    }
    for (const t of v.shops) { const st = S(w, t); if (st.owner != null) st.kin = houseOf(w, st.owner, L).filter(o => grown(w, o)); }
  }
}
// En la ficha del pueblo.
export function shopRows(w, v) {
  const A = shopsIn(w, v), on = A.filter(t => S(w, t).owner != null); if (!A.length) return [];
  const best = on.reduce((a, t) => ((S(w, t).took ?? 0) > (a ? S(w, a).took ?? 0 : 0) ? t : a), null); return [['chest', on.length ? on.map(t => S(w, t).name.replace('Tienda de ', '')).join(', ') : 'ninguna abierta', on.length === 1 ? 'Tiene tienda:' : 'Tienen tienda:'], ...(best ? [['star', `${S(w, best).name}, ${coins(S(w, best).took)} en ${S(w, best).sales} ${S(w, best).sales === 1 ? 'venta' : 'ventas'}`, 'La que más vende:']] : [])];
}
