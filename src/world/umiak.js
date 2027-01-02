// El bote de cuero de la isla de hielo (el umiak). Cómo eran los de verdad, y qué se tomó de ahí:
// · El armazón se hacía con la madera que traía el mar o con huesos de ballena, atado con tiras de cuero y sin un solo clavo, y se forraba con
//   cueros de foca cosidos (thecanadianencyclopedia.ca, Umiak). Es liviano: lo suben al hielo a pulso y lo guardan en la orilla, sin muelle.
// · Lo usaban para pescar, para cazar en el mar y para viajar a buscar lo que donde vivían no había.
// Acá el bote es uno por pueblo y se arma pieza por pieza. En la costa de enfrente cada uno hace lo que haría cualquiera: hacha árboles, junta
// bayas o piedras, y cuando ya no puede cargar más, o se le hace tarde, vuelve a remar.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { findPath } from '../ai/pathfinding.js';
import { countOf } from '../entities/inventory.js';
import { waterNav, seaMask, BOATS } from './fishing.js';
import { isleAt, isleTile } from './ice-isle.js';
import { coldShore } from './cold-shore.js';
import { nameOf } from './family.js';

export const FRAME = 4, SKINS = 3, PARTS = FRAME + SKINS;                // piezas del armazón y cueros que lo forran
const SIDES = [[0, 1], [1, 0], [-1, 0], [0, -1]];
const vidOf = v => v.id ?? 0;
export const boatOf = (w, v) => { for (const b of w.query('Boat')) { const bt = w.get(b, 'Boat'); if (bt.kind === 'umiak' && !bt.war && (bt.village ?? 0) === vidOf(v)) return b; } return null; };
// Los lugares de la orilla que ya tienen dueño: donde hay un bote, adonde va a volver uno que está en el mar y adonde va a llegar. Así ninguno queda encima de otro.
export function berthsTaken(w, not = null) {
  const L = []; for (const b of w.query('Boat', 'Position')) { if (b === not) continue; const t = w.get(b, 'Boat'), p = w.get(b, 'Position'); if (t.ashore) L.push([Math.floor(p.x), Math.floor(p.y)]); if (t.land) L.push(t.land); if (t.at) L.push(t.at); if (t.war && t.far && riderOf(w, b) != null) L.push(t.far.land); }
  for (const e of w.query('Person', 'Brain')) { const b = w.get(e, 'Brain'), s = b.envoy?.sea ?? b.trade?.sea; if (!s || (not != null && s.ship === not)) continue; if (s.land && !s.pier) L.push(s.land); if (s.build && s.ship == null) L.push(s.build.land); }
  return L;
}
export const berthFree = (L, x, y) => !L.some(q => Math.abs(q[0] - x) < 5 && Math.abs(q[1] - y) < 3);
export const seaworthy = bt => (bt.built ?? 0) >= PARTS;
export const riderOf = (w, b) => { for (const e of w.query('Person', 'Brain')) if (w.get(e, 'Brain').canoe === b || w.get(e, 'Brain').trip?.boat === b || w.get(e, 'Brain').trade?.sea?.ship === b || w.get(e, 'Brain').envoy?.sea?.ship === b || w.get(e, 'Brain').march?.ship === b) return e; return null; };

