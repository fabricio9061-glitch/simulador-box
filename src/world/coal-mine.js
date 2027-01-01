// Las minas de carbón. El carbón corre por adentro de la sierra y asoma en algunas laderas como franjas negras (ORE.COAL, ores.js).
// A diferencia del hierro no se lo pica de afuera: el pueblo abre una boca al pie de la montaña y saca la veta por adentro.
// · grid.coalMines: { id, x, y, v, name, since, wood, prog, got, log }. x, y es la casilla de la boca; v, el pueblo. No es un edificio: la roca la
//   pinta el terreno (crags en render/ground.js) y la boca, render/mine.js.
// · No tiene una cuenta propia de carbón: cada carga sale de una veta que se ve a REACH casillas (grid.oreLeft). Cuando se terminan, la mina
//   queda agotada y clausurada, y hay que buscar otra ladera.
// · Quien manda decide cuándo hace falta (coalGoal) y dónde (mineSite); quién va y cuándo, cada aldeano (mineScore, desde ai/utility.js).
//   Cómo lo hacen: ai/jobs/coal-jobs.js.
// · Para qué sirve: en la herrería, un fuego más fuerte saca dos herramientas del mismo hierro (coalForge); en la tierra nevada, uno calienta lo que
//   dos leños (hearth.js).
import { voiceOf } from './polity.js?v=902';
import { mapArea } from './area.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { ORE, ORE_HITS } from './ores.js';
import { onCave, onRock, nearDen } from './ground.js';
import { foreignAt } from './claims.js?v=902';
import { byHand, cutTree, uprootStump } from './trees.js';
import { findPath } from '../ai/pathfinding.js';
import { countOf, total } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';

export const MINE_WOOD = 10, REACH = 8.5, CREW = 3;           // madera para los puntales; hasta dónde llega la galería; cuántos trabajan a la vez
const FAR = 42;                                              // qué tan lejos del pueblo la abren
const NAMES = ['La Negra', 'La Honda', 'La Tiznada', 'Boca del Cerro', 'La Porfiada', 'La Candela', 'Mina Vieja', 'La Esperanza', 'La Ceniza', 'El Topo'];
const list = grid => (grid.coalMines ??= []);
export const isOpen = m => m.prog >= 1 && !m.closed;
export const mineOf = (grid, village) => list(grid).find(m => m.v === (village?.id ?? 0) && !m.closed) ?? null;
export const mineById = (grid, id) => list(grid).find(m => m.id === id) ?? null;
const tell = (village, tick, text) => (village.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text });
export const mineNote = (m, tick, txt) => { (m.log ??= []).unshift({ t: tick, txt }); if (m.log.length > 5) m.log.length = 5; };

// ---- la veta ----
export const seams = (grid, x, y, r = REACH) => (grid.oreList ?? []).filter(i => grid.ore[i] === ORE.COAL && Math.hypot(i % grid.w - x, ((i / grid.w) | 0) - y) <= r);
export const coalLeft = (grid, m) => seams(grid, m.x, m.y).reduce((n, i) => n + grid.oreLeft[i], 0);
// Saca una carga: primero de lo más cercano a la boca. false si no queda nada.
export function digCoal(grid, m) {
  const d = i => Math.hypot(i % grid.w - m.x, ((i / grid.w) | 0) - m.y), i = seams(grid, m.x, m.y).sort((a, b) => d(a) - d(b))[0];
  if (i == null) return false;
  if (--grid.oreLeft[i] <= 0) { grid.ore[i] = 0; grid.oreList.splice(grid.oreList.indexOf(i), 1); grid.oreVersion++; }
  m.got = (m.got ?? 0) + 1;
  return true;
}

