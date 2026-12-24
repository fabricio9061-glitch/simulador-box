// Dibujo de las piedras y los minerales, a la escala de los demás sprites (16 píxeles por casilla).
// Cada piedra es un cuerpo tallado: varios planos inclinados que se cortan entre sí. Cada cara recibe la luz de arriba a la
// izquierda según hacia dónde mira, así queda con aristas y volumen de roca partida y no como una bola lisa.
// · Roca: un bloque grande con piedras más chicas al pie; musgo en el bosque y la pradera, tono arenoso en la sabana.
// · Hierro: piedra parda cruzada por capas de óxido. · Oro: una veta de cuarzo blanco con pepitas.
// · Obsidiana: lascas altas y filosas de vidrio negro, con el filo que brilla.
// A medida que la pican se achica: le falta un pedazo (con la cara recién partida, más clara) y quedan cascotes alrededor.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { hueShade, outlineOf } from './pixel-light.js';
import { ORE, ORE_HITS } from '../world/ores.js';
import { B } from '../world/biomes.js';

const W = 20, H = 20, FOOT = 16, VARIANTS = 6;                          // el cuadro del sprite; FOOT: la línea del suelo
const PAL = {                                                              // de la sombra más honda a la cara que da al sol
  gray: ['#4a4c5c', '#626573', '#7f828c', '#9d9fa4', '#bbbab6', '#d6d3c8'],
  sand: ['#5c4c50', '#7a665f', '#9a8472', '#b8a189', '#d0bb9e', '#e6d6b8'],
  cold: ['#434659', '#595d70', '#747988', '#9297a3', '#b1b5bd', '#d0d4d8'],
  basalt: ['#2c2a36', '#3b3843', '#4e4a53', '#645f65', '#7d777a', '#989190'],
  iron: ['#43363f', '#5a4849', '#756059', '#91796c', '#ad9583', '#c8b29c'],
  rust: ['#5a2630', '#7d3530', '#a04a30', '#c0633a', '#d9834e', '#eba670'],
  gold: ['#4c4650', '#645d62', '#807872', '#9c9486', '#b8b09c', '#d3cbb4'],
  quartz: ['#8a86a0', '#aaa6b4', '#c8c4c8', '#dedad6', '#eeeae0', '#fbf8ee'],
  nugget: ['#7d4a26', '#a86c26', '#d2962c', '#efbe3e', '#fbdd6a', '#fff3b0'],
  obsidian: ['#14101f', '#1f1930', '#2e2647', '#453a69', '#7568a6', '#c9c0f2'],
  moss: ['#35502f', '#44682f', '#5b8438', '#77a044', '#93b855', '#aeca6c'],
};
const GRASS = { [B.meadow]: ['#3f7436', '#5f9a45'], [B.forest]: ['#2f5e30', '#477d3a'], [B.savanna]: ['#8a7a3a', '#b5a24e'], [B.hills]: ['#55713a', '#7c944c'] };
const rgb = Object.fromEntries(Object.entries(PAL).map(([k, v]) => [k, v.map(h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; })]));
const pack = ([r, g, b]) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
const LIGHT = [-0.46, -0.62, 0.64];

// Los planos de una piedra: una corona de caras alrededor y una tapa. cut: cuánto le sacaron a golpes (0..1).
function facets(rx, ry, s, cut, sharp) {
  const n = 5 + ((hash(s, 1, 5) * 3) | 0), a0 = hash(s, 2, 5) * 6.28, P = [];
  for (let k = 0; k < n; k++) {
    const a = a0 + (k + (hash(s, k, 6) - 0.5) * 0.55) / n * 6.283, m = (0.85 + hash(s, k, 7) * 0.9) * (sharp ? 1.5 : 1);
    P.push({ x: Math.cos(a) * m / rx, y: Math.sin(a) * m / ry, c: m * (0.9 + hash(s, k, 8) * 0.14) });
  }
  P.push({ x: (hash(s, 3, 9) - 0.5) * 0.3 / rx, y: -(0.1 + hash(s, 4, 9) * 0.25) / ry, c: 0.62 });   // la tapa, apenas volcada
  if (cut) P.push({ x: 1.05 / rx, y: -0.85 / ry, c: 1.05 - cut * 0.95, fresh: true });                  // el pedazo que ya le sacaron
  return P.map(p => { const l = Math.hypot(p.x * rx, p.y * ry, 0.85); return { ...p, lit: (p.x * rx * LIGHT[0] + p.y * ry * LIGHT[1] + 0.85 * LIGHT[2]) / l }; });
}

