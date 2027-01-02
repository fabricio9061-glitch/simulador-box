// Lo que hace la familia del que hizo algo grave (cuándo y por qué: world/blame.js).
// · TurnIn: va a contárselo a quien manda. Si no manda nadie, a la persona que más respeta.
// · CoverFor: va a buscarlo, lo lleva aparte y le dice que se meta en la casa. · HideHome: el otro entra a su casa y se queda ahí hasta que pase lo peor.
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { floatText } from '../../core/fx.js';
import { beside, headHome, homeOf, walkHome } from '../bedtime.js?v=945';
import { mindOf } from '../mind.js';
import { reach } from './order-jobs.js?v=945';
import { lifeStage } from '../../entities/spawn.js';
import { nameOf } from '../../world/family.js';
import { opinion } from '../../world/social.js';
import { gap, kin, tally } from '../../world/brawl.js?v=945';
import { rulerOf } from '../../world/peoples.js?v=945';
import { hear, newsOf } from '../../world/tidings.js?v=945';
import { relOf } from '../../world/blame.js?v=945';

const at = (w, e) => w.get(e, 'Position'), alive = (w, e) => w.has(e, 'Person') && w.has(e, 'Health') && !w.has(e, 'Carcass');
const look = (w, e, o) => { const p = at(w, e), q = at(w, o); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; };
// Camina hasta o y le habla un rato. null: no pudo; true: terminó de decírselo.
function say(ctx, e, o, job, run) {
  const { w } = ctx, b = w.get(o, 'Brain'); if (!alive(w, o) || b.mad?.z || ++job.t > 1200) return null;
  if (b.inside || b.asleep) { w.get(e, 'Mover').path.length = 0; return job.t % 240 ? false : null; }
  const near = reach(ctx, e, o, job, run && !job.k); if (near === null) return null; if (!near) return false;
  w.get(e, 'Mover').path.length = 0; w.get(o, 'Mover').path.length = 0; look(w, e, o); look(w, o, e); job.act = 'speak'; return ++job.k >= 60;
}
const done = (ctx, e, wait) => { const B = ctx.w.get(e, 'Brain').blame; if (B) { B.next = ctx.tick + wait; } };

export const BLAME_JOBS = {
  TurnIn: {
    label: 'Va a contar lo que sabe',
    start(ctx, e, job) {
      const { w, village: v } = ctx, D = w.get(e, 'Brain').blame?.do; job.t = job.k = 0; job.about = D?.who; job.id = D?.id; job.ok = !!D && alive(w, D.who) && newsOf(w, e).some(N => N.id === D.id); if (!job.ok) return;
      const R = rulerOf(w, v), ok = o => o !== e && o !== D.who && alive(w, o) && lifeStage(w, o) !== 'young' && !kin(w, o, D.who);
      job.to = R != null && ok(R) ? R : [...w.query('Person', 'Brain', 'Home')].filter(o => ok(o) && !w.get(o, 'Brain').asleep && (w.get(o, 'Home').village ?? 0) === (v?.id ?? 0) && gap(w, e, o) < 50).sort((a, b) => opinion(w, e, b) - opinion(w, e, a))[0];
      job.ok = job.to != null; if (job.ok) job.label = `Va a contarle a ${nameOf(w, job.to)} lo que hizo ${relOf(w, e, job.about)}`;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, root = ctx.root ?? ctx.village; if (!job.ok || !alive(w, job.about)) return 'FAIL'; const r = say(ctx, e, job.to, job, false); if (r === null) return 'FAIL'; if (!r) { if (job.k === 1) { const p = at(w, e); floatText(p.x, p.y - 1.2, 'Tengo que contarte algo...', '#f4e6c8', 'people'); } return 'RUNNING'; }
      const N = newsOf(w, e).find(q => q.id === job.id), v = ctx.village, T = v?.talk?.find(t => t.id === job.id); if (!N || !T) return 'FAIL';
      hear(w, root, job.to, T, { ...N.d }, { from: e, c: 0.95 }, tick); T.turned = job.about; tally(ctx.grid, 'loEntrega'); w.get(e, 'Brain').blame.do = undefined;
      (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: `${nameOf(w, e)} contó lo que había hecho ${relOf(w, e, job.about)}, ${nameOf(w, job.about)}`, w: 1 }); if (v.log.length > 30) v.log.shift(); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; done(ctx, e, 300); },
  },
  CoverFor: {
    label: 'Busca a uno de los suyos',
    start(ctx, e, job) { const { w } = ctx, D = w.get(e, 'Brain').blame?.do; job.t = job.k = 0; job.about = D?.who; job.ok = !!D && alive(w, D.who); if (job.ok) job.label = `Busca a ${relOf(w, e, job.about)} para esconder${w.get(job.about, 'Sex')?.sex === 'F' ? 'la' : 'lo'}`; },
    step(ctx, e, job) {
      const { w, tick } = ctx, x = job.about; if (!job.ok || ctx.village?.trek?.members.includes(x)) return 'FAIL'; const xb = w.get(x, 'Brain'), inn = alive(w, x) && xb.inside && beside(w, x, homeOf(w, x));   // ya está en la casa: con llegar a la puerta alcanza
      const r = !inn ? say(ctx, e, x, job, true) : ++job.t > 1200 ? null : gap(w, e, x) < 3.5 || reach(ctx, e, x, job, true); if (r === null) return 'FAIL'; if (!r) { if (job.k === 1) { const p = at(w, e); floatText(p.x, p.y - 1.2, '¡Adentro, rápido!', '#ffd0a0', 'people'); } return 'RUNNING'; }
      const K = (w.get(x, 'Brain').flesh ??= {}), did = K.kills || K.tried || K.n; K.hid = tick; w.get(e, 'Brain').blame.do = undefined; if (inn) w.get(e, 'Mover').path.length = 0;
      if (!did && mindOf(w, x).bold > 0.68) { const p = at(w, x); floatText(p.x, p.y - 1.2, '¡Yo no hice nada!', '#ffd0a0', 'people'); return 'DONE'; }   // el inocente con carácter no se esconde
      K.low = { until: tick + Math.round(TPD * 0.7), by: nameOf(w, e) }; w.get(x, 'Brain').nextThink = tick; tally(ctx.grid, 'loEsconde'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; w0(ctx, e); done(ctx, e, 300); },
  },
  HideHome: {
    label: 'Va a esconderse a su casa',
    start(ctx, e, job) { job.ok = headHome(ctx, e, 1); job.hut = homeOf(ctx.w, e); if (!job.ok) ctx.w.get(e, 'Brain').flesh.low = undefined; },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), L = b.flesh?.low, n = w.get(e, 'Needs'); if (!job.ok || !L) return 'FAIL';
      if (!job.in) { const r = walkHome(ctx, e, job); if (r === 'go') return 'RUNNING'; if (r !== 'in') { b.flesh.low = undefined; return 'FAIL'; } job.in = 1; b.inside = true; job.label = `Escondid${w.get(e, 'Sex')?.sex === 'F' ? 'a' : 'o'} en su casa`; return 'RUNNING'; }
      if (!beside(w, e, job.hut)) { b.inside = false; b.flesh.low = undefined; return 'FAIL'; }
      return tick > L.until || n.hunger < 0.2 || (n.thirst ?? 1) < 0.2 ? (b.flesh.low = undefined, 'DONE') : n.sleep < 0.1 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').inside = false; },
  },
};
const w0 = (ctx, e) => { ctx.w.get(e, 'Mover').run = false; };
