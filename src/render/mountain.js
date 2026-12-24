// La forma de la sierra: dónde hay roca, qué tan alta es y qué pasto la rodea. Acá no se pinta nada: el dibujo (repisas,
// paredones y piedras caídas) lo hace ground.js con estos datos.
import { hash } from '../core/rng.js';
import { B, FIRST_LAND } from '../world/biomes.js';
import { vnoise as grid2, lerpArr } from './noise.js';

const vnoise = (x, y, k) => grid2(x * 0.82 + y * 0.57, y * 0.82 - x * 0.57, k);   // girado: que las lomas no queden alineadas con la pantalla
export const isRock = b => b === B.mountain || b === B.snow;

let F = null, FK = '', FM = null, FV = -1, FC = null, FN = -1, FL = -1;
// Campos por casilla, una vez por mapa: roca/nieve suavizables, distancia hacia adentro de la sierra
// y el pasto más cercano (para el pie de la montaña).
function fields(map) {
  if (F && FM === map && FV === map.version && FC === map.caves && FN === (map.caves?.length ?? 0) && FL === (map.volcanoes?.length ?? 0)) return F;   // se pregunta miles de veces por cuadro: sin armar la llave
  FM = map; FV = map.version; FC = map.caves; FN = map.caves?.length ?? 0; FL = map.volcanoes?.length ?? 0;
  const key = `${map.seed}|${map.W}|${map.H}|${map.version ?? 0}|${(map.caves ?? []).map(c => c.x + ',' + c.y).join()}|${(map.volcanoes ?? []).map(v => v.x + ',' + v.y).join()}`;
  if (F && FK === key) return F;
  const { W, H, bio } = map, N = W * H;
  const rock = new Float32Array(N), snow = new Float32Array(N), dist = new Float32Array(N), foot = new Uint8Array(N);
  const near = new Uint8Array(N);
  for (let i = 0; i < N; i++) { rock[i] = isRock(bio[i]) ? 1 : 0; snow[i] = bio[i] === B.snow ? 1 : 0; dist[i] = rock[i] ? 1e4 : 0; foot[i] = rock[i] ? 0 : bio[i]; }
  // distancia (chaflán 1 / 1.41) desde la casilla que no es roca más cercana, y su bioma
  const pass = (y0, y1, dy, x0, x1, dx) => {
    for (let y = y0; y !== y1; y += dy) for (let x = x0; x !== x1; x += dx) {
      const i = y * W + x;
      if (!rock[i]) continue;
      for (const [ox, oy, c] of [[-dx, 0, 1], [0, -dy, 1], [-dx, -dy, 1.414], [dx, -dy, 1.414]]) {
        const X = x + ox, Y = y + oy;
        if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        const j = Y * W + X;
        if (dist[j] + c < dist[i]) { dist[i] = dist[j] + c; foot[i] = foot[j]; }
      }
    }
  };
  pass(0, H, 1, 0, W, 1); pass(H - 1, -1, -1, W - 1, -1, -1);
  for (let i = 0; i < N; i++) {
    if (dist[i] > 1e3) dist[i] = 30;
    if (foot[i] < FIRST_LAND || isRock(foot[i])) foot[i] = B.hills;
  }
  // Alrededor de una cueva siempre asoma la roca: un peñasco que sube por atrás de la boca y se junta con la sierra, así la
  // cueva sale de la ladera (y no queda apoyada en el pasto). Es solo el dibujo: por ahí se camina igual que antes.
  const crag = new Uint8Array(N);
  for (const c of map.caves ?? []) for (let dy = -5; dy <= 1; dy++) for (let dx = -5; dx <= 5; dx++) {
    const x = c.x + dx, y = c.y + dy, i = y * W + x, r = Math.hypot(dx / 3.9, (dy + 1.4) / 2.5) + (hash(x, y, 77) - 0.5) * 0.45;
    if (x < 0 || y < 0 || x >= W || y >= H || r > 1 || bio[i] < FIRST_LAND) continue;
    if (!isRock(bio[i])) crag[i] = 1;
    if (dy <= 0 && dy >= -2 && Math.abs(dx) < 4) crag[i] = 2;
    rock[i] = 1; dist[i] = Math.max(dist[i], 0.7 + (1 - r) * 2.6);
  }
  // El volcán es la cumbre de un macizo: alrededor del cono la roca sigue, con lenguas que avanzan sobre el pasto y se juntan
  // con la sierra si está cerca. También es solo el dibujo.
  for (const v of map.volcanoes ?? []) for (let dy = -6; dy <= 13; dy++) for (let dx = -13; dx <= 13; dx++) {
    const x = v.x + dx, y = v.y + dy, i = y * W + x;
    if (x < 0 || y < 0 || x >= W || y >= H || bio[i] < FIRST_LAND) continue;
    const wide = 4.6 + Math.max(0, Math.min(6, dy + 2)) * 0.75, r = Math.hypot(dx / wide, (dy - 3) / 6.6) + (vnoise(x / 2.3, y / 2.3, (map.seed ?? 1) + 78) - 0.5) * 0.75 + (hash(x, y, 79) - 0.5) * 0.15;
    if (r > 1) continue;
    if (!isRock(bio[i])) crag[i] = 1;
    rock[i] = 1; dist[i] = Math.max(dist[i], 0.7 + (1 - r) * 3.2);
  }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let r = 0;
    for (let dy = -2; dy <= 2 && !r; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && rock[Y * W + X]) { r = 1; break; } }
    near[y * W + x] = r;
  }
  F = { W, H, rock, snow, dist, foot, near, crag, seed: map.seed ?? 1 };
  FK = key;
  return F;
}

