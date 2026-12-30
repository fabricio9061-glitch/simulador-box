// El Engendro: la persona que mutó (world/mutagen.js y world/person-mutant.js). La mente que comparten los mutantes de tierra está en ai/mutant-mind.js; lo propio de él sale de lo que
// le pasa de verdad a un cuerpo y a una cabeza así (gigantismo y acromegalia, manual MSD; agnosia visual y síndrome de Klüver-Bucy, Wikipedia):
// · No reconoce las caras: ni la de los suyos. Le queda algún pedazo de memoria: al caer el sol vuelve a la casa donde vivía, se queda mirando la puerta, y termina rompiéndola.
// · El hueso que no para de crecer le aprieta la cabeza: cada tanto le viene un dolor que lo dobla, y del dolor sale enfurecido.
// · Los costados casi no los ve: al que tiene atrás no lo nota hasta que le pega (front, en mutant-kinds.js).
// · Le duelen las piernas y renguea: al que corre no lo alcanza. Por eso hace lo que solo hace la gente: usa herramientas. Le tira piedras, y arranca un árbol para pegar con él.
// · Come sin parar, lo que haya: lo que mató, lo que encuentra muerto y los cultivos.
import { kidText, size, vigor } from '../world/mutant-kid.js?v=702';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { morphTick } from '../world/mutagen.js?v=702';
import { hooks } from '../world/mad.js';
import { die } from '../world/critter-mind.js';
import { cutTree } from '../world/trees.js';
import { FARM } from '../world/farm.js';
import { SPECIES } from '../data/species.js';
import { canPush } from './elephants.js';
import { memoOf, count, treeBy } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { scare, thud } from './coloso.js?v=702';
import { foeHitting } from './struck.js?v=702';
import { mutantScores, trample, guardLair, goWild, enraged, inLair } from './mutant-mind.js?v=702';
import { afloat, inWater } from './mutant-swim.js?v=702';
import { comeBack, townSees } from '../world/person-mutant.js?v=702';
import { tileOf } from './senses.js';
import { aName } from './mind.js';

export const isEngendro = (w, e) => w.get(e, 'Species')?.id === 'engendro';
const LOB = [3.4, 10], HEAR = 22, CLUB = 9, GAZE = 90, ACHE = 70;          // de cuánto a cuánto tira piedras; a cuánto se lo oye; cuántos golpes aguanta el árbol; cuánto mira la casa; cuánto le dura el dolor
const at = (w, e) => w.get(e, 'Position') ?? w.get(e, 'Critter'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), memo = (w, e) => memoOf(w.get(e, 'Brain'));
const all = w => [...w.query('Species', 'Brain', 'Health')].filter(e => isEngendro(w, e) && !w.has(e, 'Carcass'));
const keyOf = x => (x == null || typeof x === 'number' ? x : x.e), kindOf = (w, x) => w.get(x, 'Species')?.id ?? w.get(x, 'Critter')?.k;
const nameOf = (w, o) => (w.has(o, 'Person') ? 'una persona' : aName(kindOf(w, o)));
const face = (w, e, x) => { const p = at(w, e); if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1; };
const near = (w, o) => { const b = w.get(o, 'Brain'), m = w.get(o, 'Mover'); return !!at(w, o) && !w.has(o, 'Carcass') && !w.get(o, 'Critter')?.gone && !b?.inside && !b?.inDen && !b?.burrow && !m?.aloft; };

