// Lo que levanta la gente en la isla de hielo (world/ice-folk.js): el iglú bloque por bloque, el depósito de nieve y los troncos que trae el mar.
// A 32 puntos por casilla, como el hielo. El iglú se calcula como una media esfera de verdad mirada desde arriba y adelante: cada punto sabe a qué
// bloque pertenece, así que a medio hacer se ven los que faltan, el piso y la pared de adentro.
import { RAW_MEATS } from '../data/meats.js';
import { Art, M, framed, nz } from './build-kit.js?v=930';

const EL = 0.62, SE = Math.sin(EL), CE = Math.cos(EL), R = 42, W = 108, H = 90, CX = 50, CY = 50;   // inclinación de la mirada, radio y lugar del centro del piso
const COURSES = 5, PER = [14, 13, 11, 8, 4], ALL = PER.reduce((a, b) => a + b, 0), L = [-0.52, -0.34, 0.78];   // hiladas y bloques de cada una; la luz viene de arriba a la izquierda
const PI = Math.PI;
// Qué bloque hay en ese punto de la media esfera. La hilada sube en espiral: el último de una apoya en el primero de la otra.
function blockAt(X, Y, Z) {
  const lat = Math.asin(Math.min(1, Z)) / (PI / 2), lon = (Math.atan2(X, -Y) + PI) / (2 * PI), h = Math.pow(lat, 0.92) * COURSES - (lon - 0.5) * 0.35, c = Math.max(0, Math.min(COURSES - 1, Math.floor(h))), n = PER[c], q = ((lon + c * 0.37) % 1) * n, b = Math.floor(q);
  let id = b; for (let i = 0; i < c; i++) id += PER[i];
  return { id, edge: h - c < 0.14 && c > 0 ? 1 : q - b < 0.1 * n / 13 + 0.02 ? 2 : 0, c };
}
const cache = new Map();
// done: de 0 a 1, cuánto está levantado. lit: con la lámpara prendida adentro.
export function iglooArt(done, lit) {
  const lay = Math.round(done * 16) / 16, key = lay + (lit ? 'L' : ''); if (cache.has(key)) return cache.get(key);
  const A = new Art(W, H), S = M.snow, whole = done >= 1, up = Math.ceil(lay * ALL), glow = lit ? M.glass : null;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - CX) / R, v = (CY - y - 0.5) / R, r2 = u * u + v * v; if (r2 > 1) continue;
    const s = Math.sqrt(1 - r2), at = k => [u, v * SE - k * s * CE, v * CE + k * s * SE], [X, Y, Z] = at(1);
    if (Z >= 0) {
      const b = blockAt(X, Y, Z);
      if (b.id < up) {
        const d = X * L[0] + Y * L[1] + Z * L[2]; let t = 1.7 + d * 3.1 + (nz(b.id, b.c, 7) - 0.5) * 0.55; if (b.edge) t -= b.edge === 1 ? 0.95 : 0.75;
        if (Z < 0.09) t -= 0.7; A.put(x, y, S, Math.max(0.6, t)); continue;
      }
    }
    const [X2, Y2, Z2] = at(-1);                                            // la pared del fondo, vista desde arriba por donde todavía no hay techo
    if (Z2 >= 0) { const b = blockAt(X2, Y2, Z2); if (b.id < up) { A.put(x, y, S, (b.edge ? 0.8 : 1.9) + X2 * 0.8 + (nz(b.id, 4) - 0.5) * 0.5); continue; } }
    const gy = v / SE; if (u * u + gy * gy < 0.97) A.put(x, y, S, 2.9 + (gy > 0.55 ? -1 : 0) + (nz(x >> 2, y >> 1, 3) > 0.86 ? 0.7 : 0));   // el piso, pisado y hundido
  }
  if (!whole) {                                                             // el canto de arriba de lo levantado agarra la luz
    for (let x = 0; x < W; x++) for (let y = 1; y < H; y++) if (A.has(x, y) && A.t[y * W + x] > 2.2 && !A.has(x, y - 1) && lay > 0) { A.put(x, y, S, 5); break; }
    for (const [x, y] of [[92, 62], [97, 66], [88, 68]].slice(0, lay < 0.95 ? 3 : 1)) { A.box(x, y - 4, 8, 2, S, 5); A.box(x, y - 2, 8, 4, S, 3); A.box(x + 6, y - 2, 2, 4, S, 2); A.box(x, y + 2, 8, 1, S, 1); }   // bloques cortados, esperando
  } else {
    // el túnel de entrada: bajo y corto, corta el viento
    const tx = CX + 8, r = 13;
    for (let k = 0; k <= 14; k++) { const by = CY + 0.8 * R * SE + k; for (let dx = -r; dx <= r; dx++) { const h = Math.round(Math.sqrt(r * r - dx * dx) * 0.98); for (let j = 0; j <= h; j++) A.put(Math.round(tx + dx), Math.round(by - j), S, 2.6 - dx / r * 1.3 + j / r * 1.5 - (k % 7 === 6 ? 0.9 : 0)); } }
    const fy = Math.round(CY + 0.8 * R * SE + 14);
    for (let dx = -r; dx <= r; dx++) { const h = Math.sqrt(r * r - dx * dx) * 0.98; for (let j = 0; j <= h; j++) { const a = Math.atan2(j, dx), e = Math.hypot(dx, j) / r, joint = Math.abs((a / PI * 5) % 1) < 0.09; A.put(tx + dx, fy - j, S, e > 0.9 ? 4.6 - dx / r * 0.6 : 3.7 - dx / r * 0.8 - (joint ? 1.2 : 0)); } }
    for (let dx = -8; dx <= 8; dx++) { const h = Math.sqrt(64 - dx * dx) * 1.05; for (let j = 0; j <= h; j++) A.put(tx + dx, fy - j, glow ?? M.dark, glow ? 1.2 + (1 - j / 9) * 2.6 - Math.abs(dx) * 0.12 : 0.4 + (j < 2 ? 0.9 : 0)); }
    // la ventana: una placa de hielo claro entre los bloques
    const wx = CX - 21, wy = CY - 15; A.box(wx - 1, wy - 1, 11, 10, S, 1.6);
    for (let j = 0; j < 8; j++) for (let i = 0; i < 9; i++) A.put(wx + i, wy + j, glow ?? M.slate, glow ? 3.4 - Math.hypot(i - 4, j - 4) * 0.35 : 4.4 - (i + j) * 0.12);
  }
  const c = framed(A.done(0)); cache.set(key, c); return c;
}
const picks = new Map();
const picked = (key, mk) => { if (!picks.has(key)) picks.set(key, framed(mk(), true)); return picks.get(key); };

