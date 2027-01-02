// Los objetos ocupan lugar: nadie camina a través de un árbol, una piedra, una mata, un hormiguero, el pozo, una casa o el
// paredón de una cueva. Cada cosa tiene su huella en el suelo, donde de verdad se apoya su dibujo: una elipse (tronco, piedra)
// o un rectángulo (casa, cueva). Se compara con los pies de cada uno, no con su cuerpo: por detrás de un árbol se pasa.
// · El camino (ai/pathfinding.js) paga de más por esas casillas (solidCost) y por eso las rodea.
// · Al andar, el cuerpo se desliza por el borde de la huella hacia el lado que le conviene (slide).
// · grid.passable no cambia: ninguna huella encierra a nadie ni deja a un animal sin camino. Si alguien queda trabado un rato
//   contra algo, lo cruza (st.ghost), y el que aparece adentro (lo soltaron ahí, creció un árbol) sale caminando.
import { civicOf, isCivic } from '../data/race-town.js?v=940';
import { onesOf } from './kinds.js';
import { isTermite } from './savanna.js';
import { hash } from '../core/rng.js';
import { PLANTS } from '../data/harvest.js';
import { grade, onWall, openWay } from './height.js';
import { groundVia } from './ground-path.js';
import { cartSpot, fireAside } from './camp-fire.js';
import { ringOf } from './fire-ring.js';
import { ROT_TICKS, treeAt } from './trees.js';
import { bedsOf } from './beds.js';
import { FARM } from './farm.js';
import { BUILD } from './build.js';
import { burntStage } from './cactus-fire.js?v=940';

export const FEET = 0.35;                                                       // los pies de los animales grandes se dibujan un poco más abajo que su Position
export const CACTUS = new Set(PLANTS.map(p => (p?.id === 'nopal' || p?.id === 'barrel' ? p.herb : 0)).filter(Boolean));   // las espinas no se atraviesan
const SPINY = Uint8Array.from({ length: 256 }, (_, h) => +CACTUS.has(h));
const treeJit = (x, y) => (hash(x, y, 77) - 0.5) * 5 / 16;                // el mismo corrimiento con que se dibuja cada árbol
const ell = (k, x, y, rx, ry) => ({ k, x, y, rx, ry });
const box = (k, x0, y0, x1, y1, e = null) => ({ k, box: 1, x0, y0, x1, y1, x: (x0 + x1) / 2, y: (y0 + y1) / 2, rx: (x1 - x0) / 2, ry: (y1 - y0) / 2, e });

