// Terreno de cerca a la misma escala que los sprites: 16 píxeles por casilla (los árboles, animales y casas usan 16).
// Se pinta por trozos de 16x16 casillas cuando la cámara se acerca, solo la tierra (el agua animada queda debajo),
// y se guardan los trozos ya hechos. Al editar el terreno se borran.
import { TILE, aroundMap } from './terrain-render.js?v=227';   // con versión: el navegador guarda los módulos 10 min y mezclaba los viejos con los nuevos
import { hash } from '../core/rng.js';
import { B, RGB, FIRST_LAND } from '../world/biomes.js';
import { rockAt, nearRock, footBiome, isRock, PEBBLE } from './mountain.js';

export const DETAIL = 16, CHUNK = 16;                     // píxeles por casilla y casillas por trozo
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16 - 0.5);
const cache = new Map();
let cacheKey = '';
const MAX = 220;

// Agua por profundidad (bajas → profundas), en bandas tramadas de 2 píxeles.
const WATER = [[86, 178, 222], [62, 146, 208], [48, 120, 190], [38, 98, 166], [28, 70, 134]];
const MUD = [158, 126, 88], MUD_WET = [112, 88, 62], MUD_CRACK = [116, 90, 60];
const FOAM = [236, 246, 252], SURF = [150, 214, 236], WET = [196, 176, 116];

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
  // Un lago que bajó deja barro: cuenta como tierra para el borde redondeado.
  const dryBed = i => lk && lk.id[i] >= 0 && !lk.wet[i];
  const landAt = (fx, fy) => lerp2(bio, fx, fy, i => bio[i] >= FIRST_LAND || dryBed(i) ? 1 : 0);
  let hasLake = false, hasBed = false;
  if (lk) for (let ty = Math.max(0, cy * CHUNK - 1); ty < Math.min(H, cy * CHUNK + CHUNK + 1) && !hasBed; ty++) for (let tx = Math.max(0, cx * CHUNK - 1); tx < Math.min(W, cx * CHUNK + CHUNK + 1); tx++) if (dryBed(ty * W + tx)) { hasBed = true; break; }
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const X = cx * N + px, Y = cy * N + py, tx = (X / T) | 0, ty = (Y / T) | 0;
    if (tx >= W || ty >= H) continue;
    const fx = (X + 0.5) / T, fy = (Y + 0.5) / T, X2 = X >> 1, Y2 = Y >> 1;
    const d = BAYER[(Y2 & 3) * 4 + (X2 & 3)], j = hash(X2, Y2, seed + 3);
    // Costa redondeada: la tierra es donde el promedio suave de "es tierra" supera 0.5 (con un temblor leve).
    const wob = (hash(X >> 3, Y >> 3, seed + 60) - 0.5) * 0.16 + (hash(X2, Y2, seed + 61) - 0.5) * 0.05;
    const L = landAt(fx, fy) + wob;
    const b = bio[ty * W + tx];
    if (lk && lk.id[ty * W + tx] >= 0) hasLake = true;
    let col, f = 1;
    if (L < 0.5) {                                                       // agua
      const dep = Math.max(0, Math.min(1, (sea - elevAt(fx, fy)) / 0.2));
      if (L > 0.44) col = FOAM;
      else if (L > 0.34) col = SURF;
      else {
        const band = Math.max(0, Math.min(WATER.length - 1, Math.floor(dep * (WATER.length - 1) + 0.5 + d * 0.6)));
        col = WATER[band];
        const rip = hash(X >> 3, Y >> 1, seed + 62);                       // ondas quietas: trazos horizontales cortos
        if (rip > 0.965 && ((X >> 1) & 3) !== 0) f = 1.12;
        f += (j - 0.5) * 0.025;
      }
    } else if (lk && hasBed && lerp2(bio, fx, fy, i => dryBed(i) ? 1 : 0) + wob > 0.5) {   // lecho de lago al descubierto: barro
      const crack = L > 0.66 && hash(X >> 1, Y >> 2, seed + 63) > 0.9;
      col = L < 0.58 ? MUD_WET : crack ? MUD_CRACK : MUD;
      f = 1 + (j - 0.5) * 0.08 + (hash(X >> 3, Y >> 3, seed + 64) - 0.5) * 0.06;
      if (L < 0.58 && hash(X >> 2, Y, seed + 65) > 0.97) col = SURF;      // charquitos
    } else {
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
        col = L < 0.54 ? WET : RGB[bb];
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

// Brillos del agua de cerca: destellos cortos que aparecen y se corren, a la misma escala de píxel.
export function drawWaterSparkles(ctx, map, cam, vw, vh, timeMs, grid = null) {
  const { W, H, bio, seed } = map, z = TILE * cam.z, u = z / DETAIL;
  const x0 = Math.max(0, Math.floor(-cam.x / z)), y0 = Math.max(0, Math.floor(-cam.y / z));
  const x1 = Math.min(W - 1, Math.ceil((vw - cam.x) / z)), y1 = Math.min(H - 1, Math.ceil((vh - cam.y) / z));
  const t = timeMs / 1000;
  ctx.fillStyle = 'rgba(220,240,255,0.75)';
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (bio[ty * W + tx] >= FIRST_LAND || (grid?.lakeWet && grid.lakeId[ty * W + tx] >= 0 && !grid.lakeWet[ty * W + tx])) continue;
    const h = hash(tx, ty, seed + 70);
    if (h > 0.22) continue;
    const ph = (t * (0.35 + h) + h * 17) % 3;                              // vive 1 de cada 3 segundos
    if (ph > 1) continue;
    const len = ph < 0.25 || ph > 0.75 ? 2 : 4;
    const sx = cam.x + tx * z + (2 + ((h * 97) % 8) + ph * 3) * u, sy = cam.y + ty * z + (3 + ((h * 53) % 10)) * u;
    ctx.fillRect(Math.round(sx), Math.round(sy), Math.ceil(len * u), Math.ceil(u));
  }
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

// Mar abierto alrededor del mapa visto de cerca: el mismo azul hondo, las mismas ondas quietas y los mismos brillos que
// el mar del mapa a 16 píxeles por casilla, para que no se note dónde termina el mapa.
let openPat = null, openSeed = null;
export function drawOpenSeaDetail(ctx, map, cam, vw, vh, timeMs) {
  const { W, H, seed } = map, z = TILE * cam.z, u = z / DETAIL, N = 256, out = aroundMap(ctx, cam, W * z, H * z, vw, vh);
  if (!out.length) return;
  if (!openPat || openSeed !== seed) {
    const c = document.createElement('canvas'); c.width = N; c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N), p = img.data, col = WATER[WATER.length - 1];
    for (let Y = 0; Y < N; Y++) for (let X = 0; X < N; X++) {
      const X2 = X >> 1, Y2 = Y >> 1, j = hash(X2, Y2, seed + 3);
      let f = 1;
      if (hash(X >> 3, Y >> 1, seed + 62) > 0.965 && ((X >> 1) & 3) !== 0) f = 1.12;   // ondas quietas
      f += (j - 0.5) * 0.025;
      const o = (Y * N + X) * 4; p[o] = Math.min(255, col[0] * f); p[o + 1] = Math.min(255, col[1] * f); p[o + 2] = Math.min(255, col[2] * f); p[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    openPat = ctx.createPattern(c, 'repeat'); openSeed = seed;
  }
  ctx.save();
  openPat.setTransform?.(new DOMMatrix([u, 0, 0, u, cam.x, cam.y]));
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = openPat; for (const r of out) ctx.fillRect(...r);
  const t = timeMs / 1000;                                               // brillos que aparecen y se van (como en el mapa)
  ctx.fillStyle = 'rgba(220,240,255,0.75)';
  const x0 = Math.floor(-cam.x / z) - 1, y0 = Math.floor(-cam.y / z) - 1, x1 = Math.ceil((vw - cam.x) / z), y1 = Math.ceil((vh - cam.y) / z);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    if (tx >= 0 && ty >= 0 && tx < W && ty < H) continue;
    const h = hash(tx, ty, seed + 70);
    if (h > 0.22) continue;
    const ph = (t * (0.35 + h) + h * 17) % 3;
    if (ph > 1) continue;
    const len = ph < 0.25 || ph > 0.75 ? 2 : 4;
    ctx.fillRect(Math.round(cam.x + tx * z + (2 + ((h * 97) % 8) + ph * 3) * u), Math.round(cam.y + ty * z + (3 + ((h * 53) % 10)) * u), Math.ceil(len * u), Math.ceil(u));
  }
  ctx.restore();
}