// ---- lo que decide ----
export function engendroScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, p = at(w, e), only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  if (job === 'EngThrow' && b.job.busy) return only('EngThrow', 46);
  const wet = inWater(w, grid, e), wild = enraged(M, tick), by = foeHitting(w, e, tick);
  if (M.roar && !wet) return only('EngRoar', 40);
  if (!wet && by == null && (job === 'EngAche' || tick >= (M.acheAt ??= tick + Math.round((0.45 + ctx.rng() * 0.4) * TPD)) && !b.asleep && job !== 'Savage')) return only('EngAche', 30);
  // Se le pasó la furia: antes que nada se va lejos de la gente. Si no, en un pueblo siempre hay alguien a mano y no se iba nunca.
  const away = !wild && !wet && by == null && (M.rage ?? 0) < 0.34 && !(tick < (M.lairAt ?? 0)) && (!M.lair || !inLair(w, e, M, 4)) && !(M.raidAt <= tick && !clock.isNight) && n.hunger > 0.3 && (n.thirst ?? 1) > 0.2;
  if (away && job !== 'Savage' && job !== 'Rampage') { M.nextAt = Math.max(M.nextAt ?? 0, tick + 30); M.wreckAt = Math.max(M.wreckAt ?? 0, tick + 30); }
  mutantScores(ctx, e, o); if (o.MutantSwim > 1 || wet) return;
  const go = job === 'Savage' ? b.job.foe : M.foe, q = o.Savage && go != null && near(w, go) ? at(w, go) : null, d = q ? dist(p, q) : 0;
  if (q && d > LOB[0] && d < LOB[1] && tick >= (M.lobAt ?? 0) && Math.abs(q.y - p.y) < 6) { M.aim = go; o.EngThrow = 8.6; return; }   // está lejos o se escapa: le tira una piedra
  if ((o.Savage || o.Rampage > 1) && !(M.club > 0) && by == null && (q ? d > 5 : true) && tick >= (M.clubAt ?? 0)) { const i = stick(ctx, e, 7); if (i >= 0) { M.tree = i; o.EngClub = 9.2; return; } M.clubAt = tick + 150; }
  if (job === 'EngClub') { o.EngClub = 9.2; return; }
  if (n.hunger < (job === 'EngFeed' ? 0.97 : wild ? 0.4 : 0.85) && (!o.Savage || n.hunger < 0.35 && by == null) && (job === 'EngFeed' || tick >= (M.feedAt ?? 0))) { if (job === 'EngFeed' || food(ctx, e)) { o.EngFeed = 7.9; return; } M.feedAt = tick + 60; }
  if (o.Savage || o.Rampage > 1 || wild) return;
  const H = b.mutant?.home; if (job === 'EngHome' || H && !b.asleep && clock.hour > 17.5 && !away && tick >= (M.homeAt ?? 0) && n.hunger > 0.2 && (n.thirst ?? 1) > 0.2) { o.EngHome = 2.4; return; }
  if (away && !b.asleep && n.energy > 0.12) { o.Sleep = 0; o.MutantGo = 3; return; }
  if (clock.isNight && n.hunger > 0.15) o.Sleep = Math.max(o.Sleep ?? 0, n.energy < 0.95 ? 1.4 : 0);
}
// Un árbol que pueda arrancar y usar de garrote.
const stick = ({ grid, w }, e, r) => { const [x, y] = tileOf(at(w, e)); return treeBy(grid, x, y, r, i => i !== memo(w, e).noTree && canPush(grid, i)); };
// Lo que se lleva a la boca: lo muerto que tenga más cerca o, si no, un cultivo.
function food(ctx, e) {
  const { w, grid } = ctx, p = at(w, e), M = memo(w, e); let best = null, bd = 18;
  for (const o of w.query('Carcass', 'Position')) { const c = w.get(o, 'Carcass'), d = dist(at(w, o), p); if (c.meat > 1 && !c.buried && !(M.noMeat === o) && d < bd && grid.passable(...tileOf(at(w, o)), false)) { bd = d; best = { body: o }; } }
  if (best) return best; bd = 14; const [X, Y] = tileOf(p);
  for (let y = Y - 14; y <= Y + 14; y++) for (let x = X - 14; x <= X + 14; x++) if (grid.inside(x, y) && grid.farm[y * grid.w + x] === FARM.RIPE) { const d = Math.hypot(x - X, y - Y); if (d < bd) { bd = d; best = { crop: y * grid.w + x }; } }
  return best;
}
function hurt(ctx, e, o, v, frac) {
  const { w, tick } = ctx, c = w.get(o, 'Critter'); v *= vigor(w.get(e, 'Brain'), tick);
  if (c) { if (!c._H) return; c._H.hp -= v; if (c._H.hp <= 0) die(c, 'engendro'); else hooks.struck?.(w, tick, c, e, frac); return; }
  const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); if (!H || !b) return; H.hp -= v; H.cause = 'engendro'; b.asleep = false; b.nextThink = tick; b.reel = tick; if (H.hp > 0) hooks.struck?.(w, tick, o, e, frac);
}