// Las huellas de lo que ocupa una sola casilla (salen de la grilla: valen al instante cuando talan, pican o crece algo).
// La de un tronco y la de una mata dependen solo de la casilla: se arman una vez (a cada paso de cada uno se preguntan nueve casillas). Nadie las modifica.
const TREES = new Map(), BUSHES = new Map();
const treeEll = (x, y) => { const k = y * 4096 + x; let s = TREES.get(k); if (!s) TREES.set(k, s = Object.freeze(ell('tree', x + 0.5 + treeJit(x, y), y + 0.9, 0.17, 0.13))); return s; };
const bushEll = (x, y) => { const k = y * 4096 + x; let s = BUSHES.get(k); if (!s) BUSHES.set(k, s = Object.freeze(ell('bush', x + 0.5, y + 0.72, 0.3, 0.14))); return s; };
const fallenAt = (grid, i) => { const left = (grid.treeCutUntil?.[i] ?? 0) - (grid.tickNow ?? 0); return left > 0 && !grid.farm?.[i] && !grid.blocked?.[i] && burntStage(grid, i, left) === 'down'; };
// Dónde hay un espantapájaros: en algunas casillas del medio del campo. El dibujo (render/farms.js) pregunta lo mismo.
const tilled = (grid, x, y) => grid.inside(x, y) && grid.farm[y * grid.w + x] >= FARM.TILLED;
export const scarecrowAt = (grid, x, y) => hash(x, y, 71) < 0.05 && tilled(grid, x - 1, y) && tilled(grid, x + 1, y) && tilled(grid, x, y - 1) && tilled(grid, x, y + 1);
// El ancho de las vasijas y los ladrillos guardados al pie del campamento o del almacén, en casillas (igual que render/pots.js).
const potsWide = I => { const n = I?.pot ?? 0, r = I?.rawpot ?? 0, b = I?.brick ?? 0; return n + r + b ? Math.min(26, (b ? 10 : 0) + Math.min(4, n) * 6.5 + Math.min(3, r) * 6) / 16 : 0; };
export function tileShape(grid, x, y) {
  if (!grid.inside(x, y)) return null;
  const i = y * grid.w + x;
  if (grid.tree[i]) return treeEll(x, y);
  if (grid.ore?.[i]) {                                                    // igual que en render/ores.js
    const s = grid.map.seed ?? 1, ox = Math.round((hash(x, y, s + 78) - 0.5) * 6), oy = Math.round((hash(x, y, s + 80) - 0.5) * 7);
    return ell('ore', x + 0.5 + ox / 16, y + 0.68 + oy / 16, 0.46, 0.26);
  }
  if (grid.mojones?.has(i)) return ell('stone', x + 0.5, y + 0.78, 0.3, 0.12);   // el mojón de una veta (claims.js)
  if (grid.herb && SPINY[grid.herb[i]]) return ell('cactus', x + 0.5 + Math.round((hash(x, y, (grid.map.seed ?? 0) + 962) - 0.5) * 6) / 16, y + 0.82, 0.3, 0.13);   // corrido como en render/herbs.js
  if (grid.bush[i]) return grid.grassMax(i) === 0 ? null : bushEll(x, y);
  if (grid.snag?.[i] && fallenAt(grid, i)) {                              // el tronco quemado que ya cayó (render/plants.js: fallenSnagFrame)
    const sag = treeAt(grid, i)?.[0] === 'saguaro', v = Math.floor(hash(x, y, 61) * 5); if (!sag && v > 2) return null;   // ya es ceniza
    return ell('log', x + 0.5 + treeJit(x, y), y + 0.62 + hash(x, y, 63) * 0.3 + 0.03, sag || !v ? 0.72 : v === 1 ? 0.48 : 0.24, 0.12);
  }
  if (grid.built?.[i] === BUILD.TROUGH || grid.built?.[i] === BUILD.MANGER) return ell('trough', x + 0.5, y + 0.7, 0.42, 0.13);   // el bebedero y el comedero
  if (grid.farm?.[i] >= FARM.SOWN && scarecrowAt(grid, x, y)) return ell('pole', x + 0.5, y + 0.7, 0.12, 0.07);
  if (grid.treeCutUntil?.[i] && !grid.farm[i] && !grid.blocked[i] && grid.treeCutUntil[i] - (grid.tickNow ?? 0) > ROT_TICKS && !(grid.snag?.[i] && burntStage(grid, i, grid.treeCutUntil[i] - (grid.tickNow ?? 0)) !== 'up')) return ell('stump', x + 0.5 + treeJit(x, y), y + 0.88, 0.17, 0.12);
  return null;
}

