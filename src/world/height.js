// La altura: por dónde se puede subir a la sierra y por dónde hay que rodear. Sale de la misma cuenta que el dibujo (los escalones
// de render/mountain.js), así lo que frena a un animal es justo el paredón que se ve.
// · wall: los puntos (8 por casilla) que son paredón o filo. Nadie los cruza, ni caminando ni de un zarpazo.
// · Cuestas: donde un escalón vale la pena, se le abre una rampa. Cada repisa grande tiene al menos una, y se agregan más si el
//   rodeo quedara muy largo. Las pinta ground.js (slopeAt).
// · cliff: casillas donde no hay lugar para pararse, y las repisas chicas sin cuesta. grid.passable dice que no; por eso todo lo
//   que se pisa siempre está conectado y nadie queda encerrado. El que cae ahí (lo soltaron) baja como puede.
// · edge: hacia cuáles de las 8 vecinas se puede ir (en el orden de DIRS de ai/pathfinding.js). spot: el lugar libre de la casilla.
// Todo va en coordenadas de los pies. Los que trepan (la cabra) cruzan los paredones, más despacio.
import { SPECIES } from '../data/species.js';
import { MinHeap } from '../core/heap.js';
import { wadeCost } from './ford.js';
import { hash } from '../core/rng.js';
import { B } from './biomes.js';
import { GX, nearRock, rockMass, rockHeight, stepOf, tallAt, dropChips, caveWalls } from '../render/mountain.js?v=947';

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const CLIMBERS = new Set(['goat']);
const DETOUR = 34, SMALL = 5;                             // el rodeo más largo que se acepta (casillas) y desde qué tamaño una repisa merece cuesta
export const RAMP_R = 4.2;                                 // medio ancho de una cuesta, en puntos

// Quién está buscando camino ahora: si trepa y cuánto le pesa una cuesta (el cansado, el viejo y el rengo prefieren rodear).
export const who = { climb: false, steep: 1, heavy: false, crush: false, canWade: 0, wade: 0 };                 // heavy: no pisa un puente de tablas (el elefante de verdad prueba el piso con la pata y no sube a lo que cede)
const GAIT = new Map();
export function asWalker(w, e) {
  const id = w.get(e, 'Species')?.id; let g = GAIT.get(id); if (!g) GAIT.set(id, g = { climb: CLIMBERS.has(id), heavy: id === 'elephant', crush: !!SPECIES[id]?.mutant, canWade: wadeCost(id, SPECIES[id]) });   // lo de su especie, sacado una vez
  who.climb = g.climb; who.heavy = g.heavy; who.crush = g.crush;   // el mutante no rodea un hormiguero ni una madriguera: los pisa (trampled.js)
  who.canWade = g.canWade; who.wade = 0;   // canWade: lo que le cuesta el agua bajita; wade: lo que vale ahora (solo mientras busca camino y camina)
  const n = w.get(e, 'Needs'), v = w.get(e, 'Vital');
  who.steep = who.climb ? 0.2 : 1 + (1 - (n?.energy ?? 1)) * 2 + (v?.injury?.sev ?? 0) * 3;
}
export function asAnyone() { who.climb = who.heavy = who.crush = false; who.steep = 1; who.canWade = who.wade = 0; }

let A = null;                                             // los escalones por punto, guardados entre una pincelada y otra
function levels(map, sea) {
  const { W, H, bio, elev } = map, bw = W * GX, bh = H * GX, s = map.seed ?? 1, N = W * H;
  const places = JSON.stringify([map.caves?.map(c => [c.x, c.y]), map.volcanoes?.map(v => [v.x, v.y])]);
  const fresh = !A || A.map !== map || A.sea !== sea || A.places !== places;
  if (fresh) A = { map, sea, places, raw: new Uint8Array(bw * bh), mass: new Float32Array(bw * bh), bio: new Uint8Array(N), elev: new Float32Array(N) };
  const todo = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (fresh) todo[i] = 1; else if (bio[i] !== A.bio[i] || elev[i] !== A.elev[i]) {
    const x = i % W, y = (i / W) | 0;
    for (let v = Math.max(0, y - 8); v <= Math.min(H - 1, y + 8); v++) for (let u = Math.max(0, x - 8); u <= Math.min(W - 1, x + 8); u++) todo[v * W + u] = 1;
  }
  A.bio.set(bio); A.elev.set(elev);
  for (let i = 0; i < N; i++) if (todo[i]) {
    const tx = i % W, ty = (i / W) | 0, near = nearRock(map, tx, ty);
    for (let b = 0; b < GX; b++) for (let a = 0; a < GX; a++) {
      const o = (ty * GX + b) * bw + tx * GX + a; A.raw[o] = 0; A.mass[o] = 0;
      if (!near) continue;
      const fx = tx + (a + 0.5) / GX, fy = ty + (b + 0.5) / GX, m = A.mass[o] = rockMass(map, fx, fy);
      if (m > 0.5) A.raw[o] = stepOf(rockHeight(map, sea, fx, fy), fx, fy, s);
    }
  }
  const level = A.raw.slice(), mass = A.mass.slice(), wall = new Uint8Array(bw * bh), wallH = new Uint8Array(bw * bh);
  dropChips(level, mass, bw, bh);
  caveWalls(map, [], 0, 0, bw, bh, level, mass, ONES, wall, wallH);
  return { level, cave: wall };
}
const ONES = new Proxy({}, { get: () => 1 });              // (la orilla no cuenta acá)

