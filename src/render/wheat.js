// El trigo nace del suelo: cada mata tiene su lugar fijo en el mundo, no en la casilla, así que ninguna se repite y el campo
// se ve como una sola mancha viva. Llena la misma forma despareja que la tierra arada (plowAt de ground.js), ralea y se achica
// hacia los bordes, y sube, espiga y dora de a manchones, porque cada mata toma el crecimiento de las casillas que tiene cerca.
// Lo que comieron las plagas falta de verdad. El viento pasa por el campo en ondas, sin saltos de una casilla a otra.
// Cada casilla guarda su lámina: 6 momentos del viento en dos franjas (la de atrás y la de adelante), para que quien camina por
// el campo quede metido entre las espigas. Se vuelve a pintar solo cuando cambia algo ahí o al lado.
import { FARM } from '../world/farm.js';
import { hash } from '../core/rng.js';
import { vnoise } from './noise.js';
import { half } from './plants.js?v=307';
import { plowAt } from './ground.js?v=307';

export const PHASES = 6;
const FW = 32, FH = 32, MX = 8, UP = 18;                 // cuadro de cada franja, margen a los costados y lugar arriba para las espigas
const CW = 3.2, CH = 2.7;                                // cada cuánto hay una mata (en puntos de dibujo, 16 por casilla)
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), pack = c => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;

// Edad q: 0 a 1 mientras crece, 1 a 2 madura y al final se pasa. pal: de la base en sombra a la punta con sol; ear: sombra, medio, luz.
// De alto llega al pecho de un aldeano: más alto lo tapaba entero.
const AGES = [
  { q: 0.1, h: 2, pal: ['#2f6b3c', '#46903f', '#6cb548', '#98d65c', '#b8e678'] },
  { q: 0.42, h: 4, pal: ['#285c3a', '#377a3c', '#4f9a40', '#74ba4c', '#a0d862'] },
  { q: 0.68, h: 6, pal: ['#22503a', '#2f6c3c', '#43883e', '#62a845', '#8cc658'] },
  { q: 0.9, h: 7, pal: ['#3a5634', '#547638', '#76963e', '#9ab44a', '#bccb60'], ear: ['#8c9440', '#bcbe56', '#e2dc84'] },
  { q: 1.12, h: 7, pal: ['#6b4a34', '#926a34', '#b88e3a', '#d8b048', '#ecca62'], ear: ['#b07a2e', '#e4b440', '#fce68c'] },
  { q: 1.55, h: 7, pal: ['#6b4a34', '#926a34', '#b88e3a', '#d8b048', '#ecca62'], ear: ['#b07a2e', '#e4b440', '#fce68c'] },
  { q: 1.8, h: 6, pal: ['#4c4040', '#665444', '#80694c', '#998258', '#ae9a6c'], ear: ['#6c5844', '#947c58', '#b8a47c'] },
];
const looks = [];                                         // los tonos intermedios, ya mezclados: 40 edades
function look(q) {
  const n = clamp(Math.round(q * 20), 0, 40);
  if (looks[n]) return looks[n];
  const v = n / 20; let k = 0; while (k < AGES.length - 2 && AGES[k + 1].q < v) k++;
  const a = AGES[k], b = AGES[k + 1], t = clamp((v - a.q) / (b.q - a.q), 0, 1), mix = (x, y) => x.map((c, i) => { const p = hex(c), r = hex(y[i]); return pack(p.map((w, j) => Math.round(w + (r[j] - w) * t))); });
  const ear = b.ear && (a.ear || t > 0.4) ? mix(a.ear ?? b.ear, b.ear) : null;
  return (looks[n] = { h: a.h + (b.h - a.h) * t, pal: mix(a.pal, b.pal), ear });
}
const SEED = pack(hex('#e0cd9a')), SNOW = [pack(hex('#cfdaed')), pack(hex('#f6f9fd'))], SHADE = ((92 << 24) | (34 << 16) | (24 << 8) | 34) >>> 0;

