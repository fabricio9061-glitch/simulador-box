// Lo que ya está en el lugar: cuevas, oseras, lagos secos, hormigueros, madrigueras, panales, nidos y rocas. Antes de sembrar o
// construir, los aldeanos miran qué hay: nadie ara encima de la cueva de un oso ni levanta la casa al lado de su puerta.
import { B } from './biomes.js';
import { CASTLE, CASTLE_AIR, HOUSE, waterIn } from './dry-land.js';
import { nearRock, rockMass } from '../render/mountain.js?v=949';   // la forma de la sierra (cuentas, no dibujo)
import { findPath } from '../ai/pathfinding.js';

// El dibujo de la cueva ocupa 5 casillas de ancho y 3 de alto (de c.y - 2 a c.y), con la boca hacia abajo.
const inCave = (c, x, y, side, up, down) => Math.abs(x - c.x) <= side && y >= c.y - 2 - up && y <= c.y + down;
// ¿La casilla es parte de una cueva, de la osera de un oso o de su entrada? pad: casillas de aire alrededor.
export const onCave = (grid, x, y, pad = 0) => (grid.caves ?? []).some(c => inCave(c, x, y, 2 + pad, pad, 2 + pad))
  || (grid.coalMines ?? []).some(c => inCave(c, x, y, 1 + pad, pad, 1 + pad))
  || (grid.bearDens ?? []).some(c => Math.abs(x - c.x) <= 1 + pad && y >= c.y - 1 - pad && y <= c.y + 1 + pad);
// ¿Está demasiado cerca de una cueva o de una osera para vivir? (el oso sale por ahí)
export const nearDen = (grid, x, y, r = 6) => [grid.caves, grid.bearDens, grid.coalMines].some(l => (l ?? []).some(c => Math.abs(x - c.x) <= r && Math.abs(y - c.y) <= r));

// Roca: la montaña, la nieve de las cumbres y la lava enfriada, y también los peñascos que se dibujan alrededor de las cuevas y del
// volcán aunque la casilla sea pradera: cuenta lo que se ve. Encima no se levanta nada (sí se camina y se pica piedra).
const POINTS = [[0.2, 0.2], [0.8, 0.2], [0.5, 0.5], [0.2, 0.8], [0.8, 0.8]];
let seen = null, seenMap = null, seenVersion, seenCaves, seenVolcanoes;
function rockSeen(grid) {
  // Al mirar el terreno del pueblo se pasa miles de veces por acá. Comparar los números sin armar texto.
  const m = grid.map, version = m.version ?? 0, caves = grid.caves?.length ?? 0, volcanoes = grid.volcanoes?.length ?? 0;
  if (seenMap === m && seenVersion === version && seenCaves === caves && seenVolcanoes === volcanoes) return seen;
  seenMap = m; seenVersion = version; seenCaves = caves; seenVolcanoes = volcanoes;
  seen = new Uint8Array(grid.w * grid.h);
  for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) {
    const i = y * grid.w + x, b = m.bio[i];
    if (b === B.mountain || b === B.snow || (nearRock(m, x, y) && POINTS.some(([u, v]) => rockMass(m, x + u, y + v) > 0.5))) seen[i] = 1;
  }
  return seen;
}
export const onRock = (grid, x, y) => grid.inside(x, y) && (rockSeen(grid)[y * grid.w + x] === 1 || !!grid.basalt?.[y * grid.w + x]);
// ¿Hay roca en el rectángulo de casillas alrededor de (x, y)? El dibujo de un edificio es más ancho y alto que su pie.
export const rockIn = (grid, x, y, [x0, x1, y0, y1]) => {
  for (let ty = y + y0; ty <= y + y1; ty++) for (let tx = x + x0; tx <= x + x1; tx++) if (onRock(grid, tx, ty)) return true;
  return false;
};
export const HOUSE_BOX = [-3, 3, -4, 2];                                    // el dibujo de una casa o un taller y una casilla de aire

