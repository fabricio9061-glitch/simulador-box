import { groupK, lowK } from './lived.js?v=949';
import { leanScores } from '../world/lean-to.js?v=949';
import { kithScores } from './kith.js';
import { BED, FRESH, SPENT, sleeps } from './sleep.js';
import { cheerScores } from '../world/renown.js?v=949';
import { onesOf } from '../world/kinds.js';
import { birthJob } from './jobs/birth-jobs.js';
import { dutyScores } from '../world/motherhood.js?v=949';
import { carryState, carryScores } from './jobs/carry-jobs.js?v=949';
import { captiveScores, captiveState } from './jobs/captive-jobs.js?v=949';
import { saveScores } from './jobs/save-kid-jobs.js?v=949';
import { unbindScores } from './jobs/unbind-jobs.js?v=949';
import { phaseOf } from '../core/calendar.js?v=949';
import { fareScores } from './small-fare.js?v=949';
import { dislike, goingHome } from '../world/habitat.js';
import { standScore } from './stand.js';
import { dareOf, thirstDare } from './dare.js';
import { guardScore, repelScore, underAttack } from '../world/invaders.js?v=949';
import { temperScores, nightClock, soloWish } from './temper.js';
import { digNestScore } from './jobs/dig-nest.js';
import { FARM } from '../world/farm.js';
// Elige la tarea con mayor puntaje según el estado del animal (IA por utilidad).
import { SPECIES } from '../data/species.js';
import { nearestFire, fireNear } from '../world/fire.js';
import { lavaNear, eruptingNear, volcanoActive } from '../world/volcano.js';
import { gale } from '../world/tornado.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { patientFor } from '../world/disease.js';
import { shunScore } from '../world/plague.js';
import { threatNear, carcassNear, preyNear, mateNear, nearest, eggNear, isPredatorOf, sitting, reactTo } from './senses.js';
import { heeding, heedScores } from '../world/whisper.js?v=949';
import { mindOf, fleeDistance, charging, alarmFresh, alarmNow, applyWhims, tidyMemory, hunter, RUMINANT, bestMemory, forget, dangerAt } from './mind.js';
import { canBreed, eggsOf, longing } from '../systems/reproduction.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf, total } from '../entities/inventory.js';
import { GOOD_FOODS } from '../data/harvest.js';
import { findHarvest, plantOf, isFungus } from '../world/harvest.js';
import { foodIn, seedsIn, findFarmWork, gleanSpot, manureSpot, findPlan, wildCowNear, openEscort } from './jobs/villager-jobs.js';
import { huntScore } from '../world/hunting.js';
import { hasTackle } from '../world/bow.js?v=949';
import { skill } from '../world/skills.js';
import { demand, KINDS } from '../world/build.js';
import { noneLeft, stoneStock, ironStock } from '../world/quarry.js?v=949';
import { mineScore } from '../world/coal-mine.js';
import { fishes, shoreSpot } from '../world/fishing.js';
import { WHALER_COST } from '../data/harvest.js';
import { flenseScore, crewScore, unloadScore } from '../world/whaling.js?v=949';
import { workFactor } from '../world/society.js?v=949';
import { hostilesNear, yielded } from '../world/military.js';
import { succorScore } from '../world/succor.js';
import { clayScore } from '../world/pottery.js';
import { nextArm } from '../world/shield.js';
import { wantedRecipe, hasTool, toolsIn, TOOL_FOR } from '../world/workshops.js?v=949';
import { nearestWater, drinkableNear } from '../world/lakes.js';
import { scaredOf } from '../world/shelter.js?v=949';
import { pensOf } from '../world/ranch.js?v=949';
import { applyTask, FOOD_JOBS } from '../world/tasks.js';
import { goalTask } from '../world/goals.js';
import { hiveNear, hiveForHarvest } from '../world/insects.js';
import { alarmReaction, planScores, plannedStep, dangerNear, alarmClass } from './inner.js';
import { social, suckling, shelterReason, rivalNear, playmateNear, shelterAt } from '../world/animal-life.js';
import { warrenOptions, safeInside, refuge, isBurrower } from '../world/warren.js';
import { scentTrail } from './smell.js';
import { vitalScores, elderWater } from './vitality.js';
import { sickScores } from '../world/sick-ways.js';
import { hotNow } from '../world/climate.js';
import { feltOf, pullHome } from '../world/body-heat.js?v=949';
import { comfortScores } from './comfort.js?v=949';
import { KEEP, myKill } from './larder.js';
import { contesting, waiting } from './spoils.js';
import { ethologyScores } from './ethology.js';
import { elephantScores } from './elephants.js';
import { meerkatScores } from './meerkats.js';
import { ratelScores } from './ratel.js';
import { lapScores, unicornScores } from './unicorn.js?v=949';
import { petScores, isPet } from './pets.js?v=949';
import { petPeopleScores } from './jobs/pet-jobs.js?v=949';
import { aardvarkScores } from './aardvarks.js';
import { iceExitScores } from '../world/ice-exit.js?v=949';
import { otterScores } from './otters.js?v=949';
import { mooseScores } from './moose.js?v=949';
import { lionScores } from './lions.js?v=949';
import { gorillaScores } from './gorillas.js?v=949';
import { PLANT_FOOD, fruitFor } from './forage.js';
import { smellWorm } from '../world/worms.js';
import { snakeScores } from './snakes.js?v=949';
import { denScores } from '../world/fox-den.js';
import { bearScores } from '../world/bear-den.js';
import { humanMindScores } from './human-mind.js';
import { useScores } from '../world/customs.js?v=949';
import { aimScores } from '../world/aims.js?v=949';
import { bedtime, roused, sleepy } from './bedtime.js';
import { alienScores } from './jobs/alien-jobs.js?v=949';
import { startScores } from './jobs/start-jobs.js?v=949';
import { orcScores } from './jobs/orc-jobs.js?v=949';
import { neanderScores } from './jobs/neander-jobs.js?v=949';
import { struckScores } from './struck.js?v=949';
import { colosoScores } from './coloso.js?v=949';
import { atomoScores } from './atomo.js?v=949';
import { sobekScores } from './sobek.js?v=949';
import { lobizonScores } from './lobizon.js?v=949';
import { socavonScores } from './socavon.js?v=949';
import { enconoScores } from './encono.js?v=949';
import { raigonScores } from './raigon.js?v=949';
import { amasijoScores } from './amasijo.js?v=949';
import { engendroScores } from './engendro.js?v=949';
import { aracneScores } from './aracne.js?v=949';
import { bigfootScores } from './bigfoot.js?v=949';
import { bigfootPeopleScores } from '../world/bigfoot-sight.js?v=949';
import { fairyPeopleScores } from '../world/fairy-folk.js?v=949';
import { curseScores } from '../world/unicorn-curse.js?v=949';
import { uniPeopleScores } from '../world/unicorn-folk.js?v=949';
import { cannibalScores } from '../world/cannibal.js?v=949';
import { blameScores } from '../world/blame.js?v=949';
import { dragonPeopleScores } from '../world/dragon-folk.js?v=949';
import { forestScores } from './jobs/forest-jobs.js?v=949';
import { elfScores } from './jobs/elf-jobs.js?v=949';
import { townScores } from './jobs/town-jobs.js?v=949';
import { dwarfScores } from './jobs/dwarf-jobs.js?v=949';
import { iceScores } from './jobs/ice-jobs.js?v=949';
import { aboard, tradeScores } from './jobs/trade-jobs.js';
import { tieScores } from './jobs/neander-ties-jobs.js?v=949';
import { envoyScores } from './jobs/envoy-jobs.js';
import { armyScores } from './jobs/army-jobs.js?v=949';
import { warScores } from './jobs/war-jobs.js';
import { sparingScores } from '../world/envoy.js?v=949';
import { dryScore } from '../world/drying.js?v=949';
import { tendScore } from '../world/stall.js?v=949';
import { lookoutScore, aloft, comeDown } from '../world/lookout.js?v=949';
import { holds } from '../world/outing.js?v=949';
import { offHours, watchScore } from '../world/watch.js?v=949';
import { fillScore } from '../world/den-trouble.js';
import { myBother } from '../world/in-the-way.js?v=949';
import { buryScore, farewellScore } from '../world/farewell.js';
import { kindred } from '../data/cerdoli.js';
import { cutOff } from '../world/safe-place.js?v=949';
import { capOf, reach, short } from '../world/economy.js?v=949';
import { doorFor, homeFood, pantries, stockScore } from '../world/pantry.js?v=949';
import { shopScores } from '../world/shops.js?v=949';
import { goldFever, metalOf, mintScore, wantsMetal } from '../world/coinage.js?v=949';
import { joinsRaid, leavesTown } from '../world/own-call.js?v=949';
import { dutyOf } from '../world/discipline.js?v=949';
import { anyMad, calmOf, FED, madOf } from '../world/mad.js';
import { luckScores } from '../world/bless.js';
import { risenScores } from '../world/risen.js';
import { earlier } from './craft-moves.js';
import { waveFlee, waveScores } from '../world/wave-mind.js';
import { clearScores } from './keep-clear.js?v=949';
import { shipFlee, shipScores } from '../world/mothership-mind.js?v=949';
import { penOf } from '../world/ranch.js';
import { lowTrough, penWater } from '../world/troughs.js';
import { thirstyOne } from './jobs/pen-jobs.js';
import { pledged } from '../world/plea.js?v=949';

const WORK = ['Honey', 'Uproot', 'Woodland', 'FishShore', 'FishBoat', 'Craft', 'Shear', 'CollectEgg', 'Upgrade', 'Forage', 'PickFruit', 'PlantOrchard', 'Farm', 'Manure', 'Build', 'Chop', 'Mine', 'MineIron', 'MineGold', 'MineObsidian', 'MineCoal', 'DigClay', 'Tame', 'Feed', 'Fodder', 'WaterHerd', 'Milk', 'Butcher', 'Haul', 'Flense', 'UnloadShip', 'Iglu', 'SkinBoat', 'SealHunt', 'Driftwood', 'TendLamp'];
// Cuántos pescan desde la orilla ahora (se cuenta una vez por tick): no más de 1 de cada 4 aldeanos.
let anglersAt = -1, anglers = 0;
// ¿Tiene la caña en la mano y la orilla ahí nomás? Entonces pesca antes que cruzar media isla por una mata: los que llevaban caña pasaban hambre buscando bayas (v929).
function waterBy(ctx, e, job) {
  if (!hasTackle(ctx.w, e)) return false; if (job === 'FishShore') return true;
  const b = ctx.w.get(e, 'Brain'); if (b.shoreAt > ctx.tick) return !!b.shoreBy;
  const p = ctx.w.get(e, 'Position'); b.shoreAt = ctx.tick + 90; return b.shoreBy = !!shoreSpot(ctx.grid, Math.floor(p.x), Math.floor(p.y), 12);
}
// El pescador que ve la despensa vacía tiene más ganas de ir al agua, y más el que quiere a su gente o sabe pescar. Con las ganas de siempre (0,54) lo tapaba cualquier cosa: en un día
// entero, con diez cañas y el agua al lado, no salía nadie. Si la bolsa llena de leña o semillas no le deja lugar para un pez, primero la vacía (v929).
function fishersCare(ctx, e, o) {
  const { w, village: v } = ctx, b = w.get(e, 'Brain'); if (b.task !== 'fisher' || !v?.lowFood || !hasTackle(w, e)) return;
  const will = (0.12 + 0.28 * mindOf(w, e).social + 0.12 * skill(w, e, 'fish')) * (v.lowFood === 2 ? 1 : 0.4), inv = w.get(e, 'Inventory');
  if (o.FishShore > 0 && o.FishShore < 0.9) o.FishShore += will;
  if (o.FishBoat > 0 && o.FishBoat < 0.9) o.FishBoat += will * (o.FishShore > 0 ? mindOf(w, e).bold : 1);   // en bote se tarda mucho más: con apuro, solo el atrevido lo prefiere a la orilla
  if (inv && inv.cap - total(inv) < 2 && o.Haul > 0 && o.Haul < 0.9) o.Haul += will;
  const st = w.get(e, 'Home')?.storage, q = st != null && w.has(st, 'Inventory') ? w.get(st, 'Position') : null, p = w.get(e, 'Position');
  if (inv && q && b.job?.type !== 'FishShore' && inv.cap - total(inv) < inv.cap * 0.6 && Math.hypot(p.x - q.x, p.y - q.y) < 8 && o.Haul < o.FishShore) o.Haul = o.FishShore + 0.04;   // pasa al lado del almacén: deja lo que lleva y va con la bolsa liviana
}
const anglerCount = (w, tick) => {
  if (anglersAt !== tick) { anglersAt = tick; anglers = 0; for (const e of w.query('Brain')) if (w.get(e, 'Brain').job?.type === 'FishShore') anglers++; }
  return anglers;
};
const freeBoat = (w, vid) => { for (const b of w.query('Boat')) { const bt = w.get(b, 'Boat'); if (bt.crew == null && fishes(bt.kind) && (bt.village ?? 0) === vid) return true; } return false; };
const craftWish = (r, vow) => (vow === 'siembra' && /hoe$/.test(r ?? '') ? 0.55 : craftScore(r));   // prometió sembrar y falta la azada: es lo primero
const craftScore = r => !r ? 0 : /(spear|hoe)$/.test(r) ? 0.4 : r === 'bread' ? 0.42 : /^s(pick|axe)$/.test(r) ? 0.36 : /^[obw]?(knife|arrows)$|^[hb]?cord$|^bow$|^net$|^rod$|^basket$/.test(r) ? 0.32 : /coat$/.test(r) ? 0.34 : 0.3;   // abrigos: antes de que llegue el frío   // sin lanzas no se caza: tallarlas va primero
const need = v => (1 - v) ** 2;           // 0 si está lleno, 1 si está vacío

// Evacuación por el volcán: nada de trabajar ni volver a casa; al refugio y quedarse ahí. Solo salen a buscar comida
// si el hambre aprieta y no llevan nada encima (las bayas y la caza no dependen del almacén, que quedó cerca del volcán).
const raidMates = ctx => [...ctx.w.query('Soldier', 'Health', 'Home')].filter(o => (ctx.w.get(o, 'Home').village ?? 0) === (ctx.village?.id ?? 0));
const KEEP_EVAC = new Set(['FleeFire', 'Rescue', 'Flee', 'Follow', 'DrinkWater']);
// Si se van a buscar un lugar más seguro (world/safe-place.js) no corre tanta prisa: por el camino escapan o se plantan ante un animal, y duermen si no dan más.
const KEEP_TREK = new Set([...KEEP_EVAC, 'Stand', 'Defend', 'Succor', 'Repel', 'Hide']);
function evacuating(ctx, e, o, n) {
  const { w } = ctx, carried = foodIn(w.get(e, 'Inventory')), hungry = n.hunger < 0.35, safe = ctx.village.evac.safe;
  const forage = o.Forage, rest = o.Rest;
  for (const k of Object.keys(o)) if (!(safe ? KEEP_TREK : KEEP_EVAC).has(k)) o[k] = 0;
  if (hungry && carried > 0) o.EatStored = 2.6;                    // come lo que lleva (antes que quedarse mirando)
  else if (hungry) { o.Forage = forage != null && w.get(e, 'Inventory') ? 1.2 : 0; o.HuntGame = lifeStage(w, e) !== 'young' ? 1.15 : 0; }   // sin provisiones: a buscar bayas o cazar cerca del refugio
  o.Evacuate = hungry && !carried ? 1 : safe ? 1.1 : 2.4;
  if (safe && n.sleep < (w.get(e, 'Brain').asleep ? 0.5 : 0.1)) { o.Evacuate = 0; o.Rest = Math.max(1, rest ?? 0); }
}

