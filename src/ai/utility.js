import { FARM } from '../world/farm.js';
// Elige la tarea con mayor puntaje según el estado del animal (IA por utilidad).
import { SPECIES } from '../data/species.js';
import { nearestFire, fireNear } from '../world/fire.js';
import { hazardNear, volcanoActive } from '../world/volcano.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { patientFor } from '../world/disease.js';
import { threatNear, carcassNear, preyNear, mateNear, nearest } from './senses.js';
import { canBreed } from '../systems/reproduction.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf, total } from '../entities/inventory.js';
import { foodIn, findFarmWork, findPlan, wildCowNear, openEscort } from './jobs/villager-jobs.js';
import { demand } from '../world/build.js';
import { workFactor } from '../world/society.js';
import { hostilesNear, WEAPONS } from '../world/military.js';
import { wantedRecipe } from '../world/workshops.js';
import { nearestWater } from '../world/lakes.js';
import { applyTask } from '../world/tasks.js';
import { goalTask } from '../world/goals.js';
import { hiveNear, hiveForHarvest } from '../world/insects.js';

const WORK = ['Honey', 'Uproot', 'FishShore', 'FishBoat', 'Craft', 'Shear', 'CollectEgg', 'Upgrade', 'Forage', 'Farm', 'Build', 'Chop', 'Mine', 'Tame', 'Feed', 'Milk', 'Butcher', 'Haul'];
// Cuántos pescan desde la orilla ahora (se cuenta una vez por tick): no más de 1 de cada 4 aldeanos.
let anglersAt = -1, anglers = 0;
const anglerCount = (w, tick) => {
  if (anglersAt !== tick) { anglersAt = tick; anglers = 0; for (const e of w.query('Brain')) if (w.get(e, 'Brain').job?.type === 'FishShore') anglers++; }
  return anglers;
};
const freeBoat = (w, vid) => { for (const b of w.query('Boat')) { const bt = w.get(b, 'Boat'); if (bt.crew == null && bt.kind !== 'cargo' && (bt.village ?? 0) === vid) return true; } return false; };
const need = v => (1 - v) ** 2;           // 0 si está lleno, 1 si está vacío

// Evacuación por el volcán: nada de trabajar ni volver a casa; al refugio y quedarse ahí. Solo salen a buscar comida
// si el hambre aprieta y no llevan nada encima (las bayas y la caza no dependen del almacén, que quedó cerca del volcán).
const KEEP_EVAC = new Set(['FleeFire', 'Rescue', 'Flee', 'Follow']);
function evacuating(ctx, e, o, n) {
  const { w } = ctx, carried = foodIn(w.get(e, 'Inventory')), hungry = n.hunger < 0.35;
  const forage = o.Forage;
  for (const k of Object.keys(o)) if (!KEEP_EVAC.has(k)) o[k] = 0;
  if (hungry && carried > 0) o.EatStored = 2.6;                    // come lo que lleva (antes que quedarse mirando)
  else if (hungry) { o.Forage = forage != null && w.get(e, 'Inventory') ? 1.2 : 0; o.HuntGame = lifeStage(w, e) !== 'young' ? 1.15 : 0; }   // sin provisiones: a buscar bayas o cazar cerca del refugio
  o.Evacuate = hungry && !carried ? 1 : 2.4;
}