// Pinta una piedra en el cuadro. skin(i, j, tono, arista) puede cambiar el material de un píxel.
function rock(pix, own, id, cx, by, rx, ry, s, pal, { cut = 0, moss = 0, skin = null, sharp = false } = {}) {
  const P = facets(rx, ry, s, cut, sharp), cy = by - ry * 0.86;
  const at = (i, j) => {
    const x = i + 0.5 - cx, y = j + 0.5 - cy;
    let z = 9, f = -1;
    P.forEach((p, k) => { const v = p.c - p.x * x - p.y * y; if (v < z) { z = v; f = k; } });
    return z > 0 ? f : -1;
  };
  for (let j = Math.max(0, Math.floor(cy - ry * 1.4)); j < Math.min(H, by); j++) for (let i = 0; i < W; i++) {
    const f = at(i, j);
    if (f < 0) continue;
    const p = P[f], down = at(i, j + 1), right = at(i + 1, j), up = at(i, j - 1);
    let v = 0.85 + p.lit * 3.6 + (vnoise(i / 2.2, j / 2.2, s + 31) - 0.5) * 0.9;
    if (p.fresh) v += 0.8;
    const edge = (down >= 0 && down !== f && P[down].lit < p.lit - 0.12) || (right >= 0 && right !== f && P[right].lit < p.lit - 0.12);
    if (edge) v += 0.9;                                                     // la arista viva agarra la luz
    if (up < 0 && p.lit > 0.3) v += 0.5;
    if (j >= by - 2) v -= (j - by + 3) * 0.55;                              // al pie, la sombra del suelo
    const t = Math.max(0, Math.min(5, Math.round(v)));
    let c = pal[t];
    const alt = skin?.(i, j, t, edge, p);
    if (alt) c = alt;
    else if (moss && !p.fresh && p.lit > 0.35 && vnoise(i / 2.6, j / 2, s + 47) + (cy - j) / ry * 0.16 > 1 - moss) c = rgb.moss[Math.max(1, t - 1)];
    pix[j * W + i] = pack(c); own[j * W + i] = id;
  }
}
// Lasca de vidrio volcánico: una punta con dos caras (la que da a la luz y la de sombra) y el filo brillante en el medio.
function shard(pix, own, id, cx, by, w, h, lean, s) {
  for (let k = 0; k < h; k++) {
    const u = k / h, j = by - 1 - k, half = w / 2 * (u < 0.35 ? 0.82 + u * 0.5 : (1 - u) / 0.65), mid = cx + lean * u;
    const a = Math.round(mid - half), b = Math.max(a + 1, Math.round(mid + half)), ridge = Math.round(mid + (0.12 - u * 0.2) * w * 0.6);
    for (let i = a; i < b; i++) {
      if (i < 0 || i >= W || j < 0) continue;
      let t = i < ridge ? (vnoise(i / 1.6, (j + i) / 2.4, s + 9) > 0.62 ? 3 : 2) : i === ridge ? (u > 0.25 && u < 0.85 ? 4 : 3) : (vnoise(i / 2, j / 2, s + 11) > 0.6 ? 1 : 0);
      if (i === a && i < ridge && hash(s, k >> 1, 3) > 0.45) t = 4;
      if (k === h - 1 || (k === ((h * 0.62) | 0) && i === ridge)) t = 5;
      if (k < 1) t = Math.max(0, t - 1);
      pix[j * W + i] = pack(rgb.obsidian[t]); own[j * W + i] = id;
    }
  }
}

