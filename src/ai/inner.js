// La vida interior de cada uno (animales grandes, criaturas chicas y aldeanos), lo que hace que cada individuo piense
// por su cuenta y no sea una máquina de reflejos:
// · Planes de varios pasos: "bajo a tomar agua, como algo y vuelvo a la querencia antes de que oscurezca". El plan le da
//   ganas extra al paso que toca; si algo urgente lo interrumpe (un lobo), lo retoma después; sólo lo marca cuando comprueba el resultado.
// · Su mapa mental: los lugares que recuerda (el mejor pasto, el agua segura y la que no, dónde casi lo cazan) con lo que
//   pasó ahí y hace cuánto. Si no vuelve, se le borra (ai/mind.js: strength).
// · Un carácter que cambia con la vida: el que sobrevive a muchos ataques se vuelve desconfiado; el que se cría entre
//   aldeanos, manso; el que pasa tiempo sin sustos se va calmando; al cazador que le va bien, se le sube el coraje.
// · Comunicación: la alarma depende de quién viene (ave de presa, cazador de a pie, algo en el agua) y cada uno reacciona
//   distinto según el aviso, aunque lo dé otra especie. Los de manada se llaman para juntarse.
// · Una frase en primera persona con lo que piensa ahora, para la ficha.
import { goThrough, waysThought } from './lived.js?v=944';
import { wayThought } from './craft.js';
import { kithThought } from './kith.js';
import { gnat } from '../world/being.js';
import { tinyThought } from '../world/tiny-birth.js';
import { hatchThought } from '../world/hatching.js';
import { termiteThought } from '../world/termites.js';
import { dragonThought } from '../world/dragonflies.js';
import { toritoThought } from '../world/toritos.js';
import { wormThought } from '../world/worms.js';
import { maggotThought } from '../world/maggots.js';
import { mosquitoThought } from '../world/mosquitoes.js';
import { tadThought } from '../world/tadpoles.js';
import { beetleThought } from '../world/beetles.js';
import { spiderThought } from '../world/spiders.js';
import { SOAKS } from '../world/fly-water.js';
import { coldBugThought } from '../world/bug-cold.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { TRAITS } from '../systems/genetics.js';
import { clamp } from '../core/math.js';
import { floatText } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { dareOf, dareSay } from './dare.js';
import { critterShipThought } from '../world/mothership-mind.js?v=944';
import { clearThought } from './keep-clear.js?v=944';
import { strength, dangerAt, bestMemory, alarmFresh, mindOf, aName, alertAnimals } from './mind.js';
// (un búho que vio u oyó por su cuenta: al.saw, ver sensedRaptor en ai/mind.js)
const SAW_FLEE = { loom: k => `¡Una sombra se me viene encima: ${aName(k)}! ¡A la cueva!`, land: k => `Vi ${aName(k)} posarse cerca. Me voy a la cueva.`, pass: k => `Vi ${aName(k)} pasar volando bajo. Me voy a la cueva.`, hoot: k => `Oí ulular ${aName(k)}. Me voy a la cueva.` };
const SAW_STILL = { loom: (k, f) => `¡${aName(k)[0].toUpperCase() + aName(k).slice(1)} encima! Me quedo ${f ? 'quieta' : 'quieto'}: si no me muevo, no me oye.`, land: (k, f) => `Hay ${aName(k)} en ese árbol. Me quedo ${f ? 'quieta' : 'quieto'} mirándolo.`, hoot: k => `Oí ulular ${aName(k)}. Me agacho y escucho.`, pass: (k, f) => `Pasó ${aName(k)} volando bajo. Me quedo ${f ? 'quieta' : 'quieto'}: si no me muevo, no me oye.` };
import { mindOfC, dozing } from '../world/critter-mind.js';
import { JOBS as ANIMAL_JOBS } from './jobs/animal-jobs.js';
import { herdCenter } from '../world/animal-life.js';
import { fruitName } from './forage.js';
import { eats, FOODWEB } from '../data/foodweb.js';
import { FULL, LOW, hungerSay, thirstSay, tiredSay, sleepySay } from './need-words.js';
import { warrenPlan, warrenThought, warrenMapLine, STEP_WORDS, burrowOf } from '../world/warren.js';
import { denThought } from '../world/fox-den.js';
import { bearDenThought } from '../world/bear-den.js';
import { gridNow } from '../world/warren.js';
import { inHeat, wellFed, broody, crowded } from '../systems/reproduction.js';
import { phaseOf } from '../core/calendar.js?v=944';
import { TERRITORY, NEST_ZONE, zoneTaken, nestTaken, looking, firstBreeder, youngCrowded, underVixen } from './territory.js';
import { hideWhy } from './senses.js';
import { fightThought } from './fight.js';
import { tieThought } from './jobs/neander-ties-jobs.js?v=944';
import { envoyThought } from './jobs/envoy-jobs.js';
import { marchThought, raidThought } from './jobs/war-jobs.js';
import { spoilsThought } from './spoils.js';
import { standThought } from './stand.js';
import { repelThought } from '../world/invaders.js?v=944';
import { dryThought } from '../world/drying.js?v=944';
import { tendThought } from '../world/stall.js?v=944';
import { shopThought } from '../world/shops.js?v=944';
import { mintThought } from '../world/coinage.js?v=944';
import { lookoutThought } from '../world/lookout.js?v=944';
import { watchThought } from '../world/watch.js?v=944';
import { temperThought, soloWish, LONER } from './temper.js';
import { vitalThought } from './vitality.js';
import { dayPlan, foodPlan, FOOD_JOBS, foodValue, humanThought } from './human-mind.js';
import { ethologyThought } from './ethology.js';
import { birthThought } from './jobs/birth-jobs.js';
import { laborThought } from '../world/critter-birth.js';
import { elephantThought } from './elephants.js';
import { meerkatThought } from './meerkats.js';
import { lodgerThought } from './lodgers.js?v=944';
import { ratelThought } from './ratel.js';
import { aardvarkThought } from './aardvarks.js';
import { petThought } from './pets.js?v=944';
import { iceExitThought } from '../world/ice-exit.js?v=944';
import { fareThought } from './small-fare.js?v=944';
import { otterThought } from './otters.js?v=944';
import { bigThought } from './big-game.js?v=944';
import { lapThought, unicornThought } from './unicorn.js?v=944';
import { mooseThought } from './moose.js?v=944';
import { lionThought } from './lions.js?v=944';
import { colosoThought } from './coloso.js?v=944';
import { atomoThought } from './atomo.js?v=944';
import { sobekThought } from './sobek.js?v=944';
import { lobizonThought } from './lobizon.js?v=944';
import { socavonThought } from './socavon.js?v=944';
import { enconoThought } from './encono.js?v=944';
import { raigonThought } from './raigon.js?v=944';
import { amasijoThought } from './amasijo.js?v=944';
import { engendroThought } from './engendro.js?v=944';
import { aracneThought } from './aracne.js?v=944';
import { bigfootThought } from './bigfoot.js?v=944';
import { gorillaThought } from './gorillas.js?v=944';
import { snakeThought } from './snakes.js?v=944';
import { critterEthThought } from './critter-ethology.js';
import { moveThought } from './moving.js';
import { rateAt } from '../world/habitat.js';
import { awayThought } from '../world/body-heat.js?v=944';
import { comfortThought, cozyThought } from './comfort.js?v=944';
import { kindred } from '../data/cerdoli.js';

// Lo que piensa de su manada y del clima: la caza en equipo, la hembra que lo rechazó, el barro con calor, dormir apiñado.
function herdThought(b, cur, tick, fem) {
  const j = b.job;
  if (cur === 'Wallow') return !j?.rolling ? 'Hace un calor bárbaro y no transpiro: voy al barro.' : `¡Qué fresco el barro! Me revuelco y quedo ${fem ? 'cubierta' : 'cubierto'}: así no me cocino al sol ni me pican los bichos.`;
  if (cur === 'Larder') {                                               // lo que sobró de la presa (ai/jobs/larder-jobs.js)
    const ph = j?.phase;
    if (ph === 'digest') return `Me la tragué entera. Ahora me quedo ${fem ? 'quieta' : 'quieto'} haciendo la digestión: por unos días no necesito cazar.`;
    if (ph === 'fetch' || ph === 'carry') return 'Me sobró comida. La llevo un poco más allá para esconderla, así no me la roban.';
    if (ph === 'dig' && j.style === 'bury') return 'La entierro acá y me acuerdo bien del lugar: cuando tenga hambre, vengo a buscarla.';
    if (ph === 'dig') return 'Comí hasta no poder más. Tapo lo que sobra con tierra y ramas para que no lo vean los buitres.';
    if (j?.alert) return '¡Eso es mío! Que nadie se acerque a mi presa.';
    return 'Tengo la panza llena. Me quedo cerca de mi presa: cuando me vuelva el hambre, como de nuevo.';
  }
  if (cur === 'Hunt' && j?.back) return 'Me acuerdo de dónde dejé mi presa. Para qué cazar otra: vuelvo a comer de esa.';
  if (cur === 'Sleep' && j?.byKill) return `Duermo al lado de mi presa: si viene alguien a robarla, me entero.`;
  if (b.lostKill?.to && tick - b.lostKill.at < 500) return 'Me quitaron la presa. Era más fuerte que yo: mejor no pelear por eso.';
  if (cur === 'Hunt' && j?.pack) {
    if (j.role === 'chase') return 'Yo la corro de frente; los míos la encierran por los costados.';
    if (j.role === 'left' || j.role === 'right') return 'Voy por el costado, para cerrarle el paso mientras la corren.';
    if (j.role === 'wait') return 'Ya hay bastantes encima. Me quedo cerca, sin arriesgar una patada: cuando caiga, como.';
  }
  if (b.rejected && tick - b.rejected.at < 300) return b.rejected.why === 'pariente' ? 'No quiso: somos de la misma familia.' : b.rejected.why === 'flojo' ? 'Me rechazó. Busca a uno más fuerte que yo.' : 'Me rechazó. Probaré con otra.';
  return '';
}

const hourOf = tick => ((tick % TICKS_PER_DAY) / TICKS_PER_DAY) * 24;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const days = t => Math.floor(t / TICKS_PER_DAY);
const agoText = t => days(t) <= 0 ? 'hoy' : days(t) === 1 ? 'ayer' : `hace ${days(t)} días`;
const name = k => aName(k).replace(/^una? /, '');

