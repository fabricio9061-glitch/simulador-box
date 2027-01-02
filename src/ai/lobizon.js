// El Lobizón: el lobo que mutó (world/mutagen.js). Al mutar cambia también por dentro (ai/mutant-mind.js, la mente que comparten los mutantes de tierra). Lo propio de él sale de los
// lobos de verdad (Wikipedia, «Hunting behavior of gray wolves»; Harrington y Mech 1979, sobre los aullidos y el territorio):
// · Vive al revés que los otros mutantes: de día duerme en lo más cerrado del bosque, y de noche sale. Al oscurecer aúlla, y lo oye toda la isla: es su manera de decir «esto es mío».
// · Caza solo. Sigue el rastro con la nariz desde lejos, se acerca agachado y recién al final se larga a correr, en cuatro patas. Le salta encima y lo voltea.
// · Al que se le planta y es más grande no le pelea a muerte: lo lastima, se aparta, lo deja desangrarse y vuelve cuando está flojo.
// · Marca su territorio: clava las garras en los troncos y orina al pie. El que pasa por ahí sabe de quién es.
import { kinds } from '../core/kinds.js';
import { dozes } from './sleep.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=950';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { morphTick } from '../world/mutagen.js?v=950';
import { hooks } from '../world/mad.js';
import { die } from '../world/critter-mind.js';
import { SPECIES } from '../data/species.js';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { scare } from './coloso.js?v=950';
import { foeHitting } from './struck.js?v=950';
import { mutantScores, trample, guardLair, goWild, stirBeast, nightAt, enraged, quarry, bigC, inLair } from './mutant-mind.js?v=950';
import { afloat, inWater } from './mutant-swim.js?v=950';
import { tileOf } from './senses.js';
import { aName } from './mind.js';

export const isLobizon = (w, e) => w.get(e, 'Species')?.id === 'lobizon';
const REACH = [0.35, 1.5], TALL = 0.95, HEAR = 30, FAR = 9, LEAP = [2, 4.4], HOWL = 72;   // a qué distancia de costado pega; a cuánto se lo oye aullar; desde dónde se acerca agachado; desde dónde salta; cuánto dura el aullido
const at = (w, e) => w.get(e, 'Position') ?? w.get(e, 'Critter'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), memo = (w, e) => memoOf(w.get(e, 'Brain'));
const wolves = w => kinds(w, 'lobizon', k => k === 'lobizon', 'Brain', 'Health').filter(e => !w.has(e, 'Carcass'));
const keyOf = x => (x == null || typeof x === 'number' ? x : x.e), kindOf = (w, x) => w.get(x, 'Species')?.id ?? w.get(x, 'Critter')?.k;
const nameOf = (w, o) => (w.has(o, 'Person') ? 'una persona' : aName(kindOf(w, o)));
const lifeOf = (w, o) => w.get(o, 'Health') ?? w.get(o, 'Critter')?._H ?? { hp: 1, max: 1 };
const huge = (w, o) => !!SPECIES[kindOf(w, o)]?.mutant || lifeOf(w, o).max > 420;
function fair(w, e, o) {
  if (o == null || o === e) return false; const c = w.get(o, 'Critter'); if (c) return bigC(c);
  const b = w.get(o, 'Brain'); return !!b && w.has(o, 'Health') && w.get(o, 'Health').hp > 0 && !w.has(o, 'Carcass') && !(b.silk?.wrap >= 1) && !b.inside && !b.inDen && !b.burrow && !b.inBoat && b.canoe == null && !w.get(o, 'Mover')?.aloft && !w.get(o, 'Mover')?.swim;
}

