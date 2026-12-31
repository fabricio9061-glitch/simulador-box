// El fondo bajito del mar, pegado a la costa: dónde hay pradera de algas, dónde hay arena y por dónde se va nadando de un
// lugar a otro. Lo usan los que viven ahí: almejas y erizos (shellfish.js) y las nutrias marinas (sea-otters.js).
// Las algas salen de la misma cuenta que las dibuja (render/algae.js): el que duerme entre las algas, duerme donde se las ve.
import { B } from './biomes.js';
import { icyTile } from './ice-sea.js';
import { seaOf } from './plankton.js';
import { algaeOf } from './algae.js';
import { weedMark } from './weeds.js';
import { vnoise } from '../render/noise.js';

export const DEPTH = 5;                                                   // hasta cuántas casillas de la costa llega
const cache = new WeakMap();
// { sea, far, tiles (todo el fondo bajito), open (donde un cuerpo flota sin tocar tierra), pool (a qué agua comunicada pertenece), sand (Set), weed (Float32Array: qué tan buena es para las algas) }
export function seaBed(grid) {
  const s = seaOf(grid); if (!s) return null;
  const v = `${grid.map.version ?? 0}:${grid.lakesFor ?? 0}:${grid.w}`, had = cache.get(s);
  if (had?.v === v) return had;
  const W = grid.w, H = grid.h, { far, L } = s, bio = grid.map.bio, seed = (grid.map.seed ?? 1) + 611, tiles = [], open = [], sand = new Set(), weed = new Float32Array(W * H);
  for (const i of L.tiles) {
    if (far[i] > DEPTH || icyTile(grid.map, i)) continue;                // bajo el hielo, no
    const x = i % W, y = (i / W) | 0; tiles.push(i);
    if (far[i] >= 2 && far[i] <= 4) open.push(i);
    if (far[i] <= 2) {
      const near = far[i] === 1 ? 1 : 0.8; weed[i] = vnoise(x / 2.7, y / 2.7, seed) - 1 + 0.45 + 0.35 * near;
      let beach = false;
      for (let dy = -2; dy <= 2 && !beach; dy++) for (let dx = -2; dx <= 2; dx++) { const X = x + dx, Y = y + dy; if (X >= 0 && Y >= 0 && X < W && Y < H && bio[Y * W + X] === B.beach) { beach = true; break; } }
      if (beach) sand.add(i);
    }
  }
  const pool = new Int16Array(W * H); let np = 0;                         // qué agua se comunica con cuál: una bahía que quedó cerrada es otra
  for (const s0 of L.tiles) {
    if (pool[s0] || !far[s0]) continue;
    const q = [s0]; pool[s0] = ++np;
    while (q.length) { const i = q.pop(); for (const j of [i - 1, i + 1, i - W, i + W]) if (j >= 0 && !pool[j] && far[j] && grid.lakeWet[j] && Math.abs(j % W - i % W) <= 1) { pool[j] = np; q.push(j); } }
  }
  const bed = { v, pool, sea: L, far, tiles, open, sand, sandy: [...sand], weed };
  cache.set(s, bed); return bed;
}
const at = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
// ¿Hay algas en ese lugar? (cuantas menos quedan en el mar, más chicas las praderas)
export function weedAt(grid, x, y) {
  const b = seaBed(grid), i = at(grid, x, y); if (!b || i < 0) return false;
  const hand = weedMark(grid, i); if (hand) return hand > 0 && b.far[i] >= 1 && algaeOf(grid, b.sea) > 0.05;   // las que puso o sacó quien juega (weeds.js)
  if (!(b.far[i] >= 1 && b.far[i] <= 2)) return false;
  return b.weed[i] - (1 - algaeOf(grid, b.sea)) * 0.8 > 0;
}
export const bedAt = (grid, x, y) => { const b = seaBed(grid), i = at(grid, x, y); return b && i >= 0 ? b.far[i] : 0; };
// El camino más corto por el agua entre dos puntos, rodeando la tierra: lista de [x, y], o null si no hay (o queda lejísimos).
// (Busca primero hacia donde va: dar una casilla para ese lado no alarga el camino, y para el otro lo alarga dos. Por eso alcanza con dos pilas.)
export function seaPath(grid, x0, y0, x1, y1, max = 9000) {
  const b = seaBed(grid), a = at(grid, x0, y0), z = at(grid, x1, y1), W = grid.w; if (!b || a < 0 || z < 0 || !b.pool[a] || b.pool[a] !== b.pool[z]) return null;
  const zx = z % W, zy = (z / W) | 0, left = i => Math.abs(i % W - zx) + Math.abs(((i / W) | 0) - zy), prev = new Map(), open = [[[a, -1]]], done = f => open[f]?.length;
  for (let f = 0; f < open.length && prev.size < max && !prev.has(z); f++) while (done(f) && !prev.has(z)) {
    const [i, from] = open[f].pop(); if (prev.has(i)) continue;
    prev.set(i, from); const h = left(i);
    for (const j of [i - 1, i + 1, i - W, i + W]) if (b.pool[j] === b.pool[a] && Math.abs(j % W - i % W) <= 1 && grid.lakeWet[j] && !prev.has(j)) (open[f + (left(j) < h ? 0 : 2)] ??= []).push([j, i]);
  }
  if (!prev.has(z)) return null;
  const out = []; for (let i = z; i !== a; i = prev.get(i)) out.push([i % W + 0.5, ((i / W) | 0) + 0.5]);
  return out.reverse();
}
export const poolAt = (grid, x, y) => { const b = seaBed(grid), i = at(grid, x, y); return b && i >= 0 ? b.pool[i] : 0; };
