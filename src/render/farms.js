// Los campos: estacas y cordel en los recién marcados, el espantapájaros, y en qué orden se dibuja el trigo (que se pinta en
// wheat.js). De cerca, cada casilla de trigo se ordena con los aldeanos y animales, así quien camina por el campo queda metido
// entre las espigas. La tierra arada la pinta ground.js.
import { settings } from '../core/settings.js?v=489';
import { drawRow } from './herbs.js?v=489';
import { syncWheat, wheatFrame, drawWheat } from './wheat.js?v=489';
import { scarecrowFrame, SCARE_W, SCARE_H } from './scarecrow.js?v=489';
import { FARM } from '../world/farm.js';
import { hash } from '../core/rng.js';
import { TILE } from './terrain-render.js?v=489';

const tilled = (grid, x, y) => grid.inside(x, y) && grid.farm[y * grid.w + x] >= FARM.TILLED;
const zoned = (grid, x, y) => grid.inside(x, y) && grid.farm[y * grid.w + x] >= FARM.ZONED;
// El viento: una onda que cruza el campo en diagonal; da el cuadro (0 derecho, 1 y 2 inclinado).
const windFrame = (x, y, timeMs) => { const s = Math.sin(timeMs / 650 - x * 0.55 - y * 0.25); return s > 0.55 ? 2 : s > 0 ? 1 : 0; };

let sorted = { n: -1, list: [] };
const inOrder = grid => {                                           // de arriba hacia abajo, para que las hileras se tapen bien
  if (sorted.n !== grid.farmList.length || sorted.src !== grid.farmList) sorted = { n: grid.farmList.length, src: grid.farmList, list: [...grid.farmList].sort((a, b) => a - b) };
  return sorted.list;
};

// ---- al ras del suelo: las estacas de los campos marcados y, de lejos, el trigo (de cerca va en cropItems) ----
export function drawFields(ctx, grid, cam, vw, vh, hd, timeMs) {
  const t = TILE_OF(cam), W = grid.w;
  syncWheat(grid); wheatFrame();
  for (const i of inOrder(grid)) {
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t, st = grid.farm[i];
    if (x < -t || y < -t || x > vw || y > vh + t) continue;
    if (st === FARM.ZONED) { if (settings.plans) drawZoned(ctx, grid, tx, ty, x, y, t); }
    else if (!hd && st >= FARM.SOWN) for (const row of [0, 1]) grid.crop[i] ? drawRow(ctx, grid, i, row, x, y, t, 1, true) : drawWheat(ctx, i, row, x, y, t, timeMs, true);
  }
}
// Campo marcado y sin arar: cordel por el borde y estacas en las esquinas.
function drawZoned(ctx, grid, tx, ty, x, y, t) {
  const u = t / 16;
  const n = !zoned(grid, tx, ty - 1), e = !zoned(grid, tx + 1, ty), s = !zoned(grid, tx, ty + 1), w = !zoned(grid, tx - 1, ty);
  ctx.fillStyle = 'rgba(244,232,200,0.85)';
  for (let k = 0; k < 16; k += 3) {                                  // cordel tendido
    if (n) ctx.fillRect(x + k * u, y + u, 2 * u, u * 0.7);
    if (s) ctx.fillRect(x + k * u, y + 14 * u, 2 * u, u * 0.7);
    if (w) ctx.fillRect(x + u, y + k * u, u * 0.7, 2 * u);
    if (e) ctx.fillRect(x + 14 * u, y + k * u, u * 0.7, 2 * u);
  }
  const stake = (sx, sy) => { ctx.fillStyle = '#5e3d22'; ctx.fillRect(sx, sy - 3 * u, 1.6 * u, 4 * u); ctx.fillStyle = '#a8743f'; ctx.fillRect(sx, sy - 3 * u, 1.6 * u, u); };
  if (n && w) stake(x + 0.5 * u, y + 2 * u); if (n && e) stake(x + 14 * u, y + 2 * u);
  if (s && w) stake(x + 0.5 * u, y + 15 * u); if (s && e) stake(x + 14 * u, y + 15 * u);
}
// ---- de cerca: el trigo de cada casilla va en la lista que se ordena por altura (y el espantapájaros) ----
export function cropItems(grid, cam, vw, vh, list) {
  const t = TILE_OF(cam), W = grid.w;
  for (const i of grid.farmList) {
    if (grid.farm[i] < FARM.SOWN) continue;
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t;
    if (x < -t || y < -t || x > vw || y > vh + 2 * t) continue;
    list.push({ crop: i, row: 0, x: tx, y: ty + 0.48 }, { crop: i, row: 1, x: tx, y: ty + 0.97 });   // dos franjas: quien pisa el medio de la casilla queda entre las dos
    if (hash(tx, ty, 71) < 0.05 && tilled(grid, tx - 1, ty) && tilled(grid, tx + 1, ty) && tilled(grid, tx, ty - 1) && tilled(grid, tx, ty + 1)) list.push({ scare: i, x: tx, y: ty + 0.98 });   // delante del trigo de su casilla, detrás del de la de abajo
  }
}
export function drawCrop(ctx, cam, grid, it, timeMs) {
  const t = TILE_OF(cam), x = cam.x + it.x * t, y = cam.y + Math.floor(it.y) * t;
  if (it.scare != null) {   // del tamaño de una persona: medio punto de los edificios
    const S = t / 32, img = scarecrowFrame(Math.floor(hash(it.x, it.y | 0, 72) * 3), windFrame(it.x, it.y | 0, timeMs) % 3), foot = y + 0.72 * t;
    ctx.fillStyle = 'rgba(20,16,30,0.24)'; ctx.fillRect(x + t / 2 - 3 * S, foot - S, 10 * S, 2 * S);
    ctx.drawImage(img, x + t / 2 - (SCARE_W / 2 + 1) * S, foot - (SCARE_H + 1) * S, (SCARE_W + 2) * S, (SCARE_H + 2) * S); return;
  }
  if (grid.crop[it.crop]) drawRow(ctx, grid, it.crop, it.row, x, y, t, windFrame(it.x, it.y | 0, timeMs));
  else drawWheat(ctx, it.crop, it.row, x, y, t, timeMs);
}
function TILE_OF(cam) { return TILE * cam.z; }
