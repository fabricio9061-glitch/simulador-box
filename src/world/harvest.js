// Lo que cuelga de verdad de cada frutal y de cada planta útil. Cada una guarda cuánto tiene (grid.fruit): madura de a poco,
// se cae de a poco al pie (grid.fallen) y la gastan los aldeanos, los monos y los animales que pasan. Nada sale de la nada: para
// plantar un manzano hace falta una manzana, y para sembrar girasoles, semillas de girasol.
// · Los datos de cada especie están en data/harvest.js. Qué árbol crece en cada lugar lo decide world/trees.js.
// · grid.herb: matas silvestres (algodón, manzanilla, menta, aloe). Se cosechan sin arrancarlas y vuelven a crecer de la raíz.
// · grid.crop: qué hay sembrado en cada casilla de campo (su número en CROPS, data/harvest.js: 0 trigo, 1 girasol, 2 algodón, 3 en adelante las verduras).
import { PLANTS, PLANT_OF, HERB_K, FROM_ITEM, CROPS, REMEDIES, GOOD_FOOD_LIST } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { valueNoise } from './noise.js';
import { countOf } from '../entities/inventory.js';
import { hidesHome, treeAt, plantable, SAPLING_TICKS } from './trees.js';
import { canHerb, herbFree } from './no-overlap.js';
import { FLOWERS } from './insects.js';
import { dangerAt } from './danger.js';
import { plantBurn, charStep } from './cactus-fire.js?v=949';
import { wildCactus, settleDesert } from './desert.js';
import { FARM, fieldOwner } from './farm.js';
import { awaited } from './torn.js';

const STEP = 50;
export const FALLEN_MAX = 6;

// ---- qué planta hay en cada casilla ----
// grid.plantK (número en PLANTS) y grid.plantList se rearman cuando cambia algún árbol, y cada tanto por las flores.
function index(grid) {
  const n = grid.w * grid.h, K = grid.plantK ??= new Uint8Array(n), SUN = FLOWERS.findIndex(f => f?.id === 'sunflower'), list = grid.plantList = [];
  for (let i = 0; i < n; i++) {
    let k = 0;
    if (grid.tree[i]) k = PLANT_OF[treeAt(grid, i)?.[0]] ?? 0;
    else if (grid.herb[i]) k = HERB_K[grid.herb[i]];
    else if (grid.flower?.[i] === SUN) k = PLANT_OF.sunflower;
    if (K[i] !== k) { if (K[i] || !k) grid.fruit[i] = 0; K[i] = k; }          // talaron, se quemó o cambió: lo que tenía se perdió
    if (k) list.push(i);
  }
  grid.plantV = grid.treeVersion; grid.plantAt = grid.tickNow ?? 0;
}
export const plantOf = (grid, i) => PLANTS[grid.plantK?.[i] ?? 0];
export const fruitLevel = (grid, i) => { const p = plantOf(grid, i), n = grid.fruit?.[i] ?? 0; return !p || n < 1 ? 0 : n < p.max * 0.4 ? 1 : n < p.max * 0.75 ? 2 : 3; };   // para el dibujo
// Un número que cambia cuando cambia lo que se ve colgado (la capa de lejos se vuelve a pintar).
export function fruitSum(grid) { let s = 0; for (const i of grid.plantList ?? []) if (grid.tree[i]) s = (Math.imul(s, 31) + fruitLevel(grid, i)) | 0; return s; }

const soil = (grid, i) => plantable(grid, i % grid.w, (i / grid.w) | 0) && herbFree(grid, i);   // al sembrar el mundo; después noOverlap separa las que se pisan (no-overlap.js)

