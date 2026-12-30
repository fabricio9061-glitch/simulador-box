// Íconos de Divinidad, 40x40: la mano que baja del cielo (abierta y agarrando: también son el puntero del ratón), el rayo, el
// tornado y la nube de lluvia. Usa los terrones y las nubes de icons-land.js. Sin contorno negro.
import { vnoise } from '../render/noise.js';

const hx = s => s.split(' ').map(c => '#' + c);
const SKIN = hx('8a5a50 b0785f d09a76 e6be94 f5dcb6 fff3da'), LIGHT = hx('d49a30 ecbb42 f8d766 fff0a8 fffbe6'), CUFF = hx('8a5626 b27a28 d49a30 ecbb42 f8d766'), WOOL = hx('8f8aa0 b9b4bf dcd6d2 f2eee6 ffffff'), FACE = hx('3c3038 5a4a4c 78645e');
const STORM = hx('3a4258 4c5670 66728a 8792a4 aeb6c0 d2d6d6'), DUST = hx('5e4c48 7a6458 98806a b69c80 cfba9a e4d6bc'), BOLT = hx('ecbb42 f8d766 fff0a8 ffffff'), RAIN = hx('3f7fb0 6cabd0 a8d4e4'), GRASS = hx('3c7a3a 4f963f 62a845 6fb04a 86c258');

const RED = hx('6a2434 93303a b8443c d6644a ec9268 f8bf94'), PAPER = hx('8a6446 b58e60 dcbd88 f4e2b4'), STEEL = hx('272c40 384056 4e5870 6c778e 929db0 c2cad4'), BAND = hx('8a4a26 b8702c dc9a38 f2c456 fbe28c fff3c0');
const MAGMA = hx('6e1c18 a42a16 d84a18 f47c24 ffb444 ffe48a fff8dc'), AQUA = hx('1f4a7a 2f6ea4 4a96c8 78bfe0 b4e0f0 f0fbff'), DIRT = hx('241a20 3e2a28 6e4e38 a68258 d0b080');
const TEAL = hx('1f4a5c 2f7480 4aa3a6 7accc4 b4ece0 f2fffa'), BEAM = hx('6fb4b0 92d0c6 b4e6d8 d4f6e8 f2fff6');
const PARCHED = hx('8a6a42 a88450 c4a262 d8ba78 e8d092 f4e4b0');
const FIRE = hx('5e2a3a 963c36 cc5c32 ee8e3a fac65a fff0b0'), ROCK = hx('2e2630 4a3a3e 6a5450 8e7466 b49a84'), SICK = hx('5c5a4c 78745e 8d8672 a8a45a c0c45c');

// Un dedo (o la palma): cápsula de (x0, y0) a (x1, y1) con radio r0 a r1, con la luz arriba a la izquierda.
function limb(p, pal, x0, y0, x1, y1, r0, r1 = r0, t = 3) {
  const dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
  p.each((x, y) => {
    const k = Math.max(0, Math.min(1, ((x + 0.5 - x0) * dx + (y + 0.5 - y0) * dy) / L)), r = r0 + (r1 - r0) * k, u = (x + 0.5 - x0 - dx * k) / r, v = (y + 0.5 - y0 - dy * k) / r, d = u * u + v * v;
    return d > 1 ? null : [pal, t - u * 1.5 - v * 0.7 - (d > 0.62 && u > 0 ? 0.8 : 0)];
  });
}
// La mano vista desde arriba del mundo, con los dedos para abajo. grip: cerrada, como quien levanta algo con cuidado.
function hand(p, dx, dy, grip) {
  const f = grip ? [[12.4, 18, 13.6, 26.5], [17.2, 19.5, 17.6, 29], [22.4, 19.5, 21.8, 29], [27, 18, 25.6, 26.5]] : [[13.6, 19, 10.5, 29], [18, 20, 16.8, 32.5], [22.2, 20, 23, 32], [26, 18.5, 28.6, 28]];
  limb(p, SKIN, 20 + dx, 2 + dy, 20 + dx, 9 + dy, 4.6, 4.8, 2.4);
  for (const [a, b, c, d] of [f[3], f[0], f[2], f[1]]) {                  // cada dedo, con la sombra que lo separa del de al lado
    limb(p, SKIN, a + dx + 0.5, b + dy, c + dx + 0.5, d + dy + 0.3, 2.9, 2.5, 0.6); limb(p, SKIN, a + dx, b + dy, c + dx, d + dy, 2.3, 1.9, 3.2);
    if (grip) p.dot(Math.round(c + dx - 1), Math.round(d + dy), SKIN, 5);
  }
  limb(p, SKIN, 20 + dx, 11.5 + dy, 20 + dx, 15 + dy, 6.6, 7.8, 3.1);
  if (!grip) limb(p, SKIN, 13 + dx, 13 + dy, 6.4 + dx, 21.5 + dy, 2.8, 2.1, 3.6);   // el pulgar
  for (const x of [16.6, 20.4, 24.2]) for (let j = 0; j < 2; j++) p.dot(Math.round(x + dx), 17 + j + dy, SKIN, 2);   // los nudillos
  p.each((x, y) => { const u = (x + 0.5 - 20 - dx) / 6.6, v = y + 0.5 - dy; return Math.abs(u) < 1 && v > 0.6 + u * u && v < 5.2 + u * u ? [CUFF, 2.8 - u * 1.6 + (v < 2 + u * u ? 1 : 0)] : null; });   // el puño dorado
}
const glow = (p, cx, cy, r) => p.each((x, y) => {                          // la luz de atrás, con rayos
  const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
  return d < r ? [LIGHT, 3.6 - d / r * 1.8] : d > r + 1.4 && d < r + 5 && Math.cos(a * 10) > 0.45 ? [LIGHT, 1.4] : null;
});
function cloud(p, cy, pal) { for (const [x, y, r] of [[31, cy + 2, 6], [9, cy + 2, 6.4], [24, cy - 2, 8], [15, cy - 1, 7.4], [20, cy + 3, 7]]) p.each((X, Y) => { const u = (X + 0.5 - x) / r, v = (Y + 0.5 - y) / r, d = Math.hypot(u, v) + (vnoise(X / 2, Y / 2, 3) - 0.5) * 0.18; return d < 1 && Y < cy + 7 ? [pal, 3 - u * 0.9 - v * 1.8] : null; }); }
function sheep(p, x, y) {
  for (const k of [-4, -1, 3, 5]) limb(p, FACE, x + k, y + 3, x + k + 0.3, y + 6.4, 0.9, 0.9, 1);
  for (const [a, b, r] of [[-4, 0, 3.4], [4, 0, 3.4], [0, -1.6, 4.2], [0, 1, 4]]) limb(p, WOOL, x + a, y + b, x + a, y + b, r, r, 2.6);
  limb(p, FACE, x + 6.6, y - 1.4, x + 8.6, y + 0.4, 2.2, 1.7, 1.4);
}

