// Dibujo de los volcanes, con el mismo grano que el terreno de cerca (8 puntos por casilla y tramado):
// el cono visto un poco de costado, el cráter con su magma, la lava como una masa continua que se mueve despacio
// y se va cubriendo de costra con grietas encendidas, la roca volcánica ya fría y la ceniza gris.
// Los bordes salen de mezclar las casillas vecinas (no de cuadrados), así quedan redondeados como la costa.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { CONE_R, LAVA_COOL, SKIRT, CONE_BASE, coneHalf } from '../world/volcano.js';
import { burst } from '../core/fx.js';
import { outlined } from './sprites.js';

const TX = 8;                                  // puntos por casilla (como el terreno de cerca)
import { bayer, vnoise, bilerp } from './noise.js';
export { bayer, vnoise, bilerp };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

// ---- capa fija: roca volcánica y ceniza (se rehace cuando cambia, como mucho dos veces por segundo) ----
const BASALT = [[44, 40, 46], [58, 53, 58], [72, 66, 70]], CRACK = [28, 24, 30];
const ASH = [[188, 184, 178], [166, 162, 156]];
let layer = null, layerBox = null, layerVer = -1, layerGrid = null, layerAt = 0;
function buildLayer(grid) {
  const W = grid.w * TX, H = grid.h * TX;
  if (!layer || layer.width !== W || layer.height !== H) { layer = document.createElement('canvas'); layer.width = W; layer.height = H; }
  const c = layer.getContext('2d');
  c.clearRect(0, 0, W, H);
  let x0 = grid.w, y0 = grid.h, x1 = -1, y1 = -1;                     // solo la zona con roca o ceniza
  for (let i = 0; i < grid.basalt.length; i++) if (grid.basalt[i] || grid.ash[i]) { const x = i % grid.w, y = (i / grid.w) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  layerBox = null;
  if (x1 < 0) return;
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(grid.w - 1, x1 + 1); y1 = Math.min(grid.h - 1, y1 + 1);
  layerBox = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  const bw = (x1 - x0 + 1) * TX, bh = (y1 - y0 + 1) * TX, img = c.createImageData(bw, bh), d = img.data, seed = grid.map.seed ?? 1;
  const bas = i => (grid.basalt[i] ? Math.min(1, grid.basalt[i] / 50) : 0), ash = i => grid.ash[i] / 100;
  for (let py = 0; py < bh; py++) for (let px = 0; px < bw; px++) {
    const X = x0 * TX + px, Y = y0 * TX + py, fx = (X + 0.5) / TX, fy = (Y + 0.5) / TX, o = (py * bw + px) * 4, dd = bayer(X, Y);
    const n = vnoise(X / 7, Y / 7, seed + 11);
    let col = null, al = 0;
    const b = bilerp(grid, fx, fy, bas);
    const face = (grid.volcanoes ?? []).find(v => { const dy = fy - v.y - 0.5; return dy > -0.6 && dy < CONE_BASE + 0.5 + (n - 0.5) * 1.4 && Math.abs(fx - v.x - 0.5) < coneHalf(Math.max(0, Math.min(CONE_BASE, dy))) + 0.2; });
    if (face && b + (n - 0.5) * 0.5 + dd * 0.2 > 0.5) {             // sobre el cono la lava fría pasa a ser parte del cono: vetas oscuras que bajan
      const streak = vnoise((fx - face.x) * 2.2, fy * 0.5, seed + 16);
      if (streak + dd * 0.3 > 0.55) { col = streak > 0.75 ? [58, 44, 42] : [84, 64, 56]; al = 0.8; }
    } else if (b + (n - 0.5) * 0.5 + dd * 0.2 > 0.5) {              // roca: manchas suaves, grietas y algún brillo
      const m = vnoise(X / 4, Y / 4, seed + 12), crack = Math.abs(vnoise(X / 6, Y / 6, seed + 13) - 0.5) < 0.03;
      col = crack ? CRACK : BASALT[m + dd * 0.4 < 0.38 ? 0 : m + dd * 0.4 < 0.68 ? 1 : 2];
      al = 1;
    }
    const a = bilerp(grid, fx, fy, ash);
    if (a > 0.02) {                                                   // ceniza: un velo que se espesa donde cayó más
      const k = Math.min(0.85, a * 1.1) * (0.55 + 0.45 * vnoise(X / 9, Y / 9, seed + 14));
      if (k + dd * 0.35 > 0.22) {
        const ac = ASH[vnoise(X / 3, Y / 3, seed + 15) + dd * 0.3 > 0.55 ? 1 : 0];
        col = col ? mix(col, ac, Math.min(0.8, k)) : ac; al = Math.max(al, Math.min(0.9, k + 0.2));
      }
    }
    if (!col) continue;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = al * 255;
  }
  c.putImageData(img, x0 * TX, y0 * TX);
}

// ---- el cono ----
// Visto un poco de costado: el cráter arriba, en su casilla, y la falda que se abre hacia abajo.
// Debajo, una "falda" de suelo volcánico que tapa las casillas de roca del cono y se funde tramada con el pasto.
// Luz de arriba a la izquierda, lomos y canaletas suaves que bajan del borde, contorno oscuro como los demás sprites.
const TOP = 1.4, BASE = CONE_R * 0.95, PAD = 3;
const LIT = [168, 138, 114], MID = [126, 102, 88], SHADE = [86, 66, 60], DEEP = [60, 45, 44], RIM = [182, 156, 134];
const SOIL = [[118, 98, 84], [134, 112, 94], [100, 84, 74]], PEBBLE = [70, 58, 54];       // grava y ceniza del mismo tono que la ladera
export { SKIRT };
const TOPM = 1.6;                                                   // margen arriba del cráter
const cones = new Map();
function coneImage(grid, v) {
  const key = `${v.x},${v.y},${grid.map.seed}`;
  let c = cones.get(key);
  if (c) return c;
  const R = CONE_R, Wt = 2 * (R + PAD) + 1, Ht = TOPM + SKIRT.cy + SKIRT.ry + 1;
  c = document.createElement('canvas'); c.width = Wt * TX; c.height = Math.ceil(Ht * TX);
  const x = c.getContext('2d'), img = x.createImageData(c.width, c.height), d = img.data, seed = (grid.map.seed ?? 1) + v.x * 13 + v.y;
  const cx = c.width / 2, cy = TOPM * TX + TX / 2, RIM_X = 1.9, RIM_Y = 0.8;
  const half = dy => { const f = Math.max(0, dy) / BASE; return RIM_X + (R - RIM_X) * (1 - (1 - f) ** 1.6) + (vnoise(dy * 1.2, 0, seed) - 0.5) * 0.5 * f; };   // falda cóncava
  const FLARE = 1.3, half2 = dy => (dy <= BASE ? half(dy) : R + (dy - BASE) * 1.6);   // el pie se abre un poco antes de tocar el suelo
  const inCone = (dx, dy) => (dx / RIM_X) ** 2 + (dy / RIM_Y) ** 2 <= 1 || (dy >= 0 && dy <= BASE + FLARE && Math.abs(dx) <= half2(dy));
  for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) {
    const dx = (px + 0.5 - cx) / TX, dy = (py + 0.5 - cy) / TX, o = (py * c.width + px) * 4, dd = bayer(px, py);
    let col = null;
    // al pie: manchones de grava y ceniza sobre el pasto, más ralos cuanto más lejos (no una mancha pareja)
    const es = (dx / SKIRT.rx) ** 2 + ((dy - SKIRT.cy) / SKIRT.ry) ** 2;
    if (es < 1) {
      const n = vnoise(px / 7, py / 5, seed + 3) * 0.7 + vnoise(px / 3, py / 3, seed + 8) * 0.3;
      if (n + (1 - es) * 0.55 + dd * 0.35 > 0.92) {
        const t = vnoise(px / 4, py / 4, seed + 4) + dd * 0.3;
        col = SOIL[t < 0.4 ? 2 : t < 0.75 ? 0 : 1];
        if (hash(px >> 1, py >> 1, seed + 5) < 0.04) col = PEBBLE;
      }
    }
    const ground = col;
    if (inCone(dx, dy)) {
      const rim = (dx / RIM_X) ** 2 + (dy / RIM_Y) ** 2, f = Math.max(0, dy) / BASE;
      if (rim <= 0.5) {                                                                              // el pozo: se ve la pared del fondo
        const wall = Math.max(0, Math.min(1, 0.5 - dy / RIM_Y * 0.9 + (dd - 0.5) * 0.25));            // la pared norte, con luz
        col = mix([40, 27, 28], [96, 72, 62], wall * (rim / 0.5) ** 0.6);
      }
      else if (rim <= 1) col = dx < 0 && dy < 0.2 ? RIM : rim > 0.8 ? MID : LIT;                       // el borde del cráter
      else {
        const hw = half2(dy), u = dx / hw, fb = dy / (BASE + FLARE);                                // fb: 0 arriba .. 1 en el suelo
        const ridge = Math.cos(u * Math.PI * 3.5 + vnoise(u * 3, f * 2, seed) * 1.4);                 // lomos y canaletas
        const k = 0.64 - u * 0.44 + ridge * 0.11 - f * 0.08 + dd * 0.16;
        col = k > 0.84 ? LIT : k > 0.54 ? MID : k > 0.32 ? SHADE : DEEP;
        // piedras sueltas en la ladera: cada una con luz arriba y su sombrita abajo (del mismo tono, no negro)
        const bx = Math.floor(px / 6), by = Math.floor(py / 4), hb = hash(bx, by, seed + 9), lx = px - bx * 6 - 2, ly = py - by * 4 - 1;
        if (hb < 0.08 && fb > 0.15) {
          if (ly === 0 && lx >= 0 && lx <= 1) col = mix(col, LIT, 0.55);
          else if (ly === 1 && lx >= -1 && lx <= 2) col = mix(col, DEEP, lx === -1 || lx === 2 ? 0.25 : 0.45);
        }
        // matas que trepan desde el pasto por el pie (la ladera vieja ya tiene algo de verde)
        if (fb > 0.55 && vnoise(px / 5, py / 4, seed + 21) + dd * 0.3 + (fb - 0.55) * 0.9 > 1.02) col = mix([88, 112, 56], col, 0.25 + dd * 0.2);
        // el pie se deshace en grava: se mezcla con lo que hay en el suelo, con borde desparejo
        const m = (fb - 0.78) / 0.22 + (vnoise(px / 4, py / 3, seed + 7) - 0.5) * 0.7 + dd * 0.5 + (Math.abs(u) > 0.85 ? (Math.abs(u) - 0.85) * 2 : 0);
        if (m > 0.75) col = ground;
        else if (m > 0.45) col = SOIL[vnoise(px / 4, py / 4, seed + 4) + dd * 0.3 < 0.45 ? 2 : 0];
        else if (fb < 0.8 && Math.abs(dx) > hw - 1.1 / TX) col = col.map(c => c * 0.58);             // contorno solo arriba: el mismo tono de la ladera, oscurecido
      }
    }
    if (!col) continue;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  c.ox = cx / TX; c.oy = cy / TX;
  cones.set(key, c);
  return c;
}

let glowImg = null;
function glow() {
  if (glowImg) return glowImg;
  glowImg = document.createElement('canvas'); glowImg.width = glowImg.height = 64;
  const x = glowImg.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,140,40,0.55)'); g.addColorStop(0.5, 'rgba(255,90,20,0.18)'); g.addColorStop(1, 'rgba(255,60,10,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return glowImg;
}

// Rampa del magma: rojo oscuro → naranja → amarillo → casi blanco.
const MAGMA = [[120, 24, 14], [196, 58, 18], [242, 112, 26], [255, 178, 50], [255, 232, 120]];
const magma = v => { v = Math.max(0, Math.min(0.999, v)) * (MAGMA.length - 1); const k = v | 0; return mix(MAGMA[k], MAGMA[k + 1], v - k); };

// Magma del cráter (dibujado a mano cada vez: es chico).
function drawCrater(ctx, v, cx, cy, S, now) {
  const hot = v.state === 'erupting' ? 1 : v.state === 'rumbling' ? 0.6 + 0.2 * Math.sin(now / 300) : 0;
  if (!hot) return;
  const t = now / 1000;
  for (let py = -5; py <= 5; py++) for (let px = -13; px <= 13; px++) {
    const e = (px / 13.5) ** 2 + (py / 5.6) ** 2;
    if (e > 1) continue;
    const n = vnoise(px / 4 + t * 0.8, py / 3 - t * 0.5, v.x) * 0.6 + vnoise(px / 2 - t, py / 2, v.y) * 0.4;
    const val = hot * (1.05 - e * 0.7) * (0.55 + n * 0.6) + bayer(px + 64, py + 64) * 0.12;
    if (val < 0.3) continue;
    const [r, g, b] = magma(val - 0.15);
    ctx.fillStyle = `rgb(${r | 0},${g | 0},${b | 0})`; ctx.fillRect(cx + px * S, cy + py * S, S + 0.5, S + 0.5);
  }
}

let lastPuff = 0;
export function drawVolcanoes(ctx, grid, cam, now, vw, vh, dark = 0, pick = null) {
  if (!grid.volcanoes?.length && !grid.basalt) return;
  const t = TILE * cam.z;
  if (grid.basalt && (layerGrid !== grid || (layerVer !== grid.volcVersion && now - layerAt > 500))) { buildLayer(grid); layerVer = grid.volcVersion; layerGrid = grid; layerAt = now; }
  ctx.imageSmoothingEnabled = false;
  for (const v of grid.volcanoes ?? []) {                     // conos (encima, la roca de las coladas ya frías)
    const img = coneImage(grid, v), x = cam.x + (v.x + 0.5 - img.ox) * t, y = cam.y + (v.y + 0.5 - img.oy) * t, sw = img.width / TX * t, sh = img.height / TX * t;
    if (x > vw || y > vh || x + sw < 0 || y + sh < 0) continue;
    if (pick === v) { const u = t / TX; ctx.drawImage(outlined(img, '#f2c94c'), x - u, y - u, sw + 2 * u, sh + 2 * u); }   // elegido: borde amarillo
    else ctx.drawImage(img, x, y, sw, sh);
  }
  if (layerBox) { const [x, y, w, h] = layerBox; ctx.drawImage(layer, x * TX, y * TX, w * TX, h * TX, cam.x + x * t, cam.y + y * t, w * t, h * t); }   // solo la parte con roca o ceniza
}
// El cráter y el humo van encima de la lava.
export function drawCraters(ctx, grid, cam, now, vw, vh, dark = 0) {
  const t = TILE * cam.z;
  const puff = now - lastPuff > 70;
  if (puff) lastPuff = now;
  for (const v of grid.volcanoes ?? []) {                     // cráter y humo
    const cx = cam.x + (v.x + 0.5) * t, cy = cam.y + (v.y + 0.5) * t;
    if (cx < -8 * t || cy < -8 * t || cx > vw + 8 * t || cy > vh + 8 * t) continue;
    drawCrater(ctx, v, cx, cy, t / TX, now);
    const hot = v.state === 'erupting' ? 1 : v.state === 'rumbling' ? 0.5 : 0;
    if (hot) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, hot * (0.5 + dark)); const g = 4 * t * hot; ctx.drawImage(glow(), cx - g, cy - g, 2 * g, 2 * g); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (!puff) continue;
    const r = Math.random();
    if (v.state === 'erupting') {
      if (r < 0.7) burst(v.x + 0.5, v.y + 0.3, 'lavabomb');
      burst(v.x + 0.5 + (Math.random() - 0.5), v.y - 0.8, 'bigsmoke');          // columna de humo y ceniza
      if (r < 0.5) { const a = v.wind + (Math.random() - 0.5) * 1.6, dd = 2 + Math.random() * 10; burst(v.x + 0.5 + Math.cos(a) * dd, v.y + Math.sin(a) * dd - 1, 'ashfall'); }
    } else if (v.state === 'rumbling') { if (r < 0.35) burst(v.x + 0.5 + (Math.random() - 0.5) * 0.6, v.y, 'bigsmoke'); }
    else if (r < 0.04) burst(v.x + 0.5, v.y + 0.2, 'smoke');          // fumarola: el volcán dormido respira
  }
}

