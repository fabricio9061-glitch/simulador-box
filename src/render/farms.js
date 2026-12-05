// Campos de trigo con el arte de cerca (16 píxeles por casilla): tierra arada en surcos con volumen y terrones,
// bordes redondeados que se funden con el pasto, estacas y cordel en los campos recién marcados, y el trigo por
// etapas (semilla, brote, mata, trigo verde, espigado, maduro y, si nadie lo cosecha, pasado) que se mece con
// el viento en ondas que cruzan el campo. De cerca, cada casilla de trigo se ordena con los aldeanos y animales,
// así quien camina por el campo queda metido entre las espigas.
import { cv, memo, painter, nz } from './hd.js';
import { FARM } from '../world/farm.js';
import { hash } from '../core/rng.js';
import { TILE } from './terrain-render.js';

const SOIL = { hi: '#a8774b', top: '#916442', mid: '#785231', low: '#5e3e23', deep: '#4a2f1a', lip: '#a27248', face: '#4e321c', clod: '#b98c5c' };
const GRASS = ['#5c9c3c', '#4b8a32', '#6cae46'];
const UP = 14;                                                     // lo que el trigo sobresale por arriba de su casilla

// ---- la tierra arada (16x16). mask: vecinos arados (1 norte, 2 este, 4 sur, 8 oeste); v: variante de terrones ----
function soilArt(mask, v) {
  return memo(`SOIL|${mask}|${v}`, () => {
    const c = cv(16, 16), [, R] = painter(c);
    const n = !(mask & 1), e = !(mask & 2), s = !(mask & 4), w = !(mask & 8);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const dx = Math.min(w ? x : 9, e ? 15 - x : 9), dy = Math.min(n ? y : 9, s ? 15 - y : 9);
      if (dx + dy < 2 || (n && y === 0) || (w && x === 0) || (e && x === 15)) continue;   // esquinas redondeadas: ahí se ve el pasto
      const r = y % 4, k = nz(x + v * 17, y + v * 5, 41);
      let col = r === 0 ? (k < 0.55 ? SOIL.hi : SOIL.top) : r === 1 ? SOIL.top : r === 2 ? SOIL.mid : SOIL.low;   // lomo iluminado, ladera y fondo del surco
      if (k > 0.94) col = SOIL.deep; else if (k < 0.05 && r < 2) col = SOIL.clod;                           // terrones y piedritas
      if ((n && y === 1) || (w && x === 1) || (e && x === 14)) col = r === 0 || r === 1 ? SOIL.mid : SOIL.low;   // el borde, un poco hundido
      if (s && y === 14) col = SOIL.lip;                                                                    // el canto del frente, con luz
      if (s && y === 15) col = SOIL.face;                                                                   // y su cara, en sombra
      R(x, y, 1, 1, col);
    }
    // matas de pasto que se asoman sobre los bordes
    const tuft = (x, y, k) => { R(x, y, 1, 1, GRASS[k % 3]); if (k % 2) R(x, y - 1, 1, 1, GRASS[(k + 1) % 3]); };
    for (let t = 1; t < 15; t++) {
      if (n && nz(t, v, 7) < 0.3) tuft(t, 1, t);
      if (s && nz(t, v, 8) < 0.28) tuft(t, 15, t + 1);
      if (w && nz(v, t, 9) < 0.25) tuft(1, t, t);
      if (e && nz(v, t, 10) < 0.25) tuft(14, t, t + 2);
    }
    return c;
  });
}

