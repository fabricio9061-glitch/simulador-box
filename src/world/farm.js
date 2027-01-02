import { finishSteps } from '../core/slices.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { growMul } from './climate.js';
import { B } from './biomes.js';
import { ashMul } from './volcano.js';
import { treeAt } from './trees.js';
import { canPlow, byStone } from './ground.js';
import { growField } from './townplan.js';
import { covered } from './drawn-room.js';
import { CROPS } from '../data/harvest.js';

// Estados de una casilla de granja.
export const FARM = { NONE: 0, ZONED: 1, TILLED: 2, SOWN: 3, RIPE: 4 };
const HEAL = 0.12;                                                       // cuánto rebrota por día una casilla mordida que todavía crece
export const GROW_DAYS = 8;           // de semilla a cosecha
export const daysOf = crop => CROPS[crop]?.days ?? GROW_DAYS;      // las verduras tardan menos que el trigo
// ¿Está en flor? El trigo lo poliniza el viento y de la zanahoria y el repollo se come la planta antes de que florezca: ahí las abejas no cuentan.
export const inBloom = (grid, i) => { const b = grid.farm[i] === FARM.SOWN && CROPS[grid.crop[i]]?.bloom; return !!b && grid.growth[i] >= b[0] && grid.growth[i] <= b[1]; };
export const VISITS = 2;                                                // con dos visitas la casilla quedó bien polinizada
// Lo que da una casilla madura: lo suyo, y lo de más si la polinizaron.
export function yieldOf(grid, i) { const c = CROPS[grid.crop[i]], out = { ...c.out }; if (c.bees) out[Object.keys(out)[0]] += Math.round(c.bees * Math.min(1, (grid.pollen?.[i] ?? 0) / VISITS)); return out; }
export const ROT_DAYS = 3;            // maduro sin cosechar, se pierde
const GROW_SPEED = { [B.meadow]: 1.15, [B.savanna]: 0.8, [B.beach]: 0.5, [B.hills]: 0.85, [B.forest]: 0.9, [B.cherry]: 1, [B.jungle]: 0.6 };

// Agrega a la cuadrícula los datos de cultivo.
export function initFarms(grid) {
  const n = grid.w * grid.h;
  grid.farm = new Uint8Array(n);          // estado
  grid.growth = new Float32Array(n);      // 0..1 mientras crece; tras madurar, cuenta días hasta pudrirse
  grid.crop = new Uint8Array(n);          // qué se sembró: su número en CROPS (data/harvest.js); 0, trigo
  grid.pollen = new Uint8Array(n);        // visitas de abejas y mariposas mientras estuvo en flor (inBloom)
  grid.farmList = [];                     // índices con zona de granja
  grid.maker = new Uint8Array(n);         // qué pueblo hizo lo que hay en la casilla (campo, cerca, muro, camino): su número más uno; 0, no se sabe
  grid.farmReserved = new Map();          // casilla -> aldeano que está trabajando en ella
}

// De qué pueblo es una casilla de campo: del que la hizo, aunque el suelo sea de otro.
export const fieldOwner = (grid, i) => (grid.maker?.[i] ? grid.maker[i] - 1 : Math.max(0, grid.terr?.[i] ?? 0));

