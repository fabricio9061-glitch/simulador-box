// Lo que comparten los dibujos: desde qué zoom se usa el arte de cerca, tamaños y herramientas chicas de lienzo.
// (Los aldeanos, en rig-human.js; los árboles, en plants.js; las construcciones, en houses.js, yard.js y walls.js.)

export const HD_Z = 2.5;                                   // desde este zoom se usa este arte
export const BODY = 0.5, BODY_FAR = 0.7;                   // tamaño de los seres respecto del arte de los edificios (de cerca y de lejos)
const cache = new Map();
export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
export function hexMix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export function memo(key, make) {
  let c = cache.get(key);
  if (!c) cache.set(key, c = make());
  return c;
}
// Óvalo de píxeles de lado P (lleno, o solo el borde): sombras y anillos con el mismo pixel art que los sprites.
export function pxOval(ctx, x, y, rx, ry, P, fill = true) {
  P = Math.max(1, P);
  const n = Math.max(1, Math.round(ry / P)), cx = Math.round(x / P) * P, cy = Math.round(y / P) * P;
  let prev = -1;
  for (let j = -n; j <= n; j++) {
    const q = j / (n + 0.5), hw = Math.round(rx / P * Math.sqrt(Math.max(0, 1 - q * q)));
    if (fill || j === -n || j === n) { ctx.fillRect(cx - hw * P, cy + j * P, (2 * hw + 1) * P, P); prev = hw; continue; }
    const k = Math.max(1, Math.abs(hw - prev));
    ctx.fillRect(cx - hw * P, cy + j * P, k * P, P); ctx.fillRect(cx + (hw - k + 1) * P, cy + j * P, k * P, P);
    prev = hw;
  }
}
export function painter(c) { const x = c.getContext('2d'); return [x, (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }]; }

export const nz = (x, y, k = 0) => { let n = Math.imul(x * 374761393 + y * 668265263 + k * 69069, 1274126177); n ^= n >>> 15; return ((n >>> 0) % 1000) / 1000; };