const roofless = (w, e) => { const h = w.get(e, 'Home'); return !!h && (h.hut == null || !w.has(h.hut, 'Structure')); };
function options(ctx, e) {
  const { w, clock } = ctx;
  const sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs');
  const restTime = sp.diet === 'village' ? offHours(w, e, clock) : sp.nocturnal ? !clock.isNight : clock.isNight;
  if (sp.diet === 'village') {
    if (w.get(e, 'Mood')?.break && fleeFire(ctx, e, 'adult', w.get(e, 'Health'))) return { FleeFire: 10, Breakdown: 0.5 };   // ni en crisis se queda sentado entre las llamas
    if (w.get(e, 'Mood')?.break) return n.hunger < 0.12 ? { ...(famished(ctx, e, n) ? foodHunt(villagerOptions(ctx, e, sp, n, restTime), n) : { EatStored: 1 }), Breakdown: 0.5 } : (n.thirst ?? 1) < 0.1 ? { DrinkWater: 1, Breakdown: 0.5 } : n.sleep < 0.12 || (w.get(e, 'Brain').job?.type === 'Rest' && w.get(e, 'Brain').asleep && sleepy(n, restTime)) ? { Rest: 1, Breakdown: 0.5 } : { Breakdown: 10 };   // ni en crisis se deja morir de cansancio   // en crisis no hace caso a nada
    const o = common(ctx, e, sp); Object.assign(o, villagerOptions(ctx, e, sp, n, restTime));
    const urgent = famished(ctx, e, n) ? foodHunt(o, n) : null;
    const sol = w.get(e, 'Soldier');
    if (sol) {                                                   // soldado: primero la defensa, después entrenar y patrullar
      const job = w.get(e, 'Brain').job?.type, hp = w.get(e, 'Health');
      const threat = hostilesNear(w, ctx.village, ctx.tick, ctx.grid).length > 0, b = ctx.village?.barracks;
      o.Defend = threat ? guardScore(ctx, e, true) : 0;
      if (o.Defend > 0 && hp.hp >= hp.max * 0.3) o.Flee = 0;     // al que se anima a salir no lo corre el miedo; el que ve que solo no puede se aparta como cualquiera
      // lobos, osos o gente de otro reino que vino a atacar (world/invaders.js)
      if (o.Flee > 0 && o.Flee < 3 && (job === 'Watch' || job === 'Escort')) { const t = threatNear(w, e); if (t && holds(w, e, t.e, ctx.tick)) o.Flee = 0; }   // de ronda o acompañando, primero la mide: salía corriendo antes de llegar a espantarla (world/outing.js)
      o.Succor = o.Defend > 0 ? 0 : succorScore(ctx, e);         // humo en un pueblo hermano (world/succor.js)
      if (!dutyOf(w.get(e, 'Brain'), ctx.tick)) for (const k of WORK) if (o[k]) o[k] *= (ctx.village?.lowFood === 2 && FOOD_JOBS.has(k)) || (k === 'Farm' && ctx.village?.toReap >= 4) ? 1 : k === 'Build' && ctx.village?.fortify ? 0.8 : 0.3;   // con el almacén vacío también salen a juntar (eran los primeros en morir de hambre) y en la cosecha hacen falta todos los brazos; y la muralla la levanta la guarnición
      o.ArmUp = job === 'ArmUp' || nextArm(w, e, ctx.village) ? 0.4 : 0;
      o.Train = b != null && sol.xp < 120 ? (job === 'Train' ? 0.3 : 0.22) : 0;
      o.Watch = watchScore(ctx, e, n);                          // la guardia de noche y la ronda por la frontera (world/watch.js)
      o.Patrol = job === 'Patrol' ? 0.2 : 0.15;
      const raid = ctx.village?.raid;
      o.Raid = raid && raid.until > ctx.tick && w.get(e, 'Brain').shyRaid !== raid.until && joinsRaid(w, ctx.village, e, raid, raidMates(ctx), ctx.tick) && hp.hp >= hp.max * 0.5 && !(o.Defend > 0) && !yielded(w, e, ctx.tick) ? (job === 'Raid' ? 1.3 : 1.2) : 0;   // en guerra: a saquear
    }
    applyTask(o, w.get(e, 'Brain').task, ctx.village?.lowFood, ctx.village?.penWork, w.get(e, 'Needs').hunger, roofless(w, e));                      // reparto de tareas de la aldea
    fishersCare(ctx, e, o);                                     // el pescador de un pueblo con hambre no lo deja para después
    const wf = workFactor(w, ctx.village);                      // ganas de trabajar: aprobación y carácter del líder
    for (const k of WORK) if (o[k]) o[k] *= wf;
    if (w.has(e, 'Grief')) {                                    // de duelo: trabaja menos y a ratos se aparta a llorar
      for (const k of WORK) if (o[k]) o[k] *= 0.6;
      o.Mourn = w.get(e, 'Brain').job?.type === 'Mourn' ? 0.3 : 0.22;
    }
    const sick = w.get(e, 'Sick'), cur = w.get(e, 'Brain').job?.type;
    if (sick) {                                                 // enfermo: trabaja poco y, si empeora, se acuesta
      for (const k of WORK) if (o[k]) o[k] *= 0.4;
      o.SickBed = cur === 'SickBed' || sick.severity > 0.3 ? 0.95 : 0;
      if (sick.severity > 0.3) { if (!underAttack(ctx)) o.Defend = 0; else if (o.Defend > 0) o.SickBed = 0; o.Patrol = 0; o.Watch = 0; o.Train = 0; o.Raid = 0; }      // un soldado enfermo no pelea
    }
    if ((w.get(e, 'Mood')?.stress ?? 0) > 0.75) for (const k of WORK) if (o[k]) o[k] *= 0.8;   // muy estresado: trabaja con menos ganas
    if (w.has(e, 'Healer')) o.TreatPatient = cur === 'TreatPatient' || patientFor(w, e, ctx.tick) != null ? 1.1 : 0;
    if (urgent) for (const k in urgent) if (o[k] < urgent[k]) o[k] = urgent[k];   // de duelo, enfermo o sin ganas de trabajar, el que no tiene qué comer sale a buscarlo igual
    humanMindScores(ctx, e, o);                                    // lo que aprendió y lo que hace por los demás (ai/human-mind.js)
    { const s = w.get(e, 'Brain').saw, j = w.get(e, 'Brain').job?.type;   // los muertos (world/farewell.js)
      o.SeeDead = o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || o.Defend > 0 ? 0 : j === 'SeeDead' ? 1.5 : s && !s.done && ctx.tick - s.at < 200 && !(urgent && n.hunger < 0.1) ? 1.45 : 0;
      o.Bury = buryScore(ctx, e, o); o.Farewell = farewellScore(ctx, e, o); }
    o.Lookout = !aloft(w.get(e, 'Brain').job) && (o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0) ? 0 : lookoutScore(ctx, e);   // subir a mirar a la torre de vigía (world/lookout.js)
    o.Dry = o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 ? 0 : dryScore(ctx, e) * wf;   // colgar pescado y carne a secar, o descolgarlos (world/drying.js)
    o.Tend = o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0 ? 0 : tendScore(ctx, e);   // atender el puesto de mercado (world/stall.js)
    petPeopleScores(ctx, e, o);                                    // los perros y gatos del pueblo (ai/jobs/pet-jobs.js)
    o.FillDen = fillScore(ctx, e, o);                              // tapar la madriguera que les come el campo (world/den-trouble.js)
    o.Stand = standScore(ctx, e, o);                               // un animal embiste a alguien: se planta, ayuda o escapa (ai/stand.js)
    o.Repel = repelScore(ctx, e, o);                               // vinieron de otro reino a atacar: los vecinos que se animan ayudan a los guardias
    luckScores(ctx, e, o);                                         // sigue al que le va bien o se aparta del que trae mala suerte (world/bless.js)
    waveScores(ctx, e, o);                                         // el mar se retiró: baja a mirar (world/wave-mind.js)
    shipScores(ctx, e, o);                                         // la nave nodriza: el curioso mira, el que volvió no entiende nada (world/mothership-mind.js)
    bigfootPeopleScores(ctx, e, o);                                // vio a Pie Grande, o sus huellas (world/bigfoot-sight.js)
    blameScores(ctx, e, o);                                         // uno de los suyos hizo algo grave: lo entrega o lo esconde (world/blame.js)
    cannibalScores(ctx, e, o);                                      // no le queda nada que comer, o es malo de verdad (world/cannibal.js)
    uniPeopleScores(ctx, e, o);                                    // vio al unicornio, se lo contaron, o quiere el cuerno (world/unicorn-folk.js)
    curseScores(ctx, e, o);                                        // el unicornio muerto, la media vida y la voz (world/unicorn-curse.js)
    dragonPeopleScores(ctx, e, o);                                 // vio un dragón, o le contaron (world/dragon-folk.js)
    fairyPeopleScores(ctx, e, o);                                  // vio un hada, o le contaron (world/fairy-folk.js)
    risenScores(ctx, e, o);                                        // ve a uno que había muerto (world/risen.js)
    { const h = w.get(e, 'Brain').hold; o.Hold = h && ctx.tick < h.until && !(o.Flee > 0 || o.FleeFire > 0 || o.Defend > 0) ? h.score : 0; }   // su pareja viene a estar con él o con ella: lo espera, si le tira más que lo que hacía. Faltaba, y de día nadie esperaba a nadie
    o.ShunSick = shunScore(ctx, e, o);                              // ve a alguien con peste y no se anima a estar cerca (world/plague.js)
    if (ctx.village?.evac && !(ctx.village.evac.safe && cutOff(w, e, ctx.village.evac)) && leavesTown(w, e, ctx.village, ctx.tick)) evacuating(ctx, e, o, n);                // volcán: al refugio el que decide irse (world/own-call.js)
    return o;
  }
  if (w.get(e, 'Livestock')?.led) return { Led: 5 };          // domada y en camino al corral
  const eatJob = sp.diet === 'grass' ? 'Graze' : sp.diet === 'dig' ? 'Grub' : 'Hunt';   // dig: la suricata, que vive de escarbar (ai/meerkats.js)
  const eating = w.get(e, 'Brain').job?.type === eatJob;
  const milk = suckling(w, e);                                  // cría que todavía mama: los cachorros no cazan
  const smell = nearRange(sp, n);                               // lo que tiene a la vista; más lejos, solo si lo huele (Track)
  const kill = KEEP[w.get(e, 'Species').id] && !milk ? nearKill(w, e, ctx.tick) : null;   // se acuerda de su presa (ai/larder.js)
  const job0 = w.get(e, 'Brain').job, seeking = job0?.type === 'Hunt' && job0.S?.on === false;   // se le escondió hace un momento: sabe que está por ahí y la sigue buscando (ai/seek.js)
  const foodVisible = seeking || sp.diet === 'grass' || (sp.diet === 'dig' && !milk) || sp.diet !== 'dig' && (!milk && (!!kill || carcassNear(w, e, smell) || preyNear(w, e, smell, ctx.tick) || (sp.eatsEggs && eggNear(w, e, smell))));
  const napAt = (sp.napAt ?? 0.3) - 0.05 + (0.5 - mindOf(w, e).active) * 0.1;   // el perezoso se echa a dormir antes
  // Se anota todo en la misma lista que devuelve common: copiarla entera a una nueva, cada vez que alguien piensa, era de lo más caro de pensar.
  const o = common(ctx, e, sp), own = animalLife(ctx, e, sp, n, restTime, milk);
  for (const k in own) o[k] = own[k];
  // empieza a comer con hambre; una vez comiendo, sigue hasta llenarse
  o[eatJob] = !foodVisible ? 0 : n.hunger < (eating ? 0.97 : sp.diet !== 'meat' ? 0.85 : kill ? 0.8 : 0.6) ? need(n.hunger) * 1.6 + 0.2 + (kill ? 0.2 : 0) : 0;   // (su presa guardada: vuelve a comer antes de que le apriete el hambre)
  // El sueño (ai/sleep.js) no es el cansancio: se duerme a su hora si juntó sueño, y a deshora solo si no aguanta más. Siesta en grupo si un
  // vecino de la manada ya duerme. Muerto de sueño, se desploma aunque lo persigan. El cansado se echa despierto (Loaf, en animalLife).
  const lying = w.get(e, 'Brain').job?.type === 'Sleep';
  o.Sleep = n.sleep < 0.04 ? 3 : n.sleep < 0.1 ? 1.7 : n.sleep < napAt ? 1 + (napAt - n.sleep)
      : lying ? ((goingHome(w.get(e, 'Brain')) ? n.sleep < 0.6 : sleeps(true, n.sleep, restTime)) ? 0.9 : 0)   // el que está volviendo a su bioma duerme lo justo y sigue
      : restTime && n.sleep < BED ? 0.55 + (1 - n.sleep) * 0.7       // es su hora y ya juntó sueño
      : sp.herd && n.sleep < 0.6 && herdAsleep(w, e) ? 0.8 : 0;
  // Huele una presa (o carroña) que no ve: sigue el rastro con la nariz al suelo (ai/smell.js)
  o.Track = sp.diet !== 'meat' || milk || foodVisible || !scentTrail(w.get(e, 'Brain'), ctx.tick) ? 0
      : n.hunger < (w.get(e, 'Brain').job?.type === 'Track' ? 0.85 : 0.6) ? need(n.hunger) * 1.55 + 0.22 : 0;   // rastrea cuando el hambre ya aprieta
  // Miel (osos): con hambre va al panal que conoce más cerca y se la come aunque lo piquen.
  o.RaidHive = sp.honey && lifeStage(w, e) !== 'young' && n.hunger < (w.get(e, 'Brain').job?.type === 'RaidHive' ? 0.95 : 0.75) && (w.get(e, 'Brain').job?.type === 'RaidHive' || hiveNear(ctx.grid, w.get(e, 'Position').x, w.get(e, 'Position').y, 30, 3)) ? need(n.hunger) * 1.6 + 0.35 : 0;
  o.EatBerries = milk ? 0 : fruitScore(ctx, e, sp, n, smell);       // bayas de las matas y fruta de los árboles (ai/forage.js)
  // Omnívoros (cerdo, jabalí): con hambre, si ven huevos, un nido de pato o un animal muerto, van; un bicho del suelo, casi nunca.
  o.Root = !(sp.omni || sp.eatsEggs) || milk || w.has(e, 'Livestock') && w.get(e, 'Livestock').penned ? 0 : n.hunger < (w.get(e, 'Brain').job?.type === 'Root' ? 0.95 : 0.7) && rootNear(ctx, e) ? need(n.hunger) * 1.6 + 0.32 : 0;
  // Sed: con sed busca la orilla con agua más cercana (el mar es salado: no sirve). Bebiendo, sigue hasta saciarse.
  o.Drink = !sp.thirstDays ? 0 : w.get(e, 'Livestock')?.penned ? penDrink(ctx, e, n.thirst ?? 1) : drinkScore(ctx, e, w.get(e, 'Needs').thirst ?? 1);
  // El que cayó rendido junta fuerza antes de levantarse. Si no, el hambre o la sed lo paraban al minuto, volvía a caer a los pocos pasos y se
  // moría yendo y viniendo sin llegar a comer ni a tomar. Si lo corren, se levanta igual.
  if (n.sleep < 0.35 && w.get(e, 'Brain').job?.type === 'Sleep' && !(o.Flee > 0)) o.Sleep = Math.max(o.Sleep, 2.3);
  fareScores(ctx, e, o, milk, kill);                                     // bichos, hormigas, pasto y pescado: lo chico que come entre presa y presa (ai/small-fare.js)
  o.DigNest = milk ? 0 : digNestScore(ctx, e);                     // olió un nido de tortuga enterrado (ai/jobs/dig-nest.js)
  if (contesting(e) && !madOf(w.get(e, 'Brain'), ctx.tick) && !calmOf(w.get(e, 'Brain'), ctx.tick)) { o.Contest = 8; for (const k in o) if (k !== 'Contest' && k !== 'FleeFire') o[k] = 0; return o; }   // frente a otro por la comida (ai/spoils.js)
  if (waiting(e)) { o.Scraps = 0.95; o.Track = 0; }                                // espera a que el más fuerte deje las sobras
  o.Larder = larderScore(ctx, e, n, kill);                         // lo que sobró de la presa: taparlo, enterrarlo, cuidarlo
  const ph = w.get(e, 'Brain').packHunt;                           // lo llamó su manada a cazar (ai/herd.js)
  if (ph && ctx.tick < ph.until && w.has(ph.t, 'Health') && !milk && n.hunger < 0.92) o.Hunt = Math.max(o.Hunt ?? 0, 0.8 + 0.5 * (ph.want ?? 0.7));   // con cuántas ganas va
  else if (ph && ctx.tick >= ph.until) w.get(e, 'Brain').packHunt = null;
  warrenOptions(ctx, e, sp, n, restTime, milk, o);              // madriguera y despensa (conejos, ratones) y quien las asalta (world/warren.js)
  vitalScores(ctx, e, o);                                       // enfermo, rengo, viejo o con los nervios de punta (ai/vitality.js)
  kithScores(ctx, e, o);                                          // extraña a su amigo y va a buscarlo (ai/kith.js)
  ethologyScores(ctx, e, o);                                     // lo propio de cada especie (ai/ethology.js)
  nightClock(ctx, e, o, n);                                      // el jabalí, más de noche que de día (ai/temper.js)
  if (w.get(e, 'Species').id === 'fox') denScores(ctx, e, o);    // la madriguera y los cachorros (world/fox-den.js)
  if (w.get(e, 'Species').id === 'bear') bearScores(ctx, e, o);  // la osera que se cava y los oseznos (world/bear-den.js)
  if (!milk) temperScores(ctx, e, o);                            // enojado o con miedo por alguien que se arrimó (ai/temper.js)
  if (w.get(e, 'Species').id === 'elephant') elephantScores(ctx, e, o);   // ramas, ducha, familia y abejas (ai/elephants.js)
  if (w.get(e, 'Species').id === 'meerkat') meerkatScores(ctx, e, o);   // centinela, niñera, sol y serpientes (ai/meerkats.js)
  if (w.get(e, 'Species').id === 'ratel') ratelScores(ctx, e, o);       // escarba, cambia de cama y no le escapa a nadie (ai/ratel.js)
  if (w.get(e, 'Species').id === 'otter') otterScores(ctx, e, o);         // pescar, jugar y enseñar a nadar (ai/otters.js)
  if (isPet(w.get(e, 'Species').id)) petScores(ctx, e, o);         // el perro y el gato con la gente (ai/pets.js)
  if (w.get(e, 'Species').id === 'lion') lionScores(ctx, e, o);           // la manada, la siesta, el rugido y los duelos (ai/lions.js)
  if (w.get(e, 'Species').id === 'gorilla') gorillaScores(ctx, e, o);     // la familia, el nido, el pecho y la cría montada (ai/gorillas.js)
  if (w.get(e, 'Species').id === 'moose') mooseScores(ctx, e, o);         // ramitas, brama y plantarse ante los lobos (ai/moose.js)
  if (w.get(e, 'Species').id === 'unicorn') unicornScores(ctx, e, o);     // limpia el agua, embiste al león y busca una falda (ai/unicorn.js)
  if (w.get(e, 'Species').id === 'aardvark') aardvarkScores(ctx, e, o);   // termiteros, madrigueras y enterrarse (ai/aardvarks.js)
  iceExitScores(ctx, e, o);                                      // en la isla de hielo no hay qué comer: se va nadando (world/ice-exit.js)
  luckScores(ctx, e, o);                                          // uno de los suyos con mucha suerte, o con ninguna (world/bless.js)
  shipScores(ctx, e, o);                                          // la nave nodriza (world/mothership-mind.js)
  risenScores(ctx, e, o);                                         // uno de los suyos que había muerto (world/risen.js)
  clearScores(ctx, e, o);                                         // algo peligroso demasiado cerca: se corre (ai/keep-clear.js)
  snakeScores(ctx, e, o);                                        // cada serpiente a su manera (ai/snakes.js)
  if (sp.roosts && !w.has(e, 'Livestock')) {
    if (o.Brood > 0) o.Sleep = n.sleep < 0.04 ? 3 : 0;         // la clueca duerme sobre sus huevos (ver Brood): ni en su salida se echa en otro lado
    else if (ctx.clock.isNight && n.hunger > 0.1 && (n.thirst ?? 1) > 0.1) {   // la gallina no ve en la oscuridad: de noche no sale a picotear,
      o.Graze = 0; o.Drink = 0; o.EatBerries = 0;                                  // se sube a su rama a dormir
      o.Sleep = Math.max(o.Sleep, 1.05);
    }
  }
  if (!milk) comfortScores(ctx, e, o);                            // calor o frío: sombra, agua, sol, apiñarse (ai/comfort.js)
  sickScores(ctx, e, o);                                          // con la peste: lo que deja de hacer cada uno (world/sick-ways.js)
  if (w.get(e, 'Species').id === 'coloso') colosoScores(ctx, e, o);       // el gorila que mutó (ai/coloso.js)
  if (w.get(e, 'Species').id === 'socavon') socavonScores(ctx, e, o);
  if (w.get(e, 'Species').id === 'encono') enconoScores(ctx, e, o);
  if (w.get(e, 'Species').id === 'raigon') raigonScores(ctx, e, o);
  if (w.get(e, 'Species').id === 'amasijo') amasijoScores(ctx, e, o);
  if (w.get(e, 'Species').id === 'engendro') engendroScores(ctx, e, o);     // la persona que mutó (ai/engendro.js)
  if (w.get(e, 'Species').id === 'lobizon') lobizonScores(ctx, e, o);       // el lobo que mutó (ai/lobizon.js)
  if (w.get(e, 'Species').id === 'aracne') aracneScores(ctx, e, o);       // la araña que mutó (ai/aracne.js)
  if (w.get(e, 'Species').id === 'sobek') sobekScores(ctx, e, o);         // el cocodrilo que mutó (ai/sobek.js)
  if (w.get(e, 'Species').id === 'atomo') atomoScores(ctx, e, o);         // la lagartija que mutó (ai/atomo.js)
  if (w.get(e, 'Species').id === 'bigfoot') bigfootScores(ctx, e, o);     // Pie Grande (ai/bigfoot.js)
  return o;
}

