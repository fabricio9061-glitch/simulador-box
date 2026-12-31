// El fuego, la lava y el agua que caen del cielo (grid.pours, world/elements.js), y el suelo que queda mojado. Van por ticks: en pausa se
// quedan quietos. El punto mide lo mismo que el de los sprites (16 por casilla). Los colores son los de las llamas, la lava y la lluvia.
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { FIRST_LAND } from '../world/biomes.js';
import { WET_R } from '../world/elements.js?v=786';

const LAVA = ['#681c14', '#9c2612', '#cc3e12', '#ec6416', '#fc9022', '#ffbc3e', '#ffe076', '#fff6ce'], FLAME = ['#aa3228', '#e05826', '#f88a2a', '#ffb842', '#ffde7a', '#fff6ce'];
const DROP = ['#3f7fb0', '#6cabd0', '#a8d4e4', '#dceef4'], CLOUD = [[58, 66, 88], [76, 86, 112], [102, 114, 138], [135, 146, 164], [174, 182, 192], [210, 214, 214]];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), pick = (P, t) => P[clamp(Math.round(t), 0, P.length - 1)];
const TOP = 92;                                                           // de qué alto cae, en puntos

// ---- el suelo mojado: una mancha oscura de borde torcido que se seca de afuera hacia adentro ----
const G = 8, stains = new Map();
function stain(seed, left) {
  const key = seed * 8 + left; let c = stains.get(key); if (c) return c;
  const R = Math.ceil(WET_R * G) + 4, W = R * 2; c = document.createElement('canvas'); c.width = c.height = W;
  const g = c.getContext('2d'), d = g.createImageData(W, W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const r = Math.hypot(x + 0.5 - R, (y + 0.5 - R) * 1.12) / (WET_R * G) + (vnoise(x / 5 + seed % 90, y / 4, 61) - 0.5) * 0.6, o = (y * W + x) * 4;
    if (r > 0.3 + left * 0.1) continue;
    d.data[o] = 26; d.data[o + 1] = 30; d.data[o + 2] = 52; d.data[o + 3] = r > 0.18 + left * 0.1 ? 44 : 74;
  }
  g.putImageData(d, 0, 0); if (stains.size > 60) stains.clear(); stains.set(key, c);
  return c;
}
export function drawWetGround(ctx, grid, cam, tile, vw, vh, tick) {
  const t = tile * cam.z;
  for (const p of grid.pours ?? []) {
    if (p.k !== 'water' || tick < p.from) continue;
    const i = Math.floor(p.y) * grid.w + Math.floor(p.x); if (grid.map.bio[i] < FIRST_LAND) continue;
    const left = Math.round(7 * Math.min((tick - p.from) / 45, 1, (p.wetEnd - tick) / (p.wetEnd - p.until))); if (left < 1) continue;
    const c = stain(p.seed, left), s = c.width / G * t, x = cam.x + p.x * t - s / 2, y = cam.y + p.y * t - s / 2;
    if (x > vw || y > vh || x + s < 0 || y + s < 0) continue;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(c, Math.round(x), Math.round(y), Math.round(s), Math.round(s));
  }
}

// ---- la nube del chaparrón ----
const CW = 84, CH = 34; let clouds = null;
function cloud(n) {
  clouds ??= [0, 1, 2, 3].map(f => {
    const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d'), d = g.createImageData(CW, CH);
    const balls = [[14, 22, 10], [70, 22, 10], [28, 16, 12], [56, 16, 13], [42, 13, 12], [42, 23, 11], [24, 24, 9], [60, 25, 9]];
    for (const [cx, cy, r0] of balls) { const r = r0 + Math.sin(f * 1.57 + cx) * 0.7; for (let y = 0; y < CH - 2; y++) for (let x = 0; x < CW; x++) {
      const u = (x + 0.5 - cx) / r, v = (y + 0.5 - cy) / (r * 0.86), e = Math.hypot(u, v) + (vnoise(x / 3.2, y / 2.8 + f * 0.25, 71) - 0.5) * 0.36; if (e > 1) continue;
      const q = CLOUD[clamp(Math.round(2.4 - u * 0.8 - v * 1.9 + (vnoise(x / 4, y / 3, 72) - 0.5) * 1.6), 0, 5)], o = (y * CW + x) * 4; d.data[o] = q[0]; d.data[o + 1] = q[1]; d.data[o + 2] = q[2]; d.data[o + 3] = 240;
    } }
    g.putImageData(d, 0, 0); return c;
  });
  return clouds[n % 4];
}

