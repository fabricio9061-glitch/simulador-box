// Las matas que sirven (algodón, manzanilla, menta y aloe), los girasoles y el algodón de los campos, y la fruta caída al pie de los
// árboles. A la escala de los demás sprites: 16 píxeles por casilla, con luz de arriba a la izquierda y sombra al pie. Lo que se ve en
// cada mata es lo que tiene de verdad (grid.fruit): los capullos abiertos, las flores o las hojas que todavía no juntaron.
import { frostTile } from '../world/frost.js';
import { TILE } from './terrain-render.js?v=914';
import { HD_Z } from './hd.js';
import { half, berryBushFrame } from './plants.js?v=914';
import { idOf, isDry, lying, lyingAt, tornState } from '../world/torn.js';
import { windAt } from './grass.js?v=914';
import { FARM } from '../world/farm.js';
import { hash } from '../core/rng.js';
import { plantOf, fruitLevel } from '../world/harvest.js';
import { rimOf } from './pick-rim.js';
import { nudge } from './apart.js';
import { plantBurn } from '../world/cactus-fire.js?v=914';
import { CACTUS } from '../world/solid.js';

import { CROPS } from '../data/harvest.js';
const UP = 14, GREEN = ['#22503a', '#35703c', '#52963f', '#84bc50', '#b6d870'], DRY = ['#4c3a30', '#6e5238', '#957444', '#b8985a', '#d6bc7c'];
const memo = new Map(), kept = (k, f) => { let c = memo.get(k); if (!c) memo.set(k, c = f()); return c; };
function sheet(draw) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16 + UP; const x = c.getContext('2d');
  draw((a, b, col, w = 1, h = 1) => { x.fillStyle = col; x.fillRect(Math.round(a), Math.round(b) + UP, w, h); }); return c;
}
const SHADE = 'rgba(24,34,44,.3)';
// Un capullo de algodón abierto: tres motas blancas y las puntas secas de la cáscara abajo.
const boll = (R, x, y) => { R(x, y, '#ffffff', 2); R(x - 1, y + 1, '#fbfaf4', 3); R(x + 2, y + 1, '#d2d4e2'); R(x, y + 2, '#c6c8da', 2); R(x - 1, y + 2, '#7a5a3a'); R(x + 2, y + 2, '#5c4230'); };
// Mata de algodón con el pie en (x, y). h: alto · bolls: capullos abiertos · dry: con todos los capullos abiertos, la hoja se seca.
function cottonBush(R, x, y, h, bolls, dry, r, lean) {
  const C = Array.isArray(dry) ? dry : dry ? DRY : GREEN; R(x - 3, y, SHADE, 7);
  for (let q = 0; q < h; q++) R(x + lean(q), y - q, q < 3 ? '#5a4030' : '#7a5a3c');
  const arms = [[-3, 0.35], [3, 0.42], [-4, 0.62], [4, 0.68], [-2, 0.88], [2, 0.92], [0, 1]].filter(a => h * a[1] > 2);
  for (const [dx, f] of arms) { const ay = y - Math.round(h * f), w = Math.round(dx * Math.min(1, h / 9)) + lean(h * f); R(x + w, ay, C[3], 2); R(x + w - 1, ay + 1, C[2], 3); R(x + w + 1, ay + 1, C[1]); R(x + w, ay + 2, C[1], 2); R(x + w - (dx < 0 ? 1 : 0), ay, C[4]); if (Math.abs(dx) > 1) R(x + Math.round(w / 2), ay + 2, '#5a4030'); }
  arms.slice().reverse().slice(0, bolls).forEach(([dx, f], k) => boll(R, x + Math.round(dx * Math.min(1, h / 9)) + lean(h * f), y - Math.round(h * f) + (k + r & 1)));
}
const SOOT = ['#1f191c', '#3a302f', '#5c4f49', '#7e7066', '#a59686'], SINGED = ['#2a2a26', '#453f2c', '#6a5c38', '#8c7a4a', '#b09c64'];   // quemado, y recién prendido: la piel se tuesta
// Una mata después del fuego: palitos negros y ceniza; si rebrota, lo verde sale de abajo (el aloe, del corazón).
function burntHerb(R, id, v, r, sprout) {
  const ash = (x, y, w) => { R(x, y, '#6f6868', w); R(x + 1, y + 1, '#8a8280', Math.max(1, w - 2)); };
  if (id === 'cotton') {
    ash(4, 13, 9); for (let q = 0; q < 8; q++) R(8 + (q > 4 ? (v & 1 ? 1 : -1) : 0), 13 - q, SOOT[q < 3 ? 0 : 1]);
    for (const [s, y, l] of [[-1, 10, 3], [1, 9, 4], [-1, 7, 2]]) for (let q = 1; q <= l; q++) R(8 + s * q, y - (q >> 1), SOOT[q === l ? 2 : 1]);
    if (sprout) { for (const [x, y] of [[5, 12], [10, 12], [7, 11]]) { R(x, y, GREEN[2], 2); R(x, y - 1, GREEN[3]); R(x + 1, y - 2, GREEN[4]); } }
    return;
  }
  if (id === 'aloe') {
    ash(3, 13, 11); for (const [a, len] of [[-1.35, 7], [1.35, 7], [-0.95, 6], [0.95, 6], [-0.5, 5], [0.5, 5]]) for (let t = 0; t <= len; t++) R(8 + Math.sin(a) * t - (t < 3 ? 1 : 0), 13 - Math.cos(a) * t * 0.8, SOOT[t > len - 2 ? 3 : a < 0 ? 2 : 1], t < 3 ? 2 : 1);
    if (sprout) for (const [a, len] of [[0, 7], [-0.4, 6], [0.42, 6]]) for (let t = 0; t <= len; t++) R(8 + Math.sin(a) * t, 12 - Math.cos(a) * t, t > len - 2 ? '#b4dcae' : a > 0.3 ? '#4c8f70' : '#7cb88c', t < 3 ? 2 : 1);
    return;
  }
  const n = id === 'mint' ? 5 : 6;
  for (let k = 0; k < n; k++) {
    const x = 2 + Math.floor((k + r(k) * 0.8) / n * 12), y = 6 + Math.floor(((k * 0.618 + r(k + 9) * 0.4) % 1) * 8), h = 2 + (r(k + 20) < 0.5 ? 1 : 0);
    ash(x - 1, y, 3); for (let q = 0; q < h; q++) R(x + (q === h - 1 && k & 1 ? 1 : 0), y - q, SOOT[q ? 2 : 0]);
    if (sprout) { R(x + 1, y - 1, GREEN[3]); R(x - 1, y - 1, GREEN[2]); R(x + 1, y - 2, GREEN[4]); }
  }
}
// Un grupito de setas: sombrero con la luz arriba a la izquierda, laminillas en sombra y pie claro. Con pocas, asoman solo los botones entre las hojas caídas.
const CAPS = [['#5a3226', '#8a5034', '#b87848', '#dca468', '#f4d49c'], ['#7a4620', '#b06c28', '#dc9838', '#f4c45c', '#fce6a0'], ['#4c3a34', '#74584a', '#9c7c64', '#c4a688', '#e6d2b4']];
function shrooms(R, lv, v, r, st) {
  const C = st ? SINGED : CAPS[v % 3], stem = st ? SINGED[3] : '#f2e6cc', dark = st ? SINGED[1] : '#c4ac8c', n = [3, 3, 4, 5][lv];
  for (let k = 0; k < 4; k++) R(1 + r(k + 30) * 12, 10 + r(k + 34) * 5, k & 1 ? '#7a5434' : '#94683c', 2);          // hojas caídas
  const at = [[8, 12, 2], [3, 11, 1], [13, 13, 1], [5, 15, 0], [11, 9, 0]].slice(0, n).map(([x, y, s]) => [x + Math.round((r(x) - 0.5) * 2), y - 1 + Math.round(r(x + 9)), Math.max(0, Math.min(s, lv))]).sort((a, b) => a[1] - b[1]);
  for (const [x, y, s] of at) {
    if (!lv) { R(x - 1, y + 1, SHADE, 3); R(x, y, stem); R(x, y - 1, C[2]); R(x - 1, y - 1, C[3]); continue; }
    const w = s + 2, h = s + 2; R(x - w + 1, y + 1, SHADE, w * 2);
    R(x - 1, y - h + 1, stem, 1, h); R(x, y - h + 1, dark, 1, h); if (s === 2) R(x - 2, y, stem, 1);
    const t = y - h; R(x - w, t, C[1], w * 2); R(x - w + 1, t + 1, C[0], w * 2 - 2); R(x - 1, t + 1, dark, 2);        // el ala y, abajo, las laminillas
    for (let q = 1; q <= s + 1; q++) { const a = w - Math.max(0, q - (s ? 1 : 0)); R(x - a, t - q, C[2], a * 2); R(x - a, t - q, C[3], a); R(x + a - 1, t - q, C[1]); }
    R(x - Math.max(1, w - 2), t - s, C[4], s ? 2 : 1);
  }
}
function herbTile(id, lv, v, fr, dry, st = null) {
  return kept(`${id}|${lv}|${v}|${fr}|${dry}|${st}`, () => sheet(R => {
    const r = n => hash(n, v, 57), lean = q => Math.round((fr - 1) * (q / 11) ** 2 * 1.3);
    if (st === 'char' || st === 'sprout') if (id === 'cotton' || id === 'aloe' || id === 'mint' || id === 'chamomile' || id === 'shroom') { burntHerb(R, id, v, r, st === 'sprout'); return; }
    if (id === 'cotton') { cottonBush(R, 8, 13, 10 + v % 3, st ? 0 : [0, 2, 4, 7][lv], st ? SINGED : dry, v, lean); return; }
    if (id === 'aloe') {                                                   // roseta de hojas gruesas en punta; con todas las hojas, la vara con flores
      const A = st ? SINGED : ['#1f4a48', '#2f6a5a', '#4c8f70', '#7cb88c', '#b4dcae'], n = st ? 7 : [3, 5, 7, 9][lv]; R(3, 13, SHADE, 11); R(5, 14, SHADE, 7);
      if (lv === 3 && v % 3 === 0) { for (let q = 0; q < 13; q++) R(8 + lean(q), 11 - q, '#8a6a4a'); for (let q = 0; q < 5; q++) { R(7 + lean(12), -1 - q + 2, q % 2 ? '#f28a4a' : '#d8583a', 3 - (q >> 1)); } }
      for (const [a, len] of [[0, 9], [-0.5, 9], [0.5, 9], [-0.95, 8], [0.95, 8], [-1.35, 7], [1.35, 7], [-0.25, 6], [0.28, 6]].slice(0, n)) for (let t = 0; t <= len; t++) {
        const x = 8 + Math.sin(a) * t, y = 13 - Math.cos(a) * t * 0.95, w = t < len * 0.4 ? 3 : t < len * 0.8 ? 2 : 1; R(x - (w >> 1), y, A[t > len - 2 ? 3 : 2], w); R(x - (w >> 1), y, A[a > 0.6 ? 2 : 4 - (t < 2 ? 1 : 0)]); if (w > 1) R(x - (w >> 1) + w - 1, y, A[a < -0.3 ? 1 : 0]);
      }
      return;
    }
    if (id === 'nopal') {                                                  // pencas ovaladas, una sobre otra; las tunas van en el canto de las de arriba
      const FRESH = ['#1f4640', '#2f6650', '#4a8a5c', '#74ad6a', '#a8d088'], T = ['#8a1e4a', '#d8447a', '#ff9ab0'], tops = [], torn = st === 'cut' || st === 'mend', gone = st && st !== 'burn'; let N = st === 'burn' ? SINGED : gone && !torn ? SOOT : FRESH; if (gone && !torn) { R(1, 13, '#6f6868', 14); R(3, 14, '#8a8280', 9); } R(2, 13, SHADE, 13); R(4, 14, SHADE, 9);
      const pad = (x, y, w, h, a) => { for (let j = -h; j <= h; j++) for (let i = -w - 2; i <= w + 2; i++) { const u = (i - j * a) / w, k = j / h; if (u * u + k * k > 1) continue; const d = 2.5 - u * 1.1 - k * 1.1 + (u * u + k * k > 0.6 && u + k < -0.3 ? 0.9 : 0); R(x + i, y + j, N[Math.max(0, Math.min(4, Math.round(d)))]); if (!st && (i + j * 2 + 40) % 4 === 0 && (j + 40) % 2 === 0 && u * u + k * k < 0.7) R(x + i, y + j, '#f0e8c4'); } tops.push([x + Math.round(-h * a), y - h]); };
      const L = v % 2 ? 1 : -1;
      if (gone) {                                                          // las pencas de arriba se cayeron cocidas; las de abajo quedan negras y vencidas
        pad(8 - L * 5, 12, 3.4, 1.6, 0); pad(8, 10, 3, 4, 0); pad(8 + L * 4, torn ? 12.4 : 7.5, torn ? 3.2 : 2.4, torn ? 1.5 : 3.2, torn ? 0 : -L * 0.7); if (torn) { R(7, 6, '#dfe6b0', 3); R(8, 7, '#b4c07a'); } else { R(8 - L * 2, 7, '#8a8280'); R(8 + L * 3, 9, '#6f6868'); }   // quebrado: las pencas en el suelo y el corte claro
        if (st === 'sprout' || st === 'mend') { N = FRESH; pad(8 - L * 2, 5, 1.7, 2.2, L * 0.3); pad(8 + L * 6, 3, 1.4, 1.8, 0); }
        return;
      }
      pad(8, 10, 3, 4, 0); pad(8 - L * 4, 8, 2.6, 3.4, L * 0.35); pad(8 + L * 4, 6, 2.8, 3.6, -L * 0.35); pad(8, 3, 2.8, 3.8, v % 3 === 0 ? 0.2 : -0.1);
      if (v % 3) pad(8 + L * 6, 0, 2.2, 3, -L * 0.3); if (v % 3 === 2) pad(8 - L * 3, -2, 2.2, 3, L * 0.4);
      const at = tops.slice(1).reverse().flatMap(([x, y]) => [[x, y - 1], [x - 2, y], [x + 2, y]]).slice(0, [0, 3, 6, 9][lv]);
      for (const [x, y] of at) { R(x, y - 1, T[2]); R(x + 1, y - 1, T[1]); R(x, y, T[1]); R(x + 1, y, T[0]); }
      return;
    }
    if (id === 'barrel') {                                                 // barril de costillas, con espinas rojizas y la corona de frutos amarillos
      const N = st === 'burn' ? SINGED : st ? SOOT : ['#234238', '#37604a', '#54825a', '#80a86c', '#b2cc8c'], w = 4 + v % 2 * 0.6, h = 4.6 + v % 3 * 0.5 - (st === 'char' ? 0.9 : 0), cy = 13.5 - h; R(3, 13, SHADE, 12); R(5, 14, SHADE, 8);
      for (let j = -Math.ceil(h); j <= h; j++) for (let i = -5; i <= 5; i++) { const u = i / w, k = j / h; if (u * u + k * k > 1.02) continue; const rib = Math.abs(Math.round(Math.asin(Math.max(-1, Math.min(1, u))) * 5)) % 2; R(8 + i, cy + j, N[Math.max(0, Math.min(4, Math.round(2.7 - u * 1.3 - k * 1.1 - rib * 0.9)))]); if (!st && !rib && (Math.round(cy + j) + (i & 1)) % 2 === 0) R(8 + i, cy + j, i < 1 ? '#f0c8a0' : '#b4604a'); }
      for (const [i, j] of [[-1, 0], [1, 0], [0, 1], [-2, 1], [2, 1], [0, -1]].slice(0, lv * 2)) { R(8 + i, cy - h + j, '#ffe88a'); R(8 + i, cy - h + j + 1, '#d89c2c'); }
      if (st === 'char') { R(2, 13, '#6f6868', 3); R(11, 14, '#8a8280', 3); R(6, cy + 1, '#6f6868'); }
      if (!lv && !st) R(7, cy - h, '#e8a090', 3);
      return;
    }
    if (id === 'shroom') { shrooms(R, lv, v, r, st); return; }
    const n = id === 'mint' ? 5 : 6, spots = Array.from({ length: n }, (_, k) => [2 + Math.floor((k + r(k) * 0.8) / n * 12), 6 + Math.floor(((k * 0.618 + r(k + 9) * 0.4) % 1) * 8), k]).sort((a, b) => a[1] - b[1]);
    for (const [x, y, k] of spots) {
      if (id === 'mint') {                                                 // tallitos con hojas de a pares, cortas si la cosecharon
        const h = 3 + (st ? 2 : lv) + (r(k + 20) < 0.5 ? 1 : 0), M = st ? SINGED : ['#17483a', '#23694a', '#3a9058', '#6cc07a', '#aee6a2']; R(x - 1, y, SHADE, 4);
        for (let q = 0; q < h; q++) { const X = x + lean(q * 1.5); R(X, y - q, M[1]); if (q % 2 === 1) { R(X - 2, y - q, M[3], 2); R(X - 2, y - q + 1, M[2]); R(X + 1, y - q, M[2], 2); R(X + 2, y - q + 1, M[1]); } }
        const X = x + lean(h * 1.5); R(X - 1, y - h, M[4]); R(X, y - h, M[3]); R(X + 1, y - h, M[2]); if (lv === 3 && k % 2) { R(X, y - h - 1, '#c8a4ec'); R(X, y - h - 2, '#a47ad4'); }
        continue;
      }
      const h = 4 + (r(k + 20) < 0.5 ? 1 : 0), X = x + lean(h * 1.8); R(x - 1, y, SHADE, 3);   // manzanilla: hojas finitas y margaritas chicas con el centro alto
      if (st) { R(x - 1, y - 1, SINGED[2]); R(x + 1, y - 2, SINGED[3]); for (let q = 0; q < h; q++) R(x + lean(q * 1.8), y - q, SINGED[1]); R(X, y - h, SINGED[4]); continue; }
      R(x - 1, y - 1, GREEN[3]); R(x + 1, y - 2, GREEN[2]); R(x - 2, y - 2, GREEN[2]); R(x + 2, y - 1, GREEN[1]); for (let q = 0; q < h; q++) R(x + lean(q * 1.8), y - q, GREEN[q < 2 ? 1 : 2]);
      if (k < [0, 2, 4, 6][lv]) { R(X - 1, y - h, '#fffdf4', 3); R(X, y - h - 1, '#fff2b0'); R(X, y - h, '#f4c030'); R(X, y - h + 1, '#c8cce0'); R(X + 1, y - h + 1, '#aeb4cc'); } else R(X, y - h, GREEN[4]);
    }
  }));
}

