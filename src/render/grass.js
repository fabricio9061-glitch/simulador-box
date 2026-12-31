// Pasto que se ve: matas de briznas sobre la tierra, del alto que tenga cada casilla de verdad (grid.grass).
// Donde pastan los animales queda corto y ralo, con la tierra asomando; donde nadie come crece alto y tupido.
// De cerca (16 píxeles por casilla, la escala de los sprites) cada mata tiene sus briznas, oscuras en la raíz y con luz
// en la punta, y se mecen con ráfagas de viento que pasan por el campo. De lejos, una capa del tamaño del mapa con
// puntitos de pasto y el suelo pelado donde se comió. Sin contornos negros: los colores salen del suelo de cada bioma.
import { TILE } from './terrain-render.js?v=831';
import { hash } from '../core/rng.js';
import { B, RGB, FIRST_LAND } from '../world/biomes.js';
import { HD_Z } from './hd.js';
import { vnoise } from './noise.js';
import { hueShade } from './pixel-light.js?v=831';
import { dugAt } from './ground.js?v=831';
import { onCrag, onCliff } from './mountain.js?v=831';
import { LAID } from '../world/mothership.js?v=831';
import { late } from '../core/budget.js?v=831';

// Cómo es el pasto de cada bioma: matas por casilla, alto máximo (píxeles de arte), color propio mezclado con el del suelo.
const KIND = {
  [B.meadow]: { n: 5, h: 8, tint: [70, 150, 50], mix: 0.4 },
  [B.savanna]: { n: 4, h: 11, tint: [222, 190, 92], mix: 0.5 },
  [B.forest]: { n: 2, h: 5, tint: [64, 132, 52], mix: 0.3 },
  [B.cherry]: { n: 3, h: 6, tint: [104, 168, 72], mix: 0.35 },
  [B.jungle]: { n: 3, h: 8, tint: [92, 190, 84], mix: 0.5 },              // helechos y hojas anchas en vez de pasto
  [B.frost]: { n: 2, h: 5, tint: [150, 140, 104], mix: 0.85 },            // briznas secas que asoman de la nieve
  [B.hills]: { n: 3, h: 4, tint: [128, 146, 76], mix: 0.3 },
  [B.desert]: { n: 1, h: 6, tint: [168, 148, 84], mix: 0.7 },
  [B.waste]: { n: 1, h: 5, tint: [150, 150, 70], mix: 0.7 },
  [B.beach]: { n: 1, h: 4, tint: [170, 178, 96], mix: 0.6 },
};
const HEIGHT = [0.25, 0.5, 0.78, 1];                     // pelado, corto, medio, alto
const CHUNK = 16, SIDE = 8, UP = 12, DOWN = 8, CW = CHUNK * 16 + SIDE * 2, CH = CHUNK * 16 + UP + DOWN;   // casillas por trozo y margen (en píxeles de arte) para lo que sobresale
let serial = 0;
const VARIANTS = 6, FRAMES = 3, PAD = 9;                  // PAD: lugar arriba de la casilla para las puntas

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const css = (c, f = 1) => (255 << 24 | Math.min(255, c[2] * f) << 16 | Math.min(255, c[1] * f) << 8 | Math.min(255, c[0] * f)) >>> 0;   // un color entero, como lo guarda la memoria
// Las matas y las manchas son listas de puntos (lugar dentro del trozo y color, todos opacos) y no lienzos: juntar un trozo es copiar números.
// Con lienzos eran 150 copias por cuadro, y el navegador pinta un lienzo del tamaño de un trozo con la placa: pasarlo al juego la hacía esperar.
function points(px, w) {
  const at = [], col = [];
  px.forEach((c, i) => { if (c) { at.push(Math.floor(i / w) * CW + i % w); col.push(c); } });
  return { at: Uint16Array.from(at), col: Uint32Array.from(col), n: ++serial };
}
function palette(bio) {                               // de la raíz en sombra a la punta con sol
  const k = KIND[bio];
  const c = mix(RGB[bio], k.tint, k.mix);
  const tone = f => css(hueShade(c[0] | 0, c[1] | 0, c[2] | 0, f));
  return { blade: [tone(0.76), tone(0.85), tone(0.95), tone(1.08), tone(1.24)], seed: css(mix(c, [226, 200, 130], 0.7)), dirt: css(mix(RGB[bio], [150, 118, 78], 0.55), 0.92) };
}

