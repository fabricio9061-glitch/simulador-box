// El ícono del juego: una persona y un lobo frente al fuego, de noche. Usa los dibujos del juego (aldeano, lobo, pinos, llama).
// Se diseña en 64x64 y se recorta a 48x48. Lo guarda generar.mjs.
import { vnoise } from '/src/render/noise.js';
import { hash } from '/src/core/rng.js';
import { edgeOf } from '/src/render/pixel-light.js';
import { treeFrame } from '/src/render/plants.js?v=264';
import { beastFrame } from '/src/render/beasts.js?v=264';
import { humanFrame } from '/src/render/rig-human.js?v=264';
import { Art, blaze } from '/src/render/build-kit.js';
const N = 64, P = s => s.split(' ').map(h => { const n = parseInt(h, 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; });
const BARK = P('33242c 50352f 745038 987048 bc9462 d8b684'),
 CREAM = P('8c6a62 b8947e d8b998 efd9b8 faecd2 fffaea'), NIGHT = P('141a36 1b2446 243058 30406c 415480');
const cl = (v, a, b) => v < a ? a : v > b ? b : v, T = (r, t) => r[cl(Math.round(t), 0, r.length - 1)];
class L {
  constructor() { this.p = new Uint32Array(N * N); }
  put(x, y, r, t) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < N && y < N) this.p[y * N + x] = T(r, t); }
  at(x, y) { return x < 0 || y < 0 || x >= N || y >= N ? 0 : this.p[y * N + x]; }
  each(f) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = f(x + .5, y + .5); if (r) this.p[y * N + x] = T(r[0], r[1]); } return this; }
  ell(cx, cy, rx, ry, r, k = 3, o = {}) { const c = Math.cos(o.a || 0), s = Math.sin(o.a || 0); return this.each((x, y) => { const X = x - cx, Y = y - cy, u = (X * c + Y * s) / rx, v = (-X * s + Y * c) / ry, d = u * u + v * v; return d > 1 ? null : [r, k - (X / rx * .9 + Y / ry * 1.5) * (o.l ?? 1) + (vnoise(x / 2.4, y / 1.8, o.s || 3) - .5) * (o.n ?? 1)]; }); }
  limb(pts, r, k = 3) { for (let i = 0; i + 1 < pts.length; i++) { const [x0, y0, w0] = pts[i], [x1, y1, w1] = pts[i + 1], n = 40; for (let q = 0; q <= n; q++) { const f = q / n, cx = x0 + (x1 - x0) * f, cy = y0 + (y1 - y0) * f, w = (w0 + (w1 - w0) * f) / 2; for (let j = -4; j <= 4; j++) for (let i2 = -4; i2 <= 4; i2++) { const x = Math.round(cx + i2), y = Math.round(cy + j), dx = x - cx, dy = y - cy; if (Math.hypot(dx, dy) <= w) this.put(x, y, r, k - (dx + dy) / Math.max(1, w) * 1.1); } } } return this; }
  img(c, x, y, k = 1) { const t = document.createElement('canvas'); t.width = t.height = N; const g = t.getContext('2d'); g.imageSmoothingEnabled = false; if (k < 0) { g.translate(x + c.width, y); g.scale(-1, 1); g.drawImage(c, 0, 0); } else g.drawImage(c, x, y); const d = new Uint32Array(g.getImageData(0, 0, N, N).data.buffer); d.forEach((v, i) => { if (v >>> 24 > 128) this.p[i] = (v | 0xff000000) >>> 0; }); return this; }
  tint(f) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = this.p[y * N + x]; if (!v) continue; const m = f(x + .5, y + .5); this.p[y * N + x] = (0xff000000 | cl((v >>> 16 & 255) * m[2], 0, 255) << 16 | cl((v >>> 8 & 255) * m[1], 0, 255) << 8 | cl((v & 255) * m[0], 0, 255)) >>> 0; } return this; }
  over(o, edge = true) { if (edge) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { if (o.at(x, y)) continue; const d = o.at(x, y + 1), q = d || o.at(x, y - 1) || o.at(x - 1, y) || o.at(x + 1, y); if (q) this.p[y * N + x] = edgeOf(q, !!d); } o.p.forEach((v, i) => { if (v) this.p[i] = v; }); return this; }
  done() { const c = document.createElement('canvas'); c.width = c.height = N; c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.p.buffer.slice(0)), N, N), 0, 0); return c; }
}


