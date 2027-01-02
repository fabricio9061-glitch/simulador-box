// Fronteras: una franja translúcida del color del reino con el borde marcado, y entre dos pueblos del mismo reino, una línea fina y suave; curva como la dibujaría un mapa. Donde el límite es
// un río, el mar o la sierra no hay línea: el propio terreno lo marca (world/townplan.js decide hasta dónde llega cada pueblo).
// Salvo en una isla que es casi toda del mismo reino: ahí la línea sigue la costa. Si no, un pueblo solo en una isla chica no tenía borde por ningún lado.
// De cerca se pinta por trozos a 16 píxeles por casilla, con el mismo píxel que el terreno; de lejos, un solo lienzo de todo el
// mapa que además tiñe el territorio. Los dos se rehacen solo cuando la frontera cambia.
import { TILE } from './terrain-render.js?v=918';
import { HD_Z } from './hd.js';
import { onRock } from '../world/ground.js';
import { late } from '../core/budget.js?v=918';
import { settings } from '../core/settings.js?v=918';

const CH = 12, T = 16, FT = 8, MAX = 60;
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
const cache = new Map();
let of = null, version = -1, look = '', F = null, far = null;

// De qué isla es cada casilla de tierra (con sus lagos, ríos y sierras), y de qué reino es la isla: el que tiene más de la mitad, o -1.
function isles(grid, realm) {
  const W = grid.w, n = W * grid.h, sea = new Uint8Array(n), isle = new Int32Array(n).fill(-1), lord = [];
  for (let i = 0; i < n; i++) sea[i] = grid.lakes?.[grid.lakeId?.[i]]?.sea ? 1 : 0;
  for (let s = 0; s < n; s++) {
    if (sea[s] || isle[s] >= 0) continue;
    const k = lord.length, part = [s], count = new Map(); let all = 0; isle[s] = k;
    for (let q = 0; q < part.length; q++) {
      const i = part[q], x = i % W;
      if (grid.terrainPassable(x, (i / W) | 0)) { const r = realm(grid.terr[i]); all++; count.set(r, (count.get(r) ?? 0) + 1); }
      for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !sea[j] && isle[j] < 0) { isle[j] = k; part.push(j); }
    }
    lord.push([...count].find(([r, c]) => r >= 0 && c > all / 2)?.[0] ?? -1);
  }
  return { sea, isle, lord };
}

// Para cada reino (y cada pueblo de un reino con varios), un campo suave que vale 1 adentro y 0 afuera, por el centro de las casillas. El agua y la roca toman el dueño
// de la tierra más cercana, así ahí nunca aparece un borde.
function prepare(grid) {
  const W = grid.w, H = grid.h, n = W * H, own = Int8Array.from(grid.terr), R = grid.terrRealm ?? [], land = new Uint8Array(n), realm = id => (id < 0 ? -1 : R[id] ?? id), { sea, isle, lord } = isles(grid, realm), known = new Uint8Array(n), q = [];
  for (let i = 0; i < n; i++) if (grid.terrainPassable(i % W, (i / W) | 0) && !onRock(grid, i % W, (i / W) | 0)) { land[i] = 1; known[i] = 1; q.push(i); }
  const dist = new Uint8Array(n);
  for (let k = 0; k < q.length; k++) {
    const i = q[k], x = i % W; if (dist[i] >= 5) continue;
    for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < n && !known[j]) { known[j] = 1; own[j] = own[i]; if (sea[j]) isle[j] = isle[i]; dist[j] = dist[i] + 1; q.push(j); }
  }
  const G = [1, 4, 6, 4, 1], towns = [];
  const ids = [...new Set(grid.terr)].filter(id => id >= 0), sets = [];
  for (const r of new Set(ids.map(realm))) {
    const mine = ids.filter(id => realm(id) === r);
    sets.push([mine[0], new Set(mine), false]);
    if (mine.length > 1) for (const id of mine) sets.push([id, new Set([id]), true, r]);
  }
  for (const [id, set, inner, r] of sets) {
    const tmp = new Float32Array(n), f = new Float32Array(n);
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < n; i++) if (set.has(grid.terr[i])) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const at = (x, y) => Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x)), me = realm(id);
    const shore = !inner && lord.includes(me) ? new Uint8Array(n) : null;     // el mar que rodea sus islas: ahí termina el reino
    if (shore) for (let i = 0; i < n; i++) if (sea[i] && isle[i] >= 0 && lord[isle[i]] === me) shore[i] = 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -2; k <= 2; k++) { const i = at(x + k, y); if (set.has(own[i]) && !shore?.[i]) s += G[k + 2]; } tmp[y * W + x] = s / 16; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { let s = 0; for (let k = -2; k <= 2; k++) s += tmp[at(x, y + k)] * G[k + 2]; f[y * W + x] = s / 16; }
    towns.push({ id, f, inner, shore, all: inner ? towns.find(t => !t.inner && realm(t.id) === r).f : null, box: [x0 - 1, y0 - 1, x1 + 1, y1 + 1], col: hex(grid.terrColors?.[id] ?? '#ffffff') });
  }
  return { towns, land, W, H };
}

