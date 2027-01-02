// Qué casillas tapa el dibujo de cada construcción y de su fogata. Es la mitad de la regla «nada encimado»: todo lo que nace, se planta
// o se corre pregunta acá (covered). La otra mitad, que acomoda lo que ya quedó mal, está en no-overlap.js.
// (No importa casi nada a propósito: lo usan trees.js, plant-room.js, flower-room.js y spacing.js, y así no hay ciclos.)
import { fireAside, fireSpot } from './camp-fire.js';
import { penYard } from './pen-yard.js';
import { civicOf, isCivic } from '../data/race-town.js?v=950';

// [x0, x1, y0, y1] en casillas alrededor del pie. Son las medidas del dibujo de verdad (entity-render.js), sin aire de más.
const HOUSE = [-2, 2, -3, 1], TINY = [0, 0, -1, 0], MINE = [-2, 2, -1, 1];
const BOX = { leanto: [-1, 1, -1, 0], camp: [-2, 2, -2, 1], plaza: [-2, 2, -2, 2], well: TINY, pile: TINY, stash: TINY, memorial: TINY, shrine: [-1, 1, -2, 0], igloo: [-1, 1, -2, 0], dome: [-1, 1, -1, 1], antenna: [0, 0, -2, 0], capsule: [0, 0, -1, 0], cradle: [-1, 0, -1, 0], scope: [-1, 1, -2, 0] }, TOMB = [-1, 1, -1, 0];
const DWARF = { home: [-2, 1, -2, 0], forge: [-1, 1, -2, 0], cellar: [-2, 1, -1, 1], stele: [0, 0, -1, 0], gate: [-2, 1, -1, 1], deep1: [-4, 4, -4, 1], bighome: [-2, 1, -2, 0], bigforge: [-1, 1, -2, 0], city: [-4, 4, -4, 1] };   // lo ancho lleva una casilla libre alrededor: una roca o una mata miden más que su casilla y se le metían en el borde
const ELF = { home: [-1, 1, -2, 0], herbs: [-1, 1, -1, 0], glade: [-2, 2, -1, 1], heart: [-2, 2, -3, 0], spring: [-1, 1, -1, 0], bighome: [-1, 1, -2, 0], grove1: [-4, 4, -4, 1], sacred: [-4, 4, -4, 1] };
const ORC = { tent: [-1, 1, -2, 0], pit: [-1, 1, -1, 0], ring: [-2, 2, -1, 1], totem: [-1, 1, -2, 0], bigtent: [-1, 1, -2, 0], smoker: [-1, 1, -1, 0], horde1: [-4, 4, -4, 1], horde: [-4, 4, -4, 1] };
const NEANDER = { shelter: [-1, 1, -2, 0], hearth: [-1, 1, -1, 0] };
const TOWN = { lookout: [-1, 1, -3, 0], guard: [-1, 1, -1, 0], shop: [-1, 1, -2, 0], market: [-1, 1, -2, 0] };   // lo que toda raza hace a su manera (world/race-town.js)
export const drawnBox = st => (st.folk || st.alien) && isCivic(st) ? TOWN[civicOf(st)] : st.folk === 'neander' ? NEANDER[st.hearth ? 'hearth' : 'shelter'] : st.folk === 'elf' ? ELF[st.grove ? 'grove1' : st.kind === 'work' ? st.of : st.heart ? 'heart' : st.kind === 'hut' ? 'home' : st.kind] : st.folk === 'orc' ? ORC[st.horde ? 'horde' : st.kind === 'work' ? st.of : st.totem ? 'totem' : st.kind === 'hut' ? 'tent' : st.kind] : st.folk === 'dwarf' ? DWARF[st.deep ? 'deep1' : st.kind === 'work' ? st.of : st.gate ? 'gate' : st.kind === 'hut' ? 'home' : st.kind] : st.spire || st.of === 'spire1' || st.of === 'skycity' ? [-4, 4, -5, 1] : st.kind === 'melt' ? drawnBox({ kind: st.of, igloo: st.of === 'pod' || st.of === 'bigpod' }) : st.pod ? BOX.igloo : st.capsule ? BOX.capsule : st.look ? drawnBox(st.look) : st.kind === 'ruin' ? drawnBox({ kind: st.was, hall: st.was === 'hall' }) : st.hall ? [-3, 3, -4, 1] : st.kind === 'memorial' && st.rank && st.rank !== 'gov' ? TOMB : st.igloo ? BOX.igloo : st.kind === 'camp' && st.level ? HOUSE : BOX[st.kind] ?? HOUSE;

