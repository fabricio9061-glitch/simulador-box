import { onCave, onRock } from './ground.js';
import { pondFishOf, takePondFish } from './pond-life.js';
import { lakeAt } from './lakes.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { B } from './biomes.js';
import { FARM } from './farm.js';
import { findPath } from '../ai/pathfinding.js';
import { isleTile } from './ice-isle.js';

// Pesca y barcos. Cada casilla de agua tiene peces (0-4) que se reponen de a poco.
// Los barcos son entidades que navegan solo por agua: la balsa por aguas bajas, el bote también por el océano.
// Los que salen a pescar desde un muelle: ni el de carga, ni el ballenero, ni el de cuero.
export const fishes = kind => kind !== 'cargo' && kind !== 'whaler' && kind !== 'umiak';
export const BOATS = {
  raft: { name: 'Balsa', water: [B.shallow], speed: 0.04, catch: 3, range: 14 },
  boat: { name: 'Bote de pesca', water: [B.shallow, B.ocean], speed: 0.06, catch: 6, range: 32 },
  cargo: { name: 'Barco de carga', water: [B.shallow, B.ocean, B.deep], speed: 0.08, catch: 0, range: 0, hold: 16 },   // comercio por mar (world/trade.js). Cruza el mar hondo: si no, no llegaba a la isla de hielo
  whaler: { name: 'Barco ballenero', water: [B.shallow, B.ocean, B.deep], speed: 0.055, catch: 0, range: 0, hold: 90 },   // lo llevan cuatro (world/whaling.js)
  umiak: { name: 'Bote de cuero', water: [B.shallow, B.ocean, B.deep], speed: 0.05, catch: 5, range: 16 },   // el de la isla de hielo: sin muelle (world/umiak.js)
};
const FISH_MAX = { [B.shallow]: 2, [B.ocean]: 3, [B.deep]: 4 };

export function initFish(grid) {
  const n = grid.w * grid.h;
  grid.fish = new Uint8Array(n);
  for (let i = 0; i < n; i++) grid.fish[i] = FISH_MAX[grid.map.bio[i]] ?? 0;
}
// Mar: los peces de la costa son una sola población (critterState.seaFish, de 0 a 1) que crece sola, porque el mar
// abierto trae cardúmenes, pero que baja si los tiburones, las águilas y los pescadores sacan más de lo que nace.
// Cada casilla tiene peces para pescar (0-4) que se reponen según cuánto pez haya en el mar.
// Lagos y estanques: tienen su propia población de peces (ver lakes.js), que se agota si se pesca de más.
const seaFish = grid => grid.critterState?.seaFish ?? 0.85;
export function fishSystem(grid, tick) {
  if (tick % TICKS_PER_DAY || !grid.fish) return;
  const f = seaFish(grid);
  for (let i = 0; i < grid.fish.length; i++) {
    const L = lakeAt(grid, i); if (L && !L.sea) continue;
    const m = FISH_MAX[grid.map.bio[i]] ?? 0;
    if (grid.fish[i] < m && hash01(i, tick) < f) grid.fish[i]++; else if (grid.fish[i] > m) grid.fish[i] = m;
  }
}
const hash01 = (i, tick) => ((i * 2654435761 + Math.floor(tick / TICKS_PER_DAY) * 40503) >>> 0) / 4294967296;
// En el mundo sin vida del mar no viene nada: solo se pescan los que quien juega soltó, si andan cerca.
let seen = { at: -1, list: [] };
function seaFishBy(grid, L, i) {
  if (!L) return 0;
  if (seen.grid !== grid || seen.at !== grid.tickNow) seen = { grid, at: grid.tickNow, list: pondFishOf(grid, L).filter(c => (c.sz ?? 1) >= 0.5) };
  const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
  let n = 0; for (const c of seen.list) if (!c.gone && Math.abs(c.x - x) < 6 && Math.abs(c.y - y) < 6 && Math.hypot(c.x - x, c.y - y) < 6) n++;
  return n;
}
// ¿Cuántos peces se pueden sacar de esta casilla? En un lago, los que le queden al lago (y que haya agua ahí).
export function fishAt(grid, i) {
  const L = lakeAt(grid, i);
  if (L && !L.sea) return grid.lakeWet?.[i] ? Math.min(4, Math.floor(L.fish ?? 0)) : 0;
  return grid.lifeless ? Math.min(grid.fish[i], seaFishBy(grid, L, i)) : grid.fish[i];
}
// Saca hasta k peces; devuelve cuántos sacó. Lo que se pesca en el mar baja la población de la costa.
// opt: hasta dónde llega el anzuelo y qué pez devuelve (ai/fisher-mind.js).
export function takeFish(grid, i, k, opt) {
  const L = lakeAt(grid, i);
  if (L && !L.sea) return takePondFish(grid, L, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 'pescado', Math.min(k, Math.floor(L.fish ?? 0)), opt);   // uno de los peces de verdad del lago
  if (grid.lifeless) return L ? takePondFish(grid, L, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 'pescado', Math.min(k, fishAt(grid, i))) : 0;
  const n = Math.min(k, grid.fish[i]); grid.fish[i] -= n;
  if (n && L?.sea) takePondFish(grid, L, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 'pescado', 1);   // si había uno de verdad cerca, es ese
  if (n && grid.critterState && (FISH_MAX[grid.map.bio[i]] ?? 0) > 0) grid.critterState.seaFish = Math.max(0, seaFish(grid) - n * 0.0008);
  return n;
}

