import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { BUILD, placePlan, demolish } from './build.js';
import { canHut, spacious } from './housing.js';
import { landField, chooseSite, wallMask, packMask, solidLand, buildingsOf } from './townplan.js';
import { carveDens, carveRock, onRock } from './ground.js';
import { openWays } from './gates.js';

// El pueblo crece: con 4 viviendas y 8 habitantes el almacén pasa a ser el ayuntamiento (un castillo en el centro),
// y con 14 habitantes (10 adultos) y techo para casi todos la aldea traza una empalizada de madera, con pocos portones,
// donde la cruzan los caminos. Con 16 habitantes y piedra guardada, la cambia por muralla de piedra.
const HALL_PEOPLE = 8, WALL_PEOPLE = 14, STONE_PEOPLE = 16, WALL_ADULTS = 10;

function log(village, tick, text) { (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); }
const posOf = (w, e) => { const p = w.get(e, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; };

const REACH = 38;                                             // más lejos que esto del centro no se amuralla
const WALL_KINDS = new Set([BUILD.PALISADE, BUILD.WALL, BUILD.GATE]);
const covered = (w, grid, village) => {
  const [cx, cy] = village.center, out = [];
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), k = st.kind;
    if (k === 'memorial' || k === 'dock' || k === 'pile') continue;
    const [x, y] = posOf(w, e);
    if ((st.village ?? Math.max(0, grid.terr?.[y * grid.w + x] ?? 0)) !== (village.id ?? 0)) continue;   // solo lo de esta aldea
    if (Math.hypot(x - cx, y - cy) <= REACH) out.push(e);
  }
  return out;
};

// Campos de cultivo y corrales de la aldea: la muralla los encierra, no solo a las casas.
const FIELD_REACH = 38;
function fieldTiles(grid, village) {
  const [cx, cy] = village.center, W = grid.w, out = [];
  const near = i => Math.hypot(i % W - cx, ((i / W) | 0) - cy) <= FIELD_REACH;
  for (const i of grid.farmList) if (near(i) && Math.max(0, grid.terr?.[i] ?? 0) === (village.id ?? 0)) out.push(i);   // solo los de esta aldea
  for (const pen of grid.pens ?? []) if (near(pen.gate)) for (const i of pen.tiles) out.push(i), out.push(pen.gate);
  return out;
}

// Muralla: encierra lo que el pueblo tiene y lo que va a necesitar (los campos elegidos y las próximas casas), así no hay que correrla
// a cada rato. Se piensa en cuadras de CELL casillas, por eso salen tramos rectos y pocas esquinas, y se elige la línea que da menos
// trabajo: la más corta que deja adentro todo lo del pueblo. El agua no se amuralla, así que un río o un lago cercano le ahorra
// camino y la línea se apoya en él; los tramos que ya están hechos cuestan la mitad, así que no se mudan sin motivo.
const CELL = 4, FOUR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const COST = { wall: 10, done: 5, area: 0.8, want: 5 };                        // por casilla: levantar muralla, dejar la que está, encerrar de más, dejar afuera lo que harían falta

