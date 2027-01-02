// ¿Entra una construcción nueva sin encimarse con nada? Es la única cuenta que lo dice, y por acá pasan todos: la gente (canHut, housing.js), las razas (clearing,
// alien-folk.js), los iglús, la plaza y quien juega (crowded, raise-works.js). Mira el dibujo entero, no el pie, contra tres cosas:
// · lo que ya está en pie o a medio hacer, de cualquier pueblo; · las obras que alguien marcó y todavía no empezó; · las casas cavadas y los nidos de los animales.
// hasta la v655 cada uno miraba lo suyo: las razas no veían las obras marcadas de la gente, y una casa podía caer sobre el patio hondo de los enanos.
import { BUILD, bigKind } from './build.js';
import { drawings, drawnBox, eachTile } from './drawn-room.js';
import { onDen } from './on-den.js';
import { KEPT } from './kept.js?v=944';

export const HOUSE_ART = drawnBox({ kind: 'hut' });
export const plannedBox = kind => drawnBox({ kind: kind === BUILD.PLAZA ? 'plaza' : 'hut', hall: kind === BUILD.CASTLE });
const siteBox = d => ((d.st.kind === 'stash' && !d.st.folk && !d.st.alien) || (d.st.kind === 'camp' && !d.st.snug) ? drawnBox({ hall: true }) : d.box);   // el campamento crece y la fogata se corre al costado: se le deja lugar de sobra (hasta la v919 ahí iba el castillo), salvo donde ya no entra otra casa (snug, housing.js)

// Las casas de la gente van una al lado de la otra, en hilera: de costado comparten la casilla del medio, que de ancho la casa dibuja 3,4 y no 5. Queda un pasillo por donde se pasa
// (las paredes llegan a 1,62 del centro, solid.js) y la puerta, que da al sur, queda libre. Solo derechas y a 4 justas, y cada ROW casas se corta la hilera: por ahí pasa la gente y cuesta más que pase el fuego.
export const PITCH = 4, ROW = 4;
const rowHouse = st => st.kind === 'hut' && !st.hall && !st.folk && !st.alien && !st.igloo && !st.pod;
const houseAt = (grid, huts, x, y) => grid.inside(x, y) && huts.has(y * grid.w + x);
// ¿Con qué casas quedaría pegada una puesta acá? null: con ninguna, o la hilera ya es larga.
export function besides(grid, x, y, w = grid._cw, space = taken(grid, w)) {
  if (!space) return null;
  const run = s => { let n = 0; while (n < ROW && houseAt(grid, space.huts, x + s * PITCH * (n + 1), y)) n++; return n; }, l = run(-1), r = run(1);
  return (l || r) && l + r < ROW ? { l, r } : null;
}
// Dos casas de la misma hilera, a la distancia justa: se tocan a propósito, no están encimadas.
export const inRow = (d, x, y) => rowHouse(d.st) && d.y === y && Math.abs(d.x - x) === PITCH;

// Donde alguien ya está armando su tienda (shops.js): si no, el pueblo elegía ese mismo claro para otra obra y se la cortaba por la mitad.
const staked = w => { const L = []; for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'OpenShop' && j.ok && j.site && !j.up) L.push(j.site); } return L; };

// Las casillas tomadas. Se guarda mientras no cambie nada: quien busca lugar pregunta por miles de casillas seguidas.
// Solo se puede reutilizar la vista dentro de una búsqueda sin cambios de planos ni reservas.
export function taken(grid, w = grid._cw) {
  if (!w) return null;
  let sig = (grid.buildVersion ?? 0) * 31 + (grid.tickNow ?? 0), n = 0;
  for (const i of grid.planList) sig = (Math.imul(sig, 33) + i * 32 + grid.plan[i]) | 0;
  const stakes = staked(w); for (const [x, y] of stakes) sig = (Math.imul(sig, 33) + y * grid.w + x) | 0;
  for (const k of grid.kept ?? []) sig = (Math.imul(sig, 33) + k.y * grid.w + k.x) | 0;
  for (const e of w.query('Structure')) n += e + 1;
  const C = grid.takenAt; if (C && C.w === w && C.sig === sig && C.n === n) return C;
  const set = new Set(), huts = new Set(), add = i => set.add(i);
  for (const d of drawings(grid, w)) if (d.st.kind !== 'ruin' && d.st.kind !== 'leanto') { eachTile(grid, { ...d, box: siteBox(d) }, add); if (!d.fire && rowHouse(d.st)) huts.add(d.y * grid.w + d.x); }   // sobre los restos se construye de nuevo, y un refugio de ramas se saca (lean-to.js)
  for (const i of grid.planList) {
    const k = grid.plan[i]; if (k === BUILD.HUT) huts.add(i); if (k === BUILD.DOCK || k === BUILD.ROAD || k === BUILD.BRIDGE) continue;
    if (bigKind(k)) eachTile(grid, { x: i % grid.w, y: (i / grid.w) | 0, box: plannedBox(k) }, add); else set.add(i);
  }
  for (const [x, y] of stakes) eachTile(grid, { x, y, box: HOUSE_ART }, add);
  for (const { x, y } of grid.kept ?? []) eachTile(grid, { x, y, box: KEPT }, add);
  grid.takenAt = { w, sig, n, set, huts };
  return grid.takenAt;
}
// row: es una casa de la gente, que puede ir pegada a otra.
// box: las casillas que tapa el dibujo alrededor del pie (drawn-room.js). Si ahí mismo ya hay una obra marcada, es esa: entra.
export function roomToBuild(grid, x, y, box = HOUSE_ART, w = grid._cw, row = false, space = null) {
  if (!w || (bigKind(grid.plan[y * grid.w + x]) && grid.plan[y * grid.w + x] !== BUILD.DOCK)) return true;
  space ??= taken(grid, w);
  const { set } = space; let ok = true;
  const at = row ? besides(grid, x, y, w, space) : null; if (at) box = [box[0] + (at.l ? 1 : 0), box[1] - (at.r ? 1 : 0), box[2], box[3]];
  eachTile(grid, { x, y, box }, i => { if (ok && (set.has(i) || grid.farm[i] || (grid.built[i] && !bigKind(grid.built[i])) || onDen(grid, i))) ok = false; });
  return ok;
}
