// Las puestas de los peces, vistas a través del agua: un huevo dibujado por cada huevo que hay, así se cuenta de un vistazo cuántos
// alevines pueden nacer (cuando alguno se come uno, desaparece del dibujo).
// · Los de mar abierto (sardina, caballa, lisa, loro, lenguado, mero) son transparentes y flotan en una nubecita que se mece.
// · Los de agua dulce van pegados al fondo de la orilla: ámbar los de carpa y piraña, naranjas y más grandes los de trucha.
// · Con nido: el círculo de arena del pez globo, el hoyito limpio del pez sol y la bola amarilla del bagre. El círculo aparece de a poco,
//   a medida que el macho lo hace.
// Un día antes de nacer, a cada uno se le ven los ojos.
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { NEST, nests, GLOBO, BAGRE } from '../world/fish-ways.js';
import { tuft } from './flesh.js?v=937';
import { TILE } from './terrain-render.js?v=937';
import { inWater } from './water.js?v=937';
import { deadEgg, PALE } from '../world/egg-fate.js';

const PELAGIC = new Set([2, 3, 4, 6, 8, 9]), TX = 16;
const EGG = { 0: ['#e8c878', '#fff0c0', '#b8904a'], 1: ['#f0964a', '#ffd49a', '#b85e2c'], 5: ['#e0b060', '#fbe2a4', '#a87a38'], 7: ['#e6dcc0', '#ffffff', '#b4a684'], 10: ['#ecd890', '#fff8d0', '#b89c50'], 11: ['#ecc63a', '#fff09a', '#b48a1e'] };
const wetAt = (x, y) => inWater(Math.floor(x * TX), Math.floor(y * TX));

// El nido en el fondo. q: cuánto está hecho (en ocho pasos). U: píxeles del dibujo por casilla.
const KEPT = new Map();
function nestImg(sp, q, U, seed) {
  const key = `${sp}|${q}|${U}|${seed}`; let c = KEPT.get(key); if (c) return c;
  if (KEPT.size > 60) KEPT.clear();
  const R = NEST[sp].r * U, D = Math.ceil(R * 2 + 6) | 1, m = D >> 1;
  c = document.createElement('canvas'); c.width = c.height = D;
  const g = c.getContext('2d'), dot = (x, y, col, a) => { g.fillStyle = `rgba(${col},${a})`; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < D; y++) for (let x = 0; x < D; x++) {
    const dx = x - m, dy = (y - m) / 0.92, a0 = Math.atan2(dy, dx), bump = tuft(Math.cos(a0) * 3 + seed, Math.sin(a0) * 3), d = Math.hypot(dx, dy) / R * (1 + bump * 0.07), a = a0 + tuft(d * 4 + seed, a0 * 2) * 0.05, n = hash(x, y, seed);   // nada es perfecto: el borde y los surcos salen un poco torcidos
    if (d > 1.02) continue;
    if (sp === GLOBO) {                                                    // un sol de arena: surcos que salen del centro, y en el medio un redondel liso
      const rays = Math.cos(a * 22), wave = Math.cos(a * 22 + Math.PI);     // dos vueltas de crestas, corridas media cresta una de la otra
      if (hash(Math.floor((a + Math.PI) * 7), 3, seed) > q / 8 + 0.02) continue;   // lo que todavía no hizo
      if (d < 0.32) { dot(x, y, n > 0.8 ? '236,222,180' : '216,200,156', 0.34); if (d > 0.27 && n > 0.3) dot(x, y, '150,136,104', 0.3); continue; }
      const k = (d < 0.64 + bump * 0.05 ? rays : wave) + (n - 0.5) * 0.7, edge = Math.min(1, (1.04 - d) * 5) * (0.85 + bump * 0.2), lit = -dy > dx * 0.4;
      if (k > 0.25) dot(x, y, lit ? '232,222,186' : '204,192,152', 0.5 * edge); else if (k < -0.35) dot(x, y, '70,84,90', 0.3 * edge); else dot(x, y, '176,168,136', 0.3 * edge);
    } else {                                                             // un hoyito barrido: el borde levantado, y el fondo limpio con piedritas
      if (n > q / 8 + 0.05) continue;
      const rim = Math.max(0, 1 - Math.abs(d - 0.86) / 0.14), low = dy > 0;   // el borde sube y baja de a poco; el lado de abajo mira a la luz
      if (d > 0.95 && n > 0.55) continue;
      if (rim > n * 0.8) dot(x, y, low ? '224,210,170' : '120,116,98', 0.2 + rim * 0.26); else dot(x, y, n > 0.95 ? '150,150,144' : n > 0.88 ? '226,216,184' : '186,174,138', (sp === BAGRE ? 0.24 : 0.34) * (1 - d * 0.3));
    }
  }
  KEPT.set(key, c);
  return c;
}