// Al crear el mundo o al abrir una partida de antes: manchones de matas silvestres, y cada planta con lo que tendría hoy.
// Los hongos viven de la madera y las hojas caídas: salen al pie de los árboles, en grupitos, y donde un hongo ya tomó la madera a otro le cuesta entrar.
const SHROOM = PLANTS[PLANT_OF.shroom].herb, WOOD = 2, CROWD = 3;
function nearHerb(grid, i, r, test) { const x = i % grid.w, y = (i / grid.w) | 0; let n = 0; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if ((u || v) && grid.inside(x + u, y + v) && test(i + u + v * grid.w)) n++; return n; }
const woody = (grid, i) => nearHerb(grid, i, WOOD, j => grid.tree[j]) > 0;
const shroomsBy = (grid, i) => nearHerb(grid, i, CROWD, j => grid.herb[j] === SHROOM);
// Las copas se dibujan hacia arriba y tapan lo que tienen detrás: en los claros se siembran más, para que se vean.
const inSight = (grid, i) => { for (let v = 1; v <= 3; v++) for (let u = -1; u <= 1; u++) if (grid.tree[i + u + v * grid.w]) return false; return true; };
function sowShrooms(grid, s) {
  const land = PLANTS[HERB_K[SHROOM]].land, { map } = grid;
  for (let i = 0; i < grid.w * grid.h; i++) {
    if (grid.herb[i] || !land.includes(map.bio[i])) continue;
    const x = i % grid.w, y = (i / grid.w) | 0, claro = inSight(grid, i); if (hash(x, y, s + 961) > (claro ? 0.7 : 0.22) || valueNoise(x / 5, y / 5, s + 960) < (claro ? 0.45 : 0.72) || !soil(grid, i) || !woody(grid, i) || shroomsBy(grid, i) > 2) continue;
    grid.herb[i] = SHROOM; if (grid.flower?.[i]) { grid.flower[i] = 0; grid.flowerCount--; }
  }
}
export function initHarvest(grid, nueva = false) {                               // `nueva`: una isla recién hecha; en una partida vieja no aparecen hongos de golpe
  const n = grid.w * grid.h, { map } = grid, s = map.seed ?? 0;
  grid.crop ??= new Uint8Array(n); grid.fallen ??= new Float32Array(n);
  const fresh = !grid.herb;
  if (fresh) {
    grid.herb = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      const x = i % grid.w, y = (i / grid.w) | 0; if (hash(x, y, s + 951) > 0.4 || valueNoise(x / 4, y / 4, s + 950) < 0.74 || !soil(grid, i)) continue;
      const wild = HERB_K.map((k, h) => (h && PLANTS[k].wild.includes(map.bio[i]) ? h : 0)).filter(Boolean);
      if (!wild.length) continue;
      grid.herb[i] = wild[Math.floor(valueNoise(x / 7, y / 7, s + 952) * wild.length * 0.999)];
      if (grid.flower?.[i]) { grid.flower[i] = 0; grid.flowerCount--; }
    }
  }
  if (fresh && nueva) sowShrooms(grid, s);
  growCacti(grid, fresh);
  if (!grid.fruit) {
    grid.fruit = new Float32Array(n); index(grid);
    for (const i of grid.plantList) { const p = plantOf(grid, i); grid.fruit[i] = Math.min(p.max, Math.max(p.start, p.grow * 3) * (0.6 + hash(i % grid.w, (i / grid.w) | 0, s + 953) * 0.8)); }
  } else index(grid);
}

// Nopales y biznagas del desierto. Se llama también al pintar terreno: aparecen y desaparecen con él. Donde quien juega sacó uno (cleared en 2) no vuelve.
export function growCacti(grid, fresh = false) {
  settleDesert(grid);
  for (let i = 0; i < grid.herb.length; i++) {
    const h = wildCactus(grid.map, i); if (!h || grid.herb[i] || grid.cleared?.[i] === 2 || awaited(grid, i) || !(fresh ? soil(grid, i) : canHerb(grid, i, h))) continue;
    grid.herb[i] = h; if (grid.flower?.[i]) { grid.flower[i] = 0; grid.flowerCount--; }
  }
  if (grid.fruit) grid.plantV = -1;                                         // rehacer la lista de plantas
}