// Una casilla de pasto (16 x 16+PAD): varias matas de briznas. q = alto (0-3), v = variante, fr = cuadro del viento (0-2).
const memo = new Map();
function tile(bio, q, v, fr) {
  const key = `${bio}|${q}|${v}|${fr}`;
  let c = memo.get(key);
  if (c) return c;
  const px = new Uint32Array(16 * (16 + PAD)), k = KIND[bio], P = palette(bio), sway = fr - 1;
  const R = (a, b, col) => { if (a >= 0 && b >= 0 && a < 16 && b < 16 + PAD) px[b * 16 + a] = col; };
  const r = (n) => hash(v * 131 + n, q * 17 + bio, 907);
  if (q === 0) {                                                    // comido al ras: tierra que asoma y briznas cortitas
    for (let n = 0; n < 5; n++) { const a = 1 + Math.floor(r(n) * 13), b = PAD + 2 + Math.floor(r(n + 40) * 12); R(a, b, P.dirt); if (r(n + 80) > 0.5) R(a + 1, b, P.dirt); }
    for (let n = 0; n < 4; n++) { const a = 1 + Math.floor(r(n + 9) * 14), b = PAD + 3 + Math.floor(r(n + 50) * 12); R(a, b, P.blade[1]); R(a, b - 1, P.blade[3]); }
    memo.set(key, c = points(px, 16)); return c;
  }
  const tufts = Math.max(1, Math.round(k.n * (0.55 + q * 0.18))), roots = [];
  for (let t = 0; t < tufts; t++) roots.push([2 + Math.floor(r(t * 5) * 12), PAD + 4 + Math.floor(r(t * 5 + 1) * 11), t]);
  roots.sort((a, b) => a[1] - b[1]);                                // las de adelante tapan a las de atrás
  for (const [cx, by, t] of roots) {
    if (bio === B.jungle) {
      const L = Math.max(2, Math.round(k.h * HEIGHT[q] * (0.7 + r(t * 5 + 2) * 0.4)));
      if (r(t * 5 + 3) < 0.7) for (const a of [-1, 1, -0.55, 0.6, 0.05]) for (let s = 0; s <= L; s++) {       // helecho: hojas de pluma en abanico, que se arquean
        const u = s / L, px = Math.round(cx + a * s * 0.95 + sway * u * u), py = Math.round(by - s * (1.05 - Math.abs(a) * 0.45) + Math.abs(a) * u * u * L * 0.45), tone = Math.min(4, (a < 0.2 ? 2 : 1) + (u > 0.55 ? 1 : 0));
        if (s % 2 && u < 0.9) { R(px, py + 1, P.blade[Math.max(0, tone - 1)]); R(px + (a < 0 ? 1 : -1), py - 1, P.blade[tone]); }
        R(px, py, P.blade[Math.min(4, tone + (a < 0 ? 1 : 0))]);
      } else for (const [a, h] of [[-2, 0.6], [2, 0.7], [0, 1]]) {                                              // mata de hojas anchas, cada una con su nervadura
        const X = cx + a + (h === 1 ? sway : 0), Y = by - Math.round(L * h);
        for (let y = Y + 2; y <= by; y++) R(cx + Math.round(a * (by - y) / (L * h + 1)), y, P.blade[0]);
        R(X - 1, Y, P.blade[4]); R(X, Y, P.blade[2]); R(X + 1, Y, P.blade[2]); R(X - 1, Y + 1, P.blade[3]); R(X, Y + 1, P.blade[1]); R(X + 1, Y + 1, P.blade[1]); R(X, Y - 1, P.blade[3]); R(X, Y + 2, P.blade[1]);
      }
      continue;
    }
    const H = Math.max(2, k.h * HEIGHT[q] * (0.7 + r(t * 5 + 2) * 0.5)), blades = 3 + q + Math.floor(r(t * 5 + 3) * 2);
    for (let s = 0; s < blades; s++) {                              // abanico: primero las de afuera, que se doblan, y al final las del medio
      const side = s % 2 ? 1 : -1, off = side * (1 - Math.floor(s / 2) * 2 / blades) * (0.55 + r(t * 9 + s) * 0.6), h = Math.max(2, Math.round(H * (1 - Math.abs(off) * 0.4) * (0.8 + r(t * 11 + s) * 0.35)));
      const light = off < 0.15 ? 1 : 0;                             // las que miran al sol, más claras
      for (let y = 0; y < h; y++) {
        const u = (y + 1) / h, px = Math.round(cx + off * (0.8 + u * u * (1 + h * 0.3)) + sway * u * u * (h / 4)), droop = Math.abs(off) > 0.7 && u > 0.85 && h > 4 ? 1 : 0;
        R(px, by - y + droop, P.blade[Math.min(4, (u > 0.8 ? 3 : u > 0.5 ? 2 : u > 0.25 ? 1 : 0) + (u > 0.3 ? light : 0))]);
      }
      if (bio === B.savanna && q === 3 && s === blades - 1) { const px = Math.round(cx + off + sway * (h / 4)); R(px, by - h, P.seed); R(px, by - h - 1, P.seed); }   // la espiga del pasto alto
    }
  }
  memo.set(key, c = points(px, 16));
  return c;
}