// ---- las que rompió la ola (world/torn.js) ----
const solid = img => { const c = blank(img.width, img.height).getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0); const d = c.getImageData(0, 0, img.width, img.height); for (let k = 3; k < d.data.length; k += 4) if (d.data[k] < 200) d.data[k] = 0; return d; };
const blank = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
// Quebrada: el pie con el borde desparejo y lo de arriba tirado al lado.
function snapped(id, v) {
  return kept(`snap|${id}|${v}`, () => {
    const d = solid(herbTile(id, 1, v, 1, false)), W = d.width, H = d.height, c = blank(W, H), x = c.getContext('2d'), px = (X, Y, k) => { if (X < 0 || Y < 0 || X >= W || Y >= H) return; x.fillStyle = `rgb(${d.data[k]},${d.data[k + 1]},${d.data[k + 2]})`; x.fillRect(X, Y, 1, 1); };
    x.fillStyle = SHADE; x.fillRect(2, UP + 14, 12, 1);
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
      const k = (Y * W + X) * 4; if (!d.data[k + 3]) continue; const edge = UP + 8 + (hash(X, v, 58) < 0.5 ? 1 : 0);
      if (Y > edge) px(X, Y, k); else if ((X + Y) % 2 === 0) px(X + (v & 1 ? 1 : -1) * Math.round((edge - Y) * 0.7), UP + 12 + (Y + X) % 4, k);
    }
    return c;
  });
}
// Arrancada: la planta entera acostada, con las raíces al aire. dry: seca, del color de la paja.
export function lyingArt(grid, t) {
  const tx = t.i % grid.w, ty = (t.i / grid.w) | 0, v = Math.floor(hash(tx, ty, 961) * 6), dry = isDry(grid, t), id = idOf(t.k);
  return kept(`lie|${id}|${v}|${t.side}|${dry}`, () => {
    const src = t.k ? herbTile(id, id === 'aloe' || id === 'mint' ? 1 : 0, v, 1, false) : berryBushFrame(0, 1, v % 3), d = solid(src), W = d.width, H = d.height; let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) if (d.data[(Y * W + X) * 4 + 3]) { x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    const w = y1 - y0 + 1, h = x1 - x0 + 1, sq = h > 9 ? 0.72 : 1, hh = Math.ceil(h * sq), c = blank(w + 7, hh + 2), x = c.getContext('2d'), at = (X, Y, col, n = 1) => { x.fillStyle = col; x.fillRect(t.side ? c.width - X - n : X, Y, n, 1); };
    at(4, hh - 1, SHADE, w + 1); at(6, hh, SHADE, Math.max(1, w - 3));
    for (let Y = 0; Y < hh; Y++) for (let X = 0; X < w; X++) {              // acostada: lo que era alto queda a un costado
      const k = ((y1 - X) * W + x0 + Math.min(h - 1, Math.floor(Y / sq))) * 4; if (!d.data[k + 3]) continue;
      let [r, g, b] = [d.data[k], d.data[k + 1], d.data[k + 2]]; if (dry) { const l = (r * 0.3 + g * 0.6 + b * 0.1) / 255; r = 58 + l * 170; g = 44 + l * 150; b = 32 + l * 96; }
      at(X + 6, Y, `rgb(${r | 0},${g | 0},${b | 0})`);
    }
    const m = hh >> 1; for (const [a, b, n, q] of [[4, 0, 3, 0], [2, -2, 3, 1], [1, -3, 2, 0], [2, 1, 4, 1], [0, 2, 3, 0], [3, 3, 3, 1], [4, -1, 3, 0]]) at(a, Math.max(0, Math.min(hh, m + b)), q ? '#8a6a48' : '#5e4430', n);   // las raíces
    return c;
  });
}
function drawLying(ctx, grid, cam, vw, vh, hd, picked) {
  const t = TILE * cam.z, S = t / 16;
  for (const [i, o] of lying(grid)) {
    const x = cam.x + (i % grid.w + 0.5) * t, y = cam.y + ((i / grid.w | 0) + 0.95) * t; if (x < -2 * t || y < -t || x > vw + 2 * t || y > vh + 2 * t || !lyingAt(grid, i)) continue;
    const a = lyingArt(grid, o), X = x - a.width / 2 * S, Y = y - a.height * S; ctx.drawImage(hd ? a : half(a), X, Y, a.width * S, a.height * S);
    if (picked === i) { const r = rimOf(a).c; ctx.drawImage(r, X - S, Y - S, r.width * S, r.height * S); }
  }
}

