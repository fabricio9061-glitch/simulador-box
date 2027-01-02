import { finishSteps } from '../core/slices.js';
// El plan del pueblo: antes de clavar una estaca, los aldeanos miran el terreno. Todo sale de una sola cuenta, cuánto se camina
// desde el centro sin cruzar agua ni roca (landField): lo que queda del otro lado del río está lejos, aunque a vuelo de pájaro
// esté cerca. Con eso eligen dónde va cada edificio según para qué sirve, juntan los campos en un solo lugar, trazan los senderos
// que unen las puertas con el centro y deciden hasta dónde llega la frontera. La muralla está en town.js.
import { MinHeap } from '../core/heap.js';
import { B } from './biomes.js';
import { BUILD, bigKind } from './build.js';
import { FARM, fieldOwner } from './farm.js';
import { shunned } from './shunned.js';
import { onDig } from './on-den.js';
import { dangerAt } from './danger.js';
import { canPlow, onCave, onRock } from './ground.js';
import { dirty } from './clearing.js?v=945';
import { KEPT, keptAt } from './kept.js?v=945';

const EFFORT = { [B.beach]: 1.2, [B.savanna]: 1, [B.meadow]: 1, [B.forest]: 1.2, [B.hills]: 1.25, [B.cherry]: 1.1, [B.jungle]: 1.6, [B.frost]: 1.5, [B.desert]: 1.5, [B.waste]: 6 };   // lo que cuesta andar y vivir ahí
export const solidLand = (grid, x, y) => grid.terrainPassable(x, y) && !onRock(grid, x, y);

// Distancia caminando desde el centro a cada casilla (Infinity: no se llega por tierra). Devuelve { D, prev }.
export function landField(grid, [cx, cy], max = 60, vid = null) {      // vid: sin entrar en el territorio de otro pueblo
  const W = grid.w, n = W * grid.h, D = new Float32Array(n).fill(Infinity), prev = new Int32Array(n).fill(-1), q = new MinHeap();
  const foreign = i => vid != null && grid.terr != null && grid.terr[i] >= 0 && grid.terr[i] !== vid;
  // Las diagonales preguntan por las mismas esquinas muchas veces. Solo vale para este origen y territorio.
  const pass = new Uint8Array(n);
  const ok = (x, y) => {
    if (!grid.inside(x, y)) return false;
    const i = y * W + x;
    if (!pass[i]) {
      const clear = grid.terrainPassable(x, y) && !foreign(i) && (!onRock(grid, x, y) || Math.max(Math.abs(x - cx), Math.abs(y - cy)) < 5);
      pass[i] = clear ? 1 : 2;
    }
    return pass[i] === 1;
  };
  D[cy * W + cx] = 0; q.push(cy * W + cx, 0);
  const done = new Uint8Array(n);
  while (q.size) {
    const i = q.pop(), x = i % W, y = (i / W) | 0;
    if (done[i]) continue;
    done[i] = 1;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const tx = x + dx, ty = y + dy, j = ty * W + tx;
      if (!ok(tx, ty) || (dx && dy && (!ok(tx, y) || !ok(x, ty)))) continue;
      const d = D[i] + (dx && dy ? 1.414 : 1) * (EFFORT[grid.map.bio[j]] ?? 1.3);
      if (d < D[j] && d <= max) { D[j] = d; prev[j] = i; q.push(j, d); }
    }
  }
  return { D, prev };
}

// Cuántas casillas hay hasta el agua o la roca más cercana (0 = es agua o roca), hasta `max`.
export function toBarrier(grid, max = 6) {
  // Distancia en cuatro direcciones. La primera pasada trae la de arriba y la izquierda,
  // la vuelta completa desde abajo y la derecha. Sin una cola con todas las casillas del mar.
  const W = grid.w, n = W * grid.h, out = new Uint8Array(n), far = max + 1;
  for (let i = 0; i < n; i++) {
    const x = i % W;
    if (solidLand(grid, x, (i / W) | 0)) out[i] = Math.min(far, x ? out[i - 1] + 1 : far, i >= W ? out[i - W] + 1 : far);
  }
  for (let i = n - 1; i >= 0; i--) {
    if (out[i] > 1) out[i] = Math.min(out[i], (i + 1) % W ? out[i + 1] + 1 : far, i + W < n ? out[i + W] + 1 : far);
  }
  return out;
}

// Los edificios y las obras grandes del pueblo: [x, y, tipo].
const KIND_OF = { [BUILD.HUT]: 'hut', [BUILD.BARRACKS]: 'barracks', [BUILD.MILL]: 'mill', [BUILD.SMITHY]: 'smithy', [BUILD.HEALER]: 'healer', [BUILD.GRANARY]: 'granary', [BUILD.APIARY]: 'apiary', [BUILD.PLAZA]: 'plaza', [BUILD.TAVERN]: 'tavern', [BUILD.PRESS]: 'press', [BUILD.LOOKOUT]: 'lookout', [BUILD.RACK]: 'rack', [BUILD.MARKET]: 'market', [BUILD.CASTLE]: 'castle' };
const LOOSE = new Set(['leanto', 'pile', 'shrine', 'memorial', 'dock']);
export function buildingsOf(grid, village) {
  const out = [], vid = village.id ?? 0, w = grid._cw;
  if (w) for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure');
    if ((st.village ?? 0) !== vid || LOOSE.has(st.kind)) continue;
    const p = w.get(e, 'Position'); out.push([Math.floor(p.x), Math.floor(p.y), st.hall && st.kind === 'hut' ? 'castle' : st.kind, e]);
  }
  for (const i of grid.planList) if (KIND_OF[grid.plan[i]] && grid.planOwner[i] === vid) out.push([i % grid.w, (i / grid.w) | 0, KIND_OF[grid.plan[i]]]);
  return out;
}

