// Entrar y salir por la puerta, a la vista. Para cualquier construcción con puerta (de los aldeanos o de una raza): se camina hasta el umbral, se cruza y recién ahí se queda
// adentro; al salir se aparece en la puerta. Lo maneja systems/ai.js para todas las tareas de ENTERS (dormir, enfermarse, refugiarse, la taberna...): la tarea solo pone `Brain.inside`.
// Para sumar otra construcción alcanza con una línea en `doorOf`: dónde está dibujada su puerta.
// Brain.sill: { at, in, x, h } es el paso que está dando (in: 1 entra, 0 sale, 2 está adentro un momento); la casa se entera por Structure.openAt (render/doorways.js le abre la hoja)
// y Structure.lit (cuántos hay adentro; solo en la torre alien: en las demás `lit` es el calor, hearth.js).
// Brain.visit: { h, ... } es una pasada corta por un depósito: entra, deja o agarra algo, y sale. Donde no hay puerta (tótem, cápsula, acopio) lo hace con las manos.
import { findPath } from './pathfinding.js';
import { tileOf } from './senses.js';
import { beside } from './bedtime.js';
import { houseLook } from '../world/pottery.js';

export const PASS = 12;                                                    // lo que tarda en cruzar, en tics
const STAY = 9;                                                            // lo que se queda adentro en una visita
export const ENTERS = new Set(['Rest', 'SickBed', 'Leisure', 'WarmUp', 'TakeCover', 'PetBed', 'HideHome', 'CarryHome', 'Rescue', 'HurtBed']);
const FOOT = 0.35;                                                         // de la Position a los pies
// Puertas de los dibujos de 16 puntos por casilla (render/houses.js): columna, de qué fila a qué fila, ancho, hojas.
const V = (x, top, base, w, leaf = 1, arch = 0) => ({ x: (x + w / 2 - 32) / 16, y: 0.9 + (base - 61) / 16, w: w / 16, h: (base - top) / 16, leaf, arch, px: 16 });
const HUT = { 1: V(18, 45, 58, 8), 2: V(18, 44, 58, 8), 3: V(19, 47, 58, 9, 1, 1), '3b': V(19, 47, 58, 9, 1, 1) };
const TOWN = { storage: V(18, 42, 58, 20, 2), healer: V(21, 49, 58, 8), tavern: V(21, 46, 58, 8), barracks: V(21, 45, 58, 12, 2), granary: V(21, 39, 49, 8), press: V(10, 43, 55, 8), mill: V(28, 47, 60, 6, 1, 1) };
const HALL = { x: 0, y: 0.95, w: 14 / 16, h: 26 / 16, leaf: 2, arch: 1, px: 16 };
// Las de las razas, de 32 puntos por casilla: el medio, el pie de la puerta, ancho y alto. Sin hoja (leaf 0) si la boca está siempre abierta.
const R = (x, y, w, h, leaf = 0, more = null) => ({ x: x / 32, y: FOOT + y / 32, w: w / 32, h: h / 32, leaf, arch: 1, px: 32, ...more });
const DEEP = [0, -18, -21, 0, 0], STAIR = 56;
// Dónde está la puerta de esa construcción, o null si no tiene (o si esa se atiende sola, como la ciudad que gira de los aliens).
export function doorOf(w, h) {
  const st = h != null && w.has(h, 'Structure') ? w.get(h, 'Structure') : null; if (!st || st.kind === 'work' || st.kind === 'ruin' || st.kind === 'melt' || st.loose) return null;
  if (st.spire || st.pod) return { x: st.spire ? 0 : 0.19, leaf: 0 };
  if (st.alien) return null;
  if (st.hall) return HALL;
  if (st.igloo || st.kind === 'igloo') return st.igloo ? R(8, 34, 16, 9) : null;
  if (st.folk === 'dwarf') return st.deep ? { ...R(DEEP[st.deep] ?? 0, -30, 12, 11), pass: 24, late: 1 } : st.gate ? R(0, 12, 24, 30) : st.kind === 'hut' ? R(-6, 13, 16, 18, 1) : null;
  if (st.folk === 'orc') return st.kind !== 'hut' ? null : st.horde > 1 ? { ...R(-2, -17, 24, 26), pass: 26, late: 1, from: R(-2, 10, 24, 0).y } : st.horde ? R(-2, 10, 24, 26) : R(0, 12, 14, 22);
  // El bosque: sube por la escalera que da vueltas al tronco; cuando pasa por atrás no se lo ve.
  if (st.folk === 'elf') return st.kind !== 'hut' ? null : st.grove ? { ...R(0, 4, 8, 20), pass: 64, late: 1, way: u => { const a = u * Math.PI * 4.6; return [Math.sin(a) * (13 - u * 3) / 32, (4 - u * STAIR) / 32, Math.cos(a) < -0.15 ? 0 : 1]; } } : R(0, 12, 16, 27);
  if (st.cave != null) return R(0, 6, 12, 18);                            // la boca de la cueva
  if (st.folk === 'neander') return st.kind === 'hut' ? R(0, 12, 16, 18) : null;
  if (st.folk) return null;
  return st.kind === 'hut' || (st.kind === 'camp' && st.level) ? HUT[houseLook(st)] ?? HUT[1] : TOWN[st.kind] ?? null;
}
export const doorTile = (w, h) => { const d = doorOf(w, h); if (!d) return null; const p = w.get(h, 'Position'); return [Math.floor(p.x + d.x), Math.floor(p.y) + 1]; };
const doorX = (w, h) => w.get(h, 'Position').x + doorOf(w, h).x;           // el medio de la puerta dibujada
const passOf = (w, h) => doorOf(w, h)?.pass ?? PASS;
const at = (w, e, d) => { const p = w.get(e, 'Position'); return Math.abs(p.x - d[0] - 0.5) < 0.9 && Math.abs(p.y - d[1] - 0.5) < 0.9; };
// Un paso de la entrada. true: ya está adentro (o esa casa no tiene umbral, o no hubo cómo llegar a él).
export function stepIn(ctx, e, job, h) {
  const { w, grid, tick } = ctx, d = doorTile(w, h); if (!d || job.sill === 'no') return true; const b = w.get(e, 'Brain'), m = w.get(e, 'Mover');
  if (job.sill === 'pass') { w.get(e, 'Position').dir = 'up'; if (b.sill && tick - b.sill.at < passOf(w, h)) return false; b.sill = undefined; const st = w.get(h, 'Structure'); if (st.spire) st.lit = (+st.lit || 0) + 1; return true; }
  if (!job.sill) { const [x, y] = tileOf(w.get(e, 'Position')), path = findPath(grid, x, y, d[0], d[1], { maxNodes: 2000 }); if (!path || path.length > 14) { job.sill = 'no'; return true; } m.path = path; job.sill = 'walk'; job.sillAt = tick; return false; }
  if (m.path.length && tick - job.sillAt < 200) return false;
  m.path = []; if (!at(w, e, d)) { job.sill = 'no'; return true; }
  job.sill = 'pass'; b.sill = { at: tick, in: 1, x: doorX(w, h), h }; w.get(h, 'Structure').openAt = tick; return false;
}
const leave = (w, e, h, tick) => { w.get(e, 'Brain').sill = { at: tick, in: 0, x: doorX(w, h), h }; w.get(h, 'Structure').openAt = tick; w.get(e, 'Position').dir = 'down'; };
// Salió de h (ya no está `inside`): se lo ve aparecer en la puerta.
export function stepOut(w, e, h, tick) {
  const d = doorTile(w, h), p = w.get(e, 'Position'); if (!d || !beside(w, e, h)) return; const st = w.get(h, 'Structure'); if (st.spire) st.lit = Math.max(0, (+st.lit || 1) - 1); if (!at(w, e, d)) return;
  leave(w, e, h, tick); p.dir = 'down';
}
// Cuánto cruzó: 0 afuera, 1 adentro.
export function crossed(b, now, pass = PASS) { const s = b?.sill; if (!s) return 0; const u = (now - s.at) / pass; if (s.in === 2) return u >= 0 && now - s.at < 40 ? 1 : 0; return u < 0 || u > 1.5 ? 0 : s.in ? Math.min(1, u) : Math.max(0, 1 - u); }
// Dónde se dibuja el que está cruzando: { u, x, y, a } (a: cuánto se lo ve), o null. x, y: dónde está parado de verdad.
export function crossing(w, b, now, x, y) {
  const s = b?.sill; if (!s) return null; const d = s.h != null ? doorOf(w, s.h) : null, u = crossed(b, now, d?.pass); if (!u) return null;
  if (!d || d.y == null) return { u, x: x + (s.x - x) * Math.min(1, u * 2.5), y: y - u * 0.42, a: u > 0.55 ? 1 - (u - 0.55) / 0.45 : 1 };
  const p = w.get(s.h, 'Position'), fade = d.late ? 0.86 : 0.6, a = u > fade ? 1 - (u - fade) / (1 - fade) : 1, k = Math.min(1, u * (d.pass ? 6 : 1.8)), foot = p.y + (d.from ?? (d.late && !d.way ? 0.6 : d.y)) - FOOT;
  if (d.way) { const [dx, dy, see] = d.way(Math.max(0, (u - 0.12) / 0.88)); return { u, x: x + (s.x + dx - x) * k, y: y + (p.y + dy - y) * k, a: a * see }; }
  if (d.late) { const v = Math.max(0, (u - 0.2) / 0.8), base = y + (foot - y) * Math.min(1, u * 5); return { u, x: x + (s.x - x) * Math.min(1, u * 1.6), y: base + (p.y + d.y - FOOT - foot) * v, a }; }
  return { u, x: x + (s.x - x) * k, y: y + (foot - 0.12 - y) * u, a };
}

