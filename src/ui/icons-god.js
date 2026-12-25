// Íconos de Divinidad, 40x40: la mano que baja del cielo (abierta y agarrando: también son el puntero del ratón), el rayo, el
// tornado y la nube de lluvia. Usa los terrones y las nubes de icons-land.js. Sin contorno negro.
import { vnoise } from '../render/noise.js';

const hx = s => s.split(' ').map(c => '#' + c);
const SKIN = hx('8a5a50 b0785f d09a76 e6be94 f5dcb6 fff3da'), LIGHT = hx('d49a30 ecbb42 f8d766 fff0a8 fffbe6'), CUFF = hx('8a5626 b27a28 d49a30 ecbb42 f8d766'), WOOL = hx('8f8aa0 b9b4bf dcd6d2 f2eee6 ffffff'), FACE = hx('3c3038 5a4a4c 78645e');
const STORM = hx('3a4258 4c5670 66728a 8792a4 aeb6c0 d2d6d6'), DUST = hx('5e4c48 7a6458 98806a b69c80 cfba9a e4d6bc'), BOLT = hx('ecbb42 f8d766 fff0a8 ffffff'), RAIN = hx('3f7fb0 6cabd0 a8d4e4'), GRASS = hx('3c7a3a 4f963f 62a845 6fb04a 86c258');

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

export const GOD_ART = {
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
  rain(p, { clod }) {
    clod(p, undefined, { cy: 32, ry: 5, deep: 3 });
    for (const [x, y] of [[9, 19], [15, 23], [21, 18], [27, 23], [32, 18], [11, 27], [19, 29], [29, 29], [24, 28]]) for (let j = 0; j < 4; j++) p.dot(x - (j >> 1), y + j, RAIN, j / 1.6);
    cloud(p, 9, STORM);
  },
};
