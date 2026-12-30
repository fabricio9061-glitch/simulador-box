// Necesidades de los aldeanos además de comer, dormir y el estrés: sed, higiene, diversión y, en la tierra nevada, calor.
// Needs.thirst / clean / fun / warm van de 0 a 1. La sed la baja needsSystem (como a los animales); el resto, este sistema.
// Cada aldea cava un pozo junto al almacén: ahí se toma agua y se lava la gente (si pueden, prefieren bañarse en un lago).
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf, take } from '../entities/inventory.js';
import { canPile } from './stockpile.js';
import { drawnBox } from './drawn-room.js';
import { roomToBuild } from './build-room.js?v=681';
const WELL_ART = drawnBox({ kind: 'well' });
import { rockIn } from './ground.js';
import { drinkableNear } from './lakes.js';
import { bigKind } from './build.js';
import { plazaFire } from './commons.js';
import { coldFor } from './frost.js';
import { isleAt } from './ice-isle.js';

// Trabajos que ensucian más.
const DIRTY = new Set(['Mine', 'MineIron', 'MineGold', 'MineObsidian', 'MineCoal', 'DigClay', 'Butcher', 'Farm', 'Chop', 'Uproot', 'Build', 'Upgrade', 'Mend', 'LendHand', 'HuntGame', 'Flense', 'WhaleHunt', 'Extinguish', 'Tame']);
// Lo que no cansa la cabeza: descansar, divertirse, comer, cuidarse.
const RESTFUL = new Set(['Leisure', 'Rest', 'EatStored', 'DrinkWater', 'Bathe', 'WarmUp', 'SickBed', 'Mourn', 'Wander', 'Council', 'MakeUp']);
const K = 20 / TICKS_PER_DAY;

export function humanNeedsSystem(w, grid, villages, tick) {
  if (tick % 20) return;
  const snow = grid.weather === 'rain';                                 // en la tierra nevada, cuando llueve en el resto, nieva
  const byId = []; for (const v of villages) byId[v.id ?? 0] = v;
  for (const e of w.query('Person', 'Needs', 'Health')) {
    const n = w.get(e, 'Needs'), b = w.get(e, 'Brain'), job = b?.job?.type, young = lifeStage(w, e) === 'young', awake = !b?.asleep;
    // Agua al paso: junto al pozo, al almacén (tinajas) o pescando en la orilla de un lago, toman un trago sin hacer un viaje.
    if ((n.thirst ?? 1) < 0.9 && awake && nearWater(w, grid, e, byId[w.get(e, 'Home')?.village ?? 0])) n.thirst = Math.min(1, (n.thirst ?? 1) + 0.08);
    if (awake && (n.thirst ?? 1) < 0.55 && onIce(w, grid, e)) { n.thirst = Math.min(1, n.thirst + 0.2); n.warm = Math.max(0, (n.warm ?? 1) - 0.05); b.snowAt = tick; }   // en el hielo, sin lámpara que derrita nieve, la come: saca la sed y enfría
    // Higiene: baja de a poco; mucho más trabajando en la mina, el campo o carneando.
    if (awake) n.clean = Math.max(0, (n.clean ?? 1) - K / 4.5 * (DIRTY.has(job) ? 1.5 : 1) * (young ? 1.3 : 1));
    // Diversión: el trabajo la gasta; los chicos se aburren antes.
    if (awake && !RESTFUL.has(job)) n.fun = Math.max(0, (n.fun ?? 1) - K / (young ? 1.1 : 1.7));
    // Calor: en la tierra nevada, afuera se enfría (más si nieva); junto al fuego o en una casa con el hogar prendido, se calienta.
    if (!coldFor(w, grid, e)) { if ((n.warm ?? 1) < 1) n.warm = Math.min(1, n.warm + 0.02); continue; }
    const coat = wearCoat(w, e, byId[w.get(e, 'Home')?.village ?? 0], tick);   // abrigo de cuero, plumón o lana (de lo que dan los animales)
    const heat = heatAt(w, e, byId[w.get(e, 'Home')?.village ?? 0]);
    if (heat) n.warm = Math.min(1, (n.warm ?? 1) + 0.06 * heat);
    else n.warm = Math.max(0, (n.warm ?? 1) - (snow ? 0.014 : 0.009) * (young ? 1.3 : 1) * (coat ? 0.4 : 1));
    if (n.warm === 0) { const hp = w.get(e, 'Health'); hp.hp -= hp.max * 0.0015; if (hp.hp <= 0) hp.cause = 'frío'; }
  }
}

