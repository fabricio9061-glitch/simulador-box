// Las puertas de cercas, empalizadas y murallas se abren y se cierran (v926). Nadie las atraviesa: el que llega se para, la empuja, pasa y la cierra detrás suyo.
// La casilla de la puerta sigue costando lo mismo que antes (build.js, `blocks`): quien no sabe abrirlas no pasa nunca, tampoco mientras está abierta, así que
// por una puerta abierta no se escapa ningún animal. Acá solo se decide cuándo se abre, quién espera y quién la cierra.
//   grid.doors: Map casilla → { k: cuánto está abierta (0 a 1), dir: para qué lado va la hoja (-1 norte u oeste, 1 sur o este), by: quién tiene la mano puesta,
//   last: el último que pasó, shut: se está cerrando, ask: el último paso en que alguien la pidió }. Una puerta que no está en la lista está cerrada.
// No se guarda con la partida: al abrirla están todas cerradas, y si alguien había quedado justo en el medio se abre en el acto.
// La usan systems/movement.js (gateStep y gateWalk), bodies-apart.js y fight-moves.js (shutBetween) y el dibujo (walls.js, entity-render.js).
import { BUILD } from './build.js';
import { SPECIES } from '../data/species.js';
import { FEET } from './solid.js';

const SWING = 6, STOP = 0.28, BODY = 0.45, CLEAR = 0.92;                     // lo que tarda la hoja (ticks) · a cuánto se para de la puerta cerrada · hasta dónde la tapa un cuerpo · desde dónde ya no lo toca la hoja
const wallish = (grid, x, y) => { if (!grid.inside(x, y)) return false; const j = y * grid.w + x, L = [grid.built[j], grid.plan[j]]; return L.some(k => k === BUILD.FENCE || k === BUILD.WALL || k === BUILD.GATE || k === BUILD.PALISADE); };
// ¿La cerca viene de norte a sur? Entonces se pasa de costado.
export function upright(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0, n = wallish(grid, x, y - 1), s = wallish(grid, x, y + 1);
  return n && s ? true : wallish(grid, x - 1, y) && wallish(grid, x + 1, y) ? false : n || s;
}
// A qué distancia está de la línea de la hoja (negativo: del lado norte u oeste) y cuánto se aparta del medio del paso, medido en los pies.
const side = (grid, i, up, x, y) => (up ? x - (i % grid.w) - 0.47 : y + FEET - ((i / grid.w) | 0) - 0.625);
const aside = (grid, i, up, x, y) => (up ? y + FEET - ((i / grid.w) | 0) - 0.68 : x - (i % grid.w) - 0.53);
const tileAt = (grid, x, y) => Math.floor(y) * grid.w + Math.floor(x);
const opens = (w, e, m) => m.gates ?? !!SPECIES[w.get(e, 'Species')?.id]?.opensGates;
const person = (w, e) => w.has(e, 'Person') && w.has(e, 'Health') && !w.get(e, 'Brain')?.asleep;
export const isOpen = (grid, i) => (grid.doors?.get(i)?.k ?? 0) >= 0.95;
const open = (grid, i, e, dir, tick, k = 0) => { const D = { k, dir, by: e, last: null, shut: false, ask: tick, step: SWING, since: tick }; (grid.doors ??= new Map()).set(i, D); return D; };
// ¿Entre un lugar y el otro hay una hoja cerrada? Para todo lo que corre a alguien sin que camine.
export function shutBetween(grid, x0, y0, x1, y1) {
  const a = tileAt(grid, x0, y0), b = tileAt(grid, x1, y1), i = grid.built[a] === BUILD.GATE ? a : grid.built[b] === BUILD.GATE ? b : -1; if (i < 0 || isOpen(grid, i)) return false;
  const up = upright(grid, i); return side(grid, i, up, x0, y0) * side(grid, i, up, x1, y1) <= 0;
}
// El que se queda parado en la casilla de la puerta (trabaja con algo de al lado) no se para en la línea de la hoja.
export function restBy(grid, x, y, p) {
  const i = y * grid.w + x; if (grid.built[i] !== BUILD.GATE) return null;
  return upright(grid, i) ? [x + (p.x < x + 0.47 ? 0.13 : 0.83), y + 0.33] : [x + 0.53, y + 0.64];
}

// Un paso de alguien que sabe abrir, hacia (px, py). 'stop': se queda donde está (la está abriendo, espera, o la está cerrando). Si no, el paso, acomodado al medio del hueco.
export function gateWalk(w, grid, e, m, p, px, py, speed, tick) {
  if (grid.doors?.size) for (const D of grid.doors.values()) if (D.by === e && D.shut) return 'stop';   // tiene la mano en la hoja: la acompaña hasta que cierra
  const here = tileAt(grid, p.x, p.y), N = m.path[0], next = N ? N[1] * grid.w + N[0] : here, i = grid.built[here] === BUILD.GATE ? here : grid.built[next] === BUILD.GATE ? next : -1; if (i < 0) return null;
  const up = upright(grid, i), s0 = side(grid, i, up, p.x, p.y), s1 = side(grid, i, up, px, py); let D = grid.doors?.get(i);
  const going = s0 * s1 <= 0 || (Math.abs(s1) < STOP && Math.abs(s1) < Math.abs(s0));
  if (going && !(D && !D.shut && D.k >= 0.95)) {
    D ??= open(grid, i, e, s0 < 0 ? 1 : -1, tick); D.ask = tick; if (D.shut || D.by == null || !w.has(D.by, 'Position')) { D.shut = false; D.by = e; }
    D.step = m.run ? 3 : SWING; return 'stop';
  }
  if (D) D.ask = Math.max(D.ask, going ? tick : -1);
  if (Math.abs(s0) < 0.9) {                                                // por el medio del hueco, no por encima del poste
    const o = aside(grid, i, up, px, py), k = Math.max(-speed * 0.7, Math.min(speed * 0.7, -o)); if (up) py += k; else px += k;
  }
  return [px, py];
}

