// Banderas que flamean: la tela se dibuja aparte del edificio, columna por columna, con una onda que corre desde el
// mástil hasta la punta (más amplia en la punta) y la luz según la pendiente de cada columna (la cara que mira arriba,
// más clara; la que mira abajo, en sombra fría). La grande termina en dos puntas; los banderines de las torres, en una.
// Cada bandera con su ritmo; el viento sopla en ráfagas.
import { hueShadeHex } from './pixel-light.js?v=537';

const kept = new Map();
function toneOf(color) {
  let t = kept.get(color);
  if (!t) kept.set(color, t = [0.5, 0.66, 0.82, 1, 1.16, 1.34].map(k => hueShadeHex(color, k)));
  return t;
}
// x, y: donde la tela toca el mástil (arriba); len, h: largo y alto en píxeles del dibujo; S: tamaño de un píxel en pantalla.
export function drawFlag(ctx, x, y, S, color, t, len = 9, h = 6, seed = 0, emblem = '#f2c94c') {
  const T = toneOf(color), gold = emblem && toneOf(emblem), gust = 0.7 + 0.3 * Math.sin(t * 0.5 + seed * 3), big = h >= 5, L = big ? len + 3 : len + 2;
  const wave = i => { const f = i / (L - 1); return Math.sin(t * 5.2 + seed * 7 - i * 0.75) * 1.7 * f * gust + f * 0.7; };   // la punta cae un poquito
  const put = (i, j, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x + i * S), Math.round(y + j * S), Math.ceil(S), Math.ceil(S)); };
  for (let i = 0; i < L; i++) {
    const dy = Math.round(wave(i)), k = Math.max(1, Math.min(4, Math.round(3 - (wave(i) - wave(i - 1)) * 2.4 - (i === 0 ? 1 : 0))));
    const from = big ? 0 : Math.floor(i / L * h / 2), to = big ? h : Math.max(from + 1, h - Math.floor(i / L * h / 2 + 0.5));
    const notch = big && i >= L - 3 ? i - (L - 3) + 1 : 0;                  // la escotadura de las dos puntas
    for (let j = from; j < to; j++) {
      if (notch && Math.abs(j - (h - 1) / 2) < notch * 0.8) continue;
      const star = gold && big && Math.abs(i - 4) + Math.abs(j - (h - 1) / 2) <= 1.5;
      put(i, j + dy, star ? gold[k] : T[Math.max(0, Math.min(5, j === from ? k + 1 : j === to - 1 ? k - 1 : k))]);
    }
  }
}
