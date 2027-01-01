// La gran ola (world/wave.js), dibujada con el mismo grano que el resto del agua (8 puntos por casilla), encima del mar y del suelo y debajo de
// todos los que tienen bulto. Tres cosas: el fondo que queda al aire cuando el mar se retira (arena mojada, charcos y algas), la ola que viene
// de mar adentro (la cara en luz, la espalda oscura y la espuma arriba) y el agua revuelta que corre por la tierra, con la espuma finita en el
// borde. Cuando se va, el suelo queda oscuro, con ramitas y algas, y se seca en unas horas. Va por ticks: en pausa se queda quieta.
import { hash } from '../core/rng.js';
import { noiseAt } from './lava-texture.js?v=904';
import { inWater, onRun, washAt } from './water.js?v=904';
import { bayer, vnoise } from './noise.js';
import { rgba, TX } from './water-motion.js?v=904';
import { levelAt, crestAt, LONG, REACH, SEA } from '../world/wave.js';

const BED = [rgba(142, 121, 88), rgba(158, 136, 99), rgba(170, 148, 108), rgba(183, 161, 119)], POOL = [rgba(78, 128, 138), rgba(112, 164, 166), rgba(170, 206, 200)], WEED = [rgba(52, 78, 58), rgba(72, 102, 66)], ROCKS = [rgba(74, 70, 72), rgba(112, 104, 100)];
const TURBID = [[168, 178, 146, 176], [142, 166, 146, 204], [112, 150, 146, 222], [84, 132, 142, 232], [64, 112, 132, 238], [50, 94, 118, 242]].map(c => rgba(...c));   // de la orilla a lo hondo: primero barrosa
const FACE = [rgba(196, 232, 226), rgba(126, 200, 202), rgba(76, 164, 188), rgba(48, 126, 168), rgba(38, 98, 146), rgba(32, 80, 126)], FOAM = rgba(244, 250, 248), FOAM2 = rgba(206, 228, 224, 225), SHADE = rgba(24, 58, 92, 120);
const DAMP = [rgba(52, 42, 40, 96), rgba(52, 42, 40, 70)], BITS = [rgba(92, 66, 44), rgba(58, 84, 56), rgba(126, 96, 62)];
const DRY = 1100;                                                         // lo que tarda en secarse
let S = null, mark = null;                                                // S: lo que se está dibujando; mark: lo mojado que quedó

