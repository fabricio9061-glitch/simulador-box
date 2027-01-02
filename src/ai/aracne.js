// Aracne: la araña de jardín que mutó (world/mutagen.js), del tamaño de una vaca. Al mutar cambia también por dentro (ai/mutant-mind.js, la mente que comparten los mutantes de
// tierra). Lo propio de ella sale de las arañas de verdad (australian.museum «Prey capture and feeding», Wikipedia «Spider behavior»; la araña escupidora, Scytodes, para la seda):
// · Ve poco: lo que manda son las vibraciones. Teje telas alrededor de su lugar, entre los árboles, y espera quieta con las patas de adelante apoyadas en los hilos. Cuando alguien
//   queda pegado, el hilo tiembla y ella corre para allá, aunque no lo vea.
// · Al que se le escapa le tira seda desde lejos. Lo muerde, el veneno lo deja sin fuerza, y lo envuelve dándolo vuelta con las patas.
// · No se lo come en el momento: lo deja guardado, y vuelve cuando tiene hambre. No mastica: le mete el jugo que deshace la carne y se lo toma. Con eso toma agua también.
// · La tela gastada se la come y teje otra en el mismo lugar.
// · Acorralada o al ver que entran en su lugar, se para en las patas de atrás, levanta las cuatro de adelante y muestra los colmillos.
import { kinds } from '../core/kinds.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=943';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { morphTick } from '../world/mutagen.js?v=943';
import { newSnare, RADIUS, SMALL, snareSpot, snaresOf, snareSystem, stick, tooBig, shoot, letAllGo } from '../world/snares.js?v=943';
import { hooks } from '../world/mad.js';
import { die, adopt } from '../world/critter-mind.js';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { scare } from './coloso.js?v=943';
import { foeHitting } from './struck.js?v=943';
import { mutantScores, trample, guardLair, goWild, stirBeast, nightAt, enraged, quarry, bigC, inLair } from './mutant-mind.js?v=943';
import { afloat, inWater } from './mutant-swim.js?v=943';
import { tileOf } from './senses.js';
import { aName } from './mind.js';

export const isAracne = (w, e) => w.get(e, 'Species')?.id === 'aracne';
const REACH = [0.5, 1.9], TALL = 1.05, WEBS = 5, WEAVE = 230, FEEL = 34, FAR = 6.2;   // a qué distancia de costado muerde; cuántas telas tiene; lo que tarda en tejer una; hasta dónde siente los hilos; hasta dónde tira la seda
const at = (w, e) => w.get(e, 'Position') ?? w.get(e, 'Critter'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), memo = (w, e) => memoOf(w.get(e, 'Brain'));
const spiders = w => kinds(w, 'aracne', k => k === 'aracne', 'Brain', 'Health').filter(e => !w.has(e, 'Carcass'));
const keyOf = x => (x == null || typeof x === 'number' ? x : x.e), kindOf = (w, x) => w.get(x, 'Species')?.id ?? w.get(x, 'Critter')?.k;
const silk = (w, x) => (w.get(x, 'Brain') ?? w.get(x, 'Critter'))?.silk ?? null;
const nameOf = (w, o) => (w.has(o, 'Person') ? 'una persona' : aName(kindOf(w, o)));
const maxOf = (w, o) => w.get(o, 'Health')?.max ?? w.get(o, 'Critter')?._H?.max ?? 1;
function fair(w, e, o) {
  if (o == null || o === e) return false; const c = w.get(o, 'Critter'); if (c) return bigC(c) || !!c.silk && !c.gone;
  const b = w.get(o, 'Brain'); return !!b && w.has(o, 'Health') && w.get(o, 'Health').hp > 0 && !w.has(o, 'Carcass') && !(b.silk?.wrap >= 1) && !b.inside && !b.inDen && !b.burrow && !b.inBoat && b.canoe == null && !w.get(o, 'Mover')?.aloft && !w.get(o, 'Mover')?.swim;
}
// El que tironea en alguna de sus telas: el más cercano. No hace falta que lo vea.
function ringing(ctx, e, M) {
  const { w, grid, tick } = ctx, p = at(w, e), mine = new Set(snaresOf(grid, e).map(q => q.id)); let best = null, bd = FEEL;
  const see = (o, S, q) => { if (!S || S.wrap >= 1 || S.by !== e && !mine.has(S.q) || M.skip?.[o] > tick) return; const d = dist(p, q); if (d < bd) { bd = d; best = o; } };
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (!w.has(o, 'Carcass')) see(o, w.get(o, 'Brain').silk, at(w, o));
  for (const c of grid.critters ?? []) if (!c.gone && c.silk) see(c.e, c.silk, c);
  return best;
}
// Lo que tiene guardado, vivo o muerto: el más cercano.
function larder(ctx, e, r = 40) {
  const { w } = ctx, p = at(w, e); let best = null, bd = r;
  for (const o of w.query('Position', 'Health', 'Brain')) { const S = w.get(o, 'Brain').silk; if (S?.wrap >= 1) { const d = dist(p, at(w, o)); if (d < bd) { bd = d; best = o; } } }
  for (const o of w.query('Position', 'Carcass')) { const C = w.get(o, 'Carcass'); if ((C.silk || C.cause === 'aracne') && C.meat > 0.5) { const d = dist(p, at(w, o)) - 3; if (d < bd) { bd = d; best = o; } } }
  return best;
}