// ---- qué hay sembrado ----
let grid = null, map = null, sown = null, age = null, W = 0, H = 0;
const live = new Set(), sheets = new Map();
export function syncWheat(g) {
  if (g !== grid || g.map !== map) { grid = g; map = g.map; W = g.w; H = g.h; sown = new Float32Array(W * H); age = new Float32Array(W * H); live.clear(); sheets.clear(); }
  for (const i of g.farmList) {
    const f = g.farm[i]; if (f < FARM.SOWN || g.crop[i]) continue;      // girasoles y algodón van aparte (herbs.js)
    sown[i] = 1; live.add(i); age[i] = f === FARM.RIPE ? 1 + Math.min(1, g.growth[i] / 3) : Math.min(1, g.growth[i]);
  }
  for (const i of live) if (g.farm[i] < FARM.SOWN || g.crop[i]) { sown[i] = age[i] = 0; live.delete(i); sheets.delete(i); }
}
const at = (a, x, y) => x < 0 || y < 0 || x >= W || y >= H ? 0 : a[y * W + x];
const hurt = i => Math.min(5, Math.round((grid.cropHurt?.get(i) ?? 0) * 5));
// Un número que cambia cuando cambia algo que se ve en la casilla: su edad, la de las vecinas, la forma del campo, los mordiscos y la nieve.
function stateOf(i) {
  const x = i % W, y = (i / W) | 0; let k = grid.season === 3 ? 7 : 3;
  for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) {
    const s = at(sown, x + a, y + b);
    k = Math.imul(k, 31) + (s ? 2 + Math.round(at(age, x + a, y + b) * 14) : 0) | 0;
  }
  return Math.imul(k, 31) + hurt(i) | 0;
}
// La edad en un punto: el promedio de las casillas sembradas de alrededor, así no se ve dónde termina una y empieza otra.
function ageAt(fx, fy) {
  const x0 = Math.floor(fx - 0.5), y0 = Math.floor(fy - 0.5), ax = fx - 0.5 - x0, ay = fy - 0.5 - y0; let v = 0, k = 0;
  for (let b = 0; b < 2; b++) for (let a = 0; a < 2; a++) if (at(sown, x0 + a, y0 + b)) { const w = (a ? ax : 1 - ax) * (b ? ay : 1 - ay); v += w * at(age, x0 + a, y0 + b); k += w; }
  return k ? v / k : 0;
}

// Las matas que nacen en esta casilla, más las que se asoman por un borde donde no hay más trigo. De atrás hacia adelante.
function plantsOf(tx, ty) {
  const s = map.seed ?? 1, X0 = tx * 16, Y0 = ty * 16, out = [];
  for (let cy = Math.floor((Y0 - 6) / CH); cy <= (Y0 + 22) / CH; cy++) for (let cx = Math.floor((X0 - 6) / CW); cx <= (X0 + 22) / CW; cx++) {
    const X = Math.round((cx + 0.5 + (cy & 1) * 0.5 + (hash(cx, cy, s + 120) - 0.5) * 0.95) * CW), Y = Math.round((cy + 0.5 + (hash(cx, cy, s + 121) - 0.5) * 0.9) * CH);
    const x = X - X0, y = Y - Y0;
    if (x < -5 || x > 20 || y < -5 || y > 20) continue;
    const ox = Math.floor(X / 16), oy = Math.floor(Y / 16);
    if ((ox !== tx || oy !== ty) && at(sown, ox, oy)) continue;           // es de la vecina
    const fx = (X + 0.5) / 16, fy = (Y + 0.5) / 16, F = plowAt(sown, W, H, fx, fy, s), r = hash(cx, cy, s + 122);
    if (F < 0.45 || r > 0.42 + (F - 0.45) * 5) continue;                    // en el borde queda ralo
    if (hash(cx, cy, s + 123) < hurt(ty * W + tx) * 0.15) continue;         // la comieron
    const patch = vnoise(X / 23, Y / 17, s + 124) - 0.5, q = clamp(ageAt(fx + (vnoise(X / 9, Y / 9, s + 131) - 0.5) * 1.5 + (hash(cx, cy, s + 132) - 0.5) * 0.5, fy + (vnoise(X / 9, Y / 9, s + 133) - 0.5) * 1.5) + patch * 0.22 + (hash(cx, cy, s + 125) - 0.5) * 0.1, 0, 2);
    if (q > 0.5 && vnoise(X / 7, Y / 5, s + 126) < 0.13) continue;          // algún hueco donde no prendió
    out.push({ x, y, X, Y, q, r: hash(cx, cy, s + 127), k: hash(cx, cy, s + 128), size: 0.72 + 0.28 * clamp((F - 0.45) * 4, 0, 1) + (vnoise(X / 11, Y / 9, s + 129) - 0.5) * 0.4, sun: (vnoise(X / 15, Y / 10, s + 130) - 0.5) * 1.7 });
  }
  return out.sort((a, b) => a.y - b.y);
}