// ---------------- alarmas según quién viene ----------------
const AIR = new Set(['camazotz', 'dragon', 'eagle', 'owl', 'heron', 'vulture', 'hawk']);
const WATER = new Set(['caiman', 'shark', 'orca', 'trucha', 'mero']);
// 'air': ave de presa (hay que esconderse bajo algo); 'water': algo en el agua (hay que salir y alejarse de la orilla);
// 'ground': cazador de a pie (correr, trepar, meterse en la cueva).
export const alarmClass = k => !k ? 'ground' : AIR.has(k) ? 'air' : WATER.has(k) ? 'water' : 'ground';
// El grito de cada especie según el peligro (como las gallinas de verdad: un ¡kiii! agudo para el halcón, un cacareo para
// el zorro). [texto, alcance en casillas].
const CALLS = {
  chicken: { air: ['¡Kiii! ¡Kiii!', 9], ground: ['¡Coo-co-co-có!', 9], water: ['¡Co-có!', 7] },
  rabbit: { air: ['¡Pum!', 4.5], ground: ['¡Pum, pum!', 4.5], water: ['¡Pum!', 4] },
  mouse: { air: ['¡Ii!', 3], ground: ['¡Iii!', 3], water: ['¡Ii!', 3] },
  meerkat: { air: ['¡Uiiit! ¡Uiiit!', 16], ground: ['¡Uac, uac, uac!', 16], water: ['¡Uac!', 9] },
  elephant: { ground: ['¡Pruuuh!', 18], water: ['¡Pruuuh!', 18], air: ['Rrrmm...', 12] },
  deer: { air: ['¡Fff!', 8], ground: ['¡Fff! ¡Fff!', 9], water: ['¡Fff-uuh!', 9] },
  socavon: { air: ['¡Brrrum!', 12], ground: ['¡BRRRUM!', 16], water: ['¡Brrrum!', 12] }, encono: { air: ['¡Grrr!', 12], ground: ['¡MUUAAARGH!', 16], water: ['¡Grrr!', 12] }, raigon: { air: ['¡Krooo!', 12], ground: ['¡KROOOAK!', 16], water: ['¡Krooo!', 12] }, amasijo: { air: ['¡Uuomm!', 12], ground: ['¡UUUOOOOMM!', 16], water: ['¡Uuomm!', 12] }, engendro: { air: ['¡Graaah!', 12], ground: ['¡GRAAAH!', 16], water: ['¡Graaah!', 12] }, lobizon: { air: ['¡Grrrauu!', 12], ground: ['¡GRRRAAU!', 16], water: ['¡Grrrauu!', 12] }, aracne: { air: ['¡KRRRSSS!', 12], ground: ['¡KRRRSSS!', 16], water: ['¡KRRRSSS!', 12] }, sobek: { air: ['¡GRRROOOM!', 14], ground: ['¡GRRROOOM!', 20], water: ['¡GRRROOOM!', 14] }, atomo: { air: ['¡SKRAAARK!', 14], ground: ['¡SKRAAARK!', 20], water: ['¡SKRAAARK!', 14] }, bigfoot: { air: ['¡GRUAAA!', 10], ground: ['¡GRUAAA!', 12], water: ['¡GRUAAA!', 10] },
  coloso: { air: ['¡GRUOOOGH!', 14], ground: ['¡GRUOOOGH!', 20], water: ['¡GRUOOOGH!', 14] },
  gorilla: { air: ['¡Uogh!', 8], ground: ['¡Uogh! ¡Uogh!', 14], water: ['¡Uogh!', 9] },
  unicorn: { air: ['¡Hrronk!', 10], ground: ['¡Hrronk!', 11], water: ['¡Hrronk!', 10] },
  moose: { air: ['¡Bruuf!', 9], ground: ['¡Bruuf! ¡Bruuf!', 10], water: ['¡Bruuuf!', 10] },
  goat: { air: ['¡Meé!', 7], ground: ['¡Beee!', 8], water: ['¡Me-eé!', 8] },
  sheep: { air: ['¡Bé!', 6], ground: ['¡Beee!', 7], water: ['¡Be-eé!', 7] },
  cow: { air: ['¡Mu!', 6], ground: ['¡Muuu!', 8], water: ['¡Muu-uu!', 8] },
  boar: { ground: ['¡Grrr-oinc!', 7], water: ['¡Groinc!', 7], air: ['¡Oinc!', 5] },
  pig: { ground: ['¡Oinc, oinc!', 6], water: ['¡Oinc!', 6], air: ['¡Oinc!', 5] },
  cerdoli: { ground: ['¡Grrr-oinc!', 7], water: ['¡Groinc!', 7], air: ['¡Oinc!', 5] },
};
export const callFor = (id, cls) => CALLS[id]?.[cls] ?? CALLS[id]?.ground ?? null;
const aw0 = (b, tick) => b.aware && tick - (b.aware.seenAt ?? 0) < 20;
const CLS_WORD = { air: 'de ave de presa', water: 'de peligro en el agua', ground: 'de cazador' };
export const alarmWord = cls => CLS_WORD[cls] ?? CLS_WORD.ground;
// Qué hace un animal grande que oyó una alarma (ver ai/utility.js): 'flee' (huye o se esconde), 'alert' o null (no le importa).
const SMALL = new Set(['chicken', 'rabbit', 'mouse', 'meerkat']);
export function alarmReaction(w, e, al, job) {
  const cls = al.cls ?? alarmClass(al.k), id = w.get(e, 'Species').id;
  if (cls === 'air') return SMALL.has(id) || (w.has(e, 'Age') && lifeStage(w, e) === 'young' && (SPECIES[id]?.scale ?? 1) < 0.8) ? 'ground' : null;   // a la vaca el águila no le hace nada (el chico se esconde según su carácter)
  if (cls === 'water') return job === 'Drink' ? 'flee' : 'alert';     // estaba tomando agua: sale de la orilla
  return 'ground';                                                     // la reacción de siempre (según el carácter)
}
export const fleeLabel = al => {
  const cls = al.cls ?? alarmClass(al.k);
  return cls === 'air' ? 'Se esconde: oyó la alarma de ave de presa' : cls === 'water' ? 'Se aleja del agua: oyó la alarma' : 'Huyendo: oyó la alarma';
};

// Una criatura o un animal que se salvó de un ataque grita según quién lo atacó; lo oyen todos los de alrededor.
const SHOUT = { fairy: { ground: '¡Ay! ¡Fiú!', air: '¡Fiú!' }, penguin: { ground: '¡Jaaa! ¡Jaaa!', water: '¡Jaaa!' }, seal: { ground: '¡Arf! ¡Arf!', water: '¡Arf!' }, leopard: { ground: '¡Jaaargh!', water: '¡Uuurrr!' }, seaotter: { ground: '¡Uiii!', water: '¡Uiii! ¡Uiii!' }, parrot: { air: '¡Raaac!', ground: '¡Raaac! ¡Raaac!' }, toucan: { air: '¡Croc!', ground: '¡Croc! ¡Croc!' }, duck: { water: '¡Cuac-cuac-cuac!', air: '¡Cuac!', ground: '¡Cuac! ¡Cuac!' }, monkey: { air: '¡Kek-kek-kek!', ground: '¡Uh-uh-ah-ah!', water: '¡Uh-uh!' } };
export function shout(w, tick, x, y, by, kind, R = 8) {
  const cls = alarmClass(kind), txt = SHOUT[by]?.[cls] ?? callFor(by, cls)?.[0];
  if (txt) floatText(x, y - 1.1, txt, '#ffd98a');
  alertAnimals(w, tick, x, y, R, x, y, kind, by);
}

// ---------------- llamados para juntarse ----------------
const RALLY = { gorilla: 'Mmmh...', meerkat: 'Prrr... prrr...', elephant: 'Rrrmm...', cow: '¡Muuu-uu!', sheep: '¡Beee-ee!', goat: '¡Meee!', deer: '¡Mmh-mmh!', moose: '¡Unnh... unnh!', unicorn: '¡Hiiooonk!', chicken: '¡Cloc, cloc!', pig: '¡Oinc-oinc!', cerdoli: '¡Oinc-oinc!', boar: '¡Groinc!', rabbit: null };
// Cada 40 ticks: el que quedó solo, o el que acaba de pasar un susto, llama a los suyos; los que lo oyen se acercan.
export function rallyTick(ctx) {
  const { w, tick, rng } = ctx;
  for (const e of w.query('Brain', 'Species', 'Position', 'Needs')) {
    const id = w.get(e, 'Species').id, txt = RALLY[id], sp = SPECIES[id];
    if (!txt || !(sp?.herd || sp?.pack) || w.has(e, 'Person')) continue;
    const b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
    if (b.asleep || tick < (b.rallyAt ?? 0) || w.get(e, 'Livestock')?.penned || b.job?.type === 'Flee') continue;
    const fright = b.fledAt != null && tick - b.fledAt > 60 && tick - b.fledAt < 500;
    const lonely = (n.social ?? 1) < 0.4 && soloWish(w, e) < LONER && rng() < 0.25;
    if (!fright && !lonely) continue;
    const p = w.get(e, 'Position');
    b.rallyAt = tick + 700 + Math.floor(rng() * 400); b.fledAt = null;
    let heard = 0;
    for (const o of w.query('Brain', 'Species', 'Position')) {
      if (o === e || !kindred(w.get(o, 'Species').id, id) || w.get(o, 'Livestock')?.penned) continue;
      const ob = w.get(o, 'Brain'), q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (ob.asleep || d > 35 || d < 5 || soloWish(w, o) >= LONER) continue;
      ob.call = { x: Math.floor(p.x), y: Math.floor(p.y), until: tick + 450, by: id, why: fright ? 'susto' : 'solo' };
      heard++;
    }
    if (heard) floatText(p.x, p.y - 1.1, txt, '#e8f0c8');
    b.called = { at: tick, why: fright ? 'susto' : 'solo' };
  }
}

