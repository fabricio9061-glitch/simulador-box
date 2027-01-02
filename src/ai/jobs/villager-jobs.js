import { gameMark } from '../../world/cave-art.js?v=942';
import { inBed } from '../../systems/reproduction.js';
import { holds, newSeek, spot, whereNow } from '../seek.js';
import { hunted } from '../../world/aims.js?v=942';
import { count } from '../ethology.js';
import { RESTED } from '../sleep.js';
import { sleepy } from '../bedtime.js';
import { award, spooked } from '../../world/renown.js?v=942';
// Tareas de los aldeanos: recolectar bayas, llevarlas al almacén, comer y dormir en su choza.
import { forceOf } from '../../world/mettle.js?v=942';
import { feel } from '../../world/feelings.js';
import { RACE_ARMS } from '../../data/race-arms.js?v=942';
import { armoryOf } from '../../world/race-army.js?v=942';
import { holdsLine } from '../../world/own-call.js?v=942';
import { raceArmOf, smashed, sweep, volley } from '../../world/race-strike.js?v=942';
import { lancer } from '../../world/armed.js';
import { goFront, startVisit } from '../doorway.js?v=942';
import { doorFor, homeFood, homeOfOne, keep, knock, loadUp, stopAt, supplyFor } from '../../world/pantry.js?v=942';
import { atHomeDoor, entersHomes, homeFirst, pickHome, roomIn, sackHome, whoseHome } from '../../world/sack-homes.js?v=942';
import { trophy } from '../../world/orc-folk.js?v=942';
import { townKnows, tryLore } from '../../world/race-lore.js?v=942';
import { riding } from '../../world/shark-boat.js?v=942';
import { good, luckOf } from '../../world/luck.js';
import { raised, diggers, digWith, gaveHand } from '../../world/together.js?v=942';
import { GOOD_FOODS, GOOD_ONE, GOOD_COLOR, PLANTS, CROPS, REMEDY_TEXT } from '../../data/harvest.js';
import { findHarvest, plantOf, plantIt, cropFor, remedyFor } from '../../world/harvest.js';
import { closeIn, besideLive, bodyFood, bushFood, treeFood, spotFood } from '../reach.js';
import { findPath } from '../pathfinding.js';
import { taste } from '../diet.js';
import { HUMAN_FOODS } from '../social.js';
import { DRY_MEATS, RAW_MEATS, isMeat, isRaw, meatOf } from '../../data/meats.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { fieldOwner, FARM, farmWork, yieldOf, zoneFarm } from '../../world/farm.js';
import { cutTree, plantSpot, plantTree, uprootStump } from '../../world/trees.js';
import { dirty, planClear } from '../../world/clearing.js?v=942';
import { bushSpot, plantBush } from '../../world/in-the-way.js?v=942';
import { dungOf } from '../../world/rot.js';
import { penWithRoom, penOf, pensOf } from '../../world/ranch.js?v=942';
import { claimTrough, freeTrough, keepLoad, loadOf, lowTrough, munchOf, pourIn, troughAt, troughSpot } from '../../world/troughs.js';
import { toTrough } from './pen-jobs.js';
import { lifeStage, displayName } from '../../entities/spawn.js';
import { upgradeMissing, finishUpgrade } from '../../world/housing.js';
import { potteryOut, upgradeOf } from '../../world/pottery.js';
import { BOATS, fishes, shoreSpot, seaSpot, nextCast, waterNav, makeBoat, rescueStranded, takeFish } from '../../world/fishing.js';
import { floatText as fxText, burst } from '../../core/fx.js';
const floatText = (x, y, text, color) => fxText(x, y, text, color, 'people');   // textos de la gente: se ven con cualquier zoom
import { dropScrap } from '../pets.js?v=942';
import { headHome, walkHome, beside, homeOf, toLean, toMate } from '../bedtime.js';
import { leanOf } from '../../world/lean-to.js?v=942';
import { dryFor } from '../dry-bed.js';
import { dangerAt } from '../../world/danger.js';
import { covered, mayEscort, pull } from '../../world/outing.js?v=942';
import { confront, nearWard } from '../../world/watch.js?v=942';
import { practice, pace, skill } from '../../world/skills.js';
import { plumpOf } from '../../world/reserves.js';
import { bandOf, canJoin, lastSeen, leftOn, pickPrey, quarryOf, hasSpear, sparesFor, pierced, hitChance, spearDamage, SPEAR_USES, THROW, SMALL_GAME, partsOf, PART_ORDER } from '../../world/hunting.js';
import { opinion, bond, FOE } from '../../world/social.js';
import { dropPoint } from '../../world/stockpile.js';
import { memorialOf } from '../../world/memorial.js';
import { nameOf } from '../../world/family.js';
import { newsHunt } from '../../world/tidings.js?v=942';
import { patientFor, DISEASES } from '../../world/disease.js';
import { goesApart, plagued } from '../../world/plague.js';
import { clearSpot } from './plague-jobs.js';
import { BREAKS, ate, moodOf } from '../../world/stress.js';
import { factionOf } from '../../world/kingdoms.js';
import { blow, swing, wrong, rageArm, rampage } from '../../world/brawl.js?v=942';
import { mindOf, stillHot } from '../mind.js';
import { wokenBy } from '../noise-wake.js';
import { liking } from '../kith.js';
import { RANGE, bowReady, canShoot, wantsGear, gearUp, takeNet, castNet, hasTackle, takeTackle, ROD_USES, hasKnife, wearKnife, aim, shotLands, bowOdds, arrowDamage, pullArrows } from '../../world/bow.js?v=942';
import { nearestFire } from '../../world/fire.js';
import { mineOre } from '../../world/ores.js';
import { coalForge } from '../../world/coal-mine.js';
import { digQuarry, foundNone, tookSome, stoneStock } from '../../world/quarry.js?v=942';
import { HOES, hoeOf, canTill, takeHoe, returnHoe, keepMadeHoe } from '../../world/hoe.js';
import { grabBasket, unloaded, keepBasket } from '../../world/basket.js?v=942';
import { hiveForHarvest, honeyToTake, pestAt, stirHive } from '../../world/insects.js';
import { die } from '../../world/critter-mind.js';
const tileMid = (grid, i, dy = 0.4) => [i % grid.w + 0.5, ((i / grid.w) | 0) + dy];
const ITEM_COLOR = { mead: '#f2b632', beer: '#e8c070', honey: '#f2b632', wood: '#e2b77a', stone: '#d5d9e0', wheat: '#f2d27a', milk: '#f4f1ea', wool: '#f4f1ea', fish: '#9fd7ff', bread: '#f2c94c', ...GOOD_COLOR };
const ONE = { uhorn: 'cuerno de unicornio', axe: 'hacha', pick: 'pico', saxe: 'hacha de piedra', spick: 'pico de piedra', hoe: 'azada de piedra', bhoe: 'azada de hueso', whoe: 'azada de madera', ihoe: 'azada de hierro', egg: 'huevo', spear: 'lanza', knife: 'cuchillo', bow: 'arco', arrow: 'flecha', net: 'red', rod: 'caña de pescar', basket: 'cesta', bones: 'hueso', feather: 'pluma', coat: 'abrigo', ...GOOD_ONE };
const nItem = (n, k) => `${n} ${isMeat(k) ? 'de ' : ''}${(n === 1 && ONE[k]) || ITEM_NAMES[k] || k}`;
const plus = (x, y, n, item) => floatText(x, y, `+${n} ${(n === 1 && ONE[item]) || ITEM_NAMES[item] || item}`, ITEM_COLOR[item]);
import { grabAt } from '../../world/encroach.js?v=942';
import { findFlesh, keepFlesh, luresHome } from '../../world/unicorn-curse.js?v=942';
import { uniSlain } from '../../world/unicorn-folk.js?v=942';
import { respect, coveted, goAbroad, tookAbroad, trackAbroad, abroadText, foreignAt, toMark, mark } from '../../world/claims.js?v=942';
import { goForTool, toolStep } from './tool-trip.js?v=942';
import { RECIPES, TOOL_FOR, toolSpeed, wearTool, wantedRecipe, breadGoal } from '../../world/workshops.js?v=942';
import { guardHit, nextArm, SHIELD } from '../../world/shield.js';
import { attackOf, defenseOf, hostilesNear, GUARD_RADIUS, giveUp, yielded } from '../../world/military.js';
import { bite, deposit, doorDeal, eased, reach as foodAt, grainBack, grainOf, owedLoaves } from '../../world/economy.js?v=942';
import { hotNow } from '../../world/climate.js';
import { pickUp, toss, tossLands, pelt } from '../../world/spear.js?v=942';
import { armKind, armReach, blowNow, engage, jolt } from '../../world/melee.js?v=942';
import { inTown, sendOff, stillFoe, struckBy, warWith } from '../../world/invaders.js?v=942';
import { offHours } from '../../world/watch.js?v=942';
import { KINDS, ITEM_NAMES, RESOURCES, findResource, finishPlan, bigKind, demand, BUILD } from '../../world/build.js';

export const FOODS = { berries: 0.12, wheat: 0.16, milk: 0.14, meat: 0.22, egg: 0.12, bread: 0.3, fish: 0.18, honey: 0.2, fat: 0.28, ...GOOD_FOODS };   // grasa: llena mucho y no se echa a perder
const EAT_ORDER = ['glow', 'shroom', 'fish', 'meat', 'milk', 'egg', 'cherry', 'banana', 'bread', 'pitaya', 'tuna', 'berries', 'orange', 'cabbage', 'apple', 'squash', 'carrot', 'coconut', 'biznaga', 'baobab', 'walnut', 'date', 'pea', 'dfish', 'dmeat', 'bean', 'honey', 'oil', 'fat', 'wheat'];   // primero lo que se echa a perder; el trigo queda para las vacas   // cuánto quita el hambre cada unidad
const EAT_TURN = EAT_ORDER.flatMap(f => (f === 'meat' ? RAW_MEATS : f === 'dmeat' ? DRY_MEATS : [f]).map(k => [k, f]));   // todas las carnes frescas tienen el mismo turno, y las secas también: entre ellas elige el gusto
const WORK_TICKS = { till: 40, sow: 20, harvest: 30 };
const SHEAF = 8;                                                                 // lo que da una casilla de trigo: 6 de grano y 2 semillas
// Lo segado se ata en gavillas y se lleva abrazado: al que cosecha le entran tres casillas más que en la bolsa. Antes cada casilla era un viaje entero
// al almacén, así que maduraban 17 por día, juntaban 5 y el resto se pudría con el almacén vacío.
const BUNDLE = 3 * SHEAF, reach = inv => inv.cap + BUNDLE - total(inv);
const tieUp = (inv, k, n) => { const cap = inv.cap; inv.cap = cap + BUNDLE; const got = put(inv, k, n); inv.cap = cap; return got; };
// Vacía la bolsa en el almacén.
// El granero del pueblo, si lo hay y está en pie. La cuenta de lo guardado es una sola (la del almacén): acá se decide por qué puerta entra y sale la comida.
const granaryOf = (w, v) => (v?.granary != null && w.get(v.granary, 'Structure')?.kind === 'granary' ? v.granary : null);
const isFood = k => FOODS[k] != null || k === 'wheat' || k === 'seeds' || k === 'vseeds';
export const seedsIn = inv => countOf(inv, 'seeds') + countOf(inv, 'vseeds');   // de trigo y de huerta
const mostlyFood = inv => { let n = 0; for (const [k, q] of Object.entries(inv?.items ?? {})) if (q > 0) n += isFood(k) ? q : -q; return n > 0; };
function unload(ctx, e, st) {
  const { w, grid } = ctx, inv = w.get(e, 'Inventory'), store = w.get(st, 'Inventory'), n = total(inv), left = {};
  for (const item of Object.keys(inv.items)) left[item] = put(store, item, take(inv, item, countOf(inv, item)));
  if (ctx.village?.storage === st) { deposit(w, ctx.village, e, left, ctx.tick); doorDeal(ctx, e); }   // queda a su nombre, y si hay alguien cerca se cambian algo (world/economy.js)
  unloaded(w, e, n, store, grid);                                              // se gasta la cesta, o agarra una si la necesita
}
// Cuántas tandas de pan hace en un viaje: lo que puede abrazar, sin pasarse de lo que hay ni de lo que hace falta. Nadie prende el horno para dos panes.
// Cada tanda de más lleva un tercio de la primera: el molino muele solo y el horno ya está caliente.
const LOTS = 6, MORE = 0.35;
const batches = (store, inv, adults) => { const c = RECIPES.bread; return Math.max(1, Math.min(LOTS, Math.floor(reach(inv) / c.cost.wheat), Math.floor(countOf(store, 'wheat') / c.cost.wheat), Math.ceil((breadGoal(adults) - countOf(store, 'bread')) / c.out.bread))); };
const EARS = 0.45, EAR_COST = 0.05, HANDFUL = 6;                                  // pasto espigado; lo que baja con cada puñado; cuántas semillas junta por vez
// ¿Hay tierra arada y ni una semilla? Se juntan del pasto alto, como hizo la gente antes de tener trigo propio. Devuelve la casilla o -1.
export function gleanSpot(ctx, e, x, y) {
  const { grid, w, village } = ctx, st = w.get(e, 'Home')?.storage, inv = w.get(e, 'Inventory');
  if (!((village?.toSow ?? 0) > 0) || !inv || seedsIn(inv) > 0 || total(inv) + 3 > inv.cap || (st != null && seedsIn(w.get(st, 'Inventory')) >= Math.min(60, village.toSow))) return -1;   // cada casilla arada pide la suya: con una sola guardada nadie más iba a juntar, y un pueblo grande sembraba de a seis
  const b = w.get(e, 'Brain'); if ((b.noEars ?? 0) > ctx.tick) return -1;
  for (let r = 1; r <= 26; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx += Math.abs(dy) === r ? 1 : 2 * r) {   // con el campo comido y ni una semilla, vale la pena caminar
    const tx = x + dx, ty = y + dy, i = ty * grid.w + tx;
    if (grid.inside(tx, ty) && grid.grass[i] > EARS && !grid.farm[i] && !grid.farmReserved.has(i) && (grid.pen?.[i] ?? -1) < 0 && grid.passable(tx, ty)) return i;
  }
  b.noEars = ctx.tick + 150;                                                       // no hay por acá: vuelve a mirar en un rato
  return -1;
}
// La bosta que hay cerca y el pedazo de campo del pueblo que la aprovecharía: lo arado o recién sembrado que todavía no está abonado.
// Abonar con bosta es de los primeros agricultores: hace falta tener animales, o que anden cerca. Devuelve { id, tile } o null.
const MUCK_DAYS = 9, MUCK_TILES = 5;
export function manureSpot(ctx, e, x, y) {
  const { grid, village, tick } = ctx; if (!village || !grid.fertile || village.ice) return null;
  const vid = village.id ?? 0;
  if (!(village.muckAt > tick - 150 && village.muckAt <= tick)) { village.muckAt = tick; village.muck = grid.farmList.filter(i => (grid.farm[i] === FARM.TILLED || (grid.farm[i] === FARM.SOWN && grid.growth[i] < 0.5)) && grid.fertile[i] < 2 && fieldOwner(grid, i) === vid); }
  if (!village.muck.length) return null;
  let best = null, bd = 30;
  for (const d of dungOf(grid)) {
    if (d.m < 0.2 || grid.muckTaken?.get(d.id) > tick) continue;
    const a = Math.hypot(d.x - x, d.y - y); if (a >= bd) continue;
    let near = 16, tile = -1; for (const i of village.muck) { const q = Math.hypot(i % grid.w - d.x, ((i / grid.w) | 0) - d.y); if (q < near) { near = q; tile = i; } }
    if (tile >= 0 && a + near < bd) { bd = a + near; best = { id: d.id, tile }; }
  }
  return best;
}
// Al ratón que está royendo el trigo al lado suyo le tira un azadazo. Casi siempre erra, pero los que andan cerca disparan.
function chaseMouse(ctx, e, job, x, y) {
  const { w, grid, tick } = ctx, at = p => grid.farm[Math.floor(p.y) * grid.w + Math.floor(p.x)], mice = [];
  for (const o of w.query('Species', 'Position', 'Health', 'Brain')) {
    if (w.get(o, 'Species').id !== 'mouse') continue;
    const p = w.get(o, 'Position'), d = Math.hypot(p.x - x, p.y - y); if (d < 4) mice.push([d, o, p]);
  }
  mice.sort((a, b) => a[0] - b[0]);
  if (!mice.length || mice[0][0] > 1.6 || at(mice[0][2]) < FARM.SOWN) return false;
  const [, m, q] = mice[0], T = (grid.eth ??= {}), h = w.get(m, 'Health');
  w.get(e, 'Position').face = q.x >= x ? 1 : -1; job.left--; job.pick = 22; job.label = 'Corriendo a los ratones del campo';
  if (ctx.rng() < 0.3) { h.hp = 0; h.cause = 'cazado'; T.ratonGolpe = (T.ratonGolpe ?? 0) + 1; }
  for (const [, o] of mice) { const b = w.get(o, 'Brain'); b.alertUntil = tick + 250; b.alertAt = [x, y]; b.nextThink = tick; }
  T.correRatones = (T.correRatones ?? 0) + 1;
  return true;
}
const WORK_LABEL = { till: 'Arando', sow: 'Sembrando', harvest: 'Cosechando' };

const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
const posOf = (w, e) => tileOf(w.get(e, 'Position'));
const posF = (w, e) => { const p = w.get(e, 'Position'); return [p.x, p.y]; };
const dist = (w, a, [x, y]) => { const p = w.get(a, 'Position'); return p ? Math.hypot(p.x - x, p.y - y) : Infinity; };
const BERRY_FOOD = FOODS.berries;

