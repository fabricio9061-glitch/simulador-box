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
// Los chicos (las sombras y los redondeles de los pies) se pintan una vez y se copian enteros: fila por fila eran unas 30 piezas por cada uno, y con cientos
// a la vista no entraban en la lista de la placa (gpu.js) y había que dibujar el mundo entero en cada cuadro (v712).
const OVALS = new Map();
function ovalSprite(color, q, n, fill) {
  let of = OVALS.get(color); if (!of) { if (OVALS.size > 60) OVALS.clear(); OVALS.set(color, of = new Map()); }
  const key = (q * 32 * 32 + n) * 2 + (fill ? 1 : 0); let c = of.get(key); if (c) return c;
  if (of.size > 200) of.clear();
  const w = Math.round(q); c = document.createElement('canvas'); c.width = 2 * w + 1; c.height = 2 * n + 1; const g = c.getContext('2d'); g.fillStyle = color;
  ovalRows(g, w, n, q, n, 1, fill); of.set(key, c); return c;
}
export function pxOval(ctx, x, y, rx, ry, P, fill = true) {
  P = Math.max(1, P);
  const n = Math.max(1, Math.round(ry / P)), cx = Math.round(x / P) * P, cy = Math.round(y / P) * P, q = Math.round(rx / P * 32) / 32, color = ctx.fillStyle;
  if (n <= 24 && q >= 0.5 && q <= 60 && typeof color === 'string') { const c = ovalSprite(color, q, n, fill); ctx.drawImage(c, cx - (c.width >> 1) * P, cy - n * P, c.width * P, c.height * P); return; }
  ovalRows(ctx, cx, cy, rx / P, n, P, fill);
}
// El redondel de un bando: lleno apenas y con el borde marcado, en una sola pieza.
const DISCS = new Map();
export function pxDisc(ctx, x, y, rx, ry, P, color, inside, edge) {
  P = Math.max(1, P);
  const n = Math.max(1, Math.round(ry / P)), q = Math.round(rx / P * 32) / 32;
  if (n > 24 || q > 60) { ctx.fillStyle = color; ctx.globalAlpha = inside; pxOval(ctx, x, y, rx, ry, P); ctx.globalAlpha = edge; pxOval(ctx, x, y, rx, ry, P, false); ctx.globalAlpha = 1; return; }
  let of = DISCS.get(color); if (!of) DISCS.set(color, of = new Map());
  const key = ((q * 32 * 32 + n) * 128 + Math.round(inside * 100)) * 128 + Math.round(edge * 100); let c = of.get(key);
  if (!c) {
    if (of.size > 200) of.clear();
    const w = Math.round(q); c = document.createElement('canvas'); c.width = 2 * w + 1; c.height = 2 * n + 1; const g = c.getContext('2d'); g.fillStyle = color;
    g.globalAlpha = inside; ovalRows(g, w, n, q, n, 1, true); g.globalAlpha = edge; ovalRows(g, w, n, q, n, 1, false); of.set(key, c);
  }
  ctx.drawImage(c, (Math.round(x / P) - (c.width >> 1)) * P, (Math.round(y / P) - n) * P, c.width * P, c.height * P);
}
function ovalRows(ctx, cx, cy, wide, n, P, fill) {
  let prev = -1;
  for (let j = -n; j <= n; j++) {
    const q = j / (n + 0.5), hw = Math.round(wide * Math.sqrt(Math.max(0, 1 - q * q)));
    if (fill || j === -n || j === n) { ctx.fillRect(cx - hw * P, cy + j * P, (2 * hw + 1) * P, P); prev = hw; continue; }
    const k = Math.max(1, Math.abs(hw - prev));
    ctx.fillRect(cx - hw * P, cy + j * P, k * P, P); ctx.fillRect(cx + (hw - k + 1) * P, cy + j * P, k * P, P);
    prev = hw;
  }
}
export function painter(c) { const x = c.getContext('2d'); return [x, (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }]; }

export const nz = (x, y, k = 0) => { let n = Math.imul(x * 374761393 + y * 668265263 + k * 69069, 1274126177); n ^= n >>> 15; return ((n >>> 0) % 1000) / 1000; };
