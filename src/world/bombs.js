// Lo que cae del cielo por mano del jugador (pestaña Divinidad): dinamita, bomba, bomba gigante, meteorito y lluvia de meteoritos.
// Primero cae (grid.falling: se ve venir y los que están cerca corren; no se guarda) y después explota (explode). Una explosión:
// · lastima según lo lejos que estaba cada uno. Mata en el medio; más afuera golpea, chamusca y hace volar (el «aloft» de powers.js).
//   A los que están bajo tierra no les llega, salvo que el pozo se abra justo ahí. Adentro de una casa duele la mitad.
// · voltea árboles, casas y cercas, prende lo que puede arder en el borde y deja un cráter (grid.craters) que tarda días en taparse.
//   La gente vuelve a trazar lo que perdió. El castillo, el almacén y el campamento quedan en pie, pero pierden la mitad de lo guardado.
// · en el agua levanta una columna y mata peces, sin cráter. El hielo se raja, se parte o se hace añicos (ice-break.js).
// El meteorito trae hierro: queda una veta en el medio, y de ahí lo pueden picar.
// La bomba gigante, además, deja la tierra radiactiva (radiation.js).
// La nave nodriza y los platillos que se caen también chocan acá ('madre' y 'plato', ship-harm.js), y dejan sus restos.
// El dibujo está en render/blasts.js (lo que cae y la explosión) y render/diggings.js (el cráter). grid.blasts es solo para eso y el sonido.
import { mineFall } from './mine-fall.js';
import { blastIce, breakIsle } from './ice-break.js?v=923';
import { isleAt } from './ice-isle.js';
import { leaveNest } from './fish-ways.js';
import { isRace } from './race-remains.js';
import { leaveRuin, stub } from './ruins.js?v=923';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { BUILD, demolish, placePlan } from './build.js';
import { FARM } from './farm.js';
import { ORE, ORE_HITS } from './ores.js';
import { cutTree, treeAt, SAPLING_TICKS } from './trees.js';
import { structures, fuelAt, ignite } from './fire.js';
import { singe } from './sear.js';
import { die, scared } from './critter-mind.js';
import { remember } from '../ai/mind.js';
import { GOOD_NAMES } from '../data/harvest.js';
import { onRock, onCave } from './ground.js';
import { tileAt, wetAt } from './anywhere.js';
import { fling } from './powers.js?v=923';
import { irradiate, giveDose } from './radiation.js?v=923';
import { leaveWreck } from './ship-harm.js?v=923';
import { wreckOctoDens } from './octopus.js?v=923';

// r: hasta dónde llega el golpe; hole: radio del cráter; fall: ticks que tarda en llegar; fire: cuánto prende en el borde.
export const BOMBS = {
  dynamite: { r: 2.4, hole: 0.95, fall: 28, fire: 0.12, cause: 'explosión', the: 'La dinamita', hear: 9 },
  bomb: { r: 4.6, hole: 1.9, fall: 26, fire: 0.3, cause: 'explosión', the: 'La bomba', hear: 15 },
  nuke: { r: 17, hole: 5.2, fall: 46, fire: 0.22, cause: 'explosión', the: 'La bomba gigante', hear: 34, rad: 15 },
  meteor: { r: 4.8, hole: 2.1, fall: 24, fire: 0.45, cause: 'meteorito', the: 'El meteorito', hear: 16, iron: true },
  shard: { r: 2.6, hole: 1.05, fall: 22, fire: 0.35, cause: 'meteorito', the: 'La lluvia de meteoritos', hear: 9 },
  plato: { r: 2.6, hole: 1.25, fall: 1, fire: 0.3, cause: 'explosión', the: 'El platillo', hear: 11, wreck: true },
  madre: { r: 5.8, hole: 3.1, fall: 1, fire: 0.4, cause: 'explosión', the: 'La nave nodriza', hear: 22, wreck: true },
};
const WOODEN = new Set([BUILD.FENCE, BUILD.GATE, BUILD.PALISADE, BUILD.TROUGH, BUILD.MANGER]), KEEP = new Set(['storage', 'stash', 'camp']);
const REBUILD = { hut: BUILD.HUT, mill: BUILD.MILL, healer: BUILD.HEALER, granary: BUILD.GRANARY, barracks: BUILD.BARRACKS, apiary: BUILD.APIARY, tavern: BUILD.TAVERN, press: BUILD.PRESS, lookout: BUILD.LOOKOUT, rack: BUILD.RACK, market: BUILD.MARKET, smithy: BUILD.SMITHY };
const MAX_CRATERS = 60;
const craterLife = c => (5 + c.r * 7) * TICKS_PER_DAY;