// ---- lo que decide ----
export function lobizonScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, day = !clock.isNight, only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  const wild = enraged(M, tick), by = foeHitting(w, e, tick); if (job === 'LoboHunt' && b.job.busy) return only('LoboHunt', 46);
  if (!inWater(w, grid, e)) {
    const H = w.get(e, 'Health'); if (by != null && H.hp < H.max * 0.5 && huge(w, keyOf(by)) && !(M.skip?.[keyOf(by)] > tick)) { const f = keyOf(by); (M.skip ??= {})[f] = tick + 420; M.foe = null; M.off = [f, tick + 170]; count(grid, 'lobizonAparta'); }   // con uno enorme y ya lastimado: se aparta y lo deja aflojarse
    if (M.off && tick < M.off[1] && at(w, M.off[0])) return only('LoboBack', 45);
    if (by != null && !(M.skip?.[keyOf(by)] > tick) && fair(w, e, keyOf(by))) { M.foe = keyOf(by); M.roar = false; b.asleep = b.resting = false; return only('LoboHunt', 44); }
  }
  if (M.roar) return only('LoboHowl', 40);
  const meal = M.body != null && !inWater(w, grid, e) && (!wild || n.hunger < 0.5) ? w.get(M.body, 'Carcass') : null;   // lo que mató: primero come
  if (meal && meal.meat > 0.5 && at(w, M.body) && dist(at(w, M.body), at(w, e)) < 14 && n.hunger < (job === 'LoboFeed' ? 0.97 : 0.85)) return only('LoboFeed', 12); M.body = null;
  // Para él la noche es el día: la mente de los mutantes se la lee dada vuelta.
  const C = Object.create(ctx, { clock: { value: Object.create(clock, { isNight: { value: day } }) } }), away = !M.lair || !inLair(w, e, M, 4);
  mutantScores(C, e, o);
  if (o.Savage && by == null && M.foe != null && huge(w, M.foe) && lifeOf(w, M.foe).hp > lifeOf(w, M.foe).max * 0.6 && !(M.lair && at(w, M.foe) && Math.hypot(at(w, M.foe).x - M.lair[0], at(w, M.foe).y - M.lair[1]) < 7)) { (M.skip ??= {})[M.foe] = tick + 400; o.Savage = 0; M.foe = null; }   // a uno enorme y sano no lo busca
  if (o.Savage) { o.LoboHunt = o.Savage; o.Savage = 0; } if (job === 'LoboHunt') o.LoboHunt = 9.5;
  if (day && away && !wild && by == null && job !== 'LoboHunt' && n.hunger > 0.3) o.LoboHunt = 0;   // de día no se entretiene: se va a dormir
  o.MutantRest = 0; if (o.LoboHunt || o.Rampage > 1 || o.MutantSwim > 1 || wild) return;
  if (day) {
    if (b.asleep) return;
    if (away && n.sleep < 0.3) { o.Sleep = 3; return; }                    // no llegó: se echa donde está
    if (away) { if (n.hunger > 0.15 && (n.thirst ?? 1) > 0.15 && tick >= (M.lairAt ?? 0)) o.MutantGo = 3; return; }
    if (n.hunger > 0.15 && (n.thirst ?? 1) > 0.15) o.Sleep = Math.max(o.Sleep ?? 0, dozes(b, n) ? 3 : 0); if (!(o.Sleep > 1)) o.MutantRest = 1; return;
  }
  if (n.sleep > 0.12) { o.Sleep = 0; b.asleep = false; }
  if (n.hunger < 0.6 && !(o.Scavenge > 0.5 || job === 'Scavenge') && tick >= (M.prowlAt ?? 0)) { const q = quarry(ctx, e, { ...M, wild: tick + 1 }); if (q != null && !(huge(w, q) && lifeOf(w, q).hp > lifeOf(w, q).max * 0.6)) { M.foe = q; o.LoboHunt = 5; return; } M.prowlAt = tick + 60; }
  if (job === 'LoboHowl' || tick >= (M.howlAt ?? 0)) { o.LoboHowl = 2.6; return; }
  if (M.lair) { o.MutantGo = 0; if ((n.thirst ?? 1) > 0.3) o.LoboMark = job === 'LoboMark' ? 1.1 : 0.9; }
}

// ---- los golpes ----
function hurt(ctx, e, o, v, frac) {
  const { w, tick } = ctx, c = w.get(o, 'Critter'); v *= vigor(w.get(e, 'Brain'), tick);
  if (c) { if (!c._H) return false; c._H.hp -= v; if (c._H.hp <= 0) { die(c, 'lobizon'); const n = w.get(e, 'Needs'); n.hunger = Math.min(1, n.hunger + 0.07); return true; } hooks.struck?.(w, tick, c, e, frac); return false; }
  const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= v; H.cause = 'lobizon'; b.asleep = false; b.nextThink = tick; b.reel = tick; if (H.hp > 0) hooks.struck?.(w, tick, o, e, frac); else { const M = memo(w, e); if (w.get(e, 'Needs').hunger < 0.85) M.body = o; } return H.hp <= 0;
}

