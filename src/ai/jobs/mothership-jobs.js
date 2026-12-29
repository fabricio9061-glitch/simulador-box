// Lo que hace la gente (y algún animal) con la nave nodriza cerca (world/mothership-mind.js): el curioso se arrima a mirarla, y al que
// acaban de devolver le cuesta un rato entender dónde está.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { nearShip } from '../../world/mothership-mind.js?v=602';

export const SHIP_JOBS = {
  WatchShip: {
    label: 'Mira la nave nodriza',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, p = w.get(e, 'Position'), S = nearShip(grid, p.x, p.y); job.t = 0; job.ok = !!S; if (!S || S.d < 4) return;
      const k = Math.min(1, 3.5 / S.d), q = grid.nearbyTile(rng, Math.floor(S.C.x + (p.x - S.C.x) * k), Math.floor(S.C.y + (p.y - S.C.y) * k), 2); if (!q) return;
      const [x, y] = tileOf(p), path = findPath(grid, x, y, q[0], q[1], { gates: true, maxNodes: 1200 }); if (path) { w.get(e, 'Mover').path = path; job.label = 'Se acerca a ver qué son esas luces'; }
    },
    step(ctx, e, job) {
      const { w, grid } = ctx, p = w.get(e, 'Position'), S = nearShip(grid, p.x, p.y); if (!job.ok || !S || S.d > 14) return 'FAIL';
      if (w.get(e, 'Mover').path.length && S.d > 3) return ++job.t > 260 ? 'DONE' : 'RUNNING';
      w.get(e, 'Mover').path.length = 0; job.label = 'Mira la nave nodriza'; p.face = S.C.x > p.x ? 1 : -1;
      if (++job.t < 200) return 'RUNNING';
      const k = grid.nave.know.get(e); if (k?.st === 'look' && k.kin == null) { k.st = 'nada'; k.at = ctx.tick; }   // ya la miró: sigue con lo suyo
      return 'DONE';
    },
    end() {},
  },
  ShipDazed: {
    label: 'No entiende qué le pasó',
    start(ctx, e) { ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e) { const p = ctx.w.get(e, 'Position'), t = ctx.tick - (ctx.w.get(e, 'Brain').ufo?.at ?? -999); if (t % 28 === 0) p.face = -(p.face ?? 1); return t < 90 ? 'RUNNING' : 'DONE'; },
    end() {},
  },
};
