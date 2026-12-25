import { TICKS_PER_DAY } from '../core/time.js';
import { SEASON_DAYS, seasonIndex } from './seasons.js';
import { countOf } from '../entities/inventory.js';
import { foodIn } from '../ai/jobs/villager-jobs.js';
import { FARM } from './farm.js';
import { lifeStage } from '../entities/spawn.js';

// Planear el invierno: el líder hace la cuenta todos los días. Cada persona come unas 2 comidas por día y el invierno
// dura 6 días sin cosechas ni bayas; cada casa habitada quema 1 de leña por día para calentarse. Con lo guardado, lo
// que todavía va a dar la cosecha y los días que faltan, calcula cuánto falta juntar por día y reparte el trabajo.
// En invierno se encienden los hogares: sin leña, la familia pasa frío (salud y ánimo).
const PER_DAY = 2, WINTER = SEASON_DAYS, HARVEST = 5;

export function daysToWinter(tick) {
  const day = tick / TICKS_PER_DAY, year = SEASON_DAYS * 4, pos = day % year;
  return pos < 3 * SEASON_DAYS ? 3 * SEASON_DAYS - pos : 0;            // 0 = ya es invierno
}

// Una carga para el fuego. El carbón va primero (rinde por dos leños: la brasa queda para el fuego que sigue), salvo unos pocos que se guardan
// para la fragua mientras haya leña. false si no hay nada para quemar.
const COAL_WARM = 2, FORGE_KEEP = 3;
function burn(v, store) {
  if (v.embers > 0) { v.embers--; return true; }
  const wood = countOf(store, 'wood'), coal = countOf(store, 'coal');
  if (coal > (v.smithy != null && wood > 0 ? FORGE_KEEP : 0)) { store.items.coal--; v.embers = COAL_WARM - 1; return true; }
  if (wood > 0) { store.items.wood--; return true; }
  return false;
}

export function winterPlan(w, grid, v, tick) {
  if (!v?.center || v.storage == null) return null;
  const store = w.get(v.storage, 'Inventory'), [cx, cy] = v.center;
  let people = 0; for (const e of w.query('Person', 'Health')) people++;
  const homes = v.huts.filter(h => w.has(h, 'Structure') && w.get(h, 'Structure').owners?.length).length;
  let crops = 0;
  for (const i of grid.farmList) if ((grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) && Math.hypot(i % grid.w - cx, ((i / grid.w) | 0) - cy) < 40) crops++;
  const left = daysToWinter(tick), winter = left === 0;
  const foodNeed = Math.ceil(people * PER_DAY * (winter ? WINTER - ((tick / TICKS_PER_DAY) % SEASON_DAYS) : WINTER) * (1.15 + (v.winterLesson ?? 0)));   // margen por lo que se pudre, y más si el invierno pasado faltó
  const woodNeed = Math.ceil(homes * (winter ? Math.ceil(WINTER - ((tick / TICKS_PER_DAY) % SEASON_DAYS)) : WINTER) * (1 + (v.winterLesson ?? 0)));
  const food = foodIn(store), wood = countOf(store, 'wood') + countOf(store, 'coal') * COAL_WARM;   // el carbón cuenta como leña
  const harvest = winter ? 0 : crops * HARVEST * 0.8;
  // Lo que hay que comer hasta el invierno también cuenta: no se puede guardar lo que se come antes.
  const eatBefore = winter ? 0 : people * PER_DAY * left * 0.6;
  const foodGap = Math.max(0, foodNeed + eatBefore - food - harvest), woodGap = Math.max(0, woodNeed - wood);
  const urgency = winter ? (food < foodNeed ? 2 : 0) : left > 12 ? 0 : Math.min(2, (foodGap / Math.max(1, left)) / Math.max(1, people * 0.8));
  return v.plan = { left: Math.ceil(left), foodNeed, woodNeed, food, wood, harvest: Math.round(harvest), foodGap: Math.round(foodGap), woodGap, urgency, people, homes };
}

// Hogares en invierno: una vez por día cada casa habitada quema 1 de leña. Sin leña, sus dueños pasan frío.
export function hearthSystem(w, grid, v, tick) {
  if (!v || tick % TICKS_PER_DAY || v.storage == null) return null;
  const plan = winterPlan(w, grid, v, tick);
  const day = Math.floor(tick / TICKS_PER_DAY) + 1, log = text => (v.log ??= []).push({ day, text });
  if (plan && plan.left === WINTER * 2 && plan.people >= 2) log(`El líder calculó que para el invierno hacen falta ${plan.foodNeed} comidas y ${plan.woodNeed} de leña (hay ${plan.food} y ${plan.wood})`);
  if (seasonIndex(tick) !== 3) { v.cold = 0; v.learnedThisWinter = false; return null; }
  const store = w.get(v.storage, 'Inventory');
  if (plan && (tick / TICKS_PER_DAY) % SEASON_DAYS === 0) log(`Empezó el invierno con ${plan.food} comidas (${plan.food >= plan.foodNeed ? 'alcanza' : `alcanza para ${Math.floor(plan.food / Math.max(1, plan.people * PER_DAY))} días`}) y ${plan.wood} de leña`);
  let cold = 0, roofless = 0;
  for (const h of v.huts) {
    if (!w.has(h, 'Structure')) continue;
    const st = w.get(h, 'Structure');
    if (!st.owners?.length) { st.lit = false; continue; }
    if (burn(v, store)) { st.lit = true; continue; }
    st.lit = false;
    for (const o of st.owners) if (w.has(o, 'Health')) {          // casa fría: los chicos y los viejos sufren más
      const hp = w.get(o, 'Health'), young = lifeStage(w, o) === 'young';
      hp.hp -= hp.max * (young ? 0.08 : 0.05); if (hp.hp <= 0) hp.cause = 'frío';
      cold++;
    }
  }
  for (const e of w.query('Person', 'Home', 'Health')) {           // sin casa: a la intemperie
    const home = w.get(e, 'Home'); if (home.hut != null && w.has(home.hut, 'Structure')) continue;
    const fire = burn(v, store);     // duermen junto al fuego del almacén: menos frío
    const hp = w.get(e, 'Health'); hp.hp -= hp.max * (fire ? 0.025 : 0.06); if (hp.hp <= 0) hp.cause = 'frío'; roofless++;
  }
  v.cold = cold + roofless;
  const food = foodIn(store);
  if ((cold || food < plan?.people) && !v.learnedThisWinter) {   // faltó leña o comida: el próximo año se guarda más
    v.learnedThisWinter = true; v.winterLesson = Math.min(0.8, (v.winterLesson ?? 0) + 0.25);
    log(`El líder aprendió la lección: el próximo invierno guardarán más ${cold ? 'leña' : 'comida'}`);
  }
  const parts = [];
  if (cold) parts.push(`${cold} ${cold === 1 ? 'persona pasa' : 'personas pasan'} frío: no hay leña para todas las casas`);
  if (roofless) parts.push(`${roofless} ${roofless === 1 ? 'persona duerme' : 'personas duermen'} sin techo en pleno invierno`);
  return parts.length ? parts.join('; ') : null;
}
