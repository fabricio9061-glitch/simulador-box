// Las algas que quien juega pone y saca desde Terreno, casilla por casilla. Las que crecen solas salen de una cuenta (render/algae.js y sea-bed.js): acá solo se
// anota dónde se cambió algo a mano. grid.weedHand: lista de números, i + 1 si ahí se plantaron y -(i + 1) si se sacaron (se guarda con la partida).
// Son comida de verdad: plantar suma a la reserva de ese lago o del mar (algae.js), sacar resta, y si se las comen, se achican como las demás.
import { vnoise } from '../render/noise.js';
import { algaeOf } from './algae.js';
import { seaBed } from './sea-bed.js';
import { coralsNear } from './corals.js?v=918';
import { icy } from './ice-isle.js';

const DEEP = 4, maps = new WeakMap(), NONE = new Map();
function marks(grid) {
  const l = grid.weedHand; if (!l?.length) return NONE;
  let m = maps.get(l); if (!m) maps.set(l, m = new Map(l.map(v => [Math.abs(v) - 1, Math.sign(v)]))); return m;
}
export const weedMark = (grid, i) => marks(grid).get(i) ?? 0;              // 1: plantadas a mano · -1: las sacaron · 0: lo que crezca solo
export const planted = grid => [...marks(grid)].filter(([, v]) => v > 0).map(([i]) => i);
function mark(grid, i, v) { grid.weedHand = [...(grid.weedHand ?? []).filter(q => Math.abs(q) - 1 !== i), v * (i + 1)]; }   // siempre una lista nueva: así el dibujo sabe que cambió
const lakeOf = (grid, i) => (grid.lakeWet?.[i] ? grid.lakes?.[grid.lakeId[i]] ?? null : null);
function feed(grid, L, v) {                                                // v: cuánto suma o resta esa casilla
  const cs = grid.critterState; if (!cs) return;
  if (L.sea) cs.seaAlgae = Math.max(0, Math.min(1, (cs.seaAlgae ?? 0.8) + v * 0.01));
  else { cs.food ??= {}; cs.food[L.id] = Math.max(0, Math.min(Math.max(cs.food[L.id] ?? 0, Math.round(L.size) * 0.4), (cs.food[L.id] ?? 0) + v * 0.6)); }
}
// ¿Hay algas a la vista en esa casilla? La misma cuenta que las dibuja.
export function weedShown(grid, i) {
  const L = lakeOf(grid, i), m = weedMark(grid, i); if (!L || m < 0) return false;
  if (m > 0) return true;
  if (L.sea ? !(seaBed(grid)?.far[i] <= 2) : grid.lakeRank[i] > 3) return false;
  return vnoise(i % grid.w / 2.7, ((i / grid.w) | 0) / 2.7, (grid.map.seed ?? 1) + 611) > 1 - algaeOf(grid, L) * 0.8;
}
// Dónde prenden: agua bajita, donde llega la luz, y no encima de un coral. En el mar, tampoco donde rompe la ola.
export function weedRoom(grid, i) {
  const L = lakeOf(grid, i), W = grid.w; if (!L || icy(grid, i) || weedShown(grid, i)) return false;
  if (!L.sea) return grid.lakeRank[i] <= 3;
  const far = seaBed(grid)?.far[i]; return far >= 1 && far <= DEEP && [1, -1, W, -W].every(d => grid.lakeWet[i + d]) && !coralsNear(grid, i % W + 0.5, ((i / W) | 0) + 0.5, 0.9).length;
}
export function putWeed(grid, i) { mark(grid, i, 1); feed(grid, lakeOf(grid, i), 1); }
export function cutWeed(grid, i) { mark(grid, i, -1); feed(grid, lakeOf(grid, i), -1); }
export function whyNoWeed(grid, i) {
  const L = lakeOf(grid, i); if (!L) return 'Las algas van bajo el agua: tocá un lago o la orilla del mar';
  if (icy(grid, i)) return 'Debajo del hielo no llega la luz: las algas no crecen ahí';
  return weedShown(grid, i) ? 'Ahí ya hay algas' : L.sea && coralsNear(grid, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 0.9).length ? 'Ahí hay un coral: las algas lo taparían' : 'Ahí no prenden: van en lo bajito, cerca de la orilla, donde llega el sol';
}
