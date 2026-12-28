// Que las plantas no nazcan encimadas: una mata de bayas mide dos casillas de ancho, así que un tronco en su casilla, al lado o justo
// adelante queda clavado en el medio, y el de atrás, con el pie tapado. La mata se corre al claro más cercano con sus bayas; así no se pierde comida ni árboles.
import { hash } from '../core/rng.js';
import { B } from './biomes.js';
import { atRock } from './bare-rock.js';
import { nearDen } from './ground.js';
import { onShore } from './trees.js';
import { covered } from './drawn-room.js';
import { bushOnDen } from './on-den.js';

const HOME = new Set([B.forest, B.meadow, B.cherry, B.jungle]);
const trunk = (grid, i) => grid.tree[i] || grid.treeCutUntil[i];                   // un tocón también: ahí vuelve a crecer
// ¿El dibujo de una mata en la casilla i se pisa con un árbol, una piedra u otra mata?
// tight: solo lo grave. Acepta que tape el pie del árbol de atrás y que dos matas se toquen en diagonal, si no queda otro lugar.
export function bushClash(grid, i, tight = false) {
  const W = grid.w;
  if (trunk(grid, i) || grid.ore?.[i] || covered(grid, i) || bushOnDen(grid, i)) return true;
  for (const d of [-1, 1, W]) if (trunk(grid, i + d) || grid.ore?.[i + d]) return true;
  if (!tight && trunk(grid, i - W)) return true;
  for (const d of tight ? [-1, 1, W, -W] : [-1, 1, W, -W, W - 1, W + 1, -W - 1, -W + 1]) if (grid.bush[i + d]) return true;
  return false;
}
const free = (grid, i, x, y, tight) => HOME.has(grid.map.bio[i]) && !grid.bush[i] && !grid.farm[i] && !grid.built[i] && !grid.plan[i] && !grid.road?.[i] && !grid.blocked[i]
  && !(grid.pen?.[i] >= 0) && !(grid.lakeId?.[i] >= 0) && !(grid.lava?.[i] > 0.02) && !grid.basalt?.[i] && !grid.cone?.[i] && !grid.herb?.[i]
  && !atRock(grid, x, y) && !onShore(grid, i) && !nearDen(grid, x, y, 2) && !homeAt(grid, x, y) && !bushClash(grid, i, tight);
const homeAt = (grid, x, y) => [grid.anthills, grid.burrows].some(l => (l ?? []).some(o => !o.dead && !o.gone && Math.abs(Math.floor(o.x) - x) <= 1 && Math.abs(Math.floor(o.y) - y) <= 1));

function roomNear(grid, i, reach, tight) {
  const x0 = i % grid.w, y0 = (i / grid.w) | 0;
  let best = -1, bd = 1e9;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const x = x0 + dx, y = y0 + dy, d = Math.hypot(dx, dy) + hash(x, y, 77) * 0.5;
    if (d >= bd || x < 1 || y < 1 || x >= grid.w - 1 || y >= grid.h - 1) continue;
    const j = y * grid.w + x;
    if (free(grid, j, x, y, tight)) { bd = d; best = j; }
  }
  return best;
}
// Corre las matas encimadas. Sin un claro cerca, la mata se saca. Al crear el mundo, al cargar una partida y al cambiar el terreno.
// Lo leve se acomoda una sola vez por mundo (grid.bushRoom, se guarda): si no, las matas se correrían un poco cada vez que se abre.
export function spaceBushes(grid, reach = 20) {
  let moved = 0, gone = 0;
  const keep = [], once = !!grid.bushRoom;
  grid.bushRoom = 1;
  for (const i of grid.bushList) {
    if (!grid.bush[i]) continue;
    if (!bushClash(grid, i, once)) { keep.push(i); continue; }
    const has = grid.berries[i], burnt = grid.burnt?.[i] ?? 0, bad = bushClash(grid, i, true);
    grid.bush[i] = 0;
    let j = roomNear(grid, i, reach, false); if (j < 0) j = bad ? roomNear(grid, i, reach * 2, true) : i;
    grid.berries[i] = 0;
    if (j < 0) { gone++; continue; }
    grid.bush[j] = 1; grid.berries[j] = has; if (burnt) grid.burnt[j] = burnt;
    if (grid.flower?.[j]) { grid.flower[j] = 0; grid.nectar[j] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
    keep.push(j); if (j !== i) moved++;
  }
  if (moved || gone) { grid.bushList = keep; grid.bushReserved?.clear(); }
  return { moved, gone };
}