const isWater = (grid, x, y, kinds) => grid.inside(x, y) && grid.built[y * grid.w + x] !== 18 && kinds.includes(grid.map.bio[y * grid.w + x]);   // (18: debajo de un puente no pasa un barco)
// Navegación por agua para el A*: misma interfaz que la cuadrícula (w, h, cost, passable).
export function waterNav(grid, kinds) {
  const cost = (x, y) => (isWater(grid, x, y, kinds) ? 1 : Infinity);
  return { w: grid.w, h: grid.h, cost, passable: (x, y) => cost(x, y) !== Infinity };
}

// Pesca desde la orilla: casilla de aguas bajas con peces junto a tierra firme, cerca de (x, y).
const beside = (grid, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid.inside(x + dx, y + dy) && isleTile(grid.map, (y + dy) * grid.w + x + dx) && grid.passable(x + dx, y + dy));
export function shoreSpot(grid, x, y, r = 22, bar = null) {      // bar: cuánto respeta el agua de otro reino (claims.js)
  let best = null, bd = Infinity;
  for (let ty = Math.max(1, y - r); ty <= Math.min(grid.h - 2, y + r); ty++) for (let tx = Math.max(1, x - r); tx <= Math.min(grid.w - 2, x + r); tx++) {
    const i = ty * grid.w + tx;
    const open = grid.map.bio[i] !== B.shallow;                             // desde el borde de la isla de hielo se pesca en agua honda
    if ((open && (!isWater(grid, tx, ty, [B.ocean, B.deep]) || !beside(grid, tx, ty))) || fishAt(grid, i) < 1) continue;
    let d = Math.hypot(tx - x, ty - y);
    if (d >= bd || (bar && (d += bar(i)) >= bd)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (grid.passable(tx + dx, ty + dy)) { best = { water: [tx, ty], land: [tx + dx, ty + dy] }; bd = d; break; }
  }
  return best;
}

// Muelle: casilla de tierra libre con aguas bajas al lado (en una de las 4 direcciones).
export function canDock(grid, x, y) {
  if (!grid.terrainPassable(x, y) || onCave(grid, x, y, 1) || onRock(grid, x, y)) return false;
  const i = y * grid.w + x;
  if (grid.blocked[i] || grid.built[i] || grid.plan[i] || grid.farm[i] !== FARM.NONE) return false;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isWater(grid, x + dx, y + dy, [B.shallow]) && bigWater(grid, x + dx, y + dy));
}
// Un muelle solo tiene sentido en el mar o en un lago grande (no en un estanque).
export const BIG_LAKE = 60;
function bigWater(grid, x, y) {
  const L = lakeAt(grid, y * grid.w + x);
  return !L || L.sea || L.size >= BIG_LAKE;
}
export const dockWater = (grid, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => isWater(grid, a, b, [B.shallow]) && bigWater(grid, a, b));

