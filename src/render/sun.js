// El sol fuerte de Divinidad (grid.sun, world/sun.js): una luz cálida y unos rayos anchos que cruzan desde arriba a la izquierda, de
// donde viene la luz de todos los dibujos. Solo de día: crece a la mañana y se va a la tarde. Va por ticks, en pausa se queda quieto.
import { bayer } from './noise.js';

const DOT = 4, EVERY = 6, LEVELS = 5;                                     // el punto en pantalla, cada cuántos ticks se repinta y cuántos tonos
let cv = null, key = '';

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const sunPower = (grid, hour) => (grid.sun ? smooth(6, 9, hour) * (1 - smooth(16.5, 19.5, hour)) : 0);

function paint(w, h, step) {
  cv ??= document.createElement('canvas');
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const g = cv.getContext('2d'), img = g.createImageData(w, h), d = img.data, t = step * 0.06, diag = w + h;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x + y * 0.55, far = 1 - (x + y) / diag;                      // u: a través de los rayos; far: más fuerte cerca del sol
    const ray = Math.max(0, Math.sin(u / 34 + t * 0.11) * 0.6 + Math.sin(u / 15 - t * 0.17 + 2) * 0.25 + Math.sin(u / 61 + 1) * 0.35 - 0.12);
    const v = Math.floor(ray * (0.35 + far * 0.9) * LEVELS + bayer(x, y) * 0.5 + 0.25), o = (y * w + x) * 4;
    if (v < 1) continue;
    d[o] = 255; d[o + 1] = 226; d[o + 2] = 142; d[o + 3] = Math.min(LEVELS, v) * 21;
  }
  g.putImageData(img, 0, 0);
}
export function drawSun(ctx, grid, vw, vh, hour, tick) {
  const k = sunPower(grid, hour);
  if (k < 0.02) return;
  ctx.save();
  ctx.fillStyle = `rgba(255,186,84,${(0.13 * k).toFixed(3)})`; ctx.fillRect(0, 0, vw, vh);
  const w = Math.ceil(vw / DOT), h = Math.ceil(vh / DOT), step = Math.floor(tick / EVERY), now = `${w}|${h}|${step}`;
  if (now !== key) { key = now; paint(w, h, step); }
  ctx.globalAlpha = k; ctx.imageSmoothingEnabled = false; ctx.drawImage(cv, 0, 0, w * DOT, h * DOT);
  ctx.restore();
}
