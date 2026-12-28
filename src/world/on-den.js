// Las casas cavadas en el suelo (hormigueros, termiteros, madrigueras, oseras), los nidos de ramas o de pasto, los refugios y los nidos con huevos ocupan el lugar de su dibujo entero:
// la boca, el lomo de tierra y el abanico de lo que sacaron. Nada nace, se planta, se pisa ni se apoya ahí, y ningún árbol les echa la copa encima.
// Lo que nace o se planta pregunta acá (onDen, bushOnDen, treeOnDen, oreOnDen), el que va a cavar mira si entra (denRoom), y lo que ya quedó
// encimado lo corre no-overlap.js. Una casa nueva en el suelo se agrega en shapeOf, con las medidas de su dibujo (gather, en render/diggings.js).
import { isTermite } from './savanna.js';
import { covered } from './drawn-room.js';
import { bedsOf } from './beds.js';

const OWN = [[0, 0]], WIDE = [[0, 0], [-1, 0], [1, 0]], NEST = [...WIDE, [0, 1]];   // NEST: el montón de ramas del gorila, que también asoma en la casilla de adelante
const BIG = new Set(['fox', 'aardvark']);                                 // las que se dibujan más anchas (burrowLook, en warren.js)
// El lomo: centro y pie, medio ancho y alto; la boca: medio ancho y alto. Todo en casillas y ya terminada, aunque recién la empiecen.
const mound = (cx, foot, rx, ry, hw, hh) => ({ cx, foot, rx, ry, box: [cx - rx, cx + rx, foot - ry, foot + ry * 0.2], mouth: [cx - hw, cx + hw, foot - hh, foot] });
const burrowShape = (x, y, sp) => { const k = sp === 'mouse' ? 0.58 : BIG.has(sp) ? 1.45 : 1; return mound(x + 0.5, y + 0.69, 0.85 * k, 0.7 * k, 0.26 * k, 0.35 * k); };
export const shapeOf = (kind, x, y, sp = null) => kind === 'burrow' ? burrowShape(x, y, sp) : { ...mound(x + 0.5, y + 0.875, 1.81, 1.44, 0.575, 0.82), roots: y - 1 };   // roots: la osera se cava bajo las raíces del árbol de atrás

// Lo que ocupa cada cosa, en casillas desde la esquina de la suya: [izquierda, derecha, arriba, abajo].
const TREE = [-0.3, 1.3, -1.85, 1.05], BUSH = [-0.18, 1.18, -0.2, 1], ORE = [-0.5, 1.5, -0.47, 0.98];
const share = (b, x, y, d) => Math.max(0, Math.min(x + b[1], d[1]) - Math.max(x + b[0], d[0])) * Math.max(0, Math.min(y + b[3], d[3]) - Math.max(y + b[2], d[2]));
const areaOf = d => (d[1] - d[0]) * (d[3] - d[2]);
// ¿El árbol de la casilla (x, y) está plantado en el lomo, o le tapa la boca o buena parte con la copa?
function shades(s, x, y) {
  if (s.roots === y && x === Math.floor(s.cx)) return false;
  if (((x + 0.5 - s.cx) / s.rx) ** 2 + ((s.foot - y - 0.9) / s.ry) ** 2 < 1) return true;
  return y + 1.05 > s.foot && (share(TREE, x, y, s.box) > 0.4 * areaOf(s.box) || share(TREE, x, y, s.mouth) > 0.3 * areaOf(s.mouth));
}
const around = (s, f) => { for (let y = Math.floor(s.box[2]) - 1; y <= Math.floor(s.box[3]) + 2; y++) for (let x = Math.floor(s.box[0]) - 1; x <= Math.floor(s.box[1]) + 1; x++) f(x, y); };
const inBox = (s, x, y) => share([0, 1, 0, 1], x, y, s.box) > 0.2;

