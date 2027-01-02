// Lo que quedó molestando adentro del pueblo: una mata o un árbol en medio del campo ya arado, contra una casa o en un sendero, y la
// madriguera que quedó ahí mismo. Lo que frena una obra lo saca clearing.js; esto no frena nada, así que cada uno decide.
// · wayOf dice por qué estorba un lugar: 'field' (rodeado de campo), 'house' (contra una casa) o 'street' (en un sendero).
// · Con matas y árboles, cada adulto pesa cuánto le molesta contra lo que vale: las bayas, la fruta, un nido con pichones, lo que le gusta
//   el monte y si por ahí ya quedan pocas matas (botherOf). Queda en brain.bother.
// · La mata se saca con raíz y se planta afuera; el árbol se replanta. Así despejar no pela el lugar.
// · Las madrigueras van por den-trouble.js, que suma lo que estorban (nag) a lo que se comen.
import { fieldOwner } from './farm.js';
import { treeAt, inOrchard } from './trees.js';
import { structBox } from './clearing.js?v=926';
import { nestsInTree } from './dwellers.js';
import { isFruit } from '../data/harvest.js';
import { bushClash } from './plant-room.js';
import { atRock } from './bare-rock.js';
import { nearDen } from './ground.js';
import { onShore } from './trees.js';
import { B } from './biomes.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { hash } from '../core/rng.js';

const around = (grid, i, f) => { const W = grid.w; let side = 0, all = 0; for (const d of [1, -1, W, -W]) if (f(i + d)) { side++; all++; } for (const d of [W + 1, W - 1, 1 - W, -1 - W]) if (f(i + d)) all++; return side >= 3 || all >= 5; };
export const inField = (grid, i, vid) => around(grid, i, j => grid.farm[j] > 1 && fieldOwner(grid, j) === vid);

// Las casillas pegadas a una casa y a un sendero de este pueblo. Se rearman cada 200 pasos.
const kept = new WeakMap();
function nearTiles(w, grid, v, tick) {
  const C = kept.get(v); if (C && tick >= C.at && tick - C.at < 200) return C;
  const house = new Set(), street = new Set(), W = grid.w, vid = v.id ?? 0;
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'); if ((st.village ?? 0) !== vid || st.kind === 'pile' || st.kind === 'ruin') continue;
    const p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y), [x0, x1, y0, y1] = structBox(st);
    for (let ty = y + y0; ty <= y + y1 + 1; ty++) for (let tx = x + x0; tx <= x + x1; tx++) if (grid.inside(tx, ty)) house.add(ty * W + tx);
  }
  for (const i of v.streets ?? []) street.add(i);
  const N = { at: tick, house, street }; kept.set(v, N); return N;
}
// Una madriguera con su lomo de tierra ocupa más que su casilla: también estorba la que está en el borde, pisando dos o más casillas del campo.
const denInField = (grid, i, vid) => { let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * grid.w + dx; if (grid.farm[j] > 1 && fieldOwner(grid, j) === vid && ++n > 1) return true; } return false; };
export function wayOf(w, grid, v, i, tick) {
  if (inField(grid, i, v.id ?? 0)) return 'field';
  const N = nearTiles(w, grid, v, tick);
  return N.house.has(i) ? 'house' : N.street.has(i) ? 'street' : null;
}

// Las matas, los árboles y los tocones que estorban sin frenar ninguna obra: [[casilla, por qué], ...] (cada 200 pasos, desde tasks.js).
export function bothersIn(w, grid, v, tick) {
  const out = [], seen = new Set(), vid = v.id ?? 0, W = grid.w, block = new Set((v.stumps ?? []).slice(0, v.clutterBlock ?? 0));
  const look = i => {
    if (seen.has(i)) return; seen.add(i);
    if (block.has(i) || !(grid.tree[i] || grid.bush?.[i] || (grid.treeCutUntil[i] && treeAt(grid, i))) || inOrchard(grid, i)) return;
    const why = wayOf(w, grid, v, i, tick); if (why) out.push([i, why]);
  };
  for (const i of grid.farmList) if (grid.farm[i] > 1 && fieldOwner(grid, i) === vid) for (const d of [1, -1, W, -W]) if (grid.farm[i + d] <= 1) look(i + d);
  for (const i of (v.stumps ?? []).slice(v.clutterBlock ?? 0)) if (grid.tree[i] || grid.bush?.[i]) look(i);
  return out;
}