// Corte mínimo: qué cuadras quedan adentro. src y snk: lo que cuesta dejar cada una afuera o adentro; side(k, d): el tramo entre k y su vecina d.
function cheapestRing(gw, gh, src, snk, side) {
  const n = gw * gh, S = n, T = n + 1, head = new Int32Array(n + 2).fill(-1), to = [], cap = [], next = [];
  const link = (a, b, c, r) => { to.push(b); cap.push(c); next.push(head[a]); head[a] = to.length - 1; to.push(a); cap.push(r); next.push(head[b]); head[b] = to.length - 1; };
  for (let k = 0; k < n; k++) {
    if (src[k]) link(S, k, src[k], 0);
    if (snk[k]) link(k, T, snk[k], 0);
    if (k % gw < gw - 1) { const c = side(k, k + 1); if (c) link(k, k + 1, c, c); }
    if (k + gw < n) { const c = side(k, k + gw); if (c) link(k, k + gw, c, c); }
  }
  const lv = new Int32Array(n + 2), it = new Int32Array(n + 2);
  const reach = () => { lv.fill(-1); lv[S] = 0; const q = [S]; for (let h = 0; h < q.length; h++) for (let e = head[q[h]]; e >= 0; e = next[e]) if (cap[e] > 1e-6 && lv[to[e]] < 0) { lv[to[e]] = lv[q[h]] + 1; q.push(to[e]); } return lv[T] >= 0; };
  const push = (u, f) => {
    if (u === T) return f;
    for (; it[u] >= 0; it[u] = next[it[u]]) { const e = it[u]; if (cap[e] > 1e-6 && lv[to[e]] === lv[u] + 1) { const g = push(to[e], Math.min(f, cap[e])); if (g > 0) { cap[e] -= g; cap[e ^ 1] += g; return g; } } }
    return 0;
  };
  while (reach()) { it.set(head); while (push(S, 1e9) > 0); }
  return Uint8Array.from({ length: n }, (_, k) => (lv[k] >= 0 ? 1 : 0));
}

// Las rocas que no se encierran: la sierra, el volcán y todo peñasco con cueva. Una roca suelta entre las casas, sí.
function bigRock(grid) {
  const W = grid.w, n = W * grid.h, out = new Uint8Array(n), seen = new Uint8Array(n);
  for (const c of [...(grid.caves ?? []), ...(grid.bearDens ?? [])]) for (let y = c.y - 3; y <= c.y + 3; y++) for (let x = c.x - 3; x <= c.x + 3; x++) if (grid.inside(x, y)) out[y * W + x] = 1;
  for (let s = 0; s < n; s++) {
    if (seen[s] || !onRock(grid, s % W, (s / W) | 0)) continue;
    const part = [s]; seen[s] = 1; let cave = false;
    for (let k = 0; k < part.length; k++) { const x = part[k] % W, y = (part[k] / W) | 0; cave ||= !!out[part[k]]; for (const [dx, dy] of FOUR) { const j = (y + dy) * W + x + dx; if (grid.inside(x + dx, y + dy) && !seen[j] && onRock(grid, x + dx, y + dy)) { seen[j] = 1; part.push(j); } } }
    if (cave || part.length >= 60) for (const i of part) out[i] = 1;
  }
  return out;
}

// Sin pasillos ni muescas: lo de afuera donde no entra un cuadrado de 5 casillas pasa a ser del pueblo (salvo la roca y las cuevas),
// y la tierra del pueblo tan angosta como un pasillo, si no guarda nada, queda afuera. El agua cuenta como espacio libre para los dos.
function smooth(grid, out, [x0, y0, x1, y1], keep, rock) {
  const W = grid.w, R = 2, land = (x, y) => grid.inside(x, y) && (rock[y * W + x] || grid.terrainPassable(x, y));
  const thin = side => {                                                     // casillas del lado side que ningún cuadrado entero de ese lado cubre
    const ok = new Set(), out2 = [];
    for (let y = y0 - R; y <= y1 + R; y++) for (let x = x0 - R; x <= x1 + R; x++) {
      let whole = true;
      for (let dy = -R; dy <= R && whole; dy++) for (let dx = -R; dx <= R; dx++) if (land(x + dx, y + dy) && !!out[(y + dy) * W + x + dx] !== side) { whole = false; break; }
      if (whole) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) ok.add((y + dy) * W + x + dx);
    }
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = y * W + x; if (!!out[i] === side && !ok.has(i) && grid.terrainPassable(x, y)) out2.push(i); }
    return out2;
  };
  for (const i of thin(false)) if (!rock[i] && !onRock(grid, i % W, (i / W) | 0)) out[i] = 1;
  for (const i of thin(true)) if (!keep.has(i)) out[i] = 0;
}