// Detrás de una cueva (mirando desde el centro) no conviene poner nada: el oso necesita su salida al monte y la muralla tiene que
// poder rodearla. Cuánto resta un lugar así.
export function behindDen(grid, [cx, cy], x, y) {
  let s = 0;
  for (const l of [grid.caves, grid.bearDens]) for (const c of l ?? []) {
    const d = Math.hypot(c.x - cx, c.y - cy);
    if (d < 7 || d > 40) continue;
    const ux = (c.x - cx) / d, uy = (c.y - cy) / d, along = (x - cx) * ux + (y - cy) * uy, off = Math.abs((x - cx) * uy - (y - cy) * ux);
    if (along > d - 4 && off < 9) s += Math.min(12, (9 - off) * 2.5);
  }
  return s;
}
const WALLS = new Set([BUILD.PALISADE, BUILD.WALL, BUILD.GATE]);
const byWall = (grid, x, y) => { for (let dy = -4; dy <= 2; dy++) for (let dx = -3; dx <= 3; dx++) if (grid.inside(x + dx, y + dy)) { const i = (y + dy) * grid.w + x + dx; if (WALLS.has(grid.built[i]) || WALLS.has(grid.plan[i])) return true; } return false; };   // el techo taparía la muralla

// ---- la muralla guardada ----
// Lo de adentro se guarda en tramos [desde, cuántas, ...] para que ocupe poco en la partida.
export const packMask = m => { const out = []; for (let i = 0; i < m.length; i++) if (m[i]) { let n = 1; while (m[i + n]) n++; out.push(i, n); i += n; } return out; };
export function wallMask(grid, village) {
  const runs = village.wallMask;
  if (!runs) return null;
  const m = new Uint8Array(grid.w * grid.h);
  for (let k = 0; k < runs.length; k += 2) m.fill(1, runs[k], runs[k] + runs[k + 1]);
  return m;
}