const HURTS = { field: 0.5, house: 0.42, street: 0.45 };
const fewBushes = (grid, i) => { let n = 0; const x = i % grid.w, y = (i / grid.w) | 0; for (const j of grid.bushList) if (Math.hypot(j % grid.w - x, ((j / grid.w) | 0) - y) < 16 && ++n > 4) return false; return true; };
// Lo que piensa uno de esa mata o ese árbol: { go, why } (why, si la deja: por qué).
export function botherOf(ctx, e, i, way) {
  const { w, grid } = ctx, m = mindOf(w, e), b = w.get(e, 'Brain'), low = ctx.village?.lowFood ?? 0;
  if (!grid.tree[i] && !grid.bush?.[i]) return { go: true, by: 0.5 };           // un tocón no le da pena a nadie
  const hurts = HURTS[way] + (b.task === 'farmer' && way === 'field' ? 0.2 : 0) + 0.25 * hash(e, 5, 41);
  const love = 0.18 * m.curious + 0.27 * hash(e, 8, 43);                       // cuánto le gusta tener el monte cerca
  const why = [['monte', love]];
  if (grid.bush?.[i]) { why.push(['bayas', love + Math.min(1, (grid.berries[i] ?? 0) / 4) * (low ? 0.35 : 0.12)]); if (fewBushes(grid, i)) why.push(['pocas', love + 0.35]); }
  else {
    if (isFruit(treeAt(grid, i))) why.push(['fruta', love + 0.4]);
    if (nestsInTree(grid, i).length) why.push(['nido', love + 0.3 + 0.35 * m.social]);
  }
  const top = why.sort((a, c) => c[1] - a[1])[0];
  return { go: hurts > top[1], by: hurts - top[1], why: top[0] };
}
// Lo que más ganas tiene de sacar, o null. Lo vuelve a pensar cada tanto.
export function myBother(ctx, e) {
  const { w, grid, tick } = ctx, v = ctx.village, b = w.get(e, 'Brain'), was = b.bother;
  if (!v?.bothers?.length) { if (was) b.bother = null; return null; }
  if (was && tick >= was.at && tick < was.at + 300 && v.bothers.some(q => q[0] === was.i)) return was.go ? was : null;
  const p = w.get(e, 'Position'), out = [];
  for (const [i, way] of v.bothers) {
    if (grid.stumpReserved?.has(i) || grid.usedUntil[i] > tick || (grid.noWay?.get(i) ?? 0) > tick) continue;
    out.push([Math.hypot(i % grid.w - p.x, ((i / grid.w) | 0) - p.y), i, way]);
  }
  let best = null, no = null, bs = -Infinity;
  for (const [d, i, way] of out.sort((a, c) => a[0] - c[0]).slice(0, 12)) {
    const o = botherOf(ctx, e, i, way), s = o.by - d * 0.012;
    if (!o.go) no ??= { i, way, ...o }; else if (s > bs) { bs = s; best = { i, way, ...o }; }
  }
  const q = best ?? no;
  b.bother = q && { i: q.i, way: q.way, go: q.go, by: Math.round(q.by * 100) / 100, why: q.why, what: grid.bush?.[q.i] ? 'bush' : grid.tree[q.i] ? 'tree' : 'stump', at: tick };
  return best ? b.bother : null;
}

// Dónde plantar la mata que sacaron: cerca, pero donde no moleste a nadie.
const SOIL = new Set([B.forest, B.meadow, B.cherry, B.jungle]);
const bushRoom = (grid, j, x, y) => SOIL.has(grid.map.bio[j]) && grid.passable(x, y) && !grid.bush[j] && !grid.farm[j] && !grid.built[j] && !grid.plan[j] && !grid.road?.[j] && !grid.blocked[j] && !grid.street?.[j]
  && !(grid.pen?.[j] >= 0) && !(grid.lakeId?.[j] >= 0) && !(grid.lava?.[j] > 0.02) && !grid.basalt?.[j] && !grid.cone?.[j] && !grid.herb?.[j] && !grid.brook?.[j]
  && !atRock(grid, x, y) && !onShore(grid, j) && !nearDen(grid, x, y, 2) && !(grid.burrows ?? []).some(o => Math.abs(o.x - x) <= 1 && Math.abs(o.y - y) <= 1) && !(grid.anthills ?? []).some(o => !o.dead && Math.hypot(o.x - x, o.y - y) < 2) && !bushClash(grid, j);
