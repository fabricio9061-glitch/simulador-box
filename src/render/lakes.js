// Lecho de los lagos que bajaron: barro al descubierto (más oscuro y húmedo pegado al agua, agrietado lejos de ella).
// De cerca se dibuja a 16 píxeles por casilla, como el resto.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';

const tiles = new Map();
function mudTile(kind, v) {                                   // kind: 0 seco agrietado, 1 húmedo
  const key = kind * 8 + v;
  let c = tiles.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = 16; c.height = 16;
  const x = c.getContext('2d');
  const base = kind ? [104, 78, 52] : [140, 108, 72], dark = kind ? [86, 64, 42] : [116, 88, 58];
  for (let py = 0; py < 16; py += 2) for (let px = 0; px < 16; px += 2) {
    const h = hash(px + v * 31, py, 77), col = h > 0.72 ? dark : base, f = 1 + (hash(px, py + v * 17, 78) - 0.5) * 0.08;
    x.fillStyle = `rgb(${col[0] * f | 0},${col[1] * f | 0},${col[2] * f | 0})`; x.fillRect(px, py, 2, 2);
  }
  if (!kind) {                                                  // grietas de barro seco
    x.fillStyle = 'rgb(84,62,40)';
    let cx = 2 + (v * 5) % 10, cy = 1;
    for (let k = 0; k < 14; k++) { x.fillRect(cx, cy, 1, 1); cy++; cx += hash(k, v, 79) < 0.33 ? -1 : hash(k, v, 80) < 0.5 ? 1 : 0; cx = Math.max(0, Math.min(15, cx)); }
    for (let k = 0; k < 6; k++) x.fillRect(8 + k, 6 + (v % 3) + (k >> 1), 1, 1);
  } else {                                                      // charquitos que brillan
    x.fillStyle = 'rgba(120,170,200,0.55)'; x.fillRect(3 + v % 7, 4 + v % 5, 3, 1); x.fillRect(9, 11 - v % 3, 2, 1);
  }
  tiles.set(key, c);
  return c;
}

export function drawLakebeds(ctx, grid, cam, vw, vh, close) {
  const { W, H } = grid.map, z = TILE * cam.z, wet = grid.lakeWet, id = grid.lakeId;
  const x0 = Math.max(0, Math.floor(-cam.x / z)), y0 = Math.max(0, Math.floor(-cam.y / z));
  const x1 = Math.min(W - 1, Math.ceil((vw - cam.x) / z)), y1 = Math.min(H - 1, Math.ceil((vh - cam.y) / z));
  ctx.imageSmoothingEnabled = false;
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * W + tx;
    if (id[i] < 0 || wet[i]) continue;
    const damp = (tx > 0 && wet[i - 1]) || (tx < W - 1 && wet[i + 1]) || (ty > 0 && wet[i - W]) || (ty < H - 1 && wet[i + W]) ? 1 : 0;
    const sx = Math.floor(cam.x + tx * z), sy = Math.floor(cam.y + ty * z), s = Math.ceil(z + 0.5);
    if (close) ctx.drawImage(mudTile(damp, (hash(tx, ty, 81) * 8) | 0), sx, sy, s, s);
    else { ctx.fillStyle = damp ? '#684e34' : '#8c6c48'; ctx.fillRect(sx, sy, s, s); }
  }
}