export function townMask(w, grid, village) {
  const W = grid.w, H = grid.h, n = W * H, [cx, cy] = village.center, land = landField(grid, village.center, 60, village.id ?? 0), { D, prev } = land;
  const want = new Uint8Array(n), keep = new Set(), rock = bigRock(grid), old = new Set((village.wallTiles ?? []).filter(i => WALL_KINDS.has(grid.built[i])));
  const box = (x, y, x0, x1, y0, y1) => { for (let dy = y0; dy <= y1; dy++) for (let dx = x0; dx <= x1; dx++) if (grid.inside(x + dx, y + dy)) want[(y + dy) * W + x + dx] = 1; };
  const hold = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (grid.inside(x + dx, y + dy)) keep.add((y + dy) * W + x + dx); };
  box(cx, cy, -7, 7, -7, 6); hold(cx, cy, 3);
  for (const e of covered(w, grid, village)) { const [x, y] = posOf(w, e); if (D[y * W + x] < 55) { box(x, y, -4, 4, -5, 4); hold(x, y, 3); hold(x, y - 1, 3); } }
  for (const [x, y, , built] of buildingsOf(grid, village)) if (built == null && D[y * W + x] < 55) { box(x, y, -4, 4, -5, 4); hold(x, y, 3); hold(x, y - 1, 3); }   // lo que está en obra también cuenta
  for (const i of fieldTiles(grid, village)) { const x = i % W, y = (i / W) | 0; if (D[i] < 55 || (grid.pen?.[i] ?? -1) >= 0) { box(x, y, -2, 2, -2, 2); hold(x, y, 1); } }
  for (const [x, y] of village.fields ?? []) for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) if (Math.hypot(dx, dy) < 7 && D[(y + dy) * W + x + dx] < 55) box(x + dx, y + dy, 0, 0, 0, 0);
  for (const [x, y] of chooseSite(grid, village, 'hut', { land, count: Math.max(2, Math.ceil(village.huts.length / 4)), fits: (x, y) => canHut(grid, x, y) && spacious(grid, x, y) })) box(x, y, -3, 3, -4, 3);
  const terr = grid.terr, vid = village.id ?? 0, foreign = i => terr && terr[i] >= 0 && terr[i] !== vid;
  for (const i of [...keep]) if (foreign(i)) keep.delete(i);                 // el terreno de otro pueblo no se amuralla
  const joined = new Set(keep);
  for (const i of [...keep]) for (let k = prev[i], s = 0; k >= 0 && s < 60 && !joined.has(k) && !want[k]; k = prev[k], s++) { hold(k % W, (k / W) | 0, 1); joined.add(k); }   // lo suelto se une al centro por donde se camina
  const ox = ((cx - 2) % CELL + CELL) % CELL - CELL, oy = ((cy - 2) % CELL + CELL) % CELL - CELL, gw = Math.ceil((W - ox) / CELL), gh = Math.ceil((H - oy) / CELL);
  const src = new Float64Array(gw * gh), snk = new Float64Array(gw * gh), must = new Uint8Array(gw * gh);
  const each = (k, f) => { const p = k % gw, q = (k / gw) | 0; for (let y = Math.max(0, oy + q * CELL); y < Math.min(H, oy + (q + 1) * CELL); y++) for (let x = Math.max(0, ox + p * CELL); x < Math.min(W, ox + (p + 1) * CELL); x++) f(y * W + x, x, y); };
  for (let k = 0; k < gw * gh; k++) {
    let hard = false;
    each(k, (i, x, y) => { if (!grid.terrainPassable(x, y)) return; if (keep.has(i)) must[k] = 1; if (rock[i] || foreign(i)) hard = true; if (D[i] === Infinity && !rock[i] && !onRock(grid, x, y)) hard = true; src[k] += want[i] ? COST.want : 0; snk[k] += COST.area; });
    if (must[k]) { src[k] = 1e6; snk[k] = 0; } else if (hard) { src[k] = 0; snk[k] = 1e6; }
  }
  const side = (k, j) => {                                                    // casillas de tierra a los dos lados del límite entre dos cuadras
    let c = 0; const right = j === k + 1, p = k % gw, q = (k / gw) | 0;
    for (let t = 0; t < CELL; t++) {
      const x = right ? ox + (p + 1) * CELL - 1 : ox + p * CELL + t, y = right ? oy + q * CELL + t : oy + (q + 1) * CELL - 1, x2 = x + (right ? 1 : 0), y2 = y + (right ? 0 : 1);
      if (grid.terrainPassable(x, y) && grid.terrainPassable(x2, y2)) c += old.has(y * W + x) || old.has(y2 * W + x2) ? COST.done : COST.wall;
    }
    return c;
  };
  const cell = cheapestRing(gw, gh, src, snk, side), out = new Uint8Array(n);
  let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let k = 0; k < gw * gh; k++) if (cell[k]) each(k, (i, x, y) => { if (!grid.terrainPassable(x, y)) return; out[i] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); });
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(W - 1, x1 + 1); y1 = Math.min(H - 1, y1 + 1);
  carveDens(grid, out, [x0, y0, x1, y1], village.center, keep);            // las cuevas quedan del lado de afuera, con salida
  carveRock(grid, out, [x0, y0, x1, y1]);
  const free = new Uint8Array(n);                                          // una cueva rodeada por el pueblo queda adentro, sin muralla propia: encerrar al oso sería peor
  for (let s = 0; s < n; s++) {
    if (free[s] || out[s] || !grid.terrainPassable(s % W, (s / W) | 0)) continue;
    const part = [s]; let shut = true; free[s] = 1;
    for (let k = 0; k < part.length; k++) { const x = part[k] % W, y = (part[k] / W) | 0; for (const [dx, dy] of FOUR) { const j = (y + dy) * W + x + dx; if (!grid.inside(x + dx, y + dy) || !grid.terrainPassable(x + dx, y + dy)) { if (grid.cone?.[j] !== 1) shut = false; } else if (!out[j] && !free[j]) { free[j] = 1; part.push(j); } } }
    if (shut && part.length < 500) for (const i of part) out[i] = 1;
  }
  smooth(grid, out, [x0, y0, x1, y1], keep, rock);
  for (let i = 0; i < n; i++) if (out[i] && foreign(i)) out[i] = 0;
  const seen = new Uint8Array(n);                                          // los recovecos de pasto que quedaron sueltos no se amurallan
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const part = [y * W + x];
    if (!out[part[0]] || seen[part[0]]) continue;
    seen[part[0]] = 1;
    for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) { const j = part[k] + d; if (out[j] && !seen[j]) { seen[j] = 1; part.push(j); } }
    if (!part.some(i => keep.has(i))) for (const i of part) out[i] = 0;
  }
  return { m: out, box: [x0, y0, x1, y1], keep };
}

