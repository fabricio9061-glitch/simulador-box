// Arte 32x32 para cuando la cámara está cerca: aldeanos en 4 direcciones con animaciones de trabajo,
// árboles grandes, tocones, brotes, casas y fuego. Todo se dibuja con rectángulos y se guarda en caché.
import { LEAVES } from './terrain-render.js';
import { HIVE_AT } from '../world/insects.js';
import { vnoise } from './noise.js';

export const HD_Z = 2.5;                                   // desde este zoom se usa este arte
export const BODY = 0.5, BODY_FAR = 0.7;                   // tamaño de los seres respecto del arte de los edificios (de cerca y de lejos)
const cache = new Map();
export function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const rgb = a => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
export function hexMix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
export function memo(key, make) {
  let c = cache.get(key);
  if (!c) { c = make(); if (INKED.test(key)) { deInk(c?.c ?? c); if (LIT.test(key)) relight(c?.c ?? c, key); } cache.set(key, c); }
  return c;
}
// Las construcciones (casas, talleres, ayuntamiento, campamento, fogón, cercas, murallas, muelles, botes, carro,
// espantapájaros) se dibujaron con líneas de tinta casi negra. Como los animales y el ambiente, ahora cada línea toma
// el tono oscuro de lo que tiene al lado (la madera, marrón oscuro; la piedra, gris oscuro; el techo, rojo oscuro).
const INKED = /^(H\||B\||HALL\||CART|CAMP\||PIT\||PIER\||BOAT\||WALL\||SCARECROW|WELL)/;
const INKS = ['#3a2616', '#2b1d13', '#3a3631', '#20161a', '#2a1a10', '#1e1008', '#241c1a', '#1a1210', '#2a2220'].map(h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
// Volumen para las construcciones (como la cueva y los árboles): luz que baja desde arriba a la izquierda, el pie de
// cada pared más oscuro donde toca el suelo (oclusión), manchas suaves de uso y humedad (no rayas), y un brillo en los
// cantos de arriba. Se aplica una vez, cuando se arma el dibujo.
const LIT = /^(H\||B\||HALL\||CAMP\||CART|WELL)/;
export function relight(c, key = '') {
  if (!c?.getContext) return;
  const w = c.width, h = c.height, x = c.getContext('2d'), img = x.getImageData(0, 0, w, h), d = img.data, seed = [...key].reduce((a, ch) => a * 31 + ch.charCodeAt(0) | 0, 7);
  const foot = new Int16Array(w).fill(-1);                                  // el pie de cada columna (la fila opaca más baja)
  for (let X = 0; X < w; X++) for (let y = h - 1; y >= 0; y--) if (d[(y * w + X) * 4 + 3] > 200) { foot[X] = y; break; }
  for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
    const o = (y * w + X) * 4; if (d[o + 3] < 200) continue;
    let k = 1 + 0.07 * (0.5 - X / w) + 0.05 * (0.5 - y / h);               // luz de arriba a la izquierda
    const up = foot[X] - y; if (up >= 0 && up < 6) k *= 0.8 + up * 0.033; // oclusión al pie
    k *= 1 + (vnoise(X / 5, y / 5, seed) - 0.5) * 0.14 + (vnoise(X / 2.2, y / 2.2, seed + 1) - 0.5) * 0.05;   // manchas de uso
    const above = y > 0 ? d[((y - 1) * w + X) * 4 + 3] : 0;
    if (above < 100) k *= 1.1;                                              // canto de arriba, con luz
    d[o] = Math.min(255, d[o] * k); d[o + 1] = Math.min(255, d[o + 1] * k); d[o + 2] = Math.min(255, d[o + 2] * k * 0.98);
  }
  x.putImageData(img, 0, 0);
}
export function deInk(c) {
  if (!c?.getContext) return;
  const w = c.width, h = c.height, x = c.getContext('2d'), img = x.getImageData(0, 0, w, h), d = img.data;
  const inky = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    if (d[i * 4 + 3] < 200) continue;
    const r = d[i * 4], g = d[i * 4 + 1], b = d[i * 4 + 2];
    if (INKS.some(([R, G, B]) => Math.abs(r - R) + Math.abs(g - G) + Math.abs(b - B) < 18)) inky[i] = 1;
  }
  for (let pass = 0; pass < 4; pass++) {
    let left = 0;
    const set = [];
    for (let y = 0; y < h; y++) for (let X = 0; X < w; X++) {
      const i = y * w + X; if (inky[i] !== 1) continue;
      let r = 0, g = 0, b = 0, n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const xx = X + dx, yy = y + dy; if ((!dx && !dy) || xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const j = yy * w + xx; if (inky[j] === 1 || d[j * 4 + 3] < 200) continue;
        const k = inky[j] === 2 ? 1 / 0.55 : 1;                       // vecino ya recoloreado: volver a su tono
        r += d[j * 4] * k; g += d[j * 4 + 1] * k; b += d[j * 4 + 2] * k; n++;
      }
      if (!n) { left++; continue; }
      r /= n; g /= n; b /= n; const m = (r + g + b) / 3;
      set.push([i, Math.max(0, m + (r - m) * 1.3) * 0.55, Math.max(0, m + (g - m) * 1.3) * 0.55, Math.max(0, m + (b - m) * 1.3) * 0.55]);
    }
    for (const [i, r, g, b] of set) { d[i * 4] = r; d[i * 4 + 1] = g; d[i * 4 + 2] = b; inky[i] = 2; }
    if (!left) break;
  }
  x.putImageData(img, 0, 0);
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

