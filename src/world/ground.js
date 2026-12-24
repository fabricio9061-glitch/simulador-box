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

const ARABLE = new Set([B.savanna, B.meadow, B.forest, B.hills]);           // tierra: ni arena, ni roca de montaña
// ¿Se puede arar esta casilla?
export function canPlow(grid, x, y) {
  const i = y * grid.w + x;
  return ARABLE.has(grid.map.bio[i]) && !grid.ore?.[i] && !grid.basalt?.[i] && !dryLake(grid, i) && !onCave(grid, x, y, 1) && !homes(grid).has(i);
}
// ¿Entra un edificio con el pie en (x, y)? Su dibujo tapa 5 casillas de ancho y 4 de alto.
export function canSettle(grid, x, y) {
  if (nearDen(grid, x, y)) return false;
  const H = homes(grid);
  for (let dy = -3; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!grid.inside(x + dx, y + dy)) continue;
    const i = (y + dy) * grid.w + x + dx;
    if (H.has(i) || dryLake(grid, i) || (grid.ore?.[i] && Math.abs(dx) < 2 && dy > -2)) return false;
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