export const LOBIZON_JOBS = {
  // Sigue al otro, se le acerca agachado, corre en cuatro patas, le salta y lo destroza a zarpazos y mordiscos.
  LoboHunt: {
    label: '¡Ataca!',
    start(ctx, e, job) { const { w } = ctx, M = memo(w, e); job.foe = fair(w, e, M.foe) ? M.foe : quarry(ctx, e, M); job.ok = job.foe != null; job.t = job.hits = job.crept = job.tight = 0; job.phase = 'go'; w.get(e, 'Mover').path = []; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), m = w.get(e, 'Mover'), p = at(w, e); if (!job.ok) return 'FAIL'; job.t++;
      const hitter = keyOf(foeHitting(w, e, tick)), back = hitter != null && !(M.skip?.[hitter] > tick) && fair(w, e, hitter); if (back && hitter !== job.foe && job.phase === 'go') { job.foe = M.foe = hitter; job.t = job.hits = job.tight = 0; m.path = []; }
      const q = at(w, job.foe); if (!q || !fair(w, e, job.foe)) { if (job.phase !== 'go' && tick < (job.next ?? 0) + 8) return 'RUNNING'; if (job.hits && rng() < 0.4) M.howlAt = 0; return 'DONE'; }
      const dx = Math.abs(q.x - p.x), dy = Math.abs(q.y - p.y), d = Math.hypot(dx, dy), max = lifeOf(w, job.foe).max, name = nameOf(w, job.foe), look = () => { if (dx > 0.08) p.face = q.x > p.x ? 1 : -1; }, free = (x, y) => grid.passable(Math.floor(x), Math.floor(y), false);
      if (job.phase === 'leap') {                                          // en el aire
        const l = job.leap, k = Math.min(1, ++l.k / l.n); job.act = 'leap'; job.label = `Le salta encima a ${name}`; const X = l.x + (l.tx - l.x) * k, Y = l.y + (l.ty - l.y) * k; if (free(X, Y)) { p.x = X; p.y = Y; } job.pz = Math.sin(k * Math.PI) * 0.85; if (k < 1) return 'RUNNING';
        job.pz = 0; burst(p.x, p.y + 0.2, 'dust', rng); job.phase = 'go'; job.act = null; job.busy = false; job.leapAt = tick + 70; job.at = tick + 6;
        if (d < 1.9) { job.hits++; job.hitAt = tick; count(grid, 'lobizonSalta'); if (hurt(ctx, e, job.foe, 24 + max * 0.14, 0.35)) return 'DONE'; const b = w.get(job.foe, 'Brain'), f = w.get(job.foe, 'Mover'); if (b && f && max < 420) { f.path = []; b.nextThink = tick + 9; } }   // lo voltea
        return 'RUNNING';
      }
      if (job.phase === 'hit') {
        job.act = job.way2 ? 'maul' : 'claw'; if (tick < job.next) { const v = Math.min(0.08, d - REACH[0]); if (v > 0 && dx > REACH[0] + 0.2) { const X = p.x + (q.x - p.x) * v / d, Y = p.y + (q.y - p.y) * v / d; if (free(X, Y)) { p.x = X; p.y = Y; } } return 'RUNNING'; }
        if (tick === job.next) {
          look(); job.hitAt = tick; if (dx > REACH[1] + 0.35 || dy > TALL + 0.5) job.miss = (job.miss ?? 0) + 1;
          else { job.hits++; count(grid, job.way2 ? 'lobizonMuerde' : 'lobizonZarpazo'); burst(q.x, q.y, 'dust', rng); if (hurt(ctx, e, job.foe, job.way2 ? 34 + max * 0.12 : 26 + max * 0.08, 0.35)) return 'DONE'; if (!job.way2) for (const o of w.query('Position', 'Health', 'Brain', 'Species')) if (o !== job.foe && fair(w, e, o) && Math.hypot(at(w, o).x - q.x, at(w, o).y - q.y) < 0.8) hurt(ctx, e, o, 15, 0.2); }   // el zarpazo agarra también al de al lado
        }
        if (tick < job.next + 8) return 'RUNNING'; job.phase = 'go'; job.act = null; job.busy = false; job.way2 = !job.way2; job.at = tick + 4; return 'RUNNING';
      }
      job.act = null; job.near = d < 2.6; if (d > 3) job.tight = 0;
      if (job.t > (back ? 520 : job.hits ? 380 : 330) || (job.miss ?? 0) > 5 || job.tight > 90 && !job.hits) { (M.skip ??= {})[job.foe] = tick + 600; count(grid, 'lobizonDeja'); return 'DONE'; }   // no lo alcanza: lo deja ir
      if (dx <= REACH[1] && dy <= TALL) { m.path = []; m.run = false; look(); job.label = back && hitter === job.foe ? `Se defiende de ${name}` : `Destroza a ${name}`; if (tick < (job.at ?? 0)) return 'RUNNING'; job.phase = 'hit'; job.busy = true; job.next = tick + 7; return 'RUNNING'; }
      if (d > LEAP[0] && d < LEAP[1] && tick >= (job.leapAt ?? 0) && free(q.x, q.y) && free((p.x + q.x) / 2, (p.y + q.y) / 2)) {
        look(); m.path = []; m.run = false; const s = Math.max(0, d - 0.9) / d; job.phase = 'leap'; job.busy = true; job.leap = { x: p.x, y: p.y, tx: p.x + (q.x - p.x) * s, ty: p.y + (q.y - p.y) * s, k: 0, n: 8 }; burst(p.x, p.y + 0.2, 'dust', rng); if (rng() < 0.5) floatText(p.x, p.y - 2.2, '¡Grrraaau!', '#f0d8a0'); return 'RUNNING';
      }
      if (d < 2.4) {                                                        // está al lado: se le acomoda de frente, a su misma altura
        m.path = []; job.way = 0; const s = p.x > q.x ? 1 : -1, u = q.x + s * 1.1 * size(w, e, tick) - p.x, v = q.y - p.y, l = Math.hypot(u, v) || 1, k = Math.min(0.1, l), X = p.x + u / l * k, Y = p.y + v / l * k; look(); if (free(X, Y)) { p.x = X; p.y = Y; } else if (free(p.x, Y)) p.y = Y; else if (free(X, p.y)) p.x = X; job.tight++; return 'RUNNING';
      }
      const f = w.get(job.foe, 'Brain'), flees = /Flee|Retreat|Chase/.test(f?.job?.type ?? '') || w.get(job.foe, 'Mover')?.run, creep = !enraged(M, tick) && !back && !flees && !job.hits && !job.rush && d < FAR && job.crept < 130;
      if (creep) job.crept++; else if (d < FAR) job.rush = true;
      job.creep = creep; job.label = back && hitter === job.foe ? `Se defiende de ${name}` : creep ? `Se acerca agachado a ${name}` : d >= FAR && !job.rush && !enraged(M, tick) ? `Sigue con la nariz el rastro de ${name}` : `Corre en cuatro patas a ${name}`;
      if (tick >= (job.way ?? 0) || !m.path.length) { job.way = tick + 14; const [x, y] = tileOf(q); if (!goTo(ctx, e, x, y, { adjacent: true, maxNodes: 2600 })) { (M.skip ??= {})[job.foe] = tick + 400; return 'FAIL'; } }
      m.run = !creep && (job.rush || back || enraged(M, tick)); return 'RUNNING';
    },
    end(ctx, e, job) { const { w, tick } = ctx, M = memo(w, e); job.pz = 0; w.get(e, 'Mover').run = false; M.foe = null; M.turn = true; M.nextAt = tick + (enraged(M, tick) ? 4 : inLair(w, e, M, 6) ? 40 : 240); if (M.skip) for (const k in M.skip) if (M.skip[k] < tick) delete M.skip[k]; },
  },
  // Se come lo que mató, ahí mismo.
  LoboFeed: {
    label: 'Se come lo que mató',
    start(ctx, e, job) { const { w } = ctx, M = memo(w, e), q = M.body != null && w.has(M.body, 'Carcass') && at(w, M.body); job.body = M.body; job.t = 0; job.ok = !!q; if (!q) return; const p = at(w, e); job.side = p.x > q.x ? 1 : -1; if (dist(p, q) > 1.6) { const [x, y] = tileOf(q); job.ok = goTo(ctx, e, x, y, { adjacent: true, maxNodes: 2500 }); } },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), n = w.get(e, 'Needs'), car = job.ok && w.get(job.body, 'Carcass'), q = car && at(w, job.body); if (!q) return 'FAIL'; if (car.meat <= 0.5 || n.hunger >= 0.97 || ++job.t > 900) return 'DONE';
      if (walking(ctx, e)) { job.eating = false; return 'RUNNING'; } if (dist(p, q) > 2.2) return 'FAIL';
      const u = q.x + job.side * 0.95 * size(w, e, tick) - p.x, v = q.y + 0.05 - p.y, l = Math.hypot(u, v); if (l > 0.12 && (job.fit = (job.fit ?? 0) + 1) < 50) { const k = Math.min(0.08, l) / l, X = p.x + u * k, Y = p.y + v * k; if (grid.passable(Math.floor(X), Math.floor(Y), false)) { p.x = X; p.y = Y; } }
      p.face = q.x > p.x ? 1 : -1; job.eating = true; job.act = 'feed'; if (tick % 14 === 0) { const c = Math.min(car.meat, 7); car.meat -= c; n.hunger = Math.min(1, n.hunger + c / 130); if (rng() < 0.4) burst(q.x, q.y, 'blood', rng); if (n.hunger > 0.9) count(grid, 'lobizonLleno'); }
      return 'RUNNING';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); if (!job.ok || job.t > 900 || !(ctx.w.get(job.body, 'Carcass')?.meat > 0.5)) M.body = null; },
  },
  // Con uno más grande: ya lo lastimó, y ahora espera lejos a que se afloje.
  LoboBack: {
    label: 'Se aparta: que se desangre solo',
    start(ctx, e, job) {
      const { w, grid } = ctx, M = memo(w, e), p = at(w, e), q = M.off && at(w, M.off[0]); job.ok = false; if (!q) return; const a = Math.atan2(p.y - q.y, p.x - q.x);
      for (const [r, da] of [[12, 0], [12, 0.6], [12, -0.6], [8, 1.1], [8, -1.1], [6, 0]]) { const x = Math.floor(p.x + Math.cos(a + da) * r), y = Math.floor(p.y + Math.sin(a + da) * r); if (grid.inside(x, y) && grid.passable(x, y, false) && goTo(ctx, e, x, y, { maxNodes: 2500 })) { job.ok = true; break; } }
    },
    step(ctx, e, job) { if (!job.ok) return 'FAIL'; ctx.w.get(e, 'Mover').run = true; return walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; const M = memo(ctx.w, e); if (!job.ok) M.off = null; },
  },
  // Aúlla: al mutar, al oscurecer y después de matar.
  LoboHowl: {
    label: 'Levanta el hocico',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; ctx.w.get(e, 'Mover').path = []; job.act = 'howl'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e); job.t++;
      if (job.t === 10) { job.label = job.first ? 'Se para en dos patas por primera vez, y aúlla' : 'Aúlla: toda la isla sabe que este lugar es suyo'; floatText(p.x, p.y - 2.8, '¡AÚÚÚÚÚÚÚ!', '#cfe0ff'); scare(w, grid, e, tick, HEAR, 'lobizon'); count(grid, 'lobizonAulla'); }
      return job.t < HOWL ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); M.roar = false; if (job.t >= HOWL - 2) M.howlAt = ctx.tick + Math.round((0.45 + ctx.rng() * 0.4) * TPD); },
  },
  // Recorre lo suyo de noche y marca los troncos.
  LoboMark: {
    label: 'Recorre su territorio',
    start(ctx, e, job) {
      const { w, grid, rng, tick } = ctx, M = memo(w, e), L = M.lair ?? [at(w, e).x, at(w, e).y], old = (grid.claws ?? []).filter(m => m.uid === `lobizon${e}`); job.t = 0; job.ok = false; job.tree = -1; let best = null, bv = -1e9;
      for (let k = 0; k < 50; k++) { const a = rng() * 6.283, r = 5 + rng() * 11, x = Math.floor(L[0] + Math.cos(a) * r), y = Math.floor(L[1] + Math.sin(a) * r); if (!grid.inside(x, y) || !grid.tree[y * grid.w + x]) continue; const v = r * 0.3 + rng() * 3 - (old.some(m => tick - m.at < TPD && Math.hypot(m.x - x, m.y - y) < 4) ? 6 : 0); if (v > bv) { bv = v; best = [x, y]; } }
      if (best) for (const s of [-1, 1]) { const x = best[0] + s, y = best[1]; if (grid.passable(x, y, false) && goTo(ctx, e, x, y, { maxNodes: 2500 })) { job.tree = best[1] * grid.w + best[0]; job.x = best[0] + 0.5; job.ok = true; return; } }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); if (!job.ok || !grid.tree[job.tree]) return 'FAIL'; if (walking(ctx, e)) { job.label = 'Recorre su territorio, olfateando'; return 'RUNNING'; }
      p.face = job.x > p.x ? 1 : -1; job.act = 'mark'; job.label = 'Clava las garras en un tronco: marca su territorio'; if (++job.t % 14 === 7) burst(job.x, p.y - 1, 'wood', rng);
      if (job.t < 56) return 'RUNNING'; const uid = `lobizon${e}`, W = grid.w; grid.claws = [...(grid.claws ?? []).filter(m => m.i !== job.tree), { i: job.tree, x: job.tree % W + 0.5, y: Math.floor(job.tree / W) + 0.5, uid, at: tick }]; count(grid, 'lobizonMarca'); return 'DONE';
    },
    end() {},
  },
};

