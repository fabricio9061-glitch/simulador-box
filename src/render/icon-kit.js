// Con qué se hacen todos los íconos chicos: las marcas del mapa (mind-icons.js), los estados (status-icons.js) y los de la ficha (ui/icons-card.js).
// 16x16 puntos. Luz arriba a la izquierda, cada material con su escala de seis tonos, y el borde es el color que toca, oscurecido (nunca
// negro): se pone solo. Se ven a un punto por píxel o al doble, nunca a medias.
import { hueShadeHex } from './pixel-light.js?v=807';

export const N = 16;
const hx = s => s.split(' ').map(c => '#' + c);
const { hypot, max, min, sqrt } = Math;
export const RED = hx('6a1e2c 98283a c83c3a e65a44 f68c62 ffc79c'), GOLD = hx('7a4a24 b0742a d8982e f0bc42 fad968 fff2b0'), PAPER = hx('77809a a3aec4 cdd6e0 e8ecec f8faf4 ffffff');
export const BONE = hx('8a7458 b89e78 dcc8a0 efe2c2 faf3de ffffff'), MEAT = hx('5e2020 8a2f28 b44a34 d26a46 e8925e f8c08c'), LEAF = hx('1f5236 34743a 4f963f 74b84a a0d666 d6f2a0');
export const WOOD = hx('45291f 684030 8c5c3c b08050 cea46c e8ca96'), WATER = hx('1c4a80 2868ac 3c8cd0 62b2ea 9ad8f8 e4f8ff'), HONEY = hx('8a4414 b8641a de8a22 f4ae38 ffd062 fff0b0');
export const PINK = hx('7e2c56 ae4674 d8688e f090aa fcbcc8 ffe6e6'), BERRY = hx('4a1440 761c50 a62a5c cc406e ea6c8c ffb4c0'), SKIN = hx('7a3c34 a85a46 cc8260 e6a67e f6c8a0 ffe6c8'), NOSE = hx('17121c 2a222e 42363e 62525a 9a8a92 e4dce4');
export const SMELL = hx('4e3a82 6e56a8 9478cc b89ce8 d6c0fa f2e8ff'), SOUND = hx('2c5a86 4482b4 68aad8 94ccee c4e6fa f0faff'), BUG = hx('3a2418 5e3a1e 885a26 b48034 d8a84c f4d68a');

export const IRON = hx('2e3a50 56657e 8898ac b4c2d0 dce6ec ffffff'), STRAW = hx('6e4a34 987048 c49a66 e2c08a f2dcae fff4d4');

export const ell = (x, y, cx, cy, rx, ry = rx) => { const u = (x - cx) / rx, v = (y - cy) / ry, d = hypot(u, v); return d < 1 ? 3 - u * 1.2 - v * 1.5 - (d > 0.8 ? 0.3 : 0) : null; };
export const seg = (x, y, a, b, c, d) => { const L = (c - a) ** 2 + (d - b) ** 2, t = min(1, max(0, ((x - a) * (c - a) + (y - b) * (d - b)) / L)); return [hypot(x - a - t * (c - a), y - b - t * (d - b)), t, ((x - a) * (d - b) - (y - b) * (c - a)) / sqrt(L)]; };
// Un punto adentro de un círculo o de un rectángulo; la nube; el corazón; la estrella.
export const box = (x, y, a, b, c, d) => x > a && x < c && y > b && y < d;
export const cloud = (x, y, pal, top = 0) => { let t = null; for (const [a, b, r] of [[4.2, 6.2, 2.9], [7.8, 4.2, 3.6], [11.8, 5.8, 3.2], [8, 6.6, 3]]) { const q = ell(x, y, a, b + top, r); if (q != null) t = max(t ?? 0, q); } return t == null || y > 8.6 + top ? null : [pal, y > 7.6 + top ? min(t, 1.6) : t + 0.5]; };
export const bolt = (x, y, cx, cy, k = 1) => { const u = (x - cx) / k, v = (y - cy) / k; return (v > 0 && v < 3.4 && u > 0.6 - v * 0.6 && u < 3 - v * 0.6) || (v >= 2.6 && v < 6.4 && u > -0.6 - (v - 2.6) * 0.1 && u < 2.3 - (v - 2.6) * 0.75) ? [GOLD, 4.8 - v * 0.35] : null; };
export const heartAt = (x, y, pal, cx = 8, k = 1) => { const u = (x - cx) / (6.3 * k), v = (8.8 - y) / (5.9 * k), q = (u * u + v * v - 1) ** 3 - u * u * v * v * v * 1.15; return q > 0 ? null : hypot(x - cx + 3 * k, y - 8 + 2.6 * k) < 1.3 * k ? [pal, 5] : [pal, 2.9 - u * 1.1 + v * 1.1]; };
export const starAt = (x, y, pal, cx = 8, cy = 8.5, R = 7.4, r = 3.4, n = 5) => { const u = x - cx, v = y - cy, d = hypot(u, v), s = Math.PI * 2 / n, a = ((Math.atan2(u, -v) % s) + s * 1.5) % s - s / 2, q = Math.abs(a), X = d * Math.sin(q), Y = d * Math.cos(q), ex = r * Math.sin(s / 2), ey = r * Math.cos(s / 2);
  return X * (ey - R) - (Y - R) * ex < 0 ? null : [pal, 3.3 + (a < 0 ? 1 : -0.7) - (u + v) * 0.09]; };
export const skullAt = (x, y, pal, eyes) => { const a = Math.abs(x - 8); if (hypot((a - 2.6) / 1.6, (y - 7.4) / 1.8) < 1) return [eyes, a < 2.6 && y < 7.5 && eyes !== NOSE ? 5 : eyes === NOSE ? 0 : 2]; if (a < 0.9 && y > 9 && y < 10.6) return [NOSE, 1];
  if (hypot(a / 6.2, (y - 6.8) / 5.7) < 1) return [pal, 4.2 - (x - 8) * 0.22 - (y - 6) * 0.2]; return y > 10 && y < 14.4 && a < 3.6 ? [pal, y > 12 && Math.floor(x) % 2 === 0 ? 0.6 : 3 - (x - 8) * 0.2] : null; };
// Seis tonos de un color suelto, para teñir (la bandera de un reino, una fruta, un mineral).
export const ramp = c => [0.4, 0.58, 0.8, 1, 1.22, 1.5].map(k => hueShadeHex(c, k));

// at: para el punto (x, y), qué escala y qué tono lleva (o nada). from, to: una escala que se cambia por otra.
export function bakeIcon(at, from = null, to = null) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = []; c.width = c.height = N;
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const r = at(i + 0.5, j + 0.5); px.push(r ? (to && r[0] === from ? to : r[0])[min(5, max(0, Math.round(r[1])))] : null); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const near = (a, b) => (a >= 0 && b >= 0 && a < N && b < N ? px[b * N + a] : null), own = px[j * N + i], by = own ?? near(i, j + 1) ?? near(i + 1, j) ?? near(i - 1, j) ?? near(i, j - 1);
    if (by) { g.fillStyle = own ?? hueShadeHex(by, 0.4); g.fillRect(i, j, 1, 1); }
  }
  return c;
}
