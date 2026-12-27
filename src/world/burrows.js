// Madrigueras de conejos y ratones (grid.burrows, se guardan con la partida). Cómo se cavan, la despensa, las crías y
// los asaltos están en world/warren.js; acá, buscar una cerca.
import { B } from './biomes.js';
import { icy } from './ice-isle.js';
import { covered } from './drawn-room.js';

const NAMES = ['del Trébol', 'del Sauce', 'de la Loma', 'del Claro', 'de las Piedras', 'del Pasto Alto', 'Vieja', 'Escondida', 'del Arroyo', 'de la Zarza', 'Honda', 'del Roble'];
const GOOD = new Set([B.meadow, B.savanna, B.hills, B.forest, B.cherry, B.desert, B.jungle, B.frost]);

export const burrowList = grid => (grid.burrows ??= []);
// La madriguera más cercana a (x, y) dentro de r casillas: índice o -1.
export function nearestBurrow(grid, x, y, r = 12, minProg = 1, skip = null) {
  let best = -1, bd = r;
  const now = grid.tickNow ?? 0;
  burrowList(grid).forEach((b, k) => {
    if (b.sp === 'fox' || (b.prog ?? 1) < minProg || (b.raid?.until ?? 0) > now) return;   // la de los zorros, poco cavada o con un zorro en la puerta: no sirve
    if (skip?.(b)) return;                                                 // esa no la quiere (lo echaron, o es la casa de otros: ai/lodgers.js)
    const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = k; }
  });
  return best;
}
// ¿Se puede cavar acá? Tierra blanda con pasto, sin obras ni nada que se dibuje encima, campos, caminos ni otra madriguera al lado.
export function canDig(grid, x, y) {
  if (!grid.inside(x, y) || !grid.passable(x, y)) return false;
  const i = y * grid.w + x;
  if (!GOOD.has(grid.map.bio[i]) || icy(grid, i) || grid.blocked[i] || grid.built[i] || grid.plan?.[i] || grid.farm?.[i] || grid.tree[i] || grid.road?.[i] || grid.ore?.[i] || covered(grid, i)) return false;
  return nearestBurrow(grid, x, y, 5) < 0 && !(grid.anthills ?? []).some(a => Math.hypot(a.x - x, a.y - y) < 2);
}
export function digBurrow(grid, x, y, tick = 0) {
  if (!canDig(grid, x, y)) return -1;
  const l = burrowList(grid);
  l.push({ x, y, name: NAMES[l.length % NAMES.length] + (l.length >= NAMES.length ? ` ${Math.floor(l.length / NAMES.length) + 1}` : ''), dug: tick });
  return l.length - 1;
}
// Se derrumba si construyen encima, la tapa el agua o la cubre un campo.
export function burrowSystem(grid, tick) {
  if (tick % 200) return;
  const l = grid.burrows;
  if (!l?.length) return;
  for (let k = l.length - 1; k >= 0; k--) {
    const b = l[k], i = b.y * grid.w + b.x;
    if (!grid.passable(b.x, b.y) || grid.built[i] || grid.farm?.[i] || grid.road?.[i]) l.splice(k, 1);
  }
}
export function burrowAt(grid, x, y, r = 0.8) {
  let best = null, bd = r;
  for (const b of grid.burrows ?? []) { const d = Math.hypot(b.x + 0.5 - x, b.y + 0.6 - y); if (d < bd) { bd = d; best = b; } }
  return best;
}