// La pasarela del muelle: hacia dónde entra al agua (E, W, N, S) y cuántas casillas cubre (1, o 2 si el agua sigue).
export function pierOf(grid, x, y) {
  const t = dockWater(grid, x, y);
  if (!t) return null;
  const dx = t[0] - x, dy = t[1] - y, len = isWater(grid, t[0] + dx, t[1] + dy, [B.shallow, B.ocean, B.deep]) ? 2 : 1;
  return { dx, dy, len, dir: dx > 0 ? 'E' : dx < 0 ? 'W' : dy > 0 ? 'S' : 'N', tip: [x + dx * len, y + dy * len] };
}
// Amarre: una casilla de agua al costado de la punta del muelle (el barco no queda encima de la pasarela).
// taken: amarres ya ocupados por otros barcos del mismo muelle. Primero, uno donde los cascos no se toquen.
export function berthAt(grid, x, y, kind = 'boat', taken = []) {
  const pr = pierOf(grid, x, y);
  if (!pr) return null;
  const { dx, dy, tip } = pr, water = BOATS[kind].water;
  const sx = dx ? 0 : 1, sy = dx ? -1 : 0;                                 // de costado: detrás (al norte) de una pasarela este-oeste, al este de una norte-sur
  const first = [x + dx, y + dy];
  const cand = [[tip[0] + sx, tip[1] + sy], [tip[0] + dx, tip[1] + dy], [first[0] + sx, first[1] + sy], [tip[0] - sx, tip[1] - sy], [first[0] - sx, first[1] - sy],
    ...[2, 3].flatMap(k => [[tip[0] + sx * k, tip[1] + sy * k], [tip[0] - sx * k, tip[1] - sy * k], [tip[0] + dx * k, tip[1] + dy * k]])];   // con varios barcos, un poco más allá
  const free = cand.filter(([a, b]) => isWater(grid, a, b, water) && !taken.some(t => t[0] === a && t[1] === b));
  const apart = ([a, b]) => taken.every(t => Math.abs(t[1] - b) >= 1 || Math.abs(t[0] - a) >= 2.6), good = free.find(apart); if (good) return good;
  const deck = Array.from({ length: pr.len }, (_, k) => [x + dx * (k + 1), y + dy * (k + 1)]), ring = [];   // muelle lleno: el agua más cercana donde entre
  for (let b = y - 6; b <= y + 6; b++) for (let a = x - 6; a <= x + 6; a++) if (grid.inside(a, b) && isWater(grid, a, b, water) && bigWater(grid, a, b) && !deck.some(q => q[0] === a && q[1] === b) && apart([a, b])) ring.push([a, b, Math.hypot(a - tip[0], b - tip[1])]);
  if (ring.length) { const [a, b] = ring.sort((p, q) => p[2] - q[2])[0]; return [a, b]; }
  return free[0] ?? cand.find(([a, b]) => isWater(grid, a, b, water)) ?? null;
}
const berthOf = (w, grid, dock, kind, self) => {
  const q = w.get(dock, 'Position');
  if (!q) return null;
  const taken = [];
  for (const b of w.query('Boat')) { const o = w.get(b, 'Boat'); if (b !== self && o.dock === dock && o.home) taken.push(o.home); }
  return (kind === 'whaler' && roads(grid, Math.floor(q.x), Math.floor(q.y), taken)) || berthAt(grid, Math.floor(q.x), Math.floor(q.y), kind, taken);
};
// El ballenero es largo: fondea cerca del muelle, donde el casco entero está en el agua y no tapa la pasarela ni a los otros barcos.
// La gente va y viene en el bote chico que lleva colgado.
function roads(grid, x, y, taken) {
  const pr = pierOf(grid, x, y), nav = waterNav(grid, BOATS.whaler.water); if (!pr) return null;
  const deck = Array.from({ length: pr.len }, (_, k) => [x + pr.dx * (k + 1), y + pr.dy * (k + 1)]), sea = onSea(grid, x, y) ? seaMask(grid) : null;
  const clear = (a, b) => [-2, -1, 0, 1, 2].every(d => [0, 1].every(v => grid.inside(a + d, b + v) && isWater(grid, a + d, b + v, BOATS.whaler.water) && (!sea || sea[(b + v) * grid.w + a + d])))
    && !deck.some(([p, q]) => Math.abs(p - a) <= 3 && q >= b - 3 && q <= b + 1) && !taken.some(([p, q]) => Math.abs(p - a) <= 3 && Math.abs(q - b) <= 2);
  const spots = [];
  for (let b = y - 9; b <= y + 9; b++) for (let a = x - 9; a <= x + 9; a++) if (clear(a, b)) spots.push([a, b, Math.hypot(a - pr.tip[0], b - pr.tip[1])]);
  spots.sort((p, q) => p[2] - q[2]);
  for (const [a, b] of spots.slice(0, 8)) if (findPath(nav, pr.tip[0], pr.tip[1], a, b, { maxNodes: 2000 })) return [a, b];
  return null;
}

