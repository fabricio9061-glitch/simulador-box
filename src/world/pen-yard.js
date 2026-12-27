// El lugar que ocupa un corral terminado: lo de adentro, la cerca y las dos filas de adelante, donde la copa de un árbol la taparía.
// Ahí no crece ni se planta ningún árbol. (No importa nada a propósito: lo usa drawn-room.js, y así no hay ciclos.)
const FENCE = 1, GATE = 3, yards = new WeakMap();
export function yardOf(W, inside, ring) {
  const out = new Set([...inside, ...ring]);
  for (const i of ring) { out.add(i + W); out.add(i + 2 * W); }
  return out;
}
export function penYard(grid) {
  const pens = grid.pens;
  if (!pens?.length) return null;
  let y = yards.get(pens);                                                   // detectPens (ranch.js) arma una lista nueva cada vez que cambia algo
  if (!y) {
    yards.set(pens, y = new Set());
    const W = grid.w;
    for (const p of pens) {
      const ring = new Set([p.gate]);
      for (const i of p.tiles) for (const d of [-1, 1, W, -W, W + 1, W - 1, 1 - W, -1 - W]) if (grid.built[i + d] === FENCE || grid.built[i + d] === GATE) ring.add(i + d);
      for (const i of yardOf(W, p.tiles, ring)) y.add(i);
    }
  }
  return y;
}
// Saca los árboles y tocones de esas casillas.
export function fellYard(grid, yard) {
  let n = 0;
  for (const i of yard ?? []) if (grid.tree?.[i] || grid.treeCutUntil?.[i]) { grid.tree[i] = 0; grid.treeCutUntil[i] = 0; grid.cleared[i] = 1; grid.planted[i] = 0; if (grid.snag) grid.snag[i] = 0; n++; }
  if (n) grid.treeVersion++;
  return n;
}
