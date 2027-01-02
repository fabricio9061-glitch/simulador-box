// Tareas de los animales. Cada una es una pequeña máquina de estados:
// start(ctx, e, job) prepara; step(ctx, e, job) devuelve 'RUNNING' | 'DONE' | 'FAIL'; end(ctx, e, job) limpia.
import { penOf } from '../../world/ranch.js';
import { gulpOf, munchOf, penTrough, penWater, takeFrom, troughAt, troughSpot } from '../../world/troughs.js';
import { giveMilk } from '../../world/reserves.js';
import { holds, newSeek, seekText, spot, whereNow } from '../seek.js';
import { dozes, FRESH, sleeps, SPENT } from '../sleep.js';
import { feat, forceOf } from '../../world/mettle.js?v=942';
import { hooks } from '../../world/mad.js';
import { good, luckOf } from '../../world/luck.js';
import { GOOD_NAMES } from '../../data/harvest.js';
import { isSnake } from '../../data/snake-kinds.js?v=942';
import { fruitFor, pickings, biteFruit, fruitName, plantFood, juicy } from '../forage.js';
import { openWay } from '../../world/height.js';
import { nearestBurrow } from '../../world/burrows.js';
import { unwelcome, notToSleep } from '../lodgers.js?v=942';
import { WARREN_JOBS, burrowById, hideable, isBurrower, safeInside, snack, refuge } from '../../world/warren.js';
// Las tareas de la madriguera viven en world/warren.js; acá se enganchan (se buscan al usarlas, no al cargar).
const WJ = (k, label) => ({ label, start: (...a) => WARREN_JOBS[k].start?.(...a), step: (...a) => WARREN_JOBS[k].step(...a), end: (...a) => WARREN_JOBS[k].end?.(...a) });
import { DEN_JOBS, sleepsInDen } from '../../world/fox-den.js';
import { findPath, escapePath } from '../pathfinding.js';
import { armedOf, strikeBack } from '../../world/armed.js';
import { guardHit } from '../../world/shield.js';
import { ateCrop, attacked } from '../../world/den-trouble.js';
import { die } from '../../world/critter-mind.js';
import { SPECIES } from '../../data/species.js';
import { isHard, weighHard } from '../big-game.js?v=942';
import { threatNear, carcassNear, preyNear, tileOf, mateNear, eggNear, wary, sitting, isPredatorOf } from '../senses.js';
import { squeeze } from '../snakes.js?v=942';
import { apeBed } from '../gorillas.js?v=942';
import { grab, shaken, throttle, letGo, isLion, holder } from '../lion-moves.js?v=942';
import { fighter, pickMove, spareFor, spar, squared } from '../fight-moves.js?v=942';
import { canBreed, conceive, longing, rest, rutting, layEgg, eggsOf } from '../../systems/reproduction.js';
import { lifeStage } from '../../entities/spawn.js';
import { B, isWood } from '../../world/biomes.js';
import { drinkableNear, drink } from '../../world/lakes.js';
import { waveFlee, waveWay } from '../../world/wave-mind.js';
import { shipFlee, shipWay } from '../../world/mothership-mind.js?v=942';
import { hazardNear as fireNear } from '../../world/volcano.js';   // fuego, lava o erupción
import { gale } from '../../world/tornado.js';
import { noteDanger } from '../../world/danger.js';
import { shake } from '../shook.js?v=942';
import { floatText, burst } from '../../core/fx.js';
import { BEAR_JOBS, bearSleepsIn, enterBearDen, fits } from '../../world/bear-den.js';
import { CAVE_JOBS } from '../../world/bear-cave.js';
import { waterFor, spoiled, rootNear, nearRange } from '../utility.js';
import { scentTrail, nextScent, NOSE } from '../smell.js';
import { hiveNear, stirHive, grazeFlower } from '../../world/insects.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { TERRITORY, marksNear, seekZone } from '../territory.js';
import { fightBack } from '../fight.js';
import { pals } from '../stand.js';
import { SPOILS_JOBS, glaring } from '../spoils.js';
import { KEEP, claim, myKill, forgetKill, uncover } from '../larder.js';
import { DIG_NEST_JOBS } from './dig-nest.js';
import { LARDER_JOBS, sleepByKill } from './larder-jobs.js';
import { learnFear, learnHunt, learnHurt } from '../learning.js';
import { startWay, slips, rushAt, goBehind, huntOver, caughtOut, sawFall, startRun, runStep } from '../craft-moves.js';
import { FARM, cropBite, nibbleCrop } from '../../world/farm.js';
import { bugToPeck } from '../../world/insects.js';
import { herdCenter, nearestGroup, coverAt, shelterReason, rivalNear, playmateNear, shelterAt } from '../../world/animal-life.js';
import { fleeLabel, survivedE, huntedWellE, alarmClass } from '../inner.js';
import { onwardSpot } from '../moving.js';
import { rate, dislike, goingHome, homeLabel, NORTHERN, sidePull, homesick } from '../../world/habitat.js';
import { frostTile } from '../../world/frost.js';
import { yielders, yieldAt, recruit, huntersOn, flankTarget, PACK_HELP, followSpot, disperseSpot, refuses, huddleSpot } from '../herd.js';
import { count } from '../ethology.js';
import { senescence } from '../vitality.js';
import { dryFor } from '../dry-bed.js';
import { mousing } from './ethology-jobs.js';
import { closeIn, closeTo, muzzleOf, bodyFood, spotFood, bushFood, treeFood, biteReach, lunge, FEET } from '../reach.js';
import { remember1v1 } from '../rank.js';
import { palPlace, palPull } from '../kith.js';
import { wokenBy } from '../noise-wake.js';
import { mindOf, raiseAlarm, alarmFresh, alarmNow, remember, forget, dangerAt, bestMemory, aName, RUMINANT, vigilance, sawText, strength } from '../mind.js';
import { HASTY, thirstDare } from '../dare.js';
import { crossable, kindred } from '../../data/cerdoli.js';
import { alonePlace, soloWish, LONER } from '../temper.js';
import { engage, jolt } from '../../world/melee.js?v=942';
import { felt } from '../../world/felt.js';
// Lo que comen los del norte donde casi no hay pasto: el reno escarba con la mano para llegar al liquen, la liebre roe ramitas.
const SNOW_FARE = { moose: 'Escarba la nieve y come ramitas tapadas', rabbit: 'Roe ramitas y brotes entre la nieve' };

// La persona, asustada, corre hacia su gente: los tres grandes despiertos que tenga más cerca (o el campamento, si no ve a nadie).
function ownPeople(ctx, e, p) {
  const { w } = ctx, L = pals(w, e, p).map(o => ({ q: w.get(o, 'Position'), d: Math.hypot(w.get(o, 'Position').x - p.x, w.get(o, 'Position').y - p.y) })).sort((a, b) => a.d - b.d).slice(0, 3), c = ctx.village?.center;
  const to = L.length ? { x: L.reduce((s, o) => s + o.q.x, 0) / L.length, y: L.reduce((s, o) => s + o.q.y, 0) / L.length } : c ? { x: c[0], y: c[1] } : null;
  return to && Math.hypot(to.x - p.x, to.y - p.y) > 2 ? to : null;
}
// La presa lo descubrió y se le quedó mirando de frente (la liebre, parada en dos patas bien a la vista). El que caza al
// acecho (el zorro, el jaguar, la víbora) vive de la sorpresa: descubierto de lejos, casi siempre desiste y busca otra
// (así hace el zorro con la liebre que se para, y el guepardo con la gacela que lo vio). El que caza a la carrera (el lobo,
// el oso) prueba igual más seguido. Con mucha hambre se arriesga. Lo anota: esa presa, así, le sale mal.
// El medio de los suyos que tiene a la vista (a menos de 8 casillas), o null si está solo.
function herdMid(w, e, p) {
  const id = w.get(e, 'Species').id;
  let sx = 0, sy = 0, n = 0;
  for (const o of w.query('Species', 'Position', 'Health')) {
    if (o === e || !kindred(w.get(o, 'Species').id, id) || w.get(o, 'Livestock')?.penned) continue;
    const q = w.get(o, 'Position');
    if (Math.abs(q.x - p.x) > 8 || Math.abs(q.y - p.y) > 8 || Math.hypot(q.x - p.x, q.y - p.y) > 8) continue;
    sx += q.x; sy += q.y; n++;
  }
  return n >= 2 ? { x: sx / n, y: sy / n, n } : null;
}
// Cuántos de su especie tiene pegados (a menos de r) una presa.
function packed(w, t, r) {
  const id = w.get(t, 'Species').id, q = w.get(t, 'Position');
  let n = 0;
  for (const o of w.query('Species', 'Position', 'Health')) {
    if (o === t || !kindred(w.get(o, 'Species').id, id)) continue;
    const z = w.get(o, 'Position');
    if (Math.abs(z.x - q.x) <= r && Math.abs(z.y - q.y) <= r && Math.hypot(z.x - q.x, z.y - q.y) <= r) n++;
  }
  return n;
}
// El efecto de confusión: la presa que persigue está metida en el medio de un grupo apiñado (como las ovejas o los ciervos
// de verdad cuando huyen juntos). Le cuesta no perderla de vista entre las otras: a veces va por la que quedó sola, más
// atrás o a un costado; si no hay ninguna sola, pierde tiempo y al final desiste.
function bunched(ctx, e, t, job) {
  const { w, tick } = ctx;
  if (!SPECIES[w.get(t, 'Species').id]?.herd || packed(w, t, 1.8) < 2 || rng01(ctx) > 0.35) return null;
  const b = w.get(e, 'Brain'), k = w.get(t, 'Species').id, p = w.get(e, 'Position');
  let best = null, bd = 7;
  for (const o of w.query('Species', 'Position', 'Health')) {
    if (o === t || !kindred(w.get(o, 'Species').id, k) || w.get(o, 'Livestock')?.penned || w.get(o, 'Brain')?.inDen) continue;
    const q = w.get(o, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d < bd && packed(w, o, 2.5) === 0) { bd = d; best = o; }
  }
  b.confused = { at: tick, k, odd: !!best };
  if (best != null) { job.target = best; job.odd = FEM_HERD.has(k) ? 'Va por la que quedó sola' : 'Va por el que quedó solo'; return null; }
  job.giveUpAt -= 80;
  return null;
}
const FEM_HERD = new Set(['sheep', 'goat', 'cow', 'chicken']);
const COURSER = new Set(['wolf', 'bear']);
const STANDS = new Set(['rabbit']), TALL_FOR = new Set(['lion', 'fox', 'wolf', 'jaguar']);   // la liebre se para ante los cazadores de tierra
function spotted(ctx, e, t, job) {
  const { w, tick } = ctx, tb = w.get(t, 'Brain');
  if (tb?.aware?.e !== e || tb.job?.type !== 'Alert') return false;
  job.spotSeen = true;
  const b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, k = w.get(t, 'Species').id, hunger = w.get(e, 'Needs')?.hunger ?? 1;
  const keep = (hunger < 0.2 ? 0.55 : 0) + 0.25 * mindOf(w, e).bold + (COURSER.has(id) ? 0.45 : 0.05) - (tb.job.tall ? 0.15 : 0);
  if (rng01(ctx) < keep) return false;
  learnHunt(b, k, false); huntOver(ctx, e, t, job, false, 'seen');
  b.spotted = [...(b.spotted ?? []).filter(s => s.until > tick && s.e !== t), { e: t, until: tick + 900 }].slice(-3);   // a esa la deja en paz un rato
  b.gaveUp = { k, at: tick, tall: !!tb.job.tall };
  (b.cooldown ??= {}).Hunt = tick + 60;
  return true;
}
// El llamado de contacto del que se quedó solo (para que le contesten los suyos).
const CONTACT_CALL = { socavon: 'Crrrk...', encono: 'Hrrrmf...', raigon: 'Ñiiiec...', amasijo: 'Mmmuooo...', engendro: 'Mmmgh...', lobizon: 'Grrrm...', aracne: 'Tk, tk...', sobek: 'Grrrom...', atomo: 'Jssss...', bigfoot: 'Mmmh...', coloso: 'Mmmmh...', gorilla: 'Mmmh...', chicken: 'Coc, coc... ¿coc?', sheep: 'Beee...', goat: 'Meee...', cow: 'Muuu...', elephant: 'Rrrmm...', deer: 'Iii...', pig: 'Oinc...', cerdoli: 'Oinc...', boar: 'Oinc...' };
// Lo que le ve hacer al cazador que vigila (ai/senses.js: intentOf), para el cartel.
const INTENT_LABEL = { viene: 'que viene para acá ', carga: 'que viene corriendo ', acecha: 'al acecho ', pasa: 'que pasa ', ocupado: 'que no caza ', come: 'que come ', quieto: 'que mira ' };
const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position'));
  const gates = ctx.w.get(e, 'Mover').gates ?? !!SPECIES[ctx.w.get(e, 'Species').id].opensGates;
  const path = findPath(ctx.grid, x, y, tx, ty, { gates, ...opts });
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
// Basta un bit por vecino para notar que se abrió o se cerró un paso.
function exits(grid, x, y, gates) {
  let mask = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (dx || dy) mask = (mask << 1) | Number(grid.passable(x + dx, y + dy, gates));
  }
  return mask;
}
function stillTrapped({ w, grid, tick }, e, last) {
  if (tick >= last.retryAt) return false;   // puede haber cambiado algo más lejos
  if ((tick + e) % 3 !== 0) return true;
  const [x, y] = tileOf(w.get(e, 'Position'));
  if (x !== last.x || y !== last.y || exits(grid, x, y, last.gates) !== last.exits) return false;
  const t = threatNear(w, e);
  if (t?.e !== last.foe) return false;
  // Si lo perdió de vista sólo conoce la última posición que percibió.
  const q = t ? (t.x == null ? w.get(t.e, 'Position') : t) : alarmFresh(w.get(e, 'Brain'), tick);
  return q && Math.hypot(q.x - last.sx, q.y - last.sy) < 1;
}
// ¿El camino por donde escapa lo lleva hacia el que lo corre?
function intoJaws(ctx, e) {
  const a = ctx.w.get(e, 'Brain').aware, path = ctx.w.get(e, 'Mover').path; if (!a || ctx.tick - (a.seenAt ?? 0) > 20 || path.length < 2) return false;
  const p = ctx.w.get(e, 'Position'), d = Math.hypot(a.x - p.x, a.y - p.y), [x, y] = path[Math.min(3, path.length - 1)];
  return d < 6 && Math.hypot(a.x - x - 0.5, a.y - y - 0.5) < d - 1;
}
const flames = (grid, path) => (path ?? []).reduce((n, [x, y]) => n + (grid.fire?.[y * grid.w + x] ? 1 : 0), 0);
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
const rng01 = ctx => (ctx.rng ?? Math.random)();
// Los bichos que caza el ratón de campo (los que caminan por el suelo), y cómo se ve en su ficha.
// Cuánto lo llenan al ratón de campo las semillas del pasto, contra lo que llena el pasto a los demás.
const SEED_YIELD = 0.85;

const MOUSE_BUGS = new Set(['cricket', 'caterpillar', 'hopper']);
const BUG_HUNT = { cricket: 'Cazando un grillo', caterpillar: 'Va por una oruga', hopper: 'Cazando un saltamontes' };

// Aviso de peligro: quien ve o sufre un ataque grita; la aldea recuerda el lugar unos días y los niños cercanos
// corren a esconderse en casa. Un lugar nuevo queda anotado en el registro de la aldea.
const SHOUT = { lion: '¡Un león!', wolf: '¡Cuidado, un lobo!', bear: '¡Un oso!', fox: '¡Un zorro!' };
export function warn(ctx, e, predator, q, hurt) {
  const { w, grid, tick } = ctx, id = w.get(predator, 'Species')?.id, p = w.get(e, 'Position');
  const z = noteDanger(grid, q.x, q.y, id, tick, hurt);
  if (w.get(e, 'Brain')) { const b = w.get(e, 'Brain'); if (tick >= (b.shoutAt ?? 0)) { floatText(p.x, p.y - 1, hurt ? '¡Auxilio!' : SHOUT[id] ?? '¡Cuidado!', '#ff8a7a'); b.shoutAt = tick + 300; } }
  for (const o of w.query('Person', 'Brain', 'Position')) {                // los que oyen el grito
    if (o === e) continue;
    const r = w.get(o, 'Position');
    if (Math.hypot(r.x - p.x, r.y - p.y) > 12) continue;
    const ob = w.get(o, 'Brain'); ob.alertUntil = tick + 250; ob.alertAt = [q.x, q.y];
  }
  if (z && hurt && ctx.village && w.has(e, 'Person')) {                   // al registro solo los ataques; los avisos se ven en el mapa
    const name = w.get(e, 'Person').name;
    (ctx.village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: hurt ? `Atacaron a ${name}: la aldea evitará ese lugar unos días` : `${name} vio ${id === 'bear' ? 'un oso' : id === 'fox' ? 'un zorro' : 'un lobo'} y avisó a los demás` });
  }
}

const DJ = k => ({ get label() { return DEN_JOBS[k].label; }, start: (...a) => DEN_JOBS[k].start?.(...a), step: (...a) => DEN_JOBS[k].step(...a), end: (...a) => DEN_JOBS[k].end?.(...a) });   // la madriguera de los zorros
const bj = k => BEAR_JOBS[k] ?? CAVE_JOBS[k];
const BJ = k => ({ get label() { return bj(k).label; }, start: (...a) => bj(k).start?.(...a), step: (...a) => bj(k).step(...a), end: (...a) => bj(k).end?.(...a) });   // la osera de los osos

