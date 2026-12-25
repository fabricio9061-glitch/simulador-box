// El borde amarillo de una planta baja elegida: sigue su silueta, punto por punto, y no es un cuadrado. La sombra (medio
// transparente) no cuenta. También dice qué parte del cuadro ocupa de verdad el dibujo, para que se toque ahí y no al lado.
import { readPixels } from './read-pixels.js';

const memo = new WeakMap();
export function rimOf(img) {
  let r = memo.get(img); if (r) return r;
  const w = img.width, h = img.height, d = readPixels(img.getContext('2d')).data, on = (a, b) => a >= 0 && b >= 0 && a < w && b < h && d[(b * w + a) * 4 + 3] > 150;
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = w + 2; c.height = h + 2; x.fillStyle = '#f2c94c';
  r = { c, x0: w, y0: h, x1: 0, y1: 0 };
  for (let b = -1; b <= h; b++) for (let a = -1; a <= w; a++) {
    if (on(a, b)) { r.x0 = Math.min(r.x0, a); r.x1 = Math.max(r.x1, a + 1); r.y0 = Math.min(r.y0, b); r.y1 = Math.max(r.y1, b + 1); } else if (on(a - 1, b) || on(a + 1, b) || on(a, b - 1) || on(a, b + 1)) x.fillRect(a + 1, b + 1, 1, 1);
  }
  memo.set(img, r); return r;
}
