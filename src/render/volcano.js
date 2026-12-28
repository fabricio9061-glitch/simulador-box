// Dibujo de los volcanes, con el mismo grano que el terreno de cerca (8 puntos por casilla y tramado):
// el cono visto un poco de costado, la roca volcánica ya fría y la ceniza gris. La lava encendida está en render/lava.js.
// Los bordes salen de mezclar las casillas vecinas (no de cuadrados), así quedan redondeados como la costa.
import { TILE } from './terrain-render.js?v=555';
import { hash } from '../core/rng.js';
import { CONE_R, SKIRT, CONE_BASE, coneHalf } from '../world/volcano.js';
import { burst } from '../core/fx.js';
import { outlined } from './sprites.js';
import { RGB, FIRST_LAND } from '../world/biomes.js';
import { coldAt } from '../world/frost.js';
import { footBiome } from './mountain.js?v=555';
import { plateAt, noiseAt } from './lava-texture.js?v=555';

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
      const k = streak + (noiseAt(X, Y) - 0.5) * 0.35 + dd * 0.06;
      if (k > 0.56) { const pl = plateAt(X, Y); col = BASALT[k < 0.6 || pl.lit > 0.72 ? 2 : pl.crack < 0.07 || pl.lit < 0.3 ? 0 : 1]; al = 0.92; }
    } else if (b + (n - 0.5) * 0.5 + dd * 0.2 > 0.5) {              // roca: manchas suaves, grietas y algún brillo
      const pl = plateAt(X, Y), m = pl.id + (pl.lit - 0.5) * 0.9 + (n - 0.5) * 0.5;   // las mismas placas que tenía la costra cuando estaba encendida
      const open = noiseAt(X * 0.6 + 30, Y * 0.6);                                       // las grietas se cortan y se rellenan: no es un empedrado
      col = pl.crack < (open - 0.42) * 0.35 ? CRACK : BASALT[m + dd * 0.3 < 0.25 ? 0 : m + dd * 0.3 < 0.95 ? 1 : 2];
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
// No es un objeto apoyado en el pasto: es la parte más alta de un macizo de roca que pinta el terreno (render/mountain.js) y
// usa sus mismos grises. Acá va solo la montaña que se levanta: filos que bajan torcidos desde el cráter y se abren en
// espolones, canaletas entre uno y otro, coladas viejas y oscuras, algo de óxido cerca del borde y el verde del lugar que
// trepa por lo bajo. Al pie y a los costados se deshace en la roca de alrededor. Mismo grano que la sierra (8 puntos por casilla).
const PX = 8, PAD = 4, TOPM = 2.2, RIM_X = 1.95, RIM_Y = 1, SNOWC = [[150, 164, 196], [190, 202, 228], [222, 230, 244], [244, 247, 252]];
const STONE = [[50, 48, 58], [72, 70, 80], [100, 98, 106], [134, 130, 134], [170, 164, 160]];
const OXIDE = [142, 84, 62], PIT = [[24, 20, 25], [36, 30, 35], [54, 45, 48], [78, 66, 66], [104, 90, 86]];
export { SKIRT };
export const coneSeed = (grid, v) => (grid.map.seed ?? 1) + v.x * 13 + v.y;
// Contorno del pozo: 1 en el borde. Irregular, con la pared de atrás más alta. Lo usan la roca y el magma, así coinciden.
export function pit(dx, dy, sd) {
  const a = Math.atan2(dy / RIM_Y, dx / RIM_X), w = (vnoise(Math.cos(a) * 1.7 + 9, Math.sin(a) * 1.7 + 9, sd + 31) - 0.5) * 0.3 + (vnoise(Math.cos(a) * 5 + 9, Math.sin(a) * 5 + 9, sd + 32) - 0.5) * 0.14;
  return Math.hypot(dx / RIM_X, dy / RIM_Y) / (0.84 + w);
}
// Lo que cambia el dibujo del cono es la tierra o el agua que tiene debajo: se resume una vez por versión del mapa, así al
// pintar terreno en otro lado no se rehace.
let shoreMap = null, shoreVer = -1; const shores = new Map();
function shoreKey(map, v) {
  if (shoreMap !== map || shoreVer !== (map.version ?? 0)) { shoreMap = map; shoreVer = map.version ?? 0; shores.clear(); }
  const at = v.y * map.W + v.x;
  if (shores.has(at)) return shores.get(at);
  let k = footBiome(map, Math.min(map.H - 1, v.y + 8) * map.W + v.x);
  for (let dy = -4; dy <= 11; dy++) for (let dx = -CONE_R - PAD - 1; dx <= CONE_R + PAD + 1; dx++) { const x = v.x + dx, y = v.y + dy; k = (k * 31 + (x >= 0 && y >= 0 && x < map.W && y < map.H && map.bio[y * map.W + x] >= FIRST_LAND ? 1 : 2)) >>> 0; }
  shores.set(at, k);
  return k;
}
// La forma de la montaña del volcán en un punto (dx, dy en casillas desde el cráter). up: cuánto se levanta (0 en el pie, 1 en el
// cráter); red: óxido cerca del borde; old: colada vieja. La pinta el terreno (ground.js) con la misma roca de la sierra.
const shape = { up: 0, red: 0, old: 0, side: 0 };
export function coneShape(dx, dy, sd) {
  const n = (a, b, k) => vnoise(a, b, sd + k), R = CONE_R;
  shape.up = shape.red = shape.old = shape.side = 0;
  if (dy < -2.2 || dy > CONE_BASE + 3 || Math.abs(dx) > R + 3) return shape;
  if (dy < 0) {                                                          // atrás del cráter: el labio, dentado
    const back = Math.hypot(dx / (RIM_X * 1.15), dy / (1.35 + (n(dx * 1.4, 2, 11) - 0.5) * 0.9));
    shape.up = Math.max(0, Math.min(1, (1.12 - back) * 3)); shape.red = shape.up * 0.8; shape.side = dx / 3;
    return shape;
  }
  // hasta dónde llega el pie en cada columna: los espolones avanzan sobre el valle y las canaletas quedan atrás
  const ft = CONE_BASE + 0.8 - Math.abs(dx / R) ** 2.2 * 1.6 + (n(dx / 1.7, 4, 1) - 0.5) * 3 + (n(dx / 0.7, 7, 2) - 0.5) * 0.8, f = dy / CONE_BASE, k = dx < 0 ? 40 : 60;
  const hw = (dy <= CONE_BASE ? coneHalf(dy) : R + (dy - CONE_BASE) * 1.2) + ((n(dy / 1.6, k, 3) - 0.5) * 2.2 + (n(dy / 0.5, k, 4) - 0.5) * 0.6) * Math.min(1, f * 2.2);
  const u = dx / hw, a = 1 - Math.abs(2 * n(u * 3.4 + 20 + (n(dx / 2, dy / 2, 5) - 0.5) * 1.2, f * 1.4, 6) - 1);   // filos que bajan en abanico
  const flank = Math.max(0, Math.min(1, (1 - Math.abs(u)) * 2.6));
  shape.up = Math.max(0, Math.min(1, (1 - dy / ft) * 0.92 + (a - 0.55) * 0.3 * Math.min(1, f * 3))) * flank;
  shape.side = u;
  shape.red = Math.max(0, (1 - f * 1.7) * 0.9 + (n(dx * 0.9, dy * 0.7, 18) - 0.5) * 1.1) * Math.min(1, flank * 2);
  for (let q = 0; q < 2; q++) {                                          // coladas viejas: lenguas oscuras que serpentean y se ensanchan abajo
    const h0 = (q ? 0.12 : -0.62) + hash(q, 3, sd) * 0.5, start = 0.6 + hash(q, 4, sd) * 1.8, end = CONE_BASE * (0.75 + hash(q, 5, sd) * 0.4);
    if (dy < start || dy > end) continue;
    const mid = h0 * coneHalf(dy) + (n(dy / 1.8, 70 + q * 9, 9) - 0.5) * 1.5, w = 0.16 + (dy - start) * 0.1 + (n(dy * 1.6, 80 + q * 9, 10) - 0.5) * 0.4;
    shape.old = Math.max(shape.old, (1 - Math.abs(dx - mid) / Math.max(0.1, w)) * Math.min(1, (end - dy) * 2));
  }
  return shape;
}
// El volcán que se ve justo en ese punto (x, y en casillas), o null: la misma silueta que lleva el borde amarillo.
export function coneAt(grid, x, y) {
  return (grid.volcanoes ?? []).find(v => coneShape(x - v.x - 0.5, y - v.y - 0.5, coneSeed(grid, v)).up > 0.1) ?? null;
}
// El dibujo aparte es solo el cráter: el pozo y el borde de piedras quemadas. También guarda la silueta de toda la montaña, para
// el borde amarillo cuando se la elige.
const cones = new Map();
function coneImage(grid, v, snow) {
  const map = grid.map, key = `${v.x},${v.y},${map.seed},${shoreKey(map, v)},${snow}`;
  let c = cones.get(key);
  if (c) return c;
  if (cones.size > 12) cones.clear();
  const R = CONE_R, sd = coneSeed(grid, v), Wt = 2 * (R + PAD) + 1, Ht = TOPM + CONE_BASE + 3.5;
  c = document.createElement('canvas'); c.width = Wt * PX; c.height = Math.ceil(Ht * PX);
  const body = document.createElement('canvas'); body.width = c.width; body.height = c.height;
  const x = c.getContext('2d'), img = x.createImageData(c.width, c.height), d = img.data, bi = body.getContext('2d').createImageData(c.width, c.height);
  const cx = c.width / 2, cy = TOPM * PX + PX / 2, n = (a, b, k) => vnoise(a, b, sd + k), land = i => (map.bio[i] >= FIRST_LAND ? 1 : 0);
  for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) {
    const dx = (px + 0.5 - cx) / PX, dy = (py + 0.5 - cy) / PX, o = (py * c.width + px) * 4;
    if (bilerp(grid, v.x + 0.5 + dx, v.y + 0.5 + dy, land) < 0.62) continue;                                 // el agua corta la ladera con su orilla de siempre
    if (coneShape(dx, dy, sd).up > 0.1) bi.data[o + 3] = 255;
    const e = pit(dx, dy, sd), grain = (n(px / 1.4, py / 1.4, 24) - 0.5) * 0.7;
    if (e > 1.3) continue;
    let col;
    if (e < 0.86) {                                                        // adentro: la pared del fondo agarra luz, con sus capas; abajo se pierde en la sombra
      const wall = 0.5 - dy / RIM_Y * 0.75 + (dx / RIM_X) * 0.25, band = n(dx * 1.2, dy * 9, 13);
      const k = wall * 4.2 * Math.min(1, e / 0.7) ** 0.8 + (band - 0.5) * 1.4 + grain;
      col = PIT[Math.max(0, Math.min(4, Math.floor(k)))];
    } else {                                                               // el borde: piedras sueltas quemadas, más claras arriba a la izquierda; hacia afuera se corta y sigue la roca del terreno
      if (e > 1.02 && n(dx * 2.6, dy * 3, 25) < 0.3 + (e - 1.02) * 2) continue;
      const lit = 3.3 - dx * 0.4 - (dy > 0 ? 0.3 : 0) + (n(dx * 2.4, dy * 3, 23) - 0.5) * 2.4, t = Math.max(1, Math.min(4, Math.round(lit)));
      col = mix(STONE[t], OXIDE.map(q => q * (0.55 + t * 0.17)), 0.42);
      if (snow && e > 1.05 && lit > 3) col = SNOWC[lit > 3.6 ? 3 : 2];
    }
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  x.putImageData(img, 0, 0); body.getContext('2d').putImageData(bi, 0, 0);
  c.ox = cx / PX; c.oy = cy / PX; c.body = body;
  cones.set(key, c);
  return c;
}
// Solo el borde amarillo de la silueta (adentro transparente: se sigue viendo la roca del terreno por los huecos).
const rings = new WeakMap();
function ring(body) {
  let r = rings.get(body);
  if (!r) { r = document.createElement('canvas'); r.width = body.width + 2; r.height = body.height + 2; const q = r.getContext('2d'); q.drawImage(outlined(body, '#f2c94c'), 0, 0); q.globalCompositeOperation = 'destination-out'; q.drawImage(body, 1, 1); rings.set(body, r); }
  return r;
}

let glowImg = null;
export function glow() {
  if (glowImg) return glowImg;
  glowImg = document.createElement('canvas'); glowImg.width = glowImg.height = 64;
  const x = glowImg.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,140,40,0.55)'); g.addColorStop(0.5, 'rgba(255,90,20,0.18)'); g.addColorStop(1, 'rgba(255,60,10,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return glowImg;
}

let lastPuff = 0;
export function drawVolcanoes(ctx, grid, cam, now, vw, vh, dark = 0, pick = null) {
  if (!grid.volcanoes?.length && !grid.basalt) return;
  const t = TILE * cam.z;
  if (grid.basalt && (layerGrid !== grid || (layerVer !== grid.volcVersion && now - layerAt > 500))) { buildLayer(grid); layerVer = grid.volcVersion; layerGrid = grid; layerAt = now; }
  ctx.imageSmoothingEnabled = false;
  for (const v of grid.volcanoes ?? []) {                     // conos (encima, la roca de las coladas ya frías)
    const oy = TOPM + 0.5, ox = CONE_R + PAD + 0.5, x = cam.x + (v.x + 0.5 - ox) * t, y = cam.y + (v.y + 0.5 - oy) * t;
    if (x > vw || y > vh || x + 2 * ox * t < 0 || y + (oy + CONE_BASE + 4) * t < 0) continue;
    const put = img => ctx.drawImage(img, x, y, img.width / PX * t, img.height / PX * t);
    const img = coneImage(grid, v, coldAt(grid, v.x, Math.min(grid.h - 1, v.y + 6)));
    put(img);
    if (pick === v) { const u = t / PX; ctx.drawImage(ring(img.body), x - u, y - u, (img.width + 2) * u, (img.height + 2) * u); }   // elegido: borde amarillo
  }
  if (layerBox) { const [x, y, w, h] = layerBox; ctx.drawImage(layer, x * TX, y * TX, w * TX, h * TX, cam.x + x * t, cam.y + y * t, w * t, h * t); }   // solo la parte con roca o ceniza
}
// El resplandor del cráter, el chorro de lava y el humo van encima de la lava.
export function drawCraters(ctx, grid, cam, now, vw, vh, dark = 0) {
  const t = TILE * cam.z;
  const puff = now - lastPuff > 70;
  if (puff) lastPuff = now;
  for (const v of grid.volcanoes ?? []) {                     // chorro y humo
    const cx = cam.x + (v.x + 0.5) * t, cy = cam.y + (v.y + 0.5) * t;
    if (cx < -8 * t || cy < -8 * t || cx > vw + 8 * t || cy > vh + 8 * t) continue;
    const hot = v.state === 'erupting' ? 1 : v.state === 'rumbling' ? 0.5 : 0;
    if (hot) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, hot * (0.5 + dark)); const g = 4 * t * hot; ctx.drawImage(glow(), cx - g, cy - g, 2 * g, 2 * g); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    if (!puff) continue;
    const r = Math.random();
    if (v.state === 'erupting') {
      burst(v.x + 0.5, v.y + 0.35, 'lavajet');                                  // chorro que sube y vuelve a caer al cráter
      if (r < 0.4) burst(v.x + 0.5, v.y + 0.3, 'lavabomb');                      // y pedazos que saltan lejos
      burst(v.x + 0.5 + (Math.random() - 0.5), v.y - 0.8, 'bigsmoke');          // columna de humo y ceniza
      if (r < 0.5) { const a = v.wind + (Math.random() - 0.5) * 1.6, dd = 2 + Math.random() * 10; burst(v.x + 0.5 + Math.cos(a) * dd, v.y + Math.sin(a) * dd - 1, 'ashfall'); }
    } else if (v.state === 'rumbling') { if (r < 0.35) burst(v.x + 0.5 + (Math.random() - 0.5) * 0.6, v.y, 'bigsmoke'); }
    else if (r < 0.04) burst(v.x + 0.5, v.y + 0.2, 'smoke');          // fumarola: el volcán dormido respira
  }
}
