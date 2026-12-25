// Lo que crece en la tierra radiactiva al ras del suelo (world/waste-life.js): la costra de hongo negro, las setas y el ajenjo. A la
// escala de los demás sprites, 16 puntos por casilla, con luz de arriba a la izquierda. Los árboles nuevos están en plants.js.
import { TILE } from './terrain-render.js';
import { HD_Z } from './hd.js';
import { half } from './plants.js?v=336';
import { windAt } from './grass.js?v=336';
import { vnoise } from './noise.js';
import { hash } from '../core/rng.js';
import { WILD } from '../world/trees.js';

const UP = 14, SHADE = 'rgba(24,26,40,.28)', memo = new Map();
const MOLD = ['#28252b', '#37333a', '#545048', '#6e6a64'], CAP = [['#5e2a26', '#8c4230', '#b8663e', '#dc965c'], ['#4a3630', '#6e5240', '#967354', '#bea078']], STEM = ['#8e8068', '#c4b698', '#e4dac0'];
const WORM = ['#3a4440', '#56645a', '#7c8c78', '#a8b49c', '#d2d6b4'];
function tile(kind, v, fr) {
  const key = `${kind}|${v}|${fr}`; let c = memo.get(key);
  if (c) return c;
  c = document.createElement('canvas'); c.width = 16; c.height = 16 + UP;
  const x = c.getContext('2d'), R = (a, b, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b) + UP, w, h); }, r = n => hash(n, v, 58);
  if (kind === WILD.crust) {                                               // una capa finita y rota, que se deshace en puntos hacia afuera
    for (let j = 0; j < 14; j++) for (let i = 0; i < 16; i++) {
      const d = Math.hypot((i - 7.5) / 8, (j - 7) / 4.6), on = 1.02 - d - vnoise(i / 2.2, j / 1.7, v + 81) * 0.95; if (on < 0 && !(on > -0.22 && hash(i, j, v + 83) < 0.2)) continue;
      R(i, j + 1, MOLD[on < 0.12 ? 2 : on > 0.42 ? 0 : 1]); if (on > 0.3 && hash(i, j, v + 84) < 0.14) R(i, j + 1, MOLD[3]);
    }
  } else if (kind === WILD.litter) {                                       // agujas y hojas secas amontonadas, color óxido
    const N = ['#4c2e2a', '#7a4630', '#a4663a', '#c48c50'];
    for (let k = 0; k < 46; k++) { const a = r(k) * 6.28, d = Math.sqrt(r(k + 50)), i = 7.5 + Math.cos(a) * d * 7, j = 8 + Math.sin(a) * d * 4.4; R(i, j, N[Math.min(3, Math.floor((1 - d) * 2 + r(k + 100) * 2.4))], r(k + 150) < 0.6 ? 2 : 1); }
  } else if (kind === WILD.caps) {                                         // de tres a cinco setas de distinto alto, pegadas entre sí
    const C = CAP[v % 2], n = 3 + v % 3, at = Array.from({ length: n }, (_, k) => [2.5 + (k + r(k) * 0.6) / n * 11, 9 + Math.floor(r(k + 9) * 5), 2 + Math.floor(r(k + 20) * 4), 1 + Math.floor(r(k + 30) * 2.4)]).sort((a, b) => a[1] - b[1]);
    for (const [X, y, h, w] of at) {
      const X0 = Math.round(X); R(X0 - w, y + 1, SHADE, w * 2 + 2); for (let q = 0; q < h; q++) { R(X0, y - q, STEM[q ? 1 : 0]); if (w > 1) R(X0 - 1, y - q, STEM[2]); }
      R(X0 - w, y - h, C[1], w * 2 + 1); R(X0 - w, y - h, C[2], w); R(X0 - w + 1, y - h - 1, C[2], w * 2 - 1); R(X0 - w + 1, y - h - 1, C[3], w); R(X0 + w, y - h, C[0]);
    }
  } else {                                                                 // ajenjo: varas rojizas con hojas plateadas y la punta de florcitas
    const n = 2 + v % 4, X0 = 8 - n * 1.2;                                 // de dos a cinco varas, de altos bien distintos
    R(X0 - 1, 14, SHADE, Math.round(n * 2.6) + 1);
    for (let k = 0; k < n; k++) {
      const x0 = Math.round(X0 + k * 2.6 + r(k + 60) * 1.4), h = 5 + Math.floor(r(k) * 9), y = 13 - Math.floor(r(k + 70) * 3), lean = q => Math.round((x0 - 7.5) * 0.02 * q + (fr - 1) * (q / 11) ** 2 * 1.4);
      for (let q = 0; q < h; q++) {
        const X = x0 + lean(q); R(X, y - q, q < 3 ? '#5a3a3a' : WORM[1]);
        if (q > 0 && q % 2 === k % 2 && q < h - 1) { const w = q < h * 0.5 ? 2 : 1; R(X - w, y - q, WORM[3], w); R(X + 1, y - q, WORM[2], w); R(X + 1, y - q + 1, WORM[0]); }
      }
      const X = x0 + lean(h); R(X, y - h, WORM[4]); R(X - 1, y - h + 1, '#d8c878'); R(X, y - h + 1, WORM[3]); if (r(k + 40) < 0.6) R(X + 1, y - h + 2, '#b8a45c');
    }
  }
  memo.set(key, c);
  return c;
}
export function drawWasteLife(ctx, grid, cam, vw, vh, snowy, now) {
  const { wild, rad } = grid.map;
  if (!wild || !rad || cam.z < 1.1) return;
  const t = TILE * cam.z, S = t / 16, hd = cam.z >= HD_Z * 0.8, W = grid.w;
  const x0 = Math.max(0, Math.floor(-cam.x / t) - 1), x1 = Math.min(W - 1, Math.ceil((vw - cam.x) / t)), y0 = Math.max(0, Math.floor(-cam.y / t) - 1), y1 = Math.min(grid.h - 1, Math.ceil((vh - cam.y) / t) + 1);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
    const i = ty * W + tx, k = wild[i];
    if (!k || k >= WILD.birch || !rad[i] || grid.built[i] || grid.farm[i] || grid.craterAt?.[i] || (snowy > 0.5 && k !== WILD.worm)) continue;
    const im = tile(k, Math.floor(hash(tx, ty, 173) * 6), k === WILD.worm && hd ? windAt(tx, ty, now / 1000) : 1), dx = Math.round((hash(tx, ty, 174) - 0.5) * 13), dy = Math.round((hash(tx, ty, 175) - 0.5) * 13);
    ctx.drawImage(hd ? im : half(im), cam.x + tx * t + dx * S, cam.y + ty * t + (dy - UP) * S, t, t + UP * S);
  }
}
