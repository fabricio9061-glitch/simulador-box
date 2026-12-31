// Barro cocido. En la orilla de un lago el barro es fino y se puede modelar. Los aldeanos lo cavan a orillas del agua dulce, hacen vasijas y
// adobes, los dejan secar a la sombra casi un día (si van mojados al fuego, revientan) y los cuecen en una fogata tapada con leña. Igual,
// en el fuego alguna pieza siempre se raja.
// · Vasija (pot): tapada, no entran la humedad ni los ratones. Cada una guarda POT_HOLDS raciones, que se echan a perder mucho más despacio.
// · Ladrillo (brick): con ladrillos la casa de nivel 3 se levanta sin piedra (BRICK_HOUSE).
// · grid.clayPits: { x, y, n, at } los pocitos que van quedando en la orilla. El agua los vuelve a llenar de barro, de a poco.
// · village.clay: lo que decide el pueblo { near, want, raw, fire }, y desde cuándo se seca cada cosa (dry). Lo llena potterySystem.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { drinkableNear } from './lakes.js';
import { LEVELS } from './housing.js';
import { SPOIL } from './workshops.js?v=854';

export const POT_HOLDS = 15, PIT_LOADS = 4, PIT_CLAY = 3;                  // PIT_CLAY: barro por palada grande; PIT_LOADS: cuántas da un lugar antes de descansar
const DRY = 0.7 * TPD, REACH = 26, CRACK = 0.12, BREAK = 0.02;             // CRACK: se raja al cocerse; BREAK: se rompe por día de uso
export const BRICK_HOUSE = { name: 'Casa de ladrillo', beds: 4, cost: { brick: 8, wood: 2 }, ticks: 450 };
// A qué se está mejorando una vivienda: con ladrillos, si el pueblo lo decidió así al empezar la obra.
export const upgradeOf = st => (st.upgrade ? (st.upgrade.brick ? BRICK_HOUSE : LEVELS[st.upgrade.to]) : null);

export const houseLook = st => (st.brick ? '3b' : st.level ?? 1);              // qué dibujo de casa le toca (render/houses.js)

// ---- la orilla ----
const pitAt = (grid, x, y) => (grid.clayPits ?? []).find(q => q.x === x && q.y === y);
export function muddy(grid, x, y) {
  if (!grid.inside(x, y) || !grid.passable(x, y, false)) return false;
  const i = y * grid.w + x;
  return !grid.tree[i] && !grid.bush[i] && !grid.farm[i] && !grid.built[i] && !grid.plan[i] && !grid.road?.[i] && !grid.ore?.[i] && !grid.herb?.[i] && !grid.basalt?.[i]
    && (pitAt(grid, x, y)?.n ?? 0) < PIT_LOADS && !(grid.burrows ?? []).some(b => Math.abs(b.x - x) < 2 && Math.abs(b.y - y) < 2) && !!drinkableNear(grid, x, y);
}
// Orillas con barro cerca del pueblo, de la más cercana a la más lejana.
function shores(grid, [cx, cy]) {
  const out = [];
  for (let y = Math.floor(cy) - REACH; y <= cy + REACH; y++) for (let x = Math.floor(cx) - REACH; x <= cx + REACH; x++) if (muddy(grid, x, y)) out.push([x, y, Math.hypot(x - cx, y - cy)]);
  return out.sort((a, b) => a[2] - b[2]).slice(0, 12);
}
export function takeClay(grid, x, y, tick, v) {
  if (v?.clay) v.clay.since = tick;
  let q = pitAt(grid, x, y); if (!q) (grid.clayPits ??= []).push(q = { x, y, n: 0, at: tick });
  q.n++; q.at = tick; const i = y * grid.w + x; if (grid.flower?.[i]) { grid.flower[i] = 0; grid.nectar[i] = 0; }
}
// Una vez por tick, para todo el mapa: el agua trae barro nuevo a los pocitos, una palada por día.
export function silt(grid, tick) {
  if (tick % 200 || !grid.clayPits?.length) return;
  for (const q of grid.clayPits) if (tick - q.at > TPD) { q.n--; q.at = tick; }
  grid.clayPits = grid.clayPits.filter(q => q.n > 0 && grid.passable(q.x, q.y, false));
}

