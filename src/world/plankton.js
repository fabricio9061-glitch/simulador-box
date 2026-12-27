// Plancton: las algas microscópicas que flotan en el mar abierto. No es un bicho ni un número inventado: es un recurso del
// mundo, como el pasto o las algas de la orilla. El mar está partido en celdas de 4x4 casillas y cada una tiene su
// plancton (0 = agua clara, 1 = el agua verde de tanto plancton). Crece con la luz y los nutrientes. Va por tandas que se
// repiten cada año: en una hay muchísimo (se ve el mar teñido de verde) y en otra casi nada. No crece parejo: hay manchas más ricas que el viento y las corrientes van corriendo de a poco. Lo comen el krill y las
// sardinas, y lo que comen se gasta de verdad (si un enjambre de krill se queda mucho en un lugar, lo deja limpio y tiene
// que irse). Nunca se termina del todo: las corrientes traen siempre algo de afuera.
import { PHASE_DAYS } from '../core/calendar.js?v=459';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { windAt } from './scent.js';
import { icyTile } from './ice-sea.js';

export const CELL = 4;
const STEP = 120;                                                        // cada cuánto crece y se corre (ticks)
const GROW = 0.47;                                                       // por día
const SEED = 0.03;                                                       // lo que traen las corrientes (nunca queda en cero)
const cache = new WeakMap();

// La sopa del mar: el lago-mar, sus celdas y cuán lejos de la costa queda cada casilla (hasta 40).
let lastGrid = null, lastLakes = null, lastW = 0, lastSea = null;          // (lo piden miles de veces por tick: se recuerda el último)
export function seaOf(grid) {
  if (grid === lastGrid && grid.lakes === lastLakes && grid.w === lastW) return lastSea;
  lastGrid = grid; lastLakes = grid.lakes; lastW = grid.w; lastSea = findSea(grid);
  return lastSea;
}
function findSea(grid) {
  const L = grid.lakes?.find(l => l.sea);
  if (!L) return null;
  let s = cache.get(L);
  if (s && s.w === grid.w) return s;
  const W = grid.w, H = grid.h, far = new Uint8Array(W * H);
  const isSea = i => grid.lakeId[i] === L.id;
  let q = [];
  for (const i of L.tiles) {
    const x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && ny >= 0 && nx < W && ny < H && !isSea(ny * W + nx)) { far[i] = 1; q.push(i); break; }
    }
  }
  for (let r = 2; r <= 40 && q.length; r++) {
    const nq = [];
    for (const i of q) {
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy, j = ny * W + nx;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && isSea(j) && !far[j]) { far[j] = r; nq.push(j); }
      }
    }
    q = nq;
  }
  for (const i of L.tiles) if (!far[i]) far[i] = 41;                     // (mar sin costa cerca)
  const cw = Math.ceil(W / CELL), ch = Math.ceil(H / CELL), cells = new Uint16Array(cw * ch);
  for (const i of L.tiles) cells[((((i / W) | 0) / CELL) | 0) * cw + (((i % W) / CELL) | 0)]++;
  s = { L, w: W, far, cw, ch, cells };
  cache.set(L, s);
  return s;
}
// Qué tan lejos de la costa (casillas de agua hasta la tierra; 41 = muy lejos).
export const farAt = (grid, x, y) => { const s = seaOf(grid); if (!s) return 0; const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? s.far[ty * grid.w + tx] : 0; };
// ¿Es mar abierto? (lejos de la costa)
export const openSea = (grid, x, y, d = 6) => farAt(grid, x, y) >= d;

function field(grid) {
  const s = seaOf(grid), cs = grid.critterState;
  if (!s || !cs) return null;
  if (!Array.isArray(cs.plank) || cs.plank.length !== s.cw * s.ch) {   // mundo nuevo (o partida vieja): empieza con lo que da su lugar
    cs.plank = new Array(s.cw * s.ch).fill(0);
    for (let k = 0; k < cs.plank.length; k++) if (s.cells[k]) cs.plank[k] = Math.round((0.15 + 0.5 * fert(grid, s, k, 0)) * 100) / 100;
  }
  return s;
}
// Lo rico que es cada celda en nutrientes (manchas que cambian de año en año y se corren despacio).
function fert(grid, s, k, tick) {
  const cx = k % s.cw, cy = (k / s.cw) | 0, seed = (grid.map?.seed ?? 0) | 0, u = tick / (PHASE_DAYS * TICKS_PER_DAY * 2);
  const n = smooth(cx / 4 + u * 0.6, cy / 4 - u * 0.3, seed + 5) * 0.65 + smooth(cx / 1.6, cy / 1.6 + u, seed + 9) * 0.35;
  const i = Math.min(grid.w * grid.h - 1, (cy * CELL + 2) * grid.w + cx * CELL + 2), far = s.far[i] || 20;
  const ice = iceShare(grid, s)[k];                                      // abajo del hielo crecen algas pegadas a él: es el mar más rico, y ahí se junta el krill
  const edge = far <= 2 ? 0.5 : far <= 5 ? 0.85 : 1;                    // pegado a la costa la ola lo revuelve: menos
  return Math.max(Math.max(0, Math.min(1, (n - 0.25) * 1.6)) * edge, 0.95 * ice);
}
// Cuánto de cada celda es mar helado (0..1). Se vuelve a contar cuando cambia el mapa.
function iceShare(grid, s) {
  const v = grid.map?.version ?? 0; if (s.ice && s.iceV === v) return s.ice;
  s.iceV = v; s.ice = new Float32Array(s.cells.length);
  for (const i of s.L.tiles) if (icyTile(grid.map, i)) { const k = (((i / s.w) | 0) / CELL | 0) * s.cw + ((i % s.w) / CELL | 0); s.ice[k] += 1 / s.cells[k]; }
  return s.ice;
}
function smooth(x, y, s) {
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(x0, y0, s), b = hash(x0 + 1, y0, s), c = hash(x0, y0 + 1, s), d = hash(x0 + 1, y0 + 1, s);
  return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
}

