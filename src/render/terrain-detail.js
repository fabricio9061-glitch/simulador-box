// Terreno de cerca a la misma escala que los sprites: 16 píxeles por casilla (los árboles, animales y casas usan 16).
// Se pinta por trozos de 16x16 casillas cuando la cámara se acerca, solo la tierra (el agua y el barro de los lagos van encima, ver water.js), y se guardan los trozos ya hechos. Al editar el terreno se borran.
import { TILE } from './terrain-render.js?v=236';   // con versión: el navegador guarda los módulos 10 min y mezclaba los viejos con los nuevos
import { hash } from '../core/rng.js';
import { B, RGB, FIRST_LAND } from '../world/biomes.js';
import { shoreAt } from './water.js?v=236';
import { rockAt, nearRock, footBiome, isRock, PEBBLE } from './mountain.js';

export const DETAIL = 16, CHUNK = 16;                     // píxeles por casilla y casillas por trozo
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
const cache = new Map();
let cacheKey = '';
const MAX = 220;


function paintChunk(map, sea, cx, cy, lk) {
  const { W, H, elev, bio, seed } = map, T = DETAIL, N = CHUNK * T;
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const x = c.getContext('2d'), img = x.createImageData(N, N), p = img.data;
  const lerp2 = (arr, fx, fy, f) => {                                   // interpolación bilineal entre centros de casilla
    fx = Math.max(0, Math.min(W - 1.001, fx - 0.5)); fy = Math.max(0, Math.min(H - 1.001, fy - 0.5));
    const x0 = fx | 0, y0 = fy | 0, ax = fx - x0, ay = fy - y0, i = y0 * W + x0;
    return (f(i) * (1 - ax) + f(i + 1) * ax) * (1 - ay) + (f(i + W) * (1 - ax) + f(i + W + 1) * ax) * ay;
  };
  const elevAt = (fx, fy) => lerp2(elev, fx, fy, i => elev[i]);
  let hasLake = false;
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const X = cx * N + px, Y = cy * N + py, tx = (X / T) | 0, ty = (Y / T) | 0;
    if (tx >= W || ty >= H) continue;
    const fx = (X + 0.5) / T, fy = (Y + 0.5) / T, X2 = X >> 1, Y2 = Y >> 1;
    const d = BAYER[(Y2 & 3) * 4 + (X2 & 3)], j = hash(X2, Y2, seed + 3);
    // La orilla es la misma que usa el agua: tierra donde el promedio suave de "es tierra" supera 0.5.
    const L = shoreAt((X2 * 2 + 1) / T, (Y2 * 2 + 1) / T);
    const b = bio[ty * W + tx];
    if (lk && lk.id[ty * W + tx] >= 0) hasLake = true;
    let col, f = 1;
    if (L < 0.44) continue;                                              // agua
    {
      const land = b >= FIRST_LAND ? b : B.beach;                        // borde redondeado sobre casilla de agua: arena
      const sl = (elevAt(fx, fy) - elevAt(fx - 0.5, fy - 0.5)) * 44;
      const shade = Math.max(-0.1, Math.min(0.08, sl)), lvl = Math.round(shade / 0.05 + d * 0.8) * 0.05;  // 3-4 tonos tramados
      const rk = { mf: 0 }, rc = nearRock(map, tx, ty) ? rockAt(map, sea, (X2 * 2 + 1) / T, (Y2 * 2 + 1) / T, d, 1 / T, rk) : null;
      if (rc) { col = rc; f = 1 + (j - 0.5) * 0.03;                     // sierra con relieve (ver mountain.js)
      } else {
        // Borde entre biomas tramado en bloques de 2 píxeles.
        const gx = fx - 0.5, gy = fy - 0.5, ax = gx - Math.floor(gx), ay = gy - Math.floor(gy);
        const w2 = (hash(X >> 3, Y >> 3, seed + 40) - 0.5) * 0.5;
        const nx = Math.min(W - 1, Math.max(0, ax + d * 0.6 + w2 > 0.5 ? Math.floor(gx) + 1 : Math.floor(gx)));
        const ny = Math.min(H - 1, Math.max(0, ay + d * 0.6 - w2 > 0.5 ? Math.floor(gy) + 1 : Math.floor(gy)));
        const nb = bio[ny * W + nx];
        let bb = nb >= FIRST_LAND && !isRock(nb) ? nb : land;
        if (isRock(bb)) bb = footBiome(map, ty * W + tx);                // pie de la sierra: el pasto de alrededor
        if (L < 0.6) bb = B.beach;                                         // franja de arena junto al agua
        col = RGB[bb];
        f = 1 + lvl + (hash(X >> 4, Y >> 4, seed + 21) - 0.5) * 0.04 + (j - 0.5) * 0.035;
        const grassy = bb === B.meadow || bb === B.forest || bb === B.savanna || bb === B.hills;
        if (grassy) {                                                      // matas de pasto: trazos de 2x3 píxeles
          const k = hash(X2, (Y / 3) | 0, seed + 50);
          if (k > 0.95) f *= 0.86; else if (k < 0.025) f *= 1.1;
        }
        const r = hash(X2, Y2, seed + 52);                                 // flores, piedritas
        if (bb === B.meadow && r > 0.997) col = r > 0.9985 ? [240, 220, 120] : [236, 150, 160], f = 1;
        else if (bb === B.savanna && r > 0.996) col = [214, 190, 92], f = 1;
        else if ((bb === B.hills || bb === B.beach) && r < 0.002) col = [150, 146, 136], f = 1;
        if (rk.mf > 0.3) {                                                 // piedras sueltas al pie de la montaña: 4x3 puntos con luz y sombra
          const bx = X >> 2, by = Math.floor(Y / 3), q = hash(bx, by, seed + 66);
          if (rk.mf > 0.38) f *= 0.92;                                       // sombra del pie de la sierra sobre el pasto
          if (q < (rk.mf - 0.3) * 0.7) { const ox = X & 3, oy = Y - by * 3; col = oy === 2 ? PEBBLE[1] : ox === 0 && oy === 0 ? PEBBLE[2] : PEBBLE[0]; f = 1; if ((ox === 3 && oy === 0)) col = null; }
          else if (hash(X2, Y2, seed + 67) < (rk.mf - 0.3) * 0.4) { col = PEBBLE[1]; f = 1; }
        }
        if (!col) { col = RGB[bb]; f = 1 + lvl; }
      }
    }
    const o = (py * N + px) * 4;
    p[o] = Math.min(255, col[0] * f); p[o + 1] = Math.min(255, col[1] * f); p[o + 2] = Math.min(255, col[2] * f); p[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  c.hasLake = hasLake; c.lakeV = lk?.v;
  return c;
}

// ¿Ya están pintados todos los trozos que se ven? Entonces tapan todo el mapa y lo de abajo (el mapa chico y sus olas) no
// hace falta dibujarlo.
export function detailCovers(map, sea, cam, vw, vh) {
  if (cacheKey !== `${map.seed}|${map.W}|${map.H}|${map.version ?? 0}|${sea}`) return false;
  const span = CHUNK * TILE * cam.z;
  const x0 = Math.max(0, Math.floor(-cam.x / span)), y0 = Math.max(0, Math.floor(-cam.y / span));
  const x1 = Math.min(Math.ceil(map.W / CHUNK) - 1, Math.floor((vw - cam.x) / span)), y1 = Math.min(Math.ceil(map.H / CHUNK) - 1, Math.floor((vh - cam.y) / span));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) if (!cache.has(cy * 1000 + cx)) return false;
  return true;
}

