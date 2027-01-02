// Lugares comunes de la aldea: el colmenar, la plaza con el fogón y la taberna.
// - Colmenar: un alero de tablas con tres canastos de paja. Las abejas juntan néctar de las flores de alrededor y hacen
//   miel; el apicultor la cosecha ahumándolas (pican poco). Los enjambres se juntan en los canastos vacíos.
// - Plaza: empedrado redondo con el fogón en el medio y bancos de troncos. Al atardecer lo prenden con leña del almacén
//   y la gente se junta a charlar, contar historias, cantar y bailar; en la tierra nevada es donde se calientan. La lluvia lo apaga.
// - Taberna: de noche se juntan a tomar hidromiel (de la miel) y cerveza (del trigo), con música. Adentro hace calor.
import { hourOf } from '../core/calendar.js?v=947';
import { BUILD, bigKind } from './build.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { FARM } from './farm.js';
import { findPath } from '../ai/pathfinding.js';
import { canHut, spacious, hutSite } from './housing.js';
import { canSettle } from './ground.js';
import { plannedBox, roomToBuild } from './build-room.js?v=947';
import { shunned } from './shunned.js';
import { coldFor } from './frost.js';
import { keepColony, releaseKept, flowersAround, plantFlowers } from './insects.js';

const alive = (w, e) => e != null && w.has(e, 'Structure');
const dayOf = tick => Math.floor(tick / TICKS_PER_DAY) + 1;
const log = (v, tick, text) => (v.log ??= []).push({ day: dayOf(tick), text });