// ---- una pasada por el depósito ----
// before: primero llega, y lo que vino a hacer lo hace cuando ya está adentro (visitStep devuelve 'mid' una vez). Sin eso, ya lo hizo: solo se lo ve.
export function startVisit(ctx, e, h, before = false) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'); if (b.visit || b.inside || b.inDen || h == null || !w.has(h, 'Structure') || (b.alertUntil ?? 0) > tick || w.get(h, 'Structure').deep) return false;
  if (!before && tick < (b.visitAt ?? 0)) return false;
  b.visit = { h, before }; b.visitAt = tick + 90; return true;
}
// true: sigue en eso. 'mid': este tic hace lo suyo. false: terminó (o algo lo asustó).
export function visitStep(ctx, e) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), V = b.visit, m = w.get(e, 'Mover'), quit = () => { b.visit = undefined; if (V.next) m.path = V.next; if (b.sill?.in) b.sill = undefined; return V.before && !V.mid ? 'mid' : false; };
  if (V.mid && m.path.length) { V.next = m.path; m.path = []; }               // ya sabe adónde va después: primero sale
  if (!w.has(V.h, 'Structure') || (b.alertUntil ?? 0) > tick || m.fire || w.has(e, 'Carcass')) return quit();
  if (V.act) { if (V.before && !V.mid && tick - V.at > 8) { V.mid = 1; return 'mid'; } return tick - V.at < 16 || quit(); }
  if (V.out != null) return tick - V.out < passOf(w, V.h) || quit();
  if (V.held != null) {
    b.sill = b.sill?.in === 2 ? b.sill : { at: tick, in: 2, x: doorX(w, V.h), h: V.h };
    if (V.before && !V.mid && tick - V.held >= 4) { V.mid = 1; return 'mid'; }
    if (tick - V.held >= STAY) { V.out = tick; leave(w, e, V.h, tick); } return true;
  }
  if (!stepIn(ctx, e, V, V.h)) return true;
  if (V.sill === 'pass') { V.held = tick; b.sill = { at: tick, in: 2, x: doorX(w, V.h), h: V.h }; return true; }
  V.act = 'pat'; V.at = tick; m.path = []; { const p = w.get(e, 'Position'), q = w.get(V.h, 'Position'); p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face || 1; } return true;   // sin puerta: con las manos
}

