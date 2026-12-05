// Dibujo de los volcanes: el cono visto desde arriba (roca oscura con cárcavas y luz desde arriba a la izquierda),
// el cráter que brilla según lo despierto que esté, la lava al rojo que se va cubriendo de costra negra,
// la roca volcánica ya fría y la ceniza gris. Arte propio, pixelado como el resto del mapa.
import { TILE } from './terrain-render.js';
import { hash } from '../core/rng.js';
import { CONE_R, LAVA_COOL } from '../world/volcano.js';
import { burst } from '../core/fx.js';

const TX = 8;                                  // texels por casilla para la roca y la ceniza
const ROCK = [[40, 36, 40], [50, 45, 49], [60, 54, 57], [74, 66, 68]];
const ASH = [[184, 180, 174], [160, 156, 150], [204, 200, 194]];

// ---- capa fija: basalto y ceniza (se rehace cuando cambia) ----
let layer = null, layerVer = -1, layerGrid = null;
function buildLayer(grid) {
  const W = grid.w * TX, H = grid.h * TX;
  if (!layer || layer.width !== W || layer.height !== H) { layer = document.createElement('canvas'); layer.width = W; layer.height = H; }
  const c = layer.getContext('2d'), img = c.createImageData(W, H), d = img.data, seed = grid.map.seed ?? 1;
  for (let ty = 0; ty < grid.h; ty++) for (let tx = 0; tx < grid.w; tx++) {
    const i = ty * grid.w + tx, b = grid.basalt[i], a = grid.ash[i];
    if (!b && !a) continue;
    const bA = b ? Math.min(1, b / 60) : 0, aA = Math.min(0.8, a / 100);
    for (let py = 0; py < TX; py++) for (let px = 0; px < TX; px++) {
      const X = tx * TX + px, Y = ty * TX + py, o = (Y * W + X) * 4;
      let r = 0, g = 0, bl = 0, al = 0;
      if (bA) {
        const n = hash(X >> 1, Y >> 1, seed + 31), rope = ((X + Y * 0.6 + hash(tx, ty, seed) * 6) % 7) < 1;   // lava cordada: pliegues
        const col = rope ? ROCK[3] : ROCK[n < 0.3 ? 0 : n < 0.75 ? 1 : 2];
        [r, g, bl] = col; al = bA;
      }
      if (aA) {
        const n = hash(X, Y, seed + 57);
        if (n < aA * 1.1 + 0.1) {                                   // la ceniza tapa a parches
          const col = ASH[n < 0.2 ? 1 : n > 0.8 ? 2 : 0], k = Math.min(0.85, aA + 0.15);
          r = r * (1 - k) + col[0] * k; g = g * (1 - k) + col[1] * k; bl = bl * (1 - k) + col[2] * k; al = Math.max(al, k);
        }
      }
      d[o] = r; d[o + 1] = g; d[o + 2] = bl; d[o + 3] = al * 255;
    }
  }
  c.putImageData(img, 0, 0);
}

