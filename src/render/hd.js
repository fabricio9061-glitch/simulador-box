// Arte 32x32 para cuando la cámara está cerca: aldeanos en 4 direcciones con animaciones de trabajo,
// árboles grandes, tocones, brotes, casas y fuego. Todo se dibuja con rectángulos y se guarda en caché.
import { LEAVES } from './terrain-render.js';
import { HIVE_AT } from '../world/insects.js';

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
function canopy(R, clusters, T, rnd, top, bottom) {
  const W = 32, H = 48, own = new Int8Array(W * H).fill(-1), shape = clusters.map(() => [rnd() * 6, 0.1 + rnd() * 0.08, 5 + Math.floor(rnd() * 4)]);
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
  R(ax, ay, 1, 1, '#5a3a14');
  const rows = [3, 5, 7, 9, 9, 9, 7, 5, 3];
  rows.forEach((w, k) => {
    const y = ay + 1 + k, l = ax - (w >> 1);
    for (let i = 0; i < w; i++) {
      const u = i / (w - 1), band = k % 2;
      let c = band ? '#c48a2c' : '#e4aa44';
      if (u < 0.3) c = band ? '#e4aa44' : '#f6d27a'; else if (u > 0.72) c = band ? '#94601e' : '#b07626';
      if (i === 0 || i === w - 1 || k === rows.length - 1) c = '#6a4218';
      R(l + i, y, 1, 1, c);
    }
  });
  R(ax - 1, ay + 7, 3, 1, '#3a2010'); R(ax, ay + 7, 1, 2, '#1e1008');          // la boca, abajo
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
// Arbusto de bayas 32x24 (n = bayas maduras, 0-5).
const BERRY_AT = [[9, 9], [20, 8], [14, 13], [24, 13], [7, 15]];
export const berryBushFrame = n => memo(`BB|${n}`, () => {
  const c = cv(32, 24), [x, R] = painter(c);
  const blob = (cx, cy, r, col, sy = 1) => { x.fillStyle = col; for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + (j / sy) * (j / sy) <= r * r + r * 0.6) x.fillRect(cx + i, cy + j, 1, 1); };
  R(6, 20, 20, 2, 'rgba(0,0,0,0.18)');
  blob(16, 14, 11, '#2b5f2a', 0.62); blob(11, 13, 6, '#3f8a38', 0.8); blob(20, 12, 7, '#3f8a38', 0.8); blob(15, 10, 6, '#4f9e40', 0.8);
  blob(12, 9, 2, '#7cc25a'); blob(19, 8, 2, '#7cc25a');
  for (let k = 0; k < n; k++) { const [a, b] = BERRY_AT[k]; R(a, b, 3, 3, '#c02a3c'); R(a, b, 2, 2, '#e8485a'); R(a, b, 1, 1, '#ffb0b8'); }
  return c;
});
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
      R(8, 30, 48, 28, stone ? '#efe2c4' : '#9a6a3a');
      if (stone) { R(8, 50, 48, 8, '#9ea3ad'); for (let i = 8; i < 56; i += 6) R(i, 50, 1, 8, '#6e737c'); R(8, 49, 48, 1, '#6e4826'); R(8, 30, 48, 2, '#6e4826'); }   // revoque crema con zócalo de piedra
      else for (let j = 32; j < 58; j += 5) R(8, j, 48, 1, '#7a5230');
      R(8, 30, 3, 28, stone ? '#d8c69e' : '#6e4826'); R(53, 30, 3, 28, stone ? '#d8c69e' : '#6e4826');
      R(28, 42, 9, 16, '#3a2616'); R(29, 43, 7, 15, '#5e3d22'); R(34, 50, 1, 2, '#f2c94c');
      R(14, 38, 9, 8, '#3a2616'); R(15, 39, 7, 6, '#f2d27a'); R(18, 39, 1, 6, '#3a2616'); R(15, 42, 7, 1, '#3a2616');
      R(43, 38, 8, 8, '#3a2616'); R(44, 39, 6, 6, '#f2d27a'); R(46, 39, 1, 6, '#3a2616');
      const roof = stone ? ['#ea8a3c', '#a4521f'] : ['#e0843a', '#a85a24'];             // techos naranjas
      for (let j = 0; j < 20; j++) { const w = 12 + j * 2.6; R(32 - w / 2, 10 + j, w, 1, j % 4 === 3 ? roof[1] : roof[0]); }
      R(4, 29, 56, 3, roof[1]);
      R(42, 8, 6, 12, stone ? '#d8c69e' : '#7e3426'); R(42, 8, 6, 2, '#3a3d44');
      R(4, 58, 56, 3, '#5f636b');
    }
    return c;
  });
}