// ---- dónde se para el que trabaja en un edificio ----
// Adelante y a un costado de la puerta: así se ve lo que hace. Dos no se paran en el mismo lugar. false: no hay cómo llegar.
const SPOTS = { well: [[1, 0], [-1, 0], [1, 1], [-1, 1]], smithy: [[0, 1], [1, 1], [-1, 1]], mill: [[1, 1], [-1, 1], [2, 1]], press: [[0, 1], [1, 1], [2, 1]], barracks: [[1, 1], [-2, 1], [2, 1], [-1, 2], [1, 2], [0, 2]], tavern: [[1, 1], [-2, 1]] };
export function goFront(ctx, e, h) {
  const { w, grid } = ctx, [x, y] = tileOf(w.get(h, 'Position')), [fx, fy] = tileOf(w.get(e, 'Position')), m = w.get(e, 'Mover'), busy = new Set();
  for (const o of w.query('Person', 'Mover')) if (o !== e) { const M = w.get(o, 'Mover'), q = M.path.at(-1) ?? tileOf(w.get(o, 'Position')); busy.add(q[1] * grid.w + q[0]); }
  const S = w.get(h, 'Structure'); for (const [dx, dy] of S.hall ? [[2, 1], [-2, 1], [3, 1], [-3, 1]] : SPOTS[S.kind] ?? [[1, 1], [-1, 1], [0, 1], [2, 1], [-2, 1]]) {
    const X = x + dx, Y = y + dy, i = Y * grid.w + X; if (!grid.inside(X, Y) || busy.has(i) || grid.blocked[i] || grid.tree[i] || !grid.passable(X, Y)) continue;
    const path = findPath(grid, fx, fy, X, Y, { maxNodes: 6000 }); if (path) { m.path = path; return true; }
  }
  const path = findPath(grid, fx, fy, x, y, { adjacent: true, maxNodes: 6000 }); m.path = path ?? []; return !!path;
}
