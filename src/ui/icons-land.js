// Íconos de Terreno y de Ver, 40x40, con el mismo arte que el mapa: un terrón cortado de la isla con su pasto, su roca o su agua, y los
// árboles y la casa de verdad en chiquito. Sin contorno negro: el borde es la sombra de cada cosa.
import { readPixels } from '../render/read-pixels.js';
import { vnoise } from '../render/noise.js';
import { hash } from '../core/rng.js';
import { half, treeFrame, termiteFrame } from '../render/plants.js?v=879';
import { houseFrame } from '../render/houses.js?v=879';
import { GOD_ART } from './icons-god.js?v=879';
import { NATURE } from '../data/nature-kinds.js?v=879';
import { NATURE_ART } from './icons-nature.js?v=879';

const N = 40, hx = s => s.split(' ').map(c => '#' + c);
const GRASS = hx('3c7a3a 4f963f 62a845 6fb04a 86c258 a3d46c'), SAND = hx('a8874e c4a765 d9bf7c e8d58a f2e4a4 faf1c4'), EARTH = hx('3e2a28 543a2e 6e4e38 8a6646 a68258 c09c6c');
const EDGE = hx('46587a'), ROCK = hx('2b2935 3a3844 4e4c57 66646c 817e82 9d9896 bab4ac'), WATER = hx('1e4a72 245882 2c6993 367ca0 4690aa 80b8ac'), GOLD = hx('8a5626 b27a28 d49a30 ecbb42 f8d766 fff0a8'), LAVA = hx('8e2a24 c8442a ee7a2e fbb040 fde07a fff6cc');
const WHEAT = hx('8a6428 b0843a cfa048 e4bc5c f2d47c'), WOOD = hx('4e3428 6e4a34 8e6444 ac8058 c89c70'), GLASS = hx('6f94a8 9cc0cc c8e0e2 eef8f4'), FUR = hx('4a3028 684434 885c40 a87850 c49668'), SCENT = hx('7a4aa0 a06ac4 c89ae4'), PAPER = hx('8e9ec2 c4cede eef0ec ffffff');
const BLOOM = hx('be7e8e d89aac ecb6c6 f8d4de');
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

class Pic {
  constructor() { this.c = document.createElement('canvas'); this.c.width = this.c.height = N; this.x = this.c.getContext('2d'); this.x.imageSmoothingEnabled = false; }
  dot(x, y, pal, t) { if (x < 0 || y < 0 || x >= N || y >= N) return; this.x.fillStyle = pal[clamp(Math.round(t), 0, pal.length - 1)]; this.x.fillRect(x, y, 1, 1); }
  each(f) { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const r = f(x, y); if (r) this.dot(x, y, r[0], r[1]); } }
  put(img, x, y) { this.x.drawImage(img, Math.round(x), Math.round(y)); }
}
// El terrón: arriba el suelo, adelante la tierra cortada. top(x, y, u, v) puede cambiar lo que hay arriba.
function clod(p, pal = GRASS, { cy = 27, ry = 7.5, deep = 5, side = EARTH, top = null } = {}) {
  p.each((x, y) => {
    const u = (x + 0.5 - 20) / 18.5, e = 1 - u * u; if (e <= 0) return null;
    const lip = cy + ry * Math.sqrt(e), v = (y + 0.5 - cy) / ry, bot = lip + deep * Math.min(1, e * 2.2) + (vnoise(x / 2.6, 3, 5) - 0.5) * 3;
    if (y + 0.5 > lip) return y + 0.5 < bot ? [side, 3.4 - u * 1.1 - (y - lip) * 0.45 + (vnoise(x / 2, y / 1.6, 7) - 0.5) * 2 - (y - lip < 1.2 ? 1.3 : 0)] : null;
    if (u * u + v * v > 1) return null;
    return top?.(x, y, u, v) ?? [pal, 2.9 - u * 0.5 + (vnoise(x / 4, y / 2.5, 9) - 0.5) * 3 + (u * u + v * v > 0.8 && u < 0 && v < 0.2 ? 0.9 : 0)];
  });
}
// Un cerro de roca: paredón con grietas y lajas arriba. peak: cuánto se afina.
function hill(p, cx, base, w, h, { peak = 0.8, pal = ROCK, crater = 0 } = {}) {
  p.each((x, y) => {
    const u = (x + 0.5 - cx) / w, foot = base + 3 * Math.sqrt(Math.max(0, 1 - u * u)), top = base - h * (1 - Math.abs(u) ** peak) + (vnoise(x / 2.4, 1, 21) - 0.5) * 3.5;
    if (Math.abs(u) >= 1 || y > foot || y < Math.max(top, base - h + crater)) return null;
    const c = vnoise((x + (y - base) * u * 0.7) / 2.3, y / 9, 22), l = vnoise((x - 1 + (y - base) * u * 0.7) / 2.3, y / 9, 22), rim = y - Math.max(top, base - h + crater) < 1.3;
    return [pal, 3 + (c - l) * 7 - u * 1.5 + (rim ? 1.6 : 0) - (foot - y < 2 ? 0.9 : 0)];
  });
}
function arrow(p, cx, y, up) {                                              // flecha gorda y dorada, con su canto en sombra
  for (let j = 0; j < 13; j++) { const k = up ? j : 12 - j, w = k < 6 ? k : 2; for (let i = -w; i <= w; i++) p.dot(cx + i, y + j, GOLD, i === w || (up ? k === 12 : k === 0) || (k === 5 && Math.abs(i) > 2) ? 1 : i === -w ? 5 : i < 0 ? 4 : 3); }
}
function sun(p, cx, cy, r) {
  p.each((x, y) => {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    if (d < r) return [GOLD, 4.2 - (dx + dy) / r * 0.9];
    return d > r + 1.2 && d < r + 4.4 && Math.cos(a * 8) > 0.55 ? [GOLD, 3] : null;
  });
}
const puff = (p, cx, cy, r, pal, s) => p.each((x, y) => { const dx = (x + 0.5 - cx) / r, dy = (y + 0.5 - cy) / r, d = Math.hypot(dx, dy) + (vnoise(x / 2, y / 2, s) - 0.5) * 0.4; return d < 1 ? [pal, 2 - dx * 1.1 - dy * 1.3] : null; });
const cracks = (x, y) => { let a = 9, b = 9; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = Math.floor(x / 7) + i, Y = Math.floor(y / 5) + j, d = Math.hypot((X + hash(X, Y, 31)) * 7 - x, ((Y + hash(X, Y, 32)) * 5 - y) * 1.5); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a < 1.1; };

