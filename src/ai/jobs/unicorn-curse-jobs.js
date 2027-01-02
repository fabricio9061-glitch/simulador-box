// El unicornio muerto y la maldición: lo que hace cada uno. Qué siente y quién decide qué: world/unicorn-curse.js.
// · BuryUni: junta flores, cava al lado y lo entierra.   · TakeHorn: le saca el cuerno al que encontró muerto (él no lo mató: no le queda ninguna marca).
// · EatUni: come la carne, la que guardó o la del cuerpo.   · BringUni: se la lleva al que quiere, que puede decir que no.
// · UseHorn: busca el cuerno en el almacén, lo raspa y se lo toma, o se lo lleva al envenenado; después lo devuelve.   · StashUni: deja en su casa la carne que guardó.
// · DarkVoice: la voz. Se tapa los oídos o habla solo, y ahí decide si le hace caso.   · AskPardon: se arrodilla cerca de un unicornio vivo.   · Forgive: el unicornio se acerca y lo toca con el cuerno.
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst } from '../../core/fx.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { goTo, walking } from '../meerkats.js';
import { memoOf } from '../ethology.js';
import { mindOf } from '../mind.js';
import { goFront, startVisit } from '../doorway.js?v=930';
import { feel } from '../../world/feelings.js';
import { bond } from '../../world/social.js';
import { nameOf } from '../../world/family.js';
import { partsOf } from '../../world/hunting.js';
import { accepts, answerVoice, eatFlesh, homeFlesh, hornOn, HORN_USES, pardonable, pardoned, stash, takeFlesh, tombSpot, uniTomb } from '../../world/unicorn-curse.js?v=930';

