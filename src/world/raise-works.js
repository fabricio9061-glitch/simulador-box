// Las obras que pasan a ser edificios. raiseWorks lo hace con las que terminó la gente del pueblo (housing.js, en cada paso); buildNow,
// con las que pone quien juega en Modo Dios: aparecen hechas en el momento, también en pausa, con el lugar ya limpio y sin gastar material.
import { BUILD, KINDS, bigKind, finishPlan } from './build.js';
import { FARM } from './farm.js';
import { makeHut, rehome } from './housing.js';
import { makeBarracks } from './military.js';
import { makeMarket } from './stall.js?v=655';
import { makeWorkshop } from './workshops.js?v=655';
import { makeDock } from './fishing.js';
import { makeApiary, makePlaza, makeTavern } from './commons.js';
import { cutTree, uprootStump } from './trees.js';
import { covered, drawings, drawnBox, eachTile } from './drawn-room.js';
import { noOverlap } from './no-overlap.js';
import { clearRuinAt } from './ruins.js?v=655';
import { burst } from '../core/fx.js';

const MAKE = { [BUILD.HUT]: makeHut, [BUILD.BARRACKS]: makeBarracks, [BUILD.DOCK]: makeDock, [BUILD.APIARY]: makeApiary, [BUILD.PLAZA]: makePlaza, [BUILD.TAVERN]: makeTavern, [BUILD.MARKET]: makeMarket };
// w: el mundo visto por la gente de ese pueblo (scoped).
export function raiseWorks(w, grid, village) {
  const id = village.id ?? 0;
  if (!grid.newHuts?.some(k => grid.planOwner[k] === id)) return;
  const mine = grid.newHuts.filter(k => grid.planOwner[k] === id);            // cada aldea toma solo sus obras
  grid.newHuts = grid.newHuts.filter(k => !mine.includes(k));
  for (const k of mine) {
    const kind = grid.built[k];
    if (!bigKind(kind)) continue;
    grid.built[k] = 0; grid.buildVersion++;
    const x = k % grid.w, y = (k / grid.w) | 0;
    if (MAKE[kind]) MAKE[kind](w, grid, village, x, y); else makeWorkshop(w, grid, village, x, y, kind);
    if (village.whys?.[k]) { for (const e of w.query('Structure', 'Position')) { const p = w.get(e, 'Position'); if (Math.floor(p.x) === x && Math.floor(p.y) === y) w.get(e, 'Structure').why = village.whys[k]; } delete village.whys[k]; }
  }
  rehome(w, village);
}

// ---- dónde entra lo que se pone a mano ----
const plannedBox = kind => drawnBox({ kind: kind === BUILD.PLAZA ? 'plaza' : 'hut' });
const siteBox = d => ((d.st.kind === 'stash' && !d.st.folk && !d.st.alien) || d.st.kind === 'camp' ? drawnBox({ hall: true }) : d.box);   // el campamento crece: se le deja el lugar del castillo
const cross = (ax, ay, a, bx, by, b) => ax + a[0] <= bx + b[1] && bx + b[0] <= ax + a[1] && ay + a[2] <= by + b[3] && by + b[2] <= ay + a[3];
// ¿El dibujo de un edificio nuevo quedaría encimado con otro, con una obra marcada o con una cerca? El muelle va sobre el agua: no cuenta.
export const crowded = (w, grid, x, y, kind) => kind !== BUILD.DOCK && crowdedBox(w, grid, x, y, plannedBox(kind));
export function crowdedBox(w, grid, x, y, box) {                      // box: las casillas que tapa el dibujo (drawn-room.js)
  let hit = false;
  for (const d of drawings(grid, w)) if (d.st.kind !== 'ruin' && cross(x, y, box, d.x, d.y, siteBox(d))) return true;
  eachTile(grid, { x, y, box }, i => { if (grid.farm[i] || (grid.built[i] && !bigKind(grid.built[i])) || (grid.plan[i] && grid.plan[i] !== BUILD.ROAD && !bigKind(grid.plan[i]))) hit = true; });
  for (const i of grid.planList) if (bigKind(grid.plan[i]) && grid.plan[i] !== BUILD.DOCK && cross(x, y, box, i % grid.w, (i / grid.w) | 0, plannedBox(grid.plan[i]))) hit = true;
  return hit;
}
// Una cerca o un muro no va debajo del dibujo de una casa ni arriba de una piedra. El camino sí llega hasta la puerta.
export const lineFits = (grid, i, kind) => !grid.ore?.[i] && (kind === BUILD.ROAD || !covered(grid, i));