// ---- aldeanos ----
// look = genes (color de ropa, pelo, piel). dir: down | up | side. frame 0-3 del paso.
// act: null | chop | pick | hammer, phase 0-2. pose: stand | lie | dead.
export function villagerFrame(look, sex, dir, frame, act = null, phase = 0, pose = 'stand', blink = false) {
  const key = `V|${look.color}|${look.hair}|${look.skin}|${sex}|${dir}|${frame}|${act}|${phase}|${pose}|${blink}`;
  return memo(key, () => {
    if (pose === 'lie' || pose === 'dead') return lying(look, sex, pose);
    return drawVillager(look, sex, dir, frame, act, phase, blink);
  });
}
function pal(look) {
  const shirt = look.color ?? '#4f8a3c', skin = look.skin ?? '#e9b48a', hair = look.hair ?? '#5a3620';
  return { skin, skinD: hexMix(skin, '#000000', 0.18), hair, hairL: hexMix(hair, '#ffffff', 0.2), shirt, shirtD: hexMix(shirt, '#000000', 0.25),
    shirtL: hexMix(shirt, '#ffffff', 0.2), pants: '#3d4a78', pantsD: '#2c3658', shoe: '#3a2616', eye: '#1a1f2e', white: '#ffffff', mouth: '#a0523a', belt: '#7a5230', blush: '#f0a0a0' };
}
function drawVillager(look, sex, dir, frame, act, phase, blink) {
  const c = cv(32, 32), [x, R] = painter(c), P = pal(look);
  const step = act ? 0 : frame % 2 ? (frame === 1 ? 1 : -1) : 0, by = 4 + (step ? -1 : 0);
  if (dir === 'side') {                                                        // piernas
    const s = step * 2;
    R(13 - s, 23, 3, 6, P.pantsD); R(16 + s, 23, 3, 6, P.pants); R(12 - s, 29, 4, 2, P.shoe); R(16 + s, 29, 4, 2, P.shoe);
  } else {
    const l = step > 0 ? -1 : 0, r = step < 0 ? -1 : 0;
    R(12, 23 + l, 3, 6, P.pants); R(17, 23 + r, 3, 6, P.pants); R(15, 23, 2, 2, P.pantsD); R(12, 29 + l, 3, 2, P.shoe); R(17, 29 + r, 3, 2, P.shoe);
  }
  R(11, by + 11, 10, 9, P.shirt); R(11, by + 11, 2, 9, P.shirtD); R(19, by + 11, 2, 9, P.shirtD);   // cuerpo
  if (dir !== 'up') R(14, by + 11, 4, 2, P.shirtL);
  R(11, by + 18, 10, 1, P.belt);
  if (!act) {                                                                  // brazos que se balancean
    if (dir === 'side') { R(15 - step, by + 12, 3, 7, P.shirtD); R(15 - step, by + 18, 3, 2, P.skin); }
    else { R(9, by + 12 + step, 2, 6, P.shirtD); R(21, by + 12 - step, 2, 6, P.shirtD); R(9, by + 18 + step, 2, 2, P.skin); R(21, by + 18 - step, 2, 2, P.skin); }
  }
  R(10, by, 12, 11, P.skin); R(10, by + 9, 12, 2, P.skinD);                  // cabeza
  const long = sex === 'F';
  if (dir === 'down') {
    R(9, by - 1, 14, 4, P.hair); R(9, by + 3, 2, long ? 10 : 5, P.hair); R(21, by + 3, 2, long ? 10 : 5, P.hair); R(12, by, 5, 1, P.hairL);
    if (blink) { R(13, by + 7, 2, 1, P.eye); R(18, by + 7, 2, 1, P.eye); }
    else { R(13, by + 5, 2, 3, P.eye); R(18, by + 5, 2, 3, P.eye); R(13, by + 5, 1, 1, P.white); R(18, by + 5, 1, 1, P.white); }
    R(11, by + 8, 2, 1, P.blush); R(20, by + 8, 2, 1, P.blush); R(15, by + 8, 3, 1, P.mouth);
  } else if (dir === 'up') {
    R(9, by - 1, 14, long ? 14 : 11, P.hair); R(11, by, 6, 1, P.hairL);
    if (!long) R(10, by + 9, 12, 2, P.skinD);
  } else {
    R(9, by - 1, 13, 4, P.hair); R(9, by + 3, 5, long ? 10 : 6, P.hair); R(12, by, 5, 1, P.hairL);
    if (blink) R(18, by + 7, 2, 1, P.eye); else { R(18, by + 5, 2, 3, P.eye); R(18, by + 5, 1, 1, P.white); }
    R(22, by + 6, 1, 2, P.skin); R(17, by + 8, 1, 1, P.blush); R(19, by + 9, 2, 1, P.mouth);
  }
  if (act) {                                                                   // herramienta (vista de costado)
    const ang = [-2.3, -1.4, 0.35][phase], hand = [[13, by + 9], [16, by + 8], [19, by + 15]][phase];
    x.save(); x.translate(hand[0], hand[1]); x.rotate(ang);
    R(0, -1, 9, 2, '#8a5a2b');
    if (act === 'chop') { R(7, -4, 3, 5, '#c4c8cf'); R(9, -4, 1, 5, '#8f939c'); }
    else if (act === 'pick') { R(7, -5, 2, 9, '#9ea3ad'); R(7, -5, 1, 9, '#c4c8cf'); }
    else { R(7, -3, 3, 6, '#6e737c'); R(7, -3, 3, 1, '#9ea3ad'); }
    x.restore();
    R(hand[0] - 2, hand[1] - 1, 4, 3, P.skin); R(14, by + 12, 3, 4, P.shirtD);
  }
  return c;
}
function lying(look, sex, pose) {                                              // acostado: el cuadro de costado, girado
  const src = drawVillager(look, sex, 'side', 0, null, 0, true), c = cv(32, 32), x = c.getContext('2d');
  x.translate(0, 39); x.rotate(-Math.PI / 2); x.drawImage(src, 0, 0);
  if (pose === 'dead') { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(60,60,80,0.35)'; x.fillRect(0, 0, 32, 32); }
  return c;
}

// ---- árboles, tocones y brotes (32x48) ----
export const BARK = '#6e4826', BARK_L = '#8a5a2b';
// Árbol 32x48. La copa se arma con grupos de hojas: luz desde arriba a la izquierda, sombra donde un grupo tapa a otro,
// tramado pixel para la textura de las hojas y borde irregular. variant (0-2) cambia la forma para que el bosque no se repita.
const BAYER = [0, 2, 3, 1];
const mixA = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
function seeded(n) { let t = n >>> 0; return () => { t = (t + 0x6D2B79F5) >>> 0; let r = Math.imul(t ^ (t >>> 15), 1 | t); r ^= r + Math.imul(r ^ (r >>> 7), 61 | r); return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }; }
function tones(L) {                                         // 5 tonos: sombra honda, oscuro, medio, luz, brillo
  return [rgb(mixA(L.d, [8, 14, 20], 0.38)), rgb(L.d), rgb(L.c), rgb(L.L), rgb(mixA(L.L, [255, 250, 205], 0.42))];
}
const toneOf = (v, px, py) => { const t = v + (BAYER[(px & 1) + 2 * (py & 1)] - 1.5) * 0.07; return t < -0.42 ? 0 : t < -0.08 ? 1 : t < 0.27 ? 2 : t < 0.6 ? 3 : 4; };
const leafNoise = (blk, x, y) => blk[((y >> 1) * 17 + ((x + ((y >> 1) & 1)) >> 1)) % blk.length];
// clusters: [cx, cy, r, sy] de atrás hacia adelante (los de arriba al final: se superponen a los de abajo).
function canopy(R, clusters, T, rnd, top, bottom, W = 32, H = 48) {
  const own = new Int8Array(W * H).fill(-1), shape = clusters.map(() => [rnd() * 6, 0.1 + rnd() * 0.08, 5 + Math.floor(rnd() * 4)]);
  clusters.forEach(([cx, cy, r, sy = 1], k) => {
    const [ph, amp, lobes] = shape[k];
    for (let y = Math.max(0, Math.floor(cy - r * sy - 2)); y <= Math.min(H - 1, cy + r * sy + 2); y++)
      for (let x = Math.max(0, Math.floor(cx - r - 2)); x <= Math.min(W - 1, cx + r + 2); x++) {
        const dx = x - cx, dy = (y - cy) / sy, d = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
        const rr = r * (1 + amp * Math.sin(ang * lobes + ph)) + (rnd() - 0.5) * 0.9;   // borde con lóbulos de hojas
        if (d <= rr) own[y * W + x] = k;
      }
  });
  const blk = Array.from({ length: 26 * 17 }, () => rnd() - 0.5);              // ruido en bloques de 2x2: matas de hojas, no puntos sueltos
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = own[y * W + x]; if (k < 0) continue;
    const [cx, cy, r, sy = 1] = clusters[k], nx = (x - cx) / r, ny = (y - cy) / (r * sy);
    let v = -(nx * 0.55 + ny * 0.85) * 0.62 + 0.2 - ((y - top) / (bottom - top)) * 0.38 + leafNoise(blk, x, y) * 0.42 + (rnd() - 0.5) * 0.08;
    for (const [ax, ay] of [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1]]) {        // pegado al borde de un grupo que está adelante: sombra
      const q = own[(y + ay) * W + x + ax];
      if (y + ay >= 0 && y + ay < H && x + ax >= 0 && x + ax < W && q > k && ay >= 0) { v -= 0.5; break; }
    }
    let t = toneOf(v, x, y);
    if (t >= 2 && rnd() < 0.04) t = Math.min(4, t + 1);                       // destellos sueltos de hojas
    else if (t <= 2 && rnd() < 0.035) t = 0;                                   // huecos oscuros entre hojas
    R(x, y, 1, 1, T[t]);
  }
}
const BK = ['#3d2615', '#5a3a20', '#6e4826', '#8a5a2b', '#a7744a'];
function trunk(R, rnd, x0, y0, y1, wTop, wBot, birch) {     // tronco que se ensancha abajo, con vetas o manchas de abedul
  for (let y = y0; y <= y1; y++) {
    const f = (y - y0) / Math.max(1, y1 - y0), w = Math.round(wTop + (wBot - wTop) * f * f) + (y >= y1 - 1 ? 2 : 0), l = Math.round(x0 - w / 2);
    for (let i = 0; i < w; i++) {
      const u = i / Math.max(1, w - 1);
      let c = birch ? (u < 0.25 ? '#ffffff' : u < 0.7 ? '#e6e1d6' : '#b9b2a5') : (u < 0.2 ? BK[4] : u < 0.45 ? BK[3] : u < 0.8 ? BK[2] : BK[1]);
      if (y < y0 + 3) c = birch ? '#a39c90' : BK[1];                         // sombra de la copa sobre el tronco
      R(l + i, y, 1, 1, c);
    }
    if (!birch && rnd() < 0.5) R(l + 1 + Math.floor(rnd() * (w - 2)), y, 1, 1 + (rnd() < 0.5 ? 1 : 0), BK[0]);   // vetas de la corteza
    if (birch && y > y0 + 2 && rnd() < 0.3) R(l + Math.floor(rnd() * (w - 1)), y, 1 + Math.floor(rnd() * 2), 1, '#2e2a26');
  }
}
function limb(R, x0, y0, x1, y1, w, col) {                   // rama recta de (x0, y0) a (x1, y1)
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let k = 0; k <= n; k++) { const t = k / Math.max(1, n); R(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), w, w, col); }
}
// Panal silvestre colgado de una rama (ax, ay = de dónde cuelga): capas de cera, luz a la izquierda y la boca abajo.
function hiveOn(R, ax, ay) {
  // Gota de cera redondeada: luz arriba a la izquierda, las capas siguen la curva, borde con su propio marrón (sin negro).
  const HV = ['#7a4e1c', '#a06a24', '#c48a2c', '#e0a840', '#f4cc70', '#fbe4a0'];
  R(ax, ay, 1, 1, '#6a4a22'); R(ax, ay + 1, 1, 1, '#8a5e26');
  for (let k = 0; k < 10; k++) for (let i = -5; i <= 5; i++) {
    const ny = (k - 4.6) / 5, wid = 4.6 * Math.sqrt(Math.max(0, 1 - ny * ny * 0.85)) * (k < 2 ? 0.55 + k * 0.22 : 1), nx = i / Math.max(0.5, wid);
    if (Math.abs(i) > wid) continue;
    const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, nx * nx * 0.8 + ny * ny * 0.6)));
    const band = Math.round(k + nx * nx * 1.2) % 2;                     // las capas se curvan con la forma
    let v = 2.4 - nx * 1.3 - ny * 0.7 + nz * 0.9 - band * 0.8;
    if (Math.abs(i) >= Math.floor(wid) || k === 9) v -= 1.4;            // el borde, más oscuro del mismo color
    R(ax + i, ay + 1 + k, 1, 1, HV[Math.max(0, Math.min(5, Math.round(v)))]);
  }
  R(ax - 1, ay + 7, 3, 1, '#5a3412'); R(ax - 1, ay + 8, 3, 1, '#3a220e'); R(ax - 1, ay + 9, 3, 1, '#b07626');   // la boca, con su labio de cera
}
export function treeFrame(shape, leaves, variant = 0, hive = false) {
  return memo(`T|${shape}|${leaves}|${variant}|${hive ? 1 : 0}`, () => {
    const c = cv(32, 48), [, R] = painter(c), L = LEAVES[leaves] ?? LEAVES.green, T = tones(L);
    const rnd = seeded([...(shape + leaves)].reduce((h, ch) => h * 31 + ch.charCodeAt(0), 7) + variant * 977);
    const j = () => Math.round((rnd() - 0.5) * 3);
    const bare = leaves === 'bare';
    if (shape === 'pine') {
      trunk(R, rnd, 16, 36, 46, 4, 5, false);
      const tiers = 4 + (variant === 2 ? 1 : 0), snow = leaves === 'snowpine', blk = Array.from({ length: 26 * 17 }, () => rnd() - 0.5);
      for (let k = tiers - 1; k >= 0; k--) {                                    // de abajo hacia arriba: cada piso tapa la base del de abajo
        const top = 2 + k * (34 / tiers), h = 12 + (k > 1 ? 2 : 0), w = 5 + k * (variant === 1 ? 3.4 : 3);
        for (let y = Math.floor(top); y <= top + h && y < 44; y++) {
          const f = (y - top) / h, half = w * f + 1.2;
          for (let x = Math.floor(16 - half); x <= 16 + half; x++) {
            if (y > top + h - 2 && rnd() < 0.45) continue;                     // borde de abajo dentado
            if (Math.abs(x - 16) > half - 0.6 && rnd() < 0.35) continue;
            const edge = half - Math.abs(x - 16);
            if (snow && edge < 2 && f < 0.85) { R(x, y, 1, 1, x <= 16 ? (edge < 1 ? '#ffffff' : '#e6eef8') : '#c3d2e6'); continue; }   // nieve sobre las ramas
            const v = -((x - 16) / (w + 1)) * 0.7 + (1 - f) * 0.25 - f * 0.2 + leafNoise(blk, x, y) * 0.4 + (rnd() - 0.5) * 0.08 - (f > 0.9 ? 0.3 : 0);
            R(x, y, 1, 1, T[Math.min(3, toneOf(v, x, y))]);
          }
        }
      }
    } else if (shape === 'palm') {
      const lean = variant === 1 ? -1 : 1;
      for (let y = 16; y <= 46; y++) {                                          // tronco curvo con anillos
        const x = 15 + Math.round(Math.sin((46 - y) / 11) * 3 * lean), ring = (y % 3) === 0;
        R(x, y, 1, 1, ring ? BK[1] : '#b07c48'); R(x + 1, y, 1, 1, ring ? BK[2] : '#9a6a3a'); R(x + 2, y, 1, 1, ring ? BK[0] : BK[2]);
      }
      const cx = 16 + Math.round(Math.sin(30 / 11) * 3 * lean), cy = 15;
      for (const [ang, len] of [[-2.95, 15], [-0.2, 15], [-2.35, 13], [-0.8, 13], [-1.75, 9], [-1.3, 9], [2.65, 11], [0.5, 11]]) {   // hojas en forma de pluma
        const dx = Math.cos(ang), dy = Math.sin(ang);
        for (let t = 0; t <= len; t++) {
          const px = cx + dx * t, py = cy + dy * t + t * t * 0.075, lf = Math.max(1, Math.round(4.2 * Math.sin(Math.PI * (t + 1) / (len + 2))));
          for (let q = 1; q <= lf; q++) {                                       // folíolos que cuelgan a los dos lados
            R(Math.round(px - dy * q * 0.3), Math.round(py + q), 1, 1, T[q >= lf - 1 ? 1 : 2]);
            R(Math.round(px + dy * q * 0.3), Math.round(py - q * 0.5), 1, 1, T[q === 1 ? 4 : 3]);
          }
          R(Math.round(px), Math.round(py), 1, 1, T[t < 4 ? 4 : 3]);
        }
      }
      for (const [a, b] of [[-2, 1], [1, 2], [-1, 3]]) { R(cx + a, cy + b, 2, 2, '#6b4a24'); R(cx + a, cy + b, 1, 1, '#a07a3e'); }   // cocos
    } else if (shape === 'acacia') {
      trunk(R, rnd, 15, 22, 46, 3, 5, false);
      limb(R, 15, 26, 7 + j(), 16, 2, BK[2]); limb(R, 16, 25, 25 + j(), 14, 2, BK[1]); limb(R, 15, 24, 14, 13, 1, BK[3]);
      if (hive) { limb(R, 16, 23, 24, 19, 1, BK[1]); hiveOn(R, ...HIVE_AT.acacia); }   // las hojas de arriba le tapan la punta
      if (bare) { for (const [x0, y0] of [[7, 16], [25, 14], [14, 13]]) for (let k = 0; k < 3; k++) limb(R, x0, y0, x0 + (rnd() - 0.5) * 10, y0 - 3 - rnd() * 4, 1, k ? BK[1] : T[4]); }
      else canopy(R, [[16, 15, 14, 0.36], [7 + j(), 15, 7, 0.55], [25 + j(), 14, 7, 0.55], [12, 12, 7, 0.5], [21, 11, 6, 0.5], [16, 9, 5, 0.5]], T, rnd, 5, 20);
    } else if (shape === 'bush') {
      canopy(R, [[16, 40, 10, 0.65], [10, 39, 6, 0.8], [22, 39, 6, 0.8], [15, 35, 6, 0.85]], T, rnd, 30, 45);
    } else {                                                                     // roble o abedul
      const birch = shape === 'birch';
      trunk(R, rnd, 16, 28, 46, birch ? 3 : 4, birch ? 4 : 7, birch);
      const bc = birch ? '#d8d2c6' : BK[2];
      limb(R, 15, 32, 8 + j(), 22, birch ? 1 : 2, bc); limb(R, 17, 31, 24 + j(), 20, birch ? 1 : 2, bc); limb(R, 16, 30, 16 + j(), 14, 1, bc);
      if (hive) { limb(R, 18, 33, 27, 29, birch ? 1 : 2, bc); R(18, 34, 2, 1, BK[1]); hiveOn(R, ...HIVE_AT[shape]); }   // rama baja con el panal
      if (bare) {                                                                // invierno: ramas peladas con escarcha
        for (const [x0, y0] of [[8, 22], [24, 20], [16, 14]]) for (let k = 0; k < 3; k++) {
          const x1 = x0 + (rnd() - 0.5) * 12, y1 = y0 - 4 - rnd() * 6; limb(R, x0, y0, x1, y1, 1, bc); R(Math.round(x1), Math.round(y1), 1, 1, T[4]);
        }
      } else {
        const r = birch ? 0.8 : 1, v = variant;
        const cl = v === 0 ? [[16, 25, 10], [8, 24, 7], [24, 23, 7], [12, 16, 8], [21, 15, 8], [16, 8, 7]]
          : v === 1 ? [[16, 26, 9], [9, 22, 7], [23, 24, 7], [17, 17, 9], [10, 13, 6], [22, 11, 6], [15, 7, 5]]
          : [[15, 24, 11], [7, 21, 6], [25, 21, 6], [16, 14, 9], [11, 9, 5], [20, 8, 6]];
        canopy(R, cl.map(([x, y, rr]) => [x + j() * (birch ? 0.5 : 1), y + (birch ? 2 : 0), Math.max(4, Math.round(rr * r)), birch ? 1.15 : 1]), T, rnd, 2, 34);
      }
    }
    return c;
  });
}
// Arbusto de bayas 32x24 (n = racimos maduros, 0-5): hojas con el mismo sombreado que los árboles, ramitas abajo
// y los racimos de bayas rojas con su brillo.
const BERRY_AT = [[10, 9], [20, 7], [15, 13], [24, 13], [7, 15]];
const BUSH_LEAVES = { L: [104, 176, 76], c: [60, 132, 56], d: [36, 90, 44] };
export const berryBushFrame = n => memo(`BB|${n}`, () => {
  const c = cv(32, 24), [x, R] = painter(c), rnd = seeded(4242);
  x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(16, 21, 11, 2, 0, 0, Math.PI * 2); x.fill();
  limb(R, 15, 21, 13, 17, 1, BK[1]); limb(R, 17, 21, 19, 17, 1, BK[2]);
  canopy(R, [[16, 14, 11, 0.56], [8, 14, 6, 0.72], [24, 14, 6, 0.72], [11, 10, 6, 0.8], [21, 9, 6, 0.8], [16, 7, 5, 0.8]], tones(BUSH_LEAVES), rnd, 2, 21, 32, 24);
  for (let k = 0; k < n; k++) {
    const [a, b] = BERRY_AT[k];
    for (const [i, j] of [[0, 0], [2, 1], [0, 2]]) { R(a + i, b + j, 2, 2, '#9a1c2e'); R(a + i, b + j, 1, 1, '#e8485a'); }
    R(a, b, 1, 1, '#ffd0d6');
  }
  return c;
});
// Arbusto quemado 32x24: ramitas negras sobre ceniza; cuando rebrota, unas hojitas verdes en la base.
export const burntBushFrame = sprout => memo(`BBX|${sprout ? 1 : 0}`, () => {
  const c = cv(32, 24), [, R] = painter(c);
  const line = (x0, y0, x1, y1, col) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)); for (let k = 0; k <= n; k++) R(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), 1, 1, col); };
  R(6, 20, 20, 2, 'rgba(0,0,0,0.18)'); R(8, 19, 16, 2, '#5c5652'); R(10, 18, 11, 1, '#7c7570'); R(12, 20, 2, 1, '#8e8781');
  for (const [a, b, d, e] of [[16, 19, 15, 11], [15, 13, 10, 8], [15, 12, 20, 6], [16, 15, 23, 11], [15, 16, 8, 13], [20, 9, 22, 7], [11, 10, 9, 9]]) line(a, b, d, e, '#241c1a');
  for (const [a, b, d, e] of [[17, 19, 16, 13], [16, 14, 21, 8]]) line(a, b, d, e, '#3c302a');
  R(21, 6, 1, 1, '#4a3a32'); R(10, 8, 1, 1, '#4a3a32'); R(23, 11, 1, 1, '#4a3a32');
  if (sprout) { R(11, 17, 2, 2, '#4f9e40'); R(12, 16, 1, 1, '#7cc25a'); R(18, 16, 2, 3, '#3f8a38'); R(19, 15, 1, 1, '#7cc25a'); R(14, 17, 2, 2, '#5fae3e'); }
  return c;
});
// Pintura de un cilindro de madera píxel a píxel: luz desde la izquierda, vetas de corteza que bajan, el borde con el
// tono más oscuro de la misma madera (sin negro). pal: 5 tonos de oscuro a claro.
function barkPx(R, x, y, u, pal, k, crack = 0.5) {           // u: 0 borde izquierdo .. 1 borde derecho
  const n = nz(x, (y / 3) | 0, k), groove = nz(x, 0, k + 7) < crack && nz(x, (y / 4) | 0, k + 3) < 0.75;
  let v = 3.3 - u * 2.6 + (n - 0.5) * 0.7 - (u < 0.08 || u > 0.92 ? 0.8 : 0) - (groove ? 1.1 : 0);
  R(x, y, 1, 1, pal[Math.max(0, Math.min(4, Math.round(v)))]);
}
function column(R, cx, y0, y1, w0, w1, pal, k, crack, flare = 0) {   // tronco de y0 a y1, ancho w0 arriba y w1 abajo
  for (let y = y0; y <= y1; y++) {
    const f = (y - y0) / Math.max(1, y1 - y0), w = w0 + (w1 - w0) * f + (f > 0.85 ? (f - 0.85) / 0.15 * flare : 0), l = cx - w / 2;
    for (let x = Math.floor(l); x < Math.ceil(l + w); x++) barkPx(R, x, y, (x + 0.5 - l) / w, pal, k, crack);
  }
}
function rootFoot(R, x0, y0, x1, y1, pal) {                  // raíz que se mete en la tierra: tapa clara arriba, sombra abajo
  limb(R, x0, y0, x1, y1, 2, pal[1]); limb(R, x0, y0 - 1, x1, y1 - 1, 1, pal[3]);
}
const WOOD = ['#4a2e18', '#6a4424', '#86582e', '#a4723e', '#c08e56'];
const CUT = ['#b8864c', '#d4a468', '#e6c088', '#f0d4a0'];
// Tocón 32x16: cilindro de corteza con volumen, la tapa del corte con sus anillos y la rajadura, raíces que se
// hunden en la tierra, musgo del lado de la sombra, hongos y astillas del hachazo alrededor.
export const stumpFrame = () => memo('stump', () => {
  const c = cv(32, 16), [x, R] = painter(c);
  x.fillStyle = 'rgba(0,0,0,0.2)'; x.beginPath(); x.ellipse(17, 13.6, 9.5, 2, 0, 0, Math.PI * 2); x.fill();
  for (const [a, b, d, e] of [[11, 11, 6, 14], [21, 11, 26, 14], [13, 12, 11, 15], [19, 12, 21, 15]]) rootFoot(R, a, b, d, e, WOOD);
  column(R, 16.5, 6, 13, 11, 11.5, WOOD, 21, 0.45, 1);
  for (let y = 3; y <= 9; y++) for (let X = 10; X <= 23; X++) {                 // tapa: anillos que siguen el corte
    const d = Math.hypot((X + 0.5 - 16.5) / 5.7, (y + 0.5 - 6) / 2.4); if (d > 1) continue;
    let t = d > 0.82 ? -1 : Math.floor(d * 6 + nz(X, y, 4) * 0.6) % 2 ? 1 : 2;
    if (d < 0.82 && X < 15 && y < 6) t++;                                       // luz en el lado izquierdo de la tapa
    if (d < 0.15) t = 0;
    R(X, y, 1, 1, t < 0 ? (X < 16 ? WOOD[4] : WOOD[2]) : CUT[Math.min(3, t)]);
  }
  R(17, 5, 3, 1, '#8a5a2b'); R(19, 6, 2, 1, '#8a5a2b'); R(16, 5, 1, 1, '#a4723e');   // rajadura del secado
  R(21, 8, 1, 4, '#4e7a32'); R(20, 10, 1, 3, '#6a9a3e'); R(22, 10, 1, 2, '#3e6a2c'); R(21, 7, 1, 1, '#8ab858');   // musgo del lado sombra
  R(9, 12, 3, 1, '#b04a34'); R(9, 12, 1, 1, '#e07a5a'); R(10, 13, 1, 2, '#efe2c4');          // hongo
  R(12, 13, 2, 1, '#c8603e'); R(13, 14, 1, 1, '#efe2c4');                                     // hongo chico
  for (const [a, b, w] of [[4, 13, 2], [26, 12, 2], [25, 15, 1], [7, 15, 1], [28, 14, 1]]) { R(a, b, w, 1, '#d6aa6e'); R(a, b + 1, w, 1, '#a07a4a'); }   // astillas
  return c;
});
// Árbol quemado 32x48 (mismo lugar que un árbol): el tronco carbonizado sigue en pie, sin hojas. El carbón se parte
// en cuadritos (piel de cocodrilo) con brillos grises, las ramas se cortan en puntas, la punta astillada muestra
// la madera tostada de adentro y al pie queda un anillo de ceniza. Recién quemado, brasas que laten en las grietas.
const CHAR = ['#1e1614', '#2c221e', '#3c2f2a', '#524440', '#6e605a'];
function charPx(R, x, y, u, k) {
  const gx = (x + ((y >> 1) & 1)) % 3 === 0, gy = y % 3 === 0;              // grieta en damero de carbón
  let v = 3.2 - u * 2.6 + (nz(x, y, k) - 0.5) * 0.8 - (u < 0.1 || u > 0.9 ? 0.6 : 0);
  if ((gx || gy) && nz(x, y, k + 1) < 0.6) v -= 1.4;
  else if (u < 0.5 && nz(x, y, k + 2) < 0.12) v += 1;                       // brillo plateado del carbón
  R(x, y, 1, 1, CHAR[Math.max(0, Math.min(4, Math.round(v)))]);
}
function charColumn(R, cx, y0, y1, w0, w1, k, flare = 0) {
  for (let y = y0; y <= y1; y++) {
    const f = (y - y0) / Math.max(1, y1 - y0), w = w0 + (w1 - w0) * f + (f > 0.85 ? (f - 0.85) / 0.15 * flare : 0), l = cx - w / 2;
    for (let x = Math.floor(l); x < Math.ceil(l + w); x++) charPx(R, x, y, (x + 0.5 - l) / w, k);
  }
}
function charLimb(R, x0, y0, x1, y1, w0, k) {               // rama quemada que se afina hasta la punta rota
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
  for (let i = 0; i <= n; i++) {
    const t = i / Math.max(1, n), w = Math.max(1, Math.round(w0 * (1 - t * 0.6))), X = Math.round(x0 + (x1 - x0) * t), Y = Math.round(y0 + (y1 - y0) * t);
    for (let j = 0; j < w; j++) charPx(R, X + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? j : 0), Y + (Math.abs(y1 - y0) > Math.abs(x1 - x0) ? 0 : j), j / Math.max(1, w), k);
  }
  R(x1, y1, 1, 1, '#8a6a4a');                                                // la punta partida, madera tostada
}
export const snagFrame = (conifer, variant = 0, hot = false) => memo(`SNAG|${conifer ? 1 : 0}|${variant}|${hot ? 1 : 0}`, () => {
  const c = cv(32, 48), [x, R] = painter(c);
  for (let y = 42; y <= 47; y++) for (let X = 5; X <= 27; X++) {                // anillo de ceniza al pie, que se deshace en el pasto
    const d = Math.hypot((X + 0.5 - 16) / 10.5, (y + 0.5 - 44.6) / 2.4) + (nz(X, y, 9) - 0.5) * 0.35;
    if (d < 1) R(X, y, 1, 1, d < 0.45 ? 'rgba(60,54,52,0.46)' : nz(X, y, 8) < 0.5 ? 'rgba(110,102,98,0.42)' : 'rgba(142,134,130,0.38)');   // translúcida: sin borde, se funde
  }
  if (conifer) {
    const top = 6 + variant * 2;
    for (let k = 0, y = top + 5; y < 38; y += 5 + (k % 2), k++) {                // muñones de ramas, caídos hacia abajo
      const side = k % 2 ? 1 : -1, len = 3 + ((k + variant) % 3);
      charLimb(R, 16 + side, y, 16 + side * (len + 1), y + 2, 1, 40 + k);
    }
    charColumn(R, 16, top, 44, 2.2, 5, 31, 2);
    R(16, top - 2, 1, 2, CHAR[3]); R(15, top - 1, 1, 1, '#7a5a3e'); R(17, top - 1, 1, 1, '#9a7450');   // punta astillada, tostada adentro
  } else {
    charLimb(R, 14, 24, 8 - variant, 12, 3, 51); charLimb(R, 10 - variant, 14, 6 - variant, 9, 1, 52);   // brazo izquierdo, partido
    charLimb(R, 17, 23, 23, 10 + variant, 3, 53); charLimb(R, 22, 13 + variant, 26, 8 + variant, 1, 54);  // brazo derecho
    charLimb(R, 16, 22, 17, 14, 2, 55);                                                                     // el del medio, cortito
    charLimb(R, 11, 18, 8, 16, 1, 56); charLimb(R, 21, 16, 24, 15, 1, 57);                                  // ramitas
    charColumn(R, 15.5, 21, 44, 4.2, 6.5, 32, 2);
    R(13, 22, 2, 1, '#7a5a3e'); R(17, 21, 1, 1, '#9a7450');                                                 // astillas de madera tostada
  }
  if (hot) for (const [a, b, l] of [[16, 30, 2], [15, 37, 1], [17, 41, 1], [14, 33, 1]]) {                // brasas que laten en las grietas
    R(a, b, 1, l, '#f08a30'); R(a, b, 1, 1, '#ffd070'); if (a + 1 < 32) R(a + 1, b, 1, l, '#a8401a');
  }
  return c;
});
// Tronco quemado caído 32x16: el árbol quemado que se vino abajo (cilindro de carbón con el corte de la base y la
// punta partida), o solo la base astillada. Con ceniza alrededor, hasta que brota uno nuevo.
export const fallenSnagFrame = (variant = 0) => memo(`SNAGF|${variant}`, () => {
  const c = cv(32, 16), [x, R] = painter(c);
  const ash = (cx, w) => { for (let X = cx - w; X <= cx + w; X++) for (let y = 12; y <= 15; y++) { const d = Math.hypot((X + 0.5 - cx) / w, (y + 0.5 - 13.6) / 2) + (nz(X, y, 6) - 0.5) * 0.4; if (d < 1) R(X, y, 1, 1, d < 0.5 ? 'rgba(60,54,52,0.46)' : nz(X, y, 7) < 0.5 ? 'rgba(110,102,98,0.42)' : 'rgba(142,134,130,0.38)'); } };
  if (variant === 2) {                                                                               // quedó solo la base, negra y astillada
    ash(16, 7);
    for (let X = 12; X <= 20; X++) { const top = 6 + Math.round(nz(X, 1, 33) * 5); for (let y = top; y <= 13; y++) charPx(R, X, y, (X - 11.5) / 9, 61); R(X, top, 1, 1, nz(X, 2, 33) < 0.5 ? '#7a5a3e' : CHAR[3]); }
    for (const [a, b, d, e] of [[12, 12, 9, 14], [20, 12, 23, 14]]) charLimb(R, a, b, d, e, 1, 62);
    return c;
  }
  const x0 = variant ? 9 : 4, x1 = variant ? 23 : 26, tilt = variant ? 1 : 0;
  ash((x0 + x1) >> 1, ((x1 - x0) >> 1) + 3);
  if (!variant) charLimb(R, x0 + 15, 9, x0 + 17, 5, 1, 63);
  charLimb(R, x0 + 8, 9, x0 + 6, 6, 1, 64);                                                          // muñones de ramas
  for (let X = x0 + 1; X <= x1; X++) {
    const dy = Math.round((X - x0) / (x1 - x0) * tilt);
    for (let y = 8; y <= 12; y++) charPx(R, X, y - dy, (y - 7.5) / 5, 65);                              // cilindro acostado: luz arriba
  }
  R(x1 + 1, 8 - tilt, 1, 2, '#9a7450'); R(x1 + 1, 10 - tilt, 1, 2, CHAR[2]); R(x1 + 2, 9 - tilt, 1, 1, '#7a5a3e');   // la punta partida
  for (let y = 8; y <= 12; y++) R(x0, y, 1, 1, y === 10 ? '#3a2a20' : y === 8 || y === 12 ? CHAR[1] : '#6a4a30');   // el corte de la base: anillos tostados
  R(x0 + 1, 9, 1, 3, '#8a6a4a');
  return c;
});
// Brote 32x16: un arbolito nuevo de tallo fino que se abre en dos ramitas con hojas tiernas y sombreadas, la tierra
// removida a ras del suelo (se funde en el pasto, sin maceta) y unas matitas alrededor.
export const saplingFrame = () => memo('sapling', () => {
  const c = cv(32, 16), [x, R] = painter(c);
  for (let y = 12; y <= 15; y++) for (let X = 9; X <= 23; X++) {
    const d = Math.hypot((X + 0.5 - 16) / 6.5, (y + 0.5 - 13.8) / 1.9) + (nz(X, y, 12) - 0.5) * 0.45;
    if (d < 1) R(X, y, 1, 1, d < 0.45 ? 'rgba(84,58,34,0.46)' : nz(X, y, 13) < 0.5 ? 'rgba(122,90,58,0.4)' : 'rgba(106,76,48,0.4)');   // tierra removida, se funde
  }
  for (let y = 5; y <= 13; y++) { R(16, y, 1, 1, y < 9 ? '#6e9a3a' : '#6e5232'); if (y > 9) R(17, y, 1, 1, '#4e3a24'); }   // tallo con su sombra
  limb(R, 16, 9, 13, 7, 1, '#6e8a38'); limb(R, 17, 8, 20, 6, 1, '#5e7a30');
  canopy(R, [[12.5, 7, 3, 0.8], [20, 5.5, 3.2, 0.8], [16, 3.5, 2.6, 0.9]], tones(LEAVES.birch), seeded(77), 0, 11, 32, 16);
  return c;
});

