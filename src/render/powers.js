// Los poderes, dibujados: el embudo del tornado (tierra si pasa por el campo, arena en la playa, agua en el mar), el rayo que
// cae (de la tormenta o del jugador) y la mano que lleva a una criatura. La simulación está en world/tornado.js y world/powers.js.
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { force } from '../world/tornado.js';
import { FIRST_LAND } from '../world/biomes.js';

const rgb = s => s.split(' ').map(h => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]);
const PAL = {
  land: rgb('4c4048 66544f 836d5c 9f876d b9a283 d3c0a0'),
  sand: rgb('7a5f4c 98795a b5946a cdb080 e0c998 f0e0b8'),
  sea: rgb('2c5478 3f6f92 5c8eaa 84adbf aecbd2 dcebea'),
};
// ---- el tornado ----
const W = 76, H = 104, N = 24, BASE = 96;                                 // en píxeles del arte (16 por casilla); N cuadros por vuelta
const frames = new Map();
// Un cuadro: el embudo es un tubo que gira. Cada punto se busca en la pared de adelante (el ángulo sale de qué tan al costado está)
// y ahí se lee la textura, enroscada hacia arriba; así las vetas corren de un lado al otro como en un tubo de verdad.
function frame(kind, n) {
  const key = kind + n;
  let c = frames.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), d = g.createImageData(W, H), P = PAL[kind], turn = n / N, TAU = Math.PI * 2;
  const wrap = (a, y, s) => { const m = ((a % 8) + 8) % 8, f = m / 8; return vnoise(m, y, s) * (1 - f) + vnoise(m - 8, y, s) * f; };   // ruido que da la vuelta entera sin costura
  const put = (x, y, t, a = 255) => { const i = (y * W + x) * 4, q = P[Math.max(0, Math.min(5, Math.round(t)))]; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = a; };
  for (let y = 0; y < H; y++) {
    const k = (BASE - y) / BASE;                                         // 0 en el suelo, 1 arriba
    if (k >= 0) {
      const mid = W / 2 + Math.sin(k * 5 - turn * TAU) * 3.4 * Math.sin(k * Math.PI) + Math.sin(k * 2.3) * 3, w = 3.4 + 26 * k ** 1.9 + 3 * k;
      for (let x = 0; x < W; x++) {
        const u = (x + 0.5 - mid) / w, ragged = 1 + (wrap(turn * 8 + (u > 0 ? 3 : 0), y / 3.2, 7) - 0.5) * (0.22 + k * 0.3);
        if (Math.abs(u) > ragged) continue;
        const a = Math.asin(Math.max(-1, Math.min(1, u))) / TAU * 8, s = wrap(a - turn * 8 + k * 7, y / 7, 11), fine = wrap(a * 2 - turn * 16 + k * 12, y / 2.4, 12);
        if (k > 0.86 && vnoise(x / 4, y / 2.2 + turn * 0, 14) < (k - 0.86) * 6.5) continue;   // arriba se deshilacha en jirones
        const t = 3 - u * 1.5 + (s - 0.5) * 5.4 + (fine - 0.5) * 1.8 - (Math.abs(u) > ragged - 0.16 ? 0.7 : 0);
        put(x, y, t, k > 0.93 ? 150 : 232);
      }
    }
  }
  // La polvareda al pie: nubes chatas que dan vueltas, las de atrás más oscuras.
  const puffs = [];
  for (let j = 0; j < 9; j++) { const a = (j / 9 + turn) * TAU; puffs.push([W / 2 + Math.cos(a) * 14, BASE + 1 + Math.sin(a) * 3.6, 4.6 + hash(j, 1, 31) * 2.6, Math.sin(a), j]); }
  for (const [px, py, r, dep, j] of puffs.sort((a, b) => a[3] - b[3])) for (let y = Math.floor(py - r); y <= py + r; y++) for (let x = Math.floor(px - r * 1.3); x <= px + r * 1.3; x++) {
    if (x < 0 || y < 0 || x >= W || y >= H) continue;
    const u = (x + 0.5 - px) / (r * 1.3), v = (y + 0.5 - py) / r;
    if (Math.hypot(u, v) + (vnoise(x / 2.2 + j * 5, y / 2.2, 33) - 0.5) * 0.5 < 0.9) put(x, y, 3.1 - u * 0.8 - v * 1.5 + dep * 0.7, 236);
  }
  g.putImageData(d, 0, 0); frames.set(key, c);
  return c;
}
const LEAF = { land: ['#4f7d34', '#7aa648', '#8a6446', '#c8a05c'], sand: ['#e0c998', '#b5946a', '#7aa648'], sea: ['#dcebea', '#aecbd2', '#84adbf'] };
export function drawTornadoes(ctx, grid, cam, tile, vw, vh, ms, tick, alpha = 1) {
  for (const T of grid.tornados ?? []) {
    const f = force(T, tick + alpha), t = tile * cam.z, p = t / 16; if (f <= 0) continue;
    const x = cam.x + (T.lx + (T.x - T.lx) * alpha) * t, y = cam.y + (T.ly + (T.y - T.ly) * alpha) * t;
    if (x < -4 * t || x > vw + 4 * t || y < -t || y > vh + 7 * t) continue;
    const i = Math.min(grid.h - 1, Math.floor(T.y)) * grid.w + Math.min(grid.w - 1, Math.floor(T.x)), b = grid.map.bio[i], kind = b < FIRST_LAND || grid.lakeWet?.[i] ? 'sea' : b === FIRST_LAND ? 'sand' : 'land';
    const img = frame(kind, Math.floor(ms / 42) % N), rows = Math.round(H * Math.min(1, f * 1.1)), X = Math.round(x - W / 2 * p), Y = Math.round(y - BASE * p);
    ctx.fillStyle = `rgba(20,18,34,${(0.24 * f).toFixed(3)})`;             // su sombra en el suelo
    for (let j = -4; j <= 4; j++) { const w = Math.sqrt(1 - (j / 4.6) ** 2) * 25 * p; ctx.fillRect(Math.round(x - w + 3 * p), Math.round(y + (j * 1.2 + 2) * p), Math.round(w * 2), Math.ceil(p * 1.2)); }
    ctx.globalAlpha = Math.min(1, f * 1.6);
    ctx.drawImage(img, 0, 0, W, rows, X, Y, Math.ceil(W * p), Math.ceil(rows * p));   // baja de la nube hasta tocar el suelo
    if (f > 0.6) for (let j = 0; j < 16; j++) {                              // hojas, astillas o gotas que lleva dando vueltas
      const u = (ms / (2300 + hash(j, 2, 41) * 900) + hash(j, 3, 41)) % 1, a = ms / 150 + j * 2.4, r = (6 + 30 * u ** 1.6) * p, q = Math.max(1, Math.round(p * (j % 3 ? 1.5 : 2.2)));
      if (Math.sin(a) < -0.35) continue;                                   // está por detrás
      ctx.fillStyle = LEAF[kind][j % LEAF[kind].length]; ctx.fillRect(Math.round(x + Math.cos(a) * r), Math.round(y - u * 80 * p + Math.sin(a) * r * 0.25), q, Math.max(1, Math.round(q * (j & 1 ? 1 : 0.6))));
    }
    ctx.globalAlpha = 1;
  }
}