// Mar abierto: el agua que se conecta con el borde del mapa (los lagos de adentro no cuentan). Se calcula una vez.
export function seaMask(grid) {
  if (grid.seaMask) return grid.seaMask;
  const W = grid.w, H = grid.h, m = new Uint8Array(W * H), stack = [];
  const wet = i => grid.map.bio[i] === B.deep || grid.map.bio[i] === B.ocean || grid.map.bio[i] === B.shallow;
  for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
  for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
  while (stack.length) {
    const i = stack.pop();
    if (m[i] || !wet(i)) continue;
    m[i] = 1;
    const x = i % W, y = (i / W) | 0;
    if (x > 0) stack.push(i - 1); if (x < W - 1) stack.push(i + 1); if (y > 0) stack.push(i - W); if (y < H - 1) stack.push(i + W);
  }
  return (grid.seaMask = m);
}
// Muelle sobre el mar (y no sobre un lago): de ahí puede salir un barco de carga a otros reinos.
export const onSea = (grid, x, y) => { const t = dockWater(grid, x, y); return !!t && seaMask(grid)[t[1] * grid.w + t[0]] === 1; };

export function makeDock(w, grid, village, x, y) {
  const d = w.create();
  w.add(d, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(d, 'Structure', { kind: 'dock', name: 'Muelle', owners: [], beds: 0, village: village?.id ?? 0 });
  (village.docks ??= []).push(d); village.dock = d;
  if (onSea(grid, x, y)) village.port = d;                                 // muelle sobre el mar: puerto
  return d;
}
export function makeBoat(w, grid, dock, kind) {
  const [dx, dy] = w.get(dock, 'Position') ? [Math.floor(w.get(dock, 'Position').x), Math.floor(w.get(dock, 'Position').y)] : [0, 0];
  const wt = dockWater(grid, dx, dy);
  if (!wt) return null;
  const home = berthOf(w, grid, dock, kind) ?? wt, b = w.create();
  w.add(b, 'Position', { x: home[0] + 0.5, y: home[1] + 0.5, face: pierOf(grid, dx, dy)?.dx < 0 ? -1 : 1 });
  w.add(b, 'Boat', { kind, dock, home, berth: true, crew: null, path: [], village: w.get(dock, 'Structure')?.village ?? 0 });
  return b;
}

// Lugar de pesca para un barco: agua de su tipo con peces, lejos de la orilla, dentro de su alcance y alcanzable.
export function seaSpot(grid, boat, rng, bar = null) {
  const def = BOATS[boat.kind], [hx, hy] = boat.home, nav = waterNav(grid, def.water);
  for (let k = 0; k < 30; k++) {
    const a = rng() * Math.PI * 2, r = def.range * (0.4 + rng() * 0.6);
    const x = Math.round(hx + Math.cos(a) * r), y = Math.round(hy + Math.sin(a) * r);
    if (!isWater(grid, x, y, def.water) || fishAt(grid, y * grid.w + x) < 2 || (bar && bar(y * grid.w + x) === Infinity)) continue;
    const path = findPath(nav, hx, hy, x, y, { maxNodes: 5000 });
    if (path) return { at: [x, y], path };
  }
  return null;
}

// Otra casilla con peces al alcance de la línea, sin mover el bote (o null si alrededor ya no queda nada).
export function nextCast(grid, [x, y], kinds, r = 2) {
  let best = null, n = 0;
  for (let b = y - r; b <= y + r; b++) for (let a = x - r; a <= x + r; a++) { if (!isWater(grid, a, b, kinds)) continue; const f = fishAt(grid, b * grid.w + a) - Math.hypot(a - x, b - y) * 0.1; if (f > n) { n = f; best = [a, b]; } }
  return n >= 0.7 ? best : null;
}

// La tripulación del ballenero, cada uno en su lugar de la cubierta: el arponero en la proa.
const DECK = [[1.2, -0.62], [-1.25, -0.52], [0.55, -0.45], [-0.15, -0.45]];
function seat(w, boat, p) {
  (boat.hands ?? []).forEach((e, k) => {
    const q = w.get(e, 'Position'); if (!q) return;
    const [dx, dy] = DECK[k % DECK.length], x = p.x + dx * (p.face ?? 1), y = p.y + dy, d = Math.hypot(x - q.x, y - q.y), job = w.get(e, 'Brain')?.job;
    q.dir = 'side';
    if (job?.row && d > 0.5) { q.x += (x - q.x) / d * 0.07; q.y += (y - q.y) / d * 0.07; q.face = Math.sign(x - q.x) || 1; return; }   // va remando en el bote chico desde el muelle
    if (job) job.row = false;
    q.x = x; q.y = y; q.face = p.face;
  });
}
// Dos botes que se cruzan se abren, cada uno hacia su derecha como mandan las reglas del mar, y después retoman el rumbo. El que ya lo pasó sigue de largo; el que no tiene
// lugar para abrirse espera a que pase el otro, y de dos que se estorban maniobra uno solo. (Antes los dos se corrían para el mismo lado y podían quedar un día entero empujándose.)
// Junto a un muelle no alcanza con abrirse: si lo que estorba está amarrado, busca por dónde rodearlo y después retoma la ruta que traía (all: cuenta también a los que andan, si el cruce no se destraba).
// Si el lugar al que va lo tiene otro que está saliendo, se aparta unas casillas para dejarlo salir y vuelve.
const AFLOAT = [B.shallow, B.ocean, B.deep];
function around(w, grid, b, boat, p, all) {
  const P = boat.path, X = Math.floor(p.x), Y = Math.floor(p.y), them = [], go = []; if (!P.length) return false;
  for (const o of w.query('Boat', 'Position')) { const O = w.get(o, 'Boat'), q = w.get(o, 'Position'); if (o === b || O.ashore || (!all && O.path.length) || Math.abs(q.x - p.x) > 9 || Math.abs(q.y - p.y) > 9) continue; them.push([q.x, q.y]); for (const [x, y] of O.path.slice(0, 8)) go.push([x + 0.5, y + 0.5]); }
  const hits = (L, x, y) => L.some(q => Math.abs(q[0] - x - 0.5) < 2.6 && Math.abs(q[1] - y - 0.5) < 0.95), taken = (x, y) => hits(them, x, y); if (!P.slice(0, 8).some(q => taken(...q))) return false;
  const route = (x, y) => { for (const kinds of [BOATS[boat.kind].water, AFLOAT]) { const nav = waterNav(grid, kinds), way = findPath({ ...nav, cost: (a, c) => (taken(a, c) ? Infinity : nav.cost(a, c)) }, X, Y, x, y, { maxNodes: 600 }); if (way?.length) return way.map(q => [q[0], q[1]]); } return null; };   // una balsa puede pisar un momento agua más honda
  let n = Math.min(P.length, 12) - 1; while (n >= 0 && taken(...P[n])) n--;
  if (n >= 0 && n === Math.min(P.length, 12) - 1) { while (n > 0 && !taken(...P[n - 1])) n--; const way = route(...P[n]); if (way) { P.splice(0, n + 1, ...way); return true; } return false; }
  if (!all) return false; const L = [];
  for (let y = Y - 5; y <= Y + 5; y++) for (let x = X - 5; x <= X + 5; x++) if (grid.inside(x, y) && isWater(grid, x, y, AFLOAT) && !taken(x, y) && !hits(go, x, y)) L.push([x, y, Math.hypot(x - X, y - Y)]);
  for (const [x, y] of L.sort((q, r) => q[2] - r[2]).slice(0, 6)) { const way = route(x, y); if (way) { P.unshift(...way, ...way.slice(0, -1).reverse(), [X, Y]); return true; } }
  return false;
}
const GIVE = 130;                                                         // cuánto maniobra por un mismo cruce; después se queda quieto otro tanto, para que el otro se aleje, y al final sigue derecho
function dodge(w, grid, b, boat, p, dx, dy, d, v) {
  if (!grid || !d) return false; const near = [], run = new Set(); let wait = false;
  for (const o of w.query('Boat', 'Position')) { if (o === b || w.get(o, 'Boat').ashore) continue; const q = w.get(o, 'Position'); if (Math.abs(q.x - p.x) < 3.6 && Math.abs(q.y - p.y) < 3) { near.push(q); if (w.get(o, 'Boat').path.length) { run.add(q); if (o < b) wait = true; } } }
  if (!near.length) { boat.dodged = 0; boat.side = null; return false; } if (boat.dodged > GIVE * 2) return false;
  const room = (x, y) => Math.min(...near.map(q => Math.max(Math.abs(q.x - x) / 2.2, Math.abs(q.y - y) / 0.95))), now = room(p.x, p.y), ok = (x, y) => { const r = room(x, y); return r >= 1 || r > now + 1e-6; };   // 1: pasan sin tocarse
  const loose = (x, y) => near.every(q => Math.abs(q.x - x) >= 2.2 || Math.abs(q.y - y) >= (run.has(q) ? 0.95 : 0.68)), go = Math.min(v, d); if (!boat.side && (ok(p.x + dx / d * go, p.y + dy / d * go) || loose(p.x + dx / d * go, p.y + dy / d * go))) return false; boat.dodged = (boat.dodged ?? 0) + 1;
  if (boat.dodged % 40 === 1 && (around(w, grid, b, boat, p, false) || (boat.dodged > (wait ? GIVE : 1) && around(w, grid, b, boat, p, true)))) { boat.side = null; return true; }
  if ((wait || (run.size && boat.dodged > GIVE)) && now >= 0.75) return true;                                    // uno solo maniobra y el otro lo deja pasar
  const P = boat.path, [gx, gy] = P[Math.min(5, P.length - 1)], hx = gx + 0.5 - p.x, hy = gy + 0.5 - p.y, h = Math.hypot(hx, hy) || 1, a0 = Math.atan2(hy, hx), wet = (x, y) => [-1, 0, 1].every(k => isWater(grid, Math.floor(x + k), Math.floor(y), AFLOAT));
  boat.side ??= near.reduce((n, q) => n + Math.sign(hx * (q.y - p.y) - hy * (q.x - p.x)), 0) > 0 ? -1 : 1;   // si lo tiene a la derecha, se abre a la izquierda; si no, a la derecha (y es negativa para arriba)
  for (const side of [boat.side, -boat.side]) for (let k = 0; k < 9; k++) {   // lo más derecho que pueda, bordeando siempre por el mismo lado
    const a = a0 + side * k * 0.26, x = p.x + Math.cos(a) * go, y = p.y + Math.sin(a) * go; if (!ok(x, y) || !wet(x, y)) continue;
    p.x = x; p.y = y; boat.side = side; if (k > 0 || h > 2) p.face = Math.abs(hx) > 0.4 ? Math.sign(hx) : p.face;
    let n = 0; for (let q = 1; q < Math.min(9, P.length); q++) if (Math.hypot(P[q][0] + 0.5 - x, P[q][1] + 0.5 - y) <= Math.hypot(P[n][0] + 0.5 - x, P[n][1] + 0.5 - y)) n = q; P.splice(0, n); return true;
  }
  return true;
}
// Mueve los barcos por su ruta (y a su tripulante con ellos).
export function boatSystem(w, grid) {
  for (const b of w.query('Boat', 'Position')) {
    const boat = w.get(b, 'Boat'), p = w.get(b, 'Position');
    if (!boat.berth && grid) {                                              // partidas viejas: el barco estaba sobre la pasarela; pasa al amarre
      boat.berth = true;
      const h = berthOf(w, grid, boat.dock, boat.kind, b);
      if (h && boat.home && (h[0] !== boat.home[0] || h[1] !== boat.home[1])) {
        const idle = !boat.path.length && Math.floor(p.x) === boat.home[0] && Math.floor(p.y) === boat.home[1];
        boat.home = h;
        if (idle) { p.x = h[0] + 0.5; p.y = h[1] + 0.5; }
      }
    }
    if (!boat.path.length) { if (boat.dodged) { boat.dodged = 0; boat.side = null; } boat.moving = !!boat.trip?.pulled; seat(w, boat, p); continue; }
    const [nx, ny] = boat.path[0], tx = nx + 0.5, ty = ny + 0.5, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), v = BOATS[boat.kind].speed * (boat.war ? 1 + 0.35 * ((boat.rowers ?? 1) - 1) : 1);   // con tres remando va más rápido
    if (dx) p.face = Math.sign(dx);
    const open = boat.kind !== 'whaler';                                     // el ballenero no maniobra: los demás se corren
    if (open && dodge(w, grid, b, boat, p, dx, dy, d, v)) { boat.moving = true; seat(w, boat, p); if (boat.crew != null && w.has(boat.crew, 'Position')) { const q = w.get(boat.crew, 'Position'); q.x = p.x; q.y = p.y - 0.15; q.face = p.face; } continue; }
    if (d <= v) { p.x = tx; p.y = ty; boat.path.shift(); } else { p.x += dx / d * v; p.y += dy / d * v; }
    boat.moving = true; seat(w, boat, p);
    if (boat.crew != null && w.has(boat.crew, 'Position')) { const q = w.get(boat.crew, 'Position'); q.x = p.x; q.y = p.y - 0.15; q.face = p.face; }
  }
}

