// La lava encendida, con el mismo grano que el terreno de cerca (8 puntos por casilla).
// Es un río con cuerpo: el medio corre rápido y va casi amarillo, hacia los lados se enfría en rojo y queda un borde de roca.
// Encima flotan placas de costra que la corriente arrastra; al frenarse se juntan hasta taparla y solo brillan las grietas,
// que se apagan de a poco. El lago del cráter es parte de la misma masa y rebalsa por la brecha.
import { TILE } from './terrain-render.js?v=726';
import { LAVA_COOL } from '../world/volcano.js';
import { bayer } from './noise.js';
import { noiseAt, plateAt } from './lava-texture.js?v=726';
import { isleTile } from '../world/ice-isle.js';
import { isleBoxes } from './ice-isle.js?v=726';
import { pit, coneSeed, glow } from './volcano.js?v=726';

const TX = 8;
const RAMP = [[58, 26, 26], [104, 28, 20], [156, 38, 18], [204, 62, 18], [236, 100, 22], [252, 144, 34], [255, 188, 62], [255, 224, 118]];
const CRUST = [[38, 32, 37], [54, 45, 49], [74, 62, 64], [98, 84, 82]];
const POOL = [[63, 124, 172], [111, 176, 214], [185, 225, 241]];           // el agua derretida, de la lava hacia afuera (los tonos de WALL en icebergs.js)
const EVERY = 90, PERIOD = 2.4, REACH = 19;       // cada cuánto se repinta (ms); la corriente se dibuja en dos pasadas que se turnan

let cv = null, box = null, at = 0, of = null, dist = null;

// Lago del cráter: qué tan caliente está (0 = no hay).
function lakeHeat(grid, v, now) {
  if (v.state === 'erupting') return 1;
  const i = v.y * grid.w + v.x, left = grid.lava[i] > 0.02 ? grid.lavaHeat[i] / LAVA_COOL * 0.8 : 0;
  return Math.max(left, v.state === 'rumbling' ? 0.5 + 0.08 * Math.sin(now / 700) : 0);
}

