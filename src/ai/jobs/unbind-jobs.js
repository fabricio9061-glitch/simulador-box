// Ir a soltar al que quedó pegado en una telaraña de Aracne (world/snares.js) o agarrado por las raíces del Raigón (world/roots.js).
// De dónde sale: los jabalíes de verdad abren la trampa donde quedaron encerradas sus crías, moviendo los troncos con el hocico, con todos los pelos parados de la angustia
// (nature.com/articles/s41598-021-95682-4); hay hormigas que arrancan a sus hermanas de la telaraña y la desarman (news.asu.edu, 2019); y los gorilas jóvenes desarman lazos de
// cazadores. (Al elefante no hace falta soltarlo: de tan pesado rompe la tela y sigue.)
// Cada uno decide: pesa cuánto lo quiere, su coraje, lo compañero que es y lo lejos que está, contra el miedo si ella anda cerca. La gente corta los hilos con lo que tenga de filo, y
// si no tiene nada tironea con las manos; el animal, a los dientes o a los manotazos. El que se mete sin cuidado puede quedar pegado también.
import { saved } from '../../world/renown.js?v=872';
import { TICKS_PER_DAY } from '../../core/time.js';
import { SPECIES } from '../../data/species.js';
import { lifeStage } from '../../entities/spawn.js';
import { burst, floatText } from '../../core/fx.js';
import { armedOf } from '../../world/armed.js';
import { feel } from '../../world/feelings.js';
import { nameOf } from '../../world/family.js';
import { opinion } from '../../world/social.js';
import { freeSilk, stick } from '../../world/snares.js?v=872';
import { freeRoot } from '../../world/roots.js?v=872';
import { careFor } from '../human-mind.js?v=872';
import { groupOf, kin } from '../herd.js';
import { mindOf } from '../mind.js';
import { owes, stake } from '../kith.js';
import { tileOf } from '../senses.js';
import { thanks } from './carry-jobs.js?v=872';
import { goTo } from './ethology-jobs.js';

const PITY = 1200;                                        // en cuántos pasos le termina de pesar (un tercio de día)
const EYES = 13, KIN = 22, NEAR = 1.25, HELPERS = 3;                      // desde dónde lo nota cualquiera, y desde dónde su familia; a cuánto trabaja; cuántos entran alrededor
export const BEASTS = new Set(['boar', 'gorilla']);            // los animales a los que se vio hacer algo así
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const at = (w, e) => w.get(e, 'Position'), gap = (w, a, b) => Math.hypot(at(w, a).x - at(w, b).x, at(w, a).y - at(w, b).y), first = (w, e) => nameOf(w, e).split(' ')[0], fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const silkOn = (w, o) => (w.has(o, 'Brain') && w.has(o, 'Health') && !w.has(o, 'Carcass') && w.get(o, 'Health').hp > 0 ? w.get(o, 'Brain').silk ?? null : null);