// ---- caer ----
export function drop(grid, kind, x, y, tick, rng = Math.random) {
  const list = grid.falling ??= [];
  const add = (k, X, Y, wait) => { if (grid.inside(Math.floor(X), Math.floor(Y))) list.push({ k, x: X, y: Y, born: tick + wait, hit: tick + wait + BOMBS[k].fall, seed: Math.floor(rng() * 9999) }); };
  if (kind !== 'shower') { add(kind, x, y, 0); return; }
  add('shard', x, y, 0);
  for (let n = 0; n < 13; n++) { const a = rng() * Math.PI * 2, d = 2 + Math.sqrt(rng()) * 12; add(n % 6 === 5 ? 'meteor' : 'shard', x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, 6 + n * 9 + Math.floor(rng() * 9)); }
}
// Un paso. Devuelve { news, destroyed, land } si algo explotó. land: cambió el suelo (quedó radiactivo).
export function bombsTick(w, grid, rng, tick) {
  if (grid.craters && (!grid.craterAt || tick % 100 === 0)) tendCraters(grid, tick);
  const list = grid.falling;
  if (!list?.length) return null;
  const now = list.filter(f => tick >= f.hit);
  if (!now.length) return null;
  grid.falling = list.filter(f => tick < f.hit);
  const res = { news: [], destroyed: false, land: false };
  for (const f of now) { explode(w, grid, rng, tick, f.x, f.y, f.k, res); if (BOMBS[f.k].wreck) leaveWreck(grid, f, tick); }
  return res;
}

// ---- explotar ----
export function explode(w, grid, rng, tick, x, y, kind, res = { news: [], destroyed: false, land: false }) {
  const S = BOMBS[kind], i = tileAt(grid, x, y);
  if (i < 0) return res;
  const wet = wetAt(grid, i), count = { dead: 0, people: 0 };
  (grid.blasts ??= []).push({ k: kind, x, y, r: S.r, wet, t: null, seed: Math.floor(rng() * 9999) });   // lo dibuja render/blasts.js y suena en audio/life.js
  if (grid.blasts.length > 24) grid.blasts.shift();
  if (grid.nave && !S.wreck) (grid.nave.blows ??= []).push({ k: kind, x, y });                            // si la nave nodriza está cerca, le llega (ship-harm.js)
  grid.boom = { x, y, until: tick + (kind === 'nuke' ? 160 : 60), r: S.hear, k: S.cause };               // los que lo oyeron salen corriendo (tornado.js)
  hurtAll(w, grid, rng, tick, x, y, S, kind, count);
  wreck(w, grid, rng, tick, x, y, S, kind, wet, res);
  const ice = isleAt(grid, x, y); if (breakIsle(grid, rng, tick, x, y, S)) res.land = true;   // en la isla de hielo no hay cráter: queda el agua
  if (wet || ice) for (let k = 0; k < 5; k++) burst(x + (rng() - 0.5) * S.r * 0.5, y + (rng() - 0.5), k % 2 ? 'steam' : 'splash');
  else { for (let k = 0; k < 4; k++) burst(x + (rng() - 0.5) * S.hole, y, k % 2 ? 'soil' : 'stone'); if (!grid.built[i] && !grid.blocked[i]) openCrater(grid, x, y, S, kind, tick); }
  grid.treeVersion++;                                                     // las matas de adentro también se fueron (harvest.js rehace su lista)
  if (S.iron && !wet && !ice) iron(grid, i);
  if (S.rad) { irradiate(grid, x, y, S.rad, tick); res.land = true; }
  const who = count.people ? ` y ${count.people === 1 ? 'mató a una persona' : `mató a ${count.people} personas`}` : '';
  if (kind === 'nuke') res.news.push(`Explotó una bomba gigante${who}: ${res.ice > 2 && wet ? `rompió ${res.ice} pedazos de hielo` : 'la tierra quedó radiactiva'}`);
  else if (who) res.news.push(`${S.the} cayó${who}`);
  res.dead = (res.dead ?? 0) + count.dead;
  return res;
}

