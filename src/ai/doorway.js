// Entrar y salir por la puerta, a la vista: camina hasta el umbral, cruza y recién ahí queda adentro; al salir aparece en la puerta. Por ahora lo usan la torre y las
// vainas de los aliens, que tienen la puerta dibujada siempre en el mismo lugar. Para sumar otra construcción alcanza con decir en doorTile dónde está su umbral.
// Brain.sill: { at, in, x } es el paso que está dando; la casa se entera por Structure.openAt (la puerta abierta) y Structure.lit (cuántos hay adentro; solo en la torre: en las vainas `lit` es el calor, hearth.js).
import { findPath } from './pathfinding.js';
import { tileOf } from './senses.js';
import { beside } from './bedtime.js';

export const PASS = 12;                                                    // lo que tarda en cruzar, en tics
export const doorTile = (w, h) => { const st = h != null && w.has(h, 'Structure') ? w.get(h, 'Structure') : null; if (!st?.spire && !st?.pod) return null; const [x, y] = tileOf(w.get(h, 'Position')); return [x, y + 1]; };
const doorX = (w, h) => w.get(h, 'Position').x + (w.get(h, 'Structure').spire ? 0 : 0.19);   // el medio de la puerta dibujada: la de la vaina está un poco a la derecha
const at = (w, e, d) => { const p = w.get(e, 'Position'); return Math.abs(p.x - d[0] - 0.5) < 0.9 && Math.abs(p.y - d[1] - 0.5) < 0.9; };
// Un paso de la entrada. true: ya está adentro (o esa casa no tiene umbral, o no hubo cómo llegar a él).
export function stepIn(ctx, e, job, h) {
  const { w, grid, tick } = ctx, d = doorTile(w, h); if (!d || job.sill === 'no') return true; const b = w.get(e, 'Brain'), m = w.get(e, 'Mover');
  if (job.sill === 'pass') { w.get(e, 'Position').dir = 'up'; if (tick - b.sill.at < PASS) return false; b.sill = undefined; const st = w.get(h, 'Structure'); if (st.spire) st.lit = (+st.lit || 0) + 1; return true; }
  if (!job.sill) { const [x, y] = tileOf(w.get(e, 'Position')), path = findPath(grid, x, y, d[0], d[1], { maxNodes: 2000 }); if (!path) { job.sill = 'no'; return true; } m.path = path; job.sill = 'walk'; job.sillAt = tick; return false; }
  if (m.path.length && tick - job.sillAt < 200) return false;
  m.path = []; if (!at(w, e, d)) { job.sill = 'no'; return true; }
  job.sill = 'pass'; b.sill = { at: tick, in: 1, x: doorX(w, h) }; w.get(h, 'Structure').openAt = tick; return false;
}
export function stepOut(w, e, h, tick) {
  const d = doorTile(w, h), b = w.get(e, 'Brain'); if (!d || !b.inside || !beside(w, e, h)) return; const st = w.get(h, 'Structure'); if (st.spire) st.lit = Math.max(0, (+st.lit || 1) - 1); if (!at(w, e, d)) return;
  b.sill = { at: tick, in: 0, x: doorX(w, h) }; st.openAt = tick; w.get(e, 'Position').dir = 'down';
}
// Cuánto cruzó: 0 afuera, 1 adentro. Con eso lo dibuja render/entity-render.js.
export const crossed = (b, now) => { const s = b?.sill; if (!s) return 0; const u = (now - s.at) / PASS; return u < 0 || u > 1.5 ? 0 : s.in ? Math.min(1, u) : Math.max(0, 1 - u); };
