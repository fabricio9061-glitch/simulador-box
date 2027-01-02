// Nadie duerme ni descansa con el cuerpo en el agua ni encima de un fuego (1 ene). El que se echó en la orilla y siente que se moja (porque estaba mal ubicado, o
// porque el lago subió) se levanta, camina hasta el lugar seco más cercano y ahí sigue con lo que hacía.
// Vale para cualquier trabajo que lo deje echado: lo llama systems/ai.js. Las clucas y las madres en su nido no se mueven: el nido ya
// se elige en seco.
import { findPath } from './pathfinding.js';
import { halfLong } from '../world/bodies-apart.js';
import { FEET, freeAt } from '../world/solid.js';
import { dryBody, dryNear, dryTile } from '../world/waterline.js';
import { overFire } from '../world/fire-ring.js';
import { crawlOff, lyingHalf } from '../world/off-fire.js';

const NESTING = new Set(['Brood', 'NestBuild']);
const lying = b => (b.asleep || b.resting) && !b.inDen && !b.inside;

// ¿Queda en seco, y lejos del fuego, si se echa en esa casilla? (para elegir dónde) 0,2: lo que se corre adentro de la casilla.
const coolTile = (grid, w, x, y, half) => !overFire(grid, w, x + 0.5, y + 0.3 + FEET, half + 0.2) && !overFire(grid, w, x + 0.5, y + 0.7 + FEET, half + 0.2);
export const dryFor = (w, e, grid) => { const half = halfLong(w, e), long = lyingHalf(w, e); return (x, y) => dryTile(grid, x, y, half) && coolTile(grid, w, x, y, long); };
// Antes del paso del trabajo: ¿todavía va camino a lo seco?
export function headingDry(w, e, b, job) {
  if (!job.dry) return false;
  const m = w.get(e, 'Mover');
  if (m && m.path.length && !m.swim && !m.fire) return true;
  b.asleep = job.dry.asleep; b.resting = job.dry.resting; job.dry = null;
  return false;
}
// Después del paso: si quedó echado en el agua, se levanta. Devuelve 'agua' o 'fuego' si salió a buscar otro lugar.
// Encima de un fuego no espera: se fija en el mismo paso en que se acuesta. El que no puede caminar (herido, pariendo, sin lugar cerca) se arrastra.
export function leaveWetBed(ctx, e, b, job) {
  if (!lying(b) || job.dry) return false;
  const { w, grid } = ctx, p = w.get(e, 'Position'), m = w.get(e, 'Mover'), long = lyingHalf(w, e);
  const hot = !b.borne && !m?.swim && !!overFire(grid, w, p.x, p.y + FEET, long);
  if (!hot && (NESTING.has(job.type) || job.nest || (ctx.tick + e) % 8)) return false;
  if (!m || m.path.length || m.swim || m.out) return false;
  if (hot && (b.down || b.captive || NESTING.has(job.type) || job.nest || (job.hotTries ?? 0) > 3)) { crawlOff(w, grid, e); return false; }
  if (!hot && (job.wetTries ?? 0) > 3) return false;
  const half = halfLong(w, e), cx = Math.floor(p.x), cy = Math.floor(p.y);
  if (!hot && dryBody(grid, p.x, p.y + FEET, half)) return false;
  const tries = hot ? 'hotTries' : 'wetTries'; job[tries] = (job[tries] ?? 0) + 1;
  const used = new Set(); if (hot) for (const o of w.query('Brain', 'Position')) if (o !== e && lying(w.get(o, 'Brain'))) { const q = w.get(o, 'Position'); used.add(Math.floor(q.y) * grid.w + Math.floor(q.x)); }   // no encima de otro que duerme
  const to = dryNear(grid, p.x, p.y, half, (x, y) => (x !== cx || y !== cy) && grid.passable(x, y, false) && !used.has(y * grid.w + x) && coolTile(grid, w, x, y, long) && freeAt(grid, w, x + 0.5, y + 0.5 + FEET, 0.1));
  const path = to && findPath(grid, cx, cy, to[0], to[1], { maxNodes: 400 });
  if (!path?.length) { if (hot) crawlOff(w, grid, e); return false; }
  m.path = path;
  job.dry = { asleep: b.asleep, resting: b.resting };
  b.asleep = b.resting = false;
  return hot ? 'fuego' : 'agua';
}
