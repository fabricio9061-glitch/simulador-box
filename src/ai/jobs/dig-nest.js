// Desenterrar un nido de tortuga (de mar o de tierra): el que lo olió de noche va hasta ahí, escarba y se come los huevos con
// el hocico en el pozo. Quién lo huele y cuándo se decide en world/shore-life.js y world/tortoises.js (dejan b.digNest).
import { findPath } from '../pathfinding.js';
import { closeIn, closeTo, spotFood } from '../reach.js';
import { tileOf } from '../senses.js';
import { SPECIES } from '../../data/species.js';
import { burst } from '../../core/fx.js';

const DIG = 70, BITE = 12;                                               // lo que tarda en abrirlo, y entre bocado y bocado
const WHO = { fox: 'Un zorro', boar: 'Un jabalí', pig: 'Un cerdo', cerdoli: 'Un cerdolí', snake: 'Una serpiente', bear: 'Un oso', wolf: 'Un lobo' };
const nestAt = (grid, g) => (grid.critterState?.[g.sea ? 'turtleNests' : 'tortNests'] ?? []).find(n => !n.done && n.n > 0 && Math.abs(n.x - g.x) < 0.1 && Math.abs(n.y - g.y) < 0.1);
export function smellsNest(w, e, n, sea, tick) {                          // le llegó el olor: lo tiene en la cabeza un rato
  const b = w.get(e, 'Brain'); if (!b || b.digNest || w.get(e, 'Needs')?.hunger > 0.9) return false;
  b.digNest = { x: n.x, y: n.y, sea, until: tick + 900 }; b.nextThink = Math.min(b.nextThink ?? tick, tick + 5);
  return true;
}
export function digNestScore(ctx, e) {
  const b = ctx.w.get(e, 'Brain'), g = b.digNest;
  if (!g) return 0;
  if (ctx.tick > g.until || !nestAt(ctx.grid, g)) { b.digNest = null; return 0; }
  return 1.15;
}
export const DIG_NEST_JOBS = {
  DigNest: {
    label: 'Huele un nido de tortuga enterrado',
    start(ctx, e, job) {
      const { w, grid } = ctx, g = w.get(e, 'Brain').digNest, n = g && nestAt(grid, g), [x, y] = tileOf(w.get(e, 'Position'));
      const path = n && findPath(grid, x, y, Math.floor(n.x), Math.floor(n.y), { gates: !!SPECIES[w.get(e, 'Species').id].opensGates, adjacent: true, maxNodes: 1200 });
      job.g = g; job.t = 0; job.ate = 0; job.ok = !!path;
      if (path) w.get(e, 'Mover').path = path; else w.get(e, 'Brain').digNest = null;
    },
    step(ctx, e, job) {
      const { w, grid, rng, tick } = ctx, b = w.get(e, 'Brain'), n = job.g && nestAt(grid, job.g);
      if (!job.ok || !n || tick > job.g.until) return 'FAIL';
      const f = spotFood(n.x, n.y);
      if (!job.near && !closeTo(w, e, f)) return w.get(e, 'Mover').path.length ? 'RUNNING' : 'FAIL';
      const at = closeIn(ctx, e, f, job);
      if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      job.t++; job.eat = job.t > DIG;
      if (!job.eat) { job.label = 'Desentierra un nido de tortuga'; if (job.t % 9 === 0) burst(n.x, n.y, 'dust'); return 'RUNNING'; }
      job.label = 'Se come los huevos de tortuga';
      if (job.t % BITE) return 'RUNNING';
      const nd = w.get(e, 'Needs'), id = w.get(e, 'Species').id;
      job.max ??= job.g.sea ? 15 + Math.floor(rng() * 30) : 2 + Math.floor(rng() * 3);   // cuántos se come antes de irse
      const k = Math.min(n.n, job.g.sea ? 4 : 1, job.max - job.ate);
      n.n -= k; job.ate += k; if (job.g.sea) n.raid = (n.raid ?? 0) + k;
      nd.hunger = Math.min(1, nd.hunger + k * (job.g.sea ? 0.012 : 0.05));
      if (n.n > 0 && job.ate < job.max && nd.hunger < 0.97) return 'RUNNING';
      if (n.n <= 0 && job.g.sea) n.done = true;
      const cs = grid.critterState;
      if (job.g.sea) cs.turtleNews = `${WHO[id] ?? 'Un animal'} olfateó un nido de tortuga en la playa y se comió ${job.ate} huevos`;
      else { cs.turtleNews = `${WHO[id] ?? 'Un animal'} desenterró un nido de tortuga de tierra y se comió ${job.ate} ${job.ate === 1 ? 'huevo' : 'huevos'}`; (grid.eth ??= {}).tortugaNidoRoto = (grid.eth.tortugaNidoRoto ?? 0) + 1; }
      return 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').digNest = null; },
  },
};