const remains = (L, p, e) => { const big = L.deep || L.horde || L.grove || L.spire, r = big ? 2.2 : 1.05; return { k: 'house', box: true, x0: p.x - r, y0: p.y - 0.4, x1: p.x + r, y1: p.y + 0.6, e }; };   // lo que dejó otra raza, mientras sigue en pie
// Lo que ocupa varias casillas o no está en la grilla: construcciones, cuevas, oseras y hormigueros. Se rearma si algo cambió.
const SOIL = new Set(['den', 'mound', 'anthill', 'nest']);                 // lo que un mutante pisa y rompe, sin rodearlo (world/trampled.js)
export const crushes = (s, crush) => !!crush && SOIL.has(s.k);
function bigShapes(grid, w) {
  const now = grid.tickNow ?? 0, n = (grid.buildVersion ?? 0) * 4096 + (grid.anthills?.length ?? 0) * 64 + (grid.swallowNests?.length ?? 0) * 16 + (grid.caves?.length ?? 0) + (grid.bearDens?.length ?? 0) * 7 + (grid.coalMines?.length ?? 0) * 1e6 + (grid.burrows?.length ?? 0) * 1e8 + (grid.wrecks?.length ?? 0) * 1e10, C = grid._solid;
  if (C && C.w === w && C.n === n && now >= C.at && now - C.at < 40) return C;
  const at = new Map(), cost = new Map(), hard = new Map();
  const add = (s, free = null) => {
    for (let ty = Math.floor(s.y0 ?? s.y - s.ry) - 1; ty <= Math.floor(s.y1 ?? s.y + s.ry) + 1; ty++) for (let tx = Math.floor(s.x0 ?? s.x - s.rx) - 1; tx <= Math.floor(s.x1 ?? s.x + s.rx) + 1; tx++) {
      const i = ty * grid.w + tx; let l = at.get(i); if (!l) at.set(i, l = []); l.push(s);
      // para el camino: la casilla cuesta si quien pasa por su centro pisa la huella
      const px = tx + 0.5, py = ty + 0.5 + FEET, thin = s.k === 'cart' || s.k === 'pots' ? 0.3 : 0, hit = s.box ? px > s.x0 - thin / 2 && px < s.x1 + thin / 2 && py > s.y0 - thin && py < s.y1 + thin : ((px - s.x) / (s.rx + 0.15)) ** 2 + ((py - s.y) / (s.ry + 0.1)) ** 2 < 1;
      if (hit && !(free && tx === free[0] && ty === free[1])) { const v = s.soft ? 1.5 : s.box ? 14 : 4; cost.set(i, Math.max(cost.get(i) ?? 0, v)); if (!SOIL.has(s.k)) hard.set(i, Math.max(hard.get(i) ?? 0, v)); }
    }
  };
  const fire = (st, p) => { const r = ringOf(grid, st, p); return ell('fire', r?.x ?? p.x, r?.y ?? p.y + 0.6, (r?.rx ?? 0.78) - 0.1, (r?.ry ?? 0.34) - 0.05); };   // donde se dibuja la ronda de piedras (fire-ring.js); sin r, un asador a medio hacer
  if (w) for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position');
    if (st.loose || st.cave != null) continue;                                                // va a la rastra (orc-folk.js)
    if (st.kind === 'ruin') { if (grid.blocked[Math.floor(p.y) * grid.w + Math.floor(p.x)]) add(st.look ? remains(st.look, p, e) : st.was === 'well' ? ell('well', p.x, p.y + 0.05, 0.55, 0.42) : st.was === 'hall' ? box('house', p.x - 2.8, p.y - 1.2, p.x + 2.8, p.y + 1.15, e) : box('house', p.x - 1.62, p.y - 1.05, p.x + 1.62, p.y + 0.82, e)); }   // los escombros se pisan
    else if (st.hall) add(box('house', p.x - 2.8, p.y - 1.2, p.x + 2.8, p.y + 1.15, e));
    else if ((st.folk || st.alien) && isCivic(st)) { const k = civicOf(st); add(k === 'market' ? box('house', p.x - 1.3, p.y + 0.5, p.x + 1.3, p.y + 0.8, e) : k === 'lookout' ? box('house', p.x - 0.85, p.y - 0.3, p.x + 0.85, p.y + 0.6, e) : k === 'guard' ? ell('pile', p.x, p.y + 0.3, 1.15, 0.36) : box('house', p.x - 1.2, p.y - 0.4, p.x + 1.2, p.y + 0.55, e)); }   // torre, defensa, taller y mercado de cada raza; del mercado, solo el mostrador
    else if (st.folk === 'elf') { const k = st.kind === 'work' ? st.of : st.heart ? 'heart' : st.kind; if (k !== 'glade') add(k === 'heart' ? ell('pile', p.x, p.y + 0.35, 0.85, 0.36) : k === 'herbs' || k === 'spring' ? ell('pile', p.x, p.y + 0.3, 1.05, 0.4) : ell('igloo', p.x, p.y + 0.3, 1.15, 0.5)); if (st.grove > 1) for (const s of [-1, 1]) add(ell('pile', p.x + s * 2.45, p.y + 0.2, 0.5, 0.25)); }   // lo de los elfos: al claro se entra
    else if (st.folk === 'neander') add(st.hearth ? fire(st, p) : box('house', p.x - 1.15, p.y - 0.35, p.x + 1.15, p.y + 0.6, e));   // el hogar y el refugio de los neandertales
    else if (st.folk === 'orc') { const k = st.kind === 'work' ? st.of : st.totem ? 'totem' : st.kind; if (k !== 'ring') add(k === 'totem' ? ell('pile', p.x, p.y + 0.4, 0.4, 0.2) : k === 'pit' ? fire(st, p) : k === 'smoker' ? ell('pile', p.x, p.y + 0.35, 0.8, 0.3) : st.horde || k === 'horde1' || k === 'horde' ? box('house', p.x - (st.horde > 1 || k === 'horde' ? (st.horde > 2 || k === 'horde' ? 3.4 : 2.6) : 1.85), p.y - 0.5, p.x + (st.horde > 1 || k === 'horde' ? (st.horde > 2 || k === 'horde' ? 3.4 : 2.6) : 1.85), p.y + 0.72, e) : box('house', p.x - 1.05, p.y - 0.3, p.x + 1.05, p.y + 0.6, e)); }   // lo de los orcos: al círculo se entra
    else if (st.deep || st.of === 'deep1' || st.of === 'city') add(box('house', p.x - 3.05, p.y - 3.3, p.x + 3.05, p.y + 0.55, e));   // la ciudad de los enanos: se entra por adelante
    else if (st.folk) { const k = st.kind === 'work' ? (st.of === 'bigforge' ? 'forge' : st.of) : st.gate ? 'gate' : st.kind; add(k === 'stele' ? ell('pile', p.x, p.y + 0.4, 0.4, 0.2) : k === 'forge' ? box('house', p.x - 1.05, p.y - 0.5, p.x + 1.1, p.y + 0.5, e) : k === 'cellar' ? box('house', p.x - 1.35, p.y - 0.45, p.x + 1.35, p.y + 1.1, e) : box('house', p.x - 1.35, p.y - 0.55, p.x + 1.35, p.y + 0.72, e)); }   // lo de los enanos
    else if (st.alien) { const k = st.kind === 'melt' ? st.of : st.spire ? 'spire1' : st.pod ? 'pod' : st.kind; add(k === 'scope' ? ell('igloo', p.x, p.y + 0.35, 0.95, 0.56) : k === 'spire1' || k === 'skycity' ? ell('igloo', p.x, p.y + 0.35, 1.19, 0.69) : k === 'pod' || k === 'bigpod' ? ell('igloo', p.x, p.y + 0.35, 1.05, 0.62) : k === 'dome' ? ell('igloo', p.x, p.y + 0.35, 1.25, 0.74) : ell('pile', p.x, p.y + 0.35, 0.45, 0.3)); const L = Math.max(st.spire ?? 0, st.of === 'skycity' ? 3 : 0, st.up?.of === 'spire3' ? 3 : st.up?.of === 'spire2' ? 2 : 0); if (L > 1) for (const s of [-1, 1]) { add(ell('igloo', p.x + s * 2.6, p.y + 0.35, 1.03, 0.6)); if (L > 2) add(ell('igloo', p.x + s * 1.63, p.y - 0.78, 0.75, 0.44)); } }   // lo de los aliens: la torre, sus jardines y sus casas de vidrio (render/alien-city.js)
    else if (st.kind === 'pile' || st.kind === 'stash') add(ell('pile', p.x, p.y + 0.1, 0.42, 0.34));
    else if (st.kind === 'leanto') add(ell('pile', p.x, p.y + 0.14, 1.15, 0.28));
    else if (st.kind === 'well') add(ell('well', p.x, p.y + 0.05, 0.55, 0.42));
    else if (st.igloo || st.kind === 'igloo') add(ell('igloo', p.x, p.y + 0.3, 1.25, 0.72));
    else if (st.kind === 'shrine') add(st.lv > 2 ? box('house', p.x - 1.2, p.y - 0.5, p.x + 1.2, p.y + 0.45, e) : ell('memorial', p.x, p.y + 0.3, 0.75, 0.26));
    else if (st.kind === 'memorial') add(ell('memorial', p.x, p.y + 0.4, st.rank && st.rank !== 'gov' ? 0.45 : 0.25, 0.14));
    else if (st.kind === 'plaza') add(fire(st, p));
    else if (st.kind === 'market') add(box('house', p.x - 1.35, p.y + 0.58, p.x + 1.35, p.y + 0.84, e));   // solo el mostrador: atrás se para el que atiende
    else if (st.kind !== 'dock') add(box('house', p.x - 1.62, p.y - 1.05, p.x + 1.62, p.y + 0.82, e));
    if (st.merchantUntil > now && (st.hall || st.kind === 'camp' || st.kind === 'storage' || st.kind === 'market')) {   // la carreta del mercader, al costado (render/entity-render.js)
      const [X, Y] = cartSpot(grid, st, p); add(box('cart', X + 0.3, Y - 0.5, X + 2.3, Y - 0.08, e));
    }
    if ((st.kind === 'camp' && !st.hall) || st.kind === 'storage') { const W = potsWide(w.get(e, 'Inventory')?.items); if (W) { const X = p.x + (st.kind === 'camp' && !st.level ? 0.25 : -1.56); add(box('pots', X, p.y + 0.8, X + W, p.y + 1.1, e)); } }
    if (fireAside(st)) add(fire(st, p));
  }
  if (w) for (const e of w.query('Boat', 'Position')) if (w.get(e, 'Boat').ashore) { const p = w.get(e, 'Position'); add(ell('igloo', p.x, p.y + 0.3, 0.9, 0.22)); }   // el bote de cuero, subido al hielo
  for (const c of grid.caves ?? []) add(box('cave', c.x - 1.8, c.y - 1.5, c.x + 2.8, c.y + 0.9), [c.x, c.y]);
  for (const o of grid.wrecks ?? []) add(o.k === 'madre' ? ell('crag', o.x, o.y - 0.2, 2.9, 0.75) : ell('crag', o.x, o.y - 0.05, 1.05, 0.3));   // los restos de la nave nodriza (ship-harm.js)
  for (const m of grid.coalMines ?? []) add(box('cave', m.x - 0.7, m.y - 1, m.x + 1.7, m.y + 0.9), [m.x, m.y]);
  for (const o of grid.bearDens ?? []) if (o.cave == null) add(box('den', o.x - 0.6, o.y - 0.3, o.x + 1.6, o.y + 0.85), [o.x, o.y]);
  for (const b of grid.burrows ?? []) if (!b.gone && b.sp !== 'mouse') { const k = b.sp === 'fox' || (b.was ?? b.sp) === 'aardvark' ? 1.45 : 1; add(ell('mound', b.x + 0.5, b.y + 0.69 - 0.38 * k, 0.62 * k, 0.24 * k)); }   // el lomo de atrás de la boca: por adelante se entra y se sale
  // Los nidos del suelo: el dueño y el que va a buscar algo ahí entran (soft); los demás les dan la vuelta.
  for (const b of bedsOf(grid, now)) if (b.kind === 'ape' || b.kind === 'sow') add({ ...ell('nest', b.x, b.y, 0.55, 0.22), soft: b.kind === 'ape' ? ['gorilla'] : ['boar', 'pig'] });
  if (w) for (const e of w.query('Egg', 'Position')) { const p = w.get(e, 'Position'); add({ ...ell('nest', p.x, p.y - 0.04, 0.2, 0.09), soft: [w.get(e, 'Egg').species] }); }
  for (const c of onesOf(grid, 'duck')) if (!c.gone && c.k === 'duck' && c.eggs > 0 && c.nx != null) add({ ...ell('nest', c.nx, c.ny, 0.22, 0.1), soft: ['duck'] });
  for (const n of grid.swallowNests ?? []) if (n.on === 'rock' && !n.gone) add(ell('crag', n.x, n.y - 0.12, 0.55, 0.22));
  for (const a of grid.anthills ?? []) if (!a.dead) add(isTermite(grid, a) ? ell('anthill', a.x + 0.5, a.y + 0.7, 0.42, 0.2) : ell('anthill', a.x + 0.56, a.y + 0.72, 0.3, 0.15));
  Object.defineProperty(grid, '_solid', { value: { w, n, at: now, map: at, cost, hard }, writable: true, configurable: true, enumerable: false });
  return grid._solid;
}

