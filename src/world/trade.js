import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { allVillages, factionOf } from './kingdoms.js';
import { relation } from './diplomacy.js';
import { nameOf } from './family.js';
import { dockWater, seaRoute } from './fishing.js';

// Caravanas: una vez por día cada aldea mira qué le sobra. Si un reino vecino que no está en guerra lo necesita,
// manda a un comerciante con 8 unidades a cambiarlas por algo que al otro le sobre (mejor si es lo que a ella le falta).
// El comercio mejora la relación entre los dos reinos, y de tanto ir y venir se forman caminos entre las aldeas.
// Si las dos aldeas tienen muelle y se llega por agua, la aldea arma un barco de carga que lleva el doble (16).
export const LOAD = 8;
const KEEP = 2;                                              // lo que el otro no entrega aunque se lo pidan
const GOODS = ['wood', 'stone', 'iron', 'gold', 'obsidian', 'coal', 'berries', 'wheat', 'bread', 'fish', 'meat', 'wool', 'milk', 'apple', 'orange', 'walnut', 'coconut', 'baobab', 'date', 'oil', 'cotton'];
const store = (w, v) => (v.storage != null ? w.get(v.storage, 'Inventory') : null);
const spare = (inv, k) => countOf(inv, k) - (k === 'wood' || k === 'stone' ? 20 : 12);   // lo que sobra después de una reserva
const short = (inv, k) => countOf(inv, k) < (k === 'wood' || k === 'stone' ? 12 : 8);
const wants = (mine, theirs, k) => short(mine, k) || countOf(mine, k) * 3 < countOf(theirs, k);   // le falta o el otro tiene el triple

const tileOf = (w, e) => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; };
const dockOf = (w, v) => (v.port != null && w.has(v.port, 'Structure') ? v.port : null);   // el muelle sobre el mar
const idleShip = (w, v) => { for (const b of w.query('Boat')) { const bt = w.get(b, 'Boat'); if (bt.kind === 'cargo' && (bt.village ?? 0) === (v.id ?? 0) && bt.crew == null && w.has(bt.dock, 'Structure')) return b; } return null; };
// ¿Se llega por agua del muelle de v al de u? (se calcula una vez por par de muelles)
function bySea(w, grid, v, u) {
  const a = dockOf(w, v), b = dockOf(w, u);
  if (a == null || b == null || !grid) return null;
  const key = `${a}:${b}`, memo = (v.seaRoutes ??= {});
  if (!(key in memo)) {
    const from = dockWater(grid, ...tileOf(w, a)), to = dockWater(grid, ...tileOf(w, b));
    memo[key] = !!(from && to && seaRoute(grid, from, to));
  }
  return memo[key] ? b : null;
}

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }

export function tradeSystem(w, root, rng, tick, grid = null) {
  if (!root || tick % TICKS_PER_DAY !== TICKS_PER_DAY / 4) return;   // a media mañana
  const towns = allVillages(root);
  for (const v of towns) v.seaTrade = towns.some(u => u !== v && relation(v, u.id ?? 0).state !== 'war' && bySea(w, grid, v, u) != null);
  for (const v of towns) {
    if (v.caravan && v.caravan.until > tick && w.has(v.caravan.trader, 'Brain')) continue;
    if (v.caravan) v.lastTrader = { failed: v.caravan.trader };              // no volvió a tiempo: la próxima va otro
    v.caravan = null;
    const mine = store(w, v);
    if (!mine) continue;
    let best = null;
    for (const u of towns) {
      if (u === v || relation(v, u.id ?? 0).state === 'war') continue;
      const theirs = store(w, u);
      if (!theirs) continue;
      const want = v.wish && v.wish.from === (u.id ?? 0) && v.wish.until > tick ? v.wish.item : null;   // vino a buscar algo que falta (royal-needs.js): el otro acepta lo que le ofrezcan
      if (want && countOf(theirs, want) - KEEP >= 3) for (const give of GOODS) {
        const n = Math.min(LOAD, spare(mine, give)); if (give === want || n < 4) continue;
        const score = 5 + rng() + (short(theirs, give) ? 1 : 0) + n / LOAD;
        if (!best || score > best.score) best = { u, give, get: want, score, n };
      }
      for (const give of GOODS) {
        if (spare(mine, give) < LOAD || !wants(theirs, mine, give)) continue;
        for (const get of GOODS) {
          if (get === give || get === want || spare(theirs, get) < LOAD || countOf(mine, get) > 2 * countOf(theirs, get)) continue;   // a cambio, lo que al otro le sobre (mejor si nos falta)
          const score = rng() + (wants(mine, theirs, get) ? 1 : 0) + (relation(v, u.id ?? 0).state === 'ally' ? 0.5 : 0);
          if (!best || score > best.score) best = { u, give, get, score };
        }
      }
    }
    if (!best) continue;
    const pool = [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && e !== v.lastTrader?.failed
      && lifeStage(w, e) === 'adult' && !w.has(e, 'Soldier') && !w.has(e, 'Leader') && !w.has(e, 'Sick') && !w.has(e, 'Pregnancy') && !w.has(e, 'Healer') && w.get(e, 'Needs').energy > 0.4);   // nadie sale de viaje sin dormir
    if (pool.length < 4) continue;                                           // en un pueblo de tres o cuatro, que uno falte dos días lo frena todo (v454)
    const trader = pool[Math.floor(rng() * pool.length)];
    const ship = idleShip(w, v), port = ship != null ? bySea(w, grid, v, best.u) : null;
    const sea = port != null ? { ship, port } : null, load = sea && spare(mine, best.give) >= 2 * LOAD ? 2 * LOAD : best.n ?? LOAD;
    v.caravan = { to: best.u.id ?? 0, give: best.give, get: best.get, trader, until: tick + (sea ? 3 : 2) * TICKS_PER_DAY, load, sea, asked: best.n != null };
    log(v, tick, sea ? `${nameOf(w, trader)} zarpó en el barco de carga hacia ${factionOf(best.u).name}` : `${nameOf(w, trader)} salió en caravana hacia ${factionOf(best.u).name}`);
  }
}

// Al llegar: entrega, recibe y los dos reinos se aprecian un poco más.
export function closeDeal(w, v, u, inv, tick) {
  const c = v.caravan, theirs = store(w, u);
  const n = c.load ?? LOAD, given = Math.min(n, countOf(inv, c.give));
  if (given) { inv.items[c.give] -= given; theirs.items[c.give] = (theirs.items[c.give] ?? 0) + given; }
  const got = Math.min(given, Math.max(0, countOf(theirs, c.get) - (c.asked ? KEEP : 0)));   // uno por uno: si no llevó nada, no trae nada
  if (got) { theirs.items[c.get] -= got; inv.items[c.get] = (inv.items[c.get] ?? 0) + got; }
  if (c.asked && got) { v.wish = null; u.order = null; }
  if (got) v.deals = [...(v.deals ?? []), { to: u.id ?? 0, give: c.give, given, get: c.get, got, at: tick }].slice(-12);   // para la ficha de los reinos (ties.js)
  const r1 = relation(v, u.id ?? 0), r2 = relation(u, v.id ?? 0);
  r1.opinion = r2.opinion = Math.min(1, r1.opinion + 0.08);
  return { given, got };
}