// ---- dónde entra una boca ----
const busy = (grid, i) => grid.blocked[i] || grid.built[i] || grid.plan[i] || grid.farm[i] || grid.road?.[i] || grid.ore?.[i] || grid.lava?.[i] > 0 || grid.basalt?.[i] || grid.cone?.[i] || grid.lakeId?.[i] >= 0;
const near = (l, x, y, r) => (l ?? []).some(o => !o.dead && Math.abs(Math.floor(o.x) - x) <= r && Math.abs(Math.floor(o.y) - y) <= r);
// Al pie de la sierra: roca atrás y a los costados, y adelante suelo por donde llegar (los árboles que estorben se talan al abrirla).
function mouthFits(grid, x, y) {
  if (x < 5 || y < 6 || x >= grid.w - 5 || y >= grid.h - 5) return false;
  if (!onRock(grid, x, y - 1) || !onRock(grid, x, y - 2) || !onRock(grid, x - 1, y - 1) || !onRock(grid, x + 1, y - 1) || onRock(grid, x, y + 1) || onRock(grid, x, y + 2)) return false;
  for (let dy = 0; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) {
    const i = (y + dy) * grid.w + x + dx;
    if (busy(grid, i) || grid.bush[i] || (grid.tree[i] && byHand(grid, i)) || (!dx && !grid.passable(x, y + dy, false))) return false;
  }
  for (let dy = -1; dy <= 1; dy++) for (const dx of [-2, 2]) if (busy(grid, (y + dy) * grid.w + x + dx)) return false;   // a los costados van el dintel y el montón
  for (let dy = -2; dy < 0; dy++) for (let dx = -1; dx <= 1; dx++) if (busy(grid, (y + dy) * grid.w + x + dx)) return false;
  return !onCave(grid, x, y, 2) && !nearDen(grid, x, y, 4) && !near(grid.burrows, x, y, 2) && !near(grid.anthills, x, y, 2) && !near(grid.swallowNests, x, y, 3)
    && !(grid.volcanoes ?? []).some(v => Math.hypot(v.x - x, v.y - y) < 11);
}

// Al empezar: los árboles que tapan la entrada se talan, con raíz y todo, y sirven de puntales.
export function clearFront(grid, m, tick) {
  let n = 0;
  for (let dy = 0; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = (m.y + dy) * grid.w + m.x + dx; if (grid.tree[i] && !byHand(grid, i) && cutTree(grid, i, tick)) { uprootStump(grid, i); n++; } }
  m.wood = Math.min(MINE_WOOD, m.wood + n * 2);
  return n;
}

// Pone las vetas, una vez por mundo (se guarda en grid.coalLaid); también en las partidas de antes de la v334. Van al lado de donde entra
// una boca: así toda veta que se ve se puede trabajar.
export function layCoal(grid) {
  if (grid.coalLaid || !grid.ore) return 0;
  grid.coalLaid = 1;
  const W = grid.w, seed = grid.map.seed ?? 1, want = Math.max(4, Math.round(mapArea(W, grid.h) / 19200 * 8)), spots = [], cand = [];
  for (let y = 6; y < grid.h - 5; y++) for (let x = 5; x < W - 5; x++) if (mouthFits(grid, x, y)) cand.push([x, y, hash(x, y, seed + 931)]);
  cand.sort((a, b) => a[2] - b[2]);
  const beside = i => [1, -1, W, -W].some(d => grid.ore[i + d]);
  for (const [x, y] of cand) {
    if (spots.length >= want) break;
    if (spots.some(s => Math.hypot(s[0] - x, s[1] - y) < 12)) continue;
    const room = [];
    for (let dy = -7; dy <= 1; dy++) for (let dx = -7; dx <= 7; dx++) {
      const i = (y + dy) * W + x + dx, d = Math.hypot(dx, dy);
      if (!grid.inside(x + dx, y + dy) || d > 8 || (Math.abs(dx) < 3 && dy > -4) || !onRock(grid, x + dx, y + dy)) continue;
      if (busy(grid, i) || grid.tree[i] || grid.bush[i] || onCave(grid, x + dx, y + dy) || near(grid.burrows, x + dx, y + dy, 1) || near(grid.anthills, x + dx, y + dy, 1)) continue;
      room.push([i, d + hash(x + dx, y + dy, seed + 932) * 4]);
    }
    let n = 5 + Math.floor(hash(x, y, seed + 933) * 4), k = 0;
    for (const [i] of room.sort((a, b) => a[1] - b[1])) { if (k >= n) break; if (beside(i)) continue; grid.ore[i] = ORE.COAL; grid.oreLeft[i] = ORE_HITS[ORE.COAL]; grid.oreList.push(i); k++; }
    if (k) spots.push([x, y]);
  }
  grid.oreVersion = (grid.oreVersion ?? 0) + 1;
  return spots.length;
}

