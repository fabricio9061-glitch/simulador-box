import { fbm } from './noise.js';
import { hash } from '../core/rng.js';
import { BIOMES, B, FIRST_LAND, biomeAt } from './biomes.js';
import { placeVolcanoes } from './volcano.js';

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
  placeVolcanoes(map, sea);                                            // volcanes: raros, en lo alto
  carveLakes(map, sea);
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

// Lagos y estanques de agua dulce en las tierras bajas del interior, lejos de la costa y separados entre sí.
// Se hunde el terreno en una mancha de borde irregular; la orilla queda con pendiente suave.
export function carveLakes(map, sea) {
  const { W, H, elev, seed } = map, R = (a, b) => hash(a, b, seed + 913);
  classify(map, sea);
  const land = i => map.bio[i] >= FIRST_LAND;
  const coastFar = (x, y, d) => {
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, nx = Math.round(x + Math.cos(a) * d), ny = Math.round(y + Math.sin(a) * d);
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || !land(ny * W + nx)) return false; }
    return true;
  };
  const want = Math.round(W * H / 2400), placed = [];
  for (let t = 0; t < 4000 && placed.length < want; t++) {
    const x = 4 + Math.floor(R(t, 1) * (W - 8)), y = 4 + Math.floor(R(t, 2) * (H - 8)), i = y * W + x;
    const h = (elev[i] - sea) / (1 - sea);
    if (h < 0.08 || h > 0.42) continue;                              // ni playa ni montaña
    const big = placed.length % 3 !== 2, r = big ? 2.6 + R(t, 3) * 2.6 : 1.4 + R(t, 4) * 0.8;
    if (!coastFar(x, y, r + 5) || placed.some(([px, py]) => Math.hypot(px - x, py - y) < 16)) continue;
    if ((map.volcanoes ?? []).some(v => Math.hypot(v.x - x, v.y - y) < r * 2 + 11)) continue;   // al pie del volcán no hay lagos
    placed.push([x, y]);
    const ph = R(t, 5) * 6.28, ph2 = R(t, 6) * 6.28, sx = 1 + (R(t, 7) - 0.5) * 0.6;
    for (let dy = -Math.ceil(r * 2); dy <= Math.ceil(r * 2); dy++) for (let dx = -Math.ceil(r * 2); dx <= Math.ceil(r * 2); dx++) {
      const nx = x + dx, ny = y + dy; if (nx < 1 || ny < 1 || nx >= W - 1 || ny >= H - 1) continue;
      const a = Math.atan2(dy, dx), edge = r * (1 + 0.22 * Math.sin(a * 2 + ph) + 0.14 * Math.sin(a * 3 + ph2));
      const d = Math.hypot(dx * sx, dy) / edge, j = ny * W + nx;
      if (d < 1) elev[j] = Math.min(elev[j], sea - 0.02 - (1 - d) * 0.08);
      else if (d < 1.8) elev[j] = Math.min(elev[j], sea + 0.012 + (d - 1) * (elev[j] - sea));   // orilla baja
    }
  }
}
