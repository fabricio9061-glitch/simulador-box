import { B } from './biomes.js';
import { spawnAnimal } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { planStartingFarm } from './farm.js';
import { nearDen, canSettle, rockIn } from './ground.js';
import { campNear } from './camp-spot.js';
import { waterIn, CASTLE_AIR } from './dry-land.js';

// Funda una aldea: un almacén con bayas, tres chozas de dos camas y seis aldeanos adultos.
// fromZero: solo un campamento (fogata y provisiones) y una pareja; el jugador traza las obras y trae más aldeanos.
export function foundVillage(w, grid, rng, fromZero = false, opts = {}) {
  const far = c => (opts.avoid ?? []).every(a => Math.hypot(a[0] - c[0], a[1] - c[1]) >= (opts.minDist ?? 0))
    && (!opts.near || Math.hypot(opts.near[0] - c[0], opts.near[1] - c[1]) <= opts.near[2]);
  let center = null;
  if (opts.at) { if (!grid.passable(opts.at[0], opts.at[1])) return null; center = (opts.free && campNear(grid, ...opts.at, 24, opts.free)) || campNear(grid, ...opts.at); }   // modo Dios: donde el jugador invocó al primero, o el claro más cercano si es roca (free: que además cumpla eso, si lo hay)
  for (let k = 0; k < (opts.tries ?? 300) && !center; k++) {
    const c = grid.randomTile(rng, [B.meadow, B.savanna]);
    if (!c) break;
    if (!far(c) || nearDen(grid, c[0], c[1], 9) || rockIn(grid, c[0], c[1], [-6, 6, -7, 5]) || waterIn(grid, c[0], c[1], CASTLE_AIR)) continue;
    let free = 0;                                   // buscar un claro con espacio alrededor
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (grid.passable(c[0] + dx, c[1] + dy)) free++;
    if (free >= (k < 200 ? 150 : 110)) center = c;
  }
  if (!center) return null;
  const [cx, cy] = center;
  const storage = w.create();
  w.add(storage, 'Position', { x: cx + 0.5, y: cy + 0.5, face: 1 });
  const bare = opts.bare;                                           // modo Dios: solo un lugar de reunión en el suelo, sin provisiones
  w.add(storage, 'Structure', bare ? { kind: 'stash', name: 'Lugar de reunión', village: opts.id ?? 0 } : fromZero ? { kind: 'camp', name: 'Campamento', village: opts.id ?? 0 } : { kind: 'storage', name: 'Almacén', village: opts.id ?? 0 });
  w.add(storage, 'Inventory', { items: bare ? {} : fromZero ? { berries: 30, seeds: 10, wood: 14 } : { berries: 40, seeds: 12, wood: 10 }, cap: Infinity });
  if (!bare) grid.blocked[cy * grid.w + cx] = 1;
  const huts = [];
  for (const [dx, dy] of fromZero ? [] : [[-5, -3], [5, -3], [0, 5]]) {
    const x = cx + dx, y = cy + dy;
    if (!grid.passable(x, y) || !canSettle(grid, x, y) || !findPath(grid, cx, cy, x, y, { maxNodes: 300 })) continue;
    const hut = w.create();
    w.add(hut, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
    w.add(hut, 'Structure', { kind: 'hut', name: 'Choza', beds: 2, level: 1, owners: [], village: opts.id ?? 0 });
    huts.push(hut);
    grid.blocked[y * grid.w + x] = 1;
  }
  const taken = new Set();
  for (let i = 0; i < grid.blocked.length; i++) if (grid.blocked[i]) taken.add(i);
  if (!fromZero) planStartingFarm(grid, center, taken);
  const village = { id: opts.id ?? 0, storage, huts, center, auto: !fromZero, unlocked: [] };
  if (opts.settlers) {                                           // colonos que llegan de otra aldea: se mudan, no nacen acá
    for (const e of opts.settlers) { const inv = w.get(e, 'Inventory'); w.remove(e, 'Home'); assignHome(w, village, e); if (inv) w.add(e, 'Inventory', inv); }
    return village;
  }
  for (let i = 0; i < (fromZero ? 2 : 6); i++) {                 // desde cero: solo una pareja; el resto lo traés vos o nacen
    const t = grid.nearbyTile(rng, cx, cy, 2) ?? center;
    const ok = findPath(grid, cx, cy, t[0], t[1], { maxNodes: 200 }) ? t : center;
    const e = spawnAnimal(w, rng, 'human', ok[0], ok[1], { ageFrac: 0.18 + rng() * 0.12, sex: i % 2 ? 'F' : 'M' });
    assignHome(w, village, e);
  }
  return village;
}

// Da al aldeano una choza con cama libre (o la menos llena) y acceso al almacén de la aldea.
export function assignHome(w, village, e, preferHut = null) {
  const huts = village.huts;
  let hut = preferHut;
  if (hut == null && huts.length) hut = huts.reduce((a, b) => (w.get(a, 'Structure').owners.length <= w.get(b, 'Structure').owners.length ? a : b));
  if (hut != null) w.get(hut, 'Structure').owners.push(e);
  w.add(e, 'Home', { hut, storage: village.storage, village: village.id ?? 0 });
  w.add(e, 'Inventory', { items: {}, cap: 8 });
}
