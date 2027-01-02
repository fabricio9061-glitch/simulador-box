import { GOOD_NAMES } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { cutTree, uprootStump, ROT_TICKS, treeAt, isCactus } from './trees.js';
import { FARM } from './farm.js';
import { BUILD, placePlan } from './build.js';
import { singe } from './sear.js';
import { burnCritters } from './fire-life.js';
import { B } from './biomes.js';
import { DAMP } from './jungle.js';
import { DAMP as SNOW_DAMP, frostTile } from './frost.js';
import { lowPlant, plantBurn, herbFuel } from './cactus-fire.js?v=953';
import { anOf, isRace, raceBurns, raceStore } from './race-remains.js';
import { RUBBLE, leaveRuin, stub } from './ruins.js?v=953';

// Incendios: durante una tormenta eléctrica y con el bosque seco, puede caer un rayo sobre un árbol (o saltar una chispa del fogón a una choza). El fuego dura un rato en cada árbol,
// salta a los árboles vecinos y, al apagarse, deja un tocón y el suelo quemado. La lluvia y la nieve lo apagan
// y los aldeanos de la aldea más cercana van a apagarlo si está a menos de 22 casillas de su centro.
export const FIRE_LIFE = 320;                 // ticks que arde un árbol
const STEP = 10, SPREAD = 0.04;
const WALL = 0.1;                             // de una casa a la de al lado: la pared y el pasillo lo frenan. Con las casas pegadas, sin esto siempre ardía la hilera entera; así pasa más o menos una de cada cinco
const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const NEAR = [];
for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && Math.abs(dx) + Math.abs(dy) <= 3) NEAR.push([dx, dy]);

// Qué arde y cuánto dura: árboles, arbustos de bayas, tocones frescos, cultivos con plantas, cercas y empalizadas de
// madera, y edificios de madera. Las casas de piedra, el castillo, la herrería y el muro de piedra no se queman.
export const FUEL = { tree: FIRE_LIFE, bush: 150, stump: 140, crop: 90, wood: 240, house: 640, stone: 420, grass: 60, cactus: 300, pads: 170, cotton: 130, aloe: 145, herb: 75 };
const CATCH = { tree: 1, bush: 1.2, stump: 0.7, crop: 1.6, wood: 0.8, house: 0.55, stone: 0.18, grass: 0.08, cactus: 0.8, pads: 0.8, cotton: 0.6, aloe: 0.3, herb: 0.1 };    // qué tan fácil se prende
// Arbusto quemado: queda en ramitas negras (sin bayas) mientras el suelo sigue muy quemado; rebrota en una semana.
export const BUSH_CHAR = 30, BUSH_SPROUT = 40;
export const charredBush = (grid, i) => (grid.burnt?.[i] ?? 0) > BUSH_CHAR;
const WOODEN = new Set([BUILD.FENCE, BUILD.GATE, BUILD.PALISADE, BUILD.TROUGH, BUILD.MANGER]);
// No arden: el pozo, las tumbas, los montones y el castillo. La herrería y las casas de piedra arden poco (el techo y las vigas).
// El almacén y el campamento se queman pero no se pierden: arde parte de lo guardado.
const FIREPROOF = new Set(['shrine', 'memorial', 'stash', 'pile', 'well', 'plaza']);
const STONE = new Set(['smithy', 'press']), STORE = new Set(['storage', 'camp']);
const CHARS = new Set(['hut', 'mill', 'healer', 'granary', 'barracks', 'apiary', 'tavern', 'press', 'smithy', 'lookout', 'rack', 'market', 'storage', 'camp']);   // los que se ven tiznados mientras arden, y hasta que alguien los arregla
const SMALL = new Set(['leanto', 'dock', 'pile', 'stash', 'shrine', 'memorial', 'well', 'plaza']);
const REBUILD = { hut: BUILD.HUT, mill: BUILD.MILL, healer: BUILD.HEALER, granary: BUILD.GRANARY, barracks: BUILD.BARRACKS, apiary: BUILD.APIARY, tavern: BUILD.TAVERN, press: BUILD.PRESS, lookout: BUILD.LOOKOUT, rack: BUILD.RACK, market: BUILD.MARKET };
const ART = { hut: 'la choza', leanto: 'un refugio de ramas', mill: 'el molino', healer: 'la casa de sanación', granary: 'el granero', barracks: 'el cuartel', dock: 'el muelle', apiary: 'el colmenar', tavern: 'la taberna', press: 'la prensa de aceite', lookout: 'la torre de vigía', rack: 'el secadero', market: 'el puesto de mercado' };