const noFruit = (ctx, e, i) => { ctx.w.get(e, 'Brain').noFruit = { i, until: ctx.tick + 900 }; };   // no llega (un cerco, un barranco): por un rato prueba con otra
const ART = s => `${/^(cocos|dátiles|frutos)/.test(s) ? 'los' : 'las'} ${s}`;
// ¿Vale la pena seguir? Los lobos de verdad dejan pronto a la presa que se les aleja, y siguen, a veces kilómetros, a la que tienen cerca o van alcanzando
// (Mech y Korb, 1978: un lobo corrió a un ciervo casi 21 km). Solo mientras le dé el aliento (ai/sleep.js); sin aliento, la paciencia vuelve a contar. Los números son nuestros.
const HEEL = 6, KEPT = 1200;                                              // a cuántas casillas la siente a mano; y lo más que estira la paciencia
function gaining(n, job, d, tick) {
  if (n.puff || (job.kept = (job.kept ?? 0) + 1) > KEPT) return false;
  if (d < (job.best ?? 99) - 0.4) { job.best = d; job.gainAt = tick; }
  return d < HEEL || tick - job.gainAt < 60;
}
// Hasta tener el hocico en el bebedero o en el comedero. 'there': puede tomar o comer; si no, lo que devuelve la tarea.
const DRINKS = 'Tomando agua en el bebedero';
function besideTrough(ctx, e, job) {
  if (!troughAt(ctx.grid, job.tr) || (job.w8 = (job.w8 ?? 0) + 1) > 500) return 'FAIL';
  const f = troughSpot(ctx.grid, job.tr);
  if (!job.near && !closeTo(ctx.w, e, f, 1.9)) return arrived(ctx, e) ? 'FAIL' : 'RUNNING';
  const r = closeIn(ctx, e, f, job, { gap: Math.max(0, 0.64 - f.r - muzzleOf(ctx.w, e)) });   // ni la gallina se mete adentro: el borde no se pisa
  return r === 'there' ? r : r === 'no' ? 'FAIL' : 'RUNNING';
}
export const JOBS = {
  ...Object.fromEntries(['DenDig', 'DenMove', 'DenCarried', 'DenNest', 'DenTend', 'DenFood', 'DenStay', 'DenRoam', 'DenEat', 'DenHide'].map(k => [k, DJ(k)])),
  ...Object.fromEntries(['BearDig', 'BearBed', 'BearNurse', 'BearCub', 'BearCave', 'BearDuel'].map(k => [k, BJ(k)])),
  ...DIG_NEST_JOBS,                                                    // los huevos de tortuga enterrados (dig-nest.js)
  ...SPOILS_JOBS,                                                       // defender la comida, esperar las sobras (ai/spoils.js)
  ...LARDER_JOBS,                                                       // lo que sobra de la presa (larder-jobs.js)
  Dig: WJ('Dig', 'Cavando su madriguera'),
  Hoard: WJ('Hoard', 'Juntando comida para guardar'),
  EatLarder: WJ('EatLarder', 'Comiendo de la despensa'),
  Nest: WJ('Nest', 'Preparando el nido'),
  VisitKits: WJ('VisitKits', 'Amamantando a sus crías'),
  StayIn: WJ('StayIn', 'Escondida en el nido'),
  HoleUp: WJ('HoleUp', 'Quedarse en la madriguera'),
  RaidBurrow: WJ('RaidBurrow', 'Asaltando una madriguera'),
  Wander: {
    label: 'Paseando',
    start(ctx, e, job) {
      const [x, y] = tileOf(ctx.w.get(e, 'Position'));
      const nd = ctx.w.get(e, 'Needs'), hungry = nd.hunger < 0.6 || (nd.thirst ?? 1) < 0.5;      // con hambre o sed explora más lejos
      const home = ctx.w.get(e, 'Home')?.storage;
      let t = null;
      if (home != null && ctx.w.has(home, 'Position')) {        // los aldeanos pasean cerca de la aldea
        const [hx, hy] = tileOf(ctx.w.get(home, 'Position'));
        t = ctx.grid.nearbyTile(ctx.rng, hx, hy, 6);
      } else t = wanderSpot(ctx, e, job, x, y, nd, hungry);
      job.ok = t && goTo(ctx, e, t[0], t[1], { maxNodes: 1200 });
      const trip = home == null && goingHome(ctx.w.get(e, 'Brain')) ? ctx.w.get(e, 'Brain').mv : null;
      if (trip) { trip.miss = job.ok ? 0 : (trip.miss ?? 0) + 1; job.wait = 2; return; }   // va para su bioma: no se queda paseando (si no pasó, prueba un tramo más corto)
      job.wait = Math.round((20 + ctx.rng() * 60) * (home != null ? 1 : 1.4 - 0.8 * mindOf(ctx.w, e).active));   // el inquieto no se queda quieto mucho
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e)) return 'RUNNING';
      return --job.wait > 0 ? 'RUNNING' : 'DONE';
    },
  },

  // Siesta: busca un refugio cerca (sombra de un árbol, maleza o bosque), se echa y duerme hasta que se le pasa el sueño.
  // Si un peligro entra en su radio de alerta se despierta, pero tarda un momento en levantarse.
  Sleep: {
    label: 'Buscando dónde dormir',
    start(ctx, e, job) {
      const { w, grid } = ctx, sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs');
      w.get(e, 'Mover').path.length = 0; job.t = 0;
      const nest = apeBed(ctx, e);                                        // el gorila, en el nido que se armó (ai/gorillas.js)
      if (nest) { const [x, y] = tileOf(w.get(e, 'Position')); job.spot = nest; job.nest = true; job.going = (nest[0] !== x || nest[1] !== y) && goTo(ctx, e, nest[0], nest[1], { maxNodes: 1500 }); return; }
      if ((n.sleep < 0.1 && !sleepsInDen(ctx, e)) || !sp.shelter) return;                          // rendido: se echa donde está
      const [x, y] = tileOf(w.get(e, 'Position'));
      const bk = sleepByKill(ctx, e);                                     // el oso y el lobo duermen al lado de su presa
      if (bk) { job.spot = bk; job.byKill = true; job.going = (bk[0] !== x || bk[1] !== y) && goTo(ctx, e, bk[0], bk[1], { maxNodes: 900 }); return; }
      if (sp.den && goToDen(ctx, e, job, x, y, bearSleepsIn(ctx, e))) return;   // osos: a su osera, si la tienen a mano y conviene
      if ((isBurrower(w.get(e, 'Species').id) || sleepsInDen(ctx, e)) && goToBurrow(ctx, e, job, x, y)) return;   // conejos y ratones: a su madriguera (si no tienen, duermen bajo una mata)
      const hs = !w.has(e, 'Livestock') ? huddleSpot(w, e, grid) : null;   // en la tierra nevada, los de manada duermen apiñados (ai/herd.js)
      if (hs) { job.spot = hs; job.huddle = true; job.going = (hs[0] !== x || hs[1] !== y) && goTo(ctx, e, hs[0], hs[1], { maxNodes: 300 }); return; }
      const good = i => sp.shelter === 'tree' ? grid.tree[i] : sp.shelter === 'bush' ? grid.bush[i] || grid.tree[i] : isWood(grid.map.bio[i]) || grid.tree[i];
      // Cada uno busca su lugar: si al pie de ese árbol ya duerme (o va a dormir) otro, prefiere el de al lado.
      const taken = new Map();
      for (const o of w.query('Brain', 'Position')) {
        if (o === e) continue;
        const b = w.get(o, 'Brain'), t = b.job?.type === 'Sleep' && b.job.spot ? b.job.spot : b.asleep ? tileOf(w.get(o, 'Position')) : null;
        if (t) taken.set(t[1] * grid.w + t[0], (taken.get(t[1] * grid.w + t[0]) ?? 0) + 1);
      }
      const dry = dryFor(w, e, grid);                                     // nunca con el cuerpo en el agua
      let best = null, bd = 1e9;
      for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
        const tx = x + dx, ty = y + dy, d = Math.hypot(dx, dy);
        if (d >= 7 || !grid.inside(tx, ty) || !good(ty * grid.w + tx)) continue;
        const sx = tx, sy = ty + 1;                                         // al pie del árbol o la mata, del lado de la sombra
        if (!grid.inside(sx, sy) || !grid.passable(sx, sy) || !dry(sx, sy)) continue;
        const score = d + 3 * (taken.get(sy * grid.w + sx) ?? 0) + dangerAt(w.get(e, 'Brain'), sx, sy) * 4 + (w.has(e, 'Livestock') ? 0 : 12 * dislike(grid, w.get(e, 'Species').id, x, y, sx, sy, w.get(e, 'Brain').likes));   // no se echa donde lo asustaron
        if (score < bd) { best = [sx, sy]; bd = score; }
      }
      if (best) job.spot = best;
      if (best && (best[0] !== x || best[1] !== y)) job.going = goTo(ctx, e, best[0], best[1], { maxNodes: 300 });
    },
    step(ctx, e, job) {
      const { w } = ctx, brain = w.get(e, 'Brain'), n = w.get(e, 'Needs'), sp = SPECIES[w.get(e, 'Species').id];
      job.t++;
      if (job.going && !arrived(ctx, e) && job.t < (job.den != null ? 1500 : 600)) return 'RUNNING';
      // La gallina en su rama y el gorila en su nido esperan ahí a que aclare, pero el que no tiene sueño está despierto.
      const perch = (sp.roosts || job.nest) && ctx.clock?.isNight && !w.has(e, 'Livestock') && n.hunger > 0.1;
      if (perch && !sleeps(brain.asleep, n.sleep, true)) {
        brain.asleep = false; brain.resting = true; w.get(e, 'Mover').path.length = 0; job.label = job.nest ? 'En su nido, sin sueño: espera que aclare' : 'En su rama, sin sueño: espera que aclare'; return 'RUNNING';
      }
      if (!brain.asleep) { w.get(e, 'Mover').path.length = 0; brain.asleep = true; brain.resting = false; job.label = job.nest ? 'Duerme en su nido de hojas' : job.byKill ? 'Duerme al lado de su presa' : job.huddle ? 'Duerme apiñado con los suyos, por el frío' : sp.deep && n.hunger > 0.75 ? 'Durmiendo profundo (bien comido)' : (sp.nocturnal ? !ctx.clock?.isNight : ctx.clock?.isNight) ? 'Durmiendo' : 'Durmiendo una siesta'; enterDen(ctx, e, job); enterBurrow(ctx, e, job); }
      if (job.wakeAt != null) return ctx.tick >= job.wakeAt ? 'DONE' : 'RUNNING';
      const under = safeInside(ctx.grid, brain, ctx.tick);                // bajo tierra no le llegan los ruidos de afuera
      if (!under && threatNear(w, e)) { job.wakeAt = ctx.tick + (sp.deep ? 30 : 18); job.label = 'Despertando sobresaltado'; return 'RUNNING'; }   // tarda en levantarse
      if (!under && alarmFresh(brain, ctx.tick, 15)) { job.wakeAt = ctx.tick + (sp.deep ? 24 : 12); job.label = 'Lo despertó una alarma'; return 'RUNNING'; }
      const noisy = !under && wokenBy(ctx, e);                            // alguien pasó haciendo ruido (ai/noise-wake.js)
      if (noisy) { job.wakeAt = ctx.tick + (sp.deep ? 24 : 12); const P = w.get(e, 'Position'); P.face = noisy.x >= P.x ? 1 : -1; job.label = `Lo despertó el ruido de ${aName(w.get(noisy.e, 'Species').id)}`; return 'RUNNING'; }
      return perch || sleeps(true, n.sleep, sp.nocturnal ? !ctx.clock?.isNight : ctx.clock?.isNight) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); if (b.asleep) b.wokeAt = ctx.tick; b.asleep = b.resting = false; b.inDen = false; b.den = null; b.burrow = null; },   // wokeAt: al abrir los ojos mira alrededor (ai/keep-clear.js)
  },

  // Beber: ir a la orilla con agua más cercana (aunque quede lejos: así se mueven las manadas cuando un lago se seca).
  Drink: {
    label: 'Yendo a tomar agua',
    start(ctx, e, job) {
      if (ctx.w.get(e, 'Livestock')?.penned) {                            // en el corral: al bebedero (world/troughs.js)
        const pen = penOf(ctx.grid, ctx.w.get(e, 'Position')), q = pen >= 0 ? penWater(ctx.grid, pen) : null; job.t = 0;
        job.ok = !!q && (q.at ? goTo(ctx, e, q.at[0], q.at[1], { maxNodes: 800 }) : goTo(ctx, e, q.t.i % ctx.grid.w, (q.t.i / ctx.grid.w) | 0, { adjacent: true, maxNodes: 800 }));
        if (job.ok && q.t) { job.tr = q.t.i; job.label = 'Yendo al bebedero'; }
        return;
      }
      const t = waterFor(ctx, e), brain = ctx.w.get(e, 'Brain');
      job.ok = t != null && goTo(ctx, e, t[0], t[1], { maxNodes: 6000 });
      if (!job.ok && brain.water) {                                       // no llega a esa orilla: la olvida y pasea a ver si encuentra otra
        if (brain.water.mem) forget(brain, 'water', t[0], t[1]);
        brain.water = { at: ctx.tick, t: null };
      }
      job.t = 0;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (job.tr != null) {
        const { w, grid } = ctx, at = besideTrough(ctx, e, job); if (at !== 'there') return at;
        const t = troughAt(grid, job.tr), n = w.get(e, 'Needs'), g = gulpOf(w.get(e, 'Species').id), got = t ? takeFrom(t, 0.012 * g) : 0; if (!got) return job.label === DRINKS ? 'DONE' : 'FAIL';
        job.label = DRINKS; n.thirst = Math.min(1, (n.thirst ?? 1) + got / g);
        return n.thirst >= 0.99 ? 'DONE' : 'RUNNING';
      }
      if (!arrived(ctx, e)) return ++job.t > TICKS_PER_DAY ? 'FAIL' : 'RUNNING';
      const { w, grid } = ctx, [x, y] = tileOf(w.get(e, 'Position')), n = w.get(e, 'Needs');
      const L = drinkableNear(grid, x, y);
      if (!L) { const b = w.get(e, 'Brain'); b.water = null; forget(b, 'water', x, y); return 'FAIL'; }   // el agua bajó: buscar la orilla nueva
      job.label = `Tomando agua en el ${L.name}`;
      if (!job.noted) { job.noted = true; remember(w.get(e, 'Brain'), 'water', x, y, ctx.tick, 1); }   // su aguada
      // Sabe que ahí hay peligro (o lo está viendo) y vino igual porque no aguantaba más: toma apurado y se va apenas le alcanza.
      if (job.hasty == null) { const b = w.get(e, 'Brain'); job.hasty = !w.has(e, 'Person') && (!!b.aware || thirstDare(w, e) > 0 && dangerAt(b, x, y, ctx.tick) > 0.4); job.brave = job.hasty && thirstDare(w, e) > 0.3; }
      if (job.hasty) job.label = `Toma apurad${w.get(e, 'Sex')?.sex === 'F' ? 'a' : 'o'} en el ${L.name}, mirando para todos lados`;
      const sip = job.hasty ? 0.02 : 0.012;
      n.thirst = Math.min(1, (n.thirst ?? 1) + sip); drink(grid, L, sip);
      if (n.thirst < (job.hasty ? HASTY : 0.99)) return 'RUNNING';
      if (job.brave) (grid.eth ??= {}).tomaConMiedo = (grid.eth.tomaConMiedo ?? 0) + 1;
      return 'DONE';
    },
  },

  // Cerdos y jabalíes comen de todo: sobre todo pasto, bayas y cultivos (eso lo hacen pastando y en las matas), y además
  // huevos (de gallina suelta o el nido de una pata), un animal muerto y, muy de vez en cuando, un bicho del suelo.
  Root: {
    label: 'Buscando comida',
    start(ctx, e, job) {
      const t = rootNear(ctx, e, true);
      job.t = t; job.repathAt = 0; job.giveUpAt = ctx.tick + 400;
      job.label = !t ? 'Buscando comida' : t.kind === 'bug' ? (t.b.k === 'worm' ? 'Hoza la tierra: olió una lombriz' : 'Atrapa un bicho del suelo') : t.kind === 'egg' ? 'Buscando huevos' : t.kind === 'nest' ? 'Va al nido de una pata' : 'Va a comer un animal muerto';
    },
    step(ctx, e, job) {
      const { w } = ctx, p = w.get(e, 'Position'), n = w.get(e, 'Needs'), t = job.t;
      if (!t) return 'FAIL';
      const alive = t.kind === 'bug' ? !t.b.gone : t.kind === 'egg' ? w.has(t.e, 'Egg') : t.kind === 'nest' ? !t.d.gone && t.d.eggs > 0 : w.get(t.e, 'Carcass')?.meat > 0.5;
      if (!alive) return 'FAIL';
      const [x, y] = t.kind === 'bug' ? [t.b.x, t.b.y] : t.kind === 'nest' ? [t.d.nx, t.d.ny] : (q => [q.x, q.y])(w.get(t.e, 'Position'));
      const food = t.kind === 'carc' ? bodyFood(w, t.e) : spotFood(x, y);
      if (job.near || closeTo(w, e, food, 1.6)) {
        const r = closeIn(ctx, e, food, job);                            // hasta tenerlo en el hocico
        if (r === 'no' && t.kind === 'carc') w.get(e, 'Brain').noCarc = { e: t.e, until: ctx.tick + 1500 };
        if (r !== 'there') return r === 'no' || ctx.tick > job.giveUpAt ? 'FAIL' : 'RUNNING';
        if (t.kind === 'bug') { if (t.b.gone) return 'FAIL'; die(t.b, SPECIES[w.get(e, 'Species').id].name.toLowerCase()); n.hunger = Math.min(1, n.hunger + (t.b.k === 'worm' ? 0.06 : 0.02)); if (t.b.k === 'worm') { burst(t.b.x, t.b.y, 'soil', ctx.rng); count(ctx.grid, 'hozaLombriz'); } }
        else if (t.kind === 'egg') {
          if (henOnEggs(ctx, e, t.e) === 'quit') return 'FAIL';           // la clueca lo echó a picotazos
          w.destroy(t.e); n.hunger = Math.min(1, n.hunger + 0.2); floatText(x, y - 0.6, '¡Se comió un huevo!', '#f2e8c8');
        }
        else if (t.kind === 'nest') {
          const k = Math.min(t.d.eggs, 2 + Math.floor(rng01(ctx) * 3)); t.d.eggs -= k; n.hunger = Math.min(1, n.hunger + 0.12 * k);
          floatText(x, y - 0.6, t.d.eggs ? `¡Se comió ${k} huevos de pato!` : '¡Se comió el nido de la pata!', '#f2e8c8');
          const sid = w.get(e, 'Species').id;
          if (Math.hypot(t.d.x - x, t.d.y - y) < 2) { t.d.s = 'idle'; t.d.t = 0; t.d.scare = ctx.tick; floatText(t.d.x, t.d.y - 0.8, '¡Cuac cuac!', '#eaf2d0'); }   // la pata se espanta
          if (t.d.mi) remember(t.d, 'danger', x, y, ctx.tick, 1, sid);   // ella no se olvida de dónde vino (el próximo nido, en otro lado)
          if (!t.d.eggs) {                                                // se quedó sin nido: si es temprano, va a poner de nuevo en otro lado (world/critters.js)
            const st = t.d.hatch > t.d.laid ? Math.min(1, (ctx.tick - t.d.laid) / (t.d.hatch - t.d.laid)) : 0;
            t.d.lost = { at: ctx.tick, x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, stage: Math.round(st * 100) / 100, by: sid };
            t.d.nx = t.d.ny = t.d.hatch = t.d.laid = undefined;
          }
        } else {                                                         // mastica un rato, bocado a bocado
          const c = w.get(t.e, 'Carcass'), k = Math.min(c.meat, 0.1); c.meat -= k; n.hunger = Math.min(1, n.hunger + k * 0.075);
          job.label = 'Comiendo un animal muerto'; job.ate = (job.ate ?? 0) + k; job.giveUpAt = Math.max(job.giveUpAt, ctx.tick + 60);
          return n.hunger >= 0.95 || c.meat <= 0.5 || job.ate >= 8 ? 'DONE' : 'RUNNING';
        }
        burst(x, y, 'dust');
        return 'DONE';
      }
      if (ctx.tick > job.giveUpAt) return 'FAIL';
      if (ctx.tick >= job.repathAt || !w.get(e, 'Mover').path.length) {
        if (!goTo(ctx, e, Math.floor(x), Math.floor(y), { maxNodes: 1500 })) { if (t.kind === 'carc') w.get(e, 'Brain').noCarc = { e: t.e, until: ctx.tick + 1500 }; return 'FAIL'; }   // no hay por dónde llegar: que no lo intente una y otra vez mientras pasa hambre
        job.repathAt = ctx.tick + 30;
      }
      return 'RUNNING';
    },
  },
  // Bayas de una mata, fruta caída al pie de un árbol o la que cuelga a su alcance: qué come cada uno está en ai/forage.js.
  EatBerries: {
    label: 'Busca fruta',
    start(ctx, e, job) {
      const { grid, w } = ctx, id = w.get(e, 'Species').id, i = fruitFor(ctx, e, true), f = i < 0 ? null : pickings(grid, id, i);
      job.bush = i; job.next = 0; job.fruit = f?.item ?? null; job.high = false;
      job.ok = !!f && goTo(ctx, e, i % grid.w, (i / grid.w) | 0, { adjacent: true, maxNodes: 2500 });
      if (f && !job.ok) noFruit(ctx, e, i);
      if (job.ok) job.label = f.item ? `Va a comer ${fruitName(f.item)}` : 'Va a comer bayas';
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (!arrived(ctx, e) && !job.near) return 'RUNNING';
      const { grid, w, tick, rng } = ctx, n = w.get(e, 'Needs'), id = w.get(e, 'Species').id, bush = !!grid.bush[job.bush], F = bush || !grid.tree[job.bush] ? bushFood(grid, job.bush) : treeFood(grid, job.bush), at = closeIn(ctx, e, F, job);   // el hocico entre las ramas
      if (at === 'no') { noFruit(ctx, e, job.bush); return 'FAIL'; }
      if (at !== 'there') return 'RUNNING';
      const f = pickings(grid, id, job.bush); if (!f) { if (!job.noted) w.get(e, 'Brain').fruitless = tick + 400; return 'DONE'; }   // caminó hasta acá y ya no quedaba nada
      const what = fruitName(f.item), big = id === 'elephant'; job.fruit = f.item; job.high = f.high && !!grid.tree[job.bush];
      job.label = job.high ? (big ? `Sacude el árbol y se come ${ART(what)}` : id === 'gorilla' ? `Baja la rama con la mano y come ${what}` : id === 'bear' ? `En dos patas, baja la rama y come ${what}` : `Estira el cuello y come ${what} de la rama`)
        : big ? `Junta ${what} con la trompa` : id === 'chicken' ? `Picotea ${what}` : f.from === 'fallen' ? `Come ${what} del suelo` : `Come ${what}`;
      if (!job.noted) { job.noted = true; remember(w.get(e, 'Brain'), 'food', job.bush % grid.w, (job.bush / grid.w) | 0, tick, 0.8, plantFood(f.item)); count(grid, `${id}${f.item === 'shroom' ? 'Hongos' : 'Fruta'}`); if (big && f.item === 'baobab') count(grid, 'elefanteBaobab'); if (id === 'bear' && job.high) count(grid, 'osoBajaRama'); }
      if (tick < job.next) return 'RUNNING';
      if (job.next && big && job.high && rng() < 0.4) { grid.fruit[job.bush] -= 1; grid.fallen[job.bush] = Math.min(6, grid.fallen[job.bush] + 1); burst(F.x, F.y - 2.2, 'leaf'); }   // con el sacudón cae alguna de más, que queda para otro
      job.next = tick + 15;
      n.hunger = Math.min(1, n.hunger + biteFruit(grid, id, job.bush));
      if (juicy(f.item)) n.thirst = Math.min(1, (n.thirst ?? 1) + 0.024);  // la fruta también moja
      return n.hunger >= 0.95 ? 'DONE' : 'RUNNING';
    },
  },

  // Asaltar un panal (osos): va al árbol, lo sacude y se come la miel mientras las abejas lo pican. Si lo pican mucho, se va.
  RaidHive: {
    label: 'Yendo a un panal',
    start(ctx, e, job) {
      const p = ctx.w.get(e, 'Position');
      job.hv = hiveNear(ctx.grid, p.x, p.y, 30, 3); job.next = 0;
      job.ok = !!job.hv && goTo(ctx, e, job.hv.x, job.hv.y, { adjacent: true, maxNodes: 2500 });
    },
    step(ctx, e, job) {
      if (!job.ok || job.hv.dead) return 'FAIL';
      if (!arrived(ctx, e) && !job.near) return 'RUNNING';
      const at = closeIn(ctx, e, treeFood(ctx.grid, job.hv.y * ctx.grid.w + job.hv.x), job);   // contra el tronco del panal
      if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      const { w, tick, rng } = ctx, n = w.get(e, 'Needs'), hp = w.get(e, 'Health'), p = w.get(e, 'Position'), h = job.hv;
      job.label = `Comiendo miel del ${h.name}`;
      if (!job.noted) { job.noted = true; remember(w.get(e, 'Brain'), 'food', h.x, h.y, tick, 0.8, 'miel'); }
      stirHive(h, e, tick, 200); h.raider = e;
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 20;
      if (h.honey < 1) return 'DONE';
      h.honey -= 1; if (rng01(ctx) < 0.25 && h.bees > 1) { h._cause = 'oso'; h.bees = h.bees - 1; h._cause = null; }   // alguna abeja muere aplastada
      n.hunger = Math.min(1, n.hunger + 0.1);
      hp.hp -= hp.max * 0.012; hp.cause = 'picaduras';                         // las abejas pican, pero el pelo grueso lo protege
      if (rng() < 0.3) floatText(p.x, p.y - 1.6, '¡Bzzz!', '#f2c94c');
      if (hp.hp < hp.max * 0.6) { floatText(p.x, p.y - 1.6, '¡Demasiadas picaduras!', '#ff8a7a'); return 'DONE'; }
      return n.hunger >= 0.95 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      if (job.hv?.raider === e) job.hv.raider = null;
      const b = ctx.w.get(e, 'Brain'); (b.cooldown ??= {}).RaidHive = ctx.tick + TICKS_PER_DAY * 0.6;   // por un rato no vuelve
    },
  },

  Flee: {
    label: 'Huyendo',
    start(ctx, e, job) {
      const { w } = ctx, t = threatNear(w, e), person = w.has(e, 'Person'), b = w.get(e, 'Brain');
      let q = t ? t.x == null ? w.get(t.e, 'Position') : { x: t.x, y: t.y } : null;   // si algo se lo tapó, huye de donde lo vio
      if (!q && !person) {                                             // no lo vio: huye de donde vino la alarma
        const al = alarmFresh(b, ctx.tick);
        if (al) { q = { x: al.x, y: al.y }; job.label = fleeLabel(al); job.told = al.saw ? null : al.k ?? '?'; }
      }
      if (!q) { job.ok = false; return; }
      const p = w.get(e, 'Position'); if (!person && (w.get(e, 'Needs').thirst ?? 1) < 0.5) spoiled(b, q, ctx.tick);   // iba a tomar y lo corrieron: que pruebe en otra orilla
      if (!person) shake(b, mindOf(w, e), t?.e ?? null, t ? w.get(t.e, 'Species').id : b.alarm?.k, q.x, q.y, ctx.tick, t ? 5 : 3.5);   // no se olvida de dónde quedó (ai/shook.js)
      b.fledAt = ctx.tick;                                             // después del susto llama a los suyos (ai/inner.js)
      if (person) { warn(ctx, e, t.e, q, false); b.scare = { k: t.e, at: ctx.tick }; }                         // el aldeano grita y la aldea recuerda el lugar
      else if (t || b.alarm?.saw) raiseAlarm(ctx, e, q.x, q.y, t ? w.get(t.e, 'Species').id : b.alarm?.k);   // avisa a los de cerca el que lo vio, olió u oyó él
      // mismo; el que solo oyó la alarma de otro huye callado (si no, se la repetirían entre ellos sin fin, sin ningún cazador)
      const far = person ? 8 : Math.round(6 + 6 * (1 - mindOf(w, e).bold));   // el miedoso corre más lejos
      const d = Math.hypot(p.x - q.x, p.y - q.y) || 1, ux = (p.x - q.x) / d, uy = (p.y - q.y) / d;
      ctx.w.get(e, 'Mover').run = true;
      if (isBurrower(ctx.w.get(e, 'Species').id)) {                    // conejos y ratones corren a una madriguera cerca (la suya, mejor) que no quede del lado del cazador
        const mine = burrowById(ctx.grid, b.warren), ok = o => o && hideable(o) && !((o.raid?.until ?? 0) > ctx.tick) && Math.hypot(o.x - p.x, o.y - p.y) < 11;
        const al = !t && alarmFresh(b, ctx.tick), air = !!al && (al.cls ?? alarmClass(al.k)) === 'air';   // de un ave del cielo no hay "lado": a la boca más a mano
        const k = air ? -1 : nearestBurrow(ctx.grid, p.x, p.y, 9, 0.5, o => unwelcome(b, o, ctx.tick)), bw = air ? refuge(ctx.grid, b, p.x, p.y, al.panic ? 3.5 : 11, ctx.tick, al.panic) : ok(mine) ? mine : ctx.grid.burrows?.[k];
        if (ok(bw) && (air || Math.hypot(bw.x - q.x, bw.y - q.y) > Math.hypot(bw.x - p.x, bw.y - p.y) * 0.8) && goTo(ctx, e, bw.x, bw.y, { maxNodes: 400 })) {
          job.ok = true; job.burrow = bw.id; job.label = (bw === mine ? 'Corriendo a su madriguera' : 'Corriendo a una madriguera') + (al?.saw ? `: ${sawText(al)}` : ''); return;
        }
      }
      if (t && w.get(e, 'Species').id === 'fox') {                      // el zorro que tiene cueva se mete ahí: por la boca no entra un lobo ni un oso
        const own = burrowById(ctx.grid, b.warren);
        if (own && hideable(own) && Math.hypot(own.x - p.x, own.y - p.y) < 14 && Math.hypot(own.x - q.x, own.y - q.y) > Math.hypot(own.x - p.x, own.y - p.y) && goTo(ctx, e, own.x, own.y, { maxNodes: 500 })) { job.ok = true; job.burrow = own.id; job.label = 'Corriendo a su madriguera'; return; }
      }
      if (startRun(ctx, e, job, person ? null : t ? w.get(t.e, 'Species').id : b.alarm?.k, q)) return;   // aprendió a esconderse entre las matas (ai/craft-moves.js)
      // Los que viven en grupo corren hacia el medio de los suyos (como las ovejas de verdad: con el perro o el lobo cerca,
      // cada una se mete entre las otras). Lejos del cazador, pero hacia donde están los demás.
      let vx = ux, vy = uy;
      const herd = person ? ownPeople(ctx, e, p) : SPECIES[w.get(e, 'Species').id]?.herd && herdMid(w, e, p);
      if (herd) {
        let hx = herd.x - p.x, hy = herd.y - p.y; const hd = Math.hypot(hx, hy) || 1; hx /= hd; hy /= hd;
        const toward = hx * ux + hy * uy;
        if (toward < 0) { hx -= toward * ux; hy -= toward * uy; }       // si los suyos quedan del lado del cazador, solo se corre hacia ellos de costado
        vx = ux + 0.9 * hx; vy = uy + 0.9 * hy; const vd = Math.hypot(vx, vy) || 1; vx /= vd; vy /= vd;
        job.label = person ? 'Corriendo hacia los suyos' : 'Huyendo al medio de la manada';
      }
      const mv = w.get(e, 'Mover'), gates = mv.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates;
      for (const ang of [0, 0.5, -0.5, 1, -1, 1.6, -1.6]) {     // probar direcciones cerca de "lejos del lobo"
        const c = Math.cos(ang), s = Math.sin(ang);
        const tx = Math.round(p.x + (vx * c - vy * s) * far), ty = Math.round(p.y + (vx * s + vy * c) * far);
        if (!ctx.grid.passable(tx, ty, gates)) continue;
        if (goTo(ctx, e, tx, ty, { maxNodes: 480 }) && mv.path.length && !intoJaws(ctx, e)) { job.ok = true; return; }
        break;
      }
      // La otra orilla puede ser transitable pero inalcanzable. Con el resto del presupuesto busca una salida local,
      // incluso de costado, entre las casillas que sí alcanza desde acá. Solo cuenta el peligro que percibió.
      const [x, y] = tileOf(p), gap = (X, Y) => Math.hypot(X + 0.5 - q.x, Y + 0.5 - q.y), here = gap(x, y);
      const path = escapePath(ctx.grid, x, y, gap, { gates, maxNodes: 120, want: here + 4 });
      if (path?.length && gap(...path.at(-1)) > here && gap(...path[0]) >= here - 0.5) {
        mv.path = path; job.ok = true; if (herd) job.label = 'Huyendo por otro lado'; return;
      }
      mv.path = []; mv.run = false; job.label = 'Buscando por dónde escapar';
      // Sin salida, reparte los reintentos entre individuos sin gastar azar de la partida.
      job.trapped = { x, y, gates, exits: exits(ctx.grid, x, y, gates), foe: t?.e, sx: q.x, sy: q.y, retryAt: ctx.tick + 24 + (e * 7) % 17 };
    },
    step(ctx, e, job) {
      if (job.trapped && stillTrapped(ctx, e, job.trapped)) return 'RUNNING';
      if (!job.ok) return 'FAIL';
      const there = arrived(ctx, e), own = job.bush || job.way ? runStep(ctx, e, job, () => threatNear(ctx.w, e), there) : null;   // sus mañas: quebrar, o quedarse quieto entre las matas
      if (own) return own;
      const b = ctx.w.get(e, 'Brain');
      if (!there) return job.burrow == null && !ctx.w.has(e, 'Person') && (ctx.tick + e) % 12 === 0 && intoJaws(ctx, e) ? 'DONE' : 'RUNNING';   // el otro le cortó el paso: para otro lado
      if (job.burrow == null && !ctx.w.has(e, 'Person')) b.lookTo = ctx.tick + 8 + Math.round(30 * mindOf(ctx.w, e).nervous);   // ya corrió bastante: se da vuelta a ver si lo siguen
      if (job.burrow == null) { if (job.told != null && !threatNear(ctx.w, e)) b.looked = { k: job.told, until: ctx.tick + 900 }; return 'DONE'; }
      if (job.hideUntil == null) {                                      // adentro: nadie lo alcanza; espera un rato y se asoma
        if (!enterBurrow(ctx, e, job)) return 'DONE';
        job.hideUntil = ctx.tick + Math.round((150 + rng01(ctx) * 150) * (job.told != null || ctx.w.get(e, 'Species').id === 'meerkat' && ctx.w.get(e, 'Needs').hunger < 0.6 ? 0.4 : 1)); ctx.w.get(e, 'Mover').run = false;   // la suricata con hambre se asoma antes; y el que solo oyó el aviso de otro, también: va a ver si era cierto
        job.label = 'Escondido en la madriguera';
      }
      const n = ctx.w.get(e, 'Needs');
      b.asleep = dozes(b, n, 0.4);                                        // escondido y con sueño: se echa a descansar abajo
      if (snack(ctx.grid, b, n, ctx.tick)) job.label = 'Escondido, come de la despensa';
      if (ctx.tick < job.hideUntil) return 'RUNNING';
      b.inDen = false; b.asleep = false;
      const t = threatNear(ctx.w, e);
      if (t && t.d < 2.5 && n.hunger > 0.08 && (n.thirst ?? 1) > 0.08) { job.hideUntil = ctx.tick + 60; b.inDen = true; return 'RUNNING'; }   // lo tiene en la puerta: ni con hambre sale
      if (!t && job.told != null) b.looked = { k: job.told, until: ctx.tick + 900 };   // salió y no había nadie: al próximo aviso igual primero mira
      if (n.hunger < 0.3 && !burrowById(ctx.grid, job.burrow)?.larder) return 'DONE';
      const empty = !Object.values(burrowById(ctx.grid, job.burrow)?.larder ?? {}).some(v => v >= 1);
      if (n.hunger < 0.3 && empty) return 'DONE';                        // con hambre y sin despensa: sale igual, con cuidado
      // sigue ahí cerca: se vuelve a meter. Lejos, o si ya esperó mucho, sale con un ojo encima: si no, un zorro echado a diez pasos los dejaba todo el día adentro sin comer
      return t && t.d < ((job.peeks = (job.peeks ?? 0) + 1) > 4 ? 2.5 : 5.5) ? (job.hideUntil = ctx.tick + 120, b.inDen = true, 'RUNNING') : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; const b = ctx.w.get(e, 'Brain'); if (b.burrow != null) { b.inDen = false; b.burrow = null; b.asleep = false; } },
  },

  // Huir del fuego: alejarse de las llamas, mejor hacia un lugar sin nada que arda.
  FleeFire: {
    label: '¡Huyendo del fuego!',
    start(ctx, e, job) {
      const { w, grid } = ctx, p = w.get(e, 'Position'), f = fireNear(grid, p.x, p.y, 8), M = w.get(e, 'Mover');
      if (f < 0 && grid.wave && waveFlee(grid, e, p)) {                  // la gran ola: para arriba y lejos del mar
        const [x, y] = tileOf(p), path = waveWay(grid, e, x, y, M.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates);
        job.label = '¡Corre tierra adentro!'; w.get(e, 'Brain').hes = null; job.ok = !!path; job.n = 0; if (path) M.path = path; M.run = true; return;
      }
      if (f < 0 && grid.nave && shipFlee(grid, e, p)) {                  // la nave nodriza: lo más lejos posible de la luz
        const [x, y] = tileOf(p), path = shipWay(grid, x, y, M.gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates);
        job.label = '¡Escapa de la luz del cielo!'; w.get(e, 'Brain').hes = null; job.ok = !!path; job.n = 0; if (path) M.path = path; M.run = true; return;
      }
      if (f < 0) { job.ok = false; return; }
      const g = gale(grid, p.x, p.y, 9);
      job.label = g ? g.k === 'cae' ? '¡Algo cae del cielo!' : g.k === 'terremoto' ? '¡Tiembla la tierra!' : g.k === 'revivir' ? '¡Huyendo de la luz!' : g.k ? `¡Huyendo ${g.k === 'meteorito' ? 'del meteorito' : 'de la explosión'}!` : g.bolt ? '¡Huyendo del rayo!' : '¡Huyendo del tornado!' : null;
      const [x, y] = tileOf(p), path = escapePath(grid, x, y, (tx, ty) => { const q = fireNear(grid, tx + 0.5, ty + 0.5, 6); return q < 0 ? 6 : Math.hypot(q % grid.w - tx, ((q / grid.w) | 0) - ty); }, { gates: w.get(e, 'Mover').gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates });
      w.get(e, 'Brain').hes = null;                                      // con el fuego encima no se duda
      job.ok = !!path; job.n = flames(grid, path);               // cuántas llamas tiene que cruzar sí o sí (si está rodeado)
      if (path) w.get(e, 'Mover').path = path;
      w.get(e, 'Mover').run = true;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (arrived(ctx, e)) return 'DONE';
      const m = ctx.w.get(e, 'Mover'), g = ctx.grid;                       // el fuego se corrió: si el camino ahora pasa por las llamas, busca otro
      if (ctx.tick % 5 === e % 5 && flames(g, m.path) > job.n) return 'DONE';
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },

  // Vacas: buscar la mejor casilla con pasto cerca, ir y comer. Las gallinas van primero a picotear bichos;
  // los ratones de campo, al trigo de los campos (y si no, a las semillas del pasto).
  Graze: {
    label: 'Pastando',
    start(ctx, e, job) {
      const { grid, rng, w } = ctx, [x, y] = tileOf(w.get(e, 'Position')), sp = SPECIES[w.get(e, 'Species').id];
      let best = null, bs = 0.2;
      const here = y * grid.w + x;
      job.bug = null; job.crop = false; job.pounce = 0;
      // En el corral come del pasto que tiene ahí; si se terminó, si tiene mucha hambre o porque le gusta, va al comedero (world/troughs.js).
      if (w.get(e, 'Livestock')?.penned) {
        const t = penTrough(grid, grid.pen?.[here] ?? -1, 'food');
        if (t?.v > 0.1 && (grid.grass[here] < 0.3 && ctx.tick >= (w.get(e, 'Brain').noTrough ?? 0) || rng() < 0.3)) { job.ok = goTo(ctx, e, t.i % grid.w, (t.i / grid.w) | 0, { adjacent: true, maxNodes: 800 }); if (job.ok) { job.tr = t.i; job.label = 'Yendo al comedero'; return; } }
      }
      // La gallina corre detrás del bicho que ve cerca; si se le escapó hace poco no vuelve a correr: escarba y picotea semillas donde está.
      if (w.get(e, 'Species').id === 'chicken' && !w.get(e, 'Livestock')?.penned && ctx.tick >= (w.get(e, 'Brain').noBug ?? 0)) {
        const b = bugToPeck(grid, x + 0.5, y + 0.5, (w.get(e, 'Needs')?.hunger ?? 1) < 0.5 ? 3 : 6);
        if (b) { job.bug = b; job.label = 'Picoteando bichos'; job.ok = goTo(ctx, e, Math.floor(b.x), Math.floor(b.y), { maxNodes: 300 }); if (job.ok) return; job.bug = null; }
      }
      if (sp.seeds && !w.has(e, 'Livestock')) {                         // el ratón de campo también caza bichos, más el curioso y el valiente
        const mi = mindOf(w, e);
        if (rng() < 0.28 * (0.6 + 0.4 * mi.bold + 0.3 * mi.curious)) {
          const b = bugToPeck(grid, x + 0.5, y + 0.5, 4, MOUSE_BUGS);
          if (b) { job.bug = b; job.label = BUG_HUNT[b.k] ?? 'Cazando un bicho'; job.ok = goTo(ctx, e, Math.floor(b.x), Math.floor(b.y), { maxNodes: 200 }); if (job.ok) return; job.bug = null; }
        }
      }
      const pest = sp.seeds || ((sp.crops || w.get(e, 'Species').id === 'chicken') && !w.has(e, 'Livestock') && rng() < 0.6);   // ratones, conejos y gallinas sueltas
      if (pest) {                                                       // un campo sembrado o maduro cerca
        for (let k = 0; k < 40 && !job.crop; k++) {
          const tx = x + Math.round((rng() - 0.5) * 16), ty = y + Math.round((rng() - 0.5) * 16);
          if (!grid.inside(tx, ty)) continue;
          const f = grid.farm[ty * grid.w + tx];
          if ((f === FARM.SOWN || f === FARM.RIPE) && grid.passable(tx, ty)) { best = [tx, ty]; job.crop = true; }
        }
        if (job.crop) { job.label = sp.seeds ? 'Comiendo trigo del campo' : w.get(e, 'Species').id === 'chicken' ? 'Picoteando el trigo del campo' : 'Comiendo los brotes del huerto'; job.ok = goTo(ctx, e, best[0], best[1], { maxNodes: 500 }); if (job.ok) return; best = null; job.crop = false; }
      }
      job.label = sp.seeds ? 'Comiendo semillas del pasto' : 'Pastando';
      // Con hambre busca más lejos de lo de siempre y se arriesga más (como el conejo de verdad, que en invierno recorre
      // el doble de terreno, y el ratón, que con hambre sale aunque huela a un cazador).
      const b = w.get(e, 'Brain'), hu = w.has(e, 'Livestock') ? 1 : (w.get(e, 'Needs')?.hunger ?? 1);
      const reach = hu < 0.35 ? 20 : hu < 0.55 ? 14 : 9;
      const fear = (1.3 - mindOf(w, e).bold) * (hu < 0.35 ? 0.5 : 1);  // el miedoso evita más los lugares donde se asustó
      // El ratón y el conejo de verdad comen cerca de las matas, y más cuanto más peligro sienten (vieron u oyeron un ave
      // estos días, olieron un cazador, se asustaron por acá): si baja un búho, se meten entre las ramas.
      const sid = w.get(e, 'Species').id, small = (sid === 'mouse' || sid === 'rabbit') && !w.has(e, 'Livestock');
      const risk = small ? Math.min(1, wary(w, e, ctx.tick) + (alarmFresh(b, ctx.tick, 600) ? 0.4 : 0)) : 0;
      const cover = (tx, ty) => (small ? shelterAt(grid, tx, ty) * (0.08 + 0.3 * risk) : 0);
      let br = 0;
      const free = !w.has(e, 'Livestock'), snowed = free && frostTile(grid, here) && (NORTHERN.has(sid) || sid === 'moose');   // el que vive en la nieve busca ahí mismo: escarba líquenes, roe ramitas
      const pal = palPlace(w, e, ctx.tick);                              // si puede, come al lado de su amigo (ai/kith.js)
      const yl = yielders(w, e);                                        // los de más rango que comen al lado: les deja el lugar (ai/herd.js)
      if (yl.length && yieldAt(yl, x, y) > 0.1) job.label = 'Le deja el mejor pasto a quien manda';
      if (grid.grass[here] > 0.3 && yieldAt(yl, x, y) < 0.1 && dangerAt(b, x, y) * fear < 0.4 && !(risk > 0.3 && shelterAt(grid, x, y) < 0.5)) best = [x, y];
      else for (let k = 0; k < (reach > 9 ? 80 : 50); k++) {
        const r = 1 + rng() * reach, a = rng() * 6.283, tx = Math.round(x + Math.cos(a) * r), ty = Math.round(y + Math.sin(a) * r);
        if (!grid.passable(tx, ty)) continue;
        const s = grid.grass[ty * grid.w + tx] - r * 0.27 / reach - dangerAt(b, tx, ty) * 0.25 * fear + cover(tx, ty) - yieldAt(yl, tx, ty) + palPull(pal, tx, ty) - (free ? dislike(grid, sid, x, y, tx, ty, b.likes) : 0) + (snowed && frostTile(grid, ty * grid.w + tx) ? 0.4 : 0);   // ni por un buen pasto se mete en la nieve (world/habitat.js)
        if (s > bs) { bs = s; best = [tx, ty]; br = r; }
      }
      job.cover = !!best && risk > 0.3 && shelterAt(grid, best[0], best[1]) >= 0.5;
      if (job.cover) job.label = sid === 'mouse' ? 'Come semillas entre las matas, atento' : 'Come pasto pegado a las matas, atento';
      if (br > 10) job.label = sp.seeds ? 'Con hambre: busca semillas más lejos que de costumbre' : 'Con hambre: busca pasto más lejos que de costumbre';
      job.far = false;
      if (!best) {                                                      // nada cerca: al pastizal que recuerda
        const m = bestMemory(b, 'food', x, y, 35);
        if (m && (m.k === 'pasto' || m.k === 'campo') && Math.hypot(m.x - x, m.y - y) > 3) { best = [m.x, m.y]; job.far = true; job.label = 'Va al pastizal que recuerda'; }
      }
      job.ok = best && goTo(ctx, e, best[0], best[1], { maxNodes: job.far ? 2500 : 800 });
      let herd = 0;                                                     // cuántos de los suyos pastan al lado (muchos ojos: cada uno vigila menos)
      for (const o of w.query('Brain', 'Position', 'Species')) {
        if (o === e || !kindred(w.get(o, 'Species').id, w.get(e, 'Species').id)) continue;
        const q = w.get(o, 'Position');
        if (Math.abs(q.x - x) <= 6 && Math.abs(q.y - y) <= 6 && ++herd >= 6) break;
      }
      job.herd = herd; job.scan = false; job.scanAt = null;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (job.tr != null) {
        const { w } = ctx, at = besideTrough(ctx, e, job); if (at !== 'there') { if (at === 'FAIL') w.get(e, 'Brain').noTrough = ctx.tick + 120; return at; }
        const t = troughAt(ctx.grid, job.tr), n = w.get(e, 'Needs'), k = munchOf(w.get(e, 'Species').id), wheat = t?.v > 0 ? (t.w ?? 0) / t.v : 0, got = t ? takeFrom(t, 0.006 * k) : 0; if (!got) return 'DONE';
        job.label = wheat > 0.5 ? 'Comiendo trigo del comedero' : 'Comiendo del comedero'; n.hunger = Math.min(1, n.hunger + got * 0.48 / k);   // en el comedero no lo pisa ni lo ensucia: le rinde más que en el suelo
        n.thirst = Math.min(1, (n.thirst ?? 1) + got * 0.48 / k * 0.3 * (1 - wheat));
        return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
      }
      if (!arrived(ctx, e)) return 'RUNNING';
      const { grid, w } = ctx, [x, y] = tileOf(w.get(e, 'Position')), i = y * grid.w + x, n = w.get(e, 'Needs'), sp = SPECIES[w.get(e, 'Species').id];
      if (job.bug) {                                                    // llegó a donde estaba el bicho: el picotazo (o el manotazo del ratón) lo resuelven los insectos
        if (!sp.seeds) {                                                // la gallina: agarrado o perdido, ahí mismo rasca el suelo y sigue con las semillas
          job.bug = null; w.get(e, 'Brain').noBug = ctx.tick + 150 + Math.floor(ctx.rng() * 200);
          return grid.grass[i] > 0.1 ? 'RUNNING' : 'DONE';
        }
        if (job.bug.gone) return 'DONE';                                // el ratón se queda un momento al acecho, por si el bicho se mueve
        const q = w.get(e, 'Position');
        if (++job.pounce > 20 || Math.hypot(job.bug.x - q.x, job.bug.y - q.y) > 1.2) return 'DONE';
        job.label = 'Al acecho de un bicho'; return 'RUNNING';
      }
      const b = w.get(e, 'Brain');
      // Vigila: cada tanto levanta la cabeza y mira alrededor (con la cabeza arriba no come, pero ve lejos). El nervioso,
      // el que está solo y el que recuerda un susto en ese lugar levantan la cabeza más seguido.
      // Con un cazador a la vista que no viene por él (pasa de largo, come, descansa), sigue comiendo pero lo vigila de reojo:
      // levanta la cabeza bastante más seguido, mirando para ese lado.
      const eye = b.aware && ctx.tick < b.aware.until && w.has(b.aware.e, 'Position') ? b.aware : null;
      if (job.scanAt == null) job.scanAt = ctx.tick + 8 + Math.floor(ctx.rng() * 30);
      if (ctx.tick >= job.scanAt) {
        job.scan = !job.scan;
        job.scanAt = ctx.tick + Math.round(job.scan ? 6 + ctx.rng() * 12
          : (25 + ctx.rng() * 55) * (1.35 - 0.7 * vigilance(w, e)) * (1 + Math.min(job.herd ?? 0, 6) * 0.12) / (1 + dangerAt(b, x, y) * 2) * (eye ? 0.4 : 1));
      }
      if (job.scan) {
        if (eye) {
          const q = w.get(eye.e, 'Position'), me = w.get(e, 'Position');
          if (Math.abs(q.x - me.x) > 0.3) me.face = q.x > me.x ? 1 : -1;
          w.get(e, 'Mover').hd = Math.atan2(q.y - me.y, q.x - me.x);
          job.label = `Levanta la cabeza y vigila a ${aName(eye.k)}`;
        } else job.label = 'Levanta la cabeza y vigila';
        return 'RUNNING';
      }
      if (job.far && !job.crop && grid.grass[i] < 0.15) { forget(b, 'food', x, y); return 'DONE'; }   // ya no hay pasto donde recordaba
      if (job.crop && (grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE)) {   // el ratón roe las espigas
        if (!job.noted) { job.noted = true; remember(b, 'food', x, y, ctx.tick, 0.6, 'campo'); }
        job.label = sp.seeds ? 'Comiendo trigo del campo' : w.get(e, 'Species').id === 'chicken' ? 'Picoteando el trigo del campo' : 'Comiendo los brotes del huerto';
        const bit = cropBite(w.get(e, 'Species').id); nibbleCrop(grid, i, bit); ateCrop(w, grid, e, bit); n.hunger = Math.min(1, n.hunger + 0.004);
        if (sp.greenWater) n.thirst = Math.min(1, (n.thirst ?? 1) + 0.002 * sp.greenWater);   // el brote tierno también moja
        return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
      }
      if (!job.noted && grid.grass[i] > 0.5) { job.noted = true; remember(b, 'food', x, y, ctx.tick, 0.4, 'pasto'); }   // buen pasto: se acuerda
      const dig = frostTile(grid, i) && !w.has(e, 'Livestock') ? SNOW_FARE[w.get(e, 'Species').id] : null;
      const k = w.get(e, 'Livestock')?.penned ? munchOf(w.get(e, 'Species').id) : sp.bite ?? 1, bite = Math.min(grid.grass[i], 0.006 * k);   // los chicos comen poco pasto y se llenan igual
      const seedy = sp.seeds ? SEED_YIELD : 1;          // al ratón lo que le da de comer son las semillas
      grid.grass[i] -= bite; n.hunger = Math.min(1, n.hunger + bite * 0.4 / k * seedy * (dig ? 2.4 : 1));   // arranca, pisa y desperdicia más de lo que traga: el lugar queda al ras
      if (!sp.greenWater && w.get(e, 'Livestock')?.penned) n.thirst = Math.min(1, (n.thirst ?? 1) + bite * 0.4 / k * 0.3);   // el pasto tierno es casi todo agua: con el corral verde, el ganado toma bastante menos
      if (sp.greenWater) n.thirst = Math.min(1, (n.thirst ?? 1) + bite * 0.4 / k * sp.greenWater);   // ratones y conejos: el agua la sacan del pasto verde y del rocío
      if (ctx.rng() < 0.5) {                                             // mientras mastica da un paso y corta un poco al lado: la mancha comida no es un cuadrado
        const j = i + (ctx.rng() < 0.5 ? (ctx.rng() < 0.5 ? 1 : -1) : (ctx.rng() < 0.5 ? grid.w : -grid.w));
        if (j >= 0 && j < grid.grass.length) grid.grass[j] = Math.max(0, grid.grass[j] - bite * 0.6);
      }
      job.label = sp.seeds ? 'Comiendo semillas del pasto' : w.get(e, 'Species').id === 'chicken' ? 'Picoteando semillas y brotes entre el pasto' : dig ?? 'Pastando';
      grazeFlower(grid, i, ctx.rng);                                          // a veces se comen una flor con el pasto
      if (n.hunger >= 0.97) return 'DONE';
      return grid.grass[i] < 0.03 ? 'DONE' : 'RUNNING';     // se acabó aquí: volver a pensar
    },
  },

  // Lobos: comer un cadáver cercano o perseguir y atacar una presa.
  Hunt: {
    label: 'Cazando',
    start(ctx, e, job) {
      const sp = SPECIES[ctx.w.get(e, 'Species').id];
      const smell = nearRange(sp, ctx.w.get(e, 'Needs'));
      job.ran = 0; job.tired = false;
      const own = myKill(ctx.w, ctx.w.get(e, 'Brain'), ctx.tick), p0 = ctx.w.get(e, 'Position');   // se acuerda de dónde dejó su presa: vuelve a comer ahí
      const c = own && Math.hypot(own.x - p0.x, own.y - p0.y) < 45 ? { e: own.e } : carcassNear(ctx.w, e, smell);
      job.target = c ? c.e : preyNear(ctx.w, e, smell, ctx.tick)?.e;
      if (c && own && c.e === own.e) { job.back = true; job.label = own.car.hid ? 'Vuelve a su presa escondida' : 'Vuelve a comer de su presa'; }
      job.repathAt = 0; job.giveUpAt = ctx.tick + Math.round((sp.rush ? 550 : 250) + 200 * mindOf(ctx.w, e).bold); job.nextBite = 0; job.egg = null;   // el valiente insiste más
      const egg = !c && sp.eatsEggs ? eggNear(ctx.w, e, smell) : null;  // un nido con huevos: presa fácil
      if (egg && (job.target == null || rng01(ctx) < 0.5)) { job.egg = egg.e; job.target = null; job.label = 'Buscando huevos'; }
      // Caza en manada (ai/herd.js): lo llamó uno de los suyos, o sale él y arrastra a los que andan cerca.
      const b = ctx.w.get(e, 'Brain'), ph = b.packHunt;
      if (ph && ctx.tick < ph.until && ctx.w.has(ph.t, 'Health') && !c) { job.target = ph.t; job.pack = true; job.label = 'Sale a cazar con su manada'; }
      else if (!c && job.target != null && recruit(ctx, e, job.target) > 0) { job.pack = true; job.label = 'Sale a cazar con su manada'; }
      b.packHunt = null;
      startWay(ctx, e, job);                                            // cómo la va a cazar, según lo que aprendió (ai/craft-moves.js)
    },
    step(ctx, e, job) {
      if (job.held != null) return squeeze(ctx, e, job);                  // la boa ya la tiene (ai/snakes.js)
      if (job.egg != null) return eatEgg(ctx, e, job);
      const { w } = ctx, t = job.target;
      if (t == null || !w.has(t, 'Position') || w.get(t, 'Livestock')?.penned || w.get(t, 'Brain')?.inDen || (w.get(t, 'Brain')?.inside && !w.has(t, 'Carcass'))) { if (w.get(t, 'Brain')?.inDen && job.min < 9) huntOver(ctx, e, t, job, false, 'ran'); return 'FAIL'; }   // se metió en la madriguera, o entró a su casa
      if (job.back && !w.has(t, 'Carcass')) { forgetKill(w.get(e, 'Brain')); return 'FAIL'; }
      const p = w.get(e, 'Position'), q = w.get(t, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y);
      const [ax, ay] = tileOf(p), [bx, by] = tileOf(q), touching = Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1 && openWay(ctx.grid, p.x, p.y + FEET, q.x, q.y + FEET);   // con un paredón en el medio no lo alcanza
      const mover = w.get(e, 'Mover'), carcass = w.get(t, 'Carcass'); if (d < job.min) job.min = d;
      job.label = job.back && !touching ? job.label : carcass ? 'Comiendo' : 'Cazando';
      const sp0 = SPECIES[w.get(e, 'Species').id];
      if (w.get(e, 'Species').id === 'fox' || w.get(e, 'Species').id === 'cat') { const r = mousing(ctx, e, t, d, job); if (r) return r; }   // al ratón lo caza de oído, saltando
      if (!touching && !carcass && sp0.strike && d <= sp0.strike && openWay(ctx.grid, p.x, p.y + FEET, q.x, q.y + FEET) && ctx.tick >= job.nextBite) {   // la serpiente ataca de golpe desde donde está
        const l = Math.max(0.3, d - 0.5);
        p.x += (q.x - p.x) / d * l; p.y += (q.y - p.y) / d * l; p.face = q.x >= p.x ? 1 : -1;   // se estira hasta la presa
        mover.path.length = 0;
        const h = w.get(t, 'Health');
        h.hp -= sp0.attack * w.get(e, 'Genes').size * forceOf(w, e) * (w.get(t, 'Brain')?.asleep ? 1.5 : 1); h.cause = sp0.name.toLowerCase();
        bitten(ctx, t, e, p);
        const r = struggle(ctx, e, t, q, h);                              // la presa se defiende (o cae)
        if (r) return r;
        if (sp0.squeeze) { job.held = t; job.label = '¡La agarró!'; return 'RUNNING'; }
        job.nextBite = ctx.tick + 25; job.label = '¡Atacando!';
        if (rng01(ctx) < 0.4) floatText(p.x, p.y - 0.8, '¡Sss!', '#c8e07a');
        return 'RUNNING';
      }
      job.eat = false;
      if (!carcass && isHard(w, e, t)) { const r = weighHard(ctx, e, t, job, d); if (r) return r; }   // ¿puede con ese? ¿están los suyos? (ai/big-game.js)
      const lion = isLion(w, e), hold = holder(w, e);                     // cómo agarra a su presa: el león, el lobo y el oso
      if (lion && carcass && throttle(ctx, e, t, job)) return 'RUNNING';   // primero la garganta (ai/lion-moves.js)
      if (hold && job.grab && (carcass || !touching)) letGo(ctx, e, job);
      if (hold && !carcass && touching && !(job.pack && job.role === 'wait') && grab(ctx, e, t, job)) return 'RUNNING';   // en el aire, saltándole encima
      if (carcass && (touching || job.near)) {                 // muerta y al lado: se arrima hasta tenerla en la boca (ai/reach.js)
        const r = closeIn(ctx, e, bodyFood(w, t), job);
        if (r === 'no') { forgetKill(w.get(e, 'Brain')); return 'FAIL'; }
        if (r === 'going') { job.label = job.back ? 'Vuelve a comer de su presa' : 'Va a comer'; return 'RUNNING'; }
        job.eat = true;
      }
      if (!carcass && touching && !(job.pack && job.role === 'wait') && d > biteReach(w, e, t) && ctx.tick <= job.giveUpAt && lunge(ctx, e, t)) return 'RUNNING';   // ya casi: se le tira encima
      if (touching || job.eat) {                              // casilla vecina (también en diagonal)
        mover.path.length = 0; mover.run = false;
        if (carcass) {                                          // comer
          const b0 = w.get(e, 'Brain'), spId = w.get(e, 'Species').id;
          if (!job.noted) {
            job.noted = true; remember(b0, 'food', q.x, q.y, ctx.tick, 1, w.get(t, 'Species')?.id);
            if (!job.back) huntedWellE(w, e, ctx.tick);                   // buen lugar de caza (y más coraje)
            if (KEEP[spId]) claim(w, t, b0, e, spId, ctx.tick);          // es suya: se acuerda de dónde quedó (ai/larder.js)
            if (carcass.hid) { uncover(carcass); job.label = 'Destapa su presa y come'; }
          }
          if (glaring(job, ctx.tick)) { job.label = 'Le gruñe al que se le arrima'; return 'RUNNING'; }   // (ai/spoils.js)
          const n = w.get(e, 'Needs'), bite = Math.min(carcass.meat, 0.08);
          carcass.meat -= bite; n.hunger = Math.min(1, n.hunger + bite / (sp0.meal ?? 12));   // la serpiente y el zorro se llenan con presas chicas
          job.ate = (job.ate ?? 0) + bite;
          if (job.back) job.label = (carcass.hid ?? 0) > 0 ? 'Destapa su presa y come' : 'Come de nuevo de su presa';
          if (KEEP[spId] === 'whole' && w.get(t, 'Species')?.id !== 'human' && (carcass.m0 ?? 0) <= 12) {   // la serpiente no muerde: se la traga entera
            job.label = 'Se traga la presa entera';
            if (carcass.meat > 0) return 'RUNNING';
            b0.digest = ctx.tick + Math.round(TICKS_PER_DAY * Math.min(2.5, 0.4 + job.ate * 0.2)); forgetKill(b0);   // y después la digiere sin moverse
            return 'DONE';
          }
          job.label = job.label === 'Comiendo' && (carcass.m0 ?? 0) > 3 * (sp0.meal ?? 12) && n.hunger > 0.8 ? 'Se atraca: come todo lo que le entra' : job.label;
          return n.hunger >= 0.97 || carcass.meat <= 0 ? 'DONE' : 'RUNNING';
        }
        if (job.pack && job.role === 'wait') { job.label = 'Se queda atrás, esperando que caiga'; return 'RUNNING'; }   // el que sobra no se arriesga a la patada
        if (ctx.tick >= job.nextBite) {                         // atacar
          const sp = SPECIES[w.get(e, 'Species').id], h = w.get(t, 'Health');
          const young = lifeStage(w, e) === 'young' ? 0.4 : 1;
          h.hp -= guardHit(w, t, p, sp.attack * w.get(e, 'Genes').size * forceOf(w, e) * young * (w.get(t, 'Brain')?.asleep ? 1.5 : 1) / (1 + armedOf(w, t)), ctx.tick, ctx.rng);   // dormida, la presa es más vulnerable; armada, se cubre
          h.cause = sp.name.toLowerCase();   // 'lobo', 'zorro', 'oso', 'serpiente'
          if (w.has(t, 'Person')) {
            attacked(w, ctx.grid, e); if (h.hp > 0) hooks.struck?.(w, ctx.tick, t, e, 0.15);
            if (ctx.tick >= (job.warned ?? 0)) { warn(ctx, t, e, q, true); job.warned = ctx.tick + 200; }
            const a = armedOf(w, t), me = w.get(e, 'Health');                // la persona se defiende: armada, casi siempre gana
            if (!w.get(t, 'Brain')?.asleep && me) {
              me.hp -= me.max * strikeBack(a) * 0.5; felt(e, t, q, ctx.tick);
              if (me.hp <= 0) { me.cause = a >= 1 ? 'soldados' : 'cazado'; floatText(q.x, q.y - 1, `¡Mataron al ${sp.name.toLowerCase()}!`, '#ffd890'); return 'DONE'; }
              if (a >= 1 && me.hp < me.max * 0.6) { floatText(p.x, p.y - 0.8, '¡Huye herido!', '#ffd890'); remember(w.get(e, 'Brain'), 'danger', Math.floor(q.x), Math.floor(q.y), ctx.tick, 1, 'human'); return 'FAIL'; }
            }
          }
          else {
            bitten(ctx, t, e, p);
            const r = struggle(ctx, e, t, q, h);                          // se da vuelta y pelea (o cae)
            if (r) return r;
          }
          job.nextBite = ctx.tick + 10; if (!hold) job.hitAt = ctx.tick;   // cuándo llegó el mordisco: lo usa el dibujo (render/gestures.js)
          if (hold) { if (lion && h.hp <= 0) job.felled = ctx.tick; if (!job.grab || job.grab.small) { job.hitAt = ctx.tick; job.did = hold.small; } shaken(ctx, e, t, job, h); }
        }
        return 'RUNNING';
      }
      if (!carcass && job.S && !job.S.on && (job.more = (job.more ?? 0) + 1) < 350) job.giveUpAt++;   // mientras la busca no se le pasa la paciencia
      if (!carcass && !sp0.stealth && job.S?.on && gaining(w.get(e, 'Needs'), job, d, ctx.tick)) job.giveUpAt++;   // la tiene cerca o la va alcanzando: no la larga
      if (!carcass && ctx.tick > job.giveUpAt) { learnHunt(w.get(e, 'Brain'), w.get(t, 'Species')?.id, false); huntOver(ctx, e, t, job, false, 'ran'); return 'FAIL'; }   // se escapó (y aprende)
      if (!carcass && sp0.sprint && mover.run && ++job.ran > sp0.sprint) {   // el león corre rápido, pero muy poco: se cansa y la deja
        job.tired = true; job.label = 'Se cansó de correr'; mover.path.length = 0; mover.run = false; count(ctx.grid, 'leonSeCansa');
        learnHunt(w.get(e, 'Brain'), w.get(t, 'Species')?.id, false); huntOver(ctx, e, t, job, false, 'ran'); (w.get(e, 'Brain').cooldown ??= {}).Hunt = ctx.tick + 250; return 'FAIL';
      }
      if (!carcass && !job.spotSeen && d > 2.2 && spotted(ctx, e, t, job)) return 'FAIL';   // lo vieron venir: desiste
      if (!carcass && d < 8 && ctx.tick >= (job.bunchAt ?? 0)) {        // la manada se apiñó: le cuesta elegir una
        job.bunchAt = ctx.tick + 20;
        const r = bunched(ctx, e, t, job);
        if (r) return r;
      }
      if (!carcass) { const r = lostSight(ctx, e, t, job, d, q, sp0); if (r) return r; }   // algo se la tapó: la busca (ai/seek.js)
      // En manada cada uno tiene su lugar: el primero corre detrás de la presa, los que siguen se abren por los costados
      // para cortarle el paso y los que sobran (más de cuatro) se quedan atrás, esperando (ai/herd.js).
      let role = null;
      if (job.pack && !carcass && ctx.tick >= (job.roleAt ?? 0)) {
        job.roleAt = ctx.tick + 20;
        const { before } = huntersOn(w, e, t);
        job.role = before === 0 ? 'chase' : before < PACK_HELP ? (before % 2 ? 'left' : 'right') : 'wait';
      }
      role = job.pack && !carcass ? job.role : null;
      if (role === 'wait' && d < 3.5) { mover.path.length = 0; mover.run = false; job.label = 'Se queda atrás, esperando que caiga'; return 'RUNNING'; }
      if ((role === 'left' || role === 'right') && d > 2.2) {
        if (ctx.tick >= job.repathAt || !mover.path.length) {
          const [fx, fy] = flankTarget(w, e, t, role === 'left' ? 1 : -1);
          if (!ctx.grid.passable(fx, fy) || !goTo(ctx, e, fx, fy, { maxNodes: 1200 })) { const [tx, ty] = tileOf(q); if (!goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 1500 })) return 'FAIL'; }
          job.repathAt = ctx.tick + 12;
        }
        mover.run = d < (sp0.rush ?? 9);
        job.label = 'Se abre por el costado para cortarle el paso';
        return 'RUNNING';
      }
      const go = rushAt(job, sp0.stealth ? 2.5 : sp0.rush ? sp0.rush - 1 + 2 * mindOf(w, e).bold : 7 + 4 * mindOf(w, e).bold);   // a cuánto se lanza: lo de su especie, su carácter y lo que aprendió
      if (!carcass && goBehind(ctx, e, t, d, go, job)) return 'RUNNING';
      if (!carcass && slips(ctx, e, t, d, job)) return 'RUNNING';
      if (ctx.tick >= job.repathAt || !mover.path.length) {
        const [tx, ty] = tileOf(q);
        if (!goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 1500 })) return 'FAIL';
        job.repathAt = ctx.tick + 15;
      }
      mover.run = !carcass && d < go;   // acecha despacio y se lanza (el valiente, de más lejos); la serpiente, casi encima
      job.label = carcass ? (job.back ? (carcass.hid ? 'Vuelve a su presa escondida' : 'Vuelve a comer de su presa') : 'Va a comer') : sp0.stealth || (sp0.rush || job.way === 'near') && !mover.run ? 'Acechando' : role === 'chase' ? 'Corre detrás de la presa; los suyos la rodean' : job.odd ?? 'Cazando';
      return 'RUNNING';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; if (job.grab) letGo(ctx, e, job); },
  },

  // El macho busca a una hembra lista, se le acerca y pasan un rato juntos; puede quedar preñada.
  Mate: {
    label: 'Cortejando',
    start(ctx, e, job) {
      const m = mateNear(ctx.w, e, ctx.tick);
      job.target = m?.e;
      job.together = 0; job.repathAt = 0; job.giveUpAt = ctx.tick + 600;
      job.cross = m != null && crossable(ctx.w.get(e, 'Species').id, ctx.w.get(m.e, 'Species').id);
      if (m?.scent) {                                                   // no la ve: le llegó su olor. Lo sigue (de lo viejo a lo fresco) hasta tenerla a la vista
        const sp = SPECIES[ctx.w.get(e, 'Species').id];
        job.trail = { x: m.scent.x, y: m.scent.y, dep: m.scent.dep ?? m.scent.at };
        job.giveUpAt += Math.round(m.d * 1.5 / (sp.walk ?? 0.05)); job.label = 'Sigue el olor de una hembra en celo';
      }
    },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, f = job.target;
      if (f == null || !canBreed(w, f, tick) || !canBreed(w, e, tick) || tick > job.giveUpAt) return 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(f, 'Position');
      if (job.trail) {
        if (Math.hypot(q.x - p.x, q.y - p.y) < SPECIES[w.get(e, 'Species').id].sight) { job.trail = null; job.label = 'Cortejando'; }   // ya la ve
        else {
          const h = job.cross ? w.get(e, 'Brain').heatX : w.get(e, 'Brain').heat;
          if (h && h.id === f && (h.dep ?? h.at) > job.trail.dep) job.trail = { x: h.x, y: h.y, dep: h.dep ?? h.at };   // un olor más fresco: va por ahí
          if (tick >= job.repathAt) {
            job.repathAt = tick + 20;
            if (Math.hypot(job.trail.x - p.x, job.trail.y - p.y) < 1.5) { if (tick - (h?.at ?? 0) > 300) return 'FAIL'; }   // llegó a donde olía y ya no le llega nada: perdió el rastro
            else if (!goTo(ctx, e, Math.round(job.trail.x), Math.round(job.trail.y), { maxNodes: 1500 })) return 'FAIL';
          }
          return 'RUNNING';
        }
      }
      const [ax, ay] = tileOf(p), [bx, by] = tileOf(q);
      if (w.has(e, 'Person')) {
        const fb = w.get(f, 'Brain');
        if (fb.asleep || fb.inside && fb.inside !== w.get(e, 'Brain').inside) return 'FAIL';   // se durmió o se metió en otro lado: será otro día
        if (Math.hypot(q.x - p.x, q.y - p.y) < 8 && tick % 10 === 0 && !(fb.hold && !fb.hold.love && tick < fb.hold.until)) {   // lo ve venir: si también tiene ganas y nada más urgente, lo espera (lo decide su cabeza, como todo)
          if (!fb.hold) fb.nextThink = Math.min(fb.nextThink ?? tick, tick);
          fb.hold = { until: tick + 30, score: (ctx.clock?.isNight ? 0.7 : 0.35) + longing(w, f, tick), label: 'Con su pareja', face: e, love: true };
        }
      }
      if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) {
        if (w.has(e, 'Person') && w.get(f, 'Brain').job?.type !== 'Hold') return (job.shy = (job.shy ?? 0) + 1) > 60 ? 'FAIL' : 'RUNNING';   // ella está en otra cosa: no la interrumpe
        if (job.together === 0 && !w.has(e, 'Person') && !w.has(e, 'Livestock')) {   // ella elige (ai/herd.js): ¿lo acepta?
          const no = refuses(w, f, e, tick);
          if (no) {
            const b = w.get(e, 'Brain'), td = (b.turnedDown ??= {}); for (const k in td) if (td[k] < tick) delete td[k]; td[f] = tick + 900; b.rejected = { at: tick, why: no };
            floatText(q.x, q.y - 1.2, no === 'pariente' ? 'Es de su familia' : 'Lo rechaza', '#e8c8d8');
            return 'FAIL';
          }
        }
        w.get(e, 'Mover').path.length = 0;
        w.get(f, 'Mover').path.length = 0;                     // ella se queda quieta
        w.get(f, 'Brain').label = 'Cortejo';
        job.label = 'Apareándose';
        if (++job.together < 40) return 'RUNNING';
        const chance = (w.get(e, 'Genes').fertility + w.get(f, 'Genes').fertility) / 2;
        if (rng() < good(luckOf(w, f) || luckOf(w, e), chance)) conceive(w, f, e, tick);
        const msp = SPECIES[w.get(e, 'Species').id];                      // el ratón y el conejo pueden de nuevo a las horas
        rest(w, e, tick, msp.mateRest ?? 1); rest(w, f, tick, msp.mateRest ?? 0.5);
        return 'DONE';
      }
      if (tick >= job.repathAt) {
        if (!goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 1500 })) return 'FAIL';
        job.repathAt = tick + 20;
      }
      return 'RUNNING';
    },
  },

  // Refugio: con lluvia o nieve, o al mediodía de un día de calor, los que no tienen hambre se quedan bajo un árbol, una mata o en el bosque.
  Shelter: {
    label: 'Buscando refugio',
    start(ctx, e, job) {
      const { w, grid } = ctx, sp = SPECIES[w.get(e, 'Species').id], [x, y] = tileOf(w.get(e, 'Position'));
      job.t = 0; job.max = 350 + Math.floor(ctx.rng() * 400);              // un rato bajo techo; después sale a pasear y vuelve
      if (coverAt(grid, sp, x, y)) { job.here = true; return; }
      let best = null, bd = 9;
      for (let dy = -8; dy <= 8; dy++) for (let dx = -8; dx <= 8; dx++) {
        const tx = x + dx, ty = y + dy; if (!grid.passable(tx, ty) || !coverAt(grid, sp, tx, ty)) continue;
        const d = Math.hypot(dx, dy) + (w.has(e, 'Livestock') ? 0 : 12 * dislike(grid, w.get(e, 'Species').id, x, y, tx, ty, w.get(e, 'Brain').likes));   // el reparo, en un lugar donde su cuerpo esté bien
        if (d >= bd) continue;
        best = [tx, ty]; bd = d;
      }
      job.ok = !!best && goTo(ctx, e, best[0], best[1], { maxNodes: 500 });
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, why = shelterReason(grid, ctx.clock.hour, w.get(e, 'Position')), b = w.get(e, 'Brain');
      if (!job.here && !job.ok) { (b.cooldown ??= {}).Shelter = tick + 500; return 'DONE'; }   // no hay dónde: aguanta afuera un rato
      if (!why) return 'DONE';
      if (++job.t > job.max) { (b.cooldown ??= {}).Shelter = tick + 150 + Math.floor(ctx.rng() * 250); return 'DONE'; }
      if (!job.here && !arrived(ctx, e)) return 'RUNNING';
      const sp = SPECIES[w.get(e, 'Species').id], under = sp.shelter === 'forest' ? 'en el bosque' : sp.shelter === 'bush' ? 'bajo una mata' : 'bajo un árbol';
      job.label = why === 'nieve' ? `Resguardándose de la nieve ${under}` : why === 'lluvia' ? `Refugiándose de la lluvia ${under}` : 'Descansando a la sombra: hace calor';
      return 'RUNNING';
    },
  },

  // Volver a la querencia (el último paso de un plan: "...y vuelvo antes de que oscurezca").
  GoHome: {
    label: 'Volviendo a su querencia antes de que oscurezca',
    start(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain'); job.t = 0;
      job.ok = !!b.home && goTo(ctx, e, b.home[0], b.home[1], { maxNodes: 2500 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      return arrived(ctx, e) || ++job.t > 1200 ? 'DONE' : 'RUNNING';
    },
  },

  // Volver con los suyos: un animal de manada que quedó solo busca al grupo más cercano; los lobos acuden al aullido.
  Regroup: {
    label: 'Buscando a su manada',
    start(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), call = b.call && tick < b.call.until ? b.call : null;
      const t = call ? [call.x, call.y] : nearestGroup(w, e);
      job.t = 0;
      if (!t && !call) {                                                // llama a los suyos y no le contesta nadie: se queda por acá
        b.unheard = tick;
        const c = CONTACT_CALL[w.get(e, 'Species').id], p = w.get(e, 'Position');
        if (c && tick >= (b.callAt ?? 0)) { floatText(p.x, p.y - 1.1, c, '#e8e0c8'); b.callAt = tick + 260; }
      } else b.unheard = null;
      if (call) job.label = call.by === 'lion' ? (call.why === 'comida' ? 'Va a comer: los suyos cazaron algo' : 'Va hacia el rugido de los suyos') : call.by && call.by !== 'wolf' ? (call.why === 'comida' ? 'Va adonde la llama el gallo: encontró comida' : call.why === 'susto' ? 'Acude al llamado de los suyos después del susto' : 'Acude al llamado de los suyos') : 'Acude al aullido de la manada';
      job.ok = !!t && goTo(ctx, e, t[0], t[1], { adjacent: true, maxNodes: 3000 });
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (!job.ok) { (b.cooldown ??= {}).Regroup = tick + 900; return 'DONE'; }   // no hay nadie de su especie cerca
      if ((n.social ?? 1) > 0.7 && !(b.call && tick < b.call.until)) return 'DONE';
      return arrived(ctx, e) || ++job.t > 1500 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.call = null; },
  },

  // Quieto un momento porque otro lo necesita: la madre que amamanta, el rival que acepta la pelea.
  Hold: {
    label: 'Quieto',
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), h = b.hold;
      if (!h || tick >= h.until) return 'DONE';
      w.get(e, 'Mover').path.length = 0;
      job.label = h.label;
      if (h.face != null && w.has(h.face, 'Position')) { const p = w.get(e, 'Position'), q = w.get(h.face, 'Position'); if (q.x !== p.x) p.face = q.x > p.x ? 1 : -1; }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').hold = null; },
  },

  // Las crías de los mamíferos maman: van junto a la madre, que se queda quieta mientras tanto.
  Nurse: {
    label: 'Buscando a su madre para mamar',
    start(ctx, e, job) { job.repathAt = 0; job.t = 0; },
    step(ctx, e, job) {
      const { w, tick } = ctx, mom = w.get(e, 'Family')?.mother, n = w.get(e, 'Needs');
      if (mom == null || !w.has(mom, 'Health') || ++job.t > 600) return 'FAIL';
      const [bx, by] = tileOf(w.get(mom, 'Position')), q = w.get(mom, 'Position'), belly = spotFood(q.x, q.y + FEET, 0.02);
      if (job.near || closeTo(w, e, belly, 1.6)) {
        const mb = w.get(mom, 'Brain'), mn = w.get(mom, 'Needs');
        mb.hold = { until: tick + 15, label: 'Amamantando a su cría', score: 1, face: e };
        const at = closeIn(ctx, e, belly, job);                          // el hocico en la panza de la madre
        if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
        job.label = 'Mamando';
        n.hunger = Math.min(1, n.hunger + 0.012); giveMilk(mn, 0.003, 0.05);   // la leche sale de la grasa de la madre, y si no tiene, de su panza
        if (n.thirst != null) { n.thirst = Math.min(1, n.thirst + 0.012); if (mn.thirst != null) mn.thirst = Math.max(0.05, mn.thirst - 0.003); }   // y es casi toda agua: a la cría le saca la sed
        return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
      }
      const mb = w.get(mom, 'Brain'), me = w.get(e, 'Position');
      if (n.hunger < 0.4 && mb && !mb.asleep && Math.hypot(q.x - me.x, q.y - me.y) < 13) mb.hold = { until: tick + 20, label: 'Espera a su cría, que la llama con hambre', score: 0.95, face: e };   // la oye chillar y la espera: si ella sigue caminando, no la alcanza nunca
      if (tick >= job.repathAt) {
        if (!goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 800 })) return 'FAIL';
        job.repathAt = tick + 20;
      }
      return 'RUNNING';
    },
  },

  // La gallina clueca: pone sus huevos en un nido escondido entre las matas (lejos de donde vio peligro) y se queda echada
  // encima dándoles calor; se levanta solo un rato a comer y tomar agua. Si los deja mucho, se enfrían y no nacen.
  Brood: {
    label: 'Empollando sus huevos',
    start(ctx, e, job) { job.repathAt = 0; },
    step(ctx, e, job) {
      const { w, tick, grid, rng } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (!b.nest) {                                                      // elige dónde: el rincón más tapado que encuentra (debajo de una mata o al
        const p = w.get(e, 'Position'), px = Math.floor(p.x), py = Math.floor(p.y);   // pie de un árbol, donde las ramas la cubren desde arriba), cerca, donde no vio peligro
        const sp = SPECIES[w.get(e, 'Species').id], wat = bestMemory(b, 'water', px, py, 40, tick);   // y no muy lejos del agua que conoce (va a salir a tomar)
        let best = null, bs = -1e9;
        const dry = dryFor(w, e, grid);
        for (let k = 0; k < 60; k++) {
          const x = px + Math.floor((rng() - 0.5) * 13), y = py + Math.floor((rng() - 0.5) * 13);
          if (!grid.inside(x, y) || !dry(x, y) || !grid.passable(x, y, false) || grid.built[y * grid.w + x] || grid.tree[y * grid.w + x] || grid.bush[y * grid.w + x]) continue;
          const sc = (coverAt(grid, sp, x, y) ? 2.5 : 0) + shelterAt(grid, x, y) * 2 - Math.hypot(x - px, y - py) / 6 - dangerAt(b, x, y, tick) * 1.5 + rng() * 0.3
            - (wat ? Math.max(0, Math.hypot(x - wat.x, y - wat.y) - 6) / 10 : 0);
          if (sc > bs) { bs = sc; best = [x, y]; }
        }
        if (!best) return 'FAIL';
        b.nest = { x: best[0], y: best[1] };
      }
      if (b.recess || n.hunger < 0.04 || (n.thirst ?? 1) < 0.04) { b.resting = false; return 'DONE'; }   // sale un rato a comer (o se muere de hambre)
      const p = w.get(e, 'Position');
      if (Math.floor(p.x) === b.nest.x && Math.floor(p.y) === b.nest.y) {
        w.get(e, 'Mover').path.length = 0;
        p.x += (b.nest.x + 0.5 - p.x) * 0.3; p.y += (b.nest.y + 0.33 - p.y) * 0.3;   // se acomoda encima de los huevos (se dibuja con los pies un poco más abajo)
        if (b.clutch) {                                                   // pone los huevos en el nido
          const c = b.clutch; b.clutch = null;
          c.genes.forEach((g, i) => { const egg = layEgg(w, e, tick, true, g, c.father, i, true); w.get(egg, 'Egg').brood = true; });
          b.recessAt = tick;
        }
        if (!eggsOf(w, e).length) { b.nest = null; b.asleep = false; return 'DONE'; }   // nacieron (o se los comieron, o se enfriaron)
        b.asleep = sleeps(b.asleep, n.sleep, ctx.clock?.isNight, 0.5);   // de noche duerme sobre los huevos, y de día dormita a ratos
        b.resting = !b.asleep;                                            // quieta encima: gasta poco
        job.label = b.asleep ? 'Durmiendo sobre sus huevos' : 'Empollando sus huevos: les da calor';
        return 'RUNNING';
      }
      b.asleep = false; b.resting = false;
      job.label = b.clutch ? 'Va a poner sus huevos en un lugar escondido' : 'Vuelve a su nido a empollar';
      if (tick >= job.repathAt) {
        if (!goTo(ctx, e, b.nest.x, b.nest.y, { maxNodes: 900 })) { b.nest = null; return 'FAIL'; }
        job.repathAt = tick + 40;
      }
      return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; b.resting = false; },
  },

  // Las crías juegan entre ellas: se persiguen y retozan un rato.
  Play: {
    label: 'Jugando',
    start(ctx, e, job) {
      const { w, tick, rng } = ctx, b = w.get(e, 'Brain');
      const mate = b.playWith != null && tick < (b.playUntil ?? 0) && w.has(b.playWith, 'Health') ? b.playWith : playmateNear(w, e);
      job.mate = mate; job.until = tick + 120 + Math.floor(rng() * 100); job.next = 0;
      if (mate != null) { const mb = w.get(mate, 'Brain'); if (mb.job?.type !== 'Play') { mb.playWith = e; mb.playUntil = tick + 60; } }
    },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, m = job.mate;
      if (m == null || !w.has(m, 'Position') || tick > job.until) return 'DONE';
      if (!arrived(ctx, e) && tick < job.next) return 'RUNNING';
      const [mx, my] = tileOf(w.get(m, 'Position')), mover = w.get(e, 'Mover');
      const tx = mx + Math.round((rng() - 0.5) * 5), ty = my + Math.round((rng() - 0.5) * 5);
      if (ctx.grid.passable(tx, ty)) goTo(ctx, e, tx, ty, { maxNodes: 200 });
      mover.run = rng() < 0.6;
      job.label = mover.run ? 'Jugando a perseguirse' : 'Retozando con otra cría';
      job.next = tick + 25 + Math.floor(rng() * 25);
      return 'RUNNING';
    },
    end(ctx, e) {
      const { w, tick, rng } = ctx, b = w.get(e, 'Brain');
      w.get(e, 'Mover').run = false; b.playWith = null; b.playAt = tick + 500 + Math.floor(rng() * 500);
    },
  },

  // Celo: dos machos se miden, chocan astas o cuernos unas cuantas veces y el más débil se retira vencido.
  Rut: {
    label: 'Desafiando a otro macho',
    start(ctx, e, job) {
      const { w, tick, rng } = ctx, b = w.get(e, 'Brain');
      if (b.rutFoe && tick < b.rutFoe.until && w.has(b.rutFoe.foe, 'Health')) { job.foe = b.rutFoe.foe; job.passive = true; return; }   // lo desafiaron
      job.foe = rivalNear(w, e, tick); job.clashes = 0; job.rounds = 4 + Math.floor(rng() * 4); job.next = 0; job.repathAt = 0; job.t = 0;
      if (job.foe != null) w.get(job.foe, 'Brain').rutFoe = { foe: e, until: tick + 400 };
    },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, f = job.foe;
      if (f == null || !w.has(f, 'Health')) return 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(f, 'Position'), sp = SPECIES[w.get(e, 'Species').id];
      const [ax, ay] = tileOf(p), [bx, by] = tileOf(q), close = squared(w, e, f, job);
      if (q.x !== p.x) p.face = q.x > p.x ? 1 : -1;
      if (job.passive) {                                                   // el desafiado: le hace frente y espera
        const fj = w.get(f, 'Brain').job;
        if (fj?.type !== 'Rut' || fj.foe !== e) return 'DONE';
        w.get(e, 'Mover').path.length = 0;
        job.label = `Le hace frente a otro ${sp.names.M.toLowerCase()}`;
        return 'RUNNING';
      }
      if (++job.t > 700 || Math.hypot(q.x - p.x, q.y - p.y) > 16) return 'FAIL';
      if (!close) {
        job.label = `Desafiando a otro ${sp.names.M.toLowerCase()}`;
        if (tick >= job.repathAt) { if (!goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 600 })) return 'FAIL'; job.repathAt = tick + 15; }
        return 'RUNNING';
      }
      w.get(e, 'Mover').path.length = 0;
      const fj = w.get(f, 'Brain').job;
      if (fj?.type === 'Rut' && fj.foe === e && fj.passive) {             // el otro le hace frente: se miden, y pelean como los de su especie (ai/fight-moves.js)
        const hit = spar(ctx, e, f, job, fj);
        job.label = job.stage === 'show' ? 'Se miden con otro macho' : sp.rut === 'astas' ? 'Chocando astas' : job.stage === 'back' ? 'Recula para tomar envión' : 'Peleando a cabezazos';
        if (!hit) return 'RUNNING';
        burst((p.x + q.x) / 2, p.y, 'dust', rng);
      } else {
        job.label = sp.rut === 'astas' ? 'Chocando astas' : 'Peleando a cabezazos'; job.on = 0; job.hold = null;
        if (tick < job.next) return 'RUNNING';
        job.next = tick + 24; job.hitAt = tick; job.did = 'ram';
      }
      const he = w.get(e, 'Health'), hf = w.get(f, 'Health');
      he.hp -= he.max * 0.02; hf.hp -= hf.max * 0.02; he.cause = hf.cause = 'una pelea de celo';
      if (rng() < 0.5) floatText((p.x + q.x) / 2, Math.min(p.y, q.y) - 1.2, sp.rut === 'astas' ? '¡Clac!' : '¡Pum!', '#f4e6c8');
      if (++job.clashes < job.rounds) return 'RUNNING';
      const power = o => w.get(o, 'Genes').size * forceOf(w, o) * (w.get(o, 'Health').hp / w.get(o, 'Health').max) * (1 - 0.4 * senescence(w, o)) * (0.75 + rng() * 0.5);   // el viejo gastado pierde
      const [win, lose] = power(e) >= power(f) ? [e, f] : [f, e];
      const wb = w.get(win, 'Brain'), lb = w.get(lose, 'Brain'), wp = w.get(win, 'Position'), lp = w.get(lose, 'Position');
      wb.rutUntil = tick + TICKS_PER_DAY * 0.5; wb.rutWonAt = tick; wb.rutWins = (wb.rutWins ?? 0) + 1;
      lb.rutUntil = tick + TICKS_PER_DAY * 1.5; lb.beatenUntil = tick + TICKS_PER_DAY;
      lb.retreat = { x: wp.x, y: wp.y, until: tick + 200 };
      wb.rutFoe = lb.rutFoe = null;
      remember1v1(wb, win, lb, lose, tick);                            // los dos se acuerdan de quién ganó (ai/rank.js)
      floatText(wp.x, wp.y - 1.5, '¡Ganó!', '#f2c94c');
      floatText(lp.x, lp.y - 1.5, 'Se retira', '#c8c8c8');
      return 'DONE';
    },
    end(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false;
      if (job.passive) b.rutFoe = null;
      else if (job.foe != null && ctx.w.has(job.foe, 'Brain') && ctx.w.get(job.foe, 'Brain').rutFoe?.foe === e) ctx.w.get(job.foe, 'Brain').rutFoe = null;
      b.rutUntil = Math.max(b.rutUntil ?? 0, ctx.tick + 300);
    },
  },

  // Retirarse: el que perdió una pelea o el depredador espantado por una madre se aleja corriendo.
  Retreat: {
    label: 'Retirándose',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), r = b.retreat;
      if (!r) { job.ok = false; return; }
      const d = Math.hypot(p.x - r.x, p.y - r.y) || 1, ux = (p.x - r.x) / d, uy = (p.y - r.y) / d;
      let target = null;
      for (const ang of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) {
        const c = Math.cos(ang), s = Math.sin(ang), tx = Math.round(p.x + (ux * c - uy * s) * 10), ty = Math.round(p.y + (ux * s + uy * c) * 10);
        if (grid.passable(tx, ty)) { target = [tx, ty]; break; }
      }
      job.ok = !!target && goTo(ctx, e, target[0], target[1], { maxNodes: 700 });
      w.get(e, 'Mover').run = true;
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : arrived(ctx, e) ? 'DONE' : 'RUNNING'; },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); ctx.w.get(e, 'Mover').run = false; b.retreat = null; },
  },

  // Madre que defiende a su cría: embiste al depredador que la persigue hasta espantarlo (o matarlo).
  Protect: {
    label: '¡Defiende a su cría!',
    start(ctx, e, job) {
      const { w } = ctx, p = w.get(e, 'Position');
      job.foe = w.get(e, 'Brain').protect?.foe; job.cub = w.get(e, 'Brain').protect?.cub; job.next = 0; job.repathAt = 0; job.t = 0; if (job.foe != null && fighter(w, e)) job.move = pickMove(ctx, e, job.foe);
      floatText(p.x, p.y - 1.5, '¡Defiende a su cría!', '#ffb070');
    },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, f = job.foe, b = w.get(e, 'Brain');
      if (f == null || !w.has(f, 'Health') || ++job.t > 400 || (job.cub != null && !w.has(job.cub, 'Health'))) return 'DONE';   // ya no hay a quién defender
      const p = w.get(e, 'Position'), q = w.get(f, 'Position'), mover = w.get(e, 'Mover');
      if (Math.hypot(q.x - p.x, q.y - p.y) > 18) return 'DONE';
      const near = engage(ctx, e, f, job, { maxNodes: 800, gap: fighter(w, e) ? spareFor(w, f) : 0 }); if (near === 'no') return 'FAIL';   // hasta tocarlo (world/melee.js)
      if (near === 'there' && !job.next && job.move) job.next = tick + 4;   // toma impulso: el primer golpe se ve venir
      if (near !== 'there' || tick < job.next) return 'RUNNING';
      job.next = tick + 12; job.hitAt = tick; job.did = job.move; if (fighter(w, e)) job.move = pickMove(ctx, e, f);
      const sp = SPECIES[w.get(e, 'Species').id], h = w.get(f, 'Health');
      h.hp -= sp.guards * w.get(e, 'Genes').size * forceOf(w, e); h.cause = `una ${sp.names.F.toLowerCase()} que defendía a su cría`; burst(q.x, q.y - 0.3, 'dust'); jolt(ctx, f, e); if (h.hp > 0) hooks.struck?.(w, tick, f, e, sp.guards * w.get(e, 'Genes').size * forceOf(w, e) / h.max);
      if (rng() < 0.4 && h.hp > 0) {                                     // lo espanta
        const fb = w.get(f, 'Brain'), mid = w.get(e, 'Species').id;
        fb.retreat = { x: p.x, y: p.y, until: tick + 200 }; (fb.cooldown ??= {}).Hunt = tick + 600;
        learnHurt(fb, mid, Math.min(0.7, 0.15 + sp.guards * w.get(e, 'Genes').size * forceOf(w, e) / h.max * 2), tick);   // aprende: con esas madres no se juega
        fb.fight = { k: mid, at: tick, role: 'att', quit: true, did: 'me atacó para defender a su cría' };
        floatText(q.x, q.y - 1.4, '¡Huye!', '#c8c8c8');
        b.protect = null;
        return 'DONE';
      }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; ctx.w.get(e, 'Brain').protect = null; },
  },

  // Vaca domada: sigue al aldeano que la lleva al corral (puede cruzar la puerta mientras la guían).
  Led: {
    label: 'Siguiendo al aldeano',
    start(ctx, e, job) { ctx.w.get(e, 'Mover').gates = true; job.repathAt = 0; },
    step(ctx, e, job) {
      const { w } = ctx, ls = w.get(e, 'Livestock');
      if (!ls?.led || ls.leader == null || !w.has(ls.leader, 'Health')) { if (ls) ls.led = false; return 'DONE'; }
      const [ax, ay] = tileOf(w.get(e, 'Position')), [bx, by] = tileOf(w.get(ls.leader, 'Position'));
      if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) { w.get(e, 'Mover').path.length = 0; return 'RUNNING'; }
      if (ctx.tick >= job.repathAt) { goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 1500 }); job.repathAt = ctx.tick + 12; }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').gates = undefined; },
  },

  // Alerta: algo lo asustó (un peligro que todavía está lejos o el aviso de otro): se queda quieto mirando hacia ahí,
  // con la cabeza en alto, listo para salir corriendo.
  Alert: {
    label: 'Alerta',
    start(ctx, e, job) { ctx.w.get(e, 'Mover').path.length = 0; job.t = 0; },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), m = w.get(e, 'Mover');
      const t = threatNear(w, e), al = alarmNow(w, e, b, tick);           // si fue un ave que pasó, el susto dura poco (ai/mind.js)
      let fx, fy;
      if (t) {
        const q = w.get(t.e, 'Position'), k = w.get(t.e, 'Species').id; fx = q.x; fy = q.y;
        job.tall = STANDS.has(w.get(e, 'Species').id) && TALL_FOR.has(k) && t.seen && t.d > 2.5 && t.intent !== 'carga';   // la liebre: parada en dos patas, de frente
        job.label = job.tall ? `En dos patas, de frente a ${aName(k)}: le muestra que lo vio` : `Vigilando a ${aName(k)} ${INTENT_LABEL[t.intent] ?? ''}(a ${Math.round(t.d)} casillas)`;
      }
      else if (al) {
        fx = al.x; fy = al.y; job.label = al.smell ? `Alerta: huele ${al.k === 'fuego' ? 'humo' : aName(al.k)} en el viento` : al.saw ? `${al.saw === 'hoot' ? 'Se agacha y escucha' : 'Se queda inmóvil'}: ${sawText(al)}` : `Alerta: oyó el aviso de ${aName(al.by)}`;
        // Oyó la alarma de otro y no ve nada: mira bien un rato (el nervioso, más) y vuelve a lo suyo, atento. Así hacen las
        // presas de verdad: después de un aviso se paran a mirar, y si no ven al cazador siguen comiendo.
        if (!al.saw && !al.panic && (job.look = (job.look ?? 0) + 1) > 16 + 30 * mindOf(w, e).nervous) { al.checked = tick; return 'DONE'; }
      }
      else if (b.shook && tick < (b.lookTo ?? 0)) { fx = b.shook.x; fy = b.shook.y; job.label = `Se da vuelta a ver si ${b.shook.k ? `lo sigue ${aName(b.shook.k)}` : 'lo siguen'}`; }
      else if (b.plan?.steps[b.plan.i] === 'Alert' && job.t < 45) { job.t++; m.path.length = 0; job.label = 'Mira bien alrededor después del susto'; if (job.t % 15 === 0) p.face = -(p.face ?? 1); return 'RUNNING'; }   // su plan: quedarse atento un momento
      else return 'DONE';
      m.path.length = 0;
      if (Math.abs(fx - p.x) > 0.3) p.face = fx > p.x ? 1 : -1;
      m.hd = Math.atan2(fy - p.y, fx - p.x);
      return ++job.t > 150 ? 'DONE' : 'RUNNING';
    },
  },

  // Echado un rato sin dormir (los rumiantes rumian): gasta poco y descansa algo.
  Loaf: {
    label: 'Descansando',
    start(ctx, e, job) {
      const { w, tick, rng } = ctx, id = w.get(e, 'Species').id;
      w.get(e, 'Mover').path.length = 0;
      job.until = tick + 200 + Math.floor(rng() * 300); job.worn = w.get(e, 'Needs').energy < SPENT;
      job.label = job.worn ? `${w.get(e, 'Sex')?.sex === 'F' ? 'Echada' : 'Echado'}, recuperando fuerzas` : RUMINANT.has(id) ? 'Rumiando' : isSnake(id) ? (ctx.clock?.isNight ? 'Enroscada, quieta' : 'Enroscada al sol') : 'Descansando';
      w.get(e, 'Brain').resting = true;
    },
    step(ctx, e, job) { return (job.worn ? ctx.w.get(e, 'Needs').energy >= FRESH : ctx.tick >= job.until) ? 'DONE' : 'RUNNING'; },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.resting = false; b.loafAt = ctx.tick + 500 + Math.floor(ctx.rng() * 700); },
  },

  // Curiosidad: se acerca a mirar a otro bicho o a un aldeano y se queda mirándolo (el miedoso, de más lejos).
  Investigate: {
    label: 'Curioseando',
    start(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), t = b.curio;
      b.curio = null; job.target = t; job.t = 0; job.look = 0;
      if (t == null || !w.has(t, 'Position')) { job.ok = false; return; }
      const p = w.get(e, 'Position'), q = w.get(t, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y) || 1;
      const keep = 2.2 + (1 - mindOf(w, e).bold) * 1.8;
      const tx = Math.floor(q.x + (p.x - q.x) / d * keep), ty = Math.floor(q.y + (p.y - q.y) / d * keep);
      job.ok = grid.passable(tx, ty) && goTo(ctx, e, tx, ty, { maxNodes: 500 });
      job.label = `Se acerca a curiosear`;
    },
    step(ctx, e, job) {
      const { w } = ctx, t = job.target;
      if (!job.ok || t == null || !w.has(t, 'Position') || ++job.t > 400) return 'DONE';
      if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(t, 'Position');
      if (Math.hypot(q.x - p.x, q.y - p.y) > 7) return 'DONE';                  // se fue
      if (Math.abs(q.x - p.x) > 0.3) p.face = q.x > p.x ? 1 : -1;
      w.get(e, 'Mover').hd = Math.atan2(q.y - p.y, q.x - p.x);
      job.label = `Mira con curiosidad a ${w.get(t, 'Person')?.name ?? aName(w.get(t, 'Species').id)}`;
      return ++job.look > 50 + (t % 50) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain');
      b.curioAt = tick + Math.round((700 + ctx.rng() * 900) * (1.5 - mindOf(w, e).curious));
      if (job.look > 10 && w.has(job.target, 'Species')) (b.known ??= {})[w.get(job.target, 'Species').id] = tick;   // ya lo conoce
    },
  },

  // Le llegó el olor de una presa (o de carroña) que no ve: va hasta donde huele y, ahí, busca con la nariz al suelo la
  // gotita de olor más fresca del mismo animal, y así de a una (de lo viejo a lo nuevo), zigzagueando, hasta tenerla a la
  // vista (entonces caza). Si pierde el rastro, da unas vueltas olfateando y, si no lo encuentra, lo deja.
  Track: {
    label: 'Siguiendo un rastro',
    start(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), tr = scentTrail(b, tick);
      if (!tr) { job.ok = false; return; }
      job.tr = { ...tr }; job.lost = 0; job.side = e % 2 ? 1 : -1; job.until = tick + 550; job.hops = 0;
      job.label = tr.carr ? 'Siguiendo el olor a carroña' : tr.k === 'huevos' ? 'Siguiendo el olor de un nido' : `Siguiendo el rastro de ${aName(tr.k)}`;
      job.ok = trackTo(ctx, e, job, tr.x, tr.y);
    },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx;
      if (!job.ok || tick > job.until) return 'FAIL';
      const sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs');
      if ((tick + e) % 8 === 0) {                                   // ¿ya la ve? entonces se pone a cazar
        const r = nearRange(sp, n);
        if (carcassNear(w, e, r) || preyNear(w, e, r, tick) || (sp.eatsEggs && eggNear(w, e, r))) { w.get(e, 'Brain').nextThink = tick; return 'DONE'; }
      }
      if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), nx = nextScent(grid, p.x, p.y, job.tr, NOSE[w.get(e, 'Species').id] ?? 6, tick, grid.wind ?? { x: 0, y: 0, s: 0 });
      if (nx && (nx.at > job.tr.at || Math.hypot(nx.x - p.x, nx.y - p.y) > 1.5)) {   // la gotita siguiente, más fresca
        job.tr.x = nx.x; job.tr.y = nx.y; job.tr.at = Math.max(job.tr.at, nx.at); job.lost = 0; job.hops++;
        const b = w.get(e, 'Brain'); if (b.scent) { b.scent.x = nx.x; b.scent.y = nx.y; b.scent.at = job.tr.at; b.scent.seen = tick; }
        job.ok = trackTo(ctx, e, job, nx.x, nx.y);
        return 'RUNNING';
      }
      if (++job.lost > 3) return 'FAIL';                            // se le perdió: da unas vueltas olfateando
      job.side = -job.side;
      const a = Math.atan2(job.tr.y - p.y, job.tr.x - p.x) + job.side * (0.9 + ctx.rng() * 0.8), r = 2 + job.lost;
      job.ok = trackTo(ctx, e, job, p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
      job.label = 'Perdió el rastro: olfatea alrededor';
      return 'RUNNING';
    },
  },

  // Las crías siguen a su madre.
  Follow: {
    label: 'Siguiendo a su madre',
    step(ctx, e, job) {
      const { w } = ctx, mom = w.get(e, 'Family')?.mother;
      if (mom == null || !w.has(mom, 'Health')) return 'FAIL';
      const [ax, ay] = tileOf(w.get(e, 'Position')), [bx, by] = tileOf(w.get(mom, 'Position'));
      if (Math.max(Math.abs(ax - bx), Math.abs(ay - by)) <= 1) return 'DONE';
      if (!job.path || ctx.tick >= job.repathAt) {
        job.path = goTo(ctx, e, bx, by, { adjacent: true, maxNodes: 800 });
        if (!job.path) return 'FAIL';
        job.repathAt = ctx.tick + 30;
      }
      return 'RUNNING';
    },
  },
};