// ---- colmenar ----
// Boca de cada canasto en el dibujo del colmenar (64x64, como los demás edificios): por ahí entran y salen las abejas.
export const SKEP_MOUTHS = [[16, 46], [27, 46], [38, 46]];
// Bocas en casillas: el dibujo va centrado en la casilla, con el pie 0,9 casillas abajo y a 66/64 de escala.
// Cada boca es [x, y, z]: y es el suelo delante del colmenar y z la altura del estante.
function skepSlots(x, y) {
  return SKEP_MOUTHS.map(([ax, ay]) => {
    const ex = x + 0.5 + (-33 + (ax + 0.5) * 66 / 64) / 16, my = y + 0.5 + 0.9 + (-62 + ay * 66 / 64) / 16, ey = y + 1.05;
    return [ex, ey, ey - my];
  });
}
export function makeApiary(w, grid, village, x, y, rng = Math.random) {
  const b = w.create();
  w.add(b, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(b, 'Structure', { kind: 'apiary', name: 'Colmenar', owners: [], beds: 0, village: village?.id ?? 0, built: grid.tickNow ?? 0 });
  grid.blocked[y * grid.w + x] = 1;
  if (village) village.apiary = b;
  const ap = { e: b, x, y, slots: skepSlots(x, y), v: village?.id ?? 0 };
  (grid.apiaries ??= []).push(ap);
  if (grid.hives) for (let k = 0; k < 2; k++) keepColony(grid, ap, 7, 2);   // dos enjambres que juntaron en el bosque
  plantFlowers(grid, x, y + 2, 4, rng);                                     // y siembran flores alrededor
  return b;
}
// Lugar para el colmenar: en el borde del pueblo, donde haya flores, con aire alrededor (las abejas pican).
export function apiarySite(grid, center) {
  const [cx, cy] = center;
  let best = null, bs = Infinity;
  for (let r = 6; r <= 20; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const x = cx + dx, y = cy + dy, s = r * 0.35 - Math.min(14, flowersAround(grid, x, y, 6)) * 0.5;
    if (s >= bs || !canHut(grid, x, y) || !spacious(grid, x, y)) continue;
    if (!findPath(grid, cx, cy, x, y, { adjacent: true, maxNodes: 3000 })) continue;
    best = [x, y]; bs = s;
  }
  return best;
}
// Flores alrededor del pueblo (para decidir si vale la pena un colmenar).
export const flowersNear = (grid, center, r = 14) => (grid.flower ? flowersAround(grid, center[0], center[1], r) : 0);

// ---- plaza ----
// Ocupa 5x5 casillas con el fogón en el medio; el empedrado queda marcado en built (se camina encima, pero no se
// siembra ni se construye ahí).
export const PLAZA_R = 2;
// Lugares alrededor del fogón, en ronda (para pararse a charlar y para bailar dando la vuelta).
export const SEATS = [[0, -2], [1, -2], [2, -1], [2, 0], [2, 1], [1, 2], [0, 2], [-1, 2], [-2, 1], [-2, 0], [-2, -1], [-1, -2]];
const square = (x, y, f) => { for (let dy = -PLAZA_R; dy <= PLAZA_R; dy++) for (let dx = -PLAZA_R; dx <= PLAZA_R; dx++) f(x + dx, y + dy, dx, dy); };
export function makePlaza(w, grid, village, x, y) {
  const b = w.create();
  w.add(b, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(b, 'Structure', { kind: 'plaza', name: 'Plaza', owners: [], beds: 0, village: village?.id ?? 0, lit: false });
  grid.blocked[y * grid.w + x] = 1;
  square(x, y, (tx, ty, dx, dy) => {                                 // empedrado: lo que queda libre alrededor del fogón
    if ((!dx && !dy) || !grid.inside(tx, ty) || !grid.terrainPassable(tx, ty)) return;
    const i = ty * grid.w + tx;
    if (grid.blocked[i] || grid.built[i] || grid.plan[i] || grid.farm[i] !== FARM.NONE) return;
    grid.built[i] = BUILD.PLAZA;
    if (grid.flower?.[i]) { grid.flower[i] = 0; grid.nectar[i] = 0; }
    if (grid.bush?.[i]) { grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); }
  });
  grid.buildVersion = (grid.buildVersion ?? 0) + 1;
  if (village) village.plaza = b;
  return b;
}
// ¿Entra una plaza con el fogón en (x, y)? Las 25 casillas libres y lejos del dibujo de los edificios.
function plazaFits(grid, x, y, structs) {
  let ok = canSettle(grid, x, y);
  square(x, y, (tx, ty) => {
    if (!ok) return;
    if (!grid.inside(tx, ty) || !grid.terrainPassable(tx, ty)) { ok = false; return; }
    const i = ty * grid.w + tx;
    if (grid.blocked[i] || grid.built[i] || grid.plan[i] || grid.farm[i] !== FARM.NONE || (grid.pen?.[i] ?? -1) >= 0) ok = false;   // árboles y arbustos: se despejan antes de empedrar
  });
  if (!ok || !roomToBuild(grid, x, y, plannedBox(BUILD.PLAZA))) return false;
  for (const [sx, sy, kind] of structs) {                             // el dibujo de una casa sube unas 3 casillas sobre su pie
    const dx = Math.abs(sx - x), dy = y - sy;
    if (kind === 2 ? dx < 6 && dy > -8 && dy < 5 : kind === 1 ? dx < 5 && dy > -6 && dy < 4 : dx < 3 && dy > -4 && dy < 3) return false;
  }
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++)   // ni encima de otra obra grande
    if (grid.inside(x + dx, y + dy) && bigKind(grid.plan[(y + dy) * grid.w + x + dx])) return false;
  return true;
}
// Para la herramienta Plaza: las 25 casillas libres (sin mirar los dibujos de los edificios).
export const canPlaza = (grid, x, y) => plazaFits(grid, x, y, []);
const SMALL = new Set(['leanto', 'pile', 'shrine', 'memorial', 'stash', 'well', 'dock']);
// Lugar para la plaza: cerca del centro, mejor delante (al sur) del almacén o del castillo, y que se llegue caminando.
export function plazaSite(w, grid, center) {
  const [cx, cy] = center, structs = [];
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position');
    structs.push([Math.floor(p.x), Math.floor(p.y), st.hall || st.kind === 'camp' || st.kind === 'storage' ? 2 : SMALL.has(st.kind) ? 0 : 1]);
  }
  let best = null, bs = Infinity;
  for (let dy = -18; dy <= 18; dy++) for (let dx = -18; dx <= 18; dx++) {
    const d = Math.hypot(dx, dy), s = d + (dy < 0 ? 3 : 0);
    if (d < 3 || s >= bs) continue;
    const x = cx + dx, y = cy + dy;
    if (!plazaFits(grid, x, y, structs)) continue;
    if (!findPath(grid, cx, cy, x, y, { adjacent: true, maxNodes: 3000 })) continue;
    best = [x, y]; bs = s;
  }
  return best;
}
export const plazaOf = (w, v) => (alive(w, v?.plaza) ? v.plaza : null);
// El fogón de la plaza si está prendido: [x, y] o null.
export function plazaFire(w, v) {
  const p = plazaOf(w, v);
  if (p == null || !w.get(p, 'Structure').lit) return null;
  const q = w.get(p, 'Position');
  return [q.x, q.y];
}
// Un lugar libre alrededor del fogón (casilla), empezando por uno al azar. taken: casillas ya elegidas por otros.
export function plazaSeat(w, grid, v, rng, taken = new Set()) {
  const p = plazaOf(w, v);
  if (p == null) return null;
  const q = w.get(p, 'Position'), x = Math.floor(q.x), y = Math.floor(q.y), k0 = Math.floor(rng() * SEATS.length);
  for (let k = 0; k < SEATS.length; k++) {
    const [dx, dy] = SEATS[(k0 + k) % SEATS.length], tx = x + dx, ty = y + dy;
    if (grid.passable(tx, ty) && !grid.blocked[ty * grid.w + tx] && !taken.has(ty * grid.w + tx)) return [tx, ty, (k0 + k) % SEATS.length];
  }
  return null;
}
// La silueta de la ronda: la casilla del puesto k alrededor del fogón.
export function seatTile(w, v, k) {
  const p = plazaOf(w, v);
  if (p == null) return null;
  const q = w.get(p, 'Position'), [dx, dy] = SEATS[((k % SEATS.length) + SEATS.length) % SEATS.length];
  return [Math.floor(q.x) + dx, Math.floor(q.y) + dy];
}

