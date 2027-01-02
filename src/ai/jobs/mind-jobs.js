// Lo que hace un aldeano por los demás y para aprender (cuándo le dan ganas: ai/human-mind.js).
import { lunge } from '../reach.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { take, put, countOf } from '../../entities/inventory.js';
import { floatText } from '../../core/fx.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { nameOf } from '../../world/family.js';
import { bond } from '../../world/social.js';
import { SKILLS, practice } from '../../world/skills.js';
import { bite } from '../../world/economy.js?v=935';
import { homeOfOne, pantryOf } from '../../world/pantry.js?v=935';
import { humOf, kidToFeed, whoNeedsFood, whoNeedsMe, parentAtWork, jobSkill, VALUE, tally, gap } from '../human-mind.js';

const TPD = TICKS_PER_DAY;
const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const arrived = (ctx, e) => ctx.w.get(e, 'Mover').path.length === 0;
// Va hasta el otro (que puede moverse). true: está al lado.
function reach(ctx, e, o, job, near = 1.1) {
  const { w, tick } = ctx;
  if (gap(w, e, o) <= near) { w.get(e, 'Mover').path.length = 0; const p = w.get(e, 'Position'), q = w.get(o, 'Position'); if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; return true; }
  if (gap(w, e, o) <= 2.2 && lunge(ctx, e, o)) { w.get(e, 'Mover').run = false; return false; }   // los últimos pasos, hasta tenerlo a mano
  if (arrived(ctx, e) || tick >= (job.repathAt ?? 0)) { const [x, y] = tileOf(w.get(o, 'Position')); job.ok = goTo(ctx, e, x, y, { adjacent: true, maxNodes: 5000 }); job.repathAt = tick + 40; }
  return false;
}
const FOOD = Object.keys(VALUE).sort((a, b) => VALUE[b] - VALUE[a]);   // le lleva lo que más llena

