// Lo que marcó quien juega (cercas, murallas, campos): los pueblos no lo desarman ni lo dan por abandonado al rehacer su muralla (town.js)
// o su frontera (encroach.js). grid.byHand: las casillas. (No importa nada a propósito: lo usan los dos, y así no hay ciclos.)
export function markHand(grid, i) { const l = (grid.byHand ??= []); if (!l.includes(i)) l.push(i); }
export function handMarks(grid) {
  if (!grid.byHand?.length) return new Set();
  return new Set(grid.byHand = grid.byHand.filter(i => grid.built[i] || grid.plan[i] || grid.farm[i]));   // lo que ya no está, se olvida
}
