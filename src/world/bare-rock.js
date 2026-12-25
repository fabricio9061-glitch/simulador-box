// Sobre la roca no crece nada: ni pasto ni flores (los árboles y arbustos ya lo cumplen en trees.js). Cuenta la roca que se ve,
// también los peñascos de las cuevas y del volcán, que por debajo son pradera.
import { onRock } from './ground.js';

// ¿Se ve roca acá? El pie de la pared se dibuja media casilla más abajo, así que cuenta también la casilla de abajo.
export const atRock = (grid, x, y) => onRock(grid, x, y) || onRock(grid, x, y - 1);

// Marca las casillas de roca (grid.rocky, lo lee grid.grassMax) y saca lo que había crecido encima. Se llama al crear el mundo, al
// cargar una partida y cuando cambia el terreno. Devuelve cuántas flores sacó.
export function bareRock(grid) {
  const n = grid.w * grid.h, rocky = grid.rocky = new Uint8Array(n);
  let gone = 0;
  for (let i = 0; i < n; i++) {
    if (grid.basalt?.[i] || !atRock(grid, i % grid.w, (i / grid.w) | 0)) continue;   // la lava enfriada se cubre sola de a poco (volcano.js)
    rocky[i] = 1; grid.grass[i] = 0;
    if (grid.flower?.[i]) { grid.flower[i] = 0; grid.nectar[i] = 0; gone++; }
  }
  if (gone) grid.flowerCount = Math.max(0, (grid.flowerCount ?? gone) - gone);
  return gone;
}