// ¿Puede asomar un árbol por detrás, en la fila de más atrás? Detrás de un techo alto, sí; detrás de un patio cavado en la tierra, no: no tapa nada.
export const treeBehind = d => !d.fire && d.box[3] - d.box[2] > 3 && !(d.st.deep || d.st.of === 'deep1' || d.st.of === 'city' || d.st.horde || d.st.of === 'horde1' || d.st.of === 'horde');
// Cada dibujo que hay en pie: { e, st, x, y, box }. La fogata del castillo va aparte, con su propio lugar.
export function drawings(grid, w) {
  const out = [];
  for (const e of w.query('Structure', 'Position')) {
    const st = w.get(e, 'Structure'), p = w.get(e, 'Position'), x = Math.floor(p.x), y = Math.floor(p.y);
    if (st.loose || st.cave != null || st.kind === 'dock' || (st.kind === 'ruin' && (st.was === 'dock' || st.wear > 0.72))) continue;                                        // va sobre el agua
    out.push({ e, st, x, y, box: drawnBox(st) });
    if (fireAside(st)) { const [fx, fy] = fireSpot(grid, p, st); out.push({ e, st, fire: true, x: Math.floor(fx), y: Math.floor(fy), box: [Math.floor(fx - 0.9) - Math.floor(fx), Math.floor(fx + 0.9) - Math.floor(fx), -1, 0] }); }
  }
  for (const m of grid.coalMines ?? []) if (m.prog > 0) out.push({ e: `mina${m.id}`, st: { kind: 'mina' }, x: m.x, y: m.y, box: MINE });   // la boca, sus rieles y el montón (coal-mine.js)
  return out;
}
export const eachTile = (grid, d, f) => { for (let y = d.y + d.box[2]; y <= d.y + d.box[3]; y++) for (let x = d.x + d.box[0]; x <= d.x + d.box[1]; x++) if (grid.inside(x, y)) f(y * grid.w + x, y - d.y - d.box[2]); };
// Las dos filas de adelante: un árbol ahí le echa la copa encima al edificio.
export const inFront = d => ({ ...d, box: [d.box[0], d.box[1], d.box[3] + 1, d.box[3] + 2] });
// Las casillas del borde donde ese dibujo no llega: ahí se ve el suelo y entra una cerca. Medido sobre los dibujos (v918): las casas y los talleres de la gente
// miden 3,4 casillas de ancho y el techo no llega a la fila de más atrás (apenas la punta de alguna chimenea); la torre de vigía sí llega, pero es angosta.
const bare = (d, dx, dy) => (d.fire || d.st.folk || d.st.alien || d.st.look ? false : d.box === HOUSE ? ((d.st.was ?? d.st.kind) === 'lookout' ? Math.abs(dx) === 2 : dy === -3) : !!d.st.hall && Math.abs(dx) === 3 && dy < -2);
export function refreshCovered(grid, list) {
  const set = new Set(), front = new Set(), solid = new Map();
  for (const d of list) for (let dy = d.box[2]; dy <= d.box[3]; dy++) for (let dx = d.box[0]; dx <= d.box[1]; dx++) if (grid.inside(d.x + dx, d.y + dy) && !bare(d, dx, dy)) solid.set((d.y + dy) * grid.w + d.x + dx, d.st);
  grid.drawnSolid = solid;
  for (const d of list) { eachTile(grid, d, i => set.add(i)); if (d.st.kind !== 'stash' || d.st.capsule || d.st.gate || d.st.totem || d.st.heart || d.st.hearth) eachTile(grid, inFront(d), i => front.add(i)); }
  grid.roofs = list.filter(d => !d.fire && !fireAside(d.st)).map(d => [d.x + d.box[0], d.x + d.box[1], d.y + d.box[2], d.y + d.box[3]]);   // para la fogata del castillo (camp-fire.js)
  grid.drawnOver = set; grid.drawnFront = front;
}
// ¿El dibujo de una construcción tapa esta casilla?
export const covered = (grid, i) => !!grid.drawnOver?.has(i);
// Lo que se ve dibujado en esta casilla (su Structure), o null si ahí el dibujo no llega. Es la cuenta de las cercas y los muros: lo demás deja libre todo el recuadro (covered).
export const drawnAt = (grid, i) => grid.drawnSolid?.get(i) ?? null;
// ¿Un nido con el centro en (x, y) quedaría metido debajo de una carpa, una casa o un fuego? Mide poco más de una casilla.
export const nestCovered = (grid, x, y) => [-0.6, 0, 0.6].some(a => [-0.6, 0, 0.3].some(b => covered(grid, Math.floor(y + b) * grid.w + Math.floor(x + a))));
// ¿Un árbol acá taparía una construcción o la cerca de un corral, por estar debajo o justo adelante?
export const hidesHome = (grid, i) => covered(grid, i) || !!grid.drawnFront?.has(i) || !!penYard(grid)?.has(i);
// ¿Hay acá algo macizo, que un yuyo de la casilla de al lado no puede pisar? Tronco, tocón, piedra, mata o edificio.
export const solidAt = (grid, i) => !!(grid.tree[i] || grid.treeCutUntil?.[i] > (grid.tickNow ?? 0) || grid.ore?.[i] || grid.bush[i] || covered(grid, i));
