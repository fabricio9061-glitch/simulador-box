// Dibujo de las cuevas: un montículo de roca con la boca oscura en arco, musgo arriba y piedritas al frente.
// 40x28 píxeles a la misma escala que el resto del arte (16 píxeles por casilla). Si hay osos adentro, salen "z".
import { TILE } from './terrain-render.js';

let sprite = null;
function caveSprite() {
  if (sprite) return sprite;
  const W = 40, H = 28, c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
  const rnd = (a, b) => { let n = Math.imul(a * 374761393 + b * 668265263, 1274126177); n ^= n >>> 15; return ((n >>> 0) % 1000) / 1000; };
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {           // montículo: media elipse con borde irregular
    const dx = (px - 19.5) / 19.5, dy = (H - 1 - py) / (H - 2), r = dx * dx + dy * dy * 1.05 + (rnd(px >> 1, py >> 1) - 0.5) * 0.08;
    if (r > 1) continue;
    const light = -dx * 0.5 + dy * 0.6 + (rnd(px >> 1, (py >> 1) + 9) - 0.5) * 0.35;   // luz desde arriba a la izquierda, en bloques
    R(px, py, 1, 1, light > 0.55 ? '#b8b6ae' : light > 0.2 ? '#97958d' : light > -0.15 ? '#77756f' : '#57554f');
  }
  for (const [a, b, w] of [[9, 3, 6], [22, 2, 8], [14, 1, 5], [27, 5, 4], [5, 7, 3]]) { R(a, b, w, 2, '#5f8f3c'); R(a + 1, b, w - 2, 1, '#7cb04e'); }   // musgo
  for (const [a, b] of [[8, 12], [30, 10], [12, 18], [27, 17], [17, 8]]) { R(a, b, 3, 1, '#4a4843'); R(a, b - 1, 2, 1, '#cfcdc5'); }   // grietas con luz
  for (let py = 12; py < H; py++) {                                          // boca en arco, más oscura adentro
    const half = Math.round(Math.sqrt(Math.max(0, 1 - ((py - H) / 16) ** 2)) * 8);
    if (half <= 0) continue;
    R(20 - half, py, half * 2, 1, py < 15 ? '#2a2622' : '#14110f');
    R(20 - half, py, 1, 1, '#3a3631'); R(20 + half - 1, py, 1, 1, '#3a3631');
  }
  R(12, H - 2, 2, 2, '#8a8880'); R(26, H - 2, 3, 2, '#8a8880'); R(9, H - 1, 2, 1, '#6a6862'); R(29, H - 1, 2, 1, '#6a6862');   // piedritas al frente
  return (sprite = c);
}

// it = { cave: índice, y } ; sleepers = cantidad de osos adentro.
export function drawCave(ctx, cam, grid, it, sleepers, timeMs) {
  const c = grid.caves[it.cave], S = TILE * cam.z / 16 * 1.5;                // un poco más grande que el arte común: se ve entre los árboles
  const cx = cam.x + (c.x + 0.5) * TILE * cam.z, bottom = cam.y + (c.y + 1) * TILE * cam.z;
  ctx.drawImage(caveSprite(), cx - 20 * S, bottom - 28 * S, 40 * S, 28 * S);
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
