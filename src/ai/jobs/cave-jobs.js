// Los neandertales y las cuevas (world/cave-art.js): ir a ver si una está libre para vivir, y dejar una marca en la pared de la entrada.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { hash } from '../../core/rng.js';
import { burst } from '../../core/fx.js';
import { feel } from '../../world/feelings.js';
import { practice } from '../../world/skills.js';
import { lifeStage } from '../../entities/spawn.js';
import { isNeander } from '../../data/races.js?v=941';
import { bearIn, caveNear, caveOf, freeWall, leaveMark, lowName, memo, peopleIn, reasonOf, redNear, settleCave } from '../../world/cave-art.js?v=941';

const goTo = (ctx, e, x, y, adjacent = false) => { const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, { adjacent, maxNodes: 9000 }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (w, e, x, y) => { const p = w.get(e, 'Position'); return Math.hypot(p.x - x - 0.5, p.y - y - 0.5); };
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const other = (ctx, type, e) => { for (const o of ctx.w.query('Person', 'Brain', 'Home')) if (o !== e && (ctx.w.get(o, 'Home').village ?? 0) === (ctx.village.id ?? 0) && ctx.w.get(o, 'Brain').job?.type === type) return true; return false; };

// Desde neanderScores (neander-jobs.js), con lo demás ya pesado.
export function caveScores(ctx, e, S) {
  const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), job = b.job?.type, hour = ctx.clock.hour, n = w.get(e, 'Needs'), cd = b.cooldown ?? {}, can = k => job === k || tick >= (cd['no' + k] ?? 0), m = mindOf(w, e);
  if (!isNeander(w, e) || lifeStage(w, e) === 'young' || v.trek || n.hunger < 0.4 || (n.thirst ?? 1) < 0.35 || n.energy < 0.3) return;
  if (job === 'SeeCave') S.SeeCave = 0.72;
  else if (can('SeeCave') && hour > 6 && hour < 17 && caveOf(w, v) == null && !other(ctx, 'SeeCave', e) && caveNear(w, grid, v, tick) >= 0) S.SeeCave = (w.get(e, 'Home')?.hut == null ? 0.62 : 0.28) + 0.25 * m.curious;   // sin techo, es lo primero que se busca
  if (job === 'PaintCave') { S.PaintCave = b.job.left < 240 ? 0.95 : 0.7; return; }   // con la mano ya en la pared, termina
  if (!can('PaintCave') || hour < 7.5 || hour > 16.5 || n.hunger < 0.5 || tick - memo(w, e).at < TPD * 0.8) return;
  const h = caveOf(w, v), c = h != null ? grid.caves?.[w.get(h, 'Structure').cave] : null; if (!c || !freeWall(c) || other(ctx, 'PaintCave', e)) return;
  const R = reasonOf(w, e, tick); if (R) S.PaintCave = 0.36 + 0.28 * m.curious + R.pull + (memo(w, e).has ? 0.15 : 0);
}