function options(ctx, e) {
  const { w, clock } = ctx;
  const sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs');
  const restTime = sp.nocturnal ? !clock.isNight : clock.isNight;
  if (sp.diet === 'village') {
    if (w.get(e, 'Mood')?.break) return n.hunger < 0.12 ? { EatStored: 1, Breakdown: 0.5 } : n.energy < 0.08 ? { Rest: 1, Breakdown: 0.5 } : { Breakdown: 10 };   // ni en crisis se deja morir de cansancio   // en crisis no hace caso a nada
    const o = { ...common(ctx, e, sp), ...villagerOptions(ctx, e, sp, n, restTime) };
    const sol = w.get(e, 'Soldier');
    if (sol) {                                                   // soldado: primero la defensa, después entrenar y patrullar
      const job = w.get(e, 'Brain').job?.type, hp = w.get(e, 'Health');
      const threat = hostilesNear(w, ctx.village, ctx.tick).length > 0, b = ctx.village?.barracks;
      o.Flee = hp.hp < hp.max * 0.3 ? o.Flee : 0;                 // no huye salvo muy herido
      o.Defend = threat && hp.hp >= hp.max * 0.3 ? 1.7 : 0;
      for (const k of WORK) if (o[k]) o[k] *= 0.3;
      const canArm = b != null && (!sol.weapon || (sol.weapon === 'lanza' && sol.xp >= WEAPONS.espada.xp && ctx.village?.smithy != null));
      o.ArmUp = canArm ? 0.4 : 0;
      o.Train = b != null && sol.xp < 120 ? (job === 'Train' ? 0.3 : 0.22) : 0;
      o.Patrol = job === 'Patrol' ? 0.2 : 0.15;
      const raid = ctx.village?.raid;
      o.Raid = raid && raid.until > ctx.tick && hp.hp >= hp.max * 0.5 && !threat ? (job === 'Raid' ? 1.3 : 1.2) : 0;   // en guerra: a saquear
    }
    applyTask(o, w.get(e, 'Brain').task, ctx.village?.lowFood);                      // reparto de tareas de la aldea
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
      if (sick.severity > 0.3) { o.Defend = 0; o.Patrol = 0; o.Train = 0; o.Raid = 0; }      // un soldado enfermo no pelea
    }
    if ((w.get(e, 'Mood')?.stress ?? 0) > 0.75) for (const k of WORK) if (o[k]) o[k] *= 0.8;   // muy estresado: trabaja con menos ganas
    if (ctx.village?.caravan?.trader === e) { const j = w.get(e, 'Brain').job; o.Caravan = j?.type === 'Caravan' ? (j.aboard ? 4 : 1.3) : 1.05; }   // comerciante de la caravana (en alta mar no se baja)
    if (w.has(e, 'Healer')) o.TreatPatient = cur === 'TreatPatient' || patientFor(w, e, ctx.tick) != null ? 1.1 : 0;
    if (ctx.village?.evac) evacuating(ctx, e, o, n);                // volcán: todos al refugio
    return o;
  }
  if (w.get(e, 'Livestock')?.led) return { Led: 5 };          // domada y en camino al corral
  const eatJob = sp.diet === 'grass' ? 'Graze' : 'Hunt';
  const eating = w.get(e, 'Brain').job?.type === eatJob;
  const smell = sp.sight * (n.hunger < 0.5 ? 2.5 : 1.5);        // con hambre rastrea más lejos
  const foodVisible = sp.diet === 'grass' || carcassNear(w, e, smell) || preyNear(w, e, smell);
  return {
    ...common(ctx, e, sp),
    // empieza a comer con hambre; una vez comiendo, sigue hasta llenarse
    [eatJob]: !foodVisible ? 0 : n.hunger < (eating ? 0.97 : sp.diet === 'grass' ? 0.85 : 0.6) ? need(n.hunger) * 1.6 + 0.2 : 0,
    // Energía dinámica: duermen cuando se cansan, a cualquier hora. Siesta en grupo si un vecino de la manada ya duerme.
    // Rendido (energía casi 0): se desploma a dormir aunque lo persigan.
    Sleep: n.energy < 0.04 ? 3 : n.energy < 0.1 ? 1.7 : n.energy < (sp.napAt ?? 0.3) ? 1 + ((sp.napAt ?? 0.3) - n.energy)
      : w.get(e, 'Brain').job?.type === 'Sleep' ? (n.energy < 0.98 ? 0.9 : 0)
      : sp.herd && n.energy < 0.6 && herdAsleep(w, e) ? 0.8 : 0,
    Hibernate: sp.hibernates && hibernating(ctx, e) ? 3 : 0,
    // El oso también come bayas: con hambre y sin presa a la vista, va a una mata con frutos.
    // Miel (osos): con hambre va al panal que conoce más cerca y se la come aunque lo piquen.
    RaidHive: sp.honey && lifeStage(w, e) !== 'young' && n.hunger < (w.get(e, 'Brain').job?.type === 'RaidHive' ? 0.95 : 0.75) && (w.get(e, 'Brain').job?.type === 'RaidHive' || hiveNear(ctx.grid, w.get(e, 'Position').x, w.get(e, 'Position').y, 30, 3)) ? need(n.hunger) * 1.6 + 0.35 : 0,
    EatBerries: sp.berries && n.hunger < (w.get(e, 'Brain').job?.type === 'EatBerries' ? 0.95 : 0.6) && !preyNear(w, e, smell) ? need(n.hunger) * 1.6 + 0.25 : 0,
    // Sed: con sed busca la orilla con agua más cercana (el mar es salado: no sirve). Bebiendo, sigue hasta saciarse.
    Drink: !sp.thirstDays || w.get(e, 'Livestock')?.penned ? 0 : drinkScore(ctx, e, w.get(e, 'Needs').thirst ?? 1),
  };
}