// ---------------- planes de varios pasos ----------------
const HURRY = new Set(['Flee', 'FleeFire', 'Retreat', 'Hide', 'Protect', 'Threaten', 'Charge', 'Frenzy', 'LeadAway', 'Defend', 'Stand', 'Rescue', 'Unbind', 'Evacuate', 'Hold', 'TakeCover', 'Extinguish', 'CarryHome', 'StepAside']);
const PL_OF = { socavon: 'los suyos', encono: 'los suyos', raigon: 'los suyos', amasijo: 'los suyos', engendro: 'los suyos', lobizon: 'los suyos', aracne: 'las suyas', sobek: 'los suyos', atomo: 'los atomosaurios', bigfoot: 'los suyos', coloso: 'los colosos', meerkat: 'las suricatas', sheep: 'las ovejas', goat: 'las cabras', deer: 'los ciervos', moose: 'los alces', unicorn: 'los unicornios', lion: 'los leones', gorilla: 'los gorilas', cow: 'las vacas', elephant: 'los elefantes', boar: 'los jabalíes', pig: 'los cerdos', cerdoli: 'los cerdolíes', chicken: 'las gallinas' };
const STEP = {
  PickFruit: 'cosechar los frutales', Woodland: 'cuidar el monte',
  Drink: 'tomar agua', DrinkWater: 'tomar agua', Graze: 'comer', EatBerries: 'comer fruta', Root: 'hozar algo', Grub: 'escarbar para comer', EatStored: 'comer algo',
  GoHome: 'volver a la querencia', Rest: 'descansar', Sleep: 'dormir', Regroup: 'juntarse con los suyos', SeekPal: 'ir con su amigo', Alert: 'quedarse atento',
  Hunt: 'salir a cazar', Eat: 'comer', Forage: 'buscar comida', Social: 'volver con los suyos', Explore: 'explorar',
  FishShore: 'pescar', FishBoat: 'salir a pescar en barco', HuntGame: 'cazar', Farm: 'trabajar el campo', Honey: 'buscar miel', Haul: 'llevarlo al almacén', StockHome: 'llevar comida a casa', LeanTo: 'armarse un refugio',
};
const EAT = ['Graze', 'EatBerries', 'Root', 'Grub'];
function makePlan(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), h = ctx.clock?.hour ?? hourOf(tick);
  if (tick < (b.planAt ?? 0)) return null;
  b.planAt = tick + 300;
  const sp = SPECIES[w.get(e, 'Species').id], thirst = n.thirst ?? 1, hunger = n.hunger ?? 1;
  const mk = (steps, text, life = 0.3) => (steps = steps.filter(Boolean)).length >= 2 ? { steps, i: 0, on: false, text, at: tick, until: tick + Math.round(life * TICKS_PER_DAY), ...(w.has(e, 'Person') ? { p: 1 } : {}) } : null;
  if (w.has(e, 'Person')) {
    if (lifeStage(w, e) === 'young') return null;
    if (h >= 18.5 && h < 21) return mk([thirst < 0.85 && 'DrinkWater', hunger < 0.85 && 'EatStored', 'Rest'], 'Prepararse para dormir');
    if (h >= 6 && h < 7.5) return mk([thirst < 0.85 && 'DrinkWater', hunger < 0.85 && 'EatStored'], 'A la mañana: tomar agua y desayunar antes de salir a trabajar', 0.1);
    return dayPlan(ctx, e, S, mk, h);
  }
  if (b.asleep || w.get(e, 'Livestock')?.penned || b.nest || b.clutch) return null;   // la clueca no hace planes: vive para sus huevos
  const wp = warrenPlan(ctx, e, S, mk);                                   // conejos y ratones: cavar, llenar la despensa, el nido
  if (wp) return wp;
  const eat = EAT.find(k => S[k] > 0) ?? EAT.find(k => k in S), social = !!(sp.herd || sp.pack), hunter = !!sp.prey;
  if (social && b.fledAt != null && tick - b.fledAt < 400 && 'Alert' in S)
    return mk(['Alert', 'Regroup', !hunter && eat], hunter ? 'Mirar bien qué pasó y volver con la manada' : 'Quedarse atento, juntarse con los suyos y volver a comer', 0.15);
  if (hunter) {
    if ((sp.nocturnal || sp.pack) && h >= 17 && h < 20 && hunger < 0.7 && sp.thirstDays) return mk([thirst < 0.85 && 'Drink', 'Hunt'], 'Tomar agua y salir a cazar cuando oscurezca', 0.2);
    return null;
  }
  if (!sp.nocturnal && sp.thirstDays && h >= 15.5 && h < 18 && thirst < 0.85 && n.energy > 0.3 && b.home && !b.mv && ANIMAL_JOBS.GoHome)
    return mk(['Drink', hunger < 0.85 && eat, 'GoHome'], hunger < 0.85 && eat ? 'Bajar a tomar agua, comer algo y volver a la querencia antes de que oscurezca' : 'Tomar agua y volver a la querencia antes de que oscurezca', 0.15);
  if (social && (n.social ?? 1) < 0.5 && hunger < 0.75 && eat) return mk(['Regroup', eat], 'Volver con su manada y comer junto a los suyos', 0.2);
  return null;
}
// Anticipa una necesidad en el cálculo normal de ganas. Así comprueba que haya comida,
// que pueda acceder a ella y que el agua sea segura igual que cuando se decide por hambre o sed.
export function plannedStep(b, tick) {
  const P = b.plan;
  return P && tick <= P.until && !(tick < P.retry) ? P.steps[P.i] : null;
}
function advance(b, tick, count = 1) {
  const P = b.plan;
  P.i += count; P.on = false; delete P.base; delete P.retry;
  if (P.i >= P.steps.length) {
    b.planDone = { text: P.text, at: tick };
    b.plan = null;
  }
}
// Una necesidad puede quedar resuelta por otro camino. Por ejemplo, si le dieron de comer
// mientras esperaba, no necesita ir al almacén. No tener cómo ir es otra cosa.
function satisfied(ctx, e, st, b, n) {
  if (st === 'Drink' || st === 'DrinkWater') return n.thirst >= 0.9;
  if (st === 'EatStored' || EAT.includes(st)) return n.hunger >= 0.9;
  if (st === 'Rest') return b.asleep && b.job?.type === 'Rest' && b.job.bedAt != null;
  if (st === 'Regroup') return !(ctx.tick < b.call?.until) && !!herdCenter(ctx.w, e, 5);
  if (st === 'GoHome' && b.home && !b.mv) {
    const p = ctx.w.get(e, 'Position');
    return Math.hypot(b.home[0] - p.x, b.home[1] - p.y) <= 6;
  }
  return false;
}
// Si no le salió, puede cambiar de medio para el mismo fin. Sólo compara lo que
// percibe y puede hacer. Al curioso le cuesta menos cambiar lo conocido por otra opción.
function reconsider(ctx, e, b, P, st, S, m) {
  const food = EAT.includes(st), work = P.p && FOOD_JOBS[st];
  if ((!food && !work) || b.job?.type === st) return st;
  const open = k => S[k] > 0 && !(ctx.tick < b.cooldown?.[k]) && !(k === st && ctx.tick < P.retry);
  let next = st;
  if (food) {
    let top = open(st) ? S[st] + 0.3 * (1 - m.curious) : 0;
    for (const k of EAT) if (open(k) && S[k] > top) { top = S[k]; next = k; }
  } else if (!open(st)) {
    const other = foodPlan(ctx, e, S, ctx.clock?.hour ?? hourOf(ctx.tick), st);
    if (other) { next = other.k; P.text = other.text; }
  }
  if (next !== st) {
    P.steps[P.i] = next; P.on = false; delete P.base; delete P.retry;
  }
  return next;
}
// Desde think(), una vez que ya se sabe qué puede hacer. El plan es una preferencia.
// No le devuelve acciones que descartó por peligro, falta de recursos o por un fracaso reciente.
export function planScores(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain');
  if (b.trade) { b.plan = null; return; }
  if (b.plan && tick > b.plan.until) b.plan = null;
  const P = b.plan ??= makePlan(ctx, e, S);
  if (!P) return;
  const n = w.get(e, 'Needs');
  while (b.plan && satisfied(ctx, e, P.steps[P.i], b, n)) advance(b, tick);
  if (!b.plan || b.asleep || b.clutch || b.nest || w.get(e, 'Livestock')?.penned || w.get(e, 'Mood')?.break) return;
  for (const k of HURRY) if (S[k] > 0) return;
  const m = mindOf(w, e), st = reconsider(ctx, e, b, P, P.steps[P.i], S, m);
  if (tick < b.cooldown?.[st] || tick < P.retry || (st === 'Drink' && b.waitWhy)) return;
  // Estos dos sólo existen por el plan. El resto ya tiene su propio cálculo de disponibilidad.
  if (st === 'GoHome' && b.home && !b.mv && 'Wander' in S) S.GoHome = 0.5;
  if (st === 'Alert' && st in S) S.Alert = Math.max(S.Alert, 0.5);
  if (S[st] > 0) S[st] += 0.3 + 0.2 * (st === 'Regroup' ? m.social : m.active);
}
// Al decidir de verdad, después de las dudas, anota con qué empieza el intento.
export function planChose(ctx, e, b, choice) {
  const P = b.plan;
  if (choice !== P.steps[P.i]) { P.on = false; return; }
  if (P.on && b.job?.type === choice) return;
  P.on = true;
  const n = ctx.w.get(e, 'Needs');
  if (choice === 'Drink' || choice === 'DrinkWater') P.base = n.thirst;
  else if (EAT.includes(choice) || choice === 'Hunt' || choice === 'EatStored') P.base = n.hunger;
  else if (choice === 'Haul') P.base = foodValue(ctx.w.get(e, 'Inventory'));
}
// Un trabajo puede terminar sin haber dado nada (la pesca, un almacén vacío, una
// caminata que tardó demasiado). Una interrupción ni siquiera cuenta como intento fallido.
export function planEnded(ctx, e, job, result) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), P = b.plan, st = job.type;
  if (!P || P.steps[P.i] !== st) return;
  P.on = false;
  if (tick > P.until) { b.plan = null; return; }
  if (result === 'RUNNING') {
    // Puede dejar la mata antes de vaciarla porque ya lleva comida para guardar.
    if (P.p && job.hum && foodValue(w.get(e, 'Inventory')) > job.hum.food) advance(b, tick);
    return;
  }
  const n = w.get(e, 'Needs');
  let ok = result === 'DONE', count = 1;
  if (ok) {
    if (st === 'Drink' || st === 'DrinkWater') ok = n.thirst > P.base;
    else if (EAT.includes(st) || st === 'Hunt' || st === 'EatStored') ok = n.hunger > P.base;
    else if (st === 'GoHome' || st === 'Regroup') ok = satisfied(ctx, e, st, b, n);
    else if (st === 'Rest') ok = job.bedAt != null;
    else if (st === 'Hoard') ok = job.stored > 0;
    else if (st === 'Haul') ok = foodValue(w.get(e, 'Inventory')) < P.base;
    else if (P.p && FOOD_JOBS[st]) {
      const now = foodValue(w.get(e, 'Inventory')), brought = job.hum?.gave ?? 0;
      ok = Math.max(now, brought) > job.hum?.food;
      if (ok && brought > now && P.steps[P.i + 1] === 'Haul') count++;   // el cazador ya descargó la presa
    }
  }
  if (ok) advance(b, tick, count);
  else P.retry = tick + Math.round(60 + 120 * (1 - mindOf(w, e).bold));
}
// El plan, en palabras ("tomar agua ✓ → comer → volver a la querencia").
export function planText(b, tick) {
  const P = b?.plan;
  if (P && tick <= P.until) return `${P.text}: ${P.steps.map((s, i) => `${(P.p && s === 'Rest' ? 'irse a dormir' : STEP[s] ?? STEP_WORDS[s]) ?? s}${i < P.i ? ' ✓' : i === P.i && P.on ? ' (ahora)' : ''}`).join(' → ')}.`;
  if (b?.planDone && tick - b.planDone.at < 400) return `Cumplió su plan: ${b.planDone.text.toLowerCase()}.`;
  return '';
}

// Criaturas chicas (ai/critter-brain.js decide). Puede cambiar de comida si aparece algo mejor.
const MEALS = ['Eat', 'Graze', 'Forage', 'Hunt'];
function mealC(c, S, o, tick) {
  let best = null;
  for (const k of MEALS) {
    if (k === 'Forage' && c.k === 'penguin') continue;                   // junta piedras para el nido
    if (S[k] > (best ? S[best] : 0) && o.can.includes(k) && !(tick < c.cd?.[k])) best = k;
  }
  return best;
}
function makePlanC(c, tick, S, o, m) {
  c.planAt = tick + 300;
  const eat = mealC(c, S, o, tick), vf = c.vf ?? 1;
  if (!eat || vf >= 0.85) return null;
  const mk = (steps, text) => ({ steps, i: 0, on: false, text, at: tick, until: tick + TICKS_PER_DAY / 4 });
  // El sueño se le va juntando, aunque todavía no sea su hora. Cada especie dice cuándo puede dormir.
  if (o.can.includes('Sleep') && (o.night ? S.Sleep > 0 : (c.vs ?? 1) < 0.5 - 0.15 * m.active))
    return mk([eat, 'Sleep'], 'Comer algo antes de dormir');
  if (S.Social > 0 && o.alone > 0.85 - 0.25 * m.social && vf > 0.4 - 0.2 * m.social)
    return mk(['Social', eat], 'Volver con los suyos y después buscar comida');
  if (S.Rest > 0 && (c.ve ?? 1) < 0.5 - 0.15 * m.active)
    return mk([eat, 'Rest'], 'Comer algo y recuperar fuerzas');
  return null;
}
// Lo que cambió desde que lo eligió. Solo durmiendo recupera sueño, aunque descanse en la misma postura.
const measureC = (c, st, o) => st === 'Social' ? o.alone : st === 'Sleep' ? c.vs : st === 'Rest' ? c.ve : st === 'Drink' ? c.vw : MEALS.includes(st) ? c.vf : undefined;
export function critterPlan(c, tick, S, o, m = mindOfC(c), fear = 0) {
  let P = c.plan;
  if (P && (tick > P.until || P.i >= P.steps.length)) { c.plan = null; return; }
  if (o.fear > 0 || fear > 0.3 || S.Hide > 0.3 || c.panic || tick - c.scareAt < 90) {
    if (P) { P.on = false; P.base = undefined; }
    return;
  }
  if (!P && tick >= (c.planAt ?? 0) && !dozing(c)) P = c.plan = makePlanC(c, tick, S, o, m);
  if (!P) return;
  let st = P.steps[P.i];
  const was = P.base, now = measureC(c, st, o);
  const tried = P.on && was != null && !(tick < c.cd?.[st]) && (!c.want || c.want === st);
  P.on = false; P.base = undefined;
  if (tried && now != null && (st === 'Social' ? now <= 0.3 && now < was : now > was)) {
    if (++P.i === P.steps.length) { c.planDone = { text: P.text, at: tick }; c.plan = null; return; }
    st = P.steps[P.i];
    if (st === 'Sleep') P.until = tick + 0.75 * TICKS_PER_DAY;           // puede no decidir otra vez hasta que se despierte
  }
  if (MEALS.includes(st)) st = P.steps[P.i] = mealC(c, S, o, tick) ?? st;
  if (tick < c.cd?.[st]) return;
  if (!(S[st] > 0) || !o.can.includes(st)) return;
  P.base = measureC(c, st, o);
  S[st] += st === 'Social' ? 0.1 + 0.3 * m.social : 0.3;
}
export function critterPlanChose(c, best) {
  const P = c.plan;
  if (!P) return;
  P.on = P.base != null && best === P.steps[P.i];
  if (!P.on) P.base = undefined;                                         // interrumpió el intento, no el plan
}