function nearKill(w, e, tick) {
  const k = myKill(w, w.get(e, 'Brain'), tick), p = w.get(e, 'Position');
  return k && Math.hypot(k.x - p.x, k.y - p.y) < 45 ? k : null;
}
// Con la panza llena y carne de sobra: el oso la tapa y se queda; el zorro la entierra; el lobo se echa cerca con los suyos;
// la serpiente digiere. El valiente cuida más; si tiene hambre, primero come (Hunt vuelve a la presa).
function larderScore(ctx, e, n, kill) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), style = KEEP[w.get(e, 'Species').id], cur = b.job?.type === 'Larder';
  if (style === 'whole') return b.digest && tick < b.digest ? (cur ? 1.3 : 1.1) : 0;
  if (!kill || n.hunger < 0.8 || kill.car.meat < 2) return 0;   // con hambre, primero come (Hunt vuelve a su presa: sin cazar, se come antes)
  const p = w.get(e, 'Position'), d = Math.hypot(kill.x - p.x, kill.y - p.y), bold = mindOf(w, e).bold;
  if ((style === 'cover' || style === 'bury') && !kill.car.hid) return d < 30 ? 1.25 : 0;   // recién comido: primero lo esconde
  if (style === 'bury') return 0;                                                 // el zorro ya lo enterró: se va (se acuerda dónde)
  if (d > 25 || tick - (b.kill?.at ?? tick) > 3 * TICKS_PER_DAY) return 0;
  return (cur ? 0.62 : 0.45) * (0.75 + 0.5 * bold) * (style === 'cover' ? 1.2 : 1) * Math.min(1, kill.car.meat / 6);
}
// Las ganas de fruta: si hay algo que come a su alcance (cuanta más hambre, más lejos mira: ai/forage.js).
function fruitScore(ctx, e, sp, n, smell) {
  const { w, tick } = ctx, id = w.get(e, 'Species').id, F = PLANT_FOOD[id], at = w.get(e, 'Brain').job?.type === 'EatBerries'; if (!F) return 0;
  const v = need(n.hunger) * 1.6 + (F.extra ?? 0) - (at ? 0 : farFruit(ctx, e, sp));
  if (sp.diet === 'grass') return n.hunger < (at ? 0.95 : 0.85) && (at || fruitFor(ctx, e) >= 0) ? v + 0.24 : 0;   // los que pastan: la prefieren al pasto
  if (n.hunger >= (at ? 0.95 : id === 'bear' ? 0.75 : id === 'wolf' || sp.diet === 'dig' ? 0.45 : 0.6) || !at && fruitFor(ctx, e) < 0) return 0;
  return v + (sp.diet !== 'dig' && preyNear(w, e, smell, tick) ? 0.12 : 0.25);                    // con una presa a la vista, primero la caza; si se le escapa, no se queda con hambre al lado de un frutal
}
// Con pasto al lado, nadie cruza medio campo por una fruta; los chicos menos, que caminan poco y afuera del pasto los cazan. Cuanta más hambre, menos se arriesgan:
// medido en una isla chica, el hambriento que iba atrás de las bayas gastaba más de lo que comía, con pasto de sobra alrededor.
// Y si llegó y ya se las habían comido, por un rato come lo que tiene cerca (b.fruitless, lo anota EatBerries).
function farFruit(ctx, e, sp) {
  if (sp.diet !== 'grass') return 0;
  const { w, grid, tick } = ctx, i = fruitFor(ctx, e), p = w.get(e, 'Position'); if (i < 0 || !grassBy(grid, Math.floor(p.x), Math.floor(p.y))) return 0;
  const d = Math.hypot(i % grid.w + 0.5 - p.x, ((i / grid.w) | 0) + 0.5 - p.y) - 3; if (d <= 0) return 0;
  return tick < (w.get(e, 'Brain').fruitless ?? 0) ? 1 : d * (0.02 + 0.03 * need(w.get(e, 'Needs').hunger)) * ((sp.scale ?? 1) > 0.5 ? 0.7 : 1);   // al grande no lo cazan tanto y se anima a ir más lejos, pero tampoco cruza media isla por unas bayas con el pasto a los pies (v821: los elefantes de la isla 5)
}
function grassBy(grid, x, y) {                                           // ¿hay un buen bocado de pasto a tres pasos?
  for (let b = Math.max(0, y - 3); b <= Math.min(grid.h - 1, y + 3); b++) for (let a = Math.max(0, x - 3); a <= Math.min(grid.w - 1, x + 3); a++) if (grid.grass[b * grid.w + a] > 0.3 && grid.passable(a, b)) return true;
  return false;
}
// Ganas de llevarles agua a los animales del corral: bastante si el bebedero está vacío, y si alguno tiene mucha sed va cualquiera, sea pastor o no.
function waterWish(w, grid, pens, e, r) {
  const t = lowTrough(w, grid, pens, 'water', e), c = t ? null : thirstyOne(w, grid, pens, e); if (!t && c == null) return 0;
  const dry = (r.dry ?? []).some(x => w.has(x, 'Livestock') && (w.get(x, 'Needs')?.thirst ?? 1) < 0.3 && pens.includes(grid.pens[penOf(grid, w.get(x, 'Position'))]));
  return dry && (c != null || t.v < 0.8) ? 0.9 : c != null || t.v < 0.8 ? 0.5 : 0.36;
}
// Lo mismo con el comedero: vacío y con alguno de verdad con hambre, no espera a mañana.
function fodderWish(w, grid, pens, e, r) {
  const t = lowTrough(w, grid, pens, 'food', e); if (!t) return 0;
  return t.v >= 0.8 ? 0.36 : (r.hay ?? []).some(x => w.has(x, 'Livestock') && (w.get(x, 'Needs')?.hunger ?? 1) < 0.4 && pens.includes(grid.pens[penOf(grid, w.get(x, 'Position'))])) ? 0.85 : 0.42;
}
// En el corral toma del bebedero, si tiene agua (world/troughs.js). Si está vacío, espera a que alguien lo llene.
function penDrink(ctx, e, t) {
  const on = ctx.w.get(e, 'Brain').job?.type === 'Drink'; if (t >= (on ? 0.98 : 0.6)) return 0;
  const pen = penOf(ctx.grid, ctx.w.get(e, 'Position')); return pen < 0 || !penWater(ctx.grid, pen) ? 0 : t < 0.15 ? 2.5 : need(t) * 1.8 + 0.3;
}
function drinkScore(ctx, e, t) {
  const brain = ctx.w.get(e, 'Brain'), drinking = brain.job?.type === 'Drink';
  if (t >= (drinking ? 0.98 : plannedStep(brain, ctx.tick) === 'Drink' ? 0.85 : 0.6)) return 0;
  const wt = drinking ? null : waterFor(ctx, e);
  if (!drinking && wt == null) return 0;                               // no sabe de agua: sigue paseando (más lejos) a ver si encuentra
  if (wt && t >= 0.22 && !ctx.w.has(e, 'Person')) {                    // ahí vio un cocodrilo (o un lobo): con sed, pero espera
    const dn = dangerNear(brain, wt[0], wt[1], ctx.tick, 6);
    const fear = Math.min(1.2, dangerAt(brain, wt[0], wt[1], ctx.tick));
    if (dn && fear * (1 - thirstDare(ctx.w, e)) > 0.5) { brain.waitWhy = { k: dn.k ?? null, at: ctx.tick }; return (need(t) * 1.8 + 0.3) * 0.3; }
  }
  if (brain.waitWhy && !drinking) brain.waitWhy = null;
  return t < 0.15 ? 2.5 : need(t) * 1.8 + 0.3;                        // muerto de sed: el agua antes que la caza
}
// Recuerda la orilla con agua más cercana un rato (buscar en todos los lagos cuesta).
// Prefiere su aguada de siempre si no le queda mucho más lejos (así cada manada tiene su lugar para tomar).
// Si el lago creció o bajó, la orilla se corrió: busca el borde nuevo de esa misma aguada (no se queda mirando el lugar inundado).
const shoreOk = (grid, t) => grid.passable(t[0], t[1], false) && !!drinkableNear(grid, t[0], t[1]);
function uprootScore(ctx, e, job) {
  const v = ctx.village; if (!v) return 0;
  const block = v.clutterWorks ? 0.45 : v.clutterBlock ? 0.3 : 0, mine = myBother(ctx, e);
  const rest = (v.stumps?.length ?? 0) - (v.clutterBlock ?? 0), tidy = (v.huts?.length ?? 0) >= 3 && rest > 0 && v.stumps.some((i, k) => k >= (v.clutterBlock ?? 0) && !ctx.grid.tree[i] && !ctx.grid.bush[i]) ? Math.min(0.42, 0.16 + rest * 0.012) : 0;
  const s = Math.max(block, tidy, mine ? Math.min(0.5, 0.32 + mine.by * 0.3) : 0);
  if (job === 'Uproot' && ctx.w.get(e, 'Brain').job.phase === 'plant') return 0.6;   // ya la tiene en la mano: la planta antes de ponerse con otra cosa
  return s || (job === 'Uproot' ? 0.2 : 0);
}
// La orilla de la que ya lo corrieron cuando iba a tomar. Los animales de verdad cambian de aguada, o van a otra hora, si en la suya hay gente: antes volvía siempre a la
// misma, lo corrían otra vez, y los lobos y las ovejas que tenían un pueblo entre ellos y su agua se morían de sed. Se le pasa en más o menos medio día.
export function spoiled(b, q, tick) {
  const t = b.water?.t; if (!t || Math.hypot(t[0] - q.x, t[1] - q.y) > 16) return;
  b.dryNo = [...(b.dryNo ?? []).filter(s => s.until > tick), { x: t[0], y: t[1], until: tick + TICKS_PER_DAY * 0.6 }].slice(-5); b.water = null;
}
function shunned(w, e, tick) { const L = w.has(e, 'Person') ? null : w.get(e, 'Brain').dryNo?.filter(s => s.until > tick); return L?.length ? L : null; }
export function waterFor(ctx, e) {
  const { w, grid, tick } = ctx, brain = w.get(e, 'Brain'), p = w.get(e, 'Position'), c = brain.water;
  if (!c || tick - c.at > 300 || (c.t && !shoreOk(grid, c.t))) {
    const px = Math.floor(p.x), py = Math.floor(p.y), id = w.get(e, 'Species')?.id;
    const cold = w.has(e, 'Person') || w.has(e, 'Livestock') ? null : i => 25 * dislike(grid, id, px, py, i % grid.w, (i / grid.w) | 0, brain.likes);   // no cruza la nieve por agua si hay otra (world/habitat.js)
    const no = shunned(w, e, tick);
    let t = (no && nearestWater(grid, px, py, 80, no, cold)) ?? nearestWater(grid, px, py, 80, null, cold) ?? (cold && nearestWater(grid, px, py)), mem = false;
    let m = !w.has(e, 'Person') && bestMemory(brain, 'water', p.x, p.y, 80); if (m && no?.some(s => Math.hypot(s.x - m.x, s.y - m.y) < 8)) m = null;
    if (m && !shoreOk(grid, [m.x, m.y])) {
      const s = nearestWater(grid, m.x, m.y, 8);
      if (s) { m.x = s[0]; m.y = s[1]; } else forget(brain, 'water', m.x, m.y);
    }
    if (m && shoreOk(grid, [m.x, m.y]) && (!t || !cold?.(m.y * grid.w + m.x)) && (!t || Math.hypot(m.x - p.x, m.y - p.y) <= Math.hypot(t[0] - p.x, t[1] - p.y) * 1.5 + 3)) { t = [m.x, m.y]; mem = true; }
    if (t && !w.has(e, 'Person') && dangerAt(brain, t[0], t[1], tick) > 0.5) {   // ahí lo atacaron (un cocodrilo, un lobo): busca otra orilla
      let bs = dangerAt(brain, t[0], t[1], tick);
      for (const [dx, dy] of [[9, 0], [-9, 0], [0, 9], [0, -9], [7, 7], [-7, 7], [7, -7], [-7, -7]]) {
        const s = nearestWater(grid, Math.floor(t[0] + dx), Math.floor(t[1] + dy), 7);
        if (!s) continue;
        const v = dangerAt(brain, s[0], s[1], tick);
        if (v < bs - 0.2) { bs = v; t = s; mem = false; }
      }
    }
    if (!t && !w.has(e, 'Person')) {                                   // no sabe dónde hay agua: sigue al más viejo de los suyos, que sí sabe
      const el = elderWater(w, e);
      if (el) { t = el.t; brain.elder = { e: el.e, at: tick }; }
    }
    brain.water = { at: tick, t, mem };
  }
  return brain.water.t;
}
// Necesidades y conductas de la vida animal (ver world/animal-life.js): compañía, refugio, mamar, jugar, celo, defender crías.
function animalLife(ctx, e, sp, n, restTime, milk) {
  const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), job = b.job?.type, stage = lifeStage(w, e);
  const ls = w.get(e, 'Livestock'), wild = !ls, hp = w.get(e, 'Health'), mind = mindOf(w, e);
  const o = {};
  // Una madre quieta para su cría, o el desafiado que le hace frente al rival.
  o.Hold = b.hold && tick < b.hold.until ? b.hold.score : 0;
  // Retirarse vencido o espantado.
  o.Retreat = b.retreat && tick < b.retreat.until ? 2.4 : 0;
  // Defender a la cría de un depredador (por encima de huir).
  o.Protect = sp.guards && b.protect && tick < b.protect.until && w.has(b.protect.foe, 'Health') && hp.hp > hp.max * (0.5 - 0.3 * mind.bold) ? 2.6 : 0;   // la valiente defiende aunque esté herida
  // Empollar: la gallina silvestre con huevos para poner o un nido con huevos se queda encima. Duerme ahí y de noche no
  // se levanta (no ve en la oscuridad, y los huevos se enfriarían). Una o dos veces por día, de día, sale un rato a comer
  // y tomar agua y vuelve (como la clueca de verdad: una o dos salidas por día de 15 a 30 minutos). Solo deja el nido del
  // todo si se está muriendo de hambre o de sed.
  let broodHas = false;
  if (sp.eggs && wild && (b.clutch || b.nest)) {
    const has = b.clutch || eggsOf(w, e).length, night = ctx.clock.isNight, th = n.thirst ?? 1;
    broodHas = !!has;
    if (!has) { b.nest = null; b.recess = null; }
    else if (b.nest && !b.clutch) {
      if (b.recess && (night || tick > b.recess.until || (n.hunger > 0.75 && th > 0.7))) { b.recess = null; b.recessAt = tick; }   // ya comió (o se hace tarde): vuelve
      else if (!b.recess && !night && sitting(w, e) && (n.energy > 0.35 || n.hunger < 0.25 || th < 0.2)   // primero descansa (dormita sobre los huevos)
        && (n.hunger < 0.45 || th < 0.4 || (tick - (b.recessAt ?? tick) > 0.6 * TICKS_PER_DAY && n.hunger < 0.7)))
        b.recess = { until: tick + 260 };                                // se levanta, se sacude y sale apurada a comer
    }
    o.Brood = !has ? 0 : b.recess || n.hunger < 0.04 || th < 0.04 ? 0.05 : job === 'Brood' ? 1.6 : 1.4;
  }
  // Mamar: la cría va con su madre cuando tiene hambre.
  o.Nurse = milk && n.hunger < (job === 'Nurse' ? 0.97 : 0.75) ? need(n.hunger) * 1.8 + 0.35 : 0;
  // Compañía: solo, sale a buscar a los suyos; el lobo acude al aullido.
  if (social(sp) && !ls?.penned) {
    const call = b.call && tick < b.call.until;
    const lonely = (0.3 + 0.3 * mind.social) * groupK(b, tick) * (1 - soloWish(w, e));                    // el sociable extraña antes a los suyos
    o.Regroup = call && n.hunger > 0.3 ? 0.55 : (n.social ?? 1) < lonely ? (need(n.social ?? 1) * 1.3 + 0.15) * Math.min(1, Math.max(0.1, (n.hunger - 0.2) / 0.5)) : 0;   // con hambre, primero come
  }
  // Refugio de la lluvia, la nieve o el calor, si no tiene hambre ni sed.
  const why = sp.shelter && wild ? shelterReason(grid, ctx.clock.hour, w.get(e, 'Position')) : null;
  o.Shelter = why && !(why === 'calor' && feltOf(b) < -0.05) && n.hunger > 0.55 && (n.thirst ?? 1) > 0.5 && n.energy > 0.15 ? (job === 'Shelter' ? 0.42 : why === 'calor' && sp.diet !== 'grass' ? 0.36 : 0.32) : 0;   // con calor, todos a la sombra (el cazador, a echarse)
  // El jabalí y el chancho no transpiran: con calor se revuelcan en el barro de la orilla (ai/jobs/vital-jobs.js: Wallow).
  o.Wallow = sp.wallows && wild && !(feltOf(b) < -0.05) && (hotNow(grid, ctx.clock.hour) || feltOf(b) > 0.15) && n.hunger > 0.4 && (n.thirst ?? 1) > 0.25 && (job === 'Wallow' || tick >= (b.mudUntil ?? 0) && tick >= (b.wallowAt ?? 0)) ? (job === 'Wallow' ? 0.6 : 0.46) : 0;
  // Las crías juegan entre ellas cuando están comidas y descansadas.
  o.Play = stage === 'young' && !restTime && n.energy > 0.45 && n.hunger > 0.5 && tick >= (b.playAt ?? 0)
    ? (b.playWith != null && tick < (b.playUntil ?? 0) ? 0.5 : job === 'Play' || playmateNear(w, e) != null ? 0.22 * (0.6 + 0.8 * mind.active) : 0) : 0;
  // Celo, una vez por año: los machos adultos se desafían.
  if (sp.rut && wild) {
    const challenged = b.rutFoe && tick < b.rutFoe.until && w.has(b.rutFoe.foe, 'Health');
    const ready = phaseOf(tick) === 2 && w.get(e, 'Sex').sex === 'M' && stage === 'adult' && hp.hp > hp.max * 0.6 && n.energy > 0.3 && n.hunger > 0.4 && tick >= (b.rutUntil ?? 0);
    o.Rut = challenged ? 1.6 : job === 'Rut' ? 0.5 : ready && rivalNear(w, e, tick) != null ? 0.45 * (0.6 + 0.8 * mind.bold) : 0;
  }
  // Tranquilo y comido: se echa un rato (los rumiantes, a rumiar). El perezoso, más seguido.
  const calm = !b.aware && !alarmFresh(b, tick) && !milk;
  o.Loaf = calm && tick >= (b.loafAt ?? 0) && n.hunger > 0.72 && (n.thirst ?? 1) > 0.55
    ? (restTime ? 0.25 : 0.1) + 0.2 * (1 - mind.active) + (RUMINANT.has(w.get(e, 'Species').id) && n.hunger > 0.85 ? 0.08 : 0) : 0;
  // Cansado: se echa despierto hasta reponerse, y recién ahí se levanta (antes juntaba un poco, caminaba dos pasos y volvía a caer).
  const worn = job === 'Loaf' && b.job.worn;
  if (!b.aware && !alarmFresh(b, tick) && (n.energy < SPENT || worn && n.energy < FRESH)) o.Loaf = Math.max(o.Loaf, n.energy < (worn ? 0.35 : 0.06) ? 2 : 1.05);
  // Curiosidad: se acerca a mirar a otro bicho (que no sea ni su cazador ni su presa).
  o.Investigate = !calm || ls?.penned ? 0 : job === 'Investigate' ? 0.3 : curioScore(ctx, e, sp, n, mind);
  { const lk = lowK(b, tick); if (lk < 0.97) for (const k of ['Play', 'Investigate', 'Greet']) if (o[k] > 0) o[k] *= lk; }   // anda sin ganas por lo que le pasó (ai/lived.js)
  if (broodHas) { o.Regroup = 0; o.Investigate = 0; o.Loaf = 0; }    // la clueca se aparta de la bandada y no se distrae: vive para sus huevos
  return o;
}
function curioScore(ctx, e, sp, n, mind) {
  const { w, tick } = ctx, b = w.get(e, 'Brain');
  if (tick < (b.curioAt ?? 0) || mind.curious < 0.3 || n.hunger < 0.6 || (n.thirst ?? 1) < 0.5 || n.energy < 0.35) return 0;
  const id = w.get(e, 'Species').id, known = b.known ?? {};             // lo que ya conoce (miró hace poco) no le llama la atención
  const c = nearest(w, e, sp.sight * 0.9, o => { const oid = w.get(o, 'Species').id;
    return oid !== id && !(tick - (known[oid] ?? -1e9) < 2 * TICKS_PER_DAY) && w.has(o, 'Health') && !w.has(o, 'Carcass')
      && !isPredatorOf(w, o, e) && !isPredatorOf(w, e, o) && !(hunter(sp) && w.has(o, 'Person')) && !w.get(o, 'Brain')?.inside; });
  if (!c) { b.curioAt = tick + 300; return 0; }                    // nada nuevo cerca: no vuelve a fijarse enseguida
  b.curio = c.e;
  return 0.05 + 0.32 * mind.curious;
}

