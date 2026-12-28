// Caminos. Los que se forman solos: cada vez que un aldeano pisa una casilla la gasta un poco;
// con mucho paso el pasto queda pisado (sendero) y después tierra (camino de tierra). Si dejan de pasar, vuelve el pasto.
// Los de piedra los traza el jugador y los construyen los aldeanos (1 de piedra por casilla). No se gastan ni se borran solos.
// Donde hay un hormiguero, una madriguera o una osera no queda camino: lo rodean.
// Moverse por un camino cuesta menos: A* los prefiere y se camina más rápido.
import { onDig } from './on-den.js';

export const ROAD = { NONE: 0, TRAIL: 1, DIRT: 2, STONE: 3 };
export const ROAD_MUL = [1, 0.85, 0.7, 0.5];
const TRAIL_AT = 5, DIRT_AT = 14, MAX_WEAR = 40, DECAY = 0.95, STEP = 600;

export function initRoads(grid) {
  const n = grid.w * grid.h;
  grid.wear = new Float32Array(n);
  grid.road = new Uint8Array(n);
}

const levelOf = v => (v >= DIRT_AT ? ROAD.DIRT : v >= TRAIL_AT ? ROAD.TRAIL : ROAD.NONE);
const wearable = (grid, i) => !grid.built[i] && !grid.blocked[i] && !grid.farm[i] && !grid.tree?.[i] && !onDig(grid, i);

// Un aldeano llegó a la casilla i. Devuelve el tipo de camino que pisa (para el polvo o el ruido de las piedras).
export function stepOn(grid, i) {
  const r = grid.road[i];
  if (r === ROAD.STONE || !wearable(grid, i)) return r;
  const v = grid.wear[i] = Math.min(MAX_WEAR, grid.wear[i] + (grid.street?.[i] === 1 ? 0.2 : 1));   // al lado de un sendero trazado (townplan.js) cuidan el pasto
  const lv = levelOf(v);
  if (lv > r) { grid.road[i] = lv; grid.grass[i] = Math.min(grid.grass[i], grid.grassMax(i) * (lv === ROAD.DIRT ? 0.1 : 0.5)); }
  return grid.road[i];
}

// Cada cuarto de día el desgaste baja; donde ya no pasa nadie el camino se borra.
export function roadSystem(grid, tick) {
  if (tick % STEP) return;
  const { wear, road } = grid, street = grid.street;
  for (let i = 0; i < wear.length; i++) {
    if (street?.[i] === 2 && wear[i] < TRAIL_AT + 3 && road[i] !== ROAD.STONE && wearable(grid, i)) { wear[i] = TRAIL_AT + 3; if (!road[i]) { road[i] = ROAD.TRAIL; grid.grass[i] = Math.min(grid.grass[i], grid.grassMax(i) * 0.5); } }   // los senderos del pueblo se mantienen
    if (!wear[i]) continue;
    if (road[i] === ROAD.STONE) { wear[i] = 0; continue; }
    wear[i] *= DECAY;
    if (wear[i] < 0.5) wear[i] = 0;
    if (!wearable(grid, i)) { wear[i] = 0; road[i] = ROAD.NONE; continue; }
    const lv = levelOf(wear[i] + 2);                       // un poco de margen para que no parpadee
    if (lv < road[i]) road[i] = lv;
    if (road[i]) grid.grass[i] = Math.min(grid.grass[i], grid.grassMax(i) * (road[i] === ROAD.DIRT ? 0.1 : 0.5));
  }
}

export function roadCounts(grid) {
  const c = [0, 0, 0, 0];
  for (let i = 0; i < grid.road.length; i++) c[grid.road[i]]++;
  return c;
}
