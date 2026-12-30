// Los botes de guerra: cuando al pueblo enemigo no se llega caminando, los que van a pelear los arman entre todos en la orilla y cruzan remando.
// Es el mismo casco que el del enviado (envoy-boat.js), con bt.war: escudos en la borda, hasta tres por bote y los tres reman. Los pasos de cada uno, en
// ai/jobs/fleet-steps.js. Quedan guardados en la orilla para la próxima marcha; con la guerra terminada, si el pueblo no tenía bote, uno pasa a ser el de todos.
// (Como los de verdad: a las canoas de guerra de la costa noroeste de América y a los drakkar se los subía a la playa y remaban los mismos que después peleaban.)
import { findPath } from '../ai/pathfinding.js';
import { countOf } from '../entities/inventory.js';
import { seaRoute } from './fishing.js';
import { hullFor } from './envoy-boat.js?v=666';
import { PARTS, seaworthy } from './umiak.js?v=666';
import { landing, roomy, shores } from './trade.js?v=666';

export const HANDS = 3, FLEET = 3;                                          // cuántos entran en un bote, y cuántos botes arma un pueblo como mucho
const id = v => v.id ?? 0, tileOf = (w, e) => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; };
const apart = (a, b) => Math.abs(a[0] - b[0]) >= 5 || Math.abs(a[1] - b[1]) >= 3;   // para que un bote no quede encima de otro
export const warBoats = (w, v) => [...w.query('Boat')].filter(b => { const t = w.get(b, 'Boat'); return t.war && (t.village ?? 0) === id(v); });

