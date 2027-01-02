// La costa fría: la orilla del mar pegada a la tierra nevada. Ahí viven las focas (seals.js), los pingüinos (penguins.js) y los osos
// polares (polar-bears.js), que van y vienen del agua a la tierra. Acá está lo que comparten: dónde queda esa costa, cómo vuelven a ella por
// el mar sin cruzar por arriba de la tierra, cómo se mueven en los dos lados y cómo encuentran un pez o el krill.
import { swimBlow, swimAim } from './swim-blows.js';
import { onesOf } from './kinds.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { B } from './biomes.js';
import { glideTo } from './steer.js';
import { krillNear, biteOf, scatter } from './krill.js';
import { FISH_ID } from '../data/foodweb.js';
import { ate, mealFrac, taste } from '../ai/diet.js';
import { fed } from './vitals.js';
import { die, scared, notices, mindOfC, dozing } from './critter-mind.js';
import { burst } from '../core/fx.js';
import { bergAt, bergsOf, bergById, firm, spotOn, radius } from './icebergs.js?v=922';
import { findPath } from '../ai/pathfinding.js';
import { icyTile } from './ice-sea.js';
import { isleTile } from './ice-isle.js';
import { seaWetAt } from './sea.js';

export const NEAR = 7, SNOWY = 1;                                                   // hasta cuántas casillas de la nieve la orilla es fría
const FAR = 26;                                                          // hasta dónde se alejan nadando
export const ENOUGH = 10;                                                // casillas de orilla fría para que vivan ahí
const at = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };

// land: las casillas de tierra que tocan el mar cerca de la nieve. back: las de atrás, a pocos pasos del agua. far: cuántas casillas de mar
// hay desde cada una hasta esa orilla (255: lejos), para volver nadando siempre por el agua. ice: las casillas del mar helado (ice-sea.js).
// chill: a cuántas casillas de él queda cada una. size: cuánto lugar frío hay en total, contando la costa y el hielo.
export function coldShore(grid) {
  const v = `${grid.map.version ?? 0}:${grid.buildVersion ?? 0}:${grid.lakesFor ?? 0}:${grid.craterAt ? grid.craters.length : 0}`;
  if (grid._cold?.v === v) return grid._cold;
  const { w, h } = grid, N = w * h, { bio } = grid.map, sea = grid.lakes?.find(L => L.sea) ?? null;
  const cold = new Uint8Array(N).fill(255), land = [], back = [], far = new Uint8Array(N).fill(255), ice = [], chill = new Uint8Array(N).fill(255);
  const flood = (dist, from, max, ok) => {                               // cuántos pasos hay desde esas casillas
    let ring = from; for (const i of from) dist[i] = 0;
    for (let d = 1; d <= max && ring.length; d++) {
      const next = [];
      for (const i of ring) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const x = i % w + dx, y = ((i / w) | 0) + dy, j = y * w + x;
        if (x < 0 || y < 0 || x >= w || y >= h || dist[j] <= d || !ok(j)) continue;
        dist[j] = d; next.push(j);
      }
      ring = next;
    }
  };
  if (sea) {
    const snow = []; for (let i = 0; i < N; i++) { if (bio[i] === B.frost) snow.push(i); else if (grid.lakeId[i] === sea.id && icyTile(grid.map, i)) { ice.push(i); snow.push(i); } }
    flood(cold, snow, NEAR, () => true);
    const open = i => grid.passable(i % w, (i / w) | 0, false) && !grid.built[i] && !grid.tree[i] && !grid.blocked?.[i] && !grid.craterAt?.[i], wetBy = [];
    for (const lim of [SNOWY, NEAR]) { if (land.length >= 16) break; land.length = back.length = wetBy.length = 0; for (let i = 0; i < N; i++) {
      if (cold[i] > lim || grid.lakeId[i] === sea.id || !open(i)) continue;
      const x = i % w, y = (i / w) | 0; let n = 9;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const j = grid.inside(x + dx, y + dy) ? (y + dy) * w + x + dx : -1, d = Math.abs(dx) + Math.abs(dy);
        if (j >= 0 && d < n && grid.lakeId[j] === sea.id && grid.lakeWet[j]) { n = d; if (d === 1) wetBy.push(j); }
      }
      if (n === 1) land.push(i); else if (n <= 3) back.push(i);
    } }                                                                  // la orilla con nieve; si es poca, también la de al lado
    const wet = j => grid.lakeId[j] === sea.id && !!grid.lakeWet[j];
    flood(far, wetBy, FAR + 14, wet); flood(chill, ice, 40, wet);
    const apart = ice.filter(i => far[i] === 255); if (apart.length) flood(far, apart, FAR + 14, j => wet(j) && far[j] === 255);   // un mar helado lejos de toda costa fría: el hielo es la casa
  }
  const isle = land.filter(i => isleTile(grid.map, i));                    // la orilla de la isla de hielo (ice-isle.js), si hay
  const mainland = land.filter(i => !isleTile(grid.map, i)), way = {};     // y a cuántas casillas de mar queda cada una de las dos: por ahí van los viajes
  if (isle.length > 8 && mainland.length > 8) for (const [k, from] of [['isle', isle], ['main', mainland]]) {
    const wet = j => grid.lakeId[j] === sea.id && !!grid.lakeWet[j], by = new Set(); way[k] = new Uint16Array(N).fill(9999);
    for (const i of from) for (const j of [i - 1, i + 1, i - w, i + w]) if (j >= 0 && j < N && wet(j)) by.add(j);
    flood(way[k], [...by], 300, wet);
  }
  return (grid._cold = { v, sea, isle, way: way.isle ? way : null, land, back, far, ice, chill, size: land.length + Math.min(60, Math.round(ice.length / 8)), set: new Set(land) });
}
// Arriba de un iceberg no hay mar: es piso (icebergs.js).
export const seaAt = (grid, x, y) => { if (bergAt(grid, x, y)) return false; const i = at(grid, x, y), L = i >= 0 && grid.lakeWet?.[i] ? grid.lakes[grid.lakeId[i]] : null; return !!L?.sea; };
const dry = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) && grid.terrainPassable(X, Y); };
export const canStep = (grid, x, y) => seaAt(grid, x, y) || bergAt(grid, x, y) != null || dry(grid, x, y);
// ¿Se llega nadando derecho?
export function swimLine(grid, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.6);
  for (let k = 1; k <= n; k++) if (!seaAt(grid, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)) return false;
  return true;
}
// Un paso hacia (tx, ty), por el agua o por la tierra. true: llegó. 'wall': ahí no se puede seguir (un paredón, una laguna).
export function amble(grid, o, tx, ty, land, sea, turn = 0.09) {
  if (seaAt(grid, o.x, o.y)) return glideTo(o, tx, ty, sea, turn, (x, y) => canStep(grid, x, y));
  const v = land * (o.sk ?? 1), dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  o.sv = 0;
  if (d <= v) { o.x = tx; o.y = ty; return true; }
  const x = o.x + dx / d * v, y = o.y + dy / d * v;
  if (!canStep(grid, x, y) && canStep(grid, o.x, o.y)) return 'wall';
  o.x = x; o.y = y; o.hx = dx / d; o.hy = dy / d;
  if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1;
  return false;
}
// ---- los viajes entre la isla de hielo y la costa nevada ----
// Nadan de una a la otra cuando están bien comidos y les pica la curiosidad: las focas y los osos polares de verdad cruzan mar abierto por
// días (el oso, cientos de kilómetros), y los pingüinos papúa pescan a decenas de kilómetros de la colonia. Van siempre por el agua, bajando
// por la distancia que falta (way). o.trip: adónde va ('isle' o 'main').
export function sideOf(grid, x, y) {                                     // de cuál de las dos está más cerca. null: en este mapa no hay dos
  const { way } = coldShore(grid); if (!way) return null;
  const p = seaWetAt(grid, x, y) ? [x, y] : seaBy(grid, x, y, 6), i = p ? at(grid, p[0], p[1]) : -1;
  return i < 0 ? (isleTile(grid.map, at(grid, x, y)) ? 'isle' : 'main') : way.isle[i] <= way.main[i] ? 'isle' : 'main';
}
// ¿Tiene demasiado sueño para seguir viaje? El valiente aguanta más.
export const weary = o => (o.vs ?? 1) < 0.36 - mindOfC(o).bold * 0.16;
export function setOut(grid, rng, o, tick, odds, to = null) {            // ¿se va de viaje? odds: cuánto le tira; to: ya sabe adónde
  if (!to && (tick < (o.tripAt ?? 0) || (o.vf ?? 1) < 0.8 || weary(o) || rng() > odds)) return false;   // con sueño no sale: son muchas horas de nado
  const here = sideOf(grid, o.x, o.y); if (!here) return false;
  if (to === here) return false;
  o.trip = to ?? (here === 'isle' ? 'main' : 'isle'); o.wx = o.wy = o.wt = null; return true;
}
// Un paso del viaje. true mientras siga nadando. under: el hielo del medio lo pasa por abajo; si no, se sube y lo cruza.
export function voyage(grid, rng, o, tick, v, under) {
  const { way } = coldShore(grid), D = way?.[o.trip], stop = () => { o.trip = null; o._leg = null; o.tripTo = null; o.dive = false; o.tripAt = tick + Math.round(TICKS_PER_DAY * (0.8 + rng() * 2.5)); return false; };
  if (!D || (o.vf ?? 1) < 0.35) return stop();                            // con hambre, primero a pescar: donde esté
  const i = at(grid, o.x, o.y);
  const left = i < 0 ? 9999 : D[i]; if (!o._leg || left < o._leg[0]) o._leg = [left, tick]; else if (tick - o._leg[1] > TICKS_PER_DAY * 0.25) return stop();   // hace rato que no avanza (un hielo le cerró el paso): se le van las ganas
  if (i < 0 || D[i] === 9999) {                                          // arriba de un hielo o en la orilla: primero al agua
    o.tripTo = null;                                                     // lo que había elegido era desde otro lado
    const p = seaWetAt(grid, o.x, o.y) ? null : seaBy(grid, o.x, o.y, 6); if (!p || goTo(grid, o, p[0], p[1], v * 0.45, v) === 'lost') return stop();
    return true;
  }
  if (D[i] <= 3) { const E = (grid.eth ??= {}); E.cruzaElMar = (E.cruzaElMar ?? 0) + 1; return stop(); }   // llegó a la otra costa
  if (!o.tripTo || Math.hypot(o.tripTo[0] - o.x, o.tripTo[1] - o.y) < 0.8 || tick > o.tripTo[2]) {
    // Hasta seis casillas más adelante, pero solo hasta donde se llega derecho sin tocar tierra: si en el medio había una punta de playa, salía a ella, volvía
    // al agua y daba vueltas en el mismo lugar hasta que se le iban las ganas (v913).
    const w = grid.w, mid = j => [j % w + 0.5, ((j / w) | 0) + 0.5]; let j = i, to = null;
    for (let k = 0; k < 6; k++) {
      let b = j; for (const q of [j - 1, j + 1, j - w, j + w, j - w - 1, j - w + 1, j + w - 1, j + w + 1]) if (D[q] < D[b] || (D[q] === D[b] && b !== j && rng() < 0.4)) b = q;
      if (b === j) break;
      const p = [b % w + 0.3 + rng() * 0.4, ((b / w) | 0) + 0.3 + rng() * 0.4]; if (!diveLine(grid, o.x, o.y, p[0], p[1], 0.15)) break;
      to = p; j = b;
    }
    if (!to) { const b = [i - 1, i + 1, i - w, i + w].find(q => D[q] < D[i]); to = mid(b ?? i); }   // un rincón angosto: a la casilla de al lado, que siempre se puede
    o.tripTo = [...to, tick + 500];
  }
  const swims = under || seaAt(grid, o.x, o.y), r = under ? diveTo(grid, o, o.tripTo[0], o.tripTo[1], v)
    : swims ? glideTo(o, o.tripTo[0], o.tripTo[1], v, 0.09, (x, y) => seaUnder(grid, x, y)) : amble(grid, o, o.tripTo[0], o.tripTo[1], v * 0.5, v);   // ya en el agua, la curva no lo saca a la playa
  if (r === true || r === 'wall') o.tripTo = null; o.dive = under; return true;
}
export const tripLabel = o => (o.trip ? (o.trip === 'isle' ? 'nadando mar adentro, hacia la isla de hielo' : 'nadando mar adentro, hacia la costa nevada') : null);