// Los que están pegados ahora mismo (se junta una vez para todos).
let memo = { w: null, at: -1, L: [] };
function caught(w, tick) {
  if (memo.w === w && tick >= memo.at && tick - memo.at < 8) return memo.L;
  const L = []; for (const o of w.query('Brain', 'Health', 'Position', 'Species')) if (silkOn(w, o) && !w.get(o, 'Brain').mad?.z) L.push(o);
  memo = { w, at: tick, L }; return L;
}
const mum = (w, e, o) => { const m = w.get(o, 'Family')?.mother; return m === e || (m != null && w.get(m, 'Family')?.partner === e); };
// Cuánto le importa: 0 si no es de los suyos.
function love(w, e, o) {
  if (w.has(e, 'Person')) {
    if (!w.has(o, 'Person')) return 0; const c = Math.max(careFor(w, e, o), mum(w, e, o) ? 0.8 + 0.4 * Math.max(0, opinion(w, e, o)) : 0);
    return (w.get(o, 'Home')?.village ?? -1) === (w.get(e, 'Home')?.village ?? -2) ? Math.max(0.05, c) : c > 0.6 ? c : 0;
  }
  const own = stake(w, e, o)[0]; if (own > 0.3) return Math.max(own, mum(w, e, o) || kin(w, e, o) ? 0.95 : 0);   // su amigo, o el que le hizo un favor (ai/kith.js)
  if (w.get(o, 'Species').id !== w.get(e, 'Species').id) return 0; if (mum(w, e, o) || kin(w, e, o)) return 0.95;
  return groupOf(w, e, EYES).includes(o) ? 0.45 : 0;
}
// La que lo tiene, si está viva, y a cuánto del pegado.
const holderNear = (w, o) => { const by = silkOn(w, o)?.by; return by != null && w.has(by, 'Health') && !w.has(by, 'Carcass') && SPECIES[w.get(by, 'Species')?.id]?.mutant && w.has(by, 'Position') ? gap(w, o, by) : 99; };
// Cuánto se anima. Más de 0.5: va.
// Con el correr del rato, verlo ahí le va pesando: el compañero se decide antes y el arisco casi nunca. Con ella rondando, ese peso no alcanza.
export function nerve(w, e, o, tick = 0) {
  const c = love(w, e, o); if (c <= 0) return 0; const m = mindOf(w, e), h = w.get(e, 'Health'), g = holderNear(w, o), fear = g > 14 ? 0.1 : g > 7 ? 0.3 : 0.75;
  return 0.2 + 0.7 * c + 0.35 * m.social + 0.5 * m.bold - fear * (1.3 - m.bold) - (1 - h.hp / h.max) * 0.5 - gap(w, e, o) * 0.012 + Math.min(0.1, armedOf(w, e) * 0.1) + (g > 7 ? Math.min(1, Math.max(0, tick - (silkOn(w, o)?.at ?? tick)) / PITY) * (0.05 + 0.35 * m.social) : 0);
}
const going = (w, o, not) => { let n = 0; for (const h of w.get(o, 'Brain').loosers ?? []) if (h !== not && w.has(h, 'Brain') && w.get(h, 'Brain').job?.type === 'Unbind' && w.get(h, 'Brain').job.who === o) n++; return n; };
export function unbindScores(ctx, e, S) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), man = w.has(e, 'Person'); if (!man && !BEASTS.has(w.get(e, 'Species').id)) return;
  const L = caught(w, tick); if (!L.length || b.silk || b.asleep || b.inside || b.canoe != null || b.over || b.job?.aboard || b.job?.type === 'CarryHome' || tick < (b.cooldown?.Unbind ?? 0)) return;
  const h = w.get(e, 'Health'), m = w.get(e, 'Mover'); if (lifeStage(w, e) === 'young' || h.hp < h.max * 0.3 || m.aloft || m.swim || w.get(e, 'Pregnancy')?.lab || w.get(e, 'Livestock')?.penned) return;
  let best = null, top = 0.5; const cur = b.job?.type === 'Unbind' ? b.job.who : null;
  for (const o of L) {
    if (o === e || !silkOn(w, o)) continue; const d = gap(w, e, o); if (d > KIN) continue; const c = love(w, e, o); if (c <= 0 || d > (c > 0.6 ? KIN : EYES) || going(w, o, e) >= (c > 0.6 ? HELPERS : 2)) continue;
    const v = nerve(w, e, o, tick) + (o === cur ? 0.15 : 0); if (v > top) { top = v; best = o; }
  }
  if (best != null) { b.frees = best; S.Unbind = 3.4 + 0.3 * Math.min(1, top - 0.5); }
}
const what = S => (S.root ? 'las raíces' : S.wrap >= 1 ? 'la seda' : 'la telaraña');
const callOf = (w, e, o) => (w.has(o, 'Person') ? nameOf(w, o) : mum(w, e, o) ? 'su cría' : 'uno de los suyos');

