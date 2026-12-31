// Criaturas chicas del paisaje: patos en los lagos, ranas en las orillas, búhos y águilas en los árboles, buitres en los
// riscos, golondrinas, tiburones, osos hormigueros, murciélagos de las cuevas y peces que saltan. Cada una es una entidad
// del mundo (componente 'Critter') con la misma mente que los animales grandes (critter-mind.js); su cuerpo y lo que
// hace viven en el mundo (critter-view.js; grid.critters es una vista) y se guardan con la partida. Ninguna aparece de la nada: el mundo arranca con algunas y
// después todas nacen de sus padres (los nacimientos, la cría y los territorios están en critter-life.js).
// Patos: si se les seca el lago se van en bandada en V, y después vuelven los que aguantaron el viaje (con los patitos ya
//   grandes); crían patitos que los siguen en fila, comen con la cola para arriba, duermen en el agua o en la orilla
//   (donde un zorro los puede agarrar) y se espantan de la gente.
// Ranas: en la orilla de los lagos; de noche y con lluvia croan, cazan moscas con la lengua y se tiran al agua si alguien
//   se acerca. Ponen huevos una vez por año y los renacuajos salen ranitas.
// Búhos: de día duermen escondidos en su árbol; al anochecer se posan en una rama, ululan y bajan en picada a cazar.
// Murciélagos: cada cueva tiene su colonia (que crece, pasa hambre y muere); salen al anochecer a cazar insectos.
// Peces: saltan en los lagos con peces, más a la mañana temprano y al atardecer.
import { underCanopy } from './view.js';
import { bedC } from '../ai/sleep.js';
import { silkCrit } from './snares.js?v=783';
import { rootCrit } from './roots.js?v=783';
import { writheStep } from './mutagen-sick.js?v=783';
import { edge, forceOf } from './mettle.js?v=783';
import { nestCovered } from './drawn-room.js';
import { swimBlow, swimAim } from './swim-blows.js';
import { onesOf } from './kinds.js';
import { being, gnat } from './being.js';
import { tinyStep, tinyText } from './tiny-birth.js';
import { hatch, hatchStep, tendStep, onTended, lastDry, hatchText } from './hatching.js';
import { waveRun } from './wave-mind.js';
import { shipRun } from './mothership-mind.js?v=783';
import { strandedWhaleText } from './whaling.js?v=783';
import { isSnake } from '../data/snake-kinds.js?v=783';
import { mouthTo, meatAt, pounceOn, toNest, bringStep, cruise as flyOver } from './bite.js';
import { canReach, carryAshore, deepAt, grabStart, haulStep, toFetch, wetAt as wetBelow } from './bird-haul.js';
import { canDecoy, startDecoy, decoyStep, mobbed } from '../ai/critter-ethology.js';
import { chorus, chorusPull, frogSuitor, hearBuzz, sharkBoss, tally } from '../ai/wild-ethology.js';
import { breedBlockC } from '../ai/vitality.js';
import { fireRun } from './fire-life.js';
import { lavaRun } from './lava-life.js';
import { galeRun } from './tornado.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { PD, hourOf, YEAR, YEAR_DAYS, PHASE_DAYS, phaseOf } from '../core/calendar.js?v=783';
import { SPECIES } from '../data/species.js';
import { floatText, burst } from '../core/fx.js';
import { hash } from '../core/rng.js';
import { inOpen as spiderOut } from './spiders.js';
import { treeJitter, bugToPeck, antEaten } from './insects.js';
import { fed, hungry } from './vitals.js';
import { treeAt } from './trees.js';
import { perchFit, strong } from './boughs.js';
import { nearestWater, drinkableNear, fishCap } from './lakes.js';
import { FIRST_LAND, B } from './biomes.js';
import { keepSwallows, swallowStep, releaseSwallows, swallowText, swNests } from './swallows.js';
import { broodStep } from './brood.js';
import { hushCritters } from './lifeless.js?v=783';
import { newCritterState, countTrees, initCritters, lifeDay, batDay, batsOf, feedYoung, hungriestChick, newFrog, newShark, freeHome, raptor, frogRoom } from './critter-life.js';
import { walker, critterSolid } from './solid.js';
import { smallApart } from './bodies-apart.js';
import { vultureStep, cliffHome, cliffPerch, VULTURE_DOING } from './vultures.js';
import { tortoiseStep, tortoiseDay, tortoiseNests, tortoiseReact, tortoiseInfo, initTortoises, releaseTortoise, rocky, hide as intoShell } from './tortoises.js';
import { heronStep, heronDay, initHerons, releaseHeron, heronDoing } from './herons.js';
import { hidden } from '../ai/senses.js';
import { brushMul, shelterAt } from './animal-life.js';
import { crabStep, turtleStep, shoreDay, shoreTick, initShore, shoreReact, shoreInfo, crabOut, newCrab, newTurtle, beachOf } from './shore-life.js';
import { jaguarStep, jaguarDay, initJaguars, jaguarInfo, newJaguar } from './jaguars.js';
import { caimanStep, caimanDay, initCaimans, caimanInfo, releaseCaiman } from './caimans.js';
import { monkeyStep, monkeyDay, monkeyReact, monkeyScare, initMonkeys, monkeyInfo, troopsTick, newMonkey } from './monkeys.js';
import { jungleBirdStep, jungleBirdDay, jungleBirdReact, initJungleBirds, releaseJungleBird, jungleBirdInfo, birdScare, isJungleBird } from './jungle-birds.js';
import { seaOtterStep, seaOtterTick, seaOtterDay, seaOtterScare, initSeaOtters, releaseSeaOtter, seaOtterInfo } from './sea-otters.js';
import { camazotzStep, camazotzInfo } from './camazotz.js?v=783';
import { krakenStep, krakenTick, krakenInfo } from './kraken.js?v=783';
import { axolotlStep, axolotlDay, axolotlScare, axolotlInfo, releaseAxolotl, axoEggsTick } from './axolotls.js?v=783';
import { initOctopus, octopusStep, octopusDay, octopusScare, octopusInfo, releaseOctopus, inDen } from './octopus.js?v=783';
import { bareStep } from './bird-homes.js';
import { coralStep, coralDay, coralBones, coralScare, initCorals, releaseCoral, coralInfo, isCoral } from './corals.js?v=783';
import { shellStep, shellDay, shellScare, initShells, releaseShell, shellInfo, isShell } from './shellfish.js';
import { sealStep, sealDay, sealScare, initSeals, releaseSeal, sealInfo } from './seals.js';
import { penguinStep, penguinDay, penguinNestTick, penguinScare, initPenguins, releasePenguin, penguinInfo } from './penguins.js';
import { orcaTick, orcaDay, initOrcas, releaseOrca, orcaInfo } from './orcas.js';
import { bergTick, bergDay, initBergs } from './icebergs.js?v=783';
import { dragonStep, dragonScare, dragonInfo, releaseDragon } from './dragon.js?v=783';
import { polarStep, polarDay, polarScare, initPolars, releasePolar, polarInfo } from './polar-bears.js';
import { buriedBeetle, beetleAloft } from './beetles.js';
import { chameleonStep, chameleonDay, chameleonReact, chameleonScare, initChameleons, releaseChameleon, chameleonInfo } from './chameleons.js';
import { lizardStep, lizardDay, lizardReact, lizardScare, initLizards, releaseLizard, lizardInfo, catchLizard } from './lizards.js';
import { laborStep, bornStep, laborText } from './critter-birth.js';
import { hedgehogStep, hedgehogDay, hedgehogReact, hedgehogScare, initHedgehogs, releaseHedgehog, hedgehogInfo, balled } from './hedgehog.js';
import { moleStep, moleDay, moleReact, moleScare, initMoles, releaseMole, moleInfo, inEarth } from './star-mole.js';
import { scorpionStep, scorpionDay, scorpionReact, scorpionScare, initScorpions, releaseScorpion, scorpionInfo, tucked } from './scorpions.js';
import { slothStep, slothDay, slothScare, initSloths, releaseSloth, slothInfo } from './sloths.js';
import { piranhaTick, piranhaLake, PIRANHA } from './piranhas.js';
import { MERO, LENGUADO } from './fish-ways.js';
import { FISH_ID, FOODWEB, eats } from '../data/foodweb.js';
import { bugMenu } from '../data/bug-menu.js?v=783';
import { kindsName } from '../ai/learning.js';
import { drinkStep, drinkText } from './drinking.js';
import { cozyStep, cozyDoing, torpid } from '../ai/comfort.js?v=783';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { bindCritters, sweepCritters } from './critter-view.js';
import { floodSystem, swallowRoe, dropRoe } from './fish-cross.js';
import { pondTick, pondStep, pondDay, initPond, initSea, pondInfo, isPond, takePondFish, addPondFish, parSnap, newPondFish } from './pond-life.js';
import { leaveRemains } from './remains.js';
import { smellWorm, wormIn } from './worms.js';
import { mindTick, release, notices, fleeScale, scared, attacked, witnessed, hasMind, attend, dozing, sightC, die, mindOfC } from './critter-mind.js';
import { alarms, alertAnimals, remember, sensedRaptor, dangerAt } from '../ai/mind.js';
import { shout } from '../ai/inner.js';
import { restless, setOff, settle, leg, newHomeFlight, tallyMove, drying } from '../ai/moving.js';
import { learnHunt, huntSkill, fearOf } from '../ai/learning.js';
import { fightBack, shunned, fearCost, passedBy } from '../ai/fight.js';
import { learnHurt } from '../ai/learning.js';
import { owlOver, wingy } from '../ai/craft-small.js';
import { bond } from '../ai/relations.js';
import { encounter, view, metRecently } from '../ai/rank.js';
import { bodyPause, freeze } from '../ai/body.js';
import { critterSwim } from './flood.js';
import { awayStep, seaBig, seaScare } from './sea-giant.js';
import { heedDoing, heedStep } from './heed-small.js?v=783';
import { arrivedAt } from './whisper.js?v=783';
import { tempted, sharkBoat, boatText } from './shark-boat.js?v=783';
import { iceExitStep, iceExitDoing } from './ice-exit.js?v=783';
import { critterOut, landedOn } from './anywhere.js';
import { frenzyStep, hooks } from './frenzy.js';
import { calmOf, FED, madOf } from './mad.js';
import { eatAlgae, algaeOf } from './algae.js';
import { taste, ate, mealFrac, idOf } from '../ai/diet.js';
import { armedOf, strikeBack } from './armed.js';
import { seaTick, seaLifeDay, initSeaLife, seaInfo, releaseSea, whaleBody, biteSpot } from './whales.js';
import { kgOf as krillKgOf } from './krill.js';
import { seenFromSky, claim, myKill, biteC, killText } from '../ai/larder.js';
import { blockedFrom, spoilStep, spoilsDoing } from '../ai/spoils.js';
import { temperStep, temperDoing, raging } from '../ai/temper.js';
import { bolt, madWatch, runner, runStep } from '../ai/witness.js';
import { logTo } from './steer.js';
import { dryBody, dryNear } from './waterline.js';
import { nestSpot, backToWater } from './duck-nest.js';
import { snapFlies, flyInReach, noteDip, isBare, elsewhere, flyTo } from './duck-food.js';
import { rateLake, rateAt, dislike, homeward, goingHome, trail, startHome, endHome, nearestHome, outOfPlace, rate, WORTH } from './habitat.js';
import { lineDry, groundVia } from './ground-path.js';
import { initLilies, lilyDay, padsNear, padStands } from './lilies.js';
import { crowdedOut, hasRoom, scentOfWater, divePoint } from './frog-pool.js';
import { Cells } from '../core/cells.js';
const DRINK_NAME = { parrot: 'Loro', toucan: 'Tucán', monkey: 'Mono', tortoise: 'Tortuga de tierra', jaguar: 'Jaguar', anteater: 'Oso hormiguero', owl: 'Búho', eagle: 'Águila', vulture: 'Buitre', swallow: 'Golondrina', bat: 'Murciélago' };

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const tileI = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
// Costa del mar: casillas de mar a 3 o menos de tierra. Ahí nadan los patos de mar (no se van mar adentro) y saltan los peces.
export function coastOf(grid, L) {
  if (L._coast) return L._coast;
  const { W, H, bio } = grid.map, set = new Set(), tiles = [];
  for (const i of L.tiles) {
    const x = i % W, y = (i / W) | 0;
    let near = false;
    for (let dy = -3; dy <= 3 && !near; dy++) for (let dx = -3; dx <= 3; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && bio[ny * W + nx] >= FIRST_LAND) { near = true; break; }
    }
    if (near) { set.add(i); tiles.push(i); }
  }
  return (L._coast = { set, tiles });
}
// Agua donde nada un pato: un lago con agua o el mar cerca de la costa.
function duckWater(grid, x, y) {
  const i = tileI(grid, x, y);
  if (i < 0 || !grid.lakeWet?.[i]) return null;
  const L = grid.lakes[grid.lakeId[i]];
  return !L ? null : !L.sea || coastOf(grid, L).set.has(i) ? L : null;
}
// Cómo se nombra el lugar en los avisos: «al Lago Azul» / «a la costa».
const toL = L => L.sea ? 'a la costa' : `al ${L.name}`, ofL = L => L.sea ? 'de la costa' : `del ${L.name}`;
export const duckLake = L => L.sea || (L.size >= 15 && L.level > 25);        // donde llegan solos los patos
const livable = L => L && (L.sea || L.level > 12);                    // donde se pueden quedar
export const frogLake = L => !L.sea && L.size >= 6 && L.level > 8;
export const duckCap = L => L.sea ? 4 : clamp(Math.round(L.size / 28), 2, 7);

// Avanza hacia (tx, ty) a velocidad v; guarda el rumbo. true si llegó.
function move(c, tx, ty, v) {
  v *= c.sk ?? 1;                                                        // rengo, enfermo o viejo: más lento (ai/vitality.js)
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= v) { c.x = tx; c.y = ty; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.hx = dx / d; c.hy = dy / d;
  if (Math.abs(dx) > d * 0.2) c.face = dx > 0 ? 1 : -1;
  return false;
}
// Lo mismo en el aire (z = altura en casillas).
export function fly3(c, tx, ty, tz, v) {
  v *= c.sk ?? 1;
  const dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { c.x = tx; c.y = ty; c.z = tz; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.z += dz / d * v;
  if (Math.abs(dx) > 0.01) c.face = dx > 0 ? 1 : -1;
  return false;
}
function centerOf(grid, L) {
  if (L._c) return L._c;
  let sx = 0, sy = 0;
  for (const i of L.tiles) { sx += i % grid.w + 0.5; sy += ((i / grid.w) | 0) + 0.5; }
  return (L._c = [sx / L.tiles.length, sy / L.tiles.length]);
}
// Un punto de agua del lago cerca de (cx, cy) (radio r); si no encuentra, el más cercano de los que probó.
export function waterNear(grid, L, cx, cy, r, rng) {
  let best = null, bd = Infinity;
  if (L.sea) {                                                         // el mar es enorme: se busca alrededor y, si no, en la costa
    for (let k = 0; k < 30; k++) { const x = cx + (rng() - 0.5) * 2 * r, y = cy + (rng() - 0.5) * 2 * r; if (duckWater(grid, x, y) === L) return [x, y]; }
    const c = coastOf(grid, L).tiles;
    for (let k = 0; k < 60 && c.length; k++) {
      const i = c[Math.floor(rng() * c.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - cx, y - cy);
      if (d < bd) { bd = d; best = [x, y]; }
    }
    return best;
  }
  for (let k = 0; k < 30; k++) {
    const i = L.tiles[Math.floor(rng() * L.tiles.length)];
    if (!grid.lakeWet[i]) continue;
    const x = i % grid.w + 0.2 + rng() * 0.6, y = ((i / grid.w) | 0) + 0.25 + rng() * 0.55, d = Math.hypot(x - cx, y - cy);
    if (d <= r) return [x, y];
    if (d < bd) { bd = d; best = [x, y]; }
  }
  return best;
}
// ¿Se puede ir nadando en línea recta? (que no cruce tierra)
function swimClear(grid, x0, y0, x1, y1) {
  for (const s of [0.25, 0.5, 0.75, 1]) if (!duckWater(grid, x0 + (x1 - x0) * s, y0 + (y1 - y0) * s)) return false;
  return true;
}
// La orilla del lago (tierra o barro pegado al agua), por donde andan las ranas y donde duermen algunos patos.
export function ringOf(grid, L) {
  if (L._ring && L._ring.shown === L.shown && L._ring.v === (grid.buildVersion ?? 0)) return L._ring;
  const raw = L.shown === 0 ? L.shore : L.tiles.filter(i => grid.lakeRank[i] === L.shown);
  const tiles = raw.filter(i => grid.passable(i % grid.w, (i / grid.w) | 0, false) && !grid.built[i] && !grid.tree[i] && !grid.blocked?.[i]);
  return (L._ring = { shown: L.shown, v: grid.buildVersion ?? 0, tiles, set: new Set(tiles) });
}
// Agua pegada a la casilla de (x, y): el centro de esa casilla, o null.
export function waterBeside(grid, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y);
  for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    const i = tileI(grid, tx + dx + 0.5, ty + dy + 0.5);
    if (i >= 0 && grid.lakeWet?.[i] && !grid.lakes[grid.lakeId[i]]?.sea) return [tx + dx + 0.5, ty + dy + 0.5];
  }
  return null;
}
export const pointIn = (grid, i, rng) => [i % grid.w + 0.2 + rng() * 0.6, ((i / grid.w) | 0) + 0.35 + rng() * 0.5];
function addRing(grid, x, y, big = false) {
  const list = grid.critters;
  if (list.filter(c => c.k === 'ring').length > 60) return;
  list.push(being({ k: 'ring', x, y, z: 0, t: 0, life: big ? 34 : 24, big }));
}
function say(grid, key, tick, wait, x, y, text, color) {           // textos que no se amontonan: uno por lugar cada tanto
  const cs = grid.critterState, at = cs.said[key] ?? -1e9;
  if (tick < at) return;
  cs.said[key] = tick + wait;
  floatText(x, y, text, color);
}

// ---- el sistema ----
// Va de a pedazos (core/slices.js): cada yield es un lugar donde puede esperar al cuadro que sigue. Lo que se deja entre dos seres tiene que servir igual si en el medio se dibuja.
export function critterSystem(w, grid, rng, tick) { const it = critterSystem.parts(w, grid, rng, tick); let r; do r = it.next(); while (!r.done); return r.value; }
critterSystem.parts = function* (w, grid, rng, tick) {
  if (!grid.lakes) return null;
  bindCritters(grid, w);                                                 // las criaturas viven en el mundo, como los animales grandes
  if (grid._w !== w) Object.defineProperty(grid, '_w', { value: w, writable: true, configurable: true, enumerable: false });
  const list = grid.critters;
  const cs = grid.critterState ??= newCritterState();
  const phase = phaseOf(tick), hour = hourOf(tick), day = Math.floor(tick / TICKS_PER_DAY), sd = day % PHASE_DAYS;
  const year = Math.floor(day / YEAR_DAYS), wet = grid.weather === 'rain' || grid.weather === 'snow';
  if (cs.year !== year) { cs.year = year; cs.arrived = {}; cs.departed = {}; cs.bred = {}; cs.told = {}; }
  const env = {
    hour, phase, sd, wet, year, tick,
    night: hour >= 20.5 || hour < 5.5,
    owlNight: hour >= 19.3 || hour < 5.7,
    batTime: !wet && (hour >= 19.6 || hour < 5.2),
    frogSing: (hour >= 19.5 || hour < 5 || grid.weather === 'rain'),
    centers: cs.centers ?? new Map(),
  };
  env.w = w;
  if (env.owlNight && (tick % 10 === 0 || !cs.small)) cs.small = smallPrey(w, tick);
  env.small = cs.small ?? [];
  let news = null;
  countTrees(grid, tick, cs);
  if (grid.lifeless) hushCritters(grid, cs, tick);                       // el mundo sin vida: nadie sembrado, nadie que llegue (lifeless.js)
  const wasInit = !!cs.init;
  if (!cs.init) { initCritters(grid, rng, list, tick, env, cs); cs.init = true; }   // el mundo arranca con algunas; después, solo nacen
  if (!cs.lily) initLilies(grid, cs);                                    // nenúfares en los lagos (también en partidas viejas)
  if (!cs.pondInit) { cs.pondFrom = wasInit; initPond(grid, rng, list, cs); cs.pondInit = true; }
  if (!cs.seaInit) { initSea(grid, rng, list, cs); cs.seaInit = true; }   // peces del mar, uno por uno (el mar siempre trae más)   // peces de cada lago, uno por uno (también en partidas viejas)
  if (!cs.shoreInit) { initShore(grid, rng, list, tick, env, cs); initMonkeys(grid, rng, list, tick, env, cs); cs.shoreInit = true; }   // cangrejos, tortugas y monos (también en partidas viejas)
  if (!cs.jaguarInit) { initJaguars(grid, rng, list, tick, env, cs); cs.jaguarInit = true; }
  if (!cs.caimanInit) { initCaimans(grid, rng, list, tick); cs.caimanInit = true; }
  if (!cs.heronInit) { initHerons(grid, rng, list, tick); cs.heronInit = true; }
  if (!cs.tortoiseInit) { initTortoises(grid, rng, list, tick); cs.tortoiseInit = true; }   // tortugas de tierra (también en partidas viejas)
  if (!cs.jungleInit) { if (!wasInit) { initJungleBirds(grid, rng, list, tick); initSloths(grid, rng, list, tick); } cs.jungleInit = true; }   // loros, tucanes y perezosos: en una isla nueva con selva; en una partida vieja llegan solos si hay selva
  if (!cs.coldInit) { if (!wasInit) { grid._cold = null; initBergs(grid, rng, tick, cs); initSeals(grid, rng, list, tick); initPenguins(grid, rng, list, tick, cs); initPolars(grid, rng, list, tick); } cs.coldInit = true; }   // focas, pingüinos y osos polares: en una isla nueva con costa nevada; en una partida vieja llegan nadando
  if (!cs.marinaInit) { initShells(grid, rng, list, tick); initSeaOtters(grid, rng, list, tick); cs.marinaInit = true; }   // erizos de mar, almejas y nutrias marinas (también en partidas viejas)
  if (!cs.octoInit) { initOctopus(grid, rng, list, tick); cs.octoInit = true; }   // pulpos (también en partidas viejas)
  if (!cs.coralInit) { initCorals(grid, rng, list, tick); cs.coralInit = true; }   // arrecifes de coral (también en partidas viejas)
  if (!cs.scorpionInit) { if (!wasInit) initScorpions(grid, rng, list, tick); cs.scorpionInit = true; }   // escorpiones: en una isla nueva con desierto; en una partida vieja llegan solos
  if (!cs.chamInit) { initChameleons(grid, rng, list, tick); cs.chamInit = true; }   // camaleones (también en partidas viejas)
  if (!cs.lizInit) { initLizards(grid, rng, list, tick); cs.lizInit = true; }   // lagartijas (también en partidas viejas)
  if (!cs.hedgeInit) { initHedgehogs(grid, rng, list, tick); cs.hedgeInit = true; }   // erizos africanos (también en partidas viejas)
  if (!cs.moleInit) { initMoles(grid, rng, list, tick); cs.moleInit = true; }   // topos de nariz estrellada (también en partidas viejas)
  if (!cs.piranhaInit) { if (!wasInit) { const L = piranhaLake(grid, B.jungle); if (L) addPondFish(grid, L, L.tiles[0] % grid.w, (L.tiles[0] / grid.w) | 0, Math.max(8, Math.min(14, Math.round(L.size * 0.12))), rng, PIRANHA); } cs.piranhaInit = true; }
  if (!cs.whaleInit) { initSeaLife(grid, rng, list, tick, cs); cs.whaleInit = true; }   // krill y ballenas en el mar abierto (también en partidas viejas)   // garzas en las lagunas con ranas (también en partidas viejas)   // cocodrilos en los lagos grandes (también en partidas viejas)
  if (!cs.orcaInit) { if (wasInit) grid._cold = null; if (!cs.bergs) initBergs(grid, rng, tick, cs); if (!grid.lifeless) initOrcas(grid, rng, list, tick, cs); cs.orcaInit = true; }   // orcas e icebergs (también en partidas viejas)
  yield;
  bergTick(w, grid, rng, tick, cs);                                     // los icebergs se mueven, y con ellos los que tienen encima
  news = mindTick(w, list, tick) ?? news;                              // cada una: entidad con su carácter, sentidos, memoria y vida
  yield;
  floodSystem(grid, tick, w);                                          // el agua que desborda y junta dos lagos (fish-cross.js)
  env.pond = pondTick(grid, list, cs); env.cs = cs;                   // quién nada en cada lago (para cazar y para huir)
  env.ring = L => ringOf(grid, L).tiles; env.frogs = L => env.pond.get(L.id)?.frogs ?? 0; env.room = L => frogRoom(grid, L);
  env.near = (p, r) => list.filter(c => !c.gone && Math.abs(c.x - p.x) < r && Math.abs(c.y - p.y) < r);   // las criaturas cerca de un punto
  env.dive = f => dive(grid, rng, f); env.splash = (x, y, big) => addRing(grid, x, y, big); env.scare = (c, x, y) => { escaped(grid, rng, c, { x, y, k: 'caiman' }, tick); if (c.k === 'duck' || c.k === 'monkey') shout(w, tick, c.x, c.y, c.k, 'caiman', 7); };
  env.notice = (c, x, y) => { escaped(grid, rng, c, { x, y, k: 'caiman' }, tick, 0.4); if (c.k === 'duck') shout(w, tick, c.x, c.y, c.k, 'caiman', 6); };   // vio al cocodrilo acercarse: se va y avisa   // ¡un cocodrilo! (aviso de peligro en el agua)
  env.say = (key, x, y, text, color) => say(grid, key, tick, 1200, x, y, text, color); env.news = t => { env._news ??= t; };
  seaOtterTick(env); env.divers = list.filter(c => ((c.k === 'seaotter' && c.s === 'dive') || (c.k === 'octopus' && (c.s === 'poke' || c.s === 'pull'))) && !c.gone);   // las que andan por el fondo: los erizos y las almejas las sienten
  env.fishBy = c => (env.pond.get(grid.lakes.find(L => L.sea)?.id)?.fish ?? []).filter(o => o.sp === 2 && !o.gone && Math.abs(o.x - c.x) < 0.9 && Math.abs(o.y - c.y) < 0.9);   // sardinas al lado de una cría de coral
  piranhaTick(w, grid, tick, env);                                      // lo que flota y los que nadan en los lagos con pirañas
  troopsTick(grid, rng, tick, env);
  yield;
  for (const f of cs.flocks) flockStep(grid, rng, f);
  if (cs.flocks.some(f => f.done)) cs.flocks = cs.flocks.filter(f => !f.done);
  const from = [];                                                       // dónde estaba cada una antes de su paso (para que no atraviese nada)
  for (const c of list) if (walker(c) && !c.aloft) from.push(c, c.x, c.y);
  hooks.flee = (c, o, t) => escaped(grid, rng, c, o, t);                // cómo se escapa cada uno del que está fuera de sí
  hooks.bolt = (c, p, t) => { if (runner(c)) bolt(c, p, t); };
  if (tick % 10 === 3) madWatch(w, grid, tick, env.night);
  let turn = 0; const some = grid.speed > 3 ? 31 : 7;                    // a x10 entran varios pasos por cuadro: pedazos más grandes, menos idas y vueltas
  for (const c of list) {
    if (!(++turn & some)) yield;
    if (c.gone || c.away || c.k === 'krill' || c.k === 'whale' || c.k === 'orca') continue;   // (los que migraron están lejos, en el sur; los del mar abierto: seaTick)
    if (c.aloft) continue;                                              // en la mano del jugador, en un tornado o en la nave (powers.js)
    if (c.k === 'kraken' && !c.mad && !c.whisp) { krakenStep(w, grid, rng, c, tick, env); continue; }   // no huye de nada: ni del fuego ni de la ola
    if (c.k === 'camazotz' && !c.mad && !c.whisp && !c.silk) { camazotzStep(w, grid, rng, c, tick, env); continue; }   // vuela: nada de eso lo alcanza
    if (c.mad?.z && isCoral(c) && frenzyStep(w, grid, rng, c, tick)) continue;
    if (isCoral(c)) { coralStep(w, grid, rng, c, tick, env); continue; }  // pegado al fondo: no huye, no toma agua ni se muda
    if (iceExitStep(grid, rng, c, tick)) continue;                      // se va nadando de la isla de hielo (ice-exit.js)
    if (grid.wave && (c.washed || waveRun(grid, c, tick))) continue;    // la gran ola: la lleva el agua, o corre tierra adentro (wave-hits.js, wave-mind.js)
    if (critterSwim(grid, c, tick, w)) continue;                           // le hundieron el suelo: nada hasta la orilla
    if (critterOut(grid, c, tick)) continue;                            // lo soltaron donde no se pisa (lava, cumbre, un muro): sale por su cuenta
    if (lavaRun(grid, c, tick)) continue;                               // ¡lava!, o quedó parado sobre el cono del volcán: se va
    if (fireRun(grid, c, tick)) continue;                               // ¡fuego! deja todo y se aleja de las llamas
    if (galeRun(grid, c, tick)) continue;                               // un tornado, o el rayo que cayó al lado (tornado.js)
    if ((grid.nave || c.ufo) && !c.mad && shipRun(grid, c, tick)) continue;   // se asustó de la nave nodriza, o recién la devolvieron (mothership-mind.js)
    if (c.coil > tick) continue;                                         // lo tiene enroscado una boa, arriba del árbol (ai/snakes.js): lo mueve ella
    if (c.silk && (c.silk.root ? rootCrit : silkCrit)(w, grid, c, tick, rng)) continue;              // pegado en una tela de Aracne (snares.js)
    if (c.tox && writheStep(c, tick)) continue;                         // enfermo por el Mutágeno: le dio un ataque y se retuerce (mutagen-sick.js)
    if (c.mad && frenzyStep(w, grid, rng, c, tick)) continue;            // fuera de sí: se le tira a todo (frenzy.js)
    if (c.whisp && heedStep(grid, rng, c, tick, (o, t) => arrivedAt(w, { c: o }, t, true))) continue;   // va adonde le dijo una voz (heed-small.js)
    if (spoilStep(w, grid, rng, c, tick)) continue;                     // frente a otro por la comida, o esperando las sobras (ai/spoils.js)
    if (c.aw && awayStep(grid, c, tick)) continue;                      // se aleja de un mutante que nada (sea-giant.js)
    if (c.panic && runStep(grid, c, tick)) continue;                    // corriendo del que lo atacó (ai/witness.js)
    if (temperStep(w, grid, rng, c, tick)) continue;                    // le hace frente a uno que se arrimó a su cría (ai/temper.js)
    if (c.nb && bornStep(c, tick)) continue;                             // está naciendo (critter-birth.js)
    if (c.lab && laborStep(grid, rng, c, tick, env)) continue;            // de parto
    if (c.egg && hatchStep(grid, c, tick)) continue;                     // saliendo del huevo (hatching.js)
    if (c.em && c.k !== 'pfish' && c.k !== 'tadpole' && tinyStep(c, tick)) continue;   // los más chicos (tiny-birth.js)
    if (c.tend && tendStep(grid, rng, c, tick)) continue;                 // mirando nacer a los suyos
    if (drinkStep(grid, rng, c, tick, env)) continue;                  // yendo a tomar agua (o tomando)
    if (cozyStep(grid, c, tick, env)) continue;                         // con calor o con frío: va a la sombra, al agua o al sol (ai/comfort.js)
    if (torpid(c, tick)) continue;                                      // helada, se mueve a la mitad
    if (bodyPause(c, tick)) continue;                                   // dudando, duro de miedo u olfateando: no avanza
    if (c.k === 'duck') duckStep(grid, rng, c, tick, env);
    else if (c.k === 'frog') frogStep(grid, rng, c, tick, env);
    else if (c.k === 'owl') owlStep(grid, rng, c, tick, env);
    else if (c.k === 'bat') batStep(grid, rng, c, env);
    else if (c.k === 'fish') fishStep(grid, c);
    else if (c.k === 'pfish' || c.k === 'tadpole') { if (c.hide > 0) c.hide--; pondStep(grid, rng, c, tick, env); }
    else if (c.k === 'eagle') eagleStep(grid, rng, c, tick, env);
    else if (c.k === 'vulture') vultureStep(grid, rng, c, tick, env);
    else if (c.k === 'heron') news = heronStep(grid, rng, c, tick, env) ?? news;
    else if (c.k === 'tortoise') tortoiseStep(grid, rng, c, tick, env);
    else if (c.k === 'swallow') swallowStep(grid, rng, c, env, cs);
    else if (c.k === 'shark') sharkStep(grid, rng, c, tick, cs);
    else if (c.k === 'anteater') news = anteaterStep(grid, rng, c, tick, env) ?? news;
    else if (c.k === 'crab') crabStep(w, grid, rng, c, tick, env);
    else if (c.k === 'scorpion') scorpionStep(w, grid, rng, c, tick, env);
    else if (c.k === 'mole') moleStep(w, grid, rng, c, tick, env);
    else if (c.k === 'hedgehog') hedgehogStep(w, grid, rng, c, tick, env);
    else if (c.k === 'chameleon') chameleonStep(w, grid, rng, c, tick, env);
    else if (c.k === 'lizard') lizardStep(w, grid, rng, c, tick, env);
    else if (c.k === 'turtle') turtleStep(w, grid, rng, c, tick, env);
    else if (isJungleBird(c)) jungleBirdStep(w, grid, rng, c, tick, env);
    else if (c.k === 'seaotter') seaOtterStep(w, grid, rng, c, tick, env);
    else if (c.k === 'camazotz') camazotzStep(w, grid, rng, c, tick, env);
    else if (c.k === 'kraken') krakenStep(w, grid, rng, c, tick, env);
    else if (c.k === 'axolotl') axolotlStep(w, grid, rng, c, tick, env);
    else if (c.k === 'octopus') octopusStep(w, grid, rng, c, tick, env);
    else if (isShell(c)) shellStep(w, grid, rng, c, tick, env);
    else if (c.k === 'seal') sealStep(w, grid, rng, c, tick, env);
    else if (c.k === 'penguin') penguinStep(w, grid, rng, c, tick, env);
    else if (c.k === 'dragon') news = dragonStep(w, grid, rng, c, tick, env) ?? news;
    else if (c.k === 'polar') polarStep(w, grid, rng, c, tick, env);
    else if (c.k === 'sloth') slothStep(w, grid, rng, c, tick, env);
    else if (c.k === 'monkey') monkeyStep(w, grid, rng, c, tick, env);
    else if (c.k === 'jaguar') jaguarStep(w, grid, rng, c, tick, env);
    else if (c.k === 'caiman') caimanStep(w, grid, rng, c, tick, env);
    else if (c.k === 'stranded') strandedStep(grid, c, tick);
    else if (c.k === 'ring' && ++c.t >= c.life) c.gone = true;
  }
  for (let k = 0; k < from.length; k += 3) critterSolid(grid, w, from[k], from[k + 1], from[k + 2], tick);   // rodea árboles, piedras y casas (solid.js)
  smallApart(grid, list);                                              // y entre ellas, los peces también (bodies-apart.js)
  yield;
  krakenTick(w, grid, rng, tick); news = env._kr ?? news; env._kr = null; news = env._cm ?? news; env._cm = null;
  orcaTick(w, grid, rng, list, tick, env);
  seaTick(grid, rng, list, tick, env); news = env._news ?? news;        // plancton, krill y ballenas (whales.js)
  yield;
  if (tick % 10 === 0) { reactions(w, grid, rng, list, tick, env); fishJumps(grid, rng, env); croaks(grid, rng, list, tick, env); news = shoreTick(w, grid, rng, tick, env, cs) ?? news; }
  yield;
  news = tortoiseNests(w, grid, rng, tick, env, cs) ?? news;
  if (tick % 200 === 0) seedCaves(grid, rng, list, tick, cs);             // las colonias de las cuevas: cada murciélago, uno por uno
  if (tick % 50 === 0) {
    news = keepDucks(grid, rng, list, tick, env, cs) ?? news;        // partidas al sur, regresos y lagos que se secan
    news = keepSwallows(grid, w, rng, list, env, cs) ?? news;        // golondrinas: llegan, duermen en el nido, crían y se van
  }
  if (tick % TICKS_PER_DAY === 900) news = duckDay(grid, rng, list, env, cs) ?? news;
  if (tick % TICKS_PER_DAY === 950) news = lifeDay(w, grid, rng, list, tick, env, cs) ?? news;   // crías, pichones, renacuajos, territorios, vejez
  if (tick % TICKS_PER_DAY === 1000) news = batDay(grid, rng, env, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1050) news = shoreDay(w, grid, rng, list, tick, env, cs) ?? news;   // cangrejitos, tortugas que vuelven
  if (tick % TICKS_PER_DAY === 1060) news = monkeyDay(w, grid, rng, list, tick, env, cs) ?? news;   // monitos, tropas que se parten
  if (tick % TICKS_PER_DAY === 1065) { const a = jungleBirdDay(grid, rng, list, tick, env, cs), b = slothDay(grid, rng, list, tick, env, cs); news = a ?? b ?? news; }   // nidos en los huecos, crías, los que llegan a la selva
  if (tick % TICKS_PER_DAY === 1066) news = scorpionDay(grid, rng, list, tick, env, cs) ?? news;   // crecen, y los que llegan al desierto
  if (tick % TICKS_PER_DAY === 1267) news = chameleonDay(grid, rng, list, tick, env, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1289) news = lizardDay(grid, rng, list, tick, env, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1167) news = hedgehogDay(grid, rng, list, tick, env, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1067) news = moleDay(grid, rng, list, tick, env, cs) ?? news;
  if (tick % 20 === 0) news = penguinNestTick(grid, rng, list, tick, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1068) { const a = sealDay(grid, rng, list, tick, env, cs), b = penguinDay(grid, rng, list, tick, env, cs), p = polarDay(grid, rng, list, tick, env, cs); news = a ?? b ?? p ?? news; }   // crías, nidos y los que llegan a la costa nevada
  if (tick % TICKS_PER_DAY === 1071) { shellDay(grid, rng, list, tick, cs); news = seaOtterDay(grid, rng, list, tick, cs) ?? news; }
  if (tick % 20 === 0) axoEggsTick(grid, rng, list, tick);
  if (tick % TICKS_PER_DAY === 1077) news = axolotlDay(grid, list, tick, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1074) news = octopusDay(grid, rng, list, tick, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1073) news = coralDay(grid, rng, list, tick, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1072) { const a = orcaDay(grid, rng, list, tick, env, cs), b = bergDay(grid, rng, tick, cs); news = a ?? b ?? news; }
  if (tick % TICKS_PER_DAY === 1080) news = pondDay(grid, rng, list, tick, env, cs) ?? news;   // desove, alevines, renacuajos, hielo y sequía
  if (tick % TICKS_PER_DAY === 1100) news = lilyDay(grid, rng, list, env, cs) ?? news;   // los nenúfares crecen y llegan a otros lagos
  if (tick % TICKS_PER_DAY === 1070) news = jaguarDay(w, grid, rng, list, tick, env, cs) ?? news;
  if (tick % TICKS_PER_DAY === 1110) news = seaLifeDay(grid, rng, list, tick, env) ?? news;   // larvas de krill, ballenitas, migración
  if (tick % 100 === 40) news = bareStep(grid, rng, tick) ?? news;       // nidos vacíos: quién los encuentra (bird-homes.js)
  if (tick % TICKS_PER_DAY === 1095) news = heronDay(grid, rng, list, tick, env, cs) ?? news;   // nidos de garza, pichones, llegadas
  if (tick % TICKS_PER_DAY === 1085) news = tortoiseDay(grid, rng, list, tick, env, cs) ?? news;   // crecen; el calor de los nidos
  if (tick % TICKS_PER_DAY === 1090) news = caimanDay(grid, rng, list, tick, env, cs) ?? news;   // nidos y cocodrilitos   // cachorros de jaguar                  // las colonias de murciélagos al amanecer
  if (tick % TICKS_PER_DAY === 1100 && (grid.cropLost ?? 0) - (cs.lostSeen ?? 0) >= 2) {   // aviso de plagas en los campos, una vez por día
    const n = grid.cropLost - (cs.lostSeen ?? 0); cs.lostSeen = grid.cropLost;
    news = `Las plagas (ratones, conejos, gallinas sueltas, saltamontes y orugas) arruinaron ${n} casillas de trigo: hay que volver a sembrarlas`;
  }
  yield;
  sweepCritters(c => { if (c._H && c._H.hp <= 0) { if (isCoral(c)) coralBones(grid, c, tick); else leaveRemains(w, grid, c, tick); } release(w, c); });   // las que murieron dejan su cuerpo (remains.js)
  return news;
};