// Pinta el rectángulo de casillas [cx, cy, cw, ch] a `res` píxeles por casilla. Devuelve null si no pasa ninguna frontera.
function paint(cx, cy, cw, ch, res, tint) {
  const { towns, land, W, H } = F, w = cw * res, h = ch * res, img = new ImageData(w, h), d = img.data, k = res / T;
  let any = false;
  for (const t of towns) {
    if (t.box[2] < cx || t.box[0] > cx + cw || t.box[3] < cy || t.box[1] > cy + ch) continue;
    const V = new Float32Array((w + 2) * (h + 2)), at = (x, y) => t.f[Math.max(0, Math.min(H - 1, y)) * W + Math.max(0, Math.min(W - 1, x))];
    for (let py = 0; py < h + 2; py++) for (let px = 0; px < w + 2; px++) {   // entre casilla y casilla, parejo
      const u = cx + (px - 0.5) / res - 0.5, v = cy + (py - 0.5) / res - 0.5, x = Math.floor(u), y = Math.floor(v), a = u - x, b = v - y;
      V[py * (w + 2) + px] = (at(x, y) * (1 - a) + at(x + 1, y) * a) * (1 - b) + (at(x, y + 1) * (1 - a) + at(x + 1, y + 1) * a) * b;
    }
    if (t.inner) {                                                          // entre pueblos hermanos: rayitas, solo donde los dos lados son del reino
      const [r, g, b] = t.col;
      for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
        const o = (py + 1) * (w + 2) + px + 1, f = V[o], u = cx + ((px / res) | 0), v = cy + ((py / res) | 0);
        if (f < 0.5 || f > 0.75 || !land[v * W + u] || t.all[v * W + u] < 0.9 || ((((cx * res + px + cy * res + py) / (4 * k)) | 0) % 3 === 0)) continue;
        const s = Math.hypot(V[o + 1] - V[o - 1], V[o + w + 2] - V[o - w - 2]) / 2, q = (py * w + px) * 4;
        if (s < 1e-4 || (f - 0.5) / s > (tint ? 1.8 : 1.5)) continue;
        d[q] = r * 0.6 + 100; d[q + 1] = g * 0.6 + 100; d[q + 2] = b * 0.6 + 100; d[q + 3] = tint ? 255 : 215; any = true;
      }
      continue;
    }
    const [r, g, bl] = t.col, line = tint ? 2.4 : 2, band = 10 * k, soft = 22 * k;
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const o = (py + 1) * (w + 2) + px + 1, f = V[o];
      const tile = (cy + ((py / res) | 0)) * W + cx + ((px / res) | 0);
      if (f < 0.3 || (!land[tile] && !t.shore?.[tile])) continue;
      const s = Math.hypot(V[o + 1] - V[o - 1], V[o + w + 2] - V[o - w - 2]) / 2, dist = s > 1e-4 ? (f - 0.5) / s : f > 0.5 ? 99 : -99;   // píxeles hasta el límite
      let a = 0, dark = 1;
      if (dist < 0) { if (dist > -line * 0.6 && !tint) { a = 0.4; dark = 0.35; } }
      else if (dist < line) { a = tint ? 1 : 0.85; dark = tint ? 1 : 0.8; }
      else if (dist < band) a = tint ? 0.5 : 0.36; else if (dist < soft) a = tint ? 0.26 : 0.16; else a = tint;
      if (!a) continue;
      const q = (py * w + px) * 4; if (d[q + 3] > a * 255) continue;
      d[q] = r * dark; d[q + 1] = g * dark; d[q + 2] = bl * dark; d[q + 3] = a * 255; any = true;
    }
  }
  if (!any) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').putImageData(img, 0, 0);
  return c;
}

export function drawBorders(ctx, grid, cam, vw, vh, budget = 4) {
  if (!settings.borders) return;                                            // escondidas con el botón «Fronteras» (Civilizaciones)
  const cols = (grid.terrColors ?? []).join() + '|' + (grid.terrRealm ?? []).join();
  if (of !== grid || version !== grid.terrVersion || look !== cols) { of = grid; version = grid.terrVersion; look = cols; F = prepare(grid); far = null; for (const e of cache.values()) e.old = true; }
  if (!F.towns.length) return;
  const t = TILE * cam.z;
  if (t < TILE * HD_Z) {                                                    // de lejos va encima de los árboles: el bosque no la tapa
    far ??= paint(0, 0, grid.w, grid.h, FT, 0.14) ?? document.createElement('canvas');
    if (far.width > 1) ctx.drawImage(far, cam.x, cam.y, grid.w * t, grid.h * t);
    return;
  }
  const span = CH * t, x0 = Math.max(0, Math.floor(-cam.x / span)), y0 = Math.max(0, Math.floor(-cam.y / span));
  const x1 = Math.min(Math.ceil(grid.w / CH) - 1, Math.floor((vw - cam.x) / span)), y1 = Math.min(Math.ceil(grid.h / CH) - 1, Math.floor((vh - cam.y) / span));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const k = y * 1000 + x;
    let e = cache.get(k);
    if ((!e || (e.old && !late(7))) && budget > 0) { budget = late(7) ? 0 : budget - 1; e = { c: paint(x * CH, y * CH, Math.min(CH, grid.w - x * CH), Math.min(CH, grid.h - y * CH), T, 0), old: false }; }
    if (!e) continue;
    cache.delete(k); cache.set(k, e);
    if (cache.size > MAX) cache.delete(cache.keys().next().value);
    if (e.c) ctx.drawImage(e.c, cam.x + x * span, cam.y + y * span, e.c.width / T * t, e.c.height / T * t);
  }
}
