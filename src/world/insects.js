// Flores e insectos. Las flores silvestres florecen por tandas, cada especie a su tiempo, y dan néctar. Los panales cuelgan de los árboles:
// sus abejas salen de día a juntar néctar, polinizan (nacen flores nuevas) y lo vuelven miel; la colonia crece, enjambra
// cuando está fuerte y come de lo guardado (si no le alcanza, se debilita o muere). Las mariposas van
// de flor en flor; las moscas zumban sobre los cadáveres (que se pudren antes) y el ganado; los saltamontes comen pasto,
// saltan si alguien se acerca y las gallinas se los comen. Los osos asaltan panales y los aldeanos sacan miel.
// Los insectos son livianos (no son entidades), pero nacen de huevos que ponen sus padres (ver insect-life.js) y se
// guardan con la partida, igual que flores, panales y hormigueros.
import { writheStep } from './mutagen-sick.js?v=875';
import { being, gnat } from './being.js';
import { hatchTiny, tinyStep, tinyText } from './tiny-birth.js';
import { hourOf } from '../core/calendar.js?v=875';
import { maggotStep, maggotLife, maggotText, inWaterBug, antTakes, looseGrub } from './maggots.js';
import { beetleStep, beetleLife, beetleText, beetleScare, buriedBeetle, beetleAloft } from './beetles.js';
import { webCatch, spiderStep, spiderSense, spiderLife, tearWebs, spiderInfo, inOpen } from './spiders.js';
import { wormStep, wormLife, wormText, wormDuck, wormIn, casts } from './worms.js';
import { isocaStep, toritoStep, toritoLife, toritoText, buried, mound as hasHill, duck } from './toritos.js';
import { nymphStep, dragonStep, dragonLife, dragonText, spook } from './dragonflies.js';
import { swarmStep, swarmInfo, swarmFed, crown, unpackSwarms } from './swarms.js';
import { isTermite, TERMITE_GAP } from './savanna.js';
import { pounceOn } from './bite.js';
import { unfold, keepTermites, termiteDay, termiteStep, termiteSense, termiteInfo, moundDoing } from './termites.js';
import { mapArea } from './area.js';
import { antSoil, antSpot, antSpotNear, clearing } from './spacing.js';
import { dance, scoutStep } from '../ai/critter-ethology.js';
import { bindColony, transfer, leave, enter, disband } from './colony-members.js';
import { tallyMove } from '../ai/moving.js';
import { lineDry } from './ground-path.js';
import { along, stepDry, trailOf, waterAt } from './dry-steps.js';
import { CROPS } from '../data/harvest.js';
import { cropBite, inBloom, nibbleCrop } from './farm.js';
import { bugOut } from './anywhere.js';
import { frenzyStep } from './frenzy.js';
import { heedDoing, heedStep } from './heed-small.js?v=875';
import { arrivedAt } from './whisper.js?v=875';
import { calmOf, madOf } from './mad.js';
import { B, FIRST_LAND } from './biomes.js';
import { hash } from '../core/rng.js';
import { valueNoise } from './noise.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { treeAt } from './trees.js';
import { atRock } from './bare-rock.js';
import { FARM } from './farm.js';
import { floatText } from '../core/fx.js';
import { bugLifeStep, newBugLife } from './insect-life.js';
import { hushBugs } from './lifeless.js?v=875';
import { flyStep, flyLife } from './flies.js';
import { swatTick } from './swat.js';
import { mosquitoStep, wrigglerStep, wrigglerLife, mosquitoLife, mosquitoText } from './mosquitoes.js';
import { tiredRest } from './tired.js';
import { bugChill, isNumb, coldTile, coldBug } from './bug-cold.js';
import { bugExit } from './bug-exit.js';
import { fallIn, floatStep, driftStep, soak, dries, inWater } from './fly-water.js';
import { mindTick, release, die, notices, fleeScale, scared, mindOfC } from './critter-mind.js';
import { defender, forager, ownHours, scoutish, willDefend } from '../ai/own-hours.js?v=875';
import { flowerClash, isTall } from './flower-room.js';
import { plantTall, crowded } from './sunflowers.js';
import { remember, bestMemory, dangerAt } from '../ai/mind.js';

// bloom: cuánto florece, en promedio (0 a 1).
export const FLOWERS = [null,
  { id: 'poppy', name: 'amapolas', bloom: 0.6, biomes: [B.meadow, B.savanna] },
  { id: 'daisy', name: 'margaritas', bloom: 0.75, biomes: [B.meadow, B.hills, B.forest, B.cherry] },
  { id: 'dandelion', name: 'dientes de león', bloom: 0.65, biomes: [B.meadow, B.savanna, B.hills] },
  { id: 'lavender', name: 'lavandas', bloom: 0.6, biomes: [B.savanna, B.hills] },
  { id: 'sunflower', name: 'girasoles', bloom: 0.6, biomes: [B.savanna, B.meadow] },
  { id: 'bluebell', name: 'campanillas', bloom: 0.55, biomes: [B.forest, B.cherry] },
  { id: 'heather', name: 'brezos', bloom: 0.55, biomes: [B.hills] },
  { id: 'marigold', name: 'flores del desierto', bloom: 0.6, biomes: [B.desert], thirsty: true },   // esperan la lluvia para abrirse todas juntas
  { id: 'heliconia', name: 'heliconias', bloom: 0.9, biomes: [B.jungle] },
];
const BY_BIOME = {};
FLOWERS.forEach((f, k) => { if (f) for (const b of f.biomes) (BY_BIOME[b] ??= []).push(k); });
const DENSITY = { [B.meadow]: 0.5, [B.savanna]: 0.58, [B.hills]: 0.6, [B.forest]: 0.6, [B.cherry]: 0.56, [B.desert]: 0.62, [B.jungle]: 0.56 };   // umbral del ruido: más bajo, más flores
export const HONEY_MAX = 15, BEES_MAX = 30;
// Colmenas del colmenar de la aldea: en canastos de paja, cuidadas; guardan más miel y se cosechan más seguido.
export const KEPT_MAX = 24, KEPT_SLOTS = 3;
// Artículo según el nombre: «la Colmena…», «del Panal…», «a la Colmena…».
const the = (name, pre = '') => { const f = name.startsWith('Colmena'); return `${pre === 'de' ? (f ? 'de la' : 'del') : pre === 'a' ? (f ? 'a la' : 'al') : f ? 'la' : 'el'} ${name}`; };
const cap = t => t[0].toUpperCase() + t.slice(1);
const HIVE_NAMES = ['Panal del Roble', 'Panal Dorado', 'Colmena del Claro', 'Panal Zumbón', 'Colmena Vieja', 'Panal de la Loma', 'Colmena del Abedul',
  'Panal Escondido', 'Colmena Alta', 'Panal del Arroyo', 'Panal de la Acacia', 'Colmena Mielera', 'Panal del Sol', 'Colmena del Prado'];
export const BUTTERFLIES = [
  { name: 'Mariposa monarca', wing: '#f08a24', edge: '#2a1c14', dot: '#fff4e0' },
  { name: 'Mariposa blanca de la col', wing: '#f4f1e6', edge: '#8c8c84', dot: '#3a3a36' },
  { name: 'Mariposa azul', wing: '#6aa8f0', edge: '#24406e', dot: '#e8f2ff' },
  { name: 'Mariposa limonera', wing: '#f2e05a', edge: '#a08a1a', dot: '#d8822a' },
];
const BROAD = new Set(['oak', 'birch', 'acacia', 'apple', 'cherry', 'orange', 'walnut', 'olive', 'mesquite']);                    // los panales cuelgan de árboles de hoja, no de pinos ni palmeras

// Cuánto florece hoy una especie: van por tandas de 9 días, cada una a su tiempo, así siempre hay alguna en flor.
const WAVE = 9;
export function bloomOf(grid, kind) {
  const F = FLOWERS[kind];
  if (!F) return 0;
  const turn = 1 + 0.65 * Math.sin(((grid.tickNow ?? 0) / TICKS_PER_DAY / WAVE + kind * 0.37) * 6.283);
  const wet = !F.thirsty || grid.weather === 'rain' || (grid.dryDays ?? 0) < 3 ? 1 : 0.3;
  return wet * Math.min(1, F.bloom * turn);
}
export function canFlower(grid, i, kind) {
  if (!FLOWERS[kind]?.biomes.includes(grid.map.bio[i])) return false;
  if (grid.caves && atRock(grid, i % grid.w, (i / grid.w) | 0)) return false;   // entre las piedras no: se ve la roca, aunque abajo sea pradera
  return !grid.tree[i] && !grid.bush[i] && !grid.farm[i] && !grid.built[i] && !grid.plan[i] && !grid.road?.[i] && !grid.blocked[i]
    && !(grid.lava?.[i] > 0.02) && !grid.basalt?.[i] && !(grid.lakeId?.[i] >= 0) && !grid.brook?.[i] && !grid.fire?.[i] && !grid.cone?.[i] && !grid.ore?.[i] && !(grid.burnt?.[i] > 30) && !grid.herb?.[i]
    && !flowerClash(grid, i, kind);
}
const kindFor = (grid, x, y) => {
  const c = BY_BIOME[grid.map.bio[y * grid.w + x]];
  return c ? c[Math.min(c.length - 1, Math.floor(valueNoise(x / 9, y / 9, (grid.map.seed ?? 0) + 801) * c.length))] : 0;
};

// Flores al crear el mundo: manchones de la misma especie, más en las praderas.
export function initFlowers(grid) {
  const { w: W, h: H, map } = grid, seed = map.seed ?? 0;
  grid.flower = new Uint8Array(W * H); grid.nectar = new Uint8Array(W * H);
  let n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, th = DENSITY[map.bio[i]];
    if (th == null || valueNoise(x / 6, y / 6, seed + 800) < th || hash(x, y, seed + 802) > 0.5) continue;
    const k = kindFor(grid, x, y);
    if (k && canFlower(grid, i, k)) { grid.flower[i] = k; grid.nectar[i] = 60; n++; }
  }
  grid.flowerCount = n;
}
// Planta flores alrededor de (x, y) (herramienta Flores). Devuelve cuántas.
export function plantFlowers(grid, x, y, r = 2, rng = Math.random) {
  if (!grid.flower) initFlowers(grid);
  let n = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = x + dx, ty = y + dy;
    if (dx * dx + dy * dy > r * r + r || !grid.inside(tx, ty) || rng() < 0.3) continue;
    const i = ty * grid.w + tx, k = kindFor(grid, tx, ty);
    if (!k || grid.flower[i] || !canFlower(grid, i, k)) continue;
    grid.flower[i] = k; grid.nectar[i] = 40; n++;
  }
  grid.flowerCount = (grid.flowerCount ?? 0) + n;
  return n;
}
// Una flor nueva de la misma especie cerca (polinización o semillas que vuelan).
function seedFlower(grid, rng, x, y, kind, r = 2) {
  if ((grid.flowerCount ?? 0) >= flowerCap(grid)) return false;
  const tall = isTall(kind); if (tall) r += 3;                             // la semilla del girasol la llevan los pájaros y los ratones: cae más lejos
  for (let k = 0; k < (tall ? 12 : 4); k++) {
    const nx = x + Math.round((rng() * 2 - 1) * r), ny = y + Math.round((rng() * 2 - 1) * r);
    if (!grid.inside(nx, ny)) continue;
    const i = ny * grid.w + nx;
    if ((tall ? isTall(grid.flower[i]) || crowded(grid, i) : grid.flower[i]) || !canFlower(grid, i, kind)) continue;
    if (tall) plantTall(grid, i, kind); else { grid.flower[i] = kind; grid.nectar[i] = 0; }
    grid.flowerCount = (grid.flowerCount ?? 0) + 1;
    return true;
  }
  return false;
}
const flowerCap = grid => grid.flowerCapN ??= Math.round(grid.w * grid.h * 0.14);