// Cuánto más cuesta pasar por una casilla ocupada. Una función por búsqueda (así no se rearma nada en el medio).
export function solidCost(grid, crush = false) {
  if (!grid.tree || !grid.bush || !grid.inside) return null;             // (los barcos usan otra grilla)
  const S = bigShapes(grid, grid._cw), big = crush ? S.hard : S.cost;
  return i => (big.get(i) ?? 0) + (grid.ore?.[i] ? 4 : grid.tree[i] || grid.bush[i] || CACTUS.has(grid.herb?.[i]) || (grid.snag?.[i] && fallenAt(grid, i)) ? 1.2 : 0);
}

const small = [];
function around(grid, w, x, y) {                                          // las huellas que puede tocar alguien con los pies en (x, y)
  const tx = Math.floor(x), ty = Math.floor(y), big = bigShapes(grid, w).map.get(ty * grid.w + tx);
  small.length = 0;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const s = tileShape(grid, tx + dx, ty + dy); if (s) small.push(s); }
  if (big) for (const s of big) small.push(s);
  return small;
}
// Lo que se le suma a la huella por el ancho del que pasa. Un tronco es angosto: a su lado, el flanco queda adelante o atrás.
const wide = (s, r) => (s.k === 'tree' || s.k === 'stump' || s.k === 'bush' || s.k === 'cactus' ? Math.min(r, 0.2) : r);
const mouth = (s, x, y) => (s.k === 'cave' || s.k === 'den') && Math.abs(x - s.x) < 0.65 && y > s.y1 - 0.75;   // por la boca se entra
function within(s, x, y, r) {
  const a = wide(s, r), b = Math.min(a * 0.6, 0.16);
  if (s.box) return x > s.x0 - a && x < s.x1 + a && y > s.y0 - b && y < s.y1 + b && !mouth(s, x, y);
  return ((x - s.x) / (s.rx + a)) ** 2 + ((y - s.y) / (s.ry + b)) ** 2 < 1;
}
export const covers = within;
// El punto del borde más cercano y hacia dónde es afuera.
function edge(s, x, y, r) {
  const a = wide(s, r), b = Math.min(a * 0.6, 0.16);
  if (s.box) {
    const L = x - (s.x0 - a), R = s.x1 + a - x, T = y - (s.y0 - b), D = s.y1 + b - y, m = Math.min(L, R, T, D);
    return m === D ? [x, s.y1 + b, 0, 1] : m === L ? [s.x0 - a, y, -1, 0] : m === R ? [s.x1 + a, y, 1, 0] : [x, s.y0 - b, 0, -1];
  }
  const rx = s.rx + a, ry = s.ry + b;
  let ux = (x - s.x) / rx, uy = (y - s.y) / ry, d = Math.hypot(ux, uy);
  if (d < 1e-4) { ux = 0; uy = 1; d = 1; }
  ux /= d; uy /= d;
  const nx = ux / rx, ny = uy / ry, n = Math.hypot(nx, ny);
  return [s.x + ux * rx, s.y + uy * ry, nx / n, ny / n];
}
const idOf = s => Math.round(s.x * 8) * 100003 + Math.round(s.y * 8);