function paint(grid, now, view) {
  const GW = grid.w, GH = grid.h, { lava, lavaHeat } = grid, still0 = grid.lavaVX ? null : new Float32Array(GW * GH), lavaVX = grid.lavaVX ?? still0, lavaVY = grid.lavaVY ?? still0;
  box = null;
  let x0 = GW, y0 = GH, x1 = -1, y1 = -1;
  const grow = (a, b, c, d) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
  for (const i of grid.lavaList ?? []) { const x = i % GW, y = (i / GW) | 0; grow(x - 1, y - 1, x + 1, y + 1); }
  const lakes = [];
  for (const v of grid.volcanoes ?? []) { const hot = lakeHeat(grid, v, now); if (hot > 0.04) { lakes.push({ v, hot, sd: coneSeed(grid, v) }); grow(v.x - 2, v.y - 1, v.x + 2, v.y + 1); } }
  x0 = Math.max(0, x0, view[0]); y0 = Math.max(0, y0, view[1]); x1 = Math.min(GW - 1, x1, view[2]); y1 = Math.min(GH - 1, y1, view[3]);   // solo lo que está en pantalla
  if (x1 < x0 || y1 < y0) return;
  box = [x0, y0, x1 - x0 + 1, y1 - y0 + 1];
  const bw = box[2] * TX, bh = box[3] * TX, n = bw * bh, F = 6;
  if (!dist || dist.length < n * F) dist = new Float32Array(n * F);
  dist.fill(0, 0, n * F);                         // por punto: distancia a la orilla, calor, corriente x, y, y cuánto falta para la orilla
  // 1) La forma: mezcla suave de las casillas vecinas con una orilla despareja.
  for (let ty = 0; ty < box[3]; ty++) for (let tx = 0; tx < box[2]; tx++) {
    let some = false;
    for (let b = -1; b <= 1 && !some; b++) for (let a = -1; a <= 1; a++) { const x = x0 + tx + a, y = y0 + ty + b; if (x >= 0 && y >= 0 && x < GW && y < GH && lava[y * GW + x] > 0.02) { some = true; break; } }
    if (!some) continue;
    for (let q = 0; q < TX * TX; q++) {
      const px = tx * TX + (q % TX), py = ty * TX + ((q / TX) | 0), X = x0 * TX + px, Y = y0 * TX + py;
      const ox = (noiseAt(X * 0.55 + 11, Y * 0.55) - 0.5) * 1.1, oy = (noiseAt(X * 0.55, Y * 0.55 + 57) - 0.5) * 1.1;      // torcida: que no se noten las casillas
      const fx = Math.max(0, Math.min(GW - 1.001, (X + 0.5) / TX - 0.5 + ox)), fy = Math.max(0, Math.min(GH - 1.001, (Y + 0.5) / TX - 0.5 + oy)), cx = fx | 0, cy = fy | 0, ax = fx - cx, ay = fy - cy;
      let L = 0, sum = 0, h = 0, vx = 0, vy = 0;
      for (let k = 0; k < 4; k++) {
        const i = (cy + (k >> 1)) * GW + cx + (k & 1), w = (k & 1 ? ax : 1 - ax) * (k >> 1 ? ay : 1 - ay), th = lava[i];
        if (th <= 0.02) continue;
        L += w * Math.min(1, 0.4 + th * 1.6); sum += w; h += w * lavaHeat[i]; vx += w * lavaVX[i]; vy += w * lavaVY[i];
      }
      if (!sum) continue;
      const e = L + (noiseAt(X, Y) - 0.5) * 0.5 - 0.46, o = (py * bw + px) * F;
      dist[o + 4] = e;
      if (e < 0) continue;
      dist[o] = 99; dist[o + 1] = h / sum / LAVA_COOL; dist[o + 2] = vx / sum; dist[o + 3] = vy / sum;
    }
  }
  for (const { v, hot, sd } of lakes) {           // el lago del cráter: nace al fondo, burbujea y va hacia la brecha
    const mx = (v.x + 0.5 - x0) * TX, my = (v.y + 0.5 - y0) * TX, bx = Math.cos(v.breach ?? 1.57), by = Math.sin(v.breach ?? 1.57);
    for (let py = Math.max(0, Math.floor(my - 8)); py < Math.min(bh, my + 9); py++) for (let px = Math.max(0, Math.floor(mx - 16)); px < Math.min(bw, mx + 17); px++) {
      const dx = (px + 0.5 - mx) / TX, dy = (py + 0.5 - my) / TX, e = pit(dx, dy, sd), o = (py * bw + px) * F;
      if (e > 0.84) {                                                                              // el borde de roca se sigue viendo, salvo por donde rebalsa
        const over = dy > 0 && (dx * bx + dy * by * 1.6) / Math.hypot(dx, dy * 1.6) > 0.84 + (noiseAt(px * 1.5, py * 1.5) - 0.5) * 0.1;
        if (!over && e < 1.22) { dist[o] = 0; dist[o + 4] = -1; }
        continue;
      }
      if (dy < -0.5 + (noiseAt(px * 1.3, 5) - 0.5) * 0.4) { dist[o] = 0; dist[o + 4] = -1; continue; }
      const r = Math.hypot(dx, dy * 1.8) + 0.2, k = v.state === 'erupting' ? 0.09 : 0.02;
      dist[o] = 99; dist[o + 1] = hot; dist[o + 2] = (dx / r + bx * 0.5) * k; dist[o + 3] = (dy / r + by * 0.5) * k * 0.6;
    }
  }
  // 2) Distancia de cada punto a la orilla (dos barridos).
  const D = (px, py) => (px < 0 || py < 0 || px >= bw || py >= bh ? 99 : dist[(py * bw + px) * F]);
  for (let py = 0; py < bh; py++) for (let px = 0; px < bw; px++) { const o = (py * bw + px) * F; if (dist[o]) dist[o] = Math.min(dist[o], D(px - 1, py) + 1, D(px, py - 1) + 1, D(px - 1, py - 1) + 1.4, D(px + 1, py - 1) + 1.4); }
  for (let py = bh - 1; py >= 0; py--) for (let px = bw - 1; px >= 0; px--) { const o = (py * bw + px) * F; if (dist[o]) dist[o] = Math.min(dist[o], D(px + 1, py) + 1, D(px, py + 1) + 1, D(px + 1, py + 1) + 1.4, D(px - 1, py + 1) + 1.4); }
  // 3) El color.
  cv ??= document.createElement('canvas');
  if (cv.width < bw || cv.height < bh) { cv.width = Math.max(cv.width, bw); cv.height = Math.max(cv.height, bh); }
  const c = cv.getContext('2d'), img = c.createImageData(bw, bh), d = img.data;
  const t = now / 1000 / PERIOD, p0 = t % 1, p1 = (t + 0.5) % 1, w1 = Math.abs(2 * p0 - 1), w0 = 1 - w1, norm = 1 / Math.sqrt(w0 * w0 + w1 * w1);
  const j0 = (Math.floor(t) * 37) % 128, j1 = (Math.floor(t + 0.5) * 37 + 61) % 128;
  for (let py = 0; py < bh; py++) for (let px = 0; px < bw; px++) {
    const s = (py * bw + px) * F, o = (py * bw + px) * 4, X = x0 * TX + px, Y = y0 * TX + py, dd = bayer(X, Y);
    const far = dist[s];
    if (!far) {                                   // al lado de la colada el suelo queda chamuscado
      const e = dist[s + 4];
      if (e < 0 && isleTile(grid.map, (Y / TX | 0) * GW + (X / TX | 0))) {      // sobre el hielo no hay suelo que se queme: la bordea el agua derretida
        const m = e + 0.3 + (noiseAt(X * 0.8 + 21, Y * 0.8) - 0.5) * 0.16; if (m < 0) continue;
        const q = POOL[m > 0.2 ? 0 : m > 0.07 ? 1 : 2]; d[o] = q[0]; d[o + 1] = q[1]; d[o + 2] = q[2]; d[o + 3] = 255; continue;
      }
      if (e < 0 && e > -0.16 + dd * 0.1) { d[o] = 34; d[o + 1] = 22; d[o + 2] = 22; d[o + 3] = 120; }
      continue;
    }
    const h = dist[s + 1];
    let vx = dist[s + 2], vy = dist[s + 3];
    const sp = Math.hypot(vx, vy), speed = Math.min(1, sp * 7), core = Math.min(1, (far - 1) / 6), run = speed * (0.35 + 0.65 * core);
    if (sp > 1e-4) { vx = vx / sp * run * REACH; vy = vy / sp * run * REACH; } else vx = vy = 0;
    const still = run < 0.03;
    // dos copias de la textura arrastradas por la corriente, desfasadas: cuando una termina su viaje, la otra está en el medio
    const ax = X - vx * p0 + (still ? 0 : j0), ay = Y - vy * p0, bx = X - vx * p1 + (still ? 0 : j1), by = Y - vy * p1;
    const swirl = still ? noiseAt(X * 0.7 + now / 900, Y * 0.7) : 0.5 + ((noiseAt(ax, ay) - 0.5) * w0 + (noiseAt(bx, by) - 0.5) * w1) * norm;
    const cover = Math.max(0, Math.min(1.1, 1.24 - h * 0.86 - run * 0.24 + (1 - core) * 0.22));          // cuánta costra tiene encima
    let a = plateAt(still ? X : ax, still ? Y : ay), lit = a.lit, id = a.id, k = a.id < cover ? a.crack : -0.3 * (a.id - cover) - 0.1;
    if (!still) { const k0 = k, l0 = lit, i0 = id; a = plateAt(bx, by); k = k0 * w0 + (a.id < cover ? a.crack : -0.3 * (a.id - cover) - 0.1) * w1; lit = w0 > w1 ? l0 : a.lit; id = w0 > w1 ? i0 : a.id; }
    // orilla: un cordón de roca de ancho desparejo, más grueso donde la lava ya no corre
    const bank = 0.6 + noiseAt(X * 0.6 + 40, Y * 0.6 + 9) * 3.4 - run * 1.6 - h * 0.6;
    let col;
    if (far <= bank) {
      const up = !(py > 0 && dist[s - bw * F]) || !(px > 0 && dist[s - F]);                       // el lado que mira a la luz
      col = CRUST[Math.max(0, Math.min(3, Math.floor((up ? 1.7 : 0.9) + (noiseAt(X * 2, Y * 2) - 0.5) * 2)))];
    } else {
      const gap = 0.1 + h * 0.16 + run * 0.1;                                                      // ancho de la grieta: se cierra al enfriarse
      if (k > gap) col = CRUST[Math.max(0, Math.min(3, Math.floor(id * 1.5 + lit * 2.3 - 0.5 + dd * 0.4)))];
      else {
        let v = h * (2.6 + core * 1.3) + run * 1.5 + (swirl - 0.5) * 5 * (0.4 + h * 0.6) + dd * 0.5;
        if (k > gap - 0.07 && k > -0.05) v -= 1.2;                                                 // al borde de cada placa, más roja
        if (far <= bank + 1.5) v -= 1.3;
        col = RAMP[Math.max(0, Math.min(7, Math.round(v)))];
      }
    }
    d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
  }
  c.clearRect(0, 0, bw, bh); c.putImageData(img, 0, 0);
}

