// Las plantas que rompe la gran ola, y también el tornado y el terremoto (w: 'wind' o 'quake'; sin w, la ola). A cada una le va según lo alta que es, cómo agarra la raíz y cuánta agua le pasa por encima:
// · La que está bien agarrada se quiebra: queda el pie, sin fruta, y rebrota de la raíz en unos días.
// · La de raíz al ras (la biznaga, casi siempre; el nopal y el aloe, muchas veces) sale entera: el agua la corre un poco y queda tirada, se seca y
//   se deshace. En su lugar nace otra, bastante después.
// grid.torn: { i, k, s, at, to, side }. k: número de mata (grid.herb), 0 si es un arbusto. s: 'cut' quebrada · 'out' tirada en la casilla i ·
// 'seed' en esa casilla va a nacer otra. Se guarda con la partida.
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { PLANTS } from '../data/harvest.js';
import { canHerb, herbFree } from './no-overlap.js';
import { setHerb } from './harvest.js';
import { treeAt } from './trees.js';

// hold: con cuánta agua encima (la medida de wave.js: 13 es la orilla en la ola más alta) se rompe la mitad de las veces. out: cuántas salen de raíz.
const LOW = { cotton: [2.6, 0.4], chamomile: [1, 0.8], mint: [1.3, 0.6], shroom: [0.8, 0.8], aloe: [3.2, 0.5], nopal: [4, 0.4], barrel: [3.6, 0.95] }, BUSH = [5, 0.3];
// Los árboles: el cactus gigante es pesado y tiene la raíz al ras; el bananero es blando; la palmera se dobla y aguanta; los grandes de la selva no se mueven.
const TALL = { saguaro: 6.5, banana: 4.5, fern: 6, birch: 9, pine: 10, acacia: 13, mesquite: 15, palm: 18, date: 18, ceiba: 24, mahogany: 24, baobab: 32 }, TREE = 12;
const BACK = 6 * TICKS_PER_DAY, LIES = 5 * TICKS_PER_DAY, NEW = 14 * TICKS_PER_DAY, MUD = 6 * TICKS_PER_DAY;
const odds = (d, hold) => Math.max(0, Math.min(0.85, (d / hold - 0.4) * 0.7));
const size = (grid, i) => 0.75 + hash(i % grid.w, (i / grid.w) | 0, (grid.map.seed ?? 0) + 981) * 0.5;   // hay ejemplares más firmes que otros
export const idOf = k => PLANTS.find(p => p?.herb === k)?.id ?? 'bush';

let of = null, cut = new Map(), out = new Map(), n = -1;                  // por casilla, para el dibujo y la ficha
const index = grid => { const L = grid.torn; if (of !== L || n !== (L?.length ?? 0)) { of = L; n = L?.length ?? 0; cut = new Map(); out = new Map(); for (const t of L ?? []) if (t.s === 'cut') cut.set(t.i, t); else if (t.s === 'out') out.set(t.i, t); } };
// Cómo está la planta de esa casilla: null (entera), 'cut' (recién quebrada) o 'mend' (rebrotando).
export function tornState(grid, i) { index(grid); const t = cut.get(i); return !t || (t.k ? grid.herb?.[i] !== t.k : !grid.bush?.[i]) ? null : (grid.tickNow ?? 0) < t.at + (t.to - t.at) * 0.55 ? 'cut' : 'mend'; }
export const tornBy = (grid, i) => { index(grid); return cut.get(i)?.w ?? 'wave'; };   // quién la quebró: 'wave', 'wind' o 'quake'
// La que quedó tirada ahí, o null. dry: ya se secó.
export function lyingAt(grid, i) { index(grid); const t = out.get(i); return t && !grid.built?.[i] && !grid.farm?.[i] && !grid.road?.[i] ? t : null; }
export const isDry = (grid, t) => (grid.tickNow ?? 0) > t.at + LIES * 0.4;
export const lying = grid => { index(grid); return out; };
export const awaited = (grid, i) => !!grid.torn?.some(t => t.s === 'seed' && t.i === i);   // ahí va a nacer otra: todavía no