// ---- patos ----
const newDuck = (L, x, y, sex, rng, extra = {}) => (being({ k: 'duck', L: L.id, x, y, z: 0, s: 'idle', t: 20 + Math.floor(rng() * 60), sex, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, ph: rng() * 6, ...extra }));

// ---- la pareja y el lugar en la bandada (salen de lo que cada pato ve y recuerda: ai/rank.js) ----
// Como el pato de verdad (el ánade real): las parejas se forman antes de la época de cría, dentro de la bandada. Los machos se
// lucen y la hembra elige: se fija en lo que ve (bien comido, sano, el que le gana a los otros). Desde ahí el macho anda
// pegado a ella y la cuida. En la bandada los que están en pareja les ganan el lugar a los solos (se defienden de a dos).
const uidD = o => o.uid ??= 1 + Math.floor(Math.random() * 2 ** 30);
const freeDuck = o => !o.mate || o.mate.gone || o.mate.away;
function duckPairing(grid, rng, d, tick, env) {
  if (d.sex !== 'F' || d.young || !freeDuck(d) || (env.phase < 2 && !(env.phase === 0 && env.sd === PD[0])) || rng() > 0.05) return;
  let best = null, bs = 0;
  for (const m of onesOf(grid, 'duck')) {
    if (m.k !== 'duck' || m.sex !== 'M' || m.young || m.gone || m.L !== d.L || !freeDuck(m) || Math.hypot(m.x - d.x, m.y - d.y) > 4) continue;
    const s = (m.vf ?? 0.6) * (0.5 + 0.5 * (m.vh ?? 1)) * (1 - 0.6 * (m.vt?.ill?.sev ?? 0)) * (1 - 0.4 * (m.vt?.injury?.sev ?? 0)) + Math.max(0, wonMost(m, tick)) * 0.3;
    if (s > bs) { bs = s; best = m; }
  }
  if (!best || bs < 0.35) return;
  bond(d, best, tick);
  say(grid, `q${d.L}`, tick, 300, d.x, d.y - 0.8, '¡Cuac! (el macho se luce y ella lo elige: ya son pareja)', '#eaf2d0');
}
const wonMost = (c, tick) => { let k = 0; for (const key in c.dom ?? {}) k += Math.sign(view(c.dom, key, tick)); return k / 4; };
const duckRhp = (c, tick) => forceOf(null, c) * (c.sex === 'M' ? 1.15 : 1) * (0.6 + 0.4 * (c.vh ?? 1)) * (1 - 0.45 * (c.vt?.injury?.sev ?? 0)) * (!freeDuck(c) && Math.hypot(c.mate.x - c.x, c.mate.y - c.y) < 3 ? 1.35 : 1);
// Dos patos quieren comer en el mismo lugar: cada uno decide si cede o lo echa a picotazos.
function duckSquabble(grid, d, tick) {
  for (const o of grid.critters) {
    if (o === d || o.k !== 'duck' || o.young || o.gone || o.L !== d.L || o.s !== 'dabble' || o === d.mate || Math.abs(o.x - d.x) > 0.8 || Math.abs(o.y - d.y) > 0.8) continue;
    uidD(d); uidD(o);
    if (metRecently(d.dom, o.uid, tick)) return;
    const m = c => ({ h: c, key: c.uid, rhp: duckRhp(c, tick), bold: mindOfC(c).bold, submits: false });
    const r = encounter(m(d), m(o), tick, (d.e ?? 1) * 37 + (o.e ?? 2));
    if (!r) return;
    const L = r.lose.h;
    if (L === d) { d.s = 'idle'; d.t = 5; } else { o.s = 'idle'; o.t = 1; }
    if (r.kind === 'pelea') say(grid, `q${d.L}`, tick, 200, r.win.h.x, r.win.h.y - 0.8, '¡Cuac! (lo echó a picotazos)', '#eaf2d0');
    return;
  }
}
// Para la ficha: su lugar en la bandada, según lo que se acuerda de cada encontronazo.
export function duckText(grid, d, tick) {
  if (d.k !== 'duck' || d.young) return '';
  let w = 0, l = 0;
  for (const key in d.dom ?? {}) { const v = view(d.dom, key, tick); if (v > 0.05) w++; else if (v < -0.05) l++; }
  const out = [];
  if (w + l) out.push(`en la bandada le gana el lugar a ${w === 0 ? 'ninguno' : w === 1 ? 'uno' : w} y le cede a ${l === 0 ? 'ninguno' : l === 1 ? 'uno' : l}`);
  if (!freeDuck(d) && d.sex === 'M') out.push('anda pegado a su pareja y la cuida');
  else if (freeDuck(d) && phaseOf(tick) >= 2) out.push(d.sex === 'F' ? 'todavía no eligió pareja' : 'se luce para que lo elija una hembra');
  return out.join(' · ');
}
function duckStep(grid, rng, d, tick, env) {
  if (d.flock) return;                                                 // en bandada: la mueve flockStep
  if (!Number.isFinite(d.x) || !Number.isFinite(d.y)) { d.gone = true; return; }   // un pato perdido de una partida vieja
  const here = duckWater(grid, d.x, d.y);
  d.land = !here && d.z < 0.05;
  if (here) { d.L = here.id; dropRoe(grid, d, here, tick); }
  if (d.s === 'under') { underStep(grid, rng, d); return; }            // zambullido: escapando del águila bajo el agua
  if (d.young) { duckling(grid, d, env); return; }
  const L = grid.lakes[d.L];
  if (!L) { d.gone = true; return; }
  if (here && snapFlies(grid, rng, d, tick, duckWater, swimClear)) return;   // moscas al alcance: les tira picotazos (duck-food.js)
  switch (d.s) {
    case 'decoy': {                                                    // finge el ala rota (ai/critter-ethology.js); al final vuela y vuelve al agua
      if (!decoyStep(env.w, grid, rng, d, tick)) return;
      const p = backToWater(grid, L, d.x, d.y) ?? (L.tiles?.length ? [L.tiles[0] % grid.w + 0.5, ((L.tiles[0] / grid.w) | 0) + 0.5] : null);
      if (!p) { d.s = 'idle'; d.t = 30; return; }
      d.s = 'fly'; d.sx = d.x; d.sy = d.y; [d.tx, d.ty] = p; d.p = 0; d.z0 = 0; d.hz = 1.3; d.dur = clamp(Math.round(Math.hypot(p[0] - d.x, p[1] - d.y) / 0.1), 20, 120);
      say(grid, `q${d.L}`, tick, 60, d.x, d.y - 0.8, '¡Cuac! ¡Cuac!', '#eaf2d0');
      return;
    }
    case 'fly': {                                                      // vuelo corto: despega, cruza el lago y se posa
      if (!(d.dur > 0) || !Number.isFinite(d.sx + d.sy + d.tx + d.ty + d.z0 + d.hz)) { d.s = 'idle'; d.z = 0; d.t = 20; return; }   // sin rumbo: se posa
      d.p += 1 / d.dur;
      const q = Math.min(1, d.p);
      d.x = d.sx + (d.tx - d.sx) * q; d.y = d.sy + (d.ty - d.sy) * q;
      d.z = d.z0 * (1 - q) + Math.sin(q * Math.PI) * d.hz;
      d.face = d.tx >= d.sx ? 1 : -1; d.hx = d.face; d.hy = 0;
      if (q >= 1) d.trip = undefined;
      if (q >= 1 && d.toNest) {                                        // la pata que se fue a comer lejos: se posa al lado del nido
        d.toNest = undefined; d.z = 0;
        if (d.eggs) { d.L = d.home; d.s = 'go'; d.tx = d.nx; d.ty = d.ny; d.v = 0.018; d.then = 'brood'; return; }
      }
      if (q >= 1) { d.z = 0; d.s = 'idle'; d.t = 30 + Math.floor(rng() * 40); addRing(grid, d.x, d.y, true); burst(d.x, d.y, 'splash'); }
      return;
    }
    case 'go':                                                         // caminando a la orilla o volviendo al agua (o a otra laguna, con los patitos)
      if (move(d, d.tx, d.ty, d.v)) { d.s = d.then; d.trek = undefined; d.t = d.then === 'forage' ? d.forage ?? 200 : 30 + Math.floor(rng() * 40); }
      return;
    case 'rest': case 'sleep':
      if (bedC(d, env.night)) { if (d.s === 'sleep' && rng() < 0.01) { d.x += (rng() - 0.5) * 0.05; d.y += (rng() - 0.5) * 0.03; } return; }
      if (d.s === 'rest' && !here) {                                  // amaneció: de la orilla al agua
        const p = backToWater(grid, L, d.x, d.y);
        if (p) { d.s = 'go'; d.tx = p[0]; d.ty = p[1]; d.v = 0.015; d.then = 'idle'; } else d.s = 'idle';
      } else d.s = 'idle';
      return;
    case 'forage': {                                                   // en la orilla: hormigas, grillos, saltamontes, orugas y alguna ranita
      if (env.night || --d.t <= 0) {
        const p = backToWater(grid, L, d.x, d.y);
        if (p) { d.s = 'go'; d.tx = p[0]; d.ty = p[1]; d.v = 0.015; d.then = 'idle'; } else d.s = 'idle';
        return;
      }
      if (d.t % 30 === 0) {                                            // da unos pasitos picoteando
        const tx = d.x + (rng() - 0.5) * 0.9, ty = d.y + (rng() - 0.5) * 0.6, i = tileI(grid, tx, ty);
        if (i >= 0 && !grid.lakeWet?.[i] && grid.passable(Math.floor(tx), Math.floor(ty), false)) { d.fx = tx; d.fy = ty; }
      }
      if (d.fx != null && move(d, d.fx, d.fy, 0.008)) d.fx = null;
      if (d.t % 12 === 0) {
        const b = bugToPeck(grid, d.x, d.y, 0.9, bugMenu('duck'));
        if (b && rng() < 0.5) { die(b, 'pato'); fed(d, 0.05); d.ate = (d.ate ?? 0) + 1; }
        const m = b ? null : flyInReach(grid, d, 0.9);
        if (m && rng() < 0.35) { die(m, 'pato'); fed(d, 0.04); ate(d, m.k, true, 0.1); d.ate = (d.ate ?? 0) + 1; }
        const f = onesOf(grid, 'frog').find(c => c.k === 'frog' && c.s === 'sit' && !c.gone && Math.hypot(c.x - d.x, c.y - d.y) < 0.9);   // ranitas (y alguna rana grande distraída)
        if (f && rng() < (f.young ? 0.08 : 0.015)) { die(f, 'pato'); fed(d, f.young ? 0.12 : 0.25); d.ate = (d.ate ?? 0) + 1; say(grid, `q${d.L}`, tick, 120, d.x, d.y - 0.8, '¡Cuac! (se comió una rana)', '#eaf2d0'); }
      }
      return;
    }
    case 'brood': {                                                    // echada sobre los huevos, en el nido
      if (!d.eggs) { d.s = 'idle'; d.t = 10; return; }
      if (tick >= d.hatch) { hatchDucks(grid, rng, d, L, tick); return; }
      if (!env.night && (d.vf ?? 1) < 0.45 && rng() < 0.004) {           // con hambre deja el nido un rato a comer (los huevos aguantan)
        const p = backToWater(grid, L, d.x, d.y);
        if (p) { d.s = 'go'; d.tx = p[0]; d.ty = p[1]; d.v = 0.015; d.then = 'idle'; d.offAt = tick; }
      }
      return;
    }
    case 'swim':
      if (move(d, d.tx, d.ty, 0.02)) { d.s = 'idle'; d.t = 10 + Math.floor(rng() * 50); }
      else if (!duckWater(grid, d.x + (d.hx ?? 0) * 0.3, d.y + (d.hy ?? 0) * 0.3)) { d.s = 'idle'; d.t = 10; }
      return;
  }
  if (--d.t > 0) return;                                               // idle / dabble terminado: qué hace ahora
  if (!here) {                                                         // quedó en tierra (el lago bajó): vuelve al agua
    const p = backToWater(grid, L, d.x, d.y);
    if (p) { d.s = 'go'; d.tx = p[0]; d.ty = p[1]; d.v = 0.02; d.then = 'idle'; } else d.t = 40;
    return;
  }
  // Qué hace ahora: lo decide con el mismo cerebro que todos (ai/critter-brain.js), según su hambre, su cansancio,
  // su carácter, lo que recuerda y la hora. La pata con huevos vuelve a empollar.
  const ctr = (!L.sea && env.centers.get(d.L)) || null, far = ctr ? Math.hypot(ctr[0] - d.x, ctr[1] - d.y) : 0;
  const away = tick - (d.offAt ?? 0);
  // Con patitos: los oye piar de hambre y los ve flacos; los lleva a comer y se queda con ellos donde hay (no se va lejos).
  let kids = 0, kidsHungry = 0;
  if (!d.eggs && d.sex !== 'M') for (const c of grid.critters) if (c.young && c.mom === d && !c.gone) { kids++; if ((c.vf ?? 1) < 0.6) kidsHungry++; }
  d.kidsHungry = kidsHungry || undefined;                               // (para lo que piensa: ai/inner.js)
  if ((kidsHungry || (d.vf ?? 1) < 0.5) && tick >= (d.moveAt ?? 0) && (isBare(d, L.id, tick) || (kidsHungry && algaeOf(grid, L) < 0.1))) {   // metió la cabeza varias veces y no sacó nada: a otro lado
    const to = elsewhere(grid, d, L, tick, { livable, coastOf, ok: kids ? (x, y) => walkClear(grid, d.x, d.y, x, y) : null });
    d.moveAt = tick + (to ? 600 : 900);
    if (to && kids) {                                                   // la nidada, caminando en fila detrás de ella
      d.s = 'go'; d.tx = to.x; d.ty = to.y; d.v = 0.02; d.then = 'idle'; d.trek = d.home = to.L.id; d.nada = 0; tallyMove(grid, 'patoSeMuda');
      say(grid, `q${d.L}`, tick, 300, d.x, d.y - 0.8, '¡Cuac, cuac! (llama a sus patitos: se van a otra laguna)', '#eaf2d0');
      return;
    }
    if (to) {                                                           // vuela a otra laguna o a la costa (la que empolla, vuelve después: su casa sigue siendo la del nido)
      if (d.eggs) d.home = d.nestL ??= L.id; else d.home = to.L.id;
      flyTo(d, to.x, to.y, rng, to.L.sea ? 'mar' : 'laguna'); d.nada = 0; tallyMove(grid, to.L.sea ? 'patoAlMar' : 'patoSeMuda');
      burst(d.x, d.y, 'splash');
      return;
    }
  }
  uidD(d); duckPairing(grid, rng, d, tick, env);
  const want = decide(d, tick, rng, {
    can: [...(d.eggs ? ['Brood'] : []), 'Graze', ...(env.wet ? [] : ['Forage']), 'Sleep', 'Rest', 'Groom', 'Social', ...(kids ? [] : ['Explore'])],
    night: env.night, food: isBare(d, L.id, tick) ? 0 : 1, alone: ctr ? Math.min(1, far / 6) : 0,
    share: { Graze: 1, Forage: 0.8 },
    extra: d.eggs ? { Brood: tick >= d.hatch || env.night ? 3 : 0.55 + (away > 500 ? 0.5 : 0) + ((d.vf ?? 1) > 0.7 ? 0.4 : 0) } : {},
    add: kidsHungry && !env.night ? { Graze: 0.3 + 0.5 * kidsHungry / kids } : {},
  });
  if (want === 'Brood' && Math.hypot(d.nx - d.x, d.ny - d.y) > 7) { d.home = d.nestL ?? d.home; d.toNest = true; flyTo(d, d.nx, d.ny, rng, 'nido'); return; }
  if (want === 'Brood') { d.s = 'go'; d.tx = d.nx; d.ty = d.ny; d.v = 0.018; d.then = 'brood'; return; }
  if (want === 'Sleep') { bedtime(grid, rng, d, L, env); return; }
  if (want === 'Forage') {                                               // sale del agua a buscar comida en la orilla
    const land = landBeside(grid, d.x, d.y, rng);
    if (land) { d.s = 'go'; d.tx = land[0]; d.ty = land[1]; d.v = 0.015; d.then = 'forage'; d.t = 0; d.forage = 160 + Math.floor(rng() * 200); return; }
  }
  if (want === 'Graze' || want === 'Forage') {
    d.s = 'dabble'; d.t = 40 + Math.floor(rng() * 60); addRing(grid, d.x + d.face * 0.1, d.y);
    duckSquabble(grid, d, tick);
    if (d.s !== 'dabble') return;                                        // le cedió el lugar a otro
    dabbleCatch(grid, rng, d, tick, env, L); noteDip(d, L.id, tick);                             // mete la cabeza: renacuajos, alevines, huevos de peces
  }
  else if (want === 'Rest' || want === 'Groom') { d.s = 'idle'; d.t = 30 + Math.floor(rng() * 70); }
  else {
    const guard = d.sex === 'M' && !freeDuck(d) && d.mate.L === d.L && !d.mate.eggs && !d.mate.young;   // el macho con pareja anda pegado a ella
    const c = guard ? [d.mate.x, d.mate.y] : want === 'Social' && ctr ? ctr : [d.x, d.y], r = guard ? 1 : want === 'Explore' ? 6 : 2;   // con su pareja, con los demás, o a ver otra parte del lago
    const p = waterNear(grid, L, c[0] + (rng() - 0.5) * r, c[1] + (rng() - 0.5) * r * 0.75, r, rng);
    if (p && Math.hypot(p[0] - d.x, p[1] - d.y) < 9 && swimClear(grid, d.x, d.y, p[0], p[1])) { d.s = 'swim'; d.tx = p[0]; d.ty = p[1]; }
    else { d.s = 'idle'; d.t = 20 + Math.floor(rng() * 30); }
  }
  if (rng() < 0.05) say(grid, `q${d.L}`, tick, 200, d.x, d.y - 0.8, d.sex === 'F' ? '¡Cuac, cuac!' : '¡Cuac!', '#eaf2d0');
}
// El estirón con el que el pato llega con el pico a lo que vio: queda con la cabeza justo encima. false si ahí no hay agua.
function snapTo(grid, d, x, y) {
  const s = d.x <= x ? 1 : -1, nx = x - s * 0.24, ny = y - 0.03;
  if (!duckWater(grid, nx, ny)) return Math.hypot(d.x - x, d.y - y) < 0.35;
  d.x = nx; d.y = ny; d.face = s;
  return true;
}
// Con la cabeza bajo el agua atrapa lo que ve cerca: un renacuajo, un alevín o un bocado de huevos de peces; si no hay
// nada de eso, las algas del fondo (de las que viven también los peces: la misma comida del lago).
function dabbleCatch(grid, rng, d, tick, env, L) {
  if (L.sea) { d.caught = eatAlgae(grid, L, 0.05) ? 'sea' : null; return; }   // en el mar: algas
  const P = env.pond?.get(L.id);
  let best = null, bd = 1.1;
  for (const o of P?.tad ?? []) { const q = Math.hypot(o.x - d.x, o.y - d.y); if (q < bd) { bd = q; best = o; } }
  for (const o of P?.fish ?? []) { if ((o.sz ?? 1) > 0.35) continue; const q = Math.hypot(o.x - d.x, o.y - d.y) * 1.2; if (q < bd) { bd = q; best = o; } }
  const grubs = (P?.grubs ?? []).filter(o => !o.gone && Math.hypot(o.x - d.x, o.y - d.y) < 0.8);
  if (grubs.length && (!best || rng() < 0.6) && snapTo(grid, d, grubs[0].x, grubs[0].y)) {   // filtra el agua con el pico: se lleva las larvas de mosquito que haya ahí
    let n = 0; for (const o of grubs) if (n < 6 && Math.hypot(o.x - grubs[0].x, o.y - grubs[0].y) < 0.45 && !(o.k === 'nymph' && rng() < (o.s === 'lurk' ? 0.9 : 0.5))) { die(o, 'pato'); n++; }
    fed(d, 0.03 * n); d.ate = (d.ate ?? 0) + n; d.caught = 'larva'; return;
  }
  if (best && rng() < 0.45) {
    if (!snapTo(grid, d, best.x, best.y)) { d.caught = null; return; }
    die(best, 'pato'); fed(d, best.k === 'tadpole' ? 0.12 : 0.18); d.ate = (d.ate ?? 0) + 1; d.caught = best.k;
    if (rng() < 0.3) say(grid, `q${d.L}`, tick, 300, d.x, d.y - 0.8, best.k === 'tadpole' ? '¡Cuac! (atrapó un renacuajo)' : '¡Cuac! (atrapó un pececito)', '#eaf2d0');
    return;
  }
  const roe = env.cs?.roe?.[L.id]?.find(r => Math.hypot(r.x - d.x, r.y - d.y) < 1);
  if (roe && roe.n > 0 && rng() < 0.5 && snapTo(grid, d, roe.x, roe.y)) { roe.n--; swallowRoe(d, roe, tick, rng); fed(d, 0.1); d.caught = 'roe'; return; }
  d.caught = null;
  const f = env.cs?.food?.[L.id] ?? 0;
  if (f > 0.05) { env.cs.food[L.id] = f - 0.05; d.caught = 'algas'; }   // algas y bichitos del fondo
}
// ---- el pato que ve venir al águila: se zambulle ----
// Los patos de verdad, cuando un águila se les tira encima, se meten de golpe bajo el agua y salen más allá: así se salvan
// casi siempre (el águila caza en uno de cada ocho intentos sobre aves de agua). Lo ve venir el que tiene la cabeza afuera;
// el que está con la cabeza bajo el agua comiendo o durmiendo, mucho menos. El nervioso y el que ya se salvó de un águila
// vigilan más, y en grupo hay más ojos: el primero que la ve grazna y se zambullen todos los de al lado.
function seesStoop(grid, c, o, tick, rng) {
  if (c.s === 'under' || c.land || c.flock || c.s === 'fly' || c.s === 'go' || c.s === 'brood' || !duckWater(grid, c.x, c.y)) return false;   // en tierra o volando no se puede zambullir
  const head = s => s === 'dabble' ? 0.25 : s === 'sleep' || s === 'rest' ? 0.15 : 1;
  const look = q => (0.05 + 0.06 * mindOfC(q).nervous + 0.25 * fearOf(q, 'eagle', tick)) * head(q.s) * (q.young ? 0.5 : 1);
  let miss = 1 - look(c);
  for (const q of grid.critters) {                                      // los de al lado también miran (muchos ojos)
    if (q === c || q.k !== 'duck' || q.gone || q.flock || q.land || q.s === 'under' || Math.abs(q.x - c.x) > 4 || Math.abs(q.y - c.y) > 4) continue;
    miss *= 1 - look(q) * 0.8;
  }
  return rng() > miss;
}
function crashDive(grid, rng, c, from, tick) {
  const dive = q => {
    const a = Math.atan2(q.y - from.y, q.x - from.x) + (rng() - 0.5) * 1.2, r = 1 + rng() * 1.2;
    q.s = 'under'; q.ut = q.t = 45 + Math.floor(rng() * 45); q.z = 0;
    q.ux = q.x + Math.cos(a) * r; q.uy = q.y + Math.sin(a) * r;          // nada por abajo hacia el otro lado y sale más allá
    burst(q.x, q.y, 'splash'); addRing(grid, q.x, q.y, true);
    scared(q, from.x, from.y, tick, 'eagle', 0.7);
  };
  dive(c);
  floatText(c.x, c.y - 0.8, '¡Cuac! (se zambulló)', '#eaf2d0');
  for (const q of grid.critters) {                                      // los de al lado oyen el graznido y se zambullen también
    if (q === c || q.k !== 'duck' || q.gone || q.flock || q.land || q.s === 'under' || q.s === 'fly' || Math.hypot(q.x - c.x, q.y - c.y) > 3) continue;
    if (!duckWater(grid, q.x, q.y)) continue;
    if (q.young ? q.mom === c || rng() < 0.7 : rng() < 0.6) dive(q);    // los patitos, si la madre se zambulle, detrás
  }
}
function underStep(grid, rng, d) {
  d.z = 0;
  if (d.ux != null && duckWater(grid, d.x + (d.ux - d.x) * 0.1, d.y + (d.uy - d.y) * 0.1)) { if (move(d, d.ux, d.uy, 0.025)) d.ux = d.uy = null; }
  else d.ux = d.uy = null;
  if (--d.t > 0) return;
  d.s = 'idle'; d.t = 20 + Math.floor(rng() * 30); d.ux = d.uy = d.ut = undefined;
  addRing(grid, d.x, d.y, false); burst(d.x, d.y, 'splash');            // sale a flote sacudiéndose el agua
}

// ---- el nido de la pata ----
// Dónde lo hace, lo elige ella: duck-nest.js.
function layNest(m, spot, dad, tick, eggs) {
  m.nestL = m.L; m.nx = spot[0]; m.ny = spot[1]; m.eggs = eggs; m.laid = tick; m.hatch = tick + 3 * TICKS_PER_DAY;
  m.dad = dad?.e ?? -1;
  m.s = 'go'; m.tx = m.nx; m.ty = m.ny; m.v = 0.015; m.then = 'brood';
}
// Se puede ir caminando en línea recta (sin cerros, casas ni árboles en el medio).
function walkClear(grid, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.7);
  for (let k = 1; k < n; k++) {
    const x = Math.floor(x0 + (x1 - x0) * k / n), y = Math.floor(y0 + (y1 - y0) * k / n), i = y * grid.w + x;
    if (!grid.inside(x, y)) return false;
    if (!grid.lakeWet?.[i] && !grid.passable(x, y, false)) return false;
  }
  return true;
}
// Tierra pegada al agua cerca del pato (para salir a comer a la orilla), o null.
function landBeside(grid, x, y, rng) {
  for (let k = 0; k < 16; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 5), ty = Math.floor(y + (rng() - 0.5) * 5);
    if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx;
    if (grid.lakeWet?.[i] || grid.map.bio[i] < FIRST_LAND || grid.tree[i] || grid.built[i] || grid.blocked?.[i] || !grid.passable(tx, ty, false) || nestCovered(grid, tx + 0.5, ty + 0.5)) continue;
    if (waterBeside(grid, tx + 0.5, ty + 0.5) || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => grid.lakeWet?.[i + dy * grid.w + dx])) return pointIn(grid, i, rng);
  }
  return null;
}
// A la noche: unos duermen flotando cerca de los demás, otros salen a la orilla (más cómodos, pero ahí los agarra un zorro).
function bedtime(grid, rng, d, L, env) {
  if (!L.sea && rng() < 0.4) {
    const ring = ringOf(grid, L);
    let best = -1, bd = 5;
    for (let k = 0; k < 20 && ring.tiles.length; k++) {
      const i = ring.tiles[Math.floor(rng() * ring.tiles.length)], dd = Math.hypot(i % grid.w + 0.5 - d.x, ((i / grid.w) | 0) + 0.5 - d.y);
      if (dd < bd) { bd = dd; best = i; }
    }
    if (best >= 0) { const [x, y] = pointIn(grid, best, rng); d.s = 'go'; d.tx = x; d.ty = y; d.v = 0.015; d.then = 'rest'; return; }
  }
  d.s = 'sleep';
}
// Rompen los huevos: los patitos salen del nido detrás de la madre, que los lleva al agua.
function hatchDucks(grid, rng, m, L, tick) {
  const list = grid.critters, par = [parSnap(m), parSnap(grid.critters.find(o => o.e === m.dad)) ?? parSnap(m)];
  let lead = m; const kids = [];
  for (let k = 0; k < m.eggs; k++) {
    const c = newDuck(L, m.nx + ((k % 4) - 1.5) * 0.17 + (k >> 2) * 0.06, m.ny - 0.3 + 0.09 * (k >> 2), rng() < 0.5 ? 'M' : 'F', rng, { land: true, s: 'rest', young: true, mom: m, lead, born: tick, par: par[0] ? par : undefined });
    list.push(hatch(c, tick, k)); kids.push(c); lead = c;
  }
  say(grid, `q${m.L}`, tick, 300, m.x, m.y - 0.8, `¡Nacieron ${m.eggs} patitos!`, '#eaf2d0');
  // Se corre a un costado del nido y espera a que estén secos; recién ahí los lleva al agua.
  m.x = m.nx - (m.face ?? 1) * 0.62; m.y = m.ny - 0.2; m.s = 'rest'; m.land = true; m.tend = kids.length ? lastDry(kids) : tick + 1;
  m.eggs = 0; m.hatch = m.laid = undefined;
}
onTended('duck', (grid, rng, m) => {
  m.nx = m.ny = undefined;
  const L = grid.lakes[m.L]; if (!L) { m.s = 'idle'; m.t = 30; return; }
  const p = backToWater(grid, L, m.x, m.y);
  if (p) {                                                              // y sigue un poco agua adentro, para que entre toda la fila
    const far = Math.hypot(p[0] - m.x, p[1] - m.y) || 1, ux = (p[0] - m.x) / far, uy = (p[1] - m.y) / far;
    for (let k = 0; k < 5 && duckWater(grid, p[0] + ux * 0.5, p[1] + uy * 0.5); k++) { p[0] += ux * 0.5; p[1] += uy * 0.5; }
    m.s = 'go'; m.tx = p[0]; m.ty = p[1]; m.v = 0.01; m.then = 'idle';
  } else { m.s = 'idle'; m.t = 30; }
});
// Patito: va en fila detrás de su madre (o del hermano de adelante) y hace lo mismo que ella.
// El patito tiene su propia cabeza: va detrás de la madre (o del hermano de adelante), pero el curioso se aparta a
// picotear algo, el valiente se aleja un poco más, y cuando se ve lejos o se asusta vuelve apurado piando. Aprende
// mirando: hace lo que hace la madre (si ella come, él prueba lo mismo; si duerme, se echa) pero a su ritmo.
function duckling(grid, d, env) {
  const lead = d.lead && !d.lead.gone ? d.lead : d.mom && !d.mom.gone ? d.mom : null;
  if (!lead) { orphan(grid, d, env); return; }
  if (lead.flock) return;
  if (lead.s === 'decoy') { d.s = 'idle'; d.own = null; return; }        // mamá se lleva al zorro: aplastado y quieto
  const mom = d.mom && !d.mom.gone ? d.mom : lead, mi = d.mi ?? [], bold = mi[0] ?? 0.5, curious = mi[1] ?? 0.5, nervous = mi[2] ?? 0.5;
  const far = Math.hypot(mom.x - d.x, mom.y - d.y), tick = grid.tickNow ?? 0, scared = (d.look?.until ?? 0) > tick + 30 || (mom.look?.until ?? 0) > tick + 30 || mom.s === 'flee' || mom.s === 'fly';   // algo lo asustó (o a la madre)
  if (d.own) {                                                          // anda por su cuenta: picotea, mira, y vuelve
    const lim = 0.9 + bold * 1.4 - nervous * 0.5;
    if (scared || far > lim || --d.own.t <= 0) {                        // se vio lejos (o se asustó): vuelve apurado
      if (far > lim || scared) { d.peep = tick; if (far > lim * 1.3) floatText(d.x, d.y - 0.4, '¡pío pío!', '#fff3b0'); }
      d.own = null;
    } else {
      if (move(d, d.own.x, d.own.y, 0.02)) { d.s = 'dabble'; if (tick % 30 === 0 && Math.random() < 0.5 && lakeBite(grid, d, 0.02)) { fed(d, 0.03); if (typeof mom.caught === 'string') ate(d, { pfish: 'carpa', roe: 'carpa', sea: 'algas' }[mom.caught] ?? mom.caught, true, 0.1); } }
      else d.s = 'swim';
      return;
    }
  }
  if (!scared && far < 0.8 && Math.random() < 0.002 + curious * 0.004) {   // algo le llama la atención: se aparta a mirar
    const a = Math.random() * 6.28, r = 0.4 + Math.random() * (0.4 + bold);
    const x = d.x + Math.cos(a) * r, y = d.y + Math.sin(a) * r;
    if (duckWater(grid, x, y)) { d.own = { x, y, t: 60 + Math.floor(Math.random() * (80 + curious * 160)) }; return; }
  }
  const gap = lead.young ? 0.38 : 0.5, hx = lead.hx ?? 1, hy = lead.hy ?? 0;
  let tx = lead.x - hx * gap, ty = lead.y - hy * gap;
  if (!mom.land && duckWater(grid, mom.x, mom.y) && !duckWater(grid, tx, ty)) {   // ella ya nada y el lugar de la fila cae en la orilla: entra al agua, a su lado
    const a = (d.e ?? 0) * 2.4;
    tx = mom.x + Math.cos(a) * 0.4; ty = mom.y + Math.sin(a) * 0.25;
    if (!duckWater(grid, tx, ty)) { tx = mom.x; ty = mom.y; }
  }
  const dist = Math.hypot(tx - d.x, ty - d.y);
  const hurry = scared || (d.peep ?? -1e9) > tick - 80 ? 1.6 : 1;
  if (dist > 0.04) move(d, tx, ty, Math.min(0.045 * hurry, (0.012 + dist * 0.25) * (0.8 + bold * 0.4)));
  if (tick % 30 === ((d.e ?? 0) % 30) && !d.land) {                    // una trucha grande desde abajo: se come patitos
    const t = onesOf(grid, 'pfish').find(q => q.k === 'pfish' && q.sp === 1 && (q.sz ?? 1) >= 0.9 && !q.gone && q.L === d.L && (q.vf ?? 1) < 0.7 && Math.hypot(q.x - d.x, q.y - d.y) < 1);
    if (t && Math.random() < 0.25) { t.x = d.x - (t.x <= d.x ? 0.2 : -0.2); t.y = d.y; t.face = t.x <= d.x ? 1 : -1; t.s = 'eat'; t.t = 40; die(d, 'trucha'); fed(t, 0.4); burst(d.x, d.y, 'splash'); say(grid, `q${d.L}`, tick, 300, d.x, d.y - 0.8, '¡Una trucha se llevó un patito!', '#cfe8ff'); return; }
  }
  const ls = lead.s;
  d.s = dist < 0.35 && (ls === 'rest' || ls === 'sleep' || ls === 'idle') ? ls : dist < 0.35 && ls === 'dabble' ? 'dabble' : 'swim';
  // El patito come solo desde que nace (bichitos y semillas de la superficie, y en la orilla lo que pica): con hambre
  // picotea al lado de la madre mientras ella anda tranquila, aunque ella ya esté llena. Si no, hace lo que ella.
  const hungry = (d.vf ?? 1) < 0.6, calm = !scared && dist < 0.7 && (ls === 'idle' || ls === 'rest' || ls === 'dabble' || ls === 'swim' || ls === 'forage');
  if (d.land) {
    if (calm && (hungry || ls === 'forage')) {
      d.s = 'forage';
      if (tick % 15 === 0) { const b = bugToPeck(grid, d.x, d.y, 0.7, bugMenu('duck')); if (b && Math.random() < 0.35) { die(b, 'pato'); fed(d, 0.04); } }   // una hormiga, un grillito
    }
    return;
  }
  if (calm && hungry) d.s = 'dabble';
  if (calm && (d.vf ?? 1) < 0.85 && tick % 12 === (d.e ?? 0) % 12) {     // los patitos viven sobre todo de bichos: corren las moscas que pasan bajito
    const m = flyInReach(grid, d, 0.7);
    if (m && Math.random() < 0.35) { die(m, 'pato'); fed(d, 0.06); ate(d, m.k, true, 0.1); tallyMove(grid, 'patoMosca'); }
  }
  if (d.s === 'dabble' && tick % (hungry ? 20 : 40) === 0 && lakeBite(grid, d, 0.015)) { fed(d, 0.02); if (typeof mom.caught === 'string') ate(d, { pfish: 'carpa', roe: 'carpa', sea: 'algas' }[mom.caught] ?? mom.caught, true, 0.1); }   // come lo mismo que la madre: así aprende
}

