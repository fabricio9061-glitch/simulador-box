// Cuántas ranas entran en un charco, y qué hace la que no entra (v408).
// Cuando una laguna se seca, todas sus ranas terminaban en la última casilla de agua. Las de verdad se juntan donde queda agua,
// pero cada una necesita su lugar: la que lo encuentra lleno sale de noche o con lluvia a buscar otra laguna, y se orienta por
// el olor del agua y por el canto de otras ranas. Acá lo decide cada una por lo que ve alrededor y por su carácter.
import { onesOf } from './kinds.js';
import { rateLake } from './habitat.js';
import { landAt } from './waterline.js';
import { mindOfC } from './critter-mind.js';

const NOSE = 26;                                                          // hasta dónde huele el agua u oye cantar (casillas)
const BODY = 0.36;                                                        // lo que ocupa una rana en el fondo (casillas)
const memo = new WeakMap();                                               // casillas con agua de cada lago, hasta que suba o baje alguno
function wetOf(grid, L) {
  const v = `${grid.map.version ?? 0}|${grid.lakeVersion ?? 0}`;
  let m = memo.get(grid);
  if (!m || m.v !== v) memo.set(grid, m = { v, of: new Map() });
  let t = m.of.get(L.id);
  if (!t) m.of.set(L.id, t = L.tiles.filter(i => grid.lakeWet[i]));
  return t;
}
// Para cuántas alcanza el agua que queda: en una sola casilla, dos; en una laguna de verdad, una por casilla.
export const poolRoom = (grid, L) => { const n = wetOf(grid, L).length; return n ? Math.max(2, n) : 0; };
const settled = (o, L, tick) => o.k === 'frog' && !o.gone && o.L === L.id && (o.dispU ?? 0) <= tick;
export function frogsAt(grid, L, tick, not = null) {
  let n = 0;
  for (const o of grid.critters) if (o !== not && settled(o, L, tick)) n++;
  return n;
}
// ¿Se va porque no hay lugar? La inquieta y la joven, enseguida; la miedosa aguanta más. Cuando ya entran todas, no se va nadie.
export function crowdedOut(grid, rng, f, L, tick) {
  const room = poolRoom(grid, L); if (!room) return false;                // sin agua: de eso se ocupa la laguna seca
  const n = frogsAt(grid, L, tick, f); if (n < room) return false;
  const m = mindOfC(f);
  return rng() < Math.min(0.9, (n + 1 - room) / (n + 1) * (0.5 + (f.young ? 0.3 : 0) + m.curious * 0.4 - m.nervous * 0.2));
}
// ¿Hay lugar para ella en esa laguna?
export const hasRoom = (grid, f, L, tick) => frogsAt(grid, L, tick, f) < poolRoom(grid, L);
// Hacia dónde le llega olor a agua o canto de una laguna con lugar: el ángulo, o null si no siente ninguna.
export function scentOfWater(grid, f, tick) {
  let best = null, bd = NOSE;
  for (const L of grid.lakes) {
    if (L.sea || L.id === f.dispFrom || L.size < 6 || L.level <= 8 || rateLake(grid, 'frog', L) === 'bad') continue;
    let at = null, d0 = bd;
    for (const i of wetOf(grid, L)) { const d = Math.hypot(i % grid.w + 0.5 - f.x, ((i / grid.w) | 0) + 0.5 - f.y); if (d < d0) { d0 = d; at = i; } }
    if (at != null && hasRoom(grid, f, L, tick)) { bd = d0; best = at; }
  }
  return best == null ? null : Math.atan2(((best / grid.w) | 0) + 0.5 - f.y, best % grid.w + 0.5 - f.x);
}
// Dónde se tira: un punto del agua que se ve (la orilla es una curva, no la casilla), sin otra rana abajo. null: no entra.
export function divePoint(grid, rng, f) {
  const tx = Math.floor(f.x), ty = Math.floor(f.y), spots = [];
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    if (!grid.inside(tx + a, ty + b)) continue;
    const i = (ty + b) * grid.w + tx + a;
    if (grid.lakeWet?.[i] && grid.lakeId[i] >= 0 && !grid.lakes[grid.lakeId[i]].sea) spots.push([tx + a, ty + b]);
  }
  if (!spots.length) return null;
  const down = onesOf(grid, 'frog').filter(o => o !== f && o.k === 'frog' && !o.gone && (o.s === 'under' || o.s === 'dive') && Math.abs(o.x - f.x) < 4 && Math.abs(o.y - f.y) < 4).map(o => o.s === 'dive' ? [o.tx, o.ty] : [o.x, o.y]);
  for (let k = 0; k < 24; k++) {
    const [cx, cy] = spots[Math.floor(rng() * spots.length)], x = cx + rng(), y = cy + rng();
    if ([[0, 0], [-0.45, 0], [0.45, 0], [0, -0.55]].some(([a, b]) => landAt(grid, x + a * BODY, y + b * BODY) > 0.47)) continue;   // el cuerpo entero en el agua
    if (down.some(([u, v]) => Math.abs(u - x) < BODY && Math.abs(v - y) < BODY * 0.75)) continue;
    return [x, y];
  }
  return null;
}
