// El desierto. No sale de la altura y la humedad como los demás biomas: es una región entera, marcada en map.painted. Una isla nueva
// trae uno donde más seco está, y con el pincel Desierto se pone donde uno quiera (en un mundo de antes, solo así).
// · Alrededor del agua dulce hay oasis: ahí la tierra es fértil (map.oasis), crece pasto y palmeras de dátiles, y se puede sembrar.
// · Lo demás es arena, pedregal y barro partido, casi sin pasto. Lo que vive ahí guarda agua: el cactus gigante, el nopal, la
//   biznaga, el mezquite de raíz honda, y las flores que esperan la lluvia.
// · Con sol se pierde más agua (dryAir) y el mediodía quema casi todo el año, no solo en verano (blazing).
import { B, FIRST_LAND, biomeAt } from './biomes.js';
import { fbm, valueNoise } from './noise.js';
import { hash } from '../core/rng.js';
import { HERB_K, PLANTS, PLANT_OF } from '../data/harvest.js';

const LOW = b => b === B.savanna || b === B.meadow || b === B.forest || b === B.hills || b === B.cherry;   // donde puede haber desierto

// Elige la región: la más seca de las tierras bajas, mejor si tiene un lago adentro (que va a ser su oasis).
export function placeDesert(map, sea) {
  const { W, H, elev, moist, seed } = map, S = W / 160, R = 10 + 7 * S, bio = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) bio[i] = biomeAt(elev[i], moist[i], sea);
  const salt = seaOf(bio, W, H);
  let best = null, top = 0;
  for (let cy = 4; cy < H - 4; cy += 3) for (let cx = 4; cx < W - 4; cx += 3) {
    let low = 0, dry = 0, lake = 0, n = 0;
    for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) {
      if (dx * dx + dy * dy > R * R) continue; n++;
      const x = Math.round(cx + dx), y = Math.round(cy + dy); if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x; if (LOW(bio[i])) { low++; dry += 0.62 - moist[i]; } else if (bio[i] < FIRST_LAND && !salt[i]) lake++;
    }
    if (low < n * 0.45) continue;
    const s = low / n * (1 + dry / low * 4) + Math.min(lake, 6) * 0.05 + hash(cx, cy, seed + 971) * 0.03;
    if (s > top) { top = s; best = [cx, cy]; }
  }
  if (!best) return;                                                    // una isla toda de sierra o muy chica: sin desierto
  const p = map.painted ??= new Uint8Array(W * H), [cx, cy] = best;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const d = Math.hypot(x - cx, (y - cy) * 1.1) / R + (fbm(x * 0.09, y * 0.09, seed + 972, 3) - 0.5) * 1.1 + (moist[y * W + x] - 0.45) * 0.9
      + (valueNoise(x / 2.3, y / 2.3, seed + 976) - 0.5) * 0.34;                                // el borde, mordido
    if (d < 0.9) p[y * W + x] = B.desert;
  }
}

// Qué agua es mar: la que llega al borde del mapa.
function seaOf(bio, W, H) {
  const N = W * H, sea = new Uint8Array(N), todo = [];
  for (let i = 0; i < N; i++) if (bio[i] < FIRST_LAND && (i < W || i >= N - W || i % W === 0 || i % W === W - 1)) { sea[i] = 1; todo.push(i); }
  while (todo.length) { const i = todo.pop(), x = i % W; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !sea[j] && bio[j] < FIRST_LAND) { sea[j] = 1; todo.push(j); } }
  return sea;
}

// Pone el desierto encima de los biomas de altura y humedad, con sus oasis. Lo llama classify cada vez que cambia el terreno.
export function layDesert(map) {
  const { W, H, bio, painted, seed } = map;
  map.oasis = null;
  if (!painted?.includes(B.desert)) return;
  const salt = seaOf(bio, W, H), oasis = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (painted[i] !== B.desert || !LOW(bio[i])) continue;
    const x = i % W, y = (i / W) | 0; let near = 9;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const X = x + dx, Y = y + dy, j = Y * W + X; if (X >= 0 && Y >= 0 && X < W && Y < H && bio[j] < FIRST_LAND && !salt[j]) near = Math.min(near, Math.hypot(dx, dy)); }
    if (near < 1.9 + valueNoise(x / 2.6, y / 2.6, (seed ?? 0) + 973) * 1.9) oasis[i] = near < 1.9 ? 2 : 1;
  }
  for (let i = 0; i < W * H; i++) if (painted[i] === B.desert && LOW(bio[i])) bio[i] = oasis[i] === 2 ? B.meadow : oasis[i] ? B.savanna : B.desert;
  map.oasis = oasis;
}

export const inDesert = (grid, x, y) => grid.map.bio[Math.floor(y) * grid.w + Math.floor(x)] === B.desert;
export const inOasis = (map, i) => map.oasis?.[i] > 0;
// Cuánto más rápido se pierde el agua del cuerpo: el aire del desierto seca, sobre todo con sol. Con lluvia, no.
export const dryAir = (grid, x, y, night) => (grid.weather === 'rain' || !inDesert(grid, x, y) ? 1 : night ? 1.1 : grid.season === 1 ? 1.5 : 1.3);
// En el desierto el mediodía quema de primavera a otoño.
export const blazing = (grid, x, y, hour) => (grid.season ?? 0) !== 3 && grid.weather !== 'rain' && hour >= 11 && hour < 16.5 && inDesert(grid, x, y);

// Las matas del desierto (nopal y biznaga) aparecen con él y se van con él: al crear el mundo y cuando se pinta terreno.
const CACTI = ['nopal', 'barrel'];
export function settleDesert(grid) {
  if (!grid.herb || (!grid.map.painted && !grid.hadDesert)) return;
  const { w: W, map } = grid, s = map.seed ?? 0, n = W * grid.h, herbs = CACTI.map(id => PLANTS[PLANT_OF[id]].herb);
  grid.hadDesert = true;
  for (let i = 0; i < n; i++) {
    const sand = map.bio[i] === B.desert, h = grid.herb[i];
    if (h && !PLANTS[HERB_K[h]].land.includes(map.bio[i]) && (sand || herbs.includes(h))) { grid.herb[i] = 0; grid.fruit[i] = 0; }
    if (!sand) continue;
    if (grid.bush[i]) { grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); }
  }
  return herbs;
}
// Qué cactus bajo crece en esta casilla de desierto (0: ninguno). Los nopales hacen manchones; la biznaga, suelta.
export function wildCactus(map, i) {
  if (map.bio[i] !== B.desert) return 0;
  const x = i % map.W, y = (i / map.W) | 0, s = map.seed ?? 0, r = hash(x, y, s + 974);
  if (r < (valueNoise(x / 5, y / 5, s + 975) - 0.4) * 0.6) return PLANTS[PLANT_OF.nopal].herb;
  return r > 0.955 ? PLANTS[PLANT_OF.barrel].herb : 0;
}
