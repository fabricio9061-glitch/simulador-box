// Caminos de cerca, con el mismo arte que el terreno (16 píxeles por casilla). El sendero es pasto pisado con la tierra
// asomando; el camino de tierra tiene bordes irregulares que se meten en el pasto, huellas de carro y piedritas; el de
// piedra, adoquines con luz y sombra y un cordón de piedras en los bordes. Los caminos de tierra corren de centro a
// centro de las casillas (también en diagonal), así doblan en curva y no quedan en cuadraditos.
// Se pintan por trozos de 16x16 casillas que se guardan y se rehacen solo cuando cambia algún camino del trozo.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';

const T = 16, CH = 16, N = T * CH, MAX = 120;
const cache = new Map();
let cacheKey = '';
const HW = [0, 3.6, 6.4, 0];                                   // medio ancho del sendero y del camino de tierra
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => v / 16);
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const TRAIL = ['#9c8459', '#8a7350', '#ab9265'].map(hex), TRAIL_EDGE = hex('#7d6a47');
const DIRT = ['#a27f55', '#946f4a', '#b08c60', '#88663f'].map(hex);
const DIRT_RUT = hex('#7a5a37'), DIRT_RUT_HI = hex('#b8966a'), DIRT_SHADE = hex('#6c4f30'), DIRT_LIP = hex('#bd9c70'), DIRT_RIM = hex('#86663f');
const PEB = hex('#c7c0b0'), PEB_D = hex('#6f665a');
const COB = ['#aca698', '#a09a8d', '#b8b2a5', '#958f83'].map(hex), MORTAR = hex('#726e65'), MOSS = hex('#6d8a45');
const CURB = hex('#bdb7a9'), CURB_J = hex('#8e897e'), CURB_OUT = hex('#5c5850'), CURB_FACE = hex('#4a4740');

function checksum(grid, cx, cy) {
  const { road, w, h } = grid;
  let s = 0;
  for (let y = Math.max(0, cy * CH - 1); y <= Math.min(h - 1, cy * CH + CH); y++)
    for (let x = Math.max(0, cx * CH - 1), i = y * w + x; x <= Math.min(w - 1, cx * CH + CH); x++, i++)
      if (road[i]) s = (Math.imul(s ^ i, 31) + road[i] * 7919 + i) >>> 0;
  return s;
}