// ---- el cono (una imagen por volcán) ----
// Visto un poco de costado, como los árboles y las casas: el cráter arriba (en la casilla del cráter) y la falda
// que se abre hacia abajo. Luz desde la izquierda, cárcavas que bajan del borde y la base que se funde con la montaña.
const TOP = 1.4, BASE = CONE_R * 0.9;          // casillas por encima y por debajo del cráter
const cones = new Map();
function coneImage(grid, v) {
  const key = `${v.x},${v.y},${grid.map.seed}`;
  let c = cones.get(key);
  if (c) return c;
  const R = CONE_R, Wt = 2 * R + 1, Ht = TOP + BASE + 1;
  c = document.createElement('canvas'); c.width = Wt * TX; c.height = Math.ceil(Ht * TX);
  const x = c.getContext('2d'), img = x.createImageData(c.width, c.height), d = img.data, seed = (grid.map.seed ?? 1) + v.x * 13 + v.y;
  const cx = c.width / 2, cy = TOP * TX + TX / 2;                       // centro del cráter en el dibujo
  const RIM_X = 1.9, RIM_Y = 0.75;
  for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) {
    const dx = (px + 0.5 - cx) / TX, dy = (py + 0.5 - cy) / TX, o = (py * c.width + px) * 4;
    const rim = (dx / RIM_X) ** 2 + (dy / RIM_Y) ** 2;
    const f = Math.max(0, dy) / BASE;                                   // 0 arriba, 1 en la base
    const hw = RIM_X + (R - RIM_X) * Math.pow(f, 0.8) + hash(Math.floor(dy * 2), 3, seed) * 0.5 * f;   // falda que se abre
    const n = hash(px >> 1, py >> 1, seed + 91);
    if (rim > 1 && (dy < 0 || Math.abs(dx) > hw || f > 1.02)) continue;
    let col, k;
    if (rim <= 0.55) { col = [26, 18, 22]; k = 1; }                       // el pozo del cráter
    else if (rim <= 1) { col = [150, 130, 116]; k = 0.85 + (dx < 0 ? 0.25 : -0.1) + (dy < 0 ? 0.15 : 0); }   // borde del cráter
    else {
      const u = dx / hw;                                                  // -1 izquierda .. 1 derecha
      const gully = Math.sin(u * 7.5 + hash(Math.round(u * 4), 5, seed) * 2 + f * 2.2) > 0.78;
      k = 1.02 - u * 0.42 + (n - 0.5) * 0.14 - (gully ? 0.26 : 0) - f * 0.1 + (Math.abs(u) < 0.12 && !gully ? 0.08 : 0);
      col = f > 0.75 ? [128, 112, 96] : [124, 102, 90];                    // roca rojiza; abajo, con algo de tierra
      if (Math.abs(dx) > hw - 0.14 && f < 0.85) { col = [34, 26, 28]; k = 1; }   // contorno, como los demás sprites
    }
    const q = Math.max(0.45, Math.min(1.3, k));
    let a = 1;
    if (f > 0.8 && rim > 1) a = Math.max(0, (1.02 - f) / 0.22) * (n < 0.25 ? 0.4 : 1);     // la base se funde con el suelo
    if (rim > 1 && Math.abs(dx) > hw - 0.6) a *= n < 0.5 ? 0.55 : 1;      // bordes desparejos
    d[o] = col[0] * q; d[o + 1] = col[1] * q; d[o + 2] = col[2] * q; d[o + 3] = 255 * a;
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

let lastPuff = 0;
export function drawVolcanoes(ctx, grid, cam, now, vw, vh, dark = 0) {
  if (!grid.volcanoes?.length && !grid.basalt) return;
  const t = TILE * cam.z;
  if (grid.basalt && (layerVer !== grid.volcVersion || layerGrid !== grid)) { buildLayer(grid); layerVer = grid.volcVersion; layerGrid = grid; }
  ctx.imageSmoothingEnabled = false;
  if (layer) ctx.drawImage(layer, cam.x, cam.y, grid.w * t, grid.h * t);
  for (const v of grid.volcanoes ?? []) {                     // conos
    const img = coneImage(grid, v), x = cam.x + (v.x + 0.5 - img.ox) * t, y = cam.y + (v.y + 0.5 - img.oy) * t, sw = img.width / TX * t, sh = img.height / TX * t;
    if (x > vw || y > vh || x + sw < 0 || y + sh < 0) continue;
    ctx.drawImage(img, x, y, sw, sh);
  }
  const puff = now - lastPuff > 70;
  if (puff) lastPuff = now;
  for (const v of grid.volcanoes ?? []) {                     // cráter y humo
    const cx = cam.x + (v.x + 0.5) * t, cy = cam.y + (v.y + 0.5) * t;
    if (cx < -8 * t || cy < -8 * t || cx > vw + 8 * t || cy > vh + 8 * t) continue;
    const S = t / TX, pulse = 0.5 + 0.5 * Math.sin(now / (v.state === 'erupting' ? 120 : 500));
    const hot = v.state === 'erupting' ? 1 : v.state === 'rumbling' ? 0.45 + 0.25 * pulse : 0.05;
    for (let py = -4; py <= 4; py++) for (let px = -10; px <= 10; px++) {    // magma en el fondo del cráter
      if ((px / 10.5) ** 2 + (py / 4.5) ** 2 > 1) continue;
      const n = hash(px + Math.floor(now / 260), py, v.x);
      if (n > hot + 0.15) continue;
      ctx.fillStyle = v.state === 'dormant' ? '#5a1a14' : n < hot * 0.35 ? '#ffd447' : n < hot * 0.7 ? '#ff8c1a' : '#b8321a';
      ctx.fillRect(cx + px * S, cy + py * S, S + 0.5, S + 0.5);
    }
    if (hot > 0.3) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, hot * (0.6 + dark)); const g = 5 * t * hot; ctx.drawImage(glow(), cx - g, cy - g, 2 * g, 2 * g); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (!puff) continue;
    const r = Math.random();
    if (v.state === 'erupting') {
      burst(v.x + 0.5, v.y + 0.3, 'lavabomb');
      burst(v.x + 0.5 + (Math.random() - 0.5), v.y - 0.8, 'bigsmoke');          // columna de humo y ceniza
      if (r < 0.5) { const a = v.wind + (Math.random() - 0.5) * 1.6, dd = 2 + Math.random() * 10; burst(v.x + 0.5 + Math.cos(a) * dd, v.y + Math.sin(a) * dd - 1, 'ashfall'); }
    } else if (v.state === 'rumbling') { if (r < 0.35) burst(v.x + 0.5 + (Math.random() - 0.5) * 0.6, v.y, 'bigsmoke'); }
    else if (r < 0.04) burst(v.x + 0.5, v.y + 0.2, 'smoke');          // fumarola: el volcán dormido respira
  }
}

