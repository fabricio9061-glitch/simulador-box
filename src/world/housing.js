import { BUILD, placePlan } from './build.js';
import { FARM } from './farm.js';
import { findPath } from '../ai/pathfinding.js';
import { lifeStage } from '../entities/spawn.js';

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

// Reparte camas. Las camas son para adultos: los niños duermen con su madre.
// Quien sobra en una choza llena (primero los solteros, nunca separando una pareja) pasa a una con lugar.
const isAdult = (w, e) => lifeStage(w, e) !== 'young';
const adultsIn = (w, s) => s.owners.filter(o => isAdult(w, o)).length;
function setHut(w, e, hut) {
  const home = w.get(e, 'Home');
  if (home.hut != null && w.has(home.hut, 'Structure')) { const s = w.get(home.hut, 'Structure'); s.owners = s.owners.filter(o => o !== e); }
  home.hut = hut;
  if (hut != null) w.get(hut, 'Structure').owners.push(e);
}
export function rehome(w, village) {
  const huts = village.huts.filter(h => w.has(h, 'Structure'));
  village.huts = huts;
  const roomy = () => huts.find(h => { const s = w.get(h, 'Structure'); return adultsIn(w, s) < s.beds; });
  for (const h of huts) { const s = w.get(h, 'Structure'); s.owners = s.owners.filter(o => w.has(o, 'Home')); }
  const homeless = [];
  for (const e of w.query('Home')) {
    const home = w.get(e, 'Home'), mom = w.get(e, 'Family')?.mother;
    if (!isAdult(w, e)) {                                            // el niño sigue a su madre
      const mh = mom != null && w.has(mom, 'Home') ? w.get(mom, 'Home').hut : home.hut;
      if (mh !== home.hut && mh != null && w.has(mh, 'Structure')) setHut(w, e, mh);
      continue;
    }
    if (home.hut == null || !w.has(home.hut, 'Structure')) { home.hut = null; homeless.push(e); }
  }
  for (const h of huts) {
    const s = w.get(h, 'Structure');
    let extra = adultsIn(w, s) - s.beds;
    if (extra <= 0) continue;
    const partnered = o => { const p = w.get(o, 'Family')?.partner; return p != null && s.owners.includes(p); };
    const movable = s.owners.filter(o => isAdult(w, o)).sort((a, b) => partnered(a) - partnered(b));
    for (const o of movable) { if (extra-- <= 0) break; homeless.push(o); }
  }
  for (const e of homeless) {
    const h = roomy();
    if (h == null) break;
    setHut(w, e, h);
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
  for (const e of w.query('Home')) if (isAdult(w, e)) people++;
  for (const h of village.huts) beds += w.get(h, 'Structure').beds;
  const pending = grid.planList.filter(i => grid.plan[i] === BUILD.HUT).length;
  if (people + 1 > beds + pending * BEDS_PER_HUT && pending < 1) {
    const site = hutSite(grid, village.center);
    if (site) placePlan(grid, site[0], site[1], BUILD.HUT);
  }
}
