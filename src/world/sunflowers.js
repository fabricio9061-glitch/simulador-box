// Los girasoles: dónde entran, cómo se siembran solos y hasta dónde se juntan. Que no se pisen con nada lo decide flowerClash
// (flower-room.js); acá está lo que es solo de ellos.
// (Está en un archivo aparte para que el navegador no mezcle un módulo viejo con uno nuevo: ver «Módulos en caché» en ARQUITECTURA.)
import { B } from './biomes.js';
import { hash } from '../core/rng.js';
import { valueNoise } from './noise.js';
import { buildingTiles } from './ground.js';
import { FLOWERS, canFlower } from './insects.js';

const SUN = 5, THICK = { [B.meadow]: 0.5, [B.savanna]: 0.58 };           // el número en FLOWERS, y dónde hay manchones (DENSITY, en insects.js)
const isSun = k => k === SUN;

// ¿Queda sobre el dibujo de una casa? Es mucho más ancho y alto que su pie, y la flor sobresale para arriba.
export function byHouse(grid, i) {
  const now = grid.tickNow ?? 0, n = (grid.buildVersion ?? 0) * 1e4 + (grid.planList?.length ?? 0); let C = grid.sunRoofs;
  if (!C || C.w !== grid._cw || C.n !== n || now < C.at || now - C.at >= 100) C = grid.sunRoofs = { w: grid._cw, n, at: now, set: buildingTiles(grid, 1) };
  return C.set.has(i);
}
// Un girasol nuevo en i: le hace sombra a la flor baja que hubiera ahí o justo detrás, y ella se va.
export function plantTall(grid, i, k, nectar = 0) {
  const up = i - grid.w;
  grid.flower[i] = k; grid.nectar[i] = nectar;
  if (grid.flower[up] && !isSun(grid.flower[up])) { grid.flower[up] = 0; grid.nectar[up] = 0; }
}
// ¿Ya hay muchos juntos? Las raíces y las hojas caídas del girasol frenan a los demás, también a sus propias semillas.
export function crowded(grid, i) {
  let n = 0;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (isSun(grid.flower[i + dy * grid.w + dx])) n++;
  return n >= 5;
}
// El claro libre más cercano a la casilla i, o -1. Un poco al azar, que no queden en fila.
export function nearRoom(grid, i, k, can, reach) {
  const x0 = i % grid.w, y0 = (i / grid.w) | 0; let best = -1, bd = 1e9;
  for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
    const x = x0 + dx, y = y0 + dy, d = Math.hypot(dx, dy) + hash(x, y, 91) * 1.5, j = y * grid.w + x;
    if (d < bd && x > 0 && y > 0 && x < grid.w - 1 && y < grid.h - 1 && !isSun(grid.flower[j]) && can(grid, j, k)) { bd = d; best = j; }
  }
  return best;
}
// ¿Qué especie le toca a este rincón? (como kindFor, en insects.js)
const OF = {};
const kindAt = (grid, x, y, b) => { const c = OF[b] ??= FLOWERS.map((f, k) => (f?.biomes.includes(b) ? k : 0)).filter(Boolean); return c[Math.min(c.length - 1, Math.floor(valueNoise(x / 9, y / 9, (grid.map.seed ?? 0) + 801) * c.length))]; };
// Los que la semilla del mundo quiso y no entraron donde caían (pegados a un tronco, a una mata o a otro) van al claro más cercano.
// Una vez por mundo (se guarda en grid.sunned): al crearlo, y al abrir uno de antes de la v322, que quedó casi sin ninguno.
export function sowSunflowers(grid) {
  if (grid.sunned || !grid.flower) return 0;
  grid.sunned = 1;
  const { w: W, h: H, map } = grid, seed = map.seed ?? 0; let n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, b = map.bio[i], th = THICK[b];
    if (th == null || isSun(grid.flower[i]) || valueNoise(x / 6, y / 6, seed + 800) < th || hash(x, y, seed + 802) > 0.5 || kindAt(grid, x, y, b) !== SUN) continue;
    const j = nearRoom(grid, i, SUN, canFlower, 9);
    if (j >= 0 && !crowded(grid, j)) { plantTall(grid, j, SUN, 60); n++; }
  }
  grid.flowerCount = (grid.flowerCount ?? 0) + n;
  return n;
}
