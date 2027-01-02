// Las rutas de comercio que se ven en el mapa (render/trade-routes.js). Solo lee: sale una ruta por cada par de pueblos que ya comerció (village.deals)
// o que tiene a alguien viajando ahora (village.caravan). El camino es el que hacen de verdad: a pie lo busca pathfinding.js y por mar, seaRoute (fishing.js).
import { TICKS_PER_DAY } from '../core/time.js';
import { findPath } from '../ai/pathfinding.js';
import { AFOOT } from './ford.js';
import { BOATS, seaRoute } from './fishing.js';
import { asAnyone } from './height.js';
import { allVillages, factionOf } from './kingdoms.js';
import { atWarWith, harbor } from './trade.js?v=949';

const id = v => v.id ?? 0, OLD = 20 * TICKS_PER_DAY;                       // si hace más que esto que nadie va, la ruta se ve apagada
const spot = (w, e) => { const p = e != null && w.get(e, 'Position'); return p ? [Math.floor(p.x), Math.floor(p.y)] : null; };
const feet = (grid, [x, y]) => [[0, 1], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1], [0, 0]].map(([a, b]) => [x + a, y + b]).find(t => grid.passable(...t)) ?? [x, y];
const walk = (grid, a, b) => { const f = feet(grid, a), p = findPath(grid, f[0], f[1], b[0], b[1], { adjacent: true, maxNodes: 20000, wade: AFOOT }); return p && [a, f, ...p, b]; };

// Tramos de la ruta: [[puntos], por mar]. null si hoy no hay cómo ir.
function trace(w, grid, v, u, sea) {
  asAnyone();
  const a = spot(w, v.storage), b = spot(w, u.storage); if (!a || !b) return null;
  if (!sea) { const p = walk(grid, a, b); return p && [[p, false]]; }
  const H = harbor(w, grid, v), S = v.ways?.[id(u)]?.sea; if (!H || !S || !BOATS[H.kind]) return null;
  const way = seaRoute(grid, H.from, S.water, H.kind); if (!way) return null;
  const out = walk(grid, H.from, a), on = walk(grid, S.land, b);           // del almacén al muelle, y de la otra orilla al otro almacén
  return [out && [out, false], [[H.from, ...way, S.land], true], on && [on, false]].filter(Boolean);
}
// Los caminos ya buscados. Buscar cuesta, así que se hace uno por vez y se repite cada dos días o si un pueblo se mudó.
const seen = new Map(); let last = null, lastAt = -1, lastRoot = null;
export function routesNow(w, grid, root, tick) {
  if (!root) return [];
  if (root !== lastRoot) { seen.clear(); lastRoot = root; last = null; }
  if (last && tick >= lastAt && tick - lastAt < 40) return last;
  const towns = allVillages(root).filter(v => v.center && v.storage != null), by = new Map(), of = new Map(towns.map(v => [id(v), v]));
  const pair = (v, to, sea) => { const u = of.get(to); if (!u || u === v) return null; const [a, b] = id(v) < to ? [v, u] : [u, v], k = `${id(a)}|${id(b)}|${sea ? 1 : 0}`; let r = by.get(k); if (!r) by.set(k, r = { k, a, b, from: v, to: u, sea, n: 0, at: -Infinity, live: false }); return r; };
  for (const v of towns) {
    for (const D of v.deals ?? []) { const r = pair(v, D.to, !!D.sea); if (r) { r.n++; if (D.at > r.at) { r.at = D.at; r.from = v; r.to = of.get(D.to); } } }
    const T = v.caravan && w.get(v.caravan.trader, 'Brain')?.trade; if (T && T.phase !== 'load') { const r = pair(v, v.caravan.to, !!v.caravan.sea); if (r) { r.live = true; r.from = v; r.to = of.get(v.caravan.to); } }
  }
  let budget = 1; const out = [];
  for (const r of by.values()) {
    const key = `${r.from.center}|${r.to.center}|${r.from.storage}|${r.to.storage}|${r.from.port}`; let P = seen.get(r.k);
    if ((!P || P.key !== key || tick - P.at > 2 * TICKS_PER_DAY || tick < P.at) && budget-- > 0) { const legs = trace(w, grid, r.from, r.to, r.sea); seen.set(r.k, P = { key, at: tick, legs: legs ?? (P?.key === key ? P.legs : null) }); }
    if (P?.legs) out.push({ ...r, legs: P.legs, colors: [factionOf(r.a).color, factionOf(r.b).color], war: atWarWith(root, r.a, r.b), old: !r.live && tick - r.at > OLD });
  }
  lastAt = budget < 0 ? tick - 40 : tick; last = out; return out;          // si quedó alguna por buscar, sigue en el próximo dibujo
}
// Los que están de viaje ahora. goods: solo los que comercian, para marcarlos en el mapa (el enviado ya se ve por su estandarte).
export function travelers(w, root, goods = false) {
  const out = [];
  for (const v of allVillages(root)) for (const [e, k] of [[v.caravan?.trader, 'trade'], ...(goods ? [] : [[v.envoy?.who, 'envoy']])]) { const T = e != null && w.get(e, 'Brain')?.[k]; if (T && T.phase !== 'load' && w.has(e, 'Position') && !w.has(e, 'Carcass')) out.push(e); }
  return out;
}