// ---- dónde va cada edificio ----
// Puntaje de menos a más conveniente. Lo que vale para todos: cerca caminando, en fila con otra casa y con la puerta a la calle,
// lejos del agua que crece, del volcán y de donde atacaron, sin comerse el campo. Después, lo propio de cada uno.
const near = (list, x, y) => list.reduce((d, b) => Math.min(d, Math.hypot(b[0] - x, b[1] - y)), Infinity);
const WHY = {
  hut: v => (v.beside ? 'al lado de otra casa, pared con pared' : v.row ? 'en fila con las otras casas' : 'cerca del centro'), mill: () => 'al lado del campo, para no cargar el trigo de lejos', smithy: () => 'apartada de los techos de paja, por las chispas de la fragua',
  rack: () => 'en un claro cerca del almacén, al sol y al viento',
  castle: v => (v.high ? 'en un alto, aparte de las casas' : 'aparte de las casas, con lugar alrededor'),
  lookout: v => (v.high ? 'en un alto, desde donde se ve venir a cualquiera' : 'en el borde del pueblo, del lado por donde vino el peligro'),
  market: v => (v.far ? (v.guests ? 'en el claro libre más cerca del almacén, del lado por donde llegan los comerciantes' : 'en el claro libre más cerca del almacén') : v.guests ? 'a un paso del almacén, del lado por donde llegan los comerciantes' : 'a un paso del almacén'),
  barracks: () => 'en el borde del pueblo, para salir rápido', healer: v => (v.wet ? 'en un lugar tranquilo cerca del agua' : 'en un lugar tranquilo'), granary: () => 'entre el campo y el almacén', tavern: () => 'frente a la plaza', press: v => (v.grove ? 'cerca de los olivos, para no cargar tanto' : 'cerca del almacén'),
};
// ¿Una casa puesta ahí taparía el centro? El campamento crece hasta ser una casa de piedra y saca la fogata al costado, y en las partidas de antes de la v920 es el castillo: su
// lugar (7 de ancho por 6 de alto, y la fogata al oeste) queda guardado desde el primer día.
export const onCastle = (dx, dy) => { const hit = (a, b, c, d) => dx + 2 >= a && dx - 2 <= b && dy + 1 >= c && dy - 3 <= d; return hit(-3, 3, -4, 1) || hit(-6, -4, -1, 2); };
const byCastle = (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy)) < 5 || onCastle(dx, dy);
export function chooseSite(...args) { return finishSteps(chooseSite.parts(...args)); }
chooseSite.parts = function* (grid, village, kind, { fits, extra = [], land = null, count = 1, snug = false, terrain = {} }) {   // snug: isla muy chica, ya no queda otro lugar: usan también el que se guardaba para el castillo y corren un sendero (housing.js)
  const [cx, cy] = village.center, W = grid.w, { D } = land ?? (terrain.land ??= landField(grid, village.center, 46, village.id ?? 0)), towns = [...buildingsOf(grid, village), ...extra];
  yield;
  const mask = wallMask(grid, village), wall = (terrain.wall ??= toBarrier(grid, 5)), tick = grid.tickNow ?? 0, fields = village.fields ?? [], vid = village.id ?? 0;
  const huts = towns.filter(b => b[2] === 'hut'), mills = towns.filter(b => b[2] === 'mill'), plaza = towns.filter(b => b[2] === 'plaza');
  const scare = kind === 'lookout' ? (grid.dangers ?? []).filter(o => Math.hypot(o.x - cx, o.y - cy) < 40).at(-1) : null, farms = grid.farmList.filter(i => fieldOwner(grid, i) === vid).map(i => [i % W, (i / W) | 0]);
  const guests = kind === 'market' ? Object.values(village.guests ?? {}) : [];
  const edge = huts.reduce((r, b) => Math.max(r, D[b[1] * W + b[0]] === Infinity ? 0 : D[b[1] * W + b[0]]), 8), out = [];
  const open = (x, y) => {
    const i = y * W + x;
    if (!(D[i] < Infinity) || shunned(village, x, y, 6, tick) || (snug ? Math.max(Math.abs(x - cx), Math.abs(y - cy)) < 5 : byCastle(x - cx, y - cy)) || !grid.inside(x, y + 2) || !wall[i + W] || !wall[i + 2 * W]) return false;   // la puerta da al sur
    return !((!snug && [-1, 0, 1].some(a => [-1, 0, 1].some(b => grid.street?.[i + a * W + b] === 2))) || byWall(grid, x, y) || !fits(x, y));   // ni tapando un sendero
  };
  // Los candidatos son locales. En cada pausa se conserva el orden de recorrido y desempate.
  const R = 34;
  let scanned = 0;
  const rough = (village.huts?.length ?? 0) < 4;                          // recién llegados y durmiendo afuera: el lugar más limpio, aunque quede unos pasos más lejos (se pasaban medio día despejando antes de la primera casa, v894)
  for (let y = Math.max(0, cy - R); y <= Math.min(grid.h - 1, cy + R); y++) for (let x = Math.max(0, cx - R); x <= Math.min(W - 1, cx + R); x++) {
    if (!(scanned++ % 256)) yield;
    if (!open(x, y)) continue;
    const i = y * W + x, d = D[i];
    let s = d + Math.max(0, d - Math.hypot(x - cx, y - cy) * 1.15 - 3) * 0.8, row = false, col = false, beside = false, front = false, close = Infinity;
    for (const b of towns) {
      const dx = Math.abs(b[0] - x), dy = Math.abs(b[1] - y);
      close = Math.min(close, Math.max(dx, dy));
      if (dy === 0 && dx === 4 && b[2] === 'hut') beside = row = true;       // pared con pared (build-room.js)
      if (dy === 0 && dx >= 5 && dx <= 7) row = true;
      if (dy === 5 && dx < 4) front = true;
      if (dx === 0 && dy >= 5 && dy <= 7) col = true;
    }
    s -= (kind === 'hut' && beside ? 9 : row ? 5 : 0) + (col ? 3 : 0) - (kind === 'hut' && front ? 2 : 0) + (!beside && (x - cx) % 5 === 0 && (y - cy) % 5 === 0 ? 2 : 0);
    if (close > 9) s += (close - 9) * 2;                                    // solo en el medio del campo: peligroso y lejos de todos
    if (wall[i] < 3) s += (3 - wall[i]) * 2.5;
    const bio = grid.map.bio[i]; s += bio === B.waste ? 40 : bio === B.beach || bio === B.desert ? 5 : bio === B.jungle ? 3 : bio === B.frost ? 6 : bio === B.hills ? 1.5 : 0;
    s += dangerAt(grid, x, y, tick) * 0.6;
    for (const v of grid.volcanoes ?? []) s += Math.max(0, 15 - Math.hypot(v.x - x, v.y - y)) * 1.5;
    let trees = 0; for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) if (dirty(grid, (y + dy) * W + x + dx)) trees++;
    s += Math.max(0, trees - 2) * (kind !== 'hut' ? 1.4 : rough ? 6 : 2.6);                                      // buscan un claro: talar un lugar entero lleva más que caminar unos pasos (dos o tres árboles sirven de madera)
    const crop = near(farms, x, y), plot = near(fields, x, y);
    if (kind === 'mill') s = s * 0.35 + Math.abs(Math.min(crop, plot) - 4) * 2.5 + trees * 2.5;   // mejor despejado: con árboles encima, el molino pasaba días marcado sin que nadie lo empezara (v879)
    else { if (crop < 4) s += (4 - crop) * 4; if (plot < 8) s += (8 - plot) * 4; }
    if (kind === 'smithy') s += Math.max(0, 8 - near(huts, x, y)) * 2.5;
    if (kind === 'barracks') s = s * 0.5 + Math.abs(d - edge) * 0.8;
    if (kind === 'castle') s = s * 0.5 + Math.abs(Math.hypot(x - cx, y - cy) - 13) * 1.4 + Math.max(0, 7 - near(huts, x, y)) * 2 - (bio === B.hills ? 7 : 0);   // aparte, pero del pueblo
    if (kind === 'rack') s = s * 0.6 + trees * 8;                           // un claro de verdad: a la sombra no se seca nada, y despejar llevaba más días que hacerlo
    if (kind === 'lookout') s = s * 0.5 + Math.abs(d - edge) * 0.8 - (bio === B.hills ? 5 : 0) + (scare ? Math.min(14, Math.hypot(scare.x - x, scare.y - y) * 0.35) : 0);   // hacia donde lastimaron a alguien, y mejor en una loma
    if (kind === 'market') s = s * 0.5 + Math.abs(Math.hypot(x - cx, y - cy) - 6) * 2 + (bio === B.frost ? 8 : 0) + (guests.length ? Math.min(8, (near(guests, x, y) - near(guests, cx, cy) + 7) * 0.5) : 0);   // cerca del almacén, que de ahí se trae todo
    if (kind === 'healer') s += Math.min(8, wall[i]) * 0.8 + Math.max(0, 8 - d) * 0.8;
    if (kind === 'granary') s = s * 0.6 + Math.min(20, near(mills, x, y)) * 0.6;
    if (kind === 'tavern' && plaza.length) s = s * 0.3 + near(plaza, x, y) * 1.6;
    if (kind === 'press' && village.orchard?.length) s = s * 0.8 + Math.min(20, Math.min(...village.orchard.map(j => Math.hypot(j % W - x, ((j / W) | 0) - y)))) * 0.7;
    s += behindDen(grid, village.center, x, y);
    if (mask && !mask[i]) s += 14;                                          // primero se llena lo que ya está dentro de la muralla
    out.push([s, x, y, row, wall[i] <= 5, bio === B.hills, beside]);
  }
  if (!out.length) return count > 1 ? [] : null;
  yield;
  out.sort((a, b) => a[0] - b[0]);
  if (kind === 'hut') {                                                    // miran que al costado entren otras: donde la hilera puede seguir
    for (const o of out.slice(0, 60)) for (const k of [-4, 4]) if (open(o[1] + k, o[2])) o[0] -= 4;
    out.sort((a, b) => a[0] - b[0]);
  }
  if (count > 1) {                                                          // las próximas casas que van a hacer falta: la muralla les deja lugar
    const next = [];
    for (const [, x, y] of out) { if (next.length >= count) break; if (next.every(n => Math.max(Math.abs(n[0] - x), Math.abs(n[1] - y)) >= 5)) next.push([x, y]); }
    return next;
  }
  const [, x, y, row, wet, high, beside] = out[0], at = [x, y];
  at.why = WHY[kind]?.({ row, beside, wet, high, guests: guests.length > 0, far: Math.hypot(x - cx, y - cy) > 9, grove: !!village.orchard?.length }) ?? null;
  return at;
}

