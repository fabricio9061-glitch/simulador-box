// ¿Entra una construcción nueva sin encimarse con nada? Es la única cuenta que lo dice, y por acá pasan todos: la gente (canHut, housing.js), las razas (clearing,
// alien-folk.js), los iglús, la plaza y quien juega (crowded, raise-works.js). Mira el dibujo entero, no el pie, contra tres cosas:
// · lo que ya está en pie o a medio hacer, de cualquier pueblo; · las obras que alguien marcó y todavía no empezó; · las casas cavadas y los nidos de los animales.
// hasta la v655 cada uno miraba lo suyo: las razas no veían las obras marcadas de la gente, y una casa podía caer sobre el patio hondo de los enanos.
import { BUILD, bigKind } from './build.js';
import { drawings, drawnBox, eachTile } from './drawn-room.js';
import { onDen } from './on-den.js';
import { KEPT } from './kept.js?v=884';

export const HOUSE_ART = drawnBox({ kind: 'hut' });
export const plannedBox = kind => drawnBox({ kind: kind === BUILD.PLAZA ? 'plaza' : 'hut' });
const siteBox = d => ((d.st.kind === 'stash' && !d.st.folk && !d.st.alien) || d.st.kind === 'camp' ? drawnBox({ hall: true }) : d.box);   // el campamento crece: se le deja el lugar del castillo

// Donde alguien ya está armando su tienda (shops.js): si no, el pueblo elegía ese mismo claro para otra obra y se la cortaba por la mitad.
const staked = w => { const L = []; for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'OpenShop' && j.ok && j.site && !j.up) L.push(j.site); } return L; };

// Las casillas tomadas. Se guarda mientras no cambie nada: quien busca lugar pregunta por miles de casillas seguidas.
function taken(grid, w) {
  let sig = (grid.buildVersion ?? 0) * 31 + (grid.tickNow ?? 0), n = 0;
  for (const i of grid.planList) sig = (Math.imul(sig, 33) + i * 32 + grid.plan[i]) | 0;
  const stakes = staked(w); for (const [x, y] of stakes) sig = (Math.imul(sig, 33) + y * grid.w + x) | 0;
  for (const k of grid.kept ?? []) sig = (Math.imul(sig, 33) + k.y * grid.w + k.x) | 0;
  for (const e of w.query('Structure')) n += e + 1;
  const C = grid.takenAt; if (C && C.w === w && C.sig === sig && C.n === n) return C.set;
  const set = new Set(), add = i => set.add(i);
  for (const d of drawings(grid, w)) if (d.st.kind !== 'ruin') eachTile(grid, { ...d, box: siteBox(d) }, add);   // sobre los restos se construye de nuevo
  for (const i of grid.planList) {
    const k = grid.plan[i]; if (k === BUILD.DOCK || k === BUILD.ROAD || k === BUILD.BRIDGE) continue;
    if (bigKind(k)) eachTile(grid, { x: i % grid.w, y: (i / grid.w) | 0, box: plannedBox(k) }, add); else set.add(i);
  }
  for (const [x, y] of stakes) eachTile(grid, { x, y, box: HOUSE_ART }, add);
  for (const { x, y } of grid.kept ?? []) eachTile(grid, { x, y, box: KEPT }, add);
  grid.takenAt = { w, sig, n, set };
  return set;
}
// box: las casillas que tapa el dibujo alrededor del pie (drawn-room.js). Si ahí mismo ya hay una obra marcada, es esa: entra.
export function roomToBuild(grid, x, y, box = HOUSE_ART, w = grid._cw) {
  if (!w || (bigKind(grid.plan[y * grid.w + x]) && grid.plan[y * grid.w + x] !== BUILD.DOCK)) return true;
  const set = taken(grid, w); let ok = true;
  eachTile(grid, { x, y, box }, i => { if (ok && (set.has(i) || grid.farm[i] || (grid.built[i] && !bigKind(grid.built[i])) || onDen(grid, i))) ok = false; });
  return ok;
}
