// Lo que quien juega saca y pone con la mano desde Terreno: árboles, piedras y minerales (v655).
// · Sacar: se va en el momento y con raíz; ahí no vuelve a crecer nada solo. No le toca el material a nadie: no va a ningún almacén.
// · Poner: aparece entero en la casilla tocada, o en la más cercana donde entre (nunca más de REACH). Cumple «nada encimado»: treeRoom y
//   oreRoom dicen dónde entra, y noOverlap corre las matas bajas de al lado (lo llama main.js).
// · Las piedras y vetas valen también en la sierra. La montaña misma no es una piedra suelta: se baja con Hundir.
import { B } from './biomes.js';
import { ORE_HITS } from './ores.js';
import { hidesHome, plantable, uprootStump } from './trees.js';
import { herbFree, oreClear } from './no-overlap.js';
import { onCave, onRock } from './ground.js';
import { stepAside, strip } from './raise-works.js?v=869';
import { burst } from '../core/fx.js';

const REACH = 2;
const icy = (grid, i) => grid.map.painted?.[i] === B.iceisle;                 // en la isla de hielo no hay tierra
const standing = (grid, i) => !!(grid.tree[i] || grid.treeCutUntil[i] > 0);   // árbol, tocón, brote o tronco quemado

// ---- sacar ----
function dropOre(grid, i) {
  grid.ore[i] = 0; grid.oreLeft[i] = 0;
  const k = grid.oreList.indexOf(i); if (k >= 0) grid.oreList.splice(k, 1);
  grid.oreVersion = (grid.oreVersion ?? 0) + 1;
}
// what: 'tree' o el número de ORE. r: el tamaño del pincel (1: una casilla). Devuelve cuántos sacó.
export function clearNature(grid, tx, ty, r, what, tick) {
  let n = 0;
  for (let y = ty - r + 1; y < ty + r; y++) for (let x = tx - r + 1; x < tx + r; x++) {
    if (!grid.inside(x, y) || Math.hypot(x - tx, y - ty) > r - 0.5) continue;
    const i = y * grid.w + x;
    if (what === 'tree') {
      if (!standing(grid, i)) continue;
      const up = grid.tree[i]; if (grid.fire?.[i]) grid.fire[i] = 0;
      grid.tree[i] = 0; if (grid.fallen) grid.fallen[i] = 0; uprootStump(grid, i);
      if (n < 12) burst(x + 0.5, y + (up ? 0 : 0.6), up ? 'leaf' : 'wood');
    } else {
      if (grid.ore?.[i] !== what) continue;
      dropOre(grid, i); if (n < 12) burst(x + 0.5, y + 0.6, 'stone');
    }
    n++;
  }
  return n;
}
// Tocó justo un dibujo que sale de su casilla (la copa, la punta de la piedra): cuál es, para sacar ese y no el de atrás.
export function natureAt(grid, wx, wy, what) {
  const tx = Math.floor(wx), ty = Math.floor(wy);
  for (let dy = what === 'tree' ? 2 : 1; dy >= 0; dy--) for (const dx of [0, wx - tx < 0.5 ? -1 : 1]) {
    const x = tx + dx, y = ty + dy, i = y * grid.w + x; if (!grid.inside(x, y)) continue;
    if (what === 'tree' ? (grid.tree[i] ? Math.abs(wx - x - 0.5) < 0.95 && wy > y - 1.9 : !dy && !dx && standing(grid, i)) : grid.ore?.[i] === what && Math.abs(wx - x - 0.5) < 1 && wy > y - 0.5) return [x, y];
  }
  return [tx, ty];
}

