import { likedTask } from './dreams.js';
import { goalTask } from './goals.js';
import { skill, TASK_SKILL } from './skills.js';
// Reparto de tareas: la aldea mira qué le hace falta (campos sin trabajar, obras, madera, comida, animales)
// y reparte a sus adultos entre las tareas en proporción. No son oficios fijos: cada pocas horas se vuelve a
// repartir, y quien no tiene nada que hacer en su tarea ayuda en lo que haya.
import { fieldOwner, FARM } from './farm.js';
import { BUILD, demand } from './build.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mineOf, coalGoal } from './coal-mine.js';
import { orchardPlan } from './harvest.js';
import { townFood } from './pantry.js?v=937';
import { coreRadius } from './trees.js';
import { hoesIn } from './hoe.js';
import { vowOf } from './together.js?v=937';
import { dutyOf } from './discipline.js?v=937';
import { stoneStock, ironStock, noneLeft } from './quarry.js?v=937';
import { clutterIn } from './clearing.js?v=937';
import { bothersIn } from './in-the-way.js?v=937';
import { troughs } from './troughs.js';
import { pensOf } from './ranch.js?v=937';
import { shoreSpot } from './fishing.js';
import { hasTackle } from './bow.js?v=937';

export const TASKS = {
  farmer: { name: 'Granjero', nameF: 'Granjera', jobs: ['Farm', 'Manure', 'Craft', 'PlantOrchard'] },
  herder: { name: 'Pastor', nameF: 'Pastora', jobs: ['Tame', 'Feed', 'Fodder', 'WaterHerd', 'Milk', 'Shear', 'CollectEgg', 'Butcher'] },
  builder: { name: 'Constructor', nameF: 'Constructora', jobs: ['Build', 'Upgrade', 'Uproot', 'Chop'] },
  logger: { name: 'Leñador', nameF: 'Leñadora', jobs: ['Chop', 'Uproot', 'Woodland'] },
  miner: { name: 'Minero', nameF: 'Minera', jobs: ['Mine', 'MineIron', 'MineGold', 'MineObsidian', 'MineCoal'] },
  fisher: { name: 'Pescador', nameF: 'Pescadora', jobs: ['FishShore', 'FishBoat'] },
  gatherer: { name: 'Recolector', nameF: 'Recolectora', jobs: ['Forage', 'PickFruit', 'PlantOrchard', 'Honey'] },
  hunter: { name: 'Cazador', nameF: 'Cazadora', jobs: ['HuntGame', 'Craft'] },   // el cazador talla sus lanzas
  crafter: { name: 'Artesano', nameF: 'Artesana', jobs: ['Craft', 'DigClay'] },
  keeper: { name: 'Tendero', nameF: 'Tendera', jobs: ['ShopKeep'] },   // nadie se lo encarga: es el que abrió su tienda (shops.js)
};
export const taskName = (w, e) => { const t = TASKS[w.get(e, 'Brain')?.task]; return t ? (w.get(e, 'Sex').sex === 'F' ? t.nameF : t.name) : null; };