// ¿Hay alguien de su especie durmiendo a menos de 5 casillas?
const herdAsleep = (w, e) => { const id = w.get(e, 'Species').id; return !!nearest(w, e, 5, o => kindred(w.get(o, 'Species').id, id) && w.get(o, 'Brain')?.asleep && !w.has(o, 'Person')); };

// Opciones que comparten todas las especies: seguir a la madre, aparearse, huir, pasear.
// Fuego: los niños y los animales huyen apenas lo ven cerca; los adultos solo si están pegados a las llamas
// o heridos (los que lo están apagando aguantan más, pero se retiran si se queman mucho).
function fleeFire(ctx, e, stage, hp) {
  if (ctx.grid.wave && waveFlee(ctx.grid, e, ctx.w.get(e, 'Position'))) return 3.2;   // viene la gran ola (world/wave-mind.js)
  if (ctx.grid.nave && shipFlee(ctx.grid, e, ctx.w.get(e, 'Position'))) return 2.6;   // se asustó de la nave nodriza (world/mothership-mind.js)
  if (!ctx.grid.fireList?.length && !volcanoActive(ctx.grid) && !ctx.grid.tornados?.length && !ctx.grid.boom && !ctx.grid.falling?.length) return 0;
  const p = ctx.w.get(e, 'Position'), job = ctx.w.get(e, 'Brain').job?.type;
  if (job === 'FleeFire') return 3.2;
  const weak = stage === 'young' || !ctx.w.has(e, 'Person') || (hp && hp.hp < hp.max * 0.45);
  const g = ctx.grid;
  let around = 0;                                                        // lo están rodeando las llamas: sale antes de quedar encerrado
  if (job === 'Extinguish') for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (g.fire?.[(Math.floor(p.y) + dy) * g.w + Math.floor(p.x) + dx]) around++;
  const r = weak ? 5 : job === 'Extinguish' && around < 3 ? 0.9 : 2.2;
  const gust = gale(g, p.x, p.y, 5); if (gust && !(gust.k === 'revivir' && ctx.w.has(e, 'Person'))) return 3.2;                                 // un tornado, una explosión, o un rayo que cayó al lado
  if (fireNear(g, p.x, p.y, r) >= 0 || eruptingNear(g, p.x, p.y, r + 9) >= 0) return 3.2;   // fuego o un volcán en erupción: por encima de dormir o de cualquier otra cosa
  // La lava: mientras el volcán echa, avanza y la huyen de lejos. Después queda quieta enfriándose: la ven quieta, y solo
  // no se le arriman (así pueden ir a tomar a un lago que quedó cerca de la colada, en vez de huir cada vez que se acercan).
  return lavaNear(g, p.x, p.y, g.volcanoes?.some(v => v.state === 'erupting') ? r : Math.min(r, 1.6)) >= 0 ? 3.2 : 0;
}
// Pegado a la boca de su cueva deja que el cazador que anda en otra cosa se le acerque más: está a un salto de meterse. Así son los conejos
// y las marmotas de verdad: cuanto más lejos de la cueva, antes corren. Al que viene derecho o acecha, no le da esa ventaja.
const MINDS_OWN = new Set(['quieto', 'ocupado', 'pasa', 'come', 'oído']);
function holeSide(grid, w, e, t) {
  if (!isBurrower(w.get(e, 'Species').id) || !MINDS_OWN.has(t.intent)) return 1;
  const p = w.get(e, 'Position'), o = refuge(grid, w.get(e, 'Brain'), p.x, p.y, 5, grid.tickNow ?? 0); if (!o) return 1;
  const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y); return d < t.d ? 0.5 + 0.1 * d : 1;
}
const firefighters = ctx => ctx.firefighters ??= [...ctx.w.query('Person', 'Brain')].filter(o => ctx.w.get(o, 'Brain').job?.type === 'Extinguish').length;

