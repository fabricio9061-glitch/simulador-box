import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { BUILD, placePlan, demolish } from './build.js';
import { canHut, spacious } from './housing.js';
import { handMarks } from './by-hand.js?v=900';
import { landField, chooseSite, onCastle, wallMask, packMask, solidLand, buildingsOf } from './townplan.js';
import { onRock, onCave } from './ground.js';
import { allVillages, villageById } from './kingdoms.js';
import { enemiesOf } from './diplomacy.js';
import { sameRealm } from './realm.js?v=900';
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
    if (k === 'memorial' || k === 'shrine' || k === 'dock' || k === 'pile') continue;
    const [x, y] = posOf(w, e);
    if ((st.village ?? Math.max(0, grid.terr?.[y * grid.w + x] ?? 0)) !== (village.id ?? 0)) continue;   // solo lo de esta aldea
    if (Math.hypot(x - cx, y - cy) <= REACH) out.push(e);
  }
  return out;
};

// Campos de cultivo y corrales de la aldea: la muralla los encierra, no solo a las casas.
const FIELD_REACH = 38;
// Las cercas de los corrales, también las que están en obra. Cada una es del pueblo que tiene más cerca.
function fences(grid, village, root) {
  const W = grid.w, all = allVillages(root), out = [], fence = i => grid.built[i] === BUILD.FENCE || grid.plan[i] === BUILD.FENCE;
  const own = i => { const far = v => Math.hypot(v.center[0] - i % W, v.center[1] - ((i / W) | 0)), d = far(village); return d <= FIELD_REACH && all.every(v => v === village || far(v) > d || (far(v) === d && (v.id ?? 0) > (village.id ?? 0))); };
  const pens = new Set((grid.pens ?? []).map(p => p.gate)), seen = new Set();
  for (let s = 0; s < grid.built.length; s++) {
    if (!fence(s) || seen.has(s)) continue;
    const part = [s]; seen.add(s);                                           // el corral entero, siguiendo la cerca y su puerta
    for (const i of part) for (const d of [1, -1, W, -W]) { const j = i + d; if (!seen.has(j) && (fence(j) || ((grid.built[j] === BUILD.GATE || grid.plan[j] === BUILD.GATE) && (pens.has(j) || !(village.gates ?? []).includes(j))))) { seen.add(j); part.push(j); } }
    if (own(part[0])) for (const i of part) out.push(i);
  }
  return out;
}
function fieldTiles(grid, village, root = village) {
  const [cx, cy] = village.center, W = grid.w, out = [];
  const near = i => Math.hypot(i % W - cx, ((i / W) | 0) - cy) <= FIELD_REACH;
  for (const i of grid.farmList) if (near(i) && Math.max(0, grid.terr?.[i] ?? 0) === (village.id ?? 0)) out.push(i);   // solo los de esta aldea
  const pen = fences(grid, village, root); for (const i of pen) out.push(i);
  return out;
}

// Muralla: encierra lo que el pueblo tiene y lo que va a necesitar (los campos elegidos y las próximas casas), así no hay que correrla
// a cada rato. Se piensa en cuadras de CELL casillas, por eso salen tramos rectos y pocas esquinas, y se elige la línea que da menos
// trabajo: la más corta que deja adentro todo lo del pueblo. El agua no se amuralla, así que un río o un lago cercano le ahorra
// camino y la línea se apoya en él; los tramos que ya están hechos cuestan la mitad, así que no se mudan sin motivo.
const RULE = 2;                                                               // cambia cuando cambia cómo se traza: las partidas viejas la vuelven a trazar una vez
const CELL = 4, FOUR = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const COST = { wall: 10, done: 4, area: 1, want: 5 };                        // por casilla: levantar muralla, dejar la que está, encerrar de más, dejar afuera lo que harían falta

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
  const W = grid.w, n = W * grid.h, out = new Uint8Array(n), seen = new Uint8Array(n), den = new Uint8Array(n), parts = [];
  for (const c of [...(grid.caves ?? []), ...(grid.bearDens ?? [])]) for (let y = c.y - 3; y <= c.y + 3; y++) for (let x = c.x - 3; x <= c.x + 3; x++) if (grid.inside(x, y)) den[y * W + x] = 1;
  for (let s = 0; s < n; s++) {
    if (seen[s] || !onRock(grid, s % W, (s / W) | 0)) continue;
    const part = [s]; seen[s] = 1; let cave = false;
    for (let k = 0; k < part.length; k++) { const x = part[k] % W, y = (part[k] / W) | 0; cave ||= !!den[part[k]]; for (const [dx, dy] of FOUR) { const j = (y + dy) * W + x + dx; if (grid.inside(x + dx, y + dy) && !seen[j] && onRock(grid, x + dx, y + dy)) { seen[j] = 1; part.push(j); } } }
    if (cave || part.length >= 60) { parts.push(part); for (const i of part) out[i] = 1; }
  }
  return { rock: out, parts };
}