// Suelo pelado donde se comió el pasto: manchas de tierra seca en bloques de 2 píxeles, con el borde redondeado
// (sobresale 6 píxeles para que dos casillas comidas se junten en una mancha y no se vea el cuadrado). a: 1-3 cuán pelado.
const bareMemo = new Map(), M = 6;
function bare(bio, a, v) {
  const key = `${bio}|${a}|${v}`;
  let c = bareMemo.get(key);
  if (c) return c;
  const N = 16 + M * 2;
  const px = new Uint32Array(N * N), base = mix(RGB[bio], [152, 114, 72], 0.72), n = (p, q, k) => vnoise(p, q, 960 + k + v * 7 + bio);
  const cols = [css(base, 0.86), css(base, 0.94), css(base, 1), css(base, 1.07)];
  for (let y = 0; y < N; y += 2) for (let X = 0; X < N; X += 2) {
    const dx = Math.max(0, M + 2 - X, X + 4 - (16 + M)), dy = Math.max(0, M + 2 - y, y + 4 - (16 + M));   // hacia afuera de la casilla se pierde, con el borde redondeado
    const k = [0, 0.42, 0.66, 1.05][a] - Math.hypot(dx, dy) / (M + 3) * 0.85 - n(X / 6, y / 5, 0) * 0.75;
    if (k < 0) continue;
    const o = y * N + X;
    px[o] = px[o + 1] = px[o + N] = px[o + N + 1] = cols[k < 0.06 ? 0 : Math.max(0, Math.min(3, Math.round(0.6 + n(X / 5, y / 4, 1) * 2 + (hash(X, y + v, 962) - 0.5))))];
  }
  bareMemo.set(key, c = points(px, N));
  return c;
}