// Cada tick (main.js).
export function lobizonSystem(w, grid, tick, rng) {
  for (const e of wolves(w)) {
    afloat(w, grid, e, tick); const b = w.get(e, 'Brain'), M = memoOf(b), H = w.get(e, 'Health');
    if (b.morph) { const r = morphTick(w, e, tick, rng); if (r?.grown) { M.roar = 'first'; goWild(M, tick); } M.hp = H.hp; continue; }
    if (M.hp != null && H.hp < M.hp - 0.5) { const f = foeHitting(w, e, tick) ?? b.ire?.foe, who = typeof f === 'number' && w.has(f, 'Person') ? f : null; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.04 + (M.hp - H.hp) / H.max * 3); const v = who != null ? w.get(who, 'Home')?.village : null; if (v != null) M.town = v; }
    M.hp = H.hp; if (M.rage) M.rage = Math.max(0, M.rage - 1 / (0.8 * TPD));
    stirBeast(w, grid, e, M, tick, nightAt(tick)); trample(w, grid, e, tick, rng); if (tick % 20 === e % 20 && (b.asleep || b.job?.type === 'MutantRest') && guardLair(w, grid, e, M, tick)) { b.asleep = false; b.nextThink = tick; }   // duerme con una oreja parada
  }
  return null;
}

