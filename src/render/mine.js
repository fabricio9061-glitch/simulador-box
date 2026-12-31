// La boca de la mina de carbón. Como en las cuevas, el paredón lo pinta el terreno (crags en ground.js); acá va solo el hueco, los puntales que
// lo sostienen, la tierra pisada con sus rieles de madera, la escoria que van tirando y el farol, que se prende cuando hay alguien adentro.
import { TILE } from './terrain-render.js?v=796';
import { vnoise } from './noise.js';
import { outlined } from './sprites.js';
import { hash } from '../core/rng.js';
import { coldAt } from '../world/frost.js';

const DEEP = [[17, 15, 21], [25, 22, 30], [36, 33, 42]], ROCK = [[43, 41, 53], [58, 56, 68], [78, 76, 87], [102, 100, 108], [129, 126, 130]];
const DIRT = [[150, 124, 86], [128, 103, 70], [106, 84, 58]], WOOD = [[74, 50, 40], [112, 78, 52], [146, 106, 68], [178, 138, 92]], COAL = [[20, 19, 27], [34, 33, 43], [54, 54, 66], [92, 94, 108]], SNOW = [[244, 247, 252], [222, 230, 244]];
const W = 80, H = 48, CX = 40, FOOT = 34, memo = new Map(), HW = 5;
export const mineStage = m => (m.closed ? 4 : m.prog >= 1 ? 3 : m.prog > 0.55 ? 2 : m.prog > 0.12 ? 1 : 0);
const heapOf = m => Math.min(3, Math.ceil((m.got ?? 0) / 14));