// ¿Está libre ese lugar para pararse? (pies en x, y)
// La primera huella que toca, o null. Es lo que más se pregunta (cada ser, en cada paso, y casi siempre no toca nada): mira solo las casillas vecinas desde
// las que una huella puede llegar hasta ahí. Lo que ocupa una casilla (tileShape) se sale de ella, como mucho, 0,38 hacia los costados y 0,16 hacia abajo, y
// por arriba empieza en 0,2. Una huella nueva que se salga más tiene que agrandar estos números.
export function touching(grid, w, x, y, r = 0) {
  const tx = Math.floor(x), ty = Math.floor(y), fx = x - tx, fy = y - ty, b = Math.min(r * 0.6, 0.16);
  const x0 = fx - r < 0.4 ? -1 : 0, x1 = fx + r > 0.6 ? 1 : 0, y0 = fy - b < 0.2 ? -1 : 0, y1 = fy + b > 1.15 ? 1 : 0;
  for (let dy = y0; dy <= y1; dy++) for (let dx = x0; dx <= x1; dx++) { const s = tileShape(grid, tx + dx, ty + dy); if (s && within(s, x, y, r)) return s; }
  const big = bigShapes(grid, w).map.get(ty * grid.w + tx);
  if (big) for (const s of big) if (within(s, x, y, r)) return s;
  return null;
}
export const freeAt = (grid, w, x, y, r = 0.15) => !touching(grid, w, x, y, r);