// Casillas de tierra donde no entra un cuadrado de 2R+1 casillas que no toque ninguna tapada (taken): pasillos, muescas y entradas angostas.
// El agua no tapa: cuenta como espacio libre.
function narrow(grid, [x0, y0, x1, y1], taken, R) {
  const W = grid.w, bx = x0 - 2 * R, by = y0 - 2 * R, w = x1 - bx + 2 * R + 2, h = y1 - by + 2 * R + 2, S = new Int32Array(w * h), C = new Int32Array(w * h), out = [];
  const sum = (T, f) => { for (let y = 1; y < h; y++) for (let x = 1, r = 0; x < w; x++) { r += f(bx + x - 1, by + y - 1); T[y * w + x] = T[(y - 1) * w + x] + r; } };
  const box = (T, x, y) => { const ax = Math.max(0, x - R - bx), ay = Math.max(0, y - R - by), cx = Math.min(w - 1, x + R + 1 - bx), cy = Math.min(h - 1, y + R + 1 - by); return T[cy * w + cx] - T[ay * w + cx] - T[cy * w + ax] + T[ay * w + ax]; };
  sum(S, (x, y) => (grid.inside(x, y) && taken(y * W + x, x, y) ? 1 : 0));
  sum(C, (x, y) => (box(S, x, y) === 0 ? 1 : 0));                            // el medio de un cuadrado libre
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (grid.inside(x, y) && grid.terrainPassable(x, y) && !taken(y * W + x, x, y) && !box(C, x, y)) out.push(y * W + x);
  return out;
}

// De la mancha que dio el corte a un solo contorno limpio. La sierra y los peñascos con cueva quedan afuera y hacen de muro: la muralla
// llega hasta la roca y sigue del otro lado. El que quedó con el pueblo casi todo alrededor queda adentro, sin muralla propia: nunca se
// rodea una cueva. mates: lo que ya encierra la muralla de otro pueblo del reino; entre los dos alcanza con esa.
function tidy(grid, out, box, keep, { rock, parts }, foreign, mates, home) {
  const W = grid.w, n = W * grid.h, land = (x, y) => grid.inside(x, y) && grid.terrainPassable(x, y);
  const fill = (R, taken, ok) => { for (const i of narrow(grid, box, taken, R)) if (!out[i] && !foreign(i) && !mates?.[i] && ok(i)) out[i] = 1; };
  for (let i = 0; i < n; i++) if (rock[i] || mates?.[i]) out[i] = 0;
  fill(2, i => !!out[i] || !!rock[i] || !!mates?.[i], i => !rock[i]);        // el pasto que sobra entre el pueblo y la roca
  if (mates) fill(4, i => !!out[i] || !!mates[i], i => !rock[i]);            // y entre dos pueblos del mismo reino
  fill(4, i => !!out[i], i => !rock[i]);                                     // las entradas angostas
  for (const part of parts) {
    let touch = 0, mine = 0;
    for (const i of part) for (const [dx, dy] of FOUR) { const x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x; if (land(x, y) && !rock[j]) { touch++; mine += out[j]; } }
    if (touch && mine / touch > 0.7 && !part.some(foreign)) for (const i of part) out[i] = 1;
  }
  fill(4, i => !!out[i], i => !rock[i]);
  const seen = new Uint8Array(n);                                            // lo que quedó rodeado por el pueblo (o entre el pueblo y el agua) es del pueblo
  for (let y = box[1]; y <= box[3]; y++) for (let x = box[0]; x <= box[2]; x++) {
    const s = y * W + x; if (seen[s] || out[s] || mates?.[s] || !land(x, y)) continue;
    const part = [s]; seen[s] = 1;
    for (let k = 0; k < part.length; k++) for (const [dx, dy] of FOUR) { const tx = part[k] % W + dx, ty = ((part[k] / W) | 0) + dy, j = ty * W + tx; if (land(tx, ty) && !out[j] && !mates?.[j] && !seen[j]) { seen[j] = 1; part.push(j); } }
    if (part.length < 400 && !part.some(foreign)) for (const i of part) out[i] = 1;
  }
  for (const i of narrow(grid, box, (i, x, y) => !out[i] && !rock[i] && !mates?.[i] && land(x, y), 2)) if (out[i] && !keep.has(i)) out[i] = 0;   // y las puntas angostas del pueblo que no guardan nada, afuera
  for (let i = 0; i < n; i++) if (out[i] && foreign(i)) out[i] = 0;
  const one = new Uint8Array(n), q = [home]; one[home] = 1;                  // un solo contorno: lo que no está unido al centro no se amuralla
  for (const i of q) for (const [dx, dy] of FOUR) { const x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x; if (grid.inside(x, y) && out[j] && !one[j]) { one[j] = 1; q.push(j); } }
  out.set(one);
}

