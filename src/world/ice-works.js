// Lo de la isla de hielo puesto por quien juega (Construir): el iglú, el bote de cuero y la lámpara de grasa. En Modo Dios aparece terminado; en los
// demás modos queda pedido y lo hace la gente de ahí con sus manos, igual que lo que deciden ellos.
// Si nadie lo sabe hacer o usar todavía, el que está más cerca lo entiende y los demás aprenden mirando (showHow, ice-folk.js).
// w: el mundo visto por ese pueblo (scoped). Cada función devuelve qué pasó: 'done', 'asked', o por qué no.
import { burst } from '../core/fx.js';
import { drawings, eachTile } from './drawn-room.js';
import { isleTile } from './ice-isle.js';
import { noOverlap } from './no-overlap.js';
import { stepAside } from './raise-works.js?v=952';
import { iglooRoom, iglooUp, LAMP_FULL, markIgloo, openIgloo, showHow, startAskedIgloo } from './ice-folk.js?v=952';
import { berth, boatOf, markBoat, PARTS, seaworthy } from './umiak.js?v=952';

const puff = (x, y) => { burst(x + 0.5, y + 0.6, 'dust'); burst(x + 0.5, y + 0.2, 'dust'); };
// El iglú, hecho o a medio hacer, que se ve en esa casilla.
export function iglooAt(w, grid, x, y) {
  for (const d of drawings(grid, w)) if (d.st.igloo || d.st.kind === 'igloo') { let hit = false; eachTile(grid, d, i => { if (i === y * grid.w + x) hit = true; }); if (hit) return d; }
  return null;
}

export function putIgloo(w, grid, v, x, y, tick, now) {
  const on = now ? iglooAt(w, grid, x, y) : null, open = on && on.e === openIgloo(w, v) ? on.e : null;   // tocar el que están levantando lo termina
  if (open == null) {
    if (!isleTile(grid.map, y * grid.w + x)) return 'office';
    if (!iglooRoom(w, grid)(x, y) || v.iglooAsks?.some(([a, b]) => Math.abs(a - x) < 5 && Math.abs(b - y) < 4)) return 'room';
  }
  if (!now) { showHow(w, grid, v, 'iglu', x, y, tick); (v.iglooAsks ??= []).push([x, y]); if (openIgloo(w, v) == null) startAskedIgloo(w, grid, v); return 'asked'; }
  const e = open ?? markIgloo(w, grid, v, x, y), p = w.get(e, 'Position'), X = Math.floor(p.x), Y = Math.floor(p.y);
  iglooUp(w, v, e); stepAside(w.real ?? w, grid, Y * grid.w + X); noOverlap(grid, w.real ?? w, tick); puff(X, Y); return 'done';
}

const REACH = 5;                                                         // a cuántas casillas de donde se tocó puede quedar el bote
export function putBoat(w, grid, v, x, y, tick, now) {
  const b = boatOf(w, v), bt = b != null ? w.get(b, 'Boat') : null;
  if (bt && (seaworthy(bt) || !now || Math.hypot(bt.land[0] - x, bt.land[1] - y) > REACH)) return seaworthy(bt) ? 'has' : 'doing';
  const at = bt ?? berth(w, grid, v, [x, y], REACH); if (!at) return 'shore';
  showHow(w, grid, v, 'bote', x, y, tick);
  if (!now) { markBoat(w, v, at); return 'asked'; }
  if (bt) bt.built = PARTS; else markBoat(w, v, at, PARTS);
  v.boated = true; puff(...at.land); return 'done';
}

// La lámpara va adentro de un iglú terminado. Pedida, la hacen cuando haya piedra o huesos (iceRecipe) y la prende quien vive ahí.
export function putLamp(w, grid, v, x, y, tick, now) {
  const d = iglooAt(w, grid, x, y); if (!d?.st.igloo) return 'igloo';
  if (d.st.qulliq && (!now || d.st.fat >= LAMP_FULL)) return 'has';
  showHow(w, grid, v, 'lampara', x, y, tick); if (!now) return 'asked';
  Object.assign(d.st, { qulliq: true, fat: LAMP_FULL, lit: true }); return 'done';
}
