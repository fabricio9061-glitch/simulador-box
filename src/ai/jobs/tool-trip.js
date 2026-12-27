// Ir caminando al almacén a buscar el hacha o el pico (v456). Nadie agarra una herramienta de lejos: se decide al empezar
// el trabajo, se camina hasta el almacén y recién ahí se la toma. Si no queda ninguna, trabaja con una piedra, como siempre.
// · Cada uno piensa si le conviene la vuelta: al perezoso, al cansado o al que tiene hambre le pesa más. Si no va, golpea con una piedra.
// · El que lleva una en la bolsa (recién hecha) la usa sin caminar.
// · No salen dos a buscar la misma: se cuentan los que ya van en camino (brain.job.phase === 'tool').
import { findPath } from '../pathfinding.js';
import { mindOf } from '../mind.js';
import { tileOf } from '../senses.js';
import { hasTool, takeTool, toolsIn } from '../../world/workshops.js?v=472';

const FAR = 45;                                                       // casillas de más que camina por una herramienta: le sirve para muchos golpes
const NAME = { axe: 'un hacha', pick: 'un pico' };
const storeOf = (w, e) => { const st = w.get(e, 'Home')?.storage; return st != null && w.has(st, 'Inventory') ? st : null; };

// Los que ya van en camino a buscar una igual del mismo almacén.
function coming(w, me, st, kind) {
  let n = 0;
  for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== me && j?.phase === 'tool' && j.tool === kind && storeOf(w, o) === st) n++; }
  return n;
}
// ¿Le conviene pasar por el almacén antes de ir a la casilla i? Cuenta solo lo que camina de más.
function worth(w, grid, e, st, i) {
  const p = w.get(e, 'Position'), q = w.get(st, 'Position'), n = w.get(e, 'Needs'), x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
  const more = Math.hypot(q.x - p.x, q.y - p.y) + Math.hypot(q.x - x, q.y - y) - Math.hypot(p.x - x, p.y - y);
  return more <= FAR * (0.5 + (mindOf(w, e).active ?? 0.5)) * Math.min(1, 0.4 + Math.min(n?.hunger ?? 1, n?.energy ?? 1));
}
// Al empezar un trabajo en la casilla i. true: sale para el almacén (job.phase = 'tool') y el trabajo espera a toolStep.
export function goForTool(ctx, e, job, kind, i) {
  const { w, grid } = ctx;
  if (hasTool(w, e, kind)) return false;
  const st = storeOf(w, e), store = st != null ? w.get(st, 'Inventory') : null;
  if (takeTool(w, e, w.get(e, 'Inventory'), kind, ctx.village, store)) return false;   // la llevaba encima
  if (!store || toolsIn(store, kind) <= coming(w, e, st, kind) || !worth(w, grid, e, st, i)) return false;
  const [x, y] = tileOf(w.get(e, 'Position')), path = findPath(grid, x, y, ...tileOf(w.get(st, 'Position')), { gates: true, adjacent: true, maxNodes: 4000 });
  if (!path) return false;
  w.get(e, 'Mover').path = path;
  job.phase = 'tool'; job.tool = kind; job.ok = true; job.label = `Yendo al almacén a buscar ${NAME[kind]}`;
  return true;
}
// Un paso de ese viaje. 'READY' al llegar, con la herramienta en la mano o sin ella si otro se llevó la última.
export function toolStep(ctx, e, job) {
  const { w, grid } = ctx;
  if (w.get(e, 'Mover').path.length) return 'RUNNING';
  const st = storeOf(w, e), p = w.get(e, 'Position'), q = st != null ? w.get(st, 'Position') : null;
  if (!q || Math.hypot(q.x - p.x, q.y - p.y) > 3) return 'FAIL';        // no llegó: le cortaron el camino
  if (takeTool(w, e, w.get(st, 'Inventory'), job.tool, ctx.village)) { const T = (grid.eth ??= {}), k = job.tool === 'axe' ? 'buscaHacha' : 'buscaPico'; T[k] = (T[k] ?? 0) + 1; }
  job.phase = null; job.fetched = true;
  return 'READY';
}
export function toolThought(w, e) {
  const j = w.get(e, 'Brain').job;
  return j?.phase !== 'tool' ? '' : j.tool === 'axe' ? 'Con un hacha el árbol cae mucho antes. Primero paso a buscarla.' : 'A mano no le hago nada a esa piedra. Primero paso a buscar un pico.';
}