// ---- al instante ----
// Saca de una casilla lo que crece ahí, con raíz y todo.
export function strip(grid, i, tick) {
  if (grid.tree[i] || grid.treeCutUntil[i]) { cutTree(grid, i, tick); uprootStump(grid, i); }
  if (grid.bush?.[i]) { grid.bush[i] = 0; grid.berries[i] = 0; const k = grid.bushList.indexOf(i); if (k >= 0) grid.bushList.splice(k, 1); grid.treeVersion++; }
  if (grid.flower?.[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); }
  if (grid.herb?.[i]) { grid.herb[i] = 0; if (grid.fruit) grid.fruit[i] = 0; grid.plantV = -1; }
}
const ROUND = [[0, 1], [1, 0], [0, -1], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [2, 0], [0, -2], [-2, 0]];
// Quien estaba parado justo ahí queda al lado.
export function stepAside(w, grid, i) {
  const tx = i % grid.w, ty = (i / grid.w) | 0, on = p => Math.floor(p.x) === tx && Math.floor(p.y) === ty;
  const to = ROUND.find(([dx, dy]) => grid.passable(tx + dx, ty + dy, false) && !grid.blocked[(ty + dy) * grid.w + tx + dx]);
  if (!to) return;
  const put = p => { p.x = tx + to[0] + 0.5; p.y = ty + to[1] + 0.5; };
  for (const e of w.query('Mover', 'Position')) { const p = w.get(e, 'Position'); if (on(p) && !w.get(e, 'Brain')?.inside) { put(p); w.get(e, 'Mover').path.length = 0; } }
  for (const c of grid.critters ?? []) if (!c.gone && !c.aloft && on(c)) put(c);
}
// Termina ya mismo la obra marcada en la casilla i. village: el pueblo que se la queda, o null si no es de nadie.
export function buildNow(w, grid, village, i, tick) {
  const kind = grid.plan[i], W = grid.w, x = i % W, y = (i / W) | 0; if (!kind) return false;
  const big = bigKind(kind);
  if (big && kind !== BUILD.DOCK) for (const d of drawings(grid, w)) if (d.st.kind === 'ruin' && cross(x, y, plannedBox(kind), d.x, d.y, d.box)) clearRuinAt(w, grid, d.x, d.y);   // sobre los restos se levanta de nuevo
  if (kind === BUILD.PLAZA) eachTile(grid, { x, y, box: plannedBox(kind) }, j => strip(grid, j, tick)); else strip(grid, i, tick);
  grid.planHave[i] = KINDS[kind].need;
  finishPlan(grid, i);
  if (!village && grid.maker) grid.maker[i] = 0;
  if (big) raiseWorks(w, grid, village);
  if (kind !== BUILD.ROAD && kind !== BUILD.GATE && kind !== BUILD.BRIDGE) stepAside(w.real ?? w, grid, i);
  if (big) { noOverlap(grid, w.real ?? w, tick); burst(x + 0.5, y + 0.6, 'dust'); burst(x + 0.5, y + 0.2, 'dust'); }
  else burst(x + 0.5, y + 0.8, 'dust');
  return true;
}
// Un campo marcado queda arado en el momento. Sembrarlo es cosa de la gente.
export function plowNow(grid, i, tick) {
  if (grid.farm[i] !== FARM.ZONED) return;
  strip(grid, i, tick); grid.farm[i] = FARM.TILLED; grid.growth[i] = 0;
}