// ---- el cultivo de una casilla (16 de ancho, con UP píxeles de más por arriba) ----
// stage: 0 semilla, 1 brote, 2 mata, 3 trigo verde, 4 espigado, 5 maduro, 6 pasado. f: cuadro del viento (0, 1, 2).
const STAGE = [
  { h: 0 },
  { h: 2, n: 5, dark: '#4f9a34', stalk: '#6fb84a', tip: '#9be06a' },
  { h: 4, n: 5, dark: '#3f8a2e', stalk: '#4f9a34', tip: '#7cc251', leaf: true },
  { h: 7, n: 7, dark: '#2f7428', stalk: '#4a9232', tip: '#6ab844', leaf: true },
  { h: 9, n: 7, dark: '#4a7a2c', stalk: '#7fa83a', tip: '#a8b848', ear: ['#c8c056', '#dcd474', '#a09a3e'] },
  { h: 10, n: 7, dark: '#9a7a30', stalk: '#c4a042', tip: '#d8b452', ear: ['#e8c34f', '#f8e28a', '#b8923c'] },
  { h: 8, n: 6, dark: '#6e6040', stalk: '#8e7c52', tip: '#9a8a5e', ear: ['#9c8656', '#b4a070', '#7a6844'], droop: true },
];
function cropArt(stage, v, f) {
  return memo(`CROP|${stage}|${v}|${f}`, () => {
    const c = cv(16, 16 + UP), [, R] = painter(c), S = STAGE[stage];
    for (let row = 0; row < 4; row++) {                              // cuatro hileras, sobre el lomo de cada surco (de atrás hacia adelante)
      const base = UP + row * 4 + 1, n = S.n ?? 5, gap = 15 / n;
      for (let k = 0; k < n; k++) {
        const x0 = Math.round(0.5 + k * gap + ((row + v) % 2) * gap / 2 + (nz(k, row, v + 3) < 0.3 ? 1 : 0));
        if (x0 > 14) continue;
        if (stage === 0) { if (nz(k, row, v) < 0.6) R(x0, base, 1, 1, '#e8d8a8'); continue; }   // semillas en la tierra
        const h = S.h + (nz(k, row, v + 9) < 0.35 ? -1 : nz(k, row, v + 9) > 0.8 ? 1 : 0);
        R(x0 - 1, base + 1, 3, 1, 'rgba(40,24,12,0.3)');              // sombrita al pie
        const lean = y => Math.round([0, 1, 2][f] * (S.droop ? 0.5 : 1) * (y / Math.max(1, h)) ** 2);
        for (let y = 0; y < h; y++) {                                 // la caña: oscura abajo (a la sombra de las otras), clara arriba
          const px = x0 + lean(y), py = base - y;
          R(px, py, 1, 1, y >= h - 2 ? S.tip : y < h * 0.4 ? S.dark : S.stalk);
          if (S.leaf && y === Math.floor(h / 2)) { R(px - 1, py - 1, 1, 1, S.tip); R(px + 1, py, 1, 1, S.stalk); }   // hojas
          if (stage >= 3 && y === Math.floor(h / 3)) R(px + 1, py - 1, 1, 1, S.dark);                              // otra caña de la mata
        }
        if (S.ear) {                                                  // la espiga: dos hileras de granos, con luz y sombra
          const ex = x0 + lean(h) + (S.droop ? 1 : 0), ey = base - h - (S.droop ? -1 : 2);
          R(ex, ey, 1, 1, S.ear[1]); R(ex, ey + 1, 1, 2, S.ear[0]); R(ex + 1, ey, 1, 1, S.ear[0]); R(ex + 1, ey + 1, 1, 2, S.ear[2]);
          if (stage === 5 && nz(k, row, v + 13) < 0.5) R(ex, ey - 1, 1, 1, S.ear[1]);   // barbas
        }
      }
    }
    return c;
  });
}
// Espantapájaros (en los campos grandes): palo, brazos de rama, camisa remendada y sombrero de paja.
const scarecrowArt = () => memo('SCARECROW', () => {
  const c = cv(14, 24), [, R] = painter(c);
  R(6, 6, 2, 18, '#6e4826'); R(6, 6, 1, 18, '#8a5a2b');                                       // el palo
  R(1, 10, 12, 1, '#7a5230'); R(1, 11, 12, 1, '#5e3d22');                                      // los brazos
  R(3, 9, 8, 7, '#8a4a3a'); R(3, 9, 8, 1, '#a85c48'); R(5, 12, 2, 2, '#c9a46a'); R(9, 14, 1, 1, '#5e2e24');   // camisa con un parche
  R(2, 10, 1, 2, '#e8c34f'); R(11, 10, 1, 2, '#e8c34f'); R(6, 16, 2, 1, '#e8c34f');          // paja que asoma
  R(4, 3, 6, 5, '#e8d6a8'); R(5, 5, 1, 1, '#3a2616'); R(8, 5, 1, 1, '#3a2616'); R(6, 7, 2, 1, '#8a5a2b');   // cara de bolsa
  R(2, 2, 10, 1, '#d8b452'); R(4, 0, 6, 2, '#c4a042'); R(4, 0, 6, 1, '#e8c34f');               // sombrero
  return c;
});

const stageOf = (grid, i) => {
  if (grid.farm[i] === FARM.RIPE) return Math.min(1, grid.growth[i] / 3) > 0.6 ? 6 : 5;
  const g = grid.growth[i];
  return g < 0.1 ? 0 : g < 0.3 ? 1 : g < 0.55 ? 2 : g < 0.8 ? 3 : 4;
};
const tilled = (grid, x, y) => grid.inside(x, y) && grid.farm[y * grid.w + x] >= FARM.TILLED;
const zoned = (grid, x, y) => grid.inside(x, y) && grid.farm[y * grid.w + x] >= FARM.ZONED;
// El viento: una onda que cruza el campo en diagonal; da el cuadro (0 derecho, 1 y 2 inclinado).
const windFrame = (x, y, timeMs) => { const s = Math.sin(timeMs / 650 - x * 0.55 - y * 0.25); return s > 0.55 ? 2 : s > 0 ? 1 : 0; };