// ---------------- mapa mental ----------------
const DIRS = ['al este', 'al sureste', 'al sur', 'al suroeste', 'al oeste', 'al noroeste', 'al norte', 'al noreste'];
const dirTo = (x, y, m) => Math.hypot(m.x - x, m.y - y) < 2.5 ? 'acá mismo' : `a ${Math.round(Math.hypot(m.x - x, m.y - y))} casillas ${DIRS[(Math.round(Math.atan2(m.y - y, m.x - x) / (Math.PI / 4)) + 8) % 8]}`;
const FOOD = { pasto: 'el mejor pasto', bayas: 'una mata de bayas', miel: 'un panal con miel', campo: 'un campo sembrado', frutos: 'un árbol con fruta', hongos: 'un lugar con hongos', semillas: 'un lugar con semillas', hojas: 'buenos brotes', algas: 'buenas algas', nectar: 'flores con néctar', plancton: 'agua con plancton', cultivos: 'un campo sembrado',
  huevos: 'un nido con huevos', huevas: 'huevos de peces', alevines: 'un lugar con alevines', 'carroña': 'un animal muerto', sangre: 'animales grandes', escondite: 'la presa que escondió', despensa: 'su despensa' };
const foodName = k => !k ? 'un lugar con comida' : FOOD[k] ?? (FOODWEB[k] ? `buena caza (${FOODWEB[k].name.toLowerCase()})` : 'un lugar con comida');
const fading = (m, kind, t) => strength(m, kind, t) < 0.25 ? ' (ya se le está borrando)' : '';
// El peor recuerdo de peligro cerca de (x, y): para saber de quién se acuerda.
export function dangerNear(b, x, y, t, R = 7) {
  let best = null, bs = 0.15;
  for (const m of b?.mem?.danger ?? []) {
    const d = Math.hypot(m.x - x, m.y - y);
    if (d > R) continue;
    const s = strength(m, 'danger', t) * (1 - d / (R + 1));
    if (s > bs) { bs = s; best = m; }
  }
  return best;
}
// Lo que tiene en su mapa, en frases cortas.
export function mapText(b, x, y, t, self = null) {
  const home = warrenMapLine(b, x, y);
  if (!b?.mem) return home ? [home] : [];
  const out = home ? [home] : [], f = bestMemory(b, 'food', x, y, 120, t);
  if (f) out.push(`${foodName(f.k)} ${dirTo(x, y, f)}${fading(f, 'food', t)}`);
  const waters = (b.mem.water ?? []).filter(m => strength(m, 'water', t) > 0.1).sort((a, c) => Math.hypot(a.x - x, a.y - y) - Math.hypot(c.x - x, c.y - y)).slice(0, 2);
  for (const m of waters) {
    const dn = dangerNear(b, m.x, m.y, t, 6);
    out.push(dn ? `agua peligrosa ${dirTo(x, y, m)}${dn.k ? ` (${aName(dn.k)})` : ''}` : `agua segura ${dirTo(x, y, m)}${fading(m, 'water', t)}`);
  }
  const ds = (b.mem.danger ?? []).filter(m => strength(m, 'danger', t) > 0.15).sort((a, c) => strength(c, 'danger', t) - strength(a, 'danger', t)).slice(0, 2);
  for (const m of ds) out.push(`${m.k && self && eats(m.k, self) && (m.w >= 0.8 || (m.n ?? 1) > 2) ? 'casi lo cazan' : m.w >= 0.8 ? 'se llevó un susto' : 'vio peligro'} ${dirTo(x, y, m)}${m.k ? ` (${aName(m.k)})` : ''}, ${agoText(t - m.at)}${fading(m, 'danger', t)}`);
  return out;
}

// ---------------- carácter que cambia con la vida ----------------
const MAXD = 0.3;
// Mueve un rasgo y anota por qué. log: dónde se anota (el cerebro o la criatura). Devuelve cuánto se movió.
function shift(mind, log, trait, d, why, tick) {
  const L = (log.drift ??= {}), r = (L[trait] ??= { d: 0, n: 0, why });
  const room = d > 0 ? MAXD - r.d : -MAXD - r.d, dd = d > 0 ? Math.min(d, room) : Math.max(d, room);
  const v = clamp((mind[trait] ?? 0.5) + dd, 0.03, 0.97), real = v - (mind[trait] ?? 0.5);
  if (Math.abs(real) < 1e-4) return 0;
  r.d = Math.round((r.d + real) * 1000) / 1000;
  if (why) { if (r.why !== why) r.n = 0; r.why = why; r.n++; r.at = tick; }
  if (Math.abs(r.d) < 0.01) delete L[trait];
  return real;
}
// Animal grande o aldeano (el carácter vive en Genes.mind).
export function driftE(w, e, trait, d, why, tick) {
  const b = w.get(e, 'Brain'), g = w.get(e, 'Genes');
  if (!b || !g) return;
  const m = mindOf(w, e, true), real = shift(m, b, trait, d, why, tick);
  if (real) m[trait] = Math.round(clamp(m[trait] + real, 0.03, 0.97) * 1000) / 1000;
}
// Criatura chica (el carácter vive en c.mi; se cambia el arreglo entero para que mindOfC lo vuelva a leer).
export function driftC(c, trait, d, why, tick) {
  if (!c?.mi) return;
  const i = TRAITS.indexOf(trait), m = mindOfC(c, true), real = shift(m, c, trait, d, why, tick);
  if (!real || i < 0) return;
  const mi = [...c.mi]; mi[i] = Math.round(clamp((mi[i] ?? 0.5) + real, 0.03, 0.97) * 1000) / 1000; c.mi = mi;
}
const MORE = { bold: ['más valiente', 'más miedoso', 'más miedosa'], curious: ['más curioso', 'más curiosa', 'más hogareño', 'más hogareña'], nervous: ['más desconfiado', 'más desconfiada', 'más manso', 'más mansa'], social: ['más sociable', 'más sociable', 'más solitario', 'más solitaria'], active: ['más inquieto', 'más inquieta', 'más tranquilo', 'más tranquila'] };
const word = (k, up, fem) => {
  const L = MORE[k];
  if (k === 'bold') return up ? 'más valiente' : fem ? L[2] : L[1];
  return up ? L[fem ? 1 : 0] : L[fem ? 3 : 2];
};
// "Cambió con la vida: más desconfiado (lo atacaron y sobrevivió, 3 veces); más mansa (se crió entre aldeanos)".
export function driftText(log, female) {
  const L = log?.drift;
  if (!L) return '';
  return Object.entries(L).filter(([, r]) => Math.abs(r.d) >= 0.02).sort((a, b) => Math.abs(b[1].d) - Math.abs(a[1].d)).slice(0, 3)
    .map(([k, r]) => `${word(k, r.d > 0, female)}${r.why ? ` (${r.why}${r.n > 1 ? `, ${r.n} veces` : ''})` : ''}`).join('; ');
}
// Cada 300 ticks (desde systems/ai.js): lo que la vida diaria le va cambiando. Los cambios son chicos (12 por día).
export function driftTick(ctx) {
  const { w, tick, grid } = ctx, k = 1 / 12;
  const people = [];
  for (const e of w.query('Person', 'Position')) people.push(w.get(e, 'Position'));
  const nearPeople = (x, y, R = 8) => people.some(q => Math.abs(q.x - x) < R && Math.abs(q.y - y) < R);
  for (const e of w.query('Brain', 'Species', 'Position', 'Genes')) {
    if (w.has(e, 'Person')) { calm(w, e, null, tick, k); continue; }
    const p = w.get(e, 'Position'), young = w.has(e, 'Age') && lifeStage(w, e) === 'young', ls = w.get(e, 'Livestock');
    if (ls || nearPeople(p.x, p.y, 6)) {
      const b = w.get(e, 'Brain');
      if (!dangerNear(b, p.x, p.y, tick, 10) || ls)                    // la gente no le hizo nada: se acostumbra
        driftE(w, e, 'nervous', -(young ? 0.03 : ls ? 0.015 : 0.006) * k, young ? 'se crió entre aldeanos' : ls ? 'vive entre la gente' : 'se acostumbró a la gente', tick);
    }
    calm(w, e, null, tick, k);
  }
  for (const c of grid?.critters ?? []) {
    if (!c.mi || c.gone) continue;
    if (people.length && nearPeople(c.x, c.y, 7) && !dangerNear(c, c.x, c.y, tick, 8))
      driftC(c, 'nervous', -(c.young ? 0.03 : 0.006) * k, c.young ? 'se crió cerca de los aldeanos' : 'se acostumbró a la gente', tick);
    calm(null, null, c, tick, k);
  }
}
// Mucho tiempo sin sustos: lo desconfiado se le va pasando de a poco (nunca del todo).
function calm(w, e, c, tick, k) {
  const log = c ?? w.get(e, 'Brain'), r = log?.drift?.nervous;
  if (!r || r.d <= 0.04 || tick - (r.at ?? 0) < 3 * TICKS_PER_DAY) return;
  const amt = -0.01 * k;
  if (c) driftC(c, 'nervous', amt, null, tick); else driftE(w, e, 'nervous', amt, null, tick);
}
// Sobrevivió a un ataque. Casi siempre queda más desconfiado; al valiente a veces lo agranda, y otro se pega más al grupo (ai/lived.js).
export function survivedE(w, e, tick) { goThrough(w, e, 'attacked', tick); }
export function survivedC(c, tick) { goThrough(null, c, 'attacked', tick); }
export function huntedWellE(w, e, tick) { driftE(w, e, 'bold', 0.01, 'le fue bien cazando', tick); }

