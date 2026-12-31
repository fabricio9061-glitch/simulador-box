// El bote de los enviados: cuando al otro pueblo no se llega caminando, el que lleva el recado se arma uno en la orilla y cruza remando.
// Usa el mismo casco y los mismos trabajos que el bote de cuero (Boat, kind 'umiak', world/umiak.js), con bt.hull: de qué está hecho.
// · La gente, los orcos y los enanos lo hacen de tablas, con madera de su almacén. · Los elfos no cortan árboles: trenzan ramas que siguen vivas.
// · Los aliens derriten arena de la orilla y le dan forma, como a su cápsula. (Lo decidimos nosotros.)
// Queda para el pueblo: el próximo enviado o comerciante lo vuelve a usar. Uno por pueblo.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { seaMask } from './fishing.js';
import { layDown } from './war-fleet.js?v=852';
import { nameOf } from './family.js';
import { boatOf, PARTS, riderOf, seaworthy, settle } from './umiak.js?v=852';

const id = v => v.id ?? 0;
export const HULLS = {
  wood: { name: 'Bote de tablas', act: 'hammer', doing: 'Clavando las tablas del bote', use: 'Tablas clavadas sobre un armazón. Lo hizo un enviado para cruzar el mar, y queda guardado en la orilla para el próximo que viaje.' },
  leaf: { name: 'Bote de ramas vivas', act: 'twine', doing: 'Trenzando las ramas del bote', use: 'Ramas que siguen vivas, trenzadas tan juntas que no entra el agua: para hacerlo no se cortó ningún árbol. Queda en la orilla para el próximo que viaje.' },
  glass: { name: 'Bote de arena derretida', act: 'beam', doing: 'Derritiendo arena para darle forma al bote', use: 'Arena de la playa, derretida con luz y moldeada de una sola pieza. Queda en la orilla para el próximo que viaje.' },
};
export const hullFor = v => ({ elf: 'leaf', alien: 'glass' })[v.race] ?? 'wood';
export const hullName = bt => HULLS[bt.hull]?.name ?? 'Bote de cuero';
const partsLeft = (w, v) => { const b = boatOf(w, v); return PARTS - (b != null ? w.get(b, 'Boat').built ?? 0 : 0); };
export const woodFor = (w, v) => (hullFor(v) === 'wood' ? partsLeft(w, v) : 0);
export const canBuild = (w, v) => !v.ice && countOf(w.get(v.storage, 'Inventory'), 'wood') >= woodFor(w, v);

// Empieza el bote en su lugar de la orilla, o sigue el que quedó a medio hacer.
export function layKeel(w, v, { land, home }) {
  const old = boatOf(w, v); if (old != null) return old;
  const b = w.create(); w.add(b, 'Position', { x: land[0] + 0.5, y: land[1] + 0.5, face: home[0] < land[0] ? -1 : 1 });
  w.add(b, 'Boat', { kind: 'umiak', hull: hullFor(v), dock: null, berth: true, crew: null, path: [], village: id(v), built: 0, by: [], ashore: true, land: [...land], home: [...home] }); return b;
}
export function addPart(w, v, b, e, tick) {
  const bt = w.get(b, 'Boat'); bt.built++; if (!bt.by.includes(e)) bt.by.push(e); if (!seaworthy(bt)) return false;
  (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, w: 1, text: `${nameOf(w, e)} terminó un bote para cruzar el mar: ${{ wood: 'es de tablas', leaf: 'son ramas vivas trenzadas', glass: 'es de arena derretida' }[bt.hull]}` }); return true;
}
// Lo que rompió un tiburón se arregla antes del próximo viaje.
export const mendLater = bt => { if (bt.torn) { bt.torn = false; bt.built = PARTS - 1; } };

// Cada tanto (desde upkeep, en trade.js): el que quedó solo del otro lado o en el mar vuelve con la corriente, y si se quedó sin orilla, se pierde.
export function tendBoats(w, grid, towns, tick) {
  for (const b of [...w.query('Boat')]) {
    const bt = w.get(b, 'Boat'); if (typeof bt.hull !== 'string') continue;   // (en el ballenero, hull es cuánto aguanta el casco: no es de estos)
    if (bt.crew != null && (!w.has(bt.crew, 'Brain') || w.get(bt.crew, 'Brain').job?.boat !== b)) bt.crew = null;
    if (riderOf(w, b) != null) { bt.alone = null; continue; }
    const [x, y] = bt.land, v = towns.find(t => id(t) === bt.village);
    if (!v || !grid.passable(x, y) || !seaMask(grid)[bt.home[1] * grid.w + bt.home[0]]) { w.destroy(b); continue; }
    if (bt.ashore && !bt.at) { layDown(w, v, b); continue; }
    bt.alone ??= tick; if (tick - bt.alone < TPD * 0.5) continue;
    bt.at = null; bt.alone = null; mendLater(bt); settle(w, b, bt.land); (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `La corriente trajo de vuelta ${bt.war ? 'un bote de guerra' : 'el bote'}, vacío` });
  }
}
