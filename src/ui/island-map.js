// El mapa de «Mundo nuevo»: la isla que se va a crear, dibujada en chico. Usa el mismo terreno que la partida (world/terrain.js), pero
// pinta punto por punto y no casilla por casilla: la costa sale de la altura y los bordes entre biomas van torcidos, así no se ven cuadraditos.
import { generateTerrain, classify } from '../world/terrain.js';
import { B, RGB, FIRST_LAND } from '../world/biomes.js';
import { isleTile } from '../world/ice-isle.js';
import { hash } from '../core/rng.js';
import { vnoise, lerpArr, bayer } from '../render/noise.js';
import { hueShade } from '../render/pixel-light.js?v=694';

const pack = c => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const STEPS = [0.62, 0.76, 0.89, 1, 1.09, 1.2];                           // de la sombra a la luz
const ramp = c => STEPS.map(k => pack(hueShade(...c, k, 0.7)));
const SOIL = RGB.map(ramp), CLIFF = ramp([132, 126, 128]), ICE = ramp([206, 226, 240]);
SOIL[B.frost] = ramp([226, 234, 244]); SOIL[B.snow] = ramp([240, 243, 248]);
// El agua, de lo hondo a la orilla; los lagos, dulces, más claros y verdosos.
const SEA = ['#17305c', '#1b3a6b', '#1f4a86', '#2459a0', '#2f70b4', '#3a86c8', '#5aa6d6'].map(hex), LAKE = ['#2a6a9a', '#3a83ae', '#52a0c0'].map(hex), FOAM = hex('#a9d8e8'), EDGE = hex('#7fb2d4');
function hex(s) { return pack([1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16))); }
// Copas: sombra, cuerpo y luz. Cuántas hay por casilla en cada bioma.
const crown = (c, odds) => ({ t: [0.58, 0.84, 1.08].map(k => pack(hueShade(...c, k, 0.8))), odds });
const TREES = { [B.forest]: crown([52, 118, 50], 0.62), [B.jungle]: crown([30, 98, 62], 0.85), [B.cherry]: crown([232, 158, 186], 0.85), [B.frost]: crown([64, 104, 92], 0.16), [B.hills]: crown([88, 118, 62], 0.12), [B.meadow]: crown([70, 140, 58], 0.05), [B.savanna]: crown([140, 144, 62], 0.07), [B.desert]: crown([96, 128, 70], 0.03) };

export const makeIsland = generateTerrain, floodIsland = classify;

// Qué agua es mar (la que llega al borde del mapa) y cuántas lagunas quedan adentro.
function waters(map) {
  const { W, H, bio } = map, N = W * H, kind = new Uint8Array(N), wet = i => bio[i] < FIRST_LAND; let lakes = 0;
  const fill = (from, k) => { let n = 0; const todo = [from]; kind[from] = k; while (todo.length) { const i = todo.pop(), x = i % W; n++; for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < N && !kind[j] && wet(j)) { kind[j] = k; todo.push(j); } } return n; };
  for (let i = 0; i < N; i++) if (!kind[i] && wet(i) && (i < W || i >= N - W || i % W === 0 || i % W === W - 1)) fill(i, 1);
  for (let i = 0; i < N; i++) if (!kind[i] && wet(i) && fill(i, 2) > 5) lakes++;
  return { kind, lakes };
}