// El patito que se quedó sin madre (la cazaron, o se perdió) no se queda quieto: pía y busca otra pata con patitos en su
// lago, y se suma a esa nidada (en los patos de verdad pasa seguido: las nidadas se mezclan). Si no hay ninguna, se las
// arregla solo: come lo que encuentra en el agua cuando tiene hambre y de noche duerme.
function orphan(grid, d, env) {
  const tick = grid.tickNow ?? 0;
  if (tick % 60 === (d.e ?? 0) % 60) {
    const moms = new Set();
    for (const c of onesOf(grid, 'duck')) if (c.k === 'duck' && c.young && !c.gone && c !== d && c.mom && !c.mom.gone && !c.mom.flock && c.mom.L === d.L) moms.add(c.mom);
    let best = null, bd = 16;
    for (const m of moms) { const r = Math.hypot(m.x - d.x, m.y - d.y); if (r < bd) { bd = r; best = m; } }
    if (best) { d.mom = best; d.lead = null; d.adopted = true; d.alone = undefined; d.peep = tick; floatText(d.x, d.y - 0.4, '¡pío pío!', '#fff3b0'); return; }
    if (!d.alone) { d.alone = true; floatText(d.x, d.y - 0.4, '¡pío pío!', '#fff3b0'); }
  }
  if (d.land) {                                                         // en la orilla: vuelve al agua (ahí está más seguro)
    const L = grid.lakes?.[d.L], p = L && backToWater(grid, L, d.x, d.y);
    if (p) move(d, p[0], p[1], 0.02);
    d.s = 'swim'; return;
  }
  const hungry = (d.vf ?? 1) < 0.7;
  if (!hungry && bedC(d, !!env?.night)) { d.s = 'sleep'; return; }
  d.s = hungry ? 'dabble' : 'swim';
  if (hungry && tick % 20 === (d.e ?? 0) % 20 && lakeBite(grid, d, 0.015)) fed(d, 0.02);
}

// Un bocado de lo que hay de verdad en el agua donde está: algas y bichitos del fondo del lago (lo mismo que comen los
// peces), o algas de la costa. Si no queda, no come.
function lakeBite(grid, d, amt) {
  const L = grid.lakes?.[d.L];
  if (!L) return false;
  return !!eatAlgae(grid, L, amt);
}

// Bandada en V: el primero marca el rumbo y los demás van detrás, en dos alas.
function launchFlock(grid, rng, members, mode, tx, ty, L) {
  const f = { members, mode, tx, ty, L: L?.id ?? -1, from: members[0]?.L ?? -1 };
  members.forEach((m, k) => {
    if (m.young) { m.young = false; m.sex ??= rng() < 0.5 ? 'M' : 'F'; }   // el patito ya vuela con los grandes
    m.home ??= m.L; m.flock = f; m.s = 'flock'; m.slot = k; m.mom = m.lead = null;
  });
  grid.critterState.flocks.push(f);
  return f;
}
function flockStep(grid, rng, f) {
  const live = f.members.filter(m => !m.gone);
  if (!live.length) { f.done = true; return; }
  const lead = live[0], dx = f.tx - lead.x, dy = f.ty - lead.y, dist = Math.hypot(dx, dy) || 1, hx = dx / dist, hy = dy / dist;
  function cruise(grid, o, tx, ty, v) {
  const x = o.x, y = o.y, done = logTo(o, tx, ty, v, (o.young ? 0.5 : 1) * (v >= 0.05 ? 0.5 : 1.3), (x, y) => seaWet(grid, x, y));
  // la costa: no la pisa, busca otro rumbo. De paseo cuenta el cuerpo entero; cazando sí mete el hocico en lo bajito.
  const afloat = (x, y) => seaWet(grid, x, y) && (v >= 0.045 || [-1, 1].every(s => seaWet(grid, x + (o.hx ?? 0) * s * (o.young ? 0.4 : 0.75), y + (o.hy ?? 0) * s * (o.young ? 0.4 : 0.75))));
  if (!afloat(o.x, o.y) && afloat(x, y)) { o.x = x; o.y = y; o.t = 0; o.sv = 0; }
  return done;
}
  lead.x += hx * 0.15; lead.y += hy * 0.15; lead.z += (cruise - lead.z) * 0.04;
  lead.hx = hx; lead.hy = hy; lead.face = hx >= 0 ? 1 : -1;
  for (let k = 1; k < live.length; k++) {
    const m = live[k], row = Math.ceil(k / 2), side = k % 2 ? 1 : -1;
    const sx = lead.x - hx * row * 0.7 - hy * side * row * 0.85, sy = lead.y - hy * row * 0.7 + hx * side * row * 0.85;
    m.x += (sx - m.x) * 0.15 + hx * 0.15 * 0.85; m.y += (sy - m.y) * 0.15 + hy * 0.15 * 0.85;   // van a la par del primero m.z += (lead.z - m.z) * 0.08;
    m.face = lead.face; m.hx = hx; m.hy = hy;
  }
  if (f.mode === 'out') {
    if (lead.y > grid.h + 8 || lead.y < -8 || lead.x < -8 || lead.x > grid.w + 8) {   // se fueron de la isla
      for (const m of live) goSouth(m, m.home ?? f.from ?? -1);            // los mismos patos esperan fuera del mapa
      f.done = true;
    }
    return;
  }
  if (dist > 1.2) return;
  const L = grid.lakes[f.L];
  for (const m of live) {                                              // llegaron: cada uno se posa en su lugar del lago
    m.flock = null;
    const p = livable(L) && waterNear(grid, L, f.tx + (m.x - lead.x), f.ty + (m.y - lead.y), 3, rng);
    if (!p) { m.gone = true; continue; }
    m.L = L.id; m.s = 'fly'; m.sx = m.x; m.sy = m.y; m.tx = p[0]; m.ty = p[1]; m.p = 0; m.z0 = m.z; m.hz = 0.2;
    m.dur = clamp(Math.round(Math.hypot(p[0] - m.x, p[1] - m.y) / 0.08), 25, 60);
  }
  f.done = true;
}

// Cada 50 ticks: lagos que se secan (los patos se mudan) y regreso de los que se fueron. Ningún pato aparece de la nada:
// vuelven los que se fueron (menos los que no aguantaron el viaje).
function keepDucks(grid, rng, list, tick, env, cs) {
  const { phase, hour } = env;
  const byLake = new Map(), centers = new Map();
  for (const d of list) if (d.k === 'duck' && !d.gone && !d.flock && !d.away) { const l = byLake.get(d.L); if (l) l.push(d); else byLake.set(d.L, [d]); }
  let news = null;
  for (const L of grid.lakes) {
    const ducks = byLake.get(L.id) ?? [];
    if (!ducks.length) continue;
    if (!L.sea) {
      let sx = 0, sy = 0, n = 0;
      for (const d of ducks) if (!d.young && !d.land) { sx += d.x; sy += d.y; n++; }
      if (n) centers.set(L.id, [sx / n, sy / n]);
    }
    if (!livable(L)) {                                                  // se está secando: se van a otro lago o al sur
      const to = freeLake(grid, list, L);
      const adults = ducks.filter(d => d.s !== 'fly');
      if (!adults.length) continue;
      const p = to && waterNear(grid, to, ...centerOf(grid, to), 4, rng);
      if (p) { for (const d of adults) d.home = to.id; launchFlock(grid, rng, adults, 'in', p[0], p[1], to); }
      else launchFlock(grid, rng, adults, 'out', adults[0].x + (rng() - 0.5) * 20, grid.h + 12, null);
      news = `Los patos dejaron el ${L.name}: se está secando`;
      continue;
    }
  }
  cs.centers = centers;
  if ((cs.south?.length || list.some(d => d.k === 'duck' && d.away && !d.gone))) news = ducksBack(grid, rng, list, env, cs) ?? news;
  for (const d of list) if (d.k === 'duck' && d.young && phase >= 2 && tick - (d.born ?? 0) > 1.5 * TICKS_PER_DAY) { d.young = false; d.mom = d.lead = null; d.adopted = undefined; d.alone = undefined; d.sex ??= rng() < 0.5 ? 'M' : 'F'; d.home = d.L; }   // los patitos ya crecieron
  return news;
}
// Vuelven, escalonados, los que se fueron (~1 de cada 5 no aguanta el viaje: cazadores, tormentas,
// cansancio). Cada uno a su lago; si el lago ya no sirve o está lleno, los que sobran eligen otro: así se pueblan lagos nuevos.
// Un ave que migra no desaparece: se va del mapa (away) con su carácter, su memoria y su edad, y después vuelve ella.
export function goSouth(m, home) { m.flock = null; m.away = true; m.s = 'south'; m.home = home; m.L = -1; m.x = -60; m.y = -60; m.z = 0; m.prey = null; m.young = false; }
function ducksBack(grid, rng, list, env, cs) {
  const { hour } = env, byHome = new Map();
  for (const d of list) if (d.k === 'duck' && d.away && !d.gone) { const l = byHome.get(d.home) ?? []; l.push(d); byHome.set(d.home, l); }
  for (const b of cs.south) { const l = byHome.get(b.L); if (l) l.push(b); else byHome.set(b.L, [b]); }   // (partidas viejas: los que se fueron sin cuerpo)
  let news = null;
  for (const [lid, group] of byHome) {
    if (hour < 9 + (((lid % 5) + 5) % 5)) continue;                       // no llegan todos a la misma hora
    cs.south = cs.south.filter(b => !group.includes(b));
    const back = group.filter(b => { if (rng() < 0.82) return true; if (b.k) die(b, 'viaje al sur'); return false; });   // el viaje es largo: cazadores, tormentas, cansancio
    cs.lostSouth = (cs.lostSouth ?? 0) + group.length - back.length;
    if (!back.length) continue;
    let L = grid.lakes[lid];
    if (!L || !livable(L) || !duckLake(L)) L = freeLake(grid, list, L ?? null);
    if (!L) { cs.south.push(...back.filter(b => !b.k)); continue; }        // ningún lago sirve: se quedan en el sur
    const here = list.filter(d => d.k === 'duck' && !d.gone && (d.L === L.id || d.flock?.L === L.id)).length;
    const room = Math.max(2, Math.round(duckCap(L) * 1.5) - here), sets = [[L, back]];
    if (back.length > room) { const to = freeLake(grid, list, L); if (to) { sets[0][1] = back.slice(0, room); sets.push([to, back.slice(room)]); } }
    for (const [lake, birds] of sets) {
      const [cx, cy] = homeOf(grid, lake, rng), p = waterNear(grid, lake, cx, cy, 3, rng);
      if (!p) { cs.south.push(...birds.filter(b => !b.k)); continue; }
      const sx = clamp(p[0] + (rng() - 0.5) * 30, 2, grid.w - 2), sy = grid.h + 6, members = [];
      birds.forEach((b, k) => {
        if (b.k) { Object.assign(b, { away: false, x: sx - k * 0.3, y: sy + k * 0.4, z: 3, L: lake.id, home: lake.id, s: 'idle', t: 0 }); members.push(b); return; }   // el mismo pato de antes, de vuelta
        const d = newDuck(lake, sx - k * 0.3, sy + k * 0.4, b.sex, rng, { z: 3, home: lake.id }); list.push(d); members.push(d);
      });
      launchFlock(grid, rng, members, 'in', p[0], p[1], lake);
      if (lake !== L) news ??= `${birds.length} patos jóvenes encontraron lleno su lago y se fueron ${toL(lake)}`;
      else if (!cs.told.back) { cs.told.back = true; news = `Volvieron ${birds.length} patos del sur ${toL(lake)}`; }
    }
  }
  return news;
}
// Un lago para mudarse: cerca, con agua de sobra y con lugar (menos patos de los que entran).
function freeLake(grid, list, from) {
  const [x, y] = from ? centerOf(grid, from) : [grid.w / 2, grid.h / 2];
  let best = null, bs = Infinity;
  for (const L of grid.lakes) {
    if (L === from || !duckLake(L) || (!L.sea && L.level < 30)) continue;
    const n = list.filter(d => d.k === 'duck' && !d.gone && d.L === L.id).length;
    const [lx, ly] = L.sea ? homeOf(grid, L, Math.random) : centerOf(grid, L), score = Math.hypot(lx - x, ly - y) + 30 * n / duckCap(L);
    if (n < duckCap(L) * 1.5 && score < bs) { bs = score; best = L; }
  }
  return best;
}
// Dónde se juntan al llegar: el medio del lago, o un punto de la costa del mar.
function homeOf(grid, L, rng) {
  if (!L.sea) return centerOf(grid, L);
  const c = coastOf(grid, L).tiles, i = c.length ? c[Math.floor(rng() * c.length)] : L.tiles[0];
  return [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5];
}
export function spawnDucks(grid, rng, list, L, n) {
  const [cx, cy] = homeOf(grid, L, rng);
  for (let k = 0; k < n; k++) {
    const p = waterNear(grid, L, cx + (rng() - 0.5) * 4, cy + (rng() - 0.5) * 4, 3, rng);
    if (p) list.push(newDuck(L, p[0], p[1], k % 2 ? 'F' : 'M', rng));
  }
}
// Una vez por día: en la época de cría nacen los patitos; algunos no llegan a grandes (lucios, zorros, garzas).
export const hunterName = (w, e) => ({ lion: 'león', dog: 'perro', cat: 'gato', fox: 'zorro', wolf: 'lobo', bear: 'oso', snake: 'culebra', viper: 'víbora cornuda', cobra: 'cobra', boa: 'boa', ratel: 'tejón', meerkat: 'suricata' })[w?.get(e, 'Species')?.id] ?? 'cazado';   // quién lo cazó (para la cadena alimentaria)
function duckDay(grid, rng, list, env, cs) {
  const spring = env.phase === 0 && env.sd >= PD[1], early = env.phase === 1 && env.sd <= PD[2];   // la época de poner, y los primeros días después
  if (!spring && !early) return null;
  let born = 0, again = 0;
  const lakes = [];
  // La pata que perdió el nido (se lo comió un zorro, una víbora o un jabalí, o se quemó) vuelve a poner en otro lado, como
  // las de verdad: al principio de la temporada casi todas; después, cada vez menos. Si lo perdió recién puesto, pone al
  // día siguiente; si ya estaba por nacer, tarda más. Las puestas de reemplazo traen algún huevo menos.
  for (const m of list) {
    if (m.k !== 'duck' || m.gone || m.young || m.flock || m.sex !== 'F' || m.eggs || !m.lost) continue;
    const L = grid.lakes[m.L];
    if (!L || !livable(L)) continue;
    if (env.tick - m.lost.at < (m.lost.stage > 0.5 ? 1.5 : 0.5) * TICKS_PER_DAY) continue;
    const chance = spring ? (env.sd <= PD[3] ? 0.9 : 0.7) : 0.25;
    if ((m.tries ?? 1) >= 4 || (m.vf ?? 1) < 0.35 || breedBlockC(m) || rng() > chance) { if (!spring || (m.tries ?? 1) >= 4) m.lost = null; continue; }
    const males = list.filter(o => o.k === 'duck' && o.sex === 'M' && o.L === m.L && !o.young && !o.flock && !o.gone);
    if (!males.length) continue;                                         // sin un macho no hay huevos fecundados
    const spot = nestSpot(grid, rng, m, L, env.tick, m.lost) ?? landBeside(grid, m.x, m.y, rng);
    if (!spot) continue;
    const dad = males.includes(m.mate) ? m.mate : males[Math.floor(rng() * males.length)];
    bond(m, dad, env.tick);
    layNest(m, spot, dad, env.tick, 3 + Math.floor(rng() * 4));
    m.tries = (m.tries ?? 1) + 1; m.lost = null; again += m.eggs;
  }
  if (spring) for (const L of grid.lakes) {
    if (cs.bred[L.id] || !livable(L)) continue;
    const here = list.filter(d => d.k === 'duck' && d.L === L.id && !d.young && !d.flock && !d.gone);
    const moms = here.filter(d => d.sex === 'F'), dads = here.length - moms.length;
    if (!moms.length || !dads) continue;                                 // sin un macho no hay huevos fecundados
    cs.bred[L.id] = true;
    const before = born, crowd = Math.min(1, duckCap(L) * 1.2 / here.length);   // lago lleno: menos nidos y menos comida
    for (const m of moms.slice(0, dads * 2)) {
      if (rng() > 0.7 * crowd || m.eggs || breedBlockC(m)) continue;
      let land = nestSpot(grid, rng, m, L, env.tick, null) ?? landBeside(grid, m.x, m.y, rng);   // el nido: donde ella elige, y si no hay otro lugar, en la orilla
      if (!land && !L.sea) {                                              // si ahí no hay lugar, busca por la orilla del lago
        const ring = ringOf(grid, L).tiles;
        let bd = 12;
        for (let k = 0; k < 30 && ring.length; k++) { const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - m.x, y - m.y); if (d < bd) { bd = d; land = pointIn(grid, i, rng); } }
      }
      if (!land) continue;
      const dad = here.includes(m.mate) ? m.mate : here.find(o => o.sex === 'M' && !(o.mate && here.includes(o.mate) && o.mate !== m)) ?? here.find(o => o.sex === 'M');   // vuelve con su pareja de antes si está
      bond(m, dad, env.tick);
      layNest(m, land, dad, env.tick, 4 + Math.floor(rng() * 4)); m.tries = 1; m.lost = null;
      born += m.eggs;
    }
    if (born > before) lakes.push(L.sea ? '' : L.name);
  }
  if (!born) return again ? `Una pata a la que le comieron el nido hizo otro en otro lado, más escondido, y puso ${again} huevos` : null;
  return `Las patas ${lakes.length === 1 ? (lakes[0] ? `del ${lakes[0]}` : 'de la costa') : `de ${lakes.length} lagos`} hicieron sus nidos entre el pasto y pusieron ${born} huevos: los empollan tres días`;
}

// ---- ranas ----
function frogStep(grid, rng, f, tick, env) {
  const L = grid.lakes[f.L];
  if (!L || L.sea) { f.gone = true; return; }
  if (f.s === 'hib') {                                                  // partidas de cuando hibernaban: despierta
    const ring = ringOf(grid, L).tiles;
    if (!ring.length) return;
    [f.x, f.y] = pointIn(grid, ring[Math.floor(rng() * ring.length)], rng);
    const w = waterBeside(grid, f.x, f.y);
    f.s = 'sit'; f.z = 0; f.t = 60 + Math.floor(rng() * 200); if (w) f.face = w[0] >= f.x ? 1 : -1;
    return;
  }
  if (f.s === 'under') {                                                // abajo del agua
    if (--f.t > 0) return;
    const tar = env.pond?.get(L.id)?.fish.find(q => q.sp === 1 && !q.gone && (q.sz ?? 1) >= 1 && (q.vf ?? 1) < 0.6 && Math.hypot(q.x - f.x, q.y - f.y) < 4);
    if (tar && rng() < (f.young ? 0.06 : 0.015)) {                        // una trucha grande la estaba esperando abajo
      if (tar.s !== 'chase' && tar.s !== 'eat') { tar.s = 'chase'; tar.prey = f; tar.t = 200; }   // la persigue: se la come si la alcanza (world/pond-life.js)
      f.t = 90; return;
    }
    if (!f.leave && rng() < (hungry(f) ? 0.2 : 0.45) && toLily(grid, rng, f, tick, 2.5)) { addRing(grid, f.x, f.y); return; }   // sale trepándose a un nenúfar
    const ring = ringOf(grid, L).tiles;
    let at = -1;
    for (let k = 0; k < 12 && ring.length; k++) { const i = ring[Math.floor(rng() * ring.length)]; if (Math.hypot(i % grid.w - f.x, ((i / grid.w) | 0) - f.y) < 6) { at = i; break; } }
    if (at < 0) { let bd = 1e9; for (const i of ring) { const d = Math.hypot(i % grid.w - f.x, ((i / grid.w) | 0) - f.y); if (d < bd) { bd = d; at = i; } } }   // sale por la orilla más cercana
    if (at < 0 && !L.tiles.some(i => grid.lakeWet[i])) { f.s = 'sit'; f.t = 20; f.z = 0; frogLeaves(f, L, rng() * 6.283, tick, grid); return; }   // la laguna se secó: sale a buscar otra
    if (at < 0) { f.t = 200; return; }                                  // (la laguna no tiene orilla ahora: espera abajo)
    [f.x, f.y] = pointIn(grid, at, rng);
    const w = waterBeside(grid, f.x, f.y);
    if (!w) { f.t = 40; return; }
    f.face = w[0] >= f.x ? 1 : -1; f.s = 'sit'; f.t = 60 + Math.floor(rng() * 160); f.z = 0;
    addRing(grid, w[0], w[1]);
    return;
  }
  if (f.s === 'hop' || f.s === 'dive') {                                // salto en arco
    f.p += 1 / f.dur;
    const q = Math.min(1, f.p);
    f.x = f.fx + (f.tx - f.fx) * q; f.y = f.fy + (f.ty - f.fy) * q; f.z = Math.sin(q * Math.PI) * f.hz;
    if (q < 1) return;
    f.z = 0;
    const wetHere = (i => i >= 0 && !!grid.lakeWet?.[i] && grid.lakeId[i] >= 0)(tileI(grid, f.x, f.y));
    f.pad = f.toPad != null && padStands(grid, f.toPad, tick) ? f.toPad : null; f.toPad = null;
    if (f.pad != null) addRing(grid, f.x, f.y);                           // la hoja se hunde apenas y hace una onda
    else if (f.s === 'hop' && wetHere) f.s = 'dive';                      // no llegó a la orilla (o la hoja ya no estaba): al agua
    if (f.s === 'dive' && !wetHere) { f.s = 'sit'; f.t = 40 + Math.floor(rng() * 60); return; }   // cayó en la orilla (el agua bajó): se agacha entre el pasto
    if (f.s === 'dive') { f.s = 'under'; f.t = (f.vf ?? 1) < 0.5 ? 25 + Math.floor(rng() * 40) : 100 + Math.floor(rng() * 250); addRing(grid, f.x, f.y); burst(f.x, f.y, 'splash'); }   // con hambre no se queda abajo: sale enseguida a buscar bichos
    else { f.s = 'sit'; f.t = hungry(f) || f.srch || (f.dispU ?? 0) > tick ? 15 + Math.floor(rng() * 25) : 60 + Math.floor(rng() * 180); }
    return;
  }
  if (f.pad != null && !padStands(grid, f.pad, tick)) {                // se quedó sin hoja: se secó, o bajó el agua
    f.pad = null; f.sing = false;
    if (grid.lakeWet?.[tileI(grid, f.x, f.y)]) { f.s = 'under'; f.t = 60; addRing(grid, f.x, f.y); return; }
  }
  if (--f.t > 0) return;                                               // cantando (o al acecho) no se mueve
  f.sing = false;
  if (f.leave) {                                                        // recién salida del agua y la orilla está llena: se va por tierra a buscar otra laguna
    f.leave = null; const o = waterBeside(grid, f.x, f.y) ?? [f.x - f.face, f.y];
    frogLeaves(f, L, Math.atan2(f.y - o[1], f.x - o[0]) + (rng() - 0.5) * 2, tick, grid, false); f.dispFull = 1; tallyMove(grid, 'ranitaSinLugar');
    if (frogDisperse(grid, rng, f, tick, env)) return;
  }
  if ((f.dispU ?? 0) > tick && frogDisperse(grid, rng, f, tick, env)) return;   // ranita que se fue de su laguna: sigue su camino
  if (f.trip && frogTrip(grid, rng, f, L, tick, env)) return;          // de recorrida tierra adentro, buscando bichos
  // La que pasa hambre días seguidos en su laguna, o ve que se seca, se va (las jóvenes, antes; la grande aguanta más): no sabe dónde
  // hay otra; se aleja del agua para un lado y sigue derecho, cazando por el camino, hasta que da con una.
  if ((f.vf ?? 1) < 0.45) f.lean ??= tick; else if ((f.vf ?? 1) > 0.6) f.lean = undefined;
  if ((f.vf ?? 1) > 0.8) f.srch = false;
  if (rateLake(grid, 'frog', L) === 'bad' && !goingHome(f) && (f.dispU ?? 0) <= tick && outOfPlace(f, 'bad', B.frost, 60, mindOfC(f), 1) && startHome(grid, f, 'frog', f.x, f.y, tick)) {   // su laguna está en la nieve: no es para ella
    frogLeaves(f, L, f.mv.a, tick, grid); f.dispU = tick + 8 * TICKS_PER_DAY;
    if (frogDisperse(grid, rng, f, tick, env)) return;
  }
  const dry = drying(grid, L), patient = TICKS_PER_DAY * (f.young ? 1.2 : 2.6 + mindOfC(f).nervous - mindOfC(f).curious);
  const wb = (dry && rng() < 0.05) || f.lean != null && tick - f.lean > patient ? waterBeside(grid, f.x, f.y) : null;
  if (wb) {
    frogLeaves(f, L, Math.atan2(f.y - wb[1], f.x - wb[0]) + (rng() - 0.5) * 2, tick, grid, dry);
    if (frogDisperse(grid, rng, f, tick, env)) return;
  }
  if (crowdedOut(grid, rng, f, L, tick)) {                              // el charco quedó chico para tantas: esta se busca otro (frog-pool.js)
    const o = waterBeside(grid, f.x, f.y) ?? [f.x - f.face, f.y];
    frogLeaves(f, L, Math.atan2(f.y - o[1], f.x - o[0]) + (rng() - 0.5) * 2, tick, grid, dry); f.dispFull = 1;
    if (frogDisperse(grid, rng, f, tick, env)) return;
  }
  const song = frogSuitor(grid, f, tick, env);                          // la hembra va hacia el que mejor canta
  if (song) {
    const d = Math.hypot(song.x - f.x, song.y - f.y), s = Math.min(1.7, Math.max(0.4, d - 0.6)), a = Math.atan2(song.y - f.y, song.x - f.x);
    for (const da of [0, 0.6, -0.6, 1.2, -1.2]) { const x = f.x + Math.cos(a + da) * s, y = f.y + Math.sin(a + da) * s; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y))) { hopTo(f, x, y, 0.35, 'hop'); return; } }
  }
  // Qué hace ahora: el mismo cerebro que todos (ai/critter-brain.js). Con hambre caza (y no canta), el macho canta en
  // época de celo, la miedosa se tira al agua donde la asustaron, la inquieta recorre la orilla.
  let prey = 0;
  if ((f.vf ?? 1) < 0.8) for (const b of grid.bugs ?? []) { if (b.gone || !frogFood(f, b)) continue; const d = Math.hypot(b.x - f.x, b.y - f.y); if (d < FROG_SEE) prey = Math.max(prey, 1 - d / FROG_SEE); }   // lo que ve
  const out = (f.vf ?? 1) < 0.7 ? 1 : (env.night || env.wet) && !f.young ? 1 : env.hour >= 17 || env.hour < 9 ? 0.6 : 0.3;   // con hambre sale a buscar a cualquier hora; si no, de noche y con lluvia
  const want = decide(f, tick, rng, {
    can: ['Hunt', 'Forage', ...(env.frogSing && f.voice ? ['Call'] : []), 'Hide', 'Rest', 'Sleep', 'Explore'],
    prey, night: !env.night && !env.wet && env.hour >= 7 && env.hour < 17, share: { Forage: prey > 0.3 ? 0.4 : out * 1.2 },
    extra: env.frogSing && f.voice ? { Call: 0.45 + mindOfC(f).bold * 0.3 + chorusPull(grid, f) } : {},
  });
  // Los nenúfares: al sol de la mañana y la tarde se sube a descansar, los machos cantan desde ahí, y desde ahí caza lo que vuela sobre el agua.
  const calm = !env.wet && env.hour >= 7 && env.hour < 19 ? 0.6 : 0.3;
  if (f.pad == null ? (want === 'Rest' || want === 'Explore' || (want === 'Call' && !f.young)) && rng() < calm : want === 'Explore' && rng() < 0.5) if (toLily(grid, rng, f, tick, 2.2)) return;
  if (want === 'Call') { f.sing = true; f.t = 100 + Math.floor(rng() * 200); return; }
  if (want === 'Forage' && frogTripStart(grid, rng, f, L, tick)) return;
  if (want === 'Hunt' && frogHunt(grid, rng, f, L, tick)) return;
  if (!waterBeside(grid, f.x, f.y) && frogBack(grid, f, L)) return;   // lejos del agua: vuelve saltando a la orilla
  if (want === 'Explore') {                                            // salta por la orilla
    const ring = ringOf(grid, L), fx = Math.floor(f.x), fy = Math.floor(f.y), c = [];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = (fy + dy) * grid.w + fx + dx; if ((dx || dy) && ring.set.has(i)) c.push(i); }
    if (c.length) { const [x, y] = pointIn(grid, c[Math.floor(rng() * c.length)], rng); hopTo(f, x, y, 0.3, 'hop'); return; }
  }
  if (want === 'Sleep') { f.t = 40; return; }                          // de día duerme agachada en la orilla (o en su hoja), con los ojos cerrados
  if (want === 'Hide' && waterBeside(grid, f.x, f.y)) { dive(grid, rng, f); return; }
  f.t = 50 + Math.floor(rng() * 150);                                  // quieta en la orilla, al acecho
}
// El escarabajo enterrado no se ve, y el que se hace el muerto no se mueve: la rana caza lo que se mueve.
const quietBeetle = b => buriedBeetle(b) || (b.k === 'beetle' && b.s === 'play');
// Cuánto llena cada bicho a una rana: una mosca es poquito (hacen falta 6 a 30 para una comida); un saltamontes, más.
const FROG_BITE = { worm: 0.12, isoca: 0.1, torito: 0.1, dragonfly: 0.14, nymph: 0.08, maggot: 0.04, beetle: 0.06, spider: 0.05, fly: 0.045, mosquito: 0.03, ant: 0.015, termite: 0.03, butterfly: 0.06, caterpillar: 0.08, hopper: 0.1, cricket: 0.1 };
// Hasta dónde ve una rana un bicho que se mueve (casillas): más lejos no sabe que está.
const FROG_SEE = 6;
// Qué bichos persigue: los que andan bajo (no los que vuelan alto) y, con hambre, hasta hormigas (las ranitas comen muchas).
const webbed = b => b.net != null || (b.k === 'spider' && !spiderOut(b));   // pegado en una tela, o la araña en la suya: la lengua no llega
const frogFood = (f, b) => b.k !== 'bee' && !webbed(b) && !(gnat(b) && b.s === 'rest') && !(b.k === 'wriggler' || (b.k === 'maggot' || b.k === 'nymph') && (b.wet || b.s === 'pupa')) && !quietBeetle(b) && b.s !== 'hunt' && (b.z ?? 0) <= 1 && ((b.k !== 'ant' && b.k !== 'beetle') || (f.vf ?? 1) < 0.5);
// Al acecho en el pasto: ¿hay un bicho cerca para ir a atraparlo? (se acerca de un salto; la lengua lo hace en reactions)
function huntAround(grid, f, r) {
  let best = null, bd = r;
  for (const b of grid.bugs ?? []) { if (b.gone || b.k === 'bee' || webbed(b) || (gnat(b) && b.s === 'rest') || (b.z ?? 0) > 1.2 || quietBeetle(b) || (b.k === 'wriggler' || (b.k === 'maggot' || b.k === 'nymph') && (b.wet || b.s === 'pupa'))) continue; const d = Math.hypot(b.x - f.x, b.y - f.y); if (d < bd) { bd = d; best = b; } }
  if (!best) return false;
  if (bd > 0.9) { const a = Math.atan2(best.y - f.y, best.x - f.x), s = Math.min(1.6, bd - 0.5), x = f.x + Math.cos(a) * s, y = f.y + Math.sin(a) * s; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y))) hopTo(f, x, y, 0.3, 'hop'); }
  return true;
}
// Con hambre se aleja de la orilla (hasta unas 7 casillas) saltando hacia el bicho más cercano.
function frogHunt(grid, rng, f, L, tick) {
  let best = null, bd = FROG_SEE, over = null, od = 3.2;                 // over: uno que anda sobre el agua, para cazarlo desde un nenúfar
  for (const b of grid.bugs ?? []) {
    if (b.gone || !frogFood(f, b)) continue;
    const d = Math.hypot(b.x - f.x, b.y - f.y);
    if (d < od && d > 1 && grid.lakeWet?.[tileI(grid, b.x, b.y)]) { od = d; over = b; }
    if (d < bd && grid.terrainPassable(Math.floor(b.x), Math.floor(b.y))) { bd = d; best = b; }
  }
  if (over && od < bd) { const p = padsNear(grid, f.x, f.y, 2.2, tick).find(o => Math.hypot(o.x - over.x, o.y - over.y) < 1); if (p) { hopTo(f, p.x, p.y, 0.35, 'hop', p.id); return true; } }
  if (!best) {                                                          // no ve ninguno: con hambre recorre la orilla buscando; si no, se queda un rato atenta
    if ((f.vf ?? 1) < 0.6 && waterBeside(grid, f.x, f.y) && frogSearch(grid, rng, f, L, tick)) return true;
    f.t = 40 + Math.floor(rng() * 60);
    return !waterBeside(grid, f.x, f.y) ? frogBack(grid, f, L) || true : true;
  }
  const step = Math.min(2.2, Math.max(0.5, bd - 0.6)), a = Math.atan2(best.y - f.y, best.x - f.x);
  const x = f.x + Math.cos(a) * step, y = f.y + Math.sin(a) * step;
  if (!grid.inside(Math.floor(x), Math.floor(y)) || !grid.terrainPassable(Math.floor(x), Math.floor(y))) return f.pad != null && frogBack(grid, f, L);   // del nenúfar, primero a la orilla
  f.srch = false; f.inland = true; hopTo(f, x, y, 0.35, 'hop');
  return true;
}
// Con hambre y sin ver bichos: recorre la orilla siempre para el mismo lado (así mira lugares nuevos y no los mismos),
// de a saltos cortos. Si la orilla se corta, da la vuelta.
function frogSearch(grid, rng, f, L, tick) {
  const ring = ringOf(grid, L); if (!ring.tiles.length) return false;
  const a = f.sa ?? rng() * 6.283, fx = Math.floor(f.x), fy = Math.floor(f.y);
  let best = -1, bs = -1e9;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
    const d = Math.hypot(dx, dy), i = (fy + dy) * grid.w + fx + dx;
    if (d < 1.4 || d > 3.2 || !ring.set.has(i)) continue;
    const sc = (Math.cos(a) * dx + Math.sin(a) * dy) / d + rng() * 0.3;
    if (sc > bs) { bs = sc; best = i; }
  }
  if (best < 0) return false;
  const [x, y] = pointIn(grid, best, rng);
  f.sa = bs < -0.3 ? a + Math.PI : Math.atan2(y - f.y, x - f.x);         // sigue para donde iba (o da la vuelta si la orilla se cortó)
  f.srch = true; hopTo(f, x, y, 0.3, 'hop');
  return true;
}
// Ranita que se fue de su laguna: avanza siempre para el mismo lado (con algún desvío) de noche, con lluvia o con el
// fresco de la mañana y la tarde, y caza lo que ve por el camino. Con el sol fuerte se queda quieta en el pasto. Si da
// con otra laguna de agua dulce, se queda a vivir ahí; si en unos días no encuentra ninguna, vuelve a la suya.
function frogLeaves(f, L, a, tick, grid, dry = true) {
  f.dispA = a; f.dispU = tick + TICKS_PER_DAY * 2; f.dispFrom = L.id; f.dispTry = 0; f.srch = false; f.trip = null; f.dispDry = dry ? 1 : 0; f.dispFull = 0;
  tallyMove(grid, 'ranaSeVa');
}
function frogDisperse(grid, rng, f, tick, env) {
  const w = waterBeside(grid, f.x, f.y), away = goingHome(f);
  if (away && tick - f.mv.at > 8 * TICKS_PER_DAY) f.mv = null;
  if (w) {
    const li = grid.lakeId?.[tileI(grid, w[0], w[1])], L2 = li >= 0 ? grid.lakes[li] : null;
    if (L2 && !L2.sea && L2.id !== f.dispFrom && hasRoom(grid, f, L2, tick) && rateLake(grid, 'frog', L2) !== 'bad') {
      if (away) endHome(grid, f, 'frog');
      f.L = L2.id; f.dispU = 0; f.lean = tick; f.inland = false; f.found = tick; return false; }   // ¡llegó a otra laguna!
  }
  if (huntAround(grid, f, 2.5)) { f.t = 20 + Math.floor(rng() * 30); return true; }   // vio un bicho: lo caza
  if (!away && !(env.night || env.wet || env.hour < 9 || env.hour >= 17) && (f.vf ?? 1) > 0.3) { f.t = 80 + Math.floor(rng() * 120); return true; }
  if (tick > f.dispU) {                                                 // anduvo un buen rato sin encontrar nada: prueba para otro lado, o se vuelve
    const own = grid.lakes[f.L];
    if ((f.dispTry ?? 0) >= 2 && (!f.dispFull || (f.vf ?? 1) < 0.35 || !own || hasRoom(grid, f, own, tick))) { f.dispU = 0; return false; }   // (si la suya sigue llena, no vuelve: sigue buscando)
    f.dispTry = (f.dispTry ?? 0) + 1; f.dispU = tick + TICKS_PER_DAY; f.dispA += (rng() < 0.5 ? -1 : 1) * (1 + rng());
  }
  const t = away ? trail(grid, 'frog', f.x, f.y, 3) : null;               // va para una laguna sin nieve: por el camino que lleva
  if (t?.length) f.dispA = Math.atan2(t[t.length - 1][1] + 0.5 - f.y, t[t.length - 1][0] + 0.5 - f.x);
  else if (!away) { const a = scentOfWater(grid, f, tick); if (a != null && rng() < 0.7) f.dispA = a; }   // huele agua u oye cantar: va para allá (a veces rodea)
  for (let k = 0; k < 6; k++) {
    const a = f.dispA + (rng() - 0.5) * (away ? k * 0.9 : 0.6 + k * 0.6), st = 1.4 + rng() * 0.8, x = f.x + Math.cos(a) * st, y = f.y + Math.sin(a) * st;
    if (!grid.inside(Math.floor(x), Math.floor(y)) || !grid.terrainPassable(Math.floor(x), Math.floor(y))) continue;
    f.dispA = f.dispA * 0.7 + a * 0.3; f.inland = true; hopTo(f, x, y, 0.3, 'hop');
    return true;
  }
  f.dispA += Math.PI * (0.5 + rng()); f.t = 20;                         // no puede seguir por ahí: gira
  return true;
}
// Vuelve a la orilla más cercana de su laguna.
// Recorrida tierra adentro: con hambre, de noche o con lluvia, sale del agua hacia donde hay bichos (o donde recuerda
// que comió bien), se queda al acecho un rato en cada lugar y vuelve a la orilla cuando se llena, amanece o se cansa.
function frogTripStart(grid, rng, f, L, tick) {
  let tx = null, ty = null, bd = FROG_SEE;                              // lo que ve
  for (const b of grid.bugs ?? []) {
    if (b.gone || !frogFood(f, b)) continue;
    const d = Math.hypot(b.x - f.x, b.y - f.y);
    if (d < bd && grid.terrainPassable(Math.floor(b.x), Math.floor(b.y))) { bd = d; tx = b.x; ty = b.y; }
  }
  const m = tx == null ? foodMemory(f, tick, (f.vf ?? 1) < 0.5 ? 20 : 14) : null;   // si no, donde recuerda que comió bien
  if (m) { tx = m.x + 0.5; ty = m.y + 0.5; }
  if (tx == null) for (let k = 0; k < 12; k++) {                         // si no: pasto húmedo cerca del agua
    const a = rng() * 6.283, r = 3 + rng() * 6, x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r, i = Math.floor(y) * grid.w + Math.floor(x);
    if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y)) && !(grid.lakeId?.[i] >= 0) && (grid.grass?.[i] ?? 0) > 0.3) { tx = x; ty = y; break; }
  }
  if (tx == null) return false;
  f.trip = { x: tx, y: ty, until: tick + 1500 + Math.floor(rng() * 1500) }; f.srch = false;
  return frogTrip(grid, rng, f, L, tick, null);
}
function frogTrip(grid, rng, f, L, tick, env) {
  const T = f.trip;
  if ((f.vf ?? 1) > 0.9 || tick > T.until || (env && !env.night && !env.wet && env.hour >= 11 && env.hour < 16 && (f.vf ?? 1) > 0.55)) {   // llena, cansada, o en la siesta del sol fuerte si no tiene mucha hambre: a casa
    f.trip = null; return frogBack(grid, f, L);
  }
  if (f.pad != null) return frogBack(grid, f, L);                        // está en un nenúfar: primero a la orilla
  const d = Math.hypot(T.x - f.x, T.y - f.y);
  if (d < 0.8) {                                                        // llegó: al acecho un rato y después otro lugar cerca
    f.t = 40 + Math.floor(rng() * 80);
    const i = Math.floor(f.y) * grid.w + Math.floor(f.x);
    if (huntAround(grid, f, 2.5)) { remember(f, 'food', f.x, f.y, tick, 0.3); T.x = f.x; T.y = f.y; return true; }   // vio un bicho: se queda al acecho acá
    const a = rng() * 6.283; T.x = f.x + Math.cos(a) * (1 + rng() * 2.5); T.y = f.y + Math.sin(a) * (1 + rng() * 2.5);
    if (!grid.inside(Math.floor(T.x), Math.floor(T.y)) || !grid.terrainPassable(Math.floor(T.x), Math.floor(T.y))) { T.x = f.x; T.y = f.y; }
    return true;
  }
  const step = Math.min(1.8, d), a = Math.atan2(T.y - f.y, T.x - f.x), x = f.x + Math.cos(a) * step, y = f.y + Math.sin(a) * step;
  if (!grid.inside(Math.floor(x), Math.floor(y)) || !grid.terrainPassable(Math.floor(x), Math.floor(y))) { f.trip = null; return false; }
  f.inland = true; hopTo(f, x, y, 0.3, 'hop');
  return true;
}
function frogBack(grid, f, L) {
  const ring = ringOf(grid, L).tiles;
  let bi = -1, bd = 1e9;
  for (const i of ring) { const d = Math.hypot(i % grid.w + 0.5 - f.x, ((i / grid.w) | 0) + 0.5 - f.y); if (d < bd) { bd = d; bi = i; } }
  if (bi < 0) return false;
  const tx = bi % grid.w + 0.5, ty = ((bi / grid.w) | 0) + 0.5, step = Math.min(2.2, bd), a = Math.atan2(ty - f.y, tx - f.x);
  if (bd < 0.4) { f.inland = false; return false; }
  hopTo(f, f.x + Math.cos(a) * step, f.y + Math.sin(a) * step, 0.35, 'hop');
  return true;
}
// Salta a un nenúfar libre que tenga cerca. true si encontró uno.
function toLily(grid, rng, f, tick, reach) {
  const l = padsNear(grid, f.x, f.y, reach, tick); if (!l.length) return false;
  const o = l[Math.floor(rng() ** 1.5 * Math.min(6, l.length))];
  hopTo(f, o.x, o.y, 0.3, 'hop', o.id);
  return true;
}
function hopTo(f, x, y, hz, s, pad = null) {                              // pad: el nenúfar donde va a caer
  f.pad = null; f.toPad = pad;
  const d = Math.hypot(x - f.x, y - f.y);
  f.s = s; f.p = 0; f.fx = f.x; f.fy = f.y; f.tx = x; f.ty = y; f.dur = Math.max(5, Math.round(4 + d * 4)); f.hz = hz + d * 0.1;
  if (Math.abs(x - f.x) > 0.05) f.face = x > f.x ? 1 : -1;
}
function dive(grid, rng, f) {
  const w = f.pad != null ? [f.x, f.y + 0.25] : waterBeside(grid, f.x, f.y);   // del nenúfar se tira ahí nomás
  if (!w) { const L = grid.lakes[f.L]; if (!(L && frogBack(grid, f, L))) { f.s = 'sit'; f.t = 20; } return; }   // lejos del agua: primero vuelve a la orilla
  const at = f.pad != null ? w : divePoint(grid, rng, f);
  if (!at) { f.s = 'sit'; f.t = 20 + Math.floor(rng() * 30); return; }   // abajo no entra otra: se queda agachada en el barro
  hopTo(f, at[0], at[1], 0.35, 'dive');
}
// Croar: de noche y con lluvia. Un "croac" por lago cada tanto (las ranas que cantan inflan el buche en el dibujo).
function croaks(grid, rng, list, tick, env) {
  if (!env.frogSing) return;
  chorus(grid, rng, list, tick, (f, text) => say(grid, `f${f.L}`, tick, 150 + Math.floor(rng() * 200), f.x, f.y - 0.7, text, '#c8e8a0'));   // por turnos, cada uno con su canto
}