function fogata() {
    const G = 47, b = new L().each((x, y) => { const d = Math.hypot(x - 32, (y - 44) * 1.05); return y < G - 5 ? [NIGHT, 5 - d / 9 + (vnoise(x / 7, y / 3, 3) - .5) * .8] : null; });
    for (let i = 0; i < 26; i++) { const x = hash(i, 1, 9) * 63, y = 12 + hash(i, 2, 4) * 24; b.put(x, y, CREAM, 2 + hash(i, 3, 4) * 3.4); }
    b.each((x, y) => Math.hypot(x - 46, y - 23) < 4.6 && Math.hypot(x - 43.6, y - 21.6) > 4.1 ? [CREAM, 4.6 - (y - 23) * .12] : null);
    const f = new L(); for (const [x, y, v] of [[-1, 7, 0], [7, 13, 1], [38, 14, 2], [46, 9, 3], [-10, 9, 2], [55, 14, 0]]) f.img(treeFrame('pine', 'pine', v), x, y - 2); f.tint(() => [.42, .5, .82]); b.over(f, false);
    b.each((x, y) => { const h = G - 5 + (vnoise(x / 4, 1, 3) - .5) * 2; if (y < h) return null; const d = Math.hypot(x - 32, (y - 54) * 2); return d < 20 ? [P('6a4a34 8e5e36 b87a3c d89a48 f0bc60'), 4.6 - d / 5 + (vnoise(x / 2, y / 1.5, 5) - .5) * 1.4] : [P('16283a 1c3a40 285244 3c6c44 5a883e 88a040'), 5.4 - d / 9 + (vnoise(x / 2, y / 1.6, 6) - .5) * 1.8]; });
    const warm = (l) => l.tint((x, y) => { const k = cl(1.3 - Math.abs(x - 32) / 34, .62, 1.25); return [k * 1.3, k * 1.12, k * .95 + .06]; });
    b.over(warm(new L().img(humanFrame({ color: '#c8402e', hair: '#5a3826', skin: '#e0a878' }, 'M', { dir: 'side' }), -1, 27)), false);
    const w = beastFrame('wolf', {}); b.over(warm(new L().img(w, 64 - w.width + 14, 59 - w.height, -1)), false);
    const lg = new L(); lg.limb([[24, 58, 4], [40, 54, 4]], BARK, 3); lg.limb([[24, 54, 4], [40, 58, 4]], BARK, 3.4); b.over(lg);
    const a = new Art(64, 64); blaze(a, 30, 56, 14, 25, 0); b.over(new L().img(a.done(), 0, 0), false);
    return b.done();
  }

const cut = (c, x, y, n) => { const o = document.createElement('canvas'); o.width = o.height = n; o.getContext('2d').drawImage(c, -x, -y); return o; };
const grow = (c, k) => { const o = document.createElement('canvas'); o.width = o.height = c.width * k; const g = o.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, o.width, o.width); return o; };
// size: lado en puntos. Hasta 32 va solo el fuego, que es lo que se entiende. round: esquinas redondeadas (Windows y la pestaña; el celular las recorta solo).
export function icon(size, round = false) {
  const all = fogata(), big = grow(size <= 32 ? cut(all, 17, 32, 26) : cut(all, 8, 14, 48), 24), o = document.createElement('canvas'), g = o.getContext('2d');
  o.width = o.height = size; g.imageSmoothingQuality = 'high';
  if (round) { g.beginPath(); g.roundRect(0, 0, size, size, size * 0.2); g.clip(); }
  g.drawImage(big, 0, 0, size, size); return o.toDataURL();
}