// ---- lo que decide ----
export function aracneScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  if (M.roar) return only('AracneThreat', 40);
  const wild = enraged(M, tick), by = foeHitting(w, e, tick); if (job === 'AracneHunt' && b.job.busy) return only('AracneHunt', 46);
  if (!inWater(w, grid, e)) {
    const H = w.get(e, 'Health'); if (by != null && H.hp < H.max * 0.45 && tooBig(w, keyOf(by)) && !(M.skip?.[keyOf(by)] > tick)) { (M.skip ??= {})[keyOf(by)] = tick + 700; M.foe = null; M.off = [keyOf(by), tick + 160]; count(grid, 'aracneAfloja'); }   // con uno enorme y ya lastimada, afloja y se va
    if (M.off && tick < M.off[1] && at(w, M.off[0])) return only('AracneBack', 45);
    if (by != null && !(M.skip?.[keyOf(by)] > tick) && fair(w, e, keyOf(by))) { M.foe = keyOf(by); b.asleep = b.resting = false; return only('AracneHunt', 44); }
    if (job !== 'AracneHunt') { const q = ringing(ctx, e, M); if (q != null) { M.foe = q; M.felt = tick; b.asleep = b.resting = false; return only('AracneHunt', 30); } }
  }
  mutantScores(ctx, e, o); o.Sleep = 0; b.asleep = false;                  // no duerme echada: espera, quieta, y junta fuerzas ahí
  if (o.Savage && by == null && tooBig(w, M.foe) && !(M.lair && at(w, M.foe) && Math.hypot(at(w, M.foe).x - M.lair[0], at(w, M.foe).y - M.lair[1]) < 9)) { (M.skip ??= {})[M.foe] = tick + 400; o.Savage = 0; M.foe = null; }   // al que no puede envolver no lo busca, salvo que se le meta en su lugar
  const calm = !wild && M.lair && (job === 'AracneWeave' || inLair(w, e, M, 6));
  if (o.Savage && calm && job !== 'AracneHunt' && by == null) { const q = at(w, M.foe); if (!q || dist(q, at(w, e)) > (job === 'AracneWeave' ? 2.6 : 6.5)) { o.Savage = 0; M.foe = null; } }   // en su lugar no sale a correr al que pasa lejos: para eso teje
  if (o.Savage) { o.AracneHunt = o.Savage; o.Savage = 0; }
  if (job === 'AracneHunt') o.AracneHunt = 9.5;
  for (const k of ['MutantRest', 'Hunt', 'Scavenge', 'Larder', 'Graze']) o[k] = 0;
  if (o.AracneHunt || o.Rampage > 1 || o.MutantSwim > 1) return;
  if (job === 'AracneFeed' && b.job.body != null || n.hunger < (job === 'AracneWeave' ? 0.4 : 0.72) && tick >= (M.feedAt ?? 0) && larder(ctx, e) != null) { o.AracneFeed = 5; return; }
  if (n.hunger < (clock.isNight ? 0.5 : 0.25) && tick >= (M.prowlAt ?? 0)) { const q = quarry(ctx, e, { ...M, wild: tick + 1 }); if (q != null) { M.foe = q; o.AracneHunt = 5; return; } M.prowlAt = tick + 90; }   // con hambre y las telas vacías sale a buscar
  if (wild || !M.lair || job !== 'AracneWeave' && !inLair(w, e, M, 6)) return;   // la tela puede quedar a unos pasos de su lugar
  if (job === 'AracneWeave' || n.energy > 0.3 && tick >= (M.weaveAt ?? 0) && work(grid, e)) o.AracneWeave = 3.2; else o.AracneWait = 2.4;
}
const work = (grid, e) => { const L = snaresOf(grid, e); return L.length < WEBS || L.some(q => q.tear > 0.55 || q.built < 1); };