export const ENGENDRO_JOBS = {
  // Lo primero que hace: se mira las manos, no las reconoce, y grita. También cada vez que se descarga.
  EngRoar: {
    label: 'Se mira las manos',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; ctx.w.get(e, 'Mover').path = []; job.act = job.first ? 'look' : 'roar'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e), t0 = job.first ? 44 : 6; job.t++;
      if (job.t === t0) { job.act = 'roar'; job.label = job.first ? 'Quiere decir su nombre y le sale un grito' : 'Grita, y se oye de lejos'; floatText(p.x, p.y - 4.6, '¡GRAAAOOOH!', '#f0c8b0'); scare(w, grid, e, tick, HEAR, 'engendro'); thud(grid, p.x, p.y, 1.2); count(grid, 'engendroGrita'); }
      return job.t < t0 + 52 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roar = false; },
  },
  // El dolor de cabeza. Cuando se le pasa, está furioso.
  EngAche: {
    label: 'Se agarra la cabeza: le duele',
    start(ctx, e, job) { job.t = 0; const m = ctx.w.get(e, 'Mover'); m.path = []; m.run = false; const p = at(ctx.w, e); floatText(p.x, p.y - 4, '¡Mmmgh! ¡Mmmgh!', '#f0c8b0'); count(ctx.grid, 'engendroDolor'); },
    step(ctx, e, job) { const { w, grid, rng } = ctx, p = at(w, e); if (++job.t % 18 === 0) { thud(grid, p.x, p.y, 0.6); burst(p.x, p.y + 0.3, 'dust', rng); } return job.t < ACHE ? 'RUNNING' : 'DONE'; },
    end(ctx, e, job) { const { tick, rng } = ctx, M = memo(ctx.w, e); M.acheAt = tick + Math.round((0.7 + rng() * 0.9) * TPD); if (job.t >= ACHE - 1) { M.wild = Math.max(M.wild ?? 0, tick + Math.round(0.12 * TPD)); M.roar = true; } },
  },
  // Levanta una piedra más grande que una persona y la tira. No tiene buena puntería, y al que está cerca de donde cae también le toca.
  EngThrow: {
    label: 'Levanta una piedra enorme',
    start(ctx, e, job) { const { w, tick } = ctx, M = memo(w, e), m = w.get(e, 'Mover'); m.path = []; m.run = false; job.foe = M.aim; job.t = 0; job.ok = job.foe != null && near(w, job.foe); job.letGo = tick + 38; job.act = 'stoop'; job.busy = true; if (job.ok) { const q = at(w, job.foe); job.x = q.x; job.y = q.y; face(w, e, q.x); } },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); if (!job.ok) return 'FAIL'; job.t++; if (tick > job.letGo - 20) job.act = 'hurl';
      if (tick < job.letGo - 4 && near(w, job.foe)) { const q = at(w, job.foe); job.x = q.x; job.y = q.y; face(w, e, q.x); job.label = `Le tira una piedra a ${nameOf(w, job.foe)}`; }
      if (tick === job.letGo) { const k = 0.25 + rng() * 0.75, a = rng() * 6.283, x1 = job.x + Math.cos(a) * k, y1 = job.y + Math.sin(a) * k * 0.7; job.fly = { x0: p.x + (p.face ?? 1) * 1.6, y0: p.y - 3.4, x1, y1, at: tick, T: Math.max(8, Math.round(Math.hypot(x1 - p.x, y1 - p.y) * 1.8)), big: true }; (grid.tossed ??= []).push(job.fly); if (grid.tossed.length > 20) grid.tossed.shift(); count(grid, 'engendroPiedra'); }
      const F = job.fly;
      if (F && tick === F.at + F.T) {
        thud(grid, F.x1, F.y1, 2.2); burst(F.x1, F.y1, 'dust', rng); burst(F.x1, F.y1, 'soil', rng); scare(w, grid, e, tick, 9, 'engendro');
        for (const o of [...w.query('Position', 'Health', 'Brain', 'Species')]) { if (o === e || !near(w, o)) continue; const d = dist(at(w, o), { x: F.x1, y: F.y1 }); if (d < 1.15) { hurt(ctx, e, o, (46 + w.get(o, 'Health').max * 0.12) * (d < 0.6 ? 1 : 0.55), 0.4); count(grid, 'engendroAcierta'); } }
        for (const c of grid.critters ?? []) if (!c.gone && c.mi && (c.z ?? 0) < 0.6 && !c.under && !c.deep && Math.hypot(c.x - F.x1, c.y - F.y1) < 0.9) hurt(ctx, e, c.e, 60, 0.5);
      }
      return tick < job.letGo + Math.max(14, (F?.T ?? 0) + 2) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); M.lobAt = ctx.tick + 70 + Math.round(ctx.rng() * 70); job.busy = false; if (M.club > 0) M.club = 0; },   // para levantar la piedra soltó el árbol
  },
  // Arranca un árbol y se lo queda de garrote, hasta que se le rompe.
  EngClub: {
    label: 'Va a arrancar un árbol',
    start(ctx, e, job) { const { w, grid } = ctx, M = memo(w, e), W = grid.w; job.tree = M.tree ?? -1; job.t = job.pull = 0; job.ok = job.tree >= 0 && !!grid.tree[job.tree]; if (!job.ok) return; job.x = job.tree % W + 0.5; job.y = Math.floor(job.tree / W) + 0.5; job.ok = goTo(ctx, e, job.tree % W, (job.tree / W) | 0, { adjacent: true, maxNodes: 2000 }); w.get(e, 'Mover').run = true; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), p = at(w, e); if (!job.ok || !grid.tree[job.tree]) return 'FAIL'; if (walking(ctx, e)) return ++job.t < 200 ? 'RUNNING' : 'FAIL';
      if (Math.hypot(p.x - job.x, p.y - job.y) > 2.4) return 'FAIL'; face(w, e, job.x); job.act = 'uproot'; job.label = 'Arranca un árbol de raíz';
      if (++job.pull % 9 === 0) { burst(job.x, job.y - 1.2, 'leaf', rng); burst(job.x, job.y, 'soil', rng); thud(grid, job.x, job.y, 0.8); }
      if (job.pull < 34) return 'RUNNING'; cutTree(grid, job.tree, tick, 9); burst(job.x, job.y - 0.6, 'wood', rng); floatText(job.x, job.y - 1.8, '¡Crac!', '#f0d8a0'); M.club = CLUB; count(grid, 'engendroGarrote'); return 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); ctx.w.get(e, 'Mover').run = false; if (!(M.club > 0)) { M.noTree = job.tree; M.clubAt = ctx.tick + 120; } M.tree = null; },
  },
  EngFeed: {
    label: 'Busca algo que llevarse a la boca',
    start(ctx, e, job) { const { w, grid } = ctx, f = food(ctx, e), W = grid.w; job.t = 0; job.ok = !!f; if (!f) return; Object.assign(job, f); const q = f.body != null ? at(w, f.body) : { x: f.crop % W + 0.5, y: Math.floor(f.crop / W) + 0.5 }; job.side = at(w, e).x > q.x ? 1 : -1; if (dist(at(w, e), q) > 1.7) job.ok = goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 2500 }); if (!job.ok && f.body != null) memo(w, e).noMeat = f.body; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), n = w.get(e, 'Needs'), W = grid.w; if (!job.ok || ++job.t > 900) return 'FAIL'; if (n.hunger >= 0.97) return 'DONE';
      const car = job.body != null ? w.get(job.body, 'Carcass') : null, q = job.body != null ? car && at(w, job.body) : grid.farm[job.crop] === FARM.RIPE ? { x: job.crop % W + 0.5, y: Math.floor(job.crop / W) + 0.5 } : null; if (!q || car && car.meat <= 0.5) return 'DONE';
      if (walking(ctx, e)) return 'RUNNING'; if (dist(p, q) > 2.6) return 'FAIL';
      const u = q.x + job.side * 1.35 * size(w, e, tick) - p.x, v = q.y + 0.05 - p.y, l = Math.hypot(u, v); if (l > 0.12 && (job.fit = (job.fit ?? 0) + 1) < 50) { const k = Math.min(0.06, l) / l, X = p.x + u * k, Y = p.y + v * k; if (grid.passable(Math.floor(X), Math.floor(Y), false)) { p.x = X; p.y = Y; } }
      face(w, e, q.x); job.eating = true; job.label = car ? 'Come con las manos, sin parar' : 'Arranca el cultivo y se lo mete en la boca';
      if (tick % 14 === 0) { if (car) { const c = Math.min(car.meat, 9); car.meat -= c; n.hunger = Math.min(1, n.hunger + c / 150); if (rng() < 0.4) burst(q.x, q.y, 'blood', rng); } else if ((job.bites = (job.bites ?? 0) + 1) >= 3) { grid.farm[job.crop] = FARM.ZONED; grid.growth[job.crop] = 0; n.hunger = Math.min(1, n.hunger + 0.09); burst(q.x, q.y, 'grass', rng); count(grid, 'engendroCultivo'); return 'DONE'; } count(grid, 'engendroCome'); }
      return 'RUNNING';
    },
    end(ctx, e, job) { memo(ctx.w, e).feedAt = ctx.tick + (job.eating ? 4 : 90); },
  },
  // Vuelve a la casa donde vivía. No sabe por qué. Mira la puerta un rato y, como no se acuerda, se enfurece con ella.
  EngHome: {
    label: 'Camina hacia un lugar que le suena',
    start(ctx, e, job) { const { w } = ctx, H = w.get(e, 'Brain').mutant?.home, p = at(w, e); job.t = job.gaze = 0; job.ok = !!H; if (!H) return; job.x = H[0]; job.y = H[1]; job.hut = H[2] != null && w.has(H[2], 'Structure') && w.get(H[2], 'Structure').kind !== 'ruin' ? H[2] : null; if (Math.hypot(p.x - job.x, p.y - job.y) > 3) job.ok = goTo(ctx, e, Math.floor(job.x), Math.floor(job.y + 1), { adjacent: true, maxNodes: 9000 }); },
    step(ctx, e, job) {
      const { w, grid } = ctx, p = at(w, e); if (!job.ok || ++job.t > 2600) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING'; if (Math.hypot(p.x - job.x, p.y - job.y) > 4.6) return 'FAIL';
      face(w, e, job.x); job.act = 'gaze'; job.gaze++; job.label = job.hut != null ? 'Mira la puerta de la casa donde vivía' : 'Mira el lugar donde estaba su casa';
      if (job.gaze === 20) { floatText(p.x, p.y - 4, '¿Mmmh?', '#f0c8b0'); count(grid, 'engendroCasa'); }
      return job.gaze < GAZE ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const { w, tick, rng } = ctx, M = memo(w, e); M.homeAt = tick + Math.round((job.gaze >= GAZE ? 1.6 + rng() : 0.4) * TPD); if (job.gaze >= GAZE) { M.roar = true; if (job.hut != null && w.has(job.hut, 'Structure')) { M.house = job.hut; M.wild = Math.max(M.wild ?? 0, tick + 500); } } },
  },
};