// ---- el rayo ----
// Baja quebrándose, con ramas que se pierden en el aire. Dos destellos y se afina hasta apagarse. Píxeles, no líneas.
const LIFE = 460;
export function drawBolt(ctx, grid, cam, tile, vw, vh, now) {
  const b = grid.bolt;
  if (!b) return;
  if (b.t == null) b.t = now;
  const age = now - b.t;
  if (age > LIFE) { grid.bolt = null; return; }
  const k = age / LIFE, on = age < 110 || (age > 150 && age < 250) ? 1 : age < 150 ? 0.25 : 1 - (k - 0.54) / 0.46;
  const t = tile * cam.z, p = Math.max(1, Math.round(t / 11)), x = cam.x + (b.x ?? b.i % grid.w + 0.5) * t, y = cam.y + (b.y ?? ((b.i / grid.w) | 0) + 0.6) * t;
  ctx.fillStyle = `rgba(226,232,255,${(0.34 * on * (1 - k)).toFixed(3)})`; ctx.fillRect(0, 0, vw, vh);   // el fogonazo
  if (x < -vw || x > vw * 2 || y < -40) return;
  const seed = b.i * 7 + 3, rows = Math.max(1, Math.ceil(Math.min(y + 12, vh + 60) / p)), bot = Math.ceil((y + 12) / p);
  // el camino: por tramos de 5 a 13 filas, cada uno torcido para un lado; se endereza al llegar
  const path = [], knots = []; let cx = (hash(seed, 1, 4) - 0.5) * 46, r = 0, n = 0;
  while (r < bot) {
    const len = 5 + Math.floor(hash(seed, n, 5) * 9), end = Math.min(bot, r + len), left = bot - r, to = end === bot ? 0 : cx * (1 - len / Math.max(len, left)) + (hash(seed, n, 6) - 0.5) * Math.min(20, left);
    for (let j = r; j < end; j++) path.push(cx + (to - cx) * (j - r + 1) / (end - r));
    if (n && hash(seed, n, 8) < 0.42) knots.push([end, to]);
    cx = to; r = end; n++;
  }
  const px = Math.round(x / p) * p, row = (j, u, w, col) => { ctx.fillStyle = col; ctx.fillRect(px + Math.round(u - w / 2) * p, (j * p) - 12, w * p, p); };
  const draw = (halo, core) => {
    for (const [r0, u0] of knots) {                                      // las ramas
      const side = hash(r0, seed, 9) < 0.5 ? -1 : 1, len = Math.min(26, 8 + hash(r0, seed, 10) * 24); let u = u0;
      for (let j = 0; j < len; j++) { const st = side * (0.4 + hash(r0 + (j >> 2), seed, 11) * 1.5); if (r0 + j < bot - 3) row(r0 + j, u + st / 2, Math.max(1, Math.ceil(Math.abs(st))) + halo, core ? '#fdf6d8' : 'rgba(150,170,255,.35)'); u += st; }
    }
    for (let j = 0; j < Math.min(rows, path.length); j++) {
      const u = path[j], d = Math.ceil(Math.abs(u - (path[j - 1] ?? u))), w = Math.max(1, Math.round(on * 3)) + d;
      row(j, (u + (path[j - 1] ?? u)) / 2, w + halo, core ? '#ffffff' : 'rgba(150,170,255,.4)');
      if (core && w > 2) row(j, (u + (path[j - 1] ?? u)) / 2 + w / 2, 1, '#ffe9a0');
    }
  };
  ctx.globalAlpha = Math.max(0, on); draw(4, false); draw(0, true);
  for (let j = 0; j < 14; j++) {                                          // donde pega: chispas que saltan
    const a = Math.PI + hash(j, seed, 12) * Math.PI, d = (2 + hash(j, seed, 13) * 13) * Math.min(1, k * 4), g = k * k * 16;
    ctx.fillStyle = j % 3 ? '#ffe9a0' : '#ffffff'; ctx.fillRect(px + Math.round(Math.cos(a) * d) * p, Math.round(y) + Math.round(Math.sin(a) * d * 0.8 + g) * p, p * (j % 4 ? 1 : 2), p);
  }
  ctx.globalAlpha = 1;
}