export const UNBIND_JOBS = {
  Unbind: {
    label: 'Va a soltar al que quedó pegado',
    start(ctx, e, job) {
      const { w } = ctx, o = job.who = w.get(e, 'Brain').frees; job.t = job.trip = 0; job.ok = o != null && !!silkOn(w, o); if (!job.ok) return;
      const O = w.get(o, 'Brain'); O.loosers = (O.loosers ?? []).filter(h => h !== e && w.has(h, 'Brain') && w.get(h, 'Brain').job?.who === o); job.side = O.loosers.length % 2 ? 1 : -1; O.loosers.push(e);
      job.phase = 'go'; job.label = `¡Corre a soltar a ${callOf(w, e, o)}!`; const p = at(w, e); if (w.has(e, 'Person')) floatText(p.x, p.y - 1, `¡${first(w, o)}!`, '#ffd36b', 'people'); tally(ctx.grid, 'vaASoltar');
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), o = job.who; if (!job.ok || !w.has(o, 'Health') || ++job.t > 1500) return 'FAIL';
      const S = silkOn(w, o); if (!S) return job.work > 0 && !w.has(o, 'Carcass') && w.get(o, 'Health').hp > 0 ? done(ctx, e, job) : 'DONE';   // ya se soltó, o ya es tarde
      const p = at(w, e), q = at(w, o), man = w.has(e, 'Person'), arm = armedOf(w, e), big = Math.max(0, ((w.get(e, 'Health').max ?? 100) - 150) / 300), reach = NEAR + Math.min(1, big);
      if (job.phase === 'go') {
        const d = gap(w, e, o); m.run = d > (S.q != null && !S.root ? 3.5 : 1.8); if (m.sneak !== undefined || d < 4) m.sneak = man && d < 3.5 && S.q != null && !S.root;   // solo pisa despacio donde hay hilos en el suelo; a las raíces o a la seda tirada llega corriendo
        if (d < 3.4 && !S.root && !job.step) {                             // entra pisando entre los hilos: el apurado y el nervioso a veces pisan mal
          job.step = true; const M = mindOf(w, e); b.silkOff = tick + 900; if (rng() < 0.05 + 0.14 * M.nervous - 0.05 * Math.min(1, arm)) { b.silkOff = 0; if (stick(w, grid, e, (grid.snares ?? []).find(s => s.id === S.q) ?? null, S.by, tick, 60)) { tally(grid, 'sePegaElQueAyuda'); return 'FAIL'; } b.silkOff = tick + 900; }
        }
        const by = man ? 0.6 : 0.95 + big; if (d < 1.2 + by && (d > by + 0.12 || Math.abs(p.y - q.y) > 0.3) && (job.fix = (job.fix ?? 0) + 1) < 40) {   // el último paso, bien al lado, para llegarle con las manos o el hocico
          if (m.path.spot && m.path.length) return 'RUNNING'; const x = q.x + (p.x < q.x ? -by : by), y = q.y + 0.03, X = Math.floor(x), Y = Math.floor(y);
          if (grid.passable(X, Y)) { const path = [[X, Y]]; path.spot = [x, y]; m.path = path; return 'RUNNING'; } job.fix = 40;
        }
        if (d > reach || Math.abs(p.y - q.y) > 0.75 && d > 0.8) {
          if (m.path.length && job.t % 14) return 'RUNNING';
          const X = Math.floor(q.x + job.side * Math.max(0.8, reach * 0.8)), Y = Math.floor(q.y); if (grid.passable(X, Y) && goTo(ctx, e, X, Y, { maxNodes: 5000 }) && m.path.length) return 'RUNNING';
          if (d > reach && (goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 5000 }) && m.path.length || ++job.trip < 5)) return 'RUNNING'; if (d > reach + 0.6) return 'FAIL';
        }
        m.path.length = 0; m.run = m.sneak = false; job.phase = 'free'; job.work = 0; job.label = man ? arm >= 0.6 ? `Corta ${what(S)} para soltar a ${callOf(w, e, o)}` : `Tironea de ${what(S)} para soltar a ${callOf(w, e, o)}` : `Rompe ${what(S)} para soltar a ${callOf(w, e, o)}`;
      }
      if (gap(w, e, o) > reach + 0.9) { job.phase = 'go'; job.act = null; job.near = false; return 'RUNNING'; }
      p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; job.near = true; job.act = arm >= 0.6 ? 'knife' : 'twine'; job.work++; m.path.length = 0;
      const pull = man ? 0.45 + Math.min(1.2, arm) * 0.9 : 0.5 + Math.min(1.4, big * 1.6); S.str -= pull; if (S.root) S.tight = Math.max(0, (S.tight ?? 0) - 0.01);
      if (job.work % 11 === 5) burst(q.x + (rng() - 0.5) * 0.6, q.y + 0.1, S.root ? 'soil' : 'dust', rng);
      if (man && !S.said && w.has(o, 'Person') && job.work === 12) { S.said = 1; floatText(p.x, p.y - 1, '¡Quieto, ya te saco!', '#ffe6b0', 'people'); }
      if (S.str > 0) return 'RUNNING';
      const web = S.q != null && !S.root ? (grid.snares ?? []).find(s => s.id === S.q) : null; (S.root ? freeRoot : freeSilk)(w, grid, o, tick); if (web) web.tear = 1;   // de tanto cortar y tironear, la desarmaron
      w.get(o, 'Brain').silkOff = tick + 260; return done(ctx, e, job);
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'); m.run = m.sneak = false; job.act = null; b.frees = undefined; if (job.step && !b.silk) b.silkOff = tick + 160;   // le da para salir de entre los hilos
      const O = job.who != null && w.has(job.who, 'Brain') ? w.get(job.who, 'Brain') : null; if (O?.loosers) { O.loosers = O.loosers.filter(h => h !== e); if (!O.loosers.length) O.loosers = undefined; }
      (b.cooldown ??= {}).Unbind = tick + (job.done ? 30 : 150);
    },
  },
};
function done(ctx, e, job) {
  const { w, tick, grid, village: v } = ctx, o = job.who, man = w.has(e, 'Person'); job.done = true; tally(grid, man ? 'sueltaAUno' : `suelta:${w.get(e, 'Species').id}`); const q = at(w, o); floatText(q.x, q.y - 1.3, '¡Libre!', '#dff0c0');
  if (!w.has(o, 'Person') || !man) owes(w, o, e, 0.7, tick, 'soltó');              // no se lo olvida (ai/kith.js)
  if (!man || !w.has(o, 'Person')) return 'DONE'; const f = fem(w, o); saved(w, e); thanks(ctx, o, e, `soltó a ${first(w, o)}`); feel(w, o, 'alegria', `${first(w, e)} l${f ? 'a' : 'o'} soltó`, tick, 500);
  if (v && !((w.get(o, 'Brain').loosed ?? -1e9) > tick - 200)) { w.get(o, 'Brain').loosed = tick; (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${nameOf(w, e)} soltó a ${nameOf(w, o)}, que había quedado atrapad${f ? 'a' : 'o'}` }); if (v.log.length > 30) v.log.shift(); }
  return 'DONE';
}
export function unbindThought(w, e) {
  const j = w.get(e, 'Brain').job; if (j?.type !== 'Unbind' || j.who == null || !w.has(j.who, 'Person') || !w.has(e, 'Person')) return ''; const o = first(w, j.who);
  return j.phase === 'free' ? `Quieto, ${o}, que ya sale. Un hilo más.`.replace('Quieto', fem(w, j.who) ? 'Quieta' : 'Quieto') : holderNear(w, j.who) < 8 ? `Está cerca de ${o}. Voy igual.` : `¡${o} quedó atrapad${fem(w, j.who) ? 'a' : 'o'}! Voy antes de que vuelva.`;
}
