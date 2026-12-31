// La capa "Calor" (Ver → Calor): el mapa pintado por temperatura, de azul (helado) a rojo (ahogado de calor).
// Usa los mismos grados que sienten los animales (degreesAt, en world/body-heat.js): cambia con la hora, la lluvia, el poder Sol y la sombra.
// Se pinta sobre un lienzo chico (un píxel por casilla) que se rehace dos veces por segundo y se estira suave sobre el mapa.
import { tr } from '../core/lang.js?v=772';
import { TILE } from './terrain-render.js?v=772';
import { degreesAt, degText } from '../world/body-heat.js?v=772';

// [grados, color]. Entre uno y otro, el color pasa de a poco.
const STOPS = [[-22, [74, 48, 150]], [-8, [44, 98, 214]], [4, [52, 176, 222]], [13, [74, 196, 150]], [20, [150, 208, 84]], [26, [244, 210, 74]], [32, [242, 138, 48]], [40, [216, 50, 42]]];
const COLD = STOPS[0][0], HOT = STOPS[STOPS.length - 1][0];
const LUT = Array.from({ length: HOT - COLD + 1 }, (_, n) => {
  const t = n + COLD, k = Math.max(1, STOPS.findIndex(s => s[0] >= t)), [a, A] = STOPS[k - 1], [b, C] = STOPS[k], f = Math.max(0, (t - a) / (b - a));
  return A.map((v, c) => v + (C[c] - v) * f);
});
export function heatColor(t) {
  const p = Math.max(0, Math.min(LUT.length - 1.001, t - COLD)), n = p | 0, f = p - n;
  return LUT[n].map((v, c) => v + (LUT[n + 1][c] - v) * f);
}
let cv = null, img = null, at = -1e9, of = null;
export function drawHeatLayer(ctx, cam, grid, hour, nowMs) {
  const W = grid.w, H = grid.h;
  if (!cv || cv.width !== W || cv.height !== H) { cv = document.createElement('canvas'); cv.width = W; cv.height = H; img = cv.getContext('2d').createImageData(W, H); at = -1e9; }
  if (of !== grid || nowMs - at > 500) {
    at = nowMs; of = grid; const d = img.data;
    for (let i = 0; i < W * H; i++) { const c = heatColor(degreesAt(grid, i % W, (i / W) | 0, hour)), o = i * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255; }
    cv.getContext('2d').putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = 0.62;
  ctx.drawImage(cv, cam.x, cam.y, W * TILE * cam.z, H * TILE * cam.z);
  ctx.restore();
}
// La regla de colores, arriba a la derecha (debajo de la tuerca). here: los grados donde está el puntero, o null.
export function drawHeatBadge(ctx, here, right, y) {
  const a = degText(COLD), b = degText(HOT), bar = 76, hh = 26;
  ctx.save(); ctx.font = '600 12px Inter, system-ui, sans-serif'; ctx.textBaseline = 'middle';
  const wa = ctx.measureText(a).width, wb = ctx.measureText(b).width, w = 24 + wa + wb + bar + 14, x = Math.round(right - w), my = y + hh / 2;
  ctx.fillStyle = 'rgba(20,22,31,0.95)'; ctx.beginPath(); ctx.roundRect(x, y, w, hh, 13); ctx.fill();
  ctx.strokeStyle = 'rgba(214,232,196,0.16)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.roundRect(x + 0.5, y + 0.5, w - 1, hh - 1, 13); ctx.stroke();
  const bx = x + 12 + wa + 7, g = ctx.createLinearGradient(bx, 0, bx + bar, 0);
  for (const [t, c] of STOPS) g.addColorStop((t - COLD) / (HOT - COLD), `rgb(${c})`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(bx, my - 4, bar, 8, 4); ctx.fill();
  ctx.fillStyle = '#eef3e4'; ctx.fillText(a, x + 12, my + 0.5); ctx.fillText(b, bx + bar + 7, my + 0.5);
  if (here != null) {                                                    // una marca en la regla y, abajo, cuántos grados hay ahí
    const px = bx + Math.max(0, Math.min(1, (here - COLD) / (HOT - COLD))) * bar, text = tr(`Acá: ${degText(here)}`), tw = ctx.measureText(text).width + 24;
    ctx.fillRect(Math.round(px) - 1, my - 7, 2, 14);
    ctx.fillStyle = 'rgba(20,22,31,0.95)'; ctx.beginPath(); ctx.roundRect(right - tw, y + hh + 6, tw, hh, 13); ctx.fill();
    ctx.fillStyle = '#eef3e4'; ctx.fillText(text, right - tw + 12, y + hh + 6 + hh / 2 + 0.5);
  }
  ctx.restore();
}