function paint(grid, cx, cy, seed) {
  const { road, w, h } = grid;
  const P = new Float32Array(N * N).fill(-9), lvl = new Uint8Array(N * N), off = new Float32Array(N * N).fill(99);
  const ox = cx * N, oy = cy * N;
  const rd = (x, y) => (x >= 0 && y >= 0 && x < w && y < h ? road[y * w + x] : 0);
  const ctr = (x, y) => [x * T + 8 + (hash(x, y, seed + 81) - 0.5) * 3, y * T + 8 + (hash(x, y, seed + 82) - 0.5) * 3];
  const rad = (x, y) => HW[rd(x, y)] + (hash(x, y, seed + 83) - 0.5) * 0.8;
  const disc = (x, y, r, l) => {
    const [ax, ay] = ctr(x, y), R = r + 3;
    for (let py = Math.max(0, Math.floor(ay - R - oy)); py < Math.min(N, Math.ceil(ay + R - oy)); py++)
      for (let px = Math.max(0, Math.floor(ax - R - ox)); px < Math.min(N, Math.ceil(ax + R - ox)); px++) {
        const v = r - Math.hypot(px + ox + 0.5 - ax, py + oy + 0.5 - ay), k = py * N + px;
        if (v > P[k]) { P[k] = v; lvl[k] = l; off[k] = 99; }
      }
  };
  const seg = (x, y, x2, y2) => {
    const la = rd(x, y), lb = rd(x2, y2);
    if (la === 3 && lb === 3) return;
    const [ax, ay] = ctr(x, y), [bx, by] = ctr(x2, y2);
    const ra = la === 3 ? rad(x2, y2) : rad(x, y), rb = lb === 3 ? ra : rad(x2, y2);
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, L = Math.sqrt(L2), R = Math.max(ra, rb) + 3;
    const l1 = la === 3 ? lb : la, l2 = lb === 3 ? la : lb;
    for (let py = Math.max(0, Math.floor(Math.min(ay, by) - R - oy)); py < Math.min(N, Math.ceil(Math.max(ay, by) + R - oy)); py++)
      for (let px = Math.max(0, Math.floor(Math.min(ax, bx) - R - ox)); px < Math.min(N, Math.ceil(Math.max(ax, bx) + R - ox)); px++) {
        const X = px + ox + 0.5, Y = py + oy + 0.5, t = Math.max(0, Math.min(1, ((X - ax) * dx + (Y - ay) * dy) / L2));
        const qx = ax + dx * t, qy = ay + dy * t, v = ra + (rb - ra) * t - Math.hypot(X - qx, Y - qy), k = py * N + px;
        if (v >= P[k]) { P[k] = v; lvl[k] = t + (BAY[((py & 3) << 2) | (px & 3)] - 0.5) * 0.3 < 0.5 ? l1 : l2; off[k] = ((X - ax) * dy - (Y - ay) * dx) / L; }
      }
  };
  let any = false;
  const x0 = Math.max(0, cx * CH - 1), x1 = Math.min(w - 1, cx * CH + CH), y0 = Math.max(0, cy * CH - 1), y1 = Math.min(h - 1, cy * CH + CH);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const r = rd(x, y);
    if (!r) continue;
    any = true;
    if (r < 3) disc(x, y, rad(x, y), r);
  }
  if (!any) return null;
  for (let y = y0 - 1; y <= y1; y++) for (let x = x0 - 1; x <= x1 + 1; x++) {
    if (!rd(x, y)) continue;
    if (rd(x + 1, y)) seg(x, y, x + 1, y);
    if (rd(x, y + 1)) seg(x, y, x, y + 1);
    if (rd(x + 1, y + 1) && !rd(x + 1, y) && !rd(x, y + 1)) seg(x, y, x + 1, y + 1);
    if (rd(x - 1, y + 1) && !rd(x - 1, y) && !rd(x, y + 1)) seg(x, y, x - 1, y + 1);
  }
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N), p = img.data;
  const put = (k, col, a = 255) => { const o = k * 4; p[o] = col[0]; p[o + 1] = col[1]; p[o + 2] = col[2]; p[o + 3] = a; };
  const edgeN = (X, Y) => (hash(X >> 1, Y >> 1, seed + 84) - 0.5) * 1.1 + (hash(X >> 3, Y >> 3, seed + 85) - 0.5) * 1.3;
  const val = (k, X, Y) => P[k] + edgeN(X, Y);
  for (let py = 0; py < N; py++) for (let px = 0; px < N; px++) {
    const k = py * N + px;
    if (P[k] < -2) continue;
    const X = ox + px, Y = oy + py;
    if (rd(X >> 4, Y >> 4) === 3) continue;                                 // ahí va el empedrado
    const v = val(k, X, Y);
    if (v <= 0) continue;
    const b = BAY[((Y >> 1 & 3) << 2) | (X >> 1 & 3)], j = hash(X >> 1, Y >> 1, seed + 86);
    if (lvl[k] === 1) {                                                     // sendero: pasto pisado, la tierra asoma
      if (v < 1.3 && b > v / 1.3) continue;
      if (j < 0.16 + Math.max(0, 1.6 - v) * 0.12) continue;                 // matas de pasto que quedan
      put(k, v < 1 ? TRAIL_EDGE : TRAIL[j < 0.5 ? 0 : j < 0.8 ? 1 : 2]);
      continue;
    }
    const up = py > 0 ? val(k - N, X, Y - 1) : 1, dn = py < N - 1 ? val(k + N, X, Y + 1) : 1;
    if (v < 1) { put(k, up <= 0 ? DIRT_SHADE : dn <= 0 ? DIRT_LIP : DIRT_RIM); continue; }   // borde: sombra del pasto arriba, canto con luz abajo
    if (up <= 1 && v < 2) { put(k, DIRT[3]); continue; }
    const a = Math.abs(Math.abs(off[k]) - 2.3);
    if (off[k] < 50 && a < 0.55 && hash(X >> 2, Y >> 2, seed + 87) > 0.18) { put(k, DIRT_RUT); continue; }   // huellas de carro
    if (off[k] < 50 && a < 1.3 && Math.abs(off[k]) > 2.3 && hash(X >> 2, Y >> 2, seed + 87) > 0.18 && hash(X, Y, seed + 90) < 0.35) { put(k, DIRT_RUT_HI); continue; }
    if (hash(X, Y, seed + 88) < 0.012 && v > 2) { put(k, PEB); continue; }    // piedritas con su sombra
    if (hash(X, Y - 1, seed + 88) < 0.012 && v > 2) { put(k, PEB_D); continue; }
    const lo = hash(X >> 3, Y >> 3, seed + 89);
    const tone = j + (lo - 0.5) * 0.5 + (b - 0.5) * 0.2;
    put(k, DIRT[tone < 0.3 ? 1 : tone > 0.82 ? 2 : 0]);
  }
  // empedrado
  for (let ty = cy * CH; ty < Math.min(h, cy * CH + CH); ty++) for (let tx = cx * CH; tx < Math.min(w, cx * CH + CH); tx++) {
    if (rd(tx, ty) !== 3) continue;
    const n = rd(tx, ty - 1) === 3, s = rd(tx, ty + 1) === 3, wv = rd(tx - 1, ty) === 3, e = rd(tx + 1, ty) === 3;
    for (let ly = 0; ly < T; ly++) for (let lx = 0; lx < T; lx++) {
      const X = tx * T + lx, Y = ty * T + ly, k = (Y - oy) * N + (X - ox);
      const dN = n ? 99 : ly, dS = s ? 99 : 15 - ly, dW = wv ? 99 : lx, dE = e ? 99 : 15 - lx;
      if ((dN + dW < 2) || (dN + dE < 2) || (dS + dW < 2) || (dS + dE < 2)) continue;   // esquinas redondeadas
      const m = Math.min(dN, dS, dW, dE);
      if (m === 0) { put(k, dS === 0 ? CURB_FACE : CURB_OUT); continue; }
      if (m === 1) { const along = dN === 1 || dS === 1 ? X : Y; put(k, (along & 3) === 0 ? CURB_J : dS === 1 ? CURB_J : CURB); continue; }
      const row = Y >> 2, yy = Y & 3, sh = row & 1 ? 3 : 0, col = Math.floor((X + sh) / 5), xx = (X + sh) % 5;
      if (yy === 3 || xx === 4) { put(k, hash(X, Y, seed + 91) < 0.05 ? MOSS : MORTAR); continue; }
      let cc = COB[Math.floor(hash(col, row, seed + 92) * 4)];
      if (yy === 0 && xx < 3) cc = cc.map(v => Math.min(255, v * 1.12));
      else if (yy === 2 || xx === 3) cc = cc.map(v => v * 0.88);
      put(k, cc);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// Dibuja los caminos visibles; rehace como mucho `budget` trozos por cuadro.
export function drawRoadsHD(ctx, grid, cam, vw, vh, budget = 3) {
  const seed = grid.map?.seed ?? 0, key = `${seed}|${grid.w}|${grid.h}`;
  if (key !== cacheKey) { cache.clear(); cacheKey = key; }
  const span = CH * TILE * cam.z;
  const x0 = Math.max(0, Math.floor(-cam.x / span)), y0 = Math.max(0, Math.floor(-cam.y / span));
  const x1 = Math.min(Math.ceil(grid.w / CH) - 1, Math.floor((vw - cam.x) / span)), y1 = Math.min(Math.ceil(grid.h / CH) - 1, Math.floor((vh - cam.y) / span));
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const k = cy * 1000 + cx, sum = checksum(grid, cx, cy);
    let e = cache.get(k);
    if ((!e || e.sum !== sum) && budget > 0) { budget--; e = { sum, c: sum ? paint(grid, cx, cy, seed) : null }; }
    if (!e) continue;
    cache.delete(k); cache.set(k, e);
    if (cache.size > MAX) cache.delete(cache.keys().next().value);
    if (e?.c) ctx.drawImage(e.c, cam.x + cx * span, cam.y + cy * span, span, span);
  }
}