// Cada tick (main.js). Devuelve los que volvieron a ser quienes eran: [{ e, name }].
export function engendroSystem(w, grid, tick, rng, root) {
  let out = null;
  for (const e of all(w)) {
    afloat(w, grid, e, tick); const b = w.get(e, 'Brain'), M = memoOf(b), H = w.get(e, 'Health');
    if (tick % 20 === e % 20) townSees(w, e, tick);
    if (b.morph) { const was = b.mutant, r = morphTick(w, e, tick, rng); if (r?.grown) { M.roar = 'first'; goWild(M, tick); } if (r?.back) { for (const k of ['club', 'acheAt', 'lobAt', 'homeAt', 'feedAt', 'clubAt', 'tree', 'aim']) delete M[k]; (out ??= []).push({ e, name: comeBack(w, grid, root, e, was) }); } M.hp = H.hp; continue; }
    if (M.hp != null && H.hp < M.hp - 0.5) { const f = foeHitting(w, e, tick) ?? b.ire?.foe, who = typeof f === 'number' && w.has(f, 'Person') ? f : null; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.04 + (M.hp - H.hp) / H.max * 3); const v = who != null ? w.get(who, 'Home')?.village : null; if (v != null) M.town = v; }
    M.hp = H.hp; if (M.rage) M.rage = Math.max(0, M.rage - 1 / (0.8 * TPD));
    if (M.club > 0 && b.job?.hitAt === tick && --M.club <= 0) { const p = at(w, e); burst(p.x + (p.face ?? 1) * 2, p.y - 0.6, 'wood', rng); floatText(p.x + (p.face ?? 1) * 2, p.y - 1.6, '¡Crac!', '#f0d8a0'); M.clubAt = tick + 200; }   // de tanto pegar, se le partió
    trample(w, grid, e, tick, rng); if (tick % 20 === e % 20 && b.job?.type === 'MutantRest' && guardLair(w, grid, e, M, tick)) b.nextThink = tick;
  }
  return out;
}