// ---- taberna ----
export const DRINKS = ['mead', 'beer'];
export function makeTavern(w, grid, village, x, y) {
  const b = w.create();
  w.add(b, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(b, 'Structure', { kind: 'tavern', name: 'Taberna', owners: [], beds: 0, village: village?.id ?? 0 });
  w.add(b, 'Inventory', { items: {}, cap: 40 });                       // las barricas de la taberna
  grid.blocked[y * grid.w + x] = 1;
  if (village) village.tavern = b;
  return b;
}
export const tavernOf = (w, v) => (alive(w, v?.tavern) ? v.tavern : null);
export const drinksIn = (w, t) => { const inv = t != null ? w.get(t, 'Inventory') : null; return countOf(inv, 'mead') + countOf(inv, 'beer'); };
// Lugar para la taberna: frente a la plaza si hay, si no cerca del centro.
export function tavernSite(grid, village) {
  return hutSite(grid, village, 'tavern');
}

// ---- cada tanto ----
// Colmenares (lista para las abejas), el fogón de cada plaza y enjambres que llegan a un colmenar vacío. Devuelve noticias.
export function commonsSystem(w, grid, villages, tick, rng = Math.random) {
  if (tick % 25) return;
  const rain = grid.weather === 'rain', hour = hourOf(tick);
  for (const v of villages) {                                         // el fogón de la plaza
    const p = plazaOf(w, v);
    if (p == null) continue;
    const st = w.get(p, 'Structure'), store = v.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null;
    const evening = hour >= 17.5 && hour < 22.5;
    let want = !rain && (evening || (hour >= 7 && hour < 17.5 && coldFor(w, grid, p) && someoneNear(w, p, 6)));   // en la tierra nevada, también de día si hay quien se caliente
    if (want && countOf(store, 'wood') <= 0 && !st.lit) want = false;
    if (want) {
      if (!st.lit) { st.lit = true; st.burn = 0; }
      st.burn = (st.burn ?? 0) + 25;
      if (st.burn >= 450) {                                             // un leño cada 3 horas
        st.burn -= 450;
        if (countOf(store, 'wood') > 0) store.items.wood--;
        else { st.lit = false; if (st.outDay !== dayOf(tick)) { st.outDay = dayOf(tick); log(v, tick, 'El fogón de la plaza se apagó: no queda leña en el almacén'); } }
      }
    } else st.lit = false;
  }
  if (tick % 100) return;
  if (tick % 1200 === 0) {                                            // empedrado sin plaza (se la llevó la lava): se libera
    const centers = [];
    for (const e of w.query('Structure', 'Position')) if (w.get(e, 'Structure').kind === 'plaza') { const q = w.get(e, 'Position'); centers.push([Math.floor(q.x), Math.floor(q.y)]); }
    for (let i = 0; i < grid.built.length; i++) {
      if (grid.built[i] !== BUILD.PLAZA) continue;
      const x = i % grid.w, y = (i / grid.w) | 0;
      if (!centers.some(([cx, cy]) => Math.abs(cx - x) <= PLAZA_R && Math.abs(cy - y) <= PLAZA_R)) { grid.built[i] = BUILD.NONE; grid.buildVersion = (grid.buildVersion ?? 0) + 1; }
    }
  }
  grid.apiaries = [];
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure');
    if (st.kind !== 'apiary') continue;
    const q = w.get(e, 'Position'), x = Math.floor(q.x), y = Math.floor(q.y);
    grid.apiaries.push({ e, x, y, slots: skepSlots(x, y), v: st.village ?? 0 });
  }
  if (!grid.hives) return;
  const lost = new Map();                                             // se perdió el colmenar: las abejas se van al bosque
  for (const h of [...grid.hives]) {
    if (!h.kept || h.dead || grid.apiaries.some(a => a.e === h.apiary)) continue;
    const moved = !!releaseKept(grid, h, rng);
    lost.set(h.apiary, { v: h.village ?? 0, moved: moved || lost.get(h.apiary)?.moved });
  }
  for (const { v: id, moved } of lost.values()) {
    const v = villages.find(t => (t.id ?? 0) === id);
    if (v) log(v, tick, moved ? 'Se perdió el colmenar: las abejas se fueron a vivir a un árbol del bosque' : 'Se perdió el colmenar y las abejas se dispersaron');
  }
  if (grid.hives.some(h => h.dead)) grid.hives = grid.hives.filter(h => !h.dead);
  for (const ap of grid.apiaries) {                                   // colmenar vacío: llega un enjambre
    const st = w.get(ap.e, 'Structure');
    if (grid.hives.some(h => h.kept && h.apiary === ap.e)) { st.emptySince = null; continue; }
    st.emptySince ??= tick;
    if (tick - st.emptySince < 1.5 * TICKS_PER_DAY || rng() > 0.05) continue;
    keepColony(grid, ap, 6, 1); st.emptySince = null;
    const v = villages.find(t => (t.id ?? 0) === ap.v);
    if (v) log(v, tick, 'Un enjambre silvestre se instaló en el colmenar');
  }
}
function someoneNear(w, p, r) {
  const q = w.get(p, 'Position');
  for (const e of w.query('Person', 'Position')) { const o = w.get(e, 'Position'); if (Math.abs(o.x - q.x) < r && Math.abs(o.y - q.y) < r) return true; }
  return false;
}

// Qué falta para pedir cada lugar (para el líder de una aldea que crece sola). Devuelve el BUILD a trazar y dónde, o null.
export function commonsWant(w, grid, village, store, adults, pending) {
  const huts = village.huts?.length ?? 0;
  if (!plazaOf(w, village) && !pending(BUILD.PLAZA) && huts >= 3 && countOf(store, 'stone') >= 8) {
    const s = plazaSite(w, grid, village.center); if (s && !shunned(village, ...s, 5, grid.tickNow ?? 0)) return [BUILD.PLAZA, s];
  }
  if (!alive(w, village.apiary) && !pending(BUILD.APIARY) && huts >= 4 && countOf(store, 'wood') >= 8 && flowersNear(grid, village.center) >= 8) {
    const s = apiarySite(grid, village.center); if (s && !shunned(village, ...s, 5, grid.tickNow ?? 0)) return [BUILD.APIARY, s];
  }
  if (!tavernOf(w, village) && !pending(BUILD.TAVERN) && huts >= 6 && adults >= 8 && countOf(store, 'wood') >= 14 && (alive(w, village.apiary) || countOf(store, 'wheat') >= 30)) {
    const s = tavernSite(grid, village); if (s) return [BUILD.TAVERN, s];
  }
  return null;
}