export function harvestSystem(grid, rng, tick) {
  if (tick % STEP || !grid.fruit) return;
  if (grid.plantV !== grid.treeVersion || tick - (grid.plantAt ?? 0) >= TICKS_PER_DAY / 4) index(grid);
  const dt = STEP / TICKS_PER_DAY, rain = grid.weather === 'rain';
  for (const i of grid.plantList) {
    const p = plantOf(grid, i); if (!p) continue;
    const charred = p.herb && plantBurn(grid, i);                            // un cactus quemado se queda, negro
    if (p.herb && (!herbFree(grid, i, !!charred) || (charred && charStep(grid, i)))) { grid.herb[i] = 0; grid.plantK[i] = 0; grid.fruit[i] = 0; continue; }   // le pusieron algo encima, se quemó o quedó bajo el agua
    if (charred) continue;
    const own = 0.75 + hash(i % grid.w, (i / grid.w) | 0, 954) * 0.5;                       // cada planta a su ritmo
    if (!(grid.ash?.[i] > 25) && !(grid.burnt?.[i] > 30)) grid.fruit[i] = Math.min(p.max, grid.fruit[i] + p.grow * own * dt * (p.wet ? (rain ? 6 : 0.7) : 1));
    if (grid.fruit[i] > 0 && p.fall) {
      if ((p.tree && p.item !== 'olive') || p.drops) { if (rng() < grid.fruit[i] * p.fall * dt) { grid.fruit[i] = Math.max(0, grid.fruit[i] - 1); grid.fallen[i] = Math.min(FALLEN_MAX, grid.fallen[i] + 1); } }   // se cae de a una, entera
      else grid.fruit[i] = Math.max(0, grid.fruit[i] * (1 - p.fall * dt));
    }
    if (grid.fallen[i] > 0) grid.fallen[i] = Math.max(0, grid.fallen[i] - 0.35 * dt);       // al pie se pudre
    if (p.herb && grid.fruit[i] > 1 && rng() < (p.wet && rain ? 0.12 : 0.015) * dt) {                       // echa semilla cerca
      const x = i % grid.w + Math.round(rng() * 4 - 2), y = ((i / grid.w) | 0) + Math.round(rng() * 4 - 2), j = y * grid.w + x;
      if (grid.inside(x, y) && !grid.herb[j] && p.land.includes(grid.map.bio[j]) && canHerb(grid, j, p.herb) && (p.herb !== SHROOM || (woody(grid, j) && rng() < 0.4 ** shroomsBy(grid, j))) && grid.plantList.length < grid.w * grid.h * 0.12) setHerb(grid, j, p.herb);
    }
  }
}
export function setHerb(grid, i, h) {
  grid.herb[i] = h; grid.fruit[i] = 0;
  if (grid.flower?.[i]) { grid.flower[i] = 0; grid.flowerCount--; }
  if (!grid.plantK[i]) grid.plantList.push(i);
  grid.plantK[i] = HERB_K[h];
}
// Los hongos salen del suelo: el que los come alcanza tanto los que están parados como los que se cayeron al lado.
export const isFungus = p => p?.id === 'shroom';
export const fungiAt = (grid, i) => isFungus(plantOf(grid, i)) ? (grid.fallen[i] ?? 0) + (grid.fruit[i] ?? 0) : 0;
export function eatFungi(grid, i, k) { const a = eatFallen(grid, i, k), b = Math.min(k - a, grid.fruit[i]); grid.fruit[i] -= b; return a + b; }
// Fruta madura al pie o a mano, para los animales: saca hasta k y devuelve cuánto había.
export function eatFallen(grid, i, k) { const n = Math.min(k, grid.fallen?.[i] ?? 0); if (n > 0) grid.fallen[i] -= n; return n; }

// La planta con más fruta caída cerca de (x, y), o -1.
export function fallenNear(grid, x, y, r, min = 1) {
  let best = -1, bd = r;
  for (const i of grid.plantList ?? []) if (grid.fallen[i] >= min && (grid.tree[i] || plantOf(grid, i)?.drops)) { const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y); if (d < bd) { bd = d; best = i; } }
  return best;
}