function skinFor(kind, s) {
  const a = 0.5 + hash(s, 5, 2) * 0.6, off = hash(s, 6, 2) * 5;
  if (kind === ORE.IRON) return (i, j, t, edge) => {                        // manchas de óxido, alargadas en diagonal
    const q = vnoise((i + j * a) / 4.2 + off, (j - i * a) / 1.9, s + 3) + (vnoise(i / 1.4, j / 1.4, s + 6) - 0.5) * 0.35;
    if (q > 0.6) return rgb.rust[Math.max(0, t - (q < 0.7 ? 1 : 0))];
    return edge && q < 0.3 ? rgb.cold[5] : null;                             // una chispa de metal en las aristas limpias
  };
  if (kind === ORE.GOLD) return (i, j, t) => {                              // la veta de cuarzo con las pepitas adentro
    const q = (i - 9) * 0.8 + (j - 9) * (a - 0.1) + (vnoise(i / 3, j / 3, s + 3) - 0.5) * 3.4, d = Math.abs(q);
    if (d > 3.1) return hash(i, j, s + 8) > 0.97 ? rgb.nugget[t] : null;
    if (vnoise(i / 1.7, j / 1.7, s + 12) > 0.5) return rgb.nugget[Math.max(0, t - (hash(i, j, s + 4) > 0.8 ? 0 : 1))];
    return d < 2.1 ? rgb.quartz[t] : null;
  };
  return null;
}