// Delante de la boca de una cueva, de una osera o de una mina no se puede levantar nada, así que si el borde pasa por ahí queda un hueco. Si la
// boca da para afuera se deja afuera y la muralla la rodea; si está casi toda adentro, el borde se corre un poco para terminar de encerrarla.
function clearMouths(grid, out, rock, foreign, home) {
  const W = grid.w, land = i => grid.inside(i % W, (i / W) | 0) && grid.terrainPassable(i % W, (i / W) | 0), seen = new Set(), around = [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W];
  const mouth = i => !rock[i] && land(i) && onCave(grid, i % W, (i / W) | 0); let cut = 0;
  for (let s = 0; s < out.length; s++) {
    if (!out[s] || seen.has(s) || !mouth(s)) continue;
    const part = [s], edge = new Set(), rim = new Set(); seen.add(s);
    for (const i of part) for (const d of around) { const j = i + d; if (seen.has(j) || !land(j) || rock[j]) continue; if (!out[j]) { edge.add(i); rim.add(j); } else if (mouth(j)) { seen.add(j); part.push(j); } }
    if (!edge.size) continue;
    if (edge.size * 3 <= part.length && ![...rim].some(j => foreign(j) || mouth(j))) for (const j of rim) out[j] = 1;
    else { for (const i of part) out[i] = 0; cut++; }
  }
  if (!cut) return;
  const one = new Uint8Array(out.length), q = [home]; one[home] = 1;         // lo que el corte dejó suelto no se amuralla
  for (const i of q) for (const [dx, dy] of FOUR) { const x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x; if (grid.inside(x, y) && out[j] && !one[j]) { one[j] = 1; q.push(j); } }
  out.set(one);
}