// ---- casas (64x64): 1 choza, 2 casa de madera, 3 casa de piedra ----
// Casas en vista de tres cuartos: frente iluminado, costado y hastial en sombra, techo con volumen y alero.
// 1 choza: barro encalado con postes, techo de paja gruesa, ventanuco con postigo y leña apilada.
// 2 casa de madera: troncos con las puntas a la vista, techo de tejuelas, ventanas con postigos verdes, maceta y chimenea.
// 3 casa de piedra: piedra en la planta baja, entramado blanco arriba, tejas de barro, puerta en arco y chimenea de piedra.
export const nz = (x, y, k = 0) => { let n = Math.imul(x * 374761393 + y * 668265263 + k * 69069, 1274126177); n ^= n >>> 15; return ((n >>> 0) % 1000) / 1000; };
export function fillPoly(R, pts, col) {
  const ys = pts.map(p => p[1]), y0 = Math.floor(Math.min(...ys)), y1 = Math.ceil(Math.max(...ys));
  for (let y = y0; y < y1; y++) {
    const yc = y + 0.5, xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= yc && by > yc) || (by <= yc && ay > yc)) xs.push(ax + (yc - ay) / (by - ay) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) { const c = typeof col === 'function' ? col(x, y) : col; if (c) R(x, y, 1, 1, c); }
  }
}
export const CHIMNEY = { 2: [36, 9], 3: [35, 7] };                             // boca de la chimenea en el dibujo (para el humo)
export function houseFrame(level) {
  return memo(`H|${level}`, () => {
    const c = cv(64, 64), [, R] = painter(c), ink = '#3a2616';
    // Geometría: frente x 7..43, paredes de y 37 a 58; profundidad hacia la derecha y arriba (12, -5); cumbrera a media profundidad.
    const fx0 = 7, fx1 = 43, top = level === 3 ? 33 : 37, base = 58, dx = 12, dy = -5, H = level === 1 ? 21 : 18;
    const ridgeY = top + dy / 2 - H, ov = level === 1 ? 4 : 3;
    const eaveY = top + (level === 1 ? 3 : 1);
    const roofPts = [[fx0 - ov, eaveY], [fx1 + ov, eaveY], [fx1 + dx / 2 + ov, ridgeY], [fx0 + dx / 2 - ov, ridgeY]];
    const sideTop = [fx1 + dx, top + dy], sideBase = [fx1 + dx, base + dy];
    // --- paredes ---
    const M = {
      1: { front: '#dcc8a0', frontD: '#cbb488', side: '#b29c74', sideD: '#a08a64', post: '#6e4826', postD: '#5a3a20' },
      2: { front: '#b07a44', frontD: '#8a5a30', side: '#8a5a32', sideD: '#6e4422', post: '#6e4826', postD: '#5a3a20' },
      3: { front: '#b4b2aa', frontD: '#8e8c84', side: '#8e8c84', sideD: '#74726b', post: '#5a3a22', postD: '#46301c' },
    }[level];
    // Texturas con volumen: cada pieza (mata de paja, tejuela, teja, tronco, piedra) con su luz arriba a la izquierda y su
    // sombra abajo, un tono propio, la pared del costado más oscura y manchas suaves de humedad y uso (no rayas).
    const pick = (P, v) => P[Math.max(0, Math.min(P.length - 1, Math.round(v)))];
    const PL = ['#9a8a6c', '#b8a682', '#d0bc94', '#e2d0a8', '#efe2c0'], PLW = ['#a8a090', '#c8c0ae', '#e0d8c6', '#eee7d6', '#f8f2e6'];
    const LG = ['#4e321a', '#6e4826', '#8e6034', '#ae7a46', '#c8945a'], ST = ['#66645e', '#84827a', '#a09e96', '#b8b6ae', '#cecbc2'];
    const wallTex = (side) => (x, y) => {
      const sd = side ? -1 : 0, low = y > base - 4 ? -(y - base + 4) * 0.25 : 0, blot = (vnoise(x / 4, y / 4, level * 7) - 0.5) * 1.1;
      if (level === 1) {
        if (vnoise(x / 3, y / 2.5, 19) > 0.8) return pick(['#6e5030', '#8a6a44', '#a08058'], 1 + sd + (nz(x, y, 2) < 0.5 ? 0 : 1));   // el revoque caído deja ver el entramado
        return pick(PL, 2.6 + sd + blot + low + (0.5 - x / 64) * 0.6);
      }
      if (level === 2) {
        const r = y - top, ty = r % 4, log = Math.floor(r / 4), knot = nz(x >> 2, log, 6) < 0.05 && ty === 1;
        return pick(LG, 2.4 + [0.9, 0.3, -0.2, -1.3][ty] + (nz(log, side ? 1 : 0, 4) - 0.5) * 0.8 + sd + low * 0.6 + blot * 0.4 - (knot ? 1.4 : 0));
      }
      if (y < top + 11) return pick(PLW, 2.8 + sd + blot * 0.6);           // arriba, revoque blanco entre las vigas
      const r = y - top - 11, row = Math.floor(r / 4), ty = r % 4, off = row % 2 ? 3 : 0, tx = (x + off) % 6, sid = nz((x + off) / 6 | 0, row, 7);
      if (ty === 3 || tx === 0) return pick(ST, 0.4 + sd * 0.4);           // la junta
      return pick(ST, 2.3 - (tx - 3) * 0.18 - (ty - 1) * 0.45 + (sid - 0.5) * 1.1 + sd + low * 0.5);
    };
    fillPoly(R, [[fx1, top], sideTop, sideBase, [fx1, base]], wallTex(true));          // costado en sombra
    fillPoly(R, [[fx1, top], [fx1 + dx / 2, ridgeY + 1], sideTop], level === 2 ? '#7a4e2a' : level === 3 ? '#cfc6b0' : '#a8916a');   // hastial
    fillPoly(R, [[fx0, top], [fx1, top], [fx1, base], [fx0, base]], wallTex(false));   // frente
    if (level === 1) {                                                         // postes y vigas de la choza
      R(fx0, top, 2, base - top, M.post); R(fx1 - 2, top, 2, base - top, M.post); R(fx0, top, fx1 - fx0, 2, M.postD);
      R(fx0, base - 4, fx1 - fx0, 1, M.postD);
      for (let y = top; y < base; y++) { const x = fx1 + dx - 1, yy = Math.round(y + dy); R(x, yy, 1, 1, M.postD); }
    }
    if (level === 2) {                                                         // puntas de los troncos en las esquinas
      for (let y = top + 1; y < base - 1; y += 4) { R(fx0 - 2, y, 3, 3, '#c99a62'); R(fx0 - 1, y + 1, 1, 1, '#8a6038'); R(fx1 - 1, y, 3, 3, '#a87a48'); R(fx1, y + 1, 1, 1, '#7a5230'); }
    }
    if (level === 3) {                                                         // entramado de vigas arriba y cornisa
      const by = top + 10;
      R(fx0, top, fx1 - fx0, 2, M.post); R(fx0, by, fx1 - fx0, 2, M.post);
      for (const x of [fx0, 16, 25, 34, fx1 - 2]) R(x, top, 2, 11, M.post);
      for (const [a, b] of [[9, 16], [36, 41]]) for (let k = 0; k < 8; k++) R(a + Math.round(k * (b - a) / 8), top + 2 + k, 1, 1, M.postD);   // riostras
      for (let y = top; y < by + 2; y++) { const yy = Math.round(y + dy * 0); R(fx1 + 2, yy - 1, 1, 1, '#46301c'); }
      for (let k = 0; k <= dx; k++) R(fx1 + k, Math.round(by + 1 + dy * k / dx), 1, 1, M.postD);
    }
    // sombra del alero sobre el frente
    for (let x = fx0; x < fx1; x++) R(x, eaveY, 1, 2, 'rgba(40,24,12,0.35)');
    // --- techo ---
    const TH = ['#7a5a22', '#a07a34', '#c49a48', '#dcb862', '#eed488'], SG = ['#5a3020', '#7a4428', '#94583a', '#b0703e', '#c88a52'], TL = ['#7e2e1e', '#a8442e', '#c4583a', '#dc7452', '#ec9070'];
    const roofTex = (x, y) => {
      const r = y - Math.floor(ridgeY), eave = y > eaveY - 3 ? -(y - eaveY + 3) * 0.35 : 0, lightX = (0.5 - x / 64) * 0.7;
      if (level === 1) {                                                 // paja en matas redondeadas, con musgo viejo
        const row = Math.floor(r / 3), off = row % 2 ? 2 : 0, tx = (x + off) % 4, ty = r % 3, id = nz((x + off) >> 2, row, 1);
        if (vnoise(x / 3, y / 2, 31) > 0.86 && ty < 2) return pick(['#6a7a34', '#869442', '#a2aa52'], 1.4 - (ty - 1) * 0.6 + lightX);   // musgo, poquito
        return pick(TH, 2.5 - (tx - 1.5) * 0.35 - (ty - 1) * 0.6 + (id - 0.5) * 0.9 + eave + lightX);
      }
      if (level === 2) {                                                 // tejuelas de madera, cada una con su canto de luz
        const row = Math.floor(r / 3), off = row % 2 ? 2 : 0, tx = (x + off) % 5, ty = r % 3, id = nz((x + off) / 5 | 0, row, 2);
        if (vnoise(x / 3, y / 2, 41) > 0.9 && ty === 1) return '#6a7a3a';
        return pick(SG, 2.2 + (ty === 0 ? 1.1 : ty === 2 ? -1.5 : 0) + (tx === 0 ? -0.9 : 0) + (id - 0.5) * 0.7 + eave + lightX);
      }
      const ty = r % 3, tx = x % 3, id = nz(x / 3 | 0, Math.floor(r / 3), 3);   // tejas de barro: canales redondos en hileras
      if (ty === 2) return pick(TL, 0.6 + (tx === 0 ? 0.4 : 0));
      return pick(TL, 2.4 + (tx === 0 ? 1 : tx === 2 ? -1 : 0) + (ty === 0 ? 0.3 : 0) + (id - 0.5) * 0.5 + eave * 0.6 + lightX * 0.5);
    };
    fillPoly(R, roofPts, roofTex);
    // borde del techo sobre el hastial (grosor del techo) y cumbrera
    const [ex, ey] = [fx1 + ov, eaveY], [rx, ry] = [fx1 + dx / 2 + ov, ridgeY], [bx, by2] = [fx1 + dx + 1, top + dy - 1];
    const edge = level === 1 ? '#8a6a2c' : level === 2 ? '#5a3220' : '#7e2e1e', edgeL = level === 1 ? '#c8a24a' : level === 2 ? '#8a5030' : '#b04a32';
    const line = (a, b, col, t = 2) => { const n = Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); for (let k = 0; k <= n; k++) R(Math.round(a[0] + (b[0] - a[0]) * k / n), Math.round(a[1] + (b[1] - a[1]) * k / n), t, 1, col); };
    fillPoly(R, [[ex, ey], [rx, ry], [bx, by2], [bx - 2, by2 + 1], [rx - 1, ry + 3], [ex - 1, ey + 1]], edge);   // canto del techo
    line([ex - 1, ey], [rx - 1, ry], edgeL, 2);
    if (level === 1) { for (let x = fx0 - ov; x < fx1 + ov; x++) if (nz(x, 3, 9) < 0.6) R(x, eaveY, 1, 1 + (nz(x, 4, 9) < 0.4 ? 1 : 0), '#8a6a2c'); }   // flecos de paja
    R(roofPts[3][0], Math.floor(ridgeY) - 1, roofPts[2][0] - roofPts[3][0] + 1, 2, level === 1 ? '#a8823a' : level === 2 ? '#5a3220' : '#8e3626');   // cumbrera
    if (level === 1) for (let x = roofPts[3][0] + 2; x < roofPts[2][0]; x += 6) R(x, Math.floor(ridgeY) - 1, 1, 2, '#6e5020');   // ataduras
    else for (let x = fx0 - ov; x < fx1 + ov; x++) R(x, eaveY - 1, 1, 1, level === 2 ? '#5a3220' : '#8e3626');   // canto del alero
    // chimenea
    if (CHIMNEY[level]) {
      const [cx, cy] = CHIMNEY[level], stone = level === 3;
      R(cx - 2, cy, 5, 12, stone ? '#9a988f' : '#8a4a32'); R(cx - 2, cy, 1, 12, stone ? '#b4b2aa' : '#a85a3c'); R(cx + 2, cy, 1, 12, stone ? '#6e6c66' : '#5e2e1e');
      for (let y = cy + 2; y < cy + 12; y += 3) R(cx - 2, y, 5, 1, stone ? '#6e6c66' : '#6a3424');
      R(cx - 3, cy - 1, 7, 2, stone ? '#6e6c66' : '#5a2a1a'); R(cx - 1, cy - 1, 3, 1, '#2a1a12');
    }
    // --- puerta ---
    const dX = level === 3 ? 19 : 18, dW = level === 3 ? 9 : 8, dTop = level === 1 ? 45 : 44;
    R(dX - 1, dTop - 1, dW + 2, base - dTop + 1, ink);
    for (let x = dX; x < dX + dW; x++) R(x, dTop, 1, base - dTop, (x - dX) % 3 === 2 ? '#5a3a20' : level === 3 ? '#8a5a30' : '#7a5230');
    if (level === 3) { R(dX, dTop - 2, dW, 2, ink); R(dX + 1, dTop - 3, dW - 2, 1, ink); R(dX - 2, dTop - 3, 1, base - dTop + 3, '#9a988f'); R(dX + dW + 1, dTop - 3, 1, base - dTop + 3, '#9a988f'); }   // arco de piedra
    R(dX + dW - 2, dTop + 7, 1, 2, '#e0b860');                                   // manija
    R(dX - 1, base, dW + 2, 2, '#9a988f'); R(dX - 1, base, dW + 2, 1, '#b4b2aa');  // escalón
    // --- ventanas ---
    const win = (x, y, w, h, shutters) => {
      R(x - 1, y - 1, w + 2, h + 2, ink); R(x, y, w, h, '#f2d27a'); R(x, y, w, 1, '#f8e6a8');
      R(x + (w >> 1), y, 1, h, '#5a3a20'); R(x, y + (h >> 1), w, 1, '#5a3a20');
      if (shutters) { R(x - 3, y - 1, 2, h + 2, shutters); R(x + w + 1, y - 1, 2, h + 2, shutters); R(x - 3, y + (h >> 1), 2, 1, hexMix(shutters, '#000000', 0.3)); R(x + w + 1, y + (h >> 1), 2, 1, hexMix(shutters, '#000000', 0.3)); }
      R(x - 1, y + h + 1, w + 2, 1, '#8a6a4a');                                   // alféizar
    };
    if (level === 1) { win(31, 44, 6, 5, null); R(37, 43, 3, 7, '#7a5230'); R(38, 43, 1, 7, '#5a3a20'); }   // ventanuco con postigo abierto
    if (level === 2) {
      win(31, 43, 7, 6, '#4f7a4a');
      R(30, 51, 9, 2, '#6e4826'); for (const [x, col] of [[31, '#d23a4a'], [33, '#f2c94c'], [35, '#d23a4a'], [37, '#e080b0']]) { R(x, 50, 1, 1, col); R(x, 50 + 1, 1, 1, '#4f9a3c'); }   // maceta con flores
      R(10, 43, 5, 6, ink); R(11, 44, 3, 4, '#f2d27a');
    }
    if (level === 3) {
      win(10, 37, 5, 5, null); win(28, 37, 5, 5, null); win(37, 37, 3, 5, null);   // arriba
      win(31, 47, 7, 6, '#3f6a8a'); win(9, 48, 5, 5, null);                        // abajo
      R(30, 55, 9, 2, '#6e6c66'); for (const [x, col] of [[31, '#d23a4a'], [34, '#f2f1ea'], [37, '#d23a4a']]) R(x, 54, 1, 1, col);
    }
    // ventana del costado (sesgada como la pared)
    if (level >= 2) for (let k = 0; k < 5; k++) {
      const x = fx1 + 4 + k, y0 = Math.round((level === 3 ? 38 : 43) + dy * (4 + k) / dx);
      R(x, y0 - 1, 1, 7, ink); if (k > 0 && k < 4) R(x, y0, 1, 5, k === 2 ? '#5a3a20' : '#d8b860');
    }
    // cimiento de piedra (frente y costado)
    for (let x = fx0 - 1; x <= fx1; x++) { R(x, base, 1, 2, (x + (x % 7 === 0 ? 1 : 0)) % 6 === 0 ? '#6e6c66' : nz(x >> 2, 1, 4) < 0.5 ? '#a8a69e' : '#94928a'); }
    for (let k = 0; k <= dx; k++) R(fx1 + k, Math.round(base + dy * k / dx), 1, 2, '#7e7c75');
    // leña apilada al costado de la choza; barril junto a la casa de madera
    if (level === 1) for (let r = 0; r < 3; r++) for (let k = 0; k < 4 - r; k++) { const x = fx1 + 2 + k * 3 + r, y = 53 - r * 3 + Math.round(dy * (k * 3 + r) / dx); R(x, y, 3, 3, '#8a5a2b'); R(x + 1, y + 1, 1, 1, '#d6aa6e'); }
    if (level === 2) { R(47, 47, 6, 8, '#7a5230'); R(47, 49, 6, 1, '#4a4a4a'); R(47, 53, 6, 1, '#4a4a4a'); R(47, 47, 6, 1, '#9a6a3a'); R(47, 47, 1, 8, '#9a6a3a'); }
    return c;
  });
}

// ---- fuego (32x32, 4 cuadros) ----
export function fireFrame(f) {
  return memo(`F|${f}`, () => {
    const c = cv(32, 32), [, R] = painter(c);
    R(8, 25, 16, 3, BARK); R(10, 27, 12, 3, BARK_L); R(6, 27, 3, 2, '#9ea3ad'); R(23, 27, 3, 2, '#9ea3ad');
    const sway = [0, 1, 0, -1][f], hgt = [0, 2, 1, 3][f];
    const flame = (cx, w, h, col) => { for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * (1 - j / h))); R(cx - (ww >> 1) + Math.round(sway * j / h), 25 - j, ww, 1, col); } };
    flame(16, 12, 14 + hgt, '#d23a4a'); flame(16, 9, 11 + hgt, '#f2a65a'); flame(16, 5, 7 + hgt, '#f2d27a'); flame(16, 2, 3, '#ffffff');
    return c;
  });
}
