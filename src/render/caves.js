// La boca de las cuevas de piedra (las de los murciélagos y las que eligen los osos). La cueva no es un dibujo apoyado en la
// montaña: el paredón es parte de la sierra y lo pinta el terreno (caveWalls en ground.js). Acá va solo el hueco que se hunde en
// él, con sus piedras, el pasto que cuelga y la tierra pisada de la entrada, con los mismos tonos y el mismo grano que la roca.
// Cada cueva tiene su forma: un arco, una grieta alta o una boca baja y ancha.
import { TILE } from './terrain-render.js?v=931';
import { vnoise } from './noise.js';
import { outlined } from './sprites.js';
import { hash } from '../core/rng.js';
import { RGB } from '../world/biomes.js';
import { footBiome } from './mountain.js?v=931';
import { coldAt } from '../world/frost.js';
import { caveSeed } from '../world/caves.js';
import { drawArt } from './cave-art.js?v=931';
import { drawSleepers } from './bear-den.js?v=931';

const ROCK = [[43, 41, 53], [58, 56, 68], [78, 76, 87], [102, 100, 108], [129, 126, 130], [157, 152, 150]], DEEP = [[17, 15, 21], [25, 22, 30], [36, 33, 42], [50, 47, 58]];
const DIRT = [[150, 124, 86], [128, 103, 70], [106, 84, 58]], SNOW = [[244, 247, 252], [222, 230, 244]], STRAW = [[206, 178, 104], [176, 144, 78], [150, 108, 56]];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const W = 104, H = 54, CX = 52, FOOT = 45, memo = new Map();
const MOUTHS = [{ w: 6, h: 9, p: 2.2 }, { w: 4.2, h: 12, p: 1.7 }, { w: 8.5, h: 7, p: 2.6 }];   // arco, grieta, boca baja (en puntos del terreno: 8 por casilla)