function drinkScore(ctx, e, t) {
  const brain = ctx.w.get(e, 'Brain'), drinking = brain.job?.type === 'Drink';
  if (t >= (drinking ? 0.98 : 0.6)) return 0;
  if (!drinking && waterFor(ctx, e) == null) return 0;               // no sabe de agua: sigue paseando (más lejos) a ver si encuentra
  return t < 0.15 ? 2.5 : need(t) * 1.8 + 0.3;                        // muerto de sed: el agua antes que la caza
}
// Recuerda la orilla con agua más cercana un rato (buscar en todos los lagos cuesta).
export function waterFor(ctx, e) {
  const brain = ctx.w.get(e, 'Brain'), p = ctx.w.get(e, 'Position');
  if (!brain.water || ctx.tick - brain.water.at > 300) brain.water = { at: ctx.tick, t: nearestWater(ctx.grid, Math.floor(p.x), Math.floor(p.y)) };
  return brain.water.t;
}
// ¿Hay alguien de su especie durmiendo a menos de 5 casillas?
const herdAsleep = (w, e) => { const id = w.get(e, 'Species').id; return !!nearest(w, e, 5, o => w.get(o, 'Species').id === id && w.get(o, 'Brain')?.asleep && !w.has(o, 'Person')); };

// El oso hiberna 2 de cada 14 días (cada oso en su momento), si está bien comido.
export const hibernating = (ctx, e) => (Math.floor(ctx.tick / TICKS_PER_DAY) + e * 5) % 14 < 2 && ctx.w.get(e, 'Needs').hunger > 0.4;

// Opciones que comparten todas las especies: seguir a la madre, aparearse, huir, pasear.
// Fuego: los niños y los animales huyen apenas lo ven cerca; los adultos solo si están pegados a las llamas
// o heridos (los que lo están apagando aguantan más, pero se retiran si se queman mucho).
function fleeFire(ctx, e, stage, hp) {
  if (!ctx.grid.fireList?.length && !volcanoActive(ctx.grid)) return 0;
  const p = ctx.w.get(e, 'Position'), job = ctx.w.get(e, 'Brain').job?.type;
  if (job === 'FleeFire') return 3.2;
  const weak = stage === 'young' || !ctx.w.has(e, 'Person') || (hp && hp.hp < hp.max * 0.45);
  const r = weak ? 5 : job === 'Extinguish' ? 0.9 : 1.6;
  return hazardNear(ctx.grid, p.x, p.y, r) >= 0 ? 3.2 : 0;   // fuego, lava o un volcán en erupción                     // por encima de dormir o de cualquier otra cosa
}
// ¿Algún hijo mío está cerca del fuego? Lo voy a buscar.
export function childInFire(ctx, e) {
  const { w, grid } = ctx;
  if (!grid.fireList?.length) return null;
  const partnerOf = m => w.get(m, 'Family')?.partner;
  for (const c of w.query('Person', 'Family', 'Position')) {
    if (lifeStage(w, c) !== 'young') continue;
    const m = w.get(c, 'Family').mother;
    if (m !== e && (m == null || partnerOf(m) !== e)) continue;
    const q = w.get(c, 'Position');
    if (fireNear(grid, q.x, q.y, 4) >= 0) return c;
  }
  return null;
}
const firefighters = ctx => ctx.firefighters ??= [...ctx.w.query('Person', 'Brain')].filter(o => ctx.w.get(o, 'Brain').job?.type === 'Extinguish').length;

