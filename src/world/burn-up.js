// El fuego sube: prende abajo, trepa por la pared o el tronco y llega último al techo o a la copa. El aire caliente sube y seca y enciende lo que
// tiene encima; para abajo avanza mucho más despacio. Por eso una casa arde como un solo fuego que crece desde el pie, y no cada casilla por su lado.
// La excepción es el rayo: pega arriba, y de ahí el fuego baja (grid.fireTop para un árbol, st.fromTop para un edificio).
// Fuentes: thisoldhouse.com (qué pasa en el incendio de una casa: del suelo al techo en minutos), NIST (llamas en paredes) y NWCG (el fuego del suelo
// que trepa a la copa de un árbol).
import { FUEL, structures } from './fire.js';

// Hasta dónde llegó, de 0 (el pie) a 1 (la punta), según cuánto se consumió (0 a 1). Llega arriba a los dos tercios; el resto arde entero.
export const climb = p => Math.min(1, Math.max(0, p) / 0.68) ** 0.85;
// Cuánto se consumió ya la casilla i, sin saltos entre un paso del fuego y el siguiente.
export function spent(grid, i) {
  const full = grid.fireMax?.[i] || FUEL.tree;
  return Math.max(0, Math.min(1, 1 - (grid.fire[i] - (grid.tickNow ?? 0) % 10) / full));
}
// Los edificios que arden, uno por uno aunque ardan varias de sus casillas: { e, st, ax, ay, stone, p, left, fallen }. `of` dice de quién es cada casilla en llamas.
const NONE = { list: [], of: new Map() };
let last = NONE, lastGrid = null, lastKey = '';
export function blazes(w, grid) {
  const fires = grid.fireList;
  if (!w || !fires?.length) return NONE;
  const key = `${grid.tickNow}|${fires.length}|${grid.buildVersion}`;
  if (lastGrid === grid && key === lastKey) return last;
  const at = structures(w, grid), by = new Map(), of = new Map();
  for (const i of fires) {
    const s = at.get(i);
    const fallen = s?.st.kind === 'ruin' && s.st.how === 'fire';           // ya se cayó: lo que queda arde bajito entre los escombros
    if (!grid.fire[i] || !s || (s.fireproof && !fallen) || grid.tree[i] || (s.st.was ?? s.st.kind) === 'dock' || (grid.fireMax?.[i] ?? 0) < FUEL.stone) continue;
    let b = by.get(s.e); if (!b) by.set(s.e, b = { e: s.e, st: s.st, ax: s.ax, ay: s.ay, stone: s.stone, p: 0, left: Infinity, fallen });
    b.p = Math.max(b.p, spent(grid, i)); b.left = fallen ? Math.max(b.left === Infinity ? 0 : b.left, grid.fire[i]) : Math.min(b.left, grid.fire[i]); of.set(i, b);
  }
  lastGrid = grid; lastKey = key;
  return last = { list: [...by.values()], of };
}