// Arbusto con bayas más cercano a (x, y) que nadie esté cosechando.
export function findBush(ctx, x, y, maxDist = 40, bar = null) {
  const { grid } = ctx, reserved = grid.bushReserved ??= new Map();
  const near = ctx.self != null ? pull(ctx, ctx.self) : null;          // le tira donde ya junta alguien que le cae bien (world/outing.js)
  let best = -1, bd = Infinity;
  for (const i of grid.bushList) {
    if (grid.berries[i] < 1 || (reserved.has(i) && reserved.get(i) !== ctx.self)) continue;
    const r = Math.hypot((i % grid.w) - x, ((i / grid.w) | 0) - y);
    if (r >= maxDist) continue;
    const d = r + dangerAt(grid, i % grid.w, (i / grid.w) | 0, ctx.tick) + (bar ? bar(i) : 0) - (near?.(i) ?? 0);   // evitan las matas donde vieron lobos (si hay otras)
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

// Con hambre y sin nada encima ni en el almacén: camina más lejos por algo de comer.
const FAR_FOOD = 60;                                                    // hasta dónde camina por comida el que no tiene nada (lo normal son 34 a 40 casillas; también en utility.js)
const starved = (ctx, e) => { const { w } = ctx, st = w.get(e, 'Home')?.storage; return w.get(e, 'Needs').hunger < 0.35 && !foodIn(w.get(e, 'Inventory')) && !homeFood(w, e) && !(st != null && foodAt(w, ctx.village, e, w.get(st, 'Inventory'), foodIn(w.get(st, 'Inventory')), ctx.tick)); };
export const foodIn = inv => { let n = 0; if (inv) for (const k in inv.items) if (FOODS[k] != null) n += inv.items[k]; return n; };

// Casilla de granja con trabajo pendiente más cercana que nadie tenga tomada.
export function findFarmWork(ctx, e, x, y, seedsAvailable) {
  const { grid, w } = ctx, st = w.get(e, 'Home')?.storage, tills = canTill(w, e, st != null ? w.get(st, 'Inventory') : null);   // sin azada (ni una en el almacén) no se ara
  let best = -1, bd = Infinity, bar;
  const starving = starved(ctx, e);                                // arar y sembrar no llenan la panza: el que no tiene nada solo mira lo maduro
  const vid = ctx.village?.id ?? 0;
  for (const i of grid.farmList) {
    if (fieldOwner(grid, i) !== vid) continue;                    // solo los campos de su pueblo
    const grab = grabAt(ctx.village, i);
    if (grab && bar === undefined) bar = respect(ctx, e, 'land');
    if (grab && bar?.(i) === Infinity) continue;                  // está en tierra de otro reino y no se anima
    const work = farmWork(grid, i);
    if (!work || (starving && work !== 'harvest') || (work === 'sow' && !seedsAvailable) || (work === 'till' && !tills)) continue;
    const r = grid.farmReserved.get(i);
    if (r != null && r !== e) continue;
    const d = Math.hypot((i % grid.w) - x, ((i / grid.w) | 0) - y) * (grab ? 0.35 : 1) + (grab && work === 'sow' ? 8 : 0) - (work === 'harvest' ? 6 : 0);   // cosechar primero; lo del otro lado de la frontera apura
    if (d < bd) { bd = d; best = i; }
  }
  const across = best >= 0 && grid.farm[best] === FARM.RIPE ? -1 : findCropAcross(ctx, e, x, y);
  return across >= 0 ? across : best;
}
// Con hambre, nada en el almacén y nada maduro en lo suyo: el que se anima va por el trigo del otro reino (world/claims.js).
function findCropAcross(ctx, e, x, y) {
  const { grid, w } = ctx, st = w.get(e, 'Home')?.storage, inv = w.get(e, 'Inventory');
  if (!grid.claim || !((w.get(e, 'Needs')?.hunger ?? 1) < 0.55) || foodIn(inv) > 0 || foodIn(st != null ? w.get(st, 'Inventory') : null) >= (ctx.villagers ?? 6)) return -1;
  const bar = respect(ctx, e, 'wheat'); if (!bar) return -1;
  let best = -1, bd = 45;
  for (const i of grid.farmList) {
    if (grid.farm[i] !== FARM.RIPE || grid.crop[i] || (grid.farmReserved.get(i) ?? e) !== e || foreignAt(grid, ctx.village, i) < 0) continue;
    const d = Math.hypot((i % grid.w) - x, ((i / grid.w) | 0) - y) + bar(i);
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}

const STRETCH = new Set([BUILD.PALISADE, BUILD.WALL]);
const RUN = new Set([...STRETCH, BUILD.FENCE]);                       // lo que se levanta de corrido, tramo por tramo: llevan material para varios (la cerca del corral se traía de a una tabla, v435)
// Lo que quedó a medio hacer: si a alguien lo llaman a comer o lo corre un lobo, el próximo sigue desde ahí y no empieza de nuevo.
const half = grid => (grid.halfDone ??= new Map());
const resume = (grid, i, kind, ticks) => { const h = half(grid).get(i); return h?.kind === kind ? Math.min(ticks, Math.max(1, Math.round(h.part * ticks))) : ticks; };
const leaveOff = (grid, i, kind, left, ticks) => { if (left > 0 && left < ticks) half(grid).set(i, { kind, part: left / ticks }); else half(grid).delete(i); };
// El plano igual más cercano a pocos pasos de la casilla recién terminada.
function nextStretch({ grid, village }, e, i, kind) {
  const W = grid.w, x = i % W, y = (i / W) | 0;
  let best = -1, bd = Infinity;
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const j = (y + dy) * W + x + dx, d = Math.hypot(dx, dy);
    if (d >= bd || !grid.inside(x + dx, y + dy) || grid.plan[j] !== kind || grid.planOwner[j] !== (village?.id ?? 0) || (grid.planReserved.has(j) && grid.planReserved.get(j) !== e) || !planClear(grid, j)) continue;
    bd = d; best = j;
  }
  return best;
}

// Plano más cercano que se pueda avanzar con lo que hay (en la mano o en el almacén).
const begunSpan = (grid, i) => [1, -1, grid.w, -grid.w].some(d => grid.built[i + d] === BUILD.BRIDGE);   // un puente empezado se termina: a medias no sirve
export function findPlan(ctx, e, x, y, carry, store) {
  const { grid } = ctx;
  let best = -1, bd = Infinity;
  const vid = ctx.village?.id ?? 0, W = grid.w, walls = i => STRETCH.has(grid.built[i]) || grid.built[i] === BUILD.GATE;
  const begun = (ctx.village?.wallTiles ?? []).some(walls), joins = i => [1, -1, W, -W, W + 1, W - 1, 1 - W, -1 - W].some(d => walls(i + d));
  const early = ctx.village?.huts?.length >= 3;                      // el secadero son cinco troncos y salva la pesca del día: con tres casas va a la par de una casa, antes que la cerca y el muelle
  const housed = (ctx.village?.huts?.length ?? 0) * 2.5 >= (ctx.villagers ?? 6);   // con casi todos bajo techo, la cerca del corral no espera a las casas que siguen: siempre hay una marcada, y el corral no llegaba nunca
  let pen = 0, roof = 0;                                                    // la madera que piden las casas marcadas: el molino va a la par (se marca recién con trigo a la vista, y siempre hay casas pedidas: no le llegaba nunca un tronco); el corral, el muelle y el cuartel usan lo que sobra; el secadero, con tres casas hechas, no espera
  for (const i of grid.planList) if (grid.plan[i] === BUILD.HUT && grid.planOwner[i] === vid) roof += Math.max(0, KINDS[BUILD.HUT].need - grid.planHave[i]); else if (isPen(grid.plan[i]) && grid.planOwner[i] === vid) pen += Math.max(0, KINDS[grid.plan[i]].need - grid.planHave[i]);
  for (const i of grid.planList) {
    if (grid.planOwner[i] !== vid) continue;                       // cada aldea construye sus propios planos
    const r = grid.planReserved.get(i);
    if (r != null && r !== e) continue;
    if (grabAt(ctx.village, i) && respect(ctx, e, 'land')?.(i) === Infinity) continue;   // está en tierra de otro reino y no se anima
    if (grid.planFar?.get(i) > ctx.tick) continue;                  // recién probaron y no había por dónde llegar: mientras, otra obra
    const k = KINDS[grid.plan[i]], missing = k.need - grid.planHave[i];
    if (missing > 0 && countOf(carry, k.item) + countOf(store, k.item) - (k.item === 'wood' ? (ctx.village?.hoeWood ?? 0) + (grid.plan[i] === BUILD.HUT || (grid.plan[i] === BUILD.RACK && early) || grid.plan[i] === BUILD.MILL || ((housed || pen <= 6) && isPen(grid.plan[i])) ? 0 : roof) : 0) < 1) continue;
    if (!planClear(grid, i)) continue;                              // primero hay que despejar el lugar
    const d = Math.hypot((i % grid.w) - x, ((i / grid.w) | 0) - y) * (grid.plan[i] === BUILD.HUT || grid.plan[i] === BUILD.MILL || (grid.plan[i] === BUILD.RACK && early) ? 0.35 : isPen(grid.plan[i]) || grid.plan[i] === BUILD.CASTLE ? 0.5 : grid.plan[i] === BUILD.BRIDGE ? (begunSpan(grid, i) ? 0.15 : 0.5) : 1) + (grid.plan[i] === BUILD.PALISADE || grid.plan[i] === BUILD.WALL ? (begun && !joins(i) ? 30 : 12) : 0);   // la muralla crece de corrido, sin tramos sueltos; primero las casas (sin cama no nacen chicos), después el corral, y la muralla al final
    if (d < bd) { bd = d; best = i; }
  }
  return best;
}
const isPen = k => k === BUILD.FENCE || k === BUILD.GATE || k === BUILD.TROUGH || k === BUILD.MANGER;            // lo último del corral (la puerta, un par de tablas) no espera a las casas: un cerco sin puerta no guarda a nadie

// Talar o picar: va junto a un árbol o una roca, trabaja y se lleva el material.
const gather = item => ({
  label: RESOURCES[item].label,
  start(ctx, e, job) {
    const { w, grid, tick } = ctx, [x, y] = posOf(w, e);
    const bar = respect(ctx, e, item), B = w.get(e, 'Brain'), M = mindOf(w, e), cost = i => (bar?.(i) ?? 0) + (stillHot(B, M, i % grid.w, (i / grid.w) | 0, tick) ? 60 : 0);   // donde recién lo corrió una fiera, si no hay otro
    job.tile = findResource(grid, item, x, y, tick, 45, cost);
    if (job.tile < 0 && bar?.kept >= 0) { job.ok = false; coveted(ctx, item, bar.kept); return; }   // hay, pero es de otro reino y no se anima
    if (job.tile < 0) { job.ok = false; foundNone(ctx.village, item, tick, Math.floor(tick / TICKS_PER_DAY) + 1, TICKS_PER_DAY / 4); return; }
    if (!job.fetched && goForTool(ctx, e, job, TOOL_FOR[item], job.tile)) { job.tile = -1; return; }   // primero, a buscar la herramienta; cuál árbol o piedra lo elige al salir de ahí
    grid.usedUntil[job.tile] = tick + 400;                       // reservada mientras trabaja
    askEscort(ctx, e, job.tile);                                 // si es zona de lobos, pide que alguien lo acompañe
    job.ok = goTo(ctx, e, job.tile % grid.w, (job.tile / grid.w) | 0, { adjacent: true, maxNodes: 4000 });
    if (!job.ok) { grid.usedUntil[job.tile] = tick + TICKS_PER_DAY / 4; grid.escortReq?.delete(e); job.tile = -1; return; }   // no hay por dónde llegar: la próxima prueba con otra
    goAbroad(ctx, job, job.tile, item);
    job.vein = grid.ore?.[job.tile] ?? 0;
    job.left = Math.round(RESOURCES[item].ticks * pace(w, e, item === 'wood' ? 'wood' : 'mine') * toolSpeed(w, e, TOOL_FOR[item]));   // con práctica y con herramienta, más rápido
    { const H = w.get(e, 'Brain').halfDug; if (H?.i === job.tile && tick - H.at < TICKS_PER_DAY) job.left = Math.min(job.left, H.left); }   // lo había dejado por la mitad: sigue donde estaba
  },
  step(ctx, e, job) {
    if (!job.ok) return 'FAIL';
    if (job.abroad?.held > ctx.tick) return 'RUNNING';            // lo están echando (ai/jobs/claim-jobs.js)
    if (job.phase === 'tool') {
      const r = toolStep(ctx, e, job); if (r !== 'READY') return r;
      job.label = RESOURCES[item].label; this.start(ctx, e, job);
      return job.ok ? 'RUNNING' : 'FAIL';
    }
    if (!arrived(ctx, e)) return 'RUNNING';
    if (job.mark) {                                              // la veta no era de nadie: amontona un mojón
      if (job.mark.left-- > 0) { if (job.mark.left % 18 === 0) burst(job.mark.at[0] + 0.5, job.mark.at[1] + 0.6, 'stone', ctx.rng); return 'RUNNING'; }
      mark(ctx, e, job.tile, job.mark.k, job.mark.at);
      return 'DONE';
    }
    if (item === 'wood' ? !ctx.grid.tree[job.tile] : job.vein && !ctx.grid.ore?.[job.tile]) { ctx.grid.usedUntil[job.tile] = 0; return 'FAIL'; }   // ya no está: lo sacó quien juega, una bomba o el fuego
    const [mx, my] = tileMid(ctx.grid, job.tile);
    if (job.left % 24 === 0) burst(mx, my, item === 'wood' ? 'wood' : item === 'gold' ? 'spark' : 'stone', ctx.rng);   // astillas al golpear
    if (--job.left > 0) return 'RUNNING';
    put(ctx.w.get(e, 'Inventory'), item, RESOURCES[item].amount);
    practice(ctx, e, item === 'wood' ? 'wood' : 'mine');
    plus(mx, my - 0.5, RESOURCES[item].amount, item);
    if (item === 'wood') burst(mx, my - 0.6, 'leaf', ctx.rng);
    wearTool(ctx.w, e, TOOL_FOR[item]);          // se gastó
    let ore = 0;
    if (item === 'wood') {                                       // el árbol cae y volverá a crecer... salvo dentro del pueblo
      cutTree(ctx.grid, job.tile, ctx.tick); ctx.grid.usedUntil[job.tile] = 0;
      const v = ctx.village, tx = job.tile % ctx.grid.w, ty = (job.tile / ctx.grid.w) | 0;
      if (v?.center && Math.hypot(tx - v.center[0], ty - v.center[1]) <= (v.coreR ?? 10)) uprootStump(ctx.grid, job.tile);   // en el pueblo sacan también la raíz
      else ctx.w.get(e, 'Brain').felled = { i: job.tile, at: ctx.tick };   // el tocón que dejó afuera: el enano vuelve por él (forest-jobs.js)
    }
    else if (ctx.grid.ore?.[job.tile]) { ore = ctx.grid.ore[job.tile]; mineOre(ctx.grid, job.tile); ctx.grid.usedUntil[job.tile] = 0; }   // el yacimiento se gasta y no vuelve
    else { digQuarry(ctx.grid, job.tile); ctx.grid.usedUntil[job.tile] = 0; }   // la sierra también: queda el hueco
    tookSome(ctx.village, item); if (item === 'gold' || item === 'iron') eased(ctx.w, e, item === 'gold' ? 'MineGold' : 'MineIron');
    job.done = true;
    tookAbroad(ctx, e, job);
    const at = toMark(ctx.grid, ctx.village, job.tile, ore, ctx.tick);
    if (at && goTo(ctx, e, at[0], at[1], { adjacent: true, maxNodes: 1500 })) { job.mark = { at, k: ore, left: 70 }; job.label = 'Levantando un mojón para marcar la veta'; return 'RUNNING'; }
    return this.another(ctx, e, job) ? 'RUNNING' : 'DONE';
  },
  // Si le queda lugar en la bolsa y todavía hace falta, sigue con otro que tenga cerca: antes volvía al pueblo con un solo árbol (v454).
  another(ctx, e, job) {
    const { w, grid, tick, village } = ctx, inv = w.get(e, 'Inventory'), st = w.get(e, 'Home')?.storage, n = RESOURCES[item].amount;
    if (job.abroad || st == null || inv.cap - Object.values(inv.items).reduce((a, k) => a + k, 0) < n || w.get(e, 'Needs').hunger < 0.4 || ctx.clock?.isNight) return false;
    if (countOf(w.get(st, 'Inventory'), item) + countOf(inv, item) >= demand(grid, item, village) + (item === 'wood' ? 12 : item === 'stone' ? stoneStock(village) : 6)) return false;
    const [x, y] = posOf(w, e), t = findResource(grid, item, x, y, tick, 12, respect(ctx, e, item));
    if (t < 0 || !goTo(ctx, e, t % grid.w, (t / grid.w) | 0, { adjacent: true, maxNodes: 1500 })) return false;
    grid.usedUntil[t] = tick + 400; job.tile = t; job.done = false;
    job.left = Math.round(RESOURCES[item].ticks * pace(w, e, item === 'wood' ? 'wood' : 'mine') * toolSpeed(w, e, TOOL_FOR[item]));
    return true;
  },
  end(ctx, e, job) { if (job.tile >= 0 && !job.done) ctx.grid.usedUntil[job.tile] = 0; if (job.tile >= 0 && !job.done && job.left > 0) ctx.w.get(e, 'Brain').halfDug = { i: job.tile, left: job.left, at: ctx.tick }; ctx.grid.escortReq?.delete(e); },
});

// Trabajar en grupo: quien va a un lugar donde hubo lobos pide compañía; otro adulto (o un soldado) lo acompaña
// y se queda al lado mientras trabaja. Con alguien al lado, las fieras no se animan a atacar.
function askEscort(ctx, e, tile, arms = false) {   // arms: en el campo solo sirve un guerrero; el vecino ayuda más trabajando
  const { grid, tick } = ctx;
  if (!ctx.w.has(e, 'Person') || dangerAt(grid, tile % grid.w, (tile / grid.w) | 0, tick) <= 0) return;
  (grid.escortReq ??= new Map()).set(e, { tile, until: tick + 700, by: grid.escortReq.get(e)?.by ?? null, arms });
}
export function openEscort(ctx, e) {
  const req = ctx.grid.escortReq;
  if (!req?.size) return null;
  const p = ctx.w.get(e, 'Position');
  let best = null, bd = 28;
  for (const [who, r] of req) {
    if (who === e || r.by != null || (r.arms && !ctx.w.has(e, 'Soldier')) || r.until <= ctx.tick || !ctx.w.has(who, 'Position')) continue;
    const q = ctx.w.get(who, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y) - opinion(ctx.w, e, who) * 15;   // primero a los amigos
    if (opinion(ctx.w, e, who) <= FOE) continue;                       // a quien le cae mal, no lo acompaña
    if (d < bd && (!ctx.w.has(e, 'Soldier') || mayEscort(ctx, e, who))) { bd = d; best = who; }   // el guerrero: si quiere o lo dejan, y sin descuidar el pueblo (world/outing.js)
  }
  return best;
}

// Aparta a quien esté parado donde se levanta una cerca o un muro.
function evict(w, grid, i) {
  const tx = i % grid.w, ty = (i / grid.w) | 0;
  for (const o of w.query('Position', 'Mover')) {
    const p = w.get(o, 'Position');
    if (Math.floor(p.x) !== tx || Math.floor(p.y) !== ty) continue;
    for (const [dx, dy] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
      if (grid.passable(tx + dx, ty + dy, false)) { p.x = tx + dx + 0.5; p.y = ty + dy + 0.5; w.get(o, 'Mover').path.length = 0; break; }
    }
  }
}

// Acercarse a una vaca que se mueve: recalcula el camino cada tanto. true cuando ya está al lado.
function approach(ctx, e, job, cow) {
  const [ax, ay] = posOf(ctx.w, e), [bx, by] = posOf(ctx.w, cow);
  if (job.near || Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) {   // ya casi: hasta tenerlo a mano (ai/reach.js)
    if (!ctx.w.has(cow, 'Carcass')) return besideLive(ctx, e, cow);
    const at = closeIn(ctx, e, bodyFood(ctx.w, cow), job, { gap: 0.06 });
    if (at === 'no') job.ok = false;
    return at === 'there';
  }
  if (ctx.tick >= (job.repathAt ?? 0)) { job.ok = goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 3000 }); job.repathAt = ctx.tick + 15; }
  return false;
}
const reserved = grid => (grid.cowReserved ??= new Set());
const BY_HAND = new Set(['cazado', 'los aldeanos', 'soldados']);   // la mataron ellos, cazando o porque se les vino encima
// Una casilla libre del corral, preferentemente cerca de la puerta.
export function penSpot(ctx, pen) {
  const { grid } = ctx, free = pen.tiles.filter(i => grid.passable(i % grid.w, (i / grid.w) | 0));
  if (!free.length) return null;
  const t = free[Math.floor(ctx.rng() * free.length)];
  return [t % grid.w, (t / grid.w) | 0];
}
const alive = (w, c) => c != null && w.has(c, 'Health');

// Animal salvaje domable (vaca, oveja, gallina) adulto más cercano al almacén, que nadie esté domando.
// Prefiere la especie que menos hay en los corrales, para tener de todo.
export const tameStill = (ls, tick) => !ls.led && !ls.penned && ls.tameUntil > tick;   // la dejaron a medio camino: sigue mansa un rato, y cualquiera del pueblo la termina de llevar
export function wildCowNear(ctx, st, e, maxDist = (ctx.grid.ranch?.count ?? 0) ? 45 : 60) {   // con el corral vacío, se van más lejos a buscar
  const bar = respect(ctx, e, 'tame');
  const { w, grid } = ctx, [sx, sy] = posOf(w, st);
  const have = {};
  const vid = ctx.village?.id ?? 0, mate = {};                       // mate: los que están solos en el corral, sin nadie con quien criar
  for (const c of w.query('Livestock', 'Species')) {
    const id = w.get(c, 'Species').id, p = penOf(grid, w.get(c, 'Position')); if (p >= 0 && (grid.maker?.[grid.pens[p].gate] || vid + 1) - 1 !== vid) continue;   // los del vecino no cuentan
    have[id] = (have[id] ?? 0) + 1; if (lifeStage(w, c) !== 'young') (mate[id] ??= {})[w.get(c, 'Sex').sex] = 1;
  }
  let best = null, bd = Infinity;
  for (const c of w.query('Species', 'Health')) {
    const sp = SPECIES[w.get(c, 'Species').id];
    const tame = w.has(c, 'Livestock') && tameStill(w.get(c, 'Livestock'), ctx.tick);   // mansa, a medio camino: quien la traía paró a beber o a comer
    if (!sp.tameable || (w.has(c, 'Livestock') && !tame) || reserved(grid).has(c) || lifeStage(w, c) === 'young' || chasedMe(w, e, c, ctx.tick)) continue;   // (al que lo corrió hace poco no se le arrima)
    const [x, y] = posOf(w, c), d = Math.hypot(x - sx, y - sy);
    if (d > maxDist) continue;
    const far = bar ? bar(y * grid.w + x) : 0; if (far === Infinity) continue;   // está en tierra de otro reino y no se anima
    const id = w.get(c, 'Species').id, m = mate[id], pair = m && !m[w.get(c, 'Sex').sex];   // primero, la pareja del que está solo: uno de cada clase no cría nunca (v879)
    const score = d + far + (pair ? -25 : (have[id] ?? 0) * 4) - (tame ? 40 : 0);
    if (score < bd) { bd = score; best = c; }
  }
  return best;
}
const aName = (w, c) => `${w.get(c, 'Sex')?.sex === 'F' ? 'una' : 'un'} ${displayName(w, c).toLowerCase()}`;
// Primera vaca de la lista que esté libre.
const pickCow = (ctx, list) => list.find(c => alive(ctx.w, c) && !reserved(ctx.grid).has(c));

// Trabajo junto a una vaca del corral: dar de comer, ordeñar o carnear.
const ready = (ctx, a, b, list) => { const { w, grid } = ctx, ls = w.get(b, 'Livestock'); return !!ls && (list === 'milkable' ? ls.milk : ls.wool ?? 0) >= 1 && penOf(grid, w.get(a, 'Position')) === penOf(grid, w.get(b, 'Position')); };
const cowWork = ({ label, list, ticks, can, done, more = 0 }) => ({
  label,
  start(ctx, e, job) {
    job.cow = pickCow(ctx, ctx.grid.ranch[list]);
    if (job.cow == null || (can && !can(ctx, e, job))) { job.ok = false; return; }
    reserved(ctx.grid).add(job.cow);
    job.ok = true; job.left = Math.round(ticks * pace(ctx.w, e, 'herd'));
  },
  step(ctx, e, job) {
    if (!job.ok || !alive(ctx.w, job.cow) || !ctx.w.has(job.cow, 'Livestock')) return 'FAIL';
    if (!approach(ctx, e, job, job.cow)) return job.ok ? 'RUNNING' : 'FAIL';
    ctx.w.get(job.cow, 'Mover').path.length = 0;                       // la vaca se queda quieta
    if (--job.left > 0) return 'RUNNING';
    done(ctx, e, job);
    practice(ctx, e, 'herd', 0.025);
    const inv = ctx.w.get(e, 'Inventory'), next = more && inv && inv.cap - total(inv) >= more ? pickCow(ctx, ctx.grid.ranch[list].filter(c => c !== job.cow && ready(ctx, job.cow, c, list))) : null;   // ya que está en el corral, sigue con la de al lado
    if (next != null) { reserved(ctx.grid).delete(job.cow); job.cow = next; reserved(ctx.grid).add(next); job.near = null; job.repathAt = 0; job.left = Math.round(ticks * pace(ctx.w, e, 'herd')); return 'RUNNING'; }
    return 'DONE';
  },
  end(ctx, e, job) { if (job.cow != null) reserved(ctx.grid).delete(job.cow); },
});

const KILL_NAME = (w, c) => displayName(w, c).toLowerCase();
const THE = (w, c) => `${w.get(c, 'Sex')?.sex === 'F' ? 'la' : 'el'} ${KILL_NAME(w, c)}`;

import { sawHarm, sawCare } from '../ethology.js';
import { wounded, chasedMe, handled } from '../temper.js';
import { foodValue } from '../human-mind.js';
import { lakeAt } from '../../world/lakes.js';
import { treeAt } from '../../world/trees.js';
import { REACH, sparing, willFish, catchPlan, noBite } from '../fisher-mind.js?v=942';
const HAY_LOAD = 4.5;                                                    // cuánto pasto carga de una vez (en casillas de pasto)
const tallGrass = (grid, x, y) => { let s = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(x + dx, y + dy)) s += grid.grass[(y + dy) * grid.w + x + dx]; return Math.min(3.5, s); };
// Para pescar hace falta una caña (o una red). true si ya la tiene. Si no: la que haya en el almacén; y si no hay, se la hace él
// con una rama y tiras de corteza de un árbol cercano (no lo tala). job.phase: 'gear' la busca, 'branch' la corta, 'twine' trenza el hilo.
function getTackle(ctx, e, job) {
  const { w, grid, tick } = ctx;
  if (takeTackle(w, e, w.get(e, 'Inventory'))) return true;
  const st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null;
  if (countOf(store, 'rod') + countOf(store, 'net') > 0) {
    job.phase = 'gear'; job.label = 'Buscando una caña de pescar'; job.ok = goTo(ctx, e, ...posOf(w, st), { adjacent: true, maxNodes: 4000 });
    return false;
  }
  const [x, y] = posOf(w, e), far = respect(ctx, e, 'wood'), soft = k => { const t = treeAt(grid, k)?.[0]; return t === 'saguaro' || t === 'banana' || t === 'fern'; };   // ni el cactus, ni el bananero, ni el helecho dan una rama
  const i = findResource(grid, 'wood', x, y, tick, 22, k => (soft(k) ? Infinity : far?.(k) ?? 0));
  job.ok = i >= 0 && goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 4000 });
  if (!job.ok) { (w.get(e, 'Brain').cooldown ??= {})[job.type] = tick + 600; return false; }
  job.phase = 'branch'; job.tree = job.tile = i; job.left = 90; job.label = 'Buscando una rama para hacerse una caña';
  return false;
}
// Un paso de conseguir la caña (ya llegó). 'READY' cuando la tiene en la mano.
function gearStep(ctx, e, job) {
  const { w, grid } = ctx;
  if (job.phase === 'gear') return takeTackle(w, e, w.get(w.get(e, 'Home')?.storage, 'Inventory')) ? 'READY' : 'FAIL';
  const p = w.get(e, 'Position');
  if (job.phase === 'branch') {
    if (!grid.tree[job.tree]) return 'FAIL';                             // lo talaron antes de que llegara
    p.face = Math.sign(job.tree % grid.w + 0.5 - p.x) || p.face; job.act = 'branch'; job.label = 'Cortando una rama para la caña';
    if (job.left % 30 === 0) burst(...posF(w, e), 'dust', ctx.rng);
    if (--job.left > 0) return 'RUNNING';
    job.phase = 'twine'; job.act = 'twine'; job.left = 110;
  }
  job.label = 'Trenzando corteza para el hilo de la caña';
  if (--job.left > 0) return 'RUNNING';
  job.act = null; w.add(e, 'Rod', { uses: ROD_USES });
  return 'READY';
}
const GEAR = new Set(['gear', 'branch', 'twine']);
// El que pesca y todavía no tiene caña se queda con la que hizo.
const keepRod = (w, e) => { if (w.get(e, 'Brain')?.task !== 'fisher' || hasTackle(w, e)) return false; w.add(e, 'Rod', { uses: ROD_USES }); return true; };

// ¿El cazador tiene a la vista (o al oído) a la presa? Lo que ve uno de la partida se lo marca con la mano a los otros.
function inSight(ctx, e, job, P, d) {
  const { w, tick } = ctx, [px, py] = posF(w, P), b = w.get(e, 'Brain');
  if (!job.S) {                                                          // sale a buscarla a donde la vieron, no a donde está
    const p = b.quarry?.e === P && b.quarry.x != null ? b.quarry : lastSeen(w, P); job.S = newSeek(p.x, p.y, w.get(P, 'Brain')?.seenBy ?? tick); job.S.at = Math.min(tick, job.S.at); job.lookAt = 0;
    job.S.on = false; job.S.gx = p.x; job.S.gy = p.y; job.S.till = tick + 60 + d * 60; job.S.moved = true; job.S.first = true;
  }
  const S = job.S;
  if (tick >= (job.lookAt ?? 0)) {
    job.lookAt = tick + 4;
    let got = holds(w, e, P, d, SPECIES.human.sight * 1.5);
    if (!got && tick >= (job.palsAt ?? 0)) { job.palsAt = tick + 12; got = bandOf(w, P, e).some(o => { const j = w.get(o, 'Brain').job; return j.S?.on && dist(w, o, posF(w, e)) < 14; }); }
    if (got) { if (!S.on) { job.repathAt = 0; if (!S.first) count(ctx.grid, 'laVolvioAVer'); S.first = false; } spot(S, px, py, tick); if (b.quarry?.e === P) { b.quarry.x = px; b.quarry.y = py; } }
    else if (S.on) { const [x, y] = posF(w, e); whereNow(ctx.grid, S, { x, y }, P, 'human', tick, ctx.rng, 0.5, () => true); }
  }
  return !S.on;
}
// No la ve: va a donde la vio, sigue las huellas o la busca alrededor.
function huntBlind(ctx, e, job, P) {
  const { w, grid, tick } = ctx, S = job.S, m = w.get(e, 'Mover'), [x, y] = posF(w, e), ok = (a, b) => grid.passable(Math.floor(a), Math.floor(b), false);
  if (!whereNow(grid, S, { x, y }, P, 'human', tick, ctx.rng, 0.5 + mindOf(w, e).bold, ok)) {
    const b = w.get(P, 'Brain'); if (b) b.notHere = tick;                // no la encontró: por ahora nadie sabe dónde anda
    w.get(e, 'Brain').quarry = null; practice(ctx, e, 'hunt', 0.008); return 'FAIL';
  }
  if (S.moved || !m.path.length && tick >= (job.repathAt ?? 0)) {
    S.moved = false; job.repathAt = tick + 20;
    if (!goTo(ctx, e, Math.floor(S.gx), Math.floor(S.gy), { adjacent: !ok(S.gx, S.gy), maxNodes: 3000 })) S.till = tick;
  }
  m.run = job.phase === 'chase' && !S.first; m.sneak = job.phase === 'stalk';
  job.label = (S.first && !S.how ? `Va a donde vieron ${aName(w, P)}` : S.how === 'rastro' ? `Siguiendo las huellas de ${THE(w, P)}` : S.how === 'busca' ? `Buscando ${aName(w, P)} que perdió de vista` : `Perdió de vista ${THE(w, P).replace(/^el /, 'al ').replace(/^la /, 'a la ')}: va a donde se metió`) + abroadText(ctx, job);
  return 'RUNNING';
}