export function drawPours(ctx, grid, cam, tile, vw, vh, tick) {
  const t = tile * cam.z, p = t / 16, q = Math.max(1, Math.round(p * 2)), Q = q / p;   // q: el punto en pantalla; Q: cuánto mide en puntos del arte
  for (const o of grid.pours ?? []) {
    if (tick >= o.until + 10 || tick < o.born) continue;
    const x = cam.x + o.x * t, y = cam.y + o.y * t;
    if (x < -4 * t || x > vw + 4 * t || y < -t || y > vh + 8 * t) continue;
    const box = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round((x + dx * p) / q) * q, Math.round((y + dy * p) / q) * q, Math.max(q, Math.round(w / Q) * q), Math.max(q, Math.round(h / Q) * q)); };
    const k = clamp((tick - o.born) / (o.from - o.born), 0, 1), n = Math.floor(tick * 1.5);
    if (o.k === 'fire') {                                                  // una bola de llamas que baja y deja la cola atrás
      if (tick >= o.from) continue;
      const Y = -TOP * (1 - k * k); ctx.fillStyle = `rgba(24,20,38,${(0.1 + 0.2 * k).toFixed(2)})`; ctx.fillRect(Math.round(x - 7 * p), Math.round(y - p), Math.round(14 * p), Math.ceil(4 * p));
      for (let j = 15; j >= 0; j--) {
        const e = j / 15, w = 15 * (1 - e) ** 0.7 + 2, wob = (vnoise(j / 2.5 + tick / 3, o.seed % 50, 9) - 0.5) * 12 * e;
        for (let s = 0; s < 3; s++) { const ww = w * (1 - s * 0.32); if (ww > 1.5) box(wob - ww / 2, Y - e * 34 - 4 + s * 1.4, ww, 5 - s, pick(FLAME, 1.2 + s * 1.5 - e * 2.2)); }
      }
      continue;
    }
    if (o.k === 'lava') {                                                  // un chorro espeso: más claro en el medio, con grumos que bajan
      const tail = clamp((tick - o.until + 8) / 14, 0, 1), y0 = -TOP + TOP * tail * tail, y1 = -TOP + TOP * k * k; if (y1 - y0 < 1) continue;
      for (let Y = y0; Y < y1; Y += Q) {
        const down = (Y + TOP) / TOP, lump = vnoise(Y / 9 - tick * 0.5, o.seed % 70, 5), w = (3.4 + lump * 5.4) * Math.min(1, (y1 - Y) / 5 + 0.35) * Math.min(1, (Y - y0) / 8 + 0.3) * (1.1 - down * 0.2), off = (vnoise(Y / 16 - tick * 0.22, o.seed % 70, 6) - 0.5) * 5;
        box(off - w, Y, w * 2, Q, pick(LAVA, 2 + lump)); box(off - w * 0.7, Y, w * 1.35, Q, pick(LAVA, 3.4 + lump * 1.6)); if (w > 3) box(off - w * 0.42, Y, w * 0.6, Q, pick(LAVA, 5 + lump * 2));
      }
      if (k >= 1 && tail < 1) for (let j = 0; j < 12; j++) {               // donde pega: la corona y las gotas que saltan
        const u = (tick / 13 + hash(j, 1, o.seed)) % 1, a = hash(j, Math.floor(tick / 13 + hash(j, 1, o.seed)), o.seed) * 6.283, d = 4 + u * 15;
        box(Math.cos(a) * d, Math.sin(a) * d * 0.5 - Math.sin(u * Math.PI) * 13, 2.6 * (1 - u * 0.5), 2.6 * (1 - u * 0.5), pick(LAVA, 6 - u * 4));
      }
      continue;
    }
    // agua: la nube se junta, llueve abajo de ella y se deshace
    const on = Math.min(1, (tick - o.born) / 14, (o.until + 10 - tick) / 26); if (on <= 0) continue;
    const X = Math.round(x - CW / 2 * p), Yc = Math.round(y - (TOP + 8) * p);
    ctx.fillStyle = `rgba(20,24,44,${(0.16 * on).toFixed(3)})`;
    for (let j = -5; j <= 5; j++) { const w = Math.sqrt(1 - (j / 5.6) ** 2) * 40; ctx.fillRect(Math.round(x - w * p), Math.round(y + j * 6 * p), Math.round(w * 2 * p), Math.ceil(6 * p)); }   // su sombra
    if (tick >= o.from - 4 && tick < o.until) for (let j = 0; j < 64; j++) {
      const c = tick / 9 + hash(j, 2, o.seed), u = c % 1, r = Math.floor(c), a = hash(j, r, o.seed + 1) * 6.283, d = Math.sqrt(hash(j, r, o.seed + 2)) * 38, gx = Math.cos(a) * d, gy = Math.sin(a) * d * 0.82;
      if (u < 0.78) { const f = u / 0.78, sy = -TOP + 20; box(gx * (0.86 + 0.14 * f), sy + (gy - sy) * f - 6, 1, 7, pick(DROP, 1 + (j % 3))); }
      else { const s = (u - 0.78) / 0.22; box(gx - 1 - s * 3, gy - s * 2, 1, 1, DROP[3]); box(gx + 1 + s * 3, gy - s * 2, 1, 1, DROP[2]); if (s < 0.4) box(gx - 1, gy, 3, 1, DROP[2]); }
    }
    ctx.globalAlpha = on; ctx.imageSmoothingEnabled = false; ctx.drawImage(cloud(Math.floor(n / 14)), X, Yc, Math.round(CW * p), Math.round(CH * p)); ctx.globalAlpha = 1;
  }
}

// ---- el temblor ----
// Cuánto se corre la vista por un terremoto cerca. Con el juego en pausa, o con «reducir movimiento» en el equipo, nada.
const still = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export function tremor(grid, cam, tile, vw, vh, now, tick, force) {
  let x = 0, y = 0; if (still?.matches || !grid.speed) return [0, 0];
  for (const q of grid.quakes ?? []) {
    const t = tile * cam.z, off = Math.max(0, Math.abs(cam.x + q.x * t - vw / 2) - vw / 2, Math.abs(cam.y + q.y * t - vh / 2) - vh / 2) / t, k = 6 * force(q, tick) / (1 + off / 12);
    x += (Math.sin(now / 23) + Math.sin(now / 37) * 0.6) * k; y += (Math.cos(now / 19) * 0.7 + Math.sin(now / 41) * 0.4) * k;
  }
  return [Math.round(x), Math.round(y)];
}
