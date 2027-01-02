import { TICKS_PER_DAY } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { townFood } from './pantry.js?v=940';
import { FARM } from './farm.js';
import { lifeStage } from '../entities/spawn.js';
import { coldFor } from './frost.js';
import { leanOf } from './lean-to.js?v=940';
import { iceTown, burnLamp } from './ice-folk.js?v=940';

// Lo que se guarda y el fuego de las casas. El líder hace la cuenta todos los días: comida para tres días (unas 2 comidas por persona) y,
// si hay casas en la tierra nevada, leña para seis. Ahí cada casa habitada quema 1 de leña por día: sin leña, la familia pasa frío (salud
// y ánimo). En el resto de la isla no hace falta prender nada.
const PER_DAY = 2, FOOD_DAYS = 3, WOOD_DAYS = 6, HARVEST = 5;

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

export function storePlan(w, grid, v) {
  if (!v?.center || v.storage == null) return null;
  const store = w.get(v.storage, 'Inventory'), [cx, cy] = v.center;
  let people = 0; for (const e of w.query('Person', 'Health')) people++;
  const homes = v.huts.filter(h => w.has(h, 'Structure') && w.get(h, 'Structure').owners?.length && coldFor(w, grid, h)).length;   // casas en la nieve
  let crops = 0;
  for (const i of grid.farmList) if ((grid.farm[i] === FARM.SOWN || grid.farm[i] === FARM.RIPE) && Math.hypot(i % grid.w - cx, ((i / grid.w) | 0) - cy) < 40) crops++;
  const foodNeed = people * PER_DAY * FOOD_DAYS, woodNeed = homes * WOOD_DAYS;
  const food = townFood(w, v, store), wood = countOf(store, 'wood') + countOf(store, 'coal') * COAL_WARM;   // el carbón cuenta como leña
  const foodGap = Math.max(0, Math.round(foodNeed - food - crops * HARVEST * 0.5)), woodGap = Math.max(0, woodNeed - wood);
  return v.plan = { cold: homes > 0, foodNeed, woodNeed, food, wood, foodGap, woodGap, urgency: foodNeed ? foodGap / foodNeed : 0, people, homes };
}

// Una vez por día: en la tierra nevada cada casa habitada quema 1 de leña. Sin leña, sus dueños pasan frío.
export function hearthSystem(w, grid, v, tick) {
  if (!v || tick % TICKS_PER_DAY || v.storage == null) return null;
  storePlan(w, grid, v);
  const store = w.get(v.storage, 'Inventory');
  let cold = 0, roofless = 0;
  for (const h of v.huts) {
    if (!w.has(h, 'Structure')) continue;
    const st = w.get(h, 'Structure');
    if (!st.owners?.length || !coldFor(w, grid, h)) { st.lit = false; continue; }
    if (st.pod || st.folk) { st.lit = true; continue; }           // la vaina y la piedra guardan el calor de los suyos
    if (st.igloo) { burnLamp(st); continue; }                    // la nieve corta el viento: sin lámpara no se está bien, pero no hace daño
    if (burn(v, store)) { st.lit = true; continue; }
    st.lit = false;
    for (const o of st.owners) if (w.has(o, 'Health')) {          // casa fría: los chicos y los viejos sufren más
      const hp = w.get(o, 'Health'), young = lifeStage(w, o) === 'young';
      hp.hp -= hp.max * (young ? 0.08 : 0.05); if (hp.hp <= 0) hp.cause = 'frío';
      cold++;
    }
  }
  for (const e of w.query('Person', 'Home', 'Health')) {           // sin casa: a la intemperie
    const home = w.get(e, 'Home'); if ((home.village ?? 0) !== (v.id ?? 0) || home.hut != null && w.has(home.hut, 'Structure') || !coldFor(w, grid, e)) continue;
    const fire = !iceTown(grid, v) && burn(v, store);     // duermen junto al fuego del almacén: menos frío
    const hp = w.get(e, 'Health'); hp.hp -= hp.max * (fire ? 0.025 : 0.06) * (leanOf(w, e) != null ? 0.55 : 1); if (hp.hp <= 0) hp.cause = 'frío'; roofless++;
  }
  v.cold = cold + roofless;
  const parts = [];
  if (cold) parts.push(`${cold} ${cold === 1 ? 'persona pasa' : 'personas pasan'} frío: no hay leña para todas las casas`);
  if (roofless) parts.push(`${roofless} ${roofless === 1 ? 'persona duerme' : 'personas duermen'} sin techo en la nieve`);
  return parts.length ? parts.join('; ') : null;
}