// ---- los campos: un lugar para sembrar, no lotes sueltos ----
export const FIELD_R = 5.7;                                                  // radio de cada campo; cuando se llena, eligen otro al lado
const lake = (grid, i) => (grid.lakeId?.[i] ?? -1) >= 0 && !!grid.lakeWet?.[i];
export function fieldFree(grid, x, y) {
  if (!grid.inside(x, y) || !grid.passable(x, y) || !canPlow(grid, x, y)) return false;
  const i = y * grid.w + x;
  if (grid.street?.[i] === 2 || grid.road?.[i] > 1 || (grid.pen?.[i] ?? -1) >= 0 || keptAt(grid, x, y, 1)) return false;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {       // una casilla de aire alrededor de casas, cercas y obras
    if (!grid.inside(x + dx, y + dy)) return false;
    const j = i + dy * grid.w + dx;
    if (grid.blocked[j] || grid.built[j] || grid.plan[j]) return false;
  }
  return true;
}
// Cada pueblo tiene su campo: nadie siembra en tierra de otro ni a menos de FIELD_GAP casillas de ella, así entre dos campos siempre queda pasto.
export const FIELD_GAP = 2, MADE_LAND = 2;                                   // MADE_LAND: cuánta tierra da cada casilla de campo, cerca o camino
export function nearOthers(grid, i, id) {
  const T = grid.terr, W = grid.w, x = i % W; if (!T) return false;
  for (let dy = -FIELD_GAP; dy <= FIELD_GAP; dy++) for (let dx = -FIELD_GAP; dx <= FIELD_GAP; dx++) { const o = grid.inside(x + dx, ((i / W) | 0) + dy) ? T[i + dy * W + dx] : -1; if (o >= 0 && o !== id) return true; }
  return false;
}
export function chooseField(...args) { return finishSteps(chooseField.parts(...args)); }
chooseField.parts = function* (grid, village) {
  const [cx, cy] = village.center, W = grid.w, { D } = landField(grid, village.center, 40, village.id ?? 0), homes = buildingsOf(grid, village), old = village.fields ??= [], mask = wallMask(grid, village), tick = grid.tickNow ?? 0;
  // Los campos candidatos se superponen. Cada casilla se comprueba una vez hasta elegir el centro.
  const vid = village.id ?? 0, tight = grid.terr?.some(o => o >= 0 && o !== vid);
  const checked = new Uint8Array(W * grid.h), CLOSED = 1, OWN = 2, FREE = 3;
  const check = (x, y, i) => {
    if (tight && nearOthers(grid, i, vid)) return CLOSED;
    if (grid.farm[i]) return OWN;
    return solidLand(grid, x, y) && D[i] !== Infinity && fieldFree(grid, x, y) ? FREE : CLOSED;
  };
  let best = null, bs = Infinity, scrap = null, ss = Infinity, scanned = 0;
  for (let y = cy - 30; y <= cy + 30; y += 2) for (let x = cx - 30; x <= cx + 30; x += 2) {
    if (!(scanned++ % 64)) yield;
    if (!grid.inside(x, y) || !(D[y * W + x] >= 9) || D[y * W + x] === Infinity || shunned(village, x, y, FIELD_R * 1.7, tick) || old.some(f => Math.hypot(f[0] - x, f[1] - y) < FIELD_R * 1.7) || near(homes, x, y) < 7) continue;
    let room = 0, rich = 0, water = 0, own = 0, wild = 0;
    for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
      const tx = x + dx, ty = y + dy, r2 = dx * dx + dy * dy, j = ty * W + tx;
      if (!grid.inside(tx, ty)) continue;
      if (r2 > FIELD_R * FIELD_R) { if (lake(grid, j)) water = 1; continue; }
      const use = checked[j] ||= check(tx, ty, j);
      if (use === CLOSED) continue;
      if (use === OWN) { own++; continue; }
      room++; if (grid.map.bio[j] === B.meadow) rich++;
      if (r2 < 16 && dirty(grid, j)) wild++;                                     // lo primero que van a arar: cuántos árboles y matas hay que sacar
    }
    if (room + own < (tight ? 28 : 55)) {                                    // apretados contra un vecino, se arreglan con un campo más chico
      const t = D[y * W + x] - room; if (room >= 10 && t < ss) { ss = t; scrap = [x, y]; }
      continue;
    }
    const s = (room + own < 55 ? 30 : 0) + D[y * W + x] + Math.max(0, D[y * W + x] - Math.hypot(x - cx, y - cy) * 1.15 - 3) * 1.5 - (room + own) * 0.2 - rich * 0.06 + wild * 0.9 - own * 0.25 - water * 3 + (mask && !mask[y * W + x] ? 6 : 0) + dangerAt(grid, x, y, tick) * 0.5 + behindDen(grid, village.center, x, y) + (old.length ? near(old, x, y) * 0.4 : 0);
    if (s < bs) { bs = s; best = [x, y]; }
  }
  best ??= scrap;                                                            // entre rocas y vecinos no entra otro campo: una huerta en el pedazo que quede, antes que pasar hambre
  if (best) old.push(best);
  return best;
}
// Las casillas para sembrar hoy: el campo crece desde su centro hacia afuera, todo junto.
export function growField(...args) { return finishSteps(growField.parts(...args)); }
growField.parts = function* (grid, village, n) {
  const W = grid.w, vid = village.id ?? 0;
  if (village.fields && grid.terr) village.fields = village.fields.filter(f => { const o = grid.terr[f[1] * W + f[0]]; return o < 0 || o === vid; });   // la frontera se corrió: ese ya no es de ellos
  for (let k = 0; k < 6; k++) {
    const f = village.fields?.[k] ?? (yield* chooseField.parts(grid, village));
    if (!f) return [];
    const out = [], R = Math.ceil(FIELD_R);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const r = Math.hypot(dx, dy), x = f[0] + dx, y = f[1] + dy;
      if (r <= FIELD_R && grid.inside(x, y) && grid.farm[y * W + x] === FARM.NONE && fieldFree(grid, x, y) && !nearOthers(grid, y * W + x, vid)) out.push([r + (dirty(grid, y * W + x) ? 3 : 0), x, y]);   // primero lo despejado
    }
    if (out.length >= 6) return out.sort((a, b) => a[0] - b[0]).slice(0, n).map(o => [o[1], o[2]]);
  }
  return [];
}

