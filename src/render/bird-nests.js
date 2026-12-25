// Nidos de las aves, con el grano de sus cuerpos (32 puntos por casilla): el de ramas del águila, el del buitre y el de la garza, palito
// por palito, y la copa de barro de la golondrina, bolita por bolita. Cada uno son dos dibujos: el de atrás (el hueco y el borde del
// fondo) va antes que las aves y el de adelante después, así quedan metidas adentro. Sin contorno negro: el borde es su propia sombra.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';

const TWIG = ['#33241e', '#4a3428', '#644832', '#80603f', '#9c7a50', '#b89866', '#d2b888'], GREY = ['#3a3432', '#524a44', '#6e645a', '#8a7f72', '#a69a8a', '#c0b6a4', '#d8d0c0'];
const LINING = ['#8a7440', '#a88e50', '#c6ac68', '#dfca8c', '#f0e2b4'], MUD = ['#3c2c26', '#533e32', '#6c5240', '#876a50', '#a38464', '#bd9f7c', '#d4ba98'], DOWN = '#f4efe4', EGG = ['#7ea8a8', '#a4cac4', '#cfe6dc'];
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const KIND = {                                                              // medio ancho, medio alto de la boca, cuánto cuelga, palitos
  eagle: { rx: 17, ry: 4.6, deep: 9, n: 190, pal: TWIG, lining: 46 },
  heron: { rx: 13, ry: 3.6, deep: 5.5, n: 105, pal: TWIG, lining: 20 },
  vulture: { rx: 16, ry: 4.4, deep: 3.4, n: 90, pal: GREY, lining: 16 },
};
const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); return [c, (X, Y, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), 1, 1); }, x]; };