// El pasto que acostó la nave nodriza (grid.laid, world/mothership.js): un disco en el medio y un anillo alrededor, con los tallos tumbados girando para el
// mismo lado, más claros porque la luz les da de costado, y el borde en sombra contra el pasto parado. Es redondo de verdad: se corta por píxel, no por casilla.
const REACH = 4, STAGES = 4;
function laidAt(grid, tx, ty) {
  let best = null, near = REACH + 0.4;                                    // más lejos que eso no hay nada dibujado; entre dos marcas vecinas, la de centro más cercano
  for (const o of grid.laid ?? []) {
    const dx = tx - Math.floor(o.x), dy = ty - Math.floor(o.y), r = Math.hypot(dx, dy); if (Math.abs(dx) > REACH || Math.abs(dy) > REACH || r >= near) continue;
    const old = Math.floor(((grid.tickNow ?? o.at) - o.at) / LAID * STAGES); if (old >= 0 && old < STAGES) { best = { dx, dy, old }; near = r; }
  }
  return best;
}
// De 0 a 1 cuán adentro de lo acostado está un punto (r: lejos del centro, en casillas); 0, afuera.
const inLaid = r => Math.max(0, Math.min(1, (1.3 - r) * 4), Math.min(1, Math.min(r - 2.35, 3.65 - r) * 4));
const laidLevel = (dx, dy) => inLaid(Math.hypot(dx, dy)) > 0.4;
function laidTone(X, Y, old, k) {                                           // X, Y: desde el centro, en casillas. Devuelve 0-4 (tono) o -1 (nada)
  const r = Math.hypot(X, Y), deep = inLaid(r + (hash(Math.round(X * 16), Math.round(Y * 16), 971) - 0.5) * 0.12);
  if (deep <= 0 || hash(Math.round(X * 8), Math.round(Y * 8), 972) < old / STAGES * 0.9) return -1;   // al pararse, se va llenando de huecos
  if (deep < 0.3) return 0;
  const a = Math.atan2(Y, X) + r * 0.35, n = vnoise(r * 7 + 40, a * Math.max(1, Math.round(r)) * 1.6 + 40, 973);   // tallos largos a lo largo del círculo
  return n < 0.3 ? 1 : n < 0.5 ? 2 : n < 0.72 ? 3 : 4;
}
const laidMemo = new Map(), laidCols = new Map();
function laidCol(b) { let c = laidCols.get(b); if (!c) { const k = KIND[b], base = mix(mix(RGB[b], k.tint, k.mix), [232, 220, 140], b === B.savanna ? 0.45 : 0.36); laidCols.set(b, c = [0.6, 0.84, 0.97, 1.08, 1.2].map(f => mix(base, base, 0).map(v => Math.min(255, Math.round(v * f))))); } return c; }
function laidTile(b, { dx, dy, old }) {
  const key = `${b}|${dx}|${dy}|${old}`; let c = laidMemo.get(key); if (c) return c;
  const px = new Uint32Array(256), C = laidCol(b).map(v => css(v));
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const k = laidTone(dx + (x + 0.5) / 16 - 0.5, dy + (y + 0.5) / 16 - 0.5, old); if (k >= 0) px[y * 16 + x] = C[k]; }
  laidMemo.set(key, c = points(px, 16)); return c;
}

// ¿Esta casilla muestra pasto? (tierra con pasto que no es camino, sembrado ni construcción)
function grassy(grid, i) {
  const b = grid.map.bio[i];
  if (dugAt(i) || b < FIRST_LAND || !KIND[b] || grid.road?.[i] || grid.farm?.[i] || grid.built?.[i] || grid.blocked?.[i]) return 0;
  if ((grid.wear?.[i] ?? 0) > 0.6 || grid.cone?.[i] || (grid.lava?.[i] ?? 0) > 0.02) return 0;
  return 1;
}
const coast = (grid, i) => { const b = grid.map.bio, W = grid.w; return b[i - 1] < FIRST_LAND || b[i + 1] < FIRST_LAND || b[i - W] < FIRST_LAND || b[i + W] < FIRST_LAND; };   // franja de arena junto al agua
const level = (grid, i) => { const g = grid.grass[i], m = Math.max(0.05, grid.grassMax(i)); return g <= 0.02 ? -1 : g / m < 0.15 ? 0 : g / m < 0.42 ? 1 : g / m < 0.75 ? 2 : 3; };