// ---- la huerta ----
// Cada verdura con el pie en (x, y). s: 0 recién brotada a 6 madura · v: variante · lean: cuánto la dobla el viento a esa altura.
const VEGGIE = {
  pea(R, x, y, s, v, lean) {                                                // trepan por una ramita clavada, con flores blancas y las vainas colgando
    const h = [2, 4, 6, 8, 9, 10, 10][s]; R(x - 2, y, SHADE, 6); if (s > 0) for (let q = 0; q < h + 1; q++) R(x + lean(q), y - q, q % 3 ? '#8a6a48' : '#6b4e36');
    for (let q = 1; q < h; q += 2) { const k = (q >> 1) + v & 1 ? 1 : -1, l = x + lean(q); R(l + (k < 0 ? -2 : 1), y - q - 1, GREEN[3], 2); R(l + (k < 0 ? -2 : 1), y - q, GREEN[2], 2); R(l - k, y - q, GREEN[2]); if (q > 2) R(l + k * 2, y - q + 1, GREEN[1]); }
    R(x + lean(h), y - h, GREEN[4]);
    if (s === 5) for (const [a, q] of [[-2, 4], [2, 6], [-1, 9]]) { R(x + a + lean(q), y - q, '#fffdf6', 2); R(x + a + lean(q), y - q + 1, '#dcd8ea'); }
    if (s === 6) for (const [a, q] of [[-3, 5], [2, 4], [-2, 9], [2, 8]]) { const l = x + a + lean(q); R(l, y - q, '#d2ec86', 1); R(l, y - q + 1, '#a8d458', 1, 2); R(l + 1, y - q + 1, '#6c9c38', 1, 2); }
  },
  bean(R, x, y, s, v, lean) {                                               // mata derecha y tupida, flor blanca con una mancha oscura, vainas gruesas hacia arriba
    const h = [2, 4, 6, 7, 8, 9, 9][s]; R(x - 2, y, SHADE, 6);
    for (const a of s < 2 ? [0] : [-1, 1]) for (let q = 0; q < h; q++) { const l = x + a + lean(q); R(l, y - q, '#4f7a40'); if (q % 2) { R(l + (a < 0 ? -2 : 1), y - q, '#7fa862', 2); R(l + (a < 0 ? -1 : 1), y - q + 1, '#446c40', 1); } }
    R(x - 1 + lean(h), y - h, '#a4c884', 3);
    if (s === 5) for (const [a, q] of [[-2, 4], [1, 6], [-1, 8]]) { R(x + a + lean(q), y - q, '#fffdf6', 2); R(x + a + lean(q), y - q + 1, '#3a3040'); }
    if (s === 6) for (const [a, q] of [[-3, 6], [3, 5], [-2, 8], [1, 9]]) { const l = x + a + lean(q); R(l, y - q, '#c8d07a', 1, 3); R(l + 1, y - q + 1, '#7c8a3c', 1, 2); }
  },
  carrot(R, x, y, s, v, lean) {                                             // plumerito de hojas finas; madura, asoma el hombro naranja
    const h = [1, 2, 3, 4, 5, 6, 6][s]; R(x - 1, y, SHADE, 4);
    if (s > 5) { R(x - 1, y - 1, '#f6a04a', 3); R(x - 1, y, '#d86a24', 3); R(x, y + 1, '#a84c1c'); }
    const b = s > 5 ? y - 2 : y;
    for (const a of s < 2 ? [0, 1] : [-3, -1, 1, 3]) for (let q = 0; q < h - (Math.abs(a) > 2 ? 1 : 0); q++) { const l = x + Math.round(a * q / 5) + lean(q * 1.4); R(l, b - q, GREEN[q > h * 0.6 ? 4 : q > h * 0.3 ? 3 : 2]); if (q > 1 && (q + v) % 2) R(l + (a < 0 ? -1 : 1), b - q, GREEN[2]); }
  },
  cabbage(R, x, y, s) {                                                     // hojas abiertas en redondel y la cabeza apretada en el medio
    if (s < 2) { R(x - 1, y - 1, '#8cb880', 3); R(x, y, '#56885c', 1 + s); return; }
    const r = s < 4 ? 2 : 3; R(x - r, y + 1, SHADE, r * 2 + 2);
    R(x - r, y - 2, '#5c9064', r * 2 + 1, 3); R(x - r + 1, y - 3, '#78aa74', r * 2 - 1); R(x - r + 1, y, '#3e6c4c', r * 2 - 1); R(x - r, y - 2, '#8cbc84'); R(x + r, y - 2, '#8cbc84'); R(x - r - 1, y - 1, '#78aa74'); R(x + r + 1, y - 1, '#4c8058');
    if (s > 3) { const k = s > 4 ? 1 : 0; R(x - 1, y - 3 - k, '#dcf0b8', 3); R(x - 2, y - 2 - k, '#bcdc98', 4, 2 + k); R(x + 2, y - 2 - k, '#8cbc80', 1, 1 + k); R(x - 1, y - 2 - k, '#f0facc', 2); R(x - 1, y - 1, '#94c486', 3); }
  },
  squash(R, x, y, s, v, lean) {                                             // se arrastra: hojas anchas sobre la guía, flor amarilla y el fruto apoyado en la tierra
    if (s < 1) { R(x - 1, y - 1, GREEN[3], 3); R(x, y, GREEN[2]); return; }
    const n = Math.min(4, s + 1), L = [[0, 2], [-4, 1], [4, 1], [1, 4]].slice(0, n); R(x - 4, y + 1, SHADE, 9);
    if (s > 2) R(x - 4, y, '#5e8a40', 9);
    for (const [a, q] of L) { const l = x + a + lean(q); R(l - 1, y - q - 1, GREEN[3], 3); R(l - 2, y - q, GREEN[2], 5); R(l - 1, y - q + 1, GREEN[1], 3); R(l, y - q, GREEN[4]); }
    if (s === 5) for (const [a, q] of [[-3, 3], [3, 4]]) { R(x + a, y - q - 1, '#ffe05a', 2); R(x + a - 1, y - q, '#f6b830', 3); R(x + a, y - q + 1, '#d88a20'); }
    if (s === 6) { const a = v & 1 ? -3 : 0; R(x + a, y - 4, '#5c7a34'); R(x + a - 1, y - 3, '#f8a848', 4); R(x + a - 2, y - 2, '#e87c2a', 6, 2); R(x + a - 2, y - 2, '#f8a848', 1); R(x + a, y - 2, '#c45c1c', 1, 2); R(x + a + 3, y - 2, '#b8501c', 1, 2); R(x + a - 1, y, '#a0441a', 4); }
  },
};
const ROWS = { pea: [3, 8, 13], bean: [3, 8, 13], carrot: [2, 6, 10, 14], cabbage: [4, 12], squash: [8] };
// ---- los campos de girasol, de algodón y de verduras: hileras derechas ----
// g: 0 a 1 mientras crece; 1 en adelante, maduro. row: 0 la hilera de atrás, 1 la de adelante.
function rowTile(crop, stage, v, row, fr) {
  return kept(`R${crop}|${stage}|${v}|${row}|${fr}`, () => sheet(R => {
    const y = row ? 14 : 6, lean = q => Math.round((fr - 0.5) * (q / 12) ** 2 * 1.6);
    const id = CROPS[crop].id; if (VEGGIE[id]) { for (const x of ROWS[id]) VEGGIE[id](R, x + Math.round((hash(x, v, 66) - 0.5) * 1.4), y, stage, v + x, lean); return; }
    if (crop === 2) { for (const x of [4, 12]) { const j = Math.round((hash(x, v, 61) - 0.5) * 2); if (stage === 0) { R(x + j, y, GREEN[2]); R(x + j - 1, y - 1, GREEN[3]); R(x + j + 1, y - 1, GREEN[3]); } else cottonBush(R, x + j, y, [0, 3, 5, 7, 9, 9, 9][stage], stage < 5 ? 0 : stage === 5 ? 4 : 7, stage === 6, v + x, q => lean(q * 0.7)); } return; }
    for (const x0 of [2, 7, 13]) {
      const x = x0 + Math.round((hash(x0, v, 62) - 0.5) * 2), h = [1, 3, 6, 9, 11, 12, 11][stage] + (hash(x0, v, 63) < 0.4 ? -1 : 0), X = x + lean(h), ripe = stage === 6, C = ripe ? DRY : GREEN;
      R(x - 1, y, SHADE, 4);
      for (let q = 0; q < h; q++) R(x + lean(q), y - q, C[q < 2 ? 1 : 2]);
      if (stage === 0) { R(x - 1, y - 1, GREEN[3]); R(x + 1, y - 1, GREEN[3]); continue; }
      for (let q = 2, s = v & 1 ? 1 : -1; q < h - 2; q += 2, s = -s) { const l = x + lean(q); R(l + (s < 0 ? -3 : 1), y - q, C[s < 0 ? 3 : 2], 3); R(l + (s < 0 ? -2 : 1), y - q + 1, C[1], 2); }
      const t = y - h;
      if (stage < 4) { R(X - 1, t, C[3], 3); R(X, t - 1, C[4]); continue; }
      if (stage === 4) { R(X - 1, t - 1, '#7a9a3c', 3, 2); R(X, t - 1, '#e6c43c'); continue; }
      const D = ripe ? ['#8a6a34', '#a88a44', '#6a4e30'] : ['#fbd84c', '#fdea86', '#d8962c'];            // en flor mira al sol; maduro, agacha la cabeza cargada de semillas
      const o = ripe ? 1 : 0; R(X - 1, t - 3 + o, D[1], 3); R(X - 2, t - 2 + o, D[0], 5, 3); R(X - 1, t + 1 + o, D[2], 3); R(X - 2, t + o, D[2], 1); R(X + 2, t + o, D[2]);
      R(X - 1, t - 2 + o, '#6b3f26', 3, 3); R(X, t - 1 + o, '#40262a', 2, 2); if (ripe) { R(X - 1, t - 1, '#c8b088'); R(X + 1, t, '#c8b088'); }
    }
  }));
}
export function drawRow(ctx, grid, i, row, x, y, t, fr, far = false) {
  const g = grid.growth[i], ripe = grid.farm[i] === FARM.RIPE, tx = i % grid.w, ty = (i / grid.w) | 0, q = g + (hash(tx, ty, 64) - 0.5) * 0.08;
  const stage = ripe ? 6 : q < 0.1 ? 0 : q < 0.28 ? 1 : q < 0.48 ? 2 : q < 0.66 ? 3 : q < 0.8 ? 4 : 5, S = t / 16;
  if ((grid.cropHurt?.get(i) ?? 0) > (row ? 0.75 : 0.45)) return;            // esa hilera se la comieron
  const img = rowTile(grid.crop[i], stage, Math.floor(hash(tx, ty, 65) * 4), row, fr);
  ctx.drawImage(far ? half(img) : img, x, y - UP * S, t, t + UP * S);
}