export const CAVE_JOBS = {
  SeeCave: {
    label: 'Yendo a mirar una cueva',
    start(ctx, e, job) { const { w, grid, tick, village: v } = ctx; job.k = caveNear(w, grid, v, tick); job.t = 0; const c = grid.caves?.[job.k]; job.ok = !!c && goTo(ctx, e, c.x, c.y + 1); if (c) job.label = `Yendo a mirar la ${lowName(c)}`; if (!job.ok) { rest(ctx, e, 'SeeCave', TPD / 2); if (c) (v.caveNo ??= {})[job.k] = tick; } },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, c = grid.caves?.[job.k]; if (!job.ok || !c || ++job.t > 3500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING'; if (gap(w, e, c.x, c.y + 1) > 1.6) return 'FAIL';
      w.get(e, 'Position').dir = 'up'; job.label = `Oliendo la entrada de la ${lowName(c)}`; if ((job.sniff = (job.sniff ?? 0) + 1) < 70) return 'RUNNING';
      if (peopleIn(w, job.k) != null) return 'DONE';
      if (bearIn(w, grid, job.k)) { (v.caveNo ??= {})[job.k] = tick; feel(w, e, 'miedo', 'olió un oso en la cueva', tick, 200); return 'DONE'; }
      settleCave(w, grid, v, job.k, e, tick); feel(w, e, 'alegria', 'encontró una cueva para los suyos', tick, 400); return 'DONE';
    },
    end(ctx, e) { rest(ctx, e, 'SeeCave', TPD / 3); },
  },
  // Primero junta con qué: tierra roja al lado de una veta de hierro, o carbón del fuego. Sin nada a mano, hunde los dedos en la pared.
  PaintCave: {
    label: 'Yendo a dejar una marca en la cueva',
    start(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, h = caveOf(w, v), k = h != null ? w.get(h, 'Structure').cave : -1, c = grid.caves?.[k], R = reasonOf(w, e, tick); job.t = 0; job.ok = false; if (!c || !R) { rest(ctx, e, 'PaintCave', 300); return; }
      job.k = k; job.R = R; const M = memo(w, e), red = redNear(grid, c), H = v.storage != null ? w.get(v.storage, 'Position') : null, likes = hash(e, Math.floor(tick / TPD), 57);
      if (M.has && tick - M.has.at < TPD * 2 && (M.has.col !== 'dug' || R.k === 'lines')) { job.col = M.has.col; job.left = M.has.left; }   // lo dejó por la mitad (se hizo de noche, tuvo hambre): ya tiene con qué
      else if (red && likes < 0.65 && goTo(ctx, e, ...red, true)) { job.col = 'red'; job.from = red; job.label = 'Yendo a buscar tierra roja'; } else if (H && (R.k !== 'lines' || likes < 0.85) && goTo(ctx, e, ...tileOf(H), true)) { job.col = 'coal'; job.from = tileOf(H); job.label = 'Yendo a buscar carbón del fuego'; }
      else { job.col = 'dug'; if (R.k !== 'lines') job.R = { ...R, k: 'lines' }; }   // con los dedos solos no sale una mano
      job.phase = job.from ? 'fetch' : 'go'; job.ok = job.from ? true : this.near(ctx, e, job); if (!job.ok) rest(ctx, e, 'PaintCave', TPD / 3);
    },
    near(ctx, e, job) { const { grid } = ctx, c = grid.caves[job.k], s = (c.art?.length ?? 0) % 2 ? 1 : -1; for (const [x, y] of [[s * 2, 1], [s * 2, 0], [s, 1], [s * 3, 1], [-s * 2, 1], [0, 1]]) if (grid.passable(c.x + x, c.y + y) && goTo(ctx, e, c.x + x, c.y + y)) { job.at = [c.x + x, c.y + y]; return true; } return false; },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx, c = grid.caves?.[job.k], p = w.get(e, 'Position'); if (!job.ok || !c || !freeWall(c) || ++job.t > 5000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      if (job.phase === 'fetch') {
        if (gap(w, e, ...job.from) > 2.4) return 'FAIL'; p.dir = 'side'; p.face = Math.sign(job.from[0] + 0.5 - p.x) || p.face; job.act = 'pat'; job.label = job.col === 'red' ? 'Juntando tierra roja' : 'Eligiendo un carbón apagado';
        if ((job.dig = (job.dig ?? 0) + 1) < 80) return 'RUNNING'; job.act = null; job.phase = 'go'; memo(w, e).has = { col: job.col, at: tick }; job.label = `Yendo a la ${lowName(c)} a dejar una marca`; return this.near(ctx, e, job) ? 'RUNNING' : 'FAIL';
      }
      if (gap(w, e, ...job.at) > 1.3) return 'FAIL'; p.dir = 'side'; p.face = Math.sign(c.x + 0.5 - p.x) || p.face; job.act = 'reach'; job.left ??= 240;
      job.label = job.R.k === 'hand' ? 'Apoya la mano en la pared y sopla el color alrededor' : job.R.k === 'dots' ? 'Marcando puntos en la pared con la yema del dedo' : job.col === 'dug' ? 'Hundiendo los dedos en la pared' : 'Trazando rayas en la pared con los dedos';
      if (job.left % 50 === 0) burst(p.x + p.face * 0.4, p.y - 0.8, 'dust', rng); if (--job.left > 0) return 'RUNNING';
      memo(w, e).has = null; leaveMark(w, v, c, e, job.R, job.col, tick); feel(w, e, job.R.id.startsWith('pena') ? 'tristeza' : 'orgullo', 'dejó su marca en la pared de la cueva', tick, 400); practice(ctx, e, 'build', 0.01); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; const H = memo(ctx.w, e).has; if (H && job.left > 0) H.left = job.left; rest(ctx, e, 'PaintCave', 300); },
  },
};
export function caveThought(w, e) {
  const j = w.get(e, 'Brain').job, t = j?.type;
  if (t === 'SeeCave') return 'Roca arriba y roca a los lados. Si no huele a oso, es nuestra.';
  if (t === 'PaintCave') return !j.R ? '' : j.R.id.startsWith('pena') ? 'Que quede algo acá, aunque ya no esté.' : j.R.id.startsWith('hijo') ? 'Cuando crezca le voy a mostrar esta mano.' : j.R.k === 'dots' ? 'Uno por cada una. Así no me olvido.' : 'Saco la mano, y la mano se queda.';
  return '';
}