// ---- panales ----
export const hiveTree = (grid, i) => !!grid.tree[i] && BROAD.has(treeAt(grid, i)?.[0]);
// Árbol de borde (sin árboles justo adelante): ahí da el sol y el panal se ve.
const openFront = (grid, i) => !grid.tree[i + grid.w] && !grid.tree[i + grid.w + 1] && !grid.tree[i + 2 * grid.w];
export const hiveAt = (grid, x, y) => (grid.hives ?? []).find(h => h.x === x && h.y === y) ?? null;
// Corrimiento del árbol al dibujarlo (el mismo que usa el dibujo): el panal cuelga de una rama a la derecha del tronco.
export const treeJitter = (x, y) => (hash(x, y, 77) - 0.5) * 5 / 16;
// Dónde cuelga el panal dentro del dibujo del árbol (32x48): punto de la rama de la que cuelga. La boca queda 8 píxeles abajo.
export const HIVE_AT = { oak: [24, 32], birch: [24, 31], acacia: [21, 19] };
// Boca del panal en casillas: el árbol se dibuja en 34x50 (x1.2 de ancho la acacia), centrado en la casilla con su corrimiento.
// Dónde se ve el panal en el mapa (x, y en casillas, ya levantado a la altura de la rama).
export const hiveSeen = (grid, h) => { const [x, y, z] = entrance(grid, h); return [x, y - z]; };
export const hiveMouth = (grid, h) => entrance(grid, h);
function entrance(grid, h) {
  if (h.kept) return [h.ex, h.ey, h.ez];                               // colmena del colmenar: la boca del canasto
  const shape = treeAt(grid, h.y * grid.w + h.x)?.[0], [a, b] = HIVE_AT[shape] ?? HIVE_AT.oak, wide = shape === 'acacia' ? 1.2 : 1;
  return [h.x + 0.5 + treeJitter(h.x, h.y) + (-17 * wide + (a + 0.5) * 34 * wide / 32) / 16, h.y + 1, (48 - (b + 8) * 50 / 48) / 16];
}
export function flowersAround(grid, x, y, r) {
  let n = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (grid.inside(x + dx, y + dy) && grid.flower[(y + dy) * grid.w + x + dx]) n++;
  return n;
}
export function newHive(grid, x, y, rng, bees, honey) {
  const used = new Set((grid.hives ?? []).map(h => h.name));
  const name = HIVE_NAMES.find(n => !used.has(n)) ?? `Panal ${(grid.hives?.length ?? 0) + 1}`;
  const h = { x, y, name, bees, honey, angry: 0, raider: null, taker: null, harvestedAt: -1e9, born: grid.tickNow ?? 0 };
  (grid.hives ??= []).push(h);
  return h;
}
// Árbol libre para un panal cerca de (x, y), entre rMin y rMax casillas, con flores alrededor si se puede.
function hiveSpot(grid, rng, x, y, rMin, rMax) {
  let best = null, bs = -1;
  for (let k = 0; k < 160; k++) {
    const a = rng() * 6.283, r = rMin + rng() * (rMax - rMin), tx = Math.round(x + Math.cos(a) * r), ty = Math.round(y + Math.sin(a) * r);
    if (!grid.inside(tx, ty) || !hiveTree(grid, ty * grid.w + tx) || coldTile(grid, tx, ty)) continue;
    if ((grid.hives ?? []).some(h => Math.hypot(h.x - tx, h.y - ty) < 6)) continue;
    const s = flowersAround(grid, tx, ty, 5) + rng() * 3 + (openFront(grid, ty * grid.w + tx) ? 8 : 0);
    if (s > bs) { bs = s; best = [tx, ty]; }
  }
  return best;
}
export function initHives(grid, rng = Math.random) {
  const { w: W, h: H } = grid, seed = grid.map.seed ?? 0, want = Math.max(3, Math.round(mapArea(W, H) / 2600)), cand = [];
  grid.hives = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x;
    if (hash(x, y, seed + 810) > 0.12 || !hiveTree(grid, i) || coldTile(grid, x, y)) continue;
    const f = flowersAround(grid, x, y, 5);
    if (f >= 5) cand.push([x, y, f + hash(x, y, seed + 811) * 12 + (openFront(grid, i) ? 20 : 0)]);
  }
  cand.sort((a, b) => b[2] - a[2]);
  for (const [x, y] of cand) {
    if (grid.hives.length >= want) break;
    if (grid.hives.some(h => Math.hypot(h.x - x, h.y - y) < 14)) continue;
    newHive(grid, x, y, rng, 10 + Math.floor(hash(x, y, seed + 812) * 12), 4 + Math.floor(hash(x, y, seed + 813) * 6));
  }
  return grid.hives;
}
// Panal puesto a mano (herramienta Panal): en el árbol de hoja más cercano, hasta 3 casillas.
export function placeHive(grid, x, y) {
  let best = null, bd = 3.5;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const tx = x + dx, ty = y + dy, d = Math.hypot(dx, dy);
    if (d >= bd || !grid.inside(tx, ty) || !hiveTree(grid, ty * grid.w + tx) || hiveAt(grid, tx, ty)) continue;
    bd = d; best = [tx, ty];
  }
  if (best) return newHive(grid, best[0], best[1], Math.random, 12, 3);
  // sin árbol a mano: el enjambre sale de donde se lo soltó y vuela al árbol de hoja libre más cercano
  bd = Infinity;
  for (let i = 0; i < grid.w * grid.h; i++) {
    const tx = i % grid.w, ty = (i / grid.w) | 0, d = Math.hypot(tx - x, ty - y);
    if (d < bd && hiveTree(grid, i) && !hiveAt(grid, tx, ty)) { bd = d; best = [tx, ty]; }
  }
  if (!best) return null;
  const h = newHive(grid, best[0], best[1], Math.random, 12, 3);
  bindHive(grid, h);
  for (let k = 0; k < 12; k++) if (!leave(h, grid.bugs ??= [], () => ({ s: 'back', x: x + 0.2 + Math.random() * 0.6, y: y + 0.3 + Math.random() * 0.4, z: 1, extra: true }))) break;
  h.flew = bd;
  return h;
}
// Panal con miel a menos de maxDist (para los osos). minHoney: cuánta miel tiene que tener.
export function hiveNear(grid, x, y, maxDist, minHoney = 2) {
  let best = null, bd = maxDist;
  for (const h of grid.hives ?? []) { const d = Math.hypot(h.x - x, h.y - y); if (d < bd && h.honey >= minHoney && !h.dead) { bd = d; best = h; } }
  return best;
}
// Cuánta miel se puede sacar sin dejar a la colonia sin reservas.
export function honeyToTake(grid, h) {
  return Math.max(0, Math.min(h.kept ? 8 : 5, Math.floor(h.honey - 4)));
}
// Panal para cosechar (aldeanos): con miel de sobra, que nadie esté cosechando y que no se haya cosechado hace poco.
export function hiveForHarvest(grid, x, y, maxDist, tick, self) {
  let best = null, bd = maxDist;
  for (const h of grid.hives ?? []) {
    if (h.dead || honeyToTake(grid, h) < 3 || (h.taker != null && h.taker !== self && tick - (h.takenAt ?? 0) < 1500) || tick - (h.harvestedAt ?? -1e9) < (h.kept ? 1 : 2) * TICKS_PER_DAY || h.angry > tick) continue;
    const d = Math.hypot(h.x - x, h.y - y) - (h.kept ? 12 : 0);         // las del colmenar primero: están a mano y pican menos
    if (d < bd) { bd = d; best = h; }
  }
  return best;
}
// Alguien molesta al panal: las abejas salen a defenderlo y rodean al intruso.
export function stirHive(h, who, tick, len = 160) { h.angry = Math.max(h.angry ?? 0, tick + len); h.target = who; }
const strength = h => (h.bees >= 20 ? 'fuerte' : h.bees >= 10 ? 'mediana' : 'débil');
export function hiveText(h) {
  return `<b>${h.name}</b> (${h.kept ? 'colmena de paja' : 'panal de abejas'} · colonia ${strength(h)}, ${h.bees} abejas (cada una con su vida) · miel ${Math.floor(h.honey)}/${h.kept ? KEPT_MAX : HONEY_MAX})`;
}
// ---- colmenar ----
// grid.apiaries: [{ e, x, y, slots }] con la boca de cada canasto (la arma commons.js cada tanto; no se guarda).
// Colonia nueva en el canasto libre de un colmenar.
export function keepColony(grid, ap, bees, honey) {
  const used = new Set(grid.hives.filter(h => h.kept && h.apiary === ap.e).map(h => h.slot));
  const slot = [...Array(KEPT_SLOTS).keys()].find(k => !used.has(k)) ?? 0, [ex, ey, ez] = ap.slots[slot];
  const h = { x: ap.x, y: ap.y, name: `Colmena ${slot + 1}`, bees, honey, angry: 0, raider: null, taker: null, harvestedAt: -1e9, born: grid.tickNow ?? 0, kept: true, apiary: ap.e, village: ap.v ?? 0, slot, ex, ey, ez };
  grid.hives.push(h);
  return h;
}
// Colmenar con un canasto vacío a menos de r casillas (o null).
function emptySkep(grid, x, y, r) {
  for (const ap of grid.apiaries ?? []) {
    if (Math.hypot(ap.x - x, ap.y - y) > r) continue;
    if (grid.hives.filter(h => h.kept && !h.dead && h.apiary === ap.e).length < KEPT_SLOTS) return ap;
  }
  return null;
}
// Se perdió el colmenar (fuego, lava, derribo): las abejas que quedan se van a un árbol del bosque, o se dispersan.
export function releaseKept(grid, h, rng = Math.random) {
  const to = hiveSpot(grid, rng, h.x, h.y, 3, 18);
  h.dead = true;
  if (!to || h.bees < 4) return false;
  const n = newHive(grid, to[0], to[1], rng, 0, 0);
  bindHive(grid, h); bindHive(grid, n); transfer(grid, h, n, Math.round(h.bees * 0.7));   // las mismas abejas
  return n;
}
export function flowerText(grid, i) {
  const k = grid.flower?.[i];
  if (!k) return '';
  const b = bloomOf(grid, k), F = FLOWERS[k];
  return b < 0.05 ? ` · ${F.name} (todavía sin flor)` : ` · ${F.name} en flor (néctar ${grid.nectar[i]}%)`;
}

// ---- insectos ----
// b = { k: 'bee'|'butterfly'|'fly'|'hopper', x, y, z (altura en casillas), s (estado), t (espera), ... }
const fly = (b, tx, ty, tz, v) => {
  const dx = tx - b.x, dy = ty - b.y, dz = tz - b.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { b.x = tx; b.y = ty; b.z = tz; return true; }
  b.x += dx / d * v; b.y += dy / d * v; b.z += dz / d * v; return false;
};
const tileOfB = (grid, b) => Math.min(grid.h - 1, Math.max(0, Math.floor(b.y))) * grid.w + Math.min(grid.w - 1, Math.max(0, Math.floor(b.x)));
const grassy = (grid, i) => grid.map.bio[i] >= FIRST_LAND && grid.map.bio[i] !== B.frost && grid.grass[i] > 0.25 && !grid.tree[i] && !grid.built[i] && !(grid.lakeId?.[i] >= 0) && !(grid.lava?.[i] > 0.02) && !grid.cone?.[i];

// ¿Hay algo abierto en la casilla? Una flor silvestre, o un cultivo en flor (world/farm.js).
const openAt = (grid, i) => (grid.flower[i] ? bloomOf(grid, grid.flower[i]) > 0.15 : inBloom(grid, i));
// Flor con néctar cerca de (x, y) para una abeja o mariposa: al azar entre las mejores.
function flowerNear(grid, rng, x, y, r, minNectar) {
  x = Math.floor(x); y = Math.floor(y);
  const c = [];
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = x + dx, ty = y + dy;
    if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx;
    if (grid.nectar[i] >= minNectar && openAt(grid, i)) c.push(i);
  }
  return c.length ? c[Math.floor(rng() * c.length)] : -1;
}
// La flor que mejor recuerda (si todavía tiene néctar y no es donde la asustaron). El curioso a veces prueba otra.
function favorite(grid, rng, b, x, y, r, minNectar, tick, skip = -1) {
  if (!b.mem?.food?.length || rng() < 0.15 + 0.5 * mindOfC(b).curious) return null;
  const m = bestMemory(b, 'food', x, y, r, tick);
  if (!m || !grid.inside(m.x, m.y)) return null;
  const i = m.y * grid.w + m.x;
  if (i === skip || grid.nectar[i] < minNectar || !openAt(grid, i)) return null;
  return i;
}
// Dónde se puede posar una mariposa: en tierra firme (pasto, hojas, piedras, el barro de un lago bajo); nunca sobre el
// agua de un lago o del mar, ni en la lava o en el fuego.
const perchable = (grid, x, y) => {
  x = Math.floor(x); y = Math.floor(y);
  if (!grid.inside(x, y)) return false;
  const i = y * grid.w + x;
  return grid.map.bio[i] >= FIRST_LAND && grid.map.bio[i] !== B.frost && !grid.lakeWet?.[i] && !grid.fire?.[i] && grid.terrainPassable(x, y);
};
// La tierra firme más cercana a (x, y), en anillos.
function landNear(grid, x, y, R) {
  for (let r = 1; r <= R; r++) for (let k = 0, n = 8 * r; k < n; k++) {
    const a = k / n * Math.PI * 2, tx = x + Math.cos(a) * r, ty = y + Math.sin(a) * r;
    if (perchable(grid, tx, ty)) return [Math.floor(tx) + 0.5, Math.floor(ty) + 0.5];
  }
  return null;
}
// No ve ninguna flor con néctar: sigue buscando más allá, más o menos para el mismo lado (la curiosa va más lejos), y
// se posa a descansar en tierra firme. Si del otro lado hay agua, dobla.
function searchPoint(grid, rng, b) {
  const far = 3 + rng() * 3 + (b.mi ? mindOfC(b).curious * 5 : 2);
  const h = (b.hd ?? rng() * Math.PI * 2) + (rng() - 0.5) * 1.4;
  for (let k = 0; k < 10; k++) {
    const a = h + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.6, d = k < 6 ? far : far * 0.5;
    const tx = b.x + Math.cos(a) * d, ty = b.y + Math.sin(a) * d;
    if (perchable(grid, tx, ty)) { b.hd = Math.round(a * 100) / 100; return [tx, ty]; }
  }
  return landNear(grid, b.x, b.y, 14) ?? [grid.w / 2, grid.h / 2];
}
const flowerPoint = (grid, i, rng) => [i % grid.w + 0.2 + rng() * 0.6, ((i / grid.w) | 0) + 0.3 + rng() * 0.6];

