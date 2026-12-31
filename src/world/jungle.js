// La selva. Como el desierto, es una región entera marcada en map.painted: una isla nueva trae una en la tierra baja más húmeda, y con
// el pincel Selva se pone donde uno quiera (en un mundo de antes, solo así). Cómo es una de verdad, y qué se tomó de ahí:
// · Está siempre verde y no nieva adentro. Hay pisos: ceibas gigantes que asoman, la bóveda de caobas, y abajo helechos y bananeros.
// · Al piso llega muy poca luz (cerca del 2 %): casi no hay pasto. Donde entra más luz la maraña se cierra (lo que se llama jungla),
//   así que la selva tiene partes más tupidas y otras más abiertas (thicket).
// · La hojarasca se pudre enseguida y la lluvia lava la tierra: para sembrar es pobre (GROW_SPEED, en farm.js), pero el monte
//   talado vuelve antes que en otro lado (REGROWTH). Como está húmeda, el fuego casi no corre (DAMP).
import { B, FIRST_LAND, biomeAt } from './biomes.js';
import { fbm, valueNoise } from './noise.js';
import { hash } from '../core/rng.js';

const LOW = new Set([B.savanna, B.meadow, B.forest, B.hills]);
export const DAMP = 0.3;                              // cuánto se propaga el fuego, contra 1 en los demás biomas
export const REGROWTH = 8.5;                          // en lo húmedo el tocón se pudre en día y medio (en el resto, en tres: REGROW_DAYS, trees.js)

// Elige la región: la más húmeda de las tierras bajas, lejos del desierto y del volcán.
export function placeJungle(map, sea) {
  const { W, H, elev, moist, seed } = map, R = 9 + 6 * W / 160, bio = new Uint8Array(W * H), p = map.painted ??= new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) bio[i] = biomeAt(elev[i], moist[i], sea);
  let best = null, top = 0;
  for (let cy = 4; cy < H - 4; cy += 3) for (let cx = 4; cx < W - 4; cx += 3) {
    let low = 0, wet = 0, dry = 0, n = 0;
    for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) {
      if (dx * dx + dy * dy > R * R) continue; n++;
      const x = Math.round(cx + dx), y = Math.round(cy + dy); if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x; if (p[i] === B.desert) dry++; else if (LOW.has(bio[i])) { low++; wet += moist[i] - 0.4; }
    }
    if (low < n * 0.4) continue;
    let s = low / n * (1 + wet / low * 4) - dry / n * 2 + hash(cx, cy, seed + 981) * 0.03;
    if ((map.volcanoes ?? []).some(v => Math.hypot(v.x - cx, v.y - cy) < R + 8)) s *= 0.4;
    if (s > top) { top = s; best = [cx, cy]; }
  }
  if (!best) return;                                                    // una isla toda de sierra o muy chica: sin selva
  const [cx, cy] = best;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = Math.hypot(x - cx, (y - cy) * 1.1) / R + (fbm(x * 0.09, y * 0.09, seed + 982, 3) - 0.5) * 1.1 - (moist[i] - 0.5) * 0.9
      + (valueNoise(x / 2.3, y / 2.3, seed + 983) - 0.5) * 0.34;                               // el borde, mordido
    if (d < 0.85 && !p[i] && bio[i] >= FIRST_LAND) p[i] = B.jungle;
  }
}
// Cuán tupida es la selva en esta casilla: de 0,75 (se camina entre los troncos) a 1,25 (la maraña).
export const thicket = (map, i) => 0.75 + 0.5 * Math.max(0, Math.min(1, (valueNoise((i % map.W) / 7, ((i / map.W) | 0) / 7, (map.seed ?? 0) + 984) - 0.25) * 2));