// Hasta dónde encuentra comida sin olerla: lo que ve alrededor (con hambre mira más lejos). Más allá, la encuentra solo
// si le llega el olor (ai/smell.js) y sigue el rastro.
export const nearRange = (sp, n) => sp.sight * (n.hunger < 0.5 ? 1.5 : 1.2);
function common(ctx, e, sp) {
  const { w } = ctx;
  const stage = lifeStage(w, e), fam = w.get(e, 'Family');
  let follow = 0;
  if (stage === 'young' && fam?.mother != null && w.has(fam.mother, 'Position')) {
    const p = w.get(e, 'Position'), q = w.get(fam.mother, 'Position');
    const mi = mindOf(w, e); follow = Math.hypot(p.x - q.x, p.y - q.y) > 1.8 + 1.2 * mi.bold + 1.2 * mi.curious ? 0.45 : 0;   // el curioso se aleja más de la madre; el miedoso, casi nada
  }
  const male = w.get(e, 'Sex').sex === 'M', hp = w.get(e, 'Health'), hurt = hp && hp.hp < hp.max * 0.65;
  const beaten = (w.get(e, 'Brain').beatenUntil ?? 0) > ctx.tick;        // perdió la pelea de celo: no se aparea por un día
  const urge = w.has(e, 'Person') ? (ctx.clock?.isNight ? 0.7 : 0.35) + longing(w, e, ctx.tick) : sp.urge ?? 0.35;   // las personas, sobre todo de noche en su casa, antes de dormirse: el trabajo les ganaba siempre (v454)
  // (el ratón y el conejo en celo insisten más: su especie trae su propio número)
  const mate = male && w.get(e, 'Brain').job?.type !== 'Mate' ? (!beaten && canBreed(w, e, ctx.tick) && mateNear(w, e, ctx.tick) ? urge : 0)
    : w.get(e, 'Brain').job?.type === 'Mate' ? urge : 0;
  // Peligro: los aldeanos huyen apenas lo ven. Los animales lo miran (alerta) y salen corriendo si se acerca más de lo
  // que su carácter aguanta o si viene a la carrera. Una alarma de otro bicho los pone alerta; a los nerviosos y a los de su
  // manada que estaban al lado, los hace huir sin haber visto nada.
  let flee = 0, alert = 0;
  const person = w.has(e, 'Person');
  const tough = sp.prey && !hurt;                                        // un cazador sano no le escapa a nadie, salvo a uno fuera de sí que puede más que él
  if (!((tough && !anyMad(ctx.tick)) || w.get(e, 'Livestock')?.penned || safeInside(ctx.grid, w.get(e, 'Brain'), ctx.tick))) {     // un lobo herido huye de los soldados; bajo tierra, a salvo
    // Muerto de hambre o de sed se arriesga, cada uno según su carácter (ai/dare.js): deja que el cazador se arrime más y no
    // pierde el rato vigilando. Con el cazador encima, corre siempre.
    let t = threatNear(w, e); if (tough && t && !madOf(w.get(t.e, 'Brain'), ctx.tick)) t = null;
    const dare = person ? 0 : dareOf(w, e);
    // La clueca no se mueve: echada sobre el nido, chata y callada, confía en que no la vean (levantarse la delataría a
    // ella y a los huevos). Sale disparada recién cuando el cazador la tiene encima o se le viene derecho.
    const sit = !person && sitting(w, e);
    if (person) flee = scaredOf(w, e, t, ctx.tick) ? 2 : 0;
    else if (sit && t) { if (t.d <= 1.3 || (t.seen && charging(w, t.e, e) && t.d < 2.2)) flee = 2; }
    else if (t) {                                                       // según lo que lo ve hacer: huye, se pone alerta o lo vigila de reojo
      const rush = t.seen && charging(w, t.e, e), fd = fleeDistance(w, e) * earlier(w.get(e, 'Brain'), w.get(t.e, 'Species')?.id) * (1 - 0.7 * dare) * (rush ? 1 : holeSide(ctx.grid, w, e, t));
      const r = rush && (dare < 0.4 || t.d < fd * 1.8) ? 'flee' : reactTo(w, e, rush ? { ...t, intent: 'viene' } : t, fd, ctx.tick);
      if (r === 'flee') flee = dare > 0 && t.seen && t.d < 2.5 ? 3.2 : 2;   // lo tiene encima: ni la sed más grande lo deja ahí parado
      else if (r === 'alert' && dare < 0.6) alert = 1.3 * (1 - dare);
    }
    else if (tough || sit) { /* oye la alarma de los demás y se aplasta más contra el nido */ }
    else {
      const b = w.get(e, 'Brain'), al = alarmNow(w, e, b, ctx.tick), p = w.get(e, 'Position');
      if (al && !al.checked && (al.panic || dare < 0.45) && Math.hypot(al.x - p.x, al.y - p.y) < 12) {   // (si ya miró bien y no vio nada, sigue con lo suyo)
        const m = mindOf(w, e), r = alarmReaction(w, e, al, b.job?.type);   // cada aviso pide otra cosa: esconderse del águila, salir del agua...
        // Si hace un rato ya corrió por un aviso igual y no había nadie, el que tiene su cueva cerca levanta la cabeza y mira;
        // y con la panza floja tampoco pierde la comida por un grito de lejos. Al cazador que ve él mismo le corre igual.
        const hunger = w.get(e, 'Needs').hunger, been = b.looked?.k === al.k && ctx.tick < b.looked.until;
        const doubt = !person && !al.saw && isBurrower(w.get(e, 'Species').id) && (been || (hunger < 0.45 && Math.hypot(al.x - p.x, al.y - p.y) > 5));
        if (doubt) alert = 1.2 * (1 - dare);
        else if (r === 'flee') flee = 1.9;
        else if (r === 'alert') alert = 1.2;
        else if (r === 'ground') {
          // Un ave de presa: a la cueva si la tiene a mano (con la sombra encima, a un paso); si no, quieto. Correr por el
          // campo abierto es lo peor, y el búho caza de oído: al que no se mueve le cuesta encontrarlo.
          const air = (al.cls ?? alarmClass(al.k)) === 'air' && isBurrower(w.get(e, 'Species').id);
          if (air && !refuge(ctx.grid, b, p.x, p.y, al.panic ? 3.5 : 9, ctx.tick, al.panic)) alert = al.panic ? 1.95 : 1.2;
          else if (!al.panic && been) alert = 1.2;   // hace un rato corrió por un aviso así y no había nadie: ahora levanta la cabeza y mira
          else if (al.panic || m.nervous * 0.6 + (1 - m.bold) * 0.4 > 0.6) flee = 1.9; else alert = 1.2;
        }
      }
    }
  }
  // Escondido en la cueva después de un susto: se queda el rato que decidió antes de asomarse a mirar si el cazador sigue
  // ahí (ver Flee). Lo saca antes solo el hambre o la sed de verdad, el parto o las crías que lloran de hambre.
  const hid = w.get(e, 'Brain').job, nn = w.get(e, 'Needs');
  // El que salió corriendo llega hasta donde decidió: no se frena a los dos pasos porque el otro miró para otro lado. Después se da vuelta a ver si lo siguen.
  if (!person && hid?.type === 'Flee' && hid.ok && hid.burrow == null && w.get(e, 'Mover').path.length && dareOf(w, e) < 0.5) flee = Math.max(flee, 1.9);
  if (!person && !flee && !tough && ctx.tick < (w.get(e, 'Brain').lookTo ?? 0)) alert = Math.max(alert, 1.25 * (1 - dareOf(w, e)));
  if (hid?.type === 'Flee' && hid.hideUntil != null && ctx.tick < hid.hideUntil && (w.has(e, 'Person') || dareOf(w, e) < 0.35)) flee = Math.max(flee, 1.1);
  return {
    Follow: follow,
    Mate: mate,
    Flee: flee,
    ...(person ? {} : { Alert: alert }),
    FleeFire: fleeFire(ctx, e, stage, hp),
    Hide: stage === 'young' && w.has(e, 'Person') && (w.get(e, 'Brain').job?.type === 'Hide' || (w.get(e, 'Brain').alertUntil ?? 0) > ctx.tick) ? (w.get(e, 'Needs').hunger < 0.3 && !(flee > 0) && foodAt(ctx, e) ? 0.6 : 1.7) : 0,   // un grito de alarma: los chicos corren a casa. Con mucha hambre, si ya no ven nada, salen a comer: en los días de guerra se quedaban escondidos hasta morirse con el almacén lleno                                   // nadie se queda parado al lado de las llamas
    Wander: homePull(w.get(e, 'Brain')),
  };
}

// Con hambre de verdad y nada guardado, buscar comida no es trabajo: ni el duelo, ni la gripe, ni una crisis le sacan las ganas.
// Primero lo seguro (bayas, fruta, el campo maduro, la orilla si tiene caña) y después la caza, que casi siempre se escapa.
const foodAt = (ctx, e) => { const st = ctx.w.get(e, 'Home')?.storage; return foodIn(ctx.w.get(e, 'Inventory')) > 0 || homeFood(ctx.w, e) > 0 || (st != null && ctx.w.has(st, 'Inventory') && foodIn(ctx.w.get(st, 'Inventory')) > 0); };
const famished = (ctx, e, n) => {
  if (!(n.hunger < 0.35) || lifeStage(ctx.w, e) === 'young') return false;
  const st = ctx.w.get(e, 'Home')?.storage;
  return !foodIn(ctx.w.get(e, 'Inventory')) && !homeFood(ctx.w, e) && !(st != null && foodIn(ctx.w.get(st, 'Inventory')));
};
const FAR_FOOD = 60;                                                    // hasta dónde camina por comida el que no tiene nada (lo normal son 34 a 40 casillas; también en villager-jobs.js)
const FOOD_HUNT = ['Forage', 'PickFruit', 'Farm', 'FishShore', 'HuntGame'];
function foodHunt(o, n) {
  const u = {}; for (const k of FOOD_HUNT) if (o[k] >= 1) u[k] = o[k];
  if (o.DrinkWater > 0) u.DrinkWater = o.DrinkWater;
  if (n.sleep < 0.12) u.Rest = o.Rest; if (n.energy < 0.05 || o.Breather >= 1.6) u.Breather = o.Breather;
  return u;
}