// Lo que se llevó la crecida (brook.js): el barro que deja es buena tierra, y la semilla la traen el agua y las aves. Mientras el cauce siga con agua, la cuenta vuelve a empezar.
export function sweptPlant(grid, i, k, tick) {
  if (grid.torn?.some(t => t.s === 'seed' && t.i === i && t.k === k)) return;
  (grid.torn ??= []).push({ i, k, s: 'seed', at: tick, to: tick + Math.round(MUD * (0.7 + hash(i, tick, 983) * 0.8)), mud: 1 });
}
export const treeFalls = (grid, i, d, rng) => rng() < odds(d, (TALL[treeAt(grid, i)?.[0]] ?? TREE) * size(grid, i)) * 0.7;
// Le pasa la ola por encima a lo bajo de la casilla. d: cuánta agua. dir: para dónde empuja. Devuelve qué planta rompió, o null.
// Con el tornado, d es cuánto tira el viento en ese momento; con el terremoto, cuánto sacude. w: quién fue, para la ficha.
export function tear(grid, i, d, dir, tick, rng, w) {
  const bush = !!grid.bush?.[i], k = bush ? 0 : grid.herb?.[i] ?? 0; if ((!bush && !k) || grid.tree[i]) return null;
  const id = idOf(k), [hold, loose] = bush ? BUSH : LOW[id] ?? [3, 0.5], was = tornState(grid, i);
  if (bush ? grid.berries[i] > 0 : grid.fruit?.[i] > 0) if (d > hold * 0.35) (bush ? grid.berries : grid.fruit)[i] = 0;   // la fruta se va antes que la planta
  if (rng() > odds(d, hold * size(grid, i))) return null;
  const T = (grid.torn ?? []).filter(t => t.i !== i || t.s === 'out');
  if (rng() > (was ? loose + 0.3 : loose)) { T.push({ i, k, s: 'cut', at: tick, to: tick + Math.round(BACK * (0.8 + rng() * 0.5)), w }); grid.torn = T; grid.treeVersion++; return id; }
  if (bush) { grid.bush[i] = 0; grid.berries[i] = 0; const j = grid.bushList.indexOf(i); if (j >= 0) grid.bushList.splice(j, 1); } else { grid.herb[i] = 0; grid.fruit[i] = 0; grid.plantV = -1; }
  T.push({ i, k, s: 'seed', at: tick, to: tick + Math.round(NEW * (0.8 + rng() * 0.6)) });
  const x = i % grid.w, y = (i / grid.w) | 0;                               // el agua la corre de una a tres casillas, hasta donde encuentre lugar
  for (let r = 1 + Math.floor(rng() * 3); r >= 0; r--) {
    const X = Math.round(x + dir[0] * r), Y = Math.round(y + dir[1] * r), j = Y * grid.w + X;
    if (!grid.inside(X, Y) || !herbFree(grid, j) || grid.herb[j] || T.some(t => t.s === 'out' && t.i === j)) continue;
    T.push({ i: j, k, s: 'out', at: tick, to: tick + LIES, side: dir[0] < 0 ? 1 : 0, w }); break;
  }
  grid.torn = T; grid.treeVersion++; return id;
}
// Cada 50 ticks: la quebrada no da fruta hasta que se repone, la tirada se deshace y donde se arrancó una nace otra.
export function tornSystem(grid, tick) {
  if (tick % 50 || !grid.torn?.length) return;
  const keep = [];
  for (const t of grid.torn) {
    const gone = t.s === 'cut' && (t.k ? grid.herb[t.i] !== t.k : !grid.bush[t.i]);
    if (!gone && tick < t.to) { if (t.s === 'cut') (t.k ? grid.fruit : grid.berries)[t.i] = 0; keep.push(t); continue; }
    if (t.s !== 'seed') continue;
    if (t.mud && grid.brook?.[t.i]) { t.to = tick + Math.round(MUD * (0.7 + hash(t.i, tick, 983) * 0.8)); keep.push(t); continue; }
    if (t.k) { if (!grid.herb[t.i] && canHerb(grid, t.i, t.k)) setHerb(grid, t.i, t.k); }
    else if (!grid.bush[t.i] && !grid.herb[t.i] && canHerb(grid, t.i, 1)) { grid.bush[t.i] = 1; grid.berries[t.i] = 0; grid.bushList.push(t.i); }
  }
  if (keep.length !== grid.torn.length) { grid.torn = keep; grid.treeVersion++; }
}