const cache = new Map();
// kind: qué mineral · v: variante · wear: 0 entera, 1 picada, 2 casi agotada · ground: qué suelo tiene alrededor.
export function oreSprite(kind, v, wear = 0, ground = 0) {
  const key = kind + '|' + v + '|' + wear + '|' + ground;
  let c = cache.get(key);
  if (c) return c;
  const pix = new Uint32Array(W * H), own = new Uint8Array(W * H), s = kind * 100 + v * 17 + 3, r = k => hash(s, k, 21);
  const pal = kind === ORE.IRON ? rgb.iron : kind === ORE.GOLD ? rgb.gold : ground === 'basalt' ? rgb.basalt : ground === B.savanna ? rgb.sand : ground === B.mountain ? rgb.cold : rgb.gray;
  const moss = kind !== ORE.ROCK ? 0 : ground === B.forest ? 0.5 : ground === B.meadow ? 0.38 : ground === B.hills ? 0.28 : 0;
  const side = v % 2 ? 1 : -1, skin = skinFor(kind, s), k = 1 - wear * 0.13;
  let wide = 0.95;
  if (kind === ORE.OBSIDIAN) {
    const z = [1, 0.75, 0.9, 0.7, 0.82, 0.95][v];
    const L = [[10 - side * 3.4, 15, 5, 8 + r(1) * 2, -side * 1.6], [10 + side * 3.6, 15, 4.6, 6 + r(2) * 2, side * 2], [10, FOOT, 6.4, 12 + r(3) * 2.4, side * (r(4) * 1.6 - 0.4)], [10 - side * 1.8, FOOT + 1, 3.8, 4 + r(5) * 2, -side], [10 + side * 4.4, FOOT + 1, 3, 3, side]];
    L.forEach(([x, y, w, h, lean], n) => { if (wear && n === 1) h *= 0.5; if (wear === 2 && n === 2) h *= 0.55; else if (wear && n === 2) h *= 0.78; shard(pix, own, n + 1, 10 + (x - 10) * z, y, w * z, Math.max(2, Math.round(h * z)), lean * z, s + n); });
  } else {
    const big = kind === ORE.ROCK ? [0.92, 0.62, 0.78, 0.68, 0.84, 0.58][v] : [0.94, 0.7, 0.84, 0.76, 0.9, 0.66][v], m = Math.sqrt(big); wide = m;   // de varios tamaños
    if (r(2) > 0.35 || kind !== ORE.ROCK) rock(pix, own, 1, 10 - side * 4.4 * m, FOOT - 1, 3.7 * m * k, 3.4 * m * k, s + 1, pal, { moss, skin });
    rock(pix, own, 2, 10 + side * 0.8, FOOT, 6 * big * k, 5.6 * big * (0.86 + r(3) * 0.25) * k, s + 2, pal, { cut: wear * 0.36, moss, skin });
    if (r(4) > 0.3 || wear) rock(pix, own, 3, 10 + side * 5.6 * m, FOOT + 1, 2.4 * m, 2 * m, s + 3, pal, { moss: moss * 0.6, skin: kind === ORE.ROCK ? null : skin });
    if (r(5) > 0.55 || wear > 1) rock(pix, own, 4, 10 - side * 3.6 * m, FOOT + 1, 1.8, 1.5, s + 4, pal, {});
  }
  for (let n = 0; n < 1 + wear * 3; n++) {                                  // cascotes sueltos
    const x = 2 + ((hash(s, n, 41) * 15) | 0), y = FOOT + ((hash(s, n, 42) * 2) | 0), q = kind === ORE.OBSIDIAN ? rgb.obsidian : pal;
    if (!pix[y * W + x] && !pix[y * W + x + 1]) { pix[y * W + x] = pack(q[4]); pix[y * W + x + 1] = pack(q[2]); own[y * W + x] = own[y * W + x + 1] = 9; }
  }
  // el borde: un tono oscuro y frío de la misma piedra, por fuera a los costados y arriba, y donde una piedra tapa a otra
  const out = new Uint32Array(pix), g = (A, i, j) => (i < 0 || j < 0 || i >= W || j >= H ? 0 : A[j * W + i]);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const me = own[j * W + i];
    if (!me) {
      const dn = g(own, i, j + 1), up = g(own, i, j - 1), l = g(own, i - 1, j), rt = g(own, i + 1, j);
      if ([dn, up, l, rt].every(o => !o || o === 9)) continue;
      out[j * W + i] = dn && dn !== 9 ? outlineOf(g(pix, i, j + 1), true) : outlineOf((l && l !== 9 ? g(pix, i - 1, j) : 0) || (rt && rt !== 9 ? g(pix, i + 1, j) : 0) || g(pix, i, j - 1), false);
    } else if (me !== 9 && [[0, 1], [-1, 0], [1, 0]].some(([a, b]) => { const o = g(own, i + a, j + b); return o > me && o !== 9; })) {
      const p = pix[j * W + i]; out[j * W + i] = pack(hueShade(p & 255, (p >>> 8) & 255, (p >>> 16) & 255, 0.62));
    }
  }
  c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d'), img = x.createImageData(W, H);
  new Uint32Array(img.data.buffer).set(out);
  const body = document.createElement('canvas'); body.width = W; body.height = H; body.getContext('2d').putImageData(img, 0, 0);
  for (let j = FOOT - 2; j < FOOT + 3; j++) {                              // sombra en el suelo, corrida a la derecha
    const e = 1 - ((j - FOOT + 0.2) / 3) ** 2, hw = Math.sqrt(Math.max(0, e)) * 8.6 * k * wide;
    x.fillStyle = 'rgba(24,26,52,0.26)'; x.fillRect(Math.round(11 - hw), j, Math.round(hw * 2), 1);
  }
  x.drawImage(body, 0, 0);
  const G = GRASS[ground];
  if (G) for (let n = 0; n < 6; n++) {                                     // el pasto que crece pegado al pie
    const i = 1 + ((hash(s, n, 51) * 18) | 0), h = 1 + ((hash(s, n, 52) * 2.6) | 0), y = FOOT + 1 + (n & 1);
    x.fillStyle = G[0]; x.fillRect(i, y - h, 1, h + 1); x.fillStyle = G[1]; x.fillRect(i, y - h, 1, 1);
  }
  // nieve encima: la tapa de cada piedra
  const top = document.createElement('canvas'); top.width = W; top.height = H; const tx = top.getContext('2d');
  for (let i = 0; i < W; i++) for (let j = 1; j < FOOT; j++) if (own[j * W + i] && own[j * W + i] !== 9 && !own[(j - 1) * W + i]) {
    const h = kind === ORE.OBSIDIAN ? 1 : 2 + (hash(s, i >> 1, 61) > 0.55 ? 1 : 0);
    tx.fillStyle = '#f4f7fc'; tx.fillRect(i, j - 1, 1, h); tx.fillStyle = '#bccae4'; tx.fillRect(i, j - 1 + h, 1, 1);
    break;
  }
  c.snow = top;
  cache.set(key, c);
  return c;
}

// Una piedra suelta de 7x6 (las que se apilan en el acopio).
const chunks = [];
export function stoneChunk(n) {
  const v = n % 3;
  if (chunks[v]) return chunks[v];
  const pix = new Uint32Array(W * H), own = new Uint8Array(W * H);
  rock(pix, own, 1, 3.5, 5.6, 2.9, 2.7, 71 + v * 13, rgb.gray);
  const c = document.createElement('canvas'); c.width = 7; c.height = 6;
  const x = c.getContext('2d');
  for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) {
    let p = pix[j * W + i];
    if (!p) { const d = pix[(j + 1) * W + i] || (i && pix[j * W + i - 1]) || pix[j * W + i + 1]; if (!d) continue; p = outlineOf(d, false); }
    x.fillStyle = `rgb(${p & 255},${(p >>> 8) & 255},${(p >>> 16) & 255})`; x.fillRect(i, j, 1, 1);
  }
  return (chunks[v] = c);
}