// ---------------- lo que piensa, en primera persona ----------------
const lc = s => s ? s[0].toLowerCase() + s.slice(1) : '';
const up = s => s ? s[0].toUpperCase() + s.slice(1) : '';
// Lo que le ve hacer al cazador que vigila (ai/senses.js: intentOf).
const DARING = new Set(['Drink', 'Graze', 'EatBerries', 'EatBranch', 'Browse', 'Grub', 'Root']);
const WATCHING = new Set(['Graze', 'EatBerries', 'Drink', 'Root', 'Loaf', 'Wander', 'Regroup']);
function doingText(w, o, i) {
  if (i === 'come') return 'comiendo lo que cazó';
  if (i === 'pasa') return 'que pasa de largo';
  if (i === 'quieto') return 'que está mirando';
  const j = w.get(o, 'Brain')?.job?.type;
  return j === 'Drink' ? 'tomando agua' : j === 'EatBerries' ? 'comiendo fruta' : j === 'Browse' ? 'comiendo hojas' : j === 'RaidHive' ? 'comiendo miel' : j === 'Root' ? 'hozando' : j === 'Mate' || j === 'Rut' ? 'en celo, ocupado en lo suyo' : j === 'Nurse' ? 'con sus crías' : j === 'Play' ? 'jugando' : j === 'Brood' ? 'echado en su nido' : 'descansando';
}
const g = (fem, m, f) => fem ? f : m;
// Está donde no se pisa: lo soltaron ahí, o el agua o la lava lo agarraron (world/anywhere.js, world/flood.js).
const inAir = A => (A.by === 'mano' ? '¿Qué me agarró? ¡No toco el suelo!' : A.by === 'camazotz' ? '¡Me lleva por el aire! ¡Me clavó las garras!' : A.by === 'dragon' ? '¡Me lleva un dragón! ¡Que alguien me ayude!' : A.by ? '¡Todo da vueltas! ¡El viento me lleva!' : '¡Me caigo!');
const oddPlace = m => m?.aloft ? inAir(m.aloft) : m?.swim > 1 && !m.stroke ? (m.shore ? '¡Agua por todos lados! Nado hasta la orilla.' : 'No veo la orilla... no sé cuánto aguanto nadando.')
  : m?.out ? (m.run ? '¡Quema, quema! Tengo que salir de la lava.' : 'Acá no puedo quedarme: busco por dónde salir.') : '';