export function bushSpot(w, grid, v, i, tick, reach = 13) {
  const x0 = i % grid.w, y0 = (i / grid.w) | 0, N = nearTiles(w, grid, v, tick), W = grid.w; let best = -1, bd = 1e9;
  for (let y = Math.max(3, y0 - reach); y <= Math.min(grid.h - 4, y0 + reach); y++) for (let x = Math.max(3, x0 - reach); x <= Math.min(W - 4, x0 + reach); x++) {
    const j = y * W + x, d = Math.hypot(x - x0, y - y0) + hash(x, y, 77) * 2;
    if (d < 4 || d >= bd || N.house.has(j) || !bushRoom(grid, j, x, y)) continue;
    let crop = false; for (let dy = -3; dy <= 3 && !crop; dy++) for (let dx = -3; dx <= 3; dx++) if (grid.farm[j + dy * W + dx] || grid.plan[j + dy * W + dx]) { crop = true; break; }
    if (!crop) { bd = d; best = j; }
  }
  return best < 0 && reach < 24 ? bushSpot(w, grid, v, i, tick, 24) : best;   // en un pueblo apretado, la lleva más lejos
}
export function plantBush(grid, i) {
  if (!bushRoom(grid, i, i % grid.w, (i / grid.w) | 0)) return false;
  grid.bush[i] = 1; grid.berries[i] = 0; grid.bushList.push(i); grid.treeVersion++;
  if (grid.flower?.[i]) { grid.flower[i] = 0; grid.nectar[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
  return true;
}

// ---- madrigueras que estorban (las usa den-trouble.js) ----
// Lo que estorba una, de 0 a 2,5: desde 1 ya la miran mal. En el campo llega en medio día de verla; contra una casa o en un sendero, en dos.
const NAG = { field: 200 / TPD, house: 50 / TPD, street: 50 / TPD };
export function nag(w, grid, v, o, tick, seen) {
  const vid = v.id ?? 0, i = o.y * grid.w + o.x, way = denInField(grid, i, vid) ? 'field' : wayOf(w, grid, v, i, tick), N = o.nag;
  if (!way) { if (N?.v === vid) delete o.nag; return; }                       // corrieron el campo o el sendero: ya no estorba
  if (!seen) return;
  if (N?.v !== vid) o.nag = { v: vid, n: NAG[way], way }; else { N.way = way; N.n = Math.min(2.5, N.n + NAG[way]); }
}
export const nagOf = (o, vid = null) => (o.nag && (vid == null || o.nag.v === vid) ? o.nag.n : 0);
// ¿La miran mal más por el lugar que por lo que hacen? harm: el daño, en la misma medida. Devuelve dónde está, o null.
export const inTheWay = (o, harm) => (nagOf(o) > harm ? o.nag.way : null);
// Si de esa especie quedan una o dos madrigueras en toda la isla, taparla pesa más.
export const lastOnes = (grid, sp) => (grid.burrows ?? []).filter(o => o.sp === sp && (o.prog ?? 1) >= 0.5).length <= 2;

// ---- en palabras ----
const PLACE = { field: 'en medio del campo', house: 'contra una casa', street: 'en el sendero' };
export const placeText = way => PLACE[way] ?? '';
export function botherThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, q = b.bother;
  if (j?.type === 'Uproot' && j.way && j.phase !== 'plant') return j.what === 'bush' ? `Esta mata estorba ${PLACE[j.way]}: la saco con raíz y la planto en otro lado.` : j.what === 'tree' ? `Este árbol estorba ${PLACE[j.way]}: lo saco.` : '';
  if (j?.type === 'Uproot' && j.phase === 'plant') return 'Acá no le molesta a nadie y puede crecer tranquilo.';
  if (!q || q.go || tick - q.at > 150) return '';
  return { monte: 'Un poco de monte en el pueblo no molesta. Yo lo dejo.', bayas: 'Esa mata estorba, pero da bayas. Yo la dejo.', pocas: 'Quedan pocas matas por acá: esa no la toco.', fruta: 'Ese árbol estorba, pero da fruta. Yo lo dejo.', nido: 'Ese árbol tiene un nido: mientras vivan ahí, no lo toco.' }[q.why] ?? '';
}