function twigs(kind, sd, eggs) {
  const { rx, ry, deep, n, pal, lining } = KIND[kind], w = Math.ceil(rx * 2 + 14), h = Math.ceil(ry * 2 + deep + 12), cx = w / 2, cy = ry + 6, r = (i, k) => hash(i, k, sd);
  const [back, B] = sheet(w, h), [front, F] = sheet(w, h);
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {                 // la sombra que tira sobre las hojas, y el hueco
    const u = (X + 0.5 - cx) / rx, v = (Y + 0.5 - cy) / ry, s = Math.hypot(u / 1.02, (Y + 0.5 - cy - deep * 0.75) / (deep * 0.75 + 2));
    if (s < 1) B(X, Y, `rgba(20,26,22,${s > 0.82 ? 0.18 : 0.34})`);
    if (Math.hypot(u, v) < 0.9) B(X, Y, pal[v < -0.35 ? 1 : v < 0.2 ? 0 : 1]);
  }
  // un palito: sigue la vuelta del nido, algo torcido, y clarea en la punta que da la luz
  const stick = (dot, a, q, y0, len, tilt, t0) => {
    let lx = null, ly = null; const dir = Math.cos(a) > 0 ? -1 : 1;
    for (let k = 0; k < len; k++) {
      const b = a + dir * (k - len / 2) / (rx * 0.92) * (Math.sin(a) > 0 ? 1 : -1), X = Math.round(cx + Math.cos(b) * rx * q), Y = Math.round(cy + Math.sin(b) * ry * q + y0 + (k - len / 2) * tilt);
      if (X === lx && Y === ly) continue; lx = X; ly = Y;
      const t = t0 - Math.cos(b) * 1.1 + (k === 0 ? 0.9 : k > len - 2 ? -0.7 : 0);
      dot(X, Y, pal[clamp(Math.round(t), 0, 6)]);
      if (t0 > 3.4 && k > 0 && k < len - 1 && Y + 1 < h) dot(X, Y + 1, pal[clamp(Math.round(t - 2.1), 0, 6)]);         // los de arriba son gruesos: su sombra abajo
    }
  };
  for (let i = 0; i < n * 0.3; i++) stick(B, Math.PI + 0.25 + r(i, 1) * (Math.PI - 0.5), 0.86 + r(i, 2) * 0.22, -r(i, 3) * 1.6, 5 + r(i, 4) * 7, (r(i, 5) - 0.5) * 0.4, 2.2 + r(i, 6) * 1.8);
  for (let i = 0; i < lining; i++) {                                        // el forro: pasto seco y plumón, bien adentro
    const a = r(i, 11) * 6.283, q = 0.45 + r(i, 12) * 0.38, len = 2 + r(i, 13) * 4;
    for (let k = 0; k < len; k++) { const b = a + k / (rx * q); B(cx + Math.cos(b) * rx * q, cy + 0.4 + Math.sin(b) * ry * q, LINING[clamp(Math.round(1.2 + r(i, 14) * 2 + (Math.sin(b) > 0 ? 0.7 : -0.7)), 0, 4)]); }
  }
  for (let e = 0; e < eggs; e++) for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (!((i === 0 || i === 3) && (j === 0 || j === 3))) B(cx - 7 + e * 4.6 + i, cy - 2 + (e & 1) + j, EGG[clamp(2 - ((i + j) >> 1), 0, 2)]);
  // la panza: de abajo para arriba, los de arriba tapan a los de abajo
  const all = Array.from({ length: Math.round(n * 0.75) }, (_, i) => [r(i, 21), i]).sort((a, b) => b[0] - a[0]);
  for (let Y = Math.floor(cy); Y < h; Y++) for (let X = 0; X < w; X++) { const u = Math.abs(X + 0.5 - cx) / rx; if (u >= 0.95) continue; const top = cy + ry * Math.sqrt(1 - u * u), low = top + deep * (1 - u ** 2.4) * 0.86 + (vnoise(X / 2, 3, sd) - 0.5) * 2; if (Y > top - 1 && Y < low) F(X, Y, pal[Y > low - 2 ? 0 : 1]); }
  for (const [d, i] of all) { const a = 0.12 + r(i, 22) * (Math.PI - 0.24); stick(F, a, 1.02 - d * d * 0.32, d * deep * Math.sin(a) ** 0.6, 5 + r(i, 23) * 9, (r(i, 24) - 0.5) * 0.5, 4.1 - d * 2.6 + (r(i, 25) - 0.5) * 1.8); }
  for (let i = 0; i < 9 + rx * 0.4; i++) {                                  // las puntas que asoman para afuera
    const left = r(i, 31) < 0.5 ? -1 : 1, a = 0.15 + r(i, 32) * 1.1, X = cx + left * Math.cos(a) * rx * 0.95, Y = cy + Math.sin(a) * (ry + deep * 0.5), len = 3 + r(i, 33) * 4, up = (r(i, 34) - 0.62) * 1.1;
    for (let k = 0; k < len; k++) F(X + left * k, Y + up * k, pal[clamp(Math.round(3.6 - left - k * 0.2 + r(i, 35)), 0, 6)]);
  }
  for (let i = 0; i < 4; i++) { const a = 0.5 + r(i, 41) * 2.1, X = cx + Math.cos(a) * rx * 0.93, Y = cy + Math.sin(a) * ry * 0.93 - 1; F(X, Y, DOWN); if (i & 1) F(X + 1, Y - 1, DOWN); else F(X + 1, Y, LINING[4]); }   // plumón enganchado en el borde
  return { back, front, ax: cx, ay: cy };
}
// La copa de barro: pegada por atrás, con las bolitas que trajo de a una en el pico, más secas y claras arriba; el borde es lo más nuevo.
function mud(sd) {
  const w = 28, h = 20, cx = 14, cy = 6, RX = 10.4, RY = 2.7, D = 9.4, r = (i, k) => hash(i, k, sd), [back, B] = sheet(w, h), [front, F] = sheet(w, h);
  const cell = (x, y) => {                                                  // en qué bolita cae el punto y en qué lado de ella
    let best = 9, at = null; const gy = Math.floor(y / 2.3);
    for (let j = gy - 1; j <= gy + 1; j++) { const gx = Math.floor((x + (j & 1) * 1.6) / 3.2); for (let i = gx - 1; i <= gx + 1; i++) { const px = (i + 0.5 + (hash(i, j, sd) - 0.5) * 0.7) * 3.2 - (j & 1) * 1.6, py = (j + 0.5 + (hash(i, j, sd + 1) - 0.5) * 0.6) * 2.3, d = Math.hypot(x - px, (y - py) * 1.3); if (d < best) { best = d; at = [i, j, x - px, y - py]; } } }
    return [best, ...at];
  };
  for (let Y = 0; Y < h; Y++) for (let X = 0; X < w; X++) {
    const x = X + 0.5 - cx, y = Y + 0.5 - cy, u = x / RX, q = Math.hypot(u, y / RY), wob = (vnoise(X / 2.2, Y / 2.2, sd + 4) - 0.5) * 0.22;
    const shade = Math.hypot(x / (RX + 2), (y - 3) / (D + 0.5)); if (shade < 1 && y > -2) B(X, Y, `rgba(24,18,20,${shade > 0.86 ? 0.14 : 0.3})`);   // la sombra contra la pared
    const [d, i, j, dx, dy] = cell(X, Y), lump = (hash(i, j, sd + 2) - 0.5) * 1.5 - (dx * 0.55 + dy * 0.8) - (d > 1.55 ? 0.7 : 0);
    if (q < 1.06 + wob) {
      if (q < 0.76) B(X, Y, y < -0.6 ? MUD[1] : MUD[0]); else (y > 0 ? F : B)(X, Y, MUD[clamp(Math.round(4.5 + lump * 0.8 - u), 1, 6)]);
      if (y <= 0 || q < 0.76) continue;
    }
    if (y < 0 || Math.abs(u) > 1 + wob) continue;
    const low = D * Math.sqrt(Math.max(0, 1 - Math.abs(u) ** 2.1)) * (1 + wob); if (y > low || q < 1) continue;
    const e = y / D; F(X, Y, MUD[clamp(Math.round(4.1 - u * 1.3 - e * 2.1 + lump - (low - y < 1.2 ? 0.9 : 0)), 0, 6)]);
  }
  for (let i = 0; i < 6; i++) {                                             // pajitas metidas en el barro, y un par de plumas en la boca
    const a = 0.4 + r(i, 5) * 2.3, X = cx + Math.cos(a) * RX * 0.85, Y = cy + 1.5 + r(i, 6) * 5 * Math.sin(a), len = 2 + r(i, 7) * 3, s = r(i, 8) < 0.5 ? -1 : 1;
    for (let k = 0; k < len; k++) F(X + s * k * 0.8, Y + k * 0.6, LINING[clamp(3 - k + (i & 1), 0, 4)]);
  }
  B(cx - 5, cy - 1, DOWN); B(cx - 4, cy - 2, DOWN); B(cx - 6, cy - 2, DOWN); B(cx + 4, cy - 1, LINING[3]); B(cx + 5, cy - 2, LINING[3]); B(cx + 6, cy - 2, LINING[4]);
  return { back, front, ax: cx, ay: cy };
}

