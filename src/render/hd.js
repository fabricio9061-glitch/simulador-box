// Arte 32x32 para cuando la cámara está cerca: aldeanos en 4 direcciones con animaciones de trabajo,
// casas y fuego (los árboles, en plants.js). Todo se dibuja con rectángulos y se guarda en caché.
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

// ---- árboles, matas, tocones y brotes: están en plants.js ----
export const BARK = '#6e4826', BARK_L = '#8a5a2b';            // la madera de los edificios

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