let sorted = { n: -1, list: [] };
const inOrder = grid => {                                           // de arriba hacia abajo, para que las hileras se tapen bien
  if (sorted.n !== grid.farmList.length || sorted.src !== grid.farmList) sorted = { n: grid.farmList.length, src: grid.farmList, list: [...grid.farmList].sort((a, b) => a - b) };
  return sorted.list;
};

// ---- al ras del suelo: la tierra de cada campo (y, de lejos, también el cultivo) ----
export function drawFarmGround(ctx, grid, cam, vw, vh, hd, timeMs) {
  const t = TILE_OF(cam), W = grid.w, S = t / 16, wet = grid.weather === 'rain';
  for (const i of inOrder(grid)) {
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t, st = grid.farm[i];
    if (x < -t || y < -t || x > vw || y > vh + t) continue;
    if (st === FARM.ZONED) { drawZoned(ctx, grid, tx, ty, x, y, t); continue; }
    if (st < FARM.TILLED) continue;
    if (t < 9) {                                                     // muy de lejos: manchas de color
      ctx.fillStyle = SOIL.mid; ctx.fillRect(x, y, t, t);
      if (st >= FARM.SOWN) { const sg = stageOf(grid, i); if (sg > 0) { ctx.fillStyle = sg >= 5 ? (sg === 6 ? '#9c8656' : '#e0b84a') : sg === 4 ? '#a8b848' : '#5fa83a'; ctx.globalAlpha = Math.min(1, 0.35 + sg * 0.15); ctx.fillRect(x, y, t, t); ctx.globalAlpha = 1; } }
      continue;
    }
    const mask = (tilled(grid, tx, ty - 1) ? 1 : 0) | (tilled(grid, tx + 1, ty) ? 2 : 0) | (tilled(grid, tx, ty + 1) ? 4 : 0) | (tilled(grid, tx - 1, ty) ? 8 : 0);
    ctx.drawImage(soilArt(mask, Math.floor(hash(tx, ty, 61) * 4)), x, y, t, t);
    if (wet) { ctx.fillStyle = 'rgba(30,18,8,0.18)'; ctx.fillRect(x + S, y + S, t - 2 * S, t - 2 * S); }   // tierra mojada
    if (!hd && st >= FARM.SOWN) drawCropAt(ctx, grid, i, x, y, t, timeMs);
  }
}
// Campo marcado y sin arar: pasto pisado, cordel por el borde y estacas en las esquinas.
function drawZoned(ctx, grid, tx, ty, x, y, t) {
  const u = t / 16;
  ctx.fillStyle = 'rgba(150,118,60,0.2)'; ctx.fillRect(x, y, t, t);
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
function drawCropAt(ctx, grid, i, x, y, t, timeMs) {
  const W = grid.w, tx = i % W, ty = (i / W) | 0, sg = stageOf(grid, i), S = t / 16;
  const f = sg >= 3 ? windFrame(tx, ty, timeMs) : 0;
  ctx.drawImage(cropArt(sg, Math.floor(hash(tx, ty, 67) * 4), f), x, y - UP * S, t, t + UP * S);
}

// ---- de cerca: el trigo de cada casilla va en la lista que se ordena por altura (y el espantapájaros) ----
export function cropItems(grid, cam, vw, vh, list) {
  const t = TILE_OF(cam), W = grid.w;
  for (const i of grid.farmList) {
    if (grid.farm[i] < FARM.SOWN) continue;
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t;
    if (x < -t || y < -t || x > vw || y > vh + 2 * t) continue;
    list.push({ crop: i, x: tx, y: ty + 0.97 });
    if (hash(tx, ty, 71) < 0.05 && tilled(grid, tx - 1, ty) && tilled(grid, tx + 1, ty) && tilled(grid, tx, ty - 1) && tilled(grid, tx, ty + 1)) list.push({ scare: i, x: tx, y: ty + 0.6 });
  }
}
export function drawCrop(ctx, cam, grid, it, timeMs, outlined, ink) {
  const t = TILE_OF(cam), x = cam.x + it.x * t, y = cam.y + Math.floor(it.y) * t;
  if (it.scare != null) { const S = t / 16; ctx.drawImage(outlined(scarecrowArt(), ink), x + 1 * S, y - 16 * S, 16 * S, 26 * S); return; }
  drawCropAt(ctx, grid, it.crop, x, y, t, timeMs);
}
function TILE_OF(cam) { return TILE * cam.z; }
