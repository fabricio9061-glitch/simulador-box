// El comercio entre pueblos y reinos, por tierra y por mar.
// · Una vez por día cada pueblo mira qué le sobra, qué le falta y con quién podría cambiarlo (market.js dice cuánto vale cada cosa para cada uno).
//   Nadie adivina lo que hay en un almacén ajeno: se sabe por el último que fue o vino (village.market), y a un pueblo desconocido se va a ver.
// · Si vale la pena y alguien se anima, sale. Va el que quiere: los curiosos, los que se dan con la gente, los que ya saben regatear.
// · El viaje lo lleva cada comerciante (Brain.trade, se guarda con la partida): cargar, ir, buscar con quién hablar, cambiar y volver. Los pasos, en
//   ai/jobs/trade-jobs.js. village.caravan es solo el aviso de que hay uno afuera.
// · Por mar va el barco de carga (o el bote de cuero de la isla de hielo). Si allá hay muelle, amarra; si no, arrima en la playa.
// · Comerciar hace que dos reinos se quieran más. Con tres cambios son socios: discuten menos y al rey le cuesta ir a la guerra.
import { custom } from './customs.js?v=950';
import { newsDeal } from './tidings.js?v=950';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf, take } from '../entities/inventory.js';
import { findPath } from '../ai/pathfinding.js';
import { AFOOT } from './ford.js';
import { mindOf } from '../ai/mind.js';
import { allVillages, factionOf } from './kingdoms.js';
import { capitalOf, sameRealm } from './realm.js?v=950';
import { relation } from './diplomacy.js';
import { nameOf } from './family.js';
import { skill } from './skills.js';
import { BOATS, berthAt, dockWater, seaMask, seaRoute } from './fishing.js';
import { berthFree, berthsTaken, boatOf, seaworthy, riderOf } from './umiak.js?v=950';
import { canBuild, tendBoats } from './envoy-boat.js?v=950';
import { stallOf, stockOf } from './stall.js?v=950';
import { asGift, closeSide, lots, sold, sums } from './ventures.js?v=950';
import { starting } from './race-start.js?v=950';
import { herdWorth, pickHerd } from './drive.js?v=950';
import { bargain, bundle, count, FOOD, pack, PARTNERS, refuses, spare, townView, VALUE } from './market.js';

export const LOAD = 8, HOLD = 16;                                                    // lo que entra en el barco (lo que se lleva a pie es lo que carga cada uno: 8, o 16 con cesta)
const TPD = TICKS_PER_DAY, WALK = 0.045, STALE = 8 * TPD;                  // lo que se vio hace más que esto ya no sirve de mucho
const id = v => v.id ?? 0;
export const storeOf = (w, v) => (v?.storage != null ? w.get(v.storage, 'Inventory') : null);
export const log = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); if (v.log.length > 30) v.log.shift(); };
const tileOf = (w, e) => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; };
export const folk = (w, v) => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === id(v) && !w.has(e, 'Carcass'));
// ¿Ya es un pueblo con quien comerciar? El que recién llega, con sus cosas en el suelo, todavía no (en la isla de hielo viven así).
// El de otra raza, cuando terminó su primera obra (world/race-start.js).
export const settled = (w, v) => !!v.center && !!storeOf(w, v) && (v.race ? !starting(w, v) : w.get(v.storage, 'Structure')?.kind !== 'stash' || !!v.ice) && !v.evac;

// ---- cómo se llevan (los tratos son entre reinos) ----
export const tieOf = (root, v, u) => (sameRealm(v, u) ? null : relation(capitalOf(root, v), id(capitalOf(root, u))));
export const atWarWith = (root, v, u) => tieOf(root, v, u)?.state === 'war';
export const partners = r => (r?.trades ?? 0) >= PARTNERS;

