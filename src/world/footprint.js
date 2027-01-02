// Cuánto ocupa una construcción y dónde caería, para mostrarlo antes de ponerla (previewBrush, main.js). No cambia nada del mundo: solo mira.
// Las medidas son las mismas con las que el juego decide si entra (plannedBox, drawnBox), y workFits es la cuenta que usa también el toque.
import { BUILD, bigKind, planObstacle } from './build.js';
import { plannedBox } from './build-room.js?v=953';
import { LONGEST, bridgeAt, spanThrough } from './bridge.js?v=953';
import { castleFits, castleOf } from './castle.js?v=953';
import { canPlaza } from './commons.js';
import { drawings, drawnAt, drawnBox } from './drawn-room.js';
import { canDock, pierOf } from './fishing.js';
import { canHut } from './housing.js';
import { iglooAt } from './ice-works.js?v=953';
import { iglooRoom } from './ice-folk.js?v=953';
import { isleTile } from './ice-isle.js';
import { growsOn, hasOne, raceFits, sameSite, workBox } from './race-works.js?v=953';
import { crowded, lineFits } from './raise-works.js?v=953';
import { berth, boatOf } from './umiak.js?v=953';

const HOUSE = plannedBox(BUILD.HUT), IGLOO = drawnBox({ kind: 'igloo' });
const at = (x, y, [l, r, up, down]) => ({ x: x + l, y: y + up, w: r - l + 1, h: down - up + 1 });
const times = a => `${a.w}\u00a0×\u00a0${a.h}`;   // (con espacios que no se cortan: en el celular el recuadro es angosto)
const boxOf = t => (t.work ? workBox(t.work) : t.ice ? IGLOO : bigKind(t.build) ? plannedBox(t.build) : [0, 0, 0, 0]);
const isBridge = t => t.build === BUILD.BRIDGE || t.work?.of === 'bridge';
// ¿Se muestra con esto? Las cercas y los muros, que van casilla por casilla, tienen su propia marca.
export const placed = t => !!(t.work || t.ice || bigKind(t.build) || t.build === BUILD.BRIDGE);
// La medida para el recuadro del costado, antes de llevarla al mapa.
export const sizeText = t => (t.ice === 'fatLamp' ? 'Va en un iglú' : t.ice === 'skinBoat' ? `Ocupa ${times({ w: 2, h: 1 })}` : isBridge(t) ? `Hasta ${LONGEST} de largo` : t.build === BUILD.DOCK ? `Hasta ${times({ w: 3, h: 1 })}` : t.work || t.ice || t.build || t.zone === 'pile' ? `Ocupa ${times(at(0, 0, boxOf(t)))}` : '');

// ¿Entra en esa casilla lo que se pone de a una por toque?
export const workFits = (w, grid, x, y, kind) => (kind === BUILD.DOCK ? canDock(grid, x, y) : kind === BUILD.PLAZA ? canPlaza(grid, x, y) : kind === BUILD.CASTLE ? castleFits(grid, x, y) : canHut(grid, x, y, undefined, kind === BUILD.HUT)) && !crowded(w, grid, x, y, kind);
// La misma obra, que ya marcó la gente justo ahí: en Modo Dios se termina esa.
export const markedNear = (grid, kind, x, y) => grid.planList.find(i => grid.plan[i] === kind && Math.abs(i % grid.w - x) < 2 && Math.abs(((i / grid.w) | 0) - y) < 2);