// ¿Todavía la tiene? Se fija cada pocos pasos; si algo se la tapa, va a buscarla (ai/seek.js). Los de su manada que la ven le muestran para dónde fue.
function lostSight(ctx, e, t, job, d, q, sp) {
  const { w, grid, tick } = ctx, S = (job.S ??= newSeek(q.x, q.y, tick)), m = w.get(e, 'Mover');
  if (tick >= (job.lookAt ?? 0)) {
    job.lookAt = tick + 4;
    let got = holds(w, e, t, d, Math.max(sp.sight * 1.3, nearRange(sp, w.get(e, 'Needs'))));
    if (!got && job.pack && tick >= (job.palsAt ?? 0)) { job.palsAt = tick + 12; got = packSees(w, e, t); }
    if (got) { if (!S.on) { job.repathAt = 0; count(grid, 'laVolvioAVer'); } spot(S, q.x, q.y, tick); }
    else if (S.on) { if (whereNow(grid, S, w.get(e, 'Position'), t, w.get(e, 'Species').id, tick, ctx.rng, 0.5, () => true)) m.path.length = 0; }
  }
  if (S.on) return null;
  const ok = (x, y) => grid.passable(Math.floor(x), Math.floor(y), false);
  if (!whereNow(grid, S, w.get(e, 'Position'), t, w.get(e, 'Species').id, tick, ctx.rng, mindOf(w, e).bold, ok)) {
    learnHunt(w.get(e, 'Brain'), w.get(t, 'Species')?.id, false); huntOver(ctx, e, t, job, false, 'ran'); return 'FAIL';   // no la encontró
  }
  if (S.moved || !m.path.length && tick >= job.repathAt) {
    S.moved = false; job.repathAt = tick + 15;
    if (!goTo(ctx, e, Math.floor(S.gx), Math.floor(S.gy), { adjacent: !ok(S.gx, S.gy), maxNodes: 1200 })) S.till = tick;
  }
  m.run = !S.how && !sp.stealth && Math.hypot(S.gx - w.get(e, 'Position').x, S.gy - w.get(e, 'Position').y) > 1.5 && S.vx * S.vx + S.vy * S.vy > 0.002;   // si iba corriendo atrás, llega corriendo a la esquina
  job.label = seekText(S);
  return 'RUNNING';
}
function packSees(w, e, t) {
  const p = w.get(e, 'Position');
  for (const o of w.query('Brain', 'Position')) { const j = o !== e && w.get(o, 'Brain').job; if (j && j.type === 'Hunt' && j.target === t && j.S?.on) { const q = w.get(o, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 14) return true; } }
  return false;
}
// Hacia una gotita de olor, un poco corrido a un lado y al otro cada vez (el zigzag del que rastrea).
function trackTo(ctx, e, job, x, y) {
  const p = ctx.w.get(e, 'Position'), a = Math.atan2(y - p.y, x - p.x), z = job.side * (0.6 + ctx.rng() * 0.8);
  job.side = -job.side;
  for (const k of [z, 0]) {
    const tx = Math.floor(x - Math.sin(a) * k), ty = Math.floor(y + Math.cos(a) * k);
    if (ctx.grid.passable(tx, ty, false) && goTo(ctx, e, tx, ty, { maxNodes: 900 })) return true;
  }
  return false;
}
// Oseras (osos): va a la suya (o a la de su madre, si es cría) y se mete: deja de verse hasta que despierta.
function goToDen(ctx, e, job, x, y, o) {
  if (!fits(o)) return false;
  if (o.x === x && o.y === y) { job.den = o.id; return true; }
  if (!goTo(ctx, e, o.x, o.y, { maxNodes: 6000 })) return false;
  job.den = o.id; job.going = true; job.label = o.cave != null ? `Yendo a su ${o.name.replace(/^./, c => c.toLowerCase())}` : `Yendo a su osera ${o.name}`;
  return true;
}
// El que viene por los huevos se encuentra con la clueca encima. El zorro la quiere a ella: va por ella primero ('hen';
// ella sale disparada a último momento, ver Hunt). A los demás ella les hace frente: se esponja, gruñe y los pica en la
// cabeza. La víbora (una gallina grande no le entra: viene por los huevos) a los picotazos en los ojos muchas veces
// recula; lo decide con su cabeza: la valiente y la muerta de hambre insisten. Un jabalí o un cerdo casi nunca se van,
// salvo que la clueca lo lastime de verdad ('quit'). Si no le alcanza, ella sale aleteando a los gritos y se aleja, y el
// otro se come los huevos (null).
function henOnEggs(ctx, e, g) {
  const { w, tick } = ctx, mom = w.get(g, 'Egg')?.mother, rng = ctx.rng ?? Math.random;
  if (mom == null || !w.has(mom, 'Health') || !sitting(w, mom)) return null;
  if (isPredatorOf(w, e, mom)) return 'hen';
  const mb = w.get(mom, 'Brain'), q = w.get(mom, 'Position'), at = w.get(e, 'Position'), kind = w.get(e, 'Species').id;
  mb.asleep = false;
  remember(mb, 'danger', at.x, at.y, tick, 1, kind);
  const r = fightBack(w, rng, tick, e, mom, { cornered: true });
  const b = w.get(e, 'Brain'), tm = mindOf(w, e), starving = (w.get(e, 'Needs')?.hunger ?? 1) < 0.2;
  const backs = r && !r.quit && isSnake(kind) && rng() < 0.65 - 0.45 * tm.bold - (starving ? 0.35 : 0);   // la víbora picoteada en la cabeza recula
  if (r?.quit || backs) {
    b.retreat = { x: q.x, y: q.y, until: tick + 200 }; (b.cooldown ??= {}).Root = tick + 600; (b.cooldown).Hunt = tick + 600;
    if (backs) { learnFear(b, 'chicken', 0.25, tick); floatText(q.x, q.y - 1.1, '¡La echó a picotazos!', '#ffb070'); }
    return 'quit';
  }
  mb.retreat = { x: at.x, y: at.y, until: tick + 150 };                 // no le alcanzó: sale aleteando y chillando
  floatText(q.x, q.y - 0.9, '¡Cocoró!', '#fff0c8');
  raiseAlarm(ctx, mom, at.x, at.y, w.get(e, 'Species').id);
  return null;
}
// Zorros y serpientes: ir al nido y comerse el huevo (se ve la cáscara rota).
function eatEgg(ctx, e, job) {
  const { w } = ctx, g = job.egg;
  if (!w.has(g, 'Egg')) return 'FAIL';                                   // ya lo juntaron o nació el pollito
  const q = w.get(g, 'Position'), f = spotFood(q.x, q.y);
  if (job.near || closeTo(w, e, f, 1.6)) {
    const at = closeIn(ctx, e, f, job);                                  // hasta tocarlo con la boca
    if (at !== 'there') return at === 'no' || ctx.tick > job.giveUpAt + 100 ? 'FAIL' : 'RUNNING';
    const hen = henOnEggs(ctx, e, g);                                    // la clueca está encima
    if (hen === 'quit') return 'FAIL';
    if (hen === 'hen') { job.target = w.get(g, 'Egg').mother; job.egg = null; job.label = 'Cazando'; return 'RUNNING'; }   // el zorro o la víbora: va por ella
    const n = w.get(e, 'Needs'), sp = SPECIES[w.get(e, 'Species').id];
    n.hunger = Math.min(1, n.hunger + 2.5 / (sp.meal ?? 6));
    w.destroy(g);
    floatText(q.x, q.y - 0.6, isSnake(w.get(e, 'Species').id) ? '¡Se tragó un huevo!' : '¡Se comió un huevo!', '#f2e8c8');
    burst(q.x, q.y, 'dust');
    return 'DONE';
  }
  if (ctx.tick > job.giveUpAt) return 'FAIL';
  if (ctx.tick >= job.repathAt || !w.get(e, 'Mover').path.length) {
    if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { maxNodes: 1500 })) return 'FAIL';
    job.repathAt = ctx.tick + 30;
  }
  job.label = 'Yendo a comerse unos huevos';
  return 'RUNNING';
}
// Madrigueras (conejos y ratones): la suya si ya tiene el túnel hondo; si no, una cavada cerca. Nunca aparece una hecha.
function goToBurrow(ctx, e, job, x, y) {
  const { grid, w, tick } = ctx, own = burrowById(grid, w.get(e, 'Brain').warren);
  let b = own && hideable(own) ? own : null;
  if (!b && isBurrower(w.get(e, 'Species').id)) { const k = nearestBurrow(grid, x, y, 14, 0.5, o => notToSleep(w, e, o, tick)); b = k >= 0 ? grid.burrows[k] : null; }
  if (!b || (b.raid?.until ?? 0) > tick) return false;
  if (b.x === x && b.y === y) { job.burrow = b.id; return true; }
  if (!goTo(ctx, e, b.x, b.y, { maxNodes: 800 })) return false;
  job.burrow = b.id; job.going = true; job.label = b === own ? 'Yendo a su madriguera' : 'Yendo a una madriguera';
  return true;
}
function enterBurrow(ctx, e, job) {
  if (job.burrow == null) return false;
  const { w, grid } = ctx, b = burrowById(grid, job.burrow), [x, y] = tileOf(w.get(e, 'Position'));
  if (!b || (b.sp === 'fox') !== (w.get(e, 'Species').id === 'fox') || Math.hypot(b.x - x, b.y - y) > 1.5) return false;           // no llegó (o se derrumbó)
  const br = w.get(e, 'Brain'); br.inDen = true; br.burrow = b.id; b.used = job.inAt = ctx.tick;
  if (w.get(e, 'Brain').asleep) job.label = 'Durmiendo en la madriguera';
  return true;
}
function enterDen(ctx, e, job) {
  const o = job.den != null && enterBearDen(ctx, e, job.den);            // si no llegó, duerme afuera
  if (o) job.label = `Durmiendo en su ${o.cave != null ? o.name.replace(/^./, c => c.toLowerCase()) : `osera ${o.name}`}`;
}

