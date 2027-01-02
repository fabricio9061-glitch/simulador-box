// Armarse un refugio provisional, ponerle hojas nuevas o desarmarlo (world/lean-to.js). Junta las ramas del pie de un árbol (no lo tala ni saca nada del almacén), las lleva y las va poniendo.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { put } from '../../entities/inventory.js';
import { burst } from '../../core/fx.js';
import { raceOf } from '../../data/races.js?v=940';
import { LASTS, beginLean, dropLean, leanSpot, leanTask, moveInLean, tellLean } from '../../world/lean-to.js?v=940';
import { nameOf } from '../../world/family.js';

const GATHER = 45, BUILD = 160, FIX = 110, UNDO = 90;
const fail = (w, e, tick) => { (w.get(e, 'Brain').cooldown ??= {}).LeanTo = tick + 300; return 'FAIL'; };   // que no vuelva a empezar enseguida
const arrived = (w, e) => !w.get(e, 'Mover').path.length;
const go = (ctx, e, x, y, adjacent = false) => { const path = findPath(ctx.grid, ...tileOf(ctx.w.get(e, 'Position')), x, y, { adjacent, maxNodes: 4000 }); if (path) ctx.w.get(e, 'Mover').path = path; return !!path; };
const front = (ctx, e, [x, y]) => [[0, 1], [-1, 1], [1, 1], [-2, 0], [2, 0]].some(([a, b]) => ctx.grid.inside(x + a, y + b) && ctx.grid.passable(x + a, y + b) && go(ctx, e, x + a, y + b));
// De dónde saca: los enanos, piedras sueltas al lado de una roca; los demás, lo caído al pie de un árbol o una mata. Sin nada cerca, pasto alto: lo junta ahí mismo.
function stuff(ctx, e, race) {
  const { w, grid } = ctx, [x, y] = tileOf(w.get(e, 'Position')), W = grid.w; let best = null, bd = 15;
  for (let dy = -14; dy <= 14; dy++) for (let dx = -14; dx <= 14; dx++) {
    if (!grid.inside(x + dx, y + dy)) continue; const i = (y + dy) * W + x + dx, k = race === 'dwarf' && grid.ore?.[i] ? 0.6 : grid.tree[i] ? 1 : grid.bush[i] ? 1.3 : 0; if (!k) continue;
    const d = Math.hypot(dx, dy) * k; if (d < bd) { bd = d; best = [x + dx, y + dy]; }
  }
  return best;
}
const WORDS = { dwarf: 'piedras', orc: 'varas y cueros', alien: null, neander: 'ramas y cueros', elf: 'ramas que doblar' };

export const LEAN_JOBS = {
  LeanTo: {
    label: 'Armando un refugio',
    start(ctx, e, job) {
      const { w } = ctx, T = leanTask(ctx, e); job.ok = false; job.act = null; if (!T) return;
      const race = job.race = raceOf(w, e); job.k = T.k; job.of = T.e ?? e; job.h = T.h ?? null; job.at = null; job.t = 0;
      if (job.k === 'undo') { job.phase = 'go'; job.label = 'Va a desarmar su refugio: ya tiene casa'; job.ok = front(ctx, e, tileOf(w.get(job.h, 'Position'))); return; }
      if (job.h == null) { job.at = leanSpot(w, ctx.grid, ctx.village, e, race); if (!job.at) return; }
      const what = race in WORDS ? WORDS[race] : 'ramas y hojas', from = what && stuff(ctx, e, race);
      job.label = what ? job.of !== e ? `Juntando ${what} para el refugio de ${nameOf(w, job.of)}` : `Juntando ${what} para ${job.k === 'fix' ? 'arreglar su refugio' : 'un refugio'}` : 'Derritiendo tierra para un refugio';
      if (from && go(ctx, e, ...from, true)) { job.phase = 'fetch'; job.left = GATHER; job.ok = true; } else { job.phase = 'go'; job.ok = this.toSite(ctx, e, job); }
    },
    toSite(ctx, e, job) { return front(ctx, e, job.h != null ? tileOf(ctx.w.get(job.h, 'Position')) : job.at); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx; job.act = null;
      if (!job.ok || ++job.t > 2400) { (w.get(e, 'Brain').cooldown ??= {}).LeanTo = tick + 700; return 'FAIL'; }
      if (job.h != null && !w.has(job.h, 'Structure')) return fail(w, e, tick);
      if (!arrived(w, e)) return 'RUNNING';
      if (job.phase === 'fetch') {
        job.act = 'pat'; if (--job.left > 0) return 'RUNNING';
        job.phase = 'go'; return this.toSite(ctx, e, job) ? 'RUNNING' : fail(w, e, tick);
      }
      if (job.phase === 'go') {
        if (job.h == null) {                                               // mientras juntaba pudo cambiar todo: busca de nuevo si ahí ya no entra
          const now = leanSpot(w, grid, ctx.village, e, job.race, job.at); if (!now) return fail(w, e, tick);
          const p = w.get(e, 'Position'); if (Math.hypot(now[0] + 0.5 - p.x, now[1] + 0.5 - p.y) > 2.6) { job.at = now; if (!front(ctx, e, now) || (job.moves = (job.moves ?? 0) + 1) > 3) return fail(w, e, tick); return 'RUNNING'; }
          job.h = beginLean(w, grid, ctx.village, e, now, job.race, tick, [job.of]);
        }
        job.phase = 'work'; job.left = job.k === 'fix' ? FIX : UNDO;
        job.label = job.k === 'undo' ? 'Desarmando su refugio para aprovechar las ramas' : job.k === 'fix' ? 'Arreglando su refugio' : job.of !== e ? `Armando un refugio para ${nameOf(w, job.of)}` : 'Armando un refugio';
      }
      const st = w.get(job.h, 'Structure'), p = w.get(e, 'Position'), q = w.get(job.h, 'Position'); job.act = 'pat'; if (Math.abs(q.x - p.x) > 0.3) p.face = Math.sign(q.x - p.x);
      if (tick % 40 === 0) burst(q.x - 0.6 + ctx.rng() * 1.2, q.y - 0.2, job.race === 'dwarf' ? 'dust' : 'wood');
      if (job.k === 'make') {
        if (job.of !== e && !st.who.includes(job.of) && w.has(job.of, 'Brain')) moveInLean(w, job.h, job.of);
        st.done = Math.min(1, st.done + 1 / BUILD); if (st.done < 1) return 'RUNNING';
        st.until = tick + LASTS; w.get(e, 'Brain').leanFor = undefined; tellLean(w, ctx.village, e, st, tick); return 'DONE';
      }
      if (--job.left > 0) return 'RUNNING';
      if (job.k === 'fix') { st.until = tick + LASTS; return 'DONE'; }
      dropLean(w, grid, job.h); const inv = w.get(e, 'Inventory'); if (inv && job.race !== 'alien') put(inv, job.race === 'dwarf' ? 'stone' : 'wood', 2); return 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').path = []; },
  },
};
