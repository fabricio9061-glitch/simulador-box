// Las casillas que ocupa el dibujo de cada casa cavada o armada en el suelo: hormigueros, termiteros, madrigueras, oseras, nidos de ramas o de
// pasto, refugios y nidos con huevos. Lo que
// nace, se planta o se pisa pregunta acá, para que ninguna flor crezca en la boca de una madriguera ni un camino pase por arriba.
import { isTermite } from './savanna.js';
import { bedsOf } from './beds.js';

const OWN = [[0, 0]], WIDE = [[0, 0], [-1, 0], [1, 0]], TOWER = [...WIDE, [0, -1]], DEN = [...WIDE, [-1, -1], [0, -1], [1, -1]], NEST = [...WIDE, [0, 1]];   // NEST: el montón de ramas del gorila, que también asoma en la casilla de adelante
const BIG = new Set(['fox', 'aardvark']);                                 // las madrigueras que se dibujan más anchas que su casilla (diggings.js)
export const plantByMouth = (grid, i, sp) => (BIG.has(sp) ? WIDE : OWN).some(([dx]) => grid.herb?.[i + dx]);   // para elegir dónde cavar: ¿la tierra de la boca taparía una planta?
function dug(grid) {
  const now = grid.tickNow ?? 0, n = (grid.anthills?.length ?? 0) * 1e6 + (grid.burrows?.length ?? 0) * 1e3 + (grid.bearDens?.length ?? 0) + ((grid.apeNests?.length ?? 0) + (grid.sowNests?.length ?? 0) * 100) / 1e4, C = grid.dugAt;
  if (C && C.n === n && now >= C.at && now - C.at < 100) return C;
  const digs = new Set(), nests = new Set(), add = (set, x, y, box) => { for (const [dx, dy] of box) set.add((Math.floor(y) + dy) * grid.w + Math.floor(x) + dx); };
  for (const a of grid.anthills ?? []) if (!a.dead) add(digs, a.x, a.y, isTermite(grid, a) ? TOWER : OWN);
  for (const b of grid.burrows ?? []) if (!b.gone) add(digs, b.x, b.y, BIG.has(b.was ?? b.sp) ? WIDE : OWN);
  for (const o of grid.bearDens ?? []) if (o.cave == null && !o.gone) add(digs, o.x, o.y, DEN);
  for (const b of bedsOf(grid, now)) add(nests, b.x, b.y, b.kind === 'ape' ? NEST : b.kind === 'sow' ? WIDE : OWN);
  for (const l of [grid.critterState?.tortNests, grid.critterState?.turtleNests]) for (const o of l ?? []) add(nests, o.x, o.y, OWN);
  for (const c of grid.critters ?? []) {
    if (c.gone) continue;
    if (c.k === 'duck' && c.eggs > 0 && c.nx != null) add(nests, c.nx, c.ny, OWN); else if (c.k === 'caiman' && c.nest?.eggs > 0) add(nests, c.nest.x, c.nest.y, WIDE);
  }
  return grid.dugAt = { n, at: now, digs, nests };
}
export const onDig = (grid, i) => dug(grid).digs.has(i);                   // para los caminos: un nido de pasto dura pocos días y se esquiva
export const onNest = (grid, x, y) => NEST.some(([dx, dy]) => { const i = (y + dy) * grid.w + x + dx; return grid.herb?.[i] || grid.treeCutUntil?.[i] > (grid.tickNow ?? 0); });   // para elegir dónde armar un nido de ramas: ¿taparía una planta o un tocón?
export const onDen = (grid, i) => { const D = dug(grid); return D.digs.has(i) || D.nests.has(i); };   // para las plantas