const kept = new Map();
const art = (kind, sd, eggs) => { const key = `${kind}${sd}${eggs}`; if (!kept.has(key)) kept.set(key, kind === 'swallow' ? mud(sd) : twigs(kind, sd, eggs)); return kept.get(key); };

// Los nidos que hay ahora: [clase, x, y (en casillas, ya con la altura), número del dibujo, huevos]. El águila y el buitre vuelven siempre
// al mismo; la garza lo arma para criar. Se rehace cada tanto: no cambia de un cuadro al otro.
let list = [], listOf = null, listAt = -1;
function here(grid, middle) {
  const now = grid.tickNow ?? 0; if (listOf === grid && now >= listAt && now - listAt < 20) return list;
  const by = new Map();
  for (const c of grid.critters ?? []) {
    if (c.gone || !KIND[c.k] || c.home == null || c.home < 0 || (c.k === 'heron' && !c.eggs && !(c.young && c.nest))) continue;
    if (c.k !== 'vulture' && !grid.tree[c.home]) continue;
    const key = c.k + c.home, o = by.get(key); if (o) { o[4] ||= c.eggs?.n ?? 0; continue; }
    by.set(key, [c.k, ...middle(grid, c.k, c.home), c.home % 5, c.eggs?.n ?? 0]);
  }
  listOf = grid; listAt = now; return (list = [...by.values()]);
}
// front: el borde de adelante, que se dibuja después de las aves. middle(grid, clase, casilla) dice dónde se posan.
export function drawBirdNests(ctx, grid, cam, vw, vh, front, middle) {
  const t = TILE * cam.z, s = t / 32, put = (kind, X, Y, sd, eggs) => {
    const x = cam.x + X * t, y = cam.y + Y * t; if (x < -60 * s || y < -60 * s || x > vw + 60 * s || y > vh + 60 * s) return;
    const a = art(kind, sd, eggs), img = front ? a.front : a.back; ctx.drawImage(img, Math.round(x - a.ax * s), Math.round(y - a.ay * s), Math.ceil(img.width * s), Math.ceil(img.height * s));
  };
  for (const [kind, X, Y, sd, eggs] of here(grid, middle)) put(kind, X, Y, sd, eggs);
  for (const n of grid.swallowNests ?? []) if (n.built && !n.gone) put('swallow', n.x, n.y - n.z - 1 / 32, Math.floor(hash(Math.floor(n.x * 7), Math.floor(n.y * 7), 3) * 5), 0);
}
