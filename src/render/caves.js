// Dibujo de las cuevas: un montículo de roca con la boca oscura en arco, musgo arriba y piedritas al frente.
// 40x28 píxeles a la misma escala que el resto del arte (16 píxeles por casilla). Si hay osos adentro, salen "z".
import { TILE } from './terrain-render.js';

import { vnoise, bayer } from './noise.js';
import { outlined } from './sprites.js';

// Rocas grandes apiladas (cada una con su luz desde arriba a la izquierda y su sombra), la boca en arco que se hunde
// en penumbra cálida (no negro), el labio de abajo iluminado, musgo donde la piedra mira al cielo y matas al pie.
// Sin contorno negro: el borde es el tono más oscuro de la misma piedra.
let sprite = null;
const STONE = [[70, 68, 66], [98, 95, 90], [128, 125, 117], [158, 155, 146], [186, 183, 172]];
const MOSS = [[70, 104, 46], [96, 136, 58], [126, 166, 76]];
const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
function caveSprite() {
  if (sprite) return sprite;
  const W = 40, H = 28, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  // las rocas: [cx, cy, rx, ry] (de atrás hacia adelante)
  const ROCKS = [[20, 12, 13, 10], [9, 17, 9, 9], [31, 16, 9, 9], [14, 8, 7, 6], [27, 8, 7, 6], [4, 23, 5, 5], [36, 23, 4.5, 5], [20, 5, 6, 4.5]];
  const MOUTH = (px, py) => { const dx = (px - 20) / 8, dy = (py - 27.5) / 16; return dx * dx + dy * dy; };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const o = (py * W + px) * 4, dd = bayer(px, py);
    let col = null, top = -1;
    for (let k = ROCKS.length - 1; k >= 0; k--) {                     // la roca de más adelante que cubre este punto
      const [cx, cy, rx, ry] = ROCKS[k], nx = (px + 0.5 - cx) / rx, ny = (py + 0.5 - cy) / ry, r = nx * nx + ny * ny + (vnoise(px / 2.5, py / 2.5, 40 + k) - 0.5) * 0.25;
      if (r > 1) continue;
      top = k;
      const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, r))), L = -nx * 0.45 - ny * 0.55 + nz * 0.7;   // luz arriba-izquierda
      const v = L * 2.2 + 1.4 + (vnoise(px / 3, py / 3, 50 + k) - 0.5) * 0.9 + dd * 0.6 - (r > 0.8 ? 1.3 : 0);   // el borde, su propio tono oscuro
      col = STONE[Math.max(0, Math.min(4, Math.round(v)))];
      if (ny < -0.15 && nz > 0.3 && vnoise(px / 3, py / 2, 60 + k) + dd * 0.35 - ny * 0.35 > 0.88) col = MOSS[Math.max(0, Math.min(2, Math.round(L * 2 + 1 + dd)))];
      if (hash3(px, py, k) < 0.04 && r < 0.7) col = mixc(col, STONE[0], 0.5);                       // poros
      break;
    }
    if (top < 0) continue;
    const m = MOUTH(px, py);
    if (m < 1) {                                                       // la boca: penumbra cálida que se oscurece hacia adentro
      const deep = Math.min(1, (1 - m) * 3 + 0.25);
      col = mixc([62, 52, 44], [20, 16, 15], Math.min(1, deep + dd * 0.2));
      if (m > 0.8 && py < 26) col = mixc(col, [54, 48, 44], 0.6);                                    // el filo de la roca alrededor
    } else if (m < 1.25 && py > 21) col = mixc(col, STONE[4], 0.35);                                  // el labio con luz
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  // piedritas y matas al pie
  for (const [a, b, w, k] of [[11, 26, 2, 2], [27, 26, 3, 3], [8, 27, 2, 1], [30, 27, 2, 1]]) for (let i = 0; i < w; i++) {
    const o = (b * W + a + i) * 4; const col = STONE[k]; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  for (const [a, b] of [[2, 26], [6, 25], [33, 25], [37, 26], [13, 24]]) { x.fillStyle = '#4e7a32'; x.fillRect(a, b, 1, 2); x.fillRect(a + 1, b + 1, 1, 1); x.fillStyle = '#7aa84a'; x.fillRect(a, b - 1, 1, 1); }
  return (sprite = c);
}
function hash3(a, b, k) { let n = Math.imul(a * 374761393 + b * 668265263 + k * 1013, 1274126177); n ^= n >>> 15; return ((n >>> 0) % 1000) / 1000; }

// it = { cave: índice, y } ; sleepers = cantidad de osos adentro.
export function drawCave(ctx, cam, grid, it, sleepers, timeMs, sel = false) {
  const c = grid.caves[it.cave], S = TILE * cam.z / 16 * 1.5;                // un poco más grande que el arte común: se ve entre los árboles
  const cx = cam.x + (c.x + 0.5) * TILE * cam.z, bottom = cam.y + (c.y + 1) * TILE * cam.z;
  if (sel) ctx.drawImage(outlined(caveSprite(), '#f2c94c'), cx - 21 * S, bottom - 29 * S, 42 * S, 30 * S);   // elegida: borde amarillo
  else ctx.drawImage(caveSprite(), cx - 20 * S, bottom - 28 * S, 40 * S, 28 * S);
  if (!sleepers) return;
  ctx.save(); ctx.fillStyle = '#e8f0ff'; ctx.strokeStyle = '#1a1830'; ctx.lineWidth = Math.max(1, S * 0.8); ctx.textAlign = 'center';
  for (let k = 0; k < 3; k++) {                                              // "z" que suben y se desvanecen
    const t = ((timeMs / 1600 + k / 3) % 1), size = (5 + k * 2 + t * 3) * S;
    ctx.globalAlpha = Math.sin(t * Math.PI); ctx.font = `700 ${Math.max(7, size)}px "Pixelify Sans", sans-serif`;
    const zx = cx + (4 + t * 8 + k * 2) * S, zy = bottom - (14 + t * 22) * S;
    ctx.strokeText('z', zx, zy); ctx.fillText('z', zx, zy);
  }
  ctx.restore();
}