// Lava fundida: al rojo y con vetas que se mueven; al enfriarse, costra negra con grietas. Brilla de noche.
export function drawLava(ctx, grid, cam, now, vw, vh, dark = 0) {
  const list = grid.lavaList;
  if (!list?.length) return;
  const t = TILE * cam.z, B = 4, s = t / B, W = grid.w, flow = now / 260;
  const craters = new Set();
  for (const v of grid.volcanoes ?? []) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0]]) craters.add((v.y + dy) * W + v.x + dx);
  for (const i of list) {
    if (craters.has(i)) continue;                             // el cráter tiene su propio dibujo (el magma adentro)
    const tx = i % W, ty = (i / W) | 0, x = cam.x + tx * t, y = cam.y + ty * t;
    if (x < -t || y < -t || x > vw || y > vh) continue;
    const h = grid.lavaHeat[i] / LAVA_COOL;
    for (let by = 0; by < B; by++) for (let bx = 0; bx < B; bx++) {
      const n = hash(tx * B + bx, ty * B + by, 77), m = (n * 4 + flow + (bx + by) * 0.5) % 4;
      let col;
      if (h > 0.55) col = m < 0.8 ? '#ffd447' : m < 2.6 ? '#ff8c1a' : '#e0521a';
      else if (h > 0.22) col = n < 0.45 ? (m < 1.3 ? '#ff7a1a' : '#c93a12') : n < 0.75 ? '#5a2a1c' : '#3a2624';
      else col = n < 0.16 ? (m < 2 ? '#d8481a' : '#8e2a14') : n < 0.6 ? '#3a2624' : '#2a1e20';
      ctx.fillStyle = col; ctx.fillRect(x + bx * s, y + by * s, s + 0.5, s + 0.5);
    }
  }
  if (dark < 0.1) return;
  ctx.globalCompositeOperation = 'lighter'; const g = glow();
  for (const i of list) {
    const h = grid.lavaHeat[i] / LAVA_COOL;
    if (h < 0.25 || (i & 1)) continue;                        // una de cada dos alcanza para el resplandor
    const x = cam.x + (i % W + 0.5) * t, y = cam.y + (((i / W) | 0) + 0.5) * t;
    if (x < -2 * t || y < -2 * t || x > vw + 2 * t || y > vh + 2 * t) continue;
    ctx.globalAlpha = dark * h * 0.8; ctx.drawImage(g, x - 2 * t, y - 2 * t, 4 * t, 4 * t);
  }
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
}