// Dibuja los trozos visibles; crea como mucho `budget` trozos nuevos por cuadro (los demás, en los siguientes).
export function drawTerrainDetail(ctx, map, sea, cam, vw, vh, budget = 3, grid = null) {
  const lk = grid?.lakeId ? { id: grid.lakeId, wet: grid.lakeWet, v: grid.lakeVersion } : null;
  const key = `${map.seed}|${map.W}|${map.H}|${map.version ?? 0}|${sea}`;
  if (key !== cacheKey) { cache.clear(); cacheKey = key; }
  const span = CHUNK * TILE * cam.z, dp = ctx.getTransform().a || 1, snap = v => Math.round(v * dp) / dp;   // bordes en píxeles enteros: sin rendijas entre trozos
  const x0 = Math.max(0, Math.floor(-cam.x / span)), y0 = Math.max(0, Math.floor(-cam.y / span));
  const x1 = Math.min(Math.ceil(map.W / CHUNK) - 1, Math.floor((vw - cam.x) / span)), y1 = Math.min(Math.ceil(map.H / CHUNK) - 1, Math.floor((vh - cam.y) / span));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const k = cy * 1000 + cx;
    let c = cache.get(k);
    if (c && c.hasLake && lk && c.lakeV !== lk.v && budget > 0) { budget--; c = paintChunk(map, sea, cx, cy, lk); cache.set(k, c); }   // el lago subió o bajó
    if (!c) { if (budget-- <= 0) continue; c = paintChunk(map, sea, cx, cy, lk); cache.set(k, c); if (cache.size > MAX) cache.delete(cache.keys().next().value); }
    else { cache.delete(k); cache.set(k, c); }                       // recién usado
    const X = snap(cam.x + cx * span), Y = snap(cam.y + cy * span);
    ctx.drawImage(c, X, Y, snap(cam.x + (cx + 1) * span) - X, snap(cam.y + (cy + 1) * span) - Y);
  }
}