// Casillas de borde: dentro de la mancha y con alguna vecina (también en diagonal) afuera y en tierra firme.
function outline(grid, { m, box: [x0, y0, x1, y1] }) {
  const W = grid.w, out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x;
    if (!m[i]) continue;
    let edge = false;
    for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) {
      const tx = x + dx, ty = y + dy;
      if ((dx || dy) && grid.inside(tx, ty) && !m[ty * W + tx] && grid.terrainPassable(tx, ty)) { edge = true; break; }
    }
    if (edge) out.push(i);
  }
  return out;
}

// Los portones: pocos y donde sirven. Por donde ya pasa un sendero o la gente camina más, en un tramo derecho (nunca en una
// esquina), con campo abierto del otro lado y separados entre sí.
const GATE_GAP = 14;
function pickGates(grid, mask, ring, onRing, [cx, cy]) {
  const W = grid.w, spots = [];
  for (const i of ring) {
    if (grid.blocked[i] || grid.farm[i]) continue;
    const h = onRing.has(i - 1) && onRing.has(i + 1) && !onRing.has(i - W) && !onRing.has(i + W), v = onRing.has(i - W) && onRing.has(i + W) && !onRing.has(i - 1) && !onRing.has(i + 1);
    if (!h && !v) continue;
    const s = h ? W : 1, o = mask.m[i + s] ? -s : s;                          // hacia afuera
    let open = 0; for (let k = 1; k <= 4; k++) { const j = i + o * k; if (!grid.inside(j % W, (j / W) | 0) || !solidLand(grid, j % W, (j / W) | 0) || mask.m[j]) break; open++; }
    if (open < 2) continue;
    let walked = 0; for (let k = -2; k <= 2; k++) walked += Math.min(10, grid.wear[i + o * k] ?? 0) + (grid.street?.[i + o * k] === 2 ? 8 : 0);
    const x = i % W, y = (i / W) | 0;
    spots.push([walked + open * 2 + (h ? 3 : 0) - Math.min(Math.abs(x - cx), Math.abs(y - cy)) * 0.5 - (grid.built[i] === BUILD.GATE ? -20 : 0), i]);
  }
  const gates = new Set(), far = (i, g) => Math.hypot(g % W - i % W, ((g / W) | 0) - ((i / W) | 0)), most = Math.max(2, Math.min(5, Math.round(ring.length / 45)));
  for (const [, i] of spots.sort((a, b) => b[0] - a[0])) { if (gates.size >= most) break; if ([...gates].every(g => far(i, g) >= GATE_GAP)) gates.add(i); }
  return gates;
}