// ---- lava: una capa que se repinta unas 10 veces por segundo, solo donde hay lava ----
let lavaCv = null, lavaAt = 0, lavaBox = null, lavaGrid = null;
function paintLava(grid, now) {
  const W = grid.w * TX, H = grid.h * TX;
  if (!lavaCv || lavaCv.width !== W || lavaCv.height !== H) { lavaCv = document.createElement('canvas'); lavaCv.width = W; lavaCv.height = H; lavaBox = null; }
  const c = lavaCv.getContext('2d');
  if (lavaBox) c.clearRect(lavaBox[0] * TX, lavaBox[1] * TX, (lavaBox[2] - lavaBox[0] + 1) * TX, (lavaBox[3] - lavaBox[1] + 1) * TX);
  lavaBox = null;
  const list = grid.lavaList;
  if (!list?.length) return;
  let x0 = grid.w, y0 = grid.h, x1 = -1, y1 = -1;
  for (const i of list) { const x = i % grid.w, y = (i / grid.w) | 0; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1); x1 = Math.min(grid.w - 1, x1 + 1); y1 = Math.min(grid.h - 1, y1 + 1);
  lavaBox = [x0, y0, x1, y1];
  const bw = (x1 - x0 + 1) * TX, bh = (y1 - y0 + 1) * TX, img = c.createImageData(bw, bh), d = img.data, seed = grid.map.seed ?? 1, t = now / 1000;
  const on = i => (grid.lava[i] > 0.02 ? Math.min(1, 0.35 + grid.lava[i] * 1.6) : 0), heat = i => (grid.lava[i] > 0.02 ? grid.lavaHeat[i] / LAVA_COOL : 0);   // capa fina: cinta angosta
  const craters = (grid.volcanoes ?? []).map(v => [v.x + 0.5, v.y + 0.5]);
  const active = (grid.volcanoes ?? []).filter(v => v.state === 'erupting');
  const onFace = (fx, fy) => active.some(v => { const dy = fy - v.y - 0.5; return dy > 0 && dy < CONE_BASE + 1 && Math.abs(fx - v.x - 0.5) < coneHalf(dy) + 0.6; });
  for (let py = 0; py < bh; py++) for (let px = 0; px < bw; px++) {
    const X = x0 * TX + px, Y = y0 * TX + py, fx = (X + 0.5) / TX, fy = (Y + 0.5) / TX, dd = bayer(X, Y);
    const L = bilerp(grid, fx, fy, on);
    if (L < 0.2) continue;
    const edgeN = vnoise(X / 5, Y / 5, seed + 21);
    if (L + (edgeN - 0.5) * 0.45 + dd * 0.15 < 0.5) continue;                   // borde redondeado y desparejo
    if (craters.some(([cx, cy]) => ((fx - cx) / 1.7) ** 2 + ((fy - cy) / 0.75) ** 2 < 1)) continue;   // el cráter se dibuja aparte
    let h = Math.min(1, bilerp(grid, fx, fy, heat) / Math.max(0.2, L));      // calor en este punto (0 frío .. 1 recién salida)
    if (onFace(fx, fy)) h = Math.max(h, 0.9);                                   // mientras dura la erupción, el río que baja por el cono va al rojo vivo
    // Costra: placas que aparecen al enfriarse; entre placas, grietas encendidas.
    const plate = vnoise(X / 4.5 + t * 0.05, Y / 4.5, seed + 22);
    const thr = 1.15 - h * 1.5;                                                 // caliente: casi sin costra; fría: casi toda costra
    let col;
    if (plate < thr - 0.06) col = vnoise(X / 2, Y / 2, seed + 23) + dd * 0.4 > 0.6 ? [62, 44, 40] : [40, 30, 30];
    else if (plate < thr) col = magma(0.35 + h * 0.3);                          // grieta al rojo
    else {
      const flow = vnoise(X / 7 + t * 0.35, Y / 7 + t * 0.22, seed + 24) * 0.65 + vnoise(X / 3 - t * 0.5, Y / 3 + t * 0.3, seed + 25) * 0.35;
      col = magma(0.25 + h * 0.45 + (flow - 0.5) * 0.7 + dd * 0.12);
    }
    if (L + (edgeN - 0.5) * 0.45 < 0.62) col = mix(col, [52, 36, 34], 0.55);     // la orilla de la colada ya se enfrió
    const o = (py * bw + px) * 4;
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  c.putImageData(img, x0 * TX, y0 * TX);
}

// Lava fundida; de noche, además, su resplandor.
export function drawLava(ctx, grid, cam, now, vw, vh, dark = 0) {
  const list = grid.lavaList;
  if (!list?.length && !lavaBox) return;
  if (lavaGrid !== grid || now - lavaAt > 100) { paintLava(grid, now); lavaAt = now; lavaGrid = grid; }
  if (!lavaBox) return;
  const t = TILE * cam.z;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(lavaCv, cam.x, cam.y, grid.w * t, grid.h * t);
  if (dark < 0.1) return;
  ctx.globalCompositeOperation = 'lighter'; const g = glow(), W = grid.w;
  for (const i of list) {
    const h = grid.lavaHeat[i] / LAVA_COOL;
    if (h < 0.25 || (i & 1)) continue;                        // una de cada dos alcanza para el resplandor
    const x = cam.x + (i % W + 0.5) * t, y = cam.y + (((i / W) | 0) + 0.5) * t;
    if (x < -2 * t || y < -2 * t || x > vw + 2 * t || y > vh + 2 * t) continue;
    ctx.globalAlpha = dark * h * 0.8; ctx.drawImage(g, x - 2 * t, y - 2 * t, 4 * t, 4 * t);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