// ---- la balanza ----
// La onda de luz que cruza el mapa, la balanza que se hamaca donde se tocó hasta quedar pareja, y los que se llevó: cada uno se
// deshace en motas, primero del lado por donde le llegó la onda. art(id): los dibujos de ui/icons-god.js; tint(k): el color de cada especie.
const MOTE = ['#fff6d0', '#f8d766', '#ecbb42'], FADE = 1900;
export function drawBalance(ctx, grid, cam, tile, vw, vh, now, alpha, art, tint) {
  const B = grid.balance; if (!B) return;
  B.at ??= now; if (B.done) B.over ??= now;
  const t = tile * cam.z, p = Math.max(1, Math.round(t / 16)), left = B.over == null ? 1 : Math.max(0, 1 - (now - B.over) / 900), cx = cam.x + B.x * t, cy = cam.y + B.y * t, r = (B.lr + (B.r - B.lr) * Math.min(1, alpha)) * t;
  const veil = 0.26 * Math.min(1, (now - B.at) / 500) * left;            // el mundo se apaga un poco
  if (veil > 0) { ctx.fillStyle = `rgba(24,16,40,${veil.toFixed(3)})`; ctx.fillRect(0, 0, vw, vh); }
  if (left > 0) {                                                        // el frente: chispas en círculo, más ralas hacia adentro
    const q = Math.max(2, p), n = Math.min(900, Math.ceil(r * 6.283 / (q * 1.7)));
    for (let k = 0; k < n; k++) {
      const a = k / n * 6.283, c = Math.cos(a), s = Math.sin(a); if (cx + c * r < -40 || cx + c * r > vw + 40 || cy + s * r < -40 || cy + s * r > vh + 40) continue;
      const w = (vnoise(c * 7 + 9, s * 7 + 9, 61) - 0.5) * 12 * q, f = hash(k, 3, 62), back = f * f * 26 * q;
      for (const [d, col, al, g] of [[q * 2, MOTE[2], 0.3, 4], [0, MOTE[0], 0.95, 2], [q * 2, MOTE[1], 0.7, 1], [back, MOTE[k % 3], 0.75 - f * 0.55, 1]]) { ctx.globalAlpha = al * left; ctx.fillStyle = col; const R = Math.max(0, r + w - d); ctx.fillRect(Math.round((cx + c * R) / q - g / 2) * q, Math.round((cy + s * R) / q - g / 2) * q, q * g, q * g); }
    }
    const k = (now - B.at) / 1000, swing = Math.cos(k * 3.4) * Math.exp(-k * 0.55), img = art('balance' + Math.max(0, Math.min(4, Math.round(2 + swing * 2.6)))), z = Math.max(2, Math.min(4, Math.round(t / 14)));
    ctx.globalAlpha = Math.min(1, k * 3) * left; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, Math.round(cx - 20 * z), Math.round(cy - (38 + Math.min(1, k * 2) * 4) * z), 40 * z, 40 * z);
  }
  for (const [j, d] of B.dust.entries()) {
    d.at ??= now; const age = now - d.at; if (age > FADE) continue;
    const x = cam.x + d.x * t, y = cam.y + d.y * t, R = d.size * t * 0.62; if (x < -60 || y < -60 || x > vw + 60 || y > vh + 60) continue;
    const n = Math.max(3, Math.min(180, Math.round((R / p) ** 2 * 1.5))), from = Math.atan2(d.y - B.y, d.x - B.x), col = tint(d.k) ?? MOTE[1];
    for (let k = 0; k < n; k++) {
      const a = hash(k, j, 63) * 6.283, l = Math.sqrt(hash(k, j, 64)), u = Math.cos(a) * l, v = Math.sin(a) * l, wait = (u * Math.cos(from) + v * Math.sin(from) + 1) * 260 + hash(k, j, 65) * 160, m = Math.max(0, age - wait) / (FADE - 700);
      if (m >= 1) continue;
      ctx.globalAlpha = 1 - m * m; ctx.fillStyle = m > 0.12 ? MOTE[k % 3] : k % 4 ? col : MOTE[0];
      ctx.fillRect(Math.round(x + u * R + (Math.cos(from) * 0.5 + (hash(k, j, 66) - 0.5) * 0.7 + Math.sin(m * 7 + k) * 0.12) * m * t), Math.round(y - R * 0.35 + v * R * 0.7 - m * m * (1 + hash(k, j, 67)) * t), p, p);
    }
  }
  ctx.globalAlpha = 1;
  if (B.over != null && now - B.over > FADE) grid.balance = null;
}

// ---- la mano ----
// x, y: dónde está la punta de los dedos, en la pantalla. En el celular va más arriba que el dedo, que si no la tapa.
export function drawHand(ctx, x, y, img) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, Math.round(x) - 19, Math.round(y) - 27);
}