export function planWalls(w, grid, village, root = village) {
  const mask = townMask(w, grid, village), ring = outline(grid, mask), W = grid.w, owner = village.id ?? 0;
  const onRing = new Set(ring), [cx, cy] = village.center, gates = pickGates(grid, mask, ring, onRing, village.center);
  // si la montaña parte el pueblo en dos, cada parte cerrada tiene su portón
  const seen = new Set();
  for (const s of ring) {
    if (seen.has(s)) continue;
    const part = [s]; seen.add(s);
    for (let k = 0; k < part.length; k++) for (const d of [1, -1, W, -W]) { const j = part[k] + d; if (mask.m[j] && !seen.has(j)) { seen.add(j); part.push(j); } }
    if (part.some(i => gates.has(i))) continue;
    const far = i => Math.hypot(i % W - cx, ((i / W) | 0) - cy), edge = part.filter(i => onRing.has(i) && !grid.blocked[i] && !grid.farm[i]);
    if (edge.length) gates.add(edge.reduce((a, b) => (far(b) < far(a) ? b : a)));
  }
  // la muralla vieja sigue en pie hasta que la nueva esté cerrada (townSystem); solo se borran los tramos que no se llegaron a hacer
  const stale = new Set(village.oldWall ?? []);
  for (const i of village.wallTiles ?? []) {
    if (onRing.has(i)) continue;
    if (WALL_KINDS.has(grid.plan[i])) demolish(grid, i % W, (i / W) | 0);
    else if (WALL_KINDS.has(grid.built[i])) stale.add(i);
  }
  for (const i of ring) stale.delete(i);
  village.oldWall = [...stale];
  const byRock = i => [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => onRock(grid, i % W + dx, ((i / W) | 0) + dy)));
  let n = 0;
  for (const i of ring) {
    if (grid.farm[i] && byRock(i)) demolish(grid, i % W, (i / W) | 0);          // campo pegado a la montaña: la muralla pasa por su borde
    if (grid.blocked[i]) continue;                                            // un campo que cruza la muralla cede esa casilla
    if (grid.built[i] && !WALL_KINDS.has(grid.built[i])) continue;              // una cerca de corral queda como está
    if (WALL_KINDS.has(grid.built[i]) || WALL_KINDS.has(grid.plan[i])) { if (gates.has(i) && grid.built[i] !== BUILD.GATE && placePlan(grid, i % W, (i / W) | 0, BUILD.GATE, owner)) n++; continue; }   // ya hay muralla
    if (placePlan(grid, i % W, (i / W) | 0, gates.has(i) ? BUILD.GATE : BUILD.PALISADE, owner)) n++;
  }
  village.wallTiles = ring; village.gates = [...gates]; village.wallMask = packMask(mask.m);
  village.wallFor = covered(w, grid, village);
  openWays(grid, village, root);
  return { n };
}