// Por dónde irían n botes de v a u: de cada uno, su lugar en la orilla (land, y el agua de al lado: home) y dónde baja del otro lado (far). null si no hay cómo.
export function fleetWay(w, grid, v, u, n, max = 260) {
  if (v.ice || v.storage == null || u.storage == null) return null;
  const store = tileOf(w, v.storage), things = [...w.query('Structure', 'Position')].map(e => tileOf(w, e)), mine = warBoats(w, v).filter(b => w.get(b, 'Boat').ashore && !w.get(b, 'Boat').at), moored = [...w.query('Boat')].filter(b => !mine.includes(b)).map(b => tileOf(w, b));
  const free = shores(w, grid, v, 'umiak').filter(([, x, y]) => roomy(grid, x, y) && !grid.built[y * grid.w + x] && !grid.farm?.[y * grid.w + x] && things.every(q => apart(q, [x, y])) && moored.every(q => apart(q, [x, y]))).map(([, x, y, a, b]) => ({ land: [x, y], home: [a, b] }));
  const L = [...mine.map(b => ({ land: w.get(b, 'Boat').land, home: w.get(b, 'Boat').home, ship: b })), ...free], port = { ...u, port: null }, tried = [], clear = (x, y) => things.every(q => Math.abs(q[0] - x) >= 5 || Math.abs(q[1] - y) >= 4);   // ni atrás de una casa
  const beach = shores(w, grid, port, 'umiak').filter(([, x, y]) => roomy(grid, x, y) && clear(x, y)); let base = null;
  for (const s of L) {
    if (tried.length >= 4) break; if (!s.ship && tried.some(t => Math.hypot(t[0] - s.land[0], t[1] - s.land[1]) < 9)) continue; tried.push(s.land);
    if (!findPath(grid, ...s.land, ...store, { adjacent: true, maxNodes: 8000 })) continue;
    const far = ashore(w, grid, u, beach, s.home) ?? landing(w, grid, port, 'umiak', s.home); if (far && far.len <= max) { base = { ...s, far }; break; }
  }
  if (!base) return null; const out = [base], near = (a, b, r) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= r;
  if (n > 1) {
    const by = beach.filter(([, x, y]) => near([x, y], base.far.land, 18)); let tries = 0;
    for (const s of L) {
      if (out.length >= n || tries > 24) break; if (!near(s.land, base.land, 18) || out.some(o => !apart(o.land, s.land) || !apart(o.home, s.home))) continue; tries++;
      if (!findPath(grid, ...s.land, ...base.land, { adjacent: true, maxNodes: 3000 })) continue;
      const f = by.find(([, x, y, a, b]) => out.every(o => apart(o.far.land, [x, y]) && apart(o.far.water, [a, b])) && findPath(grid, x, y, ...base.far.land, { adjacent: true, maxNodes: 3000 }) && seaRoute(grid, s.home, [a, b], 'umiak')); if (!f) break;
      out.push({ ...s, far: { land: [f[1], f[2]], water: [f[3], f[4]] } });
    }
  }
  return out;
}
// La mejor playa despejada cerca de su almacén, a la que se llegue por agua y desde donde se llegue caminando.
function ashore(w, grid, u, beach, from) {
  const to = tileOf(w, u.storage), tried = [];
  for (const [, x, y, a, b] of beach) {
    if (tried.length >= 4) break; if (tried.some(t => Math.hypot(t[0] - x, t[1] - y) < 7)) continue; tried.push([x, y]);
    if (!findPath(grid, x, y, ...to, { adjacent: true, maxNodes: 8000 })) continue; const way = seaRoute(grid, from, [a, b], 'umiak'); if (way) return { land: [x, y], water: [a, b], len: way.length };
  }
  return null;
}
export const planksFor = (w, v, spots) => (hullFor(v) !== 'wood' ? 0 : spots.reduce((n, s) => n + PARTS - (s.ship != null ? w.get(s.ship, 'Boat').built ?? 0 : 0), 0));
// La flota que alcanza para n con la madera que hay. 'wood': irían, pero falta madera. null: no se llega.
export function muster(w, grid, v, u, n) {
  const spots = fleetWay(w, grid, v, u, Math.max(1, Math.min(FLEET, Math.ceil(n / HANDS)))); if (!spots) return null;
  const wood = countOf(w.get(v.storage, 'Inventory'), 'wood'); while (spots.length && planksFor(w, v, spots) > wood) spots.pop();
  return spots.length ? { spots, need: planksFor(w, v, spots), taken: 0, pile: 0 } : 'wood';
}
export const spotDone = (w, s) => s.ship != null && w.has(s.ship, 'Boat') && seaworthy(w.get(s.ship, 'Boat'));
export function layWarKeel(w, v, s) {
  if (s.ship != null) return s.ship; const b = w.create(); w.add(b, 'Position', { x: s.land[0] + 0.5, y: s.land[1] + 0.5, face: s.home[0] < s.land[0] ? -1 : 1 });
  w.add(b, 'Boat', { kind: 'umiak', hull: hullFor(v), war: true, dock: null, berth: true, crew: null, path: [], village: id(v), built: 0, by: [], ashore: true, land: [...s.land], home: [...s.home] }); return (s.ship = b);
}
// Los que tienen lugar en ese bote, y los que ya van a bordo (el primero lleva el rumbo).
export const crewOf = (w, b) => [...w.query('Person', 'Brain', 'Health')].filter(e => w.get(e, 'Brain').march?.ship === b && !w.has(e, 'Carcass')).sort((a, c) => a - c);
export const aboardOf = (w, b) => crewOf(w, b).filter(e => w.get(e, 'Brain').canoe === b);
export const SEATS = [[0], [0.34, -0.34], [0.56, 0, -0.56]];               // el primero, a proa
// Se reparten en los botes: cada uno en el que ayudó a hacer, si hay lugar.
export function takeSeats(w, B, ready) {
  const S = B.sea.spots.filter(s => spotDone(w, s)).slice(0, Math.ceil(ready.length / HANDS)), most = Math.min(HANDS, Math.ceil(ready.length / Math.max(1, S.length))), n = S.map(() => 0);
  for (const s of S) w.get(s.ship, 'Boat').far = s.far;
  for (const pass of [0, 1]) for (const e of ready) { const M = w.get(e, 'Brain').march; if (pass === 0) M.ship = null; if (M.ship != null) continue; let k = pass ? n.indexOf(Math.min(...n)) : S.indexOf(B.sea.spots[M.k]); if (k < 0 || n[k] >= most) continue; n[k]++; M.ship = S[k].ship; }
}
// (desde tendBoats) Sin guerra y sin otro bote, uno queda para el pueblo.
export function layDown(w, v, b) {
  const bt = w.get(b, 'Boat'); if (!bt.war || !seaworthy(bt) || !bt.ashore || bt.at || Object.values(v.relations ?? {}).some(r => r.state === 'war')) return;
  if (![...w.query('Boat')].some(o => { const t = w.get(o, 'Boat'); return t.kind === 'umiak' && !t.war && (t.village ?? 0) === id(v); })) bt.war = false;
}