// Después de cada mordida: si cayó, el cazador aprende que esa presa le sale; si sigue viva, a lo mejor se da vuelta y
// pelea (ai/fight.js). Si al cazador le dolió mucho, suelta la presa y se va herido. Devuelve 'DONE', 'FAIL' o null (sigue).
function struggle(ctx, e, t, q, h) {
  const { w, tick } = ctx, b = w.get(e, 'Brain');
  const H = b.job?.type === 'Hunt' ? b.job : {};
  if (h.hp <= 0) { learnHunt(b, w.get(t, 'Species').id, true); huntOver(ctx, e, t, H, true); feat(b, w.get(t, 'Species').id, w.get(e, 'Health').max, h.max); return null; }
  const r = fightBack(w, ctx.rng, tick, e, t);
  if (!r) return null;
  if (r.dead) return 'DONE';
  if (!r.quit) return null;
  learnHunt(b, w.get(t, 'Species').id, false); huntOver(ctx, e, t, H, false, 'hurt');
  b.retreat = { x: q.x, y: q.y, until: tick + 240 };
  (b.cooldown ??= {}).Hunt = tick + 300 + Math.round(400 * (1 - mindOf(w, e).bold));   // herido: por un rato no caza
  return 'FAIL';
}

// Lo mordieron: se acuerda del lugar y de quién fue, y grita (los de cerca se enteran). Si cae, los suyos que lo vieron
// también se acuerdan.
function bitten(ctx, t, hunterE, at) {
  const { w, tick } = ctx, tb = w.get(t, 'Brain'), kind = w.get(hunterE, 'Species').id;
  if (!tb) return;
  remember(tb, 'danger', at.x, at.y, tick, 1.5, kind);
  raiseAlarm(ctx, t, at.x, at.y, kind);
  if (w.get(t, 'Health').hp > 0) hooks.struck?.(w, tick, t, hunterE, 0.15);   // se da vuelta o escapa, pero no sigue comiendo (ai/struck.js)
  if (w.get(t, 'Health').hp > 0) { if (tick >= (tb.survAt ?? 0)) { tb.survAt = tick + 200; survivedE(w, t, tick); learnFear(tb, kind, 0.3, tick); caughtOut(ctx, t, kind); } return; }   // salió vivo: más desconfiado (y le toma miedo)
  const id = w.get(t, 'Species').id;
  for (const o of w.query('Brain', 'Position', 'Species')) {
    if (o === t || !kindred(w.get(o, 'Species').id, id)) continue;
    const q = w.get(o, 'Position');
    if (Math.hypot(q.x - at.x, q.y - at.y) <= 9) { remember(w.get(o, 'Brain'), 'danger', at.x, at.y, tick, 1, kind); if (!w.get(o, 'Brain').asleep) sawFall(ctx, o, kind); }
  }
}