// El iglú en el mapa. t: píxeles por casilla.
export function drawIgloo(ctx, x, y, t, st, sel) {
  const S = t / 32, done = st.igloo ? 1 : (st.blocks ?? 0) / 16, lit = !!(st.igloo && st.lit), X = x - (CX + 1) * S, Y = y + 0.35 * t - (CY + 1) * S;
  ctx.fillStyle = 'rgba(58,82,130,0.24)'; ctx.beginPath(); ctx.ellipse(x + 9 * S, y + 0.35 * t + 5 * S, R * 1.06 * S, R * 0.62 * S, 0, 0, PI * 2); ctx.fill();
  const c = iglooArt(done, lit); ctx.drawImage(sel ? picked(done + (lit ? 'L' : ''), () => iglooBare(done, lit)) : c, X, Y, c.width * S, c.height * S);
}
const iglooBare = (done, lit) => { const c = iglooArt(done, lit), o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').drawImage(c, -1, -1); return o; };

// ---- el depósito de nieve ----
// Un corral bajo de bloques con lo que de verdad hay guardado: carne y pescado helados, cueros, huesos, madera, grasa.
const stores = new Map();
export function cacheArt(n) {
  const lv = k => Math.min(3, Math.ceil((n(k) ?? 0) / 5)), food = Math.min(4, Math.ceil((RAW_MEATS.reduce((a, k) => a + (n(k) ?? 0), 0) + (n('fish') ?? 0)) / 4)), key = [food, lv('hide'), lv('bones'), lv('wood'), lv('blubber'), n('spear') > 0 ? 1 : 0].join('');
  if (stores.has(key)) return stores.get(key);
  const A = new Art(48, 38), S = M.snow, block = (x, y, w, h = 6) => { A.box(x, y, w, 2, S, 5); A.box(x, y + 2, w, h - 2, S, 3); A.box(x, y + h - 1, w, 1, S, 1.4); A.box(x + w - 1, y + 1, 1, h - 1, S, 2); };
  for (let i = 0; i < 4; i++) block(4 + i * 10, 10, 10); block(2, 15, 6, 7); block(40, 15, 6, 7); block(1, 22, 6, 7); block(41, 22, 6, 7);
  for (let y = 17; y < 31; y++) for (let x = 8; x < 41; x++) if (!A.has(x, y)) A.put(x, y, S, y < 19 ? 1.6 : 2.6);
  if (n('spear') > 0) { A.line(37, 3, 34, 24, M.wood, 3, 2); A.line(37, 0, 37, 3, M.stone, 4, 2); }
  for (let i = 0; i < lv('wood'); i++) { A.box(10, 26 - i * 3, 13, 3, M.log, 3); A.box(10, 26 - i * 3, 13, 1, M.log, 4.4); A.box(22, 26 - i * 3, 2, 3, M.log, 5); }
  for (let i = 0; i < lv('hide'); i++) { A.box(25, 19 - i * 2, 12, 4, M.stone, 2.4); A.box(25, 19 - i * 2, 12, 1, M.stone, 3.8); }
  const beef = [[25, 24], [31, 26], [18, 21], [28, 20]]; for (let i = 0; i < food; i++) { const [x, y] = beef[i]; A.box(x, y, 7, 4, M.red, 3.2); A.box(x, y, 7, 1, M.red, 4.6); A.box(x, y + 3, 7, 1, M.red, 1.6); A.box(x + 6, y + 1, 1, 2, M.cloth, 4); }
  for (let i = 0; i < lv('blubber'); i++) { A.box(12 + i * 6, 19, 5, 4, M.cloth, 4); A.box(12 + i * 6, 22, 5, 1, M.cloth, 2.4); }
  for (let i = 0; i < lv('bones'); i++) A.line(36 + (i % 2), 27 - i * 2, 40, 25 - i * 2, M.cloth, 4.6, 2);
  const c = A.done(0); stores.set(key, c); return c;
}
export function drawCache(ctx, x, y, t, inv, sel) {
  const S = t / 32, c = cacheArt(k => inv?.items?.[k] ?? 0), f = sel ? framed(c, true) : framed(c);
  ctx.fillStyle = 'rgba(58,82,130,0.2)'; ctx.beginPath(); ctx.ellipse(x + 3 * S, y + 7 * S, 25 * S, 10 * S, 0, 0, PI * 2); ctx.fill();
  ctx.drawImage(f, x - 25 * S, y - 24 * S, f.width * S, f.height * S);
}

// ---- los troncos que trae el mar ----
// Pelados y grises de tanta agua. En el mar asoma el lomo, con su espuma; varados se ven enteros, con nieve encima.
const logs = new Map();
function logArt(a, wet) {
  const key = a + (wet ? 'w' : ''); if (logs.has(key)) return logs.get(key);
  const A = new Art(44, 22), len = 27 + a * 3, tilt = [0.12, -0.1, 0.2, -0.18][a], B = M.log;
  for (let i = 0; i < len; i++) { const cy = 11 + (i - len / 2) * tilt, r = 3.4 - i / len * 1.1 + (nz(i >> 2, a) - 0.5) * 0.6; for (let j = -Math.round(r); j <= Math.round(r); j++) A.put(6 + i, Math.round(cy + j), nz(i >> 3, j + 20, a) > 0.55 ? M.sand : B, 2.9 - j / r * 1.5 - (nz(i >> 2, j + 9, a) > 0.78 ? 0.9 : 0)); }
  const y0 = 11 - len / 2 * tilt; for (let j = -3; j <= 3; j++) for (let i = -2; i <= 1; i++) if (i * i / 4 + j * j / 11 < 1) A.put(6 + i, Math.round(y0 + j), B, 4.6 - (Math.abs(j) === 2 ? 1.2 : 0));   // el corte
  const k = 6 + Math.round(len * 0.62), ky = 11 + (len * 0.12) * tilt; A.line(k, ky - 2, k + 4, ky - 7, B, 3.4, 2);
  if (wet) { for (let x = 0; x < 44; x++) for (let y = 21; y > 0; y--) if (A.has(x, y)) { A.cut(x, y); if (A.has(x, y - 1)) A.cut(x, y - 1); break; } }
  else for (let i = 4; i < len - 3; i++) if (nz(i >> 1, a, 5) > 0.42) A.put(6 + i, Math.round(11 + (i - len / 2) * tilt - 3), M.snow, 5);
  const c = A.done(0); logs.set(key, c); return c;
}
export function drawLogs(ctx, grid, cam, tile, vw, vh, timeMs) {
  const t = tile * cam.z, S = t / 32;
  for (const o of grid.critterState?.drift ?? []) {
    const wet = o.s === 'sea', x = cam.x + o.x * t, y = cam.y + o.y * t + (wet ? Math.sin(timeMs / 700 + o.a) * 1.2 * S : 0); if (x < -t * 2 || y < -t * 2 || x > vw + t * 2 || y > vh + t * 2) continue;
    if (wet) { ctx.fillStyle = 'rgba(222,240,248,0.5)'; ctx.fillRect(Math.round(x - 17 * S), Math.round(y + 2 * S), 34 * S, S); ctx.fillRect(Math.round(x - 11 * S), Math.round(y + 4 * S), 20 * S, S); }
    else { ctx.fillStyle = 'rgba(58,82,130,0.24)'; ctx.beginPath(); ctx.ellipse(x + 2 * S, y + 4 * S, 17 * S, 4 * S, 0, 0, PI * 2); ctx.fill(); }
    ctx.drawImage(logArt(o.a & 3, wet), x - 21 * S, y - 11 * S, 44 * S, 22 * S);
  }
}

// La soga de cuero con que arrastran a la foca: floja en el medio, punto por punto.
export function drawTow(ctx, x0, y0, x1, y1, S) {
  const n = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / S)); ctx.fillStyle = '#6b4a34';
  for (let i = 0; i <= n; i++) { const k = i / n; ctx.fillRect(Math.round(x0 + (x1 - x0) * k), Math.round(y0 + (y1 - y0) * k + Math.sin(k * PI) * 2.5 * S), Math.ceil(S), Math.ceil(S)); }
}