// Visita a una flor: toma néctar y, a veces, la poliniza (brota otra flor de la misma especie al lado).
function visit(grid, rng, i, sip, pollinate) {
  const k = grid.flower[i];
  if (!k) {                                                            // un cultivo: lo poliniza (world/farm.js: yieldOf)
    if (!inBloom(grid, i)) return 0;
    const got = Math.min(grid.nectar[i], sip); grid.nectar[i] -= got;
    if (grid.pollen && (sip > 20 || rng() < 0.3) && grid.pollen[i] < 250) { grid.pollen[i]++; const T = (grid.eth ??= {}); T.poliniza = (T.poliniza ?? 0) + 1; }   // la mariposa junta menos polen que la abeja
    return got;
  }
  const got = Math.min(grid.nectar[i], sip);
  grid.nectar[i] -= got;
  if (rng() < pollinate) seedFlower(grid, rng, i % grid.w, (i / grid.w) | 0, k);
  return got;
}

function beeStep(grid, rng, b, tick, active) {
  const h = b.hv;
  if (h.dead) { die(b, 'sin colmena'); return; }
  const [ex, ey, ez] = entrance(grid, h);
  if (b.s === 'in') {                                                  // adentro del panal: no se ve
    if (h.angry > tick && !calmOf(b, tick) && willDefend(b)) { b.s = 'angry'; b.t = 0; b.x = ex; b.y = ey; b.z = ez; return; }   // salen a defenderlo las que se animan
    if (--b.t > 0 || !active) { if (!active) b.t = Math.max(b.t, 60); return; }
    const f = favorite(grid, rng, b, ex, ey, 16, 15, tick) ?? flowerNear(grid, rng, ex, ey, 10, 15);   // vuelve a la flor que recuerda, o busca otra
    if (f < 0) { b.t = 300; return; }
    b.f = f; [b.tx, b.ty] = flowerPoint(grid, f, rng); b.s = 'go'; b.x = ex; b.y = ey; b.z = ez; b.load = 0; b.visits = 0;
    return;
  }
  if (b.s === 'angry') {                                               // defendiendo: zumban alrededor del intruso
    const tg = h.targetPos;
    if (h.angry <= tick || !tg || calmOf(b, tick)) { b.s = 'back'; return; }   // (la que está en paz se vuelve)
    if (--b.t <= 0) { b.t = 4 + Math.floor(rng() * 8); b.ox = (rng() - 0.5) * 1.6; b.oy = (rng() - 0.5) * 1.2; b.oz = 0.3 + rng() * 0.9; }
    fly(b, tg[0] + (b.ox ?? 0), tg[1] + (b.oy ?? 0), b.oz ?? 0.6, 0.2);
    return;
  }
  if (b.s === 'go') {
    if (!active) { b.s = 'back'; return; }
    if (fly(b, b.tx, b.ty, 0.2, 0.11)) { b.s = 'sip'; b.t = 18 + Math.floor(rng() * 22); }
    return;
  }
  if (b.s === 'sip') {                                                 // en la flor, de pétalo en pétalo
    if (--b.t > 0) return;
    const got = visit(grid, rng, b.f, 25, 0.07);
    b.load += got / 25; b.visits++;
    if (got > 5) remember(b, 'food', b.f % grid.w + 0.4, ((b.f / grid.w) | 0) + 0.4, tick, got / 50);   // esta flor da néctar: la anota
    const next = b.visits < 1 + Math.round(mindOfC(b).active * 4) && active ? flowerNear(grid, rng, b.x, b.y, 3, 15) : -1;
    if (next >= 0 && next !== b.f) { b.f = next; [b.tx, b.ty] = flowerPoint(grid, next, rng); b.s = 'go'; }
    else b.s = 'back';
    return;
  }
  if (b.s === 'back' && fly(b, ex, ey, ez, 0.12)) {                    // de vuelta: el néctar se hace miel
    h.honey = Math.min(h.kept ? KEPT_MAX : HONEY_MAX, h.honey + (b.load ?? 0) * 0.045 * (h.bees / 15 + 0.4));
    b.s = 'in'; b.t = 40 + Math.floor(rng() * 90);    // (y les cuenta a las otras dónde: baila)
    dance(grid, rng, b, tick); b.load = 0;
    if (b.extra) enter(h, b);                                            // las que salieron de más (defender, enjambre) vuelven a entrar
  }
}

function butterflyStep(grid, rng, b, tick, active) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (b.s === 'sit') {
    if (!perchable(grid, b.x, b.y)) {                                    // quedó sobre el agua (subió el lago): vuela a la orilla
      b.f = -1; [b.tx, b.ty] = landNear(grid, b.x, b.y, 14) ?? [grid.w / 2, grid.h / 2]; b.s = 'fly'; b.alt = 0.5; return;
    }
    if (!active) { b.t = Math.max(b.t, 30); b.idle = 1; return; }       // de noche, con frío o con lluvia, quieta con las alas cerradas
    if (b.idle) b.idle = 0;
    if (b.f >= 0 && rng() < 0.05) visit(grid, rng, b.f, 2, 0.01);
    if (--b.t > 0) return;
    const f = favorite(grid, rng, b, b.x, b.y, 6, 5, tick, b.f) ?? flowerNear(grid, rng, b.x, b.y, 5, 5);
    if (f >= 0 && f !== b.f) { b.f = f; [b.tx, b.ty] = flowerPoint(grid, f, rng); b.srch = 0; }
    else { b.f = -1; [b.tx, b.ty] = searchPoint(grid, rng, b); b.srch = Math.min(9, (b.srch ?? 0) + 1); }   // no ve flores: busca más allá
    b.s = 'fly'; b.alt = 0.5 + rng() * 0.6;
    return;
  }
  // vuelo a los tumbos: sube y baja, y se desvía de a poco
  let far = Math.hypot(b.tx - b.x, b.ty - b.y);
  if (far < 0.9 && !perchable(grid, b.tx, b.ty)) {                     // iba a bajar sobre el agua (escapando, o la soltaron ahí): sigue hasta tierra
    b.f = -1; [b.tx, b.ty] = landNear(grid, b.tx, b.ty, 14) ?? [grid.w / 2, grid.h / 2]; far = Math.hypot(b.tx - b.x, b.ty - b.y);
  }
  b.ph = (b.ph ?? 0) + 0.3;
  const tz = far > 0.8 ? b.alt + Math.sin(b.ph) * 0.18 : 0.12;
  b.x += Math.sin(b.ph * 0.37) * 0.012; b.y += Math.cos(b.ph * 0.29) * 0.01;
  if (fly(b, b.tx, b.ty, tz, 0.055) || (!active && far < 0.3)) {
    b.s = 'sit'; b.z = 0.12; b.t = 50 + Math.floor(rng() * 90);
    if (b.f >= 0 && visit(grid, rng, b.f, 8, 0.04) > 3) remember(b, 'food', b.f % grid.w + 0.4, ((b.f / grid.w) | 0) + 0.4, tick, 0.2);
  } else if (!grid.inside(Math.floor(b.x), Math.floor(b.y))) [b.tx, b.ty] = landNear(grid, Math.min(grid.w - 1, Math.max(0, b.x)), Math.min(grid.h - 1, Math.max(0, b.y)), 20) ?? [grid.w / 2, grid.h / 2];
}

