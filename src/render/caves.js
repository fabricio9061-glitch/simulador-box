// Dibujo de las cuevas de piedra (las de los murciélagos y las que eligen los osos). La roca de alrededor la pinta el terreno (render/mountain.js): acá
// solo va el paredón que mira al sur, con los mismos grises de la sierra, y la boca que se hunde en él. Arriba termina en un
// filo con luz donde asoma el pasto, a los costados se deshace en la ladera y al pie quedan piedras caídas y tierra pisada.
// Cada cueva tiene su forma: un arco, una grieta alta o una boca baja y ancha. Misma escala que el resto (16 píxeles por casilla).
import { TILE } from './terrain-render.js';
import { vnoise, bayer } from './noise.js';
import { outlined } from './sprites.js';
import { hash } from '../core/rng.js';
import { RGB } from '../world/biomes.js';
import { footBiome } from './mountain.js';
import { snowCover } from '../world/seasons.js';
import { caveSeed } from '../world/caves.js';
import { drawSleepers } from './bear-den.js';

const ROCK = [[50, 48, 58], [72, 70, 80], [100, 98, 106], [134, 130, 134], [170, 164, 160]], DEEP = [[20, 18, 24], [30, 27, 34], [42, 39, 48]];
const DIRT = [[150, 124, 86], [128, 103, 70], [106, 84, 58]], SNOW = [[244, 247, 252], [222, 230, 244]], STRAW = [[206, 178, 104], [176, 144, 78], [150, 108, 56]];
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const W = 104, H = 54, CX = 52, FOOT = 45, memo = new Map();
const MOUTHS = [{ w: 11, h: 17, p: 2 }, { w: 7.5, h: 23, p: 1.5 }, { w: 15, h: 12, p: 2.4 }];   // arco, grieta, boca baja