// Adónde pasea un animal. Con hambre y nada a la vista, va a donde recuerda que había comida; si no, elige entre varios
// lugares: evita los que recuerda peligrosos y no se aleja mucho de su querencia (el curioso explora más lejos). La manada
// pasea junta.
const MATRIARCH_LABEL = (w, e) => { const l = w.get(e, 'Brain').lead?.e; return l != null && w.get(l, 'Sex')?.sex === 'F' ? 'Sigue a la que guía la manada' : 'Sigue al que manda en la manada'; };
function wanderSpot(ctx, e, job, x, y, nd, hungry) {
  const { w, grid, rng } = ctx, b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id], mind = mindOf(w, e);
  b.home ??= [x, y];
  const on = onwardSpot(ctx, e, x, y);                                   // se está mudando porque donde vive no hay comida o agua (ai/moving.js)
  if (on) { job.label = goingHome(b) ? homeLabel(b.mv) : b.mv ? (b.mv.dry ? 'Se va a buscar un lugar con agua' : 'Se va a buscar un lugar con más comida') : 'Va detrás de quien lo lleva a otro lugar'; return on; }
  if (nd.hunger < 0.55) {
    const old = bestMemory(b, 'food', x, y, 45);
    if (old?.k === 'pasto' && grid.grass[old.y * grid.w + old.x] < 0.15) forget(b, 'food', old.x, old.y);   // ese pasto ya se lo comieron
    const m = bestMemory(b, 'food', x, y, 45);
    if (m && Math.hypot(m.x - x, m.y - y) > 5) { job.label = 'Va a donde recuerda que había comida'; return [m.x, m.y]; }
  }
  // Ya grande, se va a buscar una zona propia, donde no huela marcas de rivales (zorro, lobo, oso: ai/territory.js).
  const id = w.get(e, 'Species').id;
  if (TERRITORY[id] && !hungry && !w.has(e, 'Livestock') && lifeStage(w, e) === 'adult') {
    const t = seekZone(w, e, id, b, x, y, ctx.tick, rng, grid, mind.curious);
    if (t) { job.label = 'Se va a buscar una zona propia'; return t; }
  }
  // En celo y sin hembra a la vista: va a donde olió una hembra en celo (lo recuerda) o recorre más lejos que de costumbre
  // buscando ese olor (como los machos de verdad en su época).
  if (!hungry && !w.has(e, 'Livestock') && !w.has(e, 'Person') && w.get(e, 'Species').id !== 'human' && rutting(w, e, ctx.tick)) {
    let m = null, ms = 0.15;
    for (const q of b.mem?.smell ?? []) if (q.s === 'mate' && Math.hypot(q.x - x, q.y - y) > 4) { const s = strength(q, 'smell', ctx.tick); if (s > ms) { ms = s; m = q; } }
    if (m) { job.rut = true; job.label = 'Va a donde olió una hembra en celo'; return [m.x, m.y]; }
    const t = grid.nearbyTile(rng, x, y, 14 + 12 * mind.curious);
    if (t && dangerAt(b, t[0], t[1]) < 0.5) { job.rut = true; job.label = 'Recorre la zona buscando el olor de una hembra'; return t; }
  }
  // La manada pasea detrás de su líder (ai/herd.js); el macho joven de abajo de todo, un día, se va.
  const away = !hungry ? disperseSpot(ctx, e, x, y) : null;
  if (away) { job.label = 'Se va de la manada a buscar su lugar'; return away; }
  const own = !hungry ? alonePlace(w, e, grid, rng) : null;              // el jabalí macho grande, por la suya (ai/temper.js)
  if (own) { job.label = 'Se aparta de los otros: prefiere andar solo'; return own; }
  let c = null;
  if ((sp.herd || sp.pack) && !hungry && !w.has(e, 'Livestock') && soloWish(w, e) < LONER) {
    const f = followSpot(w, e, ctx.tick, rng);
    if (f) { c = f; job.label = sp.pack ? 'Va detrás del que manda en la manada' : MATRIARCH_LABEL(w, e); }
    else if (sp.herd) { const P = palPlace(w, e, ctx.tick); if (P?.now) { c = [P.x, P.y]; job.label = P.keeper ? 'Anda al lado de quien lo cuida' : `Pasea al lado de su ${w.get(P.e, 'Sex')?.sex === 'F' ? 'amiga' : 'amigo'}`; } else { c = herdCenter(w, e, 12); if (c) job.label = 'Paseando con la manada'; } }
    else c = null;
  }
  const [bx, by] = c ? [Math.round(c[0]), Math.round(c[1])] : [x, y];
  const R = c ? 3 : (hungry ? ((nd.thirst ?? 1) < 0.5 ? 24 : 14) : 6) * (0.7 + 0.9 * mind.curious);
  const range = 18 + 24 * mind.curious, fear = 1.3 - mind.bold;
  let best = null, bs = -Infinity;
  for (let k = 0; k < 5; k++) {
    const t = grid.nearbyTile(rng, bx, by, R);
    if (!t) continue;
    let s = rng() * 0.6 - dangerAt(b, t[0], t[1]) * fear;
    const hd = Math.hypot(t[0] - b.home[0], t[1] - b.home[1]);
    if (!hungry && !c && hd > range && !w.has(e, 'Livestock')) s -= (hd - range) * 0.06;   // la querencia (el ganado vive en el corral)
    if (TERRITORY[id] && !hungry) s -= Math.min(4, marksNear(b, t[0], t[1], 5, ctx.tick)) * 0.25;   // ahí marcó un rival: es su zona, no se mete
    if (!w.has(e, 'Livestock')) s -= { home: 0, ok: 0.1, far: 0.5, bad: 2 }[rate(id, grid.map.bio[t[1] * grid.w + t[0]], b.likes)] + 1.3 * sidePull(grid, id, x, y, t[0], t[1], b.likes) + homesick(grid, id, b, x, y, t[0], t[1]);   // prefiere pasear por lo suyo (world/habitat.js)
    if (s > bs) { bs = s; best = t; }
  }
  return best;
}