// ---- búhos ----
const owlTree = (grid, i) => { const k = grid.tree[i] && !grid.fire?.[i] ? treeAt(grid, i)?.[0] : null; return !!k && k !== 'palm' && k !== 'date' && k !== 'saguaro' && k !== 'fern' && k !== 'bush'; };
export function perchOf(grid, i, alt = false) {                    // alt: el lugar de la pareja, del otro lado del tronco
  const x = i % grid.w, y = (i / grid.w) | 0, side = (hash(x, y, 5) < 0.5 ? -0.3 : 0.28) * (alt ? -1 : 1), [z, near] = perchFit(grid, i);
  return [x + 0.5 + treeJitter(x, y) + side * near, y + 0.95, z];
}
// Un árbol de bosque (con otros alrededor) cerca de (x, y), lejos de las casas.
export function owlHome(grid, rng, x, y, r, taken) {
  for (let k = 0; k < 40; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r);
    if (!grid.inside(tx, ty) || ty < 3) continue;
    const i = ty * grid.w + tx;
    if (!owlTree(grid, i) || taken?.has(i) || (k < 34 && WORTH[rate('owl', grid.map.bio[i])] < (k < 24 ? 3 : 2))) continue;   // en su bioma, si hay (habitat.js)
    let trees = 0, built = false;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (!grid.inside(tx + dx, ty + dy)) continue;
      const j = (ty + dy) * grid.w + tx + dx;
      if (grid.tree[j]) trees++;
      if (grid.built[j] || grid.blocked?.[j]) built = true;
    }
    if (trees >= 5 && !built) return i;
  }
  return -1;
}
// El árbol sano más cercano (en anillos cada vez más grandes), o -1 si no queda ninguno.
function nearTree(grid, x, y) {
  const cx = Math.floor(x), cy = Math.floor(y), R = Math.max(grid.w, grid.h);
  for (let r = 1; r < R; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx += (Math.abs(dy) === r ? 1 : 2 * r)) {
    const tx = cx + dx, ty = cy + dy;
    if (ty >= 3 && grid.inside(tx, ty) && owlTree(grid, ty * grid.w + tx)) return ty * grid.w + tx;
  }
  return -1;
}
function owlStep(grid, rng, o, tick, env) {
  if (o.young && o.nest) { if (owlTree(grid, o.home)) { [o.x, o.y, o.z] = perchOf(grid, o.home); o.x = (o.x + perchOf(grid, o.home, true)[0]) / 2; o.s = 'roost'; } else o.gone = true; return; }   // el pichón no sale del nido (uno viejo de ramas: los búhos no arman)
  if (!owlTree(grid, o.home)) {                                        // talaron o quemaron su árbol: busca otro
    let h = owlHome(grid, rng, o.home % grid.w, (o.home / grid.w) | 0, 12);
    if (h < 0) h = owlHome(grid, rng, grid.w / 2, grid.h / 2, Math.max(grid.w, grid.h) / 2);   // se muda lejos
    if (h < 0) h = nearTree(grid, o.x, o.y);                            // o a cualquier árbol que quede en pie
    if (h < 0) { o.gone = true; return; }                                // ya no quedan árboles en la isla
    o.home = h;
    if (o.s === 'roost') [o.x, o.y, o.z] = perchOf(grid, h, o.sex === 'F');
  }
  if (broodStep(o, perchOf(grid, o.home), perchOf(grid, o.home, true), fly3, 'roost')) return;   // echada sobre los huevos
  if (tick % 100 === 67) nestAway(grid, rng, o, tick);
  const night = env.owlNight && (env.hour < 12 || env.hour >= 19.3 + o.lag);
  if (o.s === 'roost') {                                               // de día, escondido en el árbol
    if (night) { [o.x, o.y, o.z] = perchOf(grid, o.home, o.sex === 'F'); o.s = 'perch'; o.fed = 0; o.t = 80 + Math.floor(rng() * 200); if (myKill(env.w, o, tick) && (o.vf ?? 1) < 0.9) o.s = 'cache'; }   // primero, lo que guardó
    return;
  }
  if (bringStep(grid, o, perchOf(grid, o.home), fly3, fed, 0.13)) return;   // le lleva la presa a los pichones
  { const got = haulStep(grid, env.w, o, tick, fly3, 0.12); if (got === 'run') return; if (got) o.s = got === 'there' ? 'eat' : 'hunted'; }   // (bird-haul.js)
  if (!night && o.s !== 'home') { o.s = 'home'; [o.tx, o.ty, o.tz] = perchOf(grid, o.home, o.sex === 'F'); o.prey = null; o.preyE = null; o.wing = undefined; }
  if (mobbed(grid, o, tick) && o.s !== 'home' && o.s !== 'eat') { toPerch(grid, rng, o, env.small); return; }
  switch (o.s) {
    case 'home': if (flyOver(o, o.tx, o.ty, o.tz, 0.12, fly3)) o.s = 'roost'; return;
    case 'quarter': {                                                  // vuela bajo y despacio sobre el campo, escuchando
      if (tick % 5 === 0) {
        const vf = o.vf ?? 1;
        let best = null, bd = 9;                                       // desde abajo oye cerca (no a 18 casillas, como desde la rama)
        for (const s of env.small ?? []) {
          if (Math.abs(s.x - o.x) >= bd || Math.abs(s.y - o.y) >= bd) continue;
          const d = Math.hypot(s.x - o.x, s.y - o.y);
          if (d >= bd || (s.id !== 'mouse' && d > 6) || !inTerritory(grid, o, s.x, s.y)) continue;   // al conejo lo tiene que ver
          if (d > 3 && frozen(env.w, s.e, tick)) continue;                 // el que se quedó duro no hace ruido
          if (rng() > 0.2 + huntSkill(o, s.id, s.id === 'mouse' ? 0.5 : 0.3) * (vf < 0.4 ? 1.7 : 1.1)) continue;
          bd = d; best = s;
        }
        if (best) { o.s = 'swoop'; o.tx = best.x; o.ty = best.y; o.preyE = best.e; o.prey = null; o.loomed = false; o.wing = true; return; }
        if (tick % 15 === 0) owlSensed(env, rng, o, tick, 'pass', 5);   // los de abajo lo pueden ver pasar
      }
      if (!fly3(o, o.tx, o.ty, 1.2, 0.08)) return;
      if (--o.legs > 0 && quarterTo(grid, rng, o, env.small, 10)) return;   // sigue por otro pedazo del campo
      o.legs = 0; toPerch(grid, rng, o, env.small); return;              // no oyó nada: vuelve a escuchar desde una rama
    }
    case 'fly': if (flyOver(o, o.tx, o.ty, o.tz, 0.12, fly3)) { o.s = 'perch'; o.t = owlKeen(grid, o) ? 20 + Math.floor(rng() * 40) : 150 + Math.floor(rng() * 350); owlSensed(env, rng, o, tick, 'land', 6); } return;   // lo pueden ver posarse
    // (con hambre, o con pichones que alimentar, escucha unos minutos desde cada rama y cambia de rama seguido, como la lechuza de verdad)
    case 'eat':
      if (!o.dk && deepAt(grid, o.x, o.y)) {                               // cazó (o falló) sobre el agua: no se posa ahí
        if (o.meal != null && toFetch(grid, env.w, 'owl', o.meal)) { grabStart(o, o.meal); return; }
        if (o.meal == null && o.t > 8 && carryAshore(grid, o)) return;
        o.meal = null; if (!toNest(grid, o, 'hunted')) toPerch(grid, rng, o); return;
      }
      if (o.meal != null) { const f = meatAt(env.w, o.meal); if (f) mouthTo(o, f, 0.02); }   // parado sobre la presa
      if (--o.t > 0) return;
      if (o.meal != null) {                                              // se lo comió (al ratón, entero); de un conejo come hasta llenarse y guarda el resto
        const c = env.w?.get(o.meal, 'Carcass');
        if (c) { biteC(o, c, Math.min(c.meat, 1.2)); if ((o.vf ?? 1) < 0.98 && c.meat > 0.3) { o.t = 20; return; } if (c.meat > 1.5) claim(env.w, o.meal, o, o.e, 'owl', tick); }
        o.meal = null;
      }
      if (toNest(grid, o, 'hunted')) return;                             // lo de los pichones va volando al nido
      toPerch(grid, rng, o); return;
    case 'hunted': toPerch(grid, rng, o); return;
    case 'cache': {                                                      // vuelve a lo que guardó de la noche anterior
      const k = myKill(env.w, o, tick);
      if (!k) { toPerch(grid, rng, o); return; }
      if (!fly3(o, k.x, k.y, 0.05, 0.12)) return;
      o.meal = k.e; o.s = 'eat'; o.t = 40; o.ate = k.car.id; return;
    }
    case 'swoop': {
      const w = env.w, E = o.preyE;
      if (E != null && w?.has(E, 'Position') && w.has(E, 'Health')) {
        const q = w.get(E, 'Position'); o.tx = q.x; o.ty = q.y;
        if (!o.loomed && Math.hypot(q.x - o.x, q.y - o.y, o.z) < 5) { o.loomed = true; sensedRaptor(w, E, o.x, o.y, tick, 'owl', 'loom', rng()); }   // la sombra que se le agranda encima: ¿la ve?
      }
      else if (o.prey && !o.prey.gone) { o.tx = o.prey.x; o.ty = o.prey.y; }
      if (!fly3(o, o.tx, o.ty, o.prey?.k === 'bat' || o.prey?.k === 'swallow' ? o.prey.z : 0.05, o.prey?.k === 'bat' ? 0.17 : 0.15)) return;
      if (E != null && w?.has(E, 'Health')) {                          // un ratón o un conejo de verdad
        const id = w.get(E, 'Species').id, young = (w.get(E, 'Age')?.ticks ?? 1e9) < (SPECIES[id].adultDays ?? 5) * TICKS_PER_DAY;
        const b = w.get(E, 'Brain'), seen = b?.alarm?.saw === 'loom' && tick - b.alarm.at < 80, still = seen && b.job?.type === 'Alert';
        // Lo vio venir: si llegó a meterse en una cueva, el búho no tiene qué agarrar; si se quedó duro, el búho (que caza
        // de oído) lo pierde casi siempre; si corre por el campo, algo le cuesta más.
        // Desde el aire, recorriendo el campo, le sale menos que desde una rama (las lechuzas de verdad: 21% contra 29%).
        // Entre las ramas de una mata le cuesta más: las garras se le traban (las lechuzas de verdad evitan cazar en lo tupido).
        const qp = w.get(E, 'Position'), odds = b?.inDen ? 0 : ((id === 'mouse' ? 0.5 : young ? 0.4 : 0.22) + (b?.asleep ? 0.2 : 0)) * (still ? 0.35 : seen ? 0.75 : 1) * (o.wing ? 0.73 : 1) * brushMul(grid, qp.x, qp.y);
        if (rng() < odds) { const h = w.get(E, 'Health'); h.hp = 0; h.cause = 'búho'; o.meal = E; o.fed = (o.fed ?? 0) + 1; o.caught = (o.caught ?? 0) + 1; o.ground = [Math.round(o.x), Math.round(o.y)]; farCatch(grid, o); const kid = hungriestChick(grid, o); if (kid && (o.vf ?? 1) > 0.35) o.kidMeal = 0.75; else fed(o, 0.5); o.s = 'eat'; o.t = 50 + Math.floor(rng() * 40); o.ate = id; learnHunt(o, id, true); owlOver(grid, o, id, !!o.wing, true, tick, rng); }
        else { o.s = 'eat'; o.t = 8; learnHunt(o, id, false); owlOver(grid, o, id, !!o.wing, false, tick, rng); if (b && !b.inDen) { remember(b, 'danger', Math.floor(o.x), Math.floor(o.y), tick, 0.8, 'owl'); sensedRaptor(w, E, o.x, o.y, tick, 'owl', 'loom', 0); } }   // se salvó: no se olvida (y sale disparado)
      } else if (o.prey ? !o.prey.gone && (o.prey.k === 'bat' ? rng() < 0.45 : o.prey.k === 'frog' ? o.prey.s === 'sit' && rng() < (o.prey.pad != null ? 0.15 : waterBeside(grid, o.prey.x, o.prey.y) ? 0.3 : 0.55) : o.prey.k === 'scorpion' ? !tucked(o.prey) && rng() < 0.5 : o.prey.k === 'hedgehog' ? rng() < (balled(o.prey) ? 0.12 : 0.4) : o.prey.k === 'mole' ? !inEarth(o.prey) && rng() < 0.45 : o.prey.k === 'swallow' ? rng() < (swNests(grid)[o.prey.nest]?.on === 'tree2' ? 0.25 : 0.1) : o.prey.k === 'worm' ? !wormIn(o.prey) && rng() < 0.7 : true) : false) { die(o.prey, 'búho'); o.ate = o.prey.k; learnHunt(o, o.prey.k, true); const bug = o.prey?.k === 'cricket' || o.prey?.k === 'hopper' || o.prey?.k === 'worm'; o.fed = (o.fed ?? 0) + (bug ? 0.3 : 1); o.caught = (o.caught ?? 0) + (bug ? 0.1 : 0.5); { const kid = hungriestChick(grid, o); if (kid && (o.vf ?? 1) > 0.35) o.kidMeal = bug ? 0.22 : 0.45; else fed(o, bug ? 0.15 : 0.3); } o.s = 'eat'; o.t = 30 + Math.floor(rng() * 40); }
      else { o.s = 'eat'; o.t = 8; if (o.prey) { learnHunt(o, o.prey.k, false); if (!o.prey.gone) attacked(o.prey, o.x, o.y, tick, 'owl'); } }   // se le escapó (y aprende)
      o.prey = null; o.preyE = null; o.loomed = undefined; o.wing = undefined;
      return;
    }
  }
  // posado: ulula de vez en cuando (y otro le contesta) y, al rato, sale a cazar
  if (tick >= o.hootAt && rng() < 0.004) {
    o.hootAt = tick + 400 + Math.floor(rng() * 600);
    floatText(o.x, o.y - o.z - 0.6, '¡Uh-uuh!', '#cdd6ff');
    owlSensed(env, rng, o, tick, 'hoot', 10);                          // los ratones y conejos de alrededor lo oyen
    const other = onesOf(grid, 'owl').find(c => c.k === 'owl' && c !== o && c.s === 'perch' && Math.hypot(c.x - o.x, c.y - o.y) < 40);
    if (other && rng() < 0.6) { other.hootAt = tick + 400; floatText(other.x, other.y - other.z - 0.6, 'uh-uuh…', '#b8c2ee'); owlSensed(env, rng, other, tick, 'hoot', 10); }
  }
  if (--o.t > 0) return;
  {                                                                    // posado, decide con su propia cabeza: cazar, seguir quieto o cambiar de rama
    const chicks = begging(grid, o); o.kidsHungry = chicks;
    const want = decide(o, tick, rng, { can: ['Hunt', 'Rest', 'Explore'], prey: 1, huntBelow: 0.97, extra: chicks ? { Hunt: 1.3 } : {} });   // si los pichones piden comida, caza aunque esté lleno
    if (want === 'Rest') { o.t = 80 + Math.floor(rng() * 120); return; }
    if (want === 'Explore') { toPerch(grid, rng, o, env.small); return; }
  }
  // Qué caza: lo que oye o ve desde la rama. No sabe cuántos ratones hay en la isla: sabe lo que oye y lo que le viene
  // pasando. Con hambre (o con pichones que alimentar) se larga por un ratón o un conejo; lleno, apenas algún bicho al
  // pasar. Si últimamente se le escapan (los ratones de su zona andan atentos y se esconden), prueba con otra cosa.
  const vf = o.vf ?? 1, keen = vf < 0.8 || begging(grid, o);
  let preyE = null, bE = 18;
  // Las lombrices que asoman de noche: el cárabo de verdad las junta del suelo, más cuando está húmedo. Si no está muerto de hambre y tiene una a mano, no se complica con un ratón.
  const worm = keen ? smellWorm(grid, o.x, o.y, grid.weather === 'rain' ? 12 : 9, tick) : null, easy = worm && vf > 0.4 && rng() < 0.65;
  if (keen && !easy) for (const s of env.small ?? []) {
    const d = Math.hypot(s.x - o.x, s.y - o.y), lim = s.id === 'mouse' ? 18 : 10;   // al ratón lo oye de lejos; al conejo lo ve más cerca
    if (d >= Math.min(bE, lim) || !inTerritory(grid, o, s.x, s.y)) continue;
    if (d > 5 && frozen(env.w, s.e, tick)) continue;                   // quieto, no hace ruido: de lejos no lo oye
    if (rng() > 0.2 + huntSkill(o, s.id, s.id === 'mouse' ? 0.5 : 0.3) * (vf < 0.4 ? 1.7 : 1.1)) continue;   // ¿vale la pena? según cómo le viene yendo con esa presa (con mucha hambre, se arriesga)
    bE = d; preyE = s.e;
  }
  if (preyE != null) {
    const q = env.w.get(preyE, 'Position');
    if (bE > 8 && perchToward(grid, rng, o, q.x, q.y, bE)) return;      // lo oye lejos: se acerca a una rama más cerca del ruido (y desde ahí escucha mejor)
    o.s = 'swoop'; o.tx = q.x; o.ty = q.y; o.preyE = preyE; o.prey = null; o.loomed = false; return;
  }
  let prey = easy ? worm : null, bd = 7;
  if (!prey) for (const c of onesOf(grid, 'bat')) if (c.k === 'bat' && c.s === 'out' && !c.gone) { const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < 6 && d < bd && rng() < 0.5) { bd = d; prey = c; } }
  if (!prey) for (const c of onesOf(grid, 'swallow')) if (c.k === 'swallow' && c.s === 'roost' && !c.young && !c.gone) {   // una golondrina dormida en su nido
    const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < 8 && d < bd && rng() < 0.3 * huntSkill(o, 'swallow', 0.4)) { bd = d; prey = c; }   // (bajo el alero o el saliente casi no la alcanza, y si le va mal deja de probar)
  }
  let tx, ty;
  if (!prey) for (const c of onesOf(grid, 'frog')) if (c.k === 'frog' && c.s === 'sit' && !c.gone && !c.young) {   // una rana afuera del agua, de noche
    const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < 12 && d < bd + 3 && rng() < ((o.vf ?? 1) < 0.6 ? 0.5 : 0.25)) { bd = d; prey = c; }
  }
  if (!prey && keen) for (const c of grid.critters) if (!c.gone && (c.k === 'scorpion' ? !tucked(c) : c.k === 'hedgehog' ? !balled(c) : c.k === 'mole' && !inEarth(c) && !c.stroke)) {   // un escorpión que salió de noche, o un topo que anda por arriba: los oye caminar
    const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < 9 && d < bd && rng() < 0.35) { bd = d; prey = c; }
  }
  if (!prey && worm && rng() < 0.7) prey = worm;
  if (!prey) for (const b of grid.bugs ?? []) if ((b.k === 'cricket' || b.k === 'hopper') && !b.gone && b.net == null && (b.z ?? 0) < 0.5) {   // si no, un grillo o un saltamontes de verdad
    const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < 10 && d < bd + 3) { bd = d; prey = b; }
  }
  if (prey) { tx = prey.x; ty = prey.y; }
  if (tx == null) {                                                    // nada a la vista: con hambre, se va a cazar a otro lado
    if ((o.vf ?? 1) < 0.6) {
      if (o.ground && inTerritory(grid, o, o.ground[0], o.ground[1]) && Math.hypot(o.ground[0] - o.x, o.ground[1] - o.y) > 8 && flyNear(grid, rng, o, o.ground[0], o.ground[1])) return;   // a donde cazó la última vez
      if (rng() < 0.45 * wingy(o) && quarterTo(grid, rng, o, env.small, 18, 3 + Math.floor(rng() * 3))) return;   // o sale a recorrer el campo volando bajo
      let pick = -1, ps = -1;                                            // a otra parte de su territorio: a un árbol que da a campo abierto,
      const far = (o.lean ?? 0) >= 1 ? 80 : 40;                          // que es donde andan los ratones (con hambre de días, más lejos)
      for (let k = 0; k < 24; k++) {
        const x = o.x + (rng() - 0.5) * far, y = o.y + (rng() - 0.5) * far, i = tileI(grid, x, y);
        if (i < 0 || !owlTree(grid, i) || !inTerritory(grid, o, x, y)) continue;
        let open = 0;
        for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const j = tileI(grid, x + dx, y + dy); if (j >= 0 && !grid.tree[j] && (grid.grass[j] ?? 0) > 0.3) open++; }
        const sc = open + rng() * 4;
        if (sc > ps) { ps = sc; pick = i; }
      }
      if (pick >= 0) { [o.tx, o.ty, o.tz] = perchOf(grid, pick); o.s = 'fly'; return; }
    }
    if (keen && rng() < 0.25 * wingy(o) && quarterTo(grid, rng, o, env.small, 18, 2 + Math.floor(rng() * 2))) return;   // o recorre un rato el campo
    if (keen && rng() < 0.6) { toPerch(grid, rng, o, env.small); return; }   // con hambre no se queda esperando: prueba desde otra rama
    o.t = keen ? 30 + Math.floor(rng() * 40) : 200; return;
  }
  o.s = 'swoop'; o.tx = tx; o.ty = ty; o.prey = prey;
}
// Los ratones y conejos de alrededor perciben al búho con sus propios sentidos (ai/mind.js: sensedRaptor): 'land' (lo
// ven posarse), 'hoot' (lo oyen ulular). Cada uno se da cuenta o no, y hace lo que su cabeza decide.
function owlSensed(env, rng, o, tick, how, R) {
  if (!env.w) return;
  for (const s of env.small ?? []) if (Math.abs(s.x - o.x) < R && Math.abs(s.y - o.y) < R && Math.hypot(s.x - o.x, s.y - o.y) < R) sensedRaptor(env.w, s.e, o.x, o.y, tick, 'owl', how, rng());
}
// ¿Se quedó duro porque vio u oyó un ave? (no se mueve ni hace ruido)
const frozen = (w, e, tick) => { const b = w?.get(e, 'Brain'); return b?.job?.type === 'Alert' && !!b.alarm?.saw && tick - b.alarm.at < 80; };
// Ratones y conejos al alcance de los búhos (los que están afuera, no en una cueva ni en un corral).
function smallPrey(w, tick) {
  const out = [];
  if (!w) return out;
  for (const e of w.query('Species', 'Position', 'Health')) {
    const id = w.get(e, 'Species').id;
    if ((id !== 'mouse' && id !== 'rabbit') || w.has(e, 'Livestock') || w.get(e, 'Brain')?.inDen || (id === 'rabbit' && hidden(w, e, tick))) continue;     // al ratón escondido en el pasto el búho lo oye igual
    if (id === 'rabbit' && (w.get(e, 'Age')?.ticks ?? 0) > SPECIES.rabbit.adultDays * 0.6 * TICKS_PER_DAY) continue;   // el conejo grande pesa el triple que él: solo se lleva gazapos (en.wikipedia.org/wiki/Dietary_biology_of_the_tawny_owl)
    const p = w.get(e, 'Position'); out.push({ e, id, x: p.x, y: p.y });
  }
  return out;
}
// El territorio del búho: lo que queda cerca de su árbol (ahí caza; más allá están los de otros, o nada).
export const OWL_RANGE = 24;
// Con hambre de varios días (o.lean) se aventura más lejos de su árbol, buscando dónde hay ratones.
const homeOff = (grid, o, x, y) => Math.hypot(x - (o.home % grid.w + 0.5), y - (((o.home / grid.w) | 0) + 0.5));
function inTerritory(grid, o, x, y) {
  if (o.home == null) return true;
  return homeOff(grid, o, x, y) < OWL_RANGE * ((o.lean ?? 0) >= 2 ? 2.5 : (o.lean ?? 0) >= 1 ? 1.6 : 1);
}
// Cazó lejos de su árbol: se acuerda de ese lugar (si vuelve a cazar ahí, lo anota; ver la mudanza en critter-life.js).
function farCatch(grid, o) {
  if (o.home == null || homeOff(grid, o, o.x, o.y) < OWL_RANGE) return;
  const f = o.found, x = Math.round(o.x), y = Math.round(o.y);
  o.found = f && Math.hypot(f[0] - x, f[1] - y) < 12 ? [Math.round((f[0] + x) / 2), Math.round((f[1] + y) / 2), f[2] + 1] : [x, y, 1];
}
// ¿Los pichones piden comida? Con hambre chillan en el nido, y los padres cazan según cuánto piden (como la lechuza de
// verdad): si están llenos, no salen a cazar de más.
const begging = (grid, o) => !!hungriestChick(grid, o, 0.75);
// ¿Anda con ganas de cazar? Con hambre, o con pichones que piden comida.
const owlKeen = (grid, o) => (o.vf ?? 1) < 0.8 || begging(grid, o);
// Oyó un ratón lejos: vuela a una rama más cerca del ruido (a menos de 6 casillas de donde lo oyó y bastante más cerca que
// ahora). Las lechuzas de verdad se acercan así, de poste en poste, antes de lanzarse. true si encontró adónde.
function perchToward(grid, rng, o, x, y, d) {
  let best = -1, bd = Math.min(6, d - 4);
  for (let k = 0; k < 24; k++) {
    const tx = x + (rng() - 0.5) * 12, ty = y + (rng() - 0.5) * 12, i = tileI(grid, tx, ty);
    if (i < 0 || !owlTree(grid, i) || !inTerritory(grid, o, tx, ty)) continue;
    const r = Math.hypot((i % grid.w) + 0.5 - x, ((i / grid.w) | 0) + 0.5 - y);
    if (r < bd) { bd = r; best = i; }
  }
  if (best < 0) return false;
  [o.tx, o.ty, o.tz] = perchOf(grid, best); o.s = 'fly'; return true;
}
// Vuela a un árbol cerca de (x, y) (primero bien cerca; si ahí no hay árboles, un poco más lejos), sin salirse de su territorio. true si encontró.
function flyNear(grid, rng, o, x, y) {
  for (let k = 0; k < 30; k++) {
    const r = k < 15 ? 8 : 18, tx = x + (rng() - 0.5) * r, ty = y + (rng() - 0.5) * r, i = tileI(grid, tx, ty);
    if (i >= 0 && owlTree(grid, i) && inTerritory(grid, o, tx, ty)) { [o.tx, o.ty, o.tz] = perchOf(grid, i); o.s = 'fly'; return true; }
  }
  return false;
}
// Sale a cazar volando bajo y despacio sobre el campo abierto, como la lechuza y el búho campestre cuando desde las ramas
// no oyen nada: elige un pedazo de campo de su zona (mejor donde cazó otras veces, o hacia donde oyó algo) y lo recorre
// escuchando. Desde arriba oye más cerca que desde una rama, pero llega a donde no hay árboles.
function quarterTo(grid, rng, o, small, span, legs = null) {
  const heard = [];
  for (const s of small ?? []) if (Math.abs(s.x - o.x) < 18 && Math.abs(s.y - o.y) < 18 && Math.hypot(s.x - o.x, s.y - o.y) < 18) heard.push(s);
  let px = 0, py = 0, ps = -1;
  for (let k = 0; k < 16; k++) {
    const x = o.x + (rng() - 0.5) * 2 * span, y = o.y + (rng() - 0.5) * 2 * span, i = tileI(grid, x, y);
    if (i < 0 || grid.tree[i] || grid.built[i] || grid.lakeWet?.[i] || (grid.grass[i] ?? 0) < 0.3 || !inTerritory(grid, o, x, y)) continue;
    let sc = rng() * 3;
    for (const s of heard) if (Math.abs(s.x - x) < 8 && Math.abs(s.y - y) < 8) sc += 2;
    if (o.ground && Math.hypot(o.ground[0] - x, o.ground[1] - y) < 10) sc += 2;   // por acá cazó la otra vez
    if (sc > ps) { ps = sc; px = x; py = y; }
  }
  if (ps < 0) return false;
  o.tx = px; o.ty = py; o.tz = 1.2; o.s = 'quarter';
  if (legs != null) o.legs = legs;
  return true;
}
// Cambia de rama. Lleno, a cualquiera; con ganas de cazar, a una que dé a campo abierto (donde andan los ratones, no en el
// medio del bosque), y mejor si de ese lado oye ratones. Las lechuzas de verdad cazan así, desde el borde del campo.
function toPerch(grid, rng, o, small = null) {
  const hungry = (o.vf ?? 1) < 0.7, g = hungry && o.ground && inTerritory(grid, o, o.ground[0], o.ground[1]) && Math.hypot(o.ground[0] - o.x, o.ground[1] - o.y) > 8 ? o.ground : null;   // con hambre vuelve a donde cazó la última vez
  const cx = g ? g[0] : o.x, cy = g ? g[1] : o.y, span = g ? 10 : hungry ? 20 : 12;   // (si no recuerda un lugar, busca más lejos)
  const keen = owlKeen(grid, o), heard = [];
  if (keen && small) for (const s of small) if (Math.abs(s.x - o.x) < 18 && Math.abs(s.y - o.y) < 18 && Math.hypot(s.x - o.x, s.y - o.y) < 18) heard.push(s);
  let pick = -1, ps = -1;
  for (let k = 0; k < 20; k++) {
    const x = Math.floor(cx + (rng() - 0.5) * span), y = Math.floor(cy + (rng() - 0.5) * span);
    if (!grid.inside(x, y) || !owlTree(grid, y * grid.w + x) || !inTerritory(grid, o, x + 0.5, y + 0.5)) continue;
    if (!keen) { pick = y * grid.w + x; break; }
    let sc = rng() * 3;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) { const j = tileI(grid, x + dx, y + dy); if (j >= 0 && !grid.tree[j] && (grid.grass[j] ?? 0) > 0.3) sc++; }
    for (const s of heard) if (Math.abs(s.x - x) < 8 && Math.abs(s.y - y) < 8) sc += 2;
    if (sc > ps) { ps = sc; pick = y * grid.w + x; }
  }
  if (pick >= 0) { [o.tx, o.ty, o.tz] = perchOf(grid, pick); o.s = 'fly'; return; }
  [o.tx, o.ty, o.tz] = perchOf(grid, o.home, o.sex === 'F'); o.s = 'fly';
}