// Prepara los puntos que alguna vez toca el agua: su f (como en wave.js, suavizada entre casillas y despareja), su fuerza y de qué está hecho el fondo.
const LAKE = 200;                                                         // un punto de un lago: la ola le pasa por arriba, pero ni se vacía ni se mancha
function begin(V, grid) {
  const lake = new Uint8Array(V.w * V.h), at = (x, y) => (grid.inside(x, y) ? grid.lakeId[y * grid.w + x] : -1);
  for (let k = 0; k < lake.length; k++) {
    const x = V.x0 + k % V.w, y = V.y0 + ((k / V.w) | 0); let fresh = 0, sea = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const L = at(x + a, y + b), n = a || b ? 1 : 20; if (L >= 0) { if (grid.lakes[L].sea) sea += n; else fresh += n; } }
    lake[k] = fresh > sea ? 1 : 0;
  }
  const w = V.w * TX, h = V.h * TX, cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  return { V, w, h, lake, cv, g: cv.getContext('2d'), img: null, row: 0, at: [], F: [], T: [], sea: [], frame: -1 };
}
function prepare(s, until) {
  const { V, w, h } = s, val = (X, Y) => { X = X < 0 ? 0 : X >= V.w ? V.w - 1 : X; Y = Y < 0 ? 0 : Y >= V.h ? V.h - 1 : Y; return Y * V.w + X; };
  while (s.row < h && performance.now() < until) {
    const y = s.row++, fy = (y + 0.5) / TX - 0.5, y0 = Math.floor(fy), ay = fy - y0, Y = V.y0 * TX + y;
    for (let x = 0; x < w; x++) {
      const fx = (x + 0.5) / TX - 0.5, x0 = Math.floor(fx), a = val(x0, y0), b = val(x0 + 1, y0), c = val(x0, y0 + 1), d = val(x0 + 1, y0 + 1), ax = fx - x0;
      const tap = (V.tap[a] * (1 - ax) + V.tap[b] * ax) * (1 - ay) + (V.tap[c] * (1 - ax) + V.tap[d] * ax) * ay; if (tap < 0.03) continue;
      const X = V.x0 * TX + x, wet = inWater(X, Y), fresh = wet && (s.lake[(y >> 3) * V.w + (x >> 3)] === 1 || onRun(X, Y)), sea = wet && !fresh, q = k => { const v = V.f[k]; return Number.isNaN(v) ? (sea ? -SEA : REACH + 6) : v; };
      let f = (q(a) * (1 - ax) + q(b) * ax) * (1 - ay) + (q(c) * (1 - ax) + q(d) * ax) * ay; const n = vnoise(X / 11, Y / 10, 41) - 0.5;
      f = sea ? Math.min(-0.04, f + n * 1.1) : Math.max(0.04, f + n * 1.6 + (noiseAt(X * 1.1 + 7, Y * 1.1) - 0.5) * 0.4);
      if (f > REACH * tap + 0.3) continue;
      s.at.push(y * w + x); s.F.push(f); s.T.push(tap); s.sea.push(sea ? 1 + floorOf(X, Y, n) : fresh ? LAKE : 0);
    }
  }
  if (s.row >= h) { s.F = Float32Array.from(s.F); s.T = Float32Array.from(s.T); s.at = Int32Array.from(s.at); s.sea = Uint8Array.from(s.sea); s.img = s.g.createImageData(w, h); s.px = new Uint32Array(s.img.data.buffer); }
}
// El fondo: 0 a 3 arena, 4 a 6 charco, 7 y 8 alga, 9 y 10 piedra.
function floorOf(X, Y, n) {
  const pool = vnoise(X / 13, Y / 7, 43) + (noiseAt(X * 0.9, Y * 0.9) - 0.5) * 0.12, weed = vnoise(X / 9, Y / 8, 47), comb = vnoise(X / 26, Y / 22, 53), r = Math.sin(Y * 1.4 + X * 0.3 + n * 9);
  if (pool > 0.72) return pool > 0.79 ? (noiseAt(X * 1.6, Y * 2.4) > 0.7 ? 6 : 4) : 5;
  if (weed > 0.7 && noiseAt(X * 1.3, Y * 1.9 + 5) > 0.5) return weed > 0.76 ? 7 : 8;
  if (noiseAt(X * 0.8 + 60, Y * 0.8) > 0.86) return hash(X, Y, 3) < 0.5 ? 9 : 10;
  return comb > 0.5 && r > 0.8 ? 3 : comb > 0.5 && r < -0.86 ? 0 : n + bayer(X, Y) * 0.1 > 0.02 ? 2 : 1;
}
const FLOOR = [...BED, ...POOL, ...WEED, ...ROCKS];

