// Lo primero que hace cualquier raza al llegar: levantar con sus manos el centro de su pueblo (world/race-start.js).
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { burst } from '../../core/fx.js';
import { countOf, take } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { nearestWater } from '../../world/lakes.js';
import { feel } from '../../world/feelings.js';
import { pace, practice } from '../../world/skills.js';
import { storeOf } from '../../world/alien-folk.js?v=742';
import { dropKit } from '../../world/arrival-kit.js?v=742';
import { FIRST, doneOf, newRise, nextNeed, riseOne, seedOf, starting, woodShort } from '../../world/race-start.js?v=742';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const back = (ctx, e) => goTo(ctx, e, ...tileOf(ctx.w.get(ctx.village.storage, 'Position')), { adjacent: true, maxNodes: 8000 });
const rest = (ctx, e, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {}).noFirstWork = ctx.tick + t; };
const doing = (w, type, not) => { let n = 0; for (const o of w.query('Person', 'Brain')) if (o !== not && w.get(o, 'Brain').job?.type === type) n++; return n; };

// chop: las ganas de hachar que tenía antes de que la raza dejara solo lo suyo.
export function startScores(ctx, e, S, chop) {
  if (ctx.village?.kit?.who === e) { S.Unpack = 2; return; }                // recién llega, cargado: primero, dejar la carga
  const { w, tick, village: v } = ctx, race = w.get(e, 'Person').race; if (!race || v?.race !== race || v.evac || S.Stand > 0 || lifeStage(w, e) === 'young') return;
  const st = starting(w, v); if (!st) return; const b = w.get(e, 'Brain'), job = b.job?.type, hungry = w.get(e, 'Needs').hunger < 0.35, need = nextNeed(v, st), short = woodShort(w, v, st), ok = job === 'FirstWork' || tick >= (b.cooldown?.noFirstWork ?? 0);
  if (short > 0 && tick >= (b.cooldown?.noChop ?? 0)) S.Chop = Math.max(chop, hungry ? 0.3 : job === 'Chop' || doing(w, 'Chop', e) < 3 ? 0.72 : 0.2);
  if (ok && (job === 'FirstWork' || st.rise?.left > 0 || need == null || need === 'water' || (need === 'seed' ? seedOf(w, v, e) : countOf(storeOf(w, v), 'wood') > 0)) && (job === 'FirstWork' || doing(w, 'FirstWork', e) < (need === 'seed' ? 1 : 2))) S.FirstWork = hungry ? 0.3 : 0.8;
}

const SAYS = { orc: k => (k < 4 ? 'Tallando el tótem' : 'Parando el tótem'), dwarf: k => (k < 6 ? 'Cavando la boca del túnel' : 'Poniendo los puntales del túnel'), alien: () => 'Dándole forma a la cápsula con luz', neander: k => (k < 3 ? 'Rodeando de piedras el lugar del fuego' : 'Prendiendo el hogar'), elf: k => (k ? 'Regando la semilla' : 'Plantando la semilla del árbol madre') };
const ACT = { orc: k => (k < 4 ? 'knife' : 'hammer'), dwarf: k => (k < 6 ? 'pat' : 'hammer'), alien: () => 'beam', neander: () => 'pat', elf: () => 'pat' }, PUFF = { orc: 'dust', dwarf: 'soil', alien: 'spark', elf: 'soil', neander: 'dust' };
const TIME = { orc: 130, dwarf: 110, alien: 100, elf: 100, neander: 100 };

export const START_JOBS = {
  Unpack: {
    label: 'Buscando dónde dejar la carga',
    start(ctx, e, job) { job.t = 0; job.ok = ctx.village?.kit?.who === e; if (job.ok) back(ctx, e); },
    step(ctx, e, job) {
      const { w, rng, village: v } = ctx; if (!job.ok || v?.kit?.who !== e) return 'DONE'; if (w.get(e, 'Mover').path.length && ++job.t < 400) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(v.storage, 'Position'); p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; job.act = 'pat'; job.label = 'Dejando la carga en el suelo'; job.left ??= 70; if (--job.left > 0) return 'RUNNING';
      dropKit(w, v); burst(q.x - 0.4, q.y + 0.3, 'dust', rng); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },
  FirstWork: {
    label: 'Yendo a empezar su pueblo',
    start(ctx, e, job) { job.t = 0; job.ok = !!starting(ctx.w, ctx.village) && toNext(ctx, e, job); if (!job.ok) rest(ctx, e, 300); },
    step(ctx, e, job) {
      const { w, grid, rng, tick, village: v } = ctx, st = starting(w, v); if (!st) return 'DONE'; if (!job.ok || ++job.t > 5000) return 'FAIL'; if (w.get(e, 'Mover').path.length) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(v.storage, 'Position');
      if (job.phase === 'fetch') {                                          // el agua, en una hoja grande doblada
        job.act = 'pat'; job.label = 'Juntando agua en una hoja'; job.left ??= 50; if (--job.left > 0) return 'RUNNING';
        job.left = null; job.act = null; job.orb = true; job.phase = 'work'; job.label = 'Llevando agua para la semilla'; return back(ctx, e) ? 'RUNNING' : 'FAIL';
      }
      if (Math.hypot(p.x - q.x, p.y - q.y) > 2.8) return 'FAIL'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; const k = doneOf(st), need = nextNeed(v, st);
      if (!st.rise) st.name = FIRST[v.race].name; const R = (st.rise ??= newRise(v));                                 // lo que ya se hizo queda en la obra: si a uno lo interrumpen, sigue otro
      if (!(R.left > 0)) {                                                  // lo que lleva esta parte se gasta al empezarla
        if (need === 'wood') { if (!take(storeOf(w, v), 'wood', 1)) return 'DONE'; }
        else if (need === 'seed') { const s = seedOf(w, v, e); if (!s) return 'FAIL'; if (!take(w.get(e, 'Inventory'), s, 1)) take(storeOf(w, v), s, 1); }
        else if (need === 'water') { if (job.orb) job.orb = false; else if (st.water > 0) st.water--; else return 'DONE'; }
        R.left = TIME[v.race];
      }
      job.act = ACT[v.race](k); job.label = SAYS[v.race](k); if ((job.t + e) % 30 === 0) burst(q.x + (rng() - 0.5) * 1.2, q.y + 0.2, PUFF[v.race], rng); R.left -= 1 / pace(w, e, 'build'); if (R.left > 0) return 'RUNNING';
      practice(ctx, e, 'build', 0.02); if (riseOne(w, grid, v, e, rng, tick)) { feel(w, e, 'orgullo', 'terminó algo con sus manos', tick, 400); return 'DONE'; }
      if (v.race === 'elf') { rest(ctx, e, 120); return 'DONE'; }          // la tierra tiene que tomarse el agua
      const n = w.get(e, 'Needs'); return n.hunger < 0.25 || (n.thirst ?? 1) < 0.2 || n.energy < 0.15 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.orb = false; },
  },
};
function toNext(ctx, e, job) {
  const { w, grid, village: v } = ctx, p = w.get(e, 'Position'); const st = starting(w, v); job.phase = 'work'; if (st.rise?.left > 0 || st.water > 0 || nextNeed(v, st) !== 'water') return back(ctx, e);
  const q = nearestWater(grid, Math.floor(p.x), Math.floor(p.y), 60); if (q && goTo(ctx, e, q[0], q[1], { maxNodes: 9000 })) { job.phase = 'fetch'; job.label = 'Yendo a buscar agua para la semilla'; return true; }
  job.orb = true; job.label = 'Juntando el rocío de las hojas'; return back(ctx, e);   // sin lago a mano
}
