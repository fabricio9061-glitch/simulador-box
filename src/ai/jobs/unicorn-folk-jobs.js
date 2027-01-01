// Lo que hace la gente con el unicornio. Quién siente qué: world/unicorn-folk.js.
// · WatchUni: larga lo que hacía y se queda mirando; se acerca despacio, se aleja sin darle la espalda, o se refriega los ojos.
// · SeekUni: se lo contaron, lo creyó y va a buscarlo adonde le dijeron.
// · GuardUni: se pone entre el unicornio y el que lo quiere matar. El otro se va con vergüenza, o terminan a los golpes.
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { hash } from '../../core/rng.js';
import { floatText } from '../../core/fx.js';
import { goTo, walking } from '../meerkats.js';
import { mindOf } from '../mind.js';
import { spite } from '../own-way.js?v=880';
import { clearSpot } from './plague-jobs.js';
import { feel } from '../../world/feelings.js';
import { bond, opinion } from '../../world/social.js';
import { nameOf } from '../../world/family.js';
import { wrong, fit } from '../../world/brawl.js?v=880';
import { afterUni, isUni, quit } from '../../world/unicorn-folk.js?v=880';

const at = (w, e) => w.get(e, 'Position'), look = (w, e, q) => { const p = at(w, e); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; };
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; }, gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const still = (ctx, e, job) => { const m = ctx.w.get(e, 'Mover'); job.act = null; m.run = m.sneak = false; };
export const UNICORN_FOLK_JOBS = {
  WatchUni: {
    label: 'Larga todo: hay un unicornio',
    start(ctx, e, job) { const { w } = ctx, K = w.get(e, 'Brain').uni; w.get(e, 'Mover').path = []; job.t = 0; job.st = K?.st; if (K) look(w, e, K); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, K = w.get(e, 'Brain').uni, m = w.get(e, 'Mover'); if (!K) return 'FAIL'; const u = isUni(w, K.u) && !w.has(K.u, 'Carcass') ? at(w, K.u) : null, q = u && tick - (K.seen ?? 0) < 60 ? u : K, p = at(w, e), d = gap(p, q);
      if (++job.t < 22) return 'RUNNING';                                   // el primer momento, nadie se mueve
      if (job.st === 'fear') { if (!job.off) { job.off = 1; job.label = 'Se aleja despacio del unicornio'; const path = clearSpot(ctx, e, [q], 9, true); if (path?.length) m.path = path; } return walking(ctx, e) && job.t < 280 ? 'RUNNING' : 'DONE'; }
      if (job.st === 'doubt') { look(w, e, q); job.label = 'No les cree a sus ojos: ¿un unicornio?'; job.act = job.t > 34 && job.t < 64 ? 'cover' : null; return job.t < 110 ? 'RUNNING' : 'DONE'; }
      if (job.st === 'near' && u && job.t < 420) {                          // se arrima de a poco y se frena a unos pasos
        job.label = 'Se acerca despacio al unicornio';
        if (d > 3.4) { m.sneak = true; if (!walking(ctx, e) || job.t >= (job.again ?? 0)) { job.again = job.t + 40; if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 900 })) job.st = 'awe'; } return 'RUNNING'; }
        m.path = []; m.sneak = false; if (!K.close) { K.close = 1; tally(grid, 'unicornioDejaAcercar'); feel(w, e, 'alegria', 'el unicornio dejó que se acercara', tick, TPD / 5); }
        job.near = (job.near ?? 0) + 1; look(w, e, q); job.label = 'A unos pasos del unicornio, sin respirar'; return job.near < 160 ? 'RUNNING' : 'DONE';
      }
      m.path = []; look(w, e, q); job.label = 'Se quedó mirando al unicornio'; return job.t < 240 && d < 15 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { still(ctx, e, job); const K = ctx.w.get(e, 'Brain').uni; if (K) K.done = 1; },
  },
  SeekUni: {
    label: 'Sale a buscar al unicornio',
    start(ctx, e, job) { const { w, tick } = ctx, K = w.get(e, 'Brain').uni; job.t = 0; job.k = 0; if (!K) return; K.seek = tick + 1600; job.label = `Va a buscar al unicornio donde lo vio ${w.has(K.from, 'Person') ? nameOf(w, K.from) : 'otro'}`; job.ok = goTo(ctx, e, Math.floor(K.x), Math.floor(K.y), { adjacent: true, gates: true, maxNodes: 7000 }); },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx, K = w.get(e, 'Brain').uni, p = at(w, e); if (!job.ok || !K) return 'FAIL'; if (K.n) { job.found = 1; return 'DONE'; } if (++job.t > 1500) return 'DONE'; if (walking(ctx, e)) return 'RUNNING';
      if ((job.wait = (job.wait ?? 0) + 1) < 50) { if (job.wait % 18 === 9) p.face = -(p.face || 1); job.label = 'Busca al unicornio por todos lados'; return 'RUNNING'; }
      job.wait = 0; if (++job.k > 4) return 'DONE';
      for (let i = 0; i < 8; i++) { const x = Math.floor(K.x + (rng() - 0.5) * 20), y = Math.floor(K.y + (rng() - 0.5) * 20); if (grid.inside(x, y) && grid.passable(x, y) && goTo(ctx, e, x, y, { maxNodes: 1500 })) return 'RUNNING'; } return 'RUNNING';
    },
    end(ctx, e, job) {                                                     // no estaba: algunos siguen creyendo y otros piensan que les mintieron
      const { w, grid, tick } = ctx, K = w.get(e, 'Brain').uni; still(ctx, e, job); if (!K || K.n) return; K.seekAt = 0; if (job.k <= 4) { K.seekAt = tick + TPD * 0.5; if ((K.cut = (K.cut ?? 0) + 1) > 3) K.seekAt = 0; return; }
      K.vain = 1; tally(grid, 'unicornioNoEstaba'); if (mindOf(w, e).curious < 0.3 + 0.4 * hash(e, 21, 6350)) { K.believe = false; if (w.has(K.from, 'Person')) bond(w, e, K.from, -0.06, false); feel(w, e, 'enojo', 'fue a buscar al unicornio y no había nada', tick, 300); }
    },
  },
  GuardUni: {
    label: 'Corre a defender al unicornio',
    start(ctx, e, job) { const { w } = ctx, G = w.get(e, 'Brain').uni?.guard; job.t = job.k = 0; job.ok = G != null && w.has(G.who, 'Health'); job.who = G?.who; if (job.ok) { G.done = 1; job.label = `Corre a frenar a ${nameOf(w, G.who)}: quiere matar al unicornio`; } },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, o = job.who, K = w.get(e, 'Brain').uni, m = w.get(e, 'Mover'); if (!job.ok || !K || !w.has(o, 'Health') || w.has(o, 'Carcass') || ++job.t > 500) return 'FAIL';
      const H = w.get(o, 'Brain').uni, p = at(w, e), q = at(w, o); if (!afterUni(w, o)) return job.k ? 'DONE' : 'FAIL';
      if (gap(p, q) > 1.7) { m.run = true; if (!walking(ctx, e) || tick >= (job.again ?? 0)) { job.again = tick + 10; if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 1500 })) return 'FAIL'; } return 'RUNNING'; }
      m.path = []; m.run = false; look(w, e, q); look(w, o, p); w.get(o, 'Mover').path = []; job.act = 'shake'; job.label = `No deja que ${nameOf(w, o)} mate al unicornio`;
      if (job.k++ === 0) { floatText(p.x, p.y - 1.2, '¡Dejalo!'); tally(grid, 'unicornioLoDefienden'); } if (job.k < 26) return 'RUNNING';
      K.saved = 1; const a = mindOf(w, o), back = 0.3 + 0.35 * a.social + 0.3 * a.nervous - 0.4 * a.bold - 0.3 * spite(w, o) + 0.4 * opinion(w, o, e) + 0.3 * hash(o, e, 6351) > 0.35;
      if (back && H) { quit(w, o, H, tick); H.shamed = 1; feel(w, o, 'tristeza', `${nameOf(w, e)} lo frenó cuando iba a matar al unicornio`, tick, 400); bond(w, o, e, -0.05, false); bond(w, e, o, -0.12, false); tally(grid, 'unicornioSeVa'); }
      else {                                                              // no afloja: a los golpes, si los dos están para eso
        bond(w, e, o, -0.3, false); bond(w, o, e, -0.2, false); wrong(w, e, o, 'cuerno', tick, 0.8);
        if (fit(w, e) && fit(w, o)) { w.get(e, 'Brain').brawl = { who: o, why: 'cuerno', lead: true, until: tick + 30 }; w.get(e, 'Brain').nextThink = tick; }
      }
      (grid.uniNews ??= []).push(`${nameOf(w, e)} se puso adelante del unicornio para que ${nameOf(w, o)} no lo matara`);
      feel(w, e, 'orgullo', 'defendió al unicornio', tick, TPD / 5); return 'DONE';
    },
    end: still,
  },
};