// Los hormigueros, madrigueras, panales, nidos con huevos y restos de naves, como casillas. Se rearma cada tanto (y si cambia la cantidad).
function homes(grid) {
  const now = grid.tickNow ?? 0, n = (grid.anthills?.length ?? 0) * 1e6 + (grid.burrows?.length ?? 0) * 1e3 + (grid.hives?.length ?? 0) + (grid.wrecks?.length ?? 0) * 1e9, C = grid.homesAt;
  if (C && C.n === n && now >= C.at && now - C.at < 100) return C.set;
  const set = new Set(), add = (x, y) => set.add(Math.floor(y) * grid.w + Math.floor(x));
  for (const a of grid.anthills ?? []) if (!a.dead) add(a.x, a.y);
  for (const b of grid.burrows ?? []) if (!b.gone) { add(b.x, b.y); if (b.sp !== 'mouse') { add(b.x - 1, b.y); add(b.x + 1, b.y); } }   // el lomo es más ancho que la boca (on-den.js)
  for (const h of grid.hives ?? []) if (!h.dead && !h.kept) add(h.x, h.y);
  for (const o of grid.wrecks ?? []) { const [a, b] = o.k === 'madre' ? [4, 3] : [2, 1]; for (let v = -b; v <= 1; v++) for (let u = -a; u <= a; u++) add(o.x + u, o.y + v); }   // los restos de la nave nodriza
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
const CENTER = new Set(['storage', 'camp', 'stash']), TINY = new Set(['pile', 'shrine', 'memorial', 'dock']);
const boxOf = st => st.deep || st.of === 'deep1' || st.of === 'city' || st.grove || st.of === 'grove1' || st.of === 'sacred' || st.spire || st.of === 'spire1' || st.of === 'skycity' || (st.horde && !st.loose) || st.of === 'horde1' || st.of === 'horde' ? [-4, 4, -4, 1] : CENTER.has(st.kind) || st.hall ? [-5, 5, -6, 4] : st.kind === 'plaza' ? [-3, 3, -3, 3] : st.kind === 'well' ? [-1, 1, -2, 1] : TINY.has(st.kind) ? [0, 0, 0, 0] : [-2, 2, -3, 1];
const paint = (grid, set, x, y, [x0, x1, y0, y1], air) => { for (let ty = y + y0 - air; ty <= y + y1 + air; ty++) for (let tx = x + x0 - air; tx <= x + x1 + air; tx++) if (grid.inside(tx, ty)) set.add(ty * grid.w + tx); };
export function buildingTiles(grid, air = 0, w = grid._cw) {
  const set = new Set();                                                     // w: el mundo, para saber dónde están los edificios
  if (w) for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position'); if (st.kind === 'leanto' || st.kind === 'ruin' && !grid.blocked[Math.floor(p.y) * grid.w + Math.floor(p.x)]) continue;   // sobre los escombros se puede volver a construir
    paint(grid, set, Math.floor(p.x), Math.floor(p.y), boxOf(st), CENTER.has(st.kind) || TINY.has(st.kind) ? 0 : air);
  }
  if (w) for (const e of w.query('Boat', 'Position')) if (w.get(e, 'Boat').berth && w.get(e, 'Boat').land) paint(grid, set, ...w.get(e, 'Boat').land, [-1, 1, -1, 0], 0);   // un bote guardado en la orilla
  for (const i of grid.planList ?? []) {                                     // y las obras grandes trazadas (3: puerta, 10 y 11: camino y empalizada, 22 y 23: bebedero y comedero)
    const k = grid.plan[i];
    if (k > 3 && k !== 10 && k !== 11 && k !== 8 && k < 22) paint(grid, set, i % grid.w, (i / grid.w) | 0, boxOf({ kind: k === 14 ? 'plaza' : 'hut', hall: k === 21 }), air);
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

const ARABLE = new Set([B.savanna, B.meadow, B.forest, B.hills, B.cherry, B.jungle]);           // tierra: ni arena, ni roca de montaña
// Una piedra o una veta se dibuja más ancha y alta que su casilla: al costado o justo atrás taparía el cultivo.
export const byStone = (grid, i) => !!grid.ore && [0, 1, -1, grid.w, -grid.w, grid.w + 1, grid.w - 1].some(d => grid.ore[i + d]);
// ¿Se puede arar esta casilla? Tampoco debajo de una casa, la hoguera o la plaza, ni pegado a una piedra.
export function canPlow(grid, x, y, crop = true, dry = false) {           // crop: false para un corral, que sí puede tener una piedra al lado
  const i = y * grid.w + x;
  return !underBuildings(grid, i) && (dry || ARABLE.has(grid.map.bio[i])) && !(crop ? byStone(grid, i) : grid.ore?.[i]) && !grid.basalt?.[i] && !grid.brook?.[i] && !dryLake(grid, i) && !onCave(grid, x, y, 1) && !onRock(grid, x, y) && !homes(grid).has(i);
}
// Un corral no pide tierra de sembrar: también va en el desierto. En la arena de la playa, no.
export const canPasture = (grid, x, y) => canPlow(grid, x, y, false, grid.map.bio[y * grid.w + x] === B.desert);
// ¿Entra un edificio con el pie en (x, y)? Su dibujo tapa 5 casillas de ancho y 4 de alto.
export function canSettle(grid, x, y) {
  if (nearDen(grid, x, y) || rockIn(grid, x, y, HOUSE_BOX) || waterIn(grid, x, y, HOUSE)) return false;
  const H = homes(grid);
  for (let dy = -3; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) {
    if (!grid.inside(x + dx, y + dy)) continue;
    const i = (y + dy) * grid.w + x + dx;
    if (H.has(i) || grid.farm?.[i] || dryLake(grid, i) || grid.ore?.[i]) return false;
  }
  return true;
}

// ¿Hay una piedra, un hormiguero, una madriguera o un nido donde iría la carpa con su fogata?
const inTheWay = (grid, x, y) => { const H = homes(grid); for (let dy = -2; dy <= 1; dy++) for (let dx = -2; dx <= 2; dx++) { const i = (y + dy) * grid.w + x + dx; if (H.has(i) || grid.ore?.[i]) return true; } return false; };
// Dónde se instala un pueblo: lo más cerca posible de donde llegó su gente, en un claro sin roca, agua ni cuevas donde entre el castillo.
// free: si el lugar está libre (cuando el pueblo ya existe y hay que correrlo).
export function campNear(grid, x, y, reach = 24, free = null) {
  for (const [box, dry] of [[[-6, 6, -7, 5], CASTLE_AIR], [HOUSE_BOX, CASTLE], ...(free ? [] : [[HOUSE_BOX, HOUSE]])]) for (let r = 0; r <= reach; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    const tx = x + dx, ty = y + dy;
    if (grid.passable(tx, ty) && !nearDen(grid, tx, ty) && !inTheWay(grid, tx, ty) && !rockIn(grid, tx, ty, box) && !waterIn(grid, tx, ty, dry) && (!free || free(tx, ty)) && (!r || findPath(grid, x, y, tx, ty, { maxNodes: 3000 }))) return [tx, ty];
  }
  if (free) return null;
  return [x, y];                                                            // pura montaña alrededor: se quedan donde están
}