const at = (w, e) => w.get(e, 'Position'), gap = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), tile = p => [Math.floor(p.x), Math.floor(p.y)];
const look = (w, e, q) => { const p = at(w, e); p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.05) p.face = q.x > p.x ? 1 : -1; };
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const calm = (ctx, e, job) => { job.act = null; job.load = null; const m = ctx.w.get(e, 'Mover'); m.run = m.sneak = false; };
const nearTo = (ctx, e, q, opts) => goTo(ctx, e, ...tile(q), { adjacent: true, gates: true, maxNodes: 6000, ...opts });
// Se arrima a algo que se puede mover. 'there' | 'going' | 'no'
function reach(ctx, e, job, q, d = 1.6) {
  if (gap(at(ctx.w, e), q) <= d) { ctx.w.get(e, 'Mover').path = []; return 'there'; }
  if (!walking(ctx, e) || ctx.tick >= (job.again ?? 0)) { job.again = ctx.tick + 25; if (!nearTo(ctx, e, q)) { if ((job.miss = (job.miss ?? 0) + 1) > 3) return 'no'; }
    else if (!walking(ctx, e) && gap(at(ctx.w, e), q) <= d + 0.7) return 'there'; }   // ya está en la casilla de al lado, en diagonal: más cerca no va a llegar
  return 'going';
}
// El pozo que empezó, ¿sigue libre?
const canDig = (grid, [x, y]) => grid.passable(x, y, false) && !grid.built[y * grid.w + x] && !grid.blocked[y * grid.w + x];
// Las flores del campo que tiene más cerca.
function flowerBy(ctx, e, r = 14) {
  const { w, grid } = ctx, [X, Y] = tile(at(w, e)); let best = null, bd = r; if (!grid.flower) return null;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const x = X + i, y = Y + j, d = Math.hypot(i, j); if (d < bd && grid.inside(x, y) && grid.flower[y * grid.w + x] && grid.passable(x, y)) { bd = d; best = [x, y]; } } return best;
}
export const UNICORN_CURSE_JOBS = {
  BuryUni: {
    label: 'Va a enterrar al unicornio',
    start(ctx, e, job) { const { w } = ctx, Q = w.get(e, 'Brain').uniBody; job.dead = Q?.e; job.t = 0; job.ph = 'go'; job.ok = !!w.get(job.dead, 'Carcass') && nearTo(ctx, e, at(w, job.dead)); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, c = w.get(job.dead, 'Carcass'); if (!job.ok || !c || ++job.t > 2600) return 'FAIL'; const q = at(w, job.dead); c.rotAt = Math.max(c.rotAt, tick + TPD * 0.3); job.act = null;
      if (job.ph === 'go') { const r = reach(ctx, e, job, q); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING'; const L = w.get(e, 'Brain').uniBody.left; if (L && canDig(grid, L.site)) { Object.assign(job, { site: L.site, has: L.has, k: L.k, ph: 'dig' }); return 'RUNNING'; }   // vuelve a lo que dejó a medio cavar
        look(w, e, q); job.label = 'Se arrodilla al lado del unicornio'; job.act = 'grieve'; if ((job.k = (job.k ?? 0) + 1) < 70) return 'RUNNING'; job.act = null; job.k = 0; job.site = tombSpot(grid, ...tile(q)); if (!job.site) return 'FAIL'; job.at = flowerBy(ctx, e); job.ph = job.at ? 'flowers' : 'dig'; if (job.at && !goTo(ctx, e, ...job.at, { maxNodes: 2500 })) job.ph = 'dig'; return 'RUNNING'; }
      if (job.ph === 'flowers') { job.label = 'Junta flores para el unicornio'; if (walking(ctx, e)) return 'RUNNING'; job.act = 'pat'; if (++job.k < 40) return 'RUNNING'; const i = job.at[1] * grid.w + job.at[0]; job.act = null; job.k = 0; if (grid.flower[i]) { grid.flower[i] = 0; if (grid.nectar) grid.nectar[i] = 0; grid.flowerCount = Math.max(0, (grid.flowerCount ?? 1) - 1); job.has = 1; } job.ph = 'dig'; return 'RUNNING'; }
      const s = { x: job.site[0] + 0.5, y: job.site[1] + 0.5 }; if (job.has) job.load = 'posy';
      if (!job.by) { const r = reach(ctx, e, job, s, 1.55); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING'; job.by = 1; }
      job.load = null; look(w, e, s); job.label = 'Cava la tumba del unicornio'; job.act = 'pick'; if (++job.k % 22 === 0) burst(s.x, s.y, 'soil', rng); if (job.k < 190) return 'RUNNING';
      job.label = 'Lo tapa y le deja las flores'; job.act = 'pat'; if (job.k < 250) return 'RUNNING';
      uniTomb(w, grid, ctx.village, e, job.dead, job.site, job.has ? 1 : 0, tick); const b = w.get(e, 'Brain'), M = w.get(e, 'Mood'); b.uniBody.done = 1; if (M) M.stress = Math.max(0, M.stress - 0.1); feel(w, e, 'tristeza', 'enterró al unicornio', tick, 500); return 'DONE';
    },
    end(ctx, e, job) { calm(ctx, e, job); const Q = ctx.w.get(e, 'Brain').uniBody; if (Q && !Q.done) { if (job.ph === 'dig' && job.site) Q.left = { site: job.site, has: job.has, k: Math.min(job.k, 189) }; Q.next = ctx.tick + 300; if ((Q.miss = (Q.miss ?? 0) + 1) > 4) Q.done = 1; } },
  },
  TakeHorn: {
    label: 'Va a sacarle el cuerno al unicornio muerto',
    start(ctx, e, job) { const { w } = ctx, Q = w.get(e, 'Brain').uniBody; job.dead = Q?.e; job.t = job.k = 0; job.ok = !!w.get(job.dead, 'Carcass') && nearTo(ctx, e, at(w, job.dead)); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, c = w.get(job.dead, 'Carcass'); if (!job.ok || !c || !hornOn(c) || ++job.t > 1500) return 'FAIL'; const q = at(w, job.dead), r = reach(ctx, e, job, q); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING';
      look(w, e, q); job.label = 'Le saca el cuerno al unicornio muerto'; job.act = 'knife'; if (++job.k < 110) return 'RUNNING'; c.parts ??= partsOf(w, job.dead); const inv = w.get(e, 'Inventory'); inv.items.uhorn = (inv.items.uhorn ?? 0) + 1; c.parts.uhorn = 0;
      w.get(e, 'Brain').uniBody.done = 1; feel(w, e, 'orgullo', 'consiguió el cuerno del unicornio', tick, 500); tally(grid, 'unicornioCuernoHallado'); (grid.uniNews ??= []).push(`${nameOf(w, e)} encontró un unicornio muerto y se quedó con el cuerno`); return 'DONE';
    },
    end(ctx, e, job) { calm(ctx, e, job); const Q = ctx.w.get(e, 'Brain').uniBody; if (Q && !Q.done) Q.next = ctx.tick + 300; },
  },
  EatUni: {
    label: 'Va a comer la carne del unicornio',
    start(ctx, e, job) {
      const { w } = ctx, b = w.get(e, 'Brain'), H = b.umeat?.n > 0 ? null : homeFlesh(w, e); job.t = job.k = 0; job.bag = b.umeat?.n > 0;
      if (job.bag) { job.ok = true; w.get(e, 'Mover').path = []; } else if (H != null) { job.home = H; job.ok = goFront(ctx, e, H); job.label = 'Va a su casa a buscar la carne del unicornio'; } else { job.dead = b.uniBody?.e; job.ok = !!w.get(job.dead, 'Carcass') && nearTo(ctx, e, at(w, job.dead)); }
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx; if (job.ok && job.home != null) { const r = fetchHome(ctx, e, job); if (r) return r; }
      const c = job.bag ? null : w.get(job.dead, 'Carcass'); if (!job.ok || ++job.t > 900 || !job.bag && !(c?.meat > 2)) return 'FAIL';
      if (!job.bag) { const q = at(w, job.dead), r = reach(ctx, e, job, q); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING'; look(w, e, q); }
      job.label = 'Come la carne del unicornio. Es amarga'; job.act = 'sip'; if (++job.k < 70) return 'RUNNING'; if (c) c.meat -= 3; eatFlesh(w, grid, e, tick, { bag: job.bag }); return 'DONE';
    },
    end: calm,
  },
  BringUni: {
    label: 'Lleva la carne del unicornio',
    start(ctx, e, job) { const { w } = ctx, b = w.get(e, 'Brain'), o = b.giveTo, H = b.umeat?.n > 0 ? null : homeFlesh(w, e); job.to = o; job.t = job.k = 0; job.ok = o != null && w.has(o, 'Health'); if (job.ok) job.label = `Le lleva la carne del unicornio a ${nameOf(w, o)}`; if (job.ok && H != null) { job.home = H; job.ok = goFront(ctx, e, H); job.label = 'Va a su casa a buscar la carne del unicornio'; } },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx; if (job.ok && job.home != null) { const r = fetchHome(ctx, e, job); if (r) return r; }
      const o = job.to, b = w.get(e, 'Brain'); if (!job.ok || !w.has(o, 'Health') || w.has(o, 'Carcass') || !b.umeat || ++job.t > 1500) return 'FAIL'; const q = at(w, o), B = w.get(o, 'Brain'), r = reach(ctx, e, job, q, B.inside ? 2.4 : 1.6); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING';
      look(w, e, q); job.label = `Le ofrece la carne del unicornio a ${nameOf(w, o)}`; job.act = 'shake'; if (++job.k < 50) return 'RUNNING';
      if (!accepts(w, o, tick)) { tally(grid, 'unicornioNoQuiso'); (grid.uniNews ??= []).push(`${nameOf(w, o)} no quiso salvarse con la carne del unicornio`); b.giveAt = tick + TPD / 2; return 'DONE'; }
      if (--b.umeat.n <= 0) b.umeat = undefined; eatFlesh(w, grid, o, tick, { by: e }); bond(w, o, e, 0.1, false); tally(grid, 'unicornioSalvaOtro'); return 'DONE';
    },
    end: calm,
  },
  StashUni: {
    label: 'Lleva a su casa la carne del unicornio',
    start(ctx, e, job) { const H = ctx.w.get(e, 'Home')?.hut; job.home = H; job.t = 0; job.ok = H != null && goFront(ctx, e, H); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx; if (!job.ok || !w.has(job.home, 'Structure') || !w.get(e, 'Brain').umeat || ++job.t > 1500) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      if (!job.shown) { job.shown = 1; job.label = 'Guarda en su casa la carne del unicornio'; if (startVisit(ctx, e, job.home, true)) return 'RUNNING'; } stash(w, grid, e, job.home, tick); return 'DONE';
    },
    end(ctx, e, job) { calm(ctx, e, job); ctx.w.get(e, 'Brain').stashAt = ctx.tick + 200; },
  },
  UseHorn: {
    label: 'Va a buscar el cuerno del unicornio',
    start(ctx, e, job) { const { w, village: v } = ctx, st = v?.storage, o = w.get(e, 'Brain').hornTo; job.to = o; job.t = job.k = 0; job.ph = 'get'; job.ok = st != null && o != null && countOf(w.get(st, 'Inventory'), 'uhorn') > 0 && nearTo(ctx, e, at(w, st)); if (job.ok) v.hornBy = e; },
    step(ctx, e, job) {
      const { w, grid, rng, village: v } = ctx, o = job.to, p = at(w, e); if (!job.ok || !v || ++job.t > 2600) return 'FAIL'; job.act = null;
      if (job.ph === 'get') { if (walking(ctx, e)) return 'RUNNING'; if (!take(w.get(v.storage, 'Inventory'), 'uhorn', 1)) return 'FAIL'; job.has = 1; job.ph = 'scrape'; }
      if (job.ph === 'scrape') {
        job.label = 'Raspa un poco del cuerno del unicornio'; job.act = 'knife'; if (++job.k % 24 === 10) burst(p.x, p.y - 0.5, 'grace', rng); if (job.k < 90) return 'RUNNING'; tally(grid, 'unicornioCuernoRaspa');
        v.hornUses = (v.hornUses ?? 0) + 1; if (v.hornUses >= HORN_USES) { v.hornUses = 0; job.has = 0; (grid.uniNews ??= []).push('De tanto rasparlo, se terminó el cuerno del unicornio'); } job.k = 0; job.act = null; job.ph = o === e ? 'sip' : 'bring'; if (o !== e) job.label = `Le lleva polvo del cuerno a ${nameOf(w, o)}`; return 'RUNNING';
      }
      if (job.ph === 'sip') { job.label = 'Toma el polvo del cuerno'; job.act = 'sip'; if (++job.k < 45) return 'RUNNING'; heal(ctx, e, e); job.ph = 'back'; return back(ctx, e, job); }
      if (job.ph === 'bring') { if (!w.has(o, 'Health') || w.has(o, 'Carcass')) { job.ph = 'back'; return back(ctx, e, job); } const q = at(w, o), r = reach(ctx, e, job, q, w.get(o, 'Brain').inside ? 2.4 : 1.6); if (r === 'no') { job.ph = 'back'; return back(ctx, e, job); } if (r !== 'there') return 'RUNNING'; look(w, e, q); job.label = `Le da el polvo del cuerno a ${nameOf(w, o)}`; job.act = 'pat'; if (++job.k < 50) return 'RUNNING'; heal(ctx, o, e); job.ph = 'back'; return back(ctx, e, job); }
      if (walking(ctx, e)) return 'RUNNING'; if (job.has && gap(p, at(w, v.storage)) < 4) { put(w.get(v.storage, 'Inventory'), 'uhorn', 1); job.has = 0; } return 'DONE';
    },
    end(ctx, e, job) { calm(ctx, e, job); const { w, village: v, tick } = ctx; if (job.has) { const I = w.get(e, 'Inventory'); I.items.uhorn = (I.items.uhorn ?? 0) + 1; } if (v?.hornBy === e) v.hornBy = null; w.get(e, 'Brain').hornAt = tick + 400; },   // si lo cortaron a la mitad, lo lleva encima y lo deja con lo demás
  },
  DarkVoice: {
    label: 'Se tapa los oídos',
    start(ctx, e, job) { const { w, grid } = ctx, b = w.get(e, 'Brain'); b.asleep = false; job.say = b.curse?.say; job.ok = !!job.say; job.t = 0; w.get(e, 'Mover').path = []; if (job.say?.woke) job.label = 'Se despertó: oye una voz'; tally(grid, 'vozSeTapa'); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx; if (!job.ok) return 'FAIL'; w.get(e, 'Mover').path = []; job.t++;
      if (job.t < 75) { job.act = 'cover'; if (job.t > 20) job.label = 'Se tapa los oídos: hay una voz que no se calla'; return 'RUNNING'; } if (job.yes == null) { const a = w.get(e, 'Brain').curse ? answerVoice(w, grid, e, tick, rng) : null; if (a == null) return 'DONE'; job.yes = a; }
      job.act = job.yes ? 'shake' : 'head'; job.label = `Habla sol${w.get(e, 'Sex')?.sex === 'F' ? 'a' : 'o'}, en voz baja`; return job.t < 135 ? 'RUNNING' : 'DONE';
    },
    end: calm,
  },
  AskPardon: {
    label: 'Va a pedirle perdón a un unicornio',
    start(ctx, e, job) { const { w } = ctx; const K = w.get(e, 'Brain').curse; job.to = K?.call && ctx.tick < K.call.until ? K.call.u : K?.askU; if (K?.call) job.down = 1; job.t = job.k = 0; job.ok = w.has(job.to, 'Health') && !w.has(job.to, 'Carcass'); },
    step(ctx, e, job) {
      const { w } = ctx, u = job.to, m = w.get(e, 'Mover'); if (!job.ok || !w.has(u, 'Health') || w.has(u, 'Carcass') || ++job.t > 1500) return 'FAIL'; if (!pardonable(w, e)) return 'DONE'; const q = at(w, u), d = gap(at(w, e), q);
      if (!job.down) { if (d > 4) { m.sneak = d < 9; if (!walking(ctx, e) || job.t >= (job.again ?? 0)) { job.again = job.t + 35; if (!nearTo(ctx, e, q, { maxNodes: 3000 }) && ++job.k > 4) return 'FAIL'; } return 'RUNNING'; } job.down = 1; job.k = 0; }
      m.path = []; m.sneak = false; look(w, e, q); job.act = 'grieve'; job.label = 'De rodillas, le pide perdón al unicornio'; if (d > 9) { job.down = 0; job.k = 0; return 'RUNNING'; } if (w.get(e, 'Brain').curse.call?.until > ctx.tick) { job.label = 'Se queda de rodillas: el unicornio se le acerca'; return 'RUNNING'; } return ++job.k < 420 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { calm(ctx, e, job); const K = ctx.w.get(e, 'Brain').curse; if (K) { K.askAt = ctx.tick + (job.down ? 0.45 : 0.15) * TPD; if (job.down) K.asked = (K.asked ?? 0) + 1; } },
  },
  Forgive: {                                                              // (lo hace el unicornio)
    label: 'Se acerca despacio al que le pide perdón',
    start(ctx, e, job) { job.who = memoOf(ctx.w.get(e, 'Brain')).pardon; job.t = job.k = 0; job.ok = job.who != null; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, o = job.who; if (!job.ok || !w.has(o, 'Health') || w.has(o, 'Carcass') || !pardonable(w, o) || ++job.t > 600) return 'FAIL'; const q = at(w, o), B = w.get(o, 'Brain'), r = reach(ctx, e, job, q, 1.5); if (r === 'no') return 'FAIL'; if (gap(at(w, e), q) < 6 && !B.asleep) { if (!B.curse.call && B.job?.type !== 'AskPardon') B.nextThink = tick; B.curse.call = { u: e, until: tick + 30 }; } if (r !== 'there') return 'RUNNING';   // lo ve venir y se queda quieto
      look(w, e, q); job.label = `Le apoya el cuerno en la frente a ${nameOf(w, o)}`; if (++job.k % 20 === 8) burst(q.x, q.y - 0.8, 'grace', rng); if (job.k < 90) return 'RUNNING'; pardoned(w, grid, o, e, tick, rng); return 'DONE';
    },
    end(ctx, e, job) { const M = memoOf(ctx.w.get(e, 'Brain')); M.pardon = null; M.pardonAt = ctx.tick + 0.1 * TPD; },
  },
};
function back(ctx, e, job) { const { w, village: v } = ctx; job.act = null; job.k = 0; if (!job.has) return 'DONE'; job.label = 'Vuelve a guardar el cuerno'; return nearTo(ctx, e, at(w, v.storage)) ? 'RUNNING' : 'DONE'; }
function heal(ctx, o, e) { const { w, grid, tick, rng } = ctx, p = at(w, o), h = w.get(o, 'Health'); if (!(h?.venom > 0)) return; h.venom = 0; burst(p.x, p.y - 0.5, 'heal', rng); feel(w, o, 'alegria', 'el cuerno del unicornio le sacó el veneno', tick, 400); if (o !== e) bond(w, o, e, 0.12, false); tally(grid, 'unicornioCuernoCura'); (grid.uniNews ??= []).push(o === e ? `${nameOf(w, e)} se sacó el veneno con el cuerno del unicornio` : `${nameOf(w, e)} le sacó el veneno a ${nameOf(w, o)} con el cuerno del unicornio`); }
// Entra a su casa y agarra un pedazo de la carne que está guardada. null: ya la tiene.
function fetchHome(ctx, e, job) {
  const { w, tick } = ctx; if (++job.t > 900 || homeFlesh(w, e) !== job.home) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
  if (!job.shown) { job.shown = 1; if (startVisit(ctx, e, job.home, true)) return 'RUNNING'; } takeFlesh(w, e, job.home, tick); job.home = null; job.bag = true; job.t = 0; return null;
}
// ¿Lo perdona? (unicornScores, en ai/unicorn.js). Lo mira a él: si aguantó, si se arrodilló; y cada unicornio tiene su carácter.
export function pardonScore(ctx, e, o, M) {
  const { w, tick } = ctx; if (ctx.w.get(e, 'Brain').job?.type === 'Forgive') { o.Forgive = 1.9; return true; } if (tick < (M.pardonAt ?? 0)) return false; M.pardonAt = tick + 40;
  for (const q of w.query('Person', 'Brain', 'Position')) {
    const b = w.get(q, 'Brain'); if (!b.curse || gap(at(w, q), at(w, e)) > 11 || !pardonable(w, q)) continue; const K = b.curse, m = mindOf(w, e), kneels = b.job?.type === 'AskPardon' && b.job.down; if (!kneels && (K.held ?? 0) < 4) continue;
    M.pardonAt = tick + 200; if (0.1 + 0.3 * m.social + 0.2 * (1 - m.nervous) + (kneels ? 0.2 : 0) + Math.min(0.3, (K.held ?? 0) * 0.04) + Math.min(0.2, (K.asked ?? 0) * 0.07) + (K.way === 'hold' || K.way === 'rest' ? 0.15 : 0) - 0.06 * (K.n - 1) + 0.25 * ctx.rng() > 0.72) { M.pardon = q; o.Forgive = 1.9; return true; } tally(ctx.grid, 'unicornioNoPerdona'); return false;
  } return false;
}
