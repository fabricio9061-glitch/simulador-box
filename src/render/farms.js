// Campos de trigo con el arte de cerca (16 píxeles por casilla): estacas y cordel en los campos recién marcados, y el trigo por
// etapas (semilla, brote, mata, trigo verde, espigado, maduro y, si nadie lo cosecha, pasado) que se mece con
// el viento en ondas que cruzan el campo. De cerca, cada casilla de trigo se ordena con los aldeanos y animales,
// así quien camina por el campo queda metido entre las espigas.
import { cv, memo, painter, nz } from './hd.js';
import { scarecrowFrame, SCARE_W, SCARE_H } from './scarecrow.js?v=248';
import { half } from './plants.js?v=243';
import { FARM } from '../world/farm.js';
import { hash } from '../core/rng.js';
import { TILE } from './terrain-render.js';

const UP = 14;                                                     // lo que el trigo sobresale por arriba de su casilla

// ---- el cultivo de una casilla (16 de ancho, con UP píxeles de más por arriba) ----
// stage: 0 semilla, 1 brote, 2 mata, 3 trigo verde, 4 espigado, 5 maduro, 6 pasado. f: cuadro del viento (0, 1, 2).
// pal: cinco tonos de la caña, de la base en sombra a la punta con sol. ear: la espiga (sombra, medio, luz).
const STAGE = [
  { h: 0 },
  { h: 3, pal: ['#2f6b3c', '#46903f', '#6cb548', '#98d65c', '#b8e678'] },
  { h: 5, pal: ['#285c3a', '#377a3c', '#4f9a40', '#74ba4c', '#a0d862'], leaf: true },
  { h: 8, pal: ['#22503a', '#2f6c3c', '#43883e', '#62a845', '#8cc658'], leaf: true },
  { h: 9, pal: ['#3a5634', '#547638', '#76963e', '#9ab44a', '#bccb60'], ear: ['#8c9440', '#bcbe56', '#e2dc84'] },
  { h: 10, pal: ['#6b4a34', '#926a34', '#b88e3a', '#d8b048', '#ecca62'], ear: ['#b07a2e', '#e4b440', '#fce68c'] },
  { h: 8, pal: ['#4c4040', '#665444', '#80694c', '#998258', '#ae9a6c'], ear: ['#6c5844', '#947c58', '#b8a47c'], droop: true },
];
// side: 1 si no hay trigo al oeste, 2 si no hay al este. Ahí la hilera termina despareja, no en una línea recta.
function cropArt(stage, v, f, side = 0) {
  return memo(`CROP|${stage}|${v}|${f}|${side}`, () => {
    const c = cv(16, 16 + UP), [, R] = painter(c), S = STAGE[stage], put = (x, y, col) => { if (!(x < 0 && side & 1) && !(x > 15 && side & 2)) R((x + 16) % 16, y, 1, 1, col); };   // lo que se sale por un costado entra por el otro: las casillas se juntan sin rayas
    for (let row = 0; row < 4; row++) {                              // cuatro hileras, sobre el lomo de cada surco (de atrás hacia adelante)
      const base = UP + row * 4 + 1;
      if (stage === 0) { for (let k = 0; k < 5; k++) if (nz(k, row, v) < 0.6) put(1 + k * 3 + (row & 1), base, '#e8d8a8'); continue; }   // semillas en la tierra
      R(side & 1 ? 2 : 0, base + 1, 16 - (side & 1 ? 2 : 0) - (side & 2 ? 2 : 0), 1, stage > 1 ? 'rgba(36,26,40,.34)' : 'rgba(36,26,40,.16)');   // la sombra de la hilera en el surco
      for (let k = 0; k < 5; k++) {                                   // cinco matas por hilera, cada una de tres cañas
        const x0 = Math.round(k * 3.2 + (row % 2) * 1.6 + (nz(k, row, v + 3) - 0.5) * 1.2), edge = (side & 1 && k === 0) || (side & 2 && k === 4), h = S.h + Math.round((nz(k, row, v + 9) - 0.5) * 2.4) - (edge ? 1 : 0);
        if (edge && nz(k, row, v + 21) < 0.45) continue;
        const lean = y => Math.round(f * (S.droop ? 0.5 : 1) * (y / Math.max(1, h)) ** 2);
        for (const [s, dh] of [[1, -2], [-1, -1], [0, 0]]) {         // la del medio adelante, más alta
          const H = Math.max(2, h + dh), open = stage < 3 ? 1 : 0.6;
          for (let y = 0; y < H; y++) {
            const u = y / Math.max(1, H - 1), px = x0 + lean(y) + Math.round(s * u * open + s * 0.2);
            put(px, base - y, S.pal[Math.max(0, Math.min(4, Math.round(u * 3.4 + (s < 0 ? 0.7 : s > 0 ? -0.6 : 0.2))))]);
          }
        }
        if (S.leaf) { put(x0 + 2 + lean(h / 2), base - (h >> 1), S.pal[2]); put(x0 - 2 + lean(h / 2), base - (h >> 1) - 1, S.pal[4]); }   // hojas que se abren
        if (S.ear) {                                                  // la espiga: granos con luz a la izquierda, y las barbas
          const ex = x0 + lean(h) + (S.droop ? 1 : 0), ey = base - h - (S.droop ? -1 : 2);
          for (let q = 0; q < 4; q++) { put(ex, ey + q, S.ear[q < 2 ? 2 : 1]); put(ex + 1, ey + q, S.ear[q % 2 ? 0 : 1]); }
          if (stage === 5) put(ex + (f ? 1 : 0), ey - 1, S.ear[1]);
        }
      }
    }
    return c;
  });
}
const stageOf = (grid, i) => {
  if (grid.farm[i] === FARM.RIPE) return Math.min(1, grid.growth[i] / 3) > 0.6 ? 6 : 5;
  const g = grid.growth[i];
  return g < 0.1 ? 0 : g < 0.3 ? 1 : g < 0.55 ? 2 : g < 0.8 ? 3 : 4;
};
const tilled = (grid, x, y) => grid.inside(x, y) && grid.farm[y * grid.w + x] >= FARM.TILLED;
const sown = (grid, x, y) => grid.inside(x, y) && grid.farm[y * grid.w + x] >= FARM.SOWN && stageOf(grid, y * grid.w + x) > 0;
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
  for (const i of inOrder(grid)) {
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t, st = grid.farm[i];
    if (x < -t || y < -t || x > vw || y > vh + t) continue;
    if (st === FARM.ZONED) drawZoned(ctx, grid, tx, ty, x, y, t);
    else if (!hd && st >= FARM.SOWN) drawCropAt(ctx, grid, i, x, y, t, timeMs, true);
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
function drawCropAt(ctx, grid, i, x, y, t, timeMs, far = false) {
  const W = grid.w, tx = i % W, ty = (i / W) | 0, sg = stageOf(grid, i), S = t / 16;
  const f = sg >= 3 ? windFrame(tx, ty, timeMs) : 0;
  const art = cropArt(sg, Math.floor(hash(tx, ty, 67) * 4), f, (sown(grid, tx - 1, ty) ? 0 : 1) | (sown(grid, tx + 1, ty) ? 0 : 2));
  ctx.drawImage(far ? half(art) : art, x, y - UP * S, t, t + UP * S);
}

// ---- de cerca: el trigo de cada casilla va en la lista que se ordena por altura (y el espantapájaros) ----
export function cropItems(grid, cam, vw, vh, list) {
  const t = TILE_OF(cam), W = grid.w;
  for (const i of grid.farmList) {
    if (grid.farm[i] < FARM.SOWN) continue;
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t;
    if (x < -t || y < -t || x > vw || y > vh + 2 * t) continue;
    list.push({ crop: i, x: tx, y: ty + 0.97 });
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
  drawCropAt(ctx, grid, it.crop, x, y, t, timeMs);
}
function TILE_OF(cam) { return TILE * cam.z; }
