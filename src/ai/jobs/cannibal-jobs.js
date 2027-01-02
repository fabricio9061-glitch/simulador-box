// Cuándo y por qué: world/cannibal.js. Nada explícito: se arrodilla al lado del cuerpo, se aparta y come con la cara baja. El cuerpo se sigue viendo igual.
// · EatDead: el que se muere de hambre va hasta el cuerpo, espera a que no haya nadie mirando, y come apartado.
// · DarkDeed: sigue a uno que está solo, lo ataca y, si lo mata, hace lo mismo. Si aparece alguien, larga todo y se va. El otro se defiende o se escapa.
// · RunForHelp: el que se escapó corre a donde haya gente y lo cuenta.
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { hash } from '../../core/rng.js';
import { burst, floatText } from '../../core/fx.js';
import { goTo, walking } from '../meerkats.js';
import { mindOf, remember } from '../mind.js';
import { clearSpot } from './plague-jobs.js';
import { reach } from './order-jobs.js?v=946';
import { jolt, squareUp, toeToToe } from '../../world/melee.js?v=946';
import { blow, gap, swing, tally, wrong } from '../../world/brawl.js?v=946';
import { force } from '../../world/claims.js?v=946';
import { nameOf } from '../../world/family.js';
import { feel } from '../../world/feelings.js';
import { lived } from '../../world/life.js?v=946';
import { bond, opinion } from '../../world/social.js';
import { ateFlesh, edible, known, takeFrom, watchers } from '../../world/cannibal.js?v=946';

const at = (w, e) => w.get(e, 'Position'), stop = (w, e) => { const m = w.get(e, 'Mover'); m.path = []; m.run = m.sneak = false; };
const look = (w, e, q) => { const p = at(w, e); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; };
const flesh = (w, e) => (w.get(e, 'Brain').flesh ??= {});

// Lo que sigue una vez al lado del cuerpo, igual para los dos: se arrodilla, se aparta y come. Devuelve true cuando terminó.
function feed(ctx, e, job, kill) {
  const { w } = ctx, q = w.has(job.dead, 'Position') ? at(w, job.dead) : null; job.k = (job.k ?? 0) + 1;
  if (job.phase === 'kneel') {
    if (!q || !w.has(job.dead, 'Carcass')) return true; stop(w, e); look(w, e, q); job.act = 'repose'; job.label = `Se arrodilla junto al cuerpo de ${job.name}`; if (job.k < 70) return false;
    takeFrom(w, e, job.dead); job.got = 1; job.phase = 'apart'; job.k = 0; job.act = null; const path = clearSpot(ctx, e, [q], 5, true); if (path?.length) w.get(e, 'Mover').path = path;
  }
  if (job.phase === 'apart') { job.label = 'Se aparta de todos'; if (walking(ctx, e) && job.k < 120) return false; job.phase = 'eat'; job.k = 0; }
  stop(w, e); job.act = 'grieve'; job.label = kill ? 'Come en un rincón, a escondidas' : 'Come con la cara baja'; return job.k >= 110;
}
// Comió, lo hayan interrumpido o no; y se entera el que lo estaba viendo.
function done(ctx, e, job, kill) {
  if (job.out) return; job.out = 1; const { w } = ctx; if (job.got) ateFlesh(ctx, e, job.dead, job.W, kill); if (!job.got && !kill) return;
  // El que llegó cuando ya estaba muerto no vio quién lo mató. Él se lo dice en la cara: «ya estaba muerto». Algunos le creen.
  const see = job.saw.filter(o => w.has(o, 'Person')), sold = kill ? see.filter(o => !job.saw0?.includes(o) && 0.45 + 0.5 * opinion(w, o, e) + 0.2 * mindOf(w, o).social - 0.3 * mindOf(w, o).curious + 0.4 * (hash(o, e, 6442) - 0.5) > 0.5) : [];
  if (kill && see.some(o => !job.saw0?.includes(o))) { const p = at(w, e); floatText(p.x, p.y - 1.2, '¡Ya estaba muerto!'.replace('muerto', job.W.fem ? 'muerta' : 'muerto'), '#ffd0a0', 'people'); }
  known(ctx, e, job.W, { vict: job.dead, kill: kill ? 1 : 0, poor: kill ? undefined : 1, sold }, see);
}
const add = (job, o) => { if (!job.saw.includes(o)) job.saw.push(o); };
const spot = (ctx, e, job) => { if (job.k % 10 === 0) for (const o of watchers(ctx.w, e, job.to)) add(job, o); };