// ---- murciélagos ----
// No todas las cuevas tienen murciélagos: al empezar hay unos 8 en total (dos parejas en cada una de las
// dos primeras cuevas); después cada uno vive, caza, cría o se muere de hambre por su cuenta.
export const colony = (c, k) => (k < 2 ? 4 : 0);
// Cada cueva tiene su colonia: murciélagos de verdad, cada uno con su vida, que de día duermen colgados adentro (roost),
// al anochecer salen a cazar. Al principio (o en partidas viejas) se crean los que dice la cueva.
function seedCaves(grid, rng, list, tick, cs) {
  const caves = grid.caves ?? [];
  if (!caves.length) return;
  const have = new Map();
  for (const b of list) if (b.k === 'bat' && !b.gone) have.set(b.cave, (have.get(b.cave) ?? 0) + 1);
  caves.forEach((c, k) => {
    const init = (cs.batInit ??= {});
    if (!init[k]) {
      init[k] = true;
      const n = Math.max(0, (c.bats ?? colony(c, k)) - (have.get(k) ?? 0));
      for (let i = 0; i < n; i++) list.push(newBat(grid, k, rng, { born: tick - Math.floor(rng() * 2 * YEAR) }));
      have.set(k, (have.get(k) ?? 0) + n);
    }
    c.bats = have.get(k) ?? 0;                                           // (la cuenta para la ficha: los que viven ahí)
  });
}
export function newBat(grid, k, rng, extra = {}) {
  const c = grid.caves[k];
  return being({ k: 'bat', sex: rng() < 0.5 ? 'M' : 'F', cave: k, x: c.x + 0.5, y: c.y + 0.55, z: 0.5, zt: 1.5, s: 'roost', t: 0, vx: 0, vy: 0, cx: c.x + 0.5, cy: c.y + 0.5, face: 1, ph: rng() * 6, ...extra });
}
export const batHidden = c => c.k === 'bat' && (c.s === 'roost' || c.s === 'hib');   // adentro de la cueva: no se ven
// Noches y noches sin bichos: se va a dormir a otra cueva, donde cace mejor (los de verdad cambian de refugio según la comida).
function batLeaves(grid, rng, b, env) {
  if (b.mv) { if ((b.vf ?? 1) > 0.65) settle(b, env.tick); else if (env.tick - b.mv.at > 2 * TICKS_PER_DAY) b.mv = null; return false; }
  if (!restless(b, 100) || !env.batTime || onesOf(grid, 'bat').some(c => c.k === 'bat' && c.young && c.mom === b && !c.gone)) return false;
  const c = grid.caves[b.cave];
  let best = -1, bs = Infinity;
  grid.caves.forEach((q, k) => { if (k === b.cave || !q) return; const s = Math.hypot(q.x - c.x, q.y - c.y) + (k === b.wasCave ? 50 : 0) + rng() * 20; if (s < bs) { bs = s; best = k; } });
  if (best < 0 || bs > 140) return false;
  setOff(b, env.tick, rng, [c.x, c.y]); b.wasCave = b.cave; b.cave = best; b.s = 'home'; tallyMove(grid, 'murcielagoSeMuda');
  return true;
}
function batStep(grid, rng, b, env) {
  const c = grid.caves?.[b.cave];
  if (!c) { b.gone = true; return; }
  if (b.s === 'hib') b.s = 'roost';                                    // partidas de cuando había invierno
  if (b.s === 'roost') {                                                 // colgado en la cueva
    b.x = c.x + 0.5; b.y = c.y + 0.55; b.z = 0.5;
    if (b.young && b.mom && !b.mom.gone) { b.vf = Math.max(b.vf ?? 1, b.mom.vf ?? 1); return; }   // la cría toma leche de la madre
    if (env.tick % 100 === 31 && !b.young && batLeaves(grid, rng, b, env)) return;
    const turn = Math.floor(((b.ph ?? 0) * 997 % 1) * 60);                          // cada uno sale a su hora (unos antes, otros después)
    if (env.batTime && (!dozing(b) || (b.vf ?? 1) < 0.6) && (env.tick % 600) === turn * 10 && ((b.vf ?? 1) < 0.97 || rng() < 0.5)) {
      let cx, cy;
      const wtr = rng() < 0.6 ? nearestWater(grid, c.x, c.y, 16) : null;   // les gusta cazar sobre el agua
      if (wtr) { cx = wtr[0] + 0.5; cy = wtr[1] + 0.5; }
      else { const a = rng() * 6.283, r = 4 + rng() * 6; cx = clamp(c.x + Math.cos(a) * r, 1, grid.w - 1); cy = clamp(c.y + 1 + Math.sin(a) * r, 1, grid.h - 1); }
      Object.assign(b, { s: 'out', cx, cy, zt: 1.5, t: 0, ate: 0 });
    }
    return;
  }
  if (b.s === 'home' || !env.batTime) {
    b.s = 'home';
    if (fly3(b, c.x + 0.5, c.y + 0.55, 0.5, 0.17)) { b.s = 'roost'; b.prey = null; }   // entra y se cuelga: el mismo murciélago, mañana sale otra vez
    return;
  }
  if (b.prey) {                                                        // persigue un bicho que oyó (ecolocación)
    const q = b.prey;
    if (q.gone || q.s === 'sit' || (q.k === 'beetle' && !beetleAloft(q)) || --b.chase <= 0) b.prey = null;
    else if (fly3(b, q.x, q.y, Math.max(0.4, q.z ?? 0.6), 0.2)) {
      b.buzz = env.tick;                                                 // el zumbido final: los otros lo oyen
      if (rng() < (q.k === 'beetle' ? 0.25 : 0.5)) { die(q, 'murciélago'); fed(b, 0.15); c.food = Math.min(40, (c.food ?? 0) + 1); b.ate = (b.ate ?? 0) + 1; }
      b.prey = null; b.t = 0;
    }
    if (b.prey) return;
  }
  if (--b.t <= 0 && rng() < 0.25) {                                    // de vez en cuando decide con su propia cabeza qué hace
    let bug = null, bd = 5;
    for (const q of grid.bugs ?? []) if (!q.gone && q.net == null && q.s !== 'sit' && ((gnat(q) && q.s !== 'rest') || q.k === 'butterfly' || q.k === 'hopper' || q.k === 'cricket' || beetleAloft(q) || (q.k === 'termite' && q.s === 'wing'))) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < bd) { bd = d; bug = q; } }
    if (!bug && (b.vf ?? 1) < 0.9 && rng() < 0.5 && hearBuzz(grid, b, env.tick)) { b.t = 0; }   // otro está cazando por allá
    else if (!bug && (b.vf ?? 1) < 0.8) {                                    // acá no hay nada: se va a donde zumban los bichos (la orilla de una laguna)
      let fd = (b.vf ?? 1) < 0.5 ? 70 : 30, fx = null, fy = null;
      for (const q of grid.bugs ?? []) if (!q.gone && gnat(q) && q.s !== 'rest' && !q.lone && q.net == null) { const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < fd) { fd = d; fx = q.x; fy = q.y; } }
      if (fx != null) { b.cx = fx; b.cy = fy; }
    }
    const want = decide(b, env.tick, rng, { can: ['Hunt', 'Explore', 'Rest'], prey: bug ? 1 : 0, night: false, huntBelow: 0.95, extra: (b.vf ?? 1) > 0.9 ? { Rest: 0.35 } : {} });
    if (want === 'Hunt' && bug) { b.prey = bug; b.chase = 60; return; }
    if (want === 'Rest') { b.s = 'home'; return; }                     // lleno o cansado: vuelve a colgarse en la cueva
  }
  if (b.t <= 0) {                                                      // vuelo a los tumbos: cambia de rumbo cada pocos ticks
    const a = rng() * 6.283, r = rng() * 3.5, tx = b.cx + Math.cos(a) * r, ty = b.cy + Math.sin(a) * r;
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1, v = 0.11 + rng() * 0.07;
    b.vx = dx / d * v; b.vy = dy / d * v; b.zt = 1.1 + rng() * 1.5; b.t = 4 + Math.floor(rng() * 7);
  }
  b.x += b.vx; b.y += b.vy; b.z += (b.zt - b.z) * 0.15;
  if (Math.abs(b.vx) > 0.01) b.face = b.vx > 0 ? 1 : -1;
}

// ---- peces que saltan ----
function fishJumps(grid, rng, env) {
  const h = env.hour, mul = (h >= 5 && h < 8) || (h >= 17 && h < 20) ? 3 : env.night ? 0.3 : 1;
  for (const L of grid.lakes) {
    const fish = env.pond?.get(L.id)?.fish.filter(c => (c.sz ?? 1) >= 0.5 && c.s === 'swim' && Math.abs(c.hx ?? 1) > 0.5);   // salta uno de los peces de verdad (del lago o del mar)
    if (!fish?.length || (!L.sea && L.level < 15)) continue;
    if (rng() > (L.sea ? 0.25 : 0.07) * Math.min(1, fish.length / 15) * (L.sea ? 1 : Math.min(3, L.size / 60)) * mul) continue;
    const f = fish[Math.floor(rng() * fish.length)], a = Math.atan2(f.hy ?? 0, f.hx ?? f.face ?? 1) + (rng() - 0.5) * 0.8;
    f.s = 'jump'; f.jp = 0; f.jdx = Math.max(0.55, Math.abs(Math.cos(a))) * (f.hx < 0 ? -1 : 1); f.jdy = Math.sin(a) * 0.6; f.face = f.jdx >= 0 ? 1 : -1; { const d = Math.hypot(f.jdx, f.jdy); f.hx = f.jdx / d; f.hy = f.jdy / d; }   // salta él mismo: cae donde cae (en el agua o en la orilla)
    addRing(grid, f.x, f.y);
  }
}
function fishStep(grid, f) {
  f.p += 1 / 12; f.x += f.dir * 0.05; f.z = Math.sin(Math.min(1, f.p) * Math.PI) * 0.7;
  if (f.p >= 1) { f.gone = true; addRing(grid, f.x, f.y, true); burst(f.x, f.y, 'splash'); }
}

// ---- reacciones: se espantan de la gente y de los cazadores; las ranas cazan insectos; los zorros, patos dormidos ----
const NEAR = new Cells();                                                  // quién anda en cada casilla
function reactions(w, grid, rng, list, tick, env) {
  const near = NEAR; near.clear(grid.w * grid.h);
  const add = o => near.add(Math.floor(o.y) * grid.w + Math.floor(o.x), o);
  for (const e of w.query('Position', 'Species')) {
    if (w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain');
    if (b?.inside || b?.inDen) continue;
    const p = w.get(e, 'Position'), sp = SPECIES[w.get(e, 'Species').id];
    add({ x: p.x, y: p.y, e, id: w.get(e, 'Species').id, kind: madOf(b, tick) ? 'hunter' : w.has(e, 'Person') ? 'person' : sp?.diet === 'meat' && !(calmOf(b, tick) && w.get(e, 'Needs')?.hunger >= FED) ? 'hunter' : 'grazer', asleep: !!b?.asleep });
  }
  for (const e of w.query('Position', 'Boat')) { const p = w.get(e, 'Position'); add({ x: p.x, y: p.y, e, kind: 'boat' }); }
  if (!near.size) return;
  const closest = (x, y, r, ok) => {
    let best = null, bd = r;
    const R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const cell = near.get((Math.floor(y) + dy) * grid.w + Math.floor(x) + dx);
      if (cell) for (const o of cell) {
        if (!ok(o)) continue;
        const d = Math.hypot(o.x - x, o.y - y);
        if (d < bd) { bd = d; best = o; }
      }
    }
    return best && { o: best, d: bd };
  };
  const quacks = [];
  const sp = o => o.kind === 'boat' ? 'boat' : o.id;
  for (const c of list) {
    if (c.gone) continue;
    if (c.k === 'duck' && !c.young && !c.flock && c.s !== 'fly') {
      // Solo se escapa de lo que vio u oyó (critter-mind.js): el pato dormido no ve venir al zorro; el miedoso se va antes.
      const onLand = c.land || c.s === 'rest' || (c.s === 'go' && c.then === 'rest'), fs = fleeScale(c, tick) * (c.sex === 'F' && (c.eggs || c.kidsHungry != null) && onLand && !env.night ? 1.7 : 1);   // la que tiene nido vigila más lejos
      const t = closest(c.x, c.y, (onLand ? 2.6 : 2.5) * fs, o => o.kind === 'boat' || ((o.kind === 'person' || o.kind === 'hunter') && !o.asleep));
      if (!t || (!onLand && t.o.kind !== 'boat' && t.d > 1.7 * fs)) continue;
      const saw = notices(w, c, t.o, t.d, env.night);
      if (onLand && t.o.kind === 'hunter' && eats(t.o.id, 'duck') && t.d < 0.9 && env.night && rng() < (saw ? 0.3 : 0.55) && pounceOn(w, grid, t.o.e, c.x, c.y, tick, 60)) {   // ¡lo agarró un zorro! (más fácil si no lo vio)
        die(c, hunterName(w, t.o.e)); burst(c.x, c.y, 'dust');
        const n = w.get(t.o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.25);
        for (const o of list) if (o.k === 'duck' && !o.gone && o !== c && Math.hypot(o.x - c.x, o.y - c.y) < 6) { scared(o, c.x, c.y, tick, t.o.id, 0.8); witnessed(o, t.o.id, tick); }   // los demás no se olvidan (y aprenden)
        continue;
      }
      if (!saw) continue;
      if (c.s === 'decoy' || raging(c)) continue;                         // (enojada: no se va)
      if (canDecoy(w, grid, c, t.o, t.d, env.night, tick)) { startDecoy(w, grid, c, t.o, tick); continue; }   // se hace la herida para alejarlo de los suyos
      quacks.push([c.x, c.y]);
      scared(c, t.o.x, t.o.y, tick, sp(t.o));
      flee(grid, rng, c, t.o, tick);
      alertAnimals(w, tick, c.x, c.y, 6, t.o.x, t.o.y, sp(t.o), 'duck');   // el ¡Cuac! también lo oyen los animales grandes
    }
  }
  for (const c of list) {                                               // los de al lado se espantan con el que salió volando
    if (c.k !== 'duck' || c.gone || c.young || c.flock || c.s === 'fly' || c.land || c.s === 'rest') continue;
    for (const [x, y] of quacks) if (Math.hypot(x - c.x, y - c.y) < 2.5 * fleeScale(c, tick) && rng() < 0.7) { scared(c, x, y, tick, null, 0.3); flee(grid, rng, c, { x, y }, tick); break; }
  }
  tortoiseReact(w, grid, rng, list, tick, env, closest);                // las tortugas de tierra se meten en el caparazón
  hearAlarms(grid, rng, list, tick);                                    // los avisos de los animales grandes (y de otras criaturas)
  // Cada una mira lo que vio u oyó cerca (una persona, un animal, un bote): el cuerpo sigue a la mente, cada cual a su
  // tiempo y según sus propios sentidos.
  for (const c of list) {
    if (c.gone || c.e == null || ((tick / 10 + c.e) & 1) || !hasMind(c) || dozing(c) || (c.look && c.look.until > tick + 20)) continue;
    const t = closest(c.x, c.y, Math.min(6, sightC(c, env.night)), o => !o.asleep);
    if (t && notices(w, c, t.o, t.d, env.night)) {
      attend(c, t.o.x, t.o.y, tick);
      if (t.o.kind === 'person' || t.o.kind === 'hunter' || fearOf(c, sp(t.o), tick) > 0.15) freeze(c, t.o.x, t.o.y, tick);   // algo que no le gusta: se queda duro mirándolo
    }
  }
  // Ranas: se tiran al agua si alguien se acerca; con la lengua atrapan moscas y saltamontes. (La mosca posada y quieta no la ven: solo notan lo que se mueve.)
  const prey = new Map();
  for (const b of grid.bugs ?? []) {
    if (b.gone || quietBeetle(b) || beetleAloft(b) || webbed(b) || (gnat(b) && b.s === 'rest') || (b.k === 'wriggler' || (b.k === 'maggot' || b.k === 'nymph') && (b.wet || b.s === 'pupa')) || (b.k === 'dragonfly' && (b.s === 'rest' || (b.s !== 'dry' && rng() > 0.04))) || (b.k === 'butterfly' && b.s !== 'sit' && b.z > 0.7) || (b.k === 'ant' && b.s === 'wing') || (b.k === 'termite' && b.z > 0.7) || b.k === 'bee') continue;   // la mariposa que vuela bajo también
    const k = Math.floor(b.y) * grid.w + Math.floor(b.x), l = prey.get(k); if (l) l.push(b); else prey.set(k, [b]);
  }
  const herons = list.filter(o => o.k === 'heron' && !o.gone && !o.young && (o.s === 'walk' || o.s === 'wade' || o.s === 'strike' || o.s === 'stir' || o.s === 'bait'));
  for (const f of list) {
    if (f.k !== 'frog' || f.gone || f.s !== 'sit') continue;
    if ((tick + f.e) % 10 === 5 && herons.length) {                    // una garza por la orilla: si la ve moverse, se tira al agua antes de que llegue
      let seen = null;
      for (const h of herons) {
        const d = Math.hypot(h.x - f.x, h.y - f.y);
        if (d > 4.5 || h.L !== f.L) continue;
        const move = h.s === 'walk' ? 0.4 : h.s === 'strike' || h.s === 'stir' ? 0.25 : 0.03;   // la que camina se ve enseguida; la que está quieta como un palo, casi no
        const p = move * (0.7 + mindOfC(f).nervous * 0.8) * (1 + 2 * fearOf(f, 'heron', tick)) * (hungry(f) ? 0.6 : 1) * (f.young ? 0.7 : 1) * (d < 2.5 ? 1.3 : 1);
        if (rng() < p) { seen = h; break; }
      }
      if (seen) {
        scared(f, seen.x, seen.y, tick, 'heron', 0.5); f.trip = null; f.srch = false;
        if (waterBeside(grid, f.x, f.y)) dive(grid, rng, f); else frogBack(grid, f, grid.lakes[f.L]);
        continue;
      }
    }
    if ((tick + f.e) % 10 === 0) {                                     // una serpiente o un zorro al acecho: si no lo vio a tiempo, la atrapa
      const h = closest(f.x, f.y, 1.3, o => (isSnake(o.id) && o.id !== 'viper' || o.id === 'fox') && !o.asleep);
      if (h) {
        const away = !waterBeside(grid, f.x, f.y), saw = notices(w, f, h.o, h.d, env.night) && !isSnake(h.o.id);   // la serpiente quieta en el pasto casi no se ve
        if (rng() < (saw ? 0.08 : 0.3) * (away ? 1.6 : 0.7) && pounceOn(w, grid, h.o.e, f.x, f.y, tick, 25)) {
          die(f, hunterName(w, h.o.e)); burst(f.x, f.y, 'dust');
          const nd = w.get(h.o.e, 'Needs'); if (nd) nd.hunger = Math.min(1, nd.hunger + 0.2);
          say(grid, 'frogeaten', tick, 2400, f.x, f.y - 0.6, isSnake(h.o.id) ? '¡Una serpiente atrapó una rana!' : '¡Un zorro atrapó una rana!', '#ffd890');
          continue;
        }
        if (saw || h.o.id === 'fox') attacked(f, h.o.x, h.o.y, tick, h.o.id);   // se salvó: le va a tener miedo
      }
    }
    const ft = closest(f.x, f.y, 1.5 * fleeScale(f, tick), () => true);
    if (ft && notices(w, f, ft.o, ft.d, env.night)) {
      scared(f, ft.o.x, ft.o.y, tick, sp(ft.o), 0.4); f.trip = null;
      if (waterBeside(grid, f.x, f.y) && !w.get(ft.o.e, 'Brain')?.sw) dive(grid, rng, f);
      else if ((f.dispU ?? 0) > tick || waterBeside(grid, f.x, f.y)) {   // (o el peligro viene nadando, como la nutria: tirarse al agua sería ir a su boca)
        const a = Math.atan2(f.y - ft.o.y, f.x - ft.o.x), x = f.x + Math.cos(a) * 1.6, y = f.y + Math.sin(a) * 1.6; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y))) hopTo(f, x, y, 0.45, 'hop'); }   // lejos de su laguna: salta lejos del peligro
      else frogBack(grid, f, grid.lakes[f.L]);
      continue;
    }
    if (tick < (f.ate ?? 0) || (f.vf ?? 1) > 0.97) continue;            // llena: deja pasar los bichos
    const fx = Math.floor(f.x), fy = Math.floor(f.y);
    for (let dy = -1; dy <= 1 && tick >= (f.ate ?? 0); dy++) for (let dx = -1; dx <= 1; dx++) {
      const b = (prey.get((fy + dy) * grid.w + fx + dx) ?? []).find(b => !b.gone && Math.hypot(b.x - f.x, b.y - f.y) < 1.1 && (b.k !== 'beetle' || ((f.vf ?? 1) < 0.5 && rng() < 0.1)));   // el escarabajo es duro: solo con hambre, y se le resbala
      if (!b) continue;
      die(b, 'rana'); f.ate = tick + 6 + Math.floor(rng() * 10); fed(f, FROG_BITE[b.k] ?? 0.05); ate(f, b.k, true, 0.1); f.caught = (f.caught ?? 0) + 1;
      f.lick = { x: b.x, y: b.y - (b.z ?? 0), until: tick + 4 }; f.face = b.x >= f.x ? 1 : -1; attend(f, b.x, b.y, tick, 20);
      break;
    }
  }
  // Murciélagos: se comen las moscas que andan volando cerca.
  for (const b of list) {
    if (b.k !== 'bat' || b.s !== 'out') continue;
    const l = prey.get(Math.floor(b.y) * grid.w + Math.floor(b.x));
    const m = l?.find(x => gnat(x) && !x.gone && x.s !== 'rest' && x.net == null);
    if (m && (b.vf ?? 1) < 0.95) { die(m, 'murciélago'); fed(b, 0.1); b.ate = (b.ate ?? 0) + 1; const cv = grid.caves?.[b.cave]; if (cv) cv.food = (cv.food ?? 0) + 1; }   // lo que comió cuenta para su colonia
  }
  const seen = (c, r, ok) => {                                          // el peligro más cercano que la criatura vio u oyó
    const t = closest(c.x, c.y, r * fleeScale(c, tick), ok);
    return t && notices(w, c, t.o, t.d, env.night) ? t : null;
  };
  shoreReact(w, grid, rng, list, tick, env, closest, seen);             // cangrejos que corren a la cueva; zorros en la playa
  scorpionReact(w, grid, rng, list, tick, env, closest);                // pican al que los pisa; el zorro que los quiere comer
  lizardReact(w, grid, rng, list, tick, env, closest);                  // corre a su grieta, o suelta la cola
  chameleonReact(w, grid, rng, list, tick, env, closest);               // se queda duro y oscuro
  hedgehogReact(w, grid, rng, list, tick, env, closest);                // se cierra en una bola, y al que insiste lo pincha
  moleReact(w, grid, rng, list, tick, env, closest);                    // el que lo agarra afuera de la galería
  jungleBirdReact(w, grid, rng, list, tick, env, seen);
  monkeyReact(w, grid, rng, list, tick, env, closest, seen);            // la alarma de los monos
}
// Las alarmas que sonaron (el ¡Fff! del ciervo, el ¡Pum, pum! del conejo, el ¡Cuac! de otro pato, el grito de los monos):
// las que están cerca y despiertas se ponen a salvo y anotan el lugar del peligro.
function hearAlarms(grid, rng, list, tick) {
  const fresh = alarms.filter(a => tick - a.at >= 0 && tick - a.at < 10);
  if (!fresh.length) return;
  for (const c of list) {
    if (c.gone || !hasMind(c) || (c.k !== 'duck' && c.k !== 'frog' && c.k !== 'crab' && c.k !== 'monkey') || c.young) continue;
    for (const a of fresh) {
      if (a.by === c.k && c.k === 'duck') continue;                      // a los suyos ya los oyó (arriba)
      const d = Math.hypot(a.x - c.x, a.y - c.y);
      if (d > a.R * (c.mi ? 0.7 + 0.6 * c.mi[2] : 1) || (c.k === 'frog' && c.s !== 'sit')) continue;   // el nervioso lo oye de más lejos
      if ((c.k === 'duck' && (c.flock || c.s === 'fly' || c.s === 'sleep')) || (c.k === 'crab' && (!crabOut(c) || c.s === 'home'))) continue;
      // el mono: la alarma de su tropa ya la atendió; del ¡cuac! de un pato no se preocupa (está en los árboles), y con
      // mucha sed sigue hacia el agua salvo que el peligro esté al lado
      // (pero si el pato avisa de un cocodrilo y el mono iba a tomar agua, le hace caso)
      const cls = a.cls ?? 'ground';
      if (c.k === 'monkey' && (a.by === 'monkey' || ((a.by === 'duck' || a.by === 'frog') && !(cls === 'water' && c.dk)) || (c.dk && (c.vw ?? 1) < 0.42 && Math.hypot(c.x - a.sx, c.y - a.sy) > 5))) continue;
      // Cada aviso pide otra cosa: del zorro o del águila la rana se tira al agua; del cocodrilo, no (el peligro está adentro).
      // El pato en la orilla no se mete al agua si el aviso es de un cocodrilo; el mono no baja a esa orilla.
      if (c.k === 'frog') { scared(c, a.sx, a.sy, tick, a.k, 0.2); if (cls !== 'water' && waterBeside(grid, c.x, c.y)) dive(grid, rng, c); }
      else if (c.k === 'duck' && cls === 'water' && c.land) scared(c, a.sx, a.sy, tick, a.k, 0.3);
      else if (c.k === 'monkey' && cls === 'water') { scared(c, a.sx, a.sy, tick, a.k, 0.3); if (c.dk) c.dkBad = { x: a.sx, y: a.sy, until: tick + 1500 }; }
      else escaped(grid, rng, c, { x: a.sx, y: a.sy, k: a.k }, tick, 0.2);
      break;
    }
  }
}
// Se le escapó a un cazador (el águila que erró la picada, el tiburón): cada uno huye a su manera.
function escaped(grid, rng, c, from, tick, fright = 0.6) {
  if (madOf(c, tick)) return;                                          // fuera de sí no le teme a nada
  if (seaBig(c.k)) { if (from.k) seaScare(grid._w, grid, rng, c, from, tick); else scared(c, from.x, from.y, tick, null, fright); return; }   // la ballena, la orca y el tiburón (sea-giant.js)
  if (from.k && fright >= 0.5) attacked(c, from.x, from.y, tick, from.k); else scared(c, from.x, from.y, tick, from.k ?? null, fright);   // si fue un ataque de verdad, aprende
  if (runner(c) && from.k && fright >= 0.5) { if (c.k === 'polar') polarScare(grid, rng, c, from, tick); bolt(c, from, tick); }
  else if (c.k === 'duck') { if (!c.young && c.s !== 'under') flee(grid, rng, c, from, tick); }   // el patito se queda pegado a la madre; el zambullido sigue abajo
  else if (c.k === 'crab') { c.s = 'home'; c.v = 0.06; c.prey = null; }      // corre de costado a su cueva
  else if (c.k === 'tortoise') intoShell(c, from.x, from.y, from.k ?? null, tick, fright);
  else if (isJungleBird(c)) birdScare(grid, rng, c, from);
  else if (c.k === 'seaotter') seaOtterScare(grid, rng, c, from, tick);
  else if (c.k === 'axolotl') axolotlScare(grid, rng, c, from, tick);
  else if (c.k === 'octopus') octopusScare(grid, rng, c, from, tick);
  else if (isCoral(c)) coralScare(c, from, tick);
  else if (isShell(c)) shellScare(c, from, tick);
  else if (c.k === 'seal') sealScare(grid, rng, c, from, tick);
  else if (c.k === 'penguin') penguinScare(grid, rng, c, from, tick);
  else if (c.k === 'dragon') dragonScare(c, from, tick);
  else if (c.k === 'polar') polarScare(grid, rng, c, from, tick);
  else if (c.k === 'sloth') slothScare(grid, rng, c, from, tick);
  else if (c.k === 'scorpion') scorpionScare(grid, c, from);
  else if (c.k === 'mole') moleScare(grid, c);
  else if (c.k === 'hedgehog') hedgehogScare(grid, c);
  else if (c.k === 'chameleon') chameleonScare(grid, c);
  else if (c.k === 'lizard') lizardScare(grid, c);
  else if (c.k === 'monkey') monkeyScare(grid, rng, c, from);                // trepa al árbol más cercano
  // la tortuguita sigue corriendo al mar
}
// Se espanta: si está en tierra corre al agua; si está en el agua, levanta vuelo y se posa lejos del peligro.
function flee(grid, rng, d, from, tick) {
  const L = grid.lakes[d.L];
  if (!L) return;
  const ax = d.x - from.x, ay = d.y - from.y, al = Math.hypot(ax, ay) || 1;
  if (d.land || d.s === 'rest' || (d.s === 'go' && d.then === 'rest')) {
    const p = backToWater(grid, L, d.x + ax / al, d.y + ay / al);
    if (p) { d.s = 'go'; d.tx = p[0]; d.ty = p[1]; d.v = 0.05; d.then = 'idle'; }
  } else {
    const p = waterNear(grid, L, d.x + ax / al * 7, d.y + ay / al * 7, 3, rng);
    if (!p || Math.hypot(p[0] - d.x, p[1] - d.y) < 2) return;
    d.s = 'fly'; d.sx = d.x; d.sy = d.y; d.tx = p[0]; d.ty = p[1]; d.p = 0; d.z0 = d.z || 0; d.hz = 1 + rng() * 0.6;
    d.dur = clamp(Math.round(Math.hypot(p[0] - d.x, p[1] - d.y) / 0.1), 20, 80);
    burst(d.x, d.y, 'splash');
  }
  say(grid, `q${d.L}`, tick, 60, d.x, d.y - 0.8, '¡Cuac! ¡Cuac!', '#eaf2d0');
}