// ---- ayuntamiento (96x96): castillo de piedra gris con dos torres de techo rojo, portón y estandarte ----
export function hallFrame(color = '#e0843a') {
  return memo(`HALL|${color}`, () => {
    const c = cv(96, 96), [, R] = painter(c);
    const wall = '#a9aeb6', wallD = '#8e939c', line = '#7c818a', roof = '#b8602a', roofD = '#7e3e18', ink = '#3a2616';   // piedra gris y tejas de barro
    R(14, 40, 68, 48, wall);                                                     // cuerpo central
    for (let j = 46; j < 88; j += 6) R(14, j, 68, 1, line);
    R(14, 80, 68, 8, '#9ea3ad'); for (let i = 14; i < 82; i += 7) R(i, 80, 1, 8, '#6e737c');
    for (let i = 14; i < 82; i += 8) R(i, 34, 5, 6, wall);                       // almenas
    R(14, 39, 68, 2, wallD);
    R(38, 56, 20, 32, ink); R(40, 58, 16, 30, '#6e4826'); R(40, 58, 16, 4, '#5e3d22');   // portón
    for (let i = 43; i < 56; i += 4) R(i, 62, 1, 26, '#4a3020');
    R(37, 54, 22, 2, wallD);
    for (const x of [22, 66]) { R(x, 50, 6, 9, ink); R(x + 1, 51, 4, 7, '#f2d27a'); }
    const tower = x => {                                                         // torre redonda con techo cónico
      R(x, 30, 18, 58, wall); R(x, 30, 3, 58, wallD); R(x + 15, 30, 3, 58, line);
      R(x, 80, 18, 8, '#9ea3ad');
      R(x + 6, 44, 6, 9, ink); R(x + 7, 45, 4, 7, '#f2d27a');
      for (let j = 0; j < 22; j++) { const w = 2 + j * 1.0; R(x + 9 - w / 2, 8 + j, w, 1, j % 4 === 3 ? roofD : roof); }
      R(x - 2, 30, 22, 3, roofD);
    };
    tower(2); tower(76);
    R(46, 6, 2, 30, '#5e3d22');                                                  // estandarte con el color de la aldea
    R(48, 6, 14, 9, color); R(48, 15, 14, 1, hexMix(color, '#000000', 0.35)); R(52, 9, 5, 3, '#f2c94c');
    R(30, 24, 36, 8, roof); R(26, 31, 44, 3, roofD);                             // techo del cuerpo detrás de las almenas
    for (let i = 30; i < 66; i += 4) R(i, 24, 1, 7, roofD);
    R(4, 88, 88, 4, '#5f636b');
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

// Carreta del mercader: caja de madera con toldo a rayas, dos ruedas y bolsas y cajones a la vista.
export function cartFrame() {
  return memo('CART', () => {
    const c = cv(40, 32), [, R] = painter(c), ink = '#3a2616';
    for (let j = 0; j < 9; j++) { const w = 26 - Math.abs(4 - j) * 0; R(7, 4 + j, w, 1, j % 2 ? '#f2e6c8' : '#d23a4a'); }   // toldo
    for (let x = 7; x < 33; x += 4) R(x, 4, 2, 9, '#b02a38');
    R(6, 3, 28, 1, ink); R(6, 13, 28, 1, '#8a2030');
    R(6, 14, 28, 8, '#9a6a3a'); R(6, 14, 28, 1, '#b07a44'); R(6, 18, 28, 1, '#6e4826'); R(6, 21, 28, 1, ink);
    R(9, 10, 5, 4, '#d6c08e'); R(25, 9, 6, 5, '#a8743e');             // carga asomando
    R(34, 18, 6, 1, '#6e4826'); R(38, 17, 2, 2, '#6e4826');              // vara
    for (const wx of [10, 26]) { R(wx - 4, 20, 8, 8, ink); R(wx - 3, 21, 6, 6, '#8a5a2b'); R(wx - 1, 23, 2, 2, '#d6aa6e'); }   // ruedas
    return c;
  });
}

// Campamento: una carpa de lona atrás, una fogata con anillo de piedras adelante a la izquierda (con sus llamas),
// un tronco para sentarse y a la derecha cajones y bolsas con las provisiones. Todo en un solo dibujo, sin encimar.
export function campFrame(f) {
  return memo(`CAMP|${f}`, () => {
    const c = cv(64, 48), [, R] = painter(c);
    const ink = '#3a2616', can = '#e8dcc0', canD = '#c9b994', canS = '#a8987a';
    // carpa (A) al fondo, centrada un poco a la derecha
    for (let j = 0; j < 20; j++) { const w = 4 + j * 1.6; R(38 - w / 2, 8 + j, w, 1, j % 5 === 4 ? canD : can); R(38, 8 + j, w / 2, 1, j % 5 === 4 ? canS : canD); }
    R(37, 6, 2, 3, BARK); R(37, 8, 2, 20, '#8a7a5e');                                 // palo central
    for (let j = 0; j < 12; j++) { const w = 2 + j * 0.8; R(38 - w / 2, 16 + j, w, 1, '#3b2c1e'); }   // entrada oscura
    R(22, 27, 34, 1, canS);
    R(20, 28, 2, 1, BARK); R(55, 28, 2, 1, BARK);                                        // estacas
    // cajones y bolsas a la derecha
    R(48, 30, 12, 10, '#9a6a3a'); R(48, 30, 12, 1, '#b07a44'); R(48, 34, 12, 1, '#6e4826'); R(53, 30, 1, 10, '#6e4826'); R(48, 39, 12, 1, ink);
    R(50, 25, 9, 6, '#a8743e'); R(50, 25, 9, 1, '#c08a4e'); R(54, 25, 1, 6, '#6e4826');
    R(42, 33, 6, 7, '#d6c08e'); R(43, 32, 4, 1, '#b8a070'); R(44, 31, 2, 1, '#8a7650'); R(42, 39, 6, 1, '#a89060');   // bolsa de grano
    // tronco para sentarse
    R(24, 38, 12, 4, BARK); R(24, 38, 12, 1, BARK_L); R(35, 38, 2, 4, '#c9a070'); R(35, 39, 1, 2, '#a07850');
    // fogata: anillo de piedras y leños
    const st = '#8e939c', stD = '#6a6f78';
    for (const [x, y] of [[3, 40], [7, 42], [12, 43], [17, 42], [20, 40], [6, 37], [18, 37]]) { R(x, y, 4, 3, st); R(x, y + 2, 4, 1, stD); }
    R(6, 39, 14, 3, '#3a1a10');                                                           // brasas
    R(5, 38, 8, 2, BARK); R(12, 38, 8, 2, BARK_L);                                       // leños cruzados
    const sway = [0, 1, 0, -1][f], hgt = [0, 2, 1, 3][f];
    const flame = (cx, w, h, col) => { for (let j = 0; j < h; j++) { const ww = Math.max(1, Math.round(w * (1 - j / h))); R(cx - (ww >> 1) + Math.round(sway * j / h), 38 - j, ww, 1, col); } };
    flame(12, 10, 13 + hgt, '#d23a4a'); flame(12, 7, 10 + hgt, '#f2a65a'); flame(12, 4, 6 + hgt, '#f2d27a'); flame(12, 2, 3, '#ffffff');
    return c;
  });
}

// ---- edificios de la aldea (64x64, misma escala que las casas): cuartel, herrería, molino, sanación, almacén ----
const roofRows = (R, x0, y0, rows, w0, grow, cols, cx = 32) => {
  for (let j = 0; j < rows; j++) { const w = w0 + j * grow; R(cx - w / 2, y0 + j, w, 1, j % 4 === 3 ? cols[1] : cols[0]); }
};
const stoneBase = (R, x, y, w, h) => {
  R(x, y, w, h, '#8e939c');
  for (let j = y; j < y + h; j += 3) for (let i = x + ((j - y) / 3 % 2 ? 2 : 0); i < x + w; i += 5) R(i, j, 1, 3, '#6e737c');
  for (let j = y + 2; j < y + h; j += 3) R(x, j, w, 1, '#767b84');
};
export function buildingFrame(kind, color = '#d23a4a') {
  return memo(`B|${kind}|${color}`, () => {
    const c = cv(64, 64), [, R] = painter(c);
    const ink = '#3a2616', wood = '#9a6a3a', woodD = '#6e4826', woodL = '#b07a44', glow = '#f2d27a';
    if (kind === 'barracks') {                                                // cuartel: galpón largo de troncos, techo de pizarra, escudos y estandarte
      stoneBase(R, 4, 48, 56, 10);
      R(4, 30, 56, 18, wood); for (let j = 32; j < 48; j += 4) R(4, j, 56, 1, woodD);
      R(4, 30, 3, 18, woodD); R(57, 30, 3, 18, woodD);
      R(26, 38, 12, 20, ink); R(27, 39, 10, 19, '#5e3d22'); R(32, 39, 1, 19, ink);
      for (const sx of [10, 44]) { R(sx, 35, 9, 9, ink); R(sx + 1, 36, 7, 7, color); R(sx + 3, 37, 3, 5, '#f2c94c'); R(sx + 1, 43, 7, 1, hexMix(color, '#000000', 0.4)); }
      roofRows(R, 0, 14, 16, 30, 2, ['#5a6478', '#3e4556']); R(1, 29, 62, 3, '#3e4556');
      R(14, 14, 36, 1, '#7a849a');
      R(56, 4, 2, 26, '#5e3d22'); R(46, 4, 10, 7, color); R(46, 11, 10, 1, hexMix(color, '#000000', 0.35));   // banderín
      R(62 - 2, 44, 2, 14, woodD); for (const k of [0, 1, 2]) R(58 - k * 3, 40 - k, 1, 18, '#c0c6d0');          // lanzas apoyadas
      R(2, 58, 60, 3, '#5f636b');
    } else if (kind === 'smithy') {                                           // herrería: piedra, frente abierto con yunque y fragua encendida
      stoneBase(R, 6, 28, 52, 30);
      R(6, 28, 52, 2, '#6e737c');
      R(14, 38, 26, 20, '#2a2220');                                            // hueco del taller
      R(15, 47, 10, 11, '#6e3a26'); R(17, 49, 6, 4, '#f2a65a'); R(18, 50, 4, 2, '#fff0a0');   // fragua con brasas
      R(29, 50, 9, 3, '#4a4f58'); R(31, 53, 5, 5, '#3a3d44'); R(28, 50, 2, 2, '#4a4f58');  // yunque
      R(12, 36, 30, 3, woodD);                                                 // dintel
      R(44, 40, 9, 8, ink); R(45, 41, 7, 6, glow); R(48, 41, 1, 6, ink);
      roofRows(R, 0, 12, 16, 28, 2.4, ['#4e5560', '#363b44']); R(2, 27, 60, 3, '#363b44');
      R(44, 2, 8, 18, '#7a7f88'); R(44, 2, 8, 2, '#3a3d44'); R(45, 0, 2, 2, 'rgba(120,120,130,0.6)'); R(48, 0, 3, 1, 'rgba(120,120,130,0.5)');
      R(4, 58, 56, 3, '#5f636b');
    } else if (kind === 'mill') {                                             // molino: torre de piedra, techo cónico y cuatro aspas de lona
      stoneBase(R, 20, 26, 24, 32); R(20, 26, 3, 32, '#a4a9b2'); R(41, 26, 3, 32, '#6e737c');
      R(28, 44, 8, 14, ink); R(29, 45, 6, 13, '#5e3d22'); R(29, 34, 6, 6, ink); R(30, 35, 4, 4, glow);
      roofRows(R, 0, 10, 16, 4, 1.8, ['#a85a24', '#7e3e18']); R(18, 25, 28, 2, '#7e3e18');
      R(31, 15, 2, 2, ink);
      const blade = (dx, dy) => { for (let k = 2; k < 20; k++) { const x = 32 + dx * k, y = 16 + dy * k; R(x, y, 1, 1, woodD); if (k > 5) R(x + (dy ? 1 : 0) * (dx === dy ? 1 : -1), y + (dx ? 1 : 0), 2, 2, '#efe2c4'); } };
      blade(1, 1); blade(-1, -1); blade(1, -1); blade(-1, 1);
      R(6, 52, 8, 6, '#c9a55a'); R(7, 50, 6, 2, '#b8923a'); R(50, 52, 8, 6, '#c9a55a'); R(51, 50, 6, 2, '#b8923a');   // bolsas de harina
      R(4, 58, 56, 3, '#5f636b');
    } else if (kind === 'healer') {                                           // casa de sanación: madera clara, techo verde musgo, huerto de hierbas y cartel
      R(10, 32, 44, 26, '#c8a06a'); for (let j = 34; j < 58; j += 5) R(10, j, 44, 1, '#a8804e');
      R(10, 32, 3, 26, '#a8804e'); R(51, 32, 3, 26, '#a8804e');
      R(28, 42, 9, 16, ink); R(29, 43, 7, 15, '#5e3d22');
      R(15, 39, 9, 8, ink); R(16, 40, 7, 6, glow); R(42, 39, 8, 8, ink); R(43, 40, 6, 6, glow);
      roofRows(R, 0, 12, 20, 12, 2.6, ['#5e8a46', '#3e6a2e']); R(6, 31, 52, 3, '#3e6a2e');
      R(26, 20, 12, 8, '#efe2c4'); R(31, 21, 2, 6, '#d23a4a'); R(29, 23, 6, 2, '#d23a4a');      // cartel con cruz
      for (const hx of [2, 6, 54, 58]) { R(hx, 54, 3, 4, '#3e7a2e'); R(hx, 53, 1, 1, hx % 4 ? '#c890e0' : '#f2d27a'); R(hx + 2, 52, 1, 1, '#8fd45f'); }   // hierbas
      R(4, 58, 56, 3, '#6e5a3a');
    } else if (kind === 'granary') {                                          // granero: casa de troncos sobre pilotes de piedra (contra la humedad y los ratones), bolsas y canastas
      for (const px of [10, 22, 40, 52]) { R(px, 50, 4, 8, '#8e939c'); R(px - 1, 49, 6, 2, '#6e737c'); }    // pilotes con tapa
      R(8, 28, 48, 21, '#b07a44'); for (let j = 30; j < 49; j += 3) R(8, j, 48, 1, '#8a5a2b');
      R(8, 28, 3, 21, woodD); R(53, 28, 3, 21, woodD);
      R(27, 34, 10, 15, ink); R(28, 35, 8, 14, '#6e4826'); R(31, 35, 2, 14, ink);
      R(26, 49, 12, 2, woodD); R(28, 51, 8, 2, woodD); R(30, 53, 4, 2, woodD);      // escalerita
      roofRows(R, 0, 8, 20, 10, 2.6, ['#e2c060', '#b8923a']); R(4, 27, 56, 3, '#b8923a');   // techo de paja
      R(30, 16, 4, 4, ink);
      R(2, 52, 7, 6, '#c9a55a'); R(3, 50, 5, 2, '#b8923a'); R(55, 52, 7, 6, '#c9a55a'); R(56, 50, 5, 2, '#b8923a');
      R(14, 54, 6, 4, '#8a5a2b'); R(14, 53, 6, 1, '#d23a4a'); R(44, 54, 6, 4, '#8a5a2b'); R(44, 53, 6, 1, '#5a8a3c');   // canastas con bayas y verdura
      R(4, 58, 56, 3, '#6e5a3a');
    } else if (kind === 'storage') {                                          // almacén: granero de tablas rojizas, portón en cruz, cajones y bolsas
      R(8, 30, 48, 28, '#9c4a32'); for (let i = 10; i < 56; i += 4) R(i, 30, 1, 28, '#7a3624');
      R(22, 38, 20, 20, '#efe2c4'); R(24, 40, 16, 18, '#7a3624');
      for (let k = 0; k < 16; k++) { R(24 + k, 40 + k, 1, 1, '#efe2c4'); R(39 - k, 40 + k, 1, 1, '#efe2c4'); }
      roofRows(R, 0, 10, 20, 10, 2.6, ['#6b4221', '#4a3020']); R(4, 29, 56, 3, '#4a3020');
      R(29, 18, 6, 6, '#efe2c4'); R(30, 19, 4, 4, ink);
      R(2, 48, 9, 10, woodL); R(2, 48, 9, 1, woodD); R(2, 52, 9, 1, woodD); R(53, 50, 8, 8, '#c9a55a'); R(54, 48, 6, 2, '#b8923a');
      R(4, 58, 56, 3, '#6e5a3a');
    }
    return c;
  });
}
// Muelle visto desde arriba (32x32 = 2 casillas): tablones sobre pilotes.
export const dockFrame = () => memo('DOCK', () => {
  const c = cv(32, 32), [, R] = painter(c);
  R(3, 2, 26, 30, 'rgba(20,40,60,0.35)');
  for (let j = 2; j < 30; j += 4) { R(4, j, 24, 3, '#a8743f'); R(4, j + 3, 24, 1, '#6b4221'); R(4, j, 24, 1, '#c58b4a'); }
  for (const [x, y] of [[2, 3], [27, 3], [2, 15], [27, 15], [2, 27], [27, 27]]) { R(x, y, 3, 4, '#4a3020'); R(x, y, 3, 1, '#7a5230'); }
  R(12, 10, 2, 1, '#3a2616'); R(19, 22, 2, 1, '#3a2616');
  R(6, 26, 4, 3, '#8a5a2b'); R(6, 25, 4, 1, '#b07a44');                     // barril
  return c;
});