// Una gota: redonda abajo y en punta arriba, con el brillo a la izquierda.
function drop(p, cx, cy, r, pal) {
  p.each((x, y) => {
    const v = (y + 0.5 - cy) / r, half = v > 0 ? Math.sqrt(Math.max(0, 1 - v * v)) : Math.max(0, 1 + v / 2.1) ** 1.15, u = (x + 0.5 - cx) / r;
    return Math.abs(u) < half ? [pal, 2.7 - u * 1.3 - v * 0.7 - (Math.abs(u) > half - 0.22 && u > 0 ? 0.8 : 0) + (Math.hypot(u + 0.4, v + 0.1) < 0.26 ? 2.4 : 0)] : null;
  });
}
// Una bomba parada de punta: el cuerpo, la franja y las aletas de la cola.
function shell(p, cx, cy, rx, ry, pal, band) {
  for (const s of [-1, 1]) limb(p, pal, cx, cy - ry + 1, cx + s * rx * 0.85, cy - ry - 3.4, 1.8, 2.4, s < 0 ? 3 : 1.4);
  limb(p, pal, cx, cy - ry + 2, cx, cy - ry - 4, 1.7, 2, 2.4);
  p.each((x, y) => { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, d = u * u + (v > 0 ? v * v : Math.abs(v) ** 2.6); return d > 1 ? null : [v > 0.16 && v < 0.4 ? band : pal, 2.8 - u * 2.2 - v * 0.5 - (d > 0.7 && u > 0 ? 0.7 : 0)]; });
  p.dot(Math.round(cx - rx * 0.45), Math.round(cy - ry * 0.35), pal, 5); p.dot(Math.round(cx - rx * 0.45), Math.round(cy - ry * 0.2), pal, 5);
}
// Un meteorito que baja hacia la izquierda, con la cola de fuego atrás.
function comet(p, x, y, r, len) {
  p.each((X, Y) => {
    const a = X + 0.5 - x, b = y - Y - 0.5, k = (a + b) * 0.707 / len, side = (a - b) * 0.707; if (k < 0 || k > 1) return null;
    const w = r * 1.12 * (1 - k) ** 0.8 + (vnoise(X / 2, Y / 2, 5) - 0.5) * 2.2, q = Math.abs(side) / Math.max(0.1, w);
    return q < 1 ? [FIRE, 5 - q * 2.2 - k * 2.6] : null;
  });
  p.each((X, Y) => { const u = (X + 0.5 - x) / r, v = (Y + 0.5 - y) / r, d = Math.hypot(u, v) + (vnoise(X / 1.8, Y / 1.8, 7) - 0.5) * 0.3; return d < 1 ? [ROCK, 2.2 + u * 1.3 - v * 1.2 + (vnoise(X / 1.6, Y / 1.6, 8) - 0.5) * 2] : null; });
}

// La balanza de oro. tilt: cuántos puntos baja el platillo izquierdo (y sube el otro). En uno hay un brote; en el otro, luz.
function scale(p, tilt) {
  const arm = x => 9.5 - (x - 20) / 13 * tilt;                             // la altura del brazo en cada columna
  limb(p, CUFF, 20, 9, 20, 32, 1.7, 1.9, 2.6); limb(p, CUFF, 13, 35, 27, 35, 2.2, 2.2, 2.4); limb(p, CUFF, 16, 32.6, 24, 32.6, 1.6, 1.6, 3);
  limb(p, CUFF, 7, arm(7), 33, arm(33), 1.5, 1.5, 3); limb(p, LIGHT, 20, 6.4, 20, 6.4, 3, 3, 2.6);
  for (const [cx, sprout] of [[8, true], [32, false]]) {
    const top = Math.round(arm(cx)) + 1, y = top + 11;
    for (let j = 0; j < 11; j++) for (const s of [-1, 1]) p.dot(Math.round(cx - 0.5 + s * j * 0.55), top + j, CUFF, 1.4);   // las cadenas
    if (sprout) { limb(p, GRASS, cx, y, cx, y - 5, 0.9, 0.8, 1.4); limb(p, GRASS, cx - 0.6, y - 4, cx - 3.6, y - 6.6, 1.2, 1.7, 2.8); limb(p, GRASS, cx + 0.6, y - 5, cx + 3.4, y - 8, 1.1, 1.6, 3.4); }
    else { limb(p, LIGHT, cx, y - 2, cx, y - 2, 2.8, 2.8, 3.4); for (const [a, b] of [[-3, -5], [2, -7], [0, -9], [4, -4]]) p.dot(cx + a, y + b, LIGHT, 3); }
    p.each((x, Y) => { const u = (x + 0.5 - cx) / 7, v = Y + 0.5 - y; return Math.abs(u) < 1 && v > 0 && v < 1.2 + 3.4 * Math.sqrt(1 - u * u) ? [CUFF, v < 1.2 ? 4 : 2.6 - u * 1.5 - v * 0.3] : null; });
  }
}
export const TILTS = [-5, -3, 0, 3, 5];