export const VILLAGER_JOBS = {
  // Cazar (world/hunting.js): busca una presa que convenga, se arma con una lanza del almacén si hay, la acecha
  // despacio y en silencio, le tira la lanza (o la persigue si se da cuenta), la carnea ahí mismo y trae la carne.
  // Si la presa era grande y quedó carne, después vuelve él u otro a buscar el resto.
  HuntGame: {
    label: 'Saliendo a cazar',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, v = ctx.village, home = w.get(e, 'Home'), st = home?.storage;
      const from = posF(w, e), center = v?.center ?? from;
      job.t = 0; job.ok = true;
      const kills = v ? (v.kills ??= []).filter(k => leftOn(w, k) && !reserved(grid).has(k)) : [];
      if (v) v.kills = kills;
      const bar = respect(ctx, e, 'game'), at = (x, y) => bar(Math.floor(y) * grid.w + Math.floor(x));
      const left = kills.filter(k => !bar || at(...posF(w, k)) < Infinity).sort((a, b) => dist(w, a, from) - dist(w, b, from))[0];
      if (left != null && dist(w, left, from) < 45) {                 // quedó carne de una presa: a buscarla
        job.prey = left; job.phase = 'butcher'; job.fetch = true; reserved(grid).add(left);
        job.label = `Yendo a buscar el resto de ${THE(w, left)}`;
        return;
      }
      const store = st != null ? w.get(st, 'Inventory') : null, spare = sparesFor(w, e, store) > 0, armed = hasSpear(w, e) || spare || canShoot(w, e, store) || lancer(w, e);
      const again = quarryOf(w, e, tick), own = again != null && (!reserved(grid).has(again) || canJoin(w, e, again)) && (!bar || at(...posF(w, again)) < Infinity) && (armed || SMALL_GAME.has(w.get(again, 'Species').id));
      if (again != null && !own) w.get(e, 'Brain').quarry = null;
      job.prey = own ? again : pickPrey(w, tick, from, center, armed, reserved(grid), 42, bar && at, e);
      if (job.prey == null) { job.ok = false; if (bar?.kept >= 0) coveted(ctx, 'game', bar.kept); return; }   // hay, pero anda en tierra de otro reino y no se anima
      reserved(grid).add(job.prey);
      job.phase = !hasSpear(w, e) && !lancer(w, e) && spare || wantsGear(w, e, store) ? 'arm' : 'track';
      if (job.phase === 'arm') job.ok = goTo(ctx, e, ...posOf(w, st), { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, m = w.get(e, 'Mover');
      if (!job.ok || ++job.t > 3400) return 'FAIL';
      const P = job.prey; let lost = false;
      if (job.abroad?.held > tick) { m.path.length = 0; return 'RUNNING'; }   // le están reclamando (ai/jobs/claim-jobs.js)
      if (job.phase !== 'arm' && job.phase !== 'home' && P != null && w.has(P, 'Position')) {
        const [qx, qy] = job.S && !job.S.on ? [job.S.x, job.S.y] : posF(w, P);
        if (!trackAbroad(ctx, e, job, Math.floor(qy) * grid.w + Math.floor(qx), 'game')) return 'FAIL';   // se metió en tierra ajena y no la sigue
      }
      if (job.phase === 'arm') {                                     // pasa por el almacén a buscar con qué cazar: lanza, arco y flechas, cuchillo
        job.label = 'Buscando en el almacén con qué cazar';
        if (!arrived(ctx, e)) return 'RUNNING';
        const st = w.get(e, 'Home')?.storage, inv = st != null ? w.get(st, 'Inventory') : null;
        gearUp(w, e, inv);
        if (inv && !hasSpear(w, e) && !lancer(w, e) && take(inv, 'spear', 1)) { const tied = ctx.village?.race === 'orc' && townKnows(ctx.village, 'point') || ctx.village?.race === 'neander' && townKnows(ctx.village, 'pitch'); w.add(e, 'Spear', { uses: SPEAR_USES * (tied ? 2 : 1), stone: tied || countOf(inv, 'stone') > 0 }); }
        job.phase = 'track'; job.repathAt = 0;
        return 'RUNNING';
      }
      if (job.phase === 'track' || job.phase === 'stalk' || job.phase === 'chase') {
        if (!alive(w, P) || w.has(P, 'Livestock')) {
          if (P != null && w.get(P, 'Carcass')?.meat > 3 && BY_HAND.has(w.get(P, 'Carcass').cause)) { job.phase = 'butcher'; job.repathAt = 0; return 'RUNNING'; }
          return 'FAIL';
        }
        const [px, py] = posF(w, P), [ex, ey] = posF(w, e), d = Math.hypot(px - ex, py - ey);
        const spear = hasSpear(w, e) || lancer(w, e), reach = spear && armKind(w, e) === 'thrust' && w.get(e, 'Person')?.race !== 'neander' ? THROW.spear : THROW.hands;
        lost = !inSight(ctx, e, job, P, d);                             // ¿la ve o la oye? (ai/seek.js)
        const pb = w.get(P, 'Brain'), fleeing = pb?.job?.type === 'Flee' || pb?.aware?.e === e;
        if (!lost && job.phase !== 'chase' && fleeing && d < 10) { job.phase = 'chase'; job.chaseT = 0; }
        if (!lost && job.phase === 'track' && d <= 9) job.phase = 'stalk';
        if (job.phase === 'chase') {
          job.chaseT++; const mine = w.get(e, 'Brain'); mine.quarry = { e: P, at: mine.quarry?.e === P ? mine.quarry.at : tick };
        }
        // La que huye no se le escapa: la sigue, y si la pierde de vista va por el rastro hasta alcanzarla. La larga solo si se fue lejísimos o si ya se le va el día en eso
        if (job.phase === 'chase' && job.chaseT > 2000) {
          practice(ctx, e, 'hunt', 0.012);
          w.get(e, 'Brain').quarry = null; floatText(ex, ey - 1, 'Le perdió el rastro', '#e8d9b0');
          return 'FAIL';
        }
        if (d > 60) return 'FAIL';
        if (lost && !job.shot && !job.toss && !job.lance && !job.lands) return huntBlind(ctx, e, job, P);
        const name = KILL_NAME(w, P), band = bandOf(w, P, e);
        m.run = job.phase === 'chase'; m.sneak = job.phase === 'stalk';
        job.label = job.phase === 'track' ? `Buscando ${aName(w, P)} para cazar` : job.phase === 'stalk' ? `Acechando ${aName(w, P)}` : d > 11 ? `Siguiendo el rastro de ${THE(w, P)}` : `Persiguiendo ${THE(w, P)}`;
        if (band.length) job.label += band.length > 1 ? `, entre ${band.length + 1}` : `, con ${nameOf(w, band[0])}`;
        job.label += abroadText(ctx, job);
        let arrow = null;                                             // la flecha que tiró: true si le dio, false si no
        if (job.shot) { arrow = shotLands(ctx, e, job, px, py); if (arrow == null) return 'RUNNING'; job.cd = tick + 16; }
        else if (job.toss) { const rock = job.toss.stone; arrow = tossLands(ctx, e, job, P); if (arrow == null) return 'RUNNING'; job.cd = tick + (rock ? 10 : 6); job.rock = rock; job.lanced = !rock; }   // la lanza, por el aire (world/spear.js)
        else if (job.lance) {                                         // y ahora hay que ir a buscarla
          const L = job.lance; if (Math.hypot(L.x - ex, L.y - ey) < 0.8 || tick >= (job.lanceAt ??= tick + 90)) { pickUp(grid, e, job); job.lanceAt = null; job.repathAt = 0; }
          else { job.label = `Va a levantar la lanza`; m.run = true; if (tick >= (job.repathAt ?? 0)) { goTo(ctx, e, Math.floor(L.x), Math.floor(L.y), { adjacent: !grid.passable(Math.floor(L.x), Math.floor(L.y)), maxNodes: 600 }); job.repathAt = tick + 12; } return 'RUNNING'; }
        }
        job.act = null;
        const thrown = !!job.lanced && arrow != null, rock = !!job.rock && arrow != null; job.lanced = job.rock = false;
        if (arrow == null && !spear && !bowReady(w, e) && !SMALL_GAME.has(w.get(P, 'Species').id)) return 'FAIL';   // se quedó sin flechas: a un animal grande no se le anima con las manos
        const bow = arrow == null && bowReady(w, e) && d > (spear ? THROW.spear : 1);   // con arco, desde lejos; ya encima, la lanza
        if (bow && d <= RANGE && tick >= (job.cd ?? 0)) { aim(ctx, e, job, px, py, rng() < bowOdds(good(luckOf(w, e), hitChance(w, P, 2, skill(w, e, 'hunt'), true, fleeing)), d)); return 'RUNNING'; }
        const arm = spear ? armKind(w, e) : 'fists', touch = armReach(w, e, P, arm) + 0.4;
        const tiny = SMALL_GAME.has(w.get(P, 'Species').id);
        if (arrow == null && tiny && !job.lands && d > touch && d <= THROW.stone && tick >= (job.cd ?? 0)) { pelt(ctx, e, job, P, rng() < good(luckOf(w, e), hitChance(w, P, d, skill(w, e, 'hunt'), true, fleeing))); return 'RUNNING'; }   // al chico, de una pedrada
        if (arrow == null && !tiny && d > touch && reach > THROW.hands && d <= reach && tick >= (job.cd ?? 0)) { toss(ctx, e, job, P, rng() < good(luckOf(w, e), hitChance(w, P, d, skill(w, e, 'hunt'), spear, fleeing))); return 'RUNNING'; }
        let stab = null;                                              // de cerca: se le tira encima y se la clava (o lo agarra con las manos)
        if (arrow == null && (job.lands || d <= Math.max(touch, THROW.hands) && tick >= (job.cd ?? 0))) {
          let near = engage(ctx, e, P, job, { arm, maxNodes: 300 }); if (near === 'no' && !job.lands) return 'FAIL';
          const hm = w.get(P, 'Mover'); if (near === 'going' && d <= touch && Math.hypot(hm?.vx ?? 0, hm?.vy ?? 0) > 0.03) near = 'there';   // la que escapa no deja que se le ponga al costado: si ya la alcanza con el brazo, le tira corriendo
          stab = blowNow(ctx, e, job, near === 'there', 0, arm); job.act = near === 'there' && arm !== 'fists' ? 'thrust' : null;
          if (!stab) return 'RUNNING';
          job.cd = tick + (spear ? 38 : 20); jolt(ctx, P, e, 0.06);
        }
        if (arrow != null || stab) {
          m.path.length = 0; m.vx = m.vy = 0;
          const p = w.get(e, 'Position'); p.face = px > ex ? 1 : -1; p.dir = 'side';
          job.tile = Math.floor(py) * grid.w + Math.floor(px);
          const sk = skill(w, e, 'hunt'), sp0 = w.get(e, 'Spear');
          if (arrow ?? (stab === 'hit' && rng() < good(luckOf(w, e), hitChance(w, P, d, sk, spear, fleeing)))) {
            const h = w.get(P, 'Health'), dmg = (rock ? spearDamage(false) : arrow && !thrown ? arrowDamage(rng) * 1.2 : spearDamage(spear, sp0?.stone || lancer(w, e))) * (0.8 + rng() * 0.4) * (SMALL_GAME.has(w.get(P, 'Species').id) ? 4 : 1);
            h.hp -= dmg; h.cause = 'cazado'; pierced(w, e, P, tick); sawHarm(w, e, P, tick);   // las ovejas que lo vieron no se olvidan de su cara
            burst(px, py, 'dust');
            if (h.hp <= 0) {
              floatText(px, py - 1, `¡Cazó ${aName(w, P)}!`, '#f2c94c');
              practice(ctx, e, 'hunt', 0.05); hunted(w, e);
              if (ctx.village && w.get(P, 'Species').id !== 'unicorn') (ctx.village.kills ??= []).push(P);   // (al unicornio nadie vuelve a buscarle el resto: world/unicorn-curse.js)
              job.phase = 'butcher'; job.repathAt = 0; job.killed = true;
              trophy(w, ctx.village, e, w.get(P, 'Species').id, tick); if (ctx.village?.race === 'orc') tryLore(ctx, e, 'HuntGame'); if (ctx.village?.race === 'neander') { const N = w.get(e, 'Brain'); N.cared = (N.cared ?? 0) + 1; N.hunts = (N.hunts ?? 0) + 1; gameMark(w, e, tick); }
              if (w.get(P, 'Species').id === 'unicorn') uniSlain(w, grid, e, tick);   // y el cuerno (world/unicorn-folk.js)
              const big = SPECIES[w.get(P, 'Species').id].meat >= 40;
              if (big && ctx.village) newsHunt(w, ctx.root ?? ctx.village, e, w.get(P, 'Species').id, band, tick);
              if (big && ctx.village) (ctx.village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${nameOf(w, e)} cazó ${aName(w, P)}` });
            } else {
              floatText(px, py - 1, 'Herido', '#e8a070');
              wounded(w, P, e, tick);                                    // le duele y se enoja: él decide si huye o se da vuelta (ai/temper.js)
            }
          } else floatText(px, py - 0.6, 'Erró', '#cfd6dc');
          if (sp0 && (arrow == null || thrown) && --sp0.uses <= 0) { w.remove(e, 'Spear'); floatText(ex, ey - 1.4, 'Se rompió la lanza', '#cfd6dc'); }
          return 'RUNNING';
        }
        // Si van varios, el que llega primero espera agachado a los demás y la rodean: cada uno le entra por su lado
        if (job.phase === 'stalk' && band.length && d > 5 && (job.waitT = (job.waitT ?? 0) + 1) < 260 && band.some(o => { const j = w.get(o, 'Brain').job; return j.phase === 'arm' || j.phase === 'track' || j.phase === 'stalk' && Math.hypot(px - posF(w, o)[0], py - posF(w, o)[1]) > 8.6; })) {
          job.label = `Espera a los demás para rodear ${aName(w, P)}`;
          if (tick >= (job.repathAt ?? 0)) {
            const all = [e, ...band].sort((x, y) => x - y), c = ctx.village?.center ?? [ex, ey], a = Math.atan2(c[1] - py, c[0] - px) + (all.indexOf(e) - (all.length - 1) / 2) * 0.9, x = Math.floor(px + Math.cos(a) * 8), y = Math.floor(py + Math.sin(a) * 8);
            if (Math.hypot(x + 0.5 - ex, y + 0.5 - ey) > 1.5 && grid.inside(x, y) && grid.passable(x, y)) goTo(ctx, e, x, y, { maxNodes: 800 }); else m.path.length = 0;
            job.repathAt = tick + 24;
          }
          return 'RUNNING';
        }
        // acercarse: a la carrera si escapa; despacio y agachado si todavía no se dio cuenta
        if (tick >= (job.repathAt ?? 0)) {
          // corriendo y ya cerca le corta el paso: va a donde va a estar. Yendo al lado de donde estaba quedaba siempre dos pasos atrás, y a una gallina no la agarraba nunca
          const pm = w.get(P, 'Mover'), k = Math.min(14, d * 5), nx = Math.floor(px + (pm?.vx ?? 0) * k), ny = Math.floor(py + (pm?.vy ?? 0) * k), cut = job.phase === 'chase' && d < 5 && grid.passable(nx, ny);
          job.ok = cut && goTo(ctx, e, nx, ny, { maxNodes: 400 }) || goTo(ctx, e, Math.floor(px), Math.floor(py), { adjacent: true, maxNodes: 3000 });
          job.repathAt = tick + (cut ? 5 : job.phase === 'chase' ? 10 : 20);
          if (!job.ok) return 'FAIL';
        }
        return 'RUNNING';
      }
      if (job.phase === 'butcher') {                                 // carnear la presa ahí mismo
        m.run = false; m.sneak = false;
        const c = w.get(P, 'Carcass');
        if (!c) return job.killed && tick - (job.killAt ??= tick) < 3 ? 'RUNNING' : 'FAIL';   // (el cuerpo aparece al tick siguiente)
        if (!approach(ctx, e, job, P)) return job.ok ? 'RUNNING' : 'FAIL';
        if (job.left == null) { if (job.lance) pickUp(grid, e, job); job.left = Math.round((job.fetch ? 50 : 110) * pace(w, e, 'hunt') * (hasKnife(w, e) ? 0.65 : 1)); job.label = `Carneando ${THE(w, P)}${abroadText(ctx, job)}`; }
        const [px, py] = posF(w, P), p = w.get(e, 'Position'); p.face = px > p.x ? 1 : -1; p.dir = 'side';
        job.act = 'knife'; job.actUntil = tick + 2; job.tile = Math.floor(py) * grid.w + Math.floor(px);
        if (--job.left > 0) return 'RUNNING';
        job.act = null;
        const inv = w.get(e, 'Inventory');
        if (!job.loaded) { job.cap0 = inv.cap; inv.cap = (inv.cap ?? 8) + 8; job.loaded = true; }   // la presa se carga al hombro: lleva 8 más
        const knife = hasKnife(w, e); wearKnife(w, e); pullArrows(w, e, job, rng);
        if (!c.parts) { c.parts = partsOf(w, P); if (knife && c.parts.hide) c.parts.hide++; }   // con filo el cuero sale entero
        // cuero, huesos, grasa, plumas, lana: lo que no entra queda para el próximo viaje
        const room = Math.max(0, (inv.cap ?? 8) - total(inv)), partsN = Object.values(c.parts).reduce((x, y) => x + y, 0);
        const uni = w.get(P, 'Species')?.id === 'unicorn', kept = uni ? keepFlesh(w, e, c, tick) : 0;   // esa carne no va al almacén: se la guarda él, o queda ahí
        const units = uni ? 0 : Math.min(Math.max(1, room - Math.min(partsN, Math.floor(room / 2))), room, Math.max(c.meat >= 3 ? 1 : 0, Math.floor(c.meat * (knife ? 0.95 : 0.85) / 3)));   // lo de adentro queda para los carroñeros
        const flesh = meatOf(w.get(P, 'Species')?.id);
        if (units > 0) { put(inv, flesh, units); c.meat -= units * 3; }
        const got = units > 0 ? [nItem(units, flesh)] : kept > 0 ? [nItem(kept, flesh)] : [];
        for (const k of PART_ORDER) {
          const n = put(inv, k, c.parts[k] ?? 0);
          if (n > 0) { c.parts[k] -= n; got.push(nItem(n, k)); }
        }
        if (got.length) floatText(px, py - 1, got.join(' · '), '#f2c94c');
        job.got = got; job.what = THE(w, P);
        tookAbroad(ctx, e, job); job.abroad = null;                      // ya la tiene al hombro: se va
        c.rotAt = Math.min(c.rotAt, tick + 2 * TICKS_PER_DAY);
        if (!bandOf(w, P, e).length) reserved(grid).delete(P);
        if (c.meat <= 6 && !Object.values(c.parts).some(n => n > 0) && ctx.village?.kills) ctx.village.kills = ctx.village.kills.filter(k => k !== P);
        practice(ctx, e, 'hunt', job.fetch ? 0.01 : 0.03);
        const st = w.get(e, 'Home')?.storage;
        if (st == null || !w.has(st, 'Inventory')) return 'DONE';
        const to = dropPoint(w, ctx.village, st, p.x, p.y), [sx, sy] = posOf(w, to);
        job.phase = 'home'; job.to = to; job.label = `Llevando al almacén lo de ${job.what}`;
        job.ok = goTo(ctx, e, sx, sy, { adjacent: true, maxNodes: 5000 });
        return job.ok ? 'RUNNING' : 'DONE';
      }
      if (job.phase === 'home') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const inv = w.get(e, 'Inventory'), dest = w.has(job.to, 'Inventory') ? job.to : w.get(e, 'Home')?.storage;
        const brought = [], parts = [], owns = { ...inv.items };
        if (job.hum) job.hum.gave = foodValue(inv);                      // lo que trajo (para que aprenda si le conviene cazar)
        if (dest != null && w.has(dest, 'Inventory')) for (const item of Object.keys(inv.items)) { const n = take(inv, item, countOf(inv, item)); if (n > 0) { put(w.get(dest, 'Inventory'), item, n); if (isRaw(item) || PART_ORDER.includes(item)) { brought.push(nItem(n, item)); parts.push([item, n]); } } }
        if (dest != null && dest === ctx.village?.storage) deposit(w, ctx.village, e, owns, ctx.tick);
        if (dest != null && brought.length) { const [dx, dy] = posF(w, dest); floatText(dx, dy - 1.2, `+ ${brought.join(' · ')}`, '#f2c94c'); }
        const v = ctx.village;
        if (v && brought.length) {
          v.meatAt = tick;
          const hs = (v.huntStats ??= { kills: 0, meat: 0, parts: {} });
          for (const [k, n] of parts) { if (isRaw(k)) { hs.meat += n; (hs.meats ??= {})[k] = (hs.meats[k] ?? 0) + n; } else { const kk = ITEM_NAMES[k] ?? k; hs.parts[kk] = (hs.parts[kk] ?? 0) + n; } }
          if (job.killed) hs.kills++;
          (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${nameOf(w, e)} trajo al almacén ${job.fetch ? 'el resto de ' : ''}${job.what}: ${brought.join(', ')}` });
        }
        return 'DONE';
      }
      return 'FAIL';
    },
    end(ctx, e, job) {
      const m = ctx.w.get(e, 'Mover'); m.run = false; m.sneak = false;
      job.act = null; job.shot = null; if (job.lance) pickUp(ctx.grid, e, job);
      if (job.loaded) { const inv = ctx.w.get(e, 'Inventory'); inv.cap = job.cap0 ?? 8; }   // (si no llegó a descargar, lo lleva otro viaje con Haul)
      if (job.prey != null && !bandOf(ctx.w, job.prey, e).length) reserved(ctx.grid).delete(job.prey);
    },
  },

  // Domar una vaca salvaje y llevarla (con sus crías) al corral.
  Tame: {
    label: 'Domando una vaca',
    start(ctx, e, job) {
      const { w, grid } = ctx, st = w.get(e, 'Home')?.storage;
      job.cow = st != null ? wildCowNear(ctx, st, e) : null;
      const [x, y] = posOf(w, e);
      job.pen = penWithRoom(grid, x, y);
      if (job.cow == null || !job.pen) { job.ok = false; return; }
      reserved(grid).add(job.cow);
      job.pen.coming = (job.pen.coming ?? 0) + 1;
      grid.tamers = (grid.tamers ?? 0) + 1; job.counted = true;
      job.ok = true; job.phase = 'reach'; job.left = w.has(job.cow, 'Livestock') ? 6 : 40; { const [a, b] = posOf(w, job.cow); job.giveUpAt = ctx.tick + 1200 + Math.round(Math.hypot(a - x, b - y) * 60); }
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, cow = job.cow;
      if (!job.ok || !alive(w, cow) || tick > job.giveUpAt) return 'FAIL';
      if (job.abroad?.held > tick) return 'RUNNING';
      if (job.phase === 'reach') {
        const [cx, cy] = posOf(w, cow);
        if (!trackAbroad(ctx, e, job, cy * grid.w + cx, 'tame')) return 'FAIL';
        job.label = `Buscando ${aName(w, cow)} para domar${abroadText(ctx, job)}`;
        if (!approach(ctx, e, job, cow)) return job.ok ? 'RUNNING' : 'FAIL';
        w.get(cow, 'Mover').path.length = 0;
        job.label = `Domando ${aName(w, cow)}${abroadText(ctx, job)}`;
        if (--job.left > 0) return 'RUNNING';
        const herd = [cow];                                           // las crías vienen con su madre
        for (const c of w.query('Family', 'Health')) if (w.get(c, 'Family').mother === cow && lifeStage(w, c) === 'young' && !w.has(c, 'Livestock')) herd.push(c);
        for (const c of herd) { w.add(c, 'Livestock', { milk: 0, led: true, leader: e }); w.get(c, 'Brain').nextThink = tick; }
        tookAbroad(ctx, e, job); job.abroad = null;
        job.herd = herd; job.phase = 'lead'; job.repathAt = 0;
        job.target = penSpot(ctx, job.pen); job.tries = 0;
        return 'RUNNING';
      }
      job.label = `Llevando ${aName(w, cow)} al corral`;
      const [ax, ay] = posOf(w, e), [bx, by] = posOf(w, cow), mover = w.get(e, 'Mover');
      if (penOf(grid, w.get(cow, 'Position')) >= 0) { job.arrived = true; return 'DONE'; }
      if (Math.hypot(ax - bx, ay - by) > 3) { mover.path.length = 0; return 'RUNNING'; }      // esperar a la vaca
      if (!mover.path.length || tick >= job.repathAt) {
        if (!job.target || !goTo(ctx, e, job.target[0], job.target[1], { maxNodes: 8000 })) {   // casilla ocupada (un árbol que creció): probar otra
          if (++job.tries > 4) return 'FAIL';
          job.target = penSpot(ctx, job.pen); job.repathAt = tick + 5; return 'RUNNING';
        }
        job.repathAt = tick + 40;
      }
      return 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, grid } = ctx;
      if (job.pen) job.pen.coming = Math.max(0, (job.pen.coming ?? 1) - 1);
      if (job.counted) grid.tamers--;
      if (job.cow != null) reserved(grid).delete(job.cow);
      for (const c of job.herd ?? []) {
        const ls = w.get(c, 'Livestock');
        if (!ls) continue;
        if (job.arrived || penOf(grid, w.get(c, 'Position')) >= 0) { ls.led = false; ls.leader = null; }
        else { ls.led = false; ls.leader = null; ls.tameUntil = ctx.tick + TICKS_PER_DAY; }   // la dejó por el camino (sed, hambre, un susto): no se vuelve arisca de golpe (world/ranch.js la suelta si nadie vuelve)
      }
    },
  },

  // Llevar trigo a una vaca del corral con hambre.
  // El corral quedó sin pasto: corta pasto alto afuera, lo carga y se lo lleva a los animales con hambre. El pasto es de
  // verdad: donde cortó queda corto y tarda en volver a crecer.
  Fodder: {
    label: 'Yendo a cortar pasto para el corral',
    start(ctx, e, job) {
      const { w, grid } = ctx, pens = pensOf(grid, ctx.village ?? {}), low = lowTrough(w, grid, pens, 'food', e), cow = low ? null : pickCow(ctx, grid.ranch.hay ?? []);
      if (!low && cow == null) { job.ok = false; return; }
      const B = w.get(e, 'Brain'), had = loadOf(B, 'hay', ctx.tick);          // la brazada que no llegó a dejar
      if (had) { B.penLoad = null; job.ok = true; if (low) { job.tr = low.i; claimTrough(grid, low.i, e); } else { reserved(grid).add(cow); job.cow = cow; } job.load = had; job.phase = 'carry'; job.label = job.tr != null ? 'Llevando pasto al comedero' : 'Llevando pasto al corral'; job.tile = -1; return; }
      const [cx, cy] = low ? [low.i % grid.w, (low.i / grid.w) | 0] : posOf(w, cow), [mx, my] = posOf(w, e);
      let best = null, bs = -Infinity;
      for (let dy = -13; dy <= 13; dy++) for (let dx = -13; dx <= 13; dx++) {
        const x = cx + dx, y = cy + dy;
        if (!grid.inside(x, y) || !grid.passable(x, y)) continue;
        const i = y * grid.w + x;
        if ((grid.pen?.[i] ?? -1) >= 0 || grid.farm[i] || grid.grass[i] < 0.35) continue;
        const s = tallGrass(grid, x, y) * 3 - Math.hypot(dx, dy) * 0.35 - Math.hypot(x - mx, y - my) * 0.1;
        if (s > bs) { bs = s; best = [x, y]; }
      }
      job.ok = !!best && goTo(ctx, e, best[0], best[1], { maxNodes: 4000 });
      if (!job.ok) { const P = grid.pens[grid.pen[cy * grid.w + cx]]; if (P) P.bareAt = ctx.tick; }   // cerca no hay pasto para cortar
      const st = w.get(e, 'Home')?.storage, grain = st != null ? countOf(w.get(st, 'Inventory'), 'wheat') : 0;
      if (low && grain >= (ctx.villagers ?? 6) * 3 && !job.ok) {   // el trigo, solo si afuera no queda pasto
        job.ok = goTo(ctx, e, ...posOf(w, st), { adjacent: true, maxNodes: 4000 }); if (!job.ok) return;
        job.phase = 'grain'; job.store = st; job.label = 'Buscando trigo para el comedero'; job.load = 0; job.tr = low.i; claimTrough(grid, low.i, e); return;
      }
      if (!job.ok) { if (low) (w.get(e, 'Brain').cooldown ??= {}).Fodder = ctx.tick + 600; return; }
      if (low) { job.tr = low.i; claimTrough(grid, low.i, e); } else { reserved(grid).add(cow); job.cow = cow; }
      job.at = best; job.tile = best[1] * grid.w + best[0]; job.phase = 'go'; job.load = 0;
      job.left = Math.round(70 * pace(w, e, 'herd'));
    },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx;
      if (!job.ok) return 'FAIL';
      if (job.phase === 'grain') {
        if (!arrived(ctx, e)) return 'RUNNING';
        job.grain = job.load = w.has(job.store, 'Inventory') ? take(w.get(job.store, 'Inventory'), 'wheat', 4) : 0; if (!job.load) return 'FAIL';
        job.phase = 'carry'; job.label = 'Llevando trigo al comedero';
      }
      if (job.phase === 'go') { if (!arrived(ctx, e)) return 'RUNNING'; job.phase = 'cut'; job.label = 'Cortando pasto para los animales del corral'; }
      if (job.phase === 'cut') {
        if (job.left % 14 === 0) burst(job.at[0] + 0.5, job.at[1] + 0.6, 'grass', rng);
        if (--job.left > 0) return 'RUNNING';
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          const x = job.at[0] + dx, y = job.at[1] + dy, i = y * grid.w + x;
          if (!grid.inside(x, y) || (grid.pen?.[i] ?? -1) >= 0 || grid.farm[i] || job.load >= HAY_LOAD) continue;
          const k = Math.max(0, Math.min(HAY_LOAD - job.load, grid.grass[i] - 0.1)); grid.grass[i] -= k; job.load += k;   // lo que cortó es lo que carga
        }
        if (job.load < 0.2) return 'FAIL';
        job.phase = 'carry'; job.label = job.tr != null ? 'Llevando pasto al comedero' : 'Llevando pasto al corral'; job.tile = -1;
      }
      if (job.tr != null) {                                                // hay comedero (world/troughs.js): va todo adentro, y cada animal come de ahí cuando quiere
        const t = troughAt(grid, job.tr); if (!t) return 'FAIL';
        if (!toTrough(ctx, e, job, t.i)) return job.ok ? 'RUNNING' : 'FAIL';
        if (job.fill == null) { job.fill = 22; job.label = 'Llenando el comedero'; job.part = job.load / 22; job.gw = job.grain ? job.part : 0; }
        job.act = 'fill'; pourIn(t, job.part, job.gw); job.load -= job.part;
        if (--job.fill > 0) return 'RUNNING';
        const f = troughSpot(grid, t.i), P = grid.pen[t.i]; burst(f.x, f.y - 0.3, 'grass', rng);
        for (const o of w.query('Livestock', 'Brain')) { const p = w.get(o, 'Position'); if (Math.hypot(p.x - f.x, p.y - f.y) < 5 && penOf(grid, p) === P) sawCare(w, o, e, ctx.tick, 0.15); }   // aprenden la cara de quien les trae de comer
        (grid.eth ??= {}).comedero = (grid.eth.comedero ?? 0) + 1;
        practice(ctx, e, 'herd', 0.025); return 'DONE';
      }
      if (!alive(w, job.cow) || !w.has(job.cow, 'Livestock')) return 'FAIL';
      if (!approach(ctx, e, job, job.cow)) return job.ok ? 'RUNNING' : 'FAIL';
      // Lo desparrama en el suelo del corral, alrededor de ella: cada animal va y lo come donde está (Graze), con el hocico en el pasto.
      const q = w.get(job.cow, 'Position'), qx = Math.floor(q.x), qy = Math.floor(q.y), pen = grid.pen[qy * grid.w + qx], floor = [];
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const x = qx + dx, y = qy + dy;
        if (grid.inside(x, y) && grid.pen[y * grid.w + x] === pen && grid.passable(x, y)) floor.push([Math.hypot(dx, dy), y * grid.w + x]);
      }
      for (const [, i] of floor.sort((a, b) => a[0] - b[0])) { const k = Math.max(0, Math.min(job.load, grid.grassMax(i) - grid.grass[i])); grid.grass[i] += k; job.load -= k; }
      for (const o of new Set([job.cow, ...(grid.ranch.hay ?? [])])) if (alive(w, o)) {
        const p = w.get(o, 'Position');
        if (Math.hypot(p.x - q.x, p.y - q.y) < 5 && grid.pen[Math.floor(p.y) * grid.w + Math.floor(p.x)] === pen) { sawCare(w, o, e, ctx.tick, 0.3); w.get(o, 'Brain').nextThink = ctx.tick + 1; }
      }
      burst(q.x, q.y + 0.2, 'grass', rng); floatText(q.x, q.y - 0.8, 'Pasto fresco', '#b8e08a');
      (grid.eth ??= {}).pastoCorral = (grid.eth.pastoCorral ?? 0) + 1;
      job.load = 0; practice(ctx, e, 'herd', 0.025);
      return 'DONE';
    },
    end(ctx, e, job) {
      if (!job.grain && job.phase === 'carry' && job.load > 0.1) keepLoad(ctx.w.get(e, 'Brain'), 'hay', job.load, ctx.tick);
      job.act = null; if (job.cow != null) reserved(ctx.grid).delete(job.cow); if (job.tr != null) freeTrough(ctx.grid, job.tr, e);
      if (job.grain && job.fill == null) { const inv = ctx.w.get(e, 'Inventory'); if (inv) put(inv, 'wheat', job.grain); }   // algo lo interrumpió por el camino: el trigo sigue con él
    },
  },
  Feed: cowWork({
    label: 'Dando de comer a una vaca', list: 'hungry', ticks: 20,
    can(ctx, e, job) {
      const { w } = ctx, st = w.get(e, 'Home')?.storage, inv = w.get(e, 'Inventory');
      if (countOf(inv, 'wheat') >= 2) return true;
      if (st == null) return false;
      put(inv, 'wheat', take(w.get(st, 'Inventory'), 'wheat', 2));      // lo toma al salir del almacén
      return countOf(inv, 'wheat') > 0;
    },
    done(ctx, e, job) {
      const n = ctx.w.get(job.cow, 'Needs'), m = munchOf(ctx.w.get(job.cow, 'Species').id), k = take(ctx.w.get(e, 'Inventory'), 'wheat', m < 0.5 ? 1 : 2);   // el chico se llena con menos
      { const T = (ctx.grid.eth ??= {}); T['vaca:trigo'] = (T['vaca:trigo'] ?? 0) + k; } n.hunger = Math.min(1, n.hunger + 0.3 * k / m); sawCare(ctx.w, job.cow, e, ctx.tick, 0.3);   // aprende la cara de quien le da de comer
    },
  }),

  Milk: cowWork({
    label: 'Ordeñando', list: 'milkable', ticks: 40, more: 3,
    done(ctx, e, job) { const ls = ctx.w.get(job.cow, 'Livestock'); put(ctx.w.get(e, 'Inventory'), 'milk', 3); ls.milk = 0; const [x, y] = posF(ctx.w, e); plus(x, y - 1, 3, 'milk'); },
  }),

  Shear: cowWork({
    label: 'Esquilando una oveja', list: 'shearable', ticks: 45, more: 2,
    done(ctx, e, job) { const ls = ctx.w.get(job.cow, 'Livestock'); put(ctx.w.get(e, 'Inventory'), 'wool', 2); ls.wool = 0; sawCare(ctx.w, job.cow, e, ctx.tick, 0.1); const [x, y] = posF(ctx.w, e); plus(x, y - 1, 2, 'wool'); },
  }),

  // Juntar un huevo del nido del corral.
  CollectEgg: {
    label: 'Juntando huevos',
    start(ctx, e, job) {
      const { w, grid } = ctx;
      job.egg = (grid.ranch.eggs ?? []).find(g => w.has(g, 'Egg') && !w.get(g, 'Egg').bad && !reserved(grid).has(g));
      if (job.egg == null) { job.ok = false; return; }
      reserved(grid).add(job.egg);
      job.ok = goTo(ctx, e, ...posOf(w, job.egg), { maxNodes: 4000 });
    },
    step(ctx, e, job) {
      const egg = ctx.w.get(job.egg, 'Egg');
      if (!job.ok || !egg || egg.bad) return 'FAIL';   // puede echarse a perder en el camino
      if (!arrived(ctx, e)) return 'RUNNING';
      if (!put(ctx.w.get(e, 'Inventory'), 'egg', 1)) return 'FAIL';
      ctx.w.destroy(job.egg);
      return 'DONE';
    },
    end(ctx, e, job) { if (job.egg != null) reserved(ctx.grid).delete(job.egg); },
  },

  // Carnear: la vaca da carne, cuero y huesos.
  Butcher: cowWork({
    label: 'Carneando', list: 'cull', ticks: 50,
    done(ctx, e, job) {
      const { w } = ctx, inv = w.get(e, 'Inventory'), size = w.get(job.cow, 'Genes')?.size ?? 1;
      const big = SPECIES[w.get(job.cow, 'Species').id].meat / 60;          // una gallina da mucho menos que una vaca
      put(inv, meatOf(w.get(job.cow, 'Species').id), Math.max(1, Math.round(4 * size * big * plumpOf(w, job.cow))));   // y la gorda, más que la flaca (world/reserves.js)
      for (const [k, n] of Object.entries(partsOf(w, job.cow))) put(inv, k, n);   // cuero, huesos, grasa, plumas, lana (world/hunting.js)
      sawHarm(w, e, job.cow, ctx.tick);                                     // los del corral que lo vieron no se olvidan de su cara
      const h = w.get(job.cow, 'Health'); h.hp = 0; h.cause = 'carneada';
    },
  }),

  Chop: gather('wood'),
  // Despejar el terreno: talar el árbol, arrancar el tocón o el brote, o sacar el arbusto donde va una obra, un campo
  // o dentro del pueblo. Lo que era árbol se vuelve a plantar afuera, donde no estorba.
  Uproot: {
    label: 'Despejando el terreno',
    start(ctx, e, job) {
      const { w, grid, village } = ctx, [x, y] = posOf(w, e), res = (grid.stumpReserved ??= new Set()), list = village?.stumps ?? [], nb = village?.clutterBlock ?? 0, nw = village?.clutterWorks ?? 0;
      const B = w.get(e, 'Brain'), M = mindOf(w, e), mine = B.bother, way = new Map(village?.bothers ?? []);   // lo que estorba, según él (in-the-way.js)
      let best = -1, bd = Infinity;
      const want = mine?.go ? [...list, mine.i] : list;
      for (let k = 0; k < want.length; k++) {
        const i = want[k];
        if (k >= nb && way.has(i) && !(mine?.go && mine.i === i)) continue;       // no frena nada: solo si a él le molesta
        const shared = res.has(i);                                                // ya lo está sacando otro: un árbol donde va una casa se puede sacar entre varios, si quiere (v895)
        if (shared && !(k < nw && grid.tree[i] && (half(grid).get(i)?.part ?? 1) > 0.35)) continue;
        if (!dirty(grid, i) || stillHot(B, M, i % grid.w, (i / grid.w) | 0, ctx.tick) || (!shared && grid.tree[i] && grid.usedUntil[i] > ctx.tick) || (grid.noWay?.get(i) ?? 0) > ctx.tick) continue;
        const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y) * (k < nw ? 0.07 : k < nb ? 0.5 : 1) + (shared ? 0.6 : 0);   // lo que frena una obra, primero, aunque quede en la otra punta (con 0,2 siempre había un tocón más a mano y un secadero esperó dos días por un árbol); después, lo que frena un campo
        if (d >= bd) continue;
        const o = shared ? digWith(ctx, e, i) : null; if (shared && o == null) continue;
        bd = d; best = i; job.to = o;
      }
      job.tile = best;
      if (best < 0) { job.ok = false; return; }
      res.add(best);
      if (way.has(best)) job.way = way.get(best);
      job.what = grid.tree[best] ? 'tree' : grid.bush?.[best] ? 'bush' : 'stump';
      if (job.what === 'tree' && goForTool(ctx, e, job, 'axe', best)) return;   // el árbol queda a su nombre mientras va por el hacha
      this.toWork(ctx, e, job);
    },
    toWork(ctx, e, job) {
      const { w, grid } = ctx, best = job.tile;
      job.phase = 'dig';
      job.left = job.what === 'tree' ? Math.round(90 * pace(w, e, 'wood') * toolSpeed(w, e, 'axe')) : job.what === 'bush' ? 35 : 45;
      job.full = job.left; job.left = resume(grid, best, job.what, job.full);
      job.label = job.what === 'tree' ? 'Talando un árbol para despejar el terreno' : job.what === 'bush' ? 'Sacando un arbusto para despejar el terreno' : treeAt(grid, best)?.[0] === 'saguaro' ? 'Sacando un cactus roto' : 'Arrancando un tocón';
      const mates = diggers(w, best, e);
      if (mates.length) {                                                         // cada uno de un lado del tronco
        const took = new Set(mates.map(o => { const q = w.get(o, 'Mover').path.at(-1), p = posOf(w, o); return q ? q[1] * grid.w + q[0] : p[1] * grid.w + p[0]; })), [x, y] = posOf(w, e), bx = best % grid.w, by = (best / grid.w) | 0;
        const S = []; for (const [a, b] of [[-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) if (grid.inside(bx + a, by + b) && grid.passable(bx + a, by + b) && !took.has((by + b) * grid.w + bx + a)) S.push([bx + a, by + b]);
        S.sort((p, q) => Math.hypot(p[0] - x, p[1] - y) - Math.hypot(q[0] - x, q[1] - y));
        job.ok = S.slice(0, 3).some(([a, b]) => (a === x && b === y ? !(w.get(e, 'Mover').path = []).length : goTo(ctx, e, a, b, { maxNodes: 4000 })));
        if (job.to != null && w.has(job.to, 'Person')) job.label = `Sacando un árbol con ${nameOf(w, job.to)}`;
        return;
      }
      job.ok = goTo(ctx, e, best % grid.w, (best / grid.w) | 0, { adjacent: true, maxNodes: 4000 });
      if (!job.ok) (grid.noWay ??= new Map()).set(best, ctx.tick + TICKS_PER_DAY / 8);   // desde acá no se llega: por un rato prueban con otra, y no con la misma una y otra vez
    },
    step(ctx, e, job) {
      const { grid } = ctx;
      if (!job.ok) return 'FAIL';
      if (job.phase === 'tool') {
        const r = toolStep(ctx, e, job); if (r !== 'READY') return r;
        if (!grid.tree[job.tile]) return job.to != null ? 'DONE' : 'FAIL';   // lo sacó otro, o se quemó
        this.toWork(ctx, e, job);
        return job.ok ? 'RUNNING' : 'FAIL';
      }
      if (!arrived(ctx, e)) return 'RUNNING';
      const [mx, my] = tileMid(grid, job.tile), inv = ctx.w.get(e, 'Inventory');
      if (job.phase === 'dig') {
        const i = job.tile;
        if (job.over || !dirty(grid, i)) return 'DONE';                            // lo terminó el que lo sacaba con él
        if (job.left % 15 === 0) burst(mx, my, job.what === 'bush' ? 'leaf' : 'wood', ctx.rng);
        if (job.what === 'tree') {                                                // lo hecho queda en el árbol: todos los que lo sacan avanzan sobre lo mismo
          const h = half(grid), q = h.get(i), part = (q?.kind === 'tree' ? q.part : job.left / job.full) - 1 / job.full;
          job.k = (job.k ?? 0) + 1; h.set(i, { kind: 'tree', part }); job.left = Math.ceil(part * job.full - 1e-6);
        } else job.left--;
        if (job.left > 0) return 'RUNNING';
        const mates = job.what === 'tree' ? diggers(ctx.w, i, e).filter(o => ctx.w.get(o, 'Brain').job.k >= 10) : [];
        grid.stumpReserved?.delete(i); half(grid).delete(i);
        const done = () => { if (job.way === 'field') zoneFarm(grid, i % grid.w, (i / grid.w) | 0, ctx.village?.id ?? 0); if (job.way) { const E = (grid.eth ??= {}), k = `despeja_${job.what}`; E[k] = (E[k] ?? 0) + 1; ctx.w.get(e, 'Brain').bother = null; } };   // el hueco pasa a ser campo
        if (job.what === 'bush') {
          const b = Math.floor(grid.berries[i] ?? 0);
          grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1);
          grid.treeVersion++;
          if (b > 0) { put(inv, 'berries', b); plus(mx, my - 0.5, b, 'berries'); }
          done();
          const to = job.way && ctx.village?.center ? bushSpot(ctx.w, grid, ctx.village, i, ctx.tick) : -1;   // la saca con raíz: la planta donde no moleste
          if (to < 0) return 'DONE';
          job.phase = 'plant'; job.tile = to; job.left = 25; job.label = 'Plantando la mata en otro lado';
          job.ok = goTo(ctx, e, to % grid.w, (to / grid.w) | 0, { adjacent: true, maxNodes: 4000 });
          return job.ok ? 'RUNNING' : 'DONE';
        }
        const wood = job.what === 'tree' ? 3 : 1;
        if (grid.tree[i]) { cutTree(grid, i, ctx.tick); burst(mx, my - 0.6, 'leaf', ctx.rng); practice(ctx, e, 'wood'); wearTool(ctx.w, e, 'axe'); }
        uprootStump(grid, i); done();
        for (const o of mates) { ctx.w.get(o, 'Brain').job.over = true; put(ctx.w.get(o, 'Inventory'), 'wood', 1); }   // la madera se reparte
        for (const o of [e, ...mates]) { const j = ctx.w.get(o, 'Brain').job, to = o === e ? job.to : j.to; if (to != null && to !== o && (to === e || mates.includes(to))) gaveHand(ctx.w, o, to); }
        if (mates.length) { const E = (grid.eth ??= {}); E.despejanJuntos = (E.despejanJuntos ?? 0) + 1; }
        put(inv, 'wood', wood - mates.length); plus(mx, my - 0.5, wood, 'wood');
        const spot = ctx.village?.center ? plantSpot(grid, ctx.village, ctx.rng) : -1;
        if (spot < 0 || (!(job.way && job.what === 'tree') && (ctx.village.clutterBlock > 1 || ctx.rng() < 0.5))) return 'DONE';   // a veces lo replanta afuera, si no hay una obra esperando el lugar
        job.phase = 'plant'; job.tile = spot; job.left = 25; job.label = 'Plantando un árbol fuera del pueblo';
        job.ok = goTo(ctx, e, spot % grid.w, (spot / grid.w) | 0, { adjacent: true, maxNodes: 4000 });
        return job.ok ? 'RUNNING' : 'DONE';
      }
      if (--job.left > 0) return 'RUNNING';
      if (job.what === 'bush') { if (plantBush(grid, job.tile)) { burst(mx, my, 'leaf', ctx.rng); const E = grid.eth ??= {}; E.despejaMuda = (E.despejaMuda ?? 0) + 1; } return 'DONE'; }
      if (!grid.tree[job.tile] && !grid.treeCutUntil[job.tile] && !grid.built[job.tile] && !grid.plan[job.tile] && !grid.farm[job.tile]) { plantTree(grid, job.tile, ctx.tick, ctx.rng); burst(mx, my, 'leaf', ctx.rng); }
      return 'DONE';
    },
    end(ctx, e, job) {
      if (!(job.tile >= 0) || (job.phase !== 'tool' && job.phase !== 'dig')) return;
      if (!diggers(ctx.w, job.tile, e).length) ctx.grid.stumpReserved?.delete(job.tile);   // si queda otro sacándolo, sigue siendo suyo
      if (job.phase === 'dig' && job.what !== 'tree' && dirty(ctx.grid, job.tile)) leaveOff(ctx.grid, job.tile, job.what, job.left, job.full);
    },
  },
  Mine: gather('stone'),
  MineIron: gather('iron'),
  MineGold: gather('gold'),
  MineObsidian: gather('obsidian'),

  // Construir un plano: traer el material del almacén si hace falta, entregarlo y levantar la obra.
  Build: {
    label: 'Construyendo',
    start(ctx, e, job) {
      const { w, grid } = ctx, [x, y] = posOf(w, e), inv = w.get(e, 'Inventory');
      job.st = w.get(e, 'Home')?.storage;
      const store = job.st != null ? w.get(job.st, 'Inventory') : null;
      job.tile = findPlan(ctx, e, x, y, inv, store);
      if (job.tile < 0) { job.ok = false; return; }
      grid.planReserved.set(job.tile, e);
      const k = KINDS[grid.plan[job.tile]], missing = k.need - grid.planHave[job.tile];
      job.kind = grid.plan[job.tile];
      // Lo que ya lleva encima lo deja primero en la obra, si con lo del almacén igual no alcanza o si la obra le queda más a mano. Antes cruzaban el pueblo por un tronco
      // más, con cuatro en la bolsa, y entre susto y susto la casa no avanzaba en todo el día (v894).
      const has = countOf(inv, k.item), sx = job.tile % grid.w, sy = (job.tile / grid.w) | 0, q = store ? posOf(w, job.st) : null, near = q && Math.hypot(sx - x, sy - y) < Math.hypot(q[0] - x, q[1] - y);
      job.phase = missing > has && store && !(has > 0 && (near || countOf(store, k.item) < missing - has)) ? 'fetch' : 'go';
      const B = w.get(e, 'Brain'), M = mindOf(w, e);
      if (stillHot(B, M, ...(job.phase === 'fetch' ? q : [sx, sy]), ctx.tick)) { job.ok = false; return; }   // recién lo corrieron de ahí: más tarde
      job.ok = job.phase === 'fetch' ? goTo(ctx, e, ...posOf(w, job.st), { adjacent: true, maxNodes: 4000 }) : this.toSite(ctx, e, job);
      job.full = Math.round(k.ticks * pace(w, e, 'build')); job.left = resume(grid, job.tile, job.kind, job.full);
      if (job.ok && grabAt(ctx.village, job.tile)) goAbroad(ctx, job, job.tile, 'land');
    },
    toSite(ctx, e, job) {
      const g = ctx.grid, ok = goTo(ctx, e, job.tile % g.w, (job.tile / g.w) | 0, { adjacent: true, maxNodes: 4000 });
      if (!ok) (g.planFar ??= new Map()).set(job.tile, ctx.tick + TICKS_PER_DAY / 4);   // sin camino: si no, todos eligen una y otra vez la misma obra y no se hace ninguna
      return ok;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid } = ctx, i = job.tile, k = KINDS[job.kind];
      if (grid.plan[i] !== job.kind) return 'FAIL';                   // lo derribaron
      const name = k.name.toLowerCase();
      job.label = job.phase === 'fetch' ? `Buscando ${ITEM_NAMES[k.item]} para ${k.art} ${name}` : `Construyendo ${k.art} ${name}`;
      if (job.abroad?.held > ctx.tick) return 'RUNNING';              // le están reclamando
      if (job.abroad && job.phase === 'go') job.label += ` en tierra de ${factionOf(ctx.byId?.[job.abroad.o]).name}`;
      if (!arrived(ctx, e)) return 'RUNNING';
      const inv = w.get(e, 'Inventory');
      if (job.phase === 'fetch') {
        if (inv.cap - total(inv) < Math.min(4, k.need - grid.planHave[i] - countOf(inv, k.item))) unload(ctx, e, job.st);   // con la bolsa llena de otra cosa iba y venía sin llevar nada: la deja ahí mismo
        const missing = k.need - grid.planHave[i] - countOf(inv, k.item);
        const store = w.get(job.st, 'Inventory'), room = inv.cap - Object.values(inv.items).reduce((a, n) => a + n, 0), more = RUN.has(job.kind) ? k.need * (job.kind === BUILD.FENCE ? 7 : 4) : 0;
        put(inv, k.item, take(store, k.item, Math.max(0, Math.min(room, Math.max(missing, Math.min(missing + more, room)), countOf(store, k.item) - (k.item === 'wood' ? ctx.village?.hoeWood ?? 0 : 0)))));   // para la muralla llevan material para varios tramos. Nunca más de lo que entra en la bolsa (room): hasta la v919 lo que no entraba se perdía por el camino
        job.phase = 'go';
        job.ok = this.toSite(ctx, e, job);
        return 'RUNNING';
      }
      const left = grid.planHave[i] < k.need ? take(inv, k.item, k.need - grid.planHave[i]) : 0; grid.planHave[i] += left;
      if (grid.planHave[i] < k.need) return left ? 'DONE' : 'FAIL';                    // faltó material
      if (job.left % 30 === 0) burst(...tileMid(grid, i, 0.8), 'dust', ctx.rng);   // polvo de obra
      if (--job.left > 0) return 'RUNNING';
      finishPlan(grid, i); half(grid).delete(i);
      practice(ctx, e, 'build', bigKind(job.kind) ? 0.06 : 0.015);
      if (bigKind(job.kind)) { raised(ctx, e, `${k.art} ${name}`); burst(...tileMid(grid, i, 0.5), 'dust', ctx.rng); burst(...tileMid(grid, i, 0.2), 'dust', ctx.rng); floatText(...tileMid(grid, i, -0.6), '¡Terminado!', '#f2c94c'); }
      if (job.kind !== 3 && job.kind !== BUILD.ROAD) evict(w, grid, i);
      if (RUN.has(job.kind) && (job.done = (job.done ?? 0) + 1) < 8 && countOf(inv, k.item) >= k.need) {   // le queda material: sigue con el tramo de al lado
        const n = nextStretch(ctx, e, i, job.kind);
        if (n >= 0) {
          grid.planReserved.delete(i); grid.planReserved.set(n, e); job.tile = n; job.left = job.full = Math.round(k.ticks * pace(w, e, 'build'));
          job.ok = this.toSite(ctx, e, job);
          return 'RUNNING';
        }
      }
      return 'DONE';
    },
    end(ctx, e, job) {
      if (job.tile >= 0 && ctx.grid.planReserved.get(job.tile) === e) ctx.grid.planReserved.delete(job.tile);
      if (job.tile >= 0 && ctx.grid.plan[job.tile] === job.kind) leaveOff(ctx.grid, job.tile, job.kind, job.left, job.full);
    },
  },

  // Mejorar una vivienda: traer del almacén lo que falta, entregarlo y trabajar en la obra.
  Upgrade: {
    label: 'Mejorando una casa',
    start(ctx, e, job) {
      const { w, grid } = ctx;
      job.hut = ctx.village.upgrading; job.st = w.get(e, 'Home')?.storage;
      if (job.hut == null || !w.has(job.hut, 'Structure') || (ctx.village.upgradeBy != null && ctx.village.upgradeBy !== e)) { job.ok = false; return; }
      ctx.village.upgradeBy = e;
      const missing = upgradeMissing(w.get(job.hut, 'Structure')), inv = w.get(e, 'Inventory');
      job.phase = Object.entries(missing).some(([k, n]) => countOf(inv, k) < n) && job.st != null && job.st !== job.hut ? 'fetch' : 'go';
      job.ok = goTo(ctx, e, ...posOf(w, job.phase === 'fetch' ? job.st : job.hut), { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid } = ctx, st = w.get(job.hut, 'Structure');
      if (!st?.upgrade) return 'DONE';
      const lv = upgradeOf(st), camp = st.kind === 'camp' ? ' para el campamento' : '';
      job.label = job.phase === 'fetch' ? `Buscando material para la ${lv.name.toLowerCase()}` : `Construyendo una ${lv.name.toLowerCase()}${camp}`;
      if (!arrived(ctx, e)) return 'RUNNING';
      const inv = w.get(e, 'Inventory');
      if (job.phase === 'fetch') {
        if (inv.cap - total(inv) < 4) unload(ctx, e, job.st);
        for (const [k, n] of Object.entries(upgradeMissing(st))) put(inv, k, take(w.get(job.st, 'Inventory'), k, Math.max(0, Math.min(n - countOf(inv, k), inv.cap - Object.values(inv.items).reduce((a, q) => a + q, 0)))));
        job.phase = 'go';
        job.ok = goTo(ctx, e, ...posOf(w, job.hut), { adjacent: true, maxNodes: 4000 });
        return 'RUNNING';
      }
      for (const [k, n] of Object.entries(upgradeMissing(st))) { const own = take(inv, k, n); st.upgrade.have[k] = (st.upgrade.have[k] ?? 0) + own + (job.st === job.hut ? take(w.get(job.st, 'Inventory'), k, n - own) : 0); }   // en el campamento el material ya está ahí mismo
      ctx.village.upgradeNeed = upgradeMissing(st);
      if (Object.keys(ctx.village.upgradeNeed).length) return 'FAIL';          // faltó material: que junten más
      if (++st.upgrade.work < lv.ticks) return 'RUNNING';
      raised(ctx, e, `una ${lv.name.toLowerCase()}`);
      finishUpgrade(w, grid, ctx.village, job.hut);
      return 'DONE';
    },
    end(ctx, e) { if (ctx.village.upgradeBy === e) ctx.village.upgradeBy = null; },
  },

  // Arar, sembrar o cosechar una casilla de granja.
  Farm: {
    label: 'Trabajando en la granja',
    // La gavilla va en brazos, además de la bolsa. Las habas polinizadas dan más que el trigo.
    fits(inv, out) { return reach(inv) >= Object.values(out).reduce((a, b) => a + b, 0); },
    across(ctx, job) {                                                 // un campo que se animaron a hacer del otro lado de la frontera
      if (!grabAt(ctx.village, job.tile)) return;
      goAbroad(ctx, job, job.tile, 'land');
      if (job.abroad) { job.abroad.doing = 'haciendo un campo'; job.label = `${WORK_LABEL[job.work]}${abroadText(ctx, job)}`; }
    },
    start(ctx, e, job) {
      const { w, grid } = ctx, [x, y] = posOf(w, e), st = w.get(e, 'Home')?.storage;
      const seeds = seedsIn(w.get(e, 'Inventory')) + (st != null ? seedsIn(w.get(st, 'Inventory')) : 0);
      job.tile = findFarmWork(ctx, e, x, y, seeds > 0);
      const ears = job.tile >= 0 && (farmWork(grid, job.tile) !== 'till' || (ctx.village?.toSow ?? 0) < 4) ? -1 : gleanSpot(ctx, e, x, y);
      if (ears >= 0) {
        job.tile = ears; job.work = 'glean'; job.left = 0; job.label = 'Juntando semillas silvestres'; grid.farmReserved.set(ears, e);
        job.ok = goTo(ctx, e, ears % grid.w, (ears / grid.w) | 0, { maxNodes: 2000 });
        return;
      }
      if (job.tile < 0) { job.ok = false; return; }
      job.work = farmWork(grid, job.tile);
      grid.farmReserved.set(job.tile, e);
      job.left = Math.round(WORK_TICKS[job.work] * pace(w, e, 'farm') * (job.work === 'till' ? HOES[hoeOf(w, e)?.kind]?.slow ?? 1 : 1));
      if (job.work === 'till' && !hoeOf(w, e)) {                         // la azada está en el almacén: primero va a buscarla
        job.phase = 'fetch'; job.label = 'Yendo a buscar una azada al almacén';
        job.ok = goTo(ctx, e, ...posOf(w, st), { adjacent: true, maxNodes: 4000 });
        return;
      }
      const inv = w.get(e, 'Inventory');                                 // lo que trae cada casilla no le entra: primero deja lo que lleva en el almacén (pedido del dueño)
      if (job.work === 'harvest' && st != null && !this.fits(inv, yieldOf(grid, job.tile)) && foreignAt(grid, ctx.village, job.tile) < 0) {
        const to = dropPoint(w, ctx.village, st, ...posF(w, e));
        if (goTo(ctx, e, ...posOf(w, to), { adjacent: true, maxNodes: 4000 })) { job.phase = 'drop'; job.ok = true; job.label = 'Dejando lo que lleva en el almacén para poder cosechar'; return; }
      }
      askEscort(ctx, e, job.tile, true);
      job.ok = goTo(ctx, e, job.tile % grid.w, (job.tile / grid.w) | 0, { maxNodes: 4000 });
      if (job.ok && job.work === 'harvest') goAbroad(ctx, job, job.tile, 'wheat');
      else if (job.ok) this.across(ctx, job);
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid } = ctx, i = job.tile;
      if (job.abroad?.held > ctx.tick) return 'RUNNING';
      if (job.work === 'glean') {
        if (!arrived(ctx, e)) return 'RUNNING';
        if (++job.left % 14) return 'RUNNING';
        const inv = w.get(e, 'Inventory');
        if (!(grid.grass[i] > 0.2) || !put(inv, ctx.rng() < 0.4 ? 'vseeds' : 'seeds', 1)) return job.left > 14 ? 'DONE' : 'FAIL';
        grid.grass[i] -= EAR_COST;
        return seedsIn(inv) >= HANDFUL || total(inv) >= inv.cap ? 'DONE' : 'RUNNING';
      }
      if (farmWork(grid, i) !== job.work) return 'FAIL';               // alguien la cambió
      if (job.phase === 'drop') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const st = w.get(e, 'Home')?.storage;
        if (st == null || !w.has(st, 'Inventory')) return 'FAIL';
        unload(ctx, e, st);
        job.phase = null; job.ok = goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { maxNodes: 4000 });
        return job.ok ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'fetch') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const st = w.get(e, 'Home')?.storage;
        if (st == null || !takeHoe(w, e, w.get(st, 'Inventory'), ctx.village)) return 'FAIL';   // otro se llevó la última
        job.phase = null; job.left = Math.round(job.left * HOES[hoeOf(w, e).kind].slow);
        job.ok = goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { maxNodes: 4000 });
        if (job.ok) this.across(ctx, job);
        return job.ok ? 'RUNNING' : 'FAIL';
      }
      if (job.work === 'till' && !hoeOf(w, e)) return 'FAIL';
      if (!job.abroad) job.label = WORK_LABEL[job.work] + (job.work === 'harvest' && grid.crop[i] ? ` ${CROPS[grid.crop[i]].name}` : '') + (arrived(ctx, e) ? '' : ' (yendo)');
      if (!arrived(ctx, e)) return 'RUNNING';
      if (job.work === 'sow') { job.crop ??= this.choose(ctx, e, i); if (!job.abroad && job.crop) job.label = `Sembrando ${CROPS[job.crop].name}`; }
      // Trabajando mira las plantas: al bicho que ve comiéndolas lo saca con la mano. La oruga no se escapa; el saltamontes, casi siempre.
      if (job.pick > 0) { if (--job.pick) return 'RUNNING'; job.label = WORK_LABEL[job.work]; }
      if (job.left % 10 === 5 && !job.abroad) {
        const [px, py] = posF(w, e), b = pestAt(grid, px, py);
        if (b) { w.get(e, 'Position').face = b.x >= px ? 1 : -1; job.left--; job.pick = 14; job.label = b.k === 'caterpillar' ? 'Sacando una oruga del campo' : 'Corriendo un saltamontes del campo'; if (ctx.rng() < (b.k === 'caterpillar' ? 0.8 : 0.3)) { die(b, 'aldeano'); const T = (grid.eth ??= {}); T.sacaPlaga = (T.sacaPlaga ?? 0) + 1; } return 'RUNNING'; }
        if (chaseMouse(ctx, e, job, px, py)) return 'RUNNING';
      }
      if (job.left % 20 === 0 && job.work === 'till') burst(...tileMid(grid, i, 0.7), 'soil', ctx.rng);
      if (--job.left > 0) return 'RUNNING';
      if (job.work === 'till') {
        const h = hoeOf(w, e), T = (grid.eth ??= {}); T.arar = (T.arar ?? 0) + 1;
        if (--h.uses <= 0) { w.remove(e, 'Hoe'); const [x, y] = posF(w, e); floatText(x, y - 1.4, 'Se rompió la azada', '#cfd6dc'); }
        grid.farm[i] = FARM.TILLED; if (cutTree(grid, i, ctx.tick)) put(w.get(e, 'Inventory'), 'wood', 1); }   // arar despeja el árbol
      else if (job.work === 'sow') {
        const st = w.get(e, 'Home')?.storage;
        const store = st != null ? w.get(st, 'Inventory') : null, has = q => countOf(w.get(e, 'Inventory'), CROPS[q].seed) + countOf(store, CROPS[q].seed) > 0, k = has(job.crop ?? 0) ? job.crop ?? 0 : this.choose(ctx, e, i);   // si otro gastó la semilla mientras tanto, elige de nuevo
        if (!take(w.get(e, 'Inventory'), CROPS[k].seed, 1) && !(store && take(store, CROPS[k].seed, 1))) return 'FAIL';   // primero, las que lleva encima
        grid.crop[i] = k; grid.farm[i] = FARM.SOWN; grid.growth[i] = 0; if (grid.pollen) grid.pollen[i] = 0;
      } else {                                                          // cosechar: lo que se sembró y sus semillas
        const inv = w.get(e, 'Inventory'), crop = yieldOf(grid, i);
        if (!this.fits(inv, crop)) return 'FAIL';                      // si no pudo descargar, deja la casilla madura
        const out = Object.entries(crop); { const T = (grid.eth ??= {}); T[`siega:${CROPS[grid.crop[i]].id}`] = (T[`siega:${CROPS[grid.crop[i]].id}`] ?? 0) + 1; }
        for (const [k, n] of [...out].reverse()) tieUp(inv, k, n);      // primero las semillas: con la bolsa casi llena eran lo que se perdía, y sin ellas no hay otra siembra
        plus(...tileMid(grid, i, 0), out[0][1], out[0][0]);
        if (CROPS[grid.crop[i]].soil && grid.fertile) grid.fertile[i] = Math.max(grid.fertile[i], CROPS[grid.crop[i]].soil);
        grid.farm[i] = FARM.TILLED; grid.growth[i] = 0;
        tookAbroad(ctx, e, job);
      }
      practice(ctx, e, 'farm', 0.02);
      return this.another(ctx, e, job) ? 'RUNNING' : 'DONE';
    },
    choose(ctx, e, i) { const st = ctx.w.get(e, 'Home')?.storage; return cropFor(ctx.grid, i, st != null ? ctx.w.get(st, 'Inventory') : null, ctx.villagers ?? 6, ctx.w.get(e, 'Inventory')); },   // trigo, verduras, girasoles o algodón (world/harvest.js)
    // Ya que está en el campo, sigue con la casilla de al lado: antes cada una era un viaje entero, y los campos quedaban sin sembrar.
    another(ctx, e, job) {
      const { w, grid } = ctx, n = w.get(e, 'Needs'), inv = w.get(e, 'Inventory'), st = w.get(e, 'Home')?.storage, [x, y] = posOf(w, e);
      if (job.abroad || (job.rows = (job.rows ?? 0) + 1) >= 12 || n.hunger < 0.3 || n.energy < 0.25 || (n.thirst ?? 1) < 0.25) return false;
      const seeds = seedsIn(inv) + (st != null ? seedsIn(w.get(st, 'Inventory')) : 0), t = findFarmWork(ctx, e, x, y, seeds > 0);
      if (t < 0 || grabAt(ctx.village, t) || foreignAt(grid, ctx.village, t) >= 0 || Math.hypot(t % grid.w - x, ((t / grid.w) | 0) - y) > 6) return false;
      const work = farmWork(grid, t);
      if (work === 'harvest' ? !this.fits(inv, yieldOf(grid, t)) : total(inv) >= inv.cap) return false;
      if ((work === 'till' && !hoeOf(w, e)) || !goTo(ctx, e, t % grid.w, (t / grid.w) | 0, { maxNodes: 1500 })) return false;
      if (grid.farmReserved.get(job.tile) === e) grid.farmReserved.delete(job.tile);
      grid.farmReserved.set(t, e); job.tile = t; job.work = work; job.crop = undefined;
      job.left = Math.round(WORK_TICKS[work] * pace(w, e, 'farm') * (work === 'till' ? HOES[hoeOf(w, e)?.kind]?.slow ?? 1 : 1));
      return true;
    },
    end(ctx, e, job) { if (job.tile >= 0 && ctx.grid.farmReserved.get(job.tile) === e) ctx.grid.farmReserved.delete(job.tile); ctx.grid.escortReq?.delete(e); },
  },

  // Abonar: junta una bosta y la desparrama en el campo. La tierra queda mejor unos días y lo sembrado crece más rápido (ashMul, world/volcano.js).
  Manure: {
    label: 'Juntando bosta para abonar el campo',
    start(ctx, e, job) {
      const { grid } = ctx, [x, y] = posF(ctx.w, e), s = manureSpot(ctx, e, x, y), d = s && dungOf(grid).find(q => q.id === s.id);
      if (!d) { job.ok = false; return; }
      (grid.muckTaken ??= new Map()).set(d.id, ctx.tick + 400); job.id = d.id; job.tile = s.tile; job.phase = 'pick'; job.left = 25;
      job.ok = goTo(ctx, e, Math.floor(d.x), Math.floor(d.y), { maxNodes: 3000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, grid } = ctx;
      if (!arrived(ctx, e)) return 'RUNNING';
      job.act = 'pat'; if (job.phase === 'spread' && job.left % 10 === 5) burst(...tileMid(grid, job.tile, 0.7), 'soil', ctx.rng);
      if (--job.left > 0) return 'RUNNING';
      job.act = null;
      if (job.phase === 'pick') {
        const d = dungOf(grid).find(q => q.id === job.id); if (!d) return 'FAIL';   // se la comieron las larvas o la deshizo la lluvia
        job.load = Math.max(1, Math.round(MUCK_TILES * Math.min(1, d.m))); d.m = 0; grid.bugLife.dung = grid.bugLife.dung.filter(q => q !== d);
        job.phase = 'spread'; job.left = 30; job.label = 'Llevando bosta al campo';
        job.ok = goTo(ctx, e, job.tile % grid.w, (job.tile / grid.w) | 0, { maxNodes: 4000 });
        return job.ok ? 'RUNNING' : 'FAIL';
      }
      const vid = ctx.village?.id ?? 0, tx = job.tile % grid.w, ty = (job.tile / grid.w) | 0;
      const L = grid.farmList.filter(i => Math.hypot(i % grid.w - tx, ((i / grid.w) | 0) - ty) < 3.2 && grid.fertile[i] < 2 && (grid.farm[i] === FARM.TILLED || grid.farm[i] === FARM.SOWN) && fieldOwner(grid, i) === vid)
        .sort((a, b) => Math.hypot(a % grid.w - tx, ((a / grid.w) | 0) - ty) - Math.hypot(b % grid.w - tx, ((b / grid.w) | 0) - ty)).slice(0, job.load);
      for (const i of L) grid.fertile[i] = MUCK_DAYS;
      if (L.length) { burst(...tileMid(grid, L[0], 0.7), 'soil', ctx.rng); const T = (grid.eth ??= {}); T.abona = (T.abona ?? 0) + L.length; }
      practice(ctx, e, 'farm', 0.02);
      return 'DONE';
    },
    end(ctx, e, job) { ctx.grid.muckTaken?.delete(job.id); },
  },

  Forage: {
    label: 'Recolectando bayas',
    start(ctx, e, job) {
      const [x, y] = posOf(ctx.w, e);
      ctx.self = e;
      const far = starved(ctx, e);
      job.bush = findBush(ctx, x, y, far ? FAR_FOOD : 40, respect(ctx, e, 'berries'));
      if (job.bush < 0) { job.ok = false; return; }
      ctx.grid.bushReserved.set(job.bush, e);
      askEscort(ctx, e, job.bush);
      job.ok = goTo(ctx, e, job.bush % ctx.grid.w, (job.bush / ctx.grid.w) | 0, { adjacent: true, maxNodes: far ? 12000 : 4000 });
      job.next = 0;
      if (job.ok) goAbroad(ctx, job, job.bush, 'berries');
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (job.abroad?.held > ctx.tick) return 'RUNNING';
      if (!arrived(ctx, e) && !job.near) return 'RUNNING';
      const { grid, w, tick } = ctx, inv = w.get(e, 'Inventory'), at = closeIn(ctx, e, bushFood(grid, job.bush), job);   // al costado de la mata, con las manos en las ramas
      if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      if (tick < job.next) return 'RUNNING';
      job.next = tick + (job.per = Math.round(12 * pace(w, e, 'gather')));   // per: lo que dura el gesto (render/entity-render.js)
      if (grid.berries[job.bush] < 1) return this.another(ctx, e, job) ? 'RUNNING' : 'DONE';
      grid.berries[job.bush] -= 1; job.got = 1;
      const n = w.get(e, 'Needs'); job.ate = n.hunger < 0.35;
      if (n.hunger < 0.35) n.hunger = Math.min(1, n.hunger + BERRY_FOOD);   // con mucha hambre se la come
      else if (!put(inv, 'berries', 1)) return 'DONE';
      if (ctx.rng() < 0.2) put(inv, 'seeds', 1);
      if (ctx.rng() < 0.3) practice(ctx, e, 'gather', 0.01);                          // entre las matas juntan granos silvestres: las primeras semillas
      return total(inv) >= inv.cap ? 'DONE' : 'RUNNING';
    },
    // Una mata da dos o tres bayas: sigue por las de alrededor hasta llenar la bolsa, en vez de volver al almacén con un puñado.
    another(ctx, e, job) {
      const { w, grid } = ctx, n = w.get(e, 'Needs'), inv = w.get(e, 'Inventory'), [x, y] = posOf(w, e);
      if (job.abroad || !job.got || (job.bushes = (job.bushes ?? 1) + 1) > 8 || n.energy < 0.2 || (n.thirst ?? 1) < 0.25 || total(inv) >= inv.cap) return false;
      ctx.self = e; const t = findBush(ctx, x, y, 14, respect(ctx, e, 'berries'));
      if (t < 0 || t === job.bush || foreignAt(grid, ctx.village, t) >= 0 || !goTo(ctx, e, t % grid.w, (t / grid.w) | 0, { adjacent: true, maxNodes: 1500 })) return false;
      if (grid.bushReserved.get(job.bush) === e) grid.bushReserved.delete(job.bush);
      grid.bushReserved.set(t, e); job.bush = t; job.near = false; job.next = 0;
      return true;
    },
    end(ctx, e, job) { if (job.got) tookAbroad(ctx, e, job); if (job.bush >= 0 && ctx.grid.bushReserved?.get(job.bush) === e) ctx.grid.bushReserved.delete(job.bush); ctx.grid.escortReq?.delete(e); },
  },

  // Cosechar un frutal, un girasol, algodón o una mata medicinal: va hasta la planta y saca de a uno lo que de verdad tiene.
  // El bananero da un solo cacho por tallo: se lo corta entero y del pie sale otro (world/harvest.js).
  PickFruit: {
    label: 'Juntando fruta',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, [x, y] = posOf(w, e), n = w.get(e, 'Needs'), st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null;
      const f = findHarvest(grid, x, y, { store, people: ctx.villagers ?? 6, foodOnly: n.hunger < 0.35 && !homeFood(w, e) && !foodAt(w, ctx.village, e, store, foodIn(store), tick), self: e, tick, max: starved(ctx, e) ? FAR_FOOD : undefined, near: pull(ctx, e) });
      job.tile = f?.i ?? -1;
      if (!f) { job.ok = false; return; }
      (grid.pickReserved ??= new Map()).set(f.i, e);
      const p = plantOf(grid, f.i); job.label = p.verb; job.item = p.item; job.next = 0; job.got = 0;
      askEscort(ctx, e, f.i);
      job.ok = goTo(ctx, e, f.i % grid.w, (f.i / grid.w) | 0, { adjacent: true, maxNodes: starved(ctx, e) ? 12000 : 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e) && !job.near) return 'RUNNING';
      const { grid, w, tick } = ctx, i = job.tile, p = plantOf(grid, i), inv = w.get(e, 'Inventory');
      if (!p || p.item !== job.item || (p.tree && !grid.tree[i])) return job.got ? 'DONE' : 'FAIL';   // la talaron o se quemó
      const [mx, my] = tileMid(grid, i, 0.7), at = closeIn(ctx, e, p.tree ? treeFood(grid, i) : spotFood(mx, my, 0.12), job);
      if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      if (tick < job.next) return 'RUNNING';
      const first = !job.next;
      job.next = tick + (job.per = Math.round((p.stalk ? 60 : 13) * pace(w, e, 'gather')));
      if (first) return 'RUNNING';
      const n = w.get(e, 'Needs'), take1 = () => { if (grid.fruit[i] < 1) return false; grid.fruit[i] -= 1; return true; };
      if (ctx.rng() < 0.4) burst(mx, my - (p.tree ? 0.9 : 0.1), 'leaf', ctx.rng);
      if (p.stalk && total(inv) < inv.cap) {
        let c = 0; while (total(inv) < inv.cap && take1()) { put(inv, p.item, 1); c++; }
        if (c) { plus(mx, my - 1, c, p.item); practice(ctx, e, 'gather', 0.03); job.got += c; grid.fruit[i] = 0; cutTree(grid, i, tick, 3); }
        return c ? 'DONE' : 'FAIL';
      }
      if (GOOD_FOODS[p.item] && n.hunger < 0.35 && grid.fruit[i] >= 1) { take1(); ate(w, e, p.item); n.hunger = Math.min(1, n.hunger + GOOD_FOODS[p.item]); n.thirst = Math.min(1, (n.thirst ?? 1) + 0.04); job.got++; job.ate = true; return 'RUNNING'; }   // con hambre, se la come ahí mismo
      if (total(inv) >= inv.cap || !take1()) { if (job.got) plus(mx, my - 1, job.got, p.item); return job.got ? 'DONE' : 'FAIL'; }
      put(inv, p.item, 1); job.got++; job.ate = false;
      if (ctx.rng() < 0.3) practice(ctx, e, 'gather', 0.01);
      return 'RUNNING';
    },
    end(ctx, e, job) { if (job.tile >= 0 && ctx.grid.pickReserved?.get(job.tile) === e) ctx.grid.pickReserved.delete(job.tile); ctx.grid.escortReq?.delete(e); },
  },

  // Plantar el monte de frutales y las matas medicinales: saca del almacén una fruta (o un gajo) de las que juntaron y la planta
  // en hilera afuera del pueblo. Qué y dónde lo piensa orchardPlan (world/harvest.js) según lo que tienen y lo que les falta.
  PlantOrchard: {
    label: 'Plantando un frutal',
    start(ctx, e, job) {
      const { w, village } = ctx, plan = village?.orchardPlan; job.st = w.get(e, 'Home')?.storage;
      if (!plan || job.st == null || (village.orchardBy != null && village.orchardBy !== e && w.get(village.orchardBy, 'Brain')?.job?.type === 'PlantOrchard')) { job.ok = false; return; }
      village.orchardBy = e; job.tile = plan.i; job.k = plan.k; job.left = Math.round(45 * pace(w, e, 'farm'));
      const p = PLANTS[plan.k]; job.item = p.item; job.phase = 'fetch'; job.label = `Buscando qué plantar: ${p.name.toLowerCase()}`;
      job.ok = goTo(ctx, e, ...posOf(w, job.st), { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid, village } = ctx, inv = w.get(e, 'Inventory'), i = job.tile, p = PLANTS[job.k];
      if (job.phase === 'fetch') {
        if (!take(w.get(job.st, 'Inventory'), job.item, 1)) return 'FAIL';
        put(inv, job.item, 1); job.phase = 'plant'; job.label = `Plantando ${p.herb ? '' : 'un '}${p.name.toLowerCase()}`;
        job.ok = goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 4000 });
        return job.ok ? 'RUNNING' : 'FAIL';
      }
      const [mx, my] = tileMid(grid, i, 0.7); w.get(e, 'Position').face = Math.sign(mx - w.get(e, 'Position').x) || 1;
      if (job.left % 15 === 0) burst(mx, my, 'soil', ctx.rng);
      if (--job.left > 0) return 'RUNNING';
      village.orchardPlan = null;
      if (!plantIt(grid, village, i, job.k, ctx.tick) || !take(inv, job.item, 1)) return 'FAIL';
      burst(mx, my, 'leaf', ctx.rng); practice(ctx, e, 'farm', 0.03);
      if (village.plantedCount === 1 || (p.tree && !(village.plantedKinds ??= []).includes(p.id))) { (village.plantedKinds ??= []).push(p.id); (village.log ??= []).push({ day: Math.floor(ctx.tick / TICKS_PER_DAY) + 1, text: `${nameOf(w, e)} plantó ${p.herb ? '' : 'el primer '}${p.name.toLowerCase()} de la aldea` }); }
      return 'DONE';
    },
    end(ctx, e) { if (ctx.village?.orchardBy === e) ctx.village.orchardBy = null; },
  },

  // Miel de un panal silvestre: va, lo ahúma para calmar a las abejas y saca solo lo que sobra. Alguna picadura cae igual.
  Honey: {
    label: 'Yendo a buscar miel',
    start(ctx, e, job) {
      const p = ctx.w.get(e, 'Position');
      job.hv = hiveForHarvest(ctx.grid, p.x, p.y, 30, ctx.tick, e); job.t = 0;
      if (!job.hv) { job.ok = false; return; }
      job.hv.taker = e; job.hv.takenAt = ctx.tick;
      const hv = job.hv, front = [Math.floor(hv.ex ?? 0), hv.y + 1];             // en el colmenar, justo adelante del canasto que va a abrir
      job.ok = (hv.kept && ctx.grid.passable(...front) && goTo(ctx, e, ...front, { maxNodes: 4000 })) || goTo(ctx, e, hv.x, hv.y, { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok || job.hv.dead) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, tick, rng } = ctx, p = w.get(e, 'Position'), h = job.hv;
      job.t++;
      const fem = h.name.startsWith('Colmena'), where = h.kept ? ' del colmenar' : '';
      job.act = job.t < 50 ? 'smoke' : 'reach'; p.dir = 'side'; p.face = Math.sign((h.kept ? h.ex : h.x + 0.5) - p.x) || p.face; if (h.kept && Math.abs(h.ex - p.x) < 0.8) p.dir = 'up';
      job.label = job.t < 50 ? `Ahumando ${fem ? 'la' : 'el'} ${h.name}${where}` : `Sacando miel ${fem ? 'de la' : 'del'} ${h.name}${where}`;
      if (job.t % 12 === 1) burst(h.kept ? h.ex : h.x + 0.8, h.kept ? h.ey - h.ez : h.y + 0.4, 'smoke');
      if (job.t < 80) return 'RUNNING';
      const n = put(w.get(e, 'Inventory'), 'honey', honeyToTake(ctx.grid, h));
      h.honey -= n; h.harvestedAt = tick;
      stirHive(h, e, tick, h.kept ? 40 : 90);                                   // las abejas salen igual, pero ahumadas pican poco (y las del colmenar están mansas)
      if (rng() < (h.kept ? 0.12 : 0.35)) { const hp = w.get(e, 'Health'); hp.hp -= 4; hp.cause = 'picaduras'; floatText(p.x, p.y - 1.4, '¡Ay, una picadura!', '#ff8a7a'); }
      if (n) { plus(p.x, p.y - 1, n, 'honey'); practice(ctx, e, 'gather', 0.02); }
      return n ? 'DONE' : 'FAIL';
    },
    end(ctx, e, job) { if (job.hv?.taker === e) job.hv.taker = null; },
  },

  Haul: {
    label: 'Llevando cosas al almacén',
    start(ctx, e, job) {
      const st = ctx.w.get(e, 'Home')?.storage;
      if (st == null || !ctx.w.has(st, 'Inventory')) { job.ok = false; return; }
      const H = stopAt(ctx, e, st);                                      // primero deja en su casa lo que quiere guardar para los suyos (world/pantry.js)
      if (H != null && goFront(ctx, e, H)) { job.to = H; job.home = true; job.label = 'Guardando comida en su casa'; job.ok = true; return; }
      this.toStore(ctx, e, job, st);
    },
    toStore(ctx, e, job, st) {
      job.home = false; job.shown = 0; job.label = undefined;
      const [x, y] = posF(ctx.w, e), to = dropPoint(ctx.w, ctx.village, st, x, y);   // almacén o zona de acopio más cerca
      if (to !== st) job.label = 'Llevando cosas a la zona de acopio';
      const G = mostlyFood(ctx.w.get(e, 'Inventory')) ? granaryOf(ctx.w, ctx.village) : null;   // la comida va al granero
      if (G != null) { const [gx, gy] = posOf(ctx.w, G); if (goTo(ctx, e, gx, gy, { adjacent: true, maxNodes: 4000 })) { job.to = G; job.label = 'Guardando comida en el granero'; job.ok = true; return; } }
      const [sx, sy] = posOf(ctx.w, to); job.to = to;
      job.ok = goTo(ctx, e, sx, sy, { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      if (!job.shown) { job.shown = 1; if (startVisit(ctx, e, job.to, true)) return 'RUNNING'; }   // entra con la carga y la deja adentro
      const { w } = ctx, inv = w.get(e, 'Inventory'), st = w.get(e, 'Home').storage;
      if (job.home) { keep(ctx, e, job.to); if (total(inv) <= 0 || st == null || !w.has(st, 'Inventory')) return 'DONE'; this.toStore(ctx, e, job, st); return job.ok ? 'RUNNING' : 'FAIL'; }   // y con el resto sigue al almacén
      unload(ctx, e, st);
      takeNet(w, e, w.get(st, 'Inventory'));                               // el que pesca se lleva la red
      if (hoeOf(w, e) && w.get(e, 'Brain').task !== 'farmer') returnHoe(w, e, w.get(st, 'Inventory'), ctx.village);   // ya no trabaja el campo: deja la azada para otro
      return 'DONE';
    },
  },

  // En su casa casi no queda comida: va a buscar al almacén, o a la casa vacía de un pariente, y la trae (world/pantry.js).
  StockHome: {
    label: 'Buscando comida para su casa',
    start(ctx, e, job) { const S = supplyFor(ctx, e); job.ok = !!S && goFront(ctx, e, S.from); if (job.ok) Object.assign(job, S, { phase: 'fetch' }); else ctx.w.get(e, 'Brain').stockGo = false; },
    step(ctx, e, job) {
      const { w } = ctx; if (!job.ok || !w.has(job.h, 'Structure') || !w.has(job.from, 'Structure')) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      if (!job.shown) { job.shown = 1; if (startVisit(ctx, e, job.phase === 'fetch' ? job.from : job.h, true)) return 'RUNNING'; }
      if (job.phase === 'fetch') { job.got = loadUp(ctx, e, job.from, job.h); if (!job.got) { w.get(e, 'Brain').stockGo = false; return 'FAIL'; } job.phase = 'home'; job.shown = 0; job.label = 'Llevando comida a su casa'; return goFront(ctx, e, job.h) ? 'RUNNING' : 'FAIL'; }
      keep(ctx, e, job.h, job.got); eased(w, e, 'larder'); return 'DONE';
    },
  },

  // Come lo que lleva encima; si no, lo de su casa, lo del almacén, o lo que le convide un vecino.
  EatStored: {
    label: 'Comiendo',
    start(ctx, e, job) {
      const { w } = ctx, inv = w.get(e, 'Inventory');
      job.next = 0; job.brisk = w.get(e, 'Needs').hunger < 0.4;             // el que tiene hambre de verdad apura el paso
      if (foodIn(inv) > 0) { job.from = inv; job.ok = true; w.get(e, 'Mover').path.length = 0; return; }
      const st = w.get(e, 'Home')?.storage, here = w.get(e, 'Position'), far = q => { const p = w.get(q, 'Position'); return Math.hypot(p.x - here.x, p.y - here.y); };
      const H = homeOfOne(w, e), atHome = homeFood(w, e), S = st != null && w.has(st, 'Inventory') ? w.get(st, 'Inventory') : null, common = S ? foodAt(w, ctx.village, e, S, foodIn(S), ctx.tick) : 0;
      if (atHome && !ctx.village?.evac && (!common || far(H) < far(st) + 16) && goFront(ctx, e, H)) { job.from = w.get(H, 'Inventory'); job.at = H; job.label = 'Yendo a comer a su casa'; job.ok = true; return; }   // lo de su casa va primero
      if (!common) { const U = luresHome(w, e); if (U != null && !ctx.village?.evac && ctx.rng() < 0.5 && goFront(ctx, e, U)) { job.at = U; job.seek = 1; job.label = 'Busca en su casa si queda algo de comer'; job.ok = true; return; } }   // no queda nada, pero alguien guardó carne de unicornio y no le avisó
      if (!common) { const D = doorFor(ctx, e); if (D != null && goFront(ctx, e, D)) { job.door = job.at = D; job.label = 'Va a pedir comida a la casa de un vecino'; job.ok = true; return; } }
      if (!S) { job.ok = false; return; }
      job.from = S; job.at = st;
      const G = granaryOf(w, ctx.village);
      if (G != null && far(G) < far(st)) { const [gx, gy] = posOf(w, G); if (goTo(ctx, e, gx, gy, { adjacent: true, maxNodes: 4000 })) { job.at = G; job.label = 'Buscando comida en el granero'; job.ok = true; return; } }   // si le queda más cerca
      const [sx, sy] = posOf(w, st);
      job.ok = goTo(ctx, e, sx, sy, { adjacent: true, maxNodes: 4000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const st = ctx.w.get(e, 'Home')?.storage;
      if (job.door != null) { const r = knock(ctx, e, job.door); job.door = null; if (r === 'no') return 'FAIL'; job.shown = 1; job.label = r === 'got' ? 'Comiendo lo que le convidaron' : 'Comiendo a escondidas'; job.from = ctx.w.get(e, 'Inventory'); }
      if (!job.shown) { job.shown = 1; if ((job.at !== st && job.at != null && ctx.w.has(job.at, 'Structure') || st != null && job.from === ctx.w.get(st, 'Inventory')) && startVisit(ctx, e, job.at ?? st, true)) return 'RUNNING'; job.label = undefined; }   // entra a buscar la comida y la come afuera
      if (!job.uni) { job.uni = 1; if (findFlesh(ctx.w, ctx.grid, e, job.at, homeFood(ctx.w, e), ctx.tick, ctx.rng) || job.seek) return 'DONE'; }   // la carne de unicornio que escondió otro (world/unicorn-curse.js)
      if (ctx.tick < job.next) return 'RUNNING';
      job.next = ctx.tick + 15;
      if (job.from === ctx.w.get(ctx.w.get(e, 'Home')?.storage, 'Inventory')) grabBasket(ctx.w, e, job.from, ctx.grid);   // ya que está en el almacén
      const n = ctx.w.get(e, 'Needs');
      const b = ctx.w.get(e, 'Brain');                                       // lo que se echa a perder primero, pero cada uno con sus gustos
      const had = EAT_TURN.filter(q => countOf(job.from, q[0]) > 0), turns = [...new Set(had.map(q => q[1]))];
      const order = had.map(([f, t]) => [f, turns.indexOf(t) * 0.15 - (HUMAN_FOODS[f] && b ? taste(b, f, 'human') - 1 : 0) * 0.6]).sort((a, c) => a[1] - c[1]).map(q => q[0]), item = job.from === ctx.w.get(ctx.village?.storage, 'Inventory') ? bite(ctx, ctx.village, e, order, job.from) : order[0];   // lo suyo, lo de su casa, lo de todos, o lo que le den
      if (!item || !take(job.from, item, 1)) return n.hunger > 0.5 || job.at != null && job.at !== st ? 'DONE' : 'FAIL';   // (se terminó lo de su casa: vuelve a pensar dónde seguir)
      { const T = (ctx.grid.eth ??= {}); T[`come:${item}`] = (T[`come:${item}`] ?? 0) + 1; }
      ate(ctx.w, e, item); dropScrap(ctx, e, item);                       // si hay un perro o un gato cerca, a veces le tira lo que le queda
      n.hunger = Math.min(1, n.hunger + FOODS[item]);
      return n.hunger >= 0.95 ? 'DONE' : 'RUNNING';
    },
  },

  // Va a su choza y duerme en su cama; sin choza, duerme donde está.
  // Pescar desde la orilla: va junto a aguas bajas con peces, tira la línea y espera a que pique.
  // Incendio: corre al árbol que arde más cerca del centro de su aldea y lo apaga a baldazos (el árbol se salva).
  Extinguish: {
    label: 'Corriendo a apagar el fuego',
    start(ctx, e, job) {
      const { w, grid, village } = ctx, c = village?.center;
      job.i = c ? nearestFire(grid, c[0], c[1], 26) : -1;
      if (job.i >= 0) {                                       // primero el fuego que amenaza casas, y entre esos el más cercano a mí
        const houses = [...w.query('Structure', 'Position')].map(h => w.get(h, 'Position')).filter(q => Math.hypot(q.x - c[0], q.y - c[1]) < 30);
        const [mx, my] = posOf(w, e);
        let bs = Infinity;
        for (const i of grid.fireList) {
          if (grid.fireTaken?.get(i) > 1) continue;          // ya hay dos apagando ese
          const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
          if (Math.hypot(x - c[0], y - c[1]) > 26) continue;
          let near = 12; for (const q of houses) near = Math.min(near, Math.hypot(q.x - x, q.y - y));
          const sc = near * 2 + Math.hypot(x - mx, y - my) * 0.4;
          if (sc < bs) { bs = sc; job.i = i; }
        }
        (grid.fireTaken ??= new Map()).set(job.i, (grid.fireTaken.get(job.i) ?? 0) + 1);
      }
      if (job.i < 0) { job.ok = false; return; }
      job.ok = goTo(ctx, e, job.i % grid.w, (job.i / grid.w) | 0, { adjacent: true, maxNodes: 5000 });
      w.get(e, 'Mover').run = true;
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, x = job.i % grid.w, y = (job.i / grid.w) | 0;
      if (!job.ok) return 'FAIL';
      if (!grid.fire?.[job.i]) return 'DONE';
      if (!arrived(ctx, e)) return 'RUNNING';
      job.label = 'Apagando el fuego';
      const p = w.get(e, 'Position'); p.face = Math.sign(x + 0.5 - p.x) || p.face;
      if (tick % 15 === 0) {
        grid.fire[job.i] = Math.max(0, grid.fire[job.i] - 50);
        burst(x + 0.5, y + 0.3, 'splash', ctx.rng); burst(x + 0.5, y, 'smoke', ctx.rng);
        if (!grid.fire[job.i]) { grid.burnt[job.i] = 25; floatText(x + 0.5, y - 0.5, '¡Apagado!', '#9fd7ff'); return 'DONE'; }
      }
      return 'RUNNING';
    },
    end(ctx, e, job) { const m = ctx.grid.fireTaken; if (m && job.i >= 0) { const n = (m.get(job.i) ?? 1) - 1; if (n > 0) m.set(job.i, n); else m.delete(job.i); } },
  },

  Escort: {
    label: 'Acompañando a un vecino',
    start(ctx, e, job) {
      const { w, grid } = ctx;
      job.who = openEscort(ctx, e);
      if (job.who == null) { job.ok = false; return; }
      grid.escortReq.get(job.who).by = e;
      const go = w.has(e, 'Soldier') ? mayEscort(ctx, e, job.who) : null;
      job.say = `Acompañando a ${w.get(job.who, 'Person')?.name ?? 'un vecino'}${go?.how === 'permiso' ? `, con permiso de ${w.get(go.by, 'Person')?.name ?? 'su jefe'}` : ''}`; job.label = job.say;
      const p = w.get(e, 'Position'); floatText(p.x, p.y - 1, '¡Te acompaño!', '#9fd7ff'); count(grid, `acompaña:${go?.how ?? 'vecino'}`);
      job.ok = goTo(ctx, e, ...posOf(w, job.who), { adjacent: true, maxNodes: 3000 }); job.next = ctx.tick + 30; job.since = ctx.tick;
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, r = grid.escortReq?.get(job.who);
      if (!job.ok || !r || r.by !== e || r.until <= tick || !w.has(job.who, 'Position')) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.who, 'Position');
      if (w.has(e, 'Soldier')) {                                         // le sale al paso a la fiera que se le arrima al otro
        if (job.foe == null && (tick + e) % 8 === 0) {
          if ((tick + e) % 64 === 0 && !covered(ctx, e)) return 'DONE';  // hace falta en el pueblo: vuelve
          const X = nearWard(ctx, e, job.who); if (X != null) { job.foe = X; job.push = 0; job.cries = 0; job.next = 0; job.at = tick; job.pathAt = 0; count(grid, `escoltaVe:${w.get(X, 'Species').id}`); }
        }
        if (job.foe != null) { confront(ctx, e, job, o => Math.hypot(o.x - q.x, o.y - q.y) < 11, 'Espanta a', ` para cuidar a ${w.get(job.who, 'Person')?.name ?? 'su vecino'}`); if (job.foe == null) { job.next = tick; job.label = job.say; } return 'RUNNING'; }
      }
      if (tick >= job.next && Math.hypot(p.x - q.x, p.y - q.y) > 2.2) { job.next = tick + 30; goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 1500 }); }
      if (arrived(ctx, e)) p.face = Math.sign(q.x - p.x) || p.face;   // se queda mirando, de guardia
      return 'RUNNING';
    },
    end(ctx, e, job) { const r = ctx.grid.escortReq?.get(job.who); if (r?.by === e) r.by = null; if (job.who != null && (job.since ?? 0) + 120 < ctx.tick) bond(ctx.w, e, job.who, 0.12); },   // lo acompañó: se hacen más amigos
  },

  // Alarma: el niño corre a su casa (o al almacén) y se queda adentro un rato.
  Hide: {
    label: 'Escondiéndose en casa',
    start(ctx, e, job) {
      const { w } = ctx, home = w.get(e, 'Home'), mom = w.get(e, 'Family')?.mother;
      const hut = home?.hut != null && w.has(home.hut, 'Position') ? home.hut : null;
      const to = hut ?? (home?.storage != null && w.has(home.storage, 'Position') ? home.storage : null) ?? (mom != null && w.has(mom, 'Position') ? mom : null);
      if (to == null) { job.ok = false; return; }
      job.ok = goTo(ctx, e, ...posOf(w, to), { adjacent: true, maxNodes: 3000 });
      w.get(e, 'Mover').run = true; job.wait = 0;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      ctx.w.get(e, 'Mover').run = false;
      return ++job.wait > 150 || (ctx.w.get(e, 'Brain').alertUntil ?? 0) <= ctx.tick ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  FishShore: {
    label: 'Yendo a pescar',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, [x, y] = posOf(w, e);
      if (!getTackle(ctx, e, job)) return;                               // primero la caña
      const bar = respect(ctx, e, 'fish'), s = grid.fish && shoreSpot(grid, x, y, 22, sparing(ctx, e, bar));   // ni en agua ajena ni en un lago que quiere dejar descansar
      if (!s && bar?.kept >= 0) { job.ok = false; coveted(ctx, 'fish', bar.kept); return; }   // hay peces, pero en la orilla de otro reino
      if (!s) { job.ok = false; (w.get(e, 'Brain').cooldown ??= {}).FishShore = tick + 1500; return; }
      job.label = 'Yendo a pescar'; job.water = s.water; job.ok = goTo(ctx, e, s.land[0], s.land[1], { maxNodes: 4000 });
      job.left = Math.round((150 + Math.floor(ctx.rng() * 120)) * pace(w, e, 'fish')); job.phase = 'go';
      if (job.ok) goAbroad(ctx, job, s.water[1] * grid.w + s.water[0], 'fish');
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (job.abroad?.held > ctx.tick) return 'RUNNING';
      if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid } = ctx, p = w.get(e, 'Position');
      if (GEAR.has(job.phase)) { const g = gearStep(ctx, e, job); if (g !== 'READY') return g; this.start(ctx, e, job); return job.ok ? 'RUNNING' : 'FAIL'; }
      const i = job.water[1] * grid.w + job.water[0], L = lakeAt(grid, i);
      if (job.phase === 'go' && !willFish(ctx, e, L, p.x, p.y)) return 'DONE';   // miró el agua: quedan pocos, los deja
      if (job.phase === 'go') { job.phase = 'cast'; job.label = `Pescando${abroadText(ctx, job)}`; p.face = Math.sign(job.water[0] + 0.5 - p.x) || p.face; }
      if (--job.left > 0) return 'RUNNING';
      const plan = catchPlan(ctx, e, L, castNet(w, e), REACH.shore), k = takeFish(grid, i, plan.n, plan.opt);
      if (!k) noBite(w.get(e, 'Brain'), L);
      practice(ctx, e, 'fish', 0.02);
      if (k) { put(w.get(e, 'Inventory'), 'fish', k); floatText(job.water[0] + 0.5, job.water[1] + 0.2, '¡Pez!', '#9fd7ff'); burst(job.water[0] + 0.5, job.water[1] + 0.5, 'splash', ctx.rng); tookAbroad(ctx, e, job); }
      const I = w.get(e, 'Inventory'), next = k && !job.abroad && I.cap - total(I) >= 2 && hasTackle(w, e) ? nextCast(grid, job.water, BOATS.boat.water) : null;
      if (next) {                                                         // pica y todavía le entra: se queda en la orilla y vuelve a tirar. Antes se iba con dos pescados, y en el camino se ponía con otra cosa (v929)
        job.water = next; const M = lakeAt(grid, next[1] * grid.w + next[0]);
        if (!willFish(ctx, e, M, p.x, p.y)) return 'DONE';
        job.left = Math.round((120 + Math.floor(ctx.rng() * 100)) * pace(w, e, 'fish')); p.face = Math.sign(next[0] + 0.5 - p.x) || p.face; return 'RUNNING';
      }
      return 'DONE';
    },
  },

  // Pescar en barco: va al muelle, sube, navega hasta un buen lugar, pesca y vuelve a descargar.
  FishBoat: {
    label: 'Yendo al muelle',
    start(ctx, e, job) {
      const { w } = ctx;
      if (!getTackle(ctx, e, job)) return;
      job.label = 'Yendo al muelle';
      job.boat = [...w.query('Boat')].find(b => { const bt = w.get(b, 'Boat'); return fishes(bt.kind) && (bt.village ?? 0) === (ctx.village?.id ?? 0) && bt.crew == null && w.has(bt.dock, 'Structure'); });
      if (job.boat == null) { job.ok = false; return; }
      const bt = w.get(job.boat, 'Boat');
      bt.crew = e; job.phase = 'walk';
      job.ok = goTo(ctx, e, ...posOf(w, bt.dock), { maxNodes: 4000 });
    },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx;
      if (job.ok && GEAR.has(job.phase)) {
        if (!arrived(ctx, e)) return 'RUNNING';
        const g = gearStep(ctx, e, job); if (g !== 'READY') return g;
        this.start(ctx, e, job); return job.ok ? 'RUNNING' : 'FAIL';
      }
      if (!job.ok || !w.has(job.boat, 'Boat')) return 'FAIL';
      const bt = w.get(job.boat, 'Boat'), def = BOATS[bt.kind];
      if (job.phase === 'walk') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const bar = respect(ctx, e, 'fish'), spot = seaSpot(grid, bt, rng, sparing(ctx, e, bar));
        if (!spot) return 'FAIL';
        job.spot = spot.at; bt.path = spot.path; job.phase = 'sail'; job.aboard = true;
        job.label = `Navegando en ${def.name === 'Balsa' ? 'la balsa' : 'el bote'}`;
        return 'RUNNING';
      }
      const sh = riding(ctx, e, job, bt, w.get(job.boat, 'Position'));    // un tiburón (world/shark-boat.js)
      if (sh === 'fight') return 'RUNNING';
      if (sh === 'home' && job.phase !== 'return') { const q = w.get(job.boat, 'Position'); bt.path = findPath(waterNav(grid, def.water), Math.floor(q.x), Math.floor(q.y), bt.home[0], bt.home[1], { maxNodes: 6000 }) ?? []; job.abroad = null; job.phase = 'return'; }
      if (job.phase === 'sail') { if (bt.path.length) return 'RUNNING'; job.phase = 'fish'; job.left = 220; goAbroad(ctx, job, job.spot[1] * grid.w + job.spot[0], 'fish'); if (job.abroad) job.abroad.sea = true; job.label = job.abroad ? `Pescando${abroadText(ctx, job).replace('en tierra', 'en la costa')}` : 'Pescando en el mar'; return 'RUNNING'; }
      if (job.phase === 'fish') {
        if (--job.left > 0) return 'RUNNING';
        const i = job.spot[1] * grid.w + job.spot[0], L = lakeAt(grid, i);
        let k = 0;
        if (willFish(ctx, e, L, job.spot[0] + 0.5, job.spot[1] + 0.5)) {
          castNet(w, e);                                                 // la caña o la red también se gastan arriba del barco
          const plan = catchPlan(ctx, e, L, def.catch, REACH.boat);
          k = takeFish(grid, i, plan.n, plan.opt); if (!k) noBite(w.get(e, 'Brain'), L);
        }
        if (k) { put(w.get(e, 'Inventory'), 'fish', k); floatText(job.spot[0] + 0.5, job.spot[1], `+${k} pescado`, '#9fd7ff'); burst(job.spot[0] + 0.5, job.spot[1] + 0.5, 'splash', rng); tookAbroad(ctx, e, job); }
        job.took = (job.took ?? 0) + k; job.casts = (job.casts ?? 0) + 1;
        const I = w.get(e, 'Inventory'), next = k && !job.abroad && ctx.clock.hour < 18.5 && job.took < def.catch * 2 && job.casts < 4 && I.cap - total(I) >= 2 && hasTackle(w, e) ? nextCast(grid, job.spot, def.water) : null;
        if (next) { job.spot = next; job.left = 110; return 'RUNNING'; }   // ya que está en el agua, tira al costado hasta juntar lo que carga: volvía de remar medio día con dos pescados, porque en una casilla no hay más (v929)
        job.abroad = null;
        bt.path = findPath(waterNav(grid, def.water), job.spot[0], job.spot[1], bt.home[0], bt.home[1], { maxNodes: 6000 }) ?? [];
        job.phase = 'return'; job.label = 'Volviendo al muelle';
        return 'RUNNING';
      }
      if (bt.path.length) return 'RUNNING';
      job.done = true;
      return 'DONE';
    },
    end(ctx, e, job) {
      const { w, grid } = ctx;
      if (job.boat == null || !w.has(job.boat, 'Boat')) return;
      const bt = w.get(job.boat, 'Boat');
      if (bt.crew === e) bt.crew = null;
      if (job.aboard) {                                                // baja en el muelle (o, si lo interrumpieron, vuelve de golpe)
        bt.path = []; const bp = w.get(job.boat, 'Position'); bp.x = bt.home[0] + 0.5; bp.y = bt.home[1] + 0.5;
        if (w.has(bt.dock, 'Position')) { const d = w.get(bt.dock, 'Position'), p = w.get(e, 'Position'); p.x = d.x; p.y = d.y; }
        rescueStranded(w, grid);
      }
    },
  },

  // Taller: lleva del almacén lo que pide la receta, trabaja en el molino o la herrería y se lleva lo hecho.
  Craft: {
    label: 'Trabajando en el taller',
    start(ctx, e, job) {
      const { w, village } = ctx, st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null;
      let adults = 0; for (const o of w.query('Person', 'Health')) if (lifeStage(w, o) !== 'young') adults++;
      job.recipe = wantedRecipe(w, village ?? {}, store, adults);
      const r = RECIPES[job.recipe], at = r && village?.[r.at];
      if (!r || at == null || !w.has(at, 'Structure') || Object.entries(r.cost).some(([k, n]) => countOf(store, k) < n)) { job.ok = false; return; }
      const hot = coalForge(store, r), cost = hot ?? r.cost;               // con carbón, dos del mismo hierro (world/coal-mine.js)
      const inv = w.get(e, 'Inventory'), lots = job.recipe === 'bread' ? batches(store, inv, adults) : 1, paid = Object.fromEntries(Object.entries(cost).map(([k, n]) => [k, n * lots]));
      if (job.recipe === 'bread') job.whose = grainOf(w, village, e, store, paid.wheat, ctx.tick);   // de quién es el trigo que se lleva (world/economy.js)
      for (const [k, n] of Object.entries(paid)) take(store, k, n);
      job.paid = paid; job.lots = lots; job.st = st; job.twice = !!hot;
      job.on = at; job.phase = at !== st && r.at !== 'dock' && r.at !== 'port' ? 'fetch' : null;       // primero pasa por el depósito a buscar con qué
      job.ok = job.phase ? goTo(ctx, e, ...posOf(w, st), { adjacent: true, maxNodes: 4000 }) || !(job.phase = null) && goFront(ctx, e, at) : r.at === 'dock' || r.at === 'port' ? goTo(ctx, e, ...posOf(w, at), { adjacent: true, maxNodes: 4000 }) : goFront(ctx, e, at);
      job.left = job.full = Math.round(r.ticks * (hot ? 1.4 : 1) * (1 + (lots - 1) * MORE)); job.label = hot ? `${r.label} con fuego de carbón` : r.label;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const r = RECIPES[job.recipe];
      if (job.phase === 'bring') {                                     // el pan horneado va derecho a la despensa de todos: antes se quedaba en la bolsa del que lo hacía
        if (!job.shown2) { job.shown2 = 1; if (startVisit(ctx, e, job.to, true)) return 'RUNNING'; }
        if (ctx.w.has(job.st, 'Inventory')) unload(ctx, e, job.st); return 'DONE';
      }
      if (!ctx.w.has(job.on, 'Position')) return 'FAIL';
      if (job.phase === 'fetch') { if (!job.shown) { job.shown = 1; if (startVisit(ctx, e, job.st, true)) return 'RUNNING'; } job.phase = r.at === 'mill' ? 'grind' : 'work'; return goFront(ctx, e, job.on) ? 'RUNNING' : 'FAIL'; }
      if (job.phase === 'grind') { job.phase = 'work'; if (startVisit(ctx, e, job.on, true)) return 'RUNNING'; }   // entra al molino con el trigo; después cierne la harina en la puerta
      { const p = ctx.w.get(e, 'Position'); p.dir = 'side'; p.face = Math.sign(ctx.w.get(job.on, 'Position').x - p.x) || p.face; }
      if (job.left % 30 === 0) burst(...posF(ctx.w, e), r.at === 'smithy' ? 'spark' : job.recipe === 'pot' || job.recipe === 'brick' ? (job.left % 60 ? 'smoke' : 'ember') : r.at === 'tavern' ? 'foam' : 'dust', ctx.rng);
      if (--job.left > 0) return 'RUNNING';
      if (job.recipe === 'bread') {
        this.loaves(ctx, e, job, job.lots); job.done = true;
        const to = granaryOf(ctx.w, ctx.village) ?? job.st; job.to = to; job.phase = 'bring'; job.label = 'Llevando el pan a guardar';
        return ctx.w.has(job.st, 'Inventory') && goTo(ctx, e, ...posOf(ctx.w, to), { adjacent: true, maxNodes: 4000 }) ? 'RUNNING' : 'DONE';
      }
      if (r.boat) { if (makeBoat(ctx.w, ctx.grid, ctx.village[r.at], r.boat)) floatText(...posF(ctx.w, e), `¡${BOATS[r.boat].name}!`, '#f2c94c'); }
      else for (const [k, n0] of Object.entries(r.out)) {
        const n = potteryOut(ctx.village ?? {}, k, n0 * (job.twice ? 2 : 1), ctx.tick, ctx.rng);
        const at = ctx.village?.[r.at], into = r.into && at != null && ctx.w.has(at, 'Inventory') ? ctx.w.get(at, 'Inventory') : ctx.w.get(e, 'Inventory');   // la bebida queda en las barricas de la taberna
        const kept = keepMadeHoe(ctx.w, e, k) || keepBasket(ctx.w, e, k, ctx.grid) || (k === 'rod' && keepRod(ctx.w, e)) ? 1 : 0; if (n > kept) put(into, k, n - kept);                    // la azada, la cesta o la caña recién hecha se la queda
        const [x, y] = posF(ctx.w, e); plus(x, y - 1, n, k);
      }
      job.done = true;
      return 'DONE';
    },
    // Saca del horno el pan de `lots` tandas. Le queda en los brazos, aunque sea más de lo que entra en la bolsa.
    loaves(ctx, e, job, lots) {
      const { w, grid } = ctx, n = lots * RECIPES.bread.out.bread, [x, y] = posF(w, e); if (!n) return;
      tieUp(w.get(e, 'Inventory'), 'bread', n); owedLoaves(w, e, job.whose, n); plus(x, y - 1, n, 'bread');
      const T = (grid.eth ??= {}); T.panes = (T.panes ?? 0) + n; T.hornadas = (T.hornadas ?? 0) + 1;
    },
    end(ctx, e, job) {                                              // si lo interrumpen, devuelve lo que tomó
      if (job.recipe === 'bread' && job.paid && !job.done && job.phase === 'work') {   // lo corrieron a media hornada: las tandas que ya estaban salen igual
        const first = job.full / (1 + (job.lots - 1) * MORE), did = job.full - job.left, n = did < first ? 0 : Math.min(job.lots, 1 + Math.floor((did - first) / (first * MORE)));
        if (n) { this.loaves(ctx, e, job, n); job.paid = { wheat: (job.lots - n) * RECIPES.bread.cost.wheat }; }
      }
      if (job.whose && !job.done && job.paid?.wheat) grainBack(ctx.w, ctx.village, job.whose, job.paid.wheat / (job.lots * RECIPES.bread.cost.wheat));
      if (job.paid && !job.done && ctx.w.has(job.st, 'Inventory')) for (const [k, n] of Object.entries(job.paid)) put(ctx.w.get(job.st, 'Inventory'), k, n);
    },
  },

  // Soldados. Defender: va al enemigo más cercano a la aldea y lo ataca; el lobo se defiende.
  // Varios soldados pueden ir contra el mismo lobo (lo rodean al llegar a casillas vecinas distintas).
  Defend: {
    label: 'Defendiendo la aldea',
    start(ctx, e, job) {
      const { w } = ctx, p = w.get(e, 'Position');
      let best = null, bd = Infinity;
      for (const h of hostilesNear(w, ctx.village, ctx.tick, ctx.grid)) { const hb = w.get(h, 'Brain'); if (!w.has(h, 'Person') && hb?.job?.type !== 'Hunt' && !hb?.ire && liking(w.get(e, 'Brain'), h, ctx.tick) > 0.3) continue;   // ese lo ayudó, y no le está haciendo nada a nadie (ai/kith.js)
        if (hb?.job?.type === 'Flee' || (hb?.retreat && ctx.tick < hb.retreat.until)) continue;   // al que ya se va no lo corre: si no, terminaba y volvía a empezar sin parar
        const q = w.get(h, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = h; } }
      job.target = best; job.repathAt = 0; job.nextHit = 0; job.giveUpAt = ctx.tick + 900;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, t = job.target, s = w.get(e, 'Soldier');
      if (!s || t == null || !w.has(t, 'Health') || tick > job.giveUpAt) return t != null && !w.has(t, 'Health') ? 'DONE' : 'FAIL';
      const q = w.get(t, 'Position'), [cx, cy] = ctx.village.center, person = w.has(t, 'Person'), tb = w.get(t, 'Brain'), kind = SPECIES[w.get(t, 'Species').id].names[w.get(t, 'Sex')?.sex === 'F' ? 'F' : 'M'].toLowerCase(), one = `${w.get(t, 'Sex')?.sex === 'F' ? 'una' : 'un'} ${kind}`;
      const war = person && warWith(ctx.village, w.get(t, 'Home')?.village ?? 0); job.act = false;
      if (person ? !stillFoe(ctx, t) || !inTown(ctx.grid, ctx.village, q, 5) : Math.hypot(q.x - cx, q.y - cy) > GUARD_RADIUS + 6 && !inTown(ctx.grid, ctx.village, q, 4)) return 'DONE';     // se alejó de la aldea: no lo persigue
      if (tb?.job?.type === 'Flee' || (tb?.retreat && tick < tb.retreat.until)) { job.label = person ? `Hizo huir a ${nameOf(w, t)}` : `Ahuyentó a ${one}`; return 'DONE'; }   // se va: misión cumplida
      if (person && yielded(w, t, tick)) { job.label = `Dejó ir a ${nameOf(w, t)}, que se rindió`; return 'DONE'; }
      const me = w.get(e, 'Health');
      if (person && (giveUp(w, e, t, tick) || me.hp < me.max * 0.25)) { job.label = 'Herido, se retira de la pelea'; return 'DONE'; }   // contra gente no pelea hasta morir
      job.label = person ? `Peleando contra ${nameOf(w, t)}, ${war ? 'del reino enemigo' : 'que vino a pegarle a su gente'}` : `Peleando contra ${one}`;
      // Cuerpo a cuerpo (world/melee.js): se le arrima, tira el golpe y recién cuando le llega lo lastima. El otro contesta por su cuenta.
      const shot = volley(ctx, e, t, job), arm = raceArmOf(w, e); if (shot === 0) return 'RUNNING';   // la ballesta y el rayo, de lejos (world/race-strike.js)
      const near = shot ? 'there' : engage(ctx, e, t, job, { maxNodes: person ? 8000 : 2000 }); if (near === 'no') return 'FAIL';   // el que estaba lejos (o marchando a la guerra) vuelve
      if (!shot) job.act = near === 'there';
      if (!shot && blowNow(ctx, e, job, near === 'there', arm?.every ?? 15) !== 'hit') return 'RUNNING';
      const h = w.get(t, 'Health'), civil = person && (!war || !w.has(t, 'Soldier'));
      const force = attackOf(s) * forceOf(w, e) * (shot || 1), dmg = civil ? Math.min(force, Math.max(0, h.hp - h.max * 0.3)) : force * (person ? 1 - defenseOf(w.get(t, 'Soldier')) : 0.8 + 0.4 * ctx.rng()) * (tb?.asleep ? 1.5 : 1);   // a uno dormido, sorprendido, le pega mejor; a un civil lo echa, no lo mata
      h.hp -= person ? smashed(w, e, dmg, guardHit(w, t, w.get(e, 'Position'), dmg, tick, ctx.rng)) : dmg; h.cause = person ? 'guerra' : 'soldados'; s.xp += 1; sweep(ctx, e, t, hostilesNear(w, ctx.village, tick, ctx.grid), dmg); burst(q.x, q.y - 0.3, 'dust', ctx.rng); floatText(q.x, q.y - 0.9, '¡Zas!', '#ffb070'); jolt(ctx, t, e);
      if (person && !war && sendOff(ctx, e, t)) { job.label = `Echó a ${nameOf(w, t)}`; return 'DONE'; }
      if (civil && h.hp <= h.max * 0.3 + 0.01) { job.label = `Echó a ${nameOf(w, t)}`; return 'DONE'; }
      if (h.hp <= 0) { s.kills++; s.xp += 10; return 'DONE'; }
      if (person) { if (w.has(t, 'Soldier') && giveUp(w, t, e, tick)) { job.label = `Dejó ir a ${nameOf(w, t)}, que se rindió`; return 'DONE'; } }
      else if (handled(w, ctx.grid, ctx.rng, t, e, dmg / h.max, tick)) { job.label = `Ahuyentó a ${one}`; return 'DONE'; }   // el animal decide con su cabeza: pelea o se va
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  // Patrullar: recorre los muros y cercas de la aldea, o un anillo alrededor del centro.
  Patrol: {
    label: 'Patrullando',
    start(ctx, e, job) {
      const { grid, rng, village } = ctx;
      let t = null;
      const walls = [];
      if (village?.center) for (let k = 0; k < 40 && walls.length < 1; k++) {
        const [cx, cy] = village.center, a = rng() * Math.PI * 2, r = 4 + rng() * 14;
        const x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r);
        if (grid.inside(x, y) && (grid.built[y * grid.w + x] === 1 || grid.built[y * grid.w + x] === 2 || grid.built[y * grid.w + x] === 11)) walls.push([x, y]);
      }
      if (walls.length) t = walls[0];
      else if (village?.center) { const [cx, cy] = village.center, a = rng() * Math.PI * 2; t = [Math.round(cx + Math.cos(a) * 10), Math.round(cy + Math.sin(a) * 10)]; }
      job.ok = t && grid.inside(t[0], t[1]) && goTo(ctx, e, t[0], t[1], { adjacent: true, maxNodes: 2000 });
      job.wait = 40 + Math.floor(rng() * 60);
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      return --job.wait > 0 ? 'RUNNING' : 'DONE';
    },
  },

  // Entrenar en el cuartel: gana experiencia.
  Train: {
    label: 'Entrenando en el cuartel',
    start(ctx, e, job) {
      const own = ctx.village?.race, b = own ? armoryOf(ctx.w, ctx.village) : ctx.village?.barracks; job.on = b; if (own) job.label = 'Entrenando con su arma';   // las razas, al lado de su taller
      job.ok = b != null && ctx.w.has(b, 'Structure') && goFront(ctx, e, b);
      job.left = 300;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      const p = ctx.w.get(e, 'Position'), arm = ctx.w.get(e, 'Soldier')?.weapon; p.dir = 'side'; if (job.left % 90 === 0) p.face = -p.face;   // golpes de práctica: tres con cada lado y un respiro en guardia
      const R = RACE_ARMS[arm]; if (R) { job.act = job.left % 60 < 16 ? null : arm === 'ballesta' ? 'crank' : R.act; if (R.beam && job.act && job.left % 12 === 0) burst(p.x + p.face * 0.9, p.y - 0.2, 'spark', ctx.rng); }
      else job.act = job.left % 45 < 12 ? 'guard' : arm === 'lanza' ? 'thrust' : arm === 'espada' ? 'slash' : 'punch';
      const s = ctx.w.get(e, 'Soldier'); if (s && job.left % 38 === 0) s.xp += 1;   // aprende de a poco: lo que practicó le queda aunque lo interrumpan
      if (--job.left > 0) return 'RUNNING';
      (ctx.w.get(e, 'Brain').cooldown ??= {}).Train = ctx.tick + 600;
      return 'DONE';
    },
  },

  // Armarse: con material del almacén se hace una lanza y un escudo en el cuartel, y una espada en la herrería si ya tiene experiencia.
  ArmUp: {
    label: 'Haciendo su arma',
    start(ctx, e, job) {
      const { w } = ctx, arm = nextArm(w, e, ctx.village);                  // la lanza, el escudo o la espada (world/shield.js)
      job.ok = !!arm; if (!arm) return;
      const store = w.get(w.get(e, 'Home').storage, 'Inventory'); job.weapon = arm.what;
      job.arm = arm; if (arm.leaf) ctx.w.get(arm.at, 'Structure').n -= arm.leaf; for (const [k, n] of Object.entries(arm.cost)) take(store, k, n);     // lo toma del almacén
      job.on = arm.at; job.ok = goFront(ctx, e, arm.at);
      job.left = 150; job.label = arm.label ? arm.label : arm.what === 'escudo' ? 'Haciendo un escudo de madera y cuero' : `Haciendo una ${arm.what}`;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      if (ctx.w.has(job.on, 'Position')) { const p = ctx.w.get(e, 'Position'); p.dir = 'side'; p.face = Math.sign(ctx.w.get(job.on, 'Position').x - p.x) || p.face; }
      job.act = job.arm?.make ?? (job.weapon === 'lanza' ? 'knife' : 'hammer'); if ((job.weapon === 'espada' || job.arm?.spark) && job.left % 30 === 0) burst(...posF(ctx.w, e), 'spark', ctx.rng);
      if (--job.left > 0) return 'RUNNING';
      const s = ctx.w.get(e, 'Soldier'); if (s) { if (job.weapon === 'escudo') s.shield = SHIELD.lasts; else { if (RACE_ARMS[job.weapon]?.bolts) s.bolts = RACE_ARMS[job.weapon].bolts; if (RACE_ARMS[job.weapon] && !s.weapon) feel(ctx.w, e, 'orgullo', `se hizo su propia arma: ${RACE_ARMS[job.weapon].name}`, ctx.tick, 400); s.weapon = job.weapon; } job.arm = null; }
      return 'DONE';
    },
    end(ctx, e, job) {                                              // si lo interrumpen, devuelve lo que tomó
      const A = job.arm, st = ctx.w.get(ctx.w.get(e, 'Home')?.storage, 'Inventory'); job.arm = null; if (!A || !st) return; for (const [k, n] of Object.entries(A.cost)) put(st, k, n);
      if (A.leaf && ctx.w.has(A.at, 'Structure')) ctx.w.get(A.at, 'Structure').n += A.leaf;
    },
  },

  // Duelo: se queda quieto un rato cerca de su choza.
  Mourn: {
    label: 'De duelo',
    start(ctx, e, job) {
      const g = ctx.w.get(e, 'Grief');
      job.label = g ? `Llorando a ${g.of}` : 'De duelo';
      job.left = 250 + Math.floor(ctx.rng() * 200);
      ctx.w.get(e, 'Mover').path.length = 0;
      const m = g && memorialOf(ctx.w, g.of);                          // si tiene memorial, va a llorarlo ahí
      if (m != null && goTo(ctx, e, ...posOf(ctx.w, m), { adjacent: true, maxNodes: 4000 })) { job.label = `Llorando a ${g.of} en su memorial`; job.going = true; }
    },
    step(ctx, e, job) {
      if (job.going && !arrived(ctx, e)) return ctx.w.has(e, 'Grief') ? 'RUNNING' : 'DONE';
      return --job.left > 0 && ctx.w.has(e, 'Grief') ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { (ctx.w.get(e, 'Brain').cooldown ??= {}).Mourn = ctx.tick + 500; },   // vuelve a trabajar un rato
  },

  // Enfermo: va a la casa de sanación (o a su choza) y se acuesta hasta mejorar o tener hambre.
  SickBed: {
    label: 'Enfermo, buscando cama',
    start(ctx, e, job) {
      const { w, village } = ctx, hut = w.get(e, 'Home')?.hut;
      if (plagued(w, e) && !(village?.healers ?? []).some(h => w.has(h, 'Structure')) && goesApart(w, e, ctx.tick)) {   // con peste, y sin casa de sanación: se va a echar lejos de los suyos
        const from = hut != null && w.has(hut, 'Structure') ? posOf(w, hut) : [w.get(e, 'Position').x, w.get(e, 'Position').y], path = clearSpot(ctx, e, [{ x: from[0], y: from[1] }], 11);
        if (path?.length) { w.get(e, 'Mover').path = path; job.going = job.apart = true; job.bed = null; job.label = 'Se aparta para no contagiar a los suyos'; return; }
      }
      const bed = (village?.healers ?? []).find(h => w.has(h, 'Structure')) ?? (hut != null && w.has(hut, 'Structure') ? hut : leanOf(w, e));
      job.going = bed != null && goTo(ctx, e, ...posOf(w, bed), { adjacent: true, maxNodes: 6000 });
      job.bed = bed;
      job.place = bed != null && w.get(bed, 'Structure').kind === 'healer' ? 'en la casa de sanación' : w.get(bed, 'Structure')?.kind === 'leanto' ? 'en su refugio' : 'en cama';
    },
    step(ctx, e, job) {
      const { w } = ctx, brain = w.get(e, 'Brain'), s = w.get(e, 'Sick'), n = w.get(e, 'Needs');
      job.walk = (job.walk ?? 0) + 1;
      if (job.going && !arrived(ctx, e)) {                         // agotado o el camino se hace eterno: duerme donde está
        if (n.energy > 0.03 && job.walk < 600) return 'RUNNING';
        job.going = false; w.get(e, 'Mover') && (w.get(e, 'Mover').path = []);
      }
      if (!brain.asleep) { brain.asleep = true; brain.inside = !!job.going && !job.apart && beside(w, e, job.bed); job.label = `Enfermo de ${DISEASES[s?.kind ?? 'gripe'].name}, ${brain.inside ? job.place : job.apart ? 'lejos para no contagiar' : 'echado al aire libre'}`; }
      if (brain.inside && !beside(w, e, job.bed)) { brain.inside = false; job.label = `Enfermo de ${DISEASES[s?.kind ?? 'gripe'].name}, echado al aire libre`; }   // el edificio ya no está
      return !s || s.severity < 0.12 || n.hunger < 0.3 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; b.inside = false; },
  },

  // Sanador: va hasta el enfermo más grave, lo trata un rato y queda en tratamiento un día y medio.
  TreatPatient: {
    label: 'Yendo a atender a un enfermo',
    start(ctx, e, job) {
      const { w, tick } = ctx;
      job.patient = patientFor(w, e, tick);
      if (job.patient == null) { job.ok = false; return; }
      w.get(job.patient, 'Sick').doctor = e;
      job.left = 150;
      const st = w.get(e, 'Home')?.storage, cure = st != null ? remedyFor(w.get(st, 'Inventory'), w.get(job.patient, 'Sick').kind) : null;   // si hay un remedio que sirva para eso, primero lo busca
      if (cure) { job.st = st; job.cure = cure; job.phase = 'fetch'; job.label = `Preparando ${REMEDY_TEXT[cure]} para ${nameOf(w, job.patient)}`; job.ok = goTo(ctx, e, ...posOf(w, st), { adjacent: true, maxNodes: 6000 }); if (job.ok) return; job.cure = job.phase = null; }
      job.ok = goTo(ctx, e, ...posOf(w, job.patient), { adjacent: true, maxNodes: 6000 });
      job.label = `Yendo a atender a ${nameOf(w, job.patient)}`;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx;
      if (!job.ok || !w.has(job.patient, 'Sick') || !w.has(job.patient, 'Health')) return 'FAIL';
      if (job.phase === 'fetch') {
        if (!arrived(ctx, e)) return 'RUNNING';
        if (!job.shown) { job.shown = 1; if (startVisit(ctx, e, job.st, true)) return 'RUNNING'; }
        if (!take(w.get(job.st, 'Inventory'), job.cure, 1)) job.cure = null;                  // otro se llevó lo último: atiende igual, sin remedio
        job.phase = null;
      }
      const q = w.get(job.patient, 'Position'), p = w.get(e, 'Position');
      if (Math.hypot(q.x - p.x, q.y - p.y) > 2.2) {                    // el paciente se movió: lo sigue
        if (!w.get(e, 'Mover').path.length) job.ok = goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 6000 });
        return 'RUNNING';
      }
      w.get(e, 'Mover').path.length = 0; job.act = 'pat'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face;
      job.label = `Atendiendo a ${nameOf(w, job.patient)}${job.cure ? ` con ${REMEDY_TEXT[job.cure]}` : ''}`;
      if (job.left % 30 === 0) burst(q.x, q.y - 0.6, 'heal', ctx.rng);
      if (--job.left > 0) return 'RUNNING';
      const s = w.get(job.patient, 'Sick');
      s.treatedUntil = tick + Math.round((job.cure ? 2 : 1.5) * TICKS_PER_DAY); s.severity = Math.max(0, s.severity - (job.cure ? 0.35 : 0.2));   // con el remedio justo mejora más y por más tiempo
      if (job.cure && ctx.village) ctx.village.cured = (ctx.village.cured ?? 0) + 1;
      floatText(q.x, q.y - 1, 'Tratado', '#8fd45f');
      job.done = true;
      return 'DONE';
    },
    end(ctx, e, job) { const s = job.patient != null && ctx.w.get(job.patient, 'Sick'); if (s && s.doctor === e) s.doctor = null; },
  },

  // Crisis nerviosa: deja todo. Apatía: se sienta y no hace nada. Vagar: camina lejos sin rumbo.
  // Furia: persigue a otro adulto y le pega; no mata (lo deja golpeado) y al que le pegan se le sube el estrés.
  Breakdown: {
    label: 'En crisis',
    start(ctx, e, job) {
      const { w } = ctx, m = moodOf(w, e);
      job.kind = m.break?.kind ?? 'apatia'; job.label = BREAKS[job.kind].label;
      w.get(e, 'Mover').path.length = 0; job.next = 0; job.hits = 0; job.all = 0;
    },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, m = w.get(e, 'Mood'), mover = w.get(e, 'Mover');
      if (!m?.break) return 'DONE';
      if (job.kind === 'apatia') return 'RUNNING';
      const [x, y] = posOf(w, e);
      if (job.kind === 'vagar') {
        if (!mover.path.length && tick >= job.next) {
          const t = grid.nearbyTile(rng, x, y, 14);
          if (t) goTo(ctx, e, t[0], t[1], { maxNodes: 2500 });
          job.next = tick + 30 + Math.floor(rng() * 80);
        }
        return 'RUNNING';
      }
      const p = w.get(e, 'Position');                                   // furia
      // Con unas piñas se le va: no le pega a todo el pueblo. Y si alguien lo agarra (PartFight), se termina ahí.
      if (job.held || job.all >= 5) {
        if (!job.spent) { job.spent = true; job.victim = null; mover.run = false; mover.path.length = 0; m.break.until = Math.min(m.break.until, tick + 220); job.label = job.held ? 'En crisis: lo agarraron y se va calmando' : 'En crisis: se quedó sin fuerzas y llora de bronca'; }
        return 'RUNNING';
      }
      if (job.victim == null || !w.has(job.victim, 'Health') || job.hits >= 3) {
        let best = null, bd = Infinity;
        for (const o of w.query('Person', 'Health')) {
          if (o === e || o === job.last || lifeStage(w, o) === 'young') continue;
          const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y), hh = w.get(o, 'Health');
          const grudge = d - Math.max(0, -opinion(w, e, o)) * 14 + Math.max(0, opinion(w, e, o)) * 8;   // la furia va contra quien le cae mal, no contra sus amigos
          if (d < 18 && hh.hp > hh.max * 0.4 && grudge < bd) { bd = grudge; best = o; }
        }
        job.last = job.victim; job.victim = best; job.hits = 0; job.lands = 0;
        if (best == null) { job.label = 'En crisis: grita y rompe cosas'; return 'RUNNING'; }
        job.label = `En crisis: busca pelea con ${nameOf(w, best)}`;
      }
      const q = w.get(job.victim, 'Position');
      const near = engage(ctx, e, job.victim, job, { arm: 'fists', maxNodes: 2000 });   // se le va encima
      job.chase = near === 'there' ? 0 : (job.chase ?? 0) + 1; if (near === 'no' || job.chase > 160) { job.hits = 3; job.chase = 0; }   // no lo alcanza: se la agarra con otro
      if (blowNow(ctx, e, job, near === 'there', 25, 'fists') === 'hit') {
        job.hits++; job.all++;
        const V = job.victim, armed = rageArm(w, e);                    // fuera de sí, si tiene un cuchillo o una lanza en la mano, lastima más
        blow(w, e, V, tick, armed ? 0.14 : 0.08, armed ? 0.18 : 0.3); wrong(w, V, e, 'golpe', tick, 0.25); jolt(ctx, V, e);
        if (mindOf(w, V).bold > 0.55 && lifeStage(w, V) !== 'old' && !w.has(V, 'Pregnancy') && !w.get(V, 'Brain').asleep && rng() < 0.4) { swing(w, V, tick); q.face = -p.face; q.dir = 'side'; w.get(V, 'Mover').path.length = 0; blow(w, V, e, tick, 0.05); }   // el corajudo se defiende
        else if (!w.get(V, 'Brain').asleep && !w.has(V, 'Soldier')) { const vb = w.get(V, 'Brain'); vb.retreat = { x: p.x, y: p.y, until: tick + 60 }; vb.nextThink = tick; }   // el otro no se queda a que le peguen
        const vm = moodOf(w, V); if (vm.stress < 0.75) vm.stress += 0.05;   // lo altera, pero que le peguen no le pega la crisis
        rampage(grid, e, V, tick);                                      // los que están cerca lo ven y pueden ir a agarrarlo
        bond(w, V, e, -0.15, false);                                    // no se olvida de quién le pegó
        burst(q.x, q.y - 0.5, 'dust', rng); floatText(q.x, q.y - 1, '¡Pum!', '#ff8a7a');
      }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; if (ctx.grid.brawls) ctx.grid.brawls = ctx.grid.brawls.filter(f => !(f.mad && f.a === e)); },
  },

  // Saqueo: los soldados marchan al pueblo enemigo, pelean con quien les salga al paso y vuelven con comida, del almacén y de las casas (world/sack-homes.js).
  Raid: {
    label: 'Marchando a la guerra',
    start(ctx, e, job) {
      const { w, village } = ctx, tv = ctx.byId?.[village?.raid?.target];
      if (!tv || tv.storage == null || !w.has(tv.storage, 'Position')) { job.ok = false; return; }
      job.tv = tv; job.phase = 'go'; job.next = 0; job.repath = 0; job.done = []; job.house = null;
      job.label = `Marchando a atacar ${factionOf(tv).name}`;
      job.ok = goTo(ctx, e, ...posOf(w, tv.storage), { adjacent: true, maxNodes: 12000 });
      w.get(e, 'Mover').run = false;
    },
    // El camino de la parte en la que está.
    route(ctx, e, job) {
      const { w } = ctx; job.shown = 0;
      if (job.phase === 'homes') return goFront(ctx, e, job.house);
      return goTo(ctx, e, ...posOf(w, job.phase === 'go' ? job.tv.storage : w.get(e, 'Home').storage), { adjacent: true, maxNodes: 12000 });
    },
    // Lo que sigue: otra casa, si se anima y le queda lugar; el almacén, si todavía no fue; o a su casa con lo que tenga.
    onward(ctx, e, job, home) {
      const { w, village } = ctx, room = roomIn(w, e) > 0; if (home == null) home = entersHomes(w, village, e, !!job.bare);
      job.house = room && home ? pickHome(ctx, e, job.tv, job.done) : null;
      if (job.house != null) { job.phase = 'homes'; job.ok = true; job.shown = 0; job.label = `Va a entrar en ${whoseHome(w, job.house)}`; return 'RUNNING'; }
      job.phase = room && !job.store ? 'go' : 'back'; job.label = job.phase === 'go' ? 'Va al almacén a llevarse lo que pueda' : total(w.get(e, 'Inventory')) ? 'Volviendo con el botín' : 'Volviendo con las manos vacías';
      job.ok = this.route(ctx, e, job); return 'RUNNING';
    },
    step(ctx, e, job) {
      const { w, tick, village } = ctx, s = w.get(e, 'Soldier'), mover = w.get(e, 'Mover');
      if (!job.ok || !s) return 'FAIL';
      if (!village.raid || village.raid.until < tick) return 'DONE';
      const p = w.get(e, 'Position'), enemy = job.tv.id ?? 0;
      let foe = null, fd = 2.6; job.act = false;                   // enemigo cerca: va y pelea
      for (const o of w.query('Person', 'Health', 'Home')) {
        if (((w.get(o, 'Home').village ?? 0) !== enemy && w.get(o, 'Brain')?.job?.type !== 'Succor') || (w.get(o, 'Home').village ?? 0) === (village.id ?? 0) || (job.skip?.o === o && tick < job.skip.until)) continue;
        const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y) - (o === job.foe ? 0.8 : 0);   // no cambia de rival a cada paso
        if (d < fd && !w.get(o, 'Brain')?.inside && !yielded(w, o, tick) && (w.has(o, 'Soldier') || w.get(o, 'Health').hp > w.get(o, 'Health').max * 0.3)) { fd = d; foe = o; }
      }
      if (foe !== job.foe) { job.foe = foe; job.lands = 0; job.chase = 0; }
      const me = w.get(e, 'Health'), turnBack = label => { w.get(e, 'Brain').shyRaid = village.raid.until; job.label = label; return 'DONE'; };
      if (job.fought && (giveUp(w, e, foe, tick) || me.hp < me.max * 0.3)) return turnBack('Herido, se vuelve a su casa');
      if (job.fought && job.phase !== 'back' && tick % 30 === 0 && village.raid.n) {   // vio caer a los suyos: cada uno decide si sigue (world/own-call.js)
        let up = 0; for (const o of w.query('Soldier', 'Home', 'Brain')) if ((w.get(o, 'Home').village ?? 0) === (village.id ?? 0) && w.get(o, 'Brain').job?.type === 'Raid' && w.get(o, 'Brain').job.phase !== 'back' && !yielded(w, o, tick)) up++;
        if (!holdsLine(w, e, up, village.raid.n)) { const R = w.get(e, 'Brain').raidSay; if (R) R.ran = true; return turnBack('Vio caer a los suyos y se vuelve'); }
      }
      if (foe != null && job.phase !== 'back' && spooked(w, e, foe, tick)) {   // sabe quién es, y no se anima (renown.js): se vuelve él solo, los demás siguen
        w.get(e, 'Brain').shyRaid = village.raid.until; job.fought = false; job.act = false; job.foe = null; job.skip = { o: foe, until: tick + 900 }; job.phase = 'back'; job.house = null; job.label = `Reconoció a ${nameOf(w, foe)} y se vuelve a su casa`;
        job.ok = goTo(ctx, e, ...posOf(w, w.get(e, 'Home').storage), { adjacent: true, maxNodes: 12000 }); mover.run = true; return 'RUNNING';
      }
      if (foe != null) {
        job.label = `Peleando contra ${nameOf(w, foe)}`; job.fought = true;
        const near = engage(ctx, e, foe, job, { maxNodes: 300 }); job.act = near === 'there';
        if (near === 'there') job.chase = 0;
        else if (near === 'no' || ++job.chase > 45) { job.skip = { o: foe, until: tick + 100 }; return 'RUNNING'; }   // no lo alcanza: sigue su camino
        if (blowNow(ctx, e, job, near === 'there', 16) !== 'hit') return 'RUNNING';
        const h = w.get(foe, 'Health'), fs = w.get(foe, 'Soldier'), [fx, fy] = posF(w, foe);
        h.hp -= fs ? guardHit(w, foe, w.get(e, 'Position'), attackOf(s) * forceOf(w, e) * (1 - defenseOf(fs)), tick, ctx.rng) : Math.min(attackOf(s) * forceOf(w, e), Math.max(0, h.hp - h.max * 0.25)); h.cause = 'guerra'; struckBy(w, e, foe, tick);   // a los civiles los deja malheridos
        s.xp += 1; burst(fx, fy - 0.4, 'dust', ctx.rng); jolt(ctx, foe, e);
        if (h.hp <= 0) { s.kills++; s.xp += 10; floatText(fx, fy, '¡Caído!', '#ff8a7a'); }
        else if (fs) giveUp(w, foe, e, tick);
        return 'RUNNING';
      }
      if (job.fought) {                                            // después de pelear retoma el camino: parado no se saquea nada
        job.fought = false; job.ok = this.route(ctx, e, job);
        if (!job.ok && job.phase === 'homes') { job.done.push(job.house); return this.onward(ctx, e, job); }   // a esa casa ya no llega: ve qué hace
        return 'RUNNING';
      }
      if (job.phase === 'go') {
        mover.run = true;
        const into = () => { if (!village.raid.breach) { village.raid.breach = true; award(w, e, 'wall', { of: factionOf(job.tv).name }); } };   // el primero en entrar (world/renown.js)
        if (!job.picked && mover.path.length < 12) { job.picked = 1; if (homeFirst(w, village, e, village.raid.until)) { into(); return this.onward(ctx, e, job, true); } }   // ya en el pueblo: este va derecho a una casa
        if (!arrived(ctx, e)) return 'RUNNING';
        into(); if (!job.shown) { job.shown = 1; if (startVisit(ctx, e, job.tv.storage, true)) return 'RUNNING'; }
        const inv = w.get(e, 'Inventory'), st = w.get(job.tv.storage, 'Inventory');      // saqueo
        let got = 0;
        const cause = village.relations?.[enemy]?.cause;
        for (const k of [...(cause?.item && cause.item !== 'food' ? [cause.item] : []), 'bread', ...RAW_MEATS, 'fish', 'wheat', 'berries', ...DRY_MEATS, 'dfish', 'shroom', 'walnut', 'glow', 'apple']) { const n = take(st, k, Math.min(countOf(st, k), (inv.cap ?? 8) - total(inv))); put(inv, k, n); got += n; }
        if (got) {
          floatText(p.x, p.y - 1, `¡Saqueo! +${got}`, '#f2c94c');
          if (!job.tv.sackedAt || job.tv.sackedAt < tick - 600) {
            job.tv.sackedAt = tick; job.tv.sacked = (job.tv.sacked ?? 0) + 1;   // cuántas veces: decide las guerras por la independencia (world/revolt.js)
            for (const v of [village, job.tv]) (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `Soldados de ${factionOf(village).name} saquearon el almacén de ${factionOf(job.tv).name}${cause && countOf(inv, cause.item) ? ` y se llevaron ${ITEM_NAMES[cause.item]}` : ''}` });
          }
        }
        job.store = 1; job.bare = !got; return this.onward(ctx, e, job);
      }
      if (job.phase === 'homes') {
        mover.run = true; if (!w.has(job.house, 'Structure')) return this.onward(ctx, e, job);
        if (!arrived(ctx, e)) return 'RUNNING';
        if (!atHomeDoor(w, e, job.house)) { job.done.push(job.house); return this.onward(ctx, e, job); }   // no hubo cómo llegar
        if (!job.shown) { job.shown = 1; job.label = `Saqueando ${whoseHome(w, job.house)}`; if (startVisit(ctx, e, job.house, true)) return 'RUNNING'; }   // se lo ve entrar y salir por la puerta
        sackHome(ctx, e, village, job.tv, job.house); job.done.push(job.house); return this.onward(ctx, e, job);
      }
      return arrived(ctx, e) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  // (También la usan los que dejan la tierra radiactiva o un lugar peligroso: radiation.js y safe-place.js.)
  // Volcán: la aldea evacuó. Se van caminando rápido al refugio, lejos del cráter, y esperan ahí (duermen al aire libre)
  // hasta que el líder dice que se puede volver.
  Evacuate: {
    label: 'Irse a un lugar seguro',
    start(ctx, e, job) {
      const ev = ctx.village?.evac;
      if (!ev) { job.ok = false; return; }
      job.label = 'Evacuando: lejos del volcán';
      if (ev.rad) job.label = 'Dejando el pueblo: la tierra está envenenada';
      if (ev.safe) job.label = 'Buscando un lugar más seguro para vivir';
      const brain = ctx.w.get(e, 'Brain'), st = ctx.w.get(e, 'Home')?.storage, inv = ctx.w.get(e, 'Inventory');
      if (brain.packed !== ev.since && st != null && inv && ctx.w.has(st, 'Inventory')) {   // al salir, cada uno se lleva provisiones del almacén
        brain.packed = ev.since;
        const store = ctx.w.get(st, 'Inventory'), p = ctx.w.get(e, 'Position'), q = ctx.w.get(st, 'Position');
        if (Math.hypot(p.x - q.x, p.y - q.y) < 25)
          for (const f of ['bread', 'wheat', 'berries', ...RAW_MEATS, 'fish', 'egg', 'milk']) {
            const n = Math.min(countOf(store, f), Math.max(0, Math.floor(inv.cap / 2) - foodIn(inv)));
            if (n > 0 && take(store, f, n)) put(inv, f, n);
          }
      }
      const t = ctx.grid.nearbyTile(ctx.rng, ev.to[0], ev.to[1], 2) ?? ev.to;
      job.ok = goTo(ctx, e, t[0], t[1], { maxNodes: 40000 }) || goTo(ctx, e, ev.to[0], ev.to[1], { adjacent: true, maxNodes: 40000 });   // tan lejos como miró quien eligió el lugar (safe-place.js): con menos, nadie salía
      brain.noWay = job.ok ? undefined : `${ev.since},${ev.to}`;   // desde acá no se llega (cutOff)
      ctx.w.get(e, 'Mover').run = !ev.safe || ctx.w.get(e, 'Needs').energy > 0.45;   // el que busca un lugar más seguro corre mientras le dan las piernas y después camina: el viaje es largo
      job.idle = 0;
    },
    step(ctx, e, job) {
      const { w } = ctx, ev = ctx.village?.evac, brain = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (!ev) return 'DONE';
      if (!job.ok) return 'FAIL';
      if (job.turn) return 'DONE';                                  // cambiaron de idea por el camino: sale de nuevo hacia el otro lugar
      if (!arrived(ctx, e)) { if (ev.safe && n.energy < 0.4) w.get(e, 'Mover').run = false; return 'RUNNING'; }
      w.get(e, 'Mover').run = false;
      if (brain.asleep || n.sleep < 0.4) {                       // dormir a la intemperie, lejos del peligro
        brain.asleep = n.sleep < RESTED; job.label = brain.asleep ? (ev.safe ? 'Durmiendo al aire libre, en el camino' : 'Refugiado: durmiendo al aire libre') : 'Refugiado';
        return 'RUNNING';
      }
      job.label = ev.rad ? 'En tierra sana: esperando a los demás' : ev.safe ? 'En un lugar más seguro: esperando a los demás' : 'Refugiado: mirando el volcán desde lejos';
      if (++job.idle % 90 === 0) {                                 // da unos pasos sin alejarse del grupo
        const t = ctx.grid.nearbyTile(ctx.rng, ev.to[0], ev.to[1], 3);
        if (t) goTo(ctx, e, t[0], t[1], { maxNodes: 300 });
      }
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; ctx.w.get(e, 'Mover').run = false; },
  },

  // Cansado, pero sin sueño: se sienta donde está hasta reponerse.
  Breather: {
    label: 'Descansando un rato',
    start(ctx, e) { ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.resting = true; job.sit = true; job.act = 'repose'; job.label = `${ctx.w.get(e, 'Sex')?.sex === 'F' ? 'Sentada' : 'Sentado'}, recuperando fuerzas`; return ctx.w.get(e, 'Needs').energy < 0.7 ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; },
  },

  Rest: {                                                          // cuándo y cuánto: ai/bedtime.js
    label: 'Yendo a dormir',
    start(ctx, e, job) { job.brisk = true; job.going = headHome(ctx, e); if (!job.going) toLean(ctx, e, job); job.mate = !job.going && job.lean == null && toMate(ctx, e, dryFor(ctx.w, e, ctx.grid)); if (job.mate) job.label = `Yendo a dormir al lado de ${nameOf(ctx.w, ctx.w.get(e, 'Family').partner)}`; },
    step(ctx, e, job) {
      const { w, clock, tick } = ctx, brain = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (!brain.asleep && job.up == null) {
        if (job.mate) { const m = w.get(e, 'Mover'); if (m.path.length && n.sleep > 0.02) return 'RUNNING'; m.path = []; job.mate = false; }
        if (job.lean != null) { const m = w.get(e, 'Mover'); if (m.path.length && (n.sleep > 0.01 || m.path.length < 8) && leanOf(w, e) != null) return 'RUNNING'; m.path = []; if (leanOf(w, e) !== job.lean || !beside(w, e, job.lean)) job.lean = null; }
        if (job.byFire) { const m = w.get(e, 'Mover'); if (m.path.length && n.sleep > 0.02) return 'RUNNING'; m.path = []; job.byFire = false; }
        if (job.going) { const r = walkHome(ctx, e, job); if (r === 'go') return 'RUNNING'; job.going = r === 'in'; }
        brain.asleep = true; brain.inside = job.going || job.lean != null; job.hut = job.going ? homeOf(w, e) : job.lean ?? null; job.label = job.going ? 'Durmiendo en su casa' : job.lean != null ? 'Durmiendo en su refugio' : 'Durmiendo al aire libre';   // en casa, entra y no se lo ve
        job.bedAt = tick; if (brain.inside) inBed(ctx, e);                 // recién acostados los dos, un rato para ellos
      }
      if (brain.inside && !beside(w, e, job.hut)) brain.inside = false;     // la casa ya no está (la borraron, se derrumbó o la corrieron)
      if (job.lean != null && !brain.inside && brain.asleep) { job.lean = null; job.label = 'Durmiendo al aire libre'; }   // se vino abajo el refugio
      if (job.going && !brain.inside) { job.going = false; job.label = 'Durmiendo al aire libre'; }   // se quedó sin casa (un incendio, una bomba)
      if (!job.going && job.up == null && n.sleep > 0.2 && (tick + e) % 60 === 0 && headHome(ctx, e, -0.05)) {   // tiene casa y ya le dan las piernas: se levanta y termina de llegar
        brain.asleep = false; job.going = true; job.tries = 0; job.seen = null; job.label = 'Volviendo a su casa a dormir';
        return 'RUNNING';
      }
      if (!job.going && job.lean == null && job.up == null && !brain.inside && n.sleep > 0.1 && (tick + e) % 60 === 30 && leanOf(w, e) != null) {   // le armaron un refugio mientras dormía en el piso
        toLean(ctx, e, job); if (job.lean != null) { brain.asleep = false; return 'RUNNING'; }
      }
      if (job.up != null) { if (tick < job.up) return 'RUNNING'; job.up = null; brain.asleep = true; job.label = job.was; }   // no era nada: sigue durmiendo
      const noisy = wokenBy(ctx, e, brain.inside);                         // alguien pasó haciendo ruido (ai/noise-wake.js)
      if (noisy) {
        job.was = job.label; job.up = tick + 30; brain.asleep = false; brain.nextThink = tick + 1; const P = w.get(e, 'Position'); P.face = noisy.x >= P.x ? 1 : -1;
        job.label = `${w.get(e, 'Sex')?.sex === 'F' ? 'La' : 'Lo'} despertó el ruido de ${aName(w, noisy.e)}`; return 'RUNNING';
      }
      const restTime = offHours(w, e, clock);
      if (sleepy(n, restTime)) return 'RUNNING';
      if (brain.inside) inBed(ctx, e);                                     // se despierta: si la pareja sigue en la cama, también puede ser a la mañana
      return 'DONE';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; b.inside = false; },
  },
};