// ---- senderos ----
// Cada puerta se une con el centro por el camino que menos dobla y que aprovecha los senderos que ya hay. grid.street: 2 es
// sendero, 1 está al lado. Los aldeanos lo marcan pisándolo: por ahí caminan (roads.js) y el resto del pasto se salva.
const markStreet = (grid, i) => {
  const S = grid.street ??= new Uint8Array(grid.w * grid.h), x = i % grid.w, y = (i / grid.w) | 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (grid.inside(x + dx, y + dy) && !S[i + dy * grid.w + dx]) S[i + dy * grid.w + dx] = 1;
  S[i] = 2;
};
const SIDE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const crossable = (grid, i) => { const b = grid.built[i]; return !b || b === BUILD.PLAZA || b === BUILD.GATE; };
function route(grid, village, from, steps, houses, going) {
  const W = grid.w, [cx, cy] = village.center, best = new Map(), came = new Map(), q = new MinHeap(), T = steps;
  const cost = (x, y) => {
    if (!solidLand(grid, x, y) || onCave(grid, x, y, 1)) return Infinity;
    const i = y * W + x;
    if (onDig(grid, i) || grid.blocked[i] || bigKind(grid.plan[i]) || grid.plan[i] === BUILD.FENCE || !(crossable(grid, i) || going.has(i))) return Infinity;
    if (T.has(i)) return 0.3;
    return 1 + (houses.has(i) ? 6 : 0) + (grid.farm[i] ? 5 : 0) + (grid.plan[i] ? 3 : 0) + (grid.tree[i] ? 0.6 : 0) + (grid.bush[i] ? 0.6 : 0) + (grid.ore?.[i] ? 4 : 0) - (grid.road[i] ? 0.25 : 0);
  };
  const s = from[1] * W + from[0];
  if (cost(...from) === Infinity) return null;
  for (let d = 0; d < 4; d++) { best.set(s * 4 + d, 0); q.push(s * 4 + d, 0); }
  let end = -1, endCost = 40 + 1.8 * Math.hypot(from[0] - cx, from[1] - cy), seen = 0;   // un rodeo por media isla no es un sendero: esperan a que haya paso
  while (q.size && seen++ < 24000) {
    const k = q.pop(), i = k >> 2, d = k & 3, g = best.get(k), x = i % W, y = (i / W) | 0;
    if (g >= endCost) break;
    if (T.has(i) && i !== s) { const c = g + T.get(i) * 0.4; if (c < endCost) { endCost = c; end = k; } }   // un sendero que ya va al centro
    if (Math.max(Math.abs(x - cx), Math.abs(y - cy)) > 44) continue;
    for (let e = 0; e < 4; e++) {
      if (((e + 2) & 3) === d) continue;
      const tx = x + SIDE[e][0], ty = y + SIDE[e][1], c = grid.inside(tx, ty) ? cost(tx, ty) : Infinity;
      if (c === Infinity) continue;
      const n = (ty * W + tx) * 4 + e, ng = g + c + (e === d ? 0 : 1.6);
      if (ng < (best.get(n) ?? Infinity)) { best.set(n, ng); came.set(n, k); q.push(n, ng); }
    }
  }
  if (end < 0) return null;
  const out = [];
  for (let k = end; k != null; k = came.get(k)) out.push(k >> 2);
  return out;                                                              // del sendero hacia la puerta
}
// Una vez cada tanto: los edificios, corrales, campos y portones que todavía no tienen su sendero.
export function streetSystem(w, grid, village, tick) {
  if (village.streets && !grid.streetsOf?.has(village.id ?? 0)) { (grid.streetsOf ??= new Set()).add(village.id ?? 0); for (const i of village.streets) markStreet(grid, i); }   // al cargar una partida
  if (tick % 600 || !village.center || village.storage == null || !w.has(village.storage, 'Structure') || w.get(village.storage, 'Structure').kind === 'stash') return;
  const W = grid.w, [cx, cy] = village.center, vid = village.id ?? 0;
  if (!village.streets) {
    const s = [[0, 2], [0, 3], [1, 2], [-1, 2], [2, 1], [-2, 1], [0, -2]].map(([dx, dy]) => [cx + dx, cy + dy]).find(([x, y]) => grid.passable(x, y) && !grid.built[y * W + x]);
    if (!s) return;
    village.streets = [s[1] * W + s[0]]; markStreet(grid, village.streets[0]); (grid.streetsOf ??= new Set()).add(vid);
  }
  village.streets = village.streets.filter(i => { const ok = !onDig(grid, i) && !grid.blocked[i] && solidLand(grid, i % W, (i / W) | 0) && crossable(grid, i); if (!ok && grid.street) grid.street[i] = 1; return ok; });
  if (!village.streets.length) { village.streets = null; return; }
  const steps = new Map(), q = [village.streets[0]], all = new Set(village.streets), going = new Set(village.oldWall ?? []);
  steps.set(q[0], 0);
  for (let k = 0; k < q.length; k++) for (const d of [1, -1, W, -W]) { const j = q[k] + d; if (all.has(j) && !steps.has(j)) { steps.set(j, steps.get(q[k]) + 1); q.push(j); } }
  if (steps.size < all.size) { for (const i of all) if (!steps.has(i)) grid.street[i] = 1; village.streets = [...steps.keys()]; }   // un tramo cortado (por la muralla, una casa) se abandona
  const homes = buildingsOf(grid, village), houses = new Set(), doors = new Set();
  for (const [x, y, kind] of homes) if (kind !== 'well' && kind !== 'plaza') for (let dy = -3; dy <= 0; dy++) for (let dx = -2; dx <= 2; dx++) houses.add((y + dy) * W + x + dx);
  // Delante de las casas el sendero va por la vereda, una casilla más afuera, y no por donde entraría otra casa al costado: así la hilera puede seguir.
  for (const [x, y, kind] of homes) if (kind === 'castle') { for (let dy = -4; dy <= 1; dy++) for (let dx = -3; dx <= 3; dx++) if (dx || dy < 1) houses.add((y + dy) * W + x + dx); } else if (kind === 'hut') { doors.add((y + 1) * W + x); for (let dy = -3; dy <= 1; dy++) for (let dx = -6; dx <= 6; dx++) if (dx || dy < 1) houses.add((y + dy) * W + x + dx); }
  for (const i of doors) houses.delete(i);
  for (const k of grid.kept ?? []) for (let dy = KEPT[2]; dy <= KEPT[3]; dy++) for (let dx = KEPT[0]; dx <= KEPT[1]; dx++) houses.add((k.y + dy) * W + k.x + dx);   // ni por donde va a ir el molino
  const goals = [];
  for (const [x, y, kind, e] of homes) if (e != null && e !== village.storage) goals.push([kind === 'plaza' ? [x, y + 3] : [x, y + 1], `e${e}`]);
  for (const e of w.query('Structure', 'Position')) { const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); if (st.kind === 'dock' && (st.village ?? 0) === vid) goals.push([dockFoot(grid, p), `e${e}`]); }
  for (const p of grid.pens ?? []) { const x = p.gate % W, y = (p.gate / W) | 0; if (Math.hypot(x - cx, y - cy) < 40 && (grid.terr?.[p.gate] ?? vid) === vid) { const o = SIDE.map(([a, b]) => [x + a, y + b]).find(([a, b]) => grid.pen[b * W + a] !== p.id && grid.passable(a, b)); if (o) goals.push([o, `p${p.gate}`]); } }
  if (!going.size) for (const g of village.gates ?? []) if (grid.built[g] === BUILD.GATE) goals.push([[g % W, (g / W) | 0], `g${g}`]);
  const failed = village.noStreet ??= {};
  let n = 0;
  for (const [at, key] of goals.sort((a, b) => (a[0] ? Math.hypot(a[0][0] - cx, a[0][1] - cy) : 0) - (b[0] ? Math.hypot(b[0][0] - cx, b[0][1] - cy) : 0))) {
    if (!at || steps.has(at[1] * W + at[0]) || (failed[key] ?? 0) > tick) continue;
    if (n++ >= 3) break;                                                     // de a pocos: el pueblo no se traza en un rato
    const path = route(grid, village, at, steps, houses, going);
    if (!path) { failed[key] = tick + 7200; continue; }                       // si no hay por dónde, prueban en un par de días
    let d = steps.get(path[0]) ?? 0;
    for (const i of path) { if (!steps.has(i)) { steps.set(i, ++d); village.streets.push(i); markStreet(grid, i); } else d = steps.get(i); }
  }
}
function dockFoot(grid, p) {                                          // la casilla de tierra al pie del muelle más cercana al pueblo
  const x = Math.floor(p.x), y = Math.floor(p.y);
  let best = null, bd = Infinity;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const i = (y + dy) * grid.w + x + dx;
    if (!grid.inside(x + dx, y + dy) || !solidLand(grid, x + dx, y + dy) || grid.blocked[i]) continue;
    const d = Math.abs(dx) + Math.abs(dy); if (d && d < bd) { bd = d; best = [x + dx, y + dy]; }
  }
  return best;
}