// ¿Hay roca cerca de esta casilla? (si no, ahí el suelo es solo pasto o arena)
export function nearRock(map, tx, ty) { return fields(map).near[ty * map.W + tx] === 1; }
// ¿Es del peñasco de una cueva? (ahí el pasto sale solo en las grietas)
export const onCrag = (map, i) => fields(map).crag[i] > 0;
// ¿Es el paredón de una cueva? (de pie no crece nada: ni matas ni flores)
export const onCliff = (map, i) => fields(map).crag[i] === 2;
// Bioma de pasto que rodea la sierra en esta casilla.
export function footBiome(map, i) { return fields(map).foot[i]; }

// Cuánta roca hay en un punto (en casillas): más de 0,5 es sierra, y entre 0,2 y 0,5, el pie. El borde va torcido, nunca recto.
export function rockMass(map, fx, fy) {
  const F = fields(map), s = F.seed;
  const ux = fx + (vnoise(fx / 2, fy / 2, s + 808) - 0.5) * 2.4, uy = fy + (vnoise(fx / 2, fy / 2, s + 809) - 0.5) * 2.4;
  return lerpArr(F.rock, F.W, F.H, ux, uy) + (vnoise(fx * 1.6, fy * 1.6, s + 810) - 0.5) * 0.3 + (vnoise(fx * 4, fy * 4, s + 811) - 0.5) * 0.12;
}
// Altura de la roca en un punto: el pie es bajo y el corazón de la sierra alto, con crestas que se ramifican.
export function rockHeight(map, sea, fx, fy) {
  const F = fields(map), s = F.seed, d = lerpArr(F.dist, F.W, F.H, fx, fy);
  const base = 1 - Math.exp(-Math.max(0, d - 0.3) / 3.2);
  const e = Math.max(0, (lerpArr(map.elev, F.W, F.H, fx, fy) - sea) / (1 - sea) - 0.56);
  const wx = fx + (vnoise(fx / 3, fy / 3, s + 801) - 0.5) * 2, wy = fy + (vnoise(fx / 3, fy / 3, s + 802) - 0.5) * 2;
  const r1 = 1 - Math.abs(2 * vnoise(wx / 2.7, wy / 2.7, s + 803) - 1), r2 = 1 - Math.abs(2 * vnoise(wx / 1.2, wy / 1.2, s + 804) - 1);
  return base * 0.9 + e * 1.3 + (r1 * r1 * 0.55 + r2 * r2 * 0.14) * Math.min(1, base * 1.5 + 0.2);
}
// Cuánta nieve eterna hay en un punto (más de 0,5: cumbre nevada).
export function snowMass(map, fx, fy) { const F = fields(map); return lerpArr(F.snow, F.W, F.H, fx, fy); }
