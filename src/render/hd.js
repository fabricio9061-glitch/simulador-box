// Arte 32x32 para cuando la cámara está cerca: aldeanos en 4 direcciones con animaciones de trabajo,
// árboles grandes, tocones, brotes, casas y fuego. Todo se dibuja con rectángulos y se guarda en caché.
import { LEAVES } from './terrain-render.js';

export const HD_Z = 2.5;                                   // desde este zoom se usa este arte
const cache = new Map();
function cv(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const rgb = a => `rgb(${a[0] | 0},${a[1] | 0},${a[2] | 0})`;
function hexMix(a, b, t) {
  const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function memo(key, make) { let c = cache.get(key); if (!c) { c = make(); cache.set(key, c); } return c; }
function painter(c) { const x = c.getContext('2d'); return [x, (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); }]; }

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
const BARK = '#6e4826', BARK_L = '#8a5a2b';
export function treeFrame(shape, leaves) {
  return memo(`T|${shape}|${leaves}`, () => {
    const c = cv(32, 48), [x, R] = painter(c), L = LEAVES[leaves] ?? LEAVES.green, lit = rgb(L.L), mid = rgb(L.c), dark = rgb(L.d);
    const blob = (cx, cy, r, col, sy = 1) => { x.fillStyle = col; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + (j / sy) * (j / sy) <= r * r + r * 0.6) x.fillRect(cx + i, cy + j, 1, 1); };
    if (shape === 'pine') {
      R(14, 38, 4, 8, BARK); R(14, 38, 1, 8, BARK_L);
      for (let k = 0; k < 4; k++) { const top = 4 + k * 8, w = 6 + k * 5; for (let j = 0; j < 12; j++) { const ww = Math.round(w * j / 11) + 2; R(16 - ww / 2, top + j, ww, 1, j > 8 ? dark : mid); } R(15, top + 1, 2, 4, lit); }
    } else if (shape === 'palm') {
      for (let j = 0; j < 30; j++) R(15 + Math.round(Math.sin(j / 9) * 3), 16 + j, 3, 1, j % 4 ? '#9a6a3a' : '#6e4826');
      for (const [dx, dy] of [[-1, 0], [1, 0], [-0.7, 0.6], [0.7, 0.6], [0, -0.8]]) for (let k = 0; k < 11; k++) R(16 + dx * k, 15 + dy * k + (k * k) / 30, 3, 2, k > 7 ? dark : k > 3 ? mid : lit);
      R(14, 15, 5, 3, '#7a5230');
    } else if (shape === 'acacia') {
      R(14, 26, 4, 20, BARK); R(14, 26, 1, 20, BARK_L); R(9, 24, 6, 2, BARK); R(18, 22, 7, 2, BARK);
      blob(16, 18, 14, dark, 0.35); blob(15, 16, 12, mid, 0.35); blob(12, 14, 6, lit, 0.4);
    } else if (shape === 'bush') {
      blob(16, 38, 9, dark, 0.7); blob(15, 36, 7, mid, 0.7); blob(12, 34, 3, lit);
    } else {                                                                   // roble o abedul
      const birch = shape === 'birch', tw = birch ? 4 : 6;
      R(16 - tw / 2, 30, tw, 16, birch ? '#e8e4da' : BARK); R(16 - tw / 2, 30, 1, 16, birch ? '#ffffff' : BARK_L);
      if (birch) for (const j of [33, 37, 41]) R(15, j, 2, 1, '#3a3530');
      R(16 - tw / 2 - 2, 44, tw + 4, 3, birch ? '#b8b2a6' : '#5e3d22');
      const r = birch ? 10 : 13;
      blob(16, 20, r, dark); blob(birch ? 11 : 9, 23, r - 5, mid); blob(birch ? 21 : 23, 21, r - 5, mid); blob(15, 14, r - 3, mid); blob(12, 10, r - 8, lit); blob(21, 17, 3, lit);
    }
    return c;
  });
}
export const stumpFrame = () => memo('stump', () => {
  const c = cv(32, 16), [, R] = painter(c);
  R(11, 6, 10, 7, BARK); R(11, 6, 2, 7, BARK_L); R(9, 12, 3, 2, '#5e3d22'); R(20, 12, 3, 2, '#5e3d22');
  R(11, 4, 10, 3, '#d6aa6e'); R(13, 5, 6, 1, '#b8864e'); R(15, 5, 2, 1, BARK_L);
  R(22, 10, 4, 2, '#c79a5e'); R(5, 11, 3, 1, '#c79a5e');
  return c;
});
export const saplingFrame = () => memo('sapling', () => {
  const c = cv(32, 16), [, R] = painter(c);
  R(15, 4, 2, 10, '#6e8a3a'); R(11, 3, 4, 3, '#63b34a'); R(17, 1, 4, 3, '#63b34a'); R(12, 4, 2, 1, '#8fd45f'); R(18, 2, 2, 1, '#8fd45f');
  R(12, 13, 8, 2, '#5e3d22');
  return c;
});