const out = { x: 0, y: 0, hit: null };
// Un paso de (x0, y0) a (x1, y1), con los pies ya sumados: devuelve dónde queda de verdad. st: lo que recuerda el cuerpo (de qué
// lado viene rodeando, cuánto lleva pegado). skip(s): cosas a las que va a propósito (la puerta de su casa, el tronco que trepa).
export function slide(grid, w, st, x0, y0, x1, y1, r, tick, skip = null, hold = 60) {
  out.x = x1; out.y = y1; out.hit = null;
  const step = Math.hypot(x1 - x0, y1 - y0), g = st.sol;
  if (!touching(grid, w, x1, y1, r)) { if (g?.ghost) st.sol = null; return out; }   // no toca nada: lo de casi siempre
  let inGhost = false;
  for (let pass = 0; pass < 2 && (!pass || out.hit); pass++) for (const s of around(grid, w, out.x, out.y)) {
    if (!within(s, out.x, out.y, r) || skip?.(s)) continue;
    const id = idOf(s);
    if (step > 0 && (g?.ghost || tick < (st.freeTill ?? 0))) { inGhost = true; continue; }
    out.hit = s;
    const [ex, ey, nx, ny] = edge(s, out.x, out.y, r);
    if (within(s, x0, y0, r * 0.7) && Math.hypot(ex - x0, ey - y0) > Math.max(step * 0.5, 1e-4)) {   // ya estaba adentro: sale caminando, sin saltos. Si ya llegó al borde, sigue abajo y rodea
      const far = Math.hypot(ex - x0, ey - y0), v = Math.min(far, Math.max(step, 0.035)); out.x = x0 + (ex - x0) / far * v; out.y = y0 + (ey - y0) / far * v;   // se mide desde donde estaba: medido desde el punto corregido daba 0 en la segunda vuelta y no se movía nunca más
      continue;
    }
    let S = st.sol; if (!S || tick - S.at > 8) S = st.sol = { id, n: 0, at: tick, side: 0, ghost: false };
    if (S.id !== id) { S.id = id; S.side = 0; }                           // pasó de una cosa a otra (entre dos piedras): lo que lleva trabado se sigue contando
    if (S.at !== tick) S.n++; S.at = tick;
    if (S.n > hold) { S.ghost = true; inGhost = true; out.x = x1; out.y = y1; continue; }   // trabado: pasa
    // rodea: por el borde, hacia el lado que lo acerca a donde iba (y sigue por ese lado hasta soltarse)
    const tx = -ny, ty = nx, along = (x1 - x0) * tx + (y1 - y0) * ty;
    if (!S.side) S.side = Math.abs(along) > step * 0.05 ? Math.sign(along) : ((id & 1) ? 1 : -1);
    const go = Math.max(0, step * 0.95 - Math.hypot(ex - x0, ey - y0) * 0.5);
    out.x = ex + tx * S.side * go; out.y = ey + ty * S.side * go;
    if (within(s, out.x, out.y, r)) { const q = edge(s, out.x, out.y, r); out.x = q[0]; out.y = q[1]; }
  }
  if (g?.ghost && !inGhost) st.sol = null;                        // ya salió del otro lado
  return out;
}

