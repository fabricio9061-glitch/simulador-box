// Lo que ya está en el lugar: cuevas, oseras, lagos secos, hormigueros, madrigueras, panales, nidos y rocas. Antes de sembrar o
// construir, los aldeanos miran qué hay: nadie ara encima de la cueva de un oso ni levanta la casa al lado de su puerta.
import { B } from './biomes.js';

// El dibujo de la cueva ocupa 5 casillas de ancho y 3 de alto (de c.y - 2 a c.y), con la boca hacia abajo.
const inCave = (c, x, y, side, up, down) => Math.abs(x - c.x) <= side && y >= c.y - 2 - up && y <= c.y + down;
// ¿La casilla es parte de una cueva, de la osera de un oso o de su entrada? pad: casillas de aire alrededor.
export const onCave = (grid, x, y, pad = 0) => (grid.caves ?? []).some(c => inCave(c, x, y, 2 + pad, pad, 2 + pad))
  || (grid.bearDens ?? []).some(c => Math.abs(x - c.x) <= 1 + pad && y >= c.y - 1 - pad && y <= c.y + 1 + pad);
// ¿Está demasiado cerca de una cueva o de una osera para vivir? (el oso sale por ahí)
export const nearDen = (grid, x, y, r = 6) => [grid.caves, grid.bearDens].some(l => (l ?? []).some(c => Math.abs(x - c.x) <= r && Math.abs(y - c.y) <= r));

// Los hormigueros, madrigueras, panales y nidos con huevos, como casillas. Se rearma cada tanto (y si cambia la cantidad).
function homes(grid) {
  const now = grid.tickNow ?? 0, n = (grid.anthills?.length ?? 0) * 1e6 + (grid.burrows?.length ?? 0) * 1e3 + (grid.hives?.length ?? 0), C = grid.homesAt;
  if (C && C.n === n && now >= C.at && now - C.at < 100) return C.set;
  const set = new Set(), add = (x, y) => set.add(Math.floor(y) * grid.w + Math.floor(x));
  for (const a of grid.anthills ?? []) if (!a.dead) add(a.x, a.y);
  for (const b of grid.burrows ?? []) add(b.x, b.y);
  for (const h of grid.hives ?? []) if (!h.dead && !h.kept) add(h.x, h.y);
  for (const s of grid.swallowNests ?? []) if (s.on === 'rock') add(s.x, s.y);
  for (const c of grid.critters ?? []) {
    if (c.gone) continue;
    if (c.nest?.eggs > 0) add(c.nest.x, c.nest.y);                         // cocodrila cuidando su nido
    if (c.k === 'duck' && c.eggs > 0 && c.nx != null) add(c.nx, c.ny);
  }
  grid.homesAt = { n, at: now, set };
  return set;
}
const dryLake = (grid, i) => (grid.lakeId?.[i] ?? -1) >= 0;                 // el lecho de un lago seco: vuelve a llenarse

// Lo que tapa el dibujo de cada construcción, en casillas alrededor de su pie: [x0, x1, y0, y1].
// El centro del pueblo cuenta como castillo aunque sea carpa todavía, con el lugar de su hoguera al costado.
const CENTER = new Set(['storage', 'camp', 'stash']), TINY = new Set(['pile', 'memorial', 'dock']);
const boxOf = st => CENTER.has(st.kind) || st.hall ? [-5, 5, -6, 4] : st.kind === 'plaza' ? [-3, 3, -3, 3] : st.kind === 'well' ? [-1, 1, -2, 1] : TINY.has(st.kind) ? [0, 0, 0, 0] : [-2, 2, -3, 1];
const paint = (grid, set, x, y, [x0, x1, y0, y1], air) => { for (let ty = y + y0 - air; ty <= y + y1 + air; ty++) for (let tx = x + x0 - air; tx <= x + x1 + air; tx++) if (grid.inside(tx, ty)) set.add(ty * grid.w + tx); };
export function buildingTiles(grid, air = 0, w = grid._cw) {
  const set = new Set();                                                     // w: el mundo, para saber dónde están los edificios
  if (w) for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position');
    paint(grid, set, Math.floor(p.x), Math.floor(p.y), boxOf(st), CENTER.has(st.kind) || TINY.has(st.kind) ? 0 : air);
  }
  for (const i of grid.planList ?? []) {                                     // y las obras grandes trazadas (3: puerta, 10 y 11: camino y empalizada)
    const k = grid.plan[i];
    if (k > 3 && k !== 10 && k !== 11 && k !== 8) paint(grid, set, i % grid.w, (i / grid.w) | 0, boxOf({ kind: k === 14 ? 'plaza' : 'hut' }), air);
  }
  return set;
}
function underBuildings(grid, i) {
  const now = grid.tickNow ?? 0, n = (grid.buildVersion ?? 0) * 1e4 + (grid.planList?.length ?? 0), C = grid.roofsAt;
  if (C && C.w === grid._cw && C.n === n && now >= C.at && now - C.at < 100) return C.set.has(i);
  const set = buildingTiles(grid, 1);
  grid.roofsAt = { w: grid._cw, n, at: now, set };
  return set.has(i);
}

const ARABLE = new Set([B.savanna, B.meadow, B.forest, B.hills]);           // tierra: ni arena, ni roca de montaña
// ¿Se puede arar esta casilla? Tampoco debajo de una casa, la hoguera o la plaza.
export function canPlow(grid, x, y) {
  const i = y * grid.w + x;
  return !underBuildings(grid, i) && ARABLE.has(grid.map.bio[i]) && !grid.ore?.[i] && !grid.basalt?.[i] && !dryLake(grid, i) && !onCave(grid, x, y, 1) && !homes(grid).has(i);
}
// ¿Entra un edificio con el pie en (x, y)? Su dibujo tapa 5 casillas de ancho y 4 de alto.
export function canSettle(grid, x, y) {
  if (nearDen(grid, x, y)) return false;
  const H = homes(grid);
  for (let dy = -3; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!grid.inside(x + dx, y + dy)) continue;
    const i = (y + dy) * grid.w + x + dx;
    if (H.has(i) || grid.farm?.[i] || dryLake(grid, i) || (grid.ore?.[i] && Math.abs(dx) < 2 && dy > -2)) return false;
  }
  return true;
}

// La muralla no pasa por encima de una cueva ni la deja adentro: se mete hacia el pueblo y la rodea por fuera.
// m: casillas de adentro; keep: casillas del pueblo (casas y campos) que tienen que quedar adentro.
export function carveDens(grid, m, box, [cx, cy], keep) {
  const [x0, y0, x1, y1] = box, W = grid.w;
  for (const c of [...(grid.caves ?? []), ...(grid.bearDens ?? [])]) {
    const d = Math.hypot(c.x - cx, c.y - cy);
    if (d < 7 || c.x < x0 - 4 || c.x > x1 + 4 || c.y < y0 - 4 || c.y > y1 + 4) continue;
    const ux = (c.x - cx) / d, uy = (c.y - cy) / d, out = [];
    let ok = true;
    for (let y = y0; y <= y1 && ok; y++) for (let x = x0; x <= x1; x++) {
      const i = y * W + x, rx = x - cx, ry = y - cy;
      if (!m[i] || !(inCave(c, x, y, 3, 1, 3) || (rx * ux + ry * uy >= d && Math.abs(rx * uy - ry * ux) <= 3.5))) continue;   // la cueva y lo que queda detrás
      if (keep.has(i)) { ok = false; break; }
      out.push(i);
    }
    if (ok) for (const i of out) m[i] = 0;
  }
}
