// Banderas que flamean: la tela se dibuja aparte del edificio, columna por columna, con una onda que corre desde el
// mástil hasta la punta (más amplia en la punta) y la luz según la pendiente de cada columna (la cara que mira arriba,
// más clara; la que mira abajo, en sombra). Cada bandera con su ritmo; el viento sopla en ráfagas.
const mixHex = (a, b, k) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`; };
const tones = new Map();
function toneOf(color) {
  let t = tones.get(color);
  if (!t) tones.set(color, t = [mixHex(color, '#000000', 0.4), mixHex(color, '#000000', 0.2), color, mixHex(color, '#ffffff', 0.22), mixHex(color, '#ffffff', 0.4)]);
  return t;
}
// x, y: donde la tela toca el mástil (arriba); len, h: largo y alto en píxeles del dibujo; S: tamaño de un píxel en pantalla.
export function drawFlag(ctx, x, y, S, color, t, len = 9, h = 6, seed = 0, emblem = '#f2c94c') {
  const T = toneOf(color), gust = 0.7 + 0.3 * Math.sin(t * 0.5 + seed * 3);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    const f = i / (len - 1), off = Math.sin(t * 5.2 + seed * 7 - i * 0.75) * 1.6 * f * gust + f * 0.6;   // la punta cae un poquito
    const dy = Math.round(off), slope = off - prev; prev = off;
    const k = Math.max(0, Math.min(4, Math.round(2 - slope * 2.2 + (i === 0 ? 0.4 : 0))));
    const hh = Math.max(2, h - Math.round(f * 1.2 * (1 - gust * 0.4)));    // la punta, un poco más angosta
    ctx.fillStyle = T[k]; ctx.fillRect(Math.round(x + i * S), Math.round(y + dy * S), Math.ceil(S), Math.ceil(hh * S));
    ctx.fillStyle = T[Math.max(0, k - 1)]; ctx.fillRect(Math.round(x + i * S), Math.round(y + (dy + hh - 1) * S), Math.ceil(S), Math.ceil(S));   // el borde de abajo, en sombra
    if (emblem && h >= 5 && i >= Math.floor(len * 0.35) && i < Math.floor(len * 0.35) + 3) { ctx.fillStyle = emblem; ctx.fillRect(Math.round(x + i * S), Math.round(y + (dy + 2) * S), Math.ceil(S), Math.ceil(2 * S)); }
  }
}
