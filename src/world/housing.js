import { BUILD, placePlan, bigKind } from './build.js';
import { FARM } from './farm.js';
import { canSettle } from './ground.js';
import { findPath } from '../ai/pathfinding.js';
import { lifeStage } from '../entities/spawn.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { makeBarracks } from './military.js';
import { makeWorkshop } from './workshops.js';
import { makeDock } from './fishing.js';
import { makeApiary, makePlaza, makeTavern } from './commons.js';

// Viviendas: cuando faltan camas, la aldea traza el plano de una choza nueva y los aldeanos la levantan.
export const BEDS_PER_HUT = 2;
// Niveles de vivienda: cada mejora pide más material y da más camas.
export const LEVELS = {
  1: { name: 'Choza', beds: 2 },
  2: { name: 'Casa de madera', beds: 3, cost: { wood: 8 }, ticks: 300 },
  3: { name: 'Casa de piedra', beds: 4, cost: { stone: 6, wood: 2 }, ticks: 450 },
};
// Material que todavía falta para la mejora en curso.
export function upgradeMissing(st) {
  const up = st.upgrade, out = {};
  if (!up) return out;
  for (const [k, n] of Object.entries(LEVELS[up.to].cost)) if (n - (up.have[k] ?? 0) > 0) out[k] = n - (up.have[k] ?? 0);
  return out;
}
export function finishUpgrade(w, village, hut) {
  const st = w.get(hut, 'Structure'), lv = LEVELS[st.upgrade.to];
  st.level = st.upgrade.to; st.beds = lv.beds; st.name = lv.name;
  delete st.upgrade; village.upgrading = null; village.upgradeNeed = null; village.upgradeBy = null;
}

// Una choza necesita su casilla y las 8 vecinas libres, y no pegarse a otra obra de choza.
export function canHut(grid, x, y) {
  if (!canSettle(grid, x, y)) return false;                          // al lado de la cueva de un oso, sobre un hormiguero, en un lago seco... no
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const tx = x + dx, ty = y + dy;
    if (!grid.inside(tx, ty) || !grid.terrainPassable(tx, ty)) return false;
    const i = ty * grid.w + tx;
    if (grid.blocked[i] || grid.built[i] || grid.farm[i] !== FARM.NONE) return false;
    if (grid.plan[i] && (dx || dy)) return false;
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
    if (grid.inside(x + dx, y + dy) && bigKind(grid.plan[(y + dy) * grid.w + x + dx])) return false;
  return true;
}

// La aldea deja aire entre sus edificios: ningún otro edificio ni obra grande a menos de 4 casillas,
// así queda lugar para caminos y el pueblo no se ve amontonado.
const SPREAD = 4;
export function spacious(grid, x, y) {
  for (let dy = -SPREAD; dy <= SPREAD; dy++) for (let dx = -SPREAD; dx <= SPREAD; dx++) {
    if (!grid.inside(x + dx, y + dy)) continue;
    const i = (y + dy) * grid.w + x + dx;
    if (grid.blocked[i] || bigKind(grid.plan[i]) || (grid.pen?.[i] ?? -1) >= 0 || grid.plan[i] === BUILD.FENCE || grid.built[i] === BUILD.FENCE) return false;   // tampoco dentro de un corral
  }
  return true;
}
// Lugar para una choza: el más cercano al centro, en anillos, que se pueda alcanzar caminando.
// Primero busca en una cuadrícula de 5x5 alrededor del centro: las casas quedan alineadas en cuadras, con calles de dos casillas entre ellas.
const LATTICE = 5, onLattice = (dx, dy) => dx % LATTICE === 0 && dy % LATTICE === 0;
export function hutSite(grid, center) {
  const [cx, cy] = center;
  for (const grid5 of [true, false]) for (let r = 5; r <= 22; r++) {   // desde 5: deja lugar al ayuntamiento
    const ring = [];
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.max(Math.abs(dx), Math.abs(dy)) === r && (!grid5 || onLattice(dx, dy))) ring.push([cx + dx, cy + dy]);
    ring.sort((a, b) => Math.hypot(a[0] - cx, a[1] - cy) - Math.hypot(b[0] - cx, b[1] - cy));
    for (const [x, y] of ring) if (canHut(grid, x, y) && spacious(grid, x, y) && findPath(grid, cx, cy, x, y, { adjacent: true, maxNodes: 3000 })) return [x, y];
  }
  return null;
}