const WHITE = ['#dcdcd0', '#ffffff', '#a8a898'];
export function drawFishNests(ctx, grid, cam, t, vw, vh, ms) {
  const cs = grid.critterState, tick = grid.tickNow ?? 0, U = 64, p = t / U, seen = (x, y) => x > -t && x < vw + t && y > -t && y < vh + t;
  ctx.imageSmoothingEnabled = false;
  for (const c of grid.critters ?? []) {
    if (c.gone || c.bx == null || !nests(c) || !(c.bq > 0)) continue;
    const x = cam.x + c.bx * t, y = cam.y + c.by * t; if (!seen(x, y)) continue;
    const img = nestImg(c.sp, Math.ceil(c.bq * 8), U, Math.floor(c.bx * 7 + c.by * 13) % 97), w = img.width * p;
    ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - w / 2), Math.round(w), Math.round(w));
  }
  for (const [id, list] of Object.entries(cs?.roe ?? {})) for (const r of list ?? []) {
    const x0 = cam.x + r.x * t, y0 = cam.y + r.y * t; if (!(r.n > 0) || !seen(x0, y0)) continue;
    const age = (tick - r.at) / TICKS_PER_DAY, eyes = age > 1, sea = PELAGIC.has(r.sp), seed = Math.floor(r.x * 31 + r.y * 57) + +id, q = Math.max(1, Math.round(p * (sea ? 1.5 : 1.15))), E = EGG[r.sp] ?? EGG[0], one = 4;
    for (let k = 0; k < r.n; k++) {
      // en espiral, para que no se tapen: el huevo k siempre está en el mismo lugar
      const a = k * 2.4 + hash(seed, k, 47) * 0.5, d = Math.sqrt(k + 0.4) * one * (sea ? 1.75 : r.sp === BAGRE ? 0.72 : 1.05);
      let dx = Math.cos(a) * d, dy = Math.sin(a) * d * 0.8;
      if (sea) { dx += Math.sin(ms / 1700 + k * 1.3) * 1.2; dy += Math.sin(ms / 1300 + k * 0.7) * 0.8; }   // se mecen con el agua
      if (!wetAt(r.x + dx / U, r.y + dy / U)) { dx *= 0.4; dy *= 0.4; }
      const pale = age > PALE && deadEgg(r, k);                             // se murió: blanco, sin ojitos
      egg(ctx, Math.round(x0 + dx * q), Math.round(y0 + dy * q), q, pale ? WHITE : sea ? null : E, eyes && !pale, one, (ms / 900 + k * 0.7) % 6 < 0.4);
    }
  }
}
// Un huevo de 4 × 4: redondo, con su brillo; el de mar, casi todo transparente, con el borde que brilla y una gotita de aceite.
function egg(ctx, x, y, q, E, eyes, s, wink) {
  const R = (dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + (dx - 2) * q, y + (dy - 2) * q, w * q, h * q); };
  if (E) {
    R(0, 1, 4, 2, E[0]); R(1, 0, 2, 4, E[0]); R(1, 3, 2, 1, E[2]); R(3, 2, 1, 1, E[2]); R(1, 1, 1, 1, E[1]);
  } else {
    R(0, 1, 4, 2, 'rgba(214,240,244,0.42)'); R(1, 0, 2, 4, 'rgba(214,240,244,0.42)');
    R(1, 0, 2, 1, 'rgba(248,255,255,0.95)'); R(0, 1, 1, 2, 'rgba(232,250,252,0.7)'); R(1, 3, 2, 1, 'rgba(120,176,190,0.6)'); R(3, 1, 1, 2, 'rgba(120,176,190,0.6)');
    R(2, 2, 1, 1, wink ? '#ffffff' : 'rgba(250,226,150,0.95)');
  }
  if (eyes) { R(1, 2, 1, 1, '#2a2620'); R(2, 1, 1, 1, '#2a2620'); }
}
// Lo que deja un pez al lado suyo: el capullo de baba del loro dormido, y la nubecita de arena.
export function fishMarks(ctx, c, x, y, p, L, tick, ms) {
  const q = Math.max(1, Math.round(p)), hx = c.hx ?? 1, hy = c.hy ?? 0;
  if (c.coc) {
    const w = L * 0.78, h = L * 0.46, n = Math.ceil(w * 3.4);
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2, r = 1 + Math.sin(a * 5 + ms / 2600) * 0.03, u = Math.cos(a) * w * r, v = Math.sin(a) * h * r, up = u * hy + v * hx;
      ctx.fillStyle = up < 0 ? 'rgba(236,250,246,0.62)' : 'rgba(150,196,204,0.42)';
      ctx.fillRect(Math.round(x + (u * hx - v * hy) * p), Math.round(y + (u * hy + v * hx) * p), q, q);
    }
    for (const [u, v] of [[-0.3, -0.6], [-0.1, -0.68], [0.32, -0.5]]) { ctx.fillStyle = 'rgba(250,255,252,0.7)'; ctx.fillRect(Math.round(x + (u * w * hx - v * h * hy) * p), Math.round(y + (u * w * hy + v * h * hx) * p), q, q); }
  }
  const s = c.sand > tick ? (c.sand - tick) / 70 : 0, d = c.dust > tick ? (c.dust - tick) / 25 : 0;
  if (s) { c._sx ??= c.x - hx * L / 90; c._sy ??= c.y - hy * L / 90; const X = x + (c._sx - c.x) * p * 64, Y = y + (c._sy - c.y) * p * 64; cloud(ctx, X, Y, q, 1 - s, 16, 7, s * 0.9); } else c._sx = c._sy = null;
  if (d) cloud(ctx, x, y, q, 1 - d, 12, 6, d * 0.7);
}
function cloud(ctx, x, y, q, f, n, r, a) {
  for (let k = 0; k < n; k++) { const an = hash(k, 3, 9) * 6.283, d = (0.25 + hash(k, 5, 9) * 0.75) * r * (0.35 + f * 0.9); ctx.fillStyle = `rgba(${k % 3 ? '232,216,172' : '250,240,208'},${a})`; ctx.fillRect(Math.round(x + Math.cos(an) * d * q), Math.round(y + (Math.sin(an) * d * 0.7 + f * 3) * q), q, q); }
}