const realmMates = (root, village) => allVillages(root).filter(t => t !== village && sameRealm(t, village) && t.walled && t.wallMask);
export function townMask(w, grid, village, root = village) {
  const W = grid.w, H = grid.h, n = W * H, [cx, cy] = village.center, land = landField(grid, village.center, 60, village.id ?? 0), { D, prev } = land;
  const want = new Uint8Array(n), keep = new Set(), cliffs = bigRock(grid), { rock } = cliffs, old = new Set((village.wallTiles ?? []).filter(i => WALL_KINDS.has(grid.built[i])));
  const box = (x, y, x0, x1, y0, y1) => { for (let dy = y0; dy <= y1; dy++) for (let dx = x0; dx <= x1; dx++) if (grid.inside(x + dx, y + dy)) want[(y + dy) * W + x + dx] = 1; };
  const hold = (x, y, r) => { for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (grid.inside(x + dx, y + dy)) keep.add((y + dy) * W + x + dx); };
  const pens = new Set(); for (const i of fences(grid, village, root)) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pens.add(i + dy * W + dx);   // el corral entra entero, con su cerca
  box(cx, cy, -7, 7, -7, 6); hold(cx, cy, 3);
  for (const e of covered(w, grid, village)) { const [x, y] = posOf(w, e); if (D[y * W + x] < 55) { box(x, y, -4, 4, -5, 4); hold(x, y, 3); hold(x, y - 1, 3); } }
  for (const [x, y, , built] of buildingsOf(grid, village)) if (built == null && D[y * W + x] < 55) { box(x, y, -4, 4, -5, 4); hold(x, y, 3); hold(x, y - 1, 3); }   // lo que está en obra también cuenta
  for (const i of fieldTiles(grid, village, root)) { const x = i % W, y = (i / W) | 0; if (D[i] < 55 || pens.has(i)) { box(x, y, -2, 2, -2, 2); hold(x, y, 1); } }
  for (const [x, y] of village.fields ?? []) for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) if (Math.hypot(dx, dy) < 7 && D[(y + dy) * W + x + dx] < 55) box(x + dx, y + dy, 0, 0, 0, 0);
  for (const [x, y] of chooseSite(grid, village, 'hut', { land, count: Math.max(2, Math.ceil(village.huts.length / 4)), fits: (x, y) => canHut(grid, x, y, undefined, true) && spacious(grid, x, y, true) })) box(x, y, -3, 3, -4, 3);
  // La mina pegada al pueblo queda adentro, con la muralla apoyada en la montaña: delante de la boca no se puede levantar nada, y pasando por ahí quedaba abierta.
  for (const m of grid.coalMines ?? []) if (m.v === (village.id ?? 0) && !m.closed) { let near = false; for (let dy = -8; dy <= 8 && !near; dy++) for (let dx = -8; dx <= 8; dx++) if (grid.inside(m.x + dx, m.y + dy) && want[(m.y + dy) * W + m.x + dx]) { near = true; break; } if (near) { box(m.x, m.y + 1, -4, 4, -1, 4); hold(m.x, m.y + 3, 2); } }
  const terr = grid.terr, vid = village.id ?? 0;
  const foreign = i => terr && terr[i] >= 0 && terr[i] !== vid && !pens.has(i);
  for (const i of [...keep]) if (foreign(i)) keep.delete(i);                 // el terreno de otro pueblo no se amuralla
  const joined = new Set(keep);
  for (const i of [...keep]) for (let k = prev[i], s = 0; k >= 0 && s < 60 && !joined.has(k) && !want[k]; k = prev[k], s++) { hold(k % W, (k / W) | 0, 2); joined.add(k); }   // lo suelto se une al centro por donde se camina
  const ox = ((cx - 2) % CELL + CELL) % CELL - CELL, oy = ((cy - 2) % CELL + CELL) % CELL - CELL, gw = Math.ceil((W - ox) / CELL), gh = Math.ceil((H - oy) / CELL);
  const block = new Uint8Array(n), src = new Float64Array(gw * gh), snk = new Float64Array(gw * gh), must = new Uint8Array(gw * gh);
  const each = (k, f) => { const p = k % gw, q = (k / gw) | 0; for (let y = Math.max(0, oy + q * CELL); y < Math.min(H, oy + (q + 1) * CELL); y++) for (let x = Math.max(0, ox + p * CELL); x < Math.min(W, ox + (p + 1) * CELL); x++) f(y * W + x, x, y); };
  for (let k = 0; k < gw * gh; k++) {
    let hard = false;
    each(k, (i, x, y) => { if (!grid.terrainPassable(x, y)) return; if (keep.has(i)) must[k] = 1; if (rock[i] || foreign(i)) hard = true; if (D[i] === Infinity && !rock[i] && !onRock(grid, x, y)) hard = true; src[k] += want[i] ? COST.want : 0; snk[k] += COST.area; });
    if (!must[k]) { let f = false; each(k, i => { f ||= foreign(i); }); if (f) each(k, i => { block[i] = 1; }); }   // junto al vecino se corta derecho, por cuadras, no siguiendo la frontera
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
  let mates = null;                                                          // lo que ya amurallaron los pueblos más viejos del mismo reino
  for (const t of allVillages(root)) if ((t.id ?? 0) < vid && sameRealm(t, village) && t.wallMask) { mates ??= new Uint8Array(n); const m = wallMask(grid, t); for (let i = 0; i < n; i++) if (m[i]) mates[i] = 1; }
  tidy(grid, out, [x0, y0, x1, y1], keep, cliffs, i => (foreign(i) ? !(mates && sameRealm(villageById(root, terr[i]), village)) : !mates && !!block[i]), mates, cy * W + cx);
  clearMouths(grid, out, cliffs.rock, i => foreign(i) || !!mates?.[i], cy * W + cx);
  const kin = mates ? mates.slice() : new Uint8Array(n);                     // y los más nuevos: entre dos pueblos del mismo reino que se tocan no hay muralla, un solo contorno los rodea a los dos
  for (const t of realmMates(root, village)) { const m = wallMask(grid, t); for (let i = 0; i < n; i++) if (m[i] && !out[i]) kin[i] = 1; }
  return { m: out, box: [x0, y0, x1, y1], keep, open: i => !rock[i] && !kin[i] };
}