export function makeHut(w, grid, village, x, y) {
  const hut = w.create();
  w.add(hut, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(hut, 'Structure', { kind: 'hut', name: 'Choza', beds: BEDS_PER_HUT, level: 1, owners: [], village: village?.id ?? 0 });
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

// Si sobra comida, la aldea mejora la vivienda de una familia que ya no entra (contando a los niños).
// Una mejora cada 2 días como mucho; la casa de piedra llega cuando la aldea tiene 8 adultos.
function planUpgrade(w, grid, village, tick) {
  const cur = village.upgrading;
  if (cur != null && w.has(cur, 'Structure') && w.get(cur, 'Structure').upgrade) {
    village.upgradeNeed = upgradeMissing(w.get(cur, 'Structure'));
    if (village.upgradeBy != null && !w.has(village.upgradeBy, 'Brain')) village.upgradeBy = null;
    return;
  }
  village.huts = village.huts.filter(h => w.has(h, 'Structure'));    // una casa quemada ya no cuenta
  village.upgrading = village.huts.find(h => w.get(h, 'Structure').upgrade) ?? null;   // tras cargar una partida
  if (village.upgrading != null) { village.upgradeNeed = upgradeMissing(w.get(village.upgrading, 'Structure')); return; }
  village.upgradeNeed = null;
  if (grid.planList.some(i => grid.plan[i] === BUILD.HUT && grid.planOwner[i] === (village.id ?? 0))) return;               // primero, lugar para todos
  const store = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  let food = 0, adults = 0;
  for (const k of ['berries', 'wheat', 'milk', 'meat']) food += store?.items[k] ?? 0;
  for (const e of w.query('Home')) if (isAdult(w, e)) adults++;
  if (food < adults * 6 || (grid.nextUpgradeAt ?? 0) > tick) return;
  let best = null, score = -1;
  for (const h of village.huts) {
    const st = w.get(h, 'Structure'), lv = st.level ?? 1;
    if (lv >= 3 || st.owners.length <= st.beds || (lv === 2 && adults < 8)) continue;
    const s = (3 - lv) * 10 + st.owners.length;
    if (s > score) { score = s; best = h; }
  }
  if (best == null) return;
  const st = w.get(best, 'Structure');
  st.upgrade = { to: (st.level ?? 1) + 1, have: {}, work: 0 };
  grid.nextUpgradeAt = tick + 2 * TICKS_PER_DAY;
  village.upgrading = best; village.upgradeNeed = upgradeMissing(st);
}

export function housingSystem(w, grid, village, tick) {
  if (!village) return;
  if (grid.newHuts?.some(k => grid.planOwner[k] === (village.id ?? 0))) {                                    // chozas terminadas: pasan a ser edificios de la aldea
    const mine = grid.newHuts.filter(k => grid.planOwner[k] === (village.id ?? 0));   // cada aldea toma solo sus obras
    grid.newHuts = grid.newHuts.filter(k => !mine.includes(k));
    for (const k of mine) {
      const kind = grid.built[k];
      if (!bigKind(kind)) continue;
      grid.built[k] = 0; grid.buildVersion++;
      const x = k % grid.w, y = (k / grid.w) | 0;
      if (kind === BUILD.HUT) makeHut(w, grid, village, x, y);
      else if (kind === BUILD.BARRACKS) makeBarracks(w, grid, village, x, y);
      else if (kind === BUILD.DOCK) makeDock(w, grid, village, x, y);
      else if (kind === BUILD.APIARY) makeApiary(w, grid, village, x, y);
      else if (kind === BUILD.PLAZA) makePlaza(w, grid, village, x, y);
      else if (kind === BUILD.TAVERN) makeTavern(w, grid, village, x, y);
      else makeWorkshop(w, grid, village, x, y, kind);
    }
    rehome(w, village);
  }
  if (tick % 300) return;
  planUpgrade(w, grid, village, tick);
  rehome(w, village);
  let people = 0, beds = 0;
  for (const e of w.query('Home')) people++;                         // todos, niños incluidos: cada uno tendrá su cama
  for (const h of village.huts) beds += w.get(h, 'Structure').beds;
  const pending = grid.planList.filter(i => grid.plan[i] === BUILD.HUT && grid.planOwner[i] === (village.id ?? 0)).length;
  const camped = w.get(village.storage, 'Structure')?.kind !== 'stash';    // modo Dios: primero el campamento, después las chozas
  if (camped && village.auto !== false && people + 2 > beds + pending * BEDS_PER_HUT && pending < 1 + Math.floor(people / 12)) {   // un pueblo grande levanta varias a la vez; desde cero las traza el jugador
    const site = hutSite(grid, village.center);
    if (site) placePlan(grid, site[0], site[1], BUILD.HUT, village.id ?? 0);
  }
}