// Rehace todo. Se llama al crear o cargar un mundo y cuando cambia el terreno, antes de pintar el suelo. Deja map.ramps y grid.height.
export function raiseHeights(grid, sea) {
  const { map } = grid; map.seaLvl = sea; const W = grid.w, H = grid.h, N = W * H, bw = W * GX, bh = H * GX, s = map.seed ?? 1, { level, cave } = levels(map, sea);
  const wall = new Uint8Array(bw * bh), rocky = new Uint8Array(N), near = new Uint8Array(N);
  for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) {
    if (!nearRock(map, tx, ty)) continue;
    let any = 0;
    for (let Y = Math.max(1, ty * GX); Y < Math.min(bh - 1, ty * GX + GX); Y++) for (let X = Math.max(1, tx * GX); X < Math.min(bw - 1, tx * GX + GX); X++) {
      const o = Y * bw + X, q = level[o];
      let hit = cave[o] || level[o - 1] !== q || level[o + 1] !== q || level[o - bw] !== q || level[o + bw] !== q;
      if (!hit) {                                          // ¿es parte de un paredón que cae desde el norte?
        const tall = tallAt(X, s);
        for (let n = 2; n <= 10 && Y - n >= 0; n++) { const v = level[o - n * bw]; if (v > q) { hit = n <= Math.min(10, tall + (v - q - 1) * 3); break; } }
      }
      if (hit) { wall[o] = 1; any = 1; }
    }
    if (any) rocky[ty * W + tx] = 1;
  }
  for (const c of map.caves ?? []) for (let Y = c.y * GX; Y < Math.min(bh, c.y * GX + GX * 2); Y++) for (let X = c.x * GX - 1; X <= c.x * GX + GX; X++) wall[Y * bw + X] = 0;   // la boca y su entrada
  for (let i = 0; i < N; i++) if (rocky[i]) { const x = i % W, y = (i / W) | 0; for (let v = Math.max(0, y - 1); v <= Math.min(H - 1, y + 1); v++) for (let u = Math.max(0, x - 1); u <= Math.min(W - 1, x + 1); u++) near[v * W + u] = 1; }
  const G = { map, W, bw, wall, near, sx: new Float32Array(N), sy: new Float32Array(N), cliff: new Uint8Array(N), tight: new Uint8Array(bw * bh), edge: new Uint8Array(N).fill(255), lev: new Uint8Array(N), up: new Map() };
  // tight: donde un cuerpo ya pisaría el filo. Nadie se para ni pasa por una grieta de un punto en medio de un paredón.
  const squeeze = (x0, y0, x1, y1) => { for (let Y = Math.max(1, y0); Y <= Math.min(bh - 2, y1); Y++) for (let X = Math.max(2, x0); X <= Math.min(bw - 3, x1); X++) { const o = Y * bw + X; G.tight[o] = wall[o] || wall[o - 1] || wall[o + 1] || wall[o - 2] || wall[o + 2] || wall[o - bw] || wall[o + bw] ? 1 : 0; } };
  for (let i = 0; i < N; i++) if (near[i]) { const x = i % W, y = (i / W) | 0; squeeze(x * GX, y * GX, x * GX + GX - 1, y * GX + GX - 1); }
  const land = i => grid.terrainPassable(i % W, (i / W) | 0);
  const stand = i => {                                     // el lugar libre más cómodo de la casilla
    const x = i % W, y = (i / W) | 0; let best = 1e9;
    G.cliff[i] = 1; G.sx[i] = x + 0.5; G.sy[i] = y + 0.7;
    for (let b = 3; b < GX; b++) for (let a = 0; a < GX; a++) {
      const o = (y * GX + b) * bw + x * GX + a; if (G.tight[o]) continue;
      const d = Math.hypot(a - 3.5, b - 5);
      if (d < best) { best = d; G.cliff[i] = 0; G.sx[i] = x + (a + 0.5) / GX; G.sy[i] = y + (b + 0.5) / GX; G.lev[i] = level[o]; }
    }
  };
  const link = i => {
    const x = i % W, y = (i / W) | 0; let m = 0;
    DIRS.forEach(([dx, dy], k) => { const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= W || v >= H) return; const j = v * W + u; if (!G.cliff[i] && !G.cliff[j] && clearIn(G, G.sx[i], G.sy[i], G.sx[j], G.sy[j], G.tight)) m |= 1 << k; });
    G.edge[i] = m;
  };
  const zone = []; for (let i = 0; i < N; i++) { if (near[i]) zone.push(i); else { G.sx[i] = i % W + 0.5; G.sy[i] = ((i / W) | 0) + 0.7; } }
  for (const i of zone) stand(i);
  for (const i of zone) link(i);

  // Los pedazos que quedaron separados, y las cuestas que los unen
  const comp = new Int32Array(N).fill(-1), size = [], keep = new Set();
  for (let i = 0; i < N; i++) {
    if (comp[i] >= 0 || G.cliff[i] || !land(i)) continue;
    const id = size.length, q = [i]; comp[i] = id;
    for (let k = 0; k < q.length; k++) each(G, q[k], j => { if (comp[j] < 0 && !G.cliff[j] && land(j)) { comp[j] = id; q.push(j); } });
    size.push(q.length); if (q.length >= SMALL) keep.add(id);
  }
  const matters = (x, y) => { for (let v = y - 1; v <= y + 1; v++) for (let u = x - 1; u <= x + 1; u++) if (grid.inside(u, v) && comp[v * W + u] >= 0) { if (u === x && v === y) { keep.add(comp[v * W + u]); return; } } };
  for (const l of [grid.caves, grid.bearDens, grid.burrows]) for (const c of l ?? []) matters(Math.floor(c.x), Math.floor(c.y));
  const cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), heap = new MinHeap(), joined = new Set(), ramps = [], tilesOf = new Map();
  for (let i = 0; i < N; i++) if (comp[i] >= 0) { let l = tilesOf.get(comp[i]); if (!l) tilesOf.set(comp[i], l = []); l.push(i); }
  const price = (i, j) => {                                // qué tan mal lugar es para una cuesta
    const x = j % W, y = (j / W) | 0; let c = 1 + hash(x, y, s + 611) * 1.5;
    if (map.bio[j] === B.snow) c += 20; if (grid.ore?.[j]) c += 6; if (grid.tree?.[j]) c += 4;
    for (const q of map.caves ?? []) if (Math.abs(q.x - x) <= 4 && y >= q.y - 3 && y <= q.y + 1) c += 8;
    c += Math.abs((G.lev[i] ?? 0) - (G.lev[j] ?? 0)) * 0.6;
    return i % W !== x && Math.abs(i - j) !== 1 ? c * 1.4 : c;
  };
  const open = id => { joined.add(id); for (const i of tilesOf.get(id)) if (cost[i] > 0) { cost[i] = 0; from[i] = -1; done[i] = 0; heap.push(i, 0); } };
  const carve = path => { ramps.push({ p: path.map(i => [G.sx[i] * GX, G.sy[i] * GX]), t: path }); };
  for (const [id] of size.map((n, k) => [k, n]).sort((a, b) => b[1] - a[1])) {   // de cada tierra (isla), desde el pedazo más grande
    if (joined.has(id) || !keep.has(id)) continue;
    open(id);
    while (heap.size) {
      const i = heap.pop(); if (done[i]) continue; done[i] = 1;
      const c = comp[i];
      if (c >= 0 && !joined.has(c)) { if (!keep.has(c)) { /* repisa chica: se cruza como roca */ } else {
        const path = []; for (let k = i; k >= 0; k = from[k]) path.push(k);
        carve(path); open(c); done[i] = 0; heap.push(i, 0); continue;
      } }
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of DIRS) {
        const u = x + dx, v = y + dy, j = v * W + u;
        if (u < 0 || v < 0 || u >= W || v >= H || !land(j) || (!near[i] && !near[j] && comp[j] === comp[i])) continue;
        const t = cost[i] + price(i, j); if (t < cost[j]) { cost[j] = t; from[j] = i; done[j] = 0; heap.push(j, t); }
      }
    }
  }
  const apply = list => {                                  // abre el paso en los puntos y vuelve a mirar esas casillas
    const again = new Set();
    for (const r of list) {
      const xs = r.p.map(p => p[0]), ys = r.p.map(p => p[1]);
      r.x0 = Math.floor(Math.min(...xs) - RAMP_R - 3); r.x1 = Math.ceil(Math.max(...xs) + RAMP_R + 3); r.y0 = Math.floor(Math.min(...ys) - RAMP_R - 3); r.y1 = Math.ceil(Math.max(...ys) + RAMP_R + 3);
      for (let Y = Math.max(0, r.y0); Y <= Math.min(bh - 1, r.y1); Y++) for (let X = Math.max(0, r.x0); X <= Math.min(bw - 1, r.x1); X++) if (slopeAt(r, X + 0.5, Y + 0.5).d < RAMP_R) wall[Y * bw + X] = 0;
      squeeze(r.x0 - 2, r.y0 - 2, r.x1 + 2, r.y1 + 2);
      for (let y = Math.max(0, (r.y0 >> 3) - 1); y <= Math.min(H - 1, (r.y1 >> 3) + 1); y++) for (let x = Math.max(0, (r.x0 >> 3) - 1); x <= Math.min(W - 1, (r.x1 >> 3) + 1); x++) if (near[y * W + x]) again.add(y * W + x);
      const a = r.t[0], b = r.t[r.t.length - 1], la = levelAt(level, bw, bh, r.p[0]), lb = levelAt(level, bw, bh, r.p[r.p.length - 1]), g = Math.sign(lb - la), l = Math.hypot(b % W - a % W, ((b / W) | 0) - ((a / W) | 0)) || 1;
      r.up = g;
      if (g) for (const i of r.t) G.up.set(i, [(b % W - a % W) / l * g, (((b / W) | 0) - ((a / W) | 0)) / l * g]);   // hacia dónde sube
    }
    for (const i of again) stand(i);
    for (const r of list) r.t.forEach((i, k) => { G.cliff[i] = 0; G.sx[i] = r.p[k][0] / GX; G.sy[i] = r.p[k][1] / GX; });   // por el medio de la cuesta
    for (const i of again) link(i);
  };
  apply(ramps);

  // Si para pasar de un lado al otro de un paredón hay que dar una vuelta enorme, ahí va otra cuesta
  const seen = new Int32Array(N).fill(-1);
  const far = (a, b) => { let q = [a]; const mark = a * 1 + 0; seen.fill(-1); seen[a] = mark; for (let d = 0; d < DETOUR && q.length; d++) { const nx = []; for (const i of q) { let hit = false; each(G, i, j => { if (j === b) hit = true; if (seen[j] < 0 && land(j) && !G.cliff[j]) { seen[j] = mark; nx.push(j); } }); if (hit) return false; } q = nx; } return true; };
  for (const i of zone) {
    if (hash(i % W, (i / W) | 0, s + 612) > 0.09 || G.cliff[i] || !land(i) || !keep.has(comp[i])) continue;
    for (const [dx, dy] of [[0, 2], [2, 0], [0, 1], [1, 0]]) {
      const x = i % W + dx, y = ((i / W) | 0) + dy, j = y * W + x; if (!grid.inside(x, y) || G.cliff[j] || !land(j) || !keep.has(comp[j]) || G.lev[i] === G.lev[j] || G.up.has(i) || G.up.has(j)) continue;
      const path = dx + dy === 2 ? [i, (i + j) / 2, j] : [i, j];
      if (path.some((q, k) => k && price(path[k - 1], q) > 5) || path.some(q => !land(q)) || !far(i, j)) continue;
      const one = { p: path.map(q => [G.sx[q] * GX, G.sy[q] * GX]), t: path }; ramps.push(one); apply([one]); break;
    }
  }
  // Las repisas chicas sin cuesta no se pisan
  const main = new Uint8Array(N);
  for (let i = 0; i < N; i++) if (comp[i] >= 0 && keep.has(comp[i])) main[i] = 1;
  const q = []; for (let i = 0; i < N; i++) if (main[i] || size[comp[i]] && !near[i]) { main[i] = 1; q.push(i); }
  for (let k = 0; k < q.length; k++) each(G, q[k], j => { if (!main[j] && !G.cliff[j] && land(j)) { main[j] = 1; q.push(j); } });
  for (const i of zone) if (!main[i] && land(i)) G.cliff[i] = 1;
  map.ramps = ramps;
  Object.defineProperty(grid, 'height', { value: G, writable: true, configurable: true, enumerable: false });
  return G;
}
const levelAt = (level, bw, bh, [x, y]) => level[Math.max(0, Math.min(bh - 1, Math.floor(y))) * bw + Math.max(0, Math.min(bw - 1, Math.floor(x)))];
function each(G, i, f) { const m = G.edge[i], W = G.W, x = i % W, H = G.edge.length / W, y = (i / W) | 0; for (let k = 0; k < 8; k++) if (m >> k & 1) { const u = x + DIRS[k][0], v = y + DIRS[k][1]; if (u >= 0 && v >= 0 && u < W && v < H) f(v * W + u); } }