// ---- al ras del suelo: las matas silvestres o plantadas y la fruta caída ----
const FALL = { apple: ['#e2553c', '#8a2434'], cherry: ['#d23a50', '#701634'], orange: ['#f2952e', '#a8521c'], walnut: ['#b08a52', '#5c4230'], banana: ['#ecca48', '#94701c'], coconut: ['#94704c', '#4a3228'], tuna: ['#d8447a', '#8a1e4a'], pitaya: ['#e24a5a', '#7a1a36'], biznaga: ['#f0cc50', '#a87824'], shroom: ['#c08a54', '#6e4228'], date: ['#c07a30', '#6e3a1e'], baobab: ['#a89a5c', '#5a4c30'] };
// Cuál es el dibujo de una mata y cuánto está corrida de su casilla, en píxeles de arte. null: ahora no se ve.
function herbArt(grid, i, fr) {
  const p = plantOf(grid, i), tx = i % grid.w, ty = (i / grid.w) | 0, seed = grid.map.seed ?? 0;
  if (!p?.herb || ((p.id === 'chamomile' || p.id === 'mint' || p.id === 'shroom') && frostTile(grid, i))) return null;   // en la nieve, la manzanilla y la menta quedan bajo tierra
  const st = plantBurn(grid, i) ?? (p.id === 'nopal' ? tornState(grid, i) : null), low = !st && tornState(grid, i) === 'cut', lv = st ? 0 : fruitLevel(grid, i), tile = f => low ? snapped(p.id, Math.floor(hash(tx, ty, seed + 961) * 6)) : herbTile(p.id, lv, Math.floor(hash(tx, ty, seed + 961) * 6), f, p.id === 'cotton' && lv === 3, st), b = rimOf(tile(1));   // se mide con el viento quieto, que no tiemble
  const [dx, dy] = nudge(grid, i, Math.round((hash(tx, ty, seed + 962) - 0.5) * 6), Math.round((hash(tx, ty, seed + 963) - 0.5) * 4), { x0: b.x0, x1: b.x1, y0: b.y0 - UP });
  return { img: tile(fr), dx, dy };
}
// Qué parte del mapa ocupa el dibujo de la mata, en casillas (para tocarla).
export function herbSeen(grid, i) {
  const a = herbArt(grid, i, 1); if (!a) return null;
  const b = rimOf(a.img), tx = i % grid.w, ty = (i / grid.w) | 0;
  return { x0: tx + (a.dx + b.x0) / 16, x1: tx + (a.dx + b.x1) / 16, y0: ty + (a.dy - UP + b.y0) / 16, y1: ty + (a.dy - UP + b.y1) / 16 };
}
// Una mata sola, para el retrato de su ficha.
export const herbFrame = (id, lv, v) => herbTile(id, lv, v, 1, false);       // para los íconos de Terreno (ui/icons-nature.js)
export const herbPic = (grid, i) => herbArt(grid, i, 1)?.img ?? null;
// De cerca los cactus van en el orden de quienes caminan (entity-render.js): el que pasa por detrás queda tapado y no parece subido.
const tallCactus = (grid, cam, i) => cam.z >= HD_Z && CACTUS.has(grid.herb[i]) && !grid.tree[i];
export function cactusItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z, W = grid.w;
  for (const i of grid.plantList ?? []) {
    if (!tallCactus(grid, cam, i)) continue;
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t; if (x < -t || y < -t || x > vw + t || y > vh + 2 * t) continue;
    const a = herbArt(grid, i, 1); if (a) list.push({ cactus: i, x: tx, y: ty + (a.dy + 14) / 16 - 0.15, top: ty + (a.dy - UP + rimOf(a.img).y0) / 16 + 0.15 });
  }
}
export function drawCactus(ctx, grid, cam, i, now, picked, fa) {
  const t = TILE * cam.z, S = t / 16, tx = i % grid.w, ty = (i / grid.w) | 0, a = herbArt(grid, i, windAt(tx, ty, now / 1000)); if (!a) return;
  ctx.globalAlpha = fa; putHerb(ctx, a, a.img, cam.x + tx * t + a.dx * S, cam.y + ty * t + (a.dy - UP) * S, t, S, picked); ctx.globalAlpha = 1;
}
function putHerb(ctx, a, img, X, Y, t, S, picked) {
  ctx.drawImage(img, X, Y, t, t + UP * S);
  if (picked) { const r = rimOf(a.img).c; ctx.drawImage(r, X - S, Y - S, r.width * S, r.height * S); }
}
export function drawHerbs(ctx, grid, cam, vw, vh, now = 0, picked = -1, lain = -1) {
  if (!grid.plantList || cam.z < 1.1) return;
  const t = TILE * cam.z, S = t / 16, hd = cam.z >= HD_Z * 0.8, W = grid.w; if (grid.torn?.length) drawLying(ctx, grid, cam, vw, vh, hd, lain);
  for (const i of grid.plantList) {
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t; if (x < -t || y < -t || x > vw + t || y > vh + 2 * t) continue;
    if (grid.tree[i] || (grid.fallen[i] >= 1 && FALL[plantOf(grid, i)?.item])) {
      const n = Math.floor(grid.fallen[i]), C = FALL[plantOf(grid, i)?.item]; if (!n || !C || !hd || frostTile(grid, i)) { if (grid.tree[i]) continue; } else {
      const big = plantOf(grid, i).item === 'coconut' || plantOf(grid, i).item === 'baobab' ? 3 : 2;
      for (let k = 0; k < n; k++) { const a = hash(tx + k, ty, 71) * 6.28, d = 5 + hash(tx, ty + k, 72) * 6, X = x + (8 + Math.round(Math.cos(a) * d)) * S, Y = y + (15 + Math.round(Math.sin(a) * d * 0.45)) * S; ctx.fillStyle = 'rgba(20,28,40,.3)'; ctx.fillRect(X, Y + (big - 1) * S, (big + 1) * S, S); ctx.fillStyle = C[1]; ctx.fillRect(X, Y, big * S, big * S); ctx.fillStyle = C[0]; ctx.fillRect(X, Y, (big - 1) * S, (big - 1) * S); }
      }
      if (grid.tree[i]) continue;
    }
    if (tallCactus(grid, cam, i)) continue;
    const a = herbArt(grid, i, hd ? windAt(tx, ty, now / 1000) : 1); if (!a) continue;
    const X = x + a.dx * S, Y = y + (a.dy - UP) * S;
    putHerb(ctx, a, hd || i === picked ? a.img : half(a.img), X, Y, t, S, i === picked);
  }
}
