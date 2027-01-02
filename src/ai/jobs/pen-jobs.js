// Darle agua a los animales del corral: saca un balde del pozo (o del lago), lo lleva y lo vuelca en el bebedero. Si el corral todavía no tiene
// bebedero, se lo arrima al animal con más sed. Lo del comedero está en villager-jobs.js (Fodder), porque es el mismo pasto que se cortaba antes.
import { goTo } from './ethology-jobs.js';
import { atWater, atWell, goToWater, waterSource } from './human-jobs.js';
import { drink, drinkableNear } from '../../world/lakes.js';
import { tileOf } from '../senses.js';
import { besideLive, closeIn, closeTo } from '../reach.js';
import { penCare, sawCare } from '../ethology.js';
import { practice } from '../../world/skills.js';
import { burst } from '../../core/fx.js';
import { pensOf } from '../../world/ranch.js';
import { BUCKET, CAP, claimTrough, freeTrough, gulpOf, keepLoad, loadOf, lowTrough, penTrough, pourIn, troughAt, troughSpot } from '../../world/troughs.js';

const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
// El que más sed tiene en un corral sin bebedero.
export function thirstyOne(w, grid, pens, e = null) {
  let best = null, bt = 0.45;
  for (const c of grid.ranch?.dry ?? []) {
    if (!w.has(c, 'Health') || !w.has(c, 'Livestock')) continue;
    const p = w.get(c, 'Position'), pen = grid.pen[Math.floor(p.y) * grid.w + Math.floor(p.x)], t = w.get(c, 'Needs').thirst ?? 1;
    if (pen < 0 || t >= bt || !pens.includes(grid.pens[pen]) || penTrough(grid, pen, 'water')) continue;
    const o = grid.troughBy?.get('c' + c); if (o != null && o !== e && w.get(o, 'Brain')?.job?.tr === 'c' + c) continue;
    bt = t; best = c;
  }
  return best;
}
// Camina hasta tener el bebedero (o el comedero) a mano.
export function toTrough(ctx, e, job, i) {
  const f = troughSpot(ctx.grid, i); f.y -= 0.34;                            // un poco atrás: lo que vuelca cae adentro
  if (job.near || closeTo(ctx.w, e, f, 1.9)) { const r = closeIn(ctx, e, f, job, { gap: 0.16 }); if (r === 'no') job.ok = false; return r === 'there'; }
  if (!ctx.w.get(e, 'Mover').path.length || ctx.tick >= (job.repathAt ?? 0)) { job.ok = goTo(ctx, e, i % ctx.grid.w, (i / ctx.grid.w) | 0, { adjacent: true, maxNodes: 5000 }); job.repathAt = ctx.tick + 60; }
  return false;
}
export const PEN_JOBS = {
  WaterHerd: {
    label: 'Yendo a buscar agua para los animales',
    start(ctx, e, job) {
      const { w, grid } = ctx, pens = pensOf(grid, ctx.village ?? {}), t = lowTrough(w, grid, pens, 'water', e);
      job.cow = t ? null : thirstyOne(w, grid, pens, e);
      if (!t && job.cow == null) { job.ok = false; return; }
      const b = w.get(e, 'Brain'), had = loadOf(b, 'water', ctx.tick);      // el balde que no llegó a volcar
      if (had) { b.penLoad = null; job.ok = true; job.tr = t ? t.i : 'c' + job.cow; claimTrough(grid, job.tr, e); this.carry(job, had); job.t = 0; job.trips = 1; return; }
      job.ok = goToWater(ctx, e, job, waterSource(ctx, e));
      if (!job.ok) { (w.get(e, 'Brain').cooldown ??= {}).WaterHerd = ctx.tick + 900; return; }
      job.tr = t ? t.i : 'c' + job.cow; claimTrough(grid, job.tr, e);
      job.phase = 'go'; job.t = 0; job.trips = 1;
    },
    carry(job, n) {
      job.water = n; job.part = n / 20; job.phase = 'carry'; job.left = 20; job.near = null; job.repathAt = 0;
      job.label = job.cow != null ? 'Llevándoles agua a los animales' : 'Llevando agua al bebedero';
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx; job.act = null;
      if (!job.ok || ++job.t > 2600) return 'FAIL';
      if (job.phase === 'go') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const where = atWater(ctx, e, job); if (!where) return 'FAIL';
        job.label = `Llenando el balde en ${where}`; atWell(ctx, e, job, null); if (job.src.kind === 'lake') job.act = 'stoop';
        if (job.up < (job.src.kind === 'well' ? 30 : 16)) { if (job.src.kind === 'well') job.act = 'draw'; return 'RUNNING'; }
        if (job.src.kind === 'lake') { const [x, y] = tileOf(w.get(e, 'Position')), L = drinkableNear(grid, x, y); if (L) drink(grid, L, BUCKET); }
        job.act = null; this.carry(job, BUCKET);
      }
      if (job.cow != null) {                                               // sin bebedero: el balde, delante del hocico
        if (!w.has(job.cow, 'Health') || !w.has(job.cow, 'Livestock')) return 'FAIL';
        const p = w.get(e, 'Position'), q = w.get(job.cow, 'Position');
        if (Math.max(Math.abs(Math.floor(p.x) - Math.floor(q.x)), Math.abs(Math.floor(p.y) - Math.floor(q.y))) > 1) { if (tick >= (job.repathAt ?? 0)) { job.ok = goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 5000 }); job.repathAt = tick + 15; } return 'RUNNING'; }
        if (!besideLive(ctx, e, job.cow)) return 'RUNNING';
        w.get(job.cow, 'Mover').path.length = 0; job.act = 'pour'; job.label = 'Dándole de tomar del balde';
        const n = w.get(job.cow, 'Needs'), g = gulpOf(w.get(job.cow, 'Species').id), k = Math.min(job.water, 0.04 * g); job.water -= k; n.thirst = Math.min(1, (n.thirst ?? 1) + k / g);
        if (n.thirst < 0.98 && job.water > 0.01) return 'RUNNING';
        sawCare(w, job.cow, e, tick, 0.3); job.act = null; freeTrough(grid, job.tr, e);
        const next = job.water > 0.05 ? thirstyOne(w, grid, pensOf(grid, ctx.village ?? {}), e) : null;   // con lo que queda, el que sigue
        if (next != null) { job.cow = next; job.tr = 'c' + next; claimTrough(grid, job.tr, e); job.repathAt = 0; return 'RUNNING'; }
        job.water = 0; practice(ctx, e, 'herd', 0.025); return 'DONE';
      }
      const t = troughAt(grid, job.tr); if (!t) return 'FAIL';
      if (!toTrough(ctx, e, job, t.i)) return job.ok ? 'RUNNING' : 'FAIL';
      job.label = 'Llenando el bebedero'; job.act = 'pour';
      pourIn(t, job.part); job.water -= job.part;
      if (--job.left > 0) return 'RUNNING';
      const f = troughSpot(grid, t.i); burst(f.x, f.y - 0.3, 'splash', ctx.rng);
      (grid.eth ??= {}).bebedero = (grid.eth.bebedero ?? 0) + 1;
      practice(ctx, e, 'herd', 0.02); penCare(w, grid, e, f.x, f.y, tick, 0.1);
      job.act = null; job.water = 0;
      if (t.v < CAP.water * 0.8 && job.trips < 3) {                         // todavía le falta: otro viaje
        job.trips++; job.up = 0; job.near = null; job.t = 0; job.phase = 'go'; job.label = 'Volviendo a buscar agua para los animales';
        job.ok = goToWater(ctx, e, job, waterSource(ctx, e)); return job.ok ? 'RUNNING' : 'DONE';
      }
      return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.water > 0.1) keepLoad(ctx.w.get(e, 'Brain'), 'water', job.water, ctx.tick); if (job.tr != null) freeTrough(ctx.grid, job.tr, e); },
  },
};