// ---- poner ----
export function treeRoom(grid, i) {
  const W = grid.w, x = i % W, y = (i / W) | 0; if (!grid.inside(x, y) || grid.tree[i] || icy(grid, i) || grid.pen?.[i] >= 0 || grid.lakeId?.[i] >= 0) return false;
  const cut = grid.treeCutUntil[i]; grid.treeCutUntil[i] = 0;                 // un tocón no estorba: se saca al plantar
  const ok = plantable(grid, x, y) && herbFree(grid, i, true) && !grid.fire?.[i] && !hidesHome(grid, i);
  grid.treeCutUntil[i] = cut; return ok;
}
export function oreRoom(grid, i) {
  const W = grid.w, x = i % W, y = (i / W) | 0; if (!grid.inside(x, y) || x < 1 || y < 1 || x >= W - 1 || y >= grid.h - 1) return false;
  return !icy(grid, i) && grid.terrainPassable(x, y) && !grid.tree[i] && !grid.treeCutUntil[i] && !grid.bush[i] && !grid.farm[i] && !grid.built[i] && !grid.plan[i] && !grid.road?.[i] && !grid.blocked[i]
    && !(grid.lava?.[i] > 0.02) && !grid.cone?.[i] && !grid.ore[i] && !grid.brook?.[i] && !grid.fire?.[i] && !grid.quarry?.[i] && !grid.craterAt?.[i] && !(grid.lakeId?.[i] >= 0)
    && !(grid.anthills ?? []).some(a => !a.dead && Math.abs(Math.floor(a.x) - x) <= 1 && Math.abs(Math.floor(a.y) - y) <= 1) && oreClear(grid, i);
}
const spotFor = (grid, tx, ty, ok, reach) => {
  let best = -1, bd = 1e9;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const d = Math.hypot(dx, dy); if (d < bd && d <= reach && grid.inside(tx + dx, ty + dy) && ok(grid, (ty + dy) * grid.w + tx + dx)) { bd = d; best = (ty + dy) * grid.w + tx + dx; }
  }
  return best;
};
// Devuelve la casilla donde quedó, o -1. exact: solo en la tocada (al arrastrar).
export function putTree(w, grid, tx, ty, kind, tick, exact) {
  const i = spotFor(grid, tx, ty, treeRoom, exact ? 0 : REACH); if (i < 0) return -1;
  strip(grid, i, tick);
  grid.treeCutUntil[i] = 0; if (grid.snag) grid.snag[i] = 0; if (grid.burnt) grid.burnt[i] = 0;
  grid.planted[i] = kind; grid.cleared[i] = 0; grid.tree[i] = 1; grid.treeVersion++;
  stepAside(w, grid, i); burst(i % grid.w + 0.5, ((i / grid.w) | 0), 'leaf');
  return i;
}
export function putOre(w, grid, tx, ty, kind, tick, exact) {
  const i = spotFor(grid, tx, ty, oreRoom, exact ? 0 : REACH); if (i < 0) return -1;
  strip(grid, i, tick);
  grid.ore[i] = kind; grid.oreLeft[i] = ORE_HITS[kind]; grid.oreList.push(i); grid.oreVersion = (grid.oreVersion ?? 0) + 1;
  stepAside(w, grid, i); burst(i % grid.w + 0.5, ((i / grid.w) | 0) + 0.6, 'stone');
  return i;
}
// El carbón no se pica de afuera: sale por una mina al pie de la montaña (coal-mine.js, REACH). Lejos de la roca queda de adorno para los pueblos.
export function coalStranded(grid, i, r = 8) {
  const x = i % grid.w, y = (i / grid.w) | 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dy) <= r && onRock(grid, x + dx, y + dy)) return false;
  return true;
}
export const whyNot = (grid, i, tree) => {
  const x = i % grid.w, y = (i / grid.w) | 0;
  if (!grid.terrainPassable(x, y) || grid.lakeId?.[i] >= 0) return tree ? 'En el agua no crecen árboles: tocá tierra firme' : 'En el agua no va: tocá tierra firme';
  if (icy(grid, i)) return 'En la isla de hielo no hay tierra: tocá otro lugar';
  if (tree && onRock(grid, x, y)) return 'Sobre la roca no hay tierra para las raíces';
  if (tree && grid.map.rad?.[i]) return 'La tierra está envenenada: limpiala con Bosque y ahí sí';
  if (onCave(grid, x, y, 1)) return 'Ahí taparía la entrada de una cueva';
  return 'Ahí no entra: hace falta un lugar libre, sin nada pegado';
};