// Dónde se para alguien en una casilla con algo: adelante del tronco, la piedra o la mata, no encima. En Position.
export function spotBeside(grid, x, y, ox, oy) {
  const s = tileShape(grid, x, y);
  if (!s) return null;
  return [Math.min(0.95, Math.max(0.05, ox)), Math.min(0.96, Math.max(oy, s.y + s.ry + 0.14 - FEET - y))];
}

// ---- las criaturas chicas (patos, ranas, monos, jaguares...): cada una camina con su propio código; esto corrige su paso ----
const R = { camazotz: 0.5, polar: 0.28, seal: 0.2, leopard: 0.26, seaotter: 0.15, kraken: 1, axolotl: 0.06, octopus: 0.08, urchin: 0.05, clam: 0.04, penguin: 0.09, parrot: 0.08, toucan: 0.08, sloth: 0.14, duck: 0.12, frog: 0.05, heron: 0.12, tortoise: 0.14, turtle: 0.16, anteater: 0.25, scorpion: 0.06, chameleon: 0.07, lizard: 0.05, fairy: 0.05, squirrel: 0.06, hedgehog: 0.1, mole: 0.07, crab: 0.08, monkey: 0.12, jaguar: 0.28, caiman: 0.3, owl: 0.08, eagle: 0.12, vulture: 0.15, swallow: 0.05 };
const CLIMBS = new Set(['monkey', 'fairy', 'squirrel', 'sloth', 'parrot', 'toucan', 'jaguar', 'owl', 'swallow']);
// En un nido del suelo entra el dueño, y también el que va justo ahí. Al que está quieto no se lo corre.
export const nestOk = (s, id, still, gx, gy) => !!s.soft && (still || s.soft.includes(id) || (gx != null && Math.hypot(gx - s.x, (gy - s.y) * 1.5) < 0.8));
export const walker = c => R[c.k] != null && !c.gone && !c.deep && !c.stroke && !c.away && !(c.z > 0.12) && c.cp == null && !c.climb && !c.nest?.on;
// Los paredones (height.js). Muchas van derecho a donde quieren: si en el medio hay uno, busca la vuelta por las cuestas y la sigue
// (c.round) hasta pasarlo. Si no hay forma, después de un rato lo baja como puede.
const NO_WALL = new Set(['parrot', 'fairy', 'toucan', 'owl', 'eagle', 'vulture', 'swallow', 'heron']);
export const onFoot = c => walker(c) && !NO_WALL.has(c.k);
function critterWall(grid, c, x0, y0, tick) {
  if (NO_WALL.has(c.k)) return false;
  const step = Math.hypot(c.x - x0, c.y - y0), v = c.via?.[0], gx = v ? v[0] : c.tx, gy = v ? v[1] : c.ty, H = grid.height;
  if (!H || step < 1e-5 || step > 0.6 || tick < (c.wallFree ?? 0)) return false;
  let r = c.round;
  if (r && (gx == null || Math.hypot(gx - r.gx, gy - r.gy) > 1.2 || tick - r.at > 20)) r = c.round = null;    // cambió de idea
  if (!r) {
    if (onWall(grid, x0, y0) || openWay(grid, x0, y0, c.x, c.y)) return false;
    const way = gx != null && grid.passable(Math.floor(gx), Math.floor(gy), false) && tick >= (c.wallAsk ?? 0) ? groundVia(grid, x0, y0, gx, gy, 2500) : null;
    if (!way?.length) {                                                   // no hay por dónde: se queda del lado de acá
      if (way === null) c.wallAsk = tick + 25;
      c.x = x0; c.y = y0; c.wallN = (c.wallN ?? 0) + 1;
      if (c.wallN > 60) { c.wallN = 0; c.wallFree = tick + 60; (grid.eth ??= {}).paredonCruzado = (grid.eth.paredonCruzado ?? 0) + 1; }
      return true;
    }
    r = c.round = { gx, gy, at: tick, way }; (grid.eth ??= {}).rodeo = (grid.eth.rodeo ?? 0) + 1;
  }
  r.at = tick; c.wallN = 0;
  const [px, py] = r.way[0], dx = px - x0, dy = py - y0, d = Math.hypot(dx, dy) || 1, i = Math.floor(y0) * grid.w + Math.floor(x0), g = grade(grid, i, dx / d, dy / d), k = Math.min(d, step * (g > 0.3 ? 1 - 0.45 * g : 1));
  c.x = x0 + dx / d * k; c.y = y0 + dy / d * k;
  if (Math.abs(dx) > 0.05) c.face = dx > 0 ? 1 : -1;
  if (d - k < 0.03) { r.way.shift(); if (!r.way.length) c.round = null; }
  return true;
}
export function critterSolid(grid, w, c, x0, y0, tick) {
  if (!walker(c) || c.out || (c.young && c.mom && c.mom.carry)) return;
  if (critterWall(grid, c, x0, y0, tick)) return;
  const dx = c.x - x0, dy = c.y - y0, step = Math.hypot(dx, dy);
  if (step > 0.6) return;                                                 // lo soltaron en otro lado, o voló
  const v = c.via?.[0], gx = v ? v[0] : c.tx, gy = v ? v[1] : c.ty;
  // el que trepa llega al tronco; la tortuga duerme debajo de la mata
  const skip = s => crushes(s, c.k === 'kraken') || nestOk(s, c.k, step < 1e-4, gx, gy) || (s.k === 'tree' && CLIMBS.has(c.k) && gx != null && Math.hypot(gx - s.x, gy - s.y) < 0.35) || (s.k === 'bush' && (c.k === 'tortoise' || c.k === 'frog'))
    || (step < 1e-4 && (s.box || s.k === 'tree') && CLIMBS.has(c.k));
  const q = slide(grid, w, c, x0, y0, c.x, c.y, R[c.k] * (c.young ? 0.6 : 1), tick, skip, 90);
  if (!q.hit) return;
  if (!grid.passable(Math.floor(q.x), Math.floor(q.y), false) && grid.passable(Math.floor(x0), Math.floor(y0), false)) return;   // no lo empuja al agua
  c.x = q.x; c.y = q.y;
  // iba justo a un punto ocupado (el hormiguero, una piedra a la orilla): le alcanza con llegar al borde
  if (gx != null && within(q.hit, gx, gy, R[c.k])) {
    const [ex, ey, nx, ny] = edge(q.hit, c.x, c.y, R[c.k]), ax = ex + nx * 0.03, ay = ey + ny * 0.03;
    if (!grid.passable(Math.floor(ax), Math.floor(ay), false)) return;
    if (v) { v[0] = ax; v[1] = ay; } else { c.tx = ax; c.ty = ay; }
  }
}
