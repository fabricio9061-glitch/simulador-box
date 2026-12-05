import { TICKS_PER_DAY } from '../core/time.js';
import { cutTree, uprootStump, ROT_TICKS } from './trees.js';
import { seasonIndex } from './seasons.js';
import { FARM } from './farm.js';
import { BUILD, placePlan } from './build.js';

// Incendios: en verano, un día despejado, puede caer un rayo sobre un árbol (o saltar una chispa del fogón a una choza). El fuego dura un rato en cada árbol,
// salta a los árboles vecinos y, al apagarse, deja un tocón y el suelo quemado. La lluvia y la nieve lo apagan
// y los aldeanos de la aldea más cercana van a apagarlo si está a menos de 22 casillas de su centro.
export const FIRE_LIFE = 320;                 // ticks que arde un árbol
const STEP = 10, SPREAD = 0.04;
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const NEAR = [];
for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && Math.abs(dx) + Math.abs(dy) <= 3) NEAR.push([dx, dy]);

// Qué arde y cuánto dura: árboles, arbustos de bayas, tocones frescos, cultivos con plantas, cercas y empalizadas de
// madera, y edificios de madera. Las casas de piedra, el ayuntamiento, la herrería y el muro de piedra no se queman.
export const FUEL = { tree: FIRE_LIFE, bush: 150, stump: 140, crop: 90, wood: 240, house: 640 };
const CATCH = { tree: 1, bush: 1.2, stump: 0.7, crop: 1.6, wood: 0.8, house: 0.4 };    // qué tan fácil se prende
// Arbusto quemado: queda en ramitas negras (sin bayas) mientras el suelo sigue muy quemado; rebrota en una semana.
export const BUSH_CHAR = 30, BUSH_SPROUT = 40;
export const charredBush = (grid, i) => (grid.burnt?.[i] ?? 0) > BUSH_CHAR;
const WOODEN = new Set([BUILD.FENCE, BUILD.GATE, BUILD.PALISADE]);
const FIREPROOF = new Set(['storage', 'smithy', 'memorial', 'stash', 'pile', 'camp', 'well']);
const REBUILD = { hut: BUILD.HUT, mill: BUILD.MILL, healer: BUILD.HEALER, granary: BUILD.GRANARY, barracks: BUILD.BARRACKS };
const ART = { hut: 'la choza', mill: 'el molino', healer: 'la casa de sanación', granary: 'el granero', barracks: 'el cuartel', dock: 'el muelle' };

// Casilla → edificio (solo se arma mientras hay fuego).
function structures(w, grid) {
  const m = new Map();
  if (!w) return m;
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position');
    const fireproof = FIREPROOF.has(st.kind) || st.hall || (st.kind === 'hut' && (st.level ?? 1) >= 3);
    m.set(Math.floor(p.y) * grid.w + Math.floor(p.x), { e, st, fireproof });
  }
  return m;
}
export function fuelAt(grid, i, tick, structAt) {
  if (grid.tree[i]) return 'tree';
  if (grid.bush?.[i] && !charredBush(grid, i)) return 'bush';
  const s = structAt?.get(i);
  if (s) return s.fireproof ? null : 'house';
  if (WOODEN.has(grid.built[i])) return 'wood';
  if (grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) return 'crop';
  if (grid.treeCutUntil[i] - tick > ROT_TICKS && !grid.cleared?.[i]) return 'stump';
  return null;
}

export function ignite(grid, i, tick, kind = 'tree') {
  if (!grid.fire || grid.fire[i] || (kind === 'tree' && !grid.tree[i])) return false;
  grid.fire[i] = FUEL[kind]; (grid.fireList ??= []).push(i); grid.fireSince ??= tick;
  return true;
}

// Rayo: una vez por día, a la siesta, en verano y sin lluvia, con un 30% de probabilidad.
function lightning(grid, rng, tick) {
  if (tick % TICKS_PER_DAY !== Math.floor(TICKS_PER_DAY * 0.6) || seasonIndex(tick) !== 1 || grid.weather !== 'clear' || rng() > 0.3) return null;
  for (let k = 0; k < 60; k++) {
    const i = Math.floor(rng() * grid.tree.length);
    if (!grid.tree[i]) continue;
    let trees = 0;                                           // que caiga en un bosque, no en un árbol suelto
    for (const [dx, dy] of N4) if (grid.tree[i + dy * grid.w + dx]) trees++;
    if (trees >= 2 && ignite(grid, i, tick)) return i;
  }
  return null;
}
// Chispa del fogón: en verano seco, a veces se prende una casa de madera (más fácil cuantas más casas haya).
function hearth(w, grid, rng, tick) {
  if (!w || tick % TICKS_PER_DAY !== Math.floor(TICKS_PER_DAY * 0.75) || seasonIndex(tick) !== 1 || grid.weather !== 'clear') return null;
  const huts = [...structures(w, grid)].filter(([, s]) => s.st.kind === 'hut' && !s.fireproof);
  if (huts.length < 4 || rng() > 0.025 * Math.min(6, huts.length / 2)) return null;
  const [i, s] = huts[Math.floor(rng() * huts.length)];
  return ignite(grid, i, tick, 'house') ? s.st : null;
}

