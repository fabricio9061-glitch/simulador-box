import { fbm } from './noise.js';
import { BIOMES, B, FIRST_LAND, biomeAt } from './biomes.js';

export const SIZES = [[96, 72], [160, 120], [240, 180]];

// Crea el mapa: altura y humedad de 0 a 1 por casilla, más el bioma.
// params = { seed, sea, shape (0 isla .. 1 archipiélago), size (0..2) }
export function generateTerrain({ seed, sea, shape, size }) {
  const [W, H] = SIZES[size];
  const elev = new Float32Array(W * H), moist = new Float32Array(W * H), bio = new Uint8Array(W * H);
  const fr = (2.2 + shape * 5) / Math.max(W, H) * 1.6, falloff = 1.15 - shape * 0.55;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const nx = x / W * 2 - 1, ny = y / H * 2 - 1;
    const d = Math.min(1.2, Math.hypot(nx, ny * W / H * 0.85) / 1.05);
    let e = fbm(x * fr, y * fr, seed, 6);
    e = e * 1.15 + 0.17 - falloff * d * d - Math.max(0, d - 0.9) * 1.5;   // caída hacia los bordes
    const ridge = 1 - Math.abs(fbm(x * fr * 1.7, y * fr * 1.7, seed + 77, 4) * 2 - 1);
    e += Math.max(0, e - 0.55) * ridge * ridge * 0.35;                    // crestas de montaña
    elev[y * W + x] = Math.max(0, Math.min(1, e));
    moist[y * W + x] = fbm(x * fr * 1.3 + 50, y * fr * 1.3, seed + 999, 4);
  }
  const map = { W, H, seed, elev, moist, bio, stats: null };
  classify(map, sea);
  return map;
}

// Recalcula biomas (tras pintar o cambiar el nivel del mar) y cuenta casillas por bioma.
export function classify(map, sea) {
  const counts = new Array(BIOMES.length).fill(0);
  let land = 0;
  for (let i = 0; i < map.W * map.H; i++) {
    const b = biomeAt(map.elev[i], map.moist[i], sea);
    map.bio[i] = b; counts[b]++;
    if (b >= FIRST_LAND) land++;
  }
  const pct = n => Math.round(n / (map.W * map.H) * 100);
  map.stats = { land: pct(land), forest: pct(counts[B.forest]), mountain: pct(counts[B.mountain] + counts[B.snow]) };
  return map.stats;
}

// Pincel circular: kind = 'raise' | 'lower' | 'wet' | 'dry'.
export function brush(map, tx, ty, radius, kind) {
  const amt = { raise: 0.035, lower: -0.035 }[kind];
  for (let y = ty - radius; y <= ty + radius; y++) for (let x = tx - radius; x <= tx + radius; x++) {
    if (x < 0 || y < 0 || x >= map.W || y >= map.H) continue;
    const d = Math.hypot(x - tx, y - ty) / radius;
    if (d > 1) continue;
    const w = 1 - d * d, i = y * map.W + x;
    if (amt) map.elev[i] = Math.max(0, Math.min(1, map.elev[i] + amt * w));
    else map.moist[i] = Math.max(0, Math.min(1, map.moist[i] + (kind === 'wet' ? 0.06 : -0.06) * w));
  }
}