const ART = {
  raise(p) { clod(p); hill(p, 20, 28, 15, 13, { peak: 1.7 }); arrow(p, 20, 0, true); },
  lower(p) {
    clod(p, GRASS, { top: (x, y, u, v) => { const r = Math.hypot(u / 0.72, v / 0.66) + (vnoise(x / 3, y / 2, 4) - 0.5) * 0.25; return r < 1 ? r > 0.82 || v < -0.3 && r > 0.6 ? [EARTH, v < 0 ? 1.4 : 4] : [WATER, 1 + r * 3.6 + (vnoise(x / 3, y / 1.2, 6) > 0.68 ? 1.4 : 0)] : null; } });
    arrow(p, 20, 6, false);
  },
  wet(p) { clod(p); [['oak', 'green0', 0, 9, -1], ['pine', 'green0', 1, 0, 3], ['oak', 'green1', 2, 21, 4], ['oak', 'green0', 3, 10, 9]].forEach(([s, l, v, x, y]) => p.put(tree(s, l, v), x + 3, y)); },
  cherry(p) { clod(p, GRASS, { top: (x, y) => (vnoise(x / 2.4, y / 1.8, 12) > 0.56 ? [BLOOM, 2 + (vnoise(x / 1.5, y, 13) - 0.5) * 3] : null) }); [['cherry', 'blossom', 0, 9, -1], ['cherry', 'blossom', 1, 0, 5], ['cherry', 'blossom', 2, 19, 6]].forEach(([s, l, v, x, y]) => p.put(tree(s, l, v), x + 3, y)); },
  jungle(p) {                                                               // una ceiba que asoma, un helecho gigante y un bananero
    clod(p, hx('1c4a3a 245c40 2c7348 3a8650 549c56 7cba64'));
    p.put(tree('ceiba', 'ceiba', 0), 7, -1); p.put(tree('fern', 'fern', 1), 0, 9); p.put(tree('banana', 'banana', 1), 22, 10);
  },
  savanna(p) {                                                              // pasto dorado, un baobab, una acacia y un termitero
    clod(p, hx('8a7a38 a8964a bba94f c9b95a dcc874 eedc94'));
    p.put(tree('acacia', 'acacia', 0), 17, -1); p.put(tree('baobab', 'baobab', 0), -1, 1); p.put(half(termiteFrame(0)), 21, 14);
  },
  frost(p) {                                                                // tierra helada con el manto encima, dos pinos nevados y un abedul pelado
    clod(p, hx('8e9ec2 b0bfdd cfdaed e6edf7 f1f6fc fbfdff'));
    p.put(tree('birch', 'bare', 1), 22, 2); p.put(tree('pine', 'pine*', 0), 2, -2); p.put(tree('pine', 'pine*', 1), 13, 7);
  },
  iceisle(p) {                                                              // un bloque de hielo entero, con dos picos y las paredes azules
    const S = hx('8e9ec2 b0bfdd cfdaed e6edf7 f6f9fd'), I = hx('4f8fbe 6fb0d6 93cbe6 b9e1f1 dcf2fa');
    clod(p, S, { side: I });
    for (const [cx, w, h, foot] of [[14, 9, 21, 24], [27, 7, 14, 25]]) p.each((x, y) => {
      const u = (x + 0.5 - cx) / w, top = foot - h * Math.max(0, 1 - Math.abs(u + 0.1) ** 0.85) + (vnoise(x / 2, cx, 19) - 0.5) * 3, base = foot + 2.4 * Math.sqrt(Math.max(0, 1 - u * u));
      if (Math.abs(u) >= 1 || y < top || y > base) return null;
      return u < -0.08 + (y - foot + 11) * 0.015 ? [S, 4 - (vnoise(x / 2, y / 2, 20) > 0.62 ? 1.4 : 0)] : [I, 2 + (vnoise(x / 1.6, y / 4, 21) - 0.5) * 3 + (y - top < 1.2 ? 2 : 0) - (base - y < 1.5 ? 1 : 0)];
    });
  },
  dry(p) {
    clod(p, SAND, { top: (x, y, u, v) => (cracks(x, y) ? [EARTH, 2.4] : null) }); p.put(tree('acacia', 'dry', 1), 3, 7); sun(p, 31, 8, 4);
  },
  desert(p) {                                                               // dos dunas con su cara en sombra, un cactus gigante y el sol
    const D = hx('96603c b87e4a cf9556 dca764 ecbf7c f8d898'), side = hx('6e4434 8a583c a87048 c08a58 d6a468');
    clod(p, D, { side, top: (x, y, u) => { const f = (y - 20 + (vnoise(x / 9, 2, 33) - 0.5) * 9 + u * 2) / 6.5, k = f - Math.floor(f); return [D, k < 0.68 ? 2.2 + k * 3 : k < 0.8 ? 5 : 0.6 + (k - 0.8) * 6]; } });
    sun(p, 32, 8, 4); p.put(tree('saguaro', 'saguaro', 0), 6, 4); p.put(tree('saguaro', 'saguaro', 3), 20, 11);
  },
  waste(p) {                                                                // ceniza partida con musgo, un pino seco, uno de varias puntas y setas
    const D = hx('56524a 6b675a 7c7767 8d8672 a09a84 b4ae96'), side = hx('3e3a3a 545048 6a6658 80796a 948d7a'), M = hx('5a5f2c 737a34 8f973e a8ae52 c2c66e');
    clod(p, D, { side, top: (x, y) => (vnoise(x / 4, y / 2.6, 91) > 0.62 ? [M, 2 + (vnoise(x / 1.6, y, 92) - 0.5) * 3] : cracks(x, y) ? [D, 0.6] : null) });
    p.put(tree('pine', 'rust', 1), -1, 0); p.put(tree('pine', 'forked', 0), 16, 5);
    for (const [x, y] of [[14, 31], [18, 33], [11, 34]]) { p.dot(x, y, WOOD, 4); p.dot(x, y - 1, WOOD, 4); for (let i = -1; i < 2; i++) p.dot(x + i, y - 2, LAVA, 1.4 - i * 0.6); }
  },
  volcano(p) { clod(p); hill(p, 20, 30, 18, 25, { peak: 0.85, crater: 8 }); crater(p); puff(p, 22, 5, 4.5, PAPER, 41); puff(p, 17, 8, 3, PAPER, 42); },
  erupt(p) {
    clod(p); hill(p, 20, 30, 18, 25, { peak: 0.85, crater: 8 }); crater(p);
    for (const [a, b, len] of [[0, 1.5, 19], [-3, -5, 12], [3, 6, 14]]) for (let j = 0; j < len; j++) { const cx = 20 + a + b * j / len * 1.4 + (vnoise(j / 3, a, 51) - 0.5) * 4, w = 1.3 + j / len; for (let i = Math.floor(cx - w); i <= cx + w; i++) p.dot(i, 13 + j, LAVA, 3.6 - Math.abs(i + 0.5 - cx) - j / len * 1.2); }
    for (let i = 0; i < 26; i++) { const a = -1.57 + (hash(i, 1, 52) - 0.5) * 1.9, d = 2 + hash(i, 2, 52) * 11, x = Math.round(20 + Math.cos(a) * d), y = Math.round(12 + Math.sin(a) * d); p.dot(x, y, LAVA, 5 - d / 3.4); if (d < 7) p.dot(x + 1, y, LAVA, 4 - d / 3.4); }
  },
  view(p) {                                                                 // un ojo, con el párpado y el iris del color del mar
    p.each((x, y) => {
      const u = (x + 0.5 - 20) / 17.5, lid = 10.5 * (1 - u * u), v = y + 0.5 - 20; if (Math.abs(u) >= 1 || Math.abs(v) > lid) return null;
      const d = Math.hypot(x + 0.5 - 20, v + 0.5);
      if (lid - Math.abs(v) < 1.8) return [WOOD, v < 0 ? 1 : 2.6];
      if (d < 3.2) return [ROCK, 0]; if (d < 7.4) return [WATER, d > 6.4 ? 0 : 2.4 + (x - 20) * 0.12 + v * 0.3 + (vnoise(x, y, 5) - 0.5)];
      return [PAPER, v < -lid * 0.45 ? 1 : 2.6 - u * 0.4];
    });
    p.x.fillStyle = '#ffffff'; p.x.fillRect(16, 15, 3, 3);
  },
  fit(p) {                                                                  // la isla entera, vista desde arriba
    p.each((x, y) => {
      const u = (x + 0.5 - 20) / 19, v = (y + 0.5 - 20) / 17, d = Math.hypot(u, v), land = 0.66 - Math.hypot(u, v * 1.05) + (vnoise(x / 5, y / 5, 63) - 0.5) * 0.5;
      if (d > 1) return null;
      if (land < 0) return land > -0.07 ? [WATER, 5] : [WATER, 4 + land * 9 + (vnoise(x / 4, y / 1.3, 6) > 0.74 ? 1 : 0)];
      if (land < 0.08) return [SAND, 3.4 - u]; const m = vnoise(x / 4, y / 4, 66);
      return m > 0.7 && land > 0.16 ? [ROCK, 3.5 + (vnoise(x / 1.6, y / 1.6, 8) - 0.5) * 5] : [GRASS, 2.8 + (vnoise(x / 1.9, y / 1.6, 64) - 0.5) * (m < 0.45 ? 5.5 : 2) - (m < 0.45 ? 1.2 : 0)];
    });
  },
  follow(p) {                                                               // una huella dentro del marco de la cámara
    clod(p);
    for (const [x, y, rx, ry] of [[20, 24, 6.4, 5.2], [11, 17, 2.6, 3.4], [17, 12, 2.7, 3.7], [23.5, 12, 2.7, 3.7], [29, 17, 2.6, 3.4]]) p.each((X, Y) => { const u = (X - x) / rx, v = (Y - y) / ry; return u * u + v * v < 1 ? [EARTH, 1.6 - u * 0.5 + v * 0.7] : null; });
    for (const [x, y, a, b] of [[2, 2, 1, 1], [37, 2, -1, 1], [2, 37, 1, -1], [37, 37, -1, -1]]) for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { p.dot(x + i * a, y + k * b, GOLD, 4 - k); p.dot(x + k * a, y + i * b, GOLD, 4 - k); }
  },
  farm(p) {                                                                 // tierra arada con surcos y tres hileras de trigo maduro
    clod(p, GRASS, { top: (x, y, u, v) => (Math.hypot(u / 0.88, v / 0.86) < 1 ? [EARTH, 2.2 + Math.sin(y * 1.9 + x * 0.12) * 1.1 + (hash(x, y, 61) - 0.5) * 0.9] : null) });
    for (const [y, x0, x1] of [[23, 9, 31], [28, 6, 34], [33, 10, 30]]) for (let x = x0; x <= x1; x += 2) {
      const h = 10 + Math.round(hash(x, y, 62) * 3), lean = hash(x, y, 63) > 0.6 ? 1 : 0;
      for (let j = 0; j < h; j++) { const ear = j > h - 6; p.dot(x + (j > h / 2 ? lean : 0), y - j, WHEAT, ear ? 4 - (j & 1) : 1 + j * 0.25); if (ear && j < h - 1) p.dot(x + 1 + lean, y - j, WHEAT, 2 + (j & 1)); }
    }
  },
  road(p) {                                                                 // un camino de piedras que cruza el pasto
    clod(p, GRASS, { top: (x, y, u, v) => { const m = u + v * 0.45 + (vnoise(y / 3, 2, 64) - 0.5) * 0.12; return Math.abs(m) < 0.36 ? cracks(x * 1.5, y * 1.5) ? [EARTH, 2] : [ROCK, 4.2 - m * 2 + (hash(x >> 2, y >> 1, 65) - 0.5) * 1.6] : null; } });
  },
  erase(p) {                                                                // una maza sobre los escombros
    clod(p); for (const [x, y, r, s] of [[11, 27, 5, 1], [19, 30, 4.4, 2], [27, 28, 5, 3], [16, 25, 3.6, 4]]) puff(p, x, y, r, ROCK, s + 90);
    for (let i = 0; i < 20; i++) for (let k = -1; k < 2; k++) p.dot(13 + i + k, 25 - i, WOOD, 3 - k * 1.2);
    p.each((x, y) => { const a = (x - 29 + (y - 8)) / 1.42, b = (x - 29 - (y - 8)) / 1.42; return Math.abs(a) < 8 && Math.abs(b) < 4.4 ? [ROCK, 4.4 - a * 0.22 - (b < -3 ? -1.2 : b > 2.8 ? 1.8 : 0) - (Math.abs(a) > 6.6 ? 0.8 : 0)] : null; });
  },
  home(p) { clod(p); p.put(half(houseFrame(1)), 4, 3); for (let i = 0; i < 7; i++) { p.dot(28 + i, 32 - (i >> 2), WHEAT, 2 + i % 3); p.dot(28 + i, 31 - (i >> 2) - (i & 1), WHEAT, 4); } },
  plans(p) {                                                                // una choza trazada, transparente, como se ve en el mapa
    clod(p); p.x.globalAlpha = 0.6; p.put(half(houseFrame(1)), 4, 3); p.x.globalAlpha = 1;
    for (let i = 0; i < 30; i++) if (i % 5 < 3) for (const [x, y] of [[5 + i, 5], [5 + i, 34], [5, 5 + i], [34, 5 + i]]) for (const k of [0, 1]) p.dot(x + (x === 5 || x === 34 ? k * (x === 5 ? 1 : -1) : 0), y + (y === 5 || y === 34 ? k * (y === 5 ? 1 : -1) : 0), GOLD, 4 - k);
  },
  jobs(p) {                                                                 // un hacha y un pico cruzados sobre el pasto
    clod(p);
    const IRON = hx('4e5870 6c778e 929db0 c2cad4 eef2f4'), seg = (x, y, x0, y0, x1, y1) => { const dx = x1 - x0, dy = y1 - y0, k = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(x - x0 - dx * k, y - y0 - dy * k); };
    for (const s of [1, -1]) p.each((x, y) => {
      const u = (x + 0.5 - 20) * s, v = y + 0.5, h = seg(u, v, -10, 31, 9, 6);
      if (s > 0) { const a = Math.hypot(u - 13, v - 12), b = Math.hypot(u - 4.5, v - 4.5); if (a < 7.4 && b > 5.2 && u + (v - 9) * 0.4 > 7) return [IRON, 3.4 - a * 0.12 - (v - 9) * 0.14 + (a > 6.2 ? 1.2 : 0)]; }
      else { const a = Math.hypot(u - 2, v - 17); if (a > 11.2 && a < 14.4 && u > -3 && v < 21 && u > v - 18) return [IRON, 3.6 - (a - 11) * 0.7 - (u - 6) * 0.08]; }
      return h < 1.7 ? [WOOD, 3 - (u + v - 21) * 0.15 + (h > 1 ? -1 : 0.4)] : null;
    });
  },
  asks(p) {                                                                 // una casa y, arriba, el globo de lo que les pedís: una espiga
    clod(p); p.put(half(houseFrame(1)), -2, 8);
    p.each((x, y) => {
      const u = (x + 0.5 - 26) / 13, v = (y + 0.5 - 12) / 10.5, d = Math.abs(u) ** 2.6 + Math.abs(v) ** 2.6;
      if (d < 1) return [PAPER, 4.2 - v * 0.7 - (d > 0.74 ? 1.8 : 0)];
      return y >= 20 && y < 27 && x >= 18 + (y - 20) * 0.2 && x < 25 - (y - 20) * 0.9 ? [PAPER, 2.4] : null;
    });
    for (let j = 0; j < 14; j++) p.dot(26, 6 + j, WHEAT, 1);
    for (let k = 0; k < 4; k++) for (const s of [-1, 1]) for (const [a, b, t] of [[1, 0, 3], [2, -1, 4], [2, 0, 2], [3, -1, 3], [3, -2, 4]]) p.dot(26 + s * a, 7 + k * 3 + b, WHEAT, t - (s > 0 ? 1 : 0));
    for (const [a, b] of [[0, 3], [0, 4], [1, 4], [0, 5]]) p.dot(26 + a, b, WHEAT, 4);
  },
  gov(p) {                                                                  // una corona grande sobre el pasto
    clod(p); p.each((x, y) => {
      const u = x + 0.5 - 20, a = Math.abs(u), v = y + 0.5; if (v > 21 && v < 28 && a < 13) return Math.hypot(a - (a > 5 ? 9 : 0), v - 24.5) < 1.9 ? [a > 5 ? hx('1c2f5e 3262b4 66a0ea') : hx('8a2c32 c4473d f09a7c'), 2.6 - (v - 23.5) * 0.7] : [GOLD, 3.6 - u * 0.09 - (v > 26.5 ? 1.5 : 0) + (v < 22 ? 1 : 0)];
      for (const [c, t] of [[0, 4], [-10.5, 8], [10.5, 8]]) if (Math.hypot(u - c, v - t) < 2.3) return [GOLD, 4.8 - (u - c + v - t) * 0.4];
      if (v <= 21 && v > 5 && a < 13) { const peak = Math.max(1 - a / 5.6, 1 - Math.abs(a - 10.8) / 5.4) * 15; if (v > 21.5 - Math.max(2, peak)) return [GOLD, 3.9 - u * 0.1 - (21 - v) * 0.02]; } return null;
    });
  },
  econ(p) {                                                                 // tres pilas de monedas
    clod(p); for (const [cx, n, base] of [[11, 4, 29], [29, 3, 29], [20, 7, 33]]) for (let k = 0; k < n; k++) p.each((x, y) => {
      const u = (x + 0.5 - cx) / 7.2, t = base - k * 3.4, e = 1 - u * u; if (e <= 0) return null; const r = 2.7 * Math.sqrt(e), v = y + 0.5 - t;
      if (Math.abs(v) < r) return [GOLD, k === n - 1 ? (Math.hypot(u, v / 2.7) > 0.72 ? 4.8 : 3.4) : 4]; return v >= r && v < r + 3 ? [GOLD, 2.3 - u * 1.3 - (v > r + 2 ? 1 : 0)] : null;
    });
  },
  faith(p) {                                                                // un altar de piedra con una luz arriba
    clod(p); p.each((x, y) => {
      const u = x + 0.5 - 20, v = y + 0.5, a = Math.abs(u), s = Math.hypot(u, v - 9), k = Math.atan2(v - 9, u); if (s < 3.4) return [GOLD, 5 - s * 0.3]; if (s < 8.5 && Math.abs(Math.cos(k * 4)) > 0.9 && s > 4.6) return [GOLD, 3.6 - (s - 5) * 0.3];
      if (v > 18 && v < 22 && a < 12) return [ROCK, 5.6 - (v - 18) * 0.7 - u * 0.05]; if (v >= 22 && v < 31 && a < 8.5) return [ROCK, 3.6 - u * 0.12 - ((Math.floor(v) === 26) || Math.abs(u - (v < 26 ? 1 : -3)) < 0.6 ? 1.8 : 0)];
      return v >= 31 && v < 34 && a < 11 ? [ROCK, 4.4 - (v - 31) * 0.9 - u * 0.06] : null;
    });
  },
  pray(p) {                                                                 // alguien de rodillas con las manos juntas, bajo una luz que baja
    clod(p); const SKIN = hx('7a4630 a8664a cf8c66 e6ab84 f4c8a4'), CLOTH = hx('24355e 31497e 4062a0 5680c0 7ea4da'), HAIR = hx('2e1c14 4a2e20 6a4430');
    p.each((x, y) => { const u = Math.abs(x + 0.5 - 21), r = 4 + y * 0.34; return y < 30 && u < r && (x + y) % 2 === 0 ? [GOLD, 4.6 - y * 0.05 - u / r] : null; });
    p.each((x, y) => {
      const X = x + 0.5, Y = y + 0.5, h = Math.hypot(X - 18, Y - 11.5); if (h < 5) return X < 17.2 - (Y - 10) * 0.25 || Y < 9 ? [HAIR, 2 - (X - 14) * 0.15] : [SKIN, 3.6 - (Y - 9) * 0.25];
      if (Y > 16 && Y < 28 && X > 12.5 - (Y - 16) * 0.12 && X < 21.5 + (Y - 16) * 0.1) { if (Math.abs(Y - 19.5 + (X - 16) * 0.35) < 1.7 && X > 15) return [CLOTH, 4]; return [CLOTH, 2.9 - (X - 17) * 0.2]; }
      if (Math.abs(X - 24.3) < 1.5 && Y > 12.5 && Y < 18.6) return [SKIN, 3.7 - (X - 23) * 0.5]; if (X > 21 && X < 25.5 && Y > 16 && Y < 19) return [CLOTH, 3.4];
      return Y >= 28 && Y < 32 && X > 9.5 && X < 26 ? [CLOTH, 1.8 - (Y - 28) * 0.4 + (X > 22 ? 0.8 : 0)] : null;
    });
  },
  news(p) {                                                                 // dos globos de charla
    clod(p); const B = hx('1c2f5e 27488c 3262b4 3d7bd9 66a0ea 9cc8f6');
    for (const [cx, cy, rx, ry, dir, pal, ink] of [[25, 11, 13, 9, 1, B, PAPER], [15, 20, 13, 9, -1, PAPER, ROCK]]) p.each((x, y) => {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry, d = Math.abs(u) ** 2.8 + Math.abs(v) ** 2.8; if (d < 1) { const X = x - cx, Y = y - cy; if (d < 0.6 && (Y === -3 || Y === 0 && X < 6 || Y === 3 && X < 2)) return [ink, ink === PAPER ? 4 : 1]; return [pal, 3.9 - v * 0.8 - (d > 0.76 ? 1.5 : 0)]; }
      const t = y - (cy + ry - 2); return t >= 0 && t < 7 && Math.abs(x + 0.5 - cx - dir * (5 + t * 0.5)) < 3.4 - t * 0.5 ? [pal, 2.6] : null;
    });
  },
  chief(p) {                                                                // un casco con penacho rojo y una espada clavada
    clod(p); const IRON = hx('4e5870 6c778e 929db0 c2cad4 eef2f4'), RED = hx('5e1f2a 8a2c32 b03c38 c4473d dc6a54 f09a7c');
    p.each((x, y) => { const u = x + 0.5 - 33, v = y + 0.5; if (v > 2 && v < 9 && Math.abs(u) < 1.3) return [WOOD, 3]; if (v >= 9 && v < 11.5 && Math.abs(u) < 4.5) return [GOLD, 3.6 - u * 0.3]; return v >= 11.5 && v < 31 && Math.abs(u) < 1.9 ? [IRON, u < 0 ? 4 : 2] : null; });
    p.each((x, y) => {
      const u = x + 0.5 - 16, v = y + 0.5, a = Math.abs(u), d = Math.hypot(u / 11, (v - 19) / 11.5); if (Math.hypot(u / 7, (v - 7) / 5.5) < 1 && v < 10) return [RED, 3.6 - u * 0.2 - (v > 8 ? 1 : 0)];
      if (v > 17 && v < 20 && a < 11.6) return [GOLD, 3.8 - u * 0.12]; if (v < 19 ? d < 1 : a < 11 && v < 32 && !(a > 9 && v > 29)) { if (v > 21 && v < 25 && a > 2 && a < 8 || v >= 25 && a < 1.6) return [ROCK, 0]; return [IRON, 3.2 - u * 0.17 + (a < 1 ? 1 : 0)]; } return null;
    });
  },
  borders(p) {                                                              // dos reinos en el mismo terrón, cada uno con su borde de color, y un mojón en el medio
    const A = hx('5e1f2a 8a2c32 b03c38 c4473d dc6a54 f09a7c'), B = hx('1c2f5e 27488c 3262b4 3d7bd9 66a0ea 9cc8f6');
    clod(p, GRASS, { top: (x, y, u, v) => { const m = u - 0.02 + Math.sin(y / 2.4) * 0.07, edge = Math.min(Math.abs(m), (1 - Math.hypot(u, v)) * 0.9); return edge < 0.05 ? null : edge < 0.2 ? [m < 0 ? A : B, 4.2] : edge < 0.3 ? [m < 0 ? A : B, 2.2] : null; } });
    for (let j = 0; j < 20; j++) { p.dot(20, 5 + j, WOOD, 3); p.dot(21, 5 + j, WOOD, 1); }
    for (const [d, pal, y] of [[-1, A, 5], [1, B, 7]]) for (let i = 0; i < 11; i++) { const wave = Math.round(Math.sin(i * 0.62) * 1.2); for (let j = 0; j < 8; j++) if (i < 9 || Math.abs(j - 3.5) > (i - 8) * 1.3) p.dot(d > 0 ? 22 + i : 19 - i, y + j + wave, pal, 3.2 + Math.cos(i * 0.62) * 1.1 + (j === 0 ? 1 : j === 7 ? -1.4 : 0)); }
  },
  routes(p) {                                                               // un camino de puntitos con los colores de dos pueblos, y el saco del comerciante
    clod(p); const A = hx('5e1f2a 8a2c32 b03c38 c4473d dc6a54 f09a7c'), B = hx('1c2f5e 27488c 3262b4 3d7bd9 66a0ea 9cc8f6');
    [[4, 25], [10, 28], [16, 26], [22, 28], [28, 25], [32, 20], [31, 14]].forEach(([x, y], k) => { for (let j = -1; j < 4; j++) for (let i = -1; i < 4; i++) { const rim = i < 0 || j < 0 || i > 2 || j > 2; if ((i < 0 || i > 2) && (j < 0 || j > 2)) continue; p.dot(x + i, y + j, rim ? EARTH : k & 1 ? B : A, rim ? 0 : 4.4 - j); } });
    const S = ['....nnn....', '...mNNNn...', '....nNn....', '....yyy....', '...mmnnn...', '..mmmnnnn..', '.mmmmnnnnN.', 'mmmmnnnnnNN', 'mmmmnnnnnNN', 'mmmnnnnnNNN', '.mnnnnnNNN.', '..nnnNNNN..'], K = { m: 4.4, n: 3, N: 1.6 };
    for (let j = 0; j < 24; j++) for (let i = 0; i < 22; i++) { const c = S[j >> 1][i >> 1]; if (c !== '.') p.dot(4 + i, 1 + j, c === 'y' ? GOLD : WOOD, c === 'y' ? 4 : K[c]); }
  },
  signs(p) {                                                                // dos carteles como los del mapa, clavados en el pasto
    clod(p);
    for (const [x0, y0, w, h, tip, pal] of [[13, 3, 23, 11, 29, GRASS], [4, 14, 25, 13, 15, hx('5e1f1a 8a2c24 b8402f e0503f f0705a ffb49a')]]) {
      p.each((x, y) => {
        const X = x - x0, Y = y - y0, corner = (X === 0 || X === w - 1) && (Y === 0 || Y === h - 1);
        if (Y >= h && Y < h + 5) return Math.abs(x - tip) < h + 5 - Y ? [ROCK, 0] : null;                       // la puntita que baja al lugar
        if (X < 0 || Y < 0 || X >= w || Y >= h || corner) return null;
        if (Math.hypot(X - 5.5, Y - (h - 1) / 2) < 3.4) return [pal, 4.4 - (Y - 2) * 0.35];                     // el dibujito
        if (X > 10 && X < w - 3 && (Y === (h >> 1) - 2 || (Y === (h >> 1) + 1 && X < w - 7))) return [PAPER, 4];  // los renglones
        return [ROCK, Y === 0 ? 1.4 : 0];
      });
    }
  },
  names(p) {                                                                // alguien del pueblo con su nombre arriba
    clod(p);
    const SKIN = hx('8a5a50 b0785f d09a76 e6be94 f5dcb6'), HAIR = hx('3a2620 543a2e 6e4e38 8a6646'), SHIRT = hx('2c4a7a 3c64a0 5080c0 74a2d8');
    p.each((x, y) => {
      const u = x + 0.5 - 20, v = y + 0.5;
      if (v > 26 && v < 34 && Math.abs(u) < 4.6 + Math.min(2, (v - 26) * 0.9)) return [SHIRT, 2.6 - u * 0.25 - (v > 32 ? 1 : 0)];
      const d = Math.hypot(u / 5.2, (v - 21) / 5.6); if (d >= 1) return null;
      if (v < 19 || (Math.abs(u) > 3.8 && v < 22)) return [HAIR, 2 - u * 0.2 + (v < 17.4 ? 0.8 : 0)];
      return v > 20.6 && v < 22.4 && Math.abs(Math.abs(u) - 2) < 0.7 ? [HAIR, 0] : [SKIN, 3.1 - u * 0.25 - (d > 0.85 ? 1 : 0)];
    });
    p.each((x, y) => {
      const X = x - 4, Y = y - 2, w = 32, h = 11; if (X < 0 || Y < 0 || X >= w || Y >= h || ((X === 0 || X === w - 1) && (Y === 0 || Y === h - 1))) return null;
      if (X > 2 && X < 6 && Y > 2 && Y < 8) return [GOLD, 3.4 - (Y - 3) * 0.3];
      if (Y > 2 && Y < 8 && ((X > 8 && X < 17) || (X > 18 && X < 28)) && (Y !== 5 || X % 3) && hash(X >> 1, Y, 91) > 0.28) return [PAPER, 4];
      return [ROCK, Y === 0 ? 1.4 : 0];
    });
  },
  goods(p) {                                                                // troncos apilados, una bolsa de trigo y una piedra
    clod(p);
    for (const [cx, cy] of [[24, 27], [33, 27], [28.5, 20]]) p.each((x, y) => { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); return d > 4.7 ? null : d > 3.6 ? [WOOD, 1.4 + (y < cy ? 0.8 : 0)] : [WOOD, Math.abs(d - 1.9) < 0.5 ? 3 : 4.6]; });
    for (let k = -2; k <= 2; k++) for (let j = 0; j < 10; j++) { const X = Math.round(13 + k * (1.5 + (10 - j) * 0.16)); p.dot(X, 5 + j + Math.abs(k), GOLD, j < 6 ? 4.4 - (j % 2) * 1.6 : 2); if (j < 6) p.dot(X + 1, 5 + j + Math.abs(k), GOLD, 2.6 + (j % 2)); }
    const S = hx('6a4630 8c6240 b08458 caa274 e2c498 f4e2c0'); p.each((x, y) => { const u = (x + 0.5 - 13) / 8.6, v = (y + 0.5 - 25) / 8.6; if (y > 32 || y < 14) return null; if (y < 17) return Math.abs(u) < 0.62 ? [S, 4 - u * 1.2] : null; if (y < 19) return Math.abs(u) < 0.5 ? [S, 0.6] : null; return Math.abs(u) ** 2.4 + Math.abs(v) ** 2.6 < 1 ? [S, 3 - u * 1.5 - v * 0.6] : null; });
    stone(p, 0, 28, 36, 5);
  },
  realms(p) {                                                               // las banderas de dos reinos, frente a frente
    clod(p);
    for (const [x, dir, y, pal] of [[7, 1, 4, hx('5e1f2a 8a2c32 b03c38 c4473d dc6a54 f09a7c')], [32, -1, 7, hx('1c2f5e 27488c 3262b4 3d7bd9 66a0ea 9cc8f6')]]) {
      for (let j = 0; j < 27; j++) { p.dot(x, y + j, WOOD, 3); p.dot(x + 1, y + j, WOOD, 1); }
      for (let k = 0; k < 2; k++) p.dot(x + k, y - 1, GOLD, 4 - k);
      for (let i = 0; i < 12; i++) { const wave = Math.round(Math.sin(i * 0.62) * 1.2); for (let j = 0; j < 10; j++) if (i < 10 || Math.abs(j - 4.5) > (i - 9) * 1.4) p.dot(dir > 0 ? x + 2 + i : x - 1 - i, y + 1 + j + wave, pal, 3.2 + Math.cos(i * 0.62) * 1.1 + (j === 0 ? 1 : j === 9 ? -1.4 : 0)); }
    }
  },
  kin(p) {                                                                  // un árbol con tres caras en la copa: los abuelos y el nieto
    clod(p); p.put(tree('oak', 'green0', 1), 9, 5);
    const SKIN = hx('8a5a50 b0785f d09a76 e6be94 f5dcb6'), HAIR = [hx('3a2620 543a2e 6e4e38'), hx('8a4a24 b0662e d08a42'), hx('6e4e38 8a6646 a8825a')];
    for (const [a, b, c, d] of [[9, 9, 31, 9], [20, 9, 20, 21]]) for (let y = b; y <= d; y++) for (let x = a; x <= c; x++) { p.dot(x, y, GOLD, 4); p.dot(x + (a === c ? 1 : 0), y + (b === d ? 1 : 0), GOLD, 2); }
    [[8, 9], [32, 9], [20, 24]].forEach(([cx, cy], k) => p.each((x, y) => {
      const u = x + 0.5 - cx, v = y + 0.5 - cy, d = Math.hypot(u, v); if (d > 7.6) return null;
      if (d > 6.2) return [GOLD, 3.6 - (u + v) * 0.2]; const f = Math.hypot(u / 4.2, (v - 0.6) / 4.6);
      if (f > 1) return [PAPER, 1];
      return v < -1.4 || (Math.abs(u) > 3 && v < (k === 1 ? 4 : 1)) ? [HAIR[k], 1.6 - u * 0.2] : v > 0 && v < 1.4 && Math.abs(Math.abs(u) - 1.6) < 0.6 ? [HAIR[0], 0] : [SKIN, 3.2 - u * 0.25];
    }));
  },
  speed(p) {                                                                // reloj de arena
    p.each((x, y) => {
      const u = x + 0.5 - 20, v = y + 0.5 - 20, q = Math.abs(v);
      if (q > 14 && q < 18 && Math.abs(u) < 12) return [WOOD, (q > 16 ? 2.6 : 3.4) - u / 9 + (v < 0 && q > 17 ? 1 : 0) - (v > 0 && q > 17 ? 1.4 : 0)];
      const w = 1.4 + 7.6 * (1 - (1 - Math.min(1, q / 11)) ** 1.6); if (q > 14 || Math.abs(u) > w) return null;
      if (w - Math.abs(u) < 1.2) return [GLASS, u < 0 ? 2.6 : 0.4];
      if (v < 0 ? v > -8 + Math.abs(u) * 0.2 : v > 5 + Math.abs(u) * 0.9 || Math.abs(u) < 1) return [GOLD, 3.2 - u / 4 + (hash(x, y, 71) - 0.5) * 1.6];
      return [GLASS, u < -w * 0.4 ? 3 : 2];
    });
  },
  nose(p) {                                                                 // un hocico que olfatea
    p.each((x, y) => {
      const s = x + 0.5 - 20, a = Math.abs(s), nx = s / 7.5, ny = (y + 0.5 - 22.5) / 4.6;
      if (Math.abs(nx) ** 2.6 + Math.abs(ny) ** 2.2 < 1 - Math.max(0, ny) * Math.abs(nx) * 0.7) return Math.hypot((a - 3.8) / 1.8, (y + 0.5 - 23.6) / 1.5) < 1 ? [ROCK, 0] : [ROCK, 2 - nx * 0.6 - ny * 1.4 + (ny < -0.45 && Math.abs(nx + 0.25) < 0.4 ? 2.4 : 0)];   // la trufa, húmeda
      const lobe = Math.hypot((a - 6.5) / 8.2, (y + 0.5 - 29) / 6);                                            // los dos cachetes
      if (a < 0.9 && y > 26 && y < 32) return [FUR, 0];
      if (lobe < 1) return hash(x >> 1, y >> 1, 83) < 0.12 && a > 5 && lobe < 0.7 ? [FUR, 1] : [FUR, 4.1 - (y - 24) * 0.17 - s * 0.05 - (lobe > 0.86 && y > 28 ? 1.6 : 0)];
      const d = Math.hypot(s / 15, (y + 0.5 - 27) / 10.5) + (vnoise(x / 2, y / 2, 81) - 0.5) * 0.1;
      return d < 1 ? [FUR, 2.3 - s * 0.05 - (y - 27) * 0.09 + (vnoise(x / 1.4, y / 2.6, 82) - 0.5) * 2] : null;
    });
    for (const [x0, s, len] of [[11, 1, 14], [20, 2, 16], [29, 3, 14]]) for (let j = 0; j < len; j++) { const X = Math.round(x0 + Math.sin(j / 2.4 + s) * 2), t = 2.6 - j / len * 2.6; p.dot(X, 17 - j, SCENT, t); p.dot(X + 1, 17 - j, SCENT, t - 0.8); }
  },
  annals(p) {                                                               // un libro abierto sobre el pasto, con sus renglones y la cinta
    clod(p);
    p.each((x, y) => {
      const u = (x + 0.5 - 20) / 16, a = Math.abs(u); if (a >= 1) return null;
      const lift = Math.sin(Math.min(1, a * 1.25) * 3.14) * 3.4, top = 8 - lift + a * 2, foot = 27 - lift + a * 2, r = y - top;   // cada hoja sube del lomo y cae hacia afuera
      if (y >= foot && y < foot + 3) return [LAVA, 1.6 - u * 0.8 - (y - foot) * 0.4];                          // la tapa, abajo
      if (r < 0 || y >= foot) return null;
      if (a < 0.045) return [PAPER, 0.6];
      if (u > 0.5 && u < 0.64 && r < 11) return [LAVA, 2.6 - r * 0.1];                                          // la cinta
      const line = Math.floor(r) % 4 === 3 && r > 2 && foot - y > 2 && a > 0.16 && a < (Math.floor(r / 4) % 3 === 2 ? 0.6 : 0.84);
      return line ? [ROCK, 3] : [PAPER, 4 - (u > 0 ? 0.9 : 0) - (a < 0.14 ? 1.2 : 0) - (a > 0.93 ? 1 : 0)];
    });
  },
  heat(p) {                                                                 // un termómetro entre la nieve y la arena
    clod(p, SAND, { cy: 29, ry: 7, top: (x, y, u) => (u + (vnoise(x / 3, y / 2, 61) - 0.5) * 0.3 < 0 ? [PAPER, 2.2 - u * 0.4 + (vnoise(x / 3, y / 2, 62) - 0.5) * 2] : null) });
    p.each((x, y) => {
      const dx = x + 0.5 - 20, d = Math.hypot(dx, y + 0.5 - 27), tube = y > 5 ? Math.abs(dx) : Math.hypot(dx, y + 0.5 - 6), stem = y > 1 && y < 27;
      if (d < 4.6 || (stem && y > 11 && Math.abs(dx) < 1.6)) return [LAVA, 1.6 - dx * 0.35 + (d < 4.6 ? (27 - y) * 0.2 : 0)];
      if (d < 7 || (stem && tube < 4)) return [GLASS, d < 7 && y > 24 ? 2 - dx * 0.25 : 2.4 - dx * 0.5];
      return null;
    });
    for (const y of [9, 13, 17]) for (let i = 0; i < 4; i++) p.dot(25 + i, y, PAPER, i ? 2 : 1);
  },
  shine(p) {                                                                // el sol sobre el agua que brilla
    sun(p, 20, 13, 7); p.each((x, y) => {
      const u = (x + 0.5 - 20) / 18; if (y < 20 || y > 36 || Math.abs(u) > 1 - Math.max(0, y - 31) * 0.05) return null;
      const lit = Math.abs(x + 0.5 - 20) < 3 + (y - 20) * 0.25 && vnoise(x / 2.6, y * 0.9, 91) > 0.45, w = vnoise(x / 5, y / 1.4, 92);
      return lit ? [GOLD, 5 - (y - 20) * 0.1] : [WATER, 4.4 - (y - 20) * 0.22 + (w > 0.68 ? 1.2 : 0)];
    });
  },
  through(p) {                                                              // un árbol medio transparente, con un zorro que se ve por detrás, y otro entero
    clod(p);
    const F = hx('6e2c1c a8481f d9702c f09a4c fbe6c8'), S = ['...........0..0.', '..........020020', '..........222222', '44.......2220202', '.4322222222222.0', '..32222222224...', '...222222222....', '...22.2..22.2...', '...1..1..1..1...', '...0..0..0..0...'];
    S.forEach((r, j) => [...r].forEach((c, i) => c !== '.' && p.dot(3 + i, 19 + j, F, +c)));
    p.x.globalAlpha = 0.5; p.put(tree('oak', 'green0', 0), 0, 1); p.x.globalAlpha = 1;
    p.put(tree('oak', 'green1', 2), 20, 3);
  },
  minimal(p) {                                                              // el mundo solo, sin nada adelante
    p.put(pic('fit').c, 0, 0); p.x.globalCompositeOperation = 'destination-in'; p.x.fillRect(8, 8, 24, 24); p.x.globalCompositeOperation = 'source-over';
    for (const [x, y, a, b] of [[2, 2, 1, 1], [37, 2, -1, 1], [2, 37, 1, -1], [37, 37, -1, -1]]) for (let i = 0; i < 10; i++) for (let k = 0; k < 3; k++) { p.dot(x + a * i, y + b * k, PAPER, k === 2 ? 1 : 3); p.dot(x + a * k, y + b * i, PAPER, k === 2 ? 1 : 3); }
  },
  move(p) {                                                                 // el puntero
    p.each((x, y) => {
      const i = x - 10, j = y - 4, tail = (j - 17) * 0.5, right = j < 20 ? j * 0.8 : -1;
      if (j < 0 || i < 0 || j > 28) return null;
      const foot = j >= 17 && i >= 5 + tail && i <= 9.5 + tail;                    // la cola
      return i <= right && (j < 17 || i < 23 - j) || foot ? [PAPER, i === 0 ? 3 : (foot && j > 19 ? i > 8.5 + tail : i > right - 1.6) ? 0 : foot && j > 16 && j < 20 ? 1.4 : 2.4] : null;
    });
    const d = readPixels(p.x).data, on = (x, y) => x >= 0 && y >= 0 && x < N && y < N && d[(y * N + x) * 4 + 3];
    p.each((x, y) => (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) ? [EDGE, 0] : null));   // un filo azulado: se ve también sobre el botón amarillo
  },
};
// ---- quitar y poner (data/nature-kinds.js) ----
const VEIN = { 2: hx('5a3028 7e4030 a85a3c c87a50 dc9868'), 3: hx('8a5626 c08a2c ecbb42 f8d766 fff0a8'), 5: hx('17161c 201f28 2c2b36 3c3b48 565564') };
function stone(p, k, cx, foot, r) {                                         // una roca con su veta por adentro; la obsidiana, astillas de vidrio
  if (k === 4) {
    const O = hx('16131f 251f38 3a3158 5a4c86 8f80c0 d8d0f4');
    for (const [dx, w, h] of [[-0.55, 0.4, 0.95], [0.55, 0.42, 1.1], [0, 0.5, 1.75]]) p.each((x, y) => { const u = (x + 0.5 - cx - dx * r) / (w * r), v = (foot - y) / (h * r); return v < 0 || v > 1 || Math.abs(u) > (v < 0.65 ? 1 : (1 - v) / 0.35) ? null : [O, u < -0.15 ? 3.4 + v : u < 0.2 ? 5 - (1 - v) * 2 : 1.4 + v * 0.8]; });
    return;
  }
  p.each((x, y) => {
    const u = (x + 0.5 - cx) / r, v = (foot - y - 0.5) / (r * 1.05), rim = Math.abs(u) ** 2.4 + Math.max(0, v) ** 2.2 + (vnoise(x / 3, y / 3, 24) - 0.5) * 0.22; if (rim > 1 || v < -0.16 * Math.sqrt(Math.max(0, 1 - u * u))) return null;
    const face = vnoise(x / 4.2, y / 3.2, 27), d = v - 0.42 - u * 0.4 + (vnoise(x / 3, y / 3, 28) - 0.5) * 0.34;
    const V = VEIN[k], wide = k === 3 ? 0.1 : k === 5 ? 0.19 : 0.12;
    if (V && rim < 0.93 && (Math.abs(d) < wide || (k !== 3 && Math.abs(d + 0.46) < wide * 0.6) || (k === 3 && u > 0 && Math.abs(d + u * 0.8) < 0.08))) return [V, 2.4 - u * 0.8 + (hash(x, y, 29) - 0.5) * 1.6];
    return [ROCK, 3 - u * 1.5 + v * 1.7 + (face - 0.5) * 3 - (v < 0.08 ? 1.2 : 0)];
  });
}
function cross(p) {                                                         // una cruz roja en la esquina: esto se saca
  const R = hx('4e1418 8a2424 c43a30 e8604a ffa88a');
  p.each((x, y) => { const a = x + 0.5 - 30, b = y + 0.5 - 30, m = Math.max(Math.abs(a + b), Math.abs(a - b)) / 1.42, n = Math.min(Math.abs(a + b), Math.abs(a - b)) / 1.42; return m > 9.2 || n > 3.2 ? null : [R, m > 8 || n > 2.1 ? 0 : 3.2 - (a + b) * 0.1]; });
}
const SAME = { flower: 'flowers', ant: 'anthill', coral: 'staghorn', nest: 'twig' };
for (const n of NATURE) ART[n.id] = p => {
  const small = NATURE_ART[SAME[n.what] ?? n.what ?? n.put];
  if (small) { small(p, { clod }); if (n.nature === 'cut') cross(p); return; }
  clod(p);
  if (n.look) { const t = tree(...n.look); p.put(t, 20 - t.width / 2, 31 - t.height); return; }
  if (n.nature === 'ore') { stone(p, n.put, 20, 30, 12.5); return; }
  if (n.what === 'tree') { p.put(tree('pine', 'pine', 1), 0, 0); p.put(tree('oak', 'green0', 0), 11, 2); } else stone(p, n.what, 17, 28, 12);
  cross(p);
};
const tree = (s, l, v) => half(treeFrame(s, l, v));
function crater(p) { p.each((x, y) => { const d = Math.hypot((x + 0.5 - 20) / 5.6, (y + 0.5 - 13.5) / 2.2); return d < 0.72 ? [LAVA, 2.6 - (y - 13) * 0.6] : d < 1.15 ? [ROCK, y < 13 ? 2 : 5] : null; }); }

const pics = new Map(), urls = new Map();
function pic(id) { if (!pics.has(id)) { const p = new Pic(); (ART[id] ?? GOD_ART[id] ?? NATURE_ART[id])(p, { clod }); pics.set(id, p); } return pics.get(id); }
export const landCanvas = id => pic(id).c;
// La dirección del ícono, o null si no hay uno con ese nombre.
export function landIcon(id) {
  if (!ART[id] && !GOD_ART[id] && !NATURE_ART[id]) return null;
  if (!urls.has(id)) urls.set(id, pic(id).c.toDataURL());
  return urls.get(id);
}