export function engendroThought(w, e) {
  if (!isEngendro(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job, n = b.mutant?.who?.name?.split(' ')[0] ?? '';
  if (b.morph) return b.morph.dir > 0 ? 'Me arden los huesos. ¡Que alguien llame a mi familia!' : 'La cabeza se me aclara. Yo tenía un nombre.';
  switch (j?.type) {
    case 'EngRoar': return j.act === 'look' ? 'Estas no son mis manos.' : 'Tenía un nombre. No me sale.';
    case 'EngAche': return 'Me aprieta. Me aprieta adentro. ¡Que pare!';
    case 'EngThrow': return 'Corren. Todos corren. La piedra corre más.';
    case 'EngClub': return 'Esto… se agarra así. Mis manos se acuerdan.';
    case 'EngFeed': return 'Hambre. Más. Más.';
    case 'EngHome': return j.act === 'gaze' ? j.gaze > 55 ? 'No me acuerdo. ¡No me acuerdo!' : 'Esta puerta. Yo pasaba por esta puerta.' : 'Los pies van solos. Hay una casa.';
    case 'Savage': return w.has(j.foe, 'Person') ? j.t % 160 < 80 ? 'Grita algo. ¿Me llama a mí?' : 'Que se calle. Que se calle.' : 'Se mueve. Que no se mueva más.';
    case 'Rampage': return 'Casa. ¡Odio la casa!';
    case 'MutantGo': return 'Lejos de los ojos. Todos me miran.';
  }
  if (b.asleep) return null; return n ? `${n}... ¿Qué era ${n}?` : 'Antes había voces. Ahora hay ruido.';
}
export function engendroText(w, e) {
  if (!isEngendro(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), W = b.mutant?.who;
  return `Era ${W ? `${W.name}, ${W.young ? W.fem ? 'una nena' : 'un nene' : W.fem ? 'una mujer' : 'un hombre'} del pueblo` : 'una persona'}: ${b.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno le deformó el cuerpo y no reconoce a nadie, ni a los suyos. A veces vuelve a la casa donde vivía, y no sabe por qué.'}${M.club > 0 ? ' Lleva un árbol de garrote.' : ''}${kidText(b)}${(M.rage ?? 0) > 0.34 ? ' Está enfurecido.' : ''}`;
}