// ---- lo que decide el pueblo ----
const perishable = store => Object.keys(SPOIL).reduce((n, k) => n + countOf(store, k), 0);
export function potterySystem(w, grid, v, tick) {
  if (!v?.center || tick % 200 || v.storage == null) return;
  const store = w.get(v.storage, 'Inventory'); if (!store) return;
  const c = v.clay ??= { near: [], dry: {} }, people = [...w.query('Person', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0)).length;
  if (tick >= (c.lookAt ?? 0)) { c.near = shores(grid, v.center).map(([x, y]) => [x, y]); c.lookAt = tick + 1200; }
  const pots = countOf(store, 'pot') + countOf(store, 'rawpot'), jars = Math.min(Math.max(2, Math.ceil(people / 2)), Math.ceil(perishable(store) / POT_HOLDS) + 1);
  const up = v.upgrading != null && w.has(v.upgrading, 'Structure') ? w.get(v.upgrading, 'Structure').upgrade : null, bricks = countOf(store, 'brick') + countOf(store, 'rawbrick') + (up?.have.brick ?? 0);
  const houses = up?.brick || (v.huts ?? []).some(h => w.has(h, 'Structure') && (w.get(h, 'Structure').level ?? 1) === 2);   // ladrillos: cuando ya hay casas de madera para mejorar
  const potsShort = people >= 3 && pots < jars ? jars - pots : 0, bricksShort = people >= 6 && houses ? Math.max(0, BRICK_HOUSE.cost.brick - bricks) : 0;
  c.raw = potsShort ? 'rawpot' : bricksShort ? 'rawbrick' : null;
  c.want = Math.min(12, (potsShort ? 3 * potsShort : 0) + bricksShort);
  if (!c.want || countOf(store, 'clay') >= c.want) c.since = null; else c.since ??= tick;   // desde cuándo les falta: cuanto más esperan, más ganas de ir
  c.fire = ['rawpot', 'rawbrick'].find(k => countOf(store, k) >= (k === 'rawpot' ? 2 : 4) && tick - (c.dry[k] ?? 0) > DRY) ?? null;
}
// La receta de barro que conviene ahora, o null (desde wantedRecipe, en workshops.js).
export function wantedPottery(v, store) {
  const c = v?.clay; if (!c) return null;
  if (c.fire && countOf(store, c.fire) >= (c.fire === 'rawpot' ? 2 : 4) && countOf(store, 'wood') >= 4) return c.fire === 'rawpot' ? 'pot' : 'brick';
  if (c.raw && countOf(store, 'clay') >= (c.raw === 'rawpot' ? 3 : 4)) return c.raw;
  return null;
}
// Terminó una hornada o una pieza: lo que hizo empieza a secarse, y de lo que salió del fuego alguna se rajó. Devuelve cuántas quedaron sanas.
export function potteryOut(v, item, n, tick, rng) {
  if (item === 'rawpot' || item === 'rawbrick') { ((v.clay ??= { near: [], dry: {} }).dry)[item] = tick; return n; }
  if (item !== 'pot' && item !== 'brick') return n;
  let ok = 0; for (let k = 0; k < n; k++) if (rng() >= CRACK) ok++;
  if (v.clay) v.clay.fire = null;
  if (item === 'pot' && ok && !v.clay?.first) { (v.clay ??= { near: [], dry: {} }).first = 1; (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: 'Cocieron sus primeras vasijas de barro: la comida guardada les va a durar más' }); }
  return ok;
}

// ---- las vasijas en el almacén ----
// Cuánto se frena lo que se echa a perder: 1, nada; 0,35, si toda la comida entra en vasijas. Una vez por día alguna se rompe.
export function potsKeep(store) {
  const pots = countOf(store, 'pot'), food = perishable(store); if (!pots || !food) return 1;
  return 1 - 0.65 * Math.min(1, pots * POT_HOLDS / food);
}
export function breakPots(store, rng = Math.random) { const n = countOf(store, 'pot'); let gone = 0; for (let k = 0; k < n; k++) if (rng() < BREAK) gone++; if (gone) store.items.pot = n - gone; }

// ---- las ganas de ir a buscar barro (desde ai/utility.js) ----
export function clayScore(ctx, e, { job, store, inv, lowStock }) {
  const c = ctx.village?.clay; if (job === 'DigClay') return ctx.w.get(e, 'Brain').job.phase === 'dig' ? 0.6 : 0.48;   // ya llegó: termina de cavar
  if (!ctx.village?.rooted || !c?.want || !c.near?.length || lowStock || countOf(store, 'clay') + countOf(inv, 'clay') >= c.want) return 0;
  for (const o of ctx.w.query('Person', 'Brain')) if (o !== e && ctx.w.get(o, 'Brain').job?.type === 'DigClay' && (ctx.w.get(o, 'Home')?.village ?? 0) === (ctx.village.id ?? 0)) return 0;   // va uno solo por vez
  return 0.32 + Math.min(0.2, (ctx.tick - (c.since ?? ctx.tick)) / TPD * 0.15);                                                                           // como ir a buscar lo que falta
}