// Aldeanos: comer del almacén, recolectar si falta comida, llevar lo recolectado, dormir en casa.
let houseNow = false;                                                   // ¿hay una casa marcada con el lugar limpio y la madera a mano, que nadie tomó? (se mira al pensar, para ordenar los trabajos en think)
function villagerOptions(ctx, e, sp, n, restTime) {
  const { w } = ctx, job = w.get(e, 'Brain').job?.type;
  const inv = w.get(e, 'Inventory'), home = w.get(e, 'Home');
  const carried = foodIn(inv), carriedAll = inv ? total(inv) : 0;
  const store = home?.storage != null ? w.get(home.storage, 'Inventory') : null;
  const inStore = foodIn(store), stock = inStore + pantries(w, ctx.village), got = reach(w, ctx.village, e, store, inStore, ctx.tick) + homeFood(w, e), stored = got || (carried || doorFor(ctx, e) == null ? 0 : 1);   // donde cada cosa tiene dueño, lo que él puede comer (world/economy.js)
  const people = home?.storage != null ? (ctx.villagers ?? 6) : 1;
  const adult = lifeStage(w, e) !== 'young';
  const supper = ctx.clock.hour >= 17 && ctx.clock.hour < 21.5 && stock > people * 2 && stored > 1 && n.hunger < 0.8;   // cenan antes de dormir, si alcanza: el que se acostaba a medio comer amanecía con hambre y sin ganas de nada
  const hungry = n.hunger < (job === 'EatStored' ? 0.95 : plannedStep(w.get(e, 'Brain'), ctx.tick) === 'EatStored' ? 0.85 : supper ? 0.8 : 0.55);
  const vow = adult ? pledged(w.get(e, 'Brain'), ctx.tick) : null;   // lo que le prometió a la voz que se lo pidió al pueblo (world/plea.js)
  const lowStock = stock < people * 12 || (adult && short(w, ctx.village, e, store)) || vow === 'comida' || (ctx.village?.plan?.urgency ?? 0) > 0.3;   // reserva: 12 comidas por aldeano (la primera cosecha tarda más de una semana), y lo que pide la cuenta del líder
  const p = w.get(e, 'Position');
  const vid = ctx.village?.id ?? 0, tile = adult && carriedAll < (inv?.cap ?? 8) && job !== 'Farm' ? findFarmWork(ctx, e, Math.floor(p.x), Math.floor(p.y), seedsIn(store) + seedsIn(inv) > 0) : -1;
  const ripe = adult && ((tile >= 0 && ctx.grid.farm[tile] === FARM.RIPE) || ctx.grid.farmList.some(i => ctx.grid.farm[i] === FARM.RIPE && Math.max(0, ctx.grid.terr?.[i] ?? 0) === vid));   // lo maduro del vecino no cuenta, salvo que se anime a ir por eso
  const farmJob = adult && carriedAll < (inv?.cap ?? 8) && (job === 'Farm' || tile >= 0 || gleanSpot(ctx, e, Math.floor(p.x), Math.floor(p.y)) >= 0);   // sin semillas, las juntan del pasto alto
  // Construcción: madera y piedra según lo que piden los planos, más una pequeña reserva.
  const room = inv ? inv.cap - carriedAll : 0, busy = job === 'Chop' || job === 'Mine' || job === 'MineIron' || job === 'MineGold' || job === 'MineObsidian' || job === 'MineCoal';
  const want = item => demand(ctx.grid, item, ctx.village) - countOf(store, item) - countOf(inv, item);
  const rich = ctx.village?.huts?.length >= 4;
  const plan = ctx.village?.plan, gt = goalTask(ctx.village), reserve = { wood: 10 + (plan?.woodNeed ?? 0) + (gt === 'logger' ? 6 : 0), stone: stoneStock(ctx.village) + (gt === 'miner' ? 10 : 0), iron: ironStock(ctx.village) + (wantsMetal(capOf(ctx.village), store, 'iron') ? 5 : 0), gold: rich ? 10 : wantsMetal(capOf(ctx.village), store, 'gold') ? 3 : 0, obsidian: 6 };
  if (ctx.village?.wantWhaler) for (const k in WHALER_COST) if (reserve[k] != null) reserve[k] = Math.max(reserve[k], WHALER_COST[k] + 4);   // juntan para el barco ballenero
  const order = ctx.village?.order; if (order && reserve[order.item] != null && order.until > ctx.tick) reserve[order.item] += 9; if (vow === 'lena') reserve.wood += 14; else if (vow === 'piedra') reserve.stone += 12;   // un encargo: otro pueblo lo pidió (world/royal-needs.js)   // obsidiana para tallar hachas y picos   // hierro para la herrería, oro como tesoro
  const urged = item => (item === 'wood' && vow === 'lena') || (item === 'stone' && vow === 'piedra') || (order?.item === item && order.until > ctx.tick) || (ctx.village?.urge?.item === item && ctx.village.urge.until > ctx.tick);
  const camping = !ctx.village?.ice && !ctx.village?.race && home?.storage != null && w.get(home.storage, 'Structure')?.kind === 'stash' && countOf(store, 'wood') + countOf(inv, 'wood') < 8;   // sin campamento no hay casas: esa madera es lo primero
  const roofless = home?.hut == null && home?.storage != null && countOf(store, 'wood') + countOf(inv, 'wood') < 6 && ctx.grid.planList.some(i => ctx.grid.plan[i] === 4 && ctx.grid.planOwner[i] === vid);   // la casa marcada y ni un tronco para levantarla
  const gatherScore = (item, me) => !adult || (room < 3 && job !== me) || (job !== me && noneLeft(ctx.village, item, ctx.tick)) ? 0
    : (camping || roofless) && item === 'wood' ? 0.5 : item === 'wood' && ctx.village?.penWork && want(item) > 0 ? 0.4 : want(item) > 0 || (item === 'stone' && ctx.village?.wantStone && countOf(store, item) < reserve[item]) || (urged(item) && countOf(store, item) < reserve[item]) ? 0.31 : countOf(store, item) < reserve[item] ? (TOOL_FOR[item] === 'pick' && (hasTool(w, e, 'pick') || toolsIn(store, 'pick') > 0) ? 0.2 : item === 'iron' || item === 'obsidian' ? 0.15 : 0.1) : 0;   // con un pico a mano dan más ganas
  const planAt = adult && job !== 'Build' && ctx.grid.planList.length > 0 ? findPlan(ctx, e, Math.floor(p.x), Math.floor(p.y), inv, store) : -1, buildJob = adult && (job === 'Build' || planAt >= 0);
  const rackNow = job === 'Build' ? w.get(e, 'Brain').job.kind === 20 : planAt >= 0 && ctx.grid.plan[planAt] === 20;   // el secadero con lugar y madera: se levanta en un rato, así que va antes que despejar para otras obras
  houseNow = planAt >= 0 && ctx.grid.plan[planAt] === 4 && countOf(store, 'wood') + countOf(inv, 'wood') - (ctx.village?.hoeWood ?? 0) >= KINDS[4].need - ctx.grid.planHave[planAt];
  // Ganadería: domar si hay lugar en un corral, dar de comer, ordeñar y carnear.
  const pens = ctx.village?.center ? pensOf(ctx.grid, ctx.village) : [], herd = pens.reduce((s, q) => s + q.cows, 0), half = herd < pens.reduce((s, q) => s + q.cap, 0) / 2;   // un corral a medio llenar apura
  const mineToo = l => (l ?? []).filter(x => w.has(x, 'Position') && pens.includes(ctx.grid.pens[penOf(ctx.grid, w.get(x, 'Position'))]));
  const r = ctx.grid.ranch, free = list => list.some(c => !ctx.grid.cowReserved?.has(c));
  const tamers = ctx.grid.tamers ?? 0;
  // Lo que ya está para ordeñar, esquilar o juntar. Mientras nadie pase hambre ni sed, eso va antes que volver a llenar (v939): el pastor se pasaba el día con el balde y la leche quedaba sin sacar.
  const crop = adult && herd ? mineToo(r.milkable).length + mineToo(r.shearable).length + Math.min(3, mineToo(r.eggs).length) : 0, due = crop ? Math.min(0.2, 0.08 + crop * 0.03) : 0;
  const penGoods = crop ? countOf(inv, 'milk') + countOf(inv, 'egg') + countOf(inv, 'wool') : 0, calm = s => (s < 0.8 && crop && room >= 3 ? Math.min(s, 0.3) : s);
  const tame = job === 'Tame' || (adult && r.room && tamers < Math.max(2, Math.round(people / 10)) && home?.storage != null && wildCowNear(ctx, home.storage, e) != null);
  return {
    // ¡fuego cerca de la aldea! Van los necesarios (más cuanto más grande el incendio), no todo el pueblo; los demás siguen o se alejan.
    Extinguish: adult && w.get(e, 'Health').hp > w.get(e, 'Health').max * 0.5 && (job === 'Extinguish' || (ctx.grid.fireList?.length && ctx.village?.center && nearestFire(ctx.grid, ...ctx.village.center, 26) >= 0
      && firefighters(ctx) < Math.min(10, 3 + Math.ceil(ctx.grid.fireList.length / 3)))) ? 0.9 : 0,
    Escort: adult && (job === 'Escort' || ((ctx.villagers ?? 0) >= 6 && ctx.grid.escortReq?.size && openEscort(ctx, e) != null)) ? (w.has(e, 'Soldier') ? (job === 'Escort' && w.get(e, 'Brain').job.foe != null ? 1.75 : 0.6) : 0.4) : 0,   // acompañar a quien va a zona de lobos   // a buscar a los hijos que quedaron cerca del fuego
    Tame: tame ? (!herd ? 0.5 : half ? 0.42 : 0.3) : 0,             // el primer animal del corral es prioridad
    Feed: adult && (job === 'Feed' || (free(r.hungry) && countOf(store, 'wheat') >= 2 && room >= 2)) ? 0.37 : 0,
    WaterHerd: !adult || !pens.length ? 0 : job === 'WaterHerd' ? 0.6 : calm(waterWish(w, ctx.grid, pens, e, r)),   // llenarles el bebedero
    Fodder: !adult ? 0 : job === 'Fodder' ? 0.6 : Math.max(r.hay?.length && free(r.hay) ? 0.4 : 0, herd ? calm(fodderWish(w, ctx.grid, pens, e, r)) : 0),   // cortar pasto afuera: para el comedero, o para los del corral pelado (así no se gasta el trigo)
    Milk: adult && (job === 'Milk' || (free(r.milkable) && room >= 3)) ? 0.32 + due : 0,
    Craft: !adult ? 0 : job === 'Craft' ? (w.get(e, 'Brain').job.recipe === 'bread' ? 0.42 : 0.3) : !(room >= 3 && ctx.village) ? 0 : craftWish(wantedRecipe(w, ctx.village, store, ctx.villagers ?? 6), vow),
    FishShore: adult && room >= 1 && ctx.grid.fish && hungry && n.hunger < 0.35 && stored === 0 && carried === 0 && (job === 'FishShore' || hasTackle(w, e) || countOf(store, 'rod') + countOf(store, 'net') > 0) ? (waterBy(ctx, e, job) ? 1.25 : 1.16)   // sin nada que comer y con caña: a la orilla
      : adult && room >= 2 && ctx.grid.fish && (job === 'FishShore' || !noneLeft(ctx.village, 'fish', ctx.tick)) && (job === 'FishShore' || anglerCount(w, ctx.tick) < Math.max(1, people / 4)) ? (lowStock ? 0.29 : 0.12) : 0,
    FishBoat: adult && room >= 4 && (job === 'FishBoat' || freeBoat(w, ctx.village?.id ?? 0)) ? (lowStock ? 0.33 : 0.2) : 0,
    Shear: adult && (job === 'Shear' || (free(r.shearable ?? []) && room >= 2)) ? 0.31 + due : 0,
    CollectEgg: job === 'CollectEgg' || (free(r.eggs ?? []) && room >= 1) ? 0.3 + due : 0,   // también los niños juntan huevos
    Butcher: adult && (job === 'Butcher' || (free(r.cull) && room >= 7)) ? (ctx.village?.lowFood === 2 ? 0.55 : 0.3) : 0,
    Manure: adult && inv && (job === 'Manure' || ((stock > people || w.get(e, 'Brain').task === 'farmer') && !hungry && manureSpot(ctx, e, p.x, p.y))) ? (w.get(e, 'Brain').task === 'farmer' ? 0.36 : 0.3) : 0,   // juntar bosta y abonar el campo
    Chop: gatherScore('wood', 'Chop'),
    Uproot: adult && room >= 1 ? uprootScore(ctx, e, job) * (rackNow ? 0.5 : 1) : 0,   // despejar: lo que frena una obra o un campo va primero; lo que estorba, según cada uno
    Mine: gatherScore('stone', 'Mine'),
    MineIron: gatherScore('iron', 'MineIron') * (ctx.grid.oreList?.length ? 1.2 : 0),
    MineGold: gatherScore('gold', 'MineGold') * (ctx.grid.oreList?.length ? 0.9 : 0),
    MineObsidian: (ctx.grid.obsidianCount ?? 0) > 0 ? gatherScore('obsidian', 'MineObsidian') : 0,   // obsidiana: solo donde se enfrió la lava
    MineCoal: adult && inv ? mineScore(ctx, e, { job, store, room, inv }) : 0,   // abrir la mina de carbón o bajar a trabajar
    DigClay: adult && inv && (room >= 3 || job === 'DigClay') ? clayScore(ctx, e, { job, store, inv, lowStock }) : 0,   // barro de la orilla (world/pottery.js)
    Flense: adult && inv ? flenseScore(ctx, e, { job, store, room, people, lowStock }) : 0,   // la ballena que dejó el mar (world/whaling.js)
    WhaleHunt: adult && inv ? crewScore(ctx, e, { job, n }) : 0,
    UnloadShip: adult && inv ? unloadScore(ctx, e, { job, room }) : 0,
    Build: !buildJob ? 0 : rackNow ? 0.6 : home && (home.hut == null || !w.has(home.hut, 'Structure')) && ctx.grid.planList.some(i => ctx.grid.plan[i] === 4) ? 0.6 : ctx.grid.planList.some(i => ctx.grid.plan[i] === 4 && ctx.grid.planOwner[i] === vid) ? 0.5 : ctx.village?.fortify === 2 ? 0.44 : planAt >= 0 && (ctx.grid.plan[planAt] === 1 || ctx.grid.plan[planAt] >= 22) ? 0.42 : 0.33,   // sin techo: primero levantar la casa
    Upgrade: adult && (job === 'Upgrade' || (ctx.village?.upgrading != null && (ctx.village?.upgradeBy == null || ctx.village?.upgradeBy === e)
      && Object.entries(ctx.village?.upgradeNeed ?? {}).every(([k, n]) => countOf(store, k) + countOf(inv, k) >= n))) ? (ctx.village?.upgrading === ctx.village?.storage ? 0.48 : 0.32) : 0,   // el campamento es de todos: se animan antes
    EatStored: hungry && (carried > 0 || stored > 0) ? Math.max(need(n.hunger) * 1.6 + 0.25, supper ? 0.65 : 0) : 0,
    Forage: !adult || (inv && total(inv) >= inv.cap && !(n.hunger < 0.35 && stored === 0 && carried === 0)) ? 0 : (hungry && stored === 0 && carried === 0) ? 1.2 : lowStock ? 0.36 : 0.05,
    PickFruit: !adult || !inv ? 0 : pickScore(ctx, e, { job, n, store, people, stored, carried, room, lowStock }),
    PlantOrchard: adult && room >= 1 && (job === 'PlantOrchard' || (ctx.village?.orchardPlan && ctx.village.orchardBy == null && home?.storage != null)) && !(hungry && stored === 0) ? 0.3 : 0,   // un frutal nuevo de lo que ya juntaron
    Farm: !farmJob ? 0 : hungry && stored === 0 && carried === 0 && (job === 'Farm' ? w.get(e, 'Brain').job.work === 'harvest' : tile >= 0 && ctx.grid.farm[tile] === FARM.RIPE) ? 1.3 : ctx.village?.bare && w.get(e, 'Brain').task === 'farmer' && n.hunger > (job === 'Farm' ? 0.35 : 0.42) && n.hunger < 0.9 ? 1.25 : n.hunger < 0.35 && stored === 0 && carried === 0 ? 0.2 : ripe && lowStock ? 0.6 : (ctx.village?.sowGap ?? 0) > 0 ? 0.5 : 0.34,   // cosechar lo maduro antes que pasar hambre                             // la granja va antes que recolectar si no falta comida
    // Miel de un panal silvestre: se ahúma y se saca lo que sobra.
    Honey: adult && room >= 3 && (job === 'Honey' || (ctx.grid.hives?.length && hiveForHarvest(ctx.grid, p.x, p.y, 30, ctx.tick, e))) ? (lowStock ? 0.3 : 0.17) : 0,
    Haul: penGoods >= 6 || penGoods && room < 3 ? 0.55 : carriedAll >= (inv?.cap ?? 8) ? (lowStock && countOf(inv, 'wheat') >= 8 ? 0.8 : 0.6) : carriedAll > 0 && job !== 'Forage' && job !== 'Farm' && !['PickFruit', 'PlantOrchard', 'Honey', 'Build', 'Upgrade', 'Craft', 'FishShore', 'FishBoat', 'Tame', 'Feed', 'Fodder', 'WaterHerd', 'Milk', 'Shear', 'CollectEgg', 'Butcher', 'HuntGame', 'Flense', 'WhaleHunt', 'UnloadShip', 'Dry', 'Driftwood', 'Iglu', 'SkinBoat', 'SealHunt', 'TendLamp'].includes(job) && !busy ? 0.25 : 0,
    StockHome: inv ? stockScore(ctx, e, { job, room, hungry }) : 0,   // buscar comida para su casa (world/pantry.js)
    HuntGame: huntScore(ctx, e, { energy: n.energy, adult, busy, job, stored, carried, hunger: n.hunger, lowStock, people, store, room }),   // cazar: más cuanto menos comida hay (world/hunting.js)
    Rest: n.hunger < 0.15 && (carried > 0 || stored > 0) && w.get(e, 'Brain').job?.type === 'EatStored' ? 0.9 : famished(ctx, e, n) && n.sleep < 0.35 && (FOOD_HUNT.includes(job) || job === 'Rest') ? (job !== 'Rest' ? (n.sleep < 0.03 ? 2.5 : 0.5) : 2)   // salió a buscar comida: sigue hasta no dar más; si cae rendido, junta fuerzas de verdad (despertarse a cada rato lo dejaba dando dos pasos y volviendo a caer)
      : n.sleep < 0.05 ? 2.5 : n.sleep < 0.12 ? 1.6 : restTime ? (job === 'Rest' || n.sleep < BED ? 0.45 + need(n.sleep) * 0.5 : 0) : need(n.sleep) ** 1.5,   // el que va a comer porque se muere de hambre llega: antes el sueño lo hacía volver a la cama a mitad de camino, una y otra vez
    Breather: n.energy < SPENT || job === 'Breather' && n.energy < 0.7 ? (n.energy < (job === 'Breather' ? 0.3 : 0.06) ? 1.6 : 0.85) : 0,   // cansado, no con sueño: se sienta un rato
    ...humanNeeds(ctx, e, n, job, adult),
  };
}