// ---- hasta dónde llega el pueblo ----
// Solo da tierra lo que está en pie: un plano o una obra a medio hacer no suma nada hasta que se termina (v333).
// La frontera se camina: crece con cada vivienda y se detiene en el agua y en la roca. Si a pocos pasos hay un río o una sierra,
// llega hasta ahí, porque es un límite que se ve y se defiende solo. Donde dos pueblos se tocan, el lugar es del que lo tiene más cerca.
// Todo lo que un pueblo hizo da tierra, también en suelo ajeno: casas, talleres, muelles, minas, huertas, campos arados, cercas, muros y
// caminos (grid.maker). grid.madeAt: de quién es cada casilla con algo hecho, para saber después si se la sacó a otro (kingdoms.js).
export function claimLand(...args) { return finishSteps(claimLand.parts(...args)); }
claimLand.parts = function* (grid, villages, radius) {
  const W = grid.w, n = W * grid.h, best = new Float32Array(n).fill(Infinity), terr = new Int8Array(n).fill(-1), homes = new Map(), wall = toBarrier(grid, 3), w = grid._cw;
  const give = (i, id, d) => { if (d < best[i]) { best[i] = d; terr[i] = id; } };
  for (const v of villages) {
    if (!v.center) continue;
    yield;
    const R = radius(v), { D } = landField(grid, v.center, R + 6), id = v.id ?? 0, m = wallMask(grid, v);
    for (let i = 0; i < n; i++) if (D[i] <= R + (wall[i] <= 3 ? 6 : 0)) give(i, id, D[i] / R);
    const around = (i, r, near) => { const x = i % W, y = (i / W) | 0; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (grid.inside(x + dx, y + dy) && dx * dx + dy * dy <= r * r + 1 && solidLand(grid, x + dx, y + dy)) give(i + dy * W + dx, id, near + Math.hypot(dx, dy) * 0.01); };   // entre dos edificios, el más cercano
    const ring = (v.wallTiles ?? []).filter(i => WALLS.has(grid.built[i])), planned = (v.wallTiles ?? []).filter(i => !WALLS.has(grid.built[i]) && WALLS.has(grid.plan[i])).length;
    if (m && planned <= ring.length * 0.25) { for (let i = 0; i < n; i++) if (m[i]) around(i, 3, 0.2); }   // la muralla en pie, con todo lo que encierra, siempre queda adentro
    else for (const i of ring) around(i, 3, 0.2);                                 // a medio hacer: solo los tramos levantados
    if (w) for (const [x, y, , e] of buildingsOf(grid, v)) if (e != null) { around(y * W + x, 4, 0.1); homes.set(y * W + x, id); }   // sin entidad es una obra: todavía no da tierra
  }
  const made = new Map(), ids = new Map(villages.map(v => [v.id ?? 0, v])), make = (i, id, r) => {
    if (!ids.has(id) || made.has(i)) return;
    made.set(i, id); homes.set(i, id);
    const x = i % W, y = (i / W) | 0;
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (grid.inside(x + dx, y + dy) && dx * dx + dy * dy <= r * r + 1 && solidLand(grid, x + dx, y + dy)) give(i + dy * W + dx, id, 0.1 + Math.hypot(dx, dy) * 0.01);
  };
  if (w) for (const e of w.query('Structure', 'Position')) { const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); if (st.village != null && !['leanto', 'pile', 'ruin', 'shrine', 'memorial'].includes(st.kind)) make(Math.floor(p.y) * W + Math.floor(p.x), st.village, st.kind === 'dock' ? 3 : 4); }
  for (const m of grid.coalMines ?? []) if (m.prog >= 1 && !m.closed) make(m.y * W + m.x, m.v, 3);
  const doing = new Set(villages.flatMap(v => (v.grabs ?? []).flatMap(g => g.tiles ?? [])));   // un campo a medio arar en tierra ajena todavía no da nada
  for (const i of grid.farmList) if (grid.farm[i] > 1 && grid.maker?.[i] && !doing.has(i)) make(i, grid.maker[i] - 1, MADE_LAND);
  if (grid.maker) for (let i = 0; i < n; i++) if (grid.maker[i] && !grid.farm[i] && (grid.built[i] || grid.road?.[i] > 1)) make(i, grid.maker[i] - 1, MADE_LAND);
  // Un frutal plantado corre la frontera si toca la tierra del pueblo, o la de otro frutal que la toca. Solo en medio del campo no da nada: quedaba un círculo suelto alrededor de una palmera.
  let grove = villages.flatMap(v => (v.orchard ?? []).filter(i => grid.tree[i]).map(i => [i, v.id ?? 0]));
  const touches = ([i, id]) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(i % W + dx, ((i / W) | 0) + dy) && terr[i + dy * W + dx] === id) return true; return false; };
  for (let more = true; more;) { more = false; grove = grove.filter(t => { if (!touches(t)) return true; make(t[0], t[1], 1); more = true; return false; }); }
  for (const p of grid.pens ?? []) {                                         // un corral cerrado es del pueblo que tiene más cerca: queda entero adentro, con el camino para llegar (v382)
    const x = p.gate % W, y = (p.gate / W) | 0, far = v => Math.hypot(v.center[0] - x, v.center[1] - y), v = ids.get((grid.maker?.[p.gate] ?? 0) - 1) ?? villages.filter(o => o.center && far(o) < 40).sort((a, b) => far(a) - far(b))[0];
    if (!v) continue;
    const id = v.id ?? 0, R = radius(v), around = (i, r, d) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const tx = i % W + dx, ty = ((i / W) | 0) + dy; if (dx * dx + dy * dy <= r * r + 1 && grid.inside(tx, ty) && solidLand(grid, tx, ty)) give(ty * W + tx, id, d + Math.hypot(dx, dy) * 0.01); } };
    for (const i of p.tiles) around(i, 4, 0.1);
    homes.set(p.gate, id);
    yield;
    const { D, prev } = landField(grid, v.center, 60, id);
    let i = [1, -1, W, -W].map(d => p.gate + d).filter(j => grid.pen?.[j] !== p.id).sort((a, b) => D[a] - D[b])[0];
    for (let k = 0; k < 90 && i >= 0 && D[i] > R; k++) { around(i, 3, 0.2); i = prev[i]; }
  }
  // Cada casilla cuenta como mucho nueve votos. Solo puede haber una mayoría de más del 60 %.
  // Un contador por cada posible valor de terr (Int8), reutilizado en las tres pasadas.
  const votes = new Uint8Array(256);
  for (let pass = 0; pass < 3; pass++) {                                     // sin dientes ni islitas: cada casilla sigue a la mayoría de sus vecinas de tierra
    yield;
    const next = terr.slice();
    for (let y = 1; y < grid.h - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; if (!wall[i]) continue;
      votes.fill(0);
      let land = 0, most = 0, owner = -1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const j = i + dy * W + dx;
        if (!wall[j]) continue;
        land++;
        const id = terr[j], count = ++votes[id + 128];
        if (count > most) { most = count; owner = id; }
      }
      if (most > land * 0.6) next[i] = owner;
    }
    terr.set(next);
  }
  yield;
  const seen = new Uint8Array(n);                                             // los retazos sueltos se los queda quien los rodea, salvo que haya una casa de su dueño
  for (let s = 0; s < n; s++) {
    if (seen[s] || !wall[s]) continue;
    const part = [s], near = new Map(), own = terr[s]; seen[s] = 1;
    for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) { const j = part[k] + d; if (j < 0 || j >= n || !wall[j]) continue; if (terr[j] !== own) near.set(terr[j], (near.get(terr[j]) ?? 0) + 1); else if (!seen[j]) { seen[j] = 1; part.push(j); } }
    if (part.length < 70 && near.size && !part.some(i => homes.get(i) === own)) { const o = [...near].sort((a, b) => b[1] - a[1])[0][0]; for (const i of part) terr[i] = o; }
  }
  for (const [i, id] of made) if (wall[i] || grid.terrainPassable(i % W, (i / W) | 0)) terr[i] = id;                       // al emparejar el borde no se pierde nada de lo hecho
  for (const i of grid.farmList) if (terr[i] < 0 && grid.farm[i] > 1) {       // un campo viejo que quedó lejos sigue teniendo dueño; marcado y sin arar no da tierra (v333)
    if (ids.has((grid.maker?.[i] ?? 0) - 1)) { terr[i] = grid.maker[i] - 1; continue; }
    let v = null, bd = 40; for (const o of villages) if (o.center) { const d = Math.hypot(o.center[0] - i % W, o.center[1] - ((i / W) | 0)); if (d < bd) { bd = d; v = o; } }
    if (v) terr[i] = v.id ?? 0;
  }
  grid.madeAt = made;   // el territorio y sus obras quedan listos juntos
  return terr;
}