// Cuánto hace falta cada tarea ahora (pesos relativos).
function needs(w, grid, v, tick) {
  const vid = v.id ?? 0, [cx, cy] = v.center, store = v.storage != null ? w.get(v.storage, 'Inventory') : null;
  let fields = 0, till = 0, sow = 0, sown = 0, ripe = 0;
  for (const i of grid.farmList) {
    if (fieldOwner(grid, i) !== vid) continue;    // los campos del vecino los trabaja el vecino
    if (Math.hypot(i % grid.w - cx, ((i / grid.w) | 0) - cy) > 40) continue;
    const f = grid.farm[i];
    if (f === FARM.ZONED) till++;
    if (f === FARM.ZONED || f === FARM.RIPE || f === FARM.TILLED) fields++;
    if (f === FARM.TILLED) sow++;
    if (f === FARM.RIPE) ripe++;
    if (f >= FARM.SOWN) sown++;
  }
  v.toReap = ripe;                                             // lo maduro que espera: a los tres días se pudre
  v.toSow = sow;                                               // tierra arada sin sembrar: hacen falta semillas
  v.hoeWood = till && !hoesIn(store) && ![...w.query('Person', 'Hoe')].length ? (countOf(store, 'stone') + countOf(store, 'bones') ? 1 : 2) : 0;   // la madera que las obras dejan en el almacén para la primera azada
  v.toTill = till;                                              // tierra marcada sin arar: hacen falta azadas (world/hoe.js)
  const homes = grid.planList.filter(i => grid.planOwner[i] === vid && grid.plan[i] === BUILD.HUT).length;   // una casa marcada no espera a que sobre gente
  const plans = grid.planList.filter(i => grid.planOwner[i] === vid).length + (v.upgrading != null ? 3 : 0);
  const want = (item, reserve) => Math.max(0, demand(grid, item, v) + reserve - countOf(store, item));
  const mine = pensOf(grid, v), livestock = mine.reduce((a, p) => a + p.cows, 0), pens = mine.length, room = mine.some(p => p.cows < p.cap);   // los corrales de este pueblo
  const people = Math.max(1, [...w.query('Person')].length), food = townFood(w, v, store);
  v.sowGap = till + sow ? Math.max(0, people * 4 - sown) : 0;   // sin trigo para todos (unas cuatro casillas por persona: cada uno come una espiga y media por día, y una casilla da media), sembrar va antes que el resto
  const own = [...w.query('Person', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === vid).length;
  v.bare = till + sow > 0 && sown < own * (own >= TOWN ? 3 : 1.5);   // casi nada sembrado: el granjero aguanta un poco de hambre y trabaja igual, o el pueblo no llega nunca a tener campo. Un pueblo grande se quedaba clavado en casilla y media por persona (dejaban la azada por buscar fruta, que ahí ya no alcanza), y con eso no hay pan para todos
  v.penWork = grid.planList.some(i => grid.planOwner[i] === vid && (grid.plan[i] === BUILD.FENCE || grid.plan[i] === BUILD.GATE));   // un corral a medio hacer: la cerca espera madera
  let outside = 0; for (const e of w.query('Person', 'Home')) { const h = w.get(e, 'Home').hut; if (h == null || !w.has(h, 'Structure')) outside++; }
  const plan = v.plan, urg = plan?.urgency ?? 0, firewood = plan?.woodGap ?? 0;   // leña para las casas de la tierra nevada
  const dig = mineOf(grid, v);                                 // la mina de carbón
  return {
    farmer: (Math.min(4, fields / 5) + Math.min(3, ripe / 6) + (v.sowGap > 0 ? 1.5 + 4 * Math.max(0, v.sowGap - 40) / (people * 4) : 0)) * (1 + urg * 0.3),
    herder: pens ? Math.min(3, (room ? 1.2 : 0.4) + livestock / 5 + (livestock && troughs(grid).some(t => t.v < 1.5 && mine.includes(grid.pens[grid.pen[t.i]])) ? 1 : 0)) : 0,   // corral con lugar: hay que llenarlo
    builder: Math.min(4, plans / 3 + homes * 1.2 + (v.clutterBlock ?? 0) / 6) + (homes ? 4 * outside / people : 0),   // con medio pueblo durmiendo afuera, más manos para las casas (v900)
    logger: Math.min(3.5, 0.3 + want('wood', 10 + firewood) / 8),
    miner: Math.min(2, (dig ? (dig.prog < 1 ? 0.8 : countOf(store, 'coal') < coalGoal(w, v) ? 0.6 : 0) : 0) + want('stone', stoneStock(v)) / 8 + (grid.oreList?.length && !noneLeft(v, 'iron', tick) ? want('iron', ironStock(v)) / 8 : 0) + [v.order, v.urge].filter(q => q && q.until > tick && ['stone', 'iron', 'gold', 'obsidian'].includes(q.item)).length * 0.8) * (food < people * 2 ? 0.3 : 1),   // con hambre, la piedra espera
    fisher: grid.fish ? (food < people * 2 && shoreSpot(grid, Math.floor(cx), Math.floor(cy), 25) ? Math.min(8, Math.max(2, people / 6)) : food < people * 8 ? 1.2 : 0.4) + urg * 0.6 : 0,   // con hambre y agua a mano, el pescado no espera a que madure nada: un pueblo de cuarenta tenía dos pescadores, la despensa vacía y mil casillas con peces al lado (v929)
    gatherer: (food < people * 4 ? 2 : food < people * 8 ? 1 : 0.3) + urg * 0.8,
    hunter: (v.game?.g1 || v.game?.g0) ? (food < people * 4 ? 1.2 : food < people * 8 ? 0.6 : 0.2) + urg * 0.4 : 0,   // solo si hay presas que se puedan cazar
    crafter: v.smithy != null || v.mill != null || v.press != null ? v.mill != null && countOf(store, 'wheat') >= 6 && countOf(store, 'bread') < people ? 2.5 : 0.5 : 0,   // con trigo guardado y sin pan, hacen falta manos en el molino
  };
}

const TOWN = 20;                                                       // desde cuántos es un pueblo grande (el mismo número que para guardar el lugar del molino)
const hasShop = (w, v, e) => (v.shops ?? []).some(t => { const s = w.get(t, 'Structure'); return s?.shop && s.owner === e && !s.loose; });
export function tasksSystem(w, grid, v, tick) {
  if (tick % 200 || !v.center) return;
  v.coreR = coreRadius(w, v); [v.stumps, v.clutterBlock, v.clutterWorks] = clutterIn(w, grid, v);   // lo que hay que despejar (árboles, tocones, arbustos)
  v.bothers = bothersIn(w, grid, v, tick);                      // lo que estorba sin frenar nada: cada uno decide (in-the-way.js)
  v.orchardPlan = !v.rooted ? null : orchardPlan(grid, v, v.storage != null ? w.get(v.storage, 'Inventory') : null, [...w.query('Person')].length, tick);   // qué frutal o qué mata conviene plantar (world/harvest.js)
  const adults = [];
  for (const e of w.query('Person', 'Brain')) {
    const b = w.get(e, 'Brain');
    if (lifeStage(w, e) === 'young' || w.has(e, 'Soldier') || w.has(e, 'Healer') || v.caravan?.trader === e) { b.task = w.has(e, 'Soldier') ? dutyOf(b, tick) : null; continue; }   // (al soldado castigado le tocan tareas: discipline.js)
    if (v.trek && !v.trek.home && v.trek.members.includes(e)) { b.task = null; continue; }   // se está yendo a fundar otro pueblo: su parte la toma uno que se queda (v929)
    if (v.lowFood !== 2 && hasShop(w, v, e)) { b.task = 'keeper'; continue; }   // vive de su tienda. Si en el pueblo hay hambre, da una mano como todos
    if ((w.get(e, 'Sick')?.severity ?? 0) > 0.3 && b.job?.type === 'SickBed') continue;   // en cama no trabaja: su parte la toma otro. Contaba igual, y un pueblo con gripe tenía de constructores a ocho enfermos
    adults.push(e);
  }
  const people = [...w.query('Person')].length;
  const food = townFood(w, v, v.storage != null ? w.get(v.storage, 'Inventory') : null);
  v.lowFood = food < people * 4 ? (food < people * 2 ? 2 : 1) : 0;   // 1: poca comida (juntar no se descuida), 2: hambre (todos a juntar)
  if (!adults.length) return;
  const need = needs(w, grid, v, tick), gt = goalTask(v);
  if (gt && need[gt] != null) need[gt] += 1.2;                     // la meta del líder pone más gente en su paso actual
  const sum = Object.values(need).reduce((a, b) => a + b, 0) || 1;
  const quota = Object.fromEntries(Object.entries(need).map(([k, x]) => [k, x / sum * adults.length]));
  const count = {};
  const free = [], rest = [];
  for (const e of adults) {                                     // lo que prometió en la reunión va primero: lo eligió esa persona (world/together.js)
    const V = vowOf(w.get(e, 'Brain'), tick), asked = V?.voice && (V.what === 'lena' || V.what === 'piedra' || V.what === 'comida'), t = V && (asked || need[V.task] > 0.2 ? V.task : V.or);   // a lo que le prometió a la voz (world/plea.js) va aunque el almacén no esté vacío
    if (t && (asked || need[t] > 0)) { w.get(e, 'Brain').task = t; count[t] = (count[t] ?? 0) + 1; } else rest.push(e);
  }
  rest.sort((a, b) => hasTackle(w, b) - hasTackle(w, a));   // pesca el que ya anda con la caña encima, no el vecino que tiene que ir a hacerse una
  for (const e of rest) {                                     // quien ya tiene una tarea que sigue haciendo falta, la conserva
    const t = w.get(e, 'Brain').task;
    if (hasTackle(w, e) && v.lowFood === 2 && (count.fisher ?? 0) + 0.5 < quota.fisher) { w.get(e, 'Brain').task = 'fisher'; count.fisher = (count.fisher ?? 0) + 1; continue; }
    if (t && quota[t] > 0 && (count[t] ?? 0) + 0.5 < quota[t] + 0.5) count[t] = (count[t] ?? 0) + 1;
    else free.push(e);
  }
  // Una tarea que pide una persona entera y no tiene a nadie: la toma alguien de donde más sobra. Como cada uno conservaba la suya aunque casi no hiciera falta, un pueblo con el corral lleno podía no tener pastor nunca.
  const none = free.length ? null : Object.keys(quota).find(k => quota[k] >= 1 && !count[k]);
  if (none) { const over = e => { const t = w.get(e, 'Brain').task; return (count[t] ?? 0) - (quota[t] ?? 0); }, e = rest.length ? rest.reduce((a, b) => over(b) > over(a) ? b : a) : null; if (e != null && over(e) > 0) { count[w.get(e, 'Brain').task]--; free.push(e); } }
  for (const e of free) {                                       // el resto va a donde más falta, y si hay empate, a lo que mejor sabe hacer
    let best = 'gatherer', gap = -Infinity;
    for (const [k, q] of Object.entries(quota)) { const d = q - (count[k] ?? 0) + (TASK_SKILL[k] ? skill(w, e, TASK_SKILL[k]) * 0.9 : 0) + (likedTask(w, e) === k ? 0.5 : 0); if (q > 0 && d > gap) { gap = d; best = k; } }
    w.get(e, 'Brain').task = best; count[best] = (count[best] ?? 0) + 1;
  }
}

// En la IA: lo de su tarea pesa más, lo demás menos; si en su tarea no hay nada para hacer, ayuda en lo que haya.
export const FOOD_JOBS = new Set(['Forage', 'PickFruit', 'HuntGame', 'FishShore', 'FishBoat', 'Farm', 'Honey']);
const FED = 0.55;
export function applyTask(o, task, lowFood = false, penWork = false, hunger = 0, roofless = false) {
  const t = TASKS[task];
  const herd = task === 'herder' || (task === 'crafter' && o.Craft >= 0.42) || (penWork && (task === 'builder' || task === 'logger'));   // los animales también son comida: con hambre, la cerca y el rebaño no se dejan
  const fed = hunger > FED && (task === 'builder' || task === 'logger');   // con la panza llena, el que tala o construye sigue con lo suyo: si salían todos a juntar comida, la madera quedaba en cero y no hacían una casa en días (v890)
  if (lowFood === 2 && !herd && !fed && !(t?.jobs ?? []).some(k => FOOD_JOBS.has(k))) {   // hambre: constructores, leñadores y demás dejan lo suyo y salen a juntar
    for (const k of FOOD_JOBS) if (o[k] && o[k] < 0.9) o[k] = o[k] * 1.3 + 0.06;
    return;
  }
  if (!t || !t.jobs.some(k => o[k] > 0)) return;
  for (const k of Object.keys(TASKS).flatMap(x => TASKS[x].jobs)) {
    if (!o[k] || o[k] >= 0.9) continue;                         // urgencias (hambruna) no se tocan
    o[k] = t.jobs.includes(k) ? o[k] * 1.6 + 0.08 : (lowFood && FOOD_JOBS.has(k)) || (roofless && k === 'Build') ? o[k] : o[k] * 0.6;   // el que duerme afuera no deja su casa para el constructor, tenga la tarea que tenga (v900)
  }
}
