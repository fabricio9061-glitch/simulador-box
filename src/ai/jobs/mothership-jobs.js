// Lo que hace la gente (y algún animal) con la nave nodriza cerca (world/mothership-mind.js): el curioso se arrima a mirarla, y al que
// acaban de devolver le cuesta un rato entender dónde está. El que se anima, busca su arco y le tira (ShootShip): el daño es de world/ship-harm.js.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { nearShip } from '../../world/mothership-mind.js?v=657';
import { harm, out } from '../../world/ship-harm.js?v=657';
import { RANGE, aim, arrowDamage, bowOdds, bowReady, gearUp, shotLands } from '../../world/bow.js?v=657';
import { practice, skill } from '../../world/skills.js';
import { tally } from '../../world/brawl.js?v=657';
import { feel } from '../../world/feelings.js';
import { driftE } from '../inner.js';

// Qué tan lejos le queda para la flecha, contando que hay que tirar para arriba.
const reach = (C, p) => Math.hypot(Math.max(0, Math.hypot(C.x - p.x, C.y - p.y) - (C.kind === 'madre' ? 3 : 0.5)), C.z * 0.72);
const walk = (ctx, e, x, y) => { const q = ctx.grid.nearbyTile(ctx.rng, Math.floor(x), Math.floor(y), 2), [a, b] = tileOf(ctx.w.get(e, 'Position')), path = q && findPath(ctx.grid, a, b, q[0], q[1], { gates: true, maxNodes: 2500 }); if (path) ctx.w.get(e, 'Mover').path = path; return !!path; };
// A cuál: la que tenga más a tiro; si puede, al platillo que se está llevando a alguien.
function target(ctx, e) {
  const p = ctx.w.get(e, 'Position'); let best = null, bs = Infinity;
  for (const C of ctx.grid.nave?.crafts ?? []) { if (!out(C) || C.s === 'come' && C.z > 9 || C.s === 'leave' && C.z > 8) continue; const s = reach(C, p) - (C.s === 'lift' || C.s === 'scan' ? 2 : 0) - (C.kind === 'plato' ? 0.6 : 0); if (s < bs) { bs = s; best = C; } }
  return best;
}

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
  ShootShip: {
    label: 'Le tira flechas a la nave nodriza',
    start(ctx, e, job) { job.t = 0; job.cd = 0; job.lost = 0; job.phase = bowReady(ctx.w, e) ? 'shoot' : 'arm'; job.go = false; ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), M = w.get(e, 'Mover'), b = w.get(e, 'Brain'), no = () => { b.noShip = tick + 150; return 'FAIL'; };
      if (++job.t > 1200 || !grid.nave) return 'DONE';
      if (job.phase === 'arm') {                                          // corre al almacén a buscar el arco
        job.label = 'Corre a buscar un arco';
        const st = w.get(e, 'Home')?.storage, q = st != null ? w.get(st, 'Position') : null; if (!q) return no();
        if (Math.hypot(q.x - p.x, q.y - p.y) < 3.2) { gearUp(w, e, w.get(st, 'Inventory')); if (!bowReady(w, e)) return no(); job.phase = 'shoot'; M.path.length = 0; return 'RUNNING'; }
        M.run = true; if (!M.path.length) { if (job.go) return no(); job.go = true; if (!walk(ctx, e, q.x, q.y + 1.6)) return no(); }
        return 'RUNNING';
      }
      let C = job.C; if (!C || !grid.nave.crafts.includes(C) || !out(C) || (!job.shot && tick % 30 === 0)) { if (job.shot) { job.shot = null; job.act = null; } C = job.C = target(ctx, e); } if (!C) return 'DONE';
      const y = C.y - C.z, d = reach(C, p), what = C.kind === 'madre' ? 'a la nave nodriza' : 'a un platillo';
      if (job.shot) {
        const hit = shotLands(ctx, e, job, C.x, y); if (hit == null) return 'RUNNING';
        job.cd = tick + 9 + Math.floor(rng() * 6); if (!hit) return 'RUNNING';
        practice(ctx, e, 'hunt', 0.01); tally(grid, 'flechaNave'); grid.nave.shooters = { at: tick };
        if (harm(w, grid, C, arrowDamage(rng) / 34 * (C.kind === 'madre' ? 2.2 : 3), tick, { e })) { feel(w, e, 'orgullo', C.kind === 'madre' ? 'volteó la nave nodriza' : 'volteó un platillo', tick, 1200); driftE(w, e, 'bold', 0.04, C.kind === 'madre' ? 'volteó la nave nodriza' : 'volteó un platillo', tick); }
        return 'RUNNING';
      }
      if (!bowReady(w, e)) { if (job.again) return no(); job.again = true; job.phase = 'arm'; job.go = false; return 'RUNNING'; }   // se quedó sin flechas: por si hay más
      if (d > RANGE + 0.4) {
        job.label = `Corre a tirarle ${what}`; M.run = true;
        if (!M.path.length || tick % 40 === 0) { const f = Math.hypot(C.x - p.x, C.y - p.y) || 1, k = Math.min(1, 3 / f); if (!walk(ctx, e, C.x + (p.x - C.x) * k, C.y + (p.y - C.y) * k) && ++job.lost > 3) return no(); }
        return 'RUNNING';
      }
      M.path.length = 0; M.run = false; job.label = `Le tira flechas ${what}`; p.face = C.x > p.x ? 1 : -1;
      if (tick >= job.cd) aim(ctx, e, job, C.x, y, rng() < bowOdds((C.kind === 'madre' ? 0.85 : 0.6) * (0.75 + 0.5 * skill(w, e, 'hunt')) * ((C.dodge ?? 0) > tick ? 0.6 : 1), d));
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.shot = null; job.C = null; ctx.w.get(e, 'Mover').run = false; },
  },
  ShipDazed: {
    label: 'No entiende qué le pasó',
    start(ctx, e) { ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e) { const p = ctx.w.get(e, 'Position'), t = ctx.tick - (ctx.w.get(e, 'Brain').ufo?.at ?? -999); if (t % 28 === 0) p.face = -(p.face ?? 1); return t < 90 ? 'RUNNING' : 'DONE'; },
    end() {},
  },
};