// Ruta por agua entre el muelle de casa y el de otra aldea (o null si no hay salida al mar entre los dos).
export function seaRoute(grid, from, to, kind = 'cargo') {
  const def = BOATS[kind];
  const nav = waterNav(grid, def.water), coast = nearCoast(grid), cost = nav.cost;
  return findPath({ ...nav, cost: (x, y) => cost(x, y) + coast[y * grid.w + x] * 3 }, from[0], from[1], to[0], to[1], { maxNodes: 40000 });
}
// Las casillas de mar donde el casco o las velas taparían la playa: se navega un poco más afuera si hay lugar. Las velas suben, así que mira más hacia el norte.
let coastOf = { sea: null, near: null };
function nearCoast(grid) {
  const sea = seaMask(grid), W = grid.w; if (coastOf.sea === sea) return coastOf.near;
  const near = new Uint8Array(sea.length);
  for (let y = 3; y < grid.h - 1; y++) for (let x = 2; x < W - 2; x++) { const i = y * W + x; if (!sea[i]) continue; out: for (let b = -3; b <= 1; b++) for (let a = -2; a <= 2; a++) if (!sea[i + b * W + a]) { near[i] = 1; break out; } }
  coastOf = { sea, near }; return near;
}

// Lugar para un muelle cerca del centro de la aldea (para la aldea que construye sola).
// ¿Hay casas, talleres o campos a menos de 2 casillas? El muelle necesita la orilla despejada.
function crowded(grid, x, y) {
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!grid.inside(x + dx, y + dy)) continue;
    const i = (y + dy) * grid.w + x + dx;
    if (grid.blocked[i] || (grid.built[i] && grid.built[i] !== 10) || grid.farm[i]) return true;
  }
  return false;
}
export function dockSite(grid, [cx, cy], r = 26, sea = false) {
  let best = null, bd = Infinity;
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (!grid.inside(x, y) || !canDock(grid, x, y) || (sea && !onSea(grid, x, y))) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (d < 7 || d >= bd || crowded(grid, x, y)) continue;                // no pegado al castillo ni a las casas
    if (findPath(grid, cx, cy, x, y, { adjacent: true, maxNodes: 3000 })) { bd = d; best = [x, y]; }
  }
  return best;
}