// ---- los golpes ----
function hurt(ctx, e, o, v, frac) {
  const { w, tick } = ctx, c = w.get(o, 'Critter'); v *= vigor(w.get(e, 'Brain'), tick);
  if (c) { if (!c._H) return false; c._H.hp -= v; if (c._H.hp <= 0) { die(c, 'aracne'); return true; } hooks.struck?.(w, tick, c, e, frac); return false; }
  const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= v; H.cause = 'aracne'; b.asleep = false; b.nextThink = tick; b.reel = tick; if (H.hp > 0) hooks.struck?.(w, tick, o, e, frac); return H.hp <= 0;
}

export const ARACNE_JOBS = {
  // Corre hasta el otro (o le tira seda), lo muerde y lo envuelve.
  AracneHunt: {
    label: '¡Ataca!',
    start(ctx, e, job) { const { w, tick } = ctx, M = memo(w, e); job.foe = fair(w, e, M.foe) ? M.foe : quarry(ctx, e, M); job.ok = job.foe != null; job.t = 0; job.phase = 'go'; job.hits = 0; job.felt = M.felt === tick || tick - (M.felt ?? -99) < 4; w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), m = w.get(e, 'Mover'), p = at(w, e); if (!job.ok) return 'FAIL'; job.t++;
      const hitter = keyOf(foeHitting(w, e, tick)), back = hitter != null && !(M.skip?.[hitter] > tick) && fair(w, e, hitter); if (back && hitter !== job.foe && job.phase === 'go') { job.foe = M.foe = hitter; job.t = 0; m.path = []; job.felt = false; }
      const q = at(w, job.foe); if (!q || !fair(w, e, job.foe)) return 'DONE';
      const dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y), d = Math.hypot(dx, dy), S = silk(w, job.foe), big = tooBig(w, w.get(job.foe, 'Critter') ?? job.foe), look = () => { if (dx > 0.08) p.face = q.x > p.x ? 1 : -1; };
      if (job.phase === 'spit') {                                          // junta la seda y la tira
        m.path = []; look(); job.act = 'spit'; job.label = `Le tira seda a ${nameOf(w, job.foe)}`; if (tick === job.next) { shoot(grid, p, { x: q.x, y: q.y }, e, tick); count(grid, 'aracneSeda'); }
        if (tick < job.next + 8) return 'RUNNING'; job.phase = 'go'; job.act = null; job.busy = false; M.spitAt = tick + 90; return 'RUNNING';
      }
      if (job.phase === 'wrap') {                                          // lo da vuelta con las patas mientras lo envuelve
        if (!S || d > 2.6) { job.phase = 'go'; job.act = null; job.busy = false; return 'RUNNING'; }
        m.path = []; look(); job.act = 'wrap'; job.label = `Envuelve en seda a ${nameOf(w, job.foe)}`; S.wrap = Math.min(1, S.wrap + 1 / 34); if (tick % 8 === 0) burst(q.x, q.y, 'dust', rng);
        if (S.wrap < 1) return 'RUNNING';
        S.str = 260; (grid.wrapped ??= []).push(job.foe); count(grid, w.has(job.foe, 'Person') ? 'aracneEnvuelveGente' : 'aracneEnvuelve'); job.act = null; job.busy = false; if (w.get(e, 'Needs').hunger < 0.5) M.feedAt = tick; return 'DONE';
      }
      if (job.phase === 'lunge') {                                         // ya se tiró
        job.act = 'lunge'; const v = Math.min(0.17, d - REACH[0]); if (v > 0 && tick <= job.next && dx > REACH[0] + 0.3) { const X = p.x + (q.x - p.x) * v / d, Y = p.y + (q.y - p.y) * v / d; if (grid.passable(Math.floor(X), Math.floor(Y), false)) { p.x = X; p.y = Y; } }
        if (tick < job.next) return 'RUNNING'; if (tick === job.next) {
          job.hitAt = tick; look(); if ((dx > REACH[1] + 0.35 || dy > TALL + 0.35) && !(job.stuck > 24 && d < 2.8)) { job.miss = (job.miss ?? 0) + 1; }
          else {
            job.hits++; count(grid, 'aracneMuerde'); burst(q.x, q.y, 'dust', rng); const max = maxOf(w, job.foe), dead = hurt(ctx, e, job.foe, big ? 46 + max * 0.035 : Math.min(38, 12 + max * 0.12), 0.35); if (dead) return 'DONE';
            const c = w.get(job.foe, 'Critter'); if (!big && !S) stick(w, grid, c ?? job.foe, null, e, tick, 80); else if (S) S.str = Math.max(S.str, 80);   // el veneno lo afloja, y ya tiene un hilo encima
          }
        }
        if (tick < job.next + 10) return 'RUNNING'; job.act = null; job.busy = false; job.phase = 'go'; job.at = tick + (big ? 10 : 3);
        if (!big && silk(w, job.foe) && !w.has(job.foe, 'Critter') && w.get(job.foe, 'Health').hp < maxOf(w, job.foe) * 0.72) { job.phase = 'wrap'; job.busy = true; } return 'RUNNING';
      }
      job.act = null; job.near = d < 3.4; job.label = back && hitter === job.foe ? `Se defiende de ${nameOf(w, job.foe)}` : job.felt ? '¡Tembló un hilo! Corre a ver quién cayó' : `Ataca a ${nameOf(w, job.foe)}`;
      if (job.t > (back ? 520 : job.felt ? 700 : 240) || (job.stuck ?? 0) > 90 && !job.hits || (job.miss ?? 0) > 4) { (M.skip ??= {})[job.foe] = tick + 600; return 'DONE'; }
      const tight = job.stuck > 24 && d < 2.5; if (dx <= REACH[1] && dy <= TALL || tight) {
        m.path = []; m.run = false; look(); if (dx < REACH[0]) { const X = p.x - p.face * 0.07; if (grid.passable(Math.floor(X), Math.floor(p.y), false)) p.x = X; }
        if (tick < (job.at ?? 0)) return 'RUNNING'; job.phase = 'lunge'; job.busy = true; job.next = tick + 8; return 'RUNNING';
      }
      if (d < 3 && !(S?.wrap >= 1)) {                                        // ya está al lado: se le acomoda de frente, a su misma altura
        m.path = []; job.way = 0; const s = p.x > q.x ? 1 : -1, u = q.x + s * 1.3 * size(w, e, tick) - p.x, v = q.y - p.y, l = Math.hypot(u, v) || 1, k = Math.min(0.09, l), free = (a, b) => grid.passable(Math.floor(a), Math.floor(b), false);
        const X = p.x + u / l * k, Y = p.y + v / l * k; look(); if (free(X, Y)) { p.x = X; p.y = Y; } else if (free(p.x, Y)) p.y = Y; else if (free(X, p.y)) p.x = X; job.stuck = (job.stuck ?? 0) + 1; return 'RUNNING';
      }
      if (d > 3.2) job.stuck = 0;
      if (!S && !big && d > 2.4 && d < FAR && tick >= (M.spitAt ?? 0)) { job.phase = 'spit'; job.busy = true; job.next = tick + 7; return 'RUNNING'; }
      if (tick >= (job.way ?? 0) || !m.path.length) { job.way = tick + 14; const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: job.felt ? 5000 : 1600 })) { (M.skip ??= {})[job.foe] = tick + 400; return 'FAIL'; } }
      m.run = true; return 'RUNNING';
    },
    end(ctx, e, job) { const { w, tick } = ctx, M = memo(w, e); w.get(e, 'Mover').run = false; M.foe = null; M.turn = true; M.nextAt = tick + (enraged(M, tick) ? 4 : inLair(w, e, M, 6) ? 40 : 260); if (M.skip) for (const k in M.skip) if (M.skip[k] < tick) delete M.skip[k]; },
  },
  // Se aleja del que no puede: de los enormes, cuando ya la lastimaron.
  AracneBack: {
    label: 'Se aleja: con ese no puede',
    start(ctx, e, job) {
      const { w, grid } = ctx, M = memo(w, e), p = at(w, e), q = M.off && at(w, M.off[0]); job.ok = false; if (!q) return; const a = Math.atan2(p.y - q.y, p.x - q.x);
      for (const [r, da] of [[12, 0], [12, 0.6], [12, -0.6], [8, 1.1], [8, -1.1], [6, 0]]) { const x = Math.floor(p.x + Math.cos(a + da) * r), y = Math.floor(p.y + Math.sin(a + da) * r); if (grid.inside(x, y) && grid.passable(x, y, false) && goTo(ctx, e, x, y, { maxNodes: 2500 })) { job.ok = true; break; } }
    },
    step(ctx, e, job) { if (!job.ok) return 'FAIL'; ctx.w.get(e, 'Mover').run = true; return walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; const M = memo(ctx.w, e); if (!job.ok) M.off = null; },
  },
  // Come lo que tiene guardado.
  AracneFeed: {
    label: 'Va a comer lo que tiene guardado',
    start(ctx, e, job) { const { w } = ctx, o = larder(ctx, e); job.t = 0; job.body = o; job.ok = false; if (o == null) return; const [x, y] = tileOf(at(w, o)); job.ok = dist(at(w, e), at(w, o)) < 1.6 || goTo(ctx, e, x, y, { adjacent: true, maxNodes: 6000 }); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'), p = at(w, e), q = job.ok && at(w, job.body); if (!q || ++job.t > 1500) return 'FAIL'; const d = dist(p, q), C = w.get(job.body, 'Carcass');
      if (d > 2 && !job.on) return walking(ctx, e) ? 'RUNNING' : 'FAIL';
      if (!C && !silk(w, job.body)) return 'FAIL'; w.get(e, 'Mover').path = []; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1;
      { const X = q.x - p.face * 1.15, u = X - p.x, v = q.y - 0.05 - p.y, l = Math.hypot(u, v); if (l > 0.12) { const k = Math.min(1, 0.05 / l); if (grid.passable(Math.floor(p.x + u * k), Math.floor(p.y + v * k), false)) { p.x += u * k; p.y += v * k; } } }   // se le acomoda encima
      job.on = true; job.eat = (job.eat ?? 0) + 1; job.act = 'feed'; job.label = 'Le mete el jugo que deshace la carne, y se la toma';
      if (!C) { if (job.eat === 30) { const H = w.get(job.body, 'Health'); H.hp = 0; H.cause = 'aracne'; } return job.eat < 60 ? 'RUNNING' : 'FAIL'; }
      if (!C.crit) C.silk = 1; C.full ??= C.meat; if (job.eat % 14 === 0) { const c = Math.min(C.meat, 4); C.meat -= c; n.hunger = Math.min(1, n.hunger + c / 70); n.thirst = Math.min(1, (n.thirst ?? 1) + c / 60); if (job.eat % 42 === 0) burst(q.x, q.y, 'dust', rng); }
      if (C.meat <= 0.5) { count(grid, 'aracneCome'); return 'DONE'; } return n.hunger < 0.99 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { memo(ctx.w, e).feedAt = ctx.tick + (job.on ? 30 : 400); },
  },
  // Teje: va de amarra en amarra y después en espiral, de afuera para el centro.
  AracneWeave: {
    label: 'Va a tejer una tela',
    start(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), L = snaresOf(grid, e), old = L.find(q => q.built < 1) ?? L.find(q => q.tear > 0.55); job.t = 0; job.ok = false; if (!M.lair) return;
      if (old) { job.web = old.id; job.x = old.x; job.y = old.y; } else { const [X, Y] = M.lair, go = z => { if (!z) return false; [job.x, job.y] = z; const d = dist(at(w, e), job); return d < 2 || goTo(ctx, e, Math.floor(z[0]), Math.floor(z[1]), { maxNodes: 6000 }) && w.get(e, 'Mover').path.length < d * 2 + 6; };   // ni la que queda del otro lado de una barranca
        for (const [R, size] of [[L.length ? 11 : 5, RADIUS], [10, RADIUS], [16, RADIUS], [6, SMALL], [14, SMALL], [14, SMALL]]) if (go(snareSpot(grid, X, Y, R, rng, size))) { job.r = size; job.ok = true; return; }   // entre muchos árboles, una más chica
        if (!L.length && (M.noWeb = (M.noWeb ?? 0) + 1) > 2) { M.noWeb = 0; M.lair = null; } return; }
      job.ok = goTo(ctx, e, Math.floor(job.x), Math.floor(job.y), { maxNodes: 6000 }) || dist(at(w, e), job) < 2;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'), p = at(w, e); if (!job.ok) return 'FAIL'; if (++job.t > 1600) return 'FAIL';
      if (!job.on) { if (dist(p, job) > 1.2) return walking(ctx, e) ? 'RUNNING' : 'FAIL'; job.on = true; }
      let q = (grid.snares ?? []).find(o => o.id === job.web && !o.gone); if (!q) { if (job.web != null) return 'FAIL'; q = newSnare(grid, job.x, job.y, e, tick, 0, job.r); job.web = q.id; }
      if (q.tear > 0.55 || job.old) { job.old = true; job.act = 'feed'; job.label = 'Se come la tela gastada: la seda vieja sirve para hacer la nueva'; q.built = Math.max(0, q.built - 1 / 60); if (q.built > 0) return 'RUNNING'; q.tear = 0; job.old = false; n.hunger = Math.min(1, n.hunger + 0.01); }
      w.get(e, 'Mover').path = []; q.built = Math.min(1, q.built + 1 / WEAVE); job.act = 'spin'; job.label = q.built < 0.35 ? 'Tiende los hilos de una tela, de árbol en árbol' : 'Teje la espiral pegajosa';
      const u = q.built, a = u < 0.35 ? Math.floor(u / 0.04) * 2.4 : u * 32, r = u < 0.35 ? q.r * 0.75 * Math.abs(Math.sin(u / 0.04 * Math.PI)) : q.r * (0.85 - 0.75 * (u - 0.35) / 0.65), X = q.x + Math.cos(a) * r, Y = q.y + Math.sin(a) * r * 0.8, dx = X - p.x, dy = Y - p.y, d = Math.hypot(dx, dy), v = Math.min(d, 0.05);
      if (d > 0.02 && grid.passable(Math.floor(p.x + dx / d * v), Math.floor(p.y + dy / d * v), false)) { p.x += dx / d * v; p.y += dy / d * v; if (Math.abs(dx) > 0.25) p.face = dx > 0 ? 1 : -1; }
      if (tick % 10 === 0) n.energy = Math.max(0, n.energy - 0.0006); if (q.built < 1) return 'RUNNING'; q.tear = 0; q.at = tick; count(grid, 'aracneTela'); return 'DONE';
    },
    end(ctx, e, job) { memo(ctx.w, e).weaveAt = ctx.tick + (!job.ok ? 500 : job.t > 1500 ? 300 : 60); },
  },
  // Quieta en el medio de una de sus telas, con las patas en los hilos.
  AracneWait: {
    label: 'Espera en su tela',
    start(ctx, e, job) {
      const { w, grid } = ctx, p = at(w, e), M = memo(w, e), L = snaresOf(grid, e).filter(q => q.built >= 1), c = M.lair ?? [p.x, p.y]; job.t = 0; L.sort((a, b) => Math.hypot(a.x - c[0], a.y - c[1]) - Math.hypot(b.x - c[0], b.y - c[1]));
      const q = L[0]; job.to = q ? [q.x, q.y] : null; if (q && dist(p, q) > 0.6) goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { maxNodes: 5000 }); else w.get(e, 'Mover').path = [];
    },
    step(ctx, e, job) {
      const { w, clock } = ctx, n = w.get(e, 'Needs'); if (walking(ctx, e)) { job.label = 'Vuelve al centro de su tela'; return ++job.t < 900 ? 'RUNNING' : 'DONE'; }
      w.get(e, 'Brain').resting = true; n.energy = Math.min(1, n.energy + 0.0005); job.label = !job.to ? 'Espera agachada en su lugar' : clock.isNight ? 'Espera en su tela, con las patas en los hilos: siente todo lo que se mueve' : 'Quieta en su tela, con una pata en cada hilo'; return ++job.t < 420 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; },
  },
  // Se para en las patas de atrás y muestra los colmillos.
  AracneThreat: {
    label: 'Levanta las patas y muestra los colmillos',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; ctx.w.get(e, 'Mover').path = []; job.act = 'threat'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e); job.t++;
      if (job.t === 8) { job.label = job.first ? 'Se prueba las patas nuevas y muestra los colmillos' : 'Levanta las patas: nadie entra en su lugar'; floatText(p.x, p.y - 2.2, '¡KRRRSSSSS!', '#f0d8a0'); scare(w, grid, e, tick, 17, 'aracne'); count(grid, 'aracneAmenaza'); }
      return job.t < 60 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roar = false; },
  },
};