// ---- lo que decide un aldeano ----
const FOOD_GOAL = { pitaya: 1.5, tuna: 1.5, biznaga: 0.5, date: 2.5, cherry: 1, banana: 1.5, apple: 2.5, orange: 2, coconut: 1.5, walnut: 2.5, baobab: 2, shroom: 1 };
// Cuánto le falta de esto a la aldea (0 a 1): fruta según cuánta gente hay, y un poco de lo demás para el aceite, la ropa y los remedios.
export function wantOf(store, item, people) {
  const goal = FOOD_GOAL[item] ? 4 + FOOD_GOAL[item] * people : item === 'olive' || item === 'sunseed' ? 12 + people : item === 'cotton' ? 6 + people * 0.5 : 4 + people * 0.25;
  return Math.max(0, 1 - countOf(store, item) / goal);
}
// La mejor planta para ir a cosechar desde (x, y): cerca, cargada y de algo que falta. foodOnly: tiene hambre, solo lo que se come.
export function findHarvest(grid, x, y, { store, people, foodOnly = false, self = null, tick = 0, max = 34, near = null }) {
  let best = -1, top = 0;
  const wants = {};
  for (const i of grid.plantList ?? []) {
    const p = plantOf(grid, i); if (!p || grid.fruit[i] < 1) continue;
    const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y); if (d > max) continue;
    if (foodOnly && !FOOD_GOAL[p.item]) continue;
    if (p.stalk && grid.fruit[i] < p.max * (foodOnly ? 0.1 : 0.6)) continue;                 // el cacho se corta cuando está hecho
    const who = grid.pickReserved?.get(i); if (who != null && who !== self) continue;
    const want = foodOnly ? 1 : wants[p.item] ??= wantOf(store, p.item, people); if (want <= 0.05) continue;
    const v = want * (0.5 + Math.min(1, grid.fruit[i] / 4)) / Math.max(4, 6 + d + dangerAt(grid, i % grid.w, (i / grid.w) | 0, tick) * 1.5 - (near?.(i) ?? 0));   // near: le tira donde hay alguien de los suyos (outing.js)
    if (v > top && !grid.fire?.[i]) { top = v; best = i; }
  }
  return best < 0 ? null : { i: best, want: foodOnly ? 1 : wants[plantOf(grid, best).item] };
}