function caveSprite(c, grid, snow, bed = false) {
  const key = `${c.x}|${c.y}|${grid.map.seed}|${snow}|${bed}`;
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 60) memo.clear();
  const sd = caveSeed(grid, c), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), img = x.createImageData(W, H), d = img.data, M = MOUTHS[sd % 3], mx = CX + (sd % 7) - 3;
  const turf = RGB[footBiome(grid.map, c.y * grid.w + c.x)], n = (a, b, k) => vnoise(a, b, sd + k);
  const put = (a, b, col, al = 255) => { if (a < 0 || b < 0 || a >= W || b >= H) return; const o = (b * W + a) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = al; };
  // el filo del paredón: alto sobre la boca, cae a los costados a escalones
  const top = px => { const u = (px - mx) / 46; return FOOT - 34 + Math.abs(u) ** 2.2 * 30 + (n(px / 7, 1, 1) - 0.5) * 9 + (n(px / 2.5, 5, 2) - 0.5) * 3; };
  const foot = px => FOOT - Math.abs((px - mx) / 46) ** 3 * 6 + (n(px / 5, 9, 3) - 0.5) * 4;
  const inside = (px, py) => {                                           // <1: adentro de la boca (borde irregular)
    const u = (px - mx + (n(py / 4, 3, 4) - 0.5) * 3) / M.w, v = (FOOT + 1 - py) / (M.h + (n(px / 3, 7, 5) - 0.5) * 3);
    return v < 0 ? 9 : Math.abs(u) ** M.p + v ** 2;
  };
  const rib = (px, py) => { const q = px + (n(px / 12, py / 9, 6) - 0.5) * 12; return Math.abs(2 * n(q / 8, py / 22, 7) - 1) * 0.7 + Math.abs(2 * n(q / 4, py / 7, 8) - 1) * 0.3; };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const t = top(px), f = foot(px), dd = bayer(px >> 1, py >> 1), side = Math.abs(px - mx) / 46;
    if (py < t || py > f || side > 1) continue;
    if (side > 0.7 && (side - 0.7) / 0.3 > 0.5 + dd * 0.95) continue;     // a los costados se deshace en la ladera
    const m = inside(px, py);
    if (m < 1) {                                                         // la boca: el fondo no se ve; cerca de la entrada, el piso y las paredes toman algo de luz
      const deep = (1 - m) * 1.6 + (FOOT - py) / M.h * 0.5 + dd * 0.25;
      let col = DEEP[deep > 0.75 ? 0 : deep > 0.35 ? 1 : 2];
      if (py > FOOT - 3 && Math.abs(px - mx) < M.w * 0.75) col = mix(col, DIRT[2], 0.25 + (py - FOOT + 3) * 0.12);
      put(px, py, col); continue;
    }
    // la pared: costillas de roca que bajan torcidas, con luz de arriba a la izquierda, y grietas entre una y otra
    const h = rib(px, py), gx = h - rib(px - 1.5, py), gy = h - rib(px, py - 2);
    let lit = 2.15 + gx * 6 + gy * 3 + (h - 0.45) * 1.2 + (n(px / 2, py / 2, 9) - 0.5) * 0.7 + dd * 0.7 - (py - t) / 34 * 0.6;
    if (h < 0.07) lit = Math.min(lit, 1) - 0.3;                           // la grieta
    if (py - t < 2.2) lit = 3.6 + dd;                                      // el filo de arriba agarra el sol
    if (m < 1.45) lit -= py < FOOT - M.h * 0.55 ? 1.1 : 0.5;               // la roca se mete hacia la boca
    if (f - py < 2) lit -= 0.7;
    let col = ROCK[Math.max(0, Math.min(4, Math.round(lit)))];
    if (n(px / 4, py / 5, 10) > 0.7 && lit > 1.2) col = mix(col, turf, 0.4);   // musgo del color del lugar
    if (snow && (py - t < 3 || (gy < -0.08 && n(px / 3, py, 11) > 0.45))) col = SNOW[dd > 0 ? 1 : 0];
    put(px, py, col);
  }
  // tierra pisada que sale de la boca y se pierde en el pasto
  if (!snow) for (let py = FOOT - 1; py < H; py++) for (let px = 0; px < W; px++) {
    const u = (px - mx) / (M.w + 6), v = (py - FOOT + 1) / 9, r = u * u + v * v + (n(px / 3, py / 2, 12) - 0.5) * 0.5;
    if (r < 0.55 + bayer(px >> 1, py >> 1) * 0.8) put(px, py, DIRT[Math.min(2, Math.floor(n(px / 2, py / 1.5, 13) * 3))]);
  }
  // la cama del oso, que asoma en la entrada
  if (bed) for (let px = Math.ceil(-M.w * 0.8); px <= M.w * 0.8; px++) for (let py = 0; py < 3; py++) if (hash(px, py, sd + 8) > 0.25 + py * 0.15) put(mx + px, FOOT + py - 1, STRAW[Math.floor(hash(px, py, sd + 9) * 3)]);
  // piedras caídas al pie, más grandes cerca de la pared
  for (let k = 0; k < 11; k++) {
    const a = hash(k, 1, sd), px = Math.round(mx + (a < 0.5 ? -1 : 1) * (M.w + 1 + hash(k, 2, sd) * 26)), py = Math.round(foot(px) + hash(k, 3, sd) * 5), r = 1 + hash(k, 4, sd) * (k < 4 ? 3 : 1.4);
    for (let y = -Math.ceil(r); y <= r; y++) for (let q = -Math.ceil(r); q <= r; q++) if ((q / r) ** 2 + (y / r / 0.8) ** 2 <= 1.1) put(px + q, py + y, snow && y < -r * 0.2 ? SNOW[0] : ROCK[y > r * 0.35 ? 1 : q + y < -r * 0.3 ? 4 : q > r * 0.4 ? 2 : 3]);
  }
  // el pasto cuelga del filo y crece entre las piedras
  if (!snow) for (let px = 6; px < W - 6; px++) {
    if (n(px / 5, 2, 14) < 0.48 || Math.abs(px - mx) > 40) continue;
    const t = Math.round(top(px)), L = 1 + Math.floor(hash(px, 5, sd) * 4), up = 1 + Math.floor(hash(px, 6, sd) * 3);
    for (let k = -up; k < L; k++) put(px, t + k, turf.map(v => v * (k < 0 ? 1.12 : k > 1 ? 0.62 : 0.82)));
  }
  if (!snow) for (let k = 0; k < 16; k++) {
    const px = Math.round(mx + (hash(k, 7, sd) - 0.5) * 84), py = Math.round(foot(px)) + 2;
    if (Math.abs(px - mx) < M.w + 1) continue;
    for (let q = 0; q < 3; q++) for (let y = 0; y < 2 + hash(k, q, sd) * 3; y++) put(px + q, py - y, turf.map(v => v * (y ? 0.95 : 0.7)));
  }
  x.putImageData(img, 0, 0);
  memo.set(key, cv);
  return cv;
}

// who: { zz: cuántos osos duermen adentro }.
export function drawCave(ctx, cam, grid, it, sel = false, who = null, timeMs = 0) {
  const c = grid.caves[it.cave], S = TILE * cam.z / 16;
  const x = cam.x + (c.x + 0.5) * TILE * cam.z - CX * S, y = cam.y + (c.y + 1) * TILE * cam.z - (FOOT + 1) * S, white = snowCover(grid.tickNow ?? 0), bed = (grid.bearDens ?? []).some(o => o.cave === it.cave && o.bed > 0.4), sp = caveSprite(c, grid, white > 0.5, bed);
  if (sel) ctx.drawImage(outlined(sp, '#f2c94c'), x - S, y - S, (W + 2) * S, (H + 2) * S);   // elegida: borde amarillo
  else if (white > 0 && white < 1) {                                       // la nieve se junta de a poco
    ctx.drawImage(caveSprite(c, grid, false, bed), x, y, W * S, H * S);
    ctx.globalAlpha = white; ctx.drawImage(caveSprite(c, grid, true, bed), x, y, W * S, H * S); ctx.globalAlpha = 1;
  } else ctx.drawImage(sp, x, y, W * S, H * S);
  if (who?.zz) drawSleepers(ctx, grid, cam.x + (c.x + 0.5) * TILE * cam.z, y + (FOOT + 1) * S, S, timeMs);
}