// ---- el camino ----
// El bote de cuero se sube a la playa: que entre entero, sin quedar encima de un árbol, una mata o una casa.
export const roomy = (grid, x, y) => { for (let b = -1; b <= 1; b++) for (let a = -2; a <= 2; a++) { const i = (y + b) * grid.w + x + a; if (grid.tree[i] || grid.blocked[i] || grid.berries?.[i] > 0) return false; } return true; };
// Una orilla donde arrimar cerca del pueblo: tierra firme con mar abierto al lado, desde donde se llegue caminando al almacén.
export function shores(w, grid, u, kind) {
  const water = BOATS[kind].water, sea = seaMask(grid), W = grid.w, [cx, cy] = u.center, to = tileOf(w, u.storage), L = [], deep = kind === 'umiak' ? 1 : 2;
  for (let y = Math.max(2, cy - 45); y <= Math.min(grid.h - 3, cy + 45); y++) for (let x = Math.max(2, cx - 45); x <= Math.min(W - 3, cx + 45); x++) {
    if (!grid.passable(x, y) || grid.blocked[y * W + x]) continue;
    for (const [dx, dy] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) {
      let ok = true; for (let k = 1; k <= deep + 1 && ok; k++) { const i = (y + dy * k) * W + x + dx * k; ok = grid.inside(x + dx * k, y + dy * k) && !!sea[i] && water.includes(grid.map.bio[i]); }
      if (ok) { L.push([Math.hypot(x - to[0], y - to[1]) + (kind === 'umiak' && !roomy(grid, x, y) ? 25 : 0), x, y, x + dx * deep, y + dy * deep]); break; }
    }
  }
  return L.sort((a, b) => a[0] - b[0]);
}
// not: el barco que pregunta. Donde ya hay otro amarrado, descargando o subido a la playa no se arrima nadie.
const still = (w, not) => [...w.query('Boat', 'Position')].filter(b => b !== not && !w.get(b, 'Boat').path.length).map(b => w.get(b, 'Position'));
const clearOf = (L, [x, y]) => !L.some(q => Math.abs(q.x - x - 0.5) < 3.4 && Math.abs(q.y - y - 0.5) < 2);
export function landing(w, grid, u, kind, from, not = null) {
  const to = tileOf(w, u.storage), tried = [], full = berthsTaken(w, not), busy = still(w, not);
  if (u.port != null && w.has(u.port, 'Structure')) { const [x, y] = tileOf(w, u.port), at = berthAt(grid, x, y, kind), way = at && (not == null || clearOf(busy, at)) && seaRoute(grid, from, at, kind); if (way) return { land: [x, y], water: at, len: way.length, pier: true }; }
  for (const [, x, y, a, b] of shores(w, grid, u, kind)) {
    if (tried.length >= 4) break; if (!berthFree(full, x, y) || !clearOf(busy, [a, b]) || tried.some(t => Math.hypot(t[0] - x, t[1] - y) < 7)) continue;
    tried.push([x, y]);
    if (!findPath(grid, x, y, to[0], to[1], { adjacent: true, maxNodes: 8000 })) continue;
    const way = seaRoute(grid, from, [a, b], kind); if (way) return { land: [x, y], water: [a, b], len: way.length };
  }
  return null;
}
// Ya cerca de la costa: si en el lugar adonde iba hay otro (salió hace días, cuando estaba libre), busca otro donde arrimar. S: T.sea. true: cambió.
export function reberth(w, grid, u, S, tick) {
  const bt = w.get(S.ship, 'Boat'), p = w.get(S.ship, 'Position'); if (!u || tick % 20 || !bt.path.length || bt.path.length > 14 || (S.moved ?? 0) > 3 || (clearOf(still(w, S.ship), S.water) && (S.pier || berthFree(berthsTaken(w, S.ship), ...S.land)))) return false;
  S.moved = (S.moved ?? 0) + 1; const L = landing(w, grid, u, bt.kind, [Math.floor(p.x), Math.floor(p.y)], S.ship); if (!L) return false; S.land = L.land; S.water = L.water; S.pier = L.pier; return true;
}
// Dónde armaría v un bote para ir a u: una orilla suya con lugar, lejos de lo construido, desde donde se llegue por agua. Si ya hay uno empezado, ahí.
function mooring(w, grid, v, u) {
  const b = boatOf(w, v), bt = b != null && w.get(b, 'Boat'), to = tileOf(w, v.storage), tried = [], full = berthsTaken(w, b), built = [...w.query('Structure', 'Position')].map(e => w.get(e, 'Position'));
  const L = bt ? [[0, ...bt.land, ...bt.home]] : shores(w, grid, v, 'umiak').filter(([, x, y]) => roomy(grid, x, y) && !grid.built[y * grid.w + x] && !grid.farm?.[y * grid.w + x] && berthFree(full, x, y) && !built.some(p => Math.abs(p.x - x - 0.5) < 4 && Math.abs(p.y - y - 0.5) < 3.5));
  for (const [, x, y, a, c] of L) {
    if (tried.length >= 3) break; if (tried.some(t => Math.hypot(t[0] - x, t[1] - y) < 9)) continue; tried.push([x, y]);
    if (!findPath(grid, x, y, to[0], to[1], { adjacent: true, maxNodes: 8000 })) continue;
    const sea = landing(w, grid, u, 'umiak', [a, c]); if (sea) return { ...sea, build: { land: [x, y], home: [a, c] } };
  }
  return null;
}
const cargoOf = (w, v) => { for (const b of w.query('Boat')) { const bt = w.get(b, 'Boat'); if (bt.kind === 'cargo' && (bt.village ?? 0) === id(v)) return b; } return null; };
const skiffOf = (w, v) => { const b = boatOf(w, v); return b != null && seaworthy(w.get(b, 'Boat')) ? b : null; };
const skiffIdle = (w, b) => { const bt = w.get(b, 'Boat'); return bt.ashore && !bt.at && bt.crew == null && bt.out == null && riderOf(w, b) == null ? b : null; };
// De qué lado del mar sale v: el muelle o el lugar donde guardan el bote.
export function harbor(w, grid, v) {
  const s = skiffOf(w, v); if (v.ice || (s != null && cargoOf(w, v) == null)) return s != null ? { kind: 'umiak', from: w.get(s, 'Boat').home } : null;   // el de cuero, o el que se armó un enviado (envoy-boat.js)
  if (v.port == null || !w.has(v.port, 'Structure')) return null;
  const [x, y] = tileOf(w, v.port), from = berthAt(grid, x, y, 'cargo') ?? dockWater(grid, x, y); return from ? { kind: 'cargo', from } : null;
}
// Cómo se va de v a u: a pie, por mar, o de las dos formas. Buscar el camino cuesta, así que se recuerda dos días y se pregunta uno nuevo por vez.
export function waysTo(w, grid, v, u, tick, budget) {
  const H = harbor(w, grid, v), key = `${H?.kind}|${H?.from}|${v.center}|${u.center}|${u.port}`, memo = (v.ways ??= {}), W = memo[id(u)];
  if (W && W.key === key && tick - W.at < 2 * TPD) return W;
  if (budget.n-- <= 0) return W?.key === key ? W : null;
  const [x, y] = tileOf(w, v.storage), [a, b] = tileOf(w, u.storage), near = [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(t => grid.passable(...t)) ?? [x, y];
  const path = !!v.ice === !!u.ice ? findPath(grid, near[0], near[1], a, b, { adjacent: true, maxNodes: 20000, wade: AFOOT }) : null;   // a la isla de hielo no se llega caminando: ni se busca
  const sea = H ? landing(w, grid, u, H.kind, H.from) : null;
  return (memo[id(u)] = { key, at: tick, land: path?.length ?? null, sea, canoe: !path && !v.ice && H?.kind !== 'umiak' && cargoOf(w, v) == null && (v.race || u.race) ? mooring(w, grid, v, u) : null });   // canoe: si no hay en qué cruzar, dónde se podría armar un bote
}
// Un barco del pueblo que esté en casa y sin nadie.
export function idleShip(w, v) {
  const s = skiffOf(w, v); if (v.ice || (s != null && cargoOf(w, v) == null)) return s != null ? skiffIdle(w, s) : null;
  for (const b of w.query('Boat')) { const bt = w.get(b, 'Boat'); if (bt.kind === 'cargo' && (bt.village ?? 0) === id(v) && bt.crew == null && bt.out == null && w.has(bt.dock, 'Structure')) return b; }
  return null;
}

// Cómo iría un enviado: a pie si se puede; si no, en un barco que esté en casa, o en uno que se arma él mismo. null: no hay cómo.
const SEAFAR = 260;
export function passage(w, v, W, far) {
  if (!W) return null; if (W.land != null && W.land <= far) return { len: W.land, sea: null };
  if (W.sea && W.sea.len <= SEAFAR && (cargoOf(w, v) != null || skiffOf(w, v) != null)) { const ship = idleShip(w, v); return ship != null ? { len: W.sea.len, sea: { ship, ...W.sea } } : null; }
  if (W.canoe && !w.has(boatOf(w, v) ?? -1, 'Boat') && !berthFree(berthsTaken(w), ...W.canoe.build.land)) { W.at = -1e9; return null; }   // ese lugar de la orilla se ocupó: que busque otro
  return W.canoe && W.canoe.len <= SEAFAR && canBuild(w, v) ? { len: W.canoe.len, sea: { ship: null, ...W.canoe } } : null;
}

// ---- lo que se sabe de los demás ----
export function learn(w, v, u, tick) {                                     // alguien de v vio el almacén de u
  if (!storeOf(w, u)) return;
  (v.market ??= {})[id(u)] = { at: tick, p: folk(w, u).length, items: Object.fromEntries(Object.entries(stockOf(w, u)).filter(([, n]) => n > 0)), ...(stallOf(w, u) != null && { stall: 1 }) };
}
export const viewOf = (w, v) => townView(w, v, folk(w, v).length, stockOf(w, v));

// ---- quién va ----
// Donde cada cosa tiene dueño, al que le sobra lo suyo le tira más ir a venderlo.
const gainful = (w, v, e) => { const G = v.own?.[e]?.g; return G ? Math.min(0.2, Object.entries(G).reduce((n, [k, q]) => n + q * (VALUE[k] ?? 0), 0) / 100) : 0; };
export function volunteer(w, v, people, sea, rng, tick) {
  let who = null, bw = 0.5 - 0.12 * custom(v, 'trade');
  for (const e of people) {
    const b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
    if (lifeStage(w, e) !== 'adult' || ['Soldier', 'Leader', 'Sick', 'Pregnancy', 'Healer', 'Grief'].some(k => w.has(e, k)) || v.head === e || b.trade || b.envoy || b.tie || b.march || b.captive || b.walk || b.canoe != null || b.trip || b.leave?.go || w.get(e, 'Mood')?.break || w.get(e, 'Mover')?.swim || w.get(e, 'Mover')?.aloft
      || n.energy < 0.4 || n.hunger < 0.3 || (n.warm ?? 1) < 0.35 || w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.7 || (v.trek?.members ?? []).includes(e) || (sea && v.ice && !b.ice?.bote)) continue;   // nadie sale de viaje cansado, herido ni de duelo
    const m = mindOf(w, e), s = 0.35 * m.curious + 0.25 * m.social + 0.2 * m.bold + 0.15 * m.active + 0.5 * skill(w, e, 'trade') + gainful(w, v, e) - (b.tradeAt && tick - b.tradeAt < 2 * TPD ? 0.2 : 0) + rng() * 0.25;   // el que acaba de volver prefiere quedarse
    if (s > bw) { bw = s; who = e; }
  }
  return who;
}

export function tradeSystem(w, root, rng, tick, grid = null) {
  if (!root || !grid) return;
  if (tick % 50 === 0) upkeep(w, root, tick, grid);
  const day = tick % TPD, late = day >= TPD / 2, t = day - (late ? TPD / 2 : TPD / 4), towns = allVillages(root), v = t >= 0 && t % 20 === 0 && (late || t < TPD / 4) ? towns[t / 20] : null;   // a media mañana, un pueblo a la vez. El que pasa hambre vuelve a pensarlo al mediodía
  if (!v || (late && !v.lowFood) || !settled(w, v)) return;
  if (!v.caravan) plan(w, grid, root, towns, v, rng, tick);
}

function plan(w, grid, root, towns, v, rng, tick) {
  const people = folk(w, v), A = { ...townView(w, v, people.length), sell: sums(lots(w, v)) }, budget = { n: 3 }, harborAt = harbor(w, grid, v), ship = idleShip(w, v); let best = null; v.seaTrade = false;
  for (const u of towns) {
    if (u === v || !settled(w, u) || atWarWith(root, v, u)) continue;
    const W = waysTo(w, grid, v, u, tick, budget); if (!W) continue;
    if (W.sea && (harborAt?.kind === 'cargo' || (!v.ice && v.port != null))) v.seaTrade = true;            // hay con quién: vale la pena hacer un barco de carga (workshops.js)
    const byFoot = W.land == null ? Infinity : W.land / WALK, bySea = W.sea && ship != null ? W.sea.len / BOATS[harborAt.kind].speed + 500 : Infinity, sea = bySea < byFoot * 1.6;   // en el barco entra más
    const time = Math.min(byFoot, sea ? bySea : Infinity); if (time > 1.2 * TPD) continue;
    const bad = v.lostWay?.[id(u)]; if (bad != null && tick - bad < 4 * TPD) continue;   // hace poco uno no volvió: por un tiempo nadie quiere ir para allá
    const kin = sameRealm(v, u), r = tieOf(root, v, u), M = kin ? { at: tick, p: folk(w, u).length, items: storeOf(w, u).items } : v.market?.[id(u)];   // entre pueblos del mismo reino se mandan avisar
    const known = M && tick - M.at < STALE, cap = sea ? HOLD : LOAD, want = v.wish && v.wish.from === id(u) && v.wish.until > tick ? v.wish.item : known && v.lowFood ? foodFor(A, townView(w, u, M.p, M.items)) : null, hunger = want && v.wish?.item !== want;   // con hambre, sale a cambiar lo que le sobra por comida del que la tiene (v879)
    const B = known ? townView(w, u, M.p, M.items) : null; let bag = pack(A, B, cap); if (want && count(bag) < 3) bag = pack(A, null, cap); const herd = sea || u.race ? [] : pickHerd(w, grid, v, u); if (count(bag) < 3 && !want && !herd.length) continue; if (hunger && !count(bag) && !herd.length && !kin) continue;   // sin nada para dar no le van a dar nada
    let s = -time / TPD * 2 + rng() + custom(v, 'trade');
    if (B) { const d = bargain(A, B, bag, cap, { want, gift: kin && asGift(v) }); s += (d.gain + (kin ? d.gainB * 0.6 : 0)) * (1 - (tick - M.at) / STALE * 0.5) * 0.5; }
    else s += 2 + (r?.trades ? 0 : 1);                                    // ir a conocerlos, o a ver cómo andan
    if (want) s += hunger ? 1.5 * v.lowFood : 4;
    if (herd.length) s += Math.min(3, herdWorth(w, grid, u, herd) * 0.08);   // allá hay corral con lugar y acá sobran animales
    if (M?.stall) s += 0.5;                                                // allá hay un puesto: se sabe adónde ir y suele haber alguien atendiendo
    if (r) s += r.opinion + (r.state === 'ally' ? 0.5 : 0);
    if (s > (best?.s ?? 1.5)) best = { u, s, sea, W, herd: herd.length, want, kin, known: !!known, bag };
  }
  if (!best) return;
  if (people.length < (v.ice ? 3 : 4)) return;                             // en un pueblo de tres o cuatro, que uno falte dos días lo frena todo (v454)
  const e = volunteer(w, v, people, best.sea, rng, tick); if (e == null) return;   // nadie tuvo ganas: otro día será
  const { u } = best;
  w.get(e, 'Brain').plan = null;                                            // lo que pensaba hacer hoy queda para otro día
  w.get(e, 'Brain').trade = { from: id(v), to: id(u), phase: 'load', bag: {}, got: {}, food: {}, at: tick, want: best.want, gift: best.kin && asGift(v), ...(best.herd && { beasts: 1 }), sea: best.sea ? { ship, ...best.W.sea } : null };
  if (best.sea) w.get(ship, 'Boat').out = e;
  v.caravan = { trader: e, to: id(u), sea: best.sea, want: best.want, at: tick };
}
// La comida que más le sobra al otro, para el que pasa hambre.
function foodFor(A, B) { let k = null, s = 2; for (const q of FOOD) { const n = refuses(A, q) ? 0 : spare(B, q) * VALUE[q]; if (n > s) { s = n; k = q; } } return k; }
export const poor = (w, v) => { const T = viewOf(w, v); return !Object.keys(VALUE).some(k => spare(T, k) > 0); };   // no tiene nada que le sobre
// Lo que carga se decide recién frente al almacén, con lo que hay en ese momento.
export function loadFor(w, root, v, u, T, cap, sell = null) {              // sell: lo que se puede llevar, si cada cosa tiene dueño (ventures.js)
  const A = { ...viewOf(w, v), sell }, kin = sameRealm(v, u), M = v.market?.[id(u)], live = kin || (M && T.at - M.at < STALE);
  const bag = pack(A, live ? townView(w, u, kin ? folk(w, u).length : M.p, kin ? stockOf(w, u) : M.items) : null, cap);
  return T.want && count(bag) < 3 ? pack(A, null, cap) : bag;
}

// Avisos que quedaron viejos: el que salió ya no está, o se fue a vivir a otro lado. Y los barcos que quedaron solos vuelven con la corriente.
function upkeep(w, root, tick, grid) {
  tendBoats(w, grid, allVillages(root), tick);
  for (const v of allVillages(root)) {
    const c = v.caravan; if (!c) continue;
    const T = w.has(c.trader, 'Person') && w.has(c.trader, 'Health') && !w.has(c.trader, 'Carcass') ? w.get(c.trader, 'Brain')?.trade : null;
    if (T) continue;
    if (!w.has(c.trader, 'Person') || w.has(c.trader, 'Carcass')) {
      const u = allVillages(root).find(t => id(t) === c.to); (v.lostWay ??= {})[c.to] = tick;
      if (u && c.left) log(v, tick, `El que había ido a comerciar a ${factionOf(u).name} no volvió`);
    }
    v.caravan = null;
  }
  for (const b of w.query('Boat')) {
    const bt = w.get(b, 'Boat'); if (bt.out == null) continue;
    if (w.has(bt.out, 'Health') && [w.get(bt.out, 'Brain')?.trade, w.get(bt.out, 'Brain')?.envoy].some(T => T?.sea?.ship === b)) { bt.lone = null; continue; }
    if (bt.kind !== 'cargo') { bt.out = null; continue; }                  // el de cuero ya tiene quien lo cuide (umiak.js)
    if (bt.lone == null) { bt.lone = tick; bt.path = []; bt.moving = false; bt.crew = null; }   // sin nadie al timón queda a la deriva
    if (tick - bt.lone < TPD * 0.5) continue;
    const p = w.get(b, 'Position'), v = allVillages(root).find(t => id(t) === (bt.village ?? 0)), away = Math.hypot(p.x - bt.home[0] - 0.5, p.y - bt.home[1] - 0.5) > 2;
    p.x = bt.home[0] + 0.5; p.y = bt.home[1] + 0.5; bt.out = null; bt.lone = null; bt.path = [];
    if (v && away) log(v, tick, 'La corriente trajo de vuelta el barco de carga, vacío');
  }
}

// Lo que acordarían e (de v) y host (de u), sin mover nada.
export function agree(w, root, v, u, T, room, tilt, host = null) {
  const gift = sameRealm(v, u) && asGift(v); return bargain(viewOf(w, v), { ...viewOf(w, u), sell: sums(lots(w, u, host, gift)) }, T.bag, room, { want: wantOf(w, u, T), gift, tilt });
}
const wantOf = (w, u, T) => (T.want && (stockOf(w, u)[T.want] ?? 0) > 2 ? T.want : null);
// El trato, frente al almacén de u o en su puesto (stall): ahí lo que se da queda en el mostrador, y lo que se lleva sale del mostrador o de las manos
// de host, que fue a buscarlo al almacén. Mueve las cosas de verdad y lo anota de los dos lados. d: lo que ya acordaron (agree).
export function closeDeal(w, root, v, u, T, room, e, host, tick, tilt, d = agree(w, root, v, u, T, room, tilt, host), stall = null) {
  const L = lots(w, u, host, sameRealm(v, u) && asGift(v)), mine = storeOf(w, v), here = stall != null ? w.get(stall, 'Inventory') : storeOf(w, u), hands = w.get(host, 'Inventory'), want = wantOf(w, u, T);
  for (const [k, n] of Object.entries(d.give)) { T.bag[k] -= n; if (T.bag[k] <= 0) delete T.bag[k]; here.items[k] = (here.items[k] ?? 0) + n; }
  for (const [k, n] of Object.entries(d.get)) {
    let q = take(here, k, n); if (stall != null && q < n) q += take(hands, k, Math.min(n - q, countOf(hands, k)));
    d.get[k] = q; T.got[k] = (T.got[k] ?? 0) + q;
  }
  sold(T, d.give); closeSide(w, u, host, L, d, tick);
  if (stall != null) { const st = w.get(stall, 'Structure'); if (count(d.give) + count(d.get)) st.deals = (st.deals ?? 0) + 1; if (count(d.give)) st.due = true; }   // due: hay algo que llevar al almacén
  learn(w, v, u, tick); if (mine) learn(w, u, v, tick);                    // charlando, cada uno se entera de cómo anda el otro
  const done = count(d.give) + count(d.get) > 0; if (!done) return d;
  if (want && d.get[want]) { v.wish = null; if (u.order?.by === id(v)) u.order = null; }
  v.deals = [...(v.deals ?? []), { to: id(u), give: d.give, get: d.get, at: tick, ...(T.sea && { sea: 1 }) }].slice(-12);   // para la ficha de los reinos (ties.js)
  const a = capitalOf(root, v), b = capitalOf(root, u);
  if (a !== b) {
    const r1 = relation(a, id(b)), r2 = relation(b, id(a));
    r1.opinion = r2.opinion = r1.opinion + 0.08 * (1 - Math.max(0, r1.opinion)); r1.met ??= tick; r2.met ??= tick; r1.trades = r2.trades = Math.max(r1.trades ?? 0, r2.trades ?? 0) + 1;
    for (const r of [r1, r2]) r.tradeAt = tick; newsDeal(w, root, v, u, e, host, tick);   // en cada pueblo se va sabiendo de boca en boca (tidings.js)
    if (r1.trades === 1) for (const t of [v, u]) log(t, tick, `${factionOf(v).name} y ${factionOf(u).name} comerciaron por primera vez`, true);
    if (r1.trades === PARTNERS) for (const t of [v, u]) log(t, tick, `${factionOf(a).name} y ${factionOf(b).name} ya son socios: van y vienen a comerciar`, true);
  }
  const text = !count(d.get) ? `${nameOf(w, e)}, de ${factionOf(v).name}, dejó ${bundle(d.give)} en ${factionOf(u).name}` : !count(d.give) ? `${nameOf(w, e)}, de ${factionOf(v).name}, se llevó ${bundle(d.get)} de ${factionOf(u).name}`
    : `${nameOf(w, e)}, de ${factionOf(v).name}, cambió ${bundle(d.give)} por ${bundle(d.get)} en ${factionOf(u).name}`;
  for (const t of [v, u]) log(t, tick, text);
  return d;
}
