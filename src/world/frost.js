// La tierra nevada: el único lugar de la isla donde hace frío y donde nieva (climate.js: cuando en el resto llueve, acá nieva). Como el
// desierto y la selva, es una región marcada en map.painted: una isla nueva trae una en tierra baja, mejor al norte, y con el pincel Nieve se
// pone donde uno quiera (en un mundo de antes, solo así). Cómo es una de verdad (taiga y tundra), y qué se tomó de ahí:
// · El suelo está helado casi todo el año: la tierra es pobre y hay poco pasto (GRASS_MAX). No se puede sembrar.
// · El bosque es de pinos, separados, con algún abedul pelado, y se abre en llanos sin un árbol (stand).
// · En la nieve se camina más lento (COST) y el fuego casi no corre (DAMP).
// · Los animales de ahí tienen el pelo doble y no pasan frío (HARDY); a los demás, el frío les gasta la grasa. La gente necesita abrigo,
//   leña y un fuego (human-needs.js y hearth.js).
import { B, FIRST_LAND, biomeAt } from './biomes.js';
import { fbm, valueNoise } from './noise.js';
import { hash } from '../core/rng.js';

const LOW = new Set([B.savanna, B.meadow, B.forest, B.hills]);
export const DAMP = 0.2;                              // cuánto se propaga el fuego, contra 1 en los demás biomas
export const HARDY = new Set(['wolf', 'bear', 'deer', 'moose', 'fox', 'rabbit', 'mouse', 'goat', 'boar', 'sheep']);

// Cómo se ven las plantas en cada bioma: 3, con nieve o peladas; 0, en flor; 1, verdes. En cada lugar es siempre igual: no hay estaciones.
export const lookOf = bio => (bio === B.frost ? 3 : bio === B.cherry ? 0 : 1);
export const frostTile = (grid, i) => grid.map.bio[i] === B.frost;
// ¿Hace frío ahí? x, y pueden tener decimales.
export const coldAt = (grid, x, y) => grid.map.bio[Math.floor(y) * grid.w + Math.floor(x)] === B.frost;
export const snowingAt = (grid, x, y) => grid.weather === 'rain' && coldAt(grid, x, y);
export const coldFor = (w, grid, e) => { const p = w.get(e, 'Position'); return !!p && coldAt(grid, p.x, p.y); };

// Lo que no aguanta el frío donde se acaba de poner nieve: las flores y el pasto alto.
export function freeze(grid) {
  const { bio } = grid.map;
  for (let i = 0; i < bio.length; i++) if (bio[i] === B.frost) {
    if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
    grid.grass[i] = Math.min(grid.grass[i], grid.grassMax(i));
  }
}

// Elige la región: tierra baja lo más al norte posible, lejos del desierto, de la selva y del volcán, y sin comerse el bosque grande (los
// jaguares y los monos lo necesitan).
export function placeFrost(map, sea) {
  const { W, H, elev, moist, seed } = map, R = 9 + 6 * W / 160, FAR = R + 9, bio = new Uint8Array(W * H), p = map.painted ??= new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) bio[i] = biomeAt(elev[i], moist[i], sea);
  let best = null, top = 0;
  for (let cy = 4; cy < H - 4; cy += 3) for (let cx = 4; cx < W - 4; cx += 3) {
    let low = 0, warm = 0, n = 0;
    for (let dy = -FAR; dy <= FAR; dy += 2) for (let dx = -FAR; dx <= FAR; dx += 2) {
      const d = Math.hypot(dx, dy); if (d > FAR) continue; if (d <= R) n++;
      const x = Math.round(cx + dx), y = Math.round(cy + dy); if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x; if (p[i]) warm++; else if (d <= R && LOW.has(bio[i])) low += bio[i] === B.forest ? 0.75 : 1;                    // que el desierto y la selva queden lejos
    }
    if (low < n * 0.35) continue;
    let s = low / n * (1.5 - cy / H) - warm / n * 3 + hash(cx, cy, seed + 991) * 0.03;
    if ((map.volcanoes ?? []).some(v => Math.hypot(v.x - cx, v.y - cy) < R + 8)) s *= 0.4;
    if (s > top) { top = s; best = [cx, cy]; }
  }
  if (!best) return;                                                    // no entra una: la isla queda sin nieve
  const [cx, cy] = best;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = Math.hypot(x - cx, (y - cy) * 1.1) / R + (fbm(x * 0.09, y * 0.09, seed + 992, 3) - 0.5) * 1.1
      + (valueNoise(x / 2.3, y / 2.3, seed + 993) - 0.5) * 0.3;                                // el borde, mordido
    if (d < 0.95 && !p[i] && bio[i] >= FIRST_LAND) p[i] = B.frost;
  }
  reachSea(map, bio);
}
// Si el mar queda cerca, la nieve llega hasta el agua: ahí viven las focas, los pingüinos y los osos polares (cold-shore.js).
const REACH = 8, STRIP = 5;
function reachSea({ W, H, seed, painted: p }, bio) {
  const near = (is, over, max) => {                                      // a cuántos pasos queda cada casilla
    const d = new Uint8Array(W * H).fill(255); let ring = []; for (let i = 0; i < W * H; i++) if (is(i)) { d[i] = 0; ring.push(i); }
    for (let k = 1; k <= max; k++) { const next = []; for (const i of ring) for (const j of [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < W * H && d[j] > k && over(j)) { d[j] = k; next.push(j); } ring = next; }
    return d;
  };
  const land = i => bio[i] >= FIRST_LAND, snow = near(i => p[i] === B.frost && land(i), i => land(i) && (!p[i] || p[i] === B.frost), REACH + 4), sea = near(i => !land(i), land, STRIP + 2);
  for (let i = 0; i < W * H; i++) if (!p[i] && land(i)) {
    const n = (valueNoise((i % W) / 3, ((i / W) | 0) / 3, seed + 995) - 0.5) * 5;
    if (snow[i] < 255 && snow[i] + Math.max(0, sea[i] - 1) * 0.6 <= REACH + n && sea[i] <= STRIP + n * 0.5) p[i] = B.frost;
  }
}
// Cuánto bosque hay en esta casilla de nieve: de 0,2 (un llano casi sin árboles) a 1,5 (el pinar).
const shoreBy = ({ W, H, bio }, i) => { const x = i % W, y = (i / W) | 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (x + a >= 0 && x + a < W && y + b >= 0 && y + b < H && bio[(y + b) * W + x + a] < FIRST_LAND) return true; return false; };   // pegado al mar, el viento no deja crecer nada
export const stand = (map, i) => (shoreBy(map, i) ? 0 : 1) * (0.2 + 1.3 * Math.max(0, Math.min(1, (valueNoise((i % map.W) / 9, ((i / map.W) | 0) / 9, (map.seed ?? 0) + 994) - 0.3) * 2.2)));