function hurtAll(w, grid, rng, tick, x, y, S, kind, count) {
  const big = kind === 'nuke', R = S.r, core = S.hole * 1.15;
  const harm = d => (d > R ? 0 : d < core ? 1.2 : (big ? 1.2 : 0.95) * (1 - (d - core) / (R - core)) ** (big ? 0.6 : 1.2) * (0.6 + rng() * 0.7));
  const push = (o, p, d) => { const k = 1 - d / R, a = Math.atan2(p.y - y, p.x - x) + (rng() - 0.5) * 0.4, v = 0.05 + 0.2 * k; fling(w, grid, o, Math.cos(a) * v, Math.sin(a) * v * 0.7, 0.1 + 0.22 * k); };
  for (const e of [...w.query('Health', 'Position', 'Species')]) {
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - x, p.y - y);
    if (d > S.hear || !w.has(e, 'Mover')) continue;
    const b = w.get(e, 'Brain'), H = w.get(e, 'Health'), under = b?.inDen;
    if (b && !under) { b.asleep = false; b.nextThink = tick; remember(b, 'danger', x, y, tick, d < R ? 1 : 0.5); }
    if (big && d < R * 1.25) giveDose(H, (1 - d / (R * 1.25)) * (under || b?.inside ? 0.35 : 0.9));
    let k = under ? (d < S.hole * 0.8 ? 1.2 : 0) : harm(d) * (b?.inside ? 0.5 : 1); if (!k) continue;
    H.hp -= H.max * k; singe(H, tick, Math.min(0.9, k), wetAt(grid, tileAt(grid, p.x, p.y)) ? 0 : 30);
    if (H.hp <= 0) { H.cause = S.cause; count.dead++; if (w.has(e, 'Person')) count.people++; }
    else { H.cause = S.cause; if (k > 0.12 && !b?.inside && !under) push({ e }, p, d); if (k > 0.6) w.add(e, 'OnFire', { until: tick + 40 }); }
  }
  for (const c of grid.critters ?? []) {
    const d = Math.hypot(c.x - x, c.y - y);
    if (d > S.hear || c.gone || c.away || c.k === 'ring' || c.k === 'stranded' || c.k === 'fish') continue;
    const under = c.s === 'hib' || c.s === 'hole' || c.s === 'under' || (c.k === 'bat' && c.s === 'roost');
    if (big && d < R * 1.25 && !under) giveDose(c, (1 - d / (R * 1.25)) * 0.9);
    const k = under ? (d < S.hole * 0.8 && c.k !== 'bat' ? 1.2 : 0) : harm(d) * (c.k === 'whale' && !big ? 0.3 : (c.z ?? 0) > 1.5 && !big ? 0.6 : 1);
    if (!k) { if (!under && c.mi) scared(c, x, y, tick, null, 0.5); continue; }
    c.vh = Math.max(0, (c.vh ?? 1) - k); singe(c, tick, Math.min(0.9, k), wetAt(grid, tileAt(grid, c.x, c.y)) ? 0 : 30);   // en el agua no arde
    if (c.vh <= 0) { die(c, S.cause); count.dead++; continue; }
    if (c.mi) scared(c, x, y, tick, null, 1);
    if (k > 0.12 && c.k !== 'whale' && c.k !== 'shark' && c.k !== 'orca' && c.k !== 'krill' && !(c.s === 'carried')) push({ c }, c, d);
  }
  for (const b of grid.bugs ?? []) if (!b.gone && b.s !== 'in' && Math.hypot(b.x - x, b.y - y) < R * 0.75) die(b, S.cause);
  if (grid.lakes) {                                                       // los peces que no se ven: los que estaban en esa parte del agua
    const L = grid.lakes[grid.lakeId?.[tileAt(grid, x, y)]];
    if (L && !L.sea && L.fish > 0) L.fish *= 1 - Math.min(0.9, R * R * 2 / Math.max(6, L.tiles?.length ?? 30));
  }
}