// Cada tick (main.js). Devuelve { back: [[número de antes, la araña]] } o null.
export function aracneSystem(w, grid, tick, rng) {
  let out = null; const L = spiders(w);
  for (const e of L) {
    afloat(w, grid, e, tick); const b = w.get(e, 'Brain'), M = memoOf(b), H = w.get(e, 'Health');
    if (b.morph) { const r = morphTick(w, e, tick, rng); if (r?.grown) { M.roar = 'first'; goWild(M, tick); } if (r?.crit) { letAllGo(w, grid, e); (grid.bugs ??= []).push(r.crit); adopt(w, r.crit, grid.bugs, tick); (out ??= { back: [] }).back.push([e, r.crit]); continue; } M.hp = H.hp; continue; }
    if (M.hp != null && H.hp < M.hp - 0.5) { const f = foeHitting(w, e, tick) ?? b.ire?.foe, who = typeof f === 'number' && w.has(f, 'Person') ? f : null; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.04 + (M.hp - H.hp) / H.max * 3); const v = who != null ? w.get(who, 'Home')?.village : null; if (v != null) M.town = v; }
    M.hp = H.hp; if (M.rage) M.rage = Math.max(0, M.rage - 1 / (0.8 * TPD));
    stirBeast(w, grid, e, M, tick, !nightAt(tick)); trample(w, grid, e, tick, rng); const j = b.job?.type; if (tick % 20 === e % 20 && j === 'AracneWait' && guardLair(w, grid, e, M, tick) && rng() < 0.3) { M.roar = true; b.nextThink = tick; }
    if (tick % 15 === e % 15 && (j === 'AracneWait' || j === 'AracneWeave' || j === 'AracneFeed') && ringing({ w, grid, tick }, e, M) != null) b.nextThink = tick;   // tembló un hilo
  }
  if (tick % 50 === 0 && grid.wrapped?.length) for (const o of w.query('Brain')) { const S = w.get(o, 'Brain').silk; if (S?.by != null && !(w.has(S.by, 'Health') && !w.has(S.by, 'Carcass'))) letAllGo(w, grid, S.by); }   // se murió: la seda se afloja
  snareSystem(w, grid, tick, rng); return out;
}

