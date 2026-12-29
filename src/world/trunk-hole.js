// El hueco del loro y del tucán en el tronco, y quién lo tapa. La copa de un árbol de adelante o de al lado no puede quedar encima del
// hueco ni del que se asoma: el que busca casa elige un tronco a la vista, y mientras viva ahí no crece ni se planta nada que lo tape.
import { treeAt } from './trees.js';
import { hash } from '../core/rng.js';
import { covered } from './drawn-room.js';

// El pie del tronco: lo mismo que trunkAt, en monkeys.js (traerlo de ahí hace un círculo con trees.js, y el juego no arranca en las pruebas).
const trunkAt = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; return [x + 0.5 + (hash(x, y, 77) - 0.5) * 5 / 16, y + 0.95]; };
const HOLE_TOP = { ceiba: 0.98 }, LIP = 0.19;                              // LIP: medio ancho del borde de corteza (bird-nests.js)
const high = (grid, i) => HOLE_TOP[treeAt(grid, i)?.[0]] ?? 0.62;
export const holeOf = (grid, i) => { const [x, y] = trunkAt(grid, i); return [x, y + 0.02, high(grid, i)]; };

// Medio ancho del dibujo de cada árbol, en casillas, a la altura del hueco de otro que está 0, 1, 2 o 3 filas más atrás. Primero para el
// hueco común y después para el de la ceiba, que está más alto. Medido sobre los dibujos (plants.js), el más ancho de sus variantes.
const WIDE = {
  oak: [[0.19, 1, 0.81, 0], [0.87, 1, 0.5, 0]], apple: [[0.37, 1, 0.31, 0], [1, 0.87, 0, 0]], birch: [[0.25, 0.81, 0.5, 0], [0.69, 0.75, 0.37, 0]], cherry: [[0.19, 1, 0.62, 0], [0.87, 1, 0, 0]],
  walnut: [[0.19, 1, 0.75, 0], [0.94, 1, 0.5, 0]], palm: [[0.31, 0.94, 0, 0], [0.37, 0.94, 0, 0]], pine: [[0.87, 0.56, 0.25, 0], [0.87, 0.44, 0.06, 0]], olive: [[0.25, 1, 0, 0], [0.94, 1, 0, 0]],
  saguaro: [[0.25, 0.75, 0.62, 0], [0.75, 0.69, 0.12, 0]], fern: [[0.87, 0.94, 0, 0], [0.94, 0.75, 0, 0]], mahogany: [[0.75, 1, 0.81, 0], [0.81, 1, 0.5, 0]], banana: [[0.25, 1, 0.56, 0], [0.87, 0.94, 0, 0]],
  date: [[0.25, 1, 0.5, 0], [0.25, 0.94, 0, 0]], orange: [[0.5, 0.94, 0.31, 0], [0.87, 0.81, 0, 0]], ceiba: [[0.37, 1.12, 1.5, 0.94], [1.12, 1.44, 1.37, 0]], acacia: [[0.12, 1.25, 0.87, 0], [0.31, 1.25, 0, 0]],
  mesquite: [[0.44, 1, 0, 0], [1, 0.75, 0, 0]], baobab: [[0.56, 1.5, 1.5, 1.25], [0.5, 1.5, 1.5, 0]], bush: [[0.94, 0, 0, 0], [0.81, 0, 0, 0]],
};
// ¿Un árbol en la casilla j taparía el hueco del árbol i? Sin saber cuál se va a plantar, cuenta el más ancho.
function hides(grid, j, i) {
  const dy = ((j / grid.w) | 0) - ((i / grid.w) | 0); if (j === i || dy < 0 || dy > 3) return false;
  const half = (WIDE[treeAt(grid, j)?.[0]] ?? WIDE.ceiba)[high(grid, i) > 0.8 ? 1 : 0][dy];
  return half > 0 && Math.abs(trunkAt(grid, j)[0] - trunkAt(grid, i)[0]) < half + LIP;
}
function* ahead(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0;
  for (let dy = 0; dy <= 3; dy++) for (let dx = -2; dx <= 2; dx++) if ((dx || dy) && grid.inside(x + dx, y + dy)) yield i + dy * grid.w + dx;
}
// Cuántos árboles, o una casa, le tapan el hueco al árbol i. Con 0 se ve entero.
export function holeHidden(grid, i) {
  let n = covered(grid, i) ? 4 : 0; for (const j of ahead(grid, i)) if (grid.tree[j] && hides(grid, j, i)) n++;
  return n;
}
// Las casillas donde un árbol nuevo taparía el hueco de una pareja: ahí no brota ni se planta (trees.js).
const kept = new WeakMap();
export function hidesHole(grid, j) {
  let k = kept.get(grid); const now = grid.tickNow ?? 0;
  if (!k || k.now !== now || k.n !== grid.critters?.length) {
    const homes = new Set(); for (const c of grid.critters ?? []) if ((c.k === 'parrot' || c.k === 'toucan') && !c.gone && c.home >= 0 && grid.tree[c.home]) homes.add(c.home);
    const at = new Map(); for (const i of homes) for (const q of ahead(grid, i)) at.set(q, [...(at.get(q) ?? []), i]);
    kept.set(grid, k = { now, n: grid.critters?.length, at });
  }
  return k.at.get(j)?.some(i => hides(grid, j, i)) ?? false;
}