const zero = (grid, list, arr, i) => { arr[i] = 0; const k = grid[list].indexOf(i); if (k >= 0) grid[list].splice(k, 1); };
// Lo que rompe. Adentro del cráter no queda nada; alrededor caen los árboles y lo de madera, y el pasto se quema.
function wreck(w, grid, rng, tick, x, y, S, kind, wet, res) {
  const R = S.r, big = kind === 'nuke', W = grid.w, sAt = structures(w, grid), hit = new Set(), hole = wet ? 0 : S.hole;
  if (grid.fire) grid.burnt ??= new Uint8Array(W * grid.h);
  for (let ty = Math.max(0, Math.floor(y - R)); ty <= Math.min(grid.h - 1, Math.ceil(y + R)); ty++) for (let tx = Math.max(0, Math.floor(x - R)); tx <= Math.min(W - 1, Math.ceil(x + R)); tx++) {
    const i = ty * W + tx, d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y) + (hash(tx, ty, 71) - 0.5) * Math.min(2.4, R * 0.3), k = 1 - d / R;
    if (k <= 0) continue;
    const s = sAt.get(i), inside = d < hole;
    if (s && !hit.has(s.e) && w.has(s.e, 'Structure')) {
      const near = Math.hypot(s.ax + 0.5 - x, s.ay - y), q = 1 - near / R, tough = s.st.hall || KEEP.has(s.st.kind) ? 9 : s.stone ? 0.6 : 0.35;
      if (q > 0) { hit.add(s.e); if (tough > 1) rob(w, s, tick, q, S, res); else if (near < S.hole * 1.3 || q > tough * (0.7 + rng() * 0.6)) topple(w, grid, s, S, big, res); }
    }
    if (grid.built[i] === BUILD.BRIDGE && rng() < 0.3 + k) { grid.built[i] = BUILD.NONE; grid.buildVersion++; burst(tx + 0.5, ty + 0.4, 'wood'); }   // (bridge.js lo vuelve a marcar)
    if (wetAt(grid, i)) continue;
    if (inside) { scour(grid, i); continue; }
    if (k < 0.12 && !big) continue;
    if (grid.tree[i] && rng() < 0.25 + k * 1.1) {
      const pine = treeAt(grid, i)?.[0] === 'pine'; cutTree(grid, i, tick, big ? 16 : 12);
      (grid.snag ??= new Uint8Array(W * grid.h))[i] = pine ? 1 : 2; if (grid.burnt) grid.burnt[i] = 60;
      burst(tx + 0.5, ty, 'leaf'); burst(tx + 0.5, ty, 'wood');
    }
    if (WOODEN.has(grid.built[i]) || (grid.built[i] === BUILD.WALL && k > 0.5)) {
      if (rng() < 0.3 + k) { const b = grid.built[i]; grid.built[i] = BUILD.NONE; grid.buildVersion++; burst(tx + 0.5, ty + 0.4, 'wood'); stub(grid, i, b, 'blast', grid.tickNow ?? 0); if (!big && !S.wreck && !(grid.terr?.[i] < 0)) placePlan(grid, tx, ty, b, Math.max(0, grid.terr?.[i] ?? 0)); }
    }
    if (grid.farm[i] >= FARM.SOWN && rng() < 0.35 + k) { grid.farm[i] = FARM.ZONED; grid.growth[i] = 0; }
    if (grid.bush?.[i] && rng() < 0.4 + k) grid.berries[i] = 0;
    if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; }
    grid.grass[i] *= Math.max(0, 0.8 - k * 1.4);
    if (grid.burnt && !onRock(grid, tx, ty) && (!big || k > 0.42 + hash(tx >> 1, ty >> 1, 72) * 0.5)) grid.burnt[i] = Math.max(grid.burnt[i], Math.round(Math.min(60, k * (big ? 45 : 95))));   // pasto chamuscado (la gigante, solo cerca: lo demás es tierra gris)
    if (rng() < S.fire * (1 - k) && k < 0.75) { const f = fuelAt(grid, i, tick, sAt); if (f && f !== 'house' && f !== 'stone') ignite(grid, i, tick, f); }
  }
  const at = (o, r) => Math.hypot(Math.floor(o.x) + 0.5 - x, Math.floor(o.y) + 0.5 - y) < r;
  for (const h of grid.hives ?? []) if (!h.dead && !h.kept && at(h, R * 0.7)) h.dead = true;
  for (const a of grid.anthills ?? []) if (!a.dead && at(a, S.hole * 1.2)) a.dead = true;
  for (const o of grid.bearDens ?? []) if (o.cave == null && at(o, S.hole * 1.5)) o.dmg = 1;
  if (!wet) for (const m of [...grid.coalMines ?? []]) {                  // la boca de una mina de carbón: se hunde o se le caen los puntales
    const d = Math.hypot(m.x + 0.5 - x, m.y + 0.5 - y), said = d < R ? mineFall(w, grid, m, 1.1 * (1 - d / R), tick, S.the, { gone: d < S.hole + 0.5 }) : null;
    if (said) res.news.push(said);
  }
  wreckNests(w, grid, tick, x, y, S, wet);
  res.ice = (res.ice ?? 0) + blastIce(grid, rng, tick, x, y, S);
}
// Los nidos. Los de afuera (huevos entre el pasto) los rompe el golpe aunque estén un poco lejos; los enterrados y la cueva del
// cangrejo, que es pura arena, se desmoronan cerca. El que se salva se queda sin nido y lo hace de nuevo en otro lado.
function wreckNests(w, grid, tick, x, y, S, wet) {
  const near = (X, Y, r) => Math.hypot(X - x, Y - y) < r, open = S.r * 0.6, sand = Math.max(S.hole * 1.3, S.r * 0.5), cs = grid.critterState;
  for (const c of grid.critters ?? []) {
    if (c.gone) continue;
    if (c.k === 'crab' || ((c.k === 'scorpion' || c.k === 'mole' || c.k === 'squirrel' || c.k === 'hedgehog' || c.k === 'chameleon' || c.k === 'lizard') && !c.mom)) {
      if (c.home == null || !near(c.home % grid.w + 0.5, ((c.home / grid.w) | 0) + 0.6, sand)) continue;
      c.home = c.site = null; c.plug = false; c.next = null; if (!c.aloft) c.s = 'walk';   // el que estaba adentro queda al aire; cava otra en shore-life.js
    } else if (c.k === 'duck') {
      if (!(c.eggs > 0) || c.nx == null || !near(c.nx, c.ny, open)) continue;
      c.lost = { at: tick, x: Math.round(c.nx * 10) / 10, y: Math.round(c.ny * 10) / 10, stage: c.hatch > c.laid ? Math.round(Math.min(1, (tick - c.laid) / (c.hatch - c.laid)) * 100) / 100 : 0, by: 'explosión' };
      c.eggs = 0;
    } else if (c.k === 'pfish') { if (c.bx != null && near(c.bx, c.by, open)) leaveNest(c); }   // el círculo del pez globo, el hoyito del pez sol
    else if (c.k === 'caiman') { if (c.nest && !c.nest.done && near(c.nest.x, c.nest.y, open)) c.nest = null; }
    else if (c.eggs && c.home >= 0) {                                     // águila, búho, garza y buitre: los huevos caen con el árbol, o con el golpe
      if (near(c.home % grid.w + 0.5, ((c.home / grid.w) | 0) + 0.5, S.hole * 1.3) || (c.k !== 'vulture' && !grid.tree[c.home])) c.eggs = null;
    }
  }
  for (const e of [...w.query('Egg', 'Position')]) { const p = w.get(e, 'Position'); if (near(p.x, p.y, open)) w.destroy(e); }
  for (const list of [cs?.turtleNests, cs?.tortNests]) for (let k = (list?.length ?? 0) - 1; k >= 0; k--) if (near(list[k].x, list[k].y, sand)) { list[k].n = 0; list[k].done = true; list.splice(k, 1); }
  if (wet) for (const lakes of [cs?.spawn, cs?.roe]) for (const id in lakes ?? {}) { lakes[id] = lakes[id].filter(s => !near(s.x, s.y, open)); if (!lakes[id].length) delete lakes[id]; }   // los huevos de rana y de pez, en el agua
  wreckOctoDens(grid, x, y, sand);                                        // la cueva del pulpo, en el fondo
  for (const k of ['sowNests', 'apeNests', 'filled']) if (grid[k]) grid[k] = grid[k].filter(o => !near(o.x + 0.5, o.y + 0.5, S.hole * 1.2));
  for (const o of grid.burrows ?? []) if (near(o.x + 0.5, o.y + 0.5, S.hole * 1.5)) o.dmg = Math.max(o.dmg ?? 0, 0.6);   // al borde: la boca se derrumba y hay que arreglarla
}
// El centro: no queda nada de lo que había. (Las madrigueras las cierra warren.js al ver el cráter.)
export function scour(grid, i) {
  demolish(grid, i % grid.w, (i / grid.w) | 0);
  if (grid.tree[i]) { grid.tree[i] = 0; grid.treeVersion++; }
  if (grid.treeCutUntil[i]) { grid.treeCutUntil[i] = 0; if (grid.snag) grid.snag[i] = 0; }
  grid.planted[i] = 0; grid.grass[i] = 0;
  if (grid.fire?.[i]) grid.fire[i] = 0;
  if (grid.burnt) grid.burnt[i] = 0;
  if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; }
  if (grid.herb?.[i]) { grid.herb[i] = 0; grid.fruit[i] = 0; }
  if (grid.bush?.[i]) { grid.berries[i] = 0; zero(grid, 'bushList', grid.bush, i); }
  if (grid.ore?.[i]) { zero(grid, 'oreList', grid.ore, i); grid.oreVersion++; }
  if (grid.road?.[i]) { grid.road[i] = 0; grid.wear[i] = 0; }
  if (grid.wrecks?.length) grid.wrecks = grid.wrecks.filter(o => Math.floor(o.y) * grid.w + Math.floor(o.x) !== i);
}
function rob(w, s, tick, q, S, res) {
  if (tick - (s.st.scorched ?? -1e9) < 200 || q < 0.25) return;
  s.st.scorched = tick;
  const inv = w.get(s.e, 'Inventory');
  for (const k of ['wood', 'wheat', 'berries', 'seeds', 'bread', 'hide', 'wool', 'meat', ...Object.keys(GOOD_NAMES)]) { const n = inv?.items?.[k] ?? 0; if (n >= 2) inv.items[k] -= Math.ceil(n * 0.5); }
  res.news.push(`${S.the} alcanzó ${s.st.hall ? 'el castillo' : s.st.kind === 'camp' ? 'el campamento' : 'el almacén'}: se perdió la mitad de lo guardado`);
}
export function topple(w, grid, s, S, big, res, how = 'blast') {
  const { st, ax, ay } = s, who = st.owners?.length ?? 0, i = ay * grid.w + ax;
  for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'); if (b.inside && (st.owners?.includes(e) || b.job?.tav === s.e)) { b.inside = false; b.inTavern = false; } }
  if (st.kind === 'plaza') for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(ax + dx, ay + dy) && grid.built[(ay + dy) * grid.w + ax + dx] === BUILD.PLAZA) demolish(grid, ax + dx, ay + dy);
  for (let k = 0; k < 4; k++) { burst(ax + Math.random(), ay - k * 0.5, 'wood'); burst(ax + Math.random(), ay - k * 0.4, 'dust'); }
  leaveRuin(w, grid, s.e, how, grid.tickNow ?? 0); w.destroy(s.e); grid.blocked[i] = 0; grid.buildVersion++; res.destroyed = true;
  res.homes = (res.homes ?? 0) + (st.kind === 'hut' ? 1 : 0); res.fell = (res.fell ?? 0) + 1; res.roofless = (res.roofless ?? 0) + who;
  if (!big && !S.wreck && !isRace(st) && !st.shop && REBUILD[st.kind] != null) placePlan(grid, ax, ay, REBUILD[st.kind], st.village ?? Math.max(0, grid.terr?.[i] ?? 0));   // la aldea la vuelve a levantar
}
function iron(grid, i) {
  if (!grid.ore || grid.ore[i] || grid.blocked[i] || onCave(grid, i % grid.w, (i / grid.w) | 0)) return;
  grid.ore[i] = ORE.IRON; grid.oreLeft[i] = ORE_HITS[ORE.IRON]; grid.oreList.push(i); grid.oreVersion++;
}