// El mejor lugar para este pueblo: con carbón a mano, cerca, que se llegue caminando y que no sea de otro reino.
export function mineSite(grid, village) {
  const [cx, cy] = village.center, cand = new Map();
  for (const i of grid.oreList) {
    if (grid.ore[i] !== ORE.COAL) continue;
    const ox = i % grid.w, oy = (i / grid.w) | 0;
    if (Math.hypot(ox - cx, oy - cy) > FAR + REACH) continue;
    for (let y = oy - 1; y <= oy + 8; y++) for (let x = ox - 8; x <= ox + 8; x++) {
      const j = y * grid.w + x, d = Math.hypot(x - cx, y - cy);
      if (cand.has(j) || d > FAR || Math.hypot(x - ox, y - oy) > REACH || !mouthFits(grid, x, y) || (grid.claim && foreignAt(grid, village, j) >= 0)) continue;
      cand.set(j, d - Math.min(60, seams(grid, x, y).reduce((n, k) => n + grid.oreLeft[k], 0)) * 0.25);
    }
  }
  for (const [j] of [...cand].sort((a, b) => a[1] - b[1]).filter((_, k) => k % 3 === 0).slice(0, 6)) {
    const x = j % grid.w, y = (j / grid.w) | 0, path = findPath(grid, cx, cy, x, y + 1, { adjacent: false, maxNodes: 9000 });
    if (path && path.length < FAR * 2) return [x, y];
  }
  return null;
}

// Cuánto carbón quieren tener guardado: para la fragua y para las casas de la tierra nevada.
export function coalGoal(w, village) {
  const forge = village.smithy != null && w.has(village.smithy, 'Structure') ? 6 : 0;
  return forge + Math.min(24, (village.huts?.length ?? 0) * 3);
}

export function mineSystem(w, grid, village, tick) {
  if (!village?.center || village.storage == null || tick % 600) return;
  const mine = mineOf(grid, village);
  if (mine) { if (isOpen(mine) && !coalLeft(grid, mine)) closeMine(grid, village, mine, tick); return; }
  if (village.auto === false || (village.mineTry ?? 0) > tick) return;
  const store = w.get(village.storage, 'Inventory');
  let adults = 0; for (const e of w.query('Person', 'Health')) if (lifeStage(w, e) !== 'young') adults++;
  if (adults < 6 || (village.huts?.length ?? 0) < 3 || countOf(store, 'wood') < MINE_WOOD || countOf(store, 'coal') >= coalGoal(w, village)) return;
  const at = mineSite(grid, village);
  village.mineTry = tick + TPD * (at ? 0.5 : 2);
  if (!at) return;
  const l = list(grid), id = l.reduce((n, m) => Math.max(n, m.id), 0) + 1, name = NAMES[Math.floor(hash(at[0], at[1], (grid.map.seed ?? 1) + 934) * NAMES.length)];
  const m = { id, x: at[0], y: at[1], v: village.id ?? 0, name, since: tick, wood: 0, prog: 0, got: 0, log: [] };
  l.push(m); mineNote(m, tick, 'Quien manda eligió el lugar');
  tell(village, tick, `Vieron carbón en la ladera y ${voiceOf(village).replace(/^E/, 'e').replace(/^L/, 'l')} mandó abrir una mina: ${name}`);
}
function closeMine(grid, village, m, tick) {
  m.closed = tick; mineNote(m, tick, 'Se agotó la veta y la clausuraron');
  tell(village, tick, `Se agotó el carbón de la mina ${m.name} (dio ${m.got * COAL_LOAD}) y la clausuraron`);
}
export const COAL_LOAD = 2;                                  // cuánto carbón da cada carga

// Lo que le pasa al lugar: si quien juega borra la montaña, la inunda o la tapa la lava, la mina se pierde y los de adentro salen.
export function mineUpkeep(w, grid, tick) {
  if (tick % 50 || !grid.coalMines?.length) return;
  for (const m of [...grid.coalMines]) {
    const i = m.y * grid.w + m.x;
    if (grid.terrainPassable(m.x, m.y) && onRock(grid, m.x, m.y - 1) && !(grid.lava?.[i] > 0)) continue;
    grid.coalMines.splice(grid.coalMines.indexOf(m), 1);
    for (const e of minersOf(w, m)) { const b = w.get(e, 'Brain'); b.inside = false; b.job = null; b.nextThink = tick; }
  }
}

