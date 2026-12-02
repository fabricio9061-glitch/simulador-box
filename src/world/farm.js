import { TICKS_PER_DAY } from '../core/time.js';
import { growMul } from './seasons.js';
import { B } from './biomes.js';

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
  if (grid.farm[i] !== FARM.NONE || grid.blocked?.[i]) return false;
  grid.farm[i] = FARM.ZONED; grid.farmList.push(i);
  return true;
}

// El trabajo que pide una casilla, o null.
export function farmWork(grid, i) {
  switch (grid.farm[i]) {
    case FARM.ZONED: return 'till';
    case FARM.TILLED: return 'sow';
    case FARM.RIPE: return 'harvest';
    default: return null;
  }
}

// Crecimiento diario de los cultivos y pérdida de los que nadie cosecha.
export function farmSystem(grid, tick) {
  if (tick % 20) return;
  const step = 20 / (GROW_DAYS * TICKS_PER_DAY) * growMul(grid);   // estación y lluvia
  for (let k = grid.farmList.length - 1; k >= 0; k--) {
    const i = grid.farmList[k];
    if (!grid.passable(i % grid.w, (i / grid.w) | 0)) {             // quedó bajo el agua al pintar
      grid.farm[i] = FARM.NONE; grid.farmList.splice(k, 1); continue;
    }
    if (grid.farm[i] === FARM.SOWN) {
      grid.growth[i] += step * (GROW_SPEED[grid.map.bio[i]] ?? 1);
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
      if (grid.passable(tx, ty) && !taken.has(ty * grid.w + tx)) cells.push([tx, ty]);
    }
    if (cells.length >= 16) { for (const [x, y] of cells) zoneFarm(grid, x, y); return true; }
  }
  return false;
}
