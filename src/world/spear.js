// Tirar la lanza de caza: sale de la mano, vuela y queda clavada donde cae. Para volver a usarla hay que ir a buscarla.
// (De cerca no se tira: se clava, como en cualquier pelea. Eso está en world/melee.js.) La dibuja render/arrows.js.
import { burst } from '../core/fx.js';

const LETS_GO = 6, SPEED = 0.45;                                          // en qué tick del gesto la suelta, y cuántas casillas hace por tick
const spotOf = (w, x) => (typeof x === 'object' ? x : w.get(x, 'Position'));   // una criatura chica (la foca) lleva su lugar encima
export function toss(ctx, e, job, x, hit) {
  const { w, tick } = ctx, m = w.get(e, 'Mover'), p = w.get(e, 'Position'), q = spotOf(w, x);
  m.path.length = 0; m.vx = m.vy = 0; m.run = m.sneak = false; p.face = q.x > p.x ? 1 : -1; p.dir = 'side';
  job.act = 'thrust'; w.get(e, 'Brain').strike = tick; job.toss = { at: tick + LETS_GO, hit };
}
// Una piedra a un bicho chico (un conejo, una gallina): se levanta cualquiera del suelo, así que no hay que ir a buscarla.
export function pelt(ctx, e, job, x, hit) { toss(ctx, e, job, x, hit); job.act = null; const b = ctx.w.get(e, 'Brain'); b.strike = null; b.swing = ctx.tick + LETS_GO - 4; job.toss.stone = true; }
// Un paso del tiro: null mientras vuela; cuando llega, true si le dio y false si no. En job.lance queda dónde cayó.
export function tossLands(ctx, e, job, x) {
  const { w, grid, tick, rng } = ctx, S = job.toss, p = w.get(e, 'Position'), q = spotOf(w, x);
  if (tick < S.at) { p.face = q.x > p.x ? 1 : -1; return null; }
  if (!S.land) {
    const d = Math.hypot(q.x - p.x, q.y - p.y) || 1, over = S.hit ? 0 : 0.6 + rng() * 0.7, x1 = q.x + (q.x - p.x) / d * over, y1 = q.y + (S.hit ? 0 : 0.3) + (q.y - p.y) / d * over;
    const x0 = p.x + p.face * 0.6, y0 = p.y - 0.15, T = Math.max(2, Math.round(Math.hypot(x1 - x0, y1 - y0) / SPEED));
    job.act = null; w.get(e, 'Brain').swing = tick - 4;                    // la mano queda estirada, ya sin la lanza
    S.land = tick + T;
    if (S.stone) { (grid.tossed ??= []).push({ x0, y0: y0 - 0.35, x1, y1, at: tick, T, small: true }); if (grid.tossed.length > 20) grid.tossed.shift(); return null; }
    job.lance = { x: x1, y: y1 };
    (grid.spears ??= []).push({ by: e, x0, y0, x1, y1, at: tick, T, miss: true, until: tick + 1500 });
  }
  if (tick < S.land) return null;
  job.toss = null; job.act = null; if (S.hit) burst(q.x, q.y - 0.2, 'dust', rng);
  return S.hit;
}
// La levanta (o la deja: terminó de cazar).
export function pickUp(grid, e, job) { job.lance = null; if (grid.spears) grid.spears = grid.spears.filter(s => s.by !== e); }