export function aracneThought(w, e) {
  if (!isAracne(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job?.type;
  if (b.morph) return b.morph.dir > 0 ? 'La tela se rompe. Peso. ¡Peso mucho!' : 'Las patas se me acortan. Otra vez cabe todo en una hoja...';
  if (j === 'AracneHunt') return { wrap: 'Vuelta y vuelta. Quietito.', spit: 'Un hilo te alcanza antes que yo.', lunge: 'Un pinchazo, nada más.' }[b.job.phase] ?? (b.job.felt ? 'Algo tironea allá. Es grande.' : 'No corras: te cansás para nada.');
  if (j === 'AracneBack') return 'Ese no entra en ninguna tela. Me voy.'; if (j === 'AracneFeed') return 'Primero se ablanda. Después se toma.'; if (j === 'AracneWeave') return b.job.old ? 'La seda vieja no se tira: se come.' : 'Un hilo acá, otro en aquel árbol.';
  if (j === 'AracneWait') return 'Ocho patas, ocho hilos. Que alguien pise.'; if (j === 'AracneThreat') return '¡Un paso más y te envuelvo!'; if (j === 'MutantSeek') return 'Si no vienen a la tela, voy yo.'; if (j === 'Rampage') return 'Qué nidos raros hacen. Se rompen fácil.';
  return 'Antes comía moscas.';
}
export function aracneText(w, e, grid) {
  if (!isAracne(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), n = grid ? snaresOf(grid, e).filter(q => q.built >= 1).length : 0;
  return `Era una araña de jardín: ${b.morph ? 'está cambiando por el Mutágeno.' : `el Mutágeno le cambió el cuerpo y la cabeza. Teje entre los árboles y siente al que queda pegado.${n ? ` Tiene ${n} ${n === 1 ? 'tela' : 'telas'}.` : ''}`}${kidText(b)}${(M.rage ?? 0) > 0.34 ? ' Está enfurecida.' : ''}`;
}