// Casillas de borde: dentro de la mancha y con alguna vecina (también en diagonal) afuera y en tierra firme. La roca grande no lleva: ya es un muro.
function outline(grid, { m, open, box: [x0, y0, x1, y1] }) {
  const W = grid.w, out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const i = y * W + x;
    if (!m[i]) continue;
    let edge = false;
    for (let dy = -1; dy <= 1 && !edge; dy++) for (let dx = -1; dx <= 1; dx++) {
      const tx = x + dx, ty = y + dy;
      if ((dx || dy) && grid.inside(tx, ty) && !m[ty * W + tx] && open(ty * W + tx) && grid.terrainPassable(tx, ty)) { edge = true; break; }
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

// ¿Se puede salir del pueblo sin pasar por la muralla? Se traza apoyada en el agua y la montaña, y con el tiempo un lago baja o se seca y queda el paso
// abierto. Se cierra solo ese pedazo: trazarla entera de nuevo tiraba abajo la que ya estaba. Devuelve cuántos tramos marcó.
const LEAK = 60, PATCH = 30;                                                  // casillas de afuera a las que hay que llegar (la orilla que asoma un poco no es un hueco) y hasta cuántos tramos es un remiendo
function mendWall(w, grid, village, root, tick) {
  village.leakAt = tick + 2 * TICKS_PER_DAY;
  const W = grid.w, n = W * grid.h, mask = wallMask(grid, village), [cx, cy] = village.center, home = cy * W + cx; if (!mask?.[home]) return 0;
  const ring = new Set(village.wallTiles ?? []), kin = realmMates(root, village).map(t => wallMask(grid, t)), seen = new Uint8Array(n), q = [home]; seen[home] = 1;
  let made = 0, out = 0;
  const lay = i => { if (grid.blocked[i] || grid.built[i] || grid.plan[i] || !placePlan(grid, i % W, (i / W) | 0, village.gates?.includes(i) ? BUILD.GATE : BUILD.PALISADE, village.id ?? 0)) return false; made++; return true; };
  for (const i of ring) lay(i);                                               // un tramo que se perdió sin quedar en obra
  const shut = i => ring.has(i) && !onCave(grid, i % W, (i / W) | 0);         // delante de la boca de una mina no se puede levantar: por ahí se pasa
  for (let k = 0; k < q.length && out <= LEAK; k++) for (const [dx, dy] of FOUR) {
    const x = q[k] % W + dx, y = ((q[k] / W) | 0) + dy, j = y * W + x;
    if (!grid.inside(x, y) || seen[j] || shut(j) || !grid.terrainPassable(x, y) || onRock(grid, x, y) || kin.some(m => m[j])) continue;
    seen[j] = 1; if (!mask[j]) out++;
    q.push(j);
  }
  if (out <= LEAK) {                                                         // casi siempre termina acá, en un par de milisegundos
    // un tramo en obra que no toca nada de lo de adentro quedó del otro lado de la muralla ya cerrada: no hace falta, y esperarlo trababa todo lo demás
    const spare = new Set(village.wallTiles.filter(i => WALL_KINDS.has(grid.plan[i]) && !grid.built[i] && ![-W - 1, -W, -W + 1, -1, 0, 1, W - 1, W, W + 1].some(d => seen[i + d])));
    for (const i of spare) demolish(grid, i % W, (i / W) | 0);
    if (spare.size) { village.wallTiles = village.wallTiles.filter(i => !spare.has(i)); village.gates = (village.gates ?? []).filter(i => !spare.has(i)); }
    return made;
  }
  const { rock } = bigRock(grid);
  const gap = outline(grid, { m: mask, open: i => !rock[i] && !kin.some(m => m[i]), box: [0, 0, W - 1, grid.h - 1] }).filter(i => !ring.has(i) && grid.terrainPassable(i % W, (i / W) | 0));
  const dead = village.wallTiles.some(i => onCave(grid, i % W, (i / W) | 0) && !rock[i]);   // trazada por la boca de una cueva (antes de clearMouths): con un remiendo no alcanza
  if (!gap.length || gap.length > PATCH || dead) { village.leakAt = tick + 8 * TICKS_PER_DAY; return made + planWalls(w, grid, village, root).n; }   // hay que trazarla de nuevo: no más de una vez cada tanto
  for (const i of gap) if (lay(i)) village.wallTiles.push(i);
  return made;
}

export function planWalls(w, grid, village, root = village) {
  const mask = townMask(w, grid, village, root), ring = outline(grid, mask), W = grid.w, owner = village.id ?? 0;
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
  // los tramos que no son de la muralla nueva se desarman ya mismo y el material vuelve al almacén: si no, quedan muros dobles y sueltos
  const others = new Set(); for (const t of allVillages(root)) if (t !== village) for (const i of [...(t.wallTiles ?? []), ...(t.gates ?? [])]) others.add(i);
  const nextFence = i => [1, -1, W, -W].filter(d => grid.built[i + d] === BUILD.FENCE || grid.plan[i + d] === BUILD.FENCE).length;
  const pens = new Set((grid.pens ?? []).map(p => p.gate)), inv = village.storage != null && w.get(village.storage, 'Inventory');
  const mine = new Set([...(village.wallTiles ?? []), ...(village.oldWall ?? []), ...(village.gates ?? [])]), hand = handMarks(grid);
  for (let i = 0; i < grid.built.length; i++) {
    const k = grid.built[i], isWall = WALL_KINDS.has(k) || WALL_KINDS.has(grid.plan[i]);
    if (!isWall || onRing.has(i) || hand.has(i) || others.has(i) || pens.has(i) || ((k === BUILD.GATE || grid.plan[i] === BUILD.GATE) && nextFence(i))) continue;
    if (!mine.has(i) && (grid.terr?.[i] ?? -1) !== owner) continue;
    if (inv && WALL_KINDS.has(k)) { const it = k === BUILD.WALL ? 'stone' : 'wood'; inv.items[it] = (inv.items[it] ?? 0) + 1; }
    demolish(grid, i % W, (i / W) | 0);
    if (nextFence(i) > 1) placePlan(grid, i % W, (i / W) | 0, BUILD.FENCE, owner);   // cortaba un corral: vuelve la cerca
  }
  village.oldWall = []; village.wallRule = RULE; village.wallMates = realmMates(root, village).map(t => t.id ?? 0);
  const byRock = i => [-1, 0, 1].some(dy => [-1, 0, 1].some(dx => onRock(grid, i % W + dx, ((i / W) | 0) + dy)));
  let n = 0;
  for (const i of ring) {
    if (grid.farm[i] && byRock(i)) demolish(grid, i % W, (i / W) | 0);          // campo pegado a la montaña: la muralla pasa por su borde
    if (grid.blocked[i]) continue;                                            // un campo que cruza la muralla cede esa casilla
    if ((grid.built[i] && !WALL_KINDS.has(grid.built[i])) || grid.plan[i] === BUILD.FENCE) continue;              // una cerca de corral queda como está
    if (WALL_KINDS.has(grid.built[i]) || WALL_KINDS.has(grid.plan[i])) { if (gates.has(i) && grid.built[i] !== BUILD.GATE && placePlan(grid, i % W, (i / W) | 0, BUILD.GATE, owner)) n++; continue; }   // ya hay muralla
    if (placePlan(grid, i % W, (i / W) | 0, gates.has(i) ? BUILD.GATE : BUILD.PALISADE, owner)) n++;
  }
  village.wallTiles = ring; village.gates = [...gates]; village.wallMask = packMask(mask.m);
  village.wallFor = covered(w, grid, village);
  for (const t of realmMates(root, village)) {                               // los tramos del vecino que quedaron entre los dos pueblos ya no separan nada
    const m = wallMask(grid, t), store = t.storage != null && w.get(t.storage, 'Inventory');
    const idle = i => { let kin = false; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x; if (!grid.inside(x, y) || m[j] || !grid.terrainPassable(x, y)) continue; if (mask.m[j]) kin = true; else if (mask.open(j)) return false; } return kin; };
    const drop = new Set((t.wallTiles ?? []).filter(idle)); if (!drop.size) continue;
    for (const i of drop) { const k = grid.built[i]; if (!WALL_KINDS.has(k) && !WALL_KINDS.has(grid.plan[i])) continue; if (store && WALL_KINDS.has(k)) { const it = k === BUILD.WALL ? 'stone' : 'wood'; store.items[it] = (store.items[it] ?? 0) + 1; } demolish(grid, i % W, (i / W) | 0); }
    t.wallTiles = t.wallTiles.filter(i => !drop.has(i)); t.gates = (t.gates ?? []).filter(i => !drop.has(i));
    if (!(t.wallMates ??= []).includes(owner)) t.wallMates.push(owner);
  }
  openWays(grid, village, root);
  return { n };
}

export function townSystem(w, grid, village, tick, root = village) {
  if (!village || tick % 600) return;
  const st = village.storage != null && w.get(village.storage, 'Structure')?.kind !== 'stash' && w.get(village.storage, 'Structure');
  const huts = village.huts.length;
  let people = 0, adults = 0;
  for (const e of w.query('Person', 'Health')) { people++; if (lifeStage(w, e) !== 'young') adults++; }
  if (st && !st.hall && huts >= 4 && people >= HALL_PEOPLE && !(st.snug && buildingsOf(grid, village).some(b => b[3] !== village.storage && onCastle(b[0] - village.center[0], b[1] - village.center[1])))) {   // en una isla muy chica puede haber una casa donde iría el castillo (housing.js)
    st.hall = true; st.name = 'Ayuntamiento'; grid.buildVersion++;   // crece el dibujo: que se limpie su lugar en este mismo paso
    log(village, tick, 'La aldea levantó su ayuntamiento en el centro');
  }
  if (village.auto === false) return;
  const vid = village.id ?? 0, wallsPending = grid.planList.some(i => grid.planOwner[i] === vid && WALL_KINDS.has(grid.plan[i]) && !(grid.plan[i] === BUILD.GATE && !village.gates?.includes(i)));
  // La muralla: si falta levantarla, cuánto apura (después de un ataque o en guerra, más), y si ya toca juntar piedra para ella.
  const scared = enemiesOf(village).length || tick - (village.raidedAt ?? -1e9) < 6 * TICKS_PER_DAY;
  village.fortify = village.walled && wallsPending ? (scared ? 2 : 1) : 0;
  village.wantStone = !!village.walled && !wallsPending && people >= STONE_PEOPLE && (village.wallTiles ?? []).some(i => grid.built[i] === BUILD.PALISADE);
  let beds = 0; for (const h of village.huts) beds += w.get(h, 'Structure')?.beds ?? 0;
  if (!village.walled && huts >= 4 && people >= WALL_PEOPLE && adults >= WALL_ADULTS && beds >= adults * 0.8) {   // primero un techo para cada uno
    village.walled = true;
    if (planWalls(w, grid, village, root).n) log(village, tick, 'La aldea trazó una empalizada de madera siguiendo la forma del pueblo');
    return;
  }
  if (village.walled && (village.wallRule !== RULE || village.wallMates?.some(id => !sameRealm(villageById(root, id), village)))) {   // muralla de una versión vieja, o el vecino ya no es del reino y hay que cerrarse
    planWalls(w, grid, village, root);
    log(village, tick, 'La aldea enderezó su muralla: desarmaron los tramos que sobraban y guardaron el material');
    return;
  }
  if (village.walled && tick % TICKS_PER_DAY === 0) {                  // una vez por día: ¿quedó algo afuera?
    const inside = new Set(village.wallFor ?? []), mask = wallMask(grid, village), out = i => !mask?.[i];
    const outside = covered(w, grid, village).filter(e => { const [x, y] = posOf(w, e); return mask ? out(y * grid.w + x) && !inside.has(e) : !inside.has(e); });
    const grown = mask ? fieldTiles(grid, village, root).filter(out).length : 0;
    if (outside.length || grown > 8) {                        // casas nuevas afuera, o campos y corrales que quedaron afuera
      const r = planWalls(w, grid, village, root);
      if (r.n) log(village, tick, outside.length ? `El pueblo creció fuera de la muralla: la amplían para cubrir ${outside.length > 1 ? `${outside.length} edificios nuevos` : 'un edificio nuevo'}`
        : 'La aldea amplió la muralla para proteger los campos y el ganado');
    }
  }
  if (village.walled && tick % TICKS_PER_DAY === 1800 && tick >= (village.leakAt ?? 0)) {
    if (mendWall(w, grid, village, root, tick) && !wallsPending) log(village, tick, 'Quedó un hueco en la muralla: lo van a cerrar');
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