function common(ctx, e, sp) {
  const { w } = ctx;
  const stage = lifeStage(w, e), fam = w.get(e, 'Family');
  let follow = 0;
  if (stage === 'young' && fam?.mother != null && w.has(fam.mother, 'Position')) {
    const p = w.get(e, 'Position'), q = w.get(fam.mother, 'Position');
    follow = Math.hypot(p.x - q.x, p.y - q.y) > 3 ? 0.45 : 0;
  }
  const male = w.get(e, 'Sex').sex === 'M', hp = w.get(e, 'Health'), hurt = hp && hp.hp < hp.max * 0.65;
  const mate = male && w.get(e, 'Brain').job?.type !== 'Mate' ? (canBreed(w, e, ctx.tick) && mateNear(w, e, ctx.tick) ? 0.35 : 0)
    : w.get(e, 'Brain').job?.type === 'Mate' ? 0.35 : 0;
  return {
    Follow: follow,
    Mate: mate,
    Flee: (sp.prey && !hurt) || w.get(e, 'Livestock')?.penned ? 0 : threatNear(w, e) ? 2 : 0,   // un lobo herido huye de los soldados
    FleeFire: fleeFire(ctx, e, stage, hp),
    Hide: stage === 'young' && w.has(e, 'Person') && (w.get(e, 'Brain').job?.type === 'Hide' || (w.get(e, 'Brain').alertUntil ?? 0) > ctx.tick) ? 1.7 : 0,   // un grito de alarma: los chicos corren a casa                                   // nadie se queda parado al lado de las llamas
    Wander: 0.08,
  };
}

