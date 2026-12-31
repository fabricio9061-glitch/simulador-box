// Lo que hace la gente que se cruza con Pie Grande. Quién siente qué: world/bigfoot-sight.js.
// · RunBigfoot: corre a su casa; el que no tiene, se aleja. (El que tiene casa cerca se encierra: world/shelter.js.)
// · SpyBigfoot: el que se esconde se agacha atrás de un árbol y espera; el curioso lo sigue de lejos, agachado, y se queda mirando.
// · TrackBigfoot: va de huella en huella, se agacha a mirarlas, y llega hasta donde se pierden.
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { SPECIES } from '../../data/species.js';
import { goTo, walking } from '../meerkats.js';
import { homeOf } from '../bedtime.js';
import { tileOf } from '../senses.js';
import { freshSteps } from '../../world/bigfoot-sight.js?v=778';
import { clearSpot } from './plague-jobs.js';
import { coverFrom } from '../cover.js?v=778';

const at = (w, e) => w.get(e, 'Position'), look = (w, e, q) => { const p = at(w, e); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; };
const him = (w, K) => (K?.who != null && w.has(K.who, 'Position') && !w.get(K.who, 'Mover')?.aloft ? at(w, K.who) : null);
const gates = (w, e) => w.get(e, 'Mover').gates ?? !!SPECIES[w.get(e, 'Species').id].opensGates;
const calm = (ctx, e) => { const m = ctx.w.get(e, 'Mover'), K = ctx.w.get(e, 'Brain').bigfoot; m.run = false; m.sneak = false; if (K) K.done = 1; };
export const BIGFOOT_PEOPLE_JOBS = {
  RunBigfoot: {
    label: '¡Escapa de Pie Grande!',
    start(ctx, e, job) {
      const { w } = ctx, K = w.get(e, 'Brain').bigfoot, h = homeOf(w, e), m = w.get(e, 'Mover'); job.t = 0; if (!K) return;
      if (h != null && goTo(ctx, e, ...tileOf(at(w, h)), { adjacent: true, gates: true, maxNodes: 5000 })) job.ok = true;
      else { const path = clearSpot(ctx, e, [K], 10, gates(w, e)); job.ok = !!path?.length; if (job.ok) m.path = path; }
      m.run = !!job.ok;
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : walking(ctx, e) && ++job.t < 400 ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { calm(ctx, e); },
  },
  SpyBigfoot: {
    label: 'Se queda helado: vio a Pie Grande',
    start(ctx, e, job) {
      const { w, grid } = ctx, K = w.get(e, 'Brain').bigfoot, p = at(w, e); job.t = 0; job.st = K?.st; w.get(e, 'Mover').path = []; if (!K) return;
      look(w, e, K); if (job.st === 'hide') job.to = coverFrom(grid, p, K, 6, 1);
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, K = w.get(e, 'Brain').bigfoot, m = w.get(e, 'Mover'), p = at(w, e); if (!K) return 'FAIL';
      if (++job.t < 26) return 'RUNNING';                                 // no lo puede creer
      const q = him(w, K) ?? K, d = Math.hypot(q.x - p.x, q.y - p.y); m.sneak = true;
      if (job.st === 'hide') {
        if (job.to && !job.went) { job.went = true; job.label = 'Se esconde de Pie Grande'; goTo(ctx, e, ...job.to, { maxNodes: 600 }); }
        if (walking(ctx, e)) return job.t < 300 ? 'RUNNING' : 'DONE';
        job.low = true; look(w, e, q); return job.t < 260 && d < 16 ? 'RUNNING' : 'DONE';
      }
      job.label = 'Espía a Pie Grande desde lejos';
      if (d > 11 || job.t > 420) return 'DONE';
      if (d > 6.5 && tick >= (job.next ?? 0)) { job.next = tick + 24; goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 900 }); }
      if (d <= 6 || !walking(ctx, e)) { m.path = []; job.low = true; look(w, e, q); } else { job.low = false; }
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; calm(ctx, e); },
  },
  TrackBigfoot: {
    label: 'Sigue unas huellas enormes',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e), L = freshSteps(grid, tick); let bd = 27; job.t = 0; job.n = 0;
      for (const s of L) { const d = Math.hypot(s.x - p.x, s.y - p.y); if (d < bd) { bd = d; job.s = s; } }
      job.ok = !!job.s && goTo(ctx, e, Math.floor(job.s.x), Math.floor(job.s.y), { adjacent: true, maxNodes: 3500 });
      job.label = 'Va a buscar las huellas de Pie Grande';
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, K = w.get(e, 'Brain').bigfoot; if (!job.ok || !K || ++job.t > 1800) return 'FAIL';
      if (walking(ctx, e)) { job.stay = 0; job.act = null; return 'RUNNING'; }
      look(w, e, job.s); K.proof = 1; K.believe = true; job.act = 'pat';     // se agacha y la mide con la mano
      if (++job.stay < (job.n ? 22 : 60)) return 'RUNNING';
      job.n++; job.label = 'Sigue unas huellas enormes';
      const p = at(w, e), nx = (grid.bigSteps ?? []).filter(s => s.by === job.s.by && s.at > job.s.at && s.at < job.s.at + TPD / 6 && Math.hypot(s.x - p.x, s.y - p.y) > 2.4 && Math.hypot(s.x - p.x, s.y - p.y) < 7).sort((a, b) => a.at - b.at)[0];
      if (!nx || job.n > 14 || !goTo(ctx, e, Math.floor(nx.x), Math.floor(nx.y), { adjacent: true, maxNodes: 700 })) { if (job.end) return 'DONE'; job.end = 1; job.stay = -40; job.label = 'Las huellas se pierden acá'; return 'RUNNING'; }
      job.s = nx; job.act = null; return 'RUNNING';
    },
    end(ctx, e, job) { const K = ctx.w.get(e, 'Brain').bigfoot; job.act = null; if (K) { K.track = job.ok ? 0 : K.track; K.lookAt = ctx.tick + 400; } const E = (ctx.grid.eth ??= {}); if (job.n) E.pieGrandeSigue = (E.pieGrandeSigue ?? 0) + 1; },
  },
};