function dug(grid) {
  const now = grid.tickNow ?? 0, n = (grid.anthills?.length ?? 0) * 1e6 + (grid.burrows?.length ?? 0) * 1e3 + (grid.bearDens?.length ?? 0) + ((grid.apeNests?.length ?? 0) + (grid.sowNests?.length ?? 0) * 100) / 1e4, C = grid.dugAt;
  if (C && C.n === n && now >= C.at && now - C.at < 100) return C;
  const D = { n, at: now, sig: 7, digs: new Set(), nests: new Set(), trees: new Set(), bushes: new Set(), ores: new Set() };
  const sign = (x, y, k) => { D.sig = (Math.imul(D.sig, 31) + Math.floor(x) * 1021 + Math.floor(y) * 7 + k) | 0; }, own = (set, x, y, dx = 0, dy = 0) => set.add((Math.floor(y) + dy) * grid.w + Math.floor(x) + dx);
  const add = (s, x, y, k) => {
    sign(x, y, k); own(D.digs, x, y);
    around(s, (tx, ty) => {
      if (!grid.inside(tx, ty)) return; const i = ty * grid.w + tx;
      if (inBox(s, tx, ty)) D.digs.add(i);
      if (shades(s, tx, ty)) D.trees.add(i);
      if (share(BUSH, tx, ty, s.box) > 0.12) D.bushes.add(i);
      if (share(ORE, tx, ty, s.box) > 0.2) D.ores.add(i);
    });
  };
  for (const a of grid.anthills ?? []) if (!a.dead) {
    const T = isTermite(grid, a); sign(a.x, a.y, 1); own(D.digs, a.x, a.y);
    if (T) for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) own(D.digs, a.x, a.y, dx, dy);
    for (const [dx, dy] of T ? [[0, 0], [-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1]] : [[0, 0], [0, 1]]) { own(D.trees, a.x, a.y, dx, dy); own(D.bushes, a.x, a.y, dx, dy); }
  }
  for (const b of grid.burrows ?? []) if (!b.gone) add(shapeOf('burrow', b.x, b.y, b.was ?? b.sp), b.x, b.y, 2);
  for (const o of grid.bearDens ?? []) if (o.cave == null && !o.gone) add(shapeOf('bear', o.x, o.y), o.x, o.y, 3);
  const lay = (x, y, box) => { for (const [dx, dy] of box) own(D.nests, x, y, dx, dy); };   // duran poco y no corren árboles: solo que no nazca nada encima
  for (const b of bedsOf(grid, now)) lay(b.x, b.y, b.kind === 'ape' ? NEST : b.kind === 'sow' ? WIDE : OWN);
  for (const l of [grid.critterState?.tortNests, grid.critterState?.turtleNests]) for (const o of l ?? []) lay(o.x, o.y, OWN);
  for (const c of grid.critters ?? []) {
    if (c.gone) continue;
    if (c.k === 'duck' && c.eggs > 0 && c.nx != null) lay(c.nx, c.ny, OWN); else if (c.k === 'caiman' && c.nest?.eggs > 0) lay(c.nest.x, c.nest.y, WIDE);
  }
  return grid.dugAt = D;
}
export const onDig = (grid, i) => dug(grid).digs.has(i);                   // para los caminos: un nido de pasto dura pocos días y se esquiva
export const plantByMouth = (grid, i, sp) => (BIG.has(sp) ? WIDE : OWN).some(([dx]) => grid.herb?.[i + dx]);   // para el nido de pasto de la jabalina
export const onNest = (grid, x, y) => NEST.some(([dx, dy]) => { const i = (y + dy) * grid.w + x + dx; return grid.herb?.[i] || grid.treeCutUntil?.[i] > (grid.tickNow ?? 0); });   // para elegir dónde armar un nido de ramas: ¿taparía una planta o un tocón?
export const onDen = (grid, i) => { const D = dug(grid); return D.digs.has(i) || D.nests.has(i); };   // para las plantas bajas y las flores
export const bushOnDen = (grid, i) => dug(grid).bushes.has(i);             // una mata es más ancha que su casilla
export const treeOnDen = (grid, i) => dug(grid).trees.has(i);              // el tronco en el lomo, o la copa tapando la boca
export const oreOnDen = (grid, i) => dug(grid).ores.has(i);
export const densSign = grid => dug(grid).sig;                             // cambia si se cavó o se tapó alguna

// ¿Entra ahí una casa cavada? -1: pisaría algo o algo la taparía. Si no, cuánto la tapan de costado las copas de adelante (0: despejada).
export function denRoom(grid, kind, x, y, sp = null) {
  const s = shapeOf(kind, x, y, sp); let bad = false, dim = 0;
  around(s, (tx, ty) => {
    if (bad || !grid.inside(tx, ty)) return;
    const i = ty * grid.w + tx;
    if (grid.tree[i] || grid.treeCutUntil?.[i]) { if (shades(s, tx, ty)) bad = true; else if (ty + 1.05 > s.foot) dim += share(TREE, tx, ty, s.box) / areaOf(s.box); }
    if ((grid.bush?.[i] && share(BUSH, tx, ty, s.box) > 0.12) || (grid.ore?.[i] && share(ORE, tx, ty, s.box) > 0.2)) bad = true;
    else if (inBox(s, tx, ty) && (grid.herb?.[i] || grid.road?.[i] || grid.farm?.[i] || grid.built?.[i] || grid.blocked?.[i] || covered(grid, i))) bad = true;
  });
  return bad ? -1 : dim;
}
