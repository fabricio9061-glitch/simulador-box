// Terreno de cerca a la misma escala que los sprites: 16 píxeles por casilla (los árboles, animales y casas usan 16).
// Se pinta por trozos de 16x16 casillas cuando la cámara se acerca, solo la tierra (el agua animada queda debajo),
// y se guardan los trozos ya hechos. Al editar el terreno se borran.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { B, RGB, FIRST_LAND } from '../world/biomes.js';

export const DETAIL = 16, CHUNK = 16;                     // píxeles por casilla y casillas por trozo
const ROCK = [84, 88, 98], CRACK = [58, 61, 70], ROCK_LIT = [118, 122, 132], SNOW = [242, 244, 247], SNOW_SH = [214, 222, 236];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
const cache = new Map();
let cacheKey = '';
const MAX = 220;

function paintChunk(map, sea, cx, cy) {
  const { W, H, elev, bio, seed } = map, T = DETAIL, N = CHUNK * T;
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N), p = img.data;
  const elevAt = (fx, fy) => {                                     // en casillas
    fx = Math.max(0, Math.min(W - 1.001, fx - 0.5)); fy = Math.max(0, Math.min(H - 1.001, fy - 0.5));
    const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, i = y0 * W + x0;
    return (elev[i] * (1 - ax) + elev[i + 1] * ax) * (1 - ay) + (elev[i + W] * (1 - ax) + elev[i + W + 1] * ax) * ay;
  };
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const X = cx * N + px, Y = cy * N + py, tx = (X / T) | 0, ty = (Y / T) | 0;
    if (tx >= W || ty >= H) continue;
    const b = bio[ty * W + tx];
    if (b < FIRST_LAND) continue;                                    // agua: transparente, se ve la animada
    const fx = (X + 0.5) / T, fy = (Y + 0.5) / T, j = hash(X, Y, seed + 3), d = BAYER[(Y & 3) * 4 + (X & 3)];
    const sl = (elevAt(fx, fy) - elevAt(fx - 0.5, fy - 0.5)) * 44, soft = Math.round(Math.max(-0.24, Math.min(0.2, sl)) / 0.06) * 0.06;
    let col, f;
    if (b === B.mountain || b === B.snow) {
      const h = (elevAt(fx, fy) - sea) / (1 - sea), n = (hash(X >> 3, Y >> 3, seed + 9) - 0.5) * 0.06;
      if (b === B.snow || h + n > 0.84) { col = soft < -0.05 ? SNOW_SH : SNOW; f = 1 + (j - 0.5) * 0.03; }
      else {
        const crack = hash(X >> 1, Y >> 2, seed + 31) > 0.93;               // grietas cortas
        col = crack ? CRACK : soft > 0.05 && j > 0.7 ? ROCK_LIT : ROCK;
        f = 1 + soft * 0.9 + (hash(X >> 2, Y >> 2, seed + 32) - 0.5) * 0.1 + (j - 0.5) * 0.04;
      }
    } else {
      // Borde entre biomas tramado (elige la casilla vecina según la cercanía, con un poco de ruido).
      const gx = fx - 0.5, gy = fy - 0.5, ax = gx - Math.floor(gx), ay = gy - Math.floor(gy);
      const wob = (hash(X >> 2, Y >> 2, seed + 40) - 0.5) * 0.5;
      const nx = Math.min(W - 1, Math.max(0, ax + d * 0.6 + wob > 0.5 ? Math.floor(gx) + 1 : Math.floor(gx)));
      const ny = Math.min(H - 1, Math.max(0, ay + d * 0.6 - wob > 0.5 ? Math.floor(gy) + 1 : Math.floor(gy)));
      const nb = bio[ny * W + nx], bb = nb >= FIRST_LAND && nb !== B.mountain && nb !== B.snow ? nb : b;
      col = RGB[bb];
      const blot = (hash(X >> 4, Y >> 4, seed + 21) - 0.5) * 0.06 + (hash(X >> 2, Y >> 2, seed + 22) - 0.5) * 0.04;
      f = 1 + soft + blot + (j - 0.5) * 0.03;
      const grassy = bb === B.meadow || bb === B.forest || bb === B.savanna || bb === B.hills;
      if (grassy) {                                                       // briznas: trazos verticales de 2 píxeles
        const k = hash(X, Y >> 1, seed + 50);
        if (k > 0.93) f *= 0.82; else if (k < 0.03) f *= 1.14;
      }
      if (bb === B.beach) f += (hash(X >> 1, Y >> 1, seed + 51) - 0.5) * 0.05;
      const r = hash(X >> 1, Y >> 1, seed + 52);                          // detalles de 2x2: flores, matas, piedritas
      if (bb === B.meadow && r > 0.9975) col = r > 0.9988 ? [240, 220, 120] : [236, 150, 160], f = 1;
      else if (bb === B.savanna && r > 0.996) col = [214, 190, 92], f = 1;
      else if ((bb === B.hills || bb === B.beach) && r < 0.002) col = [150, 146, 136], f = 1;
    }
    const o = (py * N + px) * 4;
    p[o] = Math.min(255, col[0] * f); p[o + 1] = Math.min(255, col[1] * f); p[o + 2] = Math.min(255, col[2] * f); p[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return c;
}

// Dibuja los trozos visibles; crea como mucho `budget` trozos nuevos por cuadro (los demás, en los siguientes).
export function drawTerrainDetail(ctx, map, sea, cam, vw, vh, budget = 3) {
  const key = `${map.seed}|${map.W}|${map.H}|${map.version ?? 0}|${sea}`;
  if (key !== cacheKey) { cache.clear(); cacheKey = key; }
  const span = CHUNK * TILE * cam.z;
  const x0 = Math.max(0, Math.floor(-cam.x / span)), y0 = Math.max(0, Math.floor(-cam.y / span));
  const x1 = Math.min(Math.ceil(map.W / CHUNK) - 1, Math.floor((vw - cam.x) / span)), y1 = Math.min(Math.ceil(map.H / CHUNK) - 1, Math.floor((vh - cam.y) / span));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const k = cy * 1000 + cx;
    let c = cache.get(k);
    if (!c) { if (budget-- <= 0) continue; c = paintChunk(map, sea, cx, cy); cache.set(k, c); if (cache.size > MAX) cache.delete(cache.keys().next().value); }
    else { cache.delete(k); cache.set(k, c); }                       // recién usado
    ctx.drawImage(c, cam.x + cx * span, cam.y + cy * span, span, span);
  }
}