// Un lugar del mar para nadar, cerca y sin tierra en el medio. home: volver hacia la orilla fría; out: alejarse a pescar.
export function swimSpot(grid, rng, o, r, way = null) {
  const { far } = coldShore(grid), here = far[at(grid, o.x, o.y)] ?? 255; let best = null, bs = 1e9;
  for (let k = 0; k < 26; k++) {
    const a = rng() * Math.PI * 2, d = r * (0.35 + rng() * 0.65), x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d, i = at(grid, x, y);
    if (i < 0 || !swimLine(grid, o.x, o.y, x, y)) continue;
    const f = far[i], turn = Math.abs(Math.atan2(Math.sin(a - Math.atan2(o.hy ?? 0, o.hx ?? 1)), Math.cos(a - Math.atan2(o.hy ?? 0, o.hx ?? 1))));
    const s = (way === 'home' || here > FAR ? f : f > FAR ? f * 2 : way === 'out' ? -f * 0.4 : Math.abs(f - 5) * 0.3) + turn * 0.9 + rng();
    if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}
// La orilla fría más a mano para salir del agua, prefiriendo la que puntúe mejor (like: cuánto le atrae esa casilla). { x, y, i } o null.
export function landingNear(grid, rng, o, r, like = () => 0) {
  const { land } = coldShore(grid); let best = null, bs = 1e9;
  for (const i of land) {
    const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.55, d = Math.hypot(x - o.x, y - o.y);
    if (d > r) continue;
    const s = d - like(i, x, y) + rng() * 1.5;
    if (s < bs) { bs = s; best = { x: x + (rng() - 0.5) * 0.5, y: y + (rng() - 0.5) * 0.3, i }; }
  }
  return best;
}
// El iceberg que más le conviene para subirse, hasta r casillas. like: cuánto le atrae ese lugar. { x, y, ice } o null.
export function iceNear(grid, rng, o, r, like = () => 0) {
  let best = null, bs = 1e9;
  for (const b of bergsOf(grid)) {
    if (!firm(b) || Math.hypot(b.x - o.x, b.y - o.y) - radius(b) > r) continue;
    for (let k = 0; k < 3; k++) {
      const p = spotOn(b, rng, o); if (!p) continue;
      const s = Math.hypot(p[0] - o.x, p[1] - o.y) - like(b, p[0], p[1]) + rng(); if (s < bs) { bs = s; best = { x: p[0], y: p[1], ice: b.id }; }
    }
  }
  return best;
}
export const iceOf = (grid, o) => bergAt(grid, o.x, o.y, 1.02);
// Adónde salir del agua cuando lo persiguen: un iceberg o la orilla fría, lo que tenga más a mano sin pasarle por al lado al que lo corre.
export function refuge(grid, rng, o, from) {
  const cut = (x, y) => { const mine = Math.hypot(x - o.x, y - o.y), his = Math.hypot(x - from.x, y - from.y); return his < mine ? -(mine - his) * 2 - 3 : 0; };
  const a = iceNear(grid, rng, o, 14, (b, x, y) => cut(x, y)), l = landingNear(grid, rng, o, 12, (i, x, y) => cut(x, y)), d = p => (p ? Math.hypot(p.x - o.x, p.y - o.y) - cut(p.x, p.y) : 1e9);
  return d(a) <= d(l) ? a : l;
}
// El que se subió a un iceberg escapando: ¿sigue abajo lo que lo corría? (orcas y tiburones, a la vista)
export const lurking = (w, grid, o, tick, r = 9) => menaces(w ?? grid._w, grid, tick).some(m => m.wet && m.k !== 'leopard' && Math.hypot(m.x - o.x, m.y - o.y) < r);
// Salió del agua de un salto, o se tiró: el arco del salto (o.z). Los pingüinos toman carrera desde abajo y saltan parados arriba del hielo.
export function hopStep(grid, o, high) {
  if (o.under) { o.ice = undefined; o.hop = 0; o.z = 0; return; }        // pasa por abajo, no se sube
  const ice = bergAt(grid, o.x, o.y)?.id ?? 0;
  if ((o.ice ?? 0) !== ice) { if (!o.aloft) { o.hop = 16; burst(o.x, o.y, 'splash'); } o.ice = ice || undefined; }
  if (o.hop > 0) { o.hop--; o.z = Math.sin(o.hop / 16 * Math.PI) * high; if (!o.hop) o.z = 0; }
}
export { bergById, bergsOf, firm };
// El agua que toca esa casilla de orilla.
export function seaBy(grid, x, y, r = 3) {
  const X = Math.floor(x), Y = Math.floor(y); let best = null, bd = 1e9;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const d = Math.hypot(dx, dy); if (d < bd && seaAt(grid, X + dx + 0.5, Y + dy + 0.5)) { bd = d; best = [X + dx + 0.5, Y + dy + 0.5]; }
  }
  return best;
}
// Lo que hay para pescar desde donde está: el pez que más le tienta, o un enjambre de krill. { c, id, d } o null.
// Bajo el hielo también hay mar: para pescar, focas y pingüinos bucean por debajo (o.under) y salen por el borde.
const seaUnder = (grid, x, y) => seaWetAt(grid, x, y);
function diveLine(grid, x0, y0, x1, y1, step = 0.6) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / step);
  for (let k = 1; k <= n; k++) if (!seaUnder(grid, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)) return false;
  return true;
}
// Un tramo largo nadando en busca de comida: lo que haya de hielo en el medio lo pasa por abajo (o.dive).
export function diveTo(grid, o, tx, ty, v) {
  const r = glideTo(o, tx, ty, v, 0.1, (x, y) => seaUnder(grid, x, y)); if (bergAt(grid, o.x, o.y)) o.under = 1;
  return r;
}
// Está abajo de un hielo. Si ya no persigue nada ni va de paso, busca el borde más cercano para respirar: true mientras tanto.
export function surfacing(grid, o, v) {
  const b = bergAt(grid, o.x, o.y, 1.02);
  if (!b || !seaUnder(grid, o.x, o.y)) { o.under = undefined; return false; }
  if (!o.under || o.fish || (o.dive && o.s === 'swim')) return false;
  const a = Math.atan2(o.y - b.y, o.x - b.x), d = b.r * 1.5;
  glideTo(o, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, v, 0.2, (x, y) => seaUnder(grid, x, y)); return true;
}
export function catchNear(grid, o, r, skip = -1) {
  const { sea } = coldShore(grid); let best = null, bd = r;
  if (!sea) return null;
  for (const c of onesOf(grid, 'pfish')) {
    if (c.k !== 'pfish' || c.gone || c.L !== sea.id || c.sp === skip || Math.abs(c.x - o.x) > r || Math.abs(c.y - o.y) > r) continue;
    const id = FISH_ID[c.sp ?? 0], d = Math.hypot(c.x - o.x, c.y - o.y) / Math.max(0.2, taste(o, id));
    if (d < bd && diveLine(grid, o.x, o.y, c.x, c.y)) { bd = d; best = { c, id, d }; }
  }
  for (const c of krillNear(grid, o.x, o.y, Math.min(r, 7))) {
    const d = (1 + Math.hypot(c.x - o.x, c.y - o.y)) / Math.max(0.2, taste(o, 'krill'));
    if (d < bd && diveLine(grid, o.x, o.y, c.x, c.y)) { bd = d; best = { c, id: 'krill', d }; }
  }
  return best;
}
// Hacia dónde nada el que busca comida y no ve nada: a donde pescó la última vez, a donde pescó uno que volvió lleno, o derecho para adelante a ver
// qué hay más allá. Un tramo largo por vez, sin salir de las aguas de la costa fría.
export function searchSpot(grid, rng, o, kind, tick, dive = false) {   // dive: puede pasar por abajo del hielo
  const { far } = coldShore(grid);
  if (o.wx != null && (Math.hypot(o.wx - o.x, o.wy - o.y) < 4 || tick - o.wt > 5400)) o.wx = o.wy = o.wt = null;   // ya llegó y no hay nada, o hace mucho
  if (o.wx == null && tick - (o.askT ?? -9e9) > 600) {                    // sigue a uno que anduvo con suerte
    o.askT = tick; let best = null;
    for (const c of onesOf(grid, kind)) if (c !== o && c.k === kind && !c.gone && c.wx != null && Math.hypot(c.x - o.x, c.y - o.y) < 12 && Math.hypot(c.wx - o.x, c.wy - o.y) > 5 && (!best || c.wt > best.wt)) best = c;
    if (best) { o.wx = best.wx; o.wy = best.wy; o.wt = best.wt; }
  }
  let best = null, top = -1e9;
  for (let k = 0; k < 14; k++) {
    const a = rng() * Math.PI * 2, r = 5 + rng() * 8, x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r, i = at(grid, x, y);
    if (i < 0 || far[i] < 1 || far[i] > FAR || !seaAt(grid, x, y) || !(dive ? diveLine : swimLine)(grid, o.x, o.y, x, y)) continue;
    const s = o.wx != null ? -Math.hypot(o.wx - x, o.wy - y) : (Math.cos(a) * (o.hx ?? 1) + Math.sin(a) * (o.hy ?? 0)) * r - Math.max(0, far[i] - 10) * 0.8 + rng() * 2;
    if (s > top) { top = s; best = [x, y]; }
  }
  return best;
}
// Persigue lo que eligió (o.fish). Devuelve null si sigue, 'got' si lo atrapó o 'lost'.
export function chaseFish(grid, rng, o, { v, reach, odds, cause, kg }, tick) {
  const f = o.fish;
  if (!f || f.gone || --o.t <= 0 || !seaUnder(grid, o.x, o.y)) { o.fish = null; return 'lost'; }
  glideTo(o, f.x, f.y, v, 0.14, (x, y) => seaUnder(grid, x, y)); if (bergAt(grid, o.x, o.y)) o.under = 1;
  if (Math.hypot(f.x - o.x, f.y - o.y) > reach) { if (Math.hypot(f.x - o.x, f.y - o.y) < reach + 0.5) swimAim(o, f, f, tick, 'bite'); return null; }
  o.fish = null; swimBlow(o, f, f, tick, 'bite');
  if (f.k === 'krill') {                                                 // bocados de un enjambre
    if (rng() < 0.2) { scatter(f, o, rng); return 'lost'; }
    const got = biteOf(f, kg * 0.45, cause); if (!(got > 0)) return 'lost';
    fed(o, Math.min(0.3, got / kg * 0.6)); ate(o, 'krill', true, 0.3); burst(o.x, o.y, 'splash'); return 'got';
  }
  const id = FISH_ID[f.sp ?? 0];
  if (rng() >= odds) { f.s = 'flee'; ate(o, id, false); return 'lost'; }
  o.wx = f.x; o.wy = f.y; o.wt = tick;                                   // se acuerda de dónde pescó
  const mf = Math.max(0.12, mealFrac(o.k, id, f.sz ?? 1)); die(f, cause); fed(o, mf); ate(o, id, true, mf); o.fedAt = tick; burst(f.x, f.y, 'splash');
  return 'got';
}
// Quién anda cerca que dé miedo: gente, cazadores grandes y osos polares en tierra; tiburones y orcas en el agua. Una sola lista para todos, cada 10 ticks.
export function menaces(w, grid, tick) {
  const T = Math.floor(tick / 10); if (grid._menace?.T === T) return grid._menace.out;
  const out = [];
  if (w) for (const e of w.query('Species', 'Position')) {
    const id = w.get(e, 'Species').id;
    if ((id !== 'human' && id !== 'wolf' && id !== 'lion' && id !== 'bear' && id !== 'fox') || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain'); if (b?.asleep || b?.inside || b?.inDen) continue;
    const p = w.get(e, 'Position'), m = id === 'human' && w.get(e, 'Mover'); out.push({ x: p.x, y: p.y, e, k: id, low: m?.crawl ? (m.path.length ? 0.45 : 0.2) : 1 });   // low: a la que se le acercan arrastrándose le parece otra foca (ice-jobs.js)
  }
  for (const c of grid.critters) if (!c.gone && !c.young) {
    if (c.k === 'kraken' && c.s !== 'lurk') out.push({ x: c.x, y: c.y, c, k: 'kraken', noise: 2.5, wet: true });
    if (c.k === 'polar' && c.s !== 'rest' && c.s !== 'eat') out.push({ x: c.x, y: c.y, c, k: 'polar', noise: c.s === 'wait' ? 0.4 : c.s === 'stalk' ? 1 : 2.5 });
    else if (c.k === 'leopard' && !DRYL.has(c.s)) out.push({ x: c.x, y: c.y, c, k: 'leopard', noise: c.s === 'lurk' ? 0.25 : c.s === 'hunt' ? 1.6 : 0.8, wet: true });
    else if ((c.k === 'shark' || c.k === 'orca') && c.s !== 'beached') out.push({ x: c.x, y: c.y, c, k: c.k, noise: c.k === 'orca' ? 1.6 : 1, wet: true });
  }
  grid._menace = { T, out };
  return out;
}
// ---- la foca leopardo (leopards.js) ----
// Quieta junto al borde casi no se la ve: solo de a ratos asoma los ojos. Al que la vio desde arriba le queda el recuerdo del lugar, y los de al lado se enteran
// por él. leoAt: cuándo la vio (o le avisaron).
const DRYL = new Set(['rest', 'nurse', 'crawl', 'back', 'pup']);
export const hidden = (m, rng) => m.k === 'leopard' && m.c?.s === 'lurk' && rng() > 0.12;
export function spotLeopard(w, grid, rng, o, tick, night) {
  for (const m of menaces(w, grid, tick)) {
    if (m.k !== 'leopard') continue; const d = Math.hypot(m.x - o.x, m.y - o.y);
    if (d > 6.5 || hidden(m, rng) || !notices(w, o, m, d, night)) continue;
    if (tick - (o.leoAt ?? -1e9) > 300) { scared(o, m.x, m.y, tick, 'leopard', 0.25); o.squawk = tick + 60; (grid.eth ??= {}).leopardoVista = (grid.eth.leopardoVista ?? 0) + 1; }
    o.leoAt = tick;
    for (const c of onesOf(grid, o.k)) if (c !== o && c.k === o.k && !c.gone && !dozing(c) && tick - (c.leoAt ?? -1e9) > 300 && Math.hypot(c.x - o.x, c.y - o.y) < 3) { c.leoAt = tick - 150; c.look = { x: m.x, y: m.y, until: tick + 80 }; }
    return m;
  }
  return null;
}
// ¿Duda antes de tirarse? El nervioso, más rato; con hambre de verdad, se anima igual.
export function doubts(o, tick) { const m = mindOfC(o); return tick - (o.leoAt ?? -1e9) < 350 + 900 * m.nervous && (o.vf ?? 1) > 0.18 + 0.3 * m.bold; }
// Va hasta (tx, ty) por donde se pueda: derecho y, si hay algo en el medio, por el camino de tierra que le da la vuelta. true: llegó; 'lost': no hay por dónde.
export function goTo(grid, o, tx, ty, land, sea) {
  if ((grid.tickNow ?? 0) < (o.noWay ?? 0)) return false;                // recién probó y no había por dónde: espera un poco
  const w = o.way?.length && o.wayTo === tx + ty * 1000 ? o.way[0] : null, r = amble(grid, o, w ? w[0] : tx, w ? w[1] : ty, land, sea);
  if (r === true) { if (!w) return true; o.way.shift(); return false; }
  if (r !== 'wall') return false;
  const p = findPath(grid, Math.floor(o.x), Math.floor(o.y), Math.floor(tx), Math.floor(ty), { adjacent: true, maxNodes: 3000 });
  if (!p?.length || w) { o.way = null; o.noWay = (grid.tickNow ?? 0) + 120; return 'lost'; }
  o.way = p.map(q => [q[0] + 0.5, q[1] + 0.55]); o.wayTo = tx + ty * 1000;
  return false;
}
