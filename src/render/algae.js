// Algas en el agua: praderas en el fondo bajito de la orilla que se mecen con el agua. Crecen de a manchones, no una por
// casilla. Cuantas más algas le quedan a ese lago (o al mar), más grandes y tupidos son los manchones: si los peces y las
// tortugas se las comen, se achican.
import { TILE } from './terrain-render.js';
import { algaeOf } from '../world/algae.js';
import { vnoise } from './noise.js';

const h01 = (i, k) => { const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return s - Math.floor(s); };
const SEASON = [1, 1, 0.75, 0.35];                                       // en invierno casi no hay
// Tres plantas, de la sombra a la luz. Bajo el agua el color se apaga y se va al azul, más cuanto más hondo (la base).
const TONES = [
  [[20, 62, 66], [30, 88, 74], [52, 118, 78], [92, 152, 84]],            // cintas largas (lagos)
  [[26, 60, 64], [48, 84, 62], [84, 108, 62], [132, 138, 78]],           // algas pardas de hoja ancha (mar)
  [[18, 66, 74], [28, 94, 90], [50, 126, 104], [94, 162, 116]],          // matas cortas y tupidas (los dos)
];
// Cada mata es un dibujito guardado, con sus hojas ya inclinadas: se dibuja de una vez. Todas van en una sola lámina.
const SW = 16, SH = 14, SWAYS = 7, FORMS = 5, KINDS = 3;
let sheet = null;
function clumps() {
  if (sheet) return sheet;
  sheet = document.createElement('canvas'); sheet.width = SW * SWAYS; sheet.height = SH * FORMS * KINDS;
  const x = sheet.getContext('2d');
  for (let kind = 0; kind < KINDS; kind++) for (let f = 0; f < FORMS; f++) for (let k = 0; k < SWAYS; k++) {
    const X = k * SW, Y = (kind * FORMS + f) * SH, id = kind * 17 + f * 5, sway = (k / (SWAYS - 1) * 2 - 1) * 2, T = TONES[kind], half = 3 + f * 0.8;
    const put = (px, py, c, al) => { if (px >= 0 && px < SW && py >= 0 && py < SH) { x.clearRect(X + px, Y + py, 1, 1); x.fillStyle = `rgba(${c.join(',')},${al})`; x.fillRect(X + px, Y + py, 1, 1); } };
    for (let py = -1; py <= 1; py++) for (let px = -Math.ceil(half) - 1; px <= half + 1; px++) if ((px / (half + 1)) ** 2 + (py / 1.6) ** 2 < 1) put(8 + px, SH - 2 + py, [14, 44, 60], 0.24);   // sombra en el fondo
    const n = kind === 2 ? 9 + f : 5 + f;
    for (let s = 0; s < n; s++) {                                        // las de atrás primero: más altas y más oscuras
      const back = 1 - s / (n - 1), at = 8 + (h01(id, s) * 2 - 1) * half, len = (kind === 2 ? 2 + h01(id, s + 20) * 3 : 3 + h01(id, s + 20) * 4.5) + back * 1.6, lean = (at - 8) * 0.28 + (h01(id, s + 40) - 0.5) * 1.6;
      const foot = SH - 2 - Math.round(back * 1.4);
      for (let q = 0; q < len; q++) {
        const u = q / len, cx = Math.round(at + (lean + sway) * u * u + Math.sin(u * 5 + s * 2 + k * 0.5) * 0.7 * u), t = Math.min(3, Math.floor(u * 2.6 + (1 - back) * 1.3));
        put(cx, foot - q, T[t], 0.4 + 0.24 * u);
        if (kind === 1 && u > 0.2 && u < 0.85 && q % 3 !== 0) put(cx + (s & 1 ? 1 : -1), foot - q, T[Math.max(0, t - 1)], 0.44);   // hoja ancha
      }
    }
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
    if (L.sea && !(wet(i - 1) && wet(i + 1) && wet(i - w) && wet(i + w))) continue;   // donde rompe la ola no se agarran
    if (near && h01(i, 1) <= near * 0.85) { light[i] = near; lightAll.push(i); }
  }
  return light;
}

export function drawAlgae(ctx, grid, cam, vw, vh, timeMs) {
  if (!grid.lakeId || !grid.lakes) return;
  const t = TILE * cam.z;
  if (t < 6) return;
  const near = lightOf(grid), lvl = new Map(), sea0 = SEASON[grid.season ?? 0] ?? 1, w = grid.w, img = clumps(), seed = (grid.map.seed ?? 1) + 611;
  const px = t / 16, sw = Math.ceil(SW * px), sh = Math.ceil(SH * px);
  ctx.imageSmoothingEnabled = false;
  for (const i of lightAll) {
    const X = i % w, Y = (i / w) | 0, bx = cam.x + X * t, by = cam.y + Y * t;
    if (bx < -t || by < -t || bx > vw + t || by > vh + t) continue;
    const L = grid.lakeId[i];
    let a = lvl.get(L); if (a == null) lvl.set(L, a = algaeOf(grid, grid.lakes[L]) * sea0);
    if (a <= 0.02) continue;
    const bed = vnoise(X / 2.7, Y / 2.7, seed) - (1 - a * (0.45 + 0.35 * near[i]));   // manchones, más anchos cuantas más algas hay
    if (bed < 0) continue;
    const n = 1 + Math.min(3, Math.floor(bed * 7 + h01(i, 2))), shore = !(near[i - w] || grid.lakeWet[i - w]);   // contra la orilla de arriba no asoman sobre la tierra
    for (let s = 0; s < n; s++) {
      const sx = bx + (0.1 + h01(i, 3 + s) * 0.8) * t, sy = by + (shore ? 0.92 : (s + 0.4 + h01(i, 7 + s) * 0.6) / n) * t;
      const kind = vnoise(X / 5, Y / 5, seed + 3) > 0.52 ? 2 : grid.lakes[L].sea ? 1 : 0, form = Math.floor(h01(i, 11 + s) * 4.99);
      const sway = Math.round((Math.sin(timeMs / 1100 + X * 0.6 + Y * 0.35 + s * 0.4) + 1) / 2 * (SWAYS - 1));   // la misma onda recorre la pradera
      ctx.drawImage(img, sway * SW, (kind * FORMS + form) * SH, SW, SH, Math.round(sx - 8 * px), Math.round(sy - (SH - 1) * px), sw, sh);
    }
  }
}