// ---- casas (64x64): 1 choza, 2 casa de madera, 3 casa de piedra ----
export function houseFrame(level) {
  return memo(`H|${level}`, () => {
    const c = cv(64, 64), [, R] = painter(c);
    if (level === 1) {                                                         // choza: paredes de barro y techo de paja hasta el suelo
      R(14, 36, 36, 22, '#b08a5a'); for (let j = 38; j < 58; j += 4) R(14, j, 36, 1, '#94703f');
      R(28, 44, 8, 14, '#3a2616'); R(29, 45, 6, 13, '#5e3d22');
      for (let j = 0; j < 26; j++) { const w = 8 + j * 1.9; R(32 - w / 2, 12 + j, w, 1, j % 4 === 3 ? '#b8923a' : '#e2c060'); }
      R(10, 37, 44, 2, '#b8923a'); R(30, 9, 4, 4, '#8a6a2a');
      R(12, 58, 40, 2, '#6e5a3a');
    } else {
      const stone = level === 3;
      R(8, 30, 48, 28, stone ? '#9ea3ad' : '#9a6a3a');
      if (stone) for (let j = 31; j < 58; j += 4) for (let i = 8 + ((j >> 2) % 2) * 4; i < 56; i += 8) { R(i, j, 7, 3, '#b4b8c0'); R(i, j + 3, 8, 1, '#6e737c'); }
      else for (let j = 32; j < 58; j += 5) R(8, j, 48, 1, '#7a5230');
      R(8, 30, 3, 28, stone ? '#6e737c' : '#6e4826'); R(53, 30, 3, 28, stone ? '#6e737c' : '#6e4826');
      R(28, 42, 9, 16, '#3a2616'); R(29, 43, 7, 15, '#5e3d22'); R(34, 50, 1, 2, '#f2c94c');
      R(14, 38, 9, 8, '#3a2616'); R(15, 39, 7, 6, '#f2d27a'); R(18, 39, 1, 6, '#3a2616'); R(15, 42, 7, 1, '#3a2616');
      R(43, 38, 8, 8, '#3a2616'); R(44, 39, 6, 6, '#f2d27a'); R(46, 39, 1, 6, '#3a2616');
      const roof = stone ? ['#b5523b', '#7e3426'] : ['#e2c060', '#b8923a'];
      for (let j = 0; j < 20; j++) { const w = 12 + j * 2.6; R(32 - w / 2, 10 + j, w, 1, j % 4 === 3 ? roof[1] : roof[0]); }
      R(4, 29, 56, 3, roof[1]);
      R(42, 8, 6, 12, stone ? '#5f636b' : '#7e3426'); R(42, 8, 6, 2, '#3a3d44');
      R(4, 58, 56, 3, '#5f636b');
    }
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