export function townSystem(w, grid, village, tick, root = village) {
  if (!village || tick % 600) return;
  const st = village.storage != null && w.get(village.storage, 'Structure')?.kind !== 'stash' && w.get(village.storage, 'Structure');
  const huts = village.huts.length;
  let people = 0, adults = 0;
  for (const e of w.query('Person', 'Health')) { people++; if (lifeStage(w, e) !== 'young') adults++; }
  if (st && !st.hall && huts >= 4 && people >= HALL_PEOPLE) {
    st.hall = true; st.name = 'Ayuntamiento';
    log(village, tick, 'La aldea levantó su ayuntamiento en el centro');
  }
  if (village.auto === false) return;
  const vid = village.id ?? 0, wallsPending = grid.planList.some(i => grid.planOwner[i] === vid && WALL_KINDS.has(grid.plan[i]) && !(grid.plan[i] === BUILD.GATE && !village.gates?.includes(i)));
  let beds = 0; for (const h of village.huts) beds += w.get(h, 'Structure')?.beds ?? 0;
  if (!village.walled && huts >= 4 && people >= WALL_PEOPLE && adults >= WALL_ADULTS && beds >= adults * 0.8) {   // primero un techo para cada uno
    village.walled = true;
    if (planWalls(w, grid, village, root).n) log(village, tick, 'La aldea trazó una empalizada de madera siguiendo la forma del pueblo');
    return;
  }
  if (village.oldWall?.length && !wallsPending) {                       // la nueva ya está cerrada: sacan los tramos viejos y guardan los palos
    const inv = w.get(village.storage, 'Inventory');
    for (const i of village.oldWall) { const k = grid.built[i]; if (!WALL_KINDS.has(k)) continue; demolish(grid, i % grid.w, (i / grid.w) | 0); if (inv) { const it = k === BUILD.WALL ? 'stone' : 'wood'; inv.items[it] = (inv.items[it] ?? 0) + 1; } }
    village.oldWall = [];
    log(village, tick, 'Desarmaron los tramos de muralla que quedaron adentro del pueblo y guardaron el material');
  }
  if (village.walled && tick % TICKS_PER_DAY === 0) {                  // una vez por día: ¿quedó algo afuera?
    const inside = new Set(village.wallFor ?? []), mask = wallMask(grid, village), out = i => !mask?.[i];
    const outside = covered(w, grid, village).filter(e => { const [x, y] = posOf(w, e); return mask ? out(y * grid.w + x) && !inside.has(e) : !inside.has(e); });
    const grown = mask ? fieldTiles(grid, village).filter(out).length : 0;
    if (outside.length || grown > 8) {                        // casas nuevas afuera, o campos y corrales que quedaron afuera
      const r = planWalls(w, grid, village, root);
      if (r.n) log(village, tick, outside.length ? `El pueblo creció fuera de la muralla: la amplían para cubrir ${outside.length > 1 ? `${outside.length} edificios nuevos` : 'un edificio nuevo'}`
        : 'La aldea amplió la muralla para proteger los campos y el ganado');
    }
  }
  if (village.walled && tick % TICKS_PER_DAY === 0 && openWays(grid, village, root)) log(village, tick, 'Abrieron un portón nuevo en la muralla: había tierra a la que no se podía llegar caminando');
  const store = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  if (village.walled && !wallsPending && (village.stoneWalls ? tick % TICKS_PER_DAY === 0 : people >= STONE_PEOPLE) && (store?.items.stone ?? 0) >= 20) {   // cerrada la empalizada, pasa a ser de piedra
    const first = !village.stoneWalls; village.stoneWalls = true;
    let n = 0;
    for (const i of village.wallTiles ?? []) if (grid.built[i] === BUILD.PALISADE && placePlan(grid, i % grid.w, (i / grid.w) | 0, BUILD.WALL, village.id ?? 0)) n++;
    if (n && first) log(village, tick, 'La aldea empezó a cambiar la empalizada por una muralla de piedra');
  }
}