// En la tierra nevada, el que no tiene abrigo se pone uno del almacén al pasar (le dura unos 50 días).
const COAT_DAYS = 50;
function wearCoat(w, e, v, tick) {
  const c = w.get(e, 'Coat');
  if (c) { if (tick < c.until) return true; w.remove(e, 'Coat'); }
  const st = v?.storage, p = w.get(e, 'Position'), q = st != null && w.get(st, 'Position');
  if (!q || Math.hypot(q.x - p.x, q.y - p.y) > 3) return false;
  const inv = w.get(st, 'Inventory');
  if (!inv || !take(inv, 'coat', 1)) return false;
  w.add(e, 'Coat', { until: tick + COAT_DAYS * TICKS_PER_DAY });
  return true;
}

// ¿Tiene agua a mano? Pozo o almacén a menos de 2,5 casillas, o un lago de agua dulce al lado.
const onIce = (w, grid, e) => { const p = w.get(e, 'Position'); return isleAt(grid, p.x, p.y); };
function nearWater(w, grid, e, v) {
  const p = w.get(e, 'Position');
  if (onIce(w, grid, e)) return (v?.huts ?? []).some(h => { const s = w.get(h, 'Structure'), q = s?.igloo && s.lit && w.get(h, 'Position'); return q && Math.hypot(q.x - p.x, q.y - p.y) < 2.6; });   // nieve derretida en la lámpara
  if (v?.race === 'alien' && v.huts.some(h => { const q = w.get(h, 'Structure')?.pod && w.get(h, 'Position'); return q && Math.hypot(q.x - p.x, q.y - p.y) < 2.6; })) return true;   // el rocío de la vaina
  // (en la boca del túnel de los enanos también: el agua se junta en la galería, como en toda mina)
  for (const s of [v?.well, v?.storage]) {
    if (s == null || !w.has(s, 'Position')) continue;
    const q = w.get(s, 'Position');
    if (Math.abs(q.x - p.x) < 2.5 && Math.abs(q.y - p.y) < 2.5) return true;
  }
  return !!grid.lakes && !!drinkableNear(grid, Math.floor(p.x), Math.floor(p.y));
}

// Calor que recibe ahora (0 = ninguno): su casa con el hogar encendido, el fuego del campamento o del almacén.
export function heatAt(w, e, v) {
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), hut = w.get(e, 'Home')?.hut;
  const st = hut != null && w.has(hut, 'Structure') ? w.get(hut, 'Structure') : null;
  if (b?.inTavern) return 1;                                              // en la taberna arde la chimenea
  if (b?.inside) return st?.igloo ? (st.lit ? 1.2 : 0.7) : st?.lit ? 1 : 0.3;                                // adentro de casa, aunque esté fría, no hay viento
  if (st?.lit) { const q = w.get(hut, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 2) return 0.7; }
  const f = v && fireOf(w, v);
  if (f && Math.hypot(f[0] - p.x, f[1] - p.y) < 3.5) return 1;
  return 0;
}
// El fuego de la aldea: el fogón de la plaza si está prendido, la fogata del campamento, o el del almacén si queda leña. [x, y] o null.
export function fireOf(w, v) {
  const plaza = plazaFire(w, v);
  if (plaza) return plaza;
  if (v?.storage == null || !w.has(v.storage, 'Structure')) return null;
  const st = w.get(v.storage, 'Structure'), p = w.get(v.storage, 'Position');
  if (st.kind === 'camp' || (st.kind === 'storage' && countOf(w.get(v.storage, 'Inventory'), 'wood') > 0)) return [p.x, p.y];
  return null;
}