// Casilla → edificio (solo se arma mientras hay fuego). Los edificios grandes ocupan en el dibujo unas 3 casillas de ancho
// y 3 de alto sobre su casilla: el fuego que llega a cualquiera de ellas los prende.
export function structures(w, grid) {
  const m = new Map();
  if (!w) return m;
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'); if (st.cave != null) continue;   // una cueva habitada: es roca
    const p = w.get(e, 'Position'), ax = Math.floor(p.x), ay = Math.floor(p.y);
    const fireproof = isRace(st) ? !raceBurns(st) || (st.kind === 'hut' && !!(st.horde > 1 || st.grove > 1)) : FIREPROOF.has(st.kind) || st.igloo || st.kind === 'igloo' || !!st.hall || (st.kind === 'ruin' && (st.how !== 'old' || st.wear > RUBBLE || (st.look && !raceBurns(st.look)) || FIREPROOF.has(st.was) || st.was === 'hall')), stone = st.folk === 'dwarf' || st.look?.folk === 'dwarf' || STONE.has(st.was ?? st.kind) || (['hut', 'camp'].includes(st.was ?? st.kind) && (st.level ?? 1) >= 3);
    const s = { e, st, fireproof, stone, store: STORE.has(st.kind) || raceStore(st), ax, ay };
    const r = SMALL.has(st.kind) && !isRace(st) ? 0 : 1;
    for (let dy = -2 * r; dy <= 0; dy++) for (let dx = -r; dx <= r; dx++) if (grid.inside(ax + dx, ay + dy)) { const j = (ay + dy) * grid.w + ax + dx; if (!m.has(j) || (!dx && !dy)) m.set(j, s); }
  }
  return m;
}
// Pasto alto y seco: arde rápido y lleva el fuego de un lado a otro (no en la tierra nevada ni con el pasto corto o verde de lluvia).
const dryGrass = (grid, i, tick) => grid.map.bio[i] !== B.frost && grid.weather !== 'rain' && (grid.grassMax?.(i) ?? 0) > 0 && grid.grass[i] > grid.grassMax(i) * 0.6 && !grid.burnt?.[i];
export function fuelAt(grid, i, tick, structAt) {
  if (grid.tree[i]) return isCactus(grid, i) ? 'cactus' : 'tree';
  if (grid.bush?.[i] && !charredBush(grid, i)) return 'bush';
  const s = structAt?.get(i);
  if (s && !s.fireproof && !(s.store && tick - (s.st.scorched ?? -1e9) < TICKS_PER_DAY)) return s.stone ? 'stone' : 'house';
  if (WOODEN.has(grid.built[i])) return 'wood';
  if (grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) return 'crop';
  if (lowPlant(grid, i)) { const h = plantBurn(grid, i) ? null : herbFuel(grid, i); return h === 'herb' && frostTile(grid, i) ? null : h; }   // cactus y matas (cactus-fire.js); la menta y la manzanilla, en la nieve, están bajo tierra
  if (grid.treeCutUntil[i] - tick > ROT_TICKS && !grid.cleared?.[i] && !grid.burnt?.[i]) return 'stump';   // un tocón ya quemado no vuelve a arder
  if (dryGrass(grid, i, tick)) return 'grass';
  return null;
}
function setFire(grid, i, kind, top = false) { if (top) (grid.fireTop ??= new Set()).add(i); else grid.fireTop?.delete(i); grid.fire[i] = FUEL[kind]; (grid.fireMax ??= new Uint16Array(grid.w * grid.h))[i] = FUEL[kind]; }

// top: le pegó un rayo, así que empieza por arriba; todo lo demás prende por el pie (burn-up.js).
export function ignite(grid, i, tick, kind = 'tree', top = false) {
  if (!grid.fire || grid.fire[i] || (kind === 'tree' && !grid.tree[i])) return false;
  if (kind === 'tree' && isCactus(grid, i)) kind = 'cactus';
  setFire(grid, i, kind, top); (grid.fireList ??= []).push(i); grid.fireSince ??= tick;
  return true;
}