// ---- consultas ----
const DUCK_DOING = {
  swim: 'nadando', idle: 'flotando y acicalándose las plumas', dabble: 'con la cola para arriba, buscando algas, renacuajos y carpitas en el fondo',
  sleep: 'durmiendo en el agua con la cabeza bajo el ala', rest: 'durmiendo en la orilla', fly: '¡levantó vuelo!',
  forage: 'en la orilla, picoteando hormigas, grillos, saltamontes y orugas', brood: 'empollando sus huevos en el nido, entre el pasto',
  decoy: 'arrastrándose con un ala caída: finge estar herida para llevarse al cazador lejos de los suyos',
  under: '¡se zambulló! Nada bajo el agua para salir más allá, lejos del águila',
};
// La criatura más cercana a (x, y) y qué está haciendo (para la ficha al tocar el mapa). HTML o null.
export const critterAt = (grid, x, y, r = 0.8) => { const c = critterNear(grid, x, y, r); return c && critterInfo(grid, c); };
// Distancia de (x, y) al cuerpo largo de una ballena (de la cola a la cabeza).
function bodyDist(c, x, y) {
  if (c.k === 'whale' && c.s !== 'breach' && c.s !== 'beached' && c.s !== 'spy') {   // nadando se la ve desde arriba, hacia donde va (render/from-above.js)
    const s = (c.sz ?? 1) * 1.3, hx = c.hx ?? 1, hy = c.hy ?? 0, dx = x - c.x, dy = y - c.y, along = dx * hx + dy * hy, k = Math.max(-1.9 * s, Math.min(1.4 * s, along));
    return Math.hypot(dx - hx * k, dy - hy * k) + 0.1;
  }
  const s = (c.sz ?? 1) * 1.3, f = (c.hx ?? c.face ?? 1) >= 0 ? 1 : -1, cy = c.y - (c.z ?? 0) - 0.15;
  const ax = c.x - f * 2.2 * s, bx = c.x + f * 1.9 * s, u = Math.max(0, Math.min(1, ((x - ax) * (bx - ax)) / ((bx - ax) ** 2 || 1)));
  return Math.hypot(x - (ax + (bx - ax) * u), (y - cy) * 1.4) + 0.1;
}
export function critterNear(grid, x, y, r = 0.8) {
  let best = null, bd = r;
  for (const c of grid.critters ?? []) {
    if (c.k === 'ring' || c.gone || (c.k === 'crab' && c.s === 'hib') || (c.k === 'scorpion' && c.s === 'ride') || c.s === 'pup' && c.k === 'mole' || batHidden(c)) continue;   // los escondidos también se pueden tocar
    if (c.k === 'whale' || (c.k === 'stranded' && c.what === 'whale')) { const d = bodyDist(c, x, y) * 0.5; if (d < bd) { bd = d; best = c; } continue; }   // la ballena: todo el cuerpo
    if (c.k === 'shark' || (c.k === 'orca' && c.s !== 'spy') || (c.k === 'caiman' && !c.young && c.s !== 'bask' && c.s !== 'nest' && tileI(grid, c.x, c.y) >= 0 && grid.lakeWet?.[tileI(grid, c.x, c.y)])) {   // largos y vistos desde arriba: se los toca en cualquier parte del cuerpo
      const hx = c.hx ?? c.face ?? 1, hy = c.hy ?? 0, dx = x - c.x, dy = y - c.y, k = clamp(dx * hx + dy * hy, -1, 1), d = Math.hypot(dx - hx * k, dy - hy * k) + 0.05; if (d < bd) { bd = d; best = c; } continue;
    }
    const d = Math.hypot(c.x + (c.ox ?? 0) - x, c.y + (c.oy ?? 0) - c.z - (c.oz ?? 0) - (c.k === 'owl' || c.k === 'eagle' ? 0.3 : c.k === 'duck' ? 0.2 : 0.1) - y) * (c.k === 'eagle' && c.s !== 'nest' ? 0.6 : 1);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}
export function critterInfo(grid, best) {
  const html = infoText(grid, best), now = html && (madOf(best, grid.tickNow ?? 0) ? best.mad.z ? 'es un zombie: camina lento y muerde al que alcanza' : 'fuera de sí: se le tira a todo lo que ve' : best.mad?.o ? 'se le pasó: vuelve adonde estaba, sin entender qué pasó' : null) || html && (laborText(best, grid.tickNow ?? 0) ?? hatchText(best, grid.tickNow ?? 0) ?? tinyText(best, grid.tickNow ?? 0) ?? iceExitDoing(best) ?? heedDoing(best) ?? spoilsDoing(best) ?? temperDoing(best));     // peleando por la comida o esperando las sobras: eso va primero
  return now ? html.replace(/(<\/strong>)[^·]*/, `$1${now} `) : html;
}
function infoText(grid, best) {
  const dt = drinkText(best);
  if (dt) return `<strong>${DRINK_NAME[best.k] ?? 'Animal'}</strong>${dt} · Todos los animales toman agua: cuando tienen sed van hasta un lago o un río; si no encuentran, se mueren de sed`;
  const cz = cozyDoing(best); if (cz) return `<strong>${DRINK_NAME[best.k] ?? 'Animal'}</strong>${cz}`;
  if (best.k === 'stranded') {
    if (best.what === 'whale') {
      if (best.bones) return `<strong>Huesos de ballena</strong>Lo que quedó de una ballena muerta · La columna, las costillas y el cráneo enorme (la cabeza es casi un tercio de la ballena). Con el tiempo la arena y el mar los deshacen`;
      const left = best.meat0 ? Math.round(best.meat / best.meat0 * 100) : 100;
      const where = best.afloat ? 'Murió en el mar: flota y la corriente la va acercando a la costa' : best.fresh ? 'Quedó varada en el agua dulce' : 'Quedó varada en la costa';
      return `<strong>${best.young ? 'Ballenita muerta' : 'Ballena muerta'}</strong>${where} · Le queda ${left}% de su carne. Es un festín para muchos: los tiburones la muerden desde el agua; en la playa la comen los buitres, las águilas, los cangrejos y las moscas. Lo que nadie come se pudre y al final quedan los huesos${best.afloat ? '' : ' · Fuera del mar una ballena no aguanta: su propio peso le aplasta los pulmones'}${best.afloat ? '' : ` · ${strandedWhaleText(best)}`}`;
    }
    const shark = best.what === 'shark', name = shark ? 'Tiburón' : 'Pez';
    if (best.dead) return `<strong>${name} muerto</strong>${best.fresh ? 'Se ahogó en el agua dulce: necesita agua salada' : 'Se murió fuera del agua'} · Sin agua ${shark ? 'el tiburón' : 'el pez'} no puede respirar: sus branquias sacan el aire del agua`;
    return `<strong>${name} ${best.fresh ? 'en agua dulce' : 'varado'}</strong>${best.fresh ? '¡se está ahogando: los tiburones necesitan agua salada!' : '¡coletea en la tierra, se está ahogando!'} · Las branquias solo sacan el aire del agua: ${best.fresh ? 'en el lago' : 'fuera del agua'} se muere en poco tiempo`;
  }
  if (isPond(best)) return pondInfo(grid, best);
  if (best.k === 'krill' || best.k === 'whale') return seaInfo(grid, best);
  const L = grid.lakes?.[best.L], lake = L ? (L.sea ? 'mar' : L.name) : 'lago';
  if (best.k === 'duck') {
    const name = best.young ? 'Patito' : best.sex === 'F' ? 'Pata' : 'Pato';
    const doing = best.flock ? (best.flock.mode === 'out' ? 'migrando al sur en bandada' : `llegando en bandada al ${lake}`)
      : best.s === 'go' ? (best.trek != null ? 'llevando a sus patitos caminando en fila a otra laguna, donde hay más comida' : best.then === 'brood' ? 'volviendo al nido a empollar' : best.then === 'rest' ? 'yendo a dormir a la orilla' : best.then === 'forage' ? 'saliendo a comer a la orilla' : 'volviendo al agua') : best.young ? (best.own ? 'se apartó a picotear algo por su cuenta' : best.peep > (grid.tickNow ?? 0) - 80 ? '¡vuelve apurado con su madre, piando!' : 'nadando cerca de su madre') : best.s === 'fly' && best.trip ? { mar: 'volando a la costa a buscar comida', nido: 'volviendo al nido volando', laguna: 'volando a otra laguna a buscar comida' }[best.trip] : best.snap && (best.s === 'swim' || best.s === 'idle') ? 'corriendo moscas a picotazos sobre el agua' : DUCK_DOING[best.s] ?? 'nadando';
    const tip = best.young ? 'Sigue a su madre y aprende mirándola qué comer, pero tiene su carácter: el curioso se aparta a picotear, el valiente se aleja más y, cuando se ve lejos o se asusta, vuelve piando. Cuando crece ya vuela con los grandes' : 'Come algas, renacuajos, carpitas, huevos de peces, ranitas, las moscas que vuelan bajito y bichos del suelo (hormigas, grillos, saltamontes y orugas). Una vez por año la pata hace el nido en tierra, cerca del agua, y empolla sus huevos. Se asusta si alguien se acerca';
    return `<strong>${name}${best.young ? '' : L?.sea ? ' de mar' : ' silvestre'}</strong>${best.flock ? doing : `${L?.sea ? 'En la costa' : `En el ${lake}`} · ${doing}`} · ${tip}`;
  }
  if (best.k === 'frog') {
    const away = !waterBeside(grid, best.x, best.y);
    const gone = (best.dispU ?? 0) > (grid.tickNow ?? 0);
    const doing = gone ? best.dispFull ? 'se fue porque en su charco ya no entraban todas: busca otra agua, guiándose por el olor y por el canto de otras ranas' : 'se fue de su laguna, donde no encontraba qué comer: busca otra, cazando bichos por el camino' : best.s === 'under' ? ((best.vf ?? 1) < 0.5 ? 'abajo del agua un momento: con hambre sale enseguida a buscar bichos' : 'en el fondo del agua, quieta entre las plantas: espera que se vaya el peligro')
      : best.srch ? 'recorre la orilla buscando bichos: tiene hambre y por acá no ve ninguno' : best.s === 'sit' ? (dozing(best) ? `durmiendo agachada ${best.pad != null ? 'en un nenúfar' : away ? 'entre el pasto' : 'en la orilla'}` : best.sing ? 'croando para llamar a las hembras' : best.pad != null ? 'parada en un nenúfar, al acecho' : away ? 'lejos del agua, buscando bichos para comer' : 'quieta en la orilla, acechando insectos')
      : best.s === 'hop' ? (hungry(best) ? 'saltando tras un bicho: tiene hambre' : best.toPad != null ? 'saltando a un nenúfar' : 'saltando por la orilla') : '¡saltando al agua!';
    return `<strong>${best.young ? 'Ranita' : 'Rana'}</strong>${gone ? 'Lejos del agua' : `Orilla del ${lake}`} · ${doing} · Caza moscas, mariposas, grillos y saltamontes con la lengua; si alguien se acerca, se tira al agua.`;
  }
  if (best.k === 'owl') {
    if (best.young && best.nest) return '<strong>Pichón de búho</strong>en un nido viejo de ramas que dejó otra ave: espera que los padres le traigan ratones · Los búhos no arman nidos: usan los que encuentran. Aprende a volar en unos días';
    const doing = best.sit ? `echada sobre sus huevos (${best.eggs.n}): el macho le trae la comida` : { roost: 'durmiendo en su árbol, al lado del nido', bring: 'llevando comida al nido', haul: 'llevando a la orilla lo que cazó', perch: 'posado en una rama, mirando y escuchando', swoop: 'bajando en picada sobre una presa', eat: 'comiendo lo que cazó', cache: 'volando a comer lo que guardó la noche anterior', fly: 'volando sin hacer ruido', quarter: 'volando bajo sobre el campo, escuchando si se mueve un ratón', home: 'volviendo a su árbol' }[best.s] ?? '';
    const ATE = { mouse: 'un ratón', rabbit: 'un conejo', bat: 'un murciélago', frog: 'una rana', scorpion: 'un escorpión', chameleon: 'un camaleón', lizard: 'una lagartija', hedgehog: 'un erizo', mole: 'un topo', worm: 'una lombriz' };
    const own = grid._w ? killText(grid._w, best, best.x, best.y, grid.tickNow ?? 0) : '';
    return `<strong>Búho</strong>${best.s === 'eat' && best.ate ? `comiéndose ${ATE[best.ate] ?? 'lo que cazó'}` : doing}${best.fed ? ` · cazó ${best.fed} esta noche` : ''}${own ? ` · ${own}` : ''}${best.floater ? ' · joven sin territorio: de noche prueba árboles libres y se queda donde oiga ratones y no le conteste otro búho' : ''}${(best.lean ?? 0) >= 2 ? ' · hace días que pasa hambre: caza más lejos de su árbol' : ''}${best.found?.[2] >= 2 ? ' · encontró ratones en otra parte' : ''} · De noche caza ratones, conejos, ranas y murciélagos: los oye en la oscuridad y baja sin hacer ruido. De día duerme en su árbol. No arma nido: usa uno viejo de otra ave`;
  }
  if (best.k === 'bat') {
    const c = grid.caves?.[best.cave];
    return `<strong>Murciélago</strong>De la ${c?.name ?? 'cueva'} · ${best.s === 'roost' ? `${dozing(best) ? 'durmiendo colgado' : 'colgado, despierto,'} adentro de la cueva` : best.s === 'home' ? 'volviendo a la cueva' : best.prey ? '¡persiguiendo un bicho que oyó!' : 'volando en la oscuridad: oye el eco de sus chillidos para encontrar moscas, mariposas, grillos y saltamontes'}${best.ate ? ` (atrapó ${best.ate} esta noche)` : ''} · Salen al anochecer; de día duermen colgados en la cueva`;
  }
  if (best.k === 'eagle') {
    if (best.young && best.nest) return `<strong>Aguilucho</strong>${dozing(best) ? 'durmiendo en su nido, arriba de un árbol' : 'en su nido, arriba de un árbol, esperando que los padres le traigan comida'} · Es una bola de plumón: todavía no vuela. De joven va a ser todo marrón; la cabeza y la cola blancas le salen de grande`;
    const doing = best.sit ? `echada sobre sus huevos (${best.eggs.n}): el macho le trae la comida` : { nest: dozing(best) ? 'durmiendo en su nido, arriba de un árbol' : 'en su nido, arriba de un árbol', bring: 'llevando comida al nido', grab: 'bajando a sacar del agua lo que flota', haul: 'llevando a la orilla lo que sacó del agua, para comerlo en tierra', soar: 'planeando en círculos, mirando el suelo', dive: '¡bajando en picada sobre una presa!', eat: 'comiendo lo que cazó', climb: 'subiendo', lift: 'subiendo con una tortuga en las garras, para soltarla sobre las piedras', drop: 'mirando si se partió el caparazón', home: 'volviendo al nido' }[best.s] ?? 'planeando';
    const own = grid._w ? killText(grid._w, best, best.x, best.y, grid.tickNow ?? 0, true) : '';
    return `<strong>${best.young ? 'Águila joven' : 'Águila'}</strong>${best.s === 'dive' && best.prey?.own ? 'bajando a comer de nuevo de su presa' : doing}${best.fed ? ` · cazó ${best.fed} hoy` : ''}${own ? ` · ${own}` : ''} · Caza patos, conejos, ratones, serpientes y gallinas sueltas; anida en los cerros y las montañas`;
  }
  if (best.k === 'anteater') {
    const doing = best.s === 'dig' ? `escarbando el ${best.hill?.name ?? 'hormiguero'} y lamiendo hormigas` : best.s === 'sleep' ? 'durmiendo hecho un ovillo, tapado con la cola' : best.hill ? `yendo al ${best.hill.name}` : 'paseando con la nariz pegada al suelo';
    return `<strong>Oso hormiguero</strong>${doing} · Come hormigas con su lengua larga y pegajosa; si se come todas, el hormiguero se muere. Duerme de noche`;
  }
  if (best.k === 'swallow') return swallowText(grid, best);
  if (best.k === 'crab' || best.k === 'turtle') return shoreInfo(grid, best);
  if (isJungleBird(best)) return jungleBirdInfo(grid, best);
  if (best.k === 'seaotter') return seaOtterInfo(grid, best);
  if (best.k === 'camazotz') return camazotzInfo(grid, best);
  if (best.k === 'kraken') return krakenInfo(grid, best);
  if (best.k === 'axolotl') return axolotlInfo(grid, best);
  if (best.k === 'octopus') return octopusInfo(grid, best);
  if (isCoral(best)) return coralInfo(grid, best);
  if (isShell(best)) return shellInfo(grid, best);
  if (best.k === 'seal') return sealInfo(grid, best);
  if (best.k === 'penguin') return penguinInfo(grid, best);
  if (best.k === 'orca') return orcaInfo(grid, best);
  if (best.k === 'dragon') return dragonInfo(grid, best);
  if (best.k === 'polar') return polarInfo(grid, best);
  if (best.k === 'scorpion') return scorpionInfo(grid, best);
  if (best.k === 'mole') return moleInfo(grid, best);
  if (best.k === 'hedgehog') return hedgehogInfo(grid, best);
  if (best.k === 'chameleon') return chameleonInfo(grid, best);
  if (best.k === 'lizard') return lizardInfo(grid, best);
  if (best.k === 'sloth') return slothInfo(grid, best);
  if (best.k === 'monkey') return monkeyInfo(grid, best);
  if (best.k === 'jaguar') return jaguarInfo(grid, best);
  if (best.k === 'caiman') return caimanInfo(grid, best);
  if (best.k === 'tortoise') return tortoiseInfo(grid, best);
  if (best.k === 'heron') return `<strong>${best.young ? (best.nest ? 'Pichón de garza' : 'Garza joven') : 'Garza'}</strong>${best.young && best.nest ? 'en el nido arriba del árbol, esperando que los padres traigan ranitas' : heronDoing(best) ?? 'en la orilla'} · Caza peces chicos en la orilla de las lagunas, y también ranas y renacuajos. Duerme y anida arriba de un árbol cerca del agua`;
  if (best.k === 'vulture') return `<strong>${best.young ? 'Pichón de buitre' : 'Buitre'}</strong>${best.young && best.nest ? 'en el nido del risco, esperando que los padres traigan comida' : dozing(best) ? 'durmiendo en su risco' : VULTURE_DOING[best.s] ?? 'planeando'} · Come carroña: limpia los cadáveres antes de que se pudran y se llenen de moscas. Vive en colonia en los riscos`;
  if (best.k === 'shark' && best.s === 'beached') return `<strong>Tiburón ${best.fresh ? 'en agua dulce' : 'varado'}</strong>${best.fresh ? '¡se está ahogando: necesita agua salada, busca el mar!' : '¡coletea en la tierra buscando el mar!'} · Es el mismo tiburón de siempre, fuera de su agua: las branquias solo sacan el aire del agua salada. Si llega al mar sigue su vida; si no, se muere en poco tiempo`;
  if (best.k === 'shark') return `<strong>Tiburón</strong>${best.s === 'feed' ? 'volvió a morder lo que mató, que flota en el agua' : best.s === 'hunt' ? `¡persiguiendo ${SHARK_ATE[best.prey?.id] ?? 'algo que entró al agua'}!` : best.s === 'boat' ? boatText(best) : best._fish ? '¡persiguiendo un pez!' : 'nadando cerca de la costa'} · Come peces, patos, tortugas y todo lo que entra al mar: un animal que nada, o una persona. Al que está armado le tiene más respeto`;
  if (best.k === 'fish') return best.sea ? `<strong>Pez de mar</strong>Saltó cerca de la costa · Los cardúmenes andan por las aguas bajas; a la mañana temprano y al atardecer saltan más`
    : `<strong>Pez</strong>Saltó en el ${lake} · A la mañana temprano y al atardecer saltan más. Los pescadores y las garzas viven de ellos`;
  return null;
}
export const caveBats = (grid, k) => { const c = grid.caves?.[k]; if (!c) return 0; if (!grid.critterState?.batInit?.[k]) return batsOf(c, k); let n = 0; for (const b of onesOf(grid, 'bat')) if (b.k === 'bat' && !b.gone && b.cave === k) n++; return n; };   // los que viven ahí, uno por uno
export function critterCounts(grid) {
  const c = { dragon: 0, duck: 0, duckling: 0, frog: 0, owl: 0, bat: 0, colonies: 0, eagle: 0, vulture: 0, heron: 0, swallow: 0, shark: 0, anteater: 0, scorpion: 0, chameleon: 0, lizard: 0, hedgehog: 0, mole: 0, crab: 0, turtle: 0, tortoise: 0, hatchling: 0, monkey: 0, parrot: 0, toucan: 0, sloth: 0, seal: 0, seaotter: 0, octopus: 0, axolotl: 0, kraken: 0, camazotz: 0, urchin: 0, clam: 0, coral: 0, penguin: 0, polar: 0, piranha: 0, jaguar: 0, caiman: 0, young: 0, whale: 0, calf: 0, orca: 0, krill: 0 };
  for (const x of grid.critters ?? []) {
    if (x.gone) continue;
    if (x.k === 'duck') x.young ? c.duckling++ : c.duck++;
    else if (x.k === 'turtle' && x.young) c.hatchling++;
    else if (x.k === 'whale') { if (x.young) c.calf++; c.whale++; }
    else if (x.k === 'krill') c.krill += krillKgOf(x) / 1000;          // (en toneladas: lo que pesan todos los krill que representa cada individuo)
    else if (x.k === 'pfish') { if (x.sp === PIRANHA) c.piranha++; }
    else if (x.k in c) { c[x.k]++; if (x.young) c.young++; }
  }
  for (const b of grid.critterState?.south ?? []) c.duck++;             // (partidas viejas) los que están en el sur también cuentan
  c.swallow += grid.critterState?.swSouth ?? 0;                        // (las que llegan por primera vez)
  (grid.caves ?? []).forEach((cv, k) => { const n = batsOf(cv, k); c.bat += n; if (n > 0) c.colonies++; });
  return c;
}
// ---- oso hormiguero ----
// Va caminando de hormiguero en hormiguero, escarba con las garras y lame las hormigas con la lengua larga.
// Si se las come todas, el hormiguero se muere. De noche duerme hecho un ovillo, tapado con la cola.
// El de verdad tiene un olfato buenísimo, recorre muchos nidos por día, un rato corto en cada uno, y anda por una zona grande que conoce. Por eso cada uno
// lleva su mapa (o.nests: x, y, cuándo estuvo, y si lo encontró casi vacío) y lo que aprendió arriba del lomo de su madre se lo lleva puesto.
const NESTS = 14, POOR = 2 * TICKS_PER_DAY;
const nestAt = (o, a) => { const N = o.nests; if (N) for (let i = 0; i < N.length; i += 4) if (N[i] === a.x && N[i + 1] === a.y) return i; return -1; };
function noteNest(o, a, tick, poor) {
  const N = (o.nests ??= []), i = nestAt(o, a); if (i >= 0) N.splice(i, 4);
  N.push(a.x, a.y, tick, poor ? 1 : 0); if (N.length > NESTS * 4) N.splice(0, 4);   // el que hace más que no visita es el que olvida
}
// Las hormigas que andan alrededor de uno donde ya estuvo hoy: ese rastro no lleva a nada nuevo.
const been = (o, x, y, tick) => { const N = o.nests; if (N) for (let i = 0; i < N.length; i += 4) if (Math.abs(N[i] - x) < 7 && Math.abs(N[i + 1] - y) < 7 && tick - N[i + 2] < 0.6 * POOR) return true; return false; };
const nestSmell = a => 7 + Math.min(9, a.ants * 0.3);                    // cuantas más hormigas, de más lejos lo huele
// De qué lado se para a escarbar: el más cercano al que se pueda llegar caminando, y por dónde. null: no hay forma.
function wayToHill(grid, o, a) {
  const k = a.x + 0.5 > o.x ? -1 : 1;
  for (const [dx, dy] of [[0.7 * k, 0.7], [-0.7 * k, 0.7], [0, 1.2], [0.9 * k, 0.3]]) {
    const x = a.x + 0.5 + dx, y = a.y + dy; if (!grid.terrainPassable(Math.floor(x), Math.floor(y))) continue;
    const via = groundVia(grid, o.x, o.y, x, y, 4000); if (via) return { x, y, via };
  }
  return null;
}
// Con hambre y sin olor a hormigas: camina derecho hacia donde todavía no estuvo, no da vueltas en el mismo lugar.
function newGround(grid, rng, o) {
  const rivals = onesOf(grid, 'anteater').filter(q => q.k === 'anteater' && q !== o && !q.gone && !q.young && Math.hypot(q.x - o.x, q.y - o.y) < 14);   // vive solo: al que huele cerca, le deja la zona
  const N = o.nests ?? [], to = o.bent ??= rng() * 6.283, all = [];       // o.bent: el rumbo que lleva
  for (let k = 0; k < 14; k++) {
    const a = rng() * 6.283, r = 7 + rng() * 15, x = Math.floor(o.x + Math.cos(a) * r), y = Math.floor(o.y + Math.sin(a) * r);
    if (!grid.inside(x, y) || !grid.terrainPassable(x, y)) continue;
    let s = rng() * 3 - (dislike(grid, 'anteater', o.x, o.y, x, y, o.likes) ? 6 : 0) + Math.cos(a - to) * 5 + r * 0.15;
    for (let i = 0; i < N.length; i += 4) s -= Math.max(0, 10 - Math.hypot(N[i] - x, N[i + 1] - y)) * 0.5;
    for (const q of rivals) s += (Math.min(16, Math.hypot(q.x - x, q.y - y)) - Math.min(16, Math.hypot(q.x - o.x, q.y - o.y))) * 0.35;   // donde ya anda otro, los nidos están lamidos
    all.push([s, x + 0.5, y + 0.6]);
  }
  for (const [, x, y] of all.sort((p, q) => q[0] - p[0]).slice(0, 4)) {
    const via = groundVia(grid, o.x, o.y, x, y, 4000); if (!via) continue;
    o.bent = Math.atan2(y - o.y, x - o.x); o.via = via.length ? via : null; o.tx = x; o.ty = y; return true;
  }
  o.bent = rng() * 6.283; return false;
}
export const liveHills = grid => (grid.anthills ?? []).filter(a => !a.dead);
export function newAnteater(grid, rng, x, y, extra = {}) {
  return being({ k: 'anteater', x, y, z: 0, s: 'walk', t: 0, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, tx: x, ty: y, hill: null, last: null, ate: 0, sex: rng() < 0.5 ? 'M' : 'F', ...extra });
}
function anteaterStep(grid, rng, o, tick, env) {
  if (o.young && o.mom) {                                               // la cría viaja montada en el lomo de la madre
    const m = o.mom;
    if (m.nests && (tick + o.e) % 200 === 0) o.nests = [...m.nests];        // desde el lomo aprende dónde queda cada hormiguero
    if (m.gone) { o.mom = null; o.young = false; o.z = 0; o.s = 'walk'; return null; }   // se quedó huérfana: se las arregla sola (si puede)
    o.face = m.face; o.x = m.x; o.y = m.y + 0.01; o.z = 0.24; o.s = m.s === 'sleep' ? 'sleep' : 'ride';
    return null;
  }
  const night = env.night;
  if (o.s === 'sleep') { if (!bedC(o, night)) { o.s = 'walk'; o.t = 0; } return null; }   // duerme hasta que se le pasa el sueño (el oso hormiguero duerme muchas horas)
  if (bedC(o, night) && o.s !== 'dig') {
    if (o.bed === undefined && !dryBody(grid, o.x, o.y, 0.4)) o.bed = dryNear(grid, o.x, o.y, 0.45, (x, y) => grid.terrainPassable(x, y), 6, 0);   // en la orilla no se acuesta: camina hasta lo seco
    if (o.bed && !move(o, o.bed[0] + 0.5, o.bed[1] + 0.5, 0.012)) { o.s = 'walk'; return null; }
    o.bed = undefined; o.s = 'sleep'; o.t = 60; return null;
  }
  if (o.s === 'dig') {
    const a = o.hill;
    if (!a || a.dead) { o.s = 'walk'; o.hill = null; o.t = 0; return null; }
    a.alarm = tick + 120;                                               // salen todas a defender el nido
    if (tick % 20 === 0) {
      fed(o, 0.04); feedYoung(grid, o, 0.04); o.ate++;
      for (const b of grid.bugs ?? []) if ((b.k === 'ant' || b.k === 'termite') && b.a === a && !b.gone && Math.hypot(b.x - o.x, b.y - o.y) < 1.6 && rng() < 0.5) die(b, 'oso hormiguero');
      const T = a.sp === 'termite';
      if (a.ants < (T ? 12 : 8) * ((o.vf ?? 1) < 0.3 ? 0.5 : 1) && !a.dead) { noteNest(o, a, tick, true); o.s = 'walk'; o.hill = null; o.last = a; o.t = 0; return null; }   // las soldado lo pican: se va y deja la colonia para otro día (muerto de hambre, aguanta más picaduras)
      if (antEaten(a, T ? rng() < 0.4 ? 1 : 0 : rng() < 0.5 ? 1 : 2)) {   // en el termitero saca menos: los soldados tapan las bocas y muerden
        o.s = 'walk'; o.hill = null; o.last = a; o.t = 0;
        return `El oso hormiguero se comió todas las hormigas del ${a.name}: el hormiguero quedó vacío`;
      }
      if (tick % 60 === 0) burst(a.x + 0.5, a.y + 0.6, 'dust');
    }
    if (--o.t <= 0 || (o.vf ?? 0) >= 0.97) { o.s = 'walk'; noteNest(o, a, tick, false); (grid.eth ??= {}).hormigueroCorto = (grid.eth.hormigueroCorto ?? 0) + 1; o.last = a; o.hill = null; o.t = 0; }   // un ratito en cada uno y se va: así nunca los acaba
    return null;
  }
  if (tick % 100 === 53) {                                                // días sin dar con un hormiguero: se va a otra zona
    if (goingHome(o)) { /* va para su bioma: lo sigue homeward */ }
    else if (o.mv) { if ((o.vf ?? 1) > 0.7) settle(o, tick); else if (tick - o.mv.at > 5 * TICKS_PER_DAY) o.mv = null; }
    else if (restless(o, 100)) { setOff(o, tick, rng); o.skip = null; tallyMove(grid, 'hormigueroSeVa'); }
  }
  // caminando: con hambre, al hormiguero más cercano (no el último que visitó); si no, pasea despacio
  // (solo los que conoce: los que ve, los que huele —el hormiguero huele a hormiga desde lejos, más con el viento a favor—
  // y los que recuerda de haber comido ahí)
  if (!o.hill && (o.vf ?? 0.5) < 0.8 && (tick + (o.e ?? 0)) % 10 === 0) {
    let best = null, bd = 90; const hungry = Math.max(0, 0.5 - (o.vf ?? 0.5)) * 2, N = o.nests;
    const sc = (o.scent?.k === 'ant' || o.scent?.k === 'termite') && tick - o.scent.seen < 200 ? o.scent : null, mem = o.mem?.food ?? [];
    for (const a of liveHills(grid)) {
      const raw = Math.hypot(a.x - o.x, a.y - o.y), i = nestAt(o, a);
      const known = i >= 0 || raw < nestSmell(a) || (sc && Math.hypot(sc.x - a.x, sc.y - a.y) < 3) || mem.some(m => Math.abs(m.x - a.x) <= 2 && Math.abs(m.y - a.y) <= 2);
      if (!known) continue;
      const ago = i >= 0 ? tick - N[i + 2] : 1e9;                          // el que visitó hace un rato todavía está alborotado; al que encontró casi vacío le da días para reponerse
      if (i >= 0 && N[i + 3] && ago < ((o.vf ?? 1) < 0.3 ? 0.3 : 1) * POOR) continue;               // ahí no queda casi nada: mejor buscar uno nuevo que ir y venir por un lengüetazo
      const d = raw + (N?.[i + 3] ? 70 * Math.max(0, 1 - ago / POOR) : 28 * Math.max(0, 1 - ago / (0.7 * TICKS_PER_DAY)) * (1 - 0.6 * hungry)) + (o.skip?.has(a) ? 200 : 0);
      if (d < bd) { bd = d; best = a; }
    }
    const way = best && wayToHill(grid, o, best);
    if (way) { o.hill = best; o.tx = way.x; o.ty = way.y; o.via = way.via.length ? way.via : null; }
    else if (best) (o.skip ??= new Set()).add(best);                       // no hay por dónde llegar
    else if (sc && !been(o, sc.x, sc.y, tick) && Math.hypot(o.tx - sc.x, o.ty - sc.y) > 2 && lineDry(grid, o.x, o.y, sc.x, sc.y)) { o.tx = sc.x; o.ty = sc.y; o.via = null; o.t = 120; }   // el olor viene de allá
  }
  if (!o.hill && (goingHome(o) || tick % 50 === 7)) {                     // en un bioma que no es el suyo: se va (habitat.js)
    if (!goingHome(o) || Math.hypot(o.tx - o.x, o.ty - o.y) < 0.4 || (tick % 50 === 7)) { const p = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y)); if (p) { [o.tx, o.ty] = p; o.via = null; o.t = 0; } }
  }
  const v = o.hill || goingHome(o) ? 0.022 : 0.012 + 0.009 * Math.min(1, Math.max(0, 0.65 - (o.vf ?? 1)) * 4);   // el que pasea va despacio; el que busca con hambre, a paso de viaje, con la nariz al piso
  if (o.hill?.dead) { o.hill = null; o.via = null; o.t = 0; o.tx = o.x; o.ty = o.y; }
  const gx = o.via?.length ? o.via[0][0] : o.tx, gy = o.via?.length ? o.via[0][1] : o.ty;   // el camino que rodea el agua, de punto en punto
  const dd = Math.hypot(gx - o.x, gy - o.y) || 1, len = Math.min(0.5, dd), nx = o.x + (gx - o.x) / dd * len, ny = o.y + (gy - o.y) / dd * len;   // mira medio paso adelante
  if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny))) {           // agua en el camino: rodea o prueba otro hormiguero
    if (o.hill) (o.skip ??= new Set()).add(o.hill);
    o.hill = null; o.via = null; o.t = 0; o.tx = o.x; o.ty = o.y;
  }
  if (move(o, gx, gy, v)) {
    if (o.via?.length) { o.via.shift(); if (!o.via.length) o.via = null; return null; }
    if (o.hill) { o.s = 'dig'; o.t = 80 + Math.floor(rng() * 60); o.face = o.hill.x + 0.5 >= o.x ? 1 : -1; return null; }
    if (--o.t <= 0) {
      const far = (o.vf ?? 0.5) < 0.6 ? 26 : 10;                         // con hambre recorre más, buscando el olor
      const on = o.mv && !goingHome(o) ? leg(grid, rng, o, o.mv, 7) : null;               // se va de la zona: siempre para el mismo lado (ai/moving.js)
      if (!on && (o.vf ?? 0.5) < 0.6 && !goingHome(o) && newGround(grid, rng, o)) { o.t = 1; if (rng() < 0.1) o.skip = null; return null; }
      if (on) { [o.tx, o.ty] = on; o.t = 1; return null; }
      for (let k = 0; k < 8; k++) {
        const x = Math.floor(o.x + (rng() - 0.5) * far), y = Math.floor(o.y + (rng() - 0.5) * far);
        if (grid.inside(x, y) && grid.terrainPassable(x, y) && (k > 6 || !dislike(grid, 'anteater', o.x, o.y, x, y, o.likes))) { o.tx = x + 0.5; o.ty = y + 0.6; break; }
      }
      o.t = 40 + Math.floor(rng() * 80);
      if (rng() < 0.1) o.skip = null;                                    // con el tiempo vuelve a probar
    }
  }
  return null;
}