// De lejos: capa del mapa (6 píxeles por casilla). Rehacerla entera cada tanto trababa un cuadro (son miles de casillas y hay que copiar el mapa
// entero a la placa): se la recorre de a pedazos de BLOCK casillas, toda en 2,5 segundos, y se repinta solo el pedazo donde el pasto cambió.
const BLOCK = 8, ROUND = 2500, MOST = 40;                                 // MOST: cuántos pedazos se repintan por cuadro, a lo sumo
let far = null;
const farPals = new Map();
function farPal(b) {
  let pal = farPals.get(b);
  if (!pal) {
    const k = KIND[b], c0 = mix(RGB[b], k.tint, k.mix);
    pal = { dark: [...mix(c0, [0, 0, 0], 0.24).map(Math.round), 255], tip: [...mix(c0, [236, 232, 150], 0.3).map(v => Math.min(255, Math.round(v * 1.06))), 255],
      dirt: [...mix(RGB[b], [146, 116, 76], 0.62).map(Math.round), 235], dirt2: [...mix(RGB[b], [130, 100, 66], 0.62).map(Math.round), 235] };
    farPals.set(b, pal);
  }
  return pal;
}
// Qué se ve en una casilla: 0, nada; si no, su bioma y el alto del pasto en un solo número. Mientras no cambie, el dibujo es el mismo.
function farSeen(grid, i, tx, ty, seed) {
  if (!grassy(grid, i)) return 0;
  const q = level(grid, i), b = grid.map.bio[i];
  if ((q < 0 && grid.grassMax(i) < 0.2) || onCrag(grid.map, i)) return 0;
  if ((b === B.beach || b === B.desert || (b === B.waste && (grid.map.radDays?.[i] ?? 0) < 6 + hash(ty, tx, seed + 946) * 16) || coast(grid, i)) && hash(tx, ty, seed + 945) > 0.3) return 0;   // en la arena, pasto solo de a ratos
  const flat = b !== B.desert && b !== B.beach && laidAt(grid, tx, ty); return b * 5 + q + 2 + (flat ? 256 * (1 + (flat.dy + REACH) * 9 + flat.dx + REACH + flat.old * 81) : 0);
}
function farTile(p, wide, X, Y, tx, ty, code, seed) {
  const what = code & 255, f = (code >> 8) - 1;                             // X, Y: su esquina en la imagen; tx, ty: la casilla del mapa
  const b = Math.floor((what - 1) / 5), q = (what - 1) % 5 - 1, pal = farPal(b), X0 = tx * TILE, Y0 = ty * TILE;
  const put = (a, c, col) => { const o = ((Y + c) * wide + X + a) * 4; p[o] = col[0]; p[o + 1] = col[1]; p[o + 2] = col[2]; p[o + 3] = col[3]; };
  if (q <= 1 && b !== B.frost) {                                                      // comido: la tierra asoma (más cuanto más al ras)
    const dens = q < 0 ? 0.85 : q === 0 ? 0.6 : 0.22;
    for (let yy = 0; yy < TILE; yy++) for (let a = 0; a < TILE; a++) if (hash(X0 + a, Y0 + yy, seed + 940) < dens) put(a, yy, (a + yy) & 1 ? pal.dirt : pal.dirt2);
    if (q <= 0 && f < 0) return;
  }
  if (f >= 0) {
    const dx = f % 9 - REACH, dy = Math.floor(f % 81 / 9) - REACH, C = laidCol(b);
    for (let yy = 0; yy < TILE; yy++) for (let a = 0; a < TILE; a++) { const k = laidTone(dx + (a + 0.5) / TILE - 0.5, dy + (yy + 0.5) / TILE - 0.5, Math.floor(f / 81)); if (k >= 0) put(a, yy, [...C[k], 255]); }
    if (laidLevel(dx, dy)) return;
  }
  const tufts = q + (KIND[b].n > 2 ? 1 : 0);
  for (let n = 0; n < tufts; n++) {                                    // matitas de 2 píxeles: raíz oscura y punta con luz
    const a = Math.floor(hash(tx * 3 + n, ty, seed + 942) * (TILE - 1)), yy = 1 + Math.floor(hash(tx, ty * 3 + n, seed + 943) * (TILE - 1));
    put(a, yy, pal.dark);
    if (q >= 2) put(a, yy - 1, pal.tip); else put(a + 1, yy, pal.tip);
    if (q === 3 && a < TILE - 2) put(a + 1, yy, pal.dark);
  }
}
function farLayer(grid, now) {
  const { w: W, h: H, map } = grid, seed = map.seed ?? 0;
  if (!far || far.w !== W || far.h !== H || far.map !== map) {              // otro mundo: toda de una vez
    const c = far?.w === W && far.h === H ? far.c : Object.assign(document.createElement('canvas'), { width: W * TILE, height: H * TILE });
    const x = c.getContext('2d'), img = x.createImageData(W * TILE, H * TILE), seen = new Uint32Array(W * H);
    for (let ty = 0; ty < H; ty++) for (let tx = 0; tx < W; tx++) { const i = ty * W + tx, what = seen[i] = farSeen(grid, i, tx, ty, seed); if (what) farTile(img.data, W * TILE, tx * TILE, ty * TILE, tx, ty, what, seed); }
    x.putImageData(img, 0, 0);
    far = { c, x, w: W, h: H, map, v: map.version, seen, next: 0, due: 0, at: now };
    return c;
  }
  const bw = Math.ceil(W / BLOCK), all = bw * Math.ceil(H / BLOCK);
  far.due = far.v === map.version ? Math.min(all, far.due + all * Math.max(0, now - far.at) / ROUND) : all; far.v = map.version; far.at = now;   // cambió el terreno: se mira todo ya
  for (let done = 0; far.due >= 1 && done < MOST; far.due--) {
    const k = far.next; far.next = (k + 1) % all;
    const x0 = (k % bw) * BLOCK, y0 = Math.floor(k / bw) * BLOCK, x1 = Math.min(W, x0 + BLOCK), y1 = Math.min(H, y0 + BLOCK); let other = false;
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) { const i = ty * W + tx, what = farSeen(grid, i, tx, ty, seed); if (what !== far.seen[i]) { far.seen[i] = what; other = true; } }
    if (!other) continue;
    const wide = (x1 - x0) * TILE, img = far.x.createImageData(wide, (y1 - y0) * TILE);
    for (let ty = y0; ty < y1; ty++) for (let tx = x0; tx < x1; tx++) { const what = far.seen[ty * W + tx]; if (what) farTile(img.data, wide, (tx - x0) * TILE, (ty - y0) * TILE, tx, ty, what, seed); }
    far.x.putImageData(img, x0 * TILE, y0 * TILE); done++;
  }
  return far.c;
}

