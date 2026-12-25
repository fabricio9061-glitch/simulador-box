// Nadie duerme ni descansa con el cuerpo en el agua. El que se echó en la orilla y siente que se moja (porque estaba mal ubicado, o
// porque el lago subió) se levanta, camina hasta el lugar seco más cercano y ahí sigue con lo que hacía.
// Vale para cualquier trabajo que lo deje echado: lo llama systems/ai.js. Las clucas y las madres en su nido no se mueven: el nido ya
// se elige en seco.
import { findPath } from './pathfinding.js';
import { halfLong } from '../world/bodies-apart.js';
import { FEET, freeAt } from '../world/solid.js';
import { dryBody, dryNear, dryTile } from '../world/waterline.js';

const NESTING = new Set(['Brood', 'NestBuild']);
const lying = b => (b.asleep || b.resting) && !b.inDen && !b.inside;

// ¿Queda en seco si se echa en esa casilla? (para elegir dónde)
export const dryFor = (w, e, grid) => { const half = halfLong(w, e); return (x, y) => dryTile(grid, x, y, half); };
// Antes del paso del trabajo: ¿todavía va camino a lo seco?
export function headingDry(w, e, b, job) {
  if (!job.dry) return false;
  const m = w.get(e, 'Mover');
  if (m && m.path.length && !m.swim && !m.fire) return true;
  b.asleep = job.dry.asleep; b.resting = job.dry.resting; job.dry = null;
  return false;
}
// Después del paso: si quedó echado en el agua, se levanta. Devuelve true si salió a buscar lugar seco.
export function leaveWetBed(ctx, e, b, job) {
  if (!lying(b) || job.dry || NESTING.has(job.type) || job.nest || (ctx.tick + e) % 8) return false;
  const { w, grid } = ctx, m = w.get(e, 'Mover'), p = w.get(e, 'Position');
  if (!m || m.path.length || m.swim || m.out || (job.wetTries ?? 0) > 3) return false;
  const half = halfLong(w, e), cx = Math.floor(p.x), cy = Math.floor(p.y);
  if (dryBody(grid, p.x, p.y + FEET, half)) return false;
  job.wetTries = (job.wetTries ?? 0) + 1;
  const to = dryNear(grid, p.x, p.y, half, (x, y) => (x !== cx || y !== cy) && grid.passable(x, y, false) && freeAt(grid, w, x + 0.5, y + 0.5 + FEET, 0.1));
  const path = to && findPath(grid, cx, cy, to[0], to[1], { maxNodes: 400 });
  if (!path?.length) return false;
  m.path = path;
  job.dry = { asleep: b.asleep, resting: b.resting };
  b.asleep = b.resting = false;
  return true;
}