// Quien quedó parado sobre el agua (por ejemplo al cargar una partida a mitad de una pesca) vuelve a la orilla más cercana.
export function rescueStranded(w, grid) {
  for (const e of w.query('Mover', 'Position')) {
    const p = w.get(e, 'Position'), x0 = Math.floor(p.x), y0 = Math.floor(p.y), m = w.get(e, 'Mover');
    const v = w.get(e, 'Brain')?.whisp, going = v?.k === 'go' && v.yes && !v.done;   // (el que cruza nadando adonde le dijo una voz sigue desde donde estaba: voyage.js)
    if (going || m.swim || m.out || w.get(e, 'Brain')?.crossing || w.get(e, 'Brain')?.canoe != null || w.get(e, 'Brain')?.over || grid.terrainPassable(x0, y0) || grid.built[y0 * grid.w + x0] === 18) continue;       // (el que ya nada o está saliendo llega solo: anywhere.js)
    let done = false;
    for (let r = 1; r < 30 && !done; r++) for (let dy = -r; dy <= r && !done; dy++) for (let dx = -r; dx <= r && !done; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !grid.passable(x0 + dx, y0 + dy)) continue;
      p.x = x0 + dx + 0.5; p.y = y0 + dy + 0.5; w.get(e, 'Mover').path.length = 0; done = true;
    }
  }
}