// Dónde cae un punto (en puntos del suelo) respecto de una cuesta: d, a qué distancia del medio; t, cuánto lleva recorrido.
const at = { d: 0, t: 0 };
export function slopeAt(r, X, Y) {
  at.d = 1e9; let run = 0;
  for (let k = 1; k < r.p.length; k++) {
    const [ax, ay] = r.p[k - 1], [bx, by] = r.p[k], vx = bx - ax, vy = by - ay, l = Math.hypot(vx, vy) || 1, u = Math.max(0, Math.min(1, ((X - ax) * vx + (Y - ay) * vy) / (l * l))), d = Math.hypot(X - ax - vx * u, Y - ay - vy * u);
    if (d < at.d) { at.d = d; at.t = run + ((X - ax) * vx + (Y - ay) * vy) / l; }
    run += l;
  }
  return at;
}

function clearIn(G, x0, y0, x1, y1, wall = G.wall) {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * GX * 2));
  for (let k = 0; k <= n; k++) if (wall[Math.floor((y0 + (y1 - y0) * k / n) * GX) * G.bw + Math.floor((x0 + (x1 - x0) * k / n) * GX)]) return false;
  return true;
}
// ¿Se puede ir derecho de un punto al otro (pies, en casillas) sin toparse con un paredón?
export function openWay(grid, x0, y0, x1, y1) {
  const G = grid.height; if (!G) return true;
  const a = Math.floor(y0) * G.W + Math.floor(x0), b = Math.floor(y1) * G.W + Math.floor(x1);
  if (!G.near[a] && !G.near[b] && Math.abs(x1 - x0) < 1.5 && Math.abs(y1 - y0) < 1.5) return true;
  return clearIn(G, x0, y0, x1, y1);
}
export const onWall = (grid, x, y) => { const G = grid.height; return !!G && grid.inside(Math.floor(x), Math.floor(y)) && !!G.wall[Math.floor(y * GX) * G.bw + Math.floor(x * GX)]; };
// Al empezar o cargar un mundo: el que quedó sobre un paredón (de antes de la altura, o nacido en el borde) aparece al lado, en firme.
export function offWalls(grid, w, small = []) {
  const G = grid.height; if (!G) return;
  const spot = (x, y) => {                                  // x, y: los pies
    const tx = Math.floor(x), ty = Math.floor(y); let best = null, bd = 1e9;
    if (!grid.inside(tx, ty) || !(G.cliff[ty * G.W + tx] || onWall(grid, x, y))) return null;
    for (let v = ty - 8; v <= ty + 8; v++) for (let u = tx - 8; u <= tx + 8; u++) {
      if (!grid.inside(u, v) || !grid.passable(u, v, false)) continue;
      const i = v * G.W + u, d = Math.hypot(G.sx[i] - x, G.sy[i] - y); if (d < bd) { bd = d; best = i; }
    }
    return best;
  };
  for (const e of w.query('Mover', 'Position', 'Species')) {
    const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); if (CLIMBERS.has(w.get(e, 'Species').id) || b?.inDen || b?.inside || !grid.terrainPassable(Math.floor(p.x), Math.floor(p.y))) continue;
    const i = spot(p.x, p.y + 0.35); if (i != null) { p.x = G.sx[i]; p.y = G.sy[i] - 0.35; w.get(e, 'Mover').path.length = 0; }
  }
  for (const c of small) { const i = spot(c.x, c.y); if (i != null) { c.x = G.sx[i]; c.y = G.sy[i]; } }
}
// Cuánto rinde el paso yendo hacia (dx, dy) en esa casilla: cuesta arriba, un poco más de la mitad; cuesta abajo, con cuidado.
export function grade(grid, i, dx, dy) {
  const g = grid.height?.up.get(i); return g ? g[0] * dx + g[1] * dy : 0;
}