function mineSprite(m, st, heap, lit, snow) {
  const key = `${m.x}|${m.y}|${st}|${heap}|${lit}|${snow}`;
  if (memo.has(key)) return memo.get(key);
  if (memo.size > 80) memo.clear();
  const sd = Math.floor(hash(m.x, m.y, 935) * 9999), cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  const put = (a, b, col) => { const X = CX + a * 2, Y = FOOT - 1 - b * 2; if (X < 0 || Y < 0 || X + 1 >= W || Y + 1 >= H) return; for (let q = 0; q < 4; q++) { const o = ((Y + (q >> 1)) * W + X + (q & 1)) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255; } };
  const n = (a, b, k) => vnoise(a, b, sd + k), high = [2, 5, 8, 9, 9][st], half = [3, 4, 4.4, HW, HW][st], framed = st >= 3;
  // el hueco: de ancho parejo si ya tiene marco; roto mientras lo cavan
  for (let b = 0; b <= high; b++) for (let a = -HW; a <= HW; a++) {
    const v = b / high, edge = framed ? half - 0.5 : half * Math.sqrt(1 - v * v * 0.8) + (n(a, b / 2, 1) - 0.5) * 1.6;
    if (Math.abs(a) > edge) continue;
    put(a, b, DEEP[b < 1 ? 2 : a > half * 0.45 && b < high * 0.5 ? 1 : 0]);
  }
  // tierra pisada adelante
  if (!snow) for (let b = 0; b > -5; b--) for (let a = -HW - 4; a <= HW + 4; a++) {
    if (b === 0 && Math.abs(a) < half) continue;
    const r = (a / (HW + 3)) ** 2 + (b / 4.8) ** 2 + (n(a / 1.8, b / 1.4, 2) - 0.5) * 0.7;
    if (r < 0.85) put(a, b, n(a / 1.4, b, 3) > 0.72 && st >= 3 ? COAL[2] : DIRT[Math.min(2, Math.floor(n(a / 1.5, b, 4) * 3 + (r > 0.6 ? 0.5 : 0)))]);
  }
  if (st >= 2) for (const s of [-1, 1]) for (let b = 0; b <= high; b++) { put(s * (HW + 0), b, WOOD[s < 0 ? 3 : 2]); put(s * (HW + 1), b, WOOD[b % 4 === 3 ? 0 : 1]); }   // los puntales
  if (framed) {
    for (let a = -HW - 3; a <= HW + 3; a++) { put(a, high + 2, snow ? SNOW[0] : WOOD[3]); put(a, high + 1, WOOD[hash(a, 1, sd) > 0.75 ? 1 : 2]); put(a, high, Math.abs(a) > HW + 1 ? WOOD[0] : Math.abs(a) < HW ? DEEP[0] : WOOD[1]); }   // el dintel
    for (const s of [-1, 1]) { put(s * (HW - 1), high - 1, WOOD[1]); put(s * (HW - 2), high - 1, WOOD[0]); put(s * (HW - 1), high - 2, WOOD[0]); }                              // las escuadras
  }
  if (st === 3) {
    for (let b = 1; b > -5; b--) { if (b % 2 === 0) for (let a = -3; a <= 3; a++) put(a, b, WOOD[a % 2 ? 0 : 1]); put(-2, b, b > 0 ? WOOD[1] : WOOD[3]); put(2, b, b > 0 ? WOOD[0] : WOOD[2]); }   // rieles de madera
    put(HW - 2, high - 1, ROCK[1]);                                                                                                         // el farol, colgado del dintel
    for (const [a, b] of [[0, 2], [0, 3]]) { put(HW - 2 + a, high - b, lit ? [255, 214, 110] : [96, 88, 84]); }
    if (lit) { put(HW - 3, high - 2, [226, 150, 62]); put(HW - 3, high - 3, [170, 104, 52]); put(HW - 2, high - 4, [150, 92, 50]); for (let a = -1; a <= 2; a++) put(a + 1, 1, [70, 48, 40]); }
  }
  if (st === 4) for (let a = -HW - 1; a <= HW + 1; a++) for (const [s, c] of [[1, 5], [-1, 4]]) { const b = Math.round(c + a * 0.45 * s); put(a, b, WOOD[3]); put(a, b - 1, WOOD[1]); }   // clausurada: dos tablas cruzadas
  // la escoria y el carbón apilado al costado
  const hs = st < 3 ? Math.min(2, st) : 1 + heap, side = sd % 2 ? 1 : -1, pal = st < 3 ? ROCK : COAL, cx = side * (HW + 6);
  if (hs) for (let b = -2; b < hs * 1.5; b++) for (let a = -6; a <= 6; a++) {
    const v = (b + 2) / (hs * 1.5 + 2.2), w = (2.4 + hs * 1.1) * Math.sqrt(Math.max(0, 1 - v * v)) + (n(a, b, 6) - 0.5) * 1.3;
    if (Math.abs(a) > w) continue;
    const l = 1.4 + v * 1.4 - a / 5 + (hash(a, b, sd + 7) - 0.5) * 2;
    put(cx + a, b, snow && v > 0.55 ? SNOW[hash(a, b, sd) > 0.6 ? 1 : 0] : pal[Math.max(0, Math.min(3, Math.round(l)))]);
  }
  x.putImageData(img, 0, 0); memo.set(key, cv);
  return cv;
}

export function drawMine(ctx, cam, grid, m, lit, sel = false) {
  const S = TILE * cam.z / 16, x = cam.x + (m.x + 0.5) * TILE * cam.z - (CX + 1) * S, y = cam.y + (m.y + 1) * TILE * cam.z - (FOOT + 1) * S;
  const sp = mineSprite(m, mineStage(m), heapOf(m), lit && m.prog >= 1, coldAt(grid, m.x, m.y + 1));
  if (sel) ctx.drawImage(outlined(sp, '#f2c94c'), x - S, y - S, (W + 2) * S, (H + 2) * S);
  else ctx.drawImage(sp, x, y, W * S, H * S);
}
export const mineCanvas = m => { const c = mineSprite(m, mineStage(m), heapOf(m), true, false), d = document.createElement('canvas'), g = d.getContext('2d'); d.width = d.height = 40; g.imageSmoothingEnabled = false; g.drawImage(c, 14, 0, 52, 48, 0, 2, 40, 37); return d; };
export const minePic = m => mineCanvas(m).toDataURL();