// ---- las ganas de cada uno (desde ai/utility.js) ----
export const minersOf = (w, m) => [...w.query('Person', 'Brain')].filter(e => { const j = w.get(e, 'Brain').job; return j?.type === 'MineCoal' && j.mine === m.id; });
export function mineScore(ctx, e, { job, store, room, inv }) {
  const { w, grid, village } = ctx, m = village && mineOf(grid, village);
  if (!m) return 0;
  const on = job === 'MineCoal';
  if (!on && minersOf(w, m).length >= CREW) return 0;
  // lo mandado se posterga unos días si hay otra cosa que hacer, pero cada día que pasa pesa más: si no, un pueblo ocupado no la empieza nunca
  if (m.prog < 1) return on || (m.wood > m.prog * MINE_WOOD + 0.01) || countOf(store, 'wood') + countOf(inv, 'wood') > 0 && room > 0 ? 0.3 + Math.min(0.45, (ctx.tick - (m.since ?? ctx.tick)) / TPD * 0.08) : 0;
  const have = countOf(store, 'coal'), goal = coalGoal(w, village);
  if (!on && (room < COAL_LOAD || (inv && total(inv) > inv.cap / 2) || have >= goal)) return 0;
  const cold = !!village.plan?.cold;                                        // hay casas en la tierra nevada
  return have <= goal * 0.4 || cold ? 0.32 : 0.22;                            // 0,32: apenas antes que talar (0,31), que calienta menos
}
// Con carbón en el almacén la fragua calienta más: del mismo hierro salen dos. null si no hay con qué.
export function coalForge(store, r) {
  if (r.at !== 'smithy' || !r.cost.iron || countOf(store, 'coal') < 1 || countOf(store, 'wood') < (r.cost.wood ?? 0) + 1) return null;
  return { ...r.cost, wood: (r.cost.wood ?? 0) + 1, coal: 1 };                // un cabo más y un carbón
}

// ---- la ficha ----
export function mineCard(w, grid, m, townName, name) {
  const crew = minersOf(w, m), inside = crew.filter(e => w.get(e, 'Brain').inside), left = coalLeft(grid, m) * COAL_LOAD, got = (m.got ?? 0) * COAL_LOAD, who = l => l.map(name).join(', ').replace(/, ([^,]*)$/, ' y $1');
  const now = m.closed ? 'Agotada y clausurada' : m.prog < 1 ? `${m.fell ? 'Se vino abajo: la están apuntalando' : 'La están abriendo'} (${Math.floor(m.prog * 100)}%)` : inside.length ? `Adentro: ${who(inside)}` : 'Sin nadie adentro';
  const text = m.closed ? 'Ya no queda carbón en esta ladera. Le cruzaron unas tablas para que nadie se meta.'
    : m.prog < 1 && m.fell ? `Se cayeron los puntales y la entrada quedó tapada. El carbón sigue adentro: hay que sacar los escombros y poner madera nueva (${Math.floor(m.wood)} de ${MINE_WOOD}).`
    : m.prog < 1 ? `Cavan la entrada al pie de la montaña y la sostienen con puntales de madera (${Math.floor(m.wood)} de ${MINE_WOOD}).`
    : 'Los aldeanos entran con sus picos y siguen la veta negra que asoma en la ladera. El carbón va a la herrería, donde del mismo hierro salen dos herramientas, y en la tierra nevada calienta las casas: uno rinde como dos leños.';
  return { title: `Mina ${m.name}`, act: `${townName ? `De ${townName} · ` : ''}${now}`,
    body: `<p>${text}</p>${m.prog >= 1 ? `<p>Dio ${got} de carbón${m.closed ? '' : ` y ${left === 1 ? 'queda' : 'quedan'} ${left}. Lo que se saca no vuelve`}.</p>` : ''}`,
    bars: m.closed ? [] : m.prog < 1 ? [['Obra', m.prog, '#c98f56']] : [['Carbón', left / Math.max(1, left + got), '#8a8a9a', left]] };
}
