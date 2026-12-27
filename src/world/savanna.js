// La sabana. Un poco sale sola de la altura y la humedad (los llanos secos); además, una isla nueva trae una región entera, marcada en
// map.painted, en la tierra baja más seca y de ser posible pegada al desierto, y con el pincel Sabana se pone donde uno quiera.
// Cómo es una de verdad, y qué se tomó de ahí:
// · Un mar de pasto alto con árboles sueltos: el sol llega al suelo entre uno y otro, y por eso el pasto crece por todos lados.
// · Los árboles no están parejos: hay montecitos de acacias y llanos enormes sin ninguno (clump). Cada tanto, un baobab.
// · Los termiteros salen a distancias parejas, porque cada colonia defiende su terreno. Alrededor la tierra es más rica y el pasto crece más
//   (PLOS Biology, 2010: de 20 a 120 metros entre uno y otro). Son hormigueros (insects.js) que en la sabana se ven y se llaman así.
// · Se prende fuego fácil, y rebrota enseguida.
import { TICKS_PER_DAY } from '../core/time.js';
import { B, FIRST_LAND, biomeAt } from './biomes.js';
import { fbm, valueNoise } from './noise.js';
import { hash } from '../core/rng.js';

const LOW = new Set([B.savanna, B.meadow, B.hills, B.forest]);

export function placeSavanna(map, sea) {
  const { W, H, elev, moist, seed } = map, R = 9 + 6 * W / 160, bio = new Uint8Array(W * H), p = map.painted ??= new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) bio[i] = biomeAt(elev[i], moist[i], sea);
  let best = null, top = 0;
  for (let cy = 4; cy < H - 4; cy += 3) for (let cx = 4; cx < W - 4; cx += 3) {
    let low = 0, dry = 0, other = 0, sand = 0, n = 0;
    for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) {
      if (dx * dx + dy * dy > R * R) continue; n++;
      const x = Math.round(cx + dx), y = Math.round(cy + dy); if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const i = y * W + x; if (p[i]) { other++; if (p[i] === B.desert) sand++; } else if (LOW.has(bio[i])) { low++; dry += 0.55 - moist[i]; }
    }
    if (low < n * 0.35) continue;
    let s = low / n * (1 + dry / low * 3) - (other - sand) / n * 0.8 + Math.min(0.12, sand / n * 0.6) + hash(cx, cy, seed + 991) * 0.03;   // al lado del desierto, mejor: es el paso de uno al otro
    if ((map.volcanoes ?? []).some(v => Math.hypot(v.x - cx, v.y - cy) < R + 8)) s *= 0.4;
    if (s > top) { top = s; best = [cx, cy]; }
  }
  if (!best) return;                                                    // una isla sin llanos: solo la que salga de la humedad
  const [cx, cy] = best;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, d = Math.hypot(x - cx, (y - cy) * 1.1) / R + (fbm(x * 0.09, y * 0.09, seed + 992, 3) - 0.5) * 1.1 + (moist[i] - 0.45) * 0.7
      + (valueNoise(x / 2.3, y / 2.3, seed + 993) - 0.5) * 0.34;                               // el borde, mordido
    if (d < 0.88 && !p[i] && bio[i] >= FIRST_LAND) p[i] = B.savanna;
  }
}
// Cuántos árboles tiene la sabana en esta casilla: de 0,25 (el llano pelado) a 2,2 (un montecito). La que sale de la humedad queda pareja,
// como en los mundos de antes.
export const clump = (map, i) => (map.painted?.[i] !== B.savanna ? 1 : 0.25 + 1.95 * Math.max(0, Math.min(1, (valueNoise((i % map.W) / 6, ((i / map.W) | 0) / 6, (map.seed ?? 0) + 994) - 0.4) * 2.2)));

// ---- termiteros ----
export const isTermite = (grid, a) => { if (a.sp) return a.sp === 'termite'; const i = Math.floor(a.y) * grid.w + Math.floor(a.x); return (grid.map.under ?? grid.map.bio)[i] === B.savanna; };
export const TERMITE_GAP = 8;                                             // casillas entre un termitero y otro
// El pasto crece más rápido alrededor de un termitero vivo: la tierra que remueven es más rica.
export const RICH_R = 3.2;
export function richSoil(grid) {
  const n = grid.anthills?.length ?? 0, now = grid.tickNow ?? 0, C = grid._rich;
  if (C && C.n === n && C.v === (grid.map.version ?? 0) && now >= C.at && now - C.at < TICKS_PER_DAY) return C.set;
  const set = new Set();
  for (const a of grid.anthills ?? []) if (!a.dead && isTermite(grid, a)) for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (Math.hypot(dx, dy) <= RICH_R && grid.inside(a.x + dx, a.y + dy)) set.add((a.y + dy) * grid.w + a.x + dx);
  Object.defineProperty(grid, '_rich', { value: { n, v: grid.map.version ?? 0, at: now, set }, writable: true, configurable: true, enumerable: false });
  return set;
}
