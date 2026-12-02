import { B } from './biomes.js';
import { FARM } from './farm.js';
import { findPath } from '../ai/pathfinding.js';

// Pesca y barcos. Cada casilla de agua tiene peces (0-4) que se reponen de a poco.
// Los barcos son entidades que navegan solo por agua: la balsa por aguas bajas, el bote también por el océano.
export const BOATS = {
  raft: { name: 'Balsa', water: [B.shallow], speed: 0.04, catch: 3, range: 14 },
  boat: { name: 'Bote de pesca', water: [B.shallow, B.ocean], speed: 0.06, catch: 6, range: 32 },
};
const FISH_MAX = { [B.shallow]: 2, [B.ocean]: 3, [B.deep]: 4 };

export function initFish(grid) {
  const n = grid.w * grid.h;
  grid.fish = new Uint8Array(n);
  for (let i = 0; i < n; i++) grid.fish[i] = FISH_MAX[grid.map.bio[i]] ?? 0;
}
// Cada medio día vuelve un pez a cada casilla de agua que no esté llena.
export function fishSystem(grid, tick) {
  if (tick % 1200 || !grid.fish) return;
  for (let i = 0; i < grid.fish.length; i++) { const m = FISH_MAX[grid.map.bio[i]] ?? 0; if (grid.fish[i] < m) grid.fish[i]++; else if (grid.fish[i] > m) grid.fish[i] = m; }
}

const isWater = (grid, x, y, kinds) => grid.inside(x, y) && kinds.includes(grid.map.bio[y * grid.w + x]);
// Navegación por agua para el A*: misma interfaz que la cuadrícula (w, h, cost, passable).
export function waterNav(grid, kinds) {
  const cost = (x, y) => (isWater(grid, x, y, kinds) ? 1 : Infinity);
  return { w: grid.w, h: grid.h, cost, passable: (x, y) => cost(x, y) !== Infinity };
}

// Pesca desde la orilla: casilla de aguas bajas con peces junto a tierra firme, cerca de (x, y).
export function shoreSpot(grid, x, y, r = 22) {
  let best = null, bd = Infinity;
  for (let ty = Math.max(1, y - r); ty <= Math.min(grid.h - 2, y + r); ty++) for (let tx = Math.max(1, x - r); tx <= Math.min(grid.w - 2, x + r); tx++) {
    const i = ty * grid.w + tx;
    if (grid.map.bio[i] !== B.shallow || grid.fish[i] < 1) continue;
    const d = Math.hypot(tx - x, ty - y);
    if (d >= bd) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (grid.passable(tx + dx, ty + dy)) { best = { water: [tx, ty], land: [tx + dx, ty + dy] }; bd = d; break; }
  }
  return best;
}

// Muelle: casilla de tierra libre con aguas bajas al lado (en una de las 4 direcciones).
export function canDock(grid, x, y) {
  if (!grid.terrainPassable(x, y)) return false;
  const i = y * grid.w + x;
  if (grid.blocked[i] || grid.built[i] || grid.plan[i] || grid.farm[i] !== FARM.NONE) return false;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => isWater(grid, x + dx, y + dy, [B.shallow]));
}
export const dockWater = (grid, x, y) => [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => [x + dx, y + dy]).find(([a, b]) => isWater(grid, a, b, [B.shallow]));

export function makeDock(w, grid, village, x, y) {
  const d = w.create();
  w.add(d, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(d, 'Structure', { kind: 'dock', name: 'Muelle', owners: [], beds: 0, village: village?.id ?? 0 });
  (village.docks ??= []).push(d); village.dock = d;
  return d;
}
export function makeBoat(w, grid, dock, kind) {
  const [dx, dy] = w.get(dock, 'Position') ? [Math.floor(w.get(dock, 'Position').x), Math.floor(w.get(dock, 'Position').y)] : [0, 0];
  const wt = dockWater(grid, dx, dy);
  if (!wt) return null;
  const b = w.create();
  w.add(b, 'Position', { x: wt[0] + 0.5, y: wt[1] + 0.5, face: 1 });
  w.add(b, 'Boat', { kind, dock, home: wt, crew: null, path: [] });
  return b;
}

// Lugar de pesca para un barco: agua de su tipo con peces, lejos de la orilla, dentro de su alcance y alcanzable.
export function seaSpot(grid, boat, rng) {
  const def = BOATS[boat.kind], [hx, hy] = boat.home, nav = waterNav(grid, def.water);
  for (let k = 0; k < 30; k++) {
    const a = rng() * Math.PI * 2, r = def.range * (0.4 + rng() * 0.6);
    const x = Math.round(hx + Math.cos(a) * r), y = Math.round(hy + Math.sin(a) * r);
    if (!isWater(grid, x, y, def.water) || grid.fish[y * grid.w + x] < 2) continue;
    const path = findPath(nav, hx, hy, x, y, { maxNodes: 5000 });
    if (path) return { at: [x, y], path };
  }
  return null;
}

// Mueve los barcos por su ruta (y a su tripulante con ellos).
export function boatSystem(w) {
  for (const b of w.query('Boat', 'Position')) {
    const boat = w.get(b, 'Boat'), p = w.get(b, 'Position');
    if (!boat.path.length) { boat.moving = false; continue; }
    const [nx, ny] = boat.path[0], tx = nx + 0.5, ty = ny + 0.5, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy), v = BOATS[boat.kind].speed;
    if (dx) p.face = Math.sign(dx);
    if (d <= v) { p.x = tx; p.y = ty; boat.path.shift(); } else { p.x += dx / d * v; p.y += dy / d * v; }
    boat.moving = true;
    if (boat.crew != null && w.has(boat.crew, 'Position')) { const q = w.get(boat.crew, 'Position'); q.x = p.x; q.y = p.y - 0.15; q.face = p.face; }
  }
}

// Lugar para un muelle cerca del centro de la aldea (para la aldea que construye sola).
export function dockSite(grid, [cx, cy], r = 26) {
  let best = null, bd = Infinity;
  for (let y = cy - r; y <= cy + r; y++) for (let x = cx - r; x <= cx + r; x++) {
    if (!grid.inside(x, y) || !canDock(grid, x, y)) continue;
    const d = Math.hypot(x - cx, y - cy);
    if (d < bd && findPath(grid, cx, cy, x, y, { adjacent: true, maxNodes: 3000 })) { bd = d; best = [x, y]; }
  }
  return best;
}

// Quien quedó parado sobre el agua (por ejemplo al cargar una partida a mitad de una pesca) vuelve a la orilla más cercana.
export function rescueStranded(w, grid) {
  for (const e of w.query('Mover', 'Position')) {
    const p = w.get(e, 'Position'), x0 = Math.floor(p.x), y0 = Math.floor(p.y);
    if (grid.terrainPassable(x0, y0)) continue;
    let done = false;
    for (let r = 1; r < 30 && !done; r++) for (let dy = -r; dy <= r && !done; dy++) for (let dx = -r; dx <= r && !done; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !grid.passable(x0 + dx, y0 + dy)) continue;
      p.x = x0 + dx + 0.5; p.y = y0 + dy + 0.5; w.get(e, 'Mover').path.length = 0; done = true;
    }
  }
}