// Herramientas: soltar un águila, un búho, golondrinas o un tiburón donde toca el jugador. Devuelve el texto del aviso.
// La orilla más cercana a (x, y) (para los animales de tierra que se sueltan en el agua: nadan hasta ahí).
export function nearestLand(grid, x, y, ok = (tx, ty) => grid.terrainPassable(tx, ty), reach = 30) {
  for (let r = 0; r <= reach; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const tx = x + dx, ty = y + dy;
    if (grid.inside(tx, ty) && ok(tx, ty)) return [tx, ty];
  }
  return null;
}
export function releaseHunter(grid, kind, x, y, rng = Math.random, w = null) {
  const list = grid.critters ??= [];
  if (kind === 'parrot' || kind === 'toucan') return releaseJungleBird(grid, kind, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'axolotl') return releaseAxolotl(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'octopus') return releaseOctopus(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'seaotter') return releaseSeaOtter(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'coral') return releaseCoral(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'urchin' || kind === 'clam') return releaseShell(grid, kind, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'seal') return releaseSeal(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'penguin') return releasePenguin(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'orca') return releaseOrca(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'dragon') return releaseDragon(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'polar') return releasePolar(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'sloth') return releaseSloth(grid, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'heron') return releaseHeron(grid, list, x, y, rng, grid.tickNow ?? 0);
  if (kind === 'whale' || kind === 'krill') { grid.critterState ??= newCritterState(); return releaseSea(grid, kind, x, y, rng, grid.tickNow ?? 0); }
  // aparece justo donde se tocó: del agua sale nadando (flood.js); de la lava, la cumbre o un muro, caminando (anywhere.js)
  const swam = { lava: '. ¡Cayó en la lava!', water: '. Cayó al agua: nada hacia la orilla', out: '. Busca por dónde bajar' }[landedOn(grid, x, y)] ?? '', many = swam.replace('Cayó', 'Cayeron').replace('nada ', 'nadan ').replace('Busca ', 'Buscan ');
  grid.critterState ??= newCritterState();
  if (kind === 'chameleon') return releaseChameleon(grid, x, y, rng, grid.tickNow ?? 0, swam);
  if (kind === 'lizard') return releaseLizard(grid, x, y, rng, grid.tickNow ?? 0, swam);
  if (kind === 'hedgehog') return releaseHedgehog(grid, x, y, rng, grid.tickNow ?? 0, swam);
  if (kind === 'mole') return releaseMole(grid, x, y, rng, grid.tickNow ?? 0, swam);
  if (kind === 'scorpion') return releaseScorpion(grid, x, y, rng, grid.tickNow ?? 0, swam);
  if (kind === 'eagle' || kind === 'owl') {
    const taken = new Set(list.filter(c => c.k === kind && !c.gone).map(c => c.home));
    let home = -1, bd = 61;
    for (let dy = -60; dy <= 60; dy++) for (let dx = -60; dx <= 60; dx++) {
      const tx = x + dx, ty = y + dy, i = ty * grid.w + tx, d = Math.hypot(dx, dy);
      if (grid.inside(tx, ty) && d < bd && owlTree(grid, i) && !taken.has(i)) { bd = d; home = i; }
    }
    if (home < 0) for (let i = 0, bd2 = Infinity; i < grid.w * grid.h; i++) {   // lejos de todo árbol: vuela hasta el más cercano del mapa
      if (taken.has(i) || !owlTree(grid, i)) continue;
      const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y); if (d < bd2) { bd2 = d; home = i; }
    }
    if (home < 0) return kind === 'eagle' ? 'El águila anida en un árbol alto: en este mapa no queda ninguno libre' : 'El búho vive en un árbol: en este mapa no queda ninguno libre';
    const [px, py, pz] = perchOf(grid, home), sx = x + 0.5, sy = y + 0.5, near = Math.hypot(px - sx, py - sy) < 1.5;
    const fly = { x: sx, y: sy, z: 0.3, s: 'home', tx: px, ty: py, tz: pz, face: px >= sx ? 1 : -1 };   // aparece donde se tocó y vuela a su árbol
    const sex = rng() < 0.5 ? 'M' : 'F';
    if (kind === 'eagle') { list.push(being({ k: 'eagle', home, sex, x: px, y: py, z: pz, s: 'nest', t: 0, face: 1, ph: rng() * 6, cx: px, cy: py, a: 0, fed: 0, day: -1, born: grid.tickNow ?? 0, ...fly })); return 'Un águila hizo su nido: de día sale a planear y caza patos, conejos, ratones, serpientes y gallinas sueltas'; }
    list.push(being({ k: 'owl', home, sex, x: px, y: py, z: pz, s: 'roost', t: 0, face: rng() < 0.5 ? -1 : 1, lag: rng() * 0.6, hootAt: 0, ph: rng() * 6, born: grid.tickNow ?? 0, ...fly }));
    return 'Un búho se instaló en el árbol: de día duerme y de noche caza ratones, conejos y murciélagos';
  }
  if (kind === 'vulture') {
    const home = cliffHome(grid, rng, [x, y]);
    if (home < 0) return 'Los buitres anidan en los riscos de la montaña: en este mapa no hay montañas';
    const sex = rng() < 0.5 ? 'M' : 'F', [px, py, pz] = cliffPerch(grid, home, sex === 'F');
    list.push(raptor('vulture', home, sex, grid, rng, grid.tickNow ?? 0, { x: x + 0.5, y: y + 0.5, z: 0.3, s: 'home', tx: px, ty: py, tz: pz }));
    return 'Un buitre: vuela a un risco de la montaña y de día planea buscando cadáveres para comer';
  }
  if (kind === 'swallow') {
    if (!releaseSwallows(grid, w, rng, list, x, y)) return 'Las golondrinas no encontraron dónde hacer el nido';
    return 'Llegó una pareja de golondrinas: hace su nido de barro bajo un alero (o en las rocas) y caza moscas, mariposas, abejas y saltamontes al vuelo';
  }
  if (kind === 'tortoise') return releaseTortoise(grid, list, x, y, rng, grid.tickNow ?? 0, swam);
  if (kind === 'anteater') {
    list.push(newAnteater(grid, rng, x + 0.5, y + 0.6, { out: 1 }));
    return (liveHills(grid).length ? 'Un oso hormiguero: va de hormiguero en hormiguero comiéndose las hormigas' : 'Un oso hormiguero... pero no hay hormigueros: si no encuentra hormigas, se va a morir de hambre') + swam;
  }
  if (kind === 'shark') {
    const sea = grid.lakes?.find(L => L.sea);
    if (!sea) return 'Los tiburones viven en el mar: en este mapa no hay mar';
    const set = coastOf(grid, sea).set;
    let at = -1;
    const here = tileI(grid, x + 0.5, y + 0.5), hk = here >= 0 ? grid.lakeId?.[here] ?? -1 : -1;
    if (here < 0) return '';
    if (hk < 0 || !grid.lakeWet[here] || !grid.lakes[hk].sea) {         // en tierra o en agua dulce: es un tiburón como cualquiera, pero varado
      const fresh = hk >= 0 && !!grid.lakeWet[here];
      list.push(newShark(sea, x + 0.3 + rng() * 0.4, y + 0.4 + rng() * 0.4, rng() < 0.5 ? 'M' : 'F', rng, { born: grid.tickNow ?? 0, s: 'beached', fresh, out: 0 }));
      return fresh ? `Los tiburones son del mar: en el agua dulce del ${grid.lakes[hk].name} se ahoga si no llega al mar`
        : '¡Un tiburón en tierra firme! Sin agua no puede respirar: coletea buscando el mar; si no lo alcanza, se muere';
    }
    if (here >= 0 && grid.lakeId?.[here] === sea.id && grid.lakeWet[here]) at = here;                 // en el mar: justo donde se tocó
    for (let r = 0; r <= 40 && at < 0; r++) for (let dy = -r; dy <= r && at < 0; dy++) for (let dx = -r; dx <= r; dx++) { const i = tileI(grid, x + dx + 0.5, y + dy + 0.5); if (set.has(i)) { at = i; break; } }
    if (at < 0) return 'El tiburón va en el mar, cerca de la costa';
    const sx = at % grid.w + 0.5, sy = ((at / grid.w) | 0) + 0.5;
    list.push(newShark(sea, sx, sy, rng() < 0.5 ? 'M' : 'F', rng, { born: grid.tickNow ?? 0 }));
    return 'Un tiburón en la costa: come peces y algún pato del mar cuando hay muchos';
  }
  if (kind === 'crab') {                                                // unos cangrejos en la playa más cercana
    const bt = beachOf(grid).tiles;
    if (!bt.length) return 'Los cangrejos viven en las playas junto al mar: en este mapa no hay playa';
    let best = -1, bd = Infinity;
    for (const i of bt) { const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y); if (d < bd) { bd = d; best = i; } }
    const land = bd >= 1.5;                                             // lejos de la playa: aparecen donde se tocó y van solos hasta la arena
    for (let k = 0; k < 4; k++) {
      const j = bt.filter(i => Math.hypot(i % grid.w - best % grid.w, ((i / grid.w) | 0) - ((best / grid.w) | 0)) < 4);
      const c = newCrab(grid, j[Math.floor(rng() * j.length)] ?? best, rng, { s: 'pick', t: 30, sex: k % 2 ? 'F' : 'M', born: (grid.tickNow ?? 0) - YEAR });
      if (land) { c.x = x + 0.2 + rng() * 0.6; c.y = y + 0.3 + rng() * 0.6; c.s = 'home'; c.v = 0.05; c.out = 1; }
      list.push(c);
    }
    return land ? swam ? `Cuatro cangrejos${many}` : 'Cuatro cangrejos: caminan de costado hasta la playa más cercana para cavar sus cuevas en la arena' : 'Cuatro cangrejos cavaron sus cuevas en la playa: salen al atardecer y de noche';
  }
  if (kind === 'turtle') {
    const sea = grid.lakes?.find(L => L.sea);
    if (!sea) return 'Las tortugas marinas viven en el mar: en este mapa no hay mar';
    const set = coastOf(grid, sea).set; let at = -1;
    for (let r = 0; r <= Math.max(grid.w, grid.h) && at < 0; r++) for (let dy = -r; dy <= r && at < 0; dy++) for (let dx = -r; dx <= r; dx++) { const i = tileI(grid, x + dx + 0.5, y + dy + 0.5); if (set.has(i)) { at = i; break; } }
    if (at < 0) return 'Las tortugas marinas nadan en el mar, cerca de la costa';
    const land = at !== y * grid.w + x;                                 // lejos de la costa: aparecen donde se tocó y van solas hasta ahí
    for (const sex of ['F', 'M']) {
      const t = newTurtle(grid, at % grid.w + 0.5 + (sex === 'M' ? 0.8 : 0), ((at / grid.w) | 0) + 0.5, sex, rng, { born: (grid.tickNow ?? 0) - YEAR * 6, lastNest: -9 });
      if (land) { t.tx = t.x; t.ty = t.y; t.x = x + 0.5 + (sex === 'M' ? 0.9 : 0); t.y = y + 0.6; t.face = t.tx >= t.x ? 1 : -1; t.s = 'back'; t.v = 0.012; t.out = 1; }
      list.push(t);
    }
    if (land && swam) return seaWet(grid, x + 0.5, y + 0.5) ? 'Una pareja de tortugas marinas mar adentro: nadan hacia la costa' : `Una pareja de tortugas marinas${many.replace(': nadan hacia la orilla', ' dulce: van a buscar el mar')}`;
    if (land) return 'Una pareja de tortugas marinas: se arrastran hasta el mar. Cada dos o tres años, de noche, la hembra vuelve a la playa a poner sus huevos';
    return beachOf(grid).tiles.length ? 'Una pareja de tortugas marinas: cada dos o tres años, de noche, la hembra sale a la playa a poner sus huevos' : 'Una pareja de tortugas marinas... pero no hay playa de arena donde poner los huevos';
  }
  if (kind === 'caiman') {
    const on = landedOn(grid, x, y), txt = releaseCaiman(grid, rng, list, x, y);
    return on === 'lava' ? 'Un cocodrilo. ¡Cayó en la lava!' : seaWet(grid, x + 0.5, y + 0.5) ? 'Un cocodrilo en el mar: nada hasta el agua dulce más cercana' : txt;
  }
  if (kind === 'jaguar') {
    list.push(newJaguar(rng, x + 0.5, y + 0.6, { out: 1, born: (grid.tickNow ?? 0) - YEAR * 3 }));
    return 'Un jaguar: de día descansa en una rama y al atardecer sale a cazar monos, ciervos, jabalíes y conejos' + swam;
  }
  if (kind === 'monkey') {                                              // un mono: aparece en el piso y camina hasta los árboles
    const cs = grid.critterState, mk = list.filter(c => c.k === 'monkey' && !c.gone);
    let T = null, td = 26;                                              // se une a la tropa más cercana, si hay una
    for (const q of cs.troops ?? []) { const d = Math.hypot(q.x - x, q.y - y); if (d < td && mk.filter(c => c.troop === q.id).length < 16) { td = d; T = q; } }
    let home = -1, bd = 31;
    const cx = T ? Math.floor(T.x) : x, cy = T ? Math.floor(T.y) : y;
    for (let dy = -30; dy <= 30; dy++) for (let dx = -30; dx <= 30; dx++) {
      const tx = cx + dx, ty = cy + dy, i = ty * grid.w + tx, d = Math.hypot(dx, dy);
      if (ty >= 3 && grid.inside(tx, ty) && d < bd && owlTree(grid, i)) { bd = d; home = i; }
    }
    if (home < 0) for (let i = 0, bd2 = Infinity; i < grid.w * grid.h; i++) {   // lejos de todo bosque: camina hasta el árbol más cercano del mapa
      if (i / grid.w < 3 || !owlTree(grid, i)) continue;
      const d = Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y); if (d < bd2) { bd2 = d; home = i; }
    }
    if (home < 0) return 'Los monos viven en los árboles: en este mapa no hay ningún árbol';
    let fresh = false;
    if (!T) {
      const id = (cs.troopNext ??= 1); cs.troopNext++; fresh = true;
      T = { id, name: ['del Río', 'del Barranco', 'de la Higuera', 'del Claro', 'de las Lianas'][id % 5], x: home % grid.w + 0.5, y: ((home / grid.w) | 0) + 0.5, t: 0, sleep: null };
      T.hx = T.x; T.hy = T.y; (cs.troops ??= []).push(T);
    }
    const mates = mk.filter(c => c.troop === T.id && !c.young), males = mates.filter(c => c.sex === 'M').length;
    const sex = mates.length ? (males <= mates.length - males ? 'M' : 'F') : (rng() < 0.5 ? 'M' : 'F');   // equilibra la tropa
    const m = newMonkey(rng, T.id, x + 0.5, y + 0.6, 0, { out: 1, sex, born: (grid.tickNow ?? 0) - YEAR * 3 });
    m.s = 'walk'; m.goal = home; m.tx = home % grid.w + 0.5; m.ty = ((home / grid.w) | 0) + 0.7; m.tz = 0; m.face = m.tx >= m.x ? 1 : -1;
    list.push(m);
    const who = sex === 'F' ? 'Una mona' : 'Un mono';
    if (swam) return `${who}${fresh ? ` de la nueva Tropa ${T.name}` : ` de la Tropa ${T.name}`}${swam}`;
    return fresh ? `${who} de la nueva Tropa ${T.name}: camina hasta los árboles. Con más monos (machos y hembras) la tropa crece`
      : `${who} se une a la Tropa ${T.name}: camina hasta sus árboles`;
  }
  return '';
}
// Peces: en un lago se suman a sus peces (hasta lo que el lago puede alimentar); en el mar, al cardumen de la costa.
// En tierra (o en el barro de un lago seco) quedan varados y se mueren por falta de agua, igual que un tiburón.
export function newStranded(rng, what, x, y, extra = {}) {
  return being({ k: 'stranded', what, x: x + 0.3 + rng() * 0.4, y: y + 0.4 + rng() * 0.4, z: 0, t: what === 'shark' ? 420 : 160 + Math.floor(rng() * 80), dead: false, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, ...extra });
}
function strandedStep(grid, o, tick) {
  if (!o.dead && o.what === 'shark') {                                  // (partidas viejas) el varado vivo es un tiburón como cualquiera
    const sea = grid.lakes?.find(L => L.sea);
    if (sea) { Object.assign(o, { k: 'shark', L: sea.id, s: 'beached', out: Math.max(0, (o.t0 ?? 420) - o.t), fedAt: -1e9, hx: o.face ?? 1, hy: 0, tx: o.x, ty: o.y }); o.what = undefined; return; }
  }
  if (o.dead && o.what === 'whale') whaleBody(grid, o, tick);           // la ballena muerta: carne para los carroñeros (whales.js)
  o.t0 ??= o.t;
  if (!o.dead) { o.vh = Math.max(0, o.t / o.t0); o.vw = o.fresh ? 1 : o.vh; o.ve = Math.max(0, o.vh - 0.1); if (tick % 20 === 0) o.look = { x: o.x + (Math.random() - 0.5) * 3, y: o.y + (Math.random() - 0.5) * 2, until: tick + 20 }; }   // se le va la vida; mira para todos lados buscando el agua
  if (--o.t > 0) return;
  if (o.dead) { o.gone = true; return; }
  die(o, o.fresh ? 'agua dulce' : 'fuera del agua');                    // su muerte, como la de cualquier animal
  grid.critters.push(being({ k: 'stranded', what: o.what, x: o.x, y: o.y, z: 0, t: o.what === 'shark' ? 3600 : 900, dead: true, fresh: o.fresh, face: o.face, ph: o.ph }));   // el cuerpo queda ahí un rato
  if (o.what === 'shark') say(grid, 'stranded', tick, 200, o.x, o.y - 1, o.fresh ? 'El tiburón se ahogó en el agua dulce' : 'El tiburón se murió fuera del agua', '#d8e0ea');
}
// Pirañas: un cardumen chico, en el agua que se tocó (o coleteando en la orilla, como cualquier pez).
export function releasePiranhas(grid, x, y, rng = Math.random) {
  grid.critterState ??= newCritterState();
  const i = tileI(grid, x + 0.5, y + 0.5), k = i >= 0 ? grid.lakeId?.[i] ?? -1 : -1; if (i < 0) return '';
  if (k >= 0 && grid.lakeWet[i] && !grid.lakes[k].sea) { addPondFish(grid, grid.lakes[k], x + 0.5, y + 0.5, 4, rng, PIRANHA); return `Cuatro pirañas en el ${grid.lakes[k].name}: comen sobre todo lo que se muere en el agua`; }
  let L = null, bd = 1e9;
  for (const l of grid.lakes ?? []) for (const j of l.tiles ?? []) { const d = Math.hypot(j % grid.w - x, ((j / grid.w) | 0) - y); if (d < bd) { bd = d; L = l; } }
  if (!L) return 'Pirañas en tierra firme... pero en este mapa no hay agua: no tienen dónde vivir';
  const wet = k >= 0 && grid.lakeWet[i];
  for (let q = 0; q < 4; q++) grid.critters.push(newPondFish(L, x + 0.3 + rng() * 0.4, y + 0.3 + rng() * 0.4, PIRANHA, q % 2 ? 'M' : 'F', rng, { sz: 0.8 + rng() * 0.2, s: wet ? 'swim' : 'flop' }));
  if (wet) return 'Pirañas en el mar: son de agua dulce, ahí no aguantan mucho';
  return landedOn(grid, x, y) === 'lava' ? '¡Pirañas en la lava! No duran nada' : 'Pirañas en tierra firme: coletean buscando el agua; si no la alcanzan, se mueren';
}
const SEA_SP = [2, 6, 4, 7, 3, 9, 8], LAKE_SP = [0, 10, 11, 1];                 // en qué orden salen al soltarlos
export function releaseFish(grid, x, y, rng = Math.random) {
  const list = grid.critters ??= [];
  grid.critterState ??= newCritterState();
  const i = tileI(grid, x + 0.5, y + 0.5);
  if (i < 0) return '';
  const k = grid.lakeId?.[i] ?? -1;
  if (k >= 0 && grid.lakeWet[i]) {
    const L = grid.lakes[k], cs = grid.critterState;
    if (L.sea) {
      cs.seaFish = Math.min(1, (cs.seaFish ?? 0.85) + 0.05);
      const sp = SEA_SP[(cs.relSea = (cs.relSea ?? -1) + 1) % SEA_SP.length], n = [MERO, LENGUADO].includes(sp) ? 2 : 5;   // cada vez, la especie que sigue; un cardumen de verdad, justo donde se tocó
      for (let q = 0; q < n; q++) list.push(newPondFish(L, x + 0.2 + rng() * 0.6, y + 0.2 + rng() * 0.6, sp, q % 2 ? 'M' : 'F', rng, { sz: q < 2 ? 0.97 : 0.75 + rng() * 0.25 }));
      return `${n} ${kindsName(FISH_ID[sp]).replace(/^l[ao]s /, '')} en el mar. Tocá de nuevo y sale otra especie`;
    }
    const cap = fishCap(L);
    const full = L.fish >= cap, n = full ? 3 : Math.min(6, Math.ceil(cap - L.fish)), sp = LAKE_SP[(cs.relLake = (cs.relLake ?? -1) + 1) % LAKE_SP.length]; addPondFish(grid, L, x + 0.5, y + 0.5, n, rng, sp);
    return `${n === 1 ? `Un ${FOODWEB[FISH_ID[sp]].name.toLowerCase()}` .replace(/^Un (carpa|trucha)/, 'Una $1') : `${n} ${kindsName(FISH_ID[sp]).replace(/^l[ao]s /, '')}`} en el ${L.name}: ${full ? 'ya había muchos, así que la comida no va a alcanzar para todos' : 'si hay macho y hembra, ponen huevos y la población crece'}`;
  }
  let L = null, bd = 1e9;                                               // son peces de verdad, de los del lago más cercano, coleteando
  for (const l of grid.lakes ?? []) for (const j of l.tiles ?? []) { const d = Math.hypot(j % grid.w - x, ((j / grid.w) | 0) - y); if (d < bd) { bd = d; L = l; } }
  if (!L) return 'Peces en tierra firme... pero en este mapa no hay agua: no tienen dónde vivir';
  for (let q = 0; q < 3; q++) grid.critters.push(newPondFish(L, x + 0.3 + rng() * 0.4, y + 0.3 + rng() * 0.4, L.sea ? SEA_SP[Math.floor(rng() * SEA_SP.length)] : LAKE_SP[Math.floor(rng() * LAKE_SP.length)], q % 2 ? 'M' : 'F', rng, { sz: 0.8 + rng() * 0.2, s: 'flop' }));
  if (landedOn(grid, x, y) === 'lava') return '¡Peces en la lava! No duran nada';
  return 'Peces en tierra firme: coletean buscando el agua; si no la alcanzan, se mueren';
}
// Herramientas: soltar una pareja de patos en un lago, o ranas en una orilla. Devuelve el texto para el aviso.
// Patos y ranas soltados con la herramienta: aparecen justo donde se tocó. Si ahí no hay agua, van solos al lago más cercano
// (los patos volando, las ranas a los saltos).
export function releaseCritters(grid, kind, x, y, rng = Math.random) {
  const list = grid.critters ??= [];
  grid.critterState ??= newCritterState();
  const okWater = i => { const k = grid.lakeId?.[i] ?? -1; return k >= 0 && grid.lakeWet[i] && (kind === 'duck' ? !grid.lakes[k].sea || coastOf(grid, grid.lakes[k]).set.has(i) : !grid.lakes[k].sea); };
  let L = null, at = null;
  const R = Math.max(grid.w, grid.h);
  for (let r = 0; r <= R && !L; r++) for (let dy = -r; dy <= r && !L; dy++) for (let dx = -r; dx <= r && !L; dx++) {   // el agua más cercana a donde se tocó
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const i = tileI(grid, x + dx + 0.5, y + dy + 0.5);
    if (i >= 0 && okWater(i)) { L = grid.lakes[grid.lakeId[i]]; at = [x + dx + 0.5, y + dy + 0.5]; }
  }
  if (!L) return kind === 'duck' ? 'En este mapa no hay agua para los patos' : 'En este mapa no hay lagos ni estanques para las ranas';
  const tx = x + 0.5, ty = y + 0.5, inWater = at[0] === tx && at[1] === ty;
  if (kind === 'duck') {
    for (const sex of ['M', 'F']) {
      const sx = tx + (rng() - 0.5) * 0.6, sy = ty + (rng() - 0.5) * 0.4;
      if (inWater) { list.push(newDuck(L, sx, sy, sex, rng)); continue; }
      const p = waterNear(grid, L, at[0], at[1], 2, rng) ?? at, d = Math.hypot(p[0] - sx, p[1] - sy);
      list.push(newDuck(L, sx, sy, sex, rng, { s: 'fly', p: 0, sx, sy, tx: p[0], ty: p[1], z: 0, z0: 0, hz: 0.6 + Math.min(1.5, d * 0.05), dur: Math.max(30, Math.round(d * 12)) }));
    }
    return inWater ? `Una pareja de patos ${L.sea ? 'en la costa del mar' : `en el ${L.name}`}. Si los asustan, levantan vuelo` : `Una pareja de patos: se van volando ${L.sea ? 'al mar' : `al ${L.name}`}`;
  }
  for (let k = 0; k < 3; k++) {
    const fx = tx + (rng() - 0.5) * 0.8, fy = ty + (rng() - 0.5) * 0.6;
    list.push(newFrog(L, fx, fy, k === 1 ? 'F' : k === 2 ? (rng() < 0.5 ? 'M' : 'F') : 'M', rng, { out: 1, t: 10 + Math.floor(rng() * 30), face: at[0] >= fx ? 1 : -1 }));
  }
  if (landedOn(grid, x, y) === 'lava') return 'Unas ranas. ¡Cayeron en la lava!';
  return Math.hypot(at[0] - tx, at[1] - ty) < 2 ? `Ranas en la orilla del ${L.name}: de noche y con lluvia croan` : `Unas ranas: van a los saltos hasta el ${L.name}`;
}

// ---- águilas ----
// Anidan en un árbol alto de las colinas o la montaña. De día planean en círculos altos y, una o dos veces por día, bajan
// en picada sobre un pato, un ratón, un conejo, una gallina salvaje o una serpiente. Solo cazan lo que abunda.
const EAGLE_BIO = new Set([B.hills, B.mountain]);                      // colinas y montaña
export function eagleHome(grid, rng, taken) {
  for (let k = 0; k < 120; k++) {
    const x = Math.floor(rng() * grid.w), y = 3 + Math.floor(rng() * (grid.h - 3)), i = y * grid.w + x;
    if (!strong(grid, i) || taken.has(i)) continue;
    if ((!EAGLE_BIO.has(grid.map.bio[i]) && k < 70) || (k < 110 && WORTH[rate('eagle', grid.map.bio[i])] < 2)) continue;          // si no hay colinas con árboles, cualquier árbol alto
    let built = false;
    for (let dy = -4; dy <= 4 && !built; dy++) for (let dx = -4; dx <= 4; dx++) if (grid.inside(x + dx, y + dy) && grid.built[(y + dy) * grid.w + x + dx]) { built = true; break; }
    if (!built) return i;
  }
  return -1;
}
// Presas al alcance del águila: lo que ve desde el aire (patos que no vuelan, animales chicos afuera). No sabe cuántos hay
// de cada uno en la isla: elige entre lo que ve, según lo que le gusta y lo que le viene saliendo bien. Si una presa se le
// escapa una y otra vez, la deja de lado y prueba con otra; lo que escasea, de por sí lo ve poco.
// La suricata que escarba con su grupo tiene ojos de más: si hay un centinela cerca, el grito llega antes que las garras y se mete en el pozo. Sola, no.
function katOdds(w, e) {
  const p = w.get(e, 'Position'); let pals = 0;
  for (const o of w.query('Species', 'Brain', 'Position', 'Health')) {
    if (o === e || w.get(o, 'Species').id !== 'meerkat') continue;
    const b = w.get(o, 'Brain'), q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y); if (b.asleep || b.inDen || d > 11) continue;
    if (b.job?.type === 'Sentinel') return 0.08;
    if (d < 8) pals++;
  }
  return pals >= 2 ? 0.16 : pals ? 0.24 : 0.35;
}
const EAGLE_PREY = new Set(['meerkat', 'mouse', 'rabbit', 'chicken', 'snake', 'viper', 'cobra']);
function eaglePrey(grid, env, e) {
  const out = [];
  for (const c of grid.critters) {
    if (c.gone) continue;
    if (c.k === 'duck' && !c.flock && c.z < 0.3) out.push({ c, id: 'duck', x: c.x, y: c.y });
    else if (c.k === 'crab') { if (crabOut(c)) out.push({ c, id: 'crab', x: c.x, y: c.y }); }
    else if (c.k === 'turtle' && c.young && c.s === 'run') out.push({ c, id: 'hatchling', x: c.x, y: c.y });
    else if (c.k === 'tortoise' && c.s !== 'hib' && c.s !== 'carried' && c.s !== 'fall' && (c.sz ?? 1) < 0.9 && (e.vf ?? 1) < ((c.sz ?? 1) < 0.45 ? 0.8 : 0.5)) out.push({ c, id: 'tortoise', x: c.x, y: c.y });   // las grandes pesan demasiado
    else if (c.k === 'frog' && c.s === 'sit' && !c.young) out.push({ c, id: 'frog', x: c.x, y: c.y });
    else if (c.k === 'monkey' && !c.mom) { if (c.young || c.z < 0.3) out.push({ c, id: 'monkey', x: c.x, y: c.y }); }   // los chicos y los que bajaron al suelo
    else if (isJungleBird(c) && !c.nest && !c.sit && c.s !== 'fly' && c.s !== 'flee') out.push({ c, id: c.k, x: c.x, y: c.y });   // los que están posados, distraídos
    else if (c.k === 'seaotter' && c.young && c.s === 'wait') out.push({ c, id: 'seaotter', x: c.x, y: c.y });   // la cría que quedó flotando sola
    else if (c.k === 'penguin' && c.young && !c.sea && c.s !== 'nest') out.push({ c, id: 'penguin', x: c.x, y: c.y });   // un pichón que se alejó de los grandes
    else if (c.k === 'sloth' && !c.mom && (c.s === 'move' || c.s === 'down' || c.s === 'poo' || c.s === 'lost' || Math.hypot(c.x - e.x, c.y - e.y) < 3.5)) out.push({ c, id: 'sloth', x: c.x, y: c.y });   // quieto y verde, solo lo ve de cerca
    else if (c.k === 'caiman' && c.young && (c.s === 'bask' || c.s === 'climb' || c.s === 'trek' || !c.mom)) out.push({ c, id: 'caiman', x: c.x, y: c.y });   // los cocodrilitos: casi todos se los comen
    else if (c.k === 'lizard' && c.s !== 'den' && Math.hypot(c.x - e.x, c.y - e.y) < 9) out.push({ c, id: 'lizard', x: c.x, y: c.y });   // la que está al sol, si pasa cerca
    else if (c.k === 'owl' && !c.young && c.s === 'roost' && Math.hypot(c.x - e.x, c.y - e.y) < 4) out.push({ c, id: 'owl', x: c.x, y: c.y });   // de día, el búho duerme pegado al tronco y del color de la corteza: el águila solo lo descubre de cerca
  }
  const w = env.w;
  if (w) for (const q of w.query('Species', 'Position', 'Health')) {
    const id = w.get(q, 'Species').id;
    if (!EAGLE_PREY.has(id) || w.has(q, 'Livestock') || w.get(q, 'Brain')?.inDen) continue;
    if (hidden(w, q, env.tick)) continue;                                // arisco y quieto bajo un arbusto: no lo ve
    const p = w.get(q, 'Position'); out.push({ q, id, x: p.x, y: p.y });
  }
  const hungry = (e.vf ?? 1) < 0.5;
  let best = null, bd = hungry ? 32 : 22;
  for (const p of out) {
    const tid = p.id === 'hatchling' ? 'turtle' : p.id, like = taste(e, tid); if (like <= 0) continue;
    if (p.id !== 'owl' && (p.c?.z ?? 0) < 0.5 && underCanopy(p.x, p.y)) continue;   // debajo de la copa de un árbol, desde el cielo no se lo ve (world/view.js)
    const r = e.learn?.hunt?.[p.id];
    if (r && r[0] >= 4 && r[1] === 0 && !hungry) continue;              // se le escapó cada vez: lleno, ni lo intenta
    if (shunned(e, tid, env.tick, (e.vf ?? 1) < 0.15)) { passedBy(e, tid, env.tick); continue; }   // lo lastimó uno de esos (el búho con las garras, la víbora)
    const worth = hungry ? 0.55 + 0.75 * mealFrac('eagle', tid, p.id === 'hatchling' ? 0.01 : p.c?.sz ?? 1) : 1, slips = e.slip === p.id ? 1 + 0.6 * Math.min(5, e.slips ?? 0) : 1;   // con hambre, una rana no paga la bajada como un pato; y si los patos se le escapan seguido, prueba con otra cosa
    const d = fearCost(e, tid, env.tick) * Math.hypot(p.x - e.x, p.y - e.y) * (1.3 - huntSkill(e, p.id)) / like / worth * slips;   // lo que mejor le sale cazar y lo que más le gusta
    if (d < bd) { bd = d; best = p; }
  }
  const weak = (e.vf ?? 1) < 0.3 || hungry && (e.flops ?? 0) >= 2; if (weak && best) bd *= 1.6;   // débil, o cansada de fallar, prefiere la carne que no se escapa aunque quede algo más lejos
  if ((weak || !best && hungry) && w) for (const q of w.query('Carcass', 'Position')) {   // con hambre baja a la carroña (cuando falta caza es lo que más come)
    if (w.get(q, 'Carcass').meat <= 3 || blockedFrom(e, q, env.tick) || !canReach(grid, w, 'eagle', q) || (!seenFromSky(w.get(q, 'Carcass')) && e.kill?.kid !== w.get(q, 'Carcass').kid)) continue;   // tapada: no la ve (salvo la suya)
    const p = w.get(q, 'Position'), d = Math.hypot(p.x - e.x, p.y - e.y);
    if (d < bd) { bd = d; best = { q, id: 'carrion', x: p.x, y: p.y }; }
  }
  if (hungry && (!best || best.id !== 'carrion' && (e.slips ?? 0) % 2)) {   // si no hay, o lo último se le escapó, baja a pescar a un lago o al mar
    const wt = nearestWater(grid, Math.floor(e.x), Math.floor(e.y), 30), L = wt && drinkableNear(grid, wt[0], wt[1]);
    let f = null, fd = 6;                                               // un pez de verdad, que nade en el agua baja (de lo hondo no lo ve)
    if (L) for (const c of onesOf(grid, 'pfish')) if (c.k === 'pfish' && !c.gone && c.L === L.id && (c.sz ?? 1) >= 0.4 && !c.hide && grid.lakeRank[Math.floor(c.y) * grid.w + Math.floor(c.x)] <= 2) { const d = Math.hypot(c.x - wt[0], c.y - wt[1]); if (d < fd) { fd = d; f = c; } }
    if (f) best = { c: f, id: 'fish', x: f.x, y: f.y };
    else {                                                              // si no, un pez de verdad del mar, cerca de la costa
      const sea = grid.lakes.find(l => l.sea); let bd2 = 30;
      if (sea) for (const c of onesOf(grid, 'pfish')) if (c.k === 'pfish' && !c.gone && c.L === sea.id && !c.hide) { const d = Math.hypot(c.x - e.x, c.y - e.y); if (d < bd2) { bd2 = d; best = { c, id: 'fish', x: c.x, y: c.y }; } }
    }
  }
  return best;
}
const EAGLE_ATE = { meerkat: 'una suricata', penguin: 'un pichón de pingüino', seaotter: 'una cría de nutria marina', parrot: 'un loro', toucan: 'un tucán', sloth: 'un perezoso', caiman: 'un cocodrilito', owl: 'un búho', frog: 'una rana', duck: 'un pato', mouse: 'un ratón', rabbit: 'un conejo', chicken: 'una gallina salvaje', snake: 'una culebra', viper: 'una víbora', cobra: 'una cobra', fish: 'un pez', crab: 'un cangrejo', hatchling: 'una tortuguita', tortoise: 'una tortuga de tierra', monkey: 'un mono', carrion: 'carroña' };
// Las piedras más cercanas (para soltar ahí a la tortuga), o null.
function rockNear(grid, x, y, r) {
  let best = null, bd = r;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = Math.floor(x) + dx, ty = Math.floor(y) + dy, d = Math.hypot(dx, dy);
    if (d >= bd || !grid.inside(tx, ty) || !rocky(grid, ty * grid.w + tx) || !grid.terrainPassable(tx, ty)) continue;
    bd = d; best = [tx + 0.5, ty + 0.5];
  }
  return best;
}
// El búho o el águila con el árbol en un bioma que no es el suyo (la nieve, el desierto): se muda, con su pareja, a uno que sí.
function nestAway(grid, rng, o, tick) {
  if (o.young || o.eggs || o.mate?.eggs || hungriestChick(grid, o, 9)) return;
  const x = o.home % grid.w, y = (o.home / grid.w) | 0, r = rateAt(grid, o.k, x, y, o.likes);
  if (!outOfPlace(o, r, grid.map.bio[o.home], 100, mindOfC(o), o.vf ?? 1)) return;
  const g = nearestHome(grid, o.k, x, y), taken = new Set(onesOf(grid, o.k).filter(c => c.k === o.k && !c.gone && c !== o && c !== o.mate).map(c => c.home));
  let best = -1, bd = 1e9;
  if (g) for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) {
    const tx = g[0] + dx, ty = g[1] + dy, i = ty * grid.w + tx, d = Math.hypot(dx, dy) + rng() * 4;
    if (d < bd && ty >= 3 && grid.inside(tx, ty) && owlTree(grid, i) && !taken.has(i) && ['home', 'ok'].includes(rate(o.k, grid.map.bio[i]))) { bd = d; best = i; }
  }
  o.astray = undefined; if (best < 0) return;
  tallyMove(grid, 'vuelve_' + o.k);
  for (const c of [o, o.mate]) if (c && !c.gone) { c.home = best; if (!c.prey && !c.preyE) { c.s = 'home'; [c.tx, c.ty, c.tz] = perchOf(grid, best, c.sex === 'F'); } }
}
// Cuánto planea antes de volver a mirar abajo. Al águila de verdad le sale uno de cada cinco ataques, así que con hambre (o con pichones que piden) no
// espera: después de errar vuelve a buscar enseguida, más la que es valiente. Llena, se toma su tiempo.
const eagleWait = (o, rng, least, more) => { const h = Math.max(0, Math.min(1, ((o.kidsHungry ? 0.95 : 0.8) - (o.vf ?? 1)) / 0.4)); return Math.round((least + rng() * more) * (1 - h * (0.7 + 0.2 * mindOfC(o).bold))); };
function eagleStep(grid, rng, o, tick, env) {
  if (o.young && o.nest) { if (owlTree(grid, o.home)) { [o.x, o.y, o.z] = perchOf(grid, o.home); o.x = (o.x + perchOf(grid, o.home, true)[0]) / 2; o.s = 'nest'; } else o.gone = true; return; }   // el aguilucho no sale del nido
  if (!owlTree(grid, o.home)) {                                        // talaron o quemaron el árbol del nido
    let h = eagleHome(grid, rng, new Set());
    if (h < 0) h = nearTree(grid, o.x, o.y);
    if (h < 0) { o.gone = true; return; }
    o.home = h;
  }
  if (broodStep(o, perchOf(grid, o.home), perchOf(grid, o.home, true), fly3, 'nest')) return;   // echada sobre los huevos
  if (bringStep(grid, o, perchOf(grid, o.home), fly3, fed, 0.14)) return;   // lleva la comida al nido
  { const got = haulStep(grid, env.w, o, tick, fly3, 0.14); if (got === 'run') return; if (got) o.s = got === 'there' ? 'eat' : 'climb'; }   // lleva a la orilla lo que sacó del agua (bird-haul.js)
  if (tick % 100 === 17 && !o.young && !o.eggs && !hungriestChick(grid, o)) {   // días sin cazar casi nada: se muda a otro árbol, lejos (ai/moving.js)
    const taken = new Set(onesOf(grid, 'eagle').filter(c => c.k === 'eagle' && !c.gone && c !== o && c !== o.mate).map(c => c.home));
    newHomeFlight(grid, rng, o, tick, (x, y) => { const h = nearTree(grid, x, y); return taken.has(h) ? -1 : h; }, 48, 'aguilaSeMuda');
  }
  if (tick % 100 === 67) nestAway(grid, rng, o, tick);
  const day = Math.floor(tick / TICKS_PER_DAY), up = env.hour >= 7 && env.hour < 18.3 && (!env.wet || (o.vf ?? 1) < 0.7);   // con lluvia espera en el nido, pero el hambre la saca igual
  if (o.day !== day) { o.day = day; o.fed = 0; }
  if (o.s === 'nest') {
    if (up && (!dozing(o) || (o.vf ?? 1) < 0.25) && rng() < 0.01) { o.s = 'soar'; [o.cx, o.cy] = perchOf(grid, o.home, o.sex === 'F'); o.t = eagleWait(o, rng, 300, 500); }
    return;
  }
  if (!up && o.s !== 'home' && o.s !== 'eat' && o.s !== 'lift' && o.s !== 'drop') { o.s = 'home'; [o.tx, o.ty, o.tz] = perchOf(grid, o.home, o.sex === 'F'); }
  if (mobbed(grid, o, tick) && (o.s === 'dive' || o.s === 'soar')) { o.s = 'climb'; o.prey = null; }   // las golondrinas la corren
  switch (o.s) {
    case 'home': if (flyOver(o, o.tx, o.ty, o.tz, 0.1, fly3)) o.s = 'nest'; return;
    case 'eat': {                                                        // come a picotazos, parada sobre la presa
      const c = o.meal != null ? env.w?.get(o.meal, 'Carcass') : null;
      if (!o.dk && wetBelow(grid, o.x, o.y) || c && deepAt(grid, meatAt(env.w, o.meal).x, meatAt(env.w, o.meal).y)) {   // en el agua no se queda: a la orilla con lo que tiene
        if (!c && toNest(grid, o, 'climb')) return;                      // es para los pichones: derecho a casa
        if (!c || toFetch(grid, env.w, 'eagle', o.meal)) { if (c) { grabStart(o, o.meal); return; } if (carryAshore(grid, o)) return; }
        if (!c || !canReach(grid, env.w, 'eagle', o.meal)) { o.meal = null; if (!toNest(grid, o, 'climb')) o.s = 'climb'; return; }   // pesa demasiado
      }
      if (c && !mouthTo(o, meatAt(env.w, o.meal), 0.03, (x, y) => !deepAt(grid, x, y))) return;
      if (c && o.t % 10 === 0) biteC(o, c, 0.25);
      if (--o.t > 0 && (!c || ((o.vf ?? 1) < 0.98 && c.meat > 0.3))) return;
      if (c && c.meat > 1.5) claim(env.w, o.meal, o, o.e, 'eagle', tick);   // lo que no terminó: vuelve mañana
      o.meal = null; if (!toNest(grid, o, 'climb')) o.s = 'climb'; return;
    }
    case 'lift': {                                                       // sube con la tortuga en las garras hasta arriba de unas piedras y la suelta
      const c = o.load;
      if (!c || c.gone || c.s !== 'carried') { o.load = null; o.s = 'climb'; return; }
      const near = Math.hypot(o.tx - o.x, o.ty - o.y) < 0.3, up2 = fly3(o, near || o.z > 2.6 ? o.tx : o.x + (o.tx - o.x) * 0.03, near || o.z > 2.6 ? o.ty : o.y + (o.ty - o.y) * 0.03, 3.4, 0.05);
      c.x = o.x; c.y = o.y + 0.01; c.z = Math.max(0, o.z - 0.35); c.face = o.face;
      if (up2 && near) { c.by = null; c.dropBy = o; c.s = 'fall'; c.vz = 0; o.load = null; o.cracked = null; o.s = 'drop'; o.t = 60; }
      return;
    }
    case 'drop': {                                                       // mira si se partió: si sí, baja a comer
      if (o.cracked) {
        if (!fly3(o, o.cracked[0], o.cracked[1], 0, 0.12)) return;
        const mf = Math.max(0.3, mealFrac('eagle', 'tortoise', 0.6)), kid = hungriestChick(grid, o);
        ate(o, 'tortoise', true, mf); learnHunt(o, 'tortoise', true); if (kid && (o.vf ?? 1) > 0.35) o.kidMeal = 0.8; else fed(o, mf);
        o.cracked = null; o.fed++; o.ate = 'tortoise'; o.s = 'eat'; o.t = 260; tally(grid, 'aguilaRompe'); return;
      }
      if (--o.t > 0) return;
      learnHunt(o, 'tortoise', false); o.s = 'climb'; return;            // aguantó: esta vez se queda sin comer
    }
    case 'climb': if (fly3(o, o.x, o.y, 3.6, 0.06)) { o.s = 'soar'; o.cx = o.x; o.cy = o.y; o.t = eagleWait(o, rng, 400, 600); } return;
    case 'dive': {
      const p = o.prey, w = env.w;
      if (p?.c) { if (p.c.gone || p.c.flock || (p.c.k === 'crab' && !crabOut(p.c))) { o.prey = null; o.s = 'climb'; return; } o.tx = p.c.x; o.ty = p.c.y; }
      if (p?.c?.k === 'duck' && p.c.s !== 'under' && seesStoop(grid, p.c, o, tick, rng)) crashDive(grid, rng, p.c, o, tick);   // la vio venir: ¡al agua!
      else if (p?.id === 'carrion') { if (!w?.has(p.q, 'Carcass') || w.get(p.q, 'Carcass').meat <= 1) { o.prey = null; o.s = 'climb'; return; } }
      else if (p?.q != null) { if (!w?.has(p.q, 'Health')) { o.prey = null; o.s = 'climb'; return; } const q = w.get(p.q, 'Position'); o.tx = q.x; o.ty = q.y; }
      if (!fly3(o, o.tx, o.ty, 0.1, 0.2)) return;
      const vic = p?.id === 'carrion' || p?.id === 'fish' ? null : p?.c ?? p?.q;
      const fb = vic != null ? fightBack(w, rng, tick, o, vic, { surprise: true }) : null;   // el búho clava las garras, la víbora pica, la tropa de monos la corre
      if (o.gone) return;                                                // murió peleando
      const brush = p?.q != null && p.id !== 'carrion' && w?.has(p.q, 'Position') ? brushMul(grid, w.get(p.q, 'Position').x, w.get(p.q, 'Position').y) : 1;   // bajo una mata, las ramas la frenan
      const sure = (o.vf ?? 1) < 0.5 ? 1 + 0.15 * Math.min(4, o.flops ?? 0) : 1, odds = fb?.quit ? 0 : sure * (vic != null ? edge(w, o, vic) : 1) * (fb ? 0.7 : 1) * brush * (p?.id === 'carrion' ? 1 : p?.id === 'duck' ? (p.c?.s === 'under' ? 0.04 : 0.4) : p?.id === 'mouse' ? 0.5 : p?.id === 'fish' ? 0.45 : p?.id === 'monkey' ? 0.2 : p?.id === 'parrot' || p?.id === 'toucan' ? 0.2 : p?.id === 'frog' ? (p.c?.pad != null ? 0.15 : 0.3) : p?.id === 'hatchling' ? 0.7 : p?.id === 'tortoise' ? 0.45 : p?.id === 'meerkat' ? katOdds(w, p.q) : 0.35);   // los monos se avisan y escapan; sure: con hambre y varios ataques fallados, espera a que la presa se distraiga antes de bajar
      if (p?.id === 'tortoise' && (p.c.sz ?? 1) >= 0.4 && rng() < odds) {   // con ese caparazón no puede a picotazos: la levanta y la suelta sobre las piedras
        const c = p.c, r = rockNear(grid, o.x, o.y, 14);
        c.s = 'carried'; c.by = o; c.via = null; c.next = null; o.load = c; o.prey = null; o.s = 'lift'; [o.tx, o.ty] = r ?? [o.x + 2, o.y]; o.drops = 0;
        say(grid, 'eagletort', tick, 600, o.x, o.y - 1.2, '¡El águila levantó una tortuga!', '#ffe0a0');
        return;
      }
      if (p?.id === 'lizard' && rng() < odds && (p.c.s === 'den' || catchLizard(grid, rng, p.c, 'águila', tick, o) < 1)) { learnHunt(o, 'lizard', false); o.prey = null; o.s = 'climb'; return; }   // se quedó con la cola nomás
      if (p && !(p.id === 'lizard' && !p.c.gone) && (p.id === 'lizard' || rng() < odds)) {
        const tid = p.id === 'fish' ? (p.c ? idOf(p.c) : 'carpa') : p.id === 'hatchling' ? 'turtle' : p.id === 'carrion' ? null : p.id;
        const mf = tid ? Math.max(0.15, mealFrac('eagle', tid, p.id === 'hatchling' ? 0.01 : p.c?.sz ?? 1)) : 0.6;   // un ratón no la llena como un conejo
        if (tid) ate(o, tid, true, mf);
        o.fed++; o.ate = p.id; o.s = 'eat'; o.t = 80 + Math.floor(rng() * 60); o.meal = null;
        { const kid = hungriestChick(grid, o); if (kid && (o.vf ?? 1) > 0.45) o.kidMeal = Math.min(0.8, mf * 1.4); else if (p.q == null) fed(o, mf); }   // la presa va al pichón con hambre (no alcanza para todos); la grande la come de a picotazos
        if (p.c) { die(p.c, 'águila'); burst(o.x, o.y, p.id === 'fish' ? 'splash' : 'feather'); }
        else if (p.id === 'fish') {                                    // un pez menos en el lago (o en el mar)
          burst(o.x, o.y, 'splash');
          const L = p.L != null ? grid.lakes?.[p.L] : null, cs = grid.critterState;
          if (L && !L.sea) L.fish = Math.max(0, L.fish - 1); else if (cs) cs.seaFish = Math.max(0, (cs.seaFish ?? 0.85) - 0.0015);
        }
        else if (p.id === 'carrion') { o.meal = p.q; o.t += 160; const cc = w.get(p.q, 'Carcass'); if (cc?.hid) cc.hid = 0.3; }
        else { const h = w.get(p.q, 'Health'); h.hp = 0; h.cause = 'águila'; o.meal = p.q; o.t += 120; }
        if (p.id !== 'carrion') say(grid, 'eagle', tick, 900, o.x, o.y - 1.2, `¡El águila cazó ${EAGLE_ATE[p.id]}!`, '#ffe0a0');
      } else { o.s = 'climb'; if (p?.c) { escaped(grid, rng, p.c, o, tick); if (w && (p.c.k === 'duck' || p.c.k === 'monkey' || isJungleBird(p.c))) shout(w, tick, p.c.x, p.c.y, p.c.k, 'eagle', 8); } else if (p?.q != null) { const b = w?.get(p.q, 'Brain'); if (b) { remember(b, 'danger', Math.floor(o.tx), Math.floor(o.ty), tick, 0.8, 'eagle'); const q = w.get(p.q, 'Position'); if (q) shout(w, tick, q.x, q.y, w.get(p.q, 'Species').id, 'eagle', 9); } } }   // se le escapó: grita el aviso de ave de presa
      if (p && p.id !== 'carrion') { learnHunt(o, p.id, o.s === 'eat'); if (o.s === 'eat') { o.slip = null; o.slips = 0; o.flops = undefined; } else { o.flops = Math.min(9, (o.flops ?? 0) + 1); o.slips = o.slip === p.id ? (o.slips ?? 0) + 1 : 1; o.slip = p.id; } }
      o.prey = null;
      return;
    }
  }
  // planeando: círculos anchos y lentos que se corren de a poco
  o.a += 0.012; o.cx += Math.cos(o.a * 0.13) * 0.01; o.cy += Math.sin(o.a * 0.11) * 0.008;
  const tx = o.cx + Math.cos(o.a) * 5, ty = o.cy + Math.sin(o.a) * 3.5;
  o.face = Math.cos(o.a + 1.57) > 0 ? 1 : -1;
  fly3(o, tx, ty, 3.6, 0.07);
  if (--o.t > 0) return;
  const chicks = begging(grid, o); o.kidsHungry = chicks; o.t = eagleWait(o, rng, 300, 400);   // los aguiluchos piden comida: caza para ellos
  const own = myKill(env.w, o, tick);                                   // lo que dejó de su presa: vuelve a comer antes de cazar otra
  if (own && ((o.vf ?? 1) < 0.85 || chicks) && canReach(grid, env.w, 'eagle', own.e) && Math.hypot(own.x - o.x, own.y - o.y) < 60) { o.s = 'dive'; o.prey = { q: own.e, id: 'carrion', x: own.x, y: own.y, own: true }; o.tx = own.x; o.ty = own.y; return; }
  if (o.fed >= 2 && (o.vf ?? 1) > 0.5 && !chicks) return;                                   // dos presas por día le alcanzan
  const p = eaglePrey(grid, env, o);
  const want = decide(o, tick, rng, { can: ['Hunt', 'Explore', 'Rest'], prey: p ? 1 : 0, huntBelow: 0.85, extra: chicks && p ? { Hunt: 1.3 } : {} });
  if (want === 'Rest') { o.s = 'home'; [o.tx, o.ty, o.tz] = perchOf(grid, o.home, o.sex === 'F'); return; }   // cansada: al nido
  if (want === 'Hunt' && p) { o.s = 'dive'; o.prey = p; o.tx = p.x; o.ty = p.y; floatText(o.x, o.y - o.z - 0.6, '¡Kiii!', '#f4e6c8'); }
  else if (!p && (o.vf ?? 1) < 0.5) {                                      // con hambre y nada abajo: corre los círculos a otro lado, siempre para el mismo rumbo (las de verdad recorren kilómetros)
    o.beat ??= rng() * 6.283;
    for (let k = 0; k < 8; k++) {
      const x = o.cx + Math.cos(o.beat) * 14, y = o.cy + Math.sin(o.beat) * 14, X = Math.floor(x), Y = Math.floor(y);
      if (grid.inside(X, Y) && grid.terrainPassable(X, Y) && Math.hypot(x - o.home % grid.w, y - ((o.home / grid.w) | 0)) < 60) { o.cx = x; o.cy = y; o.t = Math.min(o.t, 200); return; }
      o.beat = (o.beat + 0.9 + rng() * 0.6) % 6.283;
    }
  } else if (Math.hypot(o.cx - (o.home % grid.w), o.cy - ((o.home / grid.w) | 0)) > 30) [o.cx, o.cy] = perchOf(grid, o.home, o.sex === 'F');
}

