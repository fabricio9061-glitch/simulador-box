// Los que se queman: llamas del mismo grano que el cuerpo, humo negro, brasas, y el pelo que se va chamuscando.
// · Las llamas son lenguas sueltas, con el punto del mismo tamaño que el del animal. Las altas van detrás; las de adelante
//   son bajas y dejan ver quién es.
// · Lo chamuscado se pinta sobre el cuadro del animal, en manchones que se juntan: primero unas partes, al final todo.
//   Sobre la lava amarilla es lo que más se nota, porque el cuerpo se pone negro.
import { vnoise } from './noise.js';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';

const FRAMES = 8, VARIANTS = 6, LEVELS = 6, SIDE = 96;

// ---- lo chamuscado ----
// Un cuadro de manchones por nivel (1 a 6): carbón, borde tostado y alguna brasa en las grietas.
const coats = [];
function coat(n) {
  if (coats[n]) return coats[n];
  const c = document.createElement('canvas'); c.width = c.height = SIDE;
  const x = c.getContext('2d'), img = x.createImageData(SIDE, SIDE), d = img.data, k = n / LEVELS;
  for (let py = 0; py < SIDE; py++) for (let px = 0; px < SIDE; px++) {
    const v = vnoise(px / 5, py / 4, 61) * 0.7 + vnoise(px / 2, py / 2, 62) * 0.3, on = k * 1.25 - v;
    if (on < -0.08) continue;
    const crack = n > 2 && Math.abs(vnoise(px / 4, py / 4, 63) - 0.5) < 0.014 && hash(px, py, 64) < 0.6;
    const [r, g, b, a] = on < 0.04 ? [92, 54, 34, 150] : crack ? [226, 92, 36, 255] : [30, 24, 28, 205];
    const o = (py * SIDE + px) * 4; d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = a;
  }
  x.putImageData(img, 0, 0);
  return coats[n] = c;
}
// El mismo cuadro, chamuscado. Se repinta siempre en el lienzo de cada uno (la placa se entera sola).
const skins = new WeakMap();
export function charred(img, k, seed = 0) {
  const n = Math.min(LEVELS, Math.ceil(k * LEVELS));
  if (n <= 0) return img;
  let c = skins.get(img);
  if (!c) skins.set(img, c = document.createElement('canvas'));
  if (c.width !== img.width || c.height !== img.height) { c.width = img.width; c.height = img.height; }
  const x = c.getContext('2d'), q = Math.floor(seed * 7) % 4;
  x.globalCompositeOperation = 'copy'; x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'source-atop';
  for (let a = -q * 9; a < c.width; a += SIDE) for (let b = -q * 7; b < c.height; b += SIDE) x.drawImage(coat(n), a, b);
  return c;
}

// ---- las llamas ----
// Una lengua de h puntos de alto: nace angosta, se ensancha y se afina torciéndose. Del centro claro al borde rojo oscuro:
// más roja que la del incendio, porque sobre la lava amarilla la otra se pierde.
const RED = [[0.74, 255, 240, 170], [0.56, 255, 204, 80], [0.38, 255, 146, 42], [0.22, 236, 84, 28], [0.1, 188, 38, 28], [0, 112, 22, 30]];
const tongues = new Map();
function tongue(f, v, h) {
  const key = (h * FRAMES + f) * VARIANTS + v;
  let c = tongues.get(key);
  if (c) return c;
  const hw = Math.max(1.3, h * 0.25), W = Math.ceil(hw * 4.2) | 1, H = h + 1, a = f / FRAMES * 6.283, ph = hash(v, h, 31) * 6.283, tall = h * (0.84 + 0.16 * Math.sin(a + ph * 2));
  c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H), d = img.data;
  for (let py = 0; py < H; py++) for (let px = 0; px < W; px++) {
    const u = (H - 0.5 - py) / tall;                                    // 0 en la base, 1 en la punta
    if (u >= 1) continue;
    const half = hw * (1 - u) ** 0.65 * (0.75 + 0.75 * Math.sin(Math.min(1, u * 1.9) * 3.14)), sway = Math.sin(a + ph - u * 4.4) * hw * 0.7 * u;
    const q = Math.abs(px + 0.5 - W / 2 - sway) / Math.max(0.5, half);
    if (q >= 1) continue;
    const heat = (1 - q * q) * (1 - u * 0.62) + (hash(px, py + f * 3, v + 50) - 0.5) * 0.08, [, r, g, b] = RED.find(z => heat > z[0]) ?? RED[5], o = (py * W + px) * 4;
    d[o] = r; d[o + 1] = g; d[o + 2] = b; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  tongues.set(key, c);
  return c;
}
// Una lengua apoyada en (x, y). u: píxeles de pantalla por punto.
function put(ctx, x, y, h, u, now, seed, k) {
  const f = Math.floor(now / 80 + hash(k, seed, 44) * FRAMES) % FRAMES, im = tongue(f, (k * 5 + seed) % VARIANTS, Math.min(44, Math.max(4, Math.round(h))));
  ctx.drawImage(im, Math.round(x - im.width * u / 2), Math.round(y - im.height * u), Math.ceil(im.width * u), Math.ceil(im.height * u));
}
// (x, y): los pies en la pantalla. w, h: el cuerpo, en puntos de tamaño u. seed: entero propio de cada uno.
export function flamesBehind(ctx, x, y, w, h, u, now, seed) {
  const n = Math.max(3, Math.round(w / 5));
  for (let k = 0; k < n; k++) {                                         // en hilera, más altas al medio: asoman por arriba del lomo
    const a = (k + 0.5) / n - 0.5 + (hash(k, seed, 70) - 0.5) * 0.08;
    put(ctx, x + a * w * u, y - h * (h > w ? 0.5 : 0.25) * u, Math.max(6, (h * 0.85 + 9) * (1.1 - Math.abs(a) * 0.7 + hash(k, seed, 73) * 0.45)), u, now, seed, k);
  }
}
export function flamesFront(ctx, x, y, w, h, u, now, seed) {
  const n = Math.max(2, Math.round(w / 6.5));
  for (let k = 0; k < n; k++) {                                         // unas en el lomo, otras abajo: dejan ver quién es
    const up = k & 1 ? 0.02 : 0.45 + hash(k, seed, 74) * 0.15;
    put(ctx, x + ((k + 0.5) / n - 0.5 + (hash(k, seed, 71) - 0.5) * 0.1) * w * 0.9 * u, y - h * up * u, Math.max(4, Math.min(h, w) * (0.42 + hash(k, seed, 72) * 0.3)), u, now, seed, k + 9);
  }
}
// El humo negro y las brasas, en el mundo (casillas). size: 0 a 1, según el cuerpo.
const last = new WeakMap();
export function burnSmoke(who, x, y, size, now) {
  if (now - (last.get(who) ?? 0) < 170) return;
  last.set(who, now);
  burst(x + (Math.random() - 0.5) * size, y - 0.3 - size * 0.5, Math.random() < 0.62 ? (size > 0.6 ? 'soot' : 'sootlet') : 'ember');
}