// De noche (sin shaders) se vuelve a dibujar sobre el velo oscuro, con su resplandor debajo para que no la queme.
export function drawLava(ctx, grid, cam, now, vw, vh, dark = 0) {
  const t = TILE * cam.z;
  if (!dark && (of !== grid || now - at > EVERY || now < at)) {
    paint(grid, now, [Math.floor(-cam.x / t) - 2, Math.floor(-cam.y / t) - 2, Math.ceil((vw - cam.x) / t) + 2, Math.ceil((vh - cam.y) / t) + 2]);
    at = now; of = grid;
  }
  if (!box) return;
  if (dark >= 0.1) {
    ctx.globalCompositeOperation = 'lighter';
    const g = glow(), W = grid.w;
    for (const i of grid.lavaList) {
      const h = grid.lavaHeat[i] / LAVA_COOL;
      if (h < 0.25 || (i & 1)) continue;                        // una de cada dos alcanza para el resplandor
      const x = cam.x + (i % W + 0.5) * t, y = cam.y + (((i / W) | 0) + 0.5) * t;
      if (x < -2 * t || y < -2 * t || x > vw + 2 * t || y > vh + 2 * t) continue;
      ctx.globalAlpha = dark * h * 0.7; ctx.drawImage(g, x - 2.5 * t, y - 2.5 * t, 5 * t, 5 * t);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  ctx.imageSmoothingEnabled = false;
  const [bx, by, w, h] = box;
  ctx.drawImage(cv, 0, 0, w * TX, h * TX, cam.x + bx * t, cam.y + by * t, w * t, h * t);
}
// La isla de hielo se pinta entera en un lienzo que va después de la lava (critters.js) y la tapaba: acá se vuelve a poner la lava arriba, solo ahí.
export function drawLavaOnIce(ctx, grid, cam) {
  if (!box || of !== grid || !grid.lavaList?.length) return;
  const t = TILE * cam.z, [bx, by, w, h] = box;
  ctx.imageSmoothingEnabled = false;
  for (const I of isleBoxes()) {
    const x0 = Math.max(bx, I.x0), y0 = Math.max(by, I.y0), x1 = Math.min(bx + w, I.x0 + I.w), y1 = Math.min(by + h, I.y0 + I.h); if (x1 <= x0 || y1 <= y0) continue;
    ctx.drawImage(cv, (x0 - bx) * TX, (y0 - by) * TX, (x1 - x0) * TX, (y1 - y0) * TX, cam.x + x0 * t, cam.y + y0 * t, (x1 - x0) * t, (y1 - y0) * t);
  }
}