// Rayos: solo durante una tormenta eléctrica (se ve venir: cielo oscuro y relámpagos). Caen sobre todo en los árboles;
// el rayo solo prende fuego si el bosque está seco, después de varios días sin lluvia. Con el bosque húmedo, nada.
function lightning(grid, rng, tick) {
  const st = grid.storm;
  if (!st || tick < st.from || tick >= st.until || tick % 40 || rng() > 0.3) return null;
  for (let k = 0; k < 60; k++) {
    const i = Math.floor(rng() * grid.tree.length);
    if (!grid.tree[i]) continue;
    grid.bolt = { i, t: null };                              // se dibuja el rayo
    const dry = grid.dryDays ?? 0;
    if (dry < 4 || rng() > Math.min(0.5, (dry - 3) * 0.12)) return null;   // el bosque húmedo no se prende
    let trees = 0;                                           // que prenda en un bosque, no en un árbol suelto
    for (const [dx, dy] of N4) if (grid.tree[i + dy * grid.w + dx]) trees++;
    if (trees >= 2 && ignite(grid, i, tick, 'tree', true)) return i;
    return null;
  }
  return null;
}
// Chispa del fogón: los días de calor, a veces se prende una casa de madera (más fácil cuantas más casas haya).
function hearth(w, grid, rng, tick) {
  if (!w || tick % TICKS_PER_DAY !== Math.floor(TICKS_PER_DAY * 0.75) || !grid.hot || grid.weather !== 'clear') return null;
  const huts = [...structures(w, grid)].filter(([i, s]) => s.st.kind === 'hut' && !s.fireproof && !isRace(s.st) && i === s.ay * grid.w + s.ax);   // una por casa: contando las casillas de cada una (son nueve), un pueblo de una sola casa ya pasaba por uno de nueve (v885)
  const many = {}; for (const [, s] of huts) many[s.st.village ?? 0] = (many[s.st.village ?? 0] ?? 0) + 1;
  const packed = huts.filter(([, s]) => many[s.st.village ?? 0] >= 6);            // en un pueblo recién armado cada uno cuida su fuego: antes una chispa al tercer día se llevaba todas las casas
  if (!packed.length || rng() > 0.025 * Math.min(6, packed.length / 2)) return null;
  const [i, s] = packed[Math.floor(rng() * packed.length)];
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
  if (grid.tree[i] && grid.lava?.[i] > 0.02) { grid.tree[i] = 0; grid.treeVersion++; grid.cleared[i] = 1; grid.planted[i] = 0; grid.burnt[i] = 60; return; }   // ardió metido en la lava: no queda nada
  if (grid.tree[i]) { const conifer = treeAt(grid, i)?.[0] === 'pine'; cutTree(grid, i, tick, 14); (grid.snag ??= new Uint8Array(grid.w * grid.h))[i] = conifer ? 1 : 2; grid.burnt[i] = 60; if (grid.bush?.[i]) grid.berries[i] = 0; return; }   // tocón y suelo negro (unos 15 días)
  if (grid.bush?.[i] && grid.lava?.[i] > 0.02) { grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); grid.cleared[i] = 1; return; }
  if (grid.bush?.[i]) { grid.berries[i] = 0; grid.burnt[i] = 60; return; }            // el arbusto se quema hasta las ramas
  grid.burnt[i] = 50;
  if (grid.grass) grid.grass[i] = 0;
  if (s && !s.fireproof && w.has(s.e, 'Structure')) {
    if (s.store) {                                                     // el almacén queda en pie, pero arde parte de lo guardado (una vez por incendio)
      if (tick - (s.st.scorched ?? -1e9) < TICKS_PER_DAY) return;
      s.st.scorched = tick;
      const inv = w.get(s.e, 'Inventory');
      for (const k of ['wood', 'wheat', 'berries', 'seeds', 'bread', 'hide', 'wool', 'meat', ...Object.keys(GOOD_NAMES)]) { const n = inv?.items?.[k] ?? 0; if (n >= 2) inv.items[k] -= Math.ceil(n * 0.5); }
      news.push(`El fuego alcanzó ${raceStore(s.st) ? 'lo que tenían guardado' : s.st.kind === 'camp' ? 'el campamento' : 'el almacén'} y quemó la mitad de lo guardado`);
      return;
    }
    const kind = s.st.kind, who = s.st.owners?.length;
    for (const o of s.st.owners ?? []) if (w.get(o, 'Brain')?.inside) w.get(o, 'Brain').inside = false;   // los de adentro salen corriendo
    if (kind === 'tavern') for (const o of w.query('Person', 'Brain')) { const b = w.get(o, 'Brain'); if (b.inTavern && b.job?.tav === s.e) { b.inside = false; b.inTavern = false; } }
    leaveRuin(w, grid, s.e, 'fire', tick); w.destroy(s.e); grid.blocked[s.ay * grid.w + s.ax] = 0; grid.buildVersion++; news.destroyed = true;
    news.push(`El fuego destruyó ${isRace(s.st) || s.st.look ? anOf(s.st) : ART[kind] ?? (kind === 'smithy' ? 'la herrería' : kind === 'ruin' ? 'lo que quedaba de un edificio abandonado' : 'un edificio')}${who ? ` (${who === 1 ? 'su familia quedó' : `${who} personas quedaron`} sin techo)` : ''}`);
    const again = isRace(s.st) || s.st.shop ? null : kind === 'hut' ? BUILD.HUT : REBUILD[kind] ?? (kind === 'smithy' ? BUILD.SMITHY : null);
    if (again != null && kind !== 'ruin') placePlan(grid, s.ax, s.ay, again, s.st.village ?? owner);   // la aldea la vuelve a levantar
    return;
  }
  if (WOODEN.has(grid.built[i])) { const k = grid.built[i]; grid.built[i] = BUILD.NONE; grid.buildVersion++; stub(grid, i, k, 'fire', tick); if (!(grid.terr && grid.terr[i] < 0)) placePlan(grid, x, y, k, owner); return; }
  if (grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) { grid.farm[i] = FARM.ZONED; grid.growth[i] = 0; news.lost = (news.lost ?? 0) + 1; return; }
  if (lowPlant(grid, i)) { grid.burnt[i] = 60; grid.fruit[i] = 0; return; }   // queda negro en su lugar
  if (grid.treeCutUntil[i]) uprootStump(grid, i);                    // el tocón se hace ceniza
}