// ---- el bote de cuero ----
// Palos atados y cueros de foca cosidos: el cuero es fino y claro, y al trasluz se ven las costillas. built: piezas puestas (4 del armazón y 3 cueros).
const BW = 72, BH = 36, BM = 35, WL = 28, boats = new Map();
const lip = x => 19 - 7 * Math.abs((x - BM) / 32) ** 2.6, foot = x => 32 - 13 * Math.max(0, (Math.abs(x - BM) / 32 - 0.55) / 0.45) ** 1.7, deep = x => 6 * Math.sqrt(Math.max(0, 1 - ((x - BM) / 32) ** 2));
const HULL = { wood: [M.wood, M.beam], leaf: [M.leaf, M.bark], glass: [M.glass, M.rope] };              // casco y armazón de los que se arman los enviados (world/envoy-boat.js)
function umiakArt(built, part, hull) {                                           // part: entero, en el agua o solo el costado de adelante
  const key = built + part + (hull ?? ''); if (boats.has(key)) return boats.get(key);
  const A = new Art(BW, BH), [K, W] = HULL[hull] ?? [M.sand, M.log], ribs = built >= 4 ? 1 : built === 3 ? 2 : 0, skins = Math.max(0, built - 4);
  for (let x = BM - 32; x <= BM + 32; x++) {
    const g = Math.round(lip(x)), f = Math.round(foot(x)), b = Math.round(lip(x) - deep(x)), sk = x < BM - 11 ? 1 : x < BM + 11 ? 2 : 3, on = skins >= sk, rib = ribs && (x - 3) % (6 * ribs) < 2;
    if (part !== 'side') {
      if (on) for (let y = b; y < g; y++) A.put(x, y, K, y < b + 2 ? 2.2 : 1.5 + (rib ? -0.5 : 0));       // adentro, en sombra
      else if (rib) for (let y = b; y < g; y++) A.put(x, y, W, 1.8);
      if (built >= 2) { A.put(x, b, W, 4); A.put(x, b + 1, W, 2.2); }
    }
    if (on) for (let y = g; y <= f; y++) { const v = (y - g) / Math.max(1, f - g); A.put(x, y, K, 4.5 - v * 1.9 - (rib ? 0.85 : 0) + (nz(x >> 2, y >> 1, 11) - 0.5) * 0.5 - (x > BM + 22 ? 0.5 : 0) + (hull ? skinOf(hull, x, y - g) : 0)); }
    else if (rib) for (let y = g; y <= f; y++) A.put(x, y, W, 3.4 - (y - g) * 0.08);
    if (on && !hull && (x === BM - 11 || x === BM + 11)) for (let y = g + 1; y < f; y++) A.put(x, y, y % 2 ? M.dark : K, y % 2 ? 2.6 : 2.6);     // la costura
    A.put(x, f, W, on ? 2 : 3); if (!on) A.put(x, f - 1, W, 4.2);                                                                       // la quilla
    if (built >= 2) { A.put(x, g, W, 4.8); A.put(x, g + 1, W, 3); if (on && !hull && x % 4 === 0) A.put(x, g + 2, M.rope, 2); }
  }
  if (built >= 4 && part !== 'side') for (const x of [BM - 15, BM + 13]) { const b = Math.round(lip(x) - deep(x)) + 1, g = Math.round(lip(x)); for (let y = b; y < g; y++) { A.box(x, y, 4, 1, W, 3.8); } }  // los bancos
  if (part !== 'land') for (let y = WL; y < BH; y++) for (let x = 0; x < BW; x++) A.cut(x, y);
  const c = A.done(0); boats.set(key, c); return c;
}
// Cada casco se ve distinto: las juntas de las tablas y sus clavos, las hojas trenzadas o el brillo de la arena derretida.
function skinOf(hull, x, d) {
  if (hull === 'wood') return d > 1 && d % 4 === 0 ? -1.5 : d % 4 === 2 && x % 11 === 4 ? -1.8 : d % 4 === 1 ? 0.35 : 0;
  if (hull === 'leaf') return ((x + d * 2) % 7 < 2 ? 0.9 : 0) - ((x - d * 2 + 90) % 7 < 2 ? 0.9 : 0);
  return d === 3 || (d === 4 && x % 9 < 5) ? 1.6 : 0;
}
// El remo y quien lo lleva están en rowing.js: se pintan después, por delante del costado.
export const umiakRock = (bt, timeMs) => (bt.ashore ? 0 : Math.sin(timeMs / 460 + (bt.village ?? 0)) * 0.9);   // en puntos del dibujo
export function drawUmiak(ctx, x, y, t, bt, face, timeMs, sel, side = false, color = '#d23a4a') {
  const S = t / 32, built = bt.built ?? 0, ashore = bt.ashore, rock = umiakRock(bt, timeMs) * S;
  const c = umiakArt(built, ashore ? 'land' : side ? 'side' : 'sea', bt.hull), f = sel && !side ? framed(c, true) : framed(c), o = 1;
  if (!side) {
    ctx.fillStyle = ashore ? 'rgba(58,82,130,0.26)' : 'rgba(10,28,46,0.3)'; ctx.beginPath(); ctx.ellipse(x + (ashore ? 4 : 0) * S, y + (ashore ? 11 : 9) * S, (ashore ? 31 : 27) * S, (ashore ? 6 : 4) * S, 0, 0, PI * 2); ctx.fill();
    if (bt.moving) { ctx.fillStyle = '#eef6ff'; const b = -(face || 1); for (let k = 0; k < 5; k++) { const d = 26 + k * 5 + (timeMs / 90) % 5, s = 2 + k * 1.6; ctx.globalAlpha = 0.7 - k * 0.13; ctx.fillRect(x + b * d * S, y + (6 - s) * S, 3 * S, S); ctx.fillRect(x + b * d * S, y + (6 + s) * S, 3 * S, S); } ctx.globalAlpha = 1; }
    if (built === 0) { ctx.fillStyle = 'rgba(120,150,196,0.5)'; ctx.fillRect(x - 28 * S, y + 11 * S, 56 * S, S); }   // la marca en la nieve
  }
  ctx.save(); ctx.translate(Math.round(x), Math.round(y + rock)); if (face < 0) ctx.scale(-1, 1);
  if (bt.sway > 0) ctx.rotate(Math.sin(timeMs / 95) * 0.17 * bt.sway);     // lo chocó un tiburón (world/shark-boat.js)
  ctx.drawImage(f, (-BM - o) * S, (-20 - o) * S, f.width * S, f.height * S);
  if (bt.war && built >= 7) { const c = shieldArt(color, bt.hull); for (const X of [-24, -6, 12]) ctx.drawImage(c, (X - 1) * S, (Math.round(lip(X + 6 + BM)) - 19) * S, 13 * S, 13 * S); }   // los escudos, en la borda
  if (!ashore && !side) { ctx.fillStyle = 'rgba(230,242,252,0.75)'; const p = Math.floor(timeMs / 300) % 4; for (let k = -24 + p; k < 24; k += 4) ctx.fillRect(k * S, (WL - 20) * S, 2 * S, S); }
  ctx.restore();
}
// Un escudo redondo del color del pueblo. El de los elfos lleva una hoja; el de los aliens, un brillo.
const shields = new Map(), tint = (h, k) => `rgb(${[1, 3, 5].map(i => Math.max(0, Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k)))).join(',')})`;
function shieldArt(color, hull) {
  const key = color + hull; if (shields.has(key)) return shields.get(key); const c = document.createElement('canvas'); c.width = c.height = 13; const g = c.getContext('2d'), P = (x, y, q) => { g.fillStyle = q; g.fillRect(x, y, 1, 1); };
  for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) { const d = Math.hypot(x - 6, y - 6); if (d > 6.3) continue; P(x, y, d > 5.3 ? '#2a1a14' : d > 4.2 ? (x + y < 11 ? '#c9b48a' : '#8a7350') : d < 1.5 ? (x + y < 12 ? '#e9eef2' : '#8d98a5') : tint(color, x + y < 9 ? 1.25 : x + y > 15 ? 0.7 : 1)); }
  if (hull === 'leaf') for (const [x, y] of [[6, 3], [6, 9], [5, 4], [7, 4], [5, 8], [7, 8]]) P(x, y, '#d9f0a0'); else if (hull === 'glass') for (const [x, y] of [[4, 3], [3, 4], [4, 4], [5, 3]]) P(x, y, '#e6fbff'); else for (const k of [3, 4, 8, 9]) { P(6, k, '#f2e2b0'); P(k, 6, '#f2e2b0'); }
  shields.set(key, c); return c;
}
export const umiakPic = (built, hull) => umiakArt(built, 'land', hull);

// La lámpara de grasa (qulliq): un cuenco de piedra chato, en media luna, con una hilera de llamitas en el borde. En el juego va adentro del iglú: esto es su ícono.
export function lampArt() {
  const A = new Art(18, 17);
  for (let x = 1; x <= 16; x++) { const d = Math.round(6 * Math.sqrt(Math.max(0, 1 - ((x - 8.5) / 8) ** 2))); for (let y = 0; y <= d; y++) A.put(x, 9 + y, M.stone, 3.4 - y * 0.4 - (x > 11 ? 0.7 : 0)); }
  A.box(1, 9, 16, 1, M.stone, 4.6); A.box(3, 9, 12, 1, M.cloth, 4.2);      // la grasa
  for (const [x, h] of [[3, 4], [6, 6], [9, 7], [12, 5]]) for (let k = 0; k < h; k++) { A.put(x, 8 - k, M.fire, 5 - k * 0.55); if (k < h - 2) A.put(x + 1, 8 - k, M.fire, 4 - k * 0.5); }
  return framed(A.done(0));
}