// Cuánto plancton hay en (x, y) (0..1).
export function planktonAt(grid, x, y) {
  const s = field(grid); if (!s) return 0;
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  if (cx < 0 || cy < 0 || cx >= s.cw || cy >= s.ch) return 0;
  return grid.critterState.plank[cy * s.cw + cx] ?? 0;
}
// Se come un bocado del plancton de ese lugar. Devuelve si había.
export function eatPlankton(grid, x, y, amt) {
  const s = field(grid); if (!s) return false;
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL);
  if (cx < 0 || cy < 0 || cx >= s.cw || cy >= s.ch) return false;
  const p = grid.critterState.plank, k = cy * s.cw + cx;
  if ((p[k] ?? 0) < amt + 0.02) return false;
  p[k] -= amt;
  return true;
}
// La celda vecina con más plancton (para que el enjambre se corra hacia la comida). r en celdas.
export function richerNear(grid, x, y, r = 2) {
  const s = field(grid); if (!s) return null;
  const cx = Math.floor(x / CELL), cy = Math.floor(y / CELL), p = grid.critterState.plank;
  let best = null, bv = -1;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const nx = cx + dx, ny = cy + dy;
    if (nx < 0 || ny < 0 || nx >= s.cw || ny >= s.ch || s.cells[ny * s.cw + nx] < 6) continue;
    const v = p[ny * s.cw + nx] - Math.hypot(dx, dy) * 0.03;
    if (v > bv) { bv = v; best = [(nx + 0.5) * CELL, (ny + 0.5) * CELL, p[ny * s.cw + nx]]; }
  }
  return best;
}
// Cuánto plancton tiene el mar en total (0..1), para la ficha y el resumen.
export function planktonMean(grid) {
  const s = field(grid); if (!s) return 0;
  let t = 0, n = 0;
  for (let k = 0; k < s.cells.length; k++) if (s.cells[k]) { t += grid.critterState.plank[k] * s.cells[k]; n += s.cells[k]; }
  return n ? t / n : 0;
}

// Cada tanto: crece (más donde hay nutrientes), y el viento corre las manchas un poquito.
export function planktonTick(grid, tick) {
  if (tick % STEP) return;
  const s = field(grid); if (!s) return;
  const p = grid.critterState.plank, g = GROW * STEP / TICKS_PER_DAY;
  for (let k = 0; k < p.length; k++) {
    if (!s.cells[k]) continue;
    const f = fert(grid, s, k, tick), v = p[k], cap = 0.25 + 0.75 * f;
    p[k] = Math.max(SEED * (0.5 + f), Math.min(1, v + g * (0.15 + v) * (1 - v / cap) * (0.4 + f)));
  }
  if (tick % (STEP * 5) === 0) {                                         // la corriente (con el viento) lleva un poco a la celda de al lado
    const wd = grid.wind ?? windAt(grid, tick), dx = Math.abs(wd.x) > Math.abs(wd.y) ? Math.sign(wd.x) : 0, dy = dx ? 0 : Math.sign(wd.y);
    if (dx || dy) {
      const k0 = 0.06 * Math.min(1, wd.s * 1.5), out = p.slice();
      for (let k = 0; k < p.length; k++) {
        if (!s.cells[k]) continue;
        const cx = k % s.cw + dx, cy = ((k / s.cw) | 0) + dy;
        if (cx < 0 || cy < 0 || cx >= s.cw || cy >= s.ch) continue;
        const j = cy * s.cw + cx; if (!s.cells[j]) continue;
        const m = p[k] * k0; out[k] -= m; out[j] += m;
      }
      for (let k = 0; k < p.length; k++) p[k] = Math.round(Math.max(0, Math.min(1, out[k])) * 1000) / 1000;
    }
  }
}