export function zoneFarm(grid, x, y, id = null) {
  if (!grid.passable(x, y)) return false;
  const i = y * grid.w + x;
  if (grid.farm[i] !== FARM.NONE || grid.blocked?.[i] || covered(grid, i) || !canPlow(grid, x, y)) return false;   // si hay árboles o arbustos, los aldeanos despejan antes de arar
  grid.farm[i] = FARM.ZONED; grid.farmList.push(i); grid.maker[i] = id == null ? 0 : id + 1;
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

// Cuánto arranca de una casilla en cada bocado, según el tamaño de cada uno. Un ratón de verdad come de 3 a 5 gramos por día, y hasta dos saltamontes por
// metro no le hacen daño a un trigal: uno solo atrasa la casilla; la pierden varios juntos. Las proporciones son ésas, los números los elegimos nosotros.
const BITE = { mouse: 0.0005, chicken: 0.001, rabbit: 0.0015, hopper: 0.0008, caterpillar: 0.0007 };
export const cropBite = id => BITE[id] ?? 0.003;                        // los grandes (jabalí, cerdo), lo de siempre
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
// Dos campos de pueblos distintos no se tocan: la hilera pegada a la del otro vuelve a ser pasto y queda un campo de cada lado.
// Lo sembrado se cosecha primero, y los pedacitos que quedan sueltos se dejan también. Un campo sin dueño anotado (partidas
// viejas, o marcado por quien juega) es del pueblo que tiene ese suelo.
function partFields(grid) {
  const W = grid.w, F = grid.farm, idle = i => F[i] === FARM.ZONED || F[i] === FARM.TILLED, gone = new Set(), drop = i => { F[i] = FARM.NONE; grid.growth[i] = 0; gone.add(i); };
  for (const i of grid.farmList) if (!grid.maker[i] && grid.terr[i] >= 0) grid.maker[i] = grid.terr[i] + 1;
  const M = grid.maker, touches = i => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const j = i + dy * W + dx; if (M[j] && M[j] !== M[i] && (F[j] || gone.has(j))) return true; } return false; };
  for (const i of grid.farmList) if (idle(i) && M[i] && touches(i)) drop(i);
  if (!gone.size) return;
  const seen = new Set();
  for (const g of [...gone]) for (const d of [1, -1, W, -W]) {
    if (!F[g + d] || seen.has(g + d)) continue;
    const part = [g + d]; seen.add(g + d);
    for (let k = 0; k < part.length; k++) for (const e of [1, -1, W, -W]) { const j = part[k] + e; if (F[j] && !seen.has(j)) { seen.add(j); part.push(j); } }
    if (part.length < 8 && part.every(idle)) part.forEach(drop);
  }
  grid.farmList = grid.farmList.filter(i => !gone.has(i));
}
export const cropHurt = (grid, i) => grid.cropHurt?.get(i) ?? 0;
// Crecimiento diario de los cultivos y pérdida de los que nadie cosecha.
export function farmSystem(grid, tick) {
  if (tick % 20) return;
  if (grid.terr && tick % 200 === 0) partFields(grid);
  const step = 20 / (GROW_DAYS * TICKS_PER_DAY) * growMul(grid);   // estación y lluvia
  for (let k = grid.farmList.length - 1; k >= 0; k--) {
    const i = grid.farmList[k];
    if (!grid.passable(i % grid.w, (i / grid.w) | 0) || (grid.farm[i] <= FARM.TILLED && (covered(grid, i) || byStone(grid, i)))) {   // quedó bajo el agua al pintar, debajo de una casa o una tumba nuevas (lo sembrado se cosecha antes), o pegado a una piedra que lo tapa
      grid.farm[i] = FARM.NONE; grid.farmList.splice(k, 1); continue;
    }
    if (grid.cropHurt?.has(i) && grid.farm[i] !== FARM.SOWN && grid.farm[i] !== FARM.RIPE) grid.cropHurt.delete(i);   // cosechado o perdido: arranca de cero
    if (grid.farm[i] === FARM.SOWN) {
      const bit = grid.cropHurt?.get(i); if (bit > 0) { const v = bit - HEAL * 20 / TICKS_PER_DAY; if (v > 0) grid.cropHurt.set(i, v); else grid.cropHurt.delete(i); }   // el brote mordido rebrota
      grid.growth[i] += step * (GROW_DAYS / daysOf(grid.crop[i])) * (GROW_SPEED[grid.map.bio[i]] ?? 1) * ashMul(grid, i);   // ceniza: casi no crece; después, tierra fértil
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

// Los pueblos que crecen solos eligen un buen lugar para sembrar y lo agrandan de a 20 casillas por día, todo junto (townplan.js),
// hasta tener campo de sobra para cuando falte. En un pueblo grande marcan más por vez: de a 20, uno de cincuenta tardaba nueve días en marcar lo que come.
export function expandFarms(...args) { return finishSteps(expandFarms.parts(...args)); }
expandFarms.parts = function* (grid, village, people) {
  const vid = village.id ?? 0;
  let have = 0, raw = 0;
  for (const i of grid.farmList) if (fieldOwner(grid, i) === vid) { have++; if (farmWork(grid, i) === 'till') raw++; }
  if (have >= Math.min(420, 12 + people * 4) || raw >= Math.max(10, people * 0.6)) return false;   // primero aran lo que ya marcaron (v454); lo que está debajo de un árbol no cuenta, o el campo no crece más
  const cells = yield* growField.parts(grid, village, Math.max(20, Math.min(60, Math.round(people * 0.8))));
  for (const [x, y] of cells) zoneFarm(grid, x, y, vid);
  return cells.length > 0;
}
