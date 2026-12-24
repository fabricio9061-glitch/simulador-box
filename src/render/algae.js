// Algas en el agua: matas verdes en el fondo bajito de la orilla que se mecen con el agua. Cuantas más algas le quedan a
// ese lago (o al mar), más casillas tienen y más tupidas: si los peces y las tortugas se las comen, se ven menos.
import { TILE } from './terrain-render.js';
import { algaeOf } from '../world/algae.js';

const h01 = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
// Bajo el agua: verdes apagados y azulados, medio transparentes (el agua de encima les quita color y brillo), y la punta
// se pierde en el agua.
const COLS = [[56, 112, 92], [72, 126, 88], [48, 100, 100]];
const SEASON = [1, 1, 0.75, 0.35];                                       // en invierno casi no hay

// Cada tallo es un dibujito guardado (color, largo, curva y cuánto lo inclina el agua): se dibuja de una vez y no píxel por
// píxel. Todos van juntos en una sola lámina.
const SW = 9, SH = 9, SWAYS = 7, LENS = 5, COLN = 3, KINDS = 3;
let sheet = null;
function stalks() {
  if (sheet) return sheet;
  sheet = document.createElement('canvas'); sheet.width = SW * SWAYS * LENS; sheet.height = SH * COLN * KINDS;
  const x = sheet.getContext('2d');
  for (let c = 0; c < COLN; c++) for (let s = 0; s < KINDS; s++) for (let l = 0; l < LENS; l++) for (let k = 0; k < SWAYS; k++) {
    const X = (l * SWAYS + k) * SW + 4, Y = (c * KINDS + s) * SH + SH - 1, len = l + 3, sway = (k / (SWAYS - 1) * 2 - 1) * 1.2, [r, g, b] = COLS[c];
    for (let q = 0; q < len; q++) {                                      // un tallo que ondula, de abajo hacia arriba
      const f = q / len;
      x.fillStyle = `rgba(${r},${g},${b},${(0.34 * (1 - f * 0.7)).toFixed(3)})`;
      x.fillRect(X + Math.round(sway * f * f + Math.sin(f * 4 + s) * 0.6), Y - q, 1, 1);
    }
    x.fillStyle = `rgba(${r},${g},${b},0.22)`; x.fillRect(X - 1, Y, 3, 1);   // la base, pegada al fondo
  }
  return sheet;
}
// Dónde puede haber algas (donde llega la luz: cerca de la orilla). Solo cambia cuando el agua sube o baja.
let light = null, lightKey = null, lightV = -1, lightAll = null;
function lightOf(grid) {
  if (light && lightKey === grid.lakeId && lightV === grid.lakeVersion) return light;
  lightKey = grid.lakeId; lightV = grid.lakeVersion;
  const w = grid.w, h = grid.h, N = w * h, wet = i => grid.lakeId[i] >= 0 && grid.lakeWet[i];
  light = new Float32Array(N); lightAll = [];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x;
    if (!wet(i)) continue;
    let near = 0;
    for (let dy = -2; dy <= 2 && near < 1; dy++) for (let dx = -2; dx <= 2; dx++) { const j = i + dy * w + dx; if (j >= 0 && j < N && !wet(j)) { near = Math.abs(dx) + Math.abs(dy) <= 2 ? 1 : 0.5; if (near === 1) break; } }
    const L = grid.lakes[grid.lakeId[i]];
    if (!near && !L.sea && L.size < 40) near = 0.4;                       // el laguito chico es todo bajito
    if (near && h01(i, 1) <= near * 0.85) { light[i] = near; lightAll.push(i); }
  }
  return light;
}

export function drawAlgae(ctx, grid, cam, vw, vh, timeMs) {
  if (!grid.lakeId || !grid.lakes) return;
  const t = TILE * cam.z;
  if (t < 6) return;
  const near = lightOf(grid), lvl = new Map(), sea0 = SEASON[grid.season ?? 0] ?? 1, w = grid.w, img = stalks();
  const px = Math.max(1, Math.round(t / 16));
  ctx.imageSmoothingEnabled = false;
  for (const i of lightAll) {
    const bx = cam.x + (i % w) * t, by = cam.y + ((i / w) | 0) * t;
    if (bx < -t || by < -t || bx > vw || by > vh + 8 * px) continue;
    const k = grid.lakeId[i];
    let a = lvl.get(k); if (a == null) lvl.set(k, a = algaeOf(grid, grid.lakes[k]) * sea0);
    if (a <= 0.02 || h01(i, 1) > a * near[i] * 0.85) continue;
    const n = 1 + Math.floor(h01(i, 2) * 3 * a);
    for (let s = 0; s < n; s++) {
      const sx = bx + (0.15 + h01(i, 3 + s) * 0.7) * t, sy = by + (0.35 + h01(i, 7 + s) * 0.55) * t;
      const l = Math.floor(h01(i, 11 + s) * 4.99), sway = Math.round((Math.sin(timeMs / 900 + i * 0.7 + s) + 1) / 2 * (SWAYS - 1));
      ctx.drawImage(img, (l * SWAYS + sway) * SW, (((i + s) % 3) * KINDS + s % KINDS) * SH, SW, SH, Math.round(sx) - 4 * px, Math.round(sy) - (SH - 1) * px, SW * px, SH * px);
    }
  }
}