// Ganas de ir a cosechar: según lo que falta en el almacén y lo que hay maduro a mano. Se piensa cada tanto, no en cada paso.
function pickScore(ctx, e, { job, n, store, people, stored, carried, room, lowStock }) {
  const b = ctx.w.get(e, 'Brain'), starving = n.hunger < 0.35 && stored === 0 && carried === 0;
  const eager = b.pickMuch ? 1.24 : 1.18;                                  // un árbol cargado llena más que una mata: va antes
  if (job === 'PickFruit') return starving ? eager : 0.3;
  if ((room < 3 || !store) && !starving) return 0;                        // el que se muere de hambre come del árbol aunque traiga la bolsa llena de leña
  if (!(b.pickAt > ctx.tick) || b.pickHungry !== starving) {
    const p = ctx.w.get(e, 'Position'), f = findHarvest(ctx.grid, Math.floor(p.x), Math.floor(p.y), { store, people, foodOnly: starving, self: e, tick: ctx.tick, max: starving ? FAR_FOOD : undefined });
    b.pickAt = ctx.tick + 60; b.pickHungry = starving; b.pickWant = f?.want ?? 0; b.pickFungi = !!f && isFungus(plantOf(ctx.grid, f.i)); b.pickEat = !!f && !!GOOD_FOODS[plantOf(ctx.grid, f.i).item]; b.pickMuch = !!f && ctx.grid.fruit[f.i] >= 2;
  }
  return !b.pickWant ? 0 : starving ? (b.pickMuch ? 1.24 : 1.18) : lowStock && b.pickEat ? 0.37 : 0.08 + 0.22 * b.pickWant;
}

// Sed, higiene, diversión y calor (ver world/human-needs.js).
function humanNeeds(ctx, e, n, job, adult) {
  const { w, tick, clock, grid } = ctx, b = w.get(e, 'Brain');
  const thirst = n.thirst ?? 1, clean = n.clean ?? 1, fun = n.fun ?? 1, warm = n.warm ?? 1, hour = clock.hour;
  const busy = (ctx.village?.lowFood ?? 0) > 0 || (ctx.village?.plan?.urgency ?? 0) > 0.5, invited = b.chatWith != null && tick < (b.chatUntil ?? 0);
  const evening = hour >= 17.5 && hour < (ctx.village?.plaza != null || ctx.village?.tavern != null ? 21.5 : 20.5);   // con plaza o taberna, la noche se estira
  const lit = ctx.village?.plaza != null && w.get(ctx.village.plaza, 'Structure')?.lit;   // el fogón prendido llama a la ronda
  return {
    DrinkWater: thirst < (job === 'DrinkWater' ? 0.98 : plannedStep(b, tick) === 'DrinkWater' ? 0.85 : 0.45) ? (thirst < 0.15 ? 2.4 : need(thirst) * 1.8 + 0.3) : 0,
    Bathe: clean < (job === 'Bathe' ? 0.98 : 0.3) && n.hunger > 0.3 ? need(clean) * 0.9 + 0.22 : 0,
    Leisure: job === 'Leisure' ? (fun < 0.97 || b.job.kind === 'fire' ? 0.5 : 0) : invited && fun < 0.9 ? 0.55
      : fun < 0.3 ? (need(fun) * 1.2 + 0.25) * (busy && n.hunger < 0.45 ? 0.6 : 1) : evening && fun < (lit ? 0.95 : 0.8) ? (busy ? 0.15 : 0.62) : !adult && fun < 0.7 ? 0.32 : 0,
    WarmUp: warm < (job === 'WarmUp' ? 0.95 : 0.35) ? need(warm) * 1.6 + 0.4 : 0,
  };
}