export const GOD_ART = {
  balance(p) { scale(p, 3); },
  ...Object.fromEntries(TILTS.map((t, i) => ['balance' + i, p => scale(p, t)])),
  divine(p) { glow(p, 20, 20, 13); hand(p, 0, 3, false); },
  hand(p, { clod }) { clod(p, undefined, { cy: 33, ry: 4.6, deep: 3 }); sheep(p, 19, 25.5); hand(p, 0, -5, true); },
  handOpen(p) { hand(p, 0, 0, false); },
  handGrip(p) { hand(p, 0, 0, true); },
  bolt(p, { clod }) {
    clod(p, undefined, { cy: 32, ry: 5, deep: 3 });
    const pts = [[23, 9], [16, 20], [22, 20], [17, 33]];
    for (let k = 0; k < 3; k++) { const [a, b] = pts[k], [c, d] = pts[k + 1]; limb(p, BOLT, a, b, c, d, 2.6 - k * 0.5, 2.1 - k * 0.6, 1.6); }
    limb(p, BOLT, 22, 19.5, 28, 26, 1.1, 0.5, 1); for (const [x, y] of [[12, 30], [24, 31], [14, 27], [22, 28]]) p.dot(x, y, BOLT, 2);
    cloud(p, 8, STORM);
  },
  ship(p, { clod }) {                                                      // la nave, su luz y una oveja que sube
    clod(p, undefined, { cy: 34, ry: 4, deep: 2 });
    p.each((x, y) => { const k = (y - 14) / 20, w = 4.5 + k * 6; return k > 0 && k < 1 && Math.abs(x + 0.5 - 20) < w ? [BEAM, 3.4 - k * 2 + ((y >> 1) % 3 === 0 ? 1 : 0)] : null; });
    sheep(p, 19.5, 25);
    const disc = (cx, cy, rx, ry, pal, t) => p.each((x, y) => { const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, d = Math.hypot(u, v); return d < 1 ? [pal, t - u * 1.4 - v * 1.2 - (d > 0.86 && v > 0 ? 0.8 : 0)] : null; });
    disc(20, 13.4, 16, 4.6, STEEL, 1.2); disc(20, 11.4, 17, 4.8, STEEL, 3.4); disc(20, 10, 9, 2.6, BAND, 3); disc(20, 6.6, 6.6, 5, TEAL, 3);
    for (const x of [7, 13, 20, 27, 33]) { const y = Math.round(13.6 + 2 * (1 - ((x - 20) / 15) ** 2)); p.dot(x, y, LIGHT, 4); p.dot(x - 1, y, LIGHT, 3); }
  },
  tornado(p, { clod }) {
    clod(p, undefined, { cy: 33, ry: 4.6, deep: 3 });
    p.each((x, y) => {                                                     // un embudo con franjas que giran
      const k = (33 - y) / 31; if (k < 0 || k > 1) return null;
      const c = 19 + Math.sin(k * 4.2) * 3, w = 2 + 14 * k ** 1.7, u = (x + 0.5 - c) / w; if (Math.abs(u) > 1 + (vnoise(x / 2, y, 5) - 0.5) * 0.24) return null;
      return [DUST, 3 - u * 1.7 + (Math.sin(y * 1.5 + u * 2.4) > 0.3 ? 1 : -0.7) - (k > 0.93 ? 0.8 : 0)];
    });
    for (const [x, y, r] of [[13, 33, 3], [25, 33, 3.2], [19, 34, 3.4]]) limb(p, DUST, x, y, x, y, r, r, 3.4);
    for (const [x, y] of [[33, 20], [8, 24], [30, 27]]) { p.dot(x, y, GRASS, 1); p.dot(x + 1, y, GRASS, 3); }
  },
  sun(p, { clod }) {                                                       // el sol con sus rayos sobre un terrón seco y rajado
    clod(p, PARCHED, { cy: 33, ry: 4.6, deep: 3, top: (x, y, u, v) => { const k = Math.abs(Math.sin(x * 0.55 + Math.sin(y * 1.3) * 1.4)); return k < 0.2 && Math.hypot(u, v) < 0.85 ? [DIRT, 2.2] : null; } });
    for (let k = 0; k < 8; k++) { const a = k * 0.785 + 0.39, c = Math.cos(a), s = Math.sin(a), far = k % 2 ? 14 : 15.6; limb(p, LIGHT, 20 + c * 11.4, 14.5 + s * 11.4, 20 + c * far, 14.5 + s * far * 0.92, 1.7, 0.7, 1.7); }
    limb(p, LIGHT, 20, 14.5, 20, 14.5, 8.6, 8.6, 2.5);
  },
  water(p, { clod }) {                                                     // tres gotas que caen y el charco que dejan
    clod(p, undefined, { cy: 32, ry: 5.4, deep: 3, top: (x, y, u, v) => { const r = Math.hypot(u / 0.66, v / 0.6) + (vnoise(x / 3, y / 2, 4) - 0.5) * 0.3; return r < 1 ? [AQUA, r > 0.8 ? 4 : 1.6 + (vnoise(x / 3, y / 1.2, 6) > 0.6 ? 1.6 : 0)] : null; } });
    drop(p, 20, 20, 7, AQUA); drop(p, 9, 13, 4, AQUA); drop(p, 31, 11, 4.6, AQUA);
  },
  fire(p, { clod }) {                                                      // una llama de tres lenguas sobre el pasto quemado
    clod(p, undefined, { cy: 33, ry: 4.6, deep: 3, top: (x, y, u, v) => (Math.hypot(u / 0.7, v / 0.8) < 1 ? [DIRT, 0.6 + vnoise(x / 2, y / 2, 3) * 1.6] : null) });
    p.each((x, y) => {
      let heat = 0;
      for (const [cx, w, h, s] of [[19, 8.6, 31, 1], [11, 5.4, 19, -1], [28, 5.6, 22, 1]]) {
        const k = (35 - y) / h; if (k < 0 || k > 1) continue;
        const half = w * (1 - k) ** 0.8 * (0.72 + 0.6 * Math.sin(Math.min(1, k * 1.7) * 3.14)), a = Math.abs(x + 0.5 - cx - Math.sin(k * 4) * 2.2 * s) / half; if (a < 1) heat = Math.max(heat, (1 - a * a) * (1.15 - k * 0.85));
      }
      heat += heat ? (vnoise(x / 2.4, y / 3.4, 7) - 0.5) * 0.22 : 0; return heat > 0.04 ? [MAGMA, 1.3 + heat * 5.4] : null;
    });
  },
  lava(p, { clod }) {                                                      // un chorro que cae y se derrama por el borde del terrón
    clod(p, hx('2b2935 3a3844 4e4c57 66646c 817e82 9d9896'), { cy: 29, ry: 6.4, deep: 5, top: (x, y, u, v) => { const r = Math.hypot(u / 0.78, v / 0.72) + (vnoise(x / 3, y / 2, 4) - 0.5) * 0.4; return r < 1 ? [MAGMA, 5 - r * 3.4 + (vnoise(x / 2.4, y / 1.5, 6) - 0.5) * 2] : null; } });
    p.each((x, y) => { const w = 3.6 + Math.sin(y / 3.1) * 1 + (vnoise(3, y / 2.6, 8) - 0.5) * 2 + Math.max(0, y - 23) * 0.8, u = (x + 0.5 - 19 - Math.sin(y / 6) * 1.4) / w; return y < 29 && Math.abs(u) < 1 ? [MAGMA, 5.4 - Math.abs(u + 0.2) * 3.8] : null; });
    for (const [x, h] of [[10, 5], [24, 7]]) limb(p, MAGMA, x, 33, x, 33 + h - 3, 1.7, 1.3, 3.4);
    drop(p, 30, 16, 3.4, MAGMA); drop(p, 9, 20, 2.8, MAGMA);
  },
  wave(p, { clod }) {                                                      // la ola que se enrosca sobre la playa
    clod(p, undefined, { cy: 33, ry: 4.6, deep: 3 });
    p.each((x, y) => {                                                     // el cuerpo: sube desde la izquierda y se vuelca a la derecha
      const X = x + 0.5, Y = y + 0.5, top = 33 - 24 * Math.max(0, Math.min(1, (X - 1) / 17)) ** 1.5, lip = Math.hypot(X - 20, (Y - 17) * 0.95), hole = Math.hypot(X - 25.5, (Y - 21.5) * 1.02);
      if (Y > 36 - Math.max(0, X - 24) * 0.35 || X > 34 || (X > 19 && hole < 8.4 && Y > 13.5)) return null;
      if (X <= 19 ? Y < top : lip > 12.4 && Y < 26) return null;
      const u = X <= 19 ? (Y - top) / 14 : (12.4 - lip) / 6, v = (vnoise(X / 3.2 + Y / 5, Y / 4, 8) - 0.5) * 1.3;
      return [AQUA, u < 0.16 ? 5 : 3.7 - u * 2 + v];
    });
    for (const [x, y, r] of [[31, 19, 2.3], [28, 14, 2], [32, 24, 1.5], [24, 9, 1.7], [17, 9.5, 1.5], [34, 30, 2.2], [29, 33, 2.4], [23, 34, 2]]) limb(p, AQUA, x, y, x, y, r, r, 5);
  },
  quake(p, { clod }) {                                                     // el terrón partido en dos, un pedazo más hundido, y las piedras que saltan
    const gap = y => 20 + [2.4, 0.4, -2.6, -0.6, 2.2, 0.2, -2.2, 0.8][Math.floor(y / 3.2) % 8];
    clod(p, undefined, { cy: 22, ry: 8, deep: 9 });
    p.each((x, y) => { const d = x + 0.5 - gap(y), w = 1.4 + Math.max(0, y - 13) * 0.14; return y < 13 || y > 39 || Math.abs(d) > w + 1.3 ? null : Math.abs(d) < w ? [DIRT, d > w * 0.3 ? 1 : 0] : [DIRT, d < 0 ? 2 : 4]; });
    for (const [x, y] of [[8, 20], [30, 19], [13, 26], [27, 26]]) for (let j = 0; j < 5; j++) p.dot(x + j * (x > 20 ? 1 : -1) * 0.9, y + (j % 2 ? 1 : 0), DIRT, 1.4);
    for (const [x, y, r] of [[13, 9, 2.4], [24, 5, 3], [31, 11, 1.8], [18, 12, 1.5]]) limb(p, ROCK, x, y, x, y, r, r, 3.2);
  },
  whisper(p) {                                                             // una cabeza que escucha y la luz que le entra, enroscada
    const AURA = hx('6a4fae 8d72d0 b8a0f0 d8c8ff f6eeff ffffff'), HAIR = hx('4a3228 6a4632 8a6040 a87a52'), SHIRT = hx('3c6a52 4f8866 6aa87c 8cc496');
    limb(p, SHIRT, 9, 38, 24, 38, 5, 5, 2.2); limb(p, SKIN, 16, 30, 16, 33, 3, 3, 0.8);
    limb(p, SKIN, 15.5, 21.5, 16.4, 24.4, 8.4, 7.8, 3.3); limb(p, HAIR, 11.5, 17.5, 20, 15.6, 5, 4.2, 2.2); limb(p, HAIR, 9.4, 18, 9.2, 26, 3.2, 2.4, 1.4);
    limb(p, FACE, 13.6, 25.6, 15, 25.6, 0.8, 0.8, 1); limb(p, FACE, 20, 25.6, 21.4, 25.6, 0.8, 0.8, 1);
    for (let i = 0; i < 46; i++) { const u = i / 45, a = 2.6 + u * 9.4, r = 1.6 + u * 8.4; limb(p, AURA, 30 + Math.cos(a) * r * 0.86, 12 + Math.sin(a) * r * 0.86, 30 + Math.cos(a) * r * 0.86, 12 + Math.sin(a) * r * 0.86, 0.7 + u * 0.7, undefined, 4.6 - u * 2.4); }
  },
  bless(p, { clod }) {                                                     // una estrella de luz que baja sobre el pasto en flor
    clod(p, undefined, { cy: 33, ry: 4.8, deep: 3 });
    for (const [x, y] of [[11, 32], [17, 34], [25, 33], [30, 31]]) { p.dot(x, y, WOOL, 4); p.dot(x + 1, y, LIGHT, 1); p.dot(x, y + 1, GRASS, 0); }
    for (let k = 0; k < 10; k++) { const a = k * 0.628 + 0.31, c = Math.cos(a), s = Math.sin(a); limb(p, LIGHT, 20 + c * 11.6, 15 + s * 11.6, 20 + c * 14.4, 15 + s * 14, 0.9, 0.5, 1.2); }
    p.each((x, y) => {                                                     // cinco puntas, cada una con su lado de luz y su lado de sombra
      const u = x + 0.5 - 20, v = y + 0.5 - 15.4, d = Math.hypot(u, v), a = Math.atan2(u, -v), w = 1.2566, t = ((a % w) + w * 1.5) % w - w / 2, R = 4.9 + (10.8 - 4.9) * Math.max(0, 1 - Math.abs(t) / 0.6283) ** 1.25;
      return d > R ? null : [LIGHT, 2.5 + (t < 0 ? 0.9 : -0.7) - (u + v) * 0.07 + (d < 2.4 ? 0.8 : 0)];
    });
    for (const [x, y] of [[7, 9], [33, 7], [34, 24], [6, 23]]) { p.dot(x, y, LIGHT, 4); p.dot(x + 1, y, LIGHT, 2); p.dot(x - 1, y, LIGHT, 2); p.dot(x, y + 1, LIGHT, 2); p.dot(x, y - 1, LIGHT, 2); }
  },
  curse(p, { clod }) {                                                     // un ojo que mira desde el humo violeta, sobre pasto marchito
    const HEX = hx('2a2144 41336a 5f4a90 8468b4 ac92d2 d6c6ee'), EYE = hx('8a86a8 c4c0d8 eceaf4 ffffff');
    clod(p, SICK, { cy: 33, ry: 4.8, deep: 3 });
    for (const [x, y, r, t] of [[9, 25, 4.4, 0.8], [30, 26, 4.6, 0.6], [20, 28, 5, 1], [8, 17, 5, 1.4], [32, 16, 5, 1], [13, 9, 5.4, 2.2], [27, 8, 5.6, 1.8], [20, 6, 5, 2.4], [20, 17, 9, 1.6]]) p.each((X, Y) => { const u = (X + 0.5 - x) / r, v = (Y + 0.5 - y) / r, d = Math.hypot(u, v) + (vnoise(X / 2, Y / 2, 9) - 0.5) * 0.35; return d < 1 ? [HEX, t - u * 0.9 - v * 1.3] : null; });
    p.each((X, Y) => { const u = (X + 0.5 - 20) / 10, v = (Y + 0.5 - 16.5) / 6.4, lid = 1 - u * u; return Math.abs(u) < 1 && Math.abs(v) < lid ? Math.abs(v) > lid - 0.24 ? [HEX, v < 0 ? 0 : 4] : [EYE, 2.6 - v * 1.4 - Math.abs(u) * 1.2] : null; });
    limb(p, HEX, 20, 16.5, 20, 16.5, 3.9, 3.9, 2.8); limb(p, DIRT, 20, 14.6, 20, 18.4, 1.3, 1.3, 0.4); p.dot(18, 14, EYE, 3); p.dot(19, 14, EYE, 3); p.dot(18, 15, EYE, 3);
  },
  revive(p, { clod }) {                                                    // una tumba con la luz atrás: el brote que sale al pie dice que vuelve
    clod(p, undefined, { cy: 33, ry: 4.8, deep: 3 });
    glow(p, 20, 14, 10.5);
    p.each((x, y) => {                                                     // la lápida, redonda arriba
      const u = (x + 0.5 - 20) / 7.4, v = y + 0.5, top = 8 + 6.5 * (1 - Math.sqrt(Math.max(0, 1 - u * u))); if (Math.abs(u) > 1 || v < top || v > 32) return null;
      return [STEEL, 4.3 - u * 1.5 - (v - 8) * 0.045 - (v < top + 1.3 ? -0.8 : 0) - (Math.abs(u) > 0.82 && u > 0 ? 1.1 : 0)];
    });
    for (const [a, b, c, d] of [[20, 15.2, 20, 23], [17.2, 17.6, 22.8, 17.6]]) limb(p, LIGHT, a, b, c, d, 1.3, 1.3, 3.4);
    for (const [a, b, c, d, r] of [[29, 33, 29, 27, 0.9], [29, 28.6, 25.8, 25.6, 1.7], [29, 27.6, 32.6, 24.2, 1.9]]) limb(p, GRASS, a, b, c, d, 0.9, r, 3.6);
    for (const [x, y] of [[9, 32], [12, 34], [15, 33]]) { p.dot(x, y, WOOL, 4); p.dot(x, y + 1, GRASS, 1); }
  },
  plague(p, { clod }) {                                                    // una calavera en una nube de aire malo, sobre la tierra enferma
    const MIASMA = hx('3e4630 5c6638 7e8a40 a2ac52 c6cc78 e4e6a8'), BONE = hx('6a6250 978d74 c4bb9c e6dfc4 fbf7e6');
    clod(p, SICK, { cy: 33, ry: 4.8, deep: 3 });
    for (const [x, y, r, t] of [[8, 24, 4.6, 1.2], [32, 23, 5, 1], [12, 11, 5.4, 2.2], [29, 10, 5.6, 1.8], [20, 27, 6, 1.6], [20, 7, 5, 2.6], [6, 16, 3.6, 1.8], [34, 16, 3.4, 1.4]]) p.each((X, Y) => { const u = (X + 0.5 - x) / r, v = (Y + 0.5 - y) / r, d = Math.hypot(u, v) + (vnoise(X / 2, Y / 2, 9) - 0.5) * 0.35; return d < 1 ? [MIASMA, t - u * 0.9 - v * 1.3] : null; });
    limb(p, BONE, 16, 22, 24, 22, 3.2, 3.2, 2.4);
    p.each((X, Y) => { const u = (X + 0.5 - 20) / 9, v = (Y + 0.5 - 15) / 8, d = Math.hypot(u, v); return d < 1 ? [BONE, 3.5 - u * 1.2 - v * 1 - (d > 0.8 && u > 0 ? 0.8 : 0)] : null; });
    for (const x of [16.4, 23.6]) p.each((X, Y) => (Math.hypot((X + 0.5 - x) / 2.5, (Y + 0.5 - 16) / 2.7) < 1 ? [DIRT, Y < 15 ? 0 : 1] : null));
    for (const [x, y] of [[19, 20], [20, 19], [20, 20], [17, 24], [20, 24], [23, 24], [17, 23], [20, 23], [23, 23]]) p.dot(x, y, DIRT, 1);
  },
  zombie(p, { clod }) {                                                    // una mano verde que sale de la tierra enferma
    const ROT = hx('2e3c26 4a6034 6a8644 8caa5a b2ca7c d8e6a8'), WOUND = hx('5a1a26 8c2c34 b8483e');
    clod(p, SICK, { cy: 33, ry: 4.8, deep: 3 });
    for (const [x, y, r] of [[12, 32, 3], [27.6, 32.4, 3.2], [16, 34, 2.6], [24, 34, 2.6]]) limb(p, DIRT, x, y, x, y, r, r * 0.8, 2.2);
    limb(p, ROT, 19, 33, 20.4, 20, 3.9, 3.5, 2.6);
    for (const [a, b, c, d, e, f] of [[16, 15, 12.6, 9.6, 14.4, 5.6], [19, 13.4, 18, 6.6, 20, 2.8], [22.6, 13.6, 23.8, 7.4, 26.4, 4.4], [25.4, 16, 28.8, 11, 32, 9.6]]) { limb(p, ROT, a, b, c, d, 2, 1.8, 3.2); limb(p, ROT, c, d, e, f, 1.8, 1.3, 3.8); p.dot(Math.round(e - 0.5), Math.round(f - 1), ROT, 5); }
    limb(p, ROT, 16.6, 20, 10.4, 17.6, 2.3, 1.9, 2.8); limb(p, ROT, 10.4, 17.6, 8.6, 13.6, 1.8, 1.4, 3.6);
    limb(p, ROT, 20.6, 17.6, 20.6, 18.4, 5.6, 5.2, 2.9);
    limb(p, WOUND, 18.6, 25, 22, 27, 1.5, 1.2, 1.6); for (const [x, y] of [[23, 19], [22, 17], [18, 20]]) p.dot(x, y, WOUND, 1);
  },
  immune(p, { clod }) {                                                   // la mano sana, dentro de un escudo de luz, y la mano verde que no la alcanza
    const RIM = hx('1e5a58 2f8278 4eaa9a 7cd0ba b4ecd8 e6fff4'), IN = hx('2a4a5c 35606e 447a86 5c96a0 82b8ba b0d8d2'), CROSS = hx('a8925a c8b478 e6d8a4 f6eecc fffae6 ffffff');
    clod(p, undefined, { cy: 34, ry: 4, deep: 3 });
    const wide = y => (y < 18 ? 12 : 12 * Math.sqrt(Math.max(0, 1 - ((y - 18) / 17) ** 2)));
    p.each((x, y) => { const X = x + 0.5 - 20, Y = y + 0.5, top = 4 + Math.abs(X) * 0.16, w = wide(Y); if (Y < top || Y > 35 || Math.abs(X) > w) return null; const edge = Math.min(w - Math.abs(X), Y - top); return edge < 2.4 ? [RIM, 3.4 - X * 0.09 - (Y - 16) * 0.05] : [IN, 2.8 - X * 0.09 - (Y - 16) * 0.06]; });
    p.each((x, y) => { const X = Math.abs(x + 0.5 - 20), Y = Math.abs(y + 0.5 - 18); return (X < 2.6 && Y < 8) || (Y < 2.6 && X < 7) ? [CROSS, 3.6 - (x - 20) * 0.1 - (y - 18) * 0.1] : null; });
  },
  mutagen(p, { clod }) {                                                   // un frasco redondo de vidrio con el químico rosado, que burbujea y larga vapor
    const GLASS = hx('4a5a74 7f98ac b4cdd6 e2f2f2 ffffff'), CHEM = hx('4a1c50 7c2c74 b2429a de6cb8 f6a6d6 ffe2f2');
    clod(p, undefined, { cy: 34, ry: 4.2, deep: 3 });
    for (const [x, y, r, t] of [[14, 6, 2.6, 3.4], [25, 4.6, 3, 3.8], [29.6, 9.4, 2, 3], [20, 3.4, 2, 4.2]]) p.each((X, Y) => { const u = (X + 0.5 - x) / r, v = (Y + 0.5 - y) / r; return u * u + v * v < 1 ? [CHEM, t - u * 0.7 - v * 0.9] : null; });
    p.each((X, Y) => (X >= 16 && X < 24 && Y >= 8 && Y < 17 ? [GLASS, X < 18 ? 3 : X > 21 ? 1 : 2] : null));
    p.each((X, Y) => { const u = (X + 0.5 - 20) / 11, v = (Y + 0.5 - 24) / 10.4, d = Math.hypot(u, v); if (d > 1) return null; if (d > 0.84) return [GLASS, 2.6 - u * 1.3 - v * 1.1]; return Y > 20 + Math.sin(X * 0.7) * 0.8 ? [CHEM, 2.9 - u * 1.3 - v * 1.1 + (Y < 22 ? 1.2 : 0)] : [GLASS, 1.6 - u]; });
    p.each((X, Y) => (X >= 14 && X < 26 && Y >= 8 && Y < 11 ? [GLASS, X < 17 ? 4 : X > 23 ? 1.4 : 3] : null));
    for (const [x, y, r] of [[17, 27, 1.7], [23.4, 25, 2.1], [20.6, 30, 1.3]]) p.each((X, Y) => { const u = (X + 0.5 - x) / r, v = (Y + 0.5 - y) / r; return u * u + v * v < 1 ? [CHEM, 4.4 - u - v] : null; });
    for (const [x, y] of [[13, 19], [13, 20], [14, 18], [12, 21]]) p.dot(x, y, GLASS, 4);
  },
  rewind(p, { clod }) {                                                   // un reloj de bolsillo de bronce, con la aguja que va para atrás
    const RIM = hx('5e3a1e 8e5a28 c08a3e e4b85e f8e0a0 fff6d8'), DIAL = hx('b8a684 d8c8a2 efe4c4 fbf5e2 ffffff'), INK = hx('2c2430 443a46 5e5260'), BACK = hx('7a2c22 b0442e d86a42 f2a072');
    clod(p, undefined, { cy: 34, ry: 4.2, deep: 3 });
    p.each((X, Y) => { const d = Math.hypot((X + 0.5 - 20) / 3.6, (Y + 0.5 - 4.6) / 3.2); return d < 1 && d > 0.5 ? [RIM, 3 - (X - 20) * 0.35 - (Y - 5) * 0.3] : null; });
    p.each((X, Y) => (X >= 18 && X < 22 && Y >= 7 && Y < 10 ? [RIM, X < 20 ? 4 : 2] : null));
    p.each((X, Y) => { const u = (X + 0.5 - 20) / 12, v = (Y + 0.5 - 21) / 12, d = Math.hypot(u, v); return d > 1 ? null : d > 0.78 ? [RIM, 2.8 - u * 1.6 - v * 1.5] : [DIAL, 2.8 - u * 0.8 - v * 0.8 - (d > 0.7 ? 0.9 : 0)]; });
    for (let k = 0; k < 12; k++) p.dot(Math.floor(20 + Math.cos(k * Math.PI / 6) * 7.6), Math.floor(21 + Math.sin(k * Math.PI / 6) * 7.6), INK, k % 3 ? 2 : 0);
    for (let k = 0; k < 6; k++) { p.dot(19, 20 - k, INK, 0); if (k < 5) p.dot(19 - k, 21 - (k >> 1), INK, 1); } p.dot(20, 21, RIM, 1); p.dot(19, 21, RIM, 2);
    p.each((X, Y) => { const x = X + 0.5 - 20, y = Y + 0.5 - 21, d = Math.hypot(x, y), a = Math.atan2(y, x); return d > 4 && d < 6 && a > -1.1 && a < 2.4 ? [BACK, 2.4 - x * 0.12 - y * 0.12] : null; });   // la flecha que vuelve
    for (const [x, y, k] of [[22, 13, 2], [21, 14, 3], [22, 14, 2], [20, 15, 3], [21, 15, 2], [22, 15, 2], [21, 16, 2], [22, 16, 1], [22, 17, 1]]) p.dot(x, y, BACK, k);
  },
  antidote(p, { clod }) {                                                 // un frasco en punta con el remedio celeste, tapado con corcho y con una cruz blanca
    const GLASS = hx('4a5a74 7f98ac b4cdd6 e2f2f2 ffffff'), CURE = hx('174a62 22748c 38a2b8 6accd2 aeeee4 e8fff8'), CORK = hx('6a4430 9a6a44 c4935e e2bc86'), CROSS = hx('b4cdd6 e2f2f2 ffffff ffffff');
    clod(p, undefined, { cy: 34, ry: 4.2, deep: 3 });
    p.each((X, Y) => (X >= 16 && X < 24 && Y >= 3 && Y < 8 ? [CORK, X < 18 ? 3 : X > 21 ? 0.8 : 2] : null));
    p.each((X, Y) => {                                                     // cuello derecho y cuerpo que se abre
      const y = Y + 0.5, u = X + 0.5 - 20, half = y < 14 ? 4 : Math.min(12, 4 + (y - 14) * 0.52); if (y < 7 || y > 35 || Math.abs(u) > half || (y > 33.6 && Math.abs(u) > half - 1.4)) return null;
      if (half - Math.abs(u) < 1.7 || y > 33.4) return [GLASS, 2.8 - u * 0.14 - (y - 20) * 0.03];
      return Y > 18 + Math.sin(X * 0.8) * 0.8 ? [CURE, 2.9 - u * 0.13 - (y - 26) * 0.07 + (Y < 21 ? 1.2 : 0)] : [GLASS, 1.6 - u * 0.1];
    });
    p.each((X, Y) => (X >= 14 && X < 26 && Y >= 7 && Y < 10 ? [GLASS, X < 17 ? 4 : X > 23 ? 1.4 : 3] : null));
    p.each((X, Y) => { const x = Math.abs(X + 0.5 - 20), y = Math.abs(Y + 0.5 - 27); return (x < 2 && y < 5) || (y < 2 && x < 5) ? [CROSS, 2.4 - (X - 20) * 0.16 - (Y - 27) * 0.16] : null; });
    for (const [x, y] of [[33, 12], [7, 17]]) { p.dot(x, y, CURE, 5); p.dot(x + 1, y, CURE, 3); p.dot(x - 1, y, CURE, 3); p.dot(x, y + 1, CURE, 3); p.dot(x, y - 1, CURE, 3); }
  },
  dynamite(p, { clod }) {
    clod(p, undefined, { cy: 32, ry: 5, deep: 3 });
    for (const [x, t] of [[13, 2.4], [25, 2], [19, 3.2]]) { limb(p, RED, x, 15, x, 30, 3.4, 3.4, t); limb(p, PAPER, x, 14, x, 14.4, 2.7, 2.7, 2.4); }
    p.each((x, y) => (y > 21 && y < 25 && x > 9 && x < 29 ? [PAPER, 1.6 + (x < 14 ? 1 : 0) - (y > 23 ? 1 : 0)] : null));
    limb(p, FACE, 19, 13, 22, 8, 0.9, 0.9, 1.6); limb(p, FACE, 22, 8, 27, 7, 0.9, 0.7, 1.6); glow(p, 29, 6.5, 2.6);
  },
  bomb(p, { clod }) { clod(p, undefined, { cy: 33, ry: 4.6, deep: 3 }); shell(p, 20, 16, 8, 11, STEEL, BAND); },
  nuke(p, { clod }) {                                                      // la nube con forma de hongo, sobre la tierra gris
    clod(p, SICK, { cy: 32, ry: 5.6, deep: 3 });
    for (const [x, y, r] of [[14, 32, 3.6], [26, 32, 3.6], [20, 33, 4]]) limb(p, FIRE, x, y, x, y, r, r, 1.8);
    limb(p, FIRE, 20, 16, 20, 31, 3.6, 4.2, 2.6);
    for (const [x, y, r, t] of [[9, 13, 5.4, 1.6], [31, 13, 5.4, 1.4], [14, 8.5, 6, 2.6], [26, 8.5, 6, 2.2], [20, 13.6, 7, 3.2], [20, 6.6, 6, 3.4]]) p.each((X, Y) => { const u = (X + 0.5 - x) / r, v = (Y + 0.5 - y) / r, d = Math.hypot(u, v) + (vnoise(X / 2, Y / 2, 9) - 0.5) * 0.3; return d < 1 ? [FIRE, t - u * 0.9 - v * 1.5] : null; });
  },
  meteor(p, { clod }) { clod(p, undefined, { cy: 33, ry: 4.6, deep: 3 }); comet(p, 15, 23, 7.6, 21); },
  shower(p, { clod }) { clod(p, undefined, { cy: 33, ry: 4.6, deep: 3 }); comet(p, 25, 12, 3.2, 9); comet(p, 8, 14, 3.4, 10); comet(p, 19, 25, 4.8, 14); },
  rain(p, { clod }) {
    clod(p, undefined, { cy: 32, ry: 5, deep: 3 });
    for (const [x, y] of [[9, 19], [15, 23], [21, 18], [27, 23], [32, 18], [11, 27], [19, 29], [29, 29], [24, 28]]) for (let j = 0; j < 4; j++) p.dot(x - (j >> 1), y + j, RAIN, j / 1.6);
    cloud(p, 9, STORM);
  },
};