// De a partes, para no trabar un cuadro: part es cuántos puntos por vez. Devuelve true cuando quedó entero.
function paint(s, t, part = 1e9) {
  const { at, F, T, sea, px, V, w } = s, to = Math.min(at.length, (s.k = s.k ?? 0) + part), L = levelAt(t), c = crestAt(t), up = levelAt(t + 2) > L + 0.05, X0 = V.x0 * TX, Y0 = V.y0 * TX, run = t * 0.11, low = L < -0.25;
  let top = -9; for (let k = 0; k <= t; k += 12) top = Math.max(top, levelAt(k)); top = Math.max(top, L);
  if (!s.k) px.fill(0);
  for (let k = s.k; k < to; k++) {
    const f = F[k], tap = T[k], o = at[k], v = L * tap - f;               // cuánta agua hay en ese punto
    if (sea[k] && sea[k] !== LAKE) {
      if (v < 0) { const wet = v > -0.5; px[o] = wet && sea[k] < 5 ? BED[0] : FLOOR[sea[k] - 1]; if (v > -0.16) px[o] = FOAM2; }
      if (L > 0.3 && v > 0) {                                              // la orilla quedó abajo: el agua barrosa llega un poco mar adentro
        const X = o % w + X0, Y = ((o / w) | 0) + Y0, far = -f / (1.2 + L * tap * 0.45); if (far < 1 && bayer(X, Y) < (1 - far) * 2.2) px[o] = TURBID[Math.max(1, Math.min(5, Math.floor(v * 0.75 + (noiseAt(X * 0.5 - run * 0.9, Y * 0.62 + run * 0.4) - 0.5) * 1.5)))];
      }
      if (c != null && c < 0.6) {                                                     // la ola que viene: su lugar, medido desde la orilla
        const e = (f - (c < 0 ? c / Math.max(0.35, tap) ** 0.3 : c * tap)), lift = 3.4 * tap;   // e: cuánto le falta (positivo) o hace que pasó (negativo)
        if (e > 0 && e < 0.7 * tap && v >= 0) px[o] = SHADE;
        else if (e <= 0 && e > -lift) { const X = o % w + X0, Y = ((o / w) | 0) + Y0, u = -e / lift, n = noiseAt(X * 0.5 + run, Y * 0.5); px[o] = u < 0.03 + n * 0.17 ? FOAM : u < 0.2 && noiseAt(X * 1.2 + run, Y * 1.6) > 0.56 ? FOAM : u < 0.36 && n > 0.72 ? FOAM2 : FACE[Math.min(5, Math.floor(u * 5.4 + (n - 0.5) * 1.5 + bayer(X, Y) * 0.4 + 0.5))]; if (u > 0.82 && bayer(X, Y) > (1 - u) * 5) px[o] = 0; }
      }
      continue;
    }
    const X = o % w + X0, Y = ((o / w) | 0) + Y0;
    if (v > 0) {
      const n = noiseAt(X * 0.5 - run * 0.9, Y * 0.62 + run * 0.4), m = noiseAt(X * 0.62 + run * 0.6, Y + run * 0.5), edge = up ? 0.2 + n * 0.75 : 0.1 + n * 0.12;
      if (v < edge) px[o] = FOAM;
      else if (Math.abs(m - 0.56) < (up ? 0.016 : 0.009) && n > 0.42) px[o] = FOAM2;   // la espuma que arrastra: hilos finos
      else px[o] = TURBID[Math.max(0, Math.min(5, Math.floor(v * 0.75 + (n - 0.5) * 1.5 + bayer(X, Y) * 0.5)))];
    } else if (sea[k] === LAKE) continue;
    else if (low && f < 1.9 && (washAt(X, Y) ?? -9) > -4) px[o] = BED[bayer(X, Y) > 0.5 ? 3 : 2];   // el mar está lejos: acá no llega ninguna olita
    else if (top * tap > f) px[o] = damp(X, Y);
  }
  s.k = to < at.length ? to : 0; if (s.k) return false;
  s.g.putImageData(s.img, 0, 0); return true;
}
const damp = (X, Y) => { const h = hash(X >> 1, Y, 9); return h < 0.006 ? BITS[Math.floor(h * 500) % 3] : vnoise(X / 8, Y / 7, 59) > 0.5 ? DAMP[0] : DAMP[1]; };

export function drawWave(ctx, grid, cam, tile, vw, vh, tick) {
  const V = grid.wave;
  if (V && S?.V !== V) { S = begin(V, grid); mark = null; }
  if (!V && S) { if (S.img && S.V.over !== false && tick >= S.V.until - 4 && grid.map.W) { S.k = 0; paint(S, LONG - 0.01); mark = { cv: S.cv, V: S.V, grid }; } S = null; }
  if (mark && (mark.grid !== grid || tick > mark.V.until + DRY || tick < mark.V.born)) mark = null;
  const s = S ?? mark; if (!s) return;
  const t = tile * cam.z, x = cam.x + s.V.x0 * t, y = cam.y + s.V.y0 * t, w = s.V.w * t, h = s.V.h * t;
  if (S && !S.img) { prepare(S, performance.now() + 5); if (!S.img) return; }
  if (x > vw || y > vh || x + w < 0 || y + h < 0) return;
  if (S) { const n = Math.floor((tick - V.born) / 1.4); if (S.k || n !== S.frame) { if (!S.k) { S.frame = n; S.t = Math.max(0, tick - V.born); } paint(S, S.t, Math.ceil(S.at.length / 3)); } }
  ctx.save(); ctx.imageSmoothingEnabled = cam.z < 1;
  if (!S) ctx.globalAlpha = Math.max(0.05, Math.ceil((1 - (tick - mark.V.until) / DRY) * 8) / 8);
  ctx.drawImage(s.cv, x, y, w, h); ctx.restore();
}
