// Despejar el terreno: antes de levantar una casa, sembrar un campo o empedrar la plaza, los aldeanos talan los
// árboles, arrancan los tocones y los brotes y sacan los arbustos que hay en el lugar. Dentro del pueblo también
// sacan las raíces de lo talado, así el bosque no vuelve a crecer entre las casas.
import { fieldOwner } from './farm.js';
import { BUILD, bigKind } from './build.js';
import { treeAt, inOrchard } from './trees.js';

// ¿Hay algo que sacar? Un árbol, un arbusto, o un tocón / brote que va a volver a ser árbol.
export const dirty = (grid, i) => !!(grid.tree[i] || grid.bush?.[i] || (grid.treeCutUntil[i] && treeAt(grid, i)));

// Lo que tapa el dibujo de cada cosa (en casillas alrededor de su pie): [x0, x1, y0, y1].
const BOX = { big: [-2, 2, -2, 1], hall: [-3, 3, -3, 1], plaza: [-2, 2, -2, 2], one: [0, 0, 0, 0] };
const SMALL = new Set(['leanto', 'pile', 'shrine', 'memorial', 'stash', 'well', 'dock']);                    // el campamento no: su carpa y su hoguera ocupan lo de una casa
export const planBox = kind => kind === BUILD.PLAZA ? BOX.plaza : kind === BUILD.CASTLE ? BOX.hall : bigKind(kind) ? BOX.big : BOX.one;
const WALLS = new Set([BUILD.PALISADE, BUILD.WALL, BUILD.GATE]);
const SOON = 5;                                                             // casillas de campo que se despejan por vez
export const structBox = st => st.hall ? BOX.hall : st.kind === 'plaza' ? BOX.plaza : SMALL.has(st.kind) ? BOX.one : BOX.big;

function eachIn(grid, i, box, f) {
  const x = i % grid.w, y = (i / grid.w) | 0;
  for (let dy = box[2]; dy <= box[3]; dy++) for (let dx = box[0]; dx <= box[1]; dx++)
    if (grid.inside(x + dx, y + dy) && grid.terrainPassable(x + dx, y + dy)) f((y + dy) * grid.w + x + dx);
}
// ¿Está limpio el lugar de una obra? (si no, todavía no se puede construir)
export function planClear(grid, i) {
  const box = planBox(grid.plan[i]), x = i % grid.w, y = (i / grid.w) | 0;
  for (let dy = box[2]; dy <= box[3]; dy++) for (let dx = box[0]; dx <= box[1]; dx++)
    if (grid.inside(x + dx, y + dy) && dirty(grid, (y + dy) * grid.w + x + dx) && grid.terrainPassable(x + dx, y + dy)) return false;   // con lo primero que tapa alcanza
  return true;
}

// Lo que hay que despejar en una aldea: primero lo que frena obras y campos (block), después lo que crece
// encima de las casas y los tocones dentro del pueblo. Devuelve [lista, cuántas frenan algo].
export function clutterIn(w, grid, v) {
  const vid = v.id ?? 0, [cx, cy] = v.center, R = v.coreR ?? 10, block = new Set(), rest = new Set(), till = [], hedge = new Set();
  // Lo que tapa un tramo de muralla no frena la muralla: crece por el tramo de al lado. Contado como obra trabada, los constructores arrancaban tocones días enteros sin levantar un palo.
  // De a una obra cada cuatro personas, primero la que menos les falta limpiar: cuatro vecinos repartidos entre dos casas marcadas pasaban cinco días sin terminar de despejar ninguna (v885).
  const jobs = [], later = []; for (const i of grid.planList) if (grid.planOwner[i] === vid) { const wall = WALLS.has(grid.plan[i]), l = []; eachIn(grid, i, planBox(grid.plan[i]), j => { if (dirty(grid, j)) wall ? hedge.add(j) : l.push(j); }); if (l.length) jobs.push(l); }
  let hands = 0; if (jobs.length > 1) for (const e of w.query('Person', 'Home', 'Health')) if ((w.get(e, 'Home').village ?? 0) === vid) hands++;
  jobs.sort((a, b) => a.length - b.length).forEach((l, k) => { for (const j of l) if (k < Math.max(1, hands / 4)) block.add(j); else later.push(j); });
  for (const k of grid.kept ?? []) if (k.v === vid) eachIn(grid, k.y * grid.w + k.x, BOX.big, j => { if (dirty(grid, j) && !block.has(j)) (v.huts?.length ?? 0) >= 3 ? later.push(j) : rest.add(j); });   // donde va a ir el molino (kept.js): con tres casas hechas ya lo limpian. Sin apuro, un solo árbol lo tuvo parado tres días cuando por fin había trigo
  for (const i of v.streets ?? []) if (dirty(grid, i)) rest.add(i);                  // un sendero trazado entre los árboles
  for (const i of grid.farmList) {
    if (fieldOwner(grid, i) !== vid) continue;                      // el campo del vecino lo despeja el vecino
    if (grid.farm[i] !== 1 || !dirty(grid, i)) continue;                         // campo marcado y sin arar
    if (Math.hypot(i % grid.w - cx, ((i / grid.w) | 0) - cy) < R + 16) till.push(i);
  }
  // Del campo, solo lo que van a arar pronto: despejar los cuarenta árboles de una vez dejaba las casas sin hacer (v454).
  const far = i => Math.hypot(i % grid.w - cx, ((i / grid.w) | 0) - cy);
  const works = block.size; for (const j of later) block.add(j); for (const i of hedge) block.add(i);
  till.sort((a, b) => far(a) - far(b)).slice(0, SOON).forEach(i => block.add(i));
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure');
    if ((st.village ?? 0) !== vid) continue;
    const p = w.get(e, 'Position'), i = Math.floor(p.y) * grid.w + Math.floor(p.x);
    eachIn(grid, i, structBox(st), j => { if (!block.has(j) && dirty(grid, j)) rest.add(j); });
  }
  for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(grid.h - 1, Math.ceil(cy + R)); y++)   // tocones y brotes en el pueblo
    for (let x = Math.max(0, Math.floor(cx - R)); x <= Math.min(grid.w - 1, Math.ceil(cx + R)); x++) {
      const i = y * grid.w + x;
      if (!grid.tree[i] && grid.treeCutUntil[i] && !inOrchard(grid, i) && !block.has(i) && Math.hypot(x - cx, y - cy) <= R && treeAt(grid, i)) rest.add(i);
    }
  return [[...block, ...rest], block.size, works];
}