// Animal grande. ctx: { w, tick }.
export function thoughtE(w, e, tick) {
  const b = w.get(e, 'Brain');
  if (!b) return '';
  const od = oddPlace(w.get(e, 'Mover'));
  if (od) return od;
  const lt = lodgerThought(w, e, tick);                          // se metió alguien en su madriguera, o se metió él en la de otros
  if (lt) return lt;
  const fem = w.get(e, 'Sex')?.sex === 'F', cur = b.job?.type, n = w.get(e, 'Needs') ?? {}, al = alarmFresh(b, tick, 200);
  const bt = birthThought(w, e, fem); if (bt) return bt;         // pariendo o recién nacida (ai/jobs/birth-jobs.js)
  const wt = cur !== 'Flee' && cur !== 'FleeFire' ? denThought(w, e) || bearDenThought(w, gridNow(), e) || warrenThought(w, e, tick) : '';   // madriguera, despensa, nido (world/warren.js)
  if (wt) return wt;
  if (b.asleep && cur === 'Brood') return 'Zzz... duermo encima de mis huevos, para que no se enfríen.';
  if (b.asleep && cur === 'Sleep' && SPECIES[w.get(e, 'Species').id]?.roosts && !w.has(e, 'Livestock')) return `Zzz... duermo ${g(fem, 'subido', 'subida')} a una rama: de noche no veo nada, y acá arriba no me alcanzan.`;
  if (b.asleep) return n.sleep < 0.3 ? `Zzz... estoy ${g(fem, 'rendido', 'rendida')}.` : 'Zzz... (con una oreja atenta).';
  const st = spoilsThought(e);                                  // frente a otro por la comida, o esperando las sobras (ai/spoils.js)
  if (st) return st;
  const tt = temperThought(w, e, tick);                          // enojado con alguien que se arrimó (ai/temper.js)
  if (tt) return tt;
  const kt = kithThought(w, e, tick);                            // su amigo, el que lo ayudó, el que no perdona (ai/kith.js)
  if (kt) return kt;
  if (b.ways && (Math.floor(tick / 300) + e) % 6 === 0) { const lv = waysThought(b, tick); if (lv) return lv; }   // lo que le pasó y no se le va (ai/lived.js)
  const ft = fightThought(b, tick, fem, w.get(e, 'Health')?.venom ?? 0, false, w.get(e, 'Health')?.venomBy);   // una pelea de hace un rato (ai/fight.js)
  if (ft) return ft;
  const vt = cur !== 'Flee' && cur !== 'FleeFire' && cur !== 'Protect' ? vitalThought(w, e, tick, fem) : '';   // enfermo, rengo, viejo, con los nervios de punta
  if (vt) return vt;
  // Con miedo y todo: se está muriendo de sed o de hambre y va igual (ai/dare.js).
  if (DARING.has(cur) && dareOf(w, e) > 0.3) {
    const p = w.get(e, 'Position'), q = cur === 'Drink' && b.water?.t ? b.water.t : [p.x, p.y], dn = b.aware && tick < b.aware.until ? b.aware : dangerNear(b, q[0], q[1], tick, 6);
    if (dn?.k) return `Sé que ${aName(dn.k)} anda por acá y tengo miedo, pero ${dareSay(n)}: me arriesgo.`;
  }
  const G = gridNow(), at = w.get(e, 'Position');                // salió de su bioma a comer: sabe que no es su lugar y piensa volver (world/body-heat.js)
  const out = G && at && !w.has(e, 'Livestock') && !b.mv ? awayThought(b, rateAt(G, w.get(e, 'Species').id, at.x, at.y, b.likes), cur, n.hunger ?? 1) : '';
  if (out) return out;
  const cz = comfortThought(b, cur); if (cz) return cz;                  // el calor o el frío que tiene (ai/comfort.js)
  const et = iceExitThought(w, e) || fareThought(w, e) || petThought(w, e, tick) || ethologyThought(w, e, tick, fem) || elephantThought(w, e) || meerkatThought(w, e) || ratelThought(w, e) || aardvarkThought(w, e) || otterThought(w, e, tick) || mooseThought(w, e) || unicornThought(w, e) || lapThought(w, e) || lionThought(w, e) || gorillaThought(w, e) || colosoThought(w, e) || atomoThought(w, e) || sobekThought(w, e) || aracneThought(w, e) || lobizonThought(w, e) || engendroThought(w, e) || raigonThought(w, e) || amasijoThought(w, e) || enconoThought(w, e) || socavonThought(w, e) || bigfootThought(w, e) || snakeThought(w, e, tick);                           // lo propio de su especie (ai/ethology.js)
  if (et) return et;
  if (cur === 'Wander' || b.settled2 != null && tick - b.settled2 < 900 && cur !== 'Flee' && cur !== 'FleeFire') { const mt = moveThought(b, tick, fem); if (mt) return mt; }   // se muda, o recién encontró lugar
  const ht = herdThought(b, cur, tick, fem);                             // manada, caza en equipo, pareja, barro (ai/herd.js)
  if (ht) return ht;
  if (cur === 'Flee') {
    if (al?.saw && SAW_FLEE[al.saw]) return SAW_FLEE[al.saw](al.k);
    if (b.job?.label?.includes('oyó') && al) {
      const cls = al.cls ?? alarmClass(al.k);
      return `¡Oí la alarma ${alarmWord(cls)}${al.by ? ` de ${aName(al.by)}` : ''}${al.k ? `: viene ${aName(al.k)}` : ''}! ${cls === 'air' ? 'Me escondo.' : cls === 'water' ? 'Me alejo del agua.' : 'Me voy de acá.'}`;
    }
    if (b.job?.label === 'Huyendo al medio de la manada') return `¡Vi ${al?.k ? aName(al.k) : 'a un cazador'} muy cerca! Corro al medio de los míos, entre ${g(fem, 'los otros', 'las otras')}.`;
    return `¡Vi ${al?.k ? aName(al.k) : 'a un cazador'} muy cerca! ¡Corro!`;
  }
  if (cur === 'FleeFire') { const l = b.job?.label ?? ''; return /tierra adentro/.test(l) ? '¡Viene el mar! ¡Lejos de la orilla!' : /luz del cielo/.test(l) ? '¡Eso no es un pájaro! ¡Corro!' : /tornado/.test(l) ? '¡Un tornado! Corro para el otro lado.' : /cae del cielo/.test(l) ? '¡Algo cae del cielo! ¡Corro!' : /Tiembla/.test(l) ? '¡Se mueve el suelo! ¡Lejos de las paredes!' : /rayo|explosión|meteorito/.test(l) ? '¡Qué estruendo! Me voy de acá.' : '¡Fuego! Me alejo de las llamas.'; }
  if (cur === 'Unbind') return b.job.phase === 'free' ? 'Tiro y muerdo hasta que afloje.' : 'Uno de los míos no puede salir. Voy.';
  if (cur === 'Protect') return '¡Nadie toca a mi cría!';
  if (cur === 'StepAside') return clearThought(b);
  if (cur === 'Alert' && !aw0(b, tick) && b.shook && tick < (b.lookTo ?? 0)) return `¿Me sigue? Me doy vuelta a mirar.`;
  if (cur === 'Retreat') return 'Perdí. Mejor me voy.';
  if (b.waitWhy && tick - b.waitWhy.at < 120 && cur !== 'Drink') return `${(n.thirst ?? 1) >= FULL ? 'Iba a tomar agua' : thirstSay(n.thirst ?? 1)}, pero vi ${b.waitWhy.k ? aName(b.waitWhy.k) : 'peligro'} en el agua y espero.`;
  if (al?.saw && cur === 'Alert' && SAW_STILL[al.saw]) return SAW_STILL[al.saw](al.k, fem);
  const aw = b.aware && tick < b.aware.until && w.has(b.aware.e, 'Position') ? b.aware : null, ak = aw ? aName(aw.k) : '', lo = ak.startsWith('una ') ? 'la' : 'lo';
  if (aw && cur === 'Alert' && b.job?.tall) return `Me paro en dos patas, bien a la vista, de frente a${ak.startsWith('una ') ? ' ' + ak : ak.replace(/^un /, 'l ')}: que sepa que lo vi. Al que lo descubren no le conviene correrme.`;
  if (cur === 'Flee' && b.job.bush) return b.job.bush === 'in' ? 'Quieto... si no me muevo, no me ve.' : '¡A las matas! Ahí no me encuentra.';
  if (cur === 'Flee' && b.job.used === 'dodge') return '¡Para un lado! ¡Y para el otro! Así pasa de largo.';
  const wy = cur !== 'Hunt' && cur !== 'Flee' ? wayThought(b, tick) : cur === 'Hunt' && b.job.roundTo && b.job.round !== 'done' ? 'Por atrás no me ve. Doy la vuelta, despacio.' : ''; if (wy) return wy;   // cambió de maña (ai/craft.js)
  if (b.gaveUp && tick - b.gaveUp.at < 300 && cur !== 'Hunt') {        // el cazador que desistió porque lo vieron
    if (b.gaveUp.big) return bigThought(b.gaveUp);
    const gk = aName(b.gaveUp.k), gl = gk.startsWith('una ') ? 'la' : 'lo';
    return `${up(gk)} me vio venir${b.gaveUp.tall ? ' y se paró en dos patas a mirarme' : ' y se me quedó mirando'}: así no ${gl} agarro. Busco otra presa.`;
  }
  if (aw && cur === 'Alert') {                                          // lo tiene a la vista: según lo que le ve hacer
    const d = Math.round(Math.hypot(w.get(aw.e, 'Position').x - w.get(e, 'Position').x, w.get(aw.e, 'Position').y - w.get(e, 'Position').y));
    switch (aw.i) {
      case 'viene': return `${up(ak)} viene derecho para acá (está a ${d} casillas): no le saco los ojos de encima, ${g(fem, 'listo', 'lista')} para correr.`;
      case 'acecha': return `${up(ak)} está al acecho, mirando fijo para este lado. Si se mueve, corro.`;
      case 'oído': return `Oí algo moverse ahí cerca y no veo qué es: me quedo ${g(fem, 'quieto', 'quieta')}, escuchando.`;
      case 'pasa': return `Pasa ${ak} a ${d} casillas. ${up(lo)} miro hasta que se aleje.`;
      case 'ocupado': case 'come': return `${up(ak)} está ${doingText(w, aw.e, aw.i)} demasiado cerca: no está cazando, pero ${lo} miro por las dudas.`;
      default: return `Hay ${ak} a ${d} casillas, mirando para acá. No le saco los ojos de encima.`;
    }
  }
  if (al && cur === 'Alert') return `Oí una alarma${al.by ? ` de ${aName(al.by)}` : ''}. Miro bien antes de seguir.`;
  if (aw && WATCHING.has(cur) && ['pasa', 'ocupado', 'come', 'quieto'].includes(aw.i)) {   // lo ve, pero no viene a cazarlo
    const what = cur === 'Drink' ? 'tomo agua' : cur === 'Loaf' ? 'descanso' : cur === 'Regroup' || cur === 'Wander' ? 'sigo mi camino' : 'sigo comiendo';
    return `Hay ${ak} ${doingText(w, aw.e, aw.i)}. Mientras no venga para acá, ${what} y ${lo} vigilo de reojo.`;
  }
  if (b.unheard && tick - b.unheard < 600 && WATCHING.has(cur) && n.hunger < 0.8)   // solo, y nadie le contestó el llamado
    return `Me quedé ${g(fem, 'solo', 'sola')}. Llamé a los míos y no me contestó nadie: por ahora me quedo por acá comiendo, ${g(fem, 'atento', 'atenta')}.`;
  const chk = b.alarm?.checked && tick - b.alarm.checked < 150 ? b.alarm : null;
  if (chk && WATCHING.has(cur)) return `Oí una alarma${chk.by ? ` de ${aName(chk.by)}` : ''}, miré bien y no vi a nadie: sigo con lo mío, pero ${g(fem, 'atento', 'atenta')}.`;
  if (b.recess && (cur === 'Graze' || cur === 'Drink')) return 'Salí un rato del nido a comer y tomar agua, apurada: enseguida vuelvo con mis huevos.';
  switch (cur) {
    case 'Drink': if (b.job?.tr != null) return `${thirstSay(n.thirst ?? 1)}: voy al bebedero.`; return `${thirstSay(n.thirst ?? 1)}: voy a la ${b.water?.mem ? 'aguada que conozco' : 'orilla más cercana'}.`;
    case 'Graze': { if (b.job?.tr != null) return n.hunger < 0.5 ? `${hungerSay(n.hunger)}: a ver qué hay en el comedero.` : 'Del comedero sale más rico.'; if (b.job?.cover) { const k = b.alarm && tick - b.alarm.at < 600 ? b.alarm.k : null; return `${k ? `Anda ${aName(k)} por acá` : 'Siento peligro cerca'}: como pegado a las matas, para meterme entre las ramas si viene.`; }
      const m = bestMemory(b, 'food', w.get(e, 'Position').x, w.get(e, 'Position').y, 40, tick); const id = w.get(e, 'Species').id, what = id === 'mouse' ? 'como semillas' : id === 'chicken' ? 'picoteo semillas y brotes' : 'como pasto', there = m?.k === 'pasto' ? ' donde recuerdo que hay bastante' : '';
      return n.hunger < 0.5 ? `${hungerSay(n.hunger)}: ${what}${there}.` : `${up(what)} ${g(fem, 'tranquilo', 'tranquila')}.`; }
    case 'EatBerries': { const j = b.job; return j?.high ? `Allá arriba hay ${fruitName(j.fruit)}: ${w.get(e, 'Species').id === 'elephant' ? 'las alcanzo con la trompa' : 'estiro el cuello y llego'}.` : j?.fruit ? `¡${up(fruitName(j.fruit))}! Me encantan.` : n.hunger < 0.4 ? `${hungerSay(n.hunger)}: en esa mata hay bayas.` : '¡Bayas maduras! Me las como.'; }
    case 'Root': return 'Huelo algo rico: hozo a ver qué hay.';
    case 'Hunt': {
      if (b.job?.waits) return `Con ese no puedo ${g(fem, 'solo', 'sola')}. Espero a los míos.`;
      const cf = b.confused && tick - b.confused.at < 120 ? b.confused : null;
      if (cf) {
        const pl = PL_OF[cf.k] ?? 'los otros', f = pl.startsWith('las ');
        return cf.odd ? `${up(pl)} se apiñaron ${f ? 'todas juntas' : 'todos juntos'}: voy por ${f ? 'la que quedó sola' : 'el que quedó solo'}, a un costado.`
          : `${up(pl)} se apiñaron ${f ? 'todas juntas' : 'todos juntos'} y corren en montón: así no puedo elegir ${f ? 'una' : 'uno'}.`;
      }
      return n.hunger < LOW ? 'Tengo mucha hambre: acecho a mi presa.' : 'Vi una presa: la acecho despacio.';
    }
    case 'Sleep': return `${sleepySay(n.sleep ?? 1, fem)}: me echo a dormir.`;
    case 'Regroup': return b.call && tick < b.call.until ? (b.call.why === 'comida' ? 'El gallo llama: encontró comida. ¡Voy!' : b.call.why === 'susto' ? 'Los míos me llaman después del susto: voy con ellos.' : 'Oigo a los míos llamar: voy con ellos.') : `Me quedé ${g(fem, 'solo', 'sola')}: busco a mi manada.`;
    case 'GoHome': return 'Se está haciendo tarde: vuelvo a mi querencia.';
    case 'Shelter': { const l = b.job?.label ?? ''; return l.includes('nieve') ? 'Nieva: me resguardo.' : l.includes('lluvia') ? 'Llueve: me refugio.' : l.includes('calor') ? 'Hace calor: me quedo a la sombra.' : 'Busco reparo.'; }
    case 'Nurse': return `${hungerSay(n.hunger ?? 1)}: voy con mamá a mamar.`;
    case 'Play': return '¡Quiero jugar!';
    case 'Mate': return b.job?.trail ? 'Me llega el olor de una hembra en celo: lo sigo.' : b.job?.cross ? 'No es de los míos, pero me gusta: me le acerco.' : 'Busco pareja.';
    case 'Rut': return '¡Este es mi lugar! Que venga el que se anime.';
    case 'Alert': return 'Algo me llamó la atención: miro bien antes de seguir.';
    case 'Loaf': if (b.job?.worn) return `Estoy ${g(fem, 'cansado', 'cansada')}, pero sin sueño: me echo hasta reponerme.`; case 'Rest': return fightThought(b, tick, fem, 0, true) ?? breedThought(w, e, tick, fem) ?? 'Estoy bien: descanso un rato.';
    case 'Brood': { const a = b.aware && tick < b.aware.until + 200 && w.has(b.aware.e, 'Species') ? w.get(b.aware.e, 'Species').id : null;
      return b.clutch ? 'Tengo los huevos listos: busco el rincón más tapado, debajo de una mata, para hacer el nido.'
      : b.job?.label?.startsWith('Vuelve') ? 'Ya comí algo: vuelvo corriendo al nido antes de que se me enfríen los huevos.'
      : a ? `Anda ${aName(a)} cerca: me quedo chata y quieta sobre los huevos. Si me muevo, nos encuentra.`
      : 'Estoy empollando: les doy calor a mis huevos y solo me levanto un rato por día para comer y tomar agua.'; }
  }
  if ((n.thirst ?? 1) < LOW) return 'Tengo mucha sed y no sé bien dónde hay agua: busco.';
  if (n.hunger < LOW) return 'Tengo mucha hambre: busco qué comer.';
  const hw = hideWhy(w, e, tick);                                        // quieto y con reparo, a un cazador le cuesta verlo (ai/senses.js)
  if (hw === 'clueca') return 'Me quedo inmóvil sobre el nido: entre las matas casi no se me ve.';
  if (hw) return hw === 'solo' ? `Ando ${g(fem, 'solo', 'sola')}, sin ninguno de los míos a la vista: me quedo ${g(fem, 'quieto y escondido', 'quieta y escondida')}.`
    : `Acá me asusté hace poco: me quedo ${g(fem, 'quieto y escondido', 'quieta y escondida')}.`;
  return fightThought(b, tick, fem, 0, true) ?? breedThought(w, e, tick, fem) ?? `Paseo ${g(fem, 'tranquilo', 'tranquila')} por mi zona.`;
}
// Lo que siente de la cría según su cuerpo y la época (systems/reproduction.js): en celo, o con pocas fuerzas para criar.
function breedThought(w, e, tick, fem) {
  const id = w.get(e, 'Species').id, sp = SPECIES[id];
  if (id === 'human' || w.has(e, 'Livestock') || lifeStage(w, e) !== 'adult' || w.has(e, 'Pregnancy')) return null;
  if (fem && inHeat(w, e, tick)) return 'Estoy en celo: dejo mi olor para que me encuentre un macho.';
  if (fem && sp?.eggs && broody(w, e)) return 'Tengo pollitos chicos: los cuido y no pongo más huevos hasta que se las arreglen solos.';
  if (!fem && w.get(e, 'Brain')?.job?.rut) return w.get(e, 'Brain').job.label?.startsWith('Va a') ? 'Ando en celo: voy a donde olí una hembra.' : 'Ando en celo: recorro la zona buscando el olor de una hembra.';
  const b = w.get(e, 'Brain'), season = !sp?.mateSeasons || sp.mateSeasons.includes(phaseOf(tick));
  if (TERRITORY[id] && looking(b)) return 'Ya soy grande: me voy lejos a buscar una zona propia, donde no huela marcas de otros.';
  if (sp?.condNeeded && season && !wellFed(w.get(e, 'Needs'), sp)) return 'Es época de criar, pero vengo comiendo poco: así no tengo fuerzas para una cría.';
  if (fem && season && underVixen(w, e)) return 'Vivo en la zona de otra zorra más vieja: mientras mande ella, yo no crío.';
  if (TERRITORY[id] && season && b && zoneTaken(b, id, tick) && (w.get(e, 'Needs')?.cond ?? w.get(e, 'Needs')?.hunger ?? 1) < 0.8) return 'En mi zona huelo marcas de otros una y otra vez: así, sin comer de sobra, no puedo criar.';
  if (fem && id === 'mouse' && season && crowded(w, e, tick) && b?.packed) return 'Huelo demasiados ratones por acá: así, tan amontonados, no entro en celo.';
  if (fem && b?.warren != null && season && crowded(w, e, tick)) {
    const o = burrowOf(b.warren);
    if (!o || !nestTaken(b, o.x, o.y, id, tick, w.get(e, 'Needs')?.cond ?? w.get(e, 'Needs')?.hunger ?? 1, firstBreeder(w, e))) return 'En la cueva ya vivimos muchos grandes: no queda lugar para otro nido. Tengo que cavarme una para mí.';
  }
  if (fem && NEST_ZONE[id] && b?.warren != null) {
    const o = burrowOf(b.warren);
    const young = firstBreeder(w, e);
    if (young && o && youngCrowded(b, o.x, o.y, tick) && !nestTaken(b, o.x, o.y, id, tick, w.get(e, 'Needs')?.cond ?? w.get(e, 'Needs')?.hunger ?? 1))
      return b.moveOut ? 'Soy joven y alrededor de mi cueva huelo a muchas ratonas grandes: me voy a cavar la mía más lejos, donde haya menos.' : 'Soy joven y alrededor de mi cueva huelo a muchas ratonas grandes: todavía no entro en celo.';
    if (o && nestTaken(b, o.x, o.y, id, tick, w.get(e, 'Needs')?.cond ?? w.get(e, 'Needs')?.hunger ?? 1)) return b.moveOut ? 'Al lado de mi cueva huelo a otra ratona que cría: me voy a cavar la mía más allá.' : 'Al lado de mi cueva huelo una y otra vez a otra ratona que cría: acá no hay lugar para otro nido.';
  }
  return null;
}
// Aldeano.
export function thoughtP(w, e, tick) {
  const od = oddPlace(w.get(e, 'Mover'));
  if (od) return od;
  const b = w.get(e, 'Brain');
  if (!b) return '';
  const fem = w.get(e, 'Sex')?.sex === 'F', cur = b.job?.type, n = w.get(e, 'Needs') ?? {};
  if (b.asleep) return 'Zzz...';
  const bh = birthThought(w, e, fem); if (bh) return bh;
  const kt = kithThought(w, e, tick); if (kt) return kt;                 // ese animal que la lastimó, o que la ayudó (ai/kith.js)
  const ht = humanThought(w, e, tick, fem);                             // (ai/human-mind.js)
  if (ht) return ht;
  switch (cur) {
    case 'DrinkWater': return `${thirstSay(n.thirst ?? 1)}: voy a buscar agua.`;
    case 'LeanTo': return b.job?.k === 'undo' ? 'Ya tengo casa: estas ramas todavía sirven.' : b.job?.of !== e ? 'No puede solo: le armo algo para que no duerma en el piso.' : b.job?.k === 'fix' ? 'Le faltan hojas: si llueve, me mojo.' : 'No tengo casa todavía. Al menos me armo un techito.';
    case 'StockHome': return 'En casa casi no queda comida: voy a buscar.';
    case 'EatStored': return `${hungerSay(n.hunger ?? 1)}: voy a comer algo de lo que guardamos.`;
    case 'Rest': return `${sleepySay(n.sleep ?? 1, fem)}: me voy a dormir.`;
    case 'Breather': return `Estoy ${g(fem, 'cansado', 'cansada')}, pero no tengo sueño: me siento un rato y sigo.`;
    case 'Hide': return '¡Peligro! Corro a casa.';
    case 'Leisure': return 'Ya trabajé bastante: un rato con los demás.';
    case 'WarmUp': return 'Tengo frío: me acerco al fuego.';
    case 'Bathe': return 'Me voy a lavar.';
    case 'Forage': return n.hunger < 0.4 ? 'No hay comida guardada: salgo a juntar algo.' : 'Junto bayas para el almacén.';
    case 'Farm': if (n.hunger < 0.55 && ['till', 'sow', 'glean'].includes(b.job.work)) return 'Tengo hambre, pero si hoy no trabajo la tierra, mañana va a faltar más.'; break;
    case 'WaterHerd': return b.job.cow != null ? 'Tienen sed y no hay bebedero: les llevo un balde.' : 'El bebedero está quedando vacío: les llevo agua a los animales.';
    case 'Fodder': return b.job.tr != null ? (b.job.grain || b.job.phase === 'grain' ? 'Cerca no queda pasto: les llevo trigo del almacén.' : 'El comedero está quedando vacío: corto pasto y se lo llevo.') : 'En el corral ya no queda pasto: les corto de afuera.';
    case 'Manure': return 'Huele feo, pero la tierra abonada da antes.';
    case 'PlantOrchard': return 'Planto uno nuevo: en unos días va a dar para todos.';
    case 'HuntGame': return 'Salgo a cazar para la aldea.';
    case 'Extinguish': return '¡Fuego! Hay que apagarlo.';
    case 'Expel': return 'Eso es nuestro: voy a decirle que se vaya.';
    case 'Defend': return '¡A defender la aldea!';
    case 'Succor': return b.job.sub ? '¡No están solos!' : b.job.quiet ? 'Parece que ya pasó. Me quedo un rato, por las dudas.' : '¡Hay humo en lo de los nuestros! ¡Allá voy!';
    case 'Dry': return dryThought(w, e);
    case 'Lookout': return lookoutThought(w, e);
    case 'Tend': return tendThought(w, e);
    case 'OpenShop': case 'ShopKeep': case 'ShopVisit': return shopThought(w, e);
    case 'Mint': return mintThought(w, e);
    case 'Watch': return watchThought(w, e);
    case 'Repel': return repelThought(w, e);
    case 'Stand': return standThought(w, e) ?? '¡Acá no pasa!';
    case 'Mourn': return 'Extraño a quien se fue...';
    case 'March': return marchThought(w, e);
    case 'Raid': { const t = raidThought(w, e); if (t) return t; break; }
    case 'Envoy': case 'Receive': return envoyThought(w, e);
    case 'TieVisit': case 'TieHost': return tieThought(w, e);
    case 'Haggle': return 'Vino alguien de otro pueblo a comerciar: a ver qué trajo.';
    case 'Caravan': if (b.trade?.love != null && !/back|return/.test(b.trade.phase)) return 'Dejo lo mío, pero allá está a quien quiero. Ojalá me dejen quedarme.'; if (b.trade?.move) return /^(back|return|sailback)$/.test(b.trade.phase) ? 'No pude llegar. Me vuelvo, qué remedio.' : b.canoe != null ? 'Atrás queda mi pueblo. No miro para atrás.' : 'Me voy a vivir a otro lado. Ojalá allá me reciban bien.'; return { load: 'Quiero ir a ver qué tienen en el otro pueblo. Llevo lo que acá nos sobra.', deal: 'A ver cuánto me dan por esto.', back: 'Ya casi llego a casa con todo.', return: 'Listo, me vuelvo.', sailback: 'De vuelta a casa.' }[b.trade?.phase] ?? 'Ojalá allá tengan lo que nos falta.';
  }
  const label = b.label ? lc(b.label) : '';
  return label ? `Me toca: ${label}.` : 'Pienso qué hacer.';
}
// Criatura chica. Cómo busca su comida cada especie (default: las demás): cuánta hambre tiene lo dice hungerSay, con las marcas de la ficha.
const SEEK = {
  Eat: { default: 'busco comida', seal: 'busco peces', leopard: 'busco kril, peces o un pingüino distraído', seaotter: 'busco erizos y almejas', camazotz: 'busco sangre', kraken: 'busco algo grande', axolotl: 'busco larvas y renacuajos', octopus: 'busco cangrejos y almejas', urchin: 'busco algas', coral: 'espero que pase plancton', clam: 'cuelo plancton', penguin: 'busco peces y krill', polar: 'busco un animal muerto', parrot: 'busco fruta y semillas', toucan: 'busco fruta', monkey: 'busco fruta y brotes', sloth: 'busco hojas tiernas', tortoise: 'busco bayas', whale: 'busco krill', krill: 'busco plancton', bee: 'busco flores', butterfly: 'busco flores', anteater: 'busco hormigas', caterpillar: 'busco hojas tiernas', hopper: 'busco pasto tierno', cricket: 'busco pasto tierno', beetle: 'busco larvas de mosca', bat: 'busco bichos en el aire', swallow: 'busco bichos en el aire', scorpion: 'busco algún bicho', chameleon: 'espero que se acerque un bicho', lizard: 'corro atrás de los bichos', fairy: 'busco néctar, fruta o lo que me dejaron', squirrel: 'busco semillas y nueces', hedgehog: 'busco bichos olfateando', mole: 'busco larvas bajo tierra', crab: 'busco qué comer en la playa' },
  Graze: { default: 'busco en el fondo', tortoise: 'busco pasto tierno', turtle: 'busco algas' },
  Forage: { default: 'busco en la orilla', penguin: 'junto piedritas para el nido', monkey: 'bajo por bayas o fruta caída', toucan: 'bajo por bichos y bayas', crab: 'escarbo la arena mojada', frog: 'busco bichos en la orilla' },
  Hunt: { default: 'busco qué cazar', dragon: 'salgo a buscar un rebaño', orca: 'busco focas y peces', scorpion: 'busco dónde esperar a que pase un bicho', chameleon: 'busco una mata con más bichos', lizard: 'salgo a cazar bichos', hedgehog: 'camino olfateando bichos', mole: 'busco isocas bajo tierra', polar: 'busco focas', vulture: 'busco un animal muerto', toucan: 'vi un nido sin nadie que lo cuide', frog: 'espero que pase un bicho', bat: 'cazo bichos en el aire', swallow: 'cazo bichos en el aire' },
};
const CW = {
  Sleep: 'Tengo sueño: me voy a dormir', Hide: 'Acá me asustaron una vez: mejor me escondo',
  Bask: 'Aprovecho el sol', Clean: 'Me saco las algas de encima', Spar: 'Defiendo mi lugar', Spawn: 'Es la noche de largar los huevos',
  Explore: 'Tengo curiosidad: salgo a ver qué hay', Social: 'Quiero estar con los míos', Brood: 'Cuido mis huevos', Play: '¡A jugar!',
  Store: 'Ya comí. Guardo un poco para después', Groom: 'Me arreglo un poco', Call: 'Canto para que me oigan las hembras',
};
// El pichón en el nido no caza ni se va a esconder: pide comida, mira, duerme y se aplasta si algo lo asusta.
const NESTLING = new Set(['owl', 'eagle', 'vulture', 'heron', 'parrot', 'toucan']);
function nestlingThought(c, tick, top) {
  const vf = c.vf ?? 1, hole = c.k === 'parrot' || c.k === 'toucan', m = (c.mem?.danger ?? []).find(q => tick - q.at < 120);
  if (m) return `¡Algo me asustó${m.k ? `: ${aName(m.k)}` : ''}! Me aplasto en el fondo del nido y no me muevo.`;
  if (vf < 0.5) return '¡Tengo mucha hambre! Chillo fuerte para que me traigan algo.';
  if (vf < 0.9) return 'Tengo hambre: estiro el cuello y abro el pico. ¿Quién me trae algo?';
  if (top === 'Sleep' || top === 'Rest') return 'Tengo la panza llena: me duermo un rato en el nido.';
  if (top === 'Hide') return 'Acá me asustaron una vez: me quedo quietito en el fondo del nido.';
  return hole ? 'Me asomo por el hueco a mirar. Todavía no sé volar.' : 'Miro todo desde el nido. Todavía no sé volar.';
}
// Dormida (world/critter-mind.js, dozing): cada una duerme a su manera.
const ZZZ = {
  eagle: 'desde acá arriba no me alcanza nadie', vulture: 'hasta que caliente el aire no hay apuro', bat: 'cabeza abajo se duerme mejor', seal: 'con una oreja atenta, por si viene el oso', leopard: 'acá arriba no me molesta nadie',
  polar: 'así no gasto energía', caiman: 'pero este ojo queda abierto', frog: 'cuando baje el sol salen los bichos', jaguar: 'con una oreja atenta',
};
export function thoughtC(c, tick, top) {
  const fem = c.sex === 'F';
  if (c.aloft || c.ufo) { const s = critterShipThought(c, tick); if (s) return s; }   // la nave nodriza
  if (c.aloft) return inAir(c.aloft);
  if (c.tired) return `Estoy ${g(fem, 'rendido', 'rendida')}: me poso en el suelo hasta recuperarme.`;
  const lb = c.lab || c.nb ? laborThought(c, tick) : null;               // pariendo o naciendo (world/critter-birth.js)
  if (lb) return lb;
  const hc = c.egg || c.tend ? hatchThought(c, tick) : null;
  if (hc) return hc;
  const ty = c.em ? tinyThought(c, tick) : null;
  if (ty) return ty;
  const st = spoilsThought(c);                                          // frente a otro por la comida (ai/spoils.js)
  if (st) return st;
  const kt = kithThought(null, c, tick);                                // el que la ayudó (ai/kith.js)
  if (kt) return kt;
  if (c.ways && (Math.floor(tick / 300) + c.uid) % 6 === 0) { const lv = waysThought(c, tick); if (lv) return lv; }
  const tt = temperThought(null, c, tick);                              // haciéndole frente a uno que se arrimó (ai/temper.js)
  if (tt) return tt;
  if (dozing(c) && ZZZ[c.k]) return `Zzz... ${(c.vs ?? 1) < 0.2 ? `estoy ${g(fem, 'rendido', 'rendida')}` : ZZZ[c.k]}.`;
  const hz = cozyThought(c); if (hz) return hz;                         // el calor o el frío que tiene (ai/comfort.js)
  if (c.young && (NESTLING.has(c.k) && c.nest || c.k === 'swallow' && c.inNest)) return nestlingThought(c, tick, top);   // el pichón: todavía no sale del nido
  const et = critterEthThought(c, tick);                                // lo propio de su especie (ai/critter-ethology.js)
  if (et) return et;
  const ft = fightThought(c, tick, fem, 0, top === 'Rest' || top === 'Explore' || top === 'Wander');   // una pelea de hace un rato (ai/fight.js)
  if (ft) return ft;
  if (!(c.s === 'eat' || c.s === 'hunt' || c.s === 'dive' || c.s === 'stalk' || c.s === 'sleep')) { const mt = moveThought(c, tick, fem); if (mt) return mt; }   // se muda porque acá no hay comida (ai/moving.js)
  if (c.k === 'duck' && c.s === 'under') return c.young ? '¡Mamá se zambulló! Me meto abajo del agua con ella.' : '¡Un águila se me tiraba encima! Me zambullí: bajo el agua no me puede agarrar.';
  if (c.k === 'duck' && !c.young && c.snap && (c.s === 'swim' || c.s === 'idle')) return (c.vf ?? 1) < 0.5 ? 'Tengo hambre, y acá vuelan moscas bajito: las corro a picotazos.' : 'Pasan moscas bajito: atrapo alguna.';
  if (c.k === 'duck' && c.s === 'fly' && c.trip) return c.trip === 'mar' ? 'En mi laguna no saco nada del fondo: vuelo a la costa del mar a buscar comida.' : c.trip === 'nido' ? 'Ya comí algo: vuelvo volando a mi nido, que los huevos se enfrían.' : 'Metí la cabeza muchas veces y acá no queda nada: vuelo a buscar otra laguna.';
  if (c.k === 'duck' && c.lost && !c.eggs && !c.young) return c.lost.by === 'fuego' ? 'Se me quemó el nido con los huevos: voy a hacer otro en otro lado.' : c.lost.by === 'explosión' ? 'Una explosión reventó mi nido con los huevos: voy a hacer otro, lejos de acá.' : c.lost.by === 'crecida' ? 'La crecida se llevó mi nido con los huevos: voy a hacer otro en un lugar más alto.' : `${c.lost.by ? `${aName(c.lost.by)[0].toUpperCase()}${aName(c.lost.by).slice(1)} se comió` : 'Se comieron'} mis huevos: voy a hacer otro nido en otro lado, más escondido.`;
  if (c.k === 'frog' && (c.dispU ?? 0) > tick) return c.dispFull ? 'En ese charco ya no entrábamos todas: busco otra agua. Voy para donde huelo a mojado o escucho cantar.' : c.dispDry ? 'Mi laguna se seca: salgo a los saltos a buscar otra, siempre para el mismo lado.' : 'En mi laguna no encontraba qué comer: me voy lejos, siempre para el mismo lado, a ver si doy con otra. Cazo lo que veo por el camino.';
  if (c.k === 'frog' && c.found && tick - c.found < 600) return '¡Encontré otra laguna! Me quedo a vivir acá.';
  if (gnat(c) && c.s === 'float') return c.bank ? '¡Caí al agua! Se me pegaron las alas: pataleo hasta la orilla.' : '¡Caí al agua! Se me pegaron las alas y no veo la orilla.';
  if (c.k === 'termite' && c.s === 'float') return 'Agua. Cierro los agujeritos por donde respiro y no me muevo: ya va a bajar.';
  if (SOAKS[c.k] && c.s === 'float') return c.bank ? '¡Caí al agua! Pataleo hasta la orilla.' : '¡Caí al agua! Pataleo, pero no veo la orilla.';
  if (c.drying != null && SOAKS[c.k]) return 'Casi me ahogo. Me seco antes de seguir.';
  if (c.k === 'termite' && !c.cold) { const tt = termiteThought(c, tick); if (tt) return tt; }
  const cold = (c.cold || c.cross) && coldBugThought(c); if (cold) return cold;
  if (c.k === 'maggot') return maggotThought(c);
  if (c.net == null && (c.k === 'mosquito' || c.k === 'wriggler')) { const t = mosquitoThought(c, tick); if (t) return t; }
  if (c.k === 'tadpole') { const t = tadThought(c); if (t) return t; }
  if (c.k === 'beetle') return beetleThought(c);
  if (c.k === 'spider') return spiderThought(c, tick);
  if (c.net != null) return c.wrap ? 'No me puedo mover: me envolvió en seda.' : '¡Estoy pegado! Pataleo, pero no me suelto.';
  if (c.k === 'isoca' || c.k === 'torito') return toritoThought(c);
  if (c.k === 'worm') return wormThought(c);
  if (c.k === 'dragonfly' || c.k === 'nymph') { const t = dragonThought(c, tick); if (t) return t; }
  if (c.k === 'fly' && c.dryAt > tick) return 'Casi me ahogo. Me seco las alas antes de volar.';
  if (c.k === 'fly' && c.perch) return c.s === 'rest' ? 'Acá estoy seca y a resguardo: espero.' : c.rainAt != null ? 'Llueve: una gota me tira al suelo. Me voy abajo de unas hojas.' : 'Se hace de noche: busco un lugar seco donde posarme.';
  if (c.k === 'fly' && c.layWhy === 'wait' && c.layAt > tick) return 'Todo lo podrido que huelo ya está lleno de larvas: me guardo los huevos.';
  if (c.k === 'fly' && c.layWhy === 'move' && c.home && c.layAt > tick) return 'Huelo algo podrido por allá: ahí van a estar bien mis huevos.';
  if (c.out && c.offWay) return 'Acá no puedo quedarme: salgo como sea.';
  if (c.lavaRun > tick) return '¡Quema! Me voy de acá, lejos de la lava.';
  const recent = (c.mem?.danger ?? []).find(m => tick - m.at < 120);
  if (c.k === 'frog' && c.pad != null && !c.sing && !recent) return (c.vf ?? 1) < 0.6 ? 'Desde este nenúfar veo lo que vuela sobre el agua: espero que pase algo cerca.' : 'Qué bien se está en este nenúfar: agua por todos lados, y si viene algo, me tiro.';
  if (c.k === 'frog' && c.srch && !(recent && top === 'Hide')) return 'No veo bichos por acá: recorro la orilla mirando, a ver si encuentro.';
  if (recent && (top === 'Hide' || c.pose?.k === 'freeze' || c.look?.until > tick)) return `¡Algo me asustó${recent.k ? `: ${aName(recent.k)}` : ''}! Me pongo a salvo.`;
  if (c.k === 'owl' && c.s === 'quarter') return 'Desde las ramas no oigo nada: vuelo bajo sobre el campo, escuchando.';
  if ((c.k === 'owl' || c.k === 'eagle') && c.kidsHungry && top === 'Hunt') return `Mis ${c.k === 'owl' ? 'pichones' : 'aguiluchos'} chillan de hambre en el nido: salgo a cazar para ellos.`;
  if (c.k === 'krill' && (c.hatch ?? -1) > tick) return 'Soy un huevito: me hundo despacio hacia lo hondo, lejos de los que comen.';
  if (c.k === 'krill' && (c.up ?? -1) > tick) return 'Recién salí del huevo: subo hacia la luz, viviendo de la yema.';
  if (c.k === 'krill' && c.moltAt != null && tick - c.moltAt < 300) return c.dl < 0 ? 'Mudé el caparazón y quedé más chico: vengo pasando hambre, así gasto menos.' : 'Mudé el caparazón: el nuevo es más grande, crecí.';
  if (c.k === 'krill' && c.s === 'sink') return c.rest === 'tired' ? 'No me dan más las patas: dejo de nadar y me dejo hundir para descansar.' : 'Ya comí bastante: dejo de nadar y me hundo despacio, con las patas abiertas.';
  if (c.k === 'butterfly' && top !== 'Hide') {                          // la mariposa: lo que de verdad está haciendo
    if (c.s === 'sit' && c.idle) return 'No es hora de volar: espero con las alas cerradas.';
    if (top !== 'Sleep' && top !== 'Rest') {
      if (c.f >= 0) return c.s === 'sit' ? 'Esta flor tiene néctar: tomo un poco.' : 'Vi una flor: voy a tomar su néctar.';
      if (c.srch) return c.s === 'sit' ? 'Por acá no hay flores: descanso al sol y después sigo buscando.' : 'Por acá no hay flores: busco más lejos.';
    }
  }
  if (c.k === 'duck' && c.young && !c.flock) {                          // el patito: come solo, al lado de la madre
    if (!(c.mom && !c.mom.gone) && !(c.lead && !c.lead.gone)) return (c.vf ?? 1) < 0.7 ? 'Perdí a mamá y no veo otra pata con patitos: busco comida yo solo.' : '¡Pío pío! Perdí a mamá: llamo por si alguna pata me escucha.';
    if ((c.vf ?? 1) < 0.6 && (c.s === 'dabble' || c.s === 'forage')) return c.adopted ? 'Tengo hambre: picoteo al lado de la pata que me adoptó.' : 'Tengo hambre: picoteo al lado de mamá.';
    if (c.adopted && (c.vf ?? 1) >= 0.6) return 'Perdí a mi mamá, pero me sumé a otra pata y sus patitos: la sigo a todos lados.';
    if ((c.vf ?? 1) < 0.3) return '¡Pío pío! Tengo hambre.';
  }
  if (c.sit) return (c.vf ?? 1) < 0.5 ? 'Tengo hambre, pero no suelto los huevos: espero que él me traiga algo.' : 'Les doy calor a mis huevos. No me muevo de acá.';
  if (c.k === 'duck' && c.eggs && c.s === 'go' && c.then === 'brood') return 'Voy a mi nido. Lo hice donde el suelo está seco y el pasto me tapa.';
  if (c.k === 'duck' && c.s === 'go' && c.trek != null) return 'En esta laguna no queda comida para mis patitos: los llevo caminando en fila a otra donde hay.';
  if (c.k === 'duck' && c.kidsHungry && (top === 'Graze' || top === 'Forage')) return 'Mis patitos pían de hambre: los llevo a comer y me quedo con ellos.';
  if (top === 'Drink' && c.dk) { const dn = dangerNear(c, c.dk.x ?? c.x, c.dk.y ?? c.y, tick, 6); if (dn) return `${(c.vw ?? 1) >= FULL ? 'Iba a tomar agua' : thirstSay(c.vw ?? 1)}, pero vi ${dn.k ? aName(dn.k) : 'peligro'} en esa orilla: voy con cuidado.`; }
  const vf = c.vf ?? 1, seek = SEEK[top];
  if (c.k === 'whale' && c.young && top === 'Eat') return `${hungerSay(vf)}: voy con mamá a mamar.`;
  if (seek) {
    if (c.s === 'eat' && top !== 'Hunt') return vf < LOW ? 'Tenía mucha hambre: por fin como algo.' : `Como ${g(fem, 'tranquilo', 'tranquila')}.`;   // ya está comiendo: no busca
    const m = top !== 'Hunt' ? bestMemory(c, 'food', c.x, c.y, 12, tick) : null;
    return `${hungerSay(vf)}: ${seek[c.k] ?? seek.default}${m && Math.hypot(m.x - c.x, m.y - c.y) > 2 ? ' donde comí la otra vez' : ''}.`;
  }
  if (top === 'Drink') return `${thirstSay(c.vw ?? 1)}: voy a tomar agua.`;
  if (top === 'Rest') { const t = tiredSay(c.ve ?? 1, fem); return t ? `${t}: descanso un rato.` : 'Estoy bien: me quedo un rato sin hacer nada.'; }
  const s = CW[top];
  return s ? (s.endsWith('!') ? s : `${s}.`) : '';
}