// Aldeanos: comer del almacén, recolectar si falta comida, llevar lo recolectado, dormir en casa.
function villagerOptions(ctx, e, sp, n, restTime) {
  const { w } = ctx, job = w.get(e, 'Brain').job?.type;
  const inv = w.get(e, 'Inventory'), home = w.get(e, 'Home');
  const carried = foodIn(inv), carriedAll = inv ? total(inv) : 0;
  const store = home?.storage != null ? w.get(home.storage, 'Inventory') : null;
  const stored = foodIn(store);
  const people = home?.storage != null ? (ctx.villagers ?? 6) : 1;
  const adult = lifeStage(w, e) !== 'young';
  const hungry = n.hunger < (job === 'EatStored' ? 0.95 : 0.55);
  const lowStock = stored < people * ((ctx.grid.season ?? 0) === 2 ? 18 : 8) || (ctx.village?.plan?.urgency ?? 0) > 0.3;   // reserva: 8 comidas por aldeano, más en otoño, y lo que pide el plan de invierno
  const p = w.get(e, 'Position');
  const ripe = adult && ctx.grid.farmList.some(i => ctx.grid.farm[i] === FARM.RIPE);
  const farmJob = adult && carriedAll < (inv?.cap ?? 8) && (job === 'Farm'
    || findFarmWork(ctx, e, Math.floor(p.x), Math.floor(p.y), countOf(store, 'seeds') > 0) >= 0);
  // Construcción: madera y piedra según lo que piden los planos, más una pequeña reserva.
  const room = inv ? inv.cap - carriedAll : 0, busy = job === 'Chop' || job === 'Mine' || job === 'MineIron' || job === 'MineGold' || job === 'MineObsidian';
  const want = item => demand(ctx.grid, item, ctx.village) - countOf(store, item) - countOf(inv, item);
  const smithy = ctx.village?.smithy != null, rich = ctx.village?.huts?.length >= 4;
  const plan = ctx.village?.plan, gt = goalTask(ctx.village), reserve = { wood: 10 + (plan && plan.left <= 12 ? plan.woodNeed : 0) + (gt === 'logger' ? 6 : 0), stone: 6 + (gt === 'miner' ? 20 : 0), iron: smithy ? 8 : 0, gold: rich ? 10 : 0, obsidian: 6 };   // obsidiana para tallar hachas y picos   // hierro para la herrería, oro como tesoro
  const gatherScore = (item, me) => !adult || (room < 3 && job !== me) ? 0
    : want(item) > 0 ? 0.31 : countOf(store, item) < reserve[item] ? (item === 'iron' || item === 'obsidian' ? 0.15 : 0.1) : 0;
  const buildJob = adult && (job === 'Build' || (ctx.grid.planList.length > 0
    && findPlan(ctx, e, Math.floor(p.x), Math.floor(p.y), inv, store) >= 0));
  // Ganadería: domar si hay lugar en un corral, dar de comer, ordeñar y carnear.
  const r = ctx.grid.ranch, free = list => list.some(c => !ctx.grid.cowReserved?.has(c));
  const tamers = ctx.grid.tamers ?? 0;
  const tame = job === 'Tame' || (adult && r.room && tamers < 2 && home?.storage != null && wildCowNear(ctx, home.storage) != null);
  return {
    // ¡fuego cerca de la aldea! Van los necesarios (más cuanto más grande el incendio), no todo el pueblo; los demás siguen o se alejan.
    Extinguish: adult && w.get(e, 'Health').hp > w.get(e, 'Health').max * 0.5 && (job === 'Extinguish' || (ctx.grid.fireList?.length && ctx.village?.center && nearestFire(ctx.grid, ...ctx.village.center, 26) >= 0
      && firefighters(ctx) < Math.min(10, 3 + Math.ceil(ctx.grid.fireList.length / 3)))) ? 0.9 : 0,
    Rescue: adult && (job === 'Rescue' || childInFire(ctx, e) != null) ? 1.9 : 0,
    Escort: adult && (job === 'Escort' || ((ctx.villagers ?? 0) >= 6 && ctx.grid.escortReq?.size && openEscort(ctx, e) != null)) ? (w.has(e, 'Soldier') ? 0.6 : 0.4) : 0,   // acompañar a quien va a zona de lobos   // a buscar a los hijos que quedaron cerca del fuego
    Tame: tame ? (ctx.grid.ranch?.count ? 0.3 : 0.5) : 0,             // el primer animal del corral es prioridad
    Feed: adult && (job === 'Feed' || (free(r.hungry) && countOf(store, 'wheat') >= 2 && room >= 2)) ? 0.37 : 0,
    Milk: adult && (job === 'Milk' || (free(r.milkable) && room >= 3)) ? 0.32 : 0,
    Craft: adult && (job === 'Craft' || (room >= 3 && ctx.village && wantedRecipe(w, ctx.village, store, ctx.villagers ?? 6))) ? 0.3 : 0,
    FishShore: adult && room >= 2 && ctx.grid.fish && (job === 'FishShore' || anglerCount(w, ctx.tick) < Math.max(1, people / 4)) ? (lowStock ? 0.29 : 0.12) : 0,
    FishBoat: adult && room >= 4 && (job === 'FishBoat' || freeBoat(w, ctx.village?.id ?? 0)) ? (lowStock ? 0.33 : 0.2) : 0,
    Shear: adult && (job === 'Shear' || (free(r.shearable ?? []) && room >= 2)) ? 0.31 : 0,
    CollectEgg: job === 'CollectEgg' || (free(r.eggs ?? []) && room >= 1) ? 0.3 : 0,   // también los niños juntan huevos
    Butcher: adult && (job === 'Butcher' || (free(r.cull) && room >= 7)) ? 0.3 : 0,
    Chop: gatherScore('wood', 'Chop'),
    Uproot: adult && room >= 1 && (job === 'Uproot' || (ctx.village?.stumps?.length && (ctx.village.huts?.length ?? 0) >= 3)) ? Math.min(0.42, 0.16 + (ctx.village?.stumps?.length ?? 0) * 0.012) : 0,   // tocones en el pueblo: se arrancan
    Mine: gatherScore('stone', 'Mine'),
    MineIron: gatherScore('iron', 'MineIron') * (ctx.grid.oreList?.length ? 1.2 : 0),
    MineGold: gatherScore('gold', 'MineGold') * (ctx.grid.oreList?.length ? 0.9 : 0),
    MineObsidian: (ctx.grid.obsidianCount ?? 0) > 0 ? gatherScore('obsidian', 'MineObsidian') : 0,   // obsidiana: solo donde se enfrió la lava
    Build: !buildJob ? 0 : home && (home.hut == null || !w.has(home.hut, 'Structure')) && ctx.grid.planList.some(i => ctx.grid.plan[i] === 4) ? 0.6 : 0.33,   // sin techo: primero levantar la casa
    Upgrade: adult && (job === 'Upgrade' || (ctx.village?.upgrading != null && (ctx.village?.upgradeBy == null || ctx.village?.upgradeBy === e)
      && Object.entries(ctx.village?.upgradeNeed ?? {}).every(([k, n]) => countOf(store, k) + countOf(inv, k) >= n))) ? 0.32 : 0,
    EatStored: hungry && (carried > 0 || stored > 0) ? need(n.hunger) * 1.6 + 0.25 : 0,
    Forage: !adult || (inv && total(inv) >= inv.cap) ? 0 : (hungry && stored === 0 && carried === 0) ? 1.2 : lowStock ? 0.36 : 0.05,
    Farm: !farmJob ? 0 : ripe && hungry && stored === 0 && carried === 0 ? 1.3 : ripe && lowStock ? 0.6 : 0.34,   // cosechar lo maduro antes que pasar hambre                             // la granja va antes que recolectar si no falta comida
    // Miel de un panal silvestre: se ahúma y se saca lo que sobra (en otoño se les deja para el invierno).
    Honey: adult && room >= 3 && (job === 'Honey' || (ctx.grid.hives?.length && hiveForHarvest(ctx.grid, p.x, p.y, 30, ctx.tick, e))) ? (lowStock ? 0.3 : 0.17) : 0,
    Haul: carriedAll >= (inv?.cap ?? 8) ? 0.6 : carriedAll > 0 && job !== 'Forage' && job !== 'Farm' && !['Honey', 'Build', 'Upgrade', 'Craft', 'FishShore', 'FishBoat', 'Tame', 'Feed', 'Milk', 'Shear', 'CollectEgg', 'Butcher'].includes(job) && !busy ? 0.25 : 0,
    HuntGame: adult && !busy && (job === 'HuntGame' || (stored === 0 && carried === 0 && n.hunger < 0.45)) ? 1.15 : 0,   // hambruna: salir a cazar
    Rest: n.energy < 0.05 ? 2.5 : n.energy < 0.12 ? 1.6 : restTime ? 0.45 + need(n.energy) * 0.5 : need(n.energy) ** 1.5,
  };
}