// Pozo: cada aldea con campamento o almacén, al menos 3 habitantes y material (6 de madera y 2 de piedra, o 10 de
// madera) cava uno cerca. Si se pierde (lava, borrado), cava otro.
export function wellSystem(w, grid, villages, tick) {
  if (tick % 100) return;
  for (const v of villages) {
    if (v.storage == null || !w.has(v.storage, 'Position')) continue;
    if (v.well != null && w.has(v.well, 'Structure')) continue;
    const st = w.get(v.storage, 'Structure'), inv = w.get(v.storage, 'Inventory');
    if (st?.kind === 'stash') continue;                                 // recién llegados: primero el campamento, el pozo después
    let people = 0;
    for (const e of w.query('Person', 'Home')) if ((w.get(e, 'Home').village ?? 0) === (v.id ?? 0)) people++;
    if (people < 3 || (inv?.items?.wood ?? 0) < 6 || (inv?.items?.stone ?? 0) < 2 && (inv?.items?.wood ?? 0) < 10) continue;   // hace falta gente y material
    const [cx, cy] = v.center ?? (() => { const p = w.get(v.storage, 'Position'); return [Math.floor(p.x), Math.floor(p.y)]; })();
    const big = bigStructures(w);
    let at = null, best = Infinity;
    for (let dy = -10; dy <= 10; dy++) for (let dx = -10; dx <= 10; dx++) {
      const x = cx + dx, y = cy + dy, d = Math.hypot(dx, dy);
      let by = 0;                                                         // cosas pegadas: su dibujo se encimaría con el pozo
      for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) { const j = (y + oy) * grid.w + x + ox; if (grid.inside(x + ox, y + oy) && (grid.tree[j] || grid.bush[j] || grid.ore?.[j])) by += 4; }
      if ((grid.anthills ?? []).some(a => !a.dead && Math.abs(a.x - x) < 3 && Math.abs(a.y - y) < 3)) by += 6;
      if ((grid.burrows ?? []).some(b => Math.abs(b.x - x) < 2 && Math.abs(b.y - y) < 2)) by += 12;   // ni encima de una madriguera
      const score = d + by + (dy > 0 ? 0 : 3);                               // mejor delante (al sur) del almacén, en la plaza
      if (d < 3.5 || score >= best) continue;
      if ((grid.saveSpots ?? []).some(q => Math.abs(q[0] - x) < 3 && Math.abs(q[1] - y) < 3) || !canPile(grid, x, y) || grid.tree?.[y * grid.w + x] || !openAround(grid, x, y) || rockIn(grid, x, y, [-1, 1, -2, 0]) || oreUnder(grid, x, y) || !clearOf(grid, big, x, y) || !roomToBuild(grid, x, y, WELL_ART)) continue;
      at = [x, y]; best = score;
    }
    if (!at) continue;
    const e = w.create();
    w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
    w.add(e, 'Structure', { kind: 'well', name: 'Pozo', owners: [], beds: 0, village: v.id ?? 0 });
    grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion = (grid.buildVersion ?? 0) + 1;
    v.well = e;
    if ((inv.items.stone ?? 0) >= 2) { inv.items.stone -= 2; inv.items.wood -= 6; } else inv.items.wood -= 10;   // ladrillos o tablas para el brocal
    (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: 'Cavaron un pozo de agua junto al almacén' });
  }
}
// Edificios grandes (casas, almacén, talleres): su dibujo ocupa unas 4 casillas de ancho y 4 de alto.
const SMALL = new Set(['pile', 'memorial', 'stash', 'well', 'dock']);
function bigStructures(w) {
  const out = [];
  for (const e of w.query('Structure', 'Position')) { const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); out.push([p.x - 0.5, p.y - 0.5, !SMALL.has(st.kind) || st.hall]); }
  return out;
}
// Lejos del dibujo de cualquier edificio y de las obras grandes planeadas (no queda pegado a una casa).
function clearOf(grid, list, x, y) {
  for (const [sx, sy, big] of list) {
    const dx = Math.abs(sx - x), dy = y - sy;
    if (big ? dx < 4 && dy > -5 && dy < 4 : dx < 2 && Math.abs(dy) < 2) return false;
  }
  for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const tx = x + dx, ty = y + dy;
    if (grid.inside(tx, ty) && bigKind(grid.plan?.[ty * grid.w + tx] ?? 0)) return false;
  }
  return true;
}
// Una piedra o un mineral bajo el dibujo del pozo: se busca otro lugar (la regla «nada encimado»).
function oreUnder(grid, x, y) {
  for (let dy = -2; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(x + dx, y + dy) && grid.ore?.[(y + dy) * grid.w + x + dx]) return true;
  return false;
}
// Que el pozo no tape un paso: las 8 casillas de alrededor libres.
function openAround(grid, x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    if (!dx && !dy) continue;
    const tx = x + dx, ty = y + dy;
    if (!grid.passable(tx, ty) || grid.blocked[ty * grid.w + tx] || grid.plan?.[ty * grid.w + tx] || grid.farm?.[ty * grid.w + tx]) return false;
  }
  return true;
}
export const wellOf = (w, v) => v?.well != null && w.has(v.well, 'Structure') ? v.well : null;

// Para la ficha: qué le falta.
export function needsText(n, female = false) {
  const t = [];
  if ((n.thirst ?? 1) < 0.3) t.push('tiene sed');
  if ((n.clean ?? 1) < 0.25) t.push('necesita lavarse');
  if ((n.fun ?? 1) < 0.25) t.push(`está ${female ? 'aburrida' : 'aburrido'} de tanto trabajar`);
  if ((n.warm ?? 1) < 0.3) t.push('tiene frío');
  if (!t.length) return '';
  const txt = t.join(', ');
  return txt[0].toUpperCase() + txt.slice(1) + '.';
}