function paint(c, tx, ty) {
  const ctx = c.getContext('2d'), w = c.width, img = ctx.createImageData(w, c.height), px = new Uint32Array(img.data.buffer), all = plantsOf(tx, ty), snow = grid.season === 3;
  for (let row = 0; row < 2; row++) for (let ph = 0; ph < PHASES; ph++) {
    const put = (x, y, col, under) => { const u = x + MX, v = y + UP - (row ? 8 : -5); if (u < 0 || u >= FW || v < 0 || v >= FH) return; const o = (row * FH + v) * w + ph * FW + u; if (!under || !px[o]) px[o] = col; };
    for (const p of all) {
      if ((p.y >= 8 ? 1 : 0) !== row) continue;
      if (p.q < 0.07) { put(p.x, p.y, SEED); continue; }                    // recién sembrado: granos en la tierra
      const L = look(p.q), h = Math.max(2, Math.round(L.h * p.size + (p.k - 0.5) * 2)), wave = Math.sin(ph / PHASES * Math.PI * 2 - p.X * 0.06 - p.Y * 0.035 + (p.r - 0.5) * 0.9);
      const bend = h < 4 ? 0 : (wave > 0.5 ? 2 : wave > -0.25 ? 1 : 0) * Math.min(1, h / 6), old = p.q > 1.65, lean = y => Math.round(bend * (y / h) ** 2 + (p.r - 0.5) * 1.6 * y / h);
      const tone = (u, k) => L.pal[clamp(Math.round(u * 3.5 + p.sun + k), 0, 4)];
      put(p.x - 1, p.y + 1, SHADE, true); put(p.x, p.y + 1, SHADE, true); put(p.x + 1, p.y + 1, SHADE, true); if (h > 4) put(p.x + 2, p.y + 1, SHADE, true);
      if (h <= 3) {                                                        // brote: dos o tres hojitas abiertas
        for (let y = 0; y < h; y++) put(p.x, p.y - y, tone(y / (h - 1), 0));
        put(p.x - 1, p.y - h + (p.r < 0.5 ? 0 : 1), L.pal[4]); if (p.k > 0.35) put(p.x + 1, p.y - h + 1, L.pal[2]);
        continue;
      }
      const stalks = p.k < 0.3 ? [[-1, 1], [0, 0]] : p.k < 0.6 ? [[1, 2], [0, 0]] : [[1, 1], [-1, 2], [0, 0]];
      for (const [side, less] of stalks) {
        const n = h - less;
        for (let y = 0; y < n; y++) put(p.x + side + lean(y) + (side && y > n * 0.6 ? side * (p.r > 0.6 ? 1 : 0) : 0), p.y - y, tone(y / (n - 1), side < 0 ? 0.4 : side > 0 ? -0.7 : 0));
      }
      if (p.q < 1 && p.q > 0.25) { const y = Math.round(h * (0.35 + p.r * 0.3)), d = p.k > 0.5 ? 1 : -1; put(p.x + d * 2 + lean(y), p.y - y - 1, tone(0.8, 0)); put(p.x - d * 2 + lean(y), p.y - y + 1, tone(0.5, 0)); }   // hojas que se abren
      if (L.ear) {
        const ex = p.x + lean(h) + (old ? 1 : 0), ey = p.y - h - (old ? 0 : 2), len = p.r < 0.35 ? 3 : 4, lit = p.sun > 0.35 ? 1 : p.sun < -0.45 ? -1 : 0, E = L.ear;   // la espiga: granos con luz a la izquierda
        for (let q = 0; q < len; q++) { put(ex, ey + q, E[clamp((q < 2 ? 2 : 1) + Math.min(0, lit), 0, 2)]); if (q || p.k > 0.5) put(ex + 1, ey + q, E[clamp((q % 2 ? 0 : 1) + Math.max(0, lit), 0, 2)]); }
        if (!old && p.k > 0.45) put(ex + (bend > 1 ? 1 : 0), ey - 1, E[1]);
        if (snow && p.k > 0.72) { put(ex, ey, SNOW[1]); put(ex + 1, ey + 1, SNOW[0]); }
      } else if (snow && p.k > 0.8) put(p.x + lean(h - 1), p.y - h + 1, SNOW[1]);
    }
  }
  ctx.putImageData(img, 0, 0);
}

let spent = 0, frame = 0;
export const wheatFrame = () => { spent = 0; frame++; };              // al empezar cada cuadro: el tiempo que se puede gastar en repintar
function sheetOf(i) {
  let e = sheets.get(i); if (e && (e.seen === frame || (i + frame) % 8)) return e;   // cada casilla se revisa una vez cada 8 cuadros
  const k = stateOf(i); if (e) e.seen = frame;
  if (e && (e.k === k || spent > 5)) return e;                // si cambió mucho junto, lo que falta va en los cuadros que siguen
  if (!e && spent > 14) return null;                          // al abrir un mundo o acercarse aparece todo en unos pocos cuadros
  if (!e) { const c = document.createElement('canvas'); c.width = FW * PHASES; c.height = FH * 2; sheets.set(i, e = { c, seen: frame }); }
  const t = performance.now(); paint(e.c, i % W, (i / W) | 0); e.k = k; e.far = null; spent += performance.now() - t;
  return e;
}
export const wheatPhase = timeMs => Math.floor(timeMs / 640) % PHASES;
// Pega una franja (0 atrás, 1 adelante). x, y: esquina de la casilla en pantalla; t: cuánto mide.
export function drawWheat(ctx, i, row, x, y, t, timeMs, far = false) {
  const e = sheetOf(i); if (!e) return;
  const S = t / 16, ph = wheatPhase(timeMs), d = far ? 2 : 1, img = far ? e.far ??= half(e.c) : e.c;
  ctx.drawImage(img, ph * FW / d, row * FH / d, FW / d, FH / d, x - MX * S, y + ((row ? 8 : -5) - UP) * S, FW * S, FH * S);
}