// Qué estorba en ese lugar: { x, y, why }, con why como en planObstacle. Los edificios primero, que son lo que más se ve.
function blocker(grid, x, y, [l, r, up, down]) {
  let first = null;
  for (let ty = y + up; ty <= y + down; ty++) for (let tx = x + l; tx <= x + r; tx++) {
    if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx;
    if (drawnAt(grid, i)) return { x: tx, y: ty, why: 'building' };
    const why = grid.plan[i] ? 'planned' : grid.ore?.[i] ? 'ore' : planObstacle(grid, tx, ty, BUILD.HUT);
    if (why) first ??= { x: tx, y: ty, why };
  }
  return first;
}
// Las casillas de un puente o de un muelle, de punta a punta.
const line = (x, y, dx, dy, n) => ({ x: Math.min(x, x + dx * (n - 1)), y: Math.min(y, y + dy * (n - 1)), w: Math.abs(dx) * (n - 1) + 1, h: Math.abs(dy) * (n - 1) + 1 });
const site = (grid, w, e) => { const d = drawings(grid, w).find(q => q.e === e); return d && at(d.x, d.y, d.box); };

// Lo que ocuparía la herramienta t en la casilla (x, y): { x, y, w, h, size, ok, stop, note }. size: la medida escrita; stop: lo que estorba; note: qué decir en su lugar.
// w: el mundo visto por ese pueblo (scoped); town: para quién es; now: en Modo Dios.
export function footprint(w, grid, t, town, x, y, now) {
  const real = w.real ?? w, one = { x, y, w: 1, h: 1 }, done = (a, more) => ({ ...a, size: times(a), ok: true, ...more }), no = (a, note, more) => done(a, { ok: false, note, ...more });
  if (isBridge(t)) {
    const b = bridgeAt(grid, x, y), s = b ?? spanThrough(grid, x, y);
    return s ? done(line(s.x + s.dx, s.y + s.dy, s.dx, s.dy, s.n), { ok: !b || now }) : no(one, 'Va sobre agua angosta', { size: '' });
  }
  if (t.ice === 'fatLamp') { const d = iglooAt(real, grid, x, y); return d?.st.igloo ? done(at(d.x, d.y, d.box), { size: '', note: 'Va adentro' }) : no(one, 'Va en un iglú', { size: '' }); }
  if (t.ice === 'skinBoat') {
    if (boatOf(w, town) != null) return no(one, 'Ya tienen un bote', { size: '' });
    const b = berth(w, grid, town, [x, y], 5), [lx, ly] = b?.land ?? [], [hx, hy] = b?.home ?? [];
    return b ? done(line(lx, ly, hx - lx, hy - ly, 2)) : no(one, 'Va en el borde del hielo', { size: '' });
  }
  const box = boxOf(t), a = at(x, y, box), stop = () => blocker(grid, x, y, box.map((n, i) => (i % 2 ? Math.max : Math.min)(n, HOUSE[i])));   // cualquier obra pide libre, por lo menos, el lugar de una casa
  if (t.ice) return !isleTile(grid.map, y * grid.w + x) ? no(a, 'Va sobre la isla de hielo') : iglooRoom(w, grid)(x, y) ? done(a) : no(a, null, { stop: stop() });
  if (t.work) {
    const on = now ? sameSite(w, grid, town, t.work, x, y) : null, big = on ?? growsOn(w, town, t.work), b = big != null && site(grid, real, big);
    if (b) return done(b, { note: on != null ? 'Terminarla' : 'Agranda la que ya tienen' });
    return hasOne(real, town, t.work) ? no(a, 'Ya tienen una') : raceFits(real, grid, t.work, x, y) ? done(a) : no(a, null, { stop: stop() });
  }
  const kind = t.build;
  if (kind === BUILD.CASTLE && town && castleOf(real, town) != null) return no(a, 'Ya tienen uno');
  const k = now ? markedNear(grid, kind, x, y) : undefined;
  if (k !== undefined) return done(at(k % grid.w, (k / grid.w) | 0, box), { note: 'Terminarla' });
  const ok = workFits(real, grid, x, y, kind) && lineFits(grid, y * grid.w + x, kind) && !planObstacle(grid, x, y, kind);
  if (kind === BUILD.DOCK) { const p = ok && pierOf(grid, x, y); return p ? done(line(x, y, p.dx, p.dy, p.len + 1)) : no(one, 'Va en la orilla', { size: '' }); }
  return ok ? done(a) : no(a, null, { stop: stop() });
}
