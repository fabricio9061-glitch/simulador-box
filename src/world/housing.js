import { BUILD, placePlan } from './build.js';
import { FARM } from './farm.js';
import { findPath } from '../ai/pathfinding.js';

// Viviendas: cuando faltan camas, la aldea traza el plano de una choza nueva y los aldeanos la levantan.
export const BEDS_PER_HUT = 2;

// Una choza necesita su casilla y las 8 vecinas libres, y no pegarse a otra obra de choza.
export function canHut(grid, x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const tx = x + dx, ty = y + dy;
    if (!grid.inside(tx, ty) || !grid.terrainPassable(tx, ty)) return false;
    const i = ty * grid.w + tx;
    if (grid.blocked[i] || grid.built[i] || grid.farm[i] !== FARM.NONE) return false;
    if (grid.plan[i] && (dx || dy)) return false;
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
    if (grid.inside(x + dx, y + dy) && grid.plan[(y + dy) * grid.w + x + dx] === BUILD.HUT) return false;
  return true;
}

// Lugar para una choza: el más cercano al centro, en anillos, que se pueda alcanzar caminando.
export function hutSite(grid, center) {
  const [cx, cy] = center;
  for (let r = 3; r <= 14; r++) {
    const ring = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r) ring.push([cx + dx, cy + dy]);
    ring.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
    for (const [x, y] of ring) if (canHut(grid, x, y) && findPath(grid, cx, cy, x, y, { adjacent: true, maxNodes: 1500 })) return [x, y];
  }
  return null;
}

export function makeHut(w, grid, village, x, y) {
  const hut = w.create();
  w.add(hut, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(hut, 'Structure', { kind: 'hut', name: 'Choza', beds: BEDS_PER_HUT, owners: [] });
  grid.blocked[y * grid.w + x] = 1;
  village?.huts.push(hut);
  return hut;
}

// Reparte camas: quien sobra en una choza llena (o no tiene choza) pasa a una con lugar. La familia de una madre queda junta si cabe.
function rehome(w, village) {
  const huts = village.huts.filter(h => w.has(h, 'Structure'));
  village.huts = huts;
  const roomy = () => huts.find(h => { const s = w.get(h, 'Structure'); return s.owners.length < s.beds; });
  const homeless = [];
  for (const e of w.query('Home')) if (w.get(e, 'Home').hut == null || !w.has(w.get(e, 'Home').hut, 'Structure')) homeless.push(e);
  for (const h of huts) {
    const s = w.get(h, 'Structure');
    s.owners = s.owners.filter(o => w.has(o, 'Home'));
    while (s.owners.length > s.beds && roomy()) homeless.push(s.owners.pop());
  }
  for (const e of homeless) {
    const h = roomy();
    if (h == null) break;
    w.get(h, 'Structure').owners.push(e);
    w.get(e, 'Home').hut = h;
  }
}

export function housingSystem(w, grid, village, tick) {
  if (!village) return;
  if (grid.newHuts?.length) {                                    // chozas terminadas: pasan a ser edificios de la aldea
    for (const k of grid.newHuts.splice(0)) {
      if (grid.built[k] !== BUILD.HUT) continue;
      grid.built[k] = 0; grid.buildVersion++;
      makeHut(w, grid, village, k % grid.w, (k / grid.w) | 0);
    }
    rehome(w, village);
  }
  if (tick % 300) return;
  rehome(w, village);
  let people = 0, beds = 0;
  for (const e of w.query('Home')) people++;
  for (const h of village.huts) beds += w.get(h, 'Structure').beds;
  const pending = grid.planList.filter(i => grid.plan[i] === BUILD.HUT).length;
  if (people + 1 > beds + pending * BEDS_PER_HUT && pending < 1) {
    const site = hutSite(grid, village.center);
    if (site) placePlan(grid, site[0], site[1], BUILD.HUT);
  }
}