function hopperStep(grid, rng, b, tick, day) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (b.s === 'hop') {
    b.p += 1 / b.dur;
    const p = Math.min(1, b.p);
    b.x = b.fx + (b.tx - b.fx) * p; b.y = b.fy + (b.ty - b.fy) * p; b.z = Math.sin(p * Math.PI) * b.hz;
    if (p >= 1) { b.s = 'sit'; b.z = 0; b.t = day ? 40 + Math.floor(rng() * 140) : 300 + Math.floor(rng() * 300); }
    return;
  }
  const i = tileOfB(grid, b);
  if (day) {                                                           // come pasto (y trigo, si está en un campo sembrado)
    grid.grass[i] = Math.max(0, grid.grass[i] - 0.0003);
    if (grid.farm[i] === FARM.SOWN && grid.growth) grid.growth[i] = Math.max(0, grid.growth[i] - 0.00004);
  }
  if (--b.t <= 0) hop(grid, rng, b, null);
}
// Oruga: se arrastra despacio comiendo hojas y pasto; a los días se encierra en su capullo y sale mariposa.
function caterpillarStep(grid, rng, b, tick) {
  if (tick > b.dies) {
    b.gone = true;
    if (rng() < 0.7) {                       // sale del capullo: la misma, con su carácter y lo que aprendió
      const bf = hatchTiny(MAKE.butterfly(b.x, b.y, b.c, tick, rng), tick); bf.face = b.face; bf.ph = b.ph; bf.z = 0;
      if (b.mi) { bf.mi = b.mi; bf.mem = b.mem; bf.sex = b.sex; }
      (grid.bugs ??= []).push(bf);
    } else if (b._H) { b._H.hp = 0; b._H.cause = 'vejez'; }              // no llegó a salir
    return;
  }
  if (tick > b.dies - 0.8 * TICKS_PER_DAY) { b.s = 'pupa'; b.tx = null; return; }   // en el capullo, colgado de un tallo: ni come ni se mueve
  if (--b.t <= 0) {
    const a = rng() * 6.283, tx = b.x + Math.cos(a) * 0.5, ty = b.y + Math.sin(a) * 0.35;
    if (grid.inside(Math.floor(tx), Math.floor(ty)) && grassy(grid, Math.floor(ty) * grid.w + Math.floor(tx))) { b.tx = tx; b.ty = ty; b.face = Math.sign(tx - b.x) || 1; }
    b.t = 60 + Math.floor(rng() * 120);
  }
  if (b.tx != null) { const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy); if (d > 0.004) { b.x += dx / d * 0.004; b.y += dy / d * 0.004; } else b.tx = null; }
  const i = tileOfB(grid, b); grid.grass[i] = Math.max(0, grid.grass[i] - 0.0001);
}
// Los grillos cantan de noche: un «cri-cri» de vez en cuando, de alguno que esté cerca de otros.
function chirp(grid, rng, bugs, tick) {
  const cs = bugs.filter(b => b.k === 'cricket' && b.s === 'sit');
  if (!cs.length || rng() > 0.5) return;
  const b = cs[Math.floor(rng() * cs.length)];
  b.sing = tick + 30;
  floatText(b.x, b.y - 0.5, 'cri-cri', '#d8e0a0');
}
// El bicho más cercano para una gallina (o un pato): saltamontes, grillo, oruga u hormiga.
const PECKABLE = new Set(['hopper', 'cricket', 'caterpillar', 'maggot', 'beetle']);
// Posada en el suelo (descansando o rendida), al alcance de un pico.
const grounded = b => (b.s === 'sit' || b.s === 'rest' || b.s === 'float' || b.tired) && (b.z ?? 0) < 0.15;
// Un bicho comiendo el cultivo al alcance de la mano del que trabaja ahí (la manga es otra cosa: son demasiados).
export function pestAt(grid, x, y, r = 1.3) {
  return (grid.bugs ?? []).find(b => (b.k === 'hopper' || b.k === 'caterpillar') && !b.gone && !b.sw && b.s !== 'hop' && Math.hypot(b.x - x, b.y - y) < r && (f => f === FARM.SOWN || f === FARM.RIPE)(grid.farm[Math.floor(b.y) * grid.w + Math.floor(b.x)])) ?? null;
}
export function bugToPeck(grid, x, y, r, only = null) {
  let best = null, bd = r;
  for (const b of grid.bugs ?? []) {
    if (b.gone || inWaterBug(b) || buriedBeetle(b) || beetleAloft(b) || (b.k === 'beetle' && b.s === 'play') || (only && !only.has(b.k)) || b.net != null || !(PECKABLE.has(b.k) || inOpen(b) || (b.k === 'ant' && b.s !== 'wing') || (b.k === 'termite' && (b.z ?? 0) < 0.3) || ((b.k === 'butterfly' || gnat(b) || b.k === 'dragonfly') && grounded(b)) || (b.k === 'nymph' && !b.wet) || ((b.k === 'isoca' || b.k === 'torito') && !buried(b) && b.s !== 'fly') || (b.k === 'worm' && !wormIn(b)))) continue;   // la mariposa y la mosca, solo posadas en el suelo
    const d = Math.hypot(b.x - x, b.y - y);
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
// Salto a una casilla con pasto cercana; si escapa de alguien, salta lejos de él.
function hop(grid, rng, b, from) {
  if (!from && b.k === 'hopper' && grid.farm && rng() < 0.5) {         // si hay trigo cerca, va para ahí
    const x0 = Math.floor(b.x), y0 = Math.floor(b.y);
    for (let k = 0; k < 6; k++) {
      const x = x0 + Math.round((rng() - 0.5) * 4), y = y0 + Math.round((rng() - 0.5) * 4), j = y * grid.w + x;
      if (!grid.inside(x, y) || (grid.farm[j] !== FARM.SOWN && grid.farm[j] !== FARM.RIPE)) continue;
      const tx = x + 0.2 + rng() * 0.6, ty = y + 0.3 + rng() * 0.5, r = Math.hypot(tx - b.x, ty - b.y);
      b.s = 'hop'; b.p = 0; b.fx = b.x; b.fy = b.y; b.tx = tx; b.ty = ty; b.dur = 6 + Math.floor(r * 3); b.hz = 0.25 + r * 0.15; b.face = Math.sign(tx - b.x) || 1;
      return;
    }
  }
  for (let k = 0; k < 6; k++) {
    let a = rng() * 6.283;
    if (from) a = Math.atan2(b.y - from.y, b.x - from.x) + (rng() - 0.5) * 1.4;
    const r = (from ? 1.4 : 0.6) + rng() * (from ? 1.2 : 1.2), tx = b.x + Math.cos(a) * r, ty = b.y + Math.sin(a) * r;
    if (!grid.inside(Math.floor(tx), Math.floor(ty))) continue;
    const j = Math.floor(ty) * grid.w + Math.floor(tx), crop = grid.farm?.[j] === FARM.SOWN || grid.farm?.[j] === FARM.RIPE;
    if (b.mem?.danger && k < 5 && dangerAt(b, tx, ty, grid.tickNow ?? 0) > 0.5) continue;   // no salta para donde ya lo asustaron
    if (!grassy(grid, j) && !(crop && b.k === 'hopper')) continue;     // el saltamontes también se mete en los sembrados
    b.s = 'hop'; b.p = 0; b.fx = b.x; b.fy = b.y; b.tx = tx; b.ty = ty; b.dur = 6 + Math.floor(r * 3); b.hz = 0.25 + r * 0.15; b.face = Math.sign(tx - b.x) || 1;
    return;
  }
  b.t = 60;
}

const GRAZERS = new Set(['gorilla', 'cow', 'elephant', 'sheep', 'goat', 'deer', 'moose', 'unicorn', 'boar', 'pig', 'cerdoli']);
// Cómo nace cada bicho (de un huevo, o la mariposa del capullo), con su sexo: las hembras después ponen huevos.
const sexOf = rng => rng() < 0.5 ? 'M' : 'F';
const MAKE = {
  kinds: BUTTERFLIES.length,
  hopper: (x, y, c, tick, rng) => (being({ k: 'hopper', x, y, z: 0, s: 'sit', t: Math.floor(rng() * 100), face: rng() < 0.5 ? -1 : 1, sex: sexOf(rng), young: true, born: tick, dies: tick + (12 + rng() * 10) * TICKS_PER_DAY })),
  cricket: (x, y, c, tick, rng) => (being({ k: 'cricket', x, y, z: 0, s: 'sit', t: Math.floor(rng() * 200), face: rng() < 0.5 ? -1 : 1, sex: sexOf(rng), young: true, born: tick, dies: tick + (12 + rng() * 10) * TICKS_PER_DAY })),
  caterpillar: (x, y, c, tick, rng) => (being({ k: 'caterpillar', x, y, z: 0, s: 'crawl', t: 0, c: c ?? Math.floor(rng() * BUTTERFLIES.length), face: rng() < 0.5 ? -1 : 1, sex: sexOf(rng), born: tick, dies: tick + (2 + rng() * 2) * TICKS_PER_DAY, ph: rng() * 6 })),
  butterfly: (x, y, c, tick, rng) => (being({ k: 'butterfly', x, y, z: 0.12, s: 'sit', t: 40, f: -1, c: c ?? Math.floor(rng() * BUTTERFLIES.length), sex: sexOf(rng), born: tick, dies: tick + (3 + rng() * 2) * TICKS_PER_DAY, ph: rng() * 6 })),
};
// Lo que corre cada tick. Devuelve una noticia (enjambres, colonias que mueren) o null.
// Va de a pedazos (core/slices.js): cada yield es un lugar donde puede esperar al cuadro que sigue. Lo que se deja entre dos seres tiene que servir igual si en el medio se dibuja.
export function insectSystem(w, grid, rng, tick) { const it = insectSystem.parts(w, grid, rng, tick); let r; do r = it.next(); while (!r.done); return r.value; }
insectSystem.parts = function* (w, grid, rng, tick) {
  if (!grid.flower) initFlowers(grid);
  if (grid.lifeless) { grid.hives ??= []; grid.anthills ??= []; hushBugs(grid.bugLife ??= newBugLife(), tick); }   // el mundo sin vida (lifeless.js)
  if (!grid.hives) initHives(grid, rng);
  if (!grid.anthills) initAnthills(grid);
  const bugs = grid.bugs ??= [];
  const hour = hourOf(tick), wet = grid.weather === 'rain' || grid.weather === 'snow';
  const at = { hour }, beeTime = b => !wet && ownHours(b, at, 7, 19.5), butterTime = b => !wet && ownHours(b, at, 8, 18.5), jumpy = b => !wet && ownHours(b, at, 6, 20), sings = b => !wet && ownHours(b, at, 20, 6);   // cada una a su hora (ai/own-hours.js)
  const flyEnv = { hour, wet, rain: grid.weather === 'rain' };
  const spiderEnv = { hour, wet, night: hour < 6 || hour >= 20 };
  const hopDay = hour >= 6 && hour < 20 && !wet;
  let news = null;
  if (tick % 25 === 0) flowerPass(grid, rng, tick);
  if (tick % 10 === 0) for (const h of grid.hives) {                   // de quién se defiende cada panal
    if (h.angry > tick && h.target != null && w.has(h.target, 'Position')) { const p = w.get(h.target, 'Position'); h.targetPos = [p.x, p.y]; }
    else if (h.angry > tick) h.targetPos = entrance(grid, h).slice(0, 2);
    else { h.target = null; h.targetPos = null; }
  }
  news = mindTick(w, bugs, tick) ?? news;                               // cada uno con su propia mente y su propia vida (critter-mind.js)
  yield;
  let turn = 0;
  for (const b of bugs) {
    if (!(++turn & 15)) yield;
    if (b.gone) continue;
    if (b.washed && grid.wave) continue;                                // lo lleva la gran ola (wave-hits.js)
    if (b.aloft) continue;                                              // en la mano del jugador o en un tornado (powers.js)
    if (b.em && tinyStep(b, tick)) continue;                            // naciendo (tiny-birth.js)
    if (webCatch(grid, rng, b, tick)) continue;                         // pegado en una tela de araña (spiders.js)
    if (b.tox && writheStep(b, tick)) continue;                         // enfermo por el Mutágeno: panza arriba, pataleando (mutagen-sick.js)
    if (b.mad && frenzyStep(w, grid, rng, b, tick)) continue;           // fuera de sí: se le tira a todo (frenzy.js)
    if (b.whisp && !inWater(b) && b.drying == null && !b.out && !isNumb(b) && heedStep(grid, rng, b, tick, (o, t) => arrivedAt(w, { c: o }, t, true))) continue;   // va adonde le dijo una voz (heed-small.js)
    if (inWater(b)) { floatStep(grid, b, tick, rng); continue; }        // en el agua, con las alas pegadas o a las patadas (fly-water.js)
    if (dries(grid, b, tick) || (b.out && soak(grid, b, false, rng))) continue;   // recién salido se seca; el que cayó o quedó en el agua se moja
    if (b.k === 'maggot') { maggotStep(w, grid, rng, b, tick); continue; }   // la larva de mosca (maggots.js)
    if (b.k === 'wriggler') { wrigglerStep(grid, rng, b, tick); continue; }   // la del mosquito, bajo el agua (mosquitoes.js)
    if (b.k === 'isoca') { isocaStep(grid, rng, b, tick); continue; }        // bajo tierra (toritos.js)
    if (b.k === 'torito') { if (buried(b) || !bugOut(grid, b)) toritoStep(grid, rng, b, tick); soak(grid, b, flyEnv.rain, rng); continue; }
    if (b.k === 'worm') { wormStep(grid, rng, b, tick); continue; }          // en su galería (worms.js)
    if (b.k === 'nymph') { nymphStep(w, grid, rng, b, tick); continue; }     // la cría de libélula (dragonflies.js)
    if (bugOut(grid, b)) continue;                                      // cayó al agua: patalea hasta la orilla (anywhere.js)
    if (bugExit(grid, b, tick)) continue;                               // en la isla de hielo: se va volando (bug-exit.js)
    if (bugChill(grid, b, tick)) { if (gnat(b) && !b.gone) fallIn(grid, b); else if (isNumb(b)) soak(grid, b, false, rng, true); continue; }   // en la nieve se entumece (bug-cold.js)
    if (b.k === 'spider') { spiderStep(w, grid, rng, b, tick, spiderEnv); continue; }   // descansa quieta en su tela (spiders.js)
    if (!(b.k === 'dragonfly' && b.s === 'dry') && tiredRest(b, grid)) { if (gnat(b)) fallIn(grid, b); else soak(grid, b, false, rng, true); continue; }   // sin energía: posado en el suelo, descansando (tired.js)
    if (b.sw) swarmStep(grid, rng, b, tick, b.k === 'bee' ? beeTime(b) : !wet && hour >= 6 && hour < 21);   // sin nido todavía (swarms.js)
    else if (b.k === 'bee') beeStep(grid, rng, b, tick, beeTime(b) && !coldTile(grid, b.hv.x, b.hv.y));   // con el panal en la nieve no salen: se dan calor adentro
    else if (b.k === 'butterfly') butterflyStep(grid, rng, b, tick, butterTime(b));
    else if (b.k === 'dragonfly') dragonStep(w, grid, rng, b, tick, flyEnv);
    else if (b.k === 'fly') { flyStep(w, grid, rng, b, tick, flyEnv); if (!b.gone) fallIn(grid, b); }
    else if (b.k === 'mosquito') { mosquitoStep(w, grid, rng, b, tick, flyEnv); if (!b.gone) fallIn(grid, b); }
    else if (b.k === 'beetle') beetleStep(w, grid, rng, b, tick);        // caza larvas de mosca (beetles.js)
    else if (b.k === 'ant') antStep(w, grid, rng, b, tick);
    else if (b.k === 'termite') termiteStep(w, grid, rng, b, tick);
    else if (b.k === 'caterpillar') caterpillarStep(grid, rng, b, tick);
    else if (b.k === 'cricket') hopperStep(grid, rng, b, tick, sings(b));   // el grillo come y salta de noche
    else hopperStep(grid, rng, b, tick, jumpy(b));
    soak(grid, b, flyEnv.rain, rng);
  }
  swatTick(w, grid, rng, tick);                                         // la gente las espanta o las mata con las manos (swat.js)
  if (!hopDay && !wet && tick % 40 === 0) chirp(grid, rng, bugs, tick);
  maggotLife(w, grid, rng, tick); wrigglerLife(grid, rng, tick);
  yield;
  if (tick % 10 === 0) driftStep(grid, tick);
  if (tick % 10 === 0) reactions(w, grid, rng, bugs, tick);
  yield;
  if (tick % 50 === 0) {
    unpackSwarms(grid);
    for (const b of bugs) if (b.sw) swarmFed(b, tick);
    news = hiveCare(grid, rng, tick) ?? news;
    keepBees(grid, bugs, tick);
    bugLifeStep(grid, rng, tick, MAKE);
    flyLife(w, grid, rng, tick, flyEnv); mosquitoLife(w, grid, rng, tick, flyEnv);
    beetleLife(w, grid, rng, tick);
    spiderLife(grid, rng, tick);
    dragonLife(grid, rng, tick);
    toritoLife(grid, rng, tick);
    wormLife(grid, rng, tick);
    keepAnts(w, grid, rng, bugs, tick, !wet && hour >= 5 && hour < 22);
    keepTermites(w, grid, tick);
  }
  if (tick % 20 === 7 && grid.farm) for (const b of bugs) {                    // saltamontes y orugas se comen los cultivos
    if (b.gone || (b.k !== 'hopper' && b.k !== 'caterpillar') || b.s === 'hop') continue;
    nibbleCrop(grid, Math.floor(b.y) * grid.w + Math.floor(b.x), b.sw ? 0.01 : cropBite(b.k));   // uno suelto muerde de a poco; las que se sueltan en manga arrasan
  }
  if (tick % TICKS_PER_DAY === 2) news = colonyDay(grid, rng, tick) ?? news;
  if (tick % TICKS_PER_DAY === 3) news = antDay(grid, rng, tick) ?? news;
  if (grid.swarmNews) { news = grid.swarmNews; grid.swarmNews = null; }
  if (grid.termiteNews) { news = grid.termiteNews; grid.termiteNews = null; }
  if (bugs.some(b => b.gone)) {
    for (const b of bugs) if (b.gone && !b.pooled) release(w, b);
    grid.bugs = bugs.filter(b => !b.gone);
  }
  return news;
};

// Recorre las flores de a pedazos: néctar que se repone, flores que ya no pueden estar, conteos y muestras al azar.
function flowerPass(grid, rng, tick) {
  const N = grid.w * grid.h, step = Math.ceil(N / 8), from = grid.flowerCursor ?? 0, to = Math.min(N, from + step);
  const acc = grid.flowerAcc ??= { n: 0, bloom: 0, bs: [], grassy: 0, gs: [] };
  const hour = hourOf(tick), sun = hour >= 6 && hour < 20 ? (grid.weather === 'rain' ? 0.5 : 1) : 0;
  for (let i = from; i < to; i++) {
    if (grassy(grid, i)) { acc.grassy++; if (acc.gs.length < 300) acc.gs.push(i); else if (rng() < 0.05) acc.gs[Math.floor(rng() * 300)] = i; }
    const k = grid.flower[i];
    if (!k) { if (grid.farm[i]) grid.nectar[i] = inBloom(grid, i) ? Math.min(100, grid.nectar[i] + Math.round(12 * sun)) : 0; continue; }   // los cultivos en flor también dan
    if (!canFlower(grid, i, k)) { grid.flower[i] = 0; grid.nectar[i] = 0; continue; }
    acc.n++;
    const bl = bloomOf(grid, k);
    if (bl > 0.15) { acc.bloom++; if (acc.bs.length < 300) acc.bs.push(i); else if (rng() < 0.05) acc.bs[Math.floor(rng() * 300)] = i; }
    if (sun && bl > 0) grid.nectar[i] = Math.min(100, grid.nectar[i] + Math.round(12 * bl * sun));
  }
  grid.flowerCursor = to >= N ? 0 : to;
  if (to >= N) {                                                       // vuelta completa: se publican los conteos
    grid.flowerCount = acc.n; grid.blooming = acc.bloom; grid.bloomSample = acc.bs; grid.grassyCount = acc.grassy; grid.grassSample = acc.gs;
    grid.flowerAcc = null;
  }
}
// Los animales que pastan a veces se comen una flor (se borra en la próxima vuelta).
export function grazeFlower(grid, i, rng) { if (grid.flower?.[i] && rng() < 0.004) { grid.flower[i] = 0; grid.nectar[i] = 0; } }

// Cada pocas horas: panales cuyo árbol se taló o se quemó (las abejas se mudan o mueren), semillas al viento.
function hiveCare(grid, rng, tick) {
  let news = null;
  for (const h of grid.hives) {
    if (h.dead || h.kept) continue;                                    // las del colmenar las cuida la aldea (ver releaseKept)
    const i = h.y * grid.w + h.x;
    if (grid.tree[i] && !grid.fire?.[i]) continue;
    h.dead = true;
    if (grid.fire?.[i]) { news = `El fuego quemó ${the(h.name)}`; continue; }
    const to = hiveSpot(grid, rng, h.x, h.y, 2, 16);                 // talaron su árbol: la colonia se muda a otro
    if (to && h.bees >= 4) { const n = newHive(grid, to[0], to[1], rng, 0, 0); n.name = h.name; bindHive(grid, h); bindHive(grid, n); transfer(grid, h, n, Math.round(h.bees * 0.7)); news = `Talaron el árbol ${the(h.name, 'de')}: las abejas se mudaron a otro árbol`; }
    else news = `Talaron el árbol ${the(h.name, 'de')} y las abejas se dispersaron`;
  }
  if (grid.hives.some(h => h.dead)) grid.hives = grid.hives.filter(h => !h.dead);
  if (tick % 500 === 0) for (const i of grid.bloomSample ?? []) {   // semillas que se lleva el viento (más los dientes de león)
    const k = grid.flower[i];
    if (k && rng() < (k === 3 ? 0.06 : 0.012)) seedFlower(grid, rng, i % grid.w, (i / grid.w) | 0, k, 4);
  }
  return news;
}

// Una vez por día: la colonia crece con miel y flores, come de lo guardado y enjambra si está fuerte.
function colonyDay(grid, rng, tick) {
  let news = null;
  for (const h of [...grid.hives]) {
    bindHive(grid, h); h._cause = 'hambre';
    h.honey = Math.max(0, h.honey - 0.03 * h.bees);
    if (h.honey >= 1) h.bees = Math.min(BEES_MAX, h.bees + 1); else h.bees -= 1;
    h.lean = h.honey < 1 ? (h.lean ?? 0) + 1 : 0;                        // días sin miel guardada
    if (!h.kept && h.lean >= 2 && h.bees >= 5) {            // la colonia entera abandona el panal vacío (las exploradoras buscaron un árbol con más flores)
      const to = hiveSpot(grid, rng, h.x, h.y, 12, 45);
      if (to && flowersAround(grid, to[0], to[1], 5) > flowersAround(grid, h.x, h.y, 5) + 2) {
        const n = newHive(grid, to[0], to[1], rng, 0, 0), from = the(h.name, 'de'); bindHive(grid, h); bindHive(grid, n);
        n.name = h.name; transfer(grid, h, n, h.bees); h.dead = true; tallyMove(grid, 'panalSeMuda');
        for (let k = 0; k < 14; k++) if (!leave(n, grid.bugs ??= [], () => ({ s: 'back', x: h.x + 0.5 + rng() * 0.6, y: h.y + 0.6, z: 0.9, extra: true }))) break;   // la nube, de un árbol al otro
        news = `Las abejas ${from} se quedaron sin flores ni miel: la colonia entera se mudó a otro árbol`; continue;
      }
    }
    if (h.bees <= 0) { h.dead = true; news = `Se apagó la colonia ${the(h.name, 'de')}`; continue; }
    if (h.bees >= 26 && h.honey >= 8 && rng() < 0.08 && grid.hives.length < Math.round(mapArea(grid.w, grid.h) / 1500)) {    // enjambre: la mitad se va con la reina vieja a otro árbol
      const ap = emptySkep(grid, h.x, h.y, h.kept ? 2 : 22);             // el apicultor lo junta en un canasto vacío del colmenar
      if (ap) {
        const n = keepColony(grid, ap, 0, 1), [sx, sy, sz] = entrance(grid, h);
        bindHive(grid, n); transfer(grid, h, n, Math.floor(h.bees / 2), false, scoutish); h.honey -= 1;   // las mismas abejas se van con la reina vieja
        for (let k = 0; k < 12; k++) if (!leave(n, grid.bugs ??= [], () => ({ s: 'back', x: sx + rng() * 0.6 - 0.3, y: sy + rng() * 0.4, z: sz + 0.4, extra: true }))) break;   // la nube del enjambre
        news = h.kept ? `Las abejas del colmenar enjambraron y el apicultor las guardó en ${the(n.name)}` : `El apicultor atrapó un enjambre ${the(h.name, 'de')} y lo llevó al colmenar`;
        continue;
      }
      const to = hiveSpot(grid, rng, h.x, h.y, 8, 24);
      if (to) {
        const n = newHive(grid, to[0], to[1], rng, 0, 1);
        bindHive(grid, n); transfer(grid, h, n, Math.floor(h.bees / 2), false, scoutish); h.honey -= 1;
        for (let k = 0; k < 14; k++) if (!leave(n, grid.bugs ??= [], () => ({ s: 'back', x: h.x + 0.8 + rng() * 0.4, y: h.y + 1, z: 0.8, extra: true }))) break;
        news = `Un enjambre dejó ${the(h.name)} y armó ${the(n.name)}`;
      }
    }
  }
  grid.hives = grid.hives.filter(h => !h.dead);
  return news;
}

// Abejas que salen de cada panal: una por cada ~5 "miles" de la colonia (hasta 6), más las que defienden si lo atacan.
// Las abejas y hormigas que entran al panal o al hormiguero no desaparecen: esperan adentro (pool) y la próxima que
// sale es una de ellas, con su carácter y lo que recuerda. Si se murió de vieja adentro, sale su muerte.
const BEE = h => (being({ k: 'bee', sex: 'F', hv: h, s: 'in', t: Math.floor(Math.random() * 200), x: h.x, y: h.y, z: 0, ph: Math.random() * 6, extra: false }));
const ANT = a => (being({ k: 'ant', sex: 'F', s: 'walk', a, p: Math.random(), dir: Math.random() < 0.5 ? 1 : -1, off: (Math.random() - 0.5) * 0.1, carry: false, x: a.x + 0.5, y: a.y + 0.5, z: 0 }));
// (si viene de una partida guardada, son las mismas de antes: unfold)
export const bindHive = (grid, h) => { unfold(h, () => BEE(h)); bindColony(grid, h, 'bees', 'bee', 'hv', BEE); };
export const bindAnthill = (grid, a) => { unfold(a, () => ANT(a)); bindColony(grid, a, 'ants', 'ant', 'a', ANT); };
function keepBees(grid, bugs, tick) {
  const by = new Map();
  for (const b of bugs) if (b.k === 'bee' && !b.sw && !b.extra && !b.gone) { const l = by.get(b.hv) ?? []; l.push(b); by.set(b.hv, l); }
  for (const h of grid.hives) {
    if (h.dead) { disband(grid, h, 'sin colmena'); continue; }
    bindHive(grid, h); crown(h);
    const l = by.get(h) ?? [], want = Math.max(1, Math.min(6, Math.round(h.bees / 5)));
    for (let k = l.length; k < want; k++) if (!leave(h, bugs, () => ({ s: 'in', t: Math.floor(Math.random() * 200), x: h.x, y: h.y, z: 0, extra: false }), forager)) break;   // sale la que más ganas tiene
    for (let k = want; k < l.length; k++) if (l[k].s === 'in') enter(h, l[k]);
    if (h.angry > tick) {
      const guards = bugs.filter(b => b.hv === h && b.s === 'angry').length;
      for (let k = guards; k < Math.min(10, 3 + Math.round(h.bees / 4)); k++) { const [ex, ey, ez] = entrance(grid, h); if (!leave(h, bugs, () => ({ s: 'angry', extra: true, t: 0, x: ex, y: ey, z: ez }), b => defender(b) - 0.12)) break; }   // las guardianas: solo las que se animan
    }
  }
}
// Reacciones cada 10 ticks: los saltamontes escapan de quien se acerca y las gallinas los atrapan; las moscas pudren antes los cadáveres.
function reactions(w, grid, rng, bugs, tick) {
  const near = new Map(), hour = hourOf(tick), night = hour < 6 || hour >= 20;
  for (const e of w.query('Position', 'Species')) {
    if (w.has(e, 'Carcass') || w.get(e, 'Brain')?.inside || w.get(e, 'Brain')?.inDen) continue;
    const p = w.get(e, 'Position'), k = (p.y | 0) * grid.w + (p.x | 0), l = near.get(k);
    if (l) l.push(e); else near.set(k, [e]);
  }
  tearWebs(w, grid, near, tick);
  const flyCount = new Map();
  for (const b of bugs) {
    if (b.k === 'termite' && !b.gone) { termiteSense(w, grid, b, near, tick, night); continue; }
    if (b.k === 'spider') {
      if (!b.gone) spiderSense(w, grid, rng, b, near, tick, night, (e, id, d) => {   // en el suelo, la gallina y el ratón se la comen
        if ((id !== 'chicken' && id !== 'mouse') || w.get(e, 'Brain')?.asleep || d > 0.85 || rng() > 0.4 || (id === 'mouse' && (w.get(e, 'Needs')?.hunger ?? 1) > 0.9) || !pounceOn(w, grid, e, b.x, b.y, tick)) return false;
        die(b, id === 'mouse' ? 'ratón' : 'gallina'); const n = w.get(e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + (id === 'mouse' ? 0.12 : 0.05)); return true;
      });
      continue;
    }
    if (b.s === 'float' || b.net != null || madOf(b, tick)) continue;   // atrapada en el agua: no puede levantar vuelo
    if (b.k === 'fly' && b.home?.t === 'carcass' && !b.gone) flyCount.set(b.home.e, (flyCount.get(b.home.e) ?? 0) + 1);
    else if (b.k === 'maggot' && b.home?.t === 'carcass' && !b.gone && b.s === 'crawl') flyCount.set(b.home.e, (flyCount.get(b.home.e) ?? 0) + 0.3);
    const fly = b.k === 'butterfly' || gnat(b) || b.k === 'dragonfly';
    if ((b.k !== 'hopper' && b.k !== 'cricket' && b.k !== 'caterpillar' && !((b.k === 'isoca' || b.k === 'torito') && !buried(b) && b.s !== 'fly') && !(b.k === 'worm' && !wormIn(b)) && !((b.k === 'maggot' || b.k === 'nymph') && !b.wet) && !(b.k === 'beetle' && !buriedBeetle(b) && !beetleAloft(b)) && !(fly && grounded(b))) || b.gone) continue;
    const bx = b.x | 0, by = b.y | 0;
    const still = b.k === 'beetle' ? (b.s === 'play' ? 0.1 : b.young ? 0.8 : 0.4) : b.lone && gnat(b) && b.s === 'rest' && !b.tired ? 0.25 : 1;   // el caparazón duro se le resbala del pico; el que se hace el muerto casi no llama la atención, y la mosca sola, quieta entre el pasto, tampoco
    let threat = null, who = null, td = 1.3 * (b.mi ? fleeScale(b, tick) : 1);   // el miedoso salta antes; el valiente deja que se acerquen
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const e of near.get((by + dy) * grid.w + bx + dx) ?? []) {
      const p = w.get(e, 'Position'), d = Math.hypot(p.x - b.x, p.y - b.y);
      if (d >= td) continue;
      const saw = b.mi ? notices(w, b, { x: p.x, y: p.y, e }, d, night) : 1;   // solo escapa de lo que vio o sintió venir
      const eid = w.get(e, 'Species').id;
      if (eid === 'chicken' && !w.get(e, 'Brain')?.asleep && d < 0.95 && b.s !== 'hop' && rng() < (b.tired ? 0.85 : (b.k === 'dragonfly' ? 0.06 : fly ? 0.3 : 0.55) * still * (saw ? 0.6 : 1.4)) && pounceOn(w, grid, e, b.x, b.y, tick)) {   // rendido no puede escapar
   // ¡picotazo! (la mariposa a veces se escapa)
        die(b, 'gallina'); const n = w.get(e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + (b.k === 'maggot' ? 0.02 : 0.05));
        threat = null; break;
      }
      // El ratón de campo también come bichos (sobre todo cuando hay pocas semillas): el grillo o la oruga
      // que tiene al lado, de un manotazo. Para un ratón, un grillo es casi media comida del día.
      if (eid === 'mouse' && !fly && b.k !== 'torito' && !w.get(e, 'Brain')?.asleep && d < 0.8 && b.s !== 'hop' && (w.get(e, 'Needs')?.hunger ?? 1) < 0.9
        && rng() < (b.tired ? 0.8 : b.k === 'caterpillar' || b.k === 'maggot' ? 0.6 : 0.35) * still * (saw ? 0.6 : 1.4) && pounceOn(w, grid, e, b.x, b.y, tick)) {
        die(b, 'ratón'); const n = w.get(e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + (b.k === 'maggot' ? 0.04 : b.k === 'caterpillar' ? 0.15 : 0.2));
        threat = null; break;
      }
      if (!saw) continue;
      td = d; threat = p; who = w.get(e, 'Species').id;
    }
    if (!b.gone && threat && b.k !== 'beetle') scared(b, threat.x, threat.y, tick, who, 0.4);
    if (!b.gone && threat && (b.tired || isNumb(b))) { /* rendido: no le dan las alas ni las patas para escapar */ }
    else if (!b.gone && threat && b.k === 'beetle') beetleScare(grid, rng, b, threat, td, who, tick);   // se hace el muerto, vuela o se va (beetles.js)
    else if (!b.gone && threat && gnat(b)) { b.s = 'buzz'; b.t = 0; }   // la mosca posada levanta vuelo
    else if (!b.gone && threat && b.k === 'dragonfly') spook(b, threat);
    else if (!b.gone && threat && (b.k === 'isoca' || b.k === 'torito')) duck(b, threat, tick);
    else if (!b.gone && threat && b.k === 'worm') wormDuck(b, threat, tick);
    else if (!b.gone && threat && fly) { b.s = 'fly'; b.alt = 0.9; b.tx = b.x + (b.x - threat.x) * 4; b.ty = b.y + (b.y - threat.y) * 4; b.f = -1; }   // la mariposa levanta vuelo
    else if (!b.gone && threat && b.s === 'sit' && b.k !== 'caterpillar') hop(grid, rng, b, threat);   // la oruga no puede escapar
  }
  for (const [e, n] of flyCount) { const c = w.get(e, 'Carcass'); if (c) c.rotAt -= n; }   // las moscas y sus larvas aceleran la descomposición
  for (const a of grid.anthills ?? []) {                                // alguien pisó el hormiguero: salen a defenderlo y pican
    for (const e of near.get(a.y * grid.w + a.x) ?? []) {
      a.alarm = tick + 120;
      if (!w.has(e, 'Person')) continue;
      const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
      if (b && tick >= (b.antAt ?? 0)) { b.antAt = tick + 900; floatText(p.x, p.y - 1.3, isTermite(grid, a) ? '¡Termitas!' : '¡Hormigas!', '#ff8a7a'); const hp = w.get(e, 'Health'); hp.hp -= 0.5; }
    }
  }
  for (const b of bugs) {                                               // las gallinas picotean hormigas y termitas del camino
    if ((b.k !== 'ant' && b.k !== 'termite') || b.gone || b.s === 'wing' || b.z > 0.3) continue;
    for (const e of near.get((b.y | 0) * grid.w + (b.x | 0)) ?? []) {
      if (w.get(e, 'Species').id !== 'chicken' || w.get(e, 'Brain')?.asleep || rng() > 0.3) continue;
      const p = w.get(e, 'Position');
      if (Math.hypot(p.x - b.x, p.y - b.y) < 0.6) { die(b, 'gallina'); const n = w.get(e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.01); break; }
    }
  }
}

// El insecto más cercano a (x, y) y qué está haciendo (para la ficha al tocar el mapa).
const DOING = {
  bee: { in: 'adentro del panal', go: 'volando a una flor', sip: 'juntando néctar', back: 'volviendo al panal con néctar', angry: '¡defendiendo el panal!' },
  hopper: { sit: 'comiendo pasto', hop: 'saltando' },
};
export const bugAt = (grid, x, y, r = 0.7) => { const b = bugNear(grid, x, y, r); return b && bugInfo(grid, b); };
export function bugNear(grid, x, y, r = 0.7) {
  let best = null, bd = r;
  for (const b of grid.bugs ?? []) {
    if (b.gone || (b.k === 'bee' && b.s === 'in') || (buried(b) && !hasHill(b)) || (b.k === 'worm' && wormIn(b) && !casts(b))) continue;
    const d = Math.hypot(b.x - x, b.y - b.z - y);
    if (b.k === 'termite' && b.a && d > 0.2) continue;                   // al tocar la torre se elige la torre, salvo que el dedo caiga justo en una
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}
// Qué hace la mariposa, tal cual: solo «tomando néctar» si está posada en una flor y es su hora de volar.
function butterflyDoing(grid, b) {
  const k = b.f >= 0 ? grid.flower[b.f] : 0, fl = b.f >= 0 && !k && inBloom(grid, b.f) ? `las flores de ${CROPS[grid.crop[b.f]].name}` : k ? `${/^(dientes|girasoles|brezos)/.test(FLOWERS[k].name) ? 'los' : 'las'} ${FLOWERS[k].name}` : '';
  const h = hourOf(grid.tickNow ?? 0), wet = grid.weather === 'rain' || grid.weather === 'snow';
  const why = wet ? 'con la lluvia no vuela' : h >= 20 || h < 5 ? 'de noche no vuela'
    : h < 9 && b.idle ? 'espera que el sol la caliente para volar' : b.idle ? 'por hoy ya voló bastante' : '';
  if (coldBug(b)) return coldBug(b);
  if (b.tired) return 'rendida: descansa en el suelo hasta recuperarse';
  if (b.s === 'sit') return why ? `posada${fl ? ` en ${fl}` : ''} con las alas cerradas: ${why}` : fl ? `tomando néctar en ${fl}` : b.srch ? 'descansando al sol: por acá no encontró flores' : 'posada, tomando sol';
  return fl ? `volando a ${fl}` : b.srch ? 'buscando flores' : 'revoloteando';
}
const FLAPS = new Set(['bee', 'butterfly', 'dragonfly']);                  // los que tienen las alas al aire: son lo que se les pega
export function bugInfo(grid, best) {
  if (madOf(best, grid.tickNow ?? 0)) return bugInfo(grid, { ...best, mad: null }).replace(/(<\/strong>)[^·]*/, best.mad.z ? '$1es un zombie: camina lento y muerde al que alcanza ' : '$1fuera de sí: se le tira a todo lo que ve ');
  const go = heedDoing(best); if (go) return bugInfo(grid, { ...best, whisp: null }).replace(/(<\/strong>)[^·]*/, `$1${go} `);
  const em = best.em && tinyText(best, grid.tickNow ?? 0); if (em) return bugInfo(grid, { ...best, em: null }).replace(/(<\/strong>)[^·]*/, `$1${em} `);
  if (best.net != null && best.k !== 'spider') return bugInfo(grid, { ...best, net: null }).replace(/<\/strong>.*?( · |; |$)/, `</strong>${best.wrap ? 'envuelto en seda por una araña' : '¡pegado en una tela de araña! Patalea para soltarse'}$1`);
  if (!gnat(best) && (inWater(best) || best.drying != null)) return bugInfo(grid, { ...best, s: best.k === 'bee' ? 'back' : best.k === 'caterpillar' ? 'crawl' : best.k === 'torito' ? 'still' : best.k === 'beetle' ? 'rest' : best.k === 'ant' || best.k === 'termite' ? 'lost' : 'sit', drying: null }).replace(/<\/strong>.*?( · |;|$)/,
    `</strong>${best.drying != null ? (FLAPS.has(best.k) ? 'salió del agua: se está secando las alas' : 'salió del agua: se está secando') : FLAPS.has(best.k) ? '¡cayó al agua! Tiene las alas pegadas a la superficie y patalea para llegar a la orilla' : best.k === 'termite' ? 'quedó en el agua: flota quieta, sin respirar, hasta que baje' : best.k === 'ant' ? '¡cayó al agua! Rema con las patas para llegar a la orilla' : '¡cayó al agua! Patalea para llegar a la orilla'}$1`);
  if (best.k === 'termite') return termiteInfo(grid, best);
  if (best.k === 'spider') return spiderInfo(grid, best);
  if (best.sw) return swarmInfo(best);
  if (best.k === 'bee') return `<strong>Abeja obrera</strong>${DOING.bee[best.s] ?? ''} · Vive en ${the(best.hv.name)}: junta néctar de las flores para hacer miel; si molestan el panal, pica`;
  if (best.k === 'butterfly') return `<strong>${BUTTERFLIES[best.c].name}</strong>${butterflyDoing(grid, best)} · Toma néctar y de paso poliniza las flores. Vive pocos días; posada, la cazan las ranas, los patos, las gallinas y las golondrinas`;
  if (best.k === 'ant') return best.s === 'wing' ? `<strong>Reina alada</strong>Vuelo nupcial: sale del ${best.a.name} a fundar un hormiguero nuevo`
    : `<strong>Hormiga obrera</strong>Del ${best.a.name} · ${best.s !== 'float' && best.shoreAt != null ? 'en la orilla: el agua le cortó el camino' : best.s === 'lost' ? 'volviendo sola al hormiguero' : best.s === 'swarm' ? '¡defendiendo el hormiguero!' : best.sc ? (best.sc.back ? (best.grub ? 'cazó una larva de mosca y la lleva al nido' : best.sc.found ? 'encontró comida: vuelve dejando rastro' : 'vuelve al nido sin nada') : best.sc.grub ? 'sintió una larva de mosca: va a buscarla' : 'explorando sola, buscando comida') : best.carry ? `llevando ${best.grub ? FOOD_OF.grub : FOOD_OF[best.a.target?.kind] ?? 'comida'} al hormiguero` : best.a.target ? `yendo a buscar ${FOOD_OF[best.a.target.kind]}` : 'explorando'}`;
  if (best.k === 'fly') return `<strong>Mosca</strong>${best.s !== 'float' && coldBug(best) ? coldBug(best) : best.s === 'float' ? '¡cayó al agua! Tiene las alas pegadas a la superficie y patalea para llegar a la orilla' : best.dryAt > (grid.tickNow ?? 0) ? 'salió del agua: se está secando las alas' : best.s === 'rest' ? (grid.weather === 'rain' ? 'escondida de la lluvia' : 'posada, quieta') : best.perch ? 'volando a esconderse' : best.home?.t === 'carcass' ? 'sobre un cadáver: come la carne y pone ahí sus huevos' : best.home?.t === 'herd' ? 'alrededor del ganado: le chupa el sudor y la sangre' : best.home?.t === 'dung' ? 'en una bosta: la chupa y, si es hembra, pone ahí sus huevos' : best.home?.t === 'fruit' ? 'sobre la fruta podrida' : 'buscando algo podrido por el olor'} · Vive pocos días. La cazan las ranas, las golondrinas y los murciélagos; si cae al agua, se la comen los peces`;
  if (best.k === 'worm') return wormText(best);
  if (best.k === 'isoca' || best.k === 'torito') return toritoText(grid, best, grid.tickNow ?? 0);
  if (best.k === 'dragonfly' || best.k === 'nymph') return coldBug(best) && best.k === 'dragonfly' ? `<strong>Libélula</strong>${coldBug(best)}` : dragonText(grid, best, grid.tickNow ?? 0);
  if (best.k === 'mosquito' || best.k === 'wriggler') return best.k === 'mosquito' && best.s !== 'float' && coldBug(best) ? `<strong>Mosquito</strong>${coldBug(best)}` : mosquitoText(grid, best, grid.tickNow ?? 0);
  if (best.k === 'maggot') return maggotText(best, grid.tickNow ?? 0);
  if (best.k === 'beetle') return coldBug(best) ? `<strong>Escarabajo</strong>${coldBug(best)}` : beetleText(best, grid.tickNow ?? 0);
  if (best.k === 'caterpillar') return `<strong>Oruga de ${BUTTERFLIES[best.c ?? 0].name.toLowerCase()}</strong>${best.s === 'pupa' ? 'en su capullo, colgada de un tallo: se está volviendo mariposa' : 'comiendo hojas y pasto'} · En unos días se encierra en un capullo y sale mariposa. Las gallinas y los patos se las comen`;
  if (best.k === 'cricket') return `<strong>Grillo</strong>${isNumb(best) ? coldBug(best) : (best.sing ?? 0) > (grid.tickNow ?? 0) - 200 && best.s === 'sit' ? 'cantando: frota las alas para llamar a las hembras' : best.s === 'hop' ? 'saltando' : 'escondido en el pasto'} · De noche canta y come; lo cazan las gallinas y las ranas`;
  return `<strong>Saltamontes${best.young ? ' (ninfa)' : ''}</strong>${best.cross || isNumb(best) ? coldBug(best) : DOING.hopper[best.s]}${best.cross || isNumb(best) ? '' : ' · si alguien se acerca, salta lejos'}; las gallinas y las ranas se los comen`;
}
export function bugCounts(grid) {
  const c = { bee: 0, butterfly: 0, fly: 0, mosquito: 0, wriggler: 0, hopper: 0, ant: 0, termite: 0, cricket: 0, caterpillar: 0, maggot: 0, beetle: 0, spider: 0, dragonfly: 0, nymph: 0, isoca: 0, torito: 0, worm: 0 };
  for (const b of grid.bugs ?? []) c[b.k]++;
  return c;
}
// Herramientas: soltar mariposas o saltamontes donde se toca.
export function releaseBugs(grid, kind, x, y, tick, rng = Math.random) {
  const bugs = grid.bugs ??= [];
  for (let k = 0; k < (kind === 'butterfly' ? 3 : 5); k++) {
    const bx = x + 0.5 + (rng() - 0.5) * 2, by = y + 0.5 + (rng() - 0.5) * 2;
    if (kind === 'butterfly') bugs.push({ ...MAKE.butterfly(bx, by, null, tick, rng), z: 0.5, s: 'fly', tx: bx + (rng() - 0.5) * 4, ty: by + (rng() - 0.5) * 4, alt: 0.6 });
    else bugs.push({ ...MAKE.hopper(bx, by, null, tick, rng), young: false, out: 1 });
  }
}

// ---- hormigas ----
// Cada hormiguero manda una fila de obreras hasta la comida que encontró (un cadáver, una mata con bayas, flores con néctar
// o semillas por ahí) y la trae al nido: el camino se ve como una hilera que va y viene. Con comida la colonia crece y, una vez por año,
// si están fuertes, sale una reina alada a fundar otro hormiguero.
const ANT_NAMES = ['Hormiguero del Claro', 'Hormiguero Rojo', 'Hormiguero Grande', 'Hormiguero de la Loma', 'Hormiguero del Sendero', 'Hormiguero Viejo',
  'Hormiguero del Prado', 'Hormiguero Arenoso', 'Hormiguero Escondido', 'Hormiguero Negro', 'Hormiguero del Arroyo', 'Hormiguero Bajo', 'Hormiguero del Roble', 'Hormiguero Ruidoso'];
const TERMITE_NAMES = ['Termitero del Llano', 'Termitero Rojo', 'Termitero Alto', 'Termitero de las Acacias', 'Termitero Viejo', 'Termitero Torcido', 'Termitero del Baobab', 'Termitero Solo', 'Termitero del Pastizal', 'Termitero de Barro', 'Termitero de la Sombra', 'Termitero Grande'];
const FOOD_OF = { grub: 'una larva de mosca', carcass: 'carne de un cadáver', berries: 'bayas', nectar: 'néctar', seeds: 'semillas' };
export const ANTS_MAX = 40;
export const anthillAt = (grid, x, y) => (grid.anthills ?? []).find(a => a.x === x && a.y === y) ?? (grid.anthills ?? []).find(a => a.x === x && a.y === y + 1 && !a.dead && isTermite(grid, a)) ?? null;   // la torre del termitero tapa también la casilla de atrás
const mound = a => [a.x + 0.5, a.y + 0.55];
export function newAnthill(grid, x, y, ants, food, sp = isTermite(grid, { x, y }) ? 'termite' : 'ant') {   // en la sabana son termitas
  const used = new Set((grid.anthills ?? []).map(a => a.name));
  const T = sp === 'termite';
  const a = { x, y, sp, name: (T ? TERMITE_NAMES : ANT_NAMES).find(n => !used.has(n)) ?? `${T ? 'Termitero' : 'Hormiguero'} ${(grid.anthills?.length ?? 0) + 1}`, ants, food, alarm: 0, target: null, retarget: 0 };
  (grid.anthills ??= []).push(a);
  if (grid.flower?.[y * grid.w + x]) { grid.flower[y * grid.w + x] = 0; grid.nectar[y * grid.w + x] = 0; }
  return a;
}
export function initAnthills(grid) {
  const { w: W, h: H } = grid, seed = grid.map.seed ?? 0, want = Math.max(4, Math.round(mapArea(W, H) / 1400)), cand = [];
  grid.anthills = [];
  for (let y = 2; y < H - 2; y++) for (let x = 2; x < W - 2; x++) {
    const r = hash(x, y, seed + 840);
    if (r < 0.03 && antSpot(grid, x, y) && clearing(grid, x, y) && offTrunk(grid, x, y)) cand.push([x, y, r]);
  }
  cand.sort((a, b) => hash(a[0], a[1], seed + 841) - hash(b[0], b[1], seed + 841));
  for (const [x, y] of cand) {
    if (grid.anthills.length >= want) break;
    if (grid.anthills.some(a => Math.hypot(a.x - x, a.y - y) < 9)) continue;
    newAnthill(grid, x, y, 10 + Math.floor(hash(x, y, seed + 842) * 20), 3 + Math.floor(hash(x, y, seed + 843) * 5));
  }
  const plain = grid.map.painted?.includes(B.savanna) ? cand2(grid, seed) : [];   // la sabana tiene los suyos aparte, a distancias parejas
  let n = 0;
  for (const [x, y] of plain) {
    if (n >= 9) break;
    if (grid.anthills.some(a => Math.hypot(a.x - x, a.y - y) < TERMITE_GAP)) continue;
    newAnthill(grid, x, y, 14 + Math.floor(hash(x, y, seed + 842) * 20), 6); n++;
  }
  return grid.anthills;
}
// El termitero es una torre: con un árbol pegado atrás parece la base del tronco, y con uno adelante queda tapado.
function offTrunk(grid, x, y) {
  if (!isTermite(grid, { x, y })) return true;
  for (let dy = -3; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(x + dx, y + dy) && grid.tree[(y + dy) * grid.w + x + dx]) return false;
  return true;
}
function cand2(grid, seed) {
  const out = [];
  for (let y = 2; y < grid.h - 2; y++) for (let x = 2; x < grid.w - 2; x++) if (grid.map.painted[y * grid.w + x] === B.savanna && isTermite(grid, { x, y }) && antSpot(grid, x, y) && clearing(grid, x, y) && offTrunk(grid, x, y)) out.push([x, y]);
  return out.sort((a, b) => hash(a[0], a[1], seed + 844) - hash(b[0], b[1], seed + 844));
}
// Hormiguero puesto a mano: en la casilla tocada o en la tierra limpia más cercana.
export function placeAnthill(grid, x, y) {
  let at = antSpotNear(grid, x, y);
  for (let r = 12; !at && r < Math.max(grid.w, grid.h) * 2; r *= 2) at = antSpotNear(grid, x, y, r);   // la reina alada vuela hasta la tierra buena más cercana
  return at ? newAnthill(grid, at[0], at[1], 12, 3, 'ant') : null;
}
// Termitero puesto a mano: una colonia joven, con su reina y su rey.
export function placeMound(grid, x, y) {
  let at = antSpotNear(grid, x, y);
  for (let r = 12; !at && r < Math.max(grid.w, grid.h) * 2; r *= 2) at = antSpotNear(grid, x, y, r);
  return at ? newAnthill(grid, at[0], at[1], 14, 6, 'termite') : null;
}
export function anthillText(a, termite = false) {
  const doing = termite ? moundDoing(a) : a.target ? `llevando ${FOOD_OF[a.target.kind]} al nido` : 'adentro, sin salir';
  return `<b>${a.name}</b> (${Math.round(a.ants)} ${termite ? 'termitas' : 'hormigas'} · ${doing} · comida guardada ${Math.floor(a.food)})`;
}
// Lo que encuentra una exploradora donde está parada (un paso alrededor), y qué vale más.
const RICH = { seeds: 0, nectar: 1, berries: 2, grub: 2, carcass: 3 };
function foodAt(w, grid, x, y) {
  for (const e of w.query('Carcass', 'Position')) { const p = w.get(e, 'Position'); if (Math.hypot(p.x - x, p.y - y) < 3 && w.get(e, 'Carcass').meat > 1) return { kind: 'carcass', e, x: p.x, y: p.y }; }
  const g = looseGrub(grid, x, y, 1.8); if (g) return { kind: 'grub', b: g, x: g.x, y: g.y };
  let nectar = null;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const tx = Math.floor(x) + dx, ty = Math.floor(y) + dy; if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx;
    if (grid.berries[i] >= 1) return { kind: 'berries', i, x: tx + 0.5, y: ty + 0.7 };
    if (grid.flower[i] && grid.nectar[i] >= 20) nectar = { kind: 'nectar', i, x: tx + 0.5, y: ty + 0.6 };
  }
  return nectar;
}
// Sin rastro que seguir, la fila junta semillas por ahí; lo rico lo encuentran las exploradoras (ai/critter-ethology.js).
function antTarget(w, grid, rng, a) {
  const [mx, my] = mound(a);
  for (let k = 0; k < 8; k++) {                                          // salen a juntar semillas por ahí
    const ang = rng() * 6.283, r = 2 + rng() * 3, x = mx + Math.cos(ang) * r, y = my + Math.sin(ang) * r;
    if (grid.inside(x | 0, y | 0) && grid.map.bio[(y | 0) * grid.w + (x | 0)] >= FIRST_LAND && !(grid.lakeId?.[(y | 0) * grid.w + (x | 0)] >= 0)) return { kind: 'seeds', x, y };
  }
  return null;
}
// ¿Sigue habiendo comida donde iban?
function targetAlive(w, grid, t) {
  if (!t) return false;
  if (t.kind === 'carcass') { if (!w.has(t.e, 'Carcass')) return false; const p = w.get(t.e, 'Position'); t.x = p.x; t.y = p.y; return w.get(t.e, 'Carcass').meat > 1; }
  if (t.kind === 'grub') { t.x = t.b.x; t.y = t.b.y; return !t.b.gone && !t.b.aloft; }
  if (t.kind === 'berries') return grid.berries[t.i] >= 1;
  if (t.kind === 'nectar') return grid.nectar[t.i] > 0 && !!grid.flower[t.i];
  return true;
}
// La exploradora que siente una larva o una pupa suelta: va, la agarra y la carga al nido. Si al lado había más, avisa y van las otras.
function antHunt(grid, b, a, mx, my, tick) {
  const S = b.sc;
  if (S.back) { if (b.grub && Math.hypot(b.x - mx, b.y - my) < 0.06) { a.food = Math.min(30, a.food + 0.05); b.grub = b.carry = false; } return false; }
  if (!S.grub && (tick + Math.floor((b.x + b.y) * 50)) % 20 === 0) S.grub = looseGrub(grid, b.x, b.y, 2.2);
  const g = S.grub; if (!g) return false;
  if (g.gone || g.aloft || g.wet || Math.hypot(g.x - b.x, g.y - b.y) > 3.5) { S.grub = null; return false; }
  if (!fly(b, g.x, g.y, 0, 0.03)) return true;
  die(g, 'hormiga'); b.grub = b.carry = true; S.grub = null; S.back = true;
  const o = looseGrub(grid, b.x, b.y, 1.8); S.found = o ? { kind: 'grub', b: o, x: o.x, y: o.y } : null;
  return true;
}
const antHour = (b, tick) => ownHours(b, { hour: hourOf(tick) }, 6, 21);
function antStep(w, grid, rng, b, tick) {
  const a = b.a;
  if (a.dead) { die(b, 'sin hormiguero'); return; }
  const [mx, my] = mound(a);
  if (b.s === 'wing') { b.z += 0.03; b.x += b.vx; b.y -= 0.01; if (--b.t <= 0) die(b, 'vuelo nupcial'); return; }
  if (b.s === 'swarm') {                                                 // defensa: corren en todas direcciones alrededor del nido
    if (a.alarm <= tick) { enter(a, b); return; }                       // vuelven a entrar
    if (--b.t <= 0) { b.t = 3 + Math.floor(rng() * 6); b.tx = mx + (rng() - 0.5) * 1.6; b.ty = my + (rng() - 0.5) * 1.1; }
    fly(b, b.tx ?? mx, b.ty ?? my, 0, 0.04);
    return;
  }
  if (b.s === 'lost') { b.z = 0; if (stepDry(grid, b, mx, my, 0.03, tick)) { b.s = 'walk'; b.p = 0; b.dir = -1; } return; }   // la dejaron lejos, o la hilera pasa por otro lado: vuelve sola a su hormiguero
  if (b.sc && antHunt(grid, b, a, mx, my, tick)) return;
  if (b.sc) { scoutStep(grid, rng, b, a, [mx, my], tick, (x, y) => foodAt(w, grid, x, y), (f, t) => f && (!t || t.kind === 'seeds' || RICH[f.kind] > RICH[t.kind] || (a.trail ?? 0) < 0.1)); return; }
  const t = a.target, way = trailOf(grid, a, mx, my, tick);
  if (b.p > 0 && b.way != null && b.way !== (way?.v ?? -1) && Math.hypot(b.x - mx, b.y - my) > 0.3) { b.s = 'lost'; b.way = undefined; b.via = null; return; }   // ya no hay hilera, o va por otro lado
  b.way = way?.v ?? -1;
  if (!way) { b.dir = -1; b.p = Math.max(0, b.p - 0.05); }
  else {
    const dist = Math.max(1, way.L);
    b.p += b.dir * 0.018 / dist;
    if (b.p >= 1) {                                                      // llegó a la comida: carga un pedacito
      b.p = 1; b.dir = -1; b.carry = true; b.grub = false;
      if (t.kind === 'carcass' && w.has(t.e, 'Carcass')) { if (rng() < 0.6 && antTakes(grid, t.e, rng)) b.grub = true; else { const c = w.get(t.e, 'Carcass'); c.meat -= 0.03; c.rotAt -= 2; } }   // de la carne se lleva las larvas y los huevos de mosca, que son más tiernos
      else if (t.kind === 'grub') { if (t.b.gone || t.b.wet || t.b.aloft) b.carry = false; else { die(t.b, 'hormiga'); b.grub = true; } }
      else if (t.kind === 'berries') grid.berries[t.i] = Math.max(0, grid.berries[t.i] - 0.015);
      else if (t.kind === 'nectar') grid.nectar[t.i] = Math.max(0, grid.nectar[t.i] - 1);
    } else if (b.p <= 0 && b.dir < 0) {                                  // de vuelta en el nido
      b.p = 0; b.dir = 1;
      if (b.carry) { a.food = Math.min(30, a.food + (b.grub ? 0.05 : t.kind === 'seeds' ? 0.004 : 0.012)); b.carry = b.grub = false; a.trail = Math.min(1, (a.trail ?? 0) + 0.035); }   // la que vuelve cargada refuerza el rastro
      if (!antHour(b, tick) || forager(b) < 0.3) { enter(a, b); return; }   // por hoy tuvo bastante: se queda adentro y sale otra
    }
  }
  if (!way) { b.x = mx; b.y = my; b.z = 0; return; }
  const s = Math.max(0, b.p) * way.L, [x, y, ux, uy] = along(way, s), wave = Math.sin(s * 2.2 + a.x * 1.3) * 0.16 + b.off + b.dir * 0.04, wet = waterAt(grid, x - uy * wave, y + ux * wave) && !waterAt(grid, x, y);   // la hilera serpentea y las que vuelven van al costado
  b.x = wet ? x : x - uy * wave; b.y = wet ? y : y + ux * wave; b.z = 0;  // (pegada a la orilla, va derechita para no pisar el agua)
}
// Cada pocas horas: a dónde van las filas y cuántas hormigas andan afuera (de noche o con lluvia, ninguna).
function keepAnts(w, grid, rng, bugs, tick, active) {
  const by = new Map();
  for (const b of bugs) if (b.k === 'ant' && (b.s === 'walk' || b.s === 'lost') && !b.gone) { const l = by.get(b.a) ?? []; l.push(b); by.set(b.a, l); }
  for (const a of grid.anthills) {
    if (a.dead) { disband(grid, a, a.flooded ? 'inundación' : 'sin hormiguero'); continue; }
    a.sp ??= isTermite(grid, a) ? 'termite' : 'ant';                     // partidas de antes: según dónde está
    if (a.sp === 'termite') continue;                                    // las termitas se manejan solas (termites.js)
    bindAnthill(grid, a); crown(a);
    const l = by.get(a) ?? [];
    if (!active) { a.target = null; continue; }                          // se meten (las que están afuera vuelven solas)
    if (!targetAlive(w, grid, a.target) || tick >= a.retarget || !trailOf(grid, a, ...mound(a), tick)) { a.target = antTarget(w, grid, rng, a); a.trail = 0; a.retarget = tick + 600 + Math.floor(rng() * 600); if (!trailOf(grid, a, ...mound(a), tick)) a.target = null; }   // con agua en el medio y sin vuelta, otro lado
    if (!a.target) { a.retarget = tick; continue; }                      // no hay nada para traer cerca: prueban en un rato
    a.trail = Math.max(0, (a.trail ?? 0) - 0.02);                        // el rastro se evapora si nadie lo refuerza
    const full = Math.max(4, Math.min(18, Math.round(a.ants / 2))), want = Math.max(Math.min(6, full), Math.round(full * (a.target.kind === 'seeds' ? 0.6 : 0.45 + 0.55 * a.trail)));   // con mucho rastro salen muchas más
    let sc = l.filter(b => b.sc).length;
    for (const b of l.toSorted((p, q) => scoutish(q) - scoutish(p))) if (sc < Math.min(3, 1 + (a.ants / 15 | 0)) && !b.sc && b.s === 'walk' && b.p <= 0.05 && !b.carry) { b.sc = { legs: 14 + Math.floor(rng() * 14) }; b.x = a.x + 0.5; b.y = a.y + 0.6; sc++; }   // las más curiosas salen a explorar
    for (let k = l.length; k < Math.min(want, l.length + 3); k++) if (!leave(a, bugs, () => ({ s: 'walk', p: -0.05 * (k - l.length), dir: 1, off: (rng() - 0.5) * 0.1, carry: false, x: a.x + 0.5, y: a.y + 0.5, z: 0 }), b => (antHour(b, tick) && forager(b) > 0.3 ? forager(b) : 0))) break;   // salen por la boca, de a pocas, las que más ganas tienen
    for (let k = want; k < l.length; k++) if (l[k].s === 'walk' && !l[k].sc && Math.hypot(l[k].x - a.x - 0.5, l[k].y - a.y - 0.55) < 0.6) enter(a, l[k]);   // sobran: entran las que ya están en la puerta
    if (a.alarm > tick && !bugs.some(b => b.a === a && b.s === 'swarm')) for (let k = 0; k < 10; k++) { const [mx, my] = mound(a); if (!leave(a, bugs, () => ({ s: 'swarm', x: mx, y: my, z: 0, t: 0 }), b => defender(b) - 0.12)) break; }   // salen a defender las que se animan
  }
  for (const b of bugs) if (b.k === 'ant' && b.s === 'walk' && !b.gone && !b.a.target && (b.sc ? Math.hypot(b.x - b.a.x - 0.5, b.y - b.a.y - 0.55) < 0.6 : b.p <= 0)) enter(b.a, b); else if (b.k === 'ant' && b.s === 'walk' && !b.gone && !b.a.target && b.sc && !b.sc.back) { b.sc.back = true; b.sc.found = null; }   // las que llegaron al nido entran
}
// Se comieron hormigas de este hormiguero (gallinas, el oso hormiguero): si no queda ninguna, el hormiguero se muere.
export function antEaten(a, n, cause = 'oso hormiguero') {
  if (a.dead) return true;
  if (n >= 1 && a._m) { a._cause = cause; a.ants = a.ants - Math.round(n); a._cause = null; }   // las de adentro que alcanzó con la lengua
  if (a.ants <= 0) { a.dead = true; a.eaten = true; return true; }
  return false;
}
// Una vez por día: comen de lo guardado, crecen, mueren de hambre, y de vez en cuando sale el vuelo nupcial.
function antDay(grid, rng, tick) {
  let news = null;
  for (const a of [...grid.anthills]) {
    const i = a.y * grid.w + a.x;
    if (!antSoil(grid, i)) { a.dead = true; continue; }   // le construyeron, araron o inundaron encima
    if (isTermite(grid, a)) { news = termiteDay(grid, a, tick) ?? news; continue; }
    bindAnthill(grid, a); a._cause = 'hambre';
    if (a.open != null && tick - a.open > 0.8 * TICKS_PER_DAY) { a.open = null; a.side = 0; }   // taparon el boquete (ai/aardvarks.js)
    a.food -= a.ants * 0.011;
    if (a.food < 0) { a.food = 0; a.ants -= 3; } else if (a.food >= 0.5 + a.ants * 0.05) a.ants = Math.min(ANTS_MAX, a.ants + 2);
    if (a.ants <= 0) { a.dead = true; continue; }
    a.lean = a.food <= 0 ? (a.lean ?? 0) + 1 : 0;
    if (a.lean >= 2 && a.ants >= 6) {                                     // sin semillas alrededor: las obreras cargan a la reina y a las crías y hacen otro hormiguero
      const near = (x, y) => { let s = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (grid.inside(x + dx, y + dy)) s += grid.grass[(y + dy) * grid.w + x + dx] ?? 0; return s; };
      let to = null, bs = near(a.x, a.y) + 4;
      for (let k = 0; k < 30; k++) {
        const ang = rng() * 6.283, r = 8 + rng() * 14, x = Math.round(a.x + Math.cos(ang) * r), y = Math.round(a.y + Math.sin(ang) * r);
        if (!antSpot(grid, x, y) || !clearing(grid, x, y) || !lineDry(grid, a.x + 0.5, a.y + 0.5, x + 0.5, y + 0.5) || grid.anthills.some(o => Math.hypot(o.x - x, o.y - y) < 5)) continue;
        const s = near(x, y); if (s > bs) { bs = s; to = [x, y]; }
      }
      if (to) {
        const n = newAnthill(grid, to[0], to[1], 0, 0, 'ant'); bindAnthill(grid, n); n.name = a.name; transfer(grid, a, n, a.ants); a.dead = true; tallyMove(grid, 'hormigasSeMudan');
        news = `Las hormigas del ${a.name} no encontraban comida: se mudaron todas y cavaron otro hormiguero`; continue;
      }
    }
    if (a.ants >= 24 && a.food >= 3 && rng() < 0.1 && grid.anthills.length < Math.round(mapArea(grid.w, grid.h) / 900)) {
      for (let k = 0; k < 6; k++) {
        const ang = rng() * 6.283, r = 4 + rng() * 10, x = Math.round(a.x + Math.cos(ang) * r), y = Math.round(a.y + Math.sin(ang) * r);
        if (!antSpot(grid, x, y) || !clearing(grid, x, y) || !offTrunk(grid, x, y) || grid.anthills.some(o => Math.hypot(o.x - x, o.y - y) < 5)) continue;
        const n = newAnthill(grid, x, y, 0, 1, 'ant'); bindAnthill(grid, n); transfer(grid, a, n, 6, true, scoutish); a.food -= 2;   // la reina nueva y sus primeras obreras (de las de acá)
        for (let q = 0; q < 8; q++) if (!leave(a, grid.bugs ??= [], () => ({ s: 'wing', x: a.x + 0.3 + rng() * 0.4, y: a.y + 0.5, z: 0.1, vx: (rng() - 0.5) * 0.04, t: 80 + Math.floor(rng() * 60) }))) break;   // machos y reinas aladas del vuelo
        news = `Vuelo nupcial: una reina alada del ${a.name} fundó el ${n.name}`;
        break;
      }
    }
  }
  for (const a of grid.anthills) if (a.dead) disband(grid, a, a.flooded ? 'inundación' : 'sin hormiguero');
  grid.anthills = grid.anthills.filter(a => !a.dead);
  if (!grid.lifeless && grid.map.painted?.includes(B.savanna) && grid.anthills.filter(a => isTermite(grid, a)).length < 10) {   // en la sabana que no tiene (recién puesta con el pincel), llega volando una pareja
    for (let k = 0; k < 400; k++) {
      const x = 2 + Math.floor(rng() * (grid.w - 4)), y = 2 + Math.floor(rng() * (grid.h - 4));
      if (grid.map.painted[y * grid.w + x] !== B.savanna || !isTermite(grid, { x, y }) || !antSpot(grid, x, y) || !clearing(grid, x, y) || grid.anthills.some(a => Math.hypot(a.x - x, a.y - y) < TERMITE_GAP)) continue;
      const n = newAnthill(grid, x, y, 2, 3, 'termite'); n.founded = tick; news ??= `Una pareja de termitas llegó volando y fundó el ${n.name}`; break;
    }
  }
  return news;
}