export const CANNIBAL_JOBS = {
  EatDead: {
    label: 'Ya no le queda nada que comer',
    start(ctx, e, job) {
      const { w } = ctx, d = flesh(w, e).want, c = d != null && w.get(d, 'Carcass'); job.ok = !!c?.who && edible(w, d); job.saw = []; job.t = 0; if (!job.ok) return;
      job.dead = d; job.W = c.who; job.name = c.who.name; job.phase = 'go'; job.label = `Va hasta el cuerpo de ${job.name}`; const q = at(w, d); job.ok = goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, gates: true, maxNodes: 5000 });
    },
    step(ctx, e, job) {
      const { w } = ctx; if (!job.ok || ++job.t > 1600) return 'FAIL';
      if (job.phase === 'go' || job.phase === 'wait') {
        if (!edible(w, job.dead)) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING'; const q = at(w, job.dead), p = at(w, e); if (Math.hypot(p.x - q.x, p.y - q.y) > 2.25) return 'FAIL';
        look(w, e, q); job.w = (job.w ?? 0) + 1; const h = w.get(e, 'Health');   // le da vergüenza: espera a que se vayan, salvo que ya no aguante
        if (job.w < 260 && h.hp > h.max * 0.12 && (job.w < 30 || job.w % 15 || watchers(w, e).length)) { job.phase = 'wait'; job.act = null; job.label = `Mira el cuerpo de ${job.name} y no se decide`; return 'RUNNING'; }
        job.phase = 'kneel'; job.k = 0;
      }
      if (job.phase === 'kneel' && !job.got && !edible(w, job.dead)) return 'FAIL'; const end = feed(ctx, e, job, false); spot(ctx, e, job); return end ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; flesh(ctx.w, e).want = undefined; if (job.ok && ctx.w.has(e, 'Person')) done(ctx, e, job, false); job.saw = []; },
  },

  DarkDeed: {
    label: 'Camina sin hacer ruido',
    start(ctx, e, job) { const { w } = ctx, o = flesh(w, e).prey; job.t = 0; job.saw = []; job.ok = o != null && w.has(o, 'Person') && w.has(o, 'Health'); if (!job.ok) return; job.to = o; job.name = nameOf(w, o); job.W = { name: job.name, fem: w.get(o, 'Sex')?.sex === 'F', ties: {} }; job.phase = 'stalk'; job.label = `Sigue a ${job.name} sin que se dé cuenta`; },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, o = job.to; if (!job.ok || ++job.t > 1500) return 'FAIL';
      if (job.phase === 'stalk' || job.phase === 'fight') {
        if (w.has(o, 'Carcass')) { const c = w.get(o, 'Carcass'); if (!job.hits || !c.who) return 'FAIL'; Object.assign(job, { phase: 'kneel', dead: o, W: c.who, k: 0, act: null, killed: 1, to: null, saw0: [...job.saw] }); slew(ctx, e, job); stop(w, e); return 'RUNNING'; }
        if (!w.has(o, 'Health')) return 'FAIL'; const ob = w.get(o, 'Brain'), h = w.get(o, 'Health');
        if (job.t % 8 === 0 && (watchers(w, e, o).length || watchers(w, o, e).length)) { for (const x of [...watchers(w, e, o), ...watchers(w, o, e)]) add(job, x); if (job.hits) away(ctx, e, job); return 'FAIL'; }   // viene alguien
        if (job.phase === 'stalk') {
          if (ob.inside) return 'FAIL'; const near = reach(ctx, e, o, job, false); if (near === null || job.t > 700) return 'FAIL'; if (!near) { w.get(e, 'Mover').sneak = true; return 'RUNNING'; }
          job.phase = 'fight'; w.get(e, 'Mover').sneak = false;
        }
        if (h.hp <= 0) return 'RUNNING'; if (gap(w, e, o) > 3) { job.hits && away(ctx, e, job); return 'FAIL'; }
        w.get(o, 'Mover').path.length = 0; squareUp(ctx, e, o); squareUp(ctx, o, e); if (!toeToToe(w, e, o)) { job.next = Math.max(job.next ?? 0, tick + 3); if ((job.far = (job.far ?? 0) + 1) > 90) { job.hits && away(ctx, e, job); return 'FAIL'; } return 'RUNNING'; }
        if (job.mine == null) { if (tick < (job.next ?? 0)) return 'RUNNING'; job.mine = !job.hits || rng() < force(w, e) / (force(w, e) + force(w, o)); job.lands = tick + 4; swing(w, job.mine ? e : o, tick); }   // el primero lo agarra de sorpresa
        if (tick < job.lands) return 'RUNNING'; const mine = job.mine; job.mine = null; job.next = tick + 14; job.hits = (job.hits ?? 0) + 1; job.label = `Ataca a ${job.name}`; const p = at(w, mine ? o : e); jolt(ctx, mine ? o : e, mine ? e : o); burst(p.x, p.y - 0.5, 'dust', rng);
        if (!mine) { blow(w, o, e, tick, 0.14); if (w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.5) { away(ctx, e, job); return 'FAIL'; } return 'RUNNING'; }
        blow(w, e, o, tick, job.hits === 1 ? 0.35 : 0.22, 0); h.cause = 'asesinato'; if (h.hp <= 0) return 'RUNNING';
        const m = mindOf(w, o); if (job.hits > 1 && (m.bold < 0.62 || h.hp < h.max * 0.5) && rng() < 0.1 + 0.2 * m.active) { away(ctx, e, job); return 'FAIL'; } return 'RUNNING';   // se le zafa y sale corriendo; del primer golpe, que no lo esperaba, no
      }
      const end = feed(ctx, e, job, true); spot(ctx, e, job); if (job.saw.length && !job.fled) { job.fled = 1; tally(ctx.grid, 'canibalSorprendido'); return 'FAIL'; } return end ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, K = flesh(w, e); job.act = null; stop(w, e); K.prey = undefined; if (!job.ok) { job.saw = []; return; }
      if (!w.has(e, 'Person')) return; if (!job.killed && job.hits && w.has(job.to, 'Carcass')) { job.killed = 1; slew(ctx, e, job); job.dead = job.to; job.W = w.get(job.to, 'Carcass').who ?? job.W; }
      if (job.killed) { done(ctx, e, job, true); (ctx.grid.uniNews ??= []).push(`${nameOf(w, e)} mató a ${job.name}${job.saw.length ? '' : ' y nadie lo vio'}`); } else K.next = tick + Math.round(TPD * (job.hits ? 5 : 0.4 + hash(e, tick, 6441)));
      job.saw = [];
    },
  },

  RunForHelp: {
    label: 'Corre a pedir ayuda',
    start(ctx, e, job) {
      const { w, village: v } = ctx, H = flesh(w, e).hunted, p = at(w, e); job.t = 0; job.ok = !!H; if (!H) return; job.label = `Se escapó de ${H.name} y corre a pedir ayuda`; let q = null, bd = 60;
      for (const o of w.query('Person', 'Brain', 'Position')) { const d = gap(w, e, o); if (o === e || o === H.by || w.get(o, 'Brain').asleep || w.get(o, 'Brain').inside || d >= bd || w.has(H.by, 'Position') && gap(w, o, H.by) < 2) continue; bd = d; q = at(w, o); }
      q ??= v?.center ? { x: v.center[0], y: v.center[1] } : null; if (!q || !goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, gates: true, maxNodes: 6000 })) { const path = clearSpot(ctx, e, [w.has(H.by, 'Position') ? at(w, H.by) : p], 9, true); if (path?.length) w.get(e, 'Mover').path = path; }
    },
    step(ctx, e, job) {
      const { w } = ctx; if (!job.ok) return 'FAIL'; w.get(e, 'Mover').run = true; if (job.t++ % 60 === 20) { const p = at(w, e); floatText(p.x, p.y - 1.2, '¡Ayuda!', '#ffd0a0'); }
      return walking(ctx, e) && job.t < 500 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) {                                                     // los que están ahí se enteran por él: les cuenta quién fue
      const { w } = ctx, K = flesh(w, e), H = K.hunted; w.get(e, 'Mover').run = false; if (!H || !job.ok) return; K.hunted = undefined;
      if (w.has(H.by, 'Person')) { const near = watchers(w, e, H.by, 7); known({ ...ctx, root: ctx.root ?? ctx.village }, H.by, { name: nameOf(w, e), fem: w.get(e, 'Sex')?.sex === 'F', ties: {} }, { vict: e, kill: 0, tried: 1 }, [e, ...near]); }
    },
  },
};
// Queda anotado ahí mismo, haga lo que haga después.
function slew(ctx, e, job) { const K = flesh(ctx.w, e); if (K.triedN === job.name) K.tried = K.told = undefined; K.kills = (K.kills ?? 0) + 1; K.killN = job.name; K.next = ctx.tick + Math.round(TPD * (10 + 12 * hash(e, ctx.tick, 6440))); }
// El otro se le escapó, o se defendió bien.
function away(ctx, e, job) {
  const { w, tick, grid } = ctx, o = job.to; if (job.gone) return; job.gone = 1; const K = flesh(w, e); K.tried = (K.tried ?? 0) + 1; K.triedN = job.name; tally(grid, 'canibalSeEscapa'); (grid.uniNews ??= []).push(`${nameOf(w, e)} quiso matar a ${job.name} y no pudo`);
  if (!w.has(o, 'Person') || !(w.get(o, 'Health')?.hp > 0)) return; const V = flesh(w, o), b = w.get(o, 'Brain'), p = at(w, o), n = nameOf(w, e); V.hunted = { by: e, name: n, until: tick + 600 }; V.escaped = { name: n, at: tick }; b.nextThink = tick; b.asleep = false;
  wrong(w, o, e, 'muerte', tick, 0.9); bond(w, o, e, -0.9, false); feel(w, o, 'miedo', `${n} lo quiso matar`.replace('lo', w.get(o, 'Sex')?.sex === 'F' ? 'la' : 'lo'), tick, TPD / 2); remember(b, 'danger', p.x, p.y, tick, 1, 'asesinato'); lived(w, o, { k: 'preyed', who: null, tie: 'yo', by: e, name: n, w: 0.9 }, tick);
}