export function think(ctx, e) {
  const brain = ctx.w.get(e, 'Brain'), scores = options(ctx, e);
  for (const [job, until] of Object.entries(brain.cooldown ?? {})) if (ctx.tick < until) scores[job] = 0;
  const current = brain.job?.type;
  const INERTIA = { Escort: 0.3, Hide: 0.5, FleeFire: 0.5, Rescue: 0.6, Extinguish: 0.4, Sleep: 0.3, Rest: 0.3, Hunt: 0.4, Flee: 0.4, EatStored: 0.4, Forage: 0.2, Haul: 0.3, Farm: 0.25, Build: 0.25, Chop: 0.25, Uproot: 0.3, Mine: 0.25, MineIron: 0.25, MineGold: 0.25, MineObsidian: 0.25, Evacuate: 0.5, Tame: 0.5, Feed: 0.3, Milk: 0.3, FishShore: 0.3, FishBoat: 2, SickBed: 0.5, TreatPatient: 0.5, Craft: 0.3, Honey: 0.3, RaidHive: 0.4, Shear: 0.3, CollectEgg: 0.3, Butcher: 0.3, HuntGame: 0.4, Upgrade: 0.3, Defend: 0.5, Train: 0.2, ArmUp: 0.3 };           // no abandonar una persecución a medias
  if (current && scores[current] > 0) scores[current] += INERTIA[current] ?? 0.15;
  let best = 'Wander', top = -1;
  for (const [job, s] of Object.entries(scores)) if (s > top) { top = s; best = job; }
  return best;
}