// ---- golondrinas: en swallows.js ----

// ---- tiburones ----
// Nadan cerca de la costa (se ve la aleta). Comen peces y, si hay muchos patos de mar, alguno que nada distraído.
// Tiburón varado (en la arena o en agua dulce): el mismo tiburón, con su mente y su ficha. Se le va el aire; coletea hacia el
// mar si lo siente cerca y, si cae al agua salada, sigue su vida. Si no, se muere y el cuerpo queda ahí.
function beachedStep(grid, rng, o, tick) {
  const i = tileI(grid, o.x, o.y), k = i >= 0 ? grid.lakeId?.[i] ?? -1 : -1;
  if (k >= 0 && grid.lakeWet[i] && grid.lakes[k].sea) {                // ¡volvió al mar!
    o.s = 'swim'; o.L = k; o.out = 0; o.fresh = false; o.z = 0; o.t = 0;
    // nada hacia adentro, a un lugar con mar alrededor (si se queda en el borde, vuelve a quedar varado una y otra vez)
    let deep = null, dd = 1e9;
    for (let r = 2; r <= 6 && !deep; r++) for (let a = 0; a < 16; a++) {
      const tx = o.x + Math.cos(a * Math.PI / 8) * r, ty = o.y + Math.sin(a * Math.PI / 8) * r;
      if ([[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => seaWet(grid, tx + dx, ty + dy))) { const d = Math.hypot(tx - o.x, ty - o.y); if (d < dd) { dd = d; deep = [tx, ty]; } }
    }
    [o.tx, o.ty] = deep ?? [o.x, o.y]; o.backUntil = tick + 150;
    burst(o.x, o.y, 'splash'); addRing(grid, o.x, o.y, true);
    if (tick >= (o.backSaid ?? 0)) { floatText(o.x, o.y - 0.8, '¡Volvió al mar!', '#cfe8ff'); o.backSaid = tick + 600; }
    return;
  }
  o.fresh = k >= 0 && !!grid.lakeWet[i];
  o.out = (o.out ?? 0) + 1;
  const lim = o.fresh ? 900 : 420, air = Math.max(0, 1 - o.out / lim);
  o.vh = Math.min(o.vh ?? 1, air); o.ve = Math.min(o.ve ?? 0.8, Math.max(0, air - 0.1));
  if (tick % 20 === 0) o.look = { x: o.x + (rng() - 0.5) * 3, y: o.y + (rng() - 0.5) * 2, until: tick + 20 };   // mira para todos lados buscando el agua
  if (o.out % 18 === 0) {                                               // un coletazo: hacia el mar si lo siente cerca
    let best = null, bd = 2.2;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const j = tileI(grid, o.x + dx, o.y + dy), kk = j >= 0 ? grid.lakeId?.[j] ?? -1 : -1;
      if (kk < 0 || !grid.lakeWet[j] || !grid.lakes[kk].sea) continue;
      const tx = j % grid.w + 0.5, ty = ((j / grid.w) | 0) + 0.5, d = Math.hypot(tx - o.x, ty - o.y);
      if (d < bd) { bd = d; best = [tx, ty]; }
    }
    const a = best ? Math.atan2(best[1] - o.y, best[0] - o.x) : rng() * 6.28, d = (o.fresh ? 0.25 : 0.12) + rng() * 0.15;
    o.x += Math.cos(a) * d; o.y += Math.sin(a) * d; o.face = Math.cos(a) >= 0 ? 1 : -1; o.hx = o.face; o.hy = 0;
  }
  if (air > 0) return;
  die(o, o.fresh ? 'agua dulce' : 'fuera del agua');                    // su muerte, como la de cualquier animal
  grid.critters.push(being({ k: 'stranded', what: 'shark', x: o.x, y: o.y, z: 0, t: 3600, dead: true, fresh: o.fresh, face: o.face, ph: o.ph, sex: o.sex, of: o.uid }));   // el cuerpo queda ahí un rato
  say(grid, 'stranded', tick, 200, o.x, o.y - 1, o.fresh ? 'El tiburón se ahogó en el agua dulce' : 'El tiburón se murió fuera del agua', '#d8e0ea');
}
// El tiburón es largo: dobla en curvas amplias, y más cerradas cuando ataca (steer.js): nunca gira en el lugar.
const cruise = (grid, o, tx, ty, v) => logTo(o, tx, ty, v, (o.young ? 0.5 : 1) * (v >= 0.05 ? 0.5 : 1.3), (x, y) => seaWet(grid, x, y));
// Se aleja de golpe, para el lado contrario de donde estaba.
const sharkAway = (grid, rng, o, tick) => { for (let k = 0; k < 14; k++) { const a = Math.atan2(-(o.hy ?? 0), -(o.hx ?? 1)) + (rng() - 0.5) * k * 0.5, x = o.x + Math.cos(a) * 7, y = o.y + Math.sin(a) * 7; if (seaWet(grid, x, y) && swimClear(grid, o.x, o.y, x, y)) { o.tx = x; o.ty = y; o.t = 260; o.scram = tick + 260; return; } } };
const onBoard = (w, e) => { const b = w.get(e, 'Brain'); return b?.canoe != null || !!b?.job?.aboard; };   // va arriba de un bote: no está en el agua, aunque su lugar sea el mar
function sharkStep(grid, rng, o, tick, cs) {
  if (o.s === 'beached') return beachedStep(grid, rng, o, tick);
  if (tick < (o.backUntil ?? 0)) { if (move(o, o.tx, o.ty, 0.05)) o.backUntil = 0; else { o.face = o.tx >= o.x ? 1 : -1; return; } }   // recién vuelto: nada mar adentro
  { const i = tileI(grid, o.x, o.y), k = i >= 0 ? grid.lakeId?.[i] ?? -1 : -1;   // le levantaron la tierra debajo (o quedó en agua dulce): varado
    if (k < 0 || !grid.lakeWet[i] || !grid.lakes[k].sea) {
      // solo se pasó del borde nadando (o la marea se corrió): vuelve al agua de al lado, no queda varado
      const back = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([dx, dy]) => [Math.floor(o.x) + dx + 0.5, Math.floor(o.y) + dy + 0.5]).filter(([x, y]) => seaWet(grid, x, y))
        .sort((a, b) => Math.hypot(a[0] - o.x, a[1] - o.y) - Math.hypot(b[0] - o.x, b[1] - o.y))[0];
      if (back && !o.landed) { move(o, back[0], back[1], 0.08); o.tx = back[0]; o.ty = back[1]; o.prey = null; if (o.s === 'hunt') o.s = 'swim'; return; }
      o.landed = false; o.s = 'beached'; o.out = 0; o.prey = null; floatText(o.x, o.y - 0.8, '¡Quedó varado!', '#d8e0ea'); return; } }
  const L = grid.lakes?.[o.L];
  if (!L?.sea) { o.gone = true; return; }
  const w = grid._w;                                                    // (el mundo, para los que entran al mar: personas y animales grandes)
  if (o.killE != null && w?.has(o.killE, 'Carcass')) { claim(w, o.killE, o, o.e, 'shark', tick); o.killE = null; }   // lo que mató flota: es suyo
  const own = w ? myKill(w, o, tick) : null;
  if (own && !seaWet(grid, own.x, own.y)) { o.kill = null; if (o.s === 'feed') o.s = 'swim'; }
  else if (own && o.s !== 'hunt' && (o.s === 'feed' || ((o.vf ?? 1) < 0.8 && Math.hypot(own.x - o.x, own.y - o.y) < 30))) {   // vuelve a morder lo que mató
    o.s = 'feed';
    if (!cruise(grid, o, own.x, own.y, 0.05)) return;
    if (tick % 25 === 0) { swimBlow(o, o.kill?.e ?? null, own, tick, 'grab'); biteC(o, own.car, 2); addRing(grid, o.x, o.y, true); burst(o.x, o.y, 'splash'); }
    if ((o.vf ?? 1) >= 0.98 || own.car.meat <= 0.5) { o.s = 'swim'; o.fedAt = tick; }
    return;
  } else if (o.s === 'feed') o.s = 'swim';
  if (tick % 15 === 0 && (o.orcaAt ?? 0) < tick) {                       // orcas cerca: el tiburón deja todo y se va lejos (les tiene terror)
    const q = onesOf(grid, 'orca').find(c => c.k === 'orca' && !c.gone && c.s !== 'beached' && Math.hypot(c.x - o.x, c.y - o.y) < 7);
    if (q) { o.prey = null; o._fish = null; o.s = 'swim'; const a = Math.atan2(o.y - q.y, o.x - q.x); for (let k = 0; k < 8; k++) { const b = a + (rng() - 0.5) * k * 0.5, x = o.x + Math.cos(b) * 9, y = o.y + Math.sin(b) * 9; if (seaWet(grid, x, y) && swimClear(grid, o.x, o.y, x, y)) { o.tx = x; o.ty = y; o.t = 260; o.orcaAt = tick + 200; o.scram = tick + 200; break; } } }
  }
  if (tick < (o.scram ?? 0)) { if (cruise(grid, o, o.tx, o.ty, 0.055)) o.scram = 0; return; }
  if (o.s === 'boat') return sharkBoat(w, grid, rng, o, tick, { cruise, seaWet, ring: addRing, away: () => sharkAway(grid, rng, o, tick), claim: (w, body, o, tick) => { o.killE = null; claim(w, body, o, o.e, 'shark', tick); } });
  if (o.s === 'hunt') {
    const P = o.prey, c = P?.c, e = P?.e;
    const pos = c ? (!c.gone && !c.flock && !(c.k === 'octopus' && inDen(c)) && (c.z ?? 0) <= 0.3 && seaWet(grid, c.x, c.y) ? [c.x, c.y] : null)
      : (w?.has(e, 'Health') && !w.has(e, 'Carcass') && !onBoard(w, e) ? (q => seaWet(grid, q.x, q.y) ? [q.x, q.y] : null)(w.get(e, 'Position')) : null);
    if (!pos) { o.prey = null; o.s = 'swim'; return; }
    if (!cruise(grid, o, pos[0], pos[1], 0.06)) { if (Math.hypot(pos[0] - o.x, pos[1] - o.y) < 1.7) swimAim(o, c ?? e, { x: pos[0], y: pos[1] }, tick, 'bite'); if (--o.t <= 0) { o.prey = null; o.s = 'swim'; } return; }
    addRing(grid, o.x, o.y, true); burst(o.x, o.y, 'splash'); swimBlow(o, c ?? e, { x: pos[0], y: pos[1] }, tick, 'bite');
    const arm = e != null ? armedOf(w, e) : 0;
    const guard = c?.k === 'whale' && c.mom && !c.mom.gone && Math.hypot(c.mom.x - c.x, c.mom.y - c.y) < 4 ? c.mom : null;   // la madre está al lado: la defiende
    if (guard) {
      o.vh = Math.max(0.05, (o.vh ?? 1) - 0.35); attacked(c, o.x, o.y, tick, 'shark'); attacked(guard, o.x, o.y, tick, 'shark'); guard.s = 'slap'; guard.t = 60; swimBlow(guard, o, o, tick, 'tail');
      learnHurt(o, 'whale', 0.6, tick); o.fight = { k: 'whale', at: tick, role: 'att', quit: true, did: 'me dio un coletazo para defender a su cría' };   // aprende: a esa cría no se le acerca
      ate(o, P.id, false); floatText(o.x, o.y - 1, '¡La ballena defendió a su cría a coletazos!', '#ffd890');
      o.prey = null; o.s = 'swim'; o.t = 300; return;
    }
    const fb = !guard && P.id !== 'human' ? fightBack(w, rng, tick, o, c ?? e, { surprise: true }) : null;   // lo que entró al agua también pelea (un oso, un lobo)
    if (o.gone) return;
    if (!fb?.quit && rng() < (fb ? 0.7 : 1) * (SHARK_ODDS[P.id] ?? 0.5) / (1 + arm * 2)) {
      const mf = Math.max(0.05, mealFrac('shark', P.id, c?.sz ?? 1));
      if (c) die(c, 'tiburón'); else { const h = w.get(e, 'Health'); h.hp = 0; h.cause = 'tiburón'; }
      o.fedAt = tick; fed(o, e != null ? Math.min(mf, 0.3) : mf); ate(o, P.id, true, mf); o.ate = P.id;   // lo grande lo come de a mordiscos (y vuelve)
      if (e != null) o.killE = e;
      say(grid, 'shark', tick, 1200, o.x, o.y - 0.8, `¡Un tiburón se comió ${SHARK_ATE[P.id] ?? 'algo que entró al agua'}!`, '#cfe8ff');
    } else {
      ate(o, P.id, false);
      if (c?.k === 'duck' || c?.k === 'seal' || c?.k === 'seaotter' || c?.k === 'octopus' || c?.k === 'penguin') escaped(grid, rng, c, o, tick);              // el pato se escapó volando
      else if (arm > 0) { o.vh = Math.max(0.05, (o.vh ?? 1) - strikeBack(arm)); floatText(o.x, o.y - 1, '¡Le pegaron en la nariz!', '#ffd890'); }
    }
    o.prey = null; o.s = 'swim'; o.t = 120;
    return;
  }
  if (o.s === 'scav') {                                                  // comiendo de una ballena muerta, desde el agua
    const b = o._body;
    if (!b || b.gone || b.bones || (b.meat ?? 0) <= 1 || (o.vf ?? 1) > 0.97) { o._body = null; o.waits = false; o.s = 'swim'; o.t = 0; }
    else {
      if (tick % 20 === 0) {                                             // comen por turno, del más grande al más chico
        const was = o.waits; o.waits = !!sharkBoss(grid, o, b);
        if (o.waits && !was) tally(grid, 'tiburonEspera');
      }
      if (o.waits) {                                                     // da vueltas alrededor y agarra los pedazos que se sueltan
        const a = tick * 0.012 + (o.ph ?? 0), x = b.x + Math.cos(a) * 3.6, y = b.y + Math.sin(a) * 2.8;
        if (tick % 120 < 45 && b.meat > 2) {                              // se cuela, arranca un pedazo y se aparta
          const q = biteSpot(grid, b);
          if (q && cruise(grid, o, q[0], q[1], 0.07) && tick - (o.snatch ?? -1e9) > 90) { o.snatch = tick; o.face = b.x >= o.x ? 1 : -1; b.meat -= 1; fed(o, 0.05); burst(o.x, o.y, 'splash'); }
          return;
        }
        if (seaWet(grid, x, y)) cruise(grid, o, x, y, 0.04);
        return;
      }
      if (tick % 30 === 0) o._at = biteSpot(grid, b);                    // (flotando se corre)
      const at = o._at ?? biteSpot(grid, b);
      if (!at) { o._body = null; o.s = 'swim'; o.t = 0; return; }
      if (cruise(grid, o, at[0], at[1], 0.05)) {
        o.face = b.x >= o.x ? 1 : -1;
        if (tick % 30 === 0) { swimBlow(o, null, b, tick, 'grab'); b.meat = Math.max(0, b.meat - 3); fed(o, 0.15); ate(o, 'whale', true, 0.15); o.fedAt = tick; addRing(grid, o.x, o.y, false); burst(o.x, o.y, 'splash'); say(grid, 'sharkbody', tick, 2400, o.x, o.y - 0.8, 'Un tiburón come de la ballena muerta', '#cfe8ff'); }
      } else if (--o.t <= 0) { o._body = null; o.s = 'swim'; }
      return;
    }
  }
  if (o._fish) {                                                         // persiguiendo un pez: lo alcanza o se le escapa
    const f = o._fish;
    if (f.gone || f.L !== o.L) o._fish = null;
    else { o.tx = f.x; o.ty = f.y; if (Math.hypot(f.x - o.x, f.y - o.y) < 1.5) swimAim(o, f, f, tick, 'bite');
      if (Math.hypot(f.x - o.x, f.y - o.y) < (o.young ? 0.55 : 0.92)) {                      // lo que hay del medio del cuerpo a la boca
        o._fish = null; swimBlow(o, f, f, tick, 'bite');
        if (rng() < ((o.vf ?? 1) < 0.4 ? 0.75 : 0.55)) {                // de un mordiscón (con hambre se juega todo) al cardumen se traga varios
          let n = 0;
          for (const g of [f, ...onesOf(grid, 'pfish').filter(g => g !== f && g.k === 'pfish' && !g.gone && g.L === o.L && Math.hypot(g.x - f.x, g.y - f.y) < 0.8)]) {
            if (n >= 3) break; n++;
            const mf = Math.min(1, Math.max(0.12, mealFrac('shark', idOf(g), g.sz ?? 1)) * (o.young ? 3 : 1)); die(g, 'tiburón'); fed(o, mf); ate(o, idOf(g), true, mf);
          }
          burst(f.x, f.y, 'splash'); o.fedAt = tick;
        }
        else { ate(o, idOf(f), false); f.s = 'flee'; }
      }
    }
  }
  const td = Math.hypot(o.tx - o.x, o.ty - o.y) || 1, clear = duckWater(grid, o.x + (o.tx - o.x) / td * 0.6, o.y + (o.ty - o.y) / td * 0.6);   // hacia donde va, no hacia donde está mirando (puede estar doblando)
  if (cruise(grid, o, o.tx, o.ty, o._fish ? 0.05 : 0.025) || --o.t <= 0 || !clear) {
    if (o._fish && o.t > 0 && clear) { /* sigue al pez */ } else {
    const p = waterNear(grid, L, o.x, o.y, (o.vf ?? 1) < 0.5 ? 22 : 8, rng);   // con hambre se va lejos a buscar otro lugar
    if (p && swimClear(grid, o.x, o.y, p[0], p[1])) { o.tx = p[0]; o.ty = p[1]; }
    o._fish = null; o.t = 150 + Math.floor(rng() * 200);
    const mate = !o.young && phaseOf(tick) === 0 && (o.vf ?? 1) > 0.45 && o.bredYear !== cs?.year
      ? onesOf(grid, 'shark').find(c => c.k === 'shark' && !c.gone && !c.young && c.sex !== o.sex && c.L === o.L && c.s !== 'beached') : null;
    if (mate) {                                                          // época de cría: busca a su pareja por el mar (la sigue de cerca)
      const q = Math.hypot(mate.x - o.x, mate.y - o.y) > 2.5 ? waterNear(grid, L, mate.x + (rng() - 0.5) * 2, mate.y + (rng() - 0.5) * 2, 4, rng) : null;
      if (q) { o.tx = q[0]; o.ty = q[1]; o.t = 120; o.court = mate.uid ?? true; }
      else if (Math.hypot(mate.x - o.x, mate.y - o.y) <= 2.5) { o.met = tick; if (o.sex === 'M') say(grid, 'sharkmate', tick, 2400, o.x, o.y - 0.8, 'Dos tiburones nadan juntos: es la época de cría', '#cfe8ff'); }
    } else if ((o.vf ?? 1) < (calmOf(o, tick) ? FED : o.young ? 0.92 : 0.85)) {                       // con hambre (la cría come seguido), va por los peces de verdad: los busca y se lanza
      const body = onesOf(grid, 'stranded').find(b => b.k === 'stranded' && b.what === 'whale' && b.dead && !b.gone && !b.bones && (b.meat ?? 0) > 3 && Math.hypot(b.x - o.x, b.y - o.y) < 80);   // (la sangre en el agua se huele de lejísimos)
      const at = body ? biteSpot(grid, body) : null;
      if (at && swimClear(grid, o.x, o.y, at[0], at[1])) { o.s = 'scav'; o._body = body; o._at = at; o.t = 900; o.tx = at[0]; o.ty = at[1]; return; }
      let f = null, fd = (o.vf ?? 1) < 0.5 ? 1e9 : 16;   // muerto de hambre sigue el rastro del cardumen por todo el mar
      for (const c of onesOf(grid, 'pfish')) if (c.k === 'pfish' && !c.gone && c.L === o.L) { const d = Math.hypot(c.x - o.x, c.y - o.y) / Math.max(0.05, taste(o, idOf(c))); if (d < fd) { fd = d; f = c; } }
      if (f && swimClear(grid, o.x, o.y, f.x, f.y)) { o.tx = f.x; o.ty = f.y; o._fish = f; o.t = 260; }
      else if (f) for (let k = 0; k < 6; k++) {                          // hay tierra en el medio: rodea, nadando hacia donde están los peces
        const q = waterNear(grid, L, o.x + (f.x - o.x) * 0.4, o.y + (f.y - o.y) * 0.4, 6, rng);
        if (q && swimClear(grid, o.x, o.y, q[0], q[1])) { o.tx = q[0]; o.ty = q[1]; break; }
      }
    }
    }
  }
  if (tick - o.fedAt < TICKS_PER_DAY * 0.8 && (o.vf ?? 1) > 0.5) return;   // lleno: no caza
  if (calmOf(o, tick) && (o.vf ?? 1) >= FED) return;                    // en paz: solo por hambre
  if (rng() >= ((o.vf ?? 1) < 0.4 ? 0.08 : 0.02)) return;               // ¿se larga a atacar ahora? (las mismas chances de siempre); recién ahí elige a quién
  // Todo lo que entra al mar: patos, tortugas, y cualquiera que nade (una persona, un ciervo, un mono que cayó al agua).
  let ducks = 0, best = null, bd = 9;
  const pick = (P, x, y) => { const like = taste(o, P.id); if (like <= 0) return; if (shunned(o, P.id, tick, (o.vf ?? 1) < 0.15)) { passedBy(o, P.id, tick); return; } const d = fearCost(o, P.id, tick) * Math.hypot(x - o.x, y - o.y) / like; if (d < bd && swimClear(grid, o.x, o.y, x, y)) { bd = d; best = P; } };
  for (const c of grid.critters) {
    if (c.gone || c === o || (c.z ?? 0) > 0.3) continue;
    if (c.k === 'duck' && !c.flock && c.L === o.L) { ducks++; if (ducks >= 4 || (o.vf ?? 1) < 0.3) pick({ c, id: 'duck' }, c.x, c.y); }
    else if (c.k === 'turtle' && !c.young && (o.vf ?? 1) < 0.35 && seaWet(grid, c.x, c.y)) pick({ c, id: 'turtle' }, c.x, c.y);   // el caparazón es duro: solo con mucha hambre
    else if (c.k === 'whale' && c.young && (c.sz ?? 1) < 0.7 && (o.vf ?? 1) < 0.35 && seaWet(grid, c.x, c.y)) pick({ c, id: 'whale' }, c.x, c.y);   // una ballenita (solo con mucha hambre: la madre es enorme)
    else if (c.k === 'octopus') { if (!inDen(c) && !c.cam && (o.vf ?? 1) < 0.75 && seaWet(grid, c.x, c.y)) pick({ c, id: 'octopus' }, c.x, c.y); }   // en su cueva, o quieto del color del fondo, no lo ve
    else if ((c.k === 'seal' || c.k === 'penguin' || (c.k === 'seaotter' && c.s !== 'belly')) && seaWet(grid, c.x, c.y)) pick({ c, id: c.k }, c.x, c.y);
    else if (c.swim && seaWet(grid, c.x, c.y)) pick({ c, id: c.k }, c.x, c.y);
  }
  if (w) for (const e of w.query('Position', 'Health', 'Species')) {
    const q = w.get(e, 'Position'); if (Math.abs(q.x - o.x) > 9 || Math.abs(q.y - o.y) > 9 || w.has(e, 'Carcass') || onBoard(w, e) || !seaWet(grid, q.x, q.y) || (tick < (o.boatNo ?? 0) && w.get(e, 'Brain')?.over)) continue;   // (al que tiró del bote no lo sigue: ya probó y no era comida)
    pick({ e, id: w.get(e, 'Species').id }, q.x, q.y);
  }
  if (best) { o.s = 'hunt'; o.prey = best; o.t = 200; }
  else tempted(w, grid, rng, o, tick, seaWet);                           // muerto de hambre y sin nada mejor cerca: un bote (muy rara vez)
}
const SHARK_ODDS = { seal: 0.16, octopus: 0.45, seaotter: 0.14, penguin: 0.22, whale: 0.3, duck: 0.4, turtle: 0.12, human: 0.5, deer: 0.6, cow: 0.6, monkey: 0.6, jaguar: 0.4 };
const SHARK_ATE = { seal: 'una foca', octopus: 'un pulpo', seaotter: 'una nutria marina', penguin: 'un pingüino', whale: 'una ballenita', duck: 'un pato', turtle: 'una tortuga', human: 'a una persona que nadaba', deer: 'un ciervo que nadaba', cow: 'una vaca', sheep: 'una oveja', monkey: 'un mono', jaguar: 'un jaguar que nadaba', anteater: 'un oso hormiguero' };
function seaWet(grid, x, y) { const i = tileI(grid, x, y), k = i >= 0 ? grid.lakeId?.[i] ?? -1 : -1; return k >= 0 && !!grid.lakeWet[i] && !!grid.lakes[k].sea; }