// Qué plantar y dónde: el monte de frutales va afuera del pueblo, en hileras, con lo que ya juntaron. Devuelve { i, k } o null.
export function orchardPlan(grid, v, store, people, tick) {
  if (!v?.center || !grid.plantList || (v.orchardAt ?? 0) > tick) return null;
  const [cx, cy] = v.center, R = v.coreR ?? 10, near = {};
  for (const i of grid.plantList) if (Math.hypot(i % grid.w - cx, ((i / grid.w) | 0) - cy) < R + 14) { const p = grid.plantK[i]; near[p] = (near[p] ?? 0) + 1; }
  for (const j of v.orchard ?? []) if (!grid.tree[j] && grid.treeCutUntil[j] > tick) { const k = PLANT_OF[treeAt(grid, j)?.[0]]; near[k] = (near[k] ?? 0) + 1; }   // los recién plantados también cuentan
  const goal = p => (p.herb ? (p.cure && v.healer == null ? 2 : 4) : 3) + people / (p.item === 'olive' ? 3 : 5);
  const opts = Object.keys(FROM_ITEM).filter(it => PLANTS[FROM_ITEM[it]].land && countOf(store, it) >= 2).map(it => [FROM_ITEM[it], (near[FROM_ITEM[it]] ?? 0) / goal(PLANTS[FROM_ITEM[it]])]).filter(o => o[1] < 1).sort((a, b) => a[1] - b[1]);
  for (const [k] of opts) { const i = orchardSpot(grid, v, PLANTS[k], cx, cy, R); if (i >= 0) return { i, k }; }
  return null;
}
function orchardSpot(grid, v, p, cx, cy, R) {
  let best = -1, bs = Infinity;
  const mine = v.orchard ?? [], ox = Math.round(cx) % 3, oy = Math.round(cy) % 3;
  for (let y = Math.max(1, Math.floor(cy - R - 9)); y <= Math.min(grid.h - 2, cy + R + 9); y++) for (let x = Math.max(1, Math.floor(cx - R - 9)); x <= Math.min(grid.w - 2, cx + R + 9); x++) {
    const d = Math.hypot(x - cx, y - cy), i = y * grid.w + x;
    if (d < R + 1 || d > R + 9 || !p.land.includes(grid.map.bio[i])) continue;
    if (p.tree && (x % 3 !== ox || y % 3 !== oy)) continue;                                  // en hileras, con lugar para la copa
    if (p.herb && x % 3 === ox && y % 3 === oy) continue;                                     // las matas, entre los árboles
    if (grid.herb[i] || !(p.herb ? canHerb(grid, i, p.herb) : soil(grid, i) && !hidesHome(grid, i) && !grid.herb[i - grid.w]) || (grid.terr && grid.terr[i] >= 0 && grid.terr[i] !== (v.id ?? 0))) continue;
    if (grid.farm[i + 1] || grid.farm[i - 1] || grid.farm[i + grid.w] || grid.farm[i - grid.w]) continue;
    let s = d; if (mine.length) s += Math.min(14, Math.min(...mine.map(j => Math.hypot(j % grid.w - x, ((j / grid.w) | 0) - y)))) * 1.6;   // todo junto, no salpicado
    s += PLANTS[grid.plantK[i - 1] || grid.plantK[i + 1]]?.id === p.id ? -1 : 0;
    if (s < bs) { bs = s; best = i; }
  }
  return best;
}
// Ya está en el lugar con la fruta en la mano: la planta.
export function plantIt(grid, v, i, k, tick) {
  const p = PLANTS[k]; if (!(p.herb ? canHerb(grid, i, p.herb) : soil(grid, i) && !hidesHome(grid, i))) return false;
  if (p.herb) setHerb(grid, i, p.herb);
  else {
    if (grid.herb[i]) grid.herb[i] = 0;
    if (grid.flower?.[i]) { grid.flower[i] = 0; grid.flowerCount--; }
    grid.planted[i] = p.tree; grid.cleared[i] = 0; grid.treeCutUntil[i] = tick + SAPLING_TICKS; grid.treeVersion++;
  }
  v.orchard = [...(v.orchard ?? []).filter(j => grid.tree[j] || grid.treeCutUntil[j] > tick || grid.herb[j]), i];
  v.orchardAt = tick + TICKS_PER_DAY / 6; v.plantedCount = (v.plantedCount ?? 0) + 1;
  return true;
}
// Lo que conviene sembrar en esta casilla. Cada cuadro de 4 por 3 lleva una sola cosa. Siempre hay un pedazo de huerta: con la despensa vacía es más grande y
// va lo que se cosecha antes (arvejas y zanahorias), porque el trigo tarda ocho días; con reservas, lo que menos tengan sembrado. Así, si una cosa falla, queda el resto.
// Con el pan asegurado, además, algunos cuadros de girasol y de algodón. bag: la bolsa del que siembra.
const VEG = CROPS.map((c, k) => (c.veg ? k : 0)).filter(Boolean), QUICK = VEG.filter(k => CROPS[k].days <= 5);
export function cropFor(grid, i, store, people, bag) {
  const has = k => countOf(store, CROPS[k].seed) + countOf(bag, CROPS[k].seed) > 0, W = grid.w, x = i % W, y = (i / W) | 0, bx = x >> 2, by = Math.floor(y / 3);
  if (has(VEG[0])) {
    const own = fieldOwner(grid, i), n = new Array(CROPS.length).fill(0); let all = 0, here = -1;
    for (const j of grid.farmList) {
      if (grid.farm[j] !== FARM.SOWN && grid.farm[j] !== FARM.RIPE || fieldOwner(grid, j) !== own) continue;
      all++; n[grid.crop[j]]++; if ((j % W) >> 2 === bx && Math.floor(((j / W) | 0) / 3) === by) here = grid.crop[j];
    }
    if (here >= 0 && has(here)) return here;                            // el cuadro ya tiene dueño: sigue con lo mismo
    const veg = VEG.reduce((s, k) => s + n[k], 0), bare = foodStock(store) < people * 4;
    if (!has(0) || veg < (all + 1) * (bare ? 0.55 : 0.35)) { const L = bare ? QUICK : VEG; return L.reduce((a, k) => (n[k] < n[a] ? k : a), L[0]); }
  }
  const r = hash(bx, by, (grid.map.seed ?? 0) + 955), k = r < 0.16 ? 1 : r < 0.28 ? 2 : 0;
  if (!k || countOf(store, CROPS[k].seed) < 2 || countOf(store, 'wheat') + countOf(store, 'bread') * 1.5 < people * 1.5 || wantOf(store, CROPS[k].seed, people) < 0.15) return 0;
  return k;
}
const foodStock = store => { let s = countOf(store, 'wheat') + countOf(store, 'bread') * 2 + countOf(store, 'berries') + countOf(store, 'meat') + countOf(store, 'fish'); for (const k of GOOD_FOOD_LIST) s += countOf(store, k); return s; };
export const remedyFor = (store, kind) => REMEDIES[kind]?.find(it => countOf(store, it) >= 1) ?? null;