export function lobizonThought(w, e) {
  if (!isLobizon(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job?.type;
  if (b.morph) return b.morph.dir > 0 ? 'Me crujen los huesos. ¡Las manos! ¿Qué son estas manos?' : 'Vuelvo a las cuatro patas. ¿Dónde está mi manada?';
  if (j === 'LoboHunt') return b.job.phase === 'leap' ? '¡Al cuello!' : b.job.phase === 'hit' ? 'Que no se levante.' : b.job.creep ? 'Despacio. Todavía no me olió.' : 'El miedo tiene olor. Lo sigo.';
  if (j === 'LoboFeed') return 'Mío. Todo mío. El que se acerque es el postre.';
  if (j === 'LoboBack') return 'No hay apuro. La sangre trabaja por mí.'; if (j === 'LoboHowl') return 'Que me oigan. Que nadie duerma.'; if (j === 'LoboMark') return 'Hasta acá es mío. Que lo huelan.';
  if (j === 'Rampage') return 'Adentro huele a gente. La madera no me para.'; if (j === 'MutantSeek') return 'El viento trae humo. Donde hay humo hay gente.'; if (j === 'MutantGo') return 'Sale el sol. Necesito sombra y nadie cerca.'; if (b.asleep) return null;
  return 'Antes éramos muchos. Ahora alcanza conmigo.';
}
export function lobizonText(w, e) {
  if (!isLobizon(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b);
  return `Era ${w.get(e, 'Sex')?.sex === 'F' ? 'una loba' : 'un lobo'}: ${b.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno le cambió el cuerpo y la cabeza. Anda en dos patas y corre en cuatro. De día se esconde, y de noche sale a cazar: ni a su manada reconoce.'}${kidText(b)}${(M.rage ?? 0) > 0.34 ? ' Está enfurecido.' : ''}`;
}