// ---- cráteres ----
// { x, y, r, at, k, seed, had, fill }. had: casillas que tenían árbol (vuelve a crecer al taparse); fill: las que alguien rellenó para construir.
function openCrater(grid, x, y, S, kind, tick) {
  const list = grid.craters ??= [], c = { x, y, r: S.hole, at: tick, k: kind, seed: Math.floor(hash(Math.floor(x * 8), Math.floor(y * 8), tick % 9973) * 9999), had: [], fill: [] };
  for (const i of tilesOf(grid, c)) if (!grid.cleared[i]) { grid.cleared[i] = 1; c.had.push(i); }
  list.push(c);
  if (list.length > MAX_CRATERS) heal(grid, list.shift(), tick);
  mark(grid);
}
function tilesOf(grid, c, k = 1, more = 0) {
  const out = [], R = c.r * k + more;
  for (let ty = Math.floor(c.y - R); ty <= c.y + R; ty++) for (let tx = Math.floor(c.x - R); tx <= c.x + R; tx++) if (grid.inside(tx, ty) && Math.hypot(tx + 0.5 - c.x, ty + 0.5 - c.y) < R) out.push(ty * grid.w + tx);
  return out;
}
export const craterAge = (c, tick) => (tick - c.at) / craterLife(c);     // de 0 (recién hecho) a 1 (tapado)
function mark(grid) {
  const m = grid.craterAt = new Uint8Array(grid.w * grid.h), tick = grid.tickNow ?? 0;
  for (const c of grid.craters) for (const i of tilesOf(grid, c, 1 - craterAge(c, tick) * 0.7, 0.45)) if (!c.fill.includes(i)) m[i] = 1;
}
function heal(grid, c, tick) { for (const i of c.had) if (!grid.built[i] && !grid.farm[i] && !grid.blocked[i]) { grid.cleared[i] = 0; if (treeAt(grid, i)) { grid.treeCutUntil[i] = tick + SAPLING_TICKS; grid.treeVersion++; } } }
function tendCraters(grid, tick) {
  for (const c of grid.craters) {
    for (const i of tilesOf(grid, c, 1.2)) {
      if (c.fill.includes(i) || !(grid.blocked[i] || grid.built[i] || grid.farm[i] >= FARM.TILLED || grid.road?.[i])) continue;
      const n = grid.blocked[i] ? 2 : 0;                                  // una casa necesita el suelo parejo alrededor
      for (let dy = -n; dy <= n; dy++) for (let dx = -n; dx <= n; dx++) { const j = i + dy * grid.w + dx; if (!c.fill.includes(j)) c.fill.push(j); }
    }
  }
  const old = grid.craters.filter(c => tick - c.at >= craterLife(c));
  for (const c of old) heal(grid, c, tick);
  if (old.length) grid.craters = grid.craters.filter(c => !old.includes(c));
  mark(grid);
}
export const craterNear = (grid, x, y) => (grid.craters ?? []).find(c => Math.hypot(c.x - x, c.y - y) < c.r && !c.fill.includes(Math.floor(y) * grid.w + Math.floor(x)));