// Quemaduras: quien pisa una casilla en llamas se quema mucho y le queda la ropa o el pelo prendido un rato (hasta que
// se moja en el agua); al lado, un poco. Quien está apagando se cuida y se quema menos. Las crías, más.
function burnBeings(w, grid, burning, tick) {
  const hurt = [];
  for (const e of w.query('Health', 'Position')) {
    if (w.get(e, 'Brain')?.inDen || w.get(e, 'Mover')?.aloft) continue;   // en el aire; o bajo tierra (madriguera terminada) o en la cueva: el fuego pasa por arriba
    const p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y), i = y * grid.w + x, h = w.get(e, 'Health');
    let dmg = burning.has(i) ? 7 : 0;
    if (!dmg) for (const [dx, dy] of N4) if (burning.has(i + dy * grid.w + dx)) { dmg = 1.2; break; }
    const on = w.get(e, 'OnFire');
    if (on) {
      if (on.until <= tick || !grid.passable(x, y)) { w.remove(e, 'OnFire'); h.aflame = 0; }   // se apagó o se metió al agua
      else dmg += 1.5;
    }
    if (!dmg) continue;
    if (w.get(e, 'Brain')?.job?.type === 'Extinguish') dmg *= 0.4;
    dmg *= h.max / 100;                                                // proporcional al tamaño: un conejo dura lo mismo que un oso
    h.hp -= dmg; if (h.hp <= 0) h.cause = 'fuego';
    if (burning.has(i) && !on) w.add(e, 'OnFire', { until: tick + 60 });
    if (dmg > 0 && w.has(e, 'OnFire')) singe(h, tick, burning.has(i) ? 0.25 : 0.05);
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
  const dry = grid.hot ? 1.5 : 1;
  const sAt = list.length ? structures(w, grid) : null, sooty = new Set();
  for (const i of list) {
    if (!grid.fire[i]) continue;
    grid.fire[i] = Math.max(0, grid.fire[i] - STEP * (wet ? 4 : 1));
    const s = sAt?.get(i);
    if (s && !s.fireproof && (CHARS.has(s.st.kind) || isRace(s.st)) && grid.fireMax?.[i] >= FUEL.stone) {   // se va tiznando según cuánto lleva ardiendo; si lo apagan, a baldazos o la lluvia, queda chamuscada y en pie
      if (!(s.st.char > 0.06)) s.st.fromTop = grid.fireTop?.has(i) ? 1 : 0;
      if (!sooty.has(s.e)) { sooty.add(s.e); s.st.char = Math.min(1, (s.st.char ?? 0) + STEP / FUEL[s.stone ? 'stone' : 'house']); }
      if (!grid.fire[i] && s.st.char < 0.95) { grid.burnt[i] = 25; continue; }
    }
    if (!grid.fire[i]) { consume(w, grid, i, tick, s, news); continue; }
    next.push(i);
    if (wet) continue;
    for (const [dx, dy] of NEAR) {                                   // salta a lo que arde al lado (y a veces a dos casillas)
      const x = i % grid.w + dx, y = ((i / grid.w) | 0) + dy, j = y * grid.w + x;
      if (!grid.inside(x, y) || grid.fire[j]) continue;
      const f = fuelAt(grid, j, tick, sAt), wall = s && (f === 'house' || f === 'stone') && sAt?.get(j) !== s, weak = wall ? WALL : f === 'grass' && grid.fireMax?.[i] === FUEL.grass ? 0.5 : 1;   // de pasto a pasto cuesta más: el fuego del pasto hace de puente, no arrasa la isla
      if (f && rng() < SPREAD * CATCH[f] * dry * weak * (grid.map.bio[j] === B.jungle ? DAMP : grid.map.bio[j] === B.frost ? SNOW_DAMP : 1) / (Math.abs(dx) + Math.abs(dy))) { setFire(grid, j, f); next.push(j); }
    }
  }
  grid.fireList = next;
  const res = out ?? {};
  if (w && (next.length || w.stores.get('OnFire')?.size)) res.hurt = burnBeings(w, grid, new Set(next), tick);
  if (next.length) { const n = burnCritters(grid, new Set(next), tick); if (n) res.burned = (res.burned ?? 0) + n; }   // patos, ranas, monos, insectos...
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