// Un paso de todas las puertas que no están quietas. cells: quién está en cada casilla · on: los que están parados en la casilla de una puerta.
// El animal que llevan y que quedó del otro lado que quien lo trae: la puerta lo espera, aunque en este instante no tenga camino armado.
const behind = (w, grid, i, up, e, s) => { const L = w.get(e, 'Livestock'), q = L?.led && L.leader != null ? w.get(L.leader, 'Position') : null; return !!q && side(grid, i, up, q.x, q.y) * s < 0; };
const IN = (L, v) => L.some(([a, b]) => a === v[0] && b === v[1]);
export function gateStep(w, grid, tick, cells, on) {
  for (const e of on) {
    const p = w.get(e, 'Position'), m = w.get(e, 'Mover'), i = tileAt(grid, p.x, p.y); if (m.aloft || w.has(e, 'Carcass')) continue;
    if (!opens(w, e, m)) { inward(w, grid, e, m, p, i); }                    // quedó en el medio y no sabe abrir
    const up = upright(grid, i), s = side(grid, i, up, p.x, p.y); if (Math.abs(s) < 0.2 && !isOpen(grid, i)) { const D = grid.doors?.get(i) ?? open(grid, i, null, -1, tick); D.k = 1; D.shut = false; D.by = null; }   // lo empujaron, lo soltaron o se abrió la partida así: nunca se lo ve a través de las tablas
  }
  if (!grid.doors?.size) return;
  for (const [i, D] of grid.doors) {
    if (grid.built[i] !== BUILD.GATE) { grid.doors.delete(i); continue; }
    const up = upright(grid, i), x = i % grid.w, y = (i / grid.w) | 0; let busy = false, wait = false;
    for (let a = -3; a <= 3; a++) for (const e of cells.get(up ? y * grid.w + x + a : (y + a) * grid.w + x) ?? []) {
      const p = w.get(e, 'Position'), m = w.get(e, 'Mover'); if (!p || m.aloft || w.has(e, 'Carcass')) continue;
      const s = side(grid, i, up, p.x, p.y), d = Math.abs(s), knows = opens(w, e, m);
      if (d < BODY && Math.abs(aside(grid, i, up, p.x, p.y)) < 0.7) { busy = true; if (d < 0.2 && knows) { D.last = e; D.from = s; } }
      else if (knows && ((m.path.length && d < 1.5 && IN(m.path.slice(0, 4), [x, y])) || (d < 2.6 && behind(w, grid, i, up, e, s)))) busy = true;   // otro que viene a pasar, o el animal que trae detrás
      else if (e === D.last && m.path.length && !m.run && d < CLEAR && tick - D.since < 60) wait = true;                               // el que pasó todavía está al lado de la hoja
      if (D.k > 0 && D.k < 1 && !D.shut && e !== D.by && s * D.dir > 0 && d < 0.95) shove(w, grid, p, up, D.dir, knows);               // la hoja corre de a poco al que estaba apoyado del otro lado
    }
    if (busy || tick - D.ask < 2) { D.shut = false; if (busy) D.since = tick; }
    else if (!D.shut && D.k >= 0.95 && !wait) {                              // ya pasaron todos: la cierra el último, si está ahí y no va corriendo; si no, vuelve sola por su peso
      const L = D.last, q = L != null && person(w, L) ? w.get(L, 'Position') : null, m = q && w.get(L, 'Mover'), near = q && !m.run && Math.abs(side(grid, i, up, q.x, q.y)) < 1.4 && Math.abs(aside(grid, i, up, q.x, q.y)) < 1;
      D.shut = true; D.by = near ? L : null; D.step = SWING; D.ask = -1;
    } else if (!D.shut && D.k < 0.95 && tick - D.ask > 3) { D.shut = true; D.by = null; }   // el que la abría se arrepintió
    D.k = Math.max(0, Math.min(1, D.k + (D.shut ? -1 : 1) / D.step));
    if (!D.shut && D.k >= 1) D.by = null;
    if (D.shut && D.k <= 0) grid.doors.delete(i);
  }
}
function shove(w, grid, p, up, dir, knows) {
  const x = p.x + (up ? dir * 0.07 : 0), y = p.y + (up ? 0 : dir * 0.07); if (grid.cost(Math.floor(x), Math.floor(y), knows) !== Infinity) { p.x = x; p.y = y; }
}
// Un animal que quedó parado en la casilla de la puerta cuando lo soltaron: si es del corral, termina de entrar. No se va para afuera porque esté abierta.
function inward(w, grid, e, m, p, i) {
  if (!w.has(e, 'Livestock')) return; const W = grid.w, to = [1, -1, W, -W].map(d => i + d).find(j => (grid.pen?.[j] ?? -1) >= 0 && grid.built[j] !== BUILD.GATE); if (to == null) return;
  const dx = to % W + 0.5 - p.x, dy = ((to / W) | 0) + 0.5 - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(0.05, d); m.path.length = 0; p.x += dx / d * k; p.y += dy / d * k; if (Math.abs(dx) > 0.1) p.face = Math.sign(dx);
}
// Para el dibujo: quién tiene la mano en una hoja que se mueve → { i, D, up }.
export function handOn(grid, e) { if (grid?.doors?.size) for (const [i, D] of grid.doors) if (D.by === e && D.k < 1) return { i, D, up: upright(grid, i) }; return null; }