export const MIND_JOBS = {
  BringFood: {
    label: 'Le lleva comida a alguien',
    start(ctx, e, job) {
      const { w, tick } = ctx; job.kid = kidToFeed(ctx, e); job.to = job.kid ?? whoNeedsFood(ctx, e); job.t = 0; job.n = 0;
      if (job.to == null) { job.ok = false; return; }
      const O = humOf(w.get(job.to, 'Brain')); O.helper = e; O.helperUntil = tick + 900;
      const inv = w.get(e, 'Inventory'), h = homeOfOne(w, e), own = FOOD.some(f => countOf(pantryOf(w, h), f) > 0), st = own ? h : w.get(e, 'Home')?.storage; job.own = own ? h : null;   // primero, de lo de su casa
      job.phase = FOOD.some(f => countOf(inv, f) > 0) ? 'go' : 'fetch';
      job.label = job.phase === 'fetch' ? `Busca comida para ${nameOf(w, job.to)}` : `Le lleva comida a ${nameOf(w, job.to)}`;
      job.ok = job.phase === 'go' || (st != null && w.has(st, 'Inventory') && goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true, maxNodes: 5000 }));
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, o = job.to;
      if (job.ok === false || !w.has(o, 'Health') || ++job.t > 1200) return 'FAIL';
      const inv = w.get(e, 'Inventory');
      if (job.phase === 'fetch') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const from = w.get(job.own ?? w.get(e, 'Home').storage, 'Inventory'); let k = 0; if (!from) return 'FAIL';
        if (job.kid != null && job.own == null) while (k < 3) { const L = FOOD.filter(f => countOf(from, f) > 0), f = L.length ? bite(ctx, ctx.village, o, L, from) : null; if (!f || !put(inv, f, 1)) break; take(from, f, 1); k++; }   // para el hijo: de lo de la casa, o de lo que le den
        else for (const f of FOOD) while (k < 3 && countOf(from, f) > 0 && put(inv, f, 1)) { take(from, f, 1); k++; }
        if (!k) return 'FAIL';
        job.phase = 'go'; job.label = `Le lleva comida a ${nameOf(w, o)}`;
      }
      if (!reach(ctx, e, o, job)) return 'RUNNING';
      if (tick < (job.next ?? 0)) return 'RUNNING';
      job.next = tick + 25;
      const n = w.get(o, 'Needs'), f = FOOD.find(k => countOf(inv, k) > 0);
      if (!f || n.hunger >= 0.85) return job.n ? 'DONE' : 'FAIL';
      take(inv, f, 1); n.hunger = Math.min(1, n.hunger + VALUE[f]); job.n++; job.fed = true;
      job.label = `Le da de comer a ${nameOf(w, o)}`;
      if (job.n === 1) { const q = w.get(o, 'Position'); floatText(q.x, q.y - 1.3, 'Gracias...', '#f4e6c8', 'people'); tally(ctx.grid, 'llevaComida'); }
      return 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, o = job.to, H = humOf(w.get(e, 'Brain'));
      if (o == null || !w.has(o, 'Brain')) return;
      const O = humOf(w.get(o, 'Brain')); if (O.helper === e) O.helper = null;
      H.kidAt = 0; if (!job.n) { H.careAt = tick + 300; H.kidNo = tick + 150; return; } if (job.kid != null) return;   // darle de comer a un hijo no es un favor
      H.gave = (H.gave ?? 0) + 1; if (H.thanks) delete H.thanks[o];           // devolvió el favor
      (O.thanks ??= {})[e] = tick; bond(w, o, e, 0.18, false); bond(w, e, o, 0.05, false);
    },
  },
  Comfort: {
    label: 'Acompaña a alguien',
    start(ctx, e, job) {
      const { w, tick } = ctx; job.to = whoNeedsMe(w, e, tick); job.t = 0; job.k = 0;
      job.ok = job.to != null; if (job.ok) job.label = `Va a ver cómo está ${nameOf(w, job.to)}`;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, o = job.to;
      if (job.ok === false || !w.has(o, 'Health') || ++job.t > 900) return job.k > 60 ? 'DONE' : 'FAIL';
      if (!reach(ctx, e, o, job)) return 'RUNNING';
      const m = w.get(o, 'Mood');
      if (job.k === 0) { job.label = `Consolando a ${nameOf(w, o)}`; const q = w.get(e, 'Position'); floatText(q.x, q.y - 1.3, ['Estoy acá...', 'Ya va a pasar...', 'Contame...'][Math.floor(ctx.rng() * 3)], '#cfe0ff', 'people'); }
      if (m && job.k % 20 === 0) m.stress = Math.max(0, m.stress - 0.02);
      if (m?.break?.kind === 'apatia' && job.k === 120) m.break.until = Math.min(m.break.until, tick + 60);   // con alguien al lado sale antes de la crisis
      return ++job.k > 170 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, H = humOf(w.get(e, 'Brain')); H.comfortAt = tick + (job.k > 60 ? Math.round(0.6 * TPD) : 300);
      if (job.k <= 60 || !w.has(job.to, 'Brain')) return;
      const O = humOf(w.get(job.to, 'Brain')); O.comfortedAt = tick; O.comfortedBy = e; bond(w, job.to, e, 0.12, false); bond(w, e, job.to, 0.05, false); tally(ctx.grid, 'consuela');
    },
  },
  // El chico que va con su madre o su padre: lo sigue y mira. Así se aprende un oficio.
  Watch: {
    label: 'Mira trabajar a los suyos',
    start(ctx, e, job) { job.to = parentAtWork(ctx.w, e); job.t = 0; job.k = 0; job.ok = job.to != null; },
    step(ctx, e, job) {
      const { w } = ctx, o = job.to;
      if (job.ok === false || !w.has(o, 'Health') || ++job.t > 700) return job.k > 40 ? 'DONE' : 'FAIL';
      const s = jobSkill(w.get(o, 'Brain')?.job?.type);
      if (!s) return job.k > 40 ? 'DONE' : 'RUNNING';
      if (!reach(ctx, e, o, job, 2.2)) { job.label = `Va al trabajo con ${nameOf(w, o)}`; return 'RUNNING'; }
      job.label = `Mira cómo ${nameOf(w, o)} hace lo suyo: aprende ${SKILLS[s].name}`;
      const n = w.get(e, 'Needs'); n.fun = Math.min(1, (n.fun ?? 1) + 0.0008);
      if (++job.k % 30 === 0) practice(ctx, e, s, 0.006);
      return job.k > 320 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const H = humOf(ctx.w.get(e, 'Brain')); H.watchAt = ctx.tick + Math.round((job.k > 40 ? 0.3 : 0.08) * TPD);
      if (job.k > 40) { H.watched = (H.watched ?? 0) + 1; tally(ctx.grid, 'aprendeOficio'); }
    },
  },
};