// Un lugar del borde del hielo con agua abierta al lado, cerca de lo guardado (o de at, a no más de reach casillas), donde el bote entra entero.
export function berth(w, grid, v, at = v.center, reach = Infinity) {
  const sea = seaMask(grid), [cx, cy] = v.center, W = grid.w, full = reach < Infinity ? berthsTaken(w.real ?? w) : []; let best = null, bs = reach;
  const near = [...(w.real ?? w).query('Structure', 'Position')].map(e => w.get(e, 'Position'));
  for (const i of coldShore(grid).isle) {
    const x = i % W, y = (i / W) | 0; if (!grid.passable(x, y) || grid.blocked[i] || near.some(p => Math.abs(p.x - x - 0.5) < 3 && Math.abs(p.y - y - 0.5) < 2.5)) continue;
    const s = Math.hypot(x - at[0], y - at[1]); if (s >= bs || !berthFree(full, x, y)) continue;
    const side = SIDES.find(([dx, dy]) => [1, 2, 3].every(k => { const j = (y + dy * k) * W + x + dx * k; return grid.inside(x + dx * k, y + dy * k) && sea[j] && !isleTile(grid.map, j); }));
    if (side && findPath(grid, cx, cy, x, y, { adjacent: true, maxNodes: 3000 })) { bs = s; best = { land: [x, y], home: [x + side[0], y + side[1]] }; }
  }
  return best;
}
// La marca en la nieve donde se lo va a armar (built: cuántas piezas ya tiene).
export function markBoat(w, v, at, built = 0) {
  const e = w.create(); w.add(e, 'Position', { x: at.land[0] + 0.5, y: at.land[1] + 0.5, face: at.home[0] < at.land[0] ? -1 : 1 });
  w.add(e, 'Boat', { kind: 'umiak', dock: null, berth: true, crew: null, path: [], village: vidOf(v), built, by: [], ashore: true, ...at }); return e;
}
// Empieza uno cuando alguien ya tuvo la idea y hay con qué. También cuida al que hay: si se derrite el borde lo corren, y si quedó solo en el mar, la
// corriente lo devuelve al hielo.
export function umiakSystem(w, grid, v, tick) {
  if (tick % 100) return;
  const b = boatOf(w, v);
  if (b == null) {
    if (!v.lore?.bote) return;
    const inv = w.get(v.storage, 'Inventory'); if (countOf(inv, 'wood') + countOf(inv, 'bones') < 2 || countOf(inv, 'hide') < 1) return;
    const at = berth(w, grid, v); if (at) markBoat(w, v, at); return;
  }
  const bt = w.get(b, 'Boat'), p = w.get(b, 'Position'), who = riderOf(w, b);
  if (bt.crew != null && (!w.has(bt.crew, 'Brain') || w.get(bt.crew, 'Brain').job?.boat !== b)) bt.crew = null;
  if (who != null) { bt.alone = null; return; }
  if (!isleAt(grid, bt.land[0] + 0.5, bt.land[1] + 0.5) || !seaMask(grid)[bt.home[1] * grid.w + bt.home[0]]) { const at = berth(w, grid, v); if (!at) return; Object.assign(bt, at); if (bt.ashore && !bt.at) settle(w, b, bt.land); }
  if (bt.ashore && !bt.at) return;
  bt.alone ??= tick;                                                      // el que lo llevaba murió, o se lo llevaron por el aire
  if (tick - bt.alone < TPD * 0.5) return;
  bt.at = null; bt.alone = null; bt.path = []; settle(w, b, bt.land); (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: 'La corriente trajo de vuelta el bote de cuero, vacío' });
}
export function settle(w, b, [x, y]) { const bt = w.get(b, 'Boat'), p = w.get(b, 'Position'); p.x = x + 0.5; p.y = y + 0.5; bt.ashore = true; bt.moving = false; bt.path = []; }
export const partsText = bt => {
  const b = bt.built ?? 0; if (b < FRAME - 1) return `Le faltan ${FRAME - b} palos y ${SKINS} cueros`;
  return b < FRAME ? `Le faltan un palo y ${SKINS} cueros` : b < PARTS - 1 ? `Ya tiene el armazón. Le faltan ${PARTS - b} cueros` : 'Ya tiene el armazón. Le falta un cuero';
};

// ---- hasta dónde ----
// La costa de enfrente: tierra firme con mar al lado, y mejor si hay árboles o matas cerca.
export function farShore(grid, from, rng) {
  const sea = seaMask(grid), W = grid.w, L = [];
  for (let y = 2; y < grid.h - 2; y++) for (let x = 2; x < W - 2; x++) {
    const i = y * W + x; if (isleTile(grid.map, i) || !grid.passable(x, y) || grid.blocked[i]) continue;
    const s = SIDES.find(([dx, dy]) => sea[(y + dy) * W + x + dx]); if (!s) continue;
    L.push({ land: [x, y], water: [x + s[0], y + s[1]], d: Math.hypot(x - from[0], y - from[1]) });
  }
  L.sort((a, b) => a.d - b.d);
  const near = L.filter(o => o.d < (L[0]?.d ?? 0) + 24).slice(0, 260);
  for (const o of near) {                                                 // qué hay a unos pasos: árboles, matas con fruta
    let n = 0, bd = 99; for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) {
      const x = o.land[0] + dx, y = o.land[1] + dy; if (!grid.inside(x, y)) continue; const i = y * W + x, d = Math.hypot(dx, dy);
      if (grid.tree[i]) { n++; if (d < bd) { bd = d; o.tree = [x, y]; } } else if (grid.berries?.[i] > 0) n += 1.5;
    }
    o.s = o.d - Math.min(18, n) * 1.1 + rng() * 3;
  }
  near.sort((a, b) => a.s - b.s);
  for (const o of near.filter(o => o.tree).slice(0, 8)) {
    if (!findPath(grid, ...o.land, ...o.tree, { adjacent: true, maxNodes: 900 })) continue;   // una playa sin salida no sirve
    const path = route(grid, from, o.water); if (path) return { ...o, path };
  }
  return null;
}
export const route = (grid, from, to) => findPath(waterNav(grid, BOATS.umiak.water), from[0], from[1], to[0], to[1], { maxNodes: 40000 });
export const umiakDone = (w, v, bt, tick) => {
  const who = [...new Set(bt.by)].map(o => (w.has(o, 'Person') ? nameOf(w, o).split(' ')[0] : null)).filter(Boolean);
  (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, w: 1, text: who.length > 1 ? `${who.slice(0, -1).join(', ')} y ${who.at(-1)} terminaron el bote de cuero: palos atados y cueros de foca cosidos` : `${who[0] ?? 'Alguien'} terminó el bote de cuero: palos atados y cueros de foca cosidos` });
};