// Pinta la isla en el lienzo, que ya viene con la medida justa para que cada punto caiga entero en la pantalla. Devuelve lo que se cuenta al lado.
export function drawIsland(cv, map, sea) {
  const { W, H, elev, bio, seed } = map, cw = cv.width, ch = cv.height, k = cw / W, ctx = cv.getContext('2d'), im = ctx.createImageData(cw, ch), px = new Uint32Array(im.data.buffer);
  const { kind, lakes } = waters(map), at = (x, y) => clamp(y | 0, 0, H - 1) * W + clamp(x | 0, 0, W - 1);
  for (let Y = 0; Y < ch; Y++) for (let X = 0; X < cw; X++) {
    const fx = (X + 0.5) / k, fy = (Y + 0.5) / k, i = at(fx, fy), e = lerpArr(elev, W, H, fx, fy), grain = bayer(X, Y);
    if (e < sea) {
      const d = sea - e;
      if (kind[i] === 2 || (kind[i] === 0 && [i - 1, i + 1, i - W, i + W].some(j => kind[j] === 2))) px[Y * cw + X] = LAKE[clamp(Math.round(2.2 - d * 26 + grain * 0.6), 0, 2)];
      else px[Y * cw + X] = d < 0.007 ? FOAM : SEA[clamp(Math.round(6 - d * 32 + (vnoise(fx / 7, fy / 5, seed + 5) - 0.5) * 1.6 + grain * 0.7 + (vnoise(fx / 5, fy * 1.1, seed + 10) > 0.83 ? 1 : 0)), 0, 6)];
      continue;
    }
    let j = at(fx + (vnoise(fx * 0.8, fy * 0.8, seed + 1) - 0.5) * 2.4, fy + (vnoise(fx * 0.8, fy * 0.8, seed + 2) - 0.5) * 2.4);
    if (bio[j] < FIRST_LAND) j = i;
    const b = bio[j] < FIRST_LAND ? B.beach : bio[j], isle = isleTile(map, j);
    const slope = e - lerpArr(elev, W, H, fx - 1, fy - 1), high = b === B.mountain || b === B.snow;
    let t = 3 + clamp(slope * (high ? 46 : 60), -2.4, 2) + (vnoise(fx * 1.3, fy * 1.3, seed + 3) - 0.5) * 1.3 + grain * 0.6;
    if (isle) {                                                              // el témpano: chato, con vetas azules y el canto en sombra abajo
      const crack = Math.abs(vnoise(fx / 6, fy / 4, seed + 4) - 0.5); t = crack < 0.025 ? 1.6 : 3.3 + (vnoise(fx / 3, fy / 3, seed + 6) - 0.5) * 2.4 + grain * 0.5;
      if (elev[at(fx, fy + 1.3)] < sea) { px[Y * cw + X] = EDGE; continue; }
      if (elev[at(fx - 1, fy - 1)] < sea) t = 5;
    }
    px[Y * cw + X] = (isle ? ICE : b === B.mountain ? CLIFF : SOIL[b])[clamp(Math.round(t), 0, 5)];
  }
  ctx.putImageData(im, 0, 0);
  // Los árboles, de arriba para abajo: cada uno con su sombra a la derecha y la luz a la izquierda.
  const r = Math.max(1.35, k * 0.42), dot = (x, y, c) => { if (x >= 0 && y >= 0 && x < cw && y < ch) px[(y | 0) * cw + (x | 0)] = c; };
  const step = Math.max(1, 3.4 / k);                                         // en un mapa grande visto en chico, un árbol cada varias casillas
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) {
    const i = at(x, y), kindOf = TREES[bio[i]], a = Math.round(x), b = Math.round(y);
    if (!kindOf || isleTile(map, i) || hash(a, b, seed + 7) > kindOf.odds) continue;
    const cx = (x + 0.2 + hash(a, b, seed + 8) * 0.6 * step) * k, cy = (y + 0.2 + hash(a, b, seed + 9) * 0.6 * step) * k;
    for (let v = Math.floor(cy - r); v <= cy + r; v++) for (let u = Math.floor(cx - r); u <= cx + r; u++) {
      const p = u + 0.5 - cx, q = v + 0.5 - cy; if (p * p + q * q <= r * r) dot(u, v, kindOf.t[p + q < -r * 0.55 ? 2 : p + q > r * 0.6 ? 0 : 1]);
    }
  }
  for (const v of map.volcanoes ?? []) {                                       // el cráter, con la lava adentro
    const R = Math.max(2.4, 1.7 * k), hot = hex('#f08a3c'), glow = hex('#ffd87a'), rim = pack([58, 48, 56]);
    for (let q = -R; q <= R; q++) for (let u = -R; u <= R; u++) { const d = Math.hypot(u, q * 1.7) / R; if (d < 1) dot((v.x + 0.5) * k + u, (v.y + 0.5) * k + q, d > 0.68 ? rim : d > 0.34 ? hot : glow); }
  }
  ctx.putImageData(im, 0, 0);
  return { land: map.stats.land, lakes, volcanoes: (map.volcanoes ?? []).length };
}