let sorted = {};
// Las piedras a la vista, para ordenarlas con árboles, animales y casas: lo que pasa por detrás queda tapado (entity-render.js).
export function oreItems(grid, cam, vw, vh, list) {
  const t = TILE * cam.z, seed = grid.map.seed ?? 1;
  for (const i of grid.oreList ?? []) {
    const x = i % grid.w, y = (i / grid.w) | 0, sx = cam.x + x * t, sy = cam.y + y * t;
    if (grid.ore[i] && sx > -2 * t && sy > -2 * t && sx < vw + t && sy < vh + t) list.push({ ore: i, x, y: y + 0.72 + Math.round((hash(x, y, seed + 80) - 0.5) * 7) / 16 });
  }
}
// only: una sola piedra (la que toca en el orden de dibujo); si no, todas.
export function drawOres(ctx, grid, cam, now, vw, vh, snowy = 0, only = null) {
  if (!grid.oreList?.length) return;
  const t = TILE * cam.z, GW = grid.w, seed = grid.map.seed ?? 1, bio = grid.map.bio;
  const s = t / 16 * (cam.z >= 2 ? 1 : 1.25);                              // de lejos, un poco más grandes para que se distingan
  const smooth = ctx.imageSmoothingEnabled;
  ctx.imageSmoothingEnabled = s < 1;                                         // achicadas: suaves, sin píxeles salteados
  if (only == null && (sorted.of !== grid.oreList || sorted.n !== grid.oreList.length || sorted.v !== grid.oreVersion)) sorted = { of: grid.oreList, n: grid.oreList.length, v: grid.oreVersion, list: [...grid.oreList].sort((a, b) => a - b) };
  for (const i of only != null ? [only] : sorted.list) {                                               // de arriba hacia abajo: la de adelante tapa a la de atrás
    if (!grid.ore[i]) continue;
    const tx = i % GW, ty = (i / GW) | 0, x = cam.x + tx * t, y = cam.y + ty * t;
    if (x < -t || y < -t || x > vw + t || y > vh + t) continue;
    const kind = grid.ore[i], left = grid.oreLeft[i] / ORE_HITS[kind];
    const v = (hash(tx, ty, seed + 77) * VARIANTS) | 0, ox = Math.round((hash(tx, ty, seed + 78) - 0.5) * 6), oy = Math.round((hash(tx, ty, seed + 80) - 0.5) * 7);
    const c = oreSprite(kind, v, left >= 1 ? 0 : left > 0.45 ? 1 : 2, grid.basalt?.[i] ? 'basalt' : bio[i] === B.snow ? B.mountain : bio[i]);
    const dx = x + t / 2 + (ox - W / 2) * s, dy = y + t + (oy - FOOT - 2) * s;
    ctx.drawImage(c, dx, dy, W * s, H * s);
    if (snowy > 0) { ctx.globalAlpha = snowy; ctx.drawImage(c.snow, dx, dy, W * s, H * s); ctx.globalAlpha = 1; }
    if (kind >= ORE.GOLD && cam.z > 1.2) {                                   // destello del oro y del vidrio
      const ph = (now / 900 + hash(tx, ty, seed + 79) * 6) % 6;
      if (ph < 0.6) {
        const gx = dx + (8 + ((hash(tx, ty, seed + 81) * 5) | 0)) * s, gy = dy + 8 * s, big = ph > 0.15 && ph < 0.45;
        ctx.globalAlpha = 1 - Math.abs(ph - 0.3) / 0.3; ctx.fillStyle = kind === ORE.OBSIDIAN ? '#e6e0ff' : '#fff6c8';
        const n = big ? 2 : 1; ctx.fillRect(gx - n * s, gy, (2 * n + 1) * s, s); ctx.fillRect(gx, gy - n * s, s, (2 * n + 1) * s); ctx.globalAlpha = 1;
      }
    }
  }
  ctx.imageSmoothingEnabled = smooth;
}