function caveSprite(c, grid, snow, bed = false, wall = false) {
  const key = `${c.x}|${c.y}|${grid.map.seed}|${snow}|${bed}|${wall}|${(c.art ?? []).map(a => a.k[0] + a.c[0] + (a.n ?? '')).join('')}`;
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 60) memo.clear();
  const sd = caveSeed(grid, c), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), img = x.createImageData(W, H), d = img.data, M = MOUTHS[sd % 3], turf = RGB[footBiome(grid.map, c.y * grid.w + c.x)], n = (a, b, k) => vnoise(a, b, sd + k);
  // un punto del dibujo, del mismo tamaño que los del terreno (2x2 píxeles). a: desde el medio de la boca; b: hacia arriba desde el pie
  const put = (a, b, col) => { const X = CX + a * 2, Y = FOOT - 1 - b * 2; if (X < 0 || Y < 0 || X + 1 >= W || Y + 1 >= H) return; for (let q = 0; q < 4; q++) { const o = ((Y + (q >> 1)) * W + X + (q & 1)) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; } };
  const inside = (a, b) => {                                             // <1: adentro de la boca (borde partido, no una curva)
    const u = (a + 0.5 + (n(b / 2.2, 3, 4) - 0.5) * 2.6) / M.w, v = (b + 0.5) / (M.h + (n(a / 1.8, 7, 5) - 0.5) * 2.6);
    return Math.abs(u) ** M.p + v ** 2;
  };
  for (let b = 0; b < M.h + 5; b++) for (let a = -Math.ceil(M.w) - 4; a <= M.w + 4; a++) {
    const m = inside(a, b);
    if (m < 1) {                                                         // el hueco: el fondo no se ve; a la izquierda y arriba lo tapa la sombra, y a la derecha y en el piso entra algo de luz
      const lit = a / M.w * 0.5 + m * 0.75 - b / M.h * 0.45 + (n(a / 2, b / 2, 6) - 0.5) * 0.35;
      put(a, b, b < 1.5 && m < 0.8 ? mix(DEEP[2], DIRT[2], 0.45 - b * 0.2) : DEEP[lit > 0.72 ? 3 : lit > 0.42 ? 2 : lit > 0.1 ? 1 : 0]);
    } else {                                                             // el marco: piedras del mismo paredón que se meten hacia adentro. Es angosto y se corta: más allá sigue la montaña
      const near = inside(a * 0.86, Math.max(0, b - 1.2));
      if (near >= 1 || n(a / 2.2, b / 2.2, 7) < 0.36) continue;
      const under = b > M.h * 0.6;
      put(a, b, ROCK[under ? (n(a / 1.5, b, 8) > 0.55 ? 3 : 4) : a < 0 ? (n(a, b / 2, 8) > 0.5 ? 1 : 2) : (n(a, b / 2, 8) > 0.5 ? 3 : 2)]);
      if (snow && under) put(a, b, SNOW[n(a, b, 9) > 0.5 ? 0 : 1]);
    }
  }
  // tierra pisada que sale de la boca y se pierde en el suelo
  if (!snow) for (let b = 0; b > -5; b--) for (let a = -Math.ceil(M.w) - 3; a <= M.w + 3; a++) {
    if (b === 0 && inside(a, 0) >= 1) continue;
    const u = a / (M.w + 2), v = b / 4.6, r = u * u + v * v + (n(a / 1.8, b / 1.4, 12) - 0.5) * 0.7;
    if (r < 0.8) put(a, b, DIRT[Math.min(2, Math.floor(n(a / 1.5, b, 13) * 3 + (r > 0.6 ? 0.5 : 0)))]);
  }
  // la cama del oso, que asoma en la entrada
  if (bed) for (let a = Math.ceil(-M.w * 0.8); a <= M.w * 0.8; a++) for (let b = 0; b < 2; b++) if (hash(a, b, sd + 8) > 0.25 + b * 0.2) put(a, b, STRAW[Math.floor(hash(a, b, sd + 9) * 3)]);
  // piedras caídas a los lados de la entrada
  for (let k = 0; k < 6; k++) {
    const side = k % 2 ? 1 : -1, a = Math.round(side * (M.w + 0.5 + hash(k, 2, sd) * 5)), b = -Math.round(hash(k, 3, sd) * 3), w = 2 + Math.floor(hash(k, 4, sd) * 3), h = w > 2 ? 3 : 2;
    for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) {
      if (w > 2 && (q === 0 || q === w - 1) && y === h - 1) continue;    // esquinas gastadas
      put(a + q, b + y, snow && y === h - 1 ? SNOW[0] : ROCK[y === 0 ? 1 : y === h - 1 ? 5 : q === w - 1 ? 2 : 4]);
    }
  }
  // el pasto cuelga sobre la boca
  if (!snow) for (let a = -Math.ceil(M.w) - 2; a <= M.w + 2; a++) {
    if (n(a / 3, 2, 14) < 0.55) continue;
    let t = 0; while (t < M.h + 3 && inside(a, t) < 1) t++;
    const L = 1 + Math.floor(hash(a, 5, sd) * 3);
    if (t > 2) for (let k = 0; k <= L; k++) put(a, t - k, turf.map(v => v * (k === 0 ? 0.95 : k === L ? 0.55 : 0.75)));
  }
  if (wall) for (let Y = 2; Y < FOOT; Y += 2) for (let X = 0; X < W; X += 2) {   // en la ficha no está la sierra detrás: se le pone un pedazo de paredón, para que las marcas tengan dónde ir
    const o = (Y * W + X) * 4, u = Math.abs(X + 1 - CX) / CX, t = 1 - Y / FOOT; if (d[o + 3] || t + u ** 4 * 0.8 + (n(X / 9, 1, 15) - 0.5) * 0.3 > 0.96) continue;
    const col = ROCK[1 + Math.floor(n(X / 7, Y / 11, 16) * 2.4)]; for (let q = 0; q < 4; q++) { const k = ((Y + (q >> 1)) * W + X + (q & 1)) * 4; d[k] = col[0]; d[k + 1] = col[1]; d[k + 2] = col[2]; d[k + 3] = 255; }
  }
  if (c.art?.length) drawArt((X, Y, col, k) => {                          // las marcas de los neandertales. La pared es del terreno: acá van con transparencia, para que se vea la piedra
    if (X < 0 || Y < 0 || X >= W || Y >= H) return; const o = (Y * W + X) * 4; if (d[o + 3] === 255) for (let q = 0; q < 3; q++) d[o + q] += (col[q] - d[o + q]) * k; else { d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = Math.round(k * 255); }
  }, c.art, CX, Math.ceil(M.w) * 2 + 5, FOOT, sd);
  x.putImageData(img, 0, 0);
  memo.set(key, cv);
  return cv;
}

// who: { zz: cuántos osos duermen adentro }.
export function drawCave(ctx, cam, grid, it, sel = false, who = null, timeMs = 0) {
  const c = grid.caves[it.cave], S = TILE * cam.z / 16;
  const x = cam.x + (c.x + 0.5) * TILE * cam.z - CX * S, y = cam.y + (c.y + 1) * TILE * cam.z - (FOOT + 1) * S, bed = (grid.bearDens ?? []).some(o => o.cave === it.cave && o.bed > 0.4), sp = caveSprite(c, grid, coldAt(grid, c.x, c.y + 1), bed, !!it.card && c.art?.length > 0);
  if (sel) ctx.drawImage(outlined(sp, '#f2c94c'), x - S, y - S, (W + 2) * S, (H + 2) * S);   // elegida: borde amarillo
  else ctx.drawImage(sp, x, y, W * S, H * S);
  if (who?.zz) drawSleepers(ctx, cam, grid, cam.x + (c.x + 0.5) * TILE * cam.z, y + (FOOT + 1) * S, S, timeMs);
}