// Viento: ráfagas que cruzan el campo en diagonal (el cuadro de cada mata sale de ahí).
export const windAt = (tx, ty, t) => { const s = Math.sin(t * 1.4 - tx * 0.32 - ty * 0.18) + Math.sin(t * 0.53 + tx * 0.11) * 0.6; return s > 0.85 ? 2 : s < -0.9 ? 0 : 1; };

export function drawGrass(ctx, grid, cam, vw, vh, now) {
  if (!grid?.grass) return;
  const z = TILE * cam.z;
  if (cam.z < HD_Z * 0.8) {                                            // de lejos
    if (cam.z < 0.7) return;
    ctx.drawImage(farLayer(grid, now), cam.x, cam.y, grid.w * z, grid.h * z);
    return;
  }
  // De cerca, el pasto se arma por trozos de 16x16 casillas (a 16 píxeles por casilla) y se guardan: en cada cuadro solo se
  // pegan los trozos. Un trozo se rehace cuando el viento le mueve alguna mata (se mira unas veces por segundo) o cuando
  // cambia el pasto; cada uno a su turno, para que no caigan todos en el mismo cuadro.
  const span = z * CHUNK, S = z / 16, dp = ctx.getTransform().a || 1, snap = v => Math.round(v * dp) / dp;
  const x0 = Math.max(0, Math.floor((-cam.x - 4 * S) / span)), y0 = Math.max(0, Math.floor((-cam.y - 4 * S) / span));
  const x1 = Math.min(Math.ceil(grid.w / CHUNK) - 1, Math.floor((vw - cam.x + 4 * S) / span)), y1 = Math.min(Math.ceil(grid.h / CHUNK) - 1, Math.floor((vh - cam.y + UP * S) / span));
  const every = cam.z >= 5 ? 170 : 280;
  if (chunkGrid !== grid) { chunks.clear(); chunkGrid = grid; }
  for (let cy = y0; cy <= y1; cy++) for (let cx = x0; cx <= x1; cx++) {
    const k = cy * 1000 + cx;
    let c = chunks.get(k);
    if (!c) chunks.set(k, c = { c: null, items: null, sig: null, listAt: -1e9, windAt: -1e9, seen: 0, lag: hash(cx, cy, 71) });
    if (c.v !== grid.map.version || (now - c.listAt > 600 && (!late(6) || now - c.listAt > 1500))) { list(grid, c, cx, cy); c.listAt = now - (c.c ? 0 : c.lag * 500); }
    if (!c.c || (now - c.windAt > every && (!late(6) || now - c.windAt > every * 2.5))) { c.windAt = now - (c.c ? 0 : c.lag * every); paint(c, now / 1000); }
    c.seen = now;
    if (!c.items.length) continue;
    const X = snap(cam.x + cx * span - SIDE * S), Y = snap(cam.y + cy * span - UP * S);
    if (ctx.quads != null) c.c.gpuRaw = c.raw; else fill(c);
    ctx.drawImage(c.c, X, Y, snap(cam.x + (cx + 1) * span + SIDE * S) - X, snap(cam.y + (cy + 1) * span + DOWN * S) - Y);
  }
  if (now > sweepAt) { sweepAt = now + 2000; for (const [k, c] of chunks) if (now - c.seen > 6000) chunks.delete(k); }
}
const chunks = new Map();
let chunkGrid = null, sweepAt = 0;
// Lo que hay en un trozo: primero el suelo pelado, después las matas (de arriba hacia abajo). [dibujo o datos de la mata, x, y]
function list(grid, c, cx, cy) {
  const seed = grid.map.seed ?? 0, W = grid.w, out = [], tufts = [];
  c.v = grid.map.version;
  for (let ty = cy * CHUNK; ty < Math.min(grid.h, (cy + 1) * CHUNK); ty++) for (let tx = cx * CHUNK; tx < Math.min(W, (cx + 1) * CHUNK); tx++) {
    const i = ty * W + tx;
    if (!grassy(grid, i)) continue;
    const q = level(grid, i), b = grid.map.bio[i], crag = onCrag(grid.map, i), X = (tx - cx * CHUNK) * 16 + SIDE, Y = (ty - cy * CHUNK) * 16 + UP;
    if (q <= 1 && b !== B.frost && !crag && grid.grassMax(i) >= 0.2) out.push({ img: bare(b, q < 0 ? 3 : q === 0 ? 2 : 1, Math.floor(hash(tx, ty, seed + 948) * 4)), x: X - M, y: Y - M });
    const flat = !crag && b !== B.desert && b !== B.beach && laidAt(grid, tx, ty); if (flat) { out.push({ img: laidTile(b, flat), x: X, y: Y }); if (laidLevel(flat.dx, flat.dy) && hash(tx, ty, seed + 974) >= flat.old / STAGES) continue; }
    if (q < 0 || onCliff(grid.map, i)) continue;
    if (crag && hash(tx, ty, seed + 949) > 0.2) continue;                               // roca de una cueva: solo en las grietas
    if ((b === B.beach || b === B.desert || (b === B.waste && (grid.map.radDays?.[i] ?? 0) < 6 + hash(ty, tx, seed + 946) * 16) || coast(grid, i)) && hash(tx, ty, seed + 945) > 0.3) continue;   // en la arena, pasto solo de a ratos
    const v = Math.floor(hash(tx, ty, seed + 944) * VARIANTS);
    const ox = Math.round((hash(tx, ty, seed + 946) - 0.5) * 6), oy = Math.round((hash(tx, ty, seed + 947) - 0.5) * 4);   // que no se note la grilla
    tufts.push({ img: null, b, q, v, tx, ty, x: X + ox, y: Y - PAD + oy });
  }
  c.items = out.concat(tufts);
}
function paint(c, t) {
  let sig = c.items.length;
  for (const o of c.items) {
    if (o.b !== undefined) o.img = tile(o.b, o.q, o.v, o.q >= 2 ? windAt(o.tx, o.ty, t) : 1);
    sig = (Math.imul(sig, 31) + o.img.n) | 0; sig = (Math.imul(sig, 31) + o.x * 512 + o.y) | 0;
  }
  if (c.c && c.sig === sig) return;
  c.sig = sig;
  if (!c.c) { c.c = Object.assign(document.createElement('canvas'), { width: CW, height: CH }); c.px = new Uint32Array(CW * CH); c.raw = new Uint8Array(c.px.buffer); }
  const px = c.px; px.fill(0);
  for (const { img: { at, col }, x, y } of c.items) for (let k = 0, o = y * CW + x; k < at.length; k++) px[o + at[k]] = col[k];
  c.c.gpuV = (c.c.gpuV | 0) + 1; c.c.gpuPx = c.c.gpuBits = null; c.filled = false;
}
// Sin placa, el trozo sí hace falta en su lienzo.
function fill(c) {
  if (c.filled) return;
  c.filled = true; c.c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(c.px.buffer), CW, CH), 0, 0);
}