// Lo que se quema del todo: el árbol queda tocón, el tocón desaparece, el cultivo se pierde, la cerca cae,
// y la casa se derrumba (sus dueños quedan sin techo y la aldea la vuelve a trazar para levantarla de nuevo).
function consume(w, grid, i, tick, s, news) {
  const x = i % grid.w, y = (i / grid.w) | 0, owner = Math.max(0, grid.terr?.[i] ?? 0);
  if (grid.flower) for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {    // las flores de alrededor se queman con el pasto
    if (!grid.inside(x + dx, y + dy)) continue;
    const j = (y + dy) * grid.w + x + dx;
    if (grid.flower[j]) { grid.flower[j] = 0; grid.nectar[j] = 0; }
  }
  if (grid.tree[i]) { cutTree(grid, i, tick, 12); grid.burnt[i] = 60; if (grid.bush?.[i]) grid.berries[i] = 0; return; }   // tocón y suelo negro (unos 15 días)
  if (grid.bush?.[i]) { grid.berries[i] = 0; grid.burnt[i] = 60; return; }            // el arbusto se quema hasta las ramas
  grid.burnt[i] = 50;
  if (s && !s.fireproof && w.has(s.e, 'Structure')) {
    const kind = s.st.kind, who = s.st.owners?.length;
    w.destroy(s.e); grid.blocked[i] = 0; grid.buildVersion++; news.destroyed = true;
    news.push(`El fuego destruyó ${ART[kind] ?? 'un edificio'}${who ? ` (${who === 1 ? 'su familia quedó' : `${who} personas quedaron`} sin techo)` : ''}`);
    if (REBUILD[kind] != null) placePlan(grid, x, y, REBUILD[kind], owner);   // la aldea la vuelve a levantar
    return;
  }
  if (WOODEN.has(grid.built[i])) { const k = grid.built[i]; grid.built[i] = BUILD.NONE; grid.buildVersion++; placePlan(grid, x, y, k, owner); return; }
  if (grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) { grid.farm[i] = FARM.ZONED; grid.growth[i] = 0; news.lost = (news.lost ?? 0) + 1; return; }
  if (grid.treeCutUntil[i]) uprootStump(grid, i);                    // el tocón se hace ceniza
}

// Quemaduras: quien pisa una casilla en llamas se quema mucho; al lado, un poco (quien apaga, menos).
function burnBeings(w, grid, burning) {
  const hurt = [];
  for (const e of w.query('Health', 'Position')) {
    const p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y), i = y * grid.w + x;
    let dmg = burning.has(i) ? 7 : 0;
    if (!dmg) for (const [dx, dy] of N4) if (burning.has(i + dy * grid.w + dx)) { dmg = 1.2; break; }
    if (!dmg) continue;
    if (w.get(e, 'Brain')?.job?.type === 'Extinguish') dmg *= 0.4;
    const h = w.get(e, 'Health'); h.hp -= dmg; if (h.hp <= 0) h.cause = 'fuego';
    hurt.push(e);
  }
  return hurt;
}

export function fireSystem(grid, rng, tick, w = null) {
  if (!grid.fire) { grid.fire = new Uint16Array(grid.w * grid.h); grid.burnt ??= new Uint8Array(grid.w * grid.h); grid.fireList = []; }
  const struck = lightning(grid, rng, tick), home = hearth(w, grid, rng, tick);
  const out = struck != null ? { struck } : home ? { hearth: home } : null;
  if (tick % STEP) return out;
  const wet = grid.weather === 'rain' || grid.weather === 'snow', list = grid.fireList, next = [], news = [];
  const dry = seasonIndex(tick) === 1 ? 1.5 : 1;
  const sAt = list.length ? structures(w, grid) : null;
  for (const i of list) {
    if (!grid.fire[i]) continue;
    grid.fire[i] = Math.max(0, grid.fire[i] - STEP * (wet ? 4 : 1));
    if (!grid.fire[i]) { consume(w, grid, i, tick, sAt?.get(i), news); continue; }
    next.push(i);
    if (wet) continue;
    for (const [dx, dy] of NEAR) {                                   // salta a lo que arde al lado (y a veces a dos casillas)
      const x = i % grid.w + dx, y = ((i / grid.w) | 0) + dy, j = y * grid.w + x;
      if (!grid.inside(x, y) || grid.fire[j]) continue;
      const f = fuelAt(grid, j, tick, sAt);
      if (f && rng() < SPREAD * CATCH[f] * dry / (Math.abs(dx) + Math.abs(dy))) { grid.fire[j] = FUEL[f]; next.push(j); }
    }
  }
  grid.fireList = next;
  const res = out ?? {};
  if (w && next.length) res.hurt = burnBeings(w, grid, new Set(next));
  if (news.length) res.news = news;
  if (news.lost) res.lost = news.lost;
  if (news.destroyed) res.destroyed = true;
  if (!next.length && grid.fireSince != null) { res.out = true; res.since = grid.fireSince; grid.fireSince = null; }
  if (tick % 600 === 0) for (let i = 0; i < grid.burnt.length; i++) if (grid.burnt[i]) grid.burnt[i]--;   // el suelo quemado se va aclarando
  return Object.keys(res).length ? res : null;
}

// ¿Hay fuego a menos de r casillas? Devuelve la casilla en llamas más cercana o -1.
export function fireNear(grid, x, y, r = 3) {
  let best = -1, bd = r;
  for (const i of grid.fireList ?? []) {
    const d = Math.hypot(i % grid.w + 0.5 - x, ((i / grid.w) | 0) + 0.5 - y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// Fuego más cercano a (x, y) dentro de r casillas (para los aldeanos que van a apagarlo).
export function nearestFire(grid, x, y, r = 22) {
  let best = -1, bd = r;
  for (const i of grid.fireList ?? []) {
    const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
