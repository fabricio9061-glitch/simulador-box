// Dónde hace el nido la pata, y cómo vuelve de ahí al agua.
// Las patas de verdad (ánade real) no anidan en la orilla: caminan por el pasto de alrededor del lago mirando lugares y eligen el más
// tupido, en tierra alta y seca, a veces a más de un kilómetro del agua (Ducks Unlimited; North Dakota Game and Fish). Acá la pata
// recorre con la cabeza los lugares a los que puede ir caminando y les pone puntaje: qué tan tapada quedaría, si el suelo está seco,
// cuánto tendrían que caminar los patitos, qué peligros recuerda y su carácter. No hay una distancia fija.
import { onesOf } from './kinds.js';
import { B, FIRST_LAND } from './biomes.js';
import { icy } from './ice-isle.js';
import { shelterAt } from './animal-life.js';
import { onRock } from './ground.js';
import { onWall } from './height.js';
import { dryBody } from './waterline.js';
import { coastOf } from './critters.js';
import { nestCovered } from './drawn-room.js';
import { mindOfC } from './critter-mind.js';
import { dangerAt } from '../ai/mind.js';

const LOOK = 9;                                                            // hasta dónde se aleja del agua a mirar
const HALF = 0.5;                                                          // medio nido y un poco de aire, en casillas
const waterOf = (grid, L) => (L.sea ? coastOf(grid, L).tiles : L.tiles);
const centre = (grid, i) => [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5];
// Cuánto hay hasta el agua más cercana, la que sea (LOOK + 1 si no se ve ninguna).
function toWater(grid, x, y) {
  const cx = Math.floor(x), cy = Math.floor(y);
  let best = LOOK + 1;
  for (let b = -LOOK; b <= LOOK; b++) for (let a = -LOOK; a <= LOOK; a++) {
    if (!grid.inside(cx + a, cy + b)) continue;
    const i = (cy + b) * grid.w + cx + a;
    if (grid.lakeWet?.[i] || grid.map.bio[i] < FIRST_LAND) best = Math.min(best, Math.hypot(Math.max(0, Math.abs(cx + a + 0.5 - x) - 0.5), Math.max(0, Math.abs(cy + b + 0.5 - y) - 0.5)));
  }
  return best;
}
// ¿Se llega caminando derecho? (sin casas, árboles ni paredones en el medio)
function walkable(grid, x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.4);
  for (let k = 1; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n, y = y0 + (y1 - y0) * k / n, tx = Math.floor(x), ty = Math.floor(y);
    if (!grid.inside(tx, ty)) return false;
    if (!grid.lakeWet?.[ty * grid.w + tx] && (!grid.passable(tx, ty, false) || onWall(grid, x, y))) return false;
  }
  return true;
}
// Lugar libre para juntar pasto y echarse: ni el lecho del lago, ni roca, ni encima de una mata, un hormiguero o el nido de otra.
function roomFor(grid, m, x, y) {
  const tx = Math.floor(x), ty = Math.floor(y), i = ty * grid.w + tx;
  if (!grid.passable(tx, ty, false) || grid.map.bio[i] < FIRST_LAND || icy(grid, i) || (grid.lakeId?.[i] ?? -1) >= 0 || grid.brook?.[i]) return false;
  if (grid.tree[i] || grid.bush[i] || grid.built[i] || grid.blocked?.[i] || grid.farm?.[i] || grid.road?.[i] || grid.ore?.[i] || grid.herb?.[i] || onRock(grid, tx, ty) || nestCovered(grid, x, y)) return false;
  if (!dryBody(grid, x, y, HALF)) return false;
  const near = (o, r) => Math.abs(o.x - tx) <= r && Math.abs(o.y - ty) <= r;
  if ((grid.anthills ?? []).some(a => !a.dead && near(a, 1)) || (grid.burrows ?? []).some(b => near(b, 1))) return false;
  return !onesOf(grid, 'duck').some(c => c !== m && c.k === 'duck' && c.eggs > 0 && !c.gone && Math.hypot(c.nx - x, c.ny - y) < 1.5);
}
// El lugar que más le gusta, o null. avoid: donde perdió otro nido. L: su lago (o el mar).
export function nestSpot(grid, rng, m, L, tick, avoid) {
  const near = waterOf(grid, L).filter(i => { const [x, y] = centre(grid, i); return Math.hypot(x - m.x, y - m.y) < 16; });
  const { nervous, bold } = mindOfC(m);
  let best = null, bs = -1e9;
  for (let k = 0; k < 160 && near.length; k++) {
    const [wx, wy] = centre(grid, near[Math.floor(rng() * near.length)]), a = rng() * 6.283, r = 1 + rng() * LOOK;
    const x = wx + Math.cos(a) * r, y = wy + Math.sin(a) * r, tx = Math.floor(x), ty = Math.floor(y);
    if (!grid.inside(tx, ty) || !roomFor(grid, m, x, y)) continue;
    const i = ty * grid.w + tx, gap = toWater(grid, x, y);
    const damp = Math.exp(-gap / 1.4);                                     // el suelo de la orilla está húmedo, y una crecida lo tapa
    const bare = 1 - Math.min(1, (grid.grass[i] ?? 0) / 0.6);              // en la arena no hay pasto para el nido ni dónde esconderse
    const lost = avoid && Math.hypot(x - avoid.x, y - avoid.y) < 6 ? 2 : 0;
    const sc = shelterAt(grid, tx, ty) * (1.2 + nervous * 0.6) - damp * 4 - bare - (grid.map.bio[i] === B.beach ? 1 : 0)
      - gap * (0.1 + bold * 0.05) - Math.hypot(x - m.x, y - m.y) / 20 - dangerAt(m, x, y, tick) * 1.2 - lost + rng() * 0.3;
    if (sc > bs && walkable(grid, wx, wy, x, y)) { bs = sc; best = [x, y]; }
  }
  return best;
}
// Desde tierra, el agua de su lago más cercana a la que se llega caminando (si no hay camino derecho, la más cercana).
export function backToWater(grid, L, x, y) {
  const list = [];
  for (const i of waterOf(grid, L)) if (grid.lakeWet?.[i]) { const [a, b] = centre(grid, i); list.push([a, b, Math.hypot(a - x, b - y)]); }
  if (!list.length) return null;
  list.sort((p, q) => p[2] - q[2]);
  return list.slice(0, 40).find(p => walkable(grid, x, y, p[0], p[1])) ?? list[0];
}
