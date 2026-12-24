import { TICKS_PER_DAY } from '../core/time.js';
import { growMul } from './seasons.js';
import { B } from './biomes.js';
import { ashMul } from './volcano.js';
import { treeAt } from './trees.js';
import { canPlow } from './ground.js';

// Estados de una casilla de granja.
export const FARM = { NONE: 0, ZONED: 1, TILLED: 2, SOWN: 3, RIPE: 4 };
export const GROW_DAYS = 8;           // de semilla a cosecha
export const ROT_DAYS = 3;            // maduro sin cosechar, se pierde
const GROW_SPEED = { [B.meadow]: 1.15, [B.savanna]: 0.8, [B.beach]: 0.5, [B.hills]: 0.85, [B.forest]: 0.9 };

// Agrega a la cuadrícula los datos de cultivo.
export function initFarms(grid) {
  const n = grid.w * grid.h;
  grid.farm = new Uint8Array(n);          // estado
  grid.growth = new Float32Array(n);      // 0..1 mientras crece; tras madurar, cuenta días hasta pudrirse
  grid.farmList = [];                     // índices con zona de granja
  grid.farmReserved = new Map();          // casilla -> aldeano que está trabajando en ella
}

export function zoneFarm(grid, x, y) {
  if (!grid.passable(x, y)) return false;
  const i = y * grid.w + x;
  if (grid.farm[i] !== FARM.NONE || grid.blocked?.[i] || !canPlow(grid, x, y)) return false;   // si hay árboles o arbustos, los aldeanos despejan antes de arar
  grid.farm[i] = FARM.ZONED; grid.farmList.push(i);
  return true;
}

// El trabajo que pide una casilla, o null.
export function farmWork(grid, i) {
  switch (grid.farm[i]) {
    case FARM.ZONED: return grid.tree?.[i] || grid.bush?.[i] || (grid.treeCutUntil?.[i] && treeAt(grid, i)) ? null : 'till';   // primero despejar
    case FARM.TILLED: return 'sow';
    case FARM.RIPE: return 'harvest';
    default: return null;
  }
}

// Plagas: ratones, conejos, gallinas sueltas, saltamontes y orugas comen del campo. El daño se acumula por casilla;
// cuando llega a 1, esa casilla se perdió (queda arada, hay que volver a sembrar). Devuelve true si se perdió.
export function nibbleCrop(grid, i, amt) {
  const f = grid.farm[i];
  if (f !== FARM.SOWN && f !== FARM.RIPE) return false;
  const m = grid.cropHurt ??= new Map(), v = (m.get(i) ?? 0) + amt;
  if (f === FARM.SOWN) grid.growth[i] = Math.max(0, grid.growth[i] - amt * 0.3);   // los brotes mordidos se atrasan
  if (v >= 1) { m.delete(i); grid.farm[i] = FARM.TILLED; grid.growth[i] = 0; grid.cropLost = (grid.cropLost ?? 0) + 1; return true; }
  m.set(i, v);
  return false;
}
export const cropHurt = (grid, i) => grid.cropHurt?.get(i) ?? 0;
// Crecimiento diario de los cultivos y pérdida de los que nadie cosecha.
export function farmSystem(grid, tick) {
  if (tick % 20) return;
  const step = 20 / (GROW_DAYS * TICKS_PER_DAY) * growMul(grid);   // estación y lluvia
  for (let k = grid.farmList.length - 1; k >= 0; k--) {
    const i = grid.farmList[k];
    if (!grid.passable(i % grid.w, (i / grid.w) | 0)) {             // quedó bajo el agua al pintar
      grid.farm[i] = FARM.NONE; grid.farmList.splice(k, 1); continue;
    }
    if (grid.cropHurt?.has(i) && grid.farm[i] !== FARM.SOWN && grid.farm[i] !== FARM.RIPE) grid.cropHurt.delete(i);   // cosechado o perdido: arranca de cero
    if (grid.farm[i] === FARM.SOWN) {
      grid.growth[i] += step * (GROW_SPEED[grid.map.bio[i]] ?? 1) * ashMul(grid, i);   // ceniza: casi no crece; después, tierra fértil
      if (grid.growth[i] >= 1) { grid.farm[i] = FARM.RIPE; grid.growth[i] = 0; }
    } else if (grid.farm[i] === FARM.RIPE) {
      grid.growth[i] += 20 / TICKS_PER_DAY;
      if (grid.growth[i] >= ROT_DAYS) { grid.farm[i] = FARM.TILLED; grid.growth[i] = 0; }
    }
  }
}

// Granja inicial: un rectángulo cerca de la aldea, sin pisar chozas ni almacén.
export function planStartingFarm(grid, center, taken) {
  const [cx, cy] = center;
  for (const [ox, oy] of [[5, 2], [-9, 2], [-2, 6], [-2, -8], [5, -6]]) {
    const cells = [];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) {
      const tx = cx + ox + x, ty = cy + oy + y;
      if (grid.passable(tx, ty) && !taken.has(ty * grid.w + tx) && canPlow(grid, tx, ty)) cells.push([tx, ty]);
    }
    if (cells.length >= 16) { for (const [x, y] of cells) zoneFarm(grid, x, y); return true; }
  }
  return false;
}

// Los pueblos que crecen solos siembran campos alrededor, por fuera de las casas: un lote de 5x4 por día
// mientras haya menos de 2,5 casillas de campo por habitante.
export function expandFarms(grid, village, people, rng) {
  const [cx, cy] = village.center;
  let have = 0;
  for (const i of grid.farmList) if (Math.hypot(i % grid.w - cx, ((i / grid.w) | 0) - cy) < 30) have++;
  if (have >= Math.min(260, 12 + people * 4)) return false;           // campos de sobra para pasar el invierno
  const free = (x, y) => {
    if (!grid.passable(x, y) || !canPlow(grid, x, y) || grid.road?.[y * grid.w + x] > 1 || (grid.pen?.[y * grid.w + x] ?? -1) >= 0) return false;   // ni cuevas, ni rocas, ni caminos, ni el corral
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {   // una casilla de aire alrededor de casas y obras
      if (!grid.inside(x + dx, y + dy)) return false;
      const i = (y + dy) * grid.w + x + dx;
      if (grid.blocked[i] || grid.built[i] || grid.plan[i]) return false;
    }
    return true;
  };
  const base = 7 + Math.sqrt(village.huts.length) * 3.2;          // campos al lado de las casas, dentro de lo que se amuralla
  for (let k = 0; k < 40; k++) {
    const a = rng() * Math.PI * 2, r = base + rng() * 6 + k * 0.25, ox = Math.round(cx + Math.cos(a) * r) - 2, oy = Math.round(cy + Math.sin(a) * r) - 2;
    const cells = [];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) if (free(ox + x, oy + y) && grid.farm[(oy + y) * grid.w + ox + x] === FARM.NONE) cells.push([ox + x, oy + y]);
    if (cells.length >= 18) { for (const [x, y] of cells) zoneFarm(grid, x, y); return true; }
  }
  return false;
}
