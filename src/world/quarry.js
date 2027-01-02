// Lo que queda por sacar de la roca. Nada es infinito: las piedras sueltas y las vetas tienen sus golpes contados (ores.js) y la
// sierra también. Cada casilla de montaña da unas pocas cargas y queda la cantera vacía para siempre.
// · grid.quarry: cuántas cargas le sacaron a cada casilla (se guarda). El hueco lo dibuja render/diggings.js.
// · Se pica desde el borde: la cantera entra en la montaña de a poco, como una de verdad, y no aparece un pozo en el medio.
// · Lo único que puede volver a aparecer es lo que hace el volcán: piedra y obsidiana donde se enfría la lava.
import { onCave, onRock } from './ground.js';

// Cuánta piedra y cuánto hierro quiere tener guardados un pueblo, aunque no haya ninguna obra que los pida. Con dos chozas ya
// juntan para herramientas, el fogón y la herrería; con tres, un poco de hierro para cuando la levanten (v454).
// Piedra de reserva. Con la empalizada cerrada y gente de sobra juntan más: la muralla de piedra no arranca con menos de 20 (world/town.js) y con 16 de tope no arrancaba nunca.
export const stoneStock = v => (v?.wantStone || v?.wantCastle ? 30 : (v?.huts?.length ?? 0) >= 2 ? 16 : 6);
export const ironStock = v => (v?.smithy != null ? 8 : (v?.huts?.length ?? 0) >= 3 ? 3 : 0);

export const QUARRY_LOADS = 4;                              // cargas por casilla (cada una da RESOURCES.stone.amount)

const digs = grid => (grid.quarry?.length === grid.w * grid.h ? grid.quarry : (grid.quarry = new Uint8Array(grid.w * grid.h)));
// ¿Es roca de la sierra de la que se puede picar? (las cuevas, el volcán y la lava enfriada no)
export const isSierra = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; return onRock(grid, x, y) && !grid.basalt?.[i] && !grid.cone?.[i] && !grid.ore?.[i] && grid.terrainPassable(x, y) && !onCave(grid, x, y); };
export const quarryLeft = (grid, i) => QUARRY_LOADS - Math.min(QUARRY_LOADS, grid.quarry?.[i] ?? 0);

// ¿Se puede picar ahora? Tiene que quedar piedra y haber por dónde entrarle: el pie de la sierra o una parte ya vaciada.
export function canQuarry(grid, i) {
  if (quarryLeft(grid, i) <= 0 || !isSierra(grid, i)) return false;
  const x = i % grid.w, y = (i / grid.w) | 0;
  return [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => {
    if (!grid.passable(x + a, y + b)) return false;
    return !onRock(grid, x + a, y + b) || quarryLeft(grid, i + a + b * grid.w) <= 0;
  });
}
export function digQuarry(grid, i) { const q = digs(grid); q[i] = Math.min(QUARRY_LOADS, q[i] + 1); }

// Quien juega cambió el terreno: donde ya no hay montaña, no queda cantera.
export function dropQuarry(grid) {
  if (grid.quarry) for (let i = 0; i < grid.quarry.length; i++) if (grid.quarry[i] && !onRock(grid, i % grid.w, (i / grid.w) | 0)) grid.quarry[i] = 0;
}

// ---- cuando a un pueblo se le acaba algo cerca ----
const NEWS = { stone: 'Se acabó la piedra cerca del pueblo', iron: 'Se acabó el hierro cerca del pueblo', gold: 'Se acabó el oro cerca del pueblo', obsidian: 'Se acabó la obsidiana cerca del pueblo' };
export const noneLeft = (village, item, tick) => (village?.barren?.[item] ?? 0) > tick;    // hace poco buscaron y no había
export function foundNone(village, item, tick, day, wait) {
  if (!village || !NEWS[item]) return;
  (village.barren ??= {})[item] = tick + wait;
  if (village.mined?.[item]) { (village.log ??= []).push({ day, text: NEWS[item] }); village.mined[item] = 0; }   // se cuenta una sola vez, y solo si antes sacaban
}
export const tookSome = (village, item) => { if (village && NEWS[item]) (village.mined ??= {})[item] = 1; };