const VITAL = new Set(['Drink', 'EatBerries', 'Graze', 'Root', 'Grub', 'Fish', 'OpenMound', 'EatLarder', 'NabBug', 'OpenAnts', 'BearGraze', 'PawFish']);
const HURRY = new Set(['StepAside', 'Flee', 'FleeFire', 'Retreat', 'Hide', 'Hunt', 'Defend', 'Succor', 'Stand', 'Protect', 'Threaten', 'Charge', 'Frenzy', 'LeadAway', 'Rescue', 'Unbind', 'CarryHome', 'Capture', 'Evacuate', 'Sleep', 'DrinkWater', 'Drink', 'DenHide', 'DenFood', 'DenStay', 'BearCub', 'BearNurse', 'BearDuel', 'Contest', 'Scraps', 'Oust']);
// Las ganas de caminar: pocas, salvo que esté yendo a su bioma (world/habitat.js); de la nieve se va con apuro.
const homePull = b => (b?.mv?.bio == null ? 0.08 : b.mv.cold ? 1 : pullHome(b));
// En paz (world/whisper.js): no ataca ni se pelea con nadie. Si lo atacan se va, y el cazador sale a cazar solo cuando el hambre aprieta.
const FIGHTS = ['Charge', 'March', 'Threaten', 'Contest', 'Raid', 'Defend', 'Stand', 'Repel', 'Succor', 'Brawl', 'Protect', 'Rut', 'RutPit', 'BearDuel', 'LionDuel', 'ApeDuel', 'Oust', 'OustCub', 'StandGround', 'FaceOff', 'Mob', 'PetScrap', 'PetShoo', 'PetHiss', 'Filch', 'Expel', 'RaidHive', 'RaidBurrow', 'Punish', 'KeepApart'];
const KILLS = ['Hunt', 'Track', 'HuntGame', 'SealHunt', 'WhaleHunt', 'FrogHunt'];
function peaceful(ctx, e, o) {
  const { w } = ctx, b = w.get(e, 'Brain'), eating = b.job?.type === 'Hunt' && b.job.target != null && w.has(b.job.target, 'Carcass');
  b.brawl = null; for (const k of FIGHTS) if (o[k]) o[k] = 0;
  if (w.get(e, 'Needs').hunger >= FED) for (const k of KILLS) if (o[k] && !(k === 'Hunt' && eating)) o[k] = 0;
  for (const k of ['Leisure', 'Groom', 'ApeGroom', 'Rub', 'Lick', 'Regroup', 'Greet']) if (o[k] > 0) o[k] *= 1.3;   // y busca más la compañía de los suyos
}
// Hacer monedas y salir a buscar metal para eso (world/coinage.js): vale para todas las razas que las usen.
function coinScores(ctx, e, S, ores) {
  const v = ctx.village; if (!v || v.storage == null || v.evac || v.move || S.Flee > 0 || S.FleeFire > 0 || S.Hide > 0 || S.Defend > 0) return; const cap = capOf(v), s = mintScore(ctx, e, cap); if (s) S.Mint = s;
  const k = metalOf(cap).job, raw = ores[k]; if (raw && wantsMetal(cap, ctx.w.get(v.storage, 'Inventory'), k === 'MineGold' ? 'gold' : 'iron', ctx.villagers)) S[k] = Math.max(S[k] ?? 0, raw, goldFever(ctx.w, e, v, cap, ctx.tick, ctx.villagers));   // el de la idea es el que más ganas tiene
}
// Las tres ganas más fuertes, de mayor a menor (si empatan, la que está antes en la lista).
function topThree(scores) {
  let a = null, b = null, c = null, x = 0, y = 0, z = 0;
  for (const k in scores) {
    const s = scores[k];
    if (s > x) { c = b; z = y; b = a; y = x; a = k; x = s; } else if (s > y) { c = b; z = y; b = k; y = s; } else if (s > z) { c = k; z = s; }
  }
  const out = [], r = s => Math.round(s * 100) / 100;
  if (a !== null) out.push([a, r(x)]); if (b !== null) out.push([b, r(y)]); if (c !== null) out.push([c, r(z)]);
  return out;
}
const WOODWORK = ['Uproot', 'Chop'];
// ¿Sigue en el almacén lo que fue a buscar para la obra?
function stuffFor(ctx, job) {
  const store = job.st != null ? ctx.w.get(job.st, 'Inventory') : null, k = KINDS[job.kind];
  return !!store && !!k && ctx.grid.plan[job.tile] === job.kind && countOf(store, k.item) - (k.item === 'wood' ? ctx.village?.hoeWood ?? 0 : 0) > 0;
}
const ON_PREY = new Set(['stalk', 'chase', 'butcher', 'home']), ON_HOLD = [...WORK, 'Leisure', 'Command', 'Council', 'Socialize', 'Patrol'];
const INERTIA = { LeanTo: 0.3, WaterHerd: 0.35, Fodder: 0.3, TieVisit: 0.3, TieHost: 0.35, StockHome: 0.3, DarkVoice: 1, EatUni: 0.6, BringUni: 0.5, StashUni: 0.4, BuryUni: 0.4, TakeHorn: 0.4, UseHorn: 0.5, AskPardon: 0.4, Forgive: 0.6, Manure: 0.35, HornCharge: 0.5, LapRest: 0.5, SitLap: 0.5, SeekLap: 0.2, March: 0.4, Mint: 0.35, OpenShop: 0.35, ShopKeep: 0.3, ShopVisit: 0.35, Ward: 0.35, Workbench: 0.4, Barter: 0.3, Span: 0.4, Unpack: 1, FirstWork: 0.35, GuideBranch: 0.4, Nurture: 0.35, HealBeast: 0.5, Resprout: 0.35, Woodland: 0.15, OwnTree: 0.4, TreeHide: 1, MoonDance: 0.3, SmokeMeat: 0.4, Pitch: 0.3, Whittle: 0.35, Roast: 0.4, WarDrum: 0.3, WatchDuel: 0.3, TrophyHunt: 0.5, Scout: 0.6, Decamp: 0.6, Delve: 0.4, Mason: 0.3, TeachLore: 0.35, ReadLore: 0.35, Cellar: 0.35, Smith: 0.4, Forgesong: 0.3, Carve: 0.3, GrudgeHunt: 0.5, Dry: 0.3, Meld: 0.3, TendDome: 0.35, Observe: 0.25, Ring: 0.3, Scan: 0.35, CradleCare: 0.4, Flash: 1, GazeAlien: 0.4, Attend: 0.3, Haggle: 0.3, Envoy: 0.4, Receive: 0.5, Lookout: 0.35, Tend: 0.35, ApeNest: 0.6, ApeDuel: 0.5, Stand: 0.3, Repel: 0.3, Fodder: 0.3, Escort: 0.3, Hide: 0.5, FleeFire: 0.5, Rescue: 0.6, Extinguish: 0.4, Sleep: 0.3, Rest: 0.3, Hunt: 0.4, Larder: 0.3, Scraps: 0.25, Iglu: 0.3, SealHunt: 0.35, SkinBoat: 0.3, Umiak: 0.4, Driftwood: 0.3, TendLamp: 0.4, Flee: 0.4, EatStored: 0.4, Forage: 0.2, PickFruit: 0.3, PlantOrchard: 0.4, Haul: 0.3, Farm: 0.25, Build: 0.25, Chop: 0.25, Uproot: 0.3, Mine: 0.25, MineIron: 0.25, MineGold: 0.25, MineObsidian: 0.25, MineCoal: 0.35, Evacuate: 0.5, Tame: 0.5, Feed: 0.3, Milk: 0.3, FishShore: 0.3, FishBoat: 2, Flense: 0.35, WhaleHunt: 0.6, UnloadShip: 0.35, SickBed: 0.5, TreatPatient: 0.5, Craft: 0.3, Honey: 0.3, RaidHive: 0.4, Track: 0.3, Shear: 0.3, CollectEgg: 0.3, Butcher: 0.3, HuntGame: 0.4, Upgrade: 0.3, Dig: 0.25, DenDig: 0.25, DenTend: 0.35, DenFood: 0.4, DenEat: 0.3, DenHide: 0.4, Hoard: 0.3, EatLarder: 0.4, Nest: 1, VisitKits: 0.4, RaidBurrow: 0.4, StayIn: 1, Convalesce: 0.4, Wallow: 0.3, CoolOff: 0.2, GetWarm: 0.2, HoleUp: 0.2, Watch: 0.15, Defend: 0.5, Train: 0.2, ArmUp: 0.3, Nurse: 0.3, Regroup: 0.2, Alert: 0.2, Loaf: 0.25, Investigate: 0.2, Protect: 0.5, Threaten: 0.25, Charge: 0.5, LeadAway: 0.3, Rut: 0.3, Retreat: 0.5, DrinkWater: 0.4, Bathe: 0.3, Leisure: 0.2, WarmUp: 0.4, BringFood: 0.4, Comfort: 0.25, FillDen: 0.4, LendHand: 0.35, Council: 0.35, MakeUp: 0.35, PrideRest: 0.2, LionBack: 0.3, LionRoam: 0.3, Roar: 0.4, HeadRub: 0.4, LionLair: 0.4, NurseAunt: 0.4, TailPlay: 0.3, LionDuel: 0.5, OustCub: 0.4 };           // no abandonar una persecución a medias
export function think(ctx, e) {
  const brain = ctx.w.get(e, 'Brain'); if (brain.job?.type === 'WhaleHunt' && brain.job.aboard) return 'WhaleHunt';   // en alta mar no se baja nadie: decide de nuevo al volver
  if (brain.canoe != null) return brain.march?.ship === brain.canoe ? 'March' : !aboard(ctx.w, e) ? 'Umiak' : brain.trade ? 'Caravan' : 'Envoy';   // ni del bote de cuero o del barco de carga
  if (brain.mad?.z) { brain.why = [['Zombie', 3]]; return 'Zombie'; }   // ya no decide nada (world/zombie.js)
  if (brain.tox && ctx.tick < brain.tox.fit && !brain.inside && !brain.nb) { brain.why = [['Writhe', 3]]; return 'Writhe'; }   // le dio un ataque: el cuerpo no le responde (world/mutagen-sick.js)
  if (heeding(ctx, e)) { brain.why = [['Heed', 3]]; return 'Heed'; }   // un dios le dijo que vaya: va (world/whisper.js)
  const scores = options(ctx, e);
  const birth = birthJob(ctx, e, scores);                           // pariendo, recién nacida o ayudando en un parto (ai/jobs/birth-jobs.js)
  if (birth) { brain.why = [[birth, 3]]; return birth; }
  if (brain.turn) { brain.why = [['ClockTurn', 3]]; return 'ClockTurn'; }   // el Reloj lo está cambiando (world/rewind.js)
  const bound = ctx.w.has(e, 'Person') && !madOf(brain, ctx.tick) ? captiveState(ctx, e, scores) : null; if (bound) { brain.why = [[bound, 3]]; return bound; }   // preso, llevando a un preso o volviendo a su casa (ai/jobs/captive-jobs.js)
  const held = ctx.w.has(e, 'Person') ? carryState(ctx, e, scores) : null; if (held) { brain.why = [[held, 3]]; return held; }   // en brazos de otro, con otro en brazos, o malherido (ai/jobs/carry-jobs.js)
  if (madOf(brain, ctx.tick) && !(scores.FleeFire > 0)) { brain.why = [['Frenzy', 3]]; return 'Frenzy'; }   // fuera de sí (world/frenzy.js): solo las llamas lo frenan
  if (calmOf(brain, ctx.tick)) peaceful(ctx, e, scores);
  for (const job in brain.cooldown) if (ctx.tick < brain.cooldown[job]) scores[job] = 0;
  if (!ctx.w.has(e, 'Person')) {                                  // cada animal con sus ganas del momento (ver ai/mind.js)
    const n = ctx.w.get(e, 'Needs');
    if (scores.Sleep > 0 && n?.hunger < 0.12 && n.energy > 0.5) { scores.Sleep = 0; if (scores.Wander > 0) scores.Wander = Math.max(scores.Wander, 0.5); }   // descansado y muerto de hambre no se vuelve a echar: sale a buscar (un lobo durmió así su último día entero)
    applyWhims(scores, e, ctx.tick, ctx.rng);
    if (brain.mem && (ctx.tick + e) % 5 === 0) tidyMemory(brain, ctx.tick);
  }
  const rawRepel = scores.Repel ?? 0, rawArmy = { Defend: scores.Defend ?? 0, Watch: scores.Watch ?? 0, Patrol: scores.Patrol ?? 0 };
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break) { const chop = scores.Chop ?? 0, raw = { Lookout: scores.Lookout ?? 0, Tend: scores.Tend ?? 0 }, ores = { MineGold: scores.MineGold ?? 0, MineIron: scores.MineIron ?? 0 }; iceScores(ctx, e, scores); alienScores(ctx, e, scores); dwarfScores(ctx, e, scores); orcScores(ctx, e, scores); neanderScores(ctx, e, scores); elfScores(ctx, e, scores); forestScores(ctx, e, scores); townScores(ctx, e, scores, raw); startScores(ctx, e, scores, chop); coinScores(ctx, e, scores, ores); shopScores(ctx, e, scores); armyScores(ctx, e, scores, rawArmy); }   // la vida en la isla de hielo (ai/jobs/ice-jobs.js)
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break) { sparingScores(ctx, scores); tradeScores(ctx, e, scores); envoyScores(ctx, e, scores); tieScores(ctx, e, scores); warScores(ctx, e, scores, { Repel: rawRepel }); }   // el que salió a comerciar o a llevar un recado, y el que lo atiende (ai/jobs/trade-jobs.js y envoy-jobs.js)
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break) { aimScores(ctx, e, scores); useScores(ctx, e, scores); }   // lo que aprendió en su pueblo (world/customs.js) y lo que quiere lograr (world/aims.js)
  planScores(ctx, e, scores);                                     // su plan de varios pasos (ai/inner.js)
  if (brain.whisp?.yes && !brain.whisp.done) heedScores(ctx, e, scores);   // le hizo caso a un susurro (world/whisper.js)
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break && !ctx.village?.evac) carryScores(ctx, e, scores);   // hay un herido tirado: ¿va a ayudarlo?
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break) captiveScores(ctx, e, scores);   // uno se le rindió, o hay un preso que atender
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break) leanScores(ctx, e, scores);   // no tiene casa: un refugio de ramas (world/lean-to.js)
  if (ctx.w.has(e, 'Person')) dutyScores(ctx, e, scores);          // con un bebé en brazos, o por parir, nadie hace guardia (world/motherhood.js)
  if (ctx.w.has(e, 'Person')) saveScores(ctx, e, scores);          // hay un chico en peligro: ¿se anima a ir?
  unbindScores(ctx, e, scores);                                   // uno de los suyos quedó pegado en una telaraña o en las raíces
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break) cheerScores(ctx, e, scores);   // festejar una hazaña (world/renown.js)
  if (ctx.w.has(e, 'Person') && brain.lapBy) lapScores(ctx, e, scores);   // un unicornio se le arrimó: ¿se sienta con él? (ai/unicorn.js)
  struckScores(ctx, e, scores);                                   // le están pegando: primero eso (ai/struck.js)
  const current = brain.job?.type, tower = aloft(brain.job);
  if (tower) scores.Flee = scores.Hide = 0;                       // arriba de la torre una fiera no lo alcanza: bajar corriendo sería ir hacia ella
  if (current && scores[current] > 0) scores[current] += INERTIA[current] ?? 0.15;
  // Con hambre y sed a la vez, primero termina una cosa. Las dos ganas pesan parecido y se turnaban a cada paso: no llegaba ni al agua ni a la comida.
  if (scores[current] > 0 && VITAL.has(current) && !ctx.w.has(e, 'Person')) { const n = ctx.w.get(e, 'Needs'); if (Math.min(n.hunger, n.thirst ?? 1) < 0.35) scores[current] += 0.3; }
  if (current === 'Build' && brain.job.phase === 'go' && scores.Build > 0) for (const j of WORK) if (j !== 'Build' && scores[j] >= scores.Build) scores[j] = scores.Build - 0.01;   // con el material en la mano termina la obra antes de ponerse con otro trabajo
  // El que va a buscar el material también la sigue, mientras el material esté. Al elegir la obra, houseNow (abajo) ya no la ve y despejar volvía a ganar: a los pocos pasos se daba vuelta, veía la casa otra vez
  // y volvía por la madera, decenas de veces seguidas sin hacer ninguna de las dos (v936). Un susto, el hambre, el sueño o la gente siguen pesando como siempre.
  if (current === 'Build' && brain.job.phase === 'fetch' && scores.Build > 0 && stuffFor(ctx, brain.job)) for (const j of WOODWORK) if (scores[j] >= scores.Build) scores[j] = scores.Build - 0.01;
  // Y entre talar y despejar, primero termina el árbol al que iba.
  if (WOODWORK.includes(current) && scores[current] > 0) for (const j of WOODWORK) if (j !== current && scores[j] >= scores[current]) scores[j] = scores[current] - 0.01;
  // El que iba a despejar o a talar y ve una casa con el lugar limpio y la madera lista, levanta primero esa. Seguían limpiando el terreno de la próxima, y la que se podía terminar quedaba días esperando (v900).
  if (houseNow && current !== 'Build' && scores.Build > 0 && !(WOODWORK.includes(current) && (brain.job.phase === 'plant' || (brain.job.phase !== 'tool' && !ctx.w.get(e, 'Mover').path.length)))) for (const j of WOODWORK) if (scores[j] >= scores.Build) scores.Build = scores[j] + 0.01;
  if (current === 'HuntGame' && scores.HuntGame > 0 && ON_PREY.has(brain.job.phase)) {
    const N = ctx.w.get(e, 'Needs'), hold = s => { for (const j of s) if (scores[j] >= scores.HuntGame) scores[j] = scores.HuntGame - 0.01; }; hold(ON_HOLD);
    if (N.hunger > 0.2) hold(['EatStored', 'Forage', 'PickFruit']); if ((N.thirst ?? 1) > 0.2) hold(['DrinkWater']); if (N.sleep > 0.15) hold(['Sleep', 'Rest']); if (N.energy > 0.06) hold(['Breather']); hold(['Bathe']); if (brain.job.phase === 'chase') hold(['Punish', 'SeeDead']);   // un poco de hambre, sed o cansancio se aguanta: la presa no
  }   // con la presa a la vista, o carneándola, no la deja por algo que puede esperar (ni el líder para ir a dar órdenes)
  if (current === 'Tame' && scores.Tame > 0 && brain.job.phase === 'lead') {   // con el animal ya atrás suyo, lo termina de llevar: la sed o el hambre de verdad, el sueño y los peligros siguen mandando
    const N = ctx.w.get(e, 'Needs'), hold = s => { for (const j of s) if (scores[j] >= scores.Tame) scores[j] = scores.Tame - 0.01; }; hold(ON_HOLD.filter(j => j !== 'Tame'));
    if (N.hunger > 0.25) hold(['EatStored']); if ((N.thirst ?? 1) > 0.25) hold(['DrinkWater']); if (N.energy > 0.15) hold(['Rest', 'Breather']);
  }
  if (current === 'Craft' && scores.Craft > 0 && brain.job.recipe === 'bread') for (const j of ON_HOLD) if (j !== 'Craft' && scores[j] >= scores.Craft) scores[j] = scores.Craft - 0.01;   // ya tiene el trigo apartado para el molino: termina el pan. De cada diez que empezaban, nueve lo dejaban por un rato libre u otra tarea
  if (current === 'Dry' && scores.Dry > 0) for (const j of [...WORK, 'Leisure']) if (scores[j] >= scores.Dry) scores[j] = scores.Dry - 0.01;   // con el pescado en la mano, primero lo cuelga: si no, dejaba el viaje a la mitad por cualquier otro trabajo o un rato libre
  if (ctx.w.has(e, 'Person')) roused(ctx, e, scores);
  if (ctx.w.has(e, 'Person') && !ctx.w.get(e, 'Mood')?.break) bedtime(ctx, e, scores);   // el cansado se va a dormir, y el dormido termina de dormir (ai/bedtime.js)
  let best = 'Wander', top = 0, second = -1;                       // sin ganas de nada, camina. Con -1 ganaba la primera tarea de la lista aunque valiera 0, y repetía esa sin moverse
  for (const job in scores) { const s = scores[job]; if (s > top) { second = top; top = s; best = job; } else if (s > second) second = s; }
  brain.why = topThree(scores);                                    // para la ficha: lo que más quiere ahora
  // Un animal que está por cambiar de idea y las dos ganas pesan casi lo mismo: duda. Se frena y mira para los dos lados
  // un momento (el nervioso más; el valiente casi nada) antes de cambiar. Se ve en el cuerpo (render/rig.js, 'hes').
  if (current && best !== current && !ctx.w.has(e, 'Person') && !HURRY.has(best) && !HURRY.has(current) && ctx.tick >= (brain.hesAt ?? 0)) {
    const m = mindOf(ctx.w, e);
    if (top - second < 0.04 + (m?.nervous ?? 0.5) * 0.06 - (m?.bold ?? 0.5) * 0.02) {
      const d = Math.round(25 + (m?.nervous ?? 0.5) * 50 + ctx.rng() * 20);
      brain.hes = { until: ctx.tick + d }; brain.hesAt = ctx.tick + 600; brain.nextThink = ctx.tick + d;
      return current;
    }
  }
  if (tower && best !== 'Lookout') { comeDown(brain.job, best); return 'Lookout'; }   // primero baja la escalera, y recién abajo hace lo otro
  return best;
}

// Qué hay para hozar cerca (huevos sueltos, el nido de una pata, un cuerpo): se mira cada tanto. full: devuelve el objetivo.
export function rootNear(ctx, e, full = false) {
  const { w, grid } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), r = (SPECIES[w.get(e, 'Species').id].sight ?? 8) * 1.5;
  if (!full && b.rootAt != null && ctx.tick < b.rootAt) return b.root;
  let best = null, bd = r;
  const omni = SPECIES[w.get(e, 'Species').id].omni;
  const egg = eggNear(w, e, r); if (egg && egg.d < bd) { bd = egg.d; best = { kind: 'egg', e: egg.e }; }
  // El nido de una pata: solo el que sabe dónde está. Lo olió (el olor del nido le llega con el viento: ai/smell.js) o lo ve
  // de cerca; con la pata echada encima, entre el pasto alto o las matas, casi no se ve.
  for (const d of onesOf(grid, 'duck')) if (d.k === 'duck' && d.eggs > 0 && d.nx != null && !d.gone) {
    const dist = Math.hypot(d.nx - p.x, d.ny - p.y);
    if (dist > r) continue;
    const smelt = b.mem?.smell?.some(m => m.k === 'huevos' && ctx.tick - m.at < TICKS_PER_DAY && Math.abs(m.x - d.nx) <= 3 && Math.abs(m.y - d.ny) <= 3);
    const see = (d.s === 'brood' ? 1.2 : 2.5) * (1 - 0.5 * shelterAt(grid, Math.floor(d.nx), Math.floor(d.ny)));
    if (!smelt && dist > see) continue;
    const q = dist * (omni ? 1 : 0.7); if (q < bd) { bd = q; best = { kind: 'nest', d }; }
  }
  const c = omni ? carcassNear(w, e, Math.min(bd, r)) : null; if (c && c.d < bd && !(b.noCarc?.e === c.e && ctx.tick < b.noCarc.until)) best = { kind: 'carc', e: c.e };
  if (!best && omni && ctx.rng && ctx.rng() < 0.03) for (const g of grid.bugs ?? []) {   // muy de vez en cuando, una oruga o un grillo que pasa por el suelo
    if (g.gone || (g.z ?? 0) > 0.2 || !(g.k === 'caterpillar' || g.k === 'cricket' || g.k === 'hopper')) continue;
    if (Math.hypot(g.x - p.x, g.y - p.y) < 2.5) { best = { kind: 'bug', b: g }; break; }
  }
  // hozar es eso: da vuelta la tierra con el hocico y saca la lombriz que sintió ahí abajo
  if (!best && omni && ctx.rng && w.get(e, 'Needs').hunger < 0.8) { const hun = 1 - w.get(e, 'Needs').hunger, o = full || ctx.rng() < 0.12 + hun * 0.7 ? smellWorm(grid, p.x, p.y, 2 + hun * 5, ctx.tick, true) : null; if (o && o.s !== 'deep') best = { kind: 'bug', b: o }; }
  b.root = !!best; b.rootAt = ctx.tick + 60;
  return full ? best : !!best;
}
