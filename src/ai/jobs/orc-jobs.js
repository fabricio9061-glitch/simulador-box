// Lo que hacen los orcos (world/orc-folk.js): armar toldos con cueros y palos, tallar lanzas, asar, tocar el tambor, desafiarse en el círculo, salir a buscar
// una fiera por el trofeo, mirar lejos cuando falta caza y mudar el campamento entero a la rastra. Cazar cazan como la gente (HuntGame, villager-jobs.js).
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { hit } from '../stand.js';
import { aliveX, at, byKey } from '../temper.js';
import { holds } from '../own-way.js?v=914';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst, floatText } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { amount, meatIn, putAll, richness, roast, serve, smoked, takeBag, takeMeat } from '../../entities/meat.js';
import { ITEM_NAMES } from '../../world/build.js';
import { ate, taste } from '../diet.js';
import { lifeStage } from '../../entities/spawn.js';
import { isOrc } from '../../data/races.js?v=914';
import { feel } from '../../world/feelings.js';
import { armedOf } from '../../world/armed.js';
import { NEAR, blowNow, engage, jolt, squareUp } from '../../world/melee.js?v=914';
import { SWING, blow, swing } from '../../world/brawl.js?v=914';
import { hasSpear, gameAround, leftOn, quarryOf, sparesFor, hurtPrey, felled } from '../../world/hunting.js';
import { canHut } from '../../world/housing.js';
import { nameOf } from '../../world/family.js';
import { pace, practice } from '../../world/skills.js';
import { SAME } from './alien-jobs.js?v=914';
import { clearing, storeOf } from '../../world/alien-folk.js?v=914';
import { TOWN_LABEL } from '../../data/race-town.js?v=914';
import { loreScores } from './lore-jobs.js?v=914';
import { headOf, lessonAll, loreOf, townKnows, tryLore } from '../../world/race-lore.js?v=914';
import { boastOf, chiefOf, isWide, jobAt, smokerOf, SMOKE_ROOM, WIDE, COST, duelOver, foodOf, lacks, lookout, might, mineOf, orcTown, pack, pitOf, plant, ringOf, roomFor, artOf, tiePart, trophy, waiting, wantScout, workOf } from '../../world/orc-folk.js?v=914';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const to = (ctx, e, o, n = 6000) => goTo(ctx, e, ...tileOf(ctx.w.get(o, 'Position')), { adjacent: true, maxNodes: n });
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const facing = (p, x) => { p.dir = 'side'; p.face = Math.sign(x - p.x) || p.face; };
const doing = (w, type, not) => { let n = 0; for (const o of w.query('Person', 'Brain')) if (o !== not && w.get(o, 'Brain').job?.type === type) n++; return n; };
const room = inv => Math.max(0, (inv.cap ?? 8) - total(inv));
const by = (ctx, e, o, r = 2.8) => gap(ctx.w.get(e, 'Position'), ctx.w.get(o, 'Position')) <= r;
const totem = ctx => ctx.village.storage;

const mates = (w, e) => { const p = w.get(e, 'Position'); let n = 0; for (const o of w.query('Person', 'Position')) if (o !== e && isOrc(w, o) && lifeStage(w, o) !== 'young' && !w.has(o, 'Carcass') && gap(p, w.get(o, 'Position')) < 8) n++; return n; };
const costNeed = st => lacks(st).reduce((n, [k, q]) => n + (k === 'wood' ? q - (jobAt(st).got?.wood ?? 0) : 0), 0);   // la madera que todavía le falta a la obra
const short0 = W => (W ? costNeed(W) : 0);
export function orcScores(ctx, e, S) {
  const { w, tick, village: v } = ctx; if (!isOrc(w, e)) return;
  const b = w.get(e, 'Brain'), job = b.job?.type, stand = S.Stand ?? 0, chop = S.Chop ?? 0;
  for (const k in S) if (S[k] && !SAME.has(k) && k !== 'GazeAlien') S[k] = 0;
  if (stand > 0) { S.Stand = stand; return; }
  if (!orcTown(v) || w.get(e, 'Mood')?.break) return;
  const n = w.get(e, 'Needs'), hp = w.get(e, 'Health'), m = mindOf(w, e), kid = lifeStage(w, e) === 'young', store = storeOf(w, v), st = w.get(v.storage, 'Structure'), hour = ctx.clock.hour, people = ctx.villagers ?? 2; if (!store || !st?.totem) return;
  const cd = b.cooldown ?? {}, can = k => job === k || (tick >= (cd[k] ?? 0) && tick >= (cd['no' + k] ?? 0)), pit = pitOf(w, v), ring = ringOf(w, v), food = foodOf(store), wood = countOf(store, 'wood'), hungry = n.hunger < 0.35, D = v.duel, M = v.move;
  if (food > 0) { if (S.Forage > 0) S.Forage = food < people ? S.Forage * 0.6 : 0; if (S.PickFruit > 0 && food >= people && !w.get(e, 'Brain').pickFungi) S.PickFruit = 0; }
  if (D && (D.a === e || D.b === e)) { S.Duel = 1.3; return; }
  if (M && !kid && hour > 5.5 && hour < (job === 'Decamp' ? 22.5 : 20) && can('Decamp') && (job === 'Decamp' || M.planted || mineOf(w, v).some(s => { const q = w.get(s, 'Structure'); return q.drag == null && q.camp !== M.since; }))) S.Decamp = n.hunger < 0.12 || (n.thirst ?? 1) < 0.12 ? 0.4 : 1.05;
  if (M && job !== 'Decamp' && S.Decamp) return;
  if (D && ring != null && can('WatchDuel') && !hungry) S.WatchDuel = 0.75;
  if (pit != null && can('WarDrum')) {
    const P = w.get(pit, 'Structure'), roast = (P.meat ?? 0) >= 1;
    if (hour >= 18.5 && hour < 22 && n.hunger > 0.1 && n.energy > 0.12) { S.WarDrum = 0.95; if (P.lit && S.WarmUp > 0) S.WarmUp = 0; }   // el fuego también calienta
    else if (roast && n.hunger < 0.6 && !(S.Flee > 0)) S.WarDrum = 1.1 - n.hunger;                        // quedó carne asada: se come antes que la seca
  }
  if (kid) return; let pal = 0;
  if (S.Flee > 0 && hp.hp > hp.max * 0.6 && !ctx.grid.wave && !ctx.grid.nave && (pal = mates(w, e)) >= 2 && holds(w, e, tick, pal)) S.Flee = 0;   // con dos o más de los suyos al lado un orco se agranda, pero cada uno compara su coraje con su miedo: el muy cobarde corre igual (ai/own-way.js)
  const B = v.beast, mate = B?.band?.includes(e), K = v.skull;
  if (job === 'TrophyHunt') { S.TrophyHunt = 0.95; if (S.Flee > 0 && hp.hp > hp.max * 0.45 && !ctx.grid.wave && !ctx.grid.nave && holds(w, e, tick, mates(w, e), 0.35)) S.Flee = S.Hide = 0; }   // salió a buscarla: verla cerca casi nunca lo hace correr; lastimado, o si le gana el miedo, sí
  else if (K?.who === e) S.TrophyHunt = 0.9;                              // la fiera ya cayó: va a buscar el trofeo
  else if (mate && tick >= (cd.noTrophyHunt ?? 0) && hour < 20 && hp.hp > hp.max * 0.55 && n.hunger > 0.2) S.TrophyHunt = 0.85;   // la que ya pelearon no la dejan a medias
  else if (B && can('TrophyHunt') && hour > 6 && hour < 19 && hp.hp > hp.max * 0.8 && !hungry && n.energy > 0.35 && !w.has(e, 'Pregnancy') && (m.bold > 0.72 || (B.on && m.bold > 0.45)) && doing(w, 'TrophyHunt', e) < 4) S.TrophyHunt = B.on ? 0.8 : 0.5;
  if (wantScout(w, v, tick) && can('Scout') && hour > 5.5 && hour < 14 && !hungry && (job === 'Scout' || !doing(w, 'Scout', e))) S.Scout = 0.5 + m.curious * 0.3;
  const site = workOf(w, v), W = site != null ? w.get(site, 'Structure') : null;
  const mine = W && lacks(W).some(([k]) => countOf(w.get(e, 'Inventory'), k) > 0); if (mine && !M && can('Pitch')) S.Haul = 0;   // lo que lleva es para la obra: no lo devuelve
  if (W && !M && can('Pitch') && (mine || waiting(W) > 0 || job === 'Pitch' || lacks(W).some(([k]) => countOf(store, k) > 0))) S.Pitch = hungry ? 0.3 : job === 'Pitch' || mine || doing(w, 'Pitch', e) < 2 ? (w.get(e, 'Home')?.hut == null ? 0.8 : 0.52) : 0.12;
  loreScores(ctx, e, S); if (M) S.TeachLore = 0;
  const parts = !!W && lacks(W).some(([k]) => k !== 'wood' && !countOf(store, k)), smoker = smokerOf(w, v);   // a la obra le faltan cueros o huesos: hay que cazar
  if (smoker != null && !M && can('SmokeMeat')) { const K = w.get(smoker, 'Structure'), raw = meatIn(store); if (job === 'SmokeMeat' || (!doing(w, 'SmokeMeat', e) && hour > 6.5 && hour < 19 && ((K.ready ?? 0) > 0 || (!(K.hung > 0) && raw >= Math.max(3, people) && wood > short0(W))))) S.SmokeMeat = 0.46; }
  // cazar: con lanza, de día, hasta la mitad del campamento a la vez. Lo que se puede cazar sin terminar con la especie lo dice hunting.js.
  const armed = hasSpear(w, e) || sparesFor(w, e, store) > 0;
  if (job === 'HuntGame') S.HuntGame = 0.66;
  else if (can('HuntGame') && room(w.get(e, 'Inventory')) >= 4 && n.energy > 0.15 && felled(w, e)) S.HuntGame = 0.95;   // la que cayó y falta carnear
  else if (can('HuntGame') && hour > 6 && hour < 18 && armed && room(w.get(e, 'Inventory')) >= 4 && n.energy > 0.4 && quarryOf(w, e, tick) != null) S.HuntGame = hurtPrey(w, quarryOf(w, e, tick)) ? 0.95 : 0.76;   // la que se le escapó: vuelve por ella
  else if (can('HuntGame') && hour > 6 && hour < 17 && room(w.get(e, 'Inventory')) >= 4 && n.energy > 0.3 && doing(w, 'HuntGame', e) < Math.max(1, Math.ceil(people / 2))) {
    const G = (v.sight ??= {}), k = armed ? 'a' : 'n'; if (tick - (G['t' + k] ?? -1e9) > 200) { G['t' + k] = tick; G[k] = gameAround(w, tick, v.center, armed) || !!v.kills?.some(x => leftOn(w, x)); }
    if (G[k]) S.HuntGame = food < people ? 0.75 : food < people * 3 || parts || countOf(store, 'hide') < COST.tent.hide ? 0.55 : food < people * 8 ? 0.3 : 0.08;
  }
  const spears = countOf(store, 'spear') + [...w.query('Person', 'Spear')].filter(o => (w.get(o, 'Home')?.village ?? 0) === (v.id ?? 0)).length;
  if (can('Whittle') && (job === 'Whittle' || (spears < Math.ceil(people * 0.8) && wood > (W && spears ? costNeed(W) : 0) && !doing(w, 'Whittle', e)))) S.Whittle = spears < 2 ? 0.7 : 0.4;
  if (pit != null && can('Roast')) { const P = w.get(pit, 'Structure'); if (job === 'Roast' || (hour > 16 && hour < 21 && meatIn(store) > 0 && wood > 0 && (P.meat ?? 0) < people * 0.6 && !doing(w, 'Roast', e))) S.Roast = 0.7; }
  const short = W ? costNeed(W) : 0; if (wood < 8 + short && can('Chop')) S.Chop = Math.max(chop, job === 'Chop' || doing(w, 'Chop', e) < 1 + Math.floor(people / 4) ? (wood < 2 + short ? 0.7 : 0.45) : 0.12);
}

const NAMED = { bear: 'un oso', lion: 'un león', wolf: 'un lobo' };
export const ORC_JOBS = {
  Pitch: {
    label: 'Yendo a buscar palos y cueros',
    start(ctx, e, job) {
      const { w } = ctx; job.on = workOf(w, ctx.village); job.t = 0; job.ok = false; if (job.on == null) return; const st = w.get(job.on, 'Structure'), inv = w.get(e, 'Inventory'), L = lacks(st).map(l => l[0]);
      if (waiting(st) > 0 || L.some(k => countOf(inv, k))) { job.phase = 'tie'; job.ok = to(ctx, e, job.on); } else if (L.some(k => countOf(storeOf(w, ctx.village), k))) { job.phase = 'fetch'; job.ok = to(ctx, e, totem(ctx)); }
      if (!job.ok) rest(ctx, e, 'Pitch', 300);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 3000) return 'FAIL';
      const st = w.get(job.on, 'Structure'), inv = w.get(e, 'Inventory'), p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), U = jobAt(st); if (!U) return 'DONE'; const near = isWide(st) ? 4.4 : 2.8; if (!arrived(ctx, e)) return 'RUNNING';
      if (job.phase === 'fetch') {
        if (!by(ctx, e, totem(ctx))) return 'FAIL'; const s = storeOf(w, v); let got = 0; for (const [k, n] of lacks(st)) { const a = take(s, k, Math.min(room(inv), n - (U.got[k] ?? 0))); if (a) { put(inv, k, a); got += a; } } if (!got) return 'FAIL';
        job.phase = 'tie'; job.label = 'Llevando palos y cueros'; return to(ctx, e, job.on) ? 'RUNNING' : 'FAIL';
      }
      if (gap(p, q) > near) return 'FAIL'; facing(p, q.x);
      for (const [k, n] of lacks(st)) { const a = take(inv, k, Math.min(countOf(inv, k), n - (U.got[k] ?? 0))); if (a) U.got[k] = (U.got[k] ?? 0) + a; }
      if (waiting(st) <= 0) return 'DONE';
      job.act = 'hammer'; job.label = { tent: 'Armando un toldo de cueros', pit: 'Armando el asador', ring: 'Clavando las estacas del círculo', smoker: 'Armando el ahumadero', tent2: 'Atando costillas al toldo', bigtent: 'Armando un toldo grande', horde1: 'Levantando el gran toldo', horde2: 'Armando el carro', horde3: 'Levantando las torres del carro', horde: 'Levantando la ciudad', ...TOWN_LABEL.orc }[U.of];
      job.left ??= Math.round(85 * pace(w, e, 'build')); if (job.left % 28 === 0) burst(q.x + (rng() - 0.5), q.y + 0.3, 'dust', rng); if (--job.left > 0) return 'RUNNING';
      job.left = null; practice(ctx, e, 'build', 0.02); tryLore(ctx, e, 'Pitch'); if (tiePart(w, grid, v, job.on, e, tick)) { feel(w, e, 'orgullo', 'terminó algo con sus manos', tick, 300); return 'DONE'; } return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; },
  },

  Whittle: {
    label: 'Yendo a tallar una lanza',
    start(ctx, e, job) { job.t = 0; job.ok = to(ctx, e, totem(ctx)); if (!job.ok) rest(ctx, e, 'Whittle', 400); },
    step(ctx, e, job) {
      const { w, village: v } = ctx; if (!job.ok || ++job.t > 2500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING'; if (!by(ctx, e, totem(ctx))) return 'FAIL'; const s = storeOf(w, v);
      if (!job.has) { if (!take(s, 'wood', 1)) return 'FAIL'; job.bone = take(s, 'bones', 1); job.has = true; job.left = 260; } facing(w.get(e, 'Position'), w.get(totem(ctx), 'Position').x); job.act = 'knife'; job.label = job.bone ? 'Tallando una lanza con punta de hueso' : 'Tallando una lanza de madera'; if (--job.left > 0) return 'RUNNING';
      put(s, 'spear', 1); job.has = false; practice(ctx, e, 'build', 0.02); tryLore(ctx, e, 'Whittle'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.has) { const s = storeOf(ctx.w, ctx.village); if (s) { put(s, 'wood', 1); if (job.bone) put(s, 'bones', 1); } job.has = false; } },
  },

  // Lleva carne cruda y un leño del tótem al asador, y la da vuelta hasta que está.
  Roast: {
    label: 'Yendo a buscar carne para asar',
    start(ctx, e, job) { job.t = 0; job.phase = 'fetch'; job.on = pitOf(ctx.w, ctx.village); job.ok = job.on != null && to(ctx, e, totem(ctx)); if (!job.ok) rest(ctx, e, 'Roast', 400); },
    step(ctx, e, job) {
      const { w, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || w.get(job.on, 'Structure').loose || ++job.t > 2500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const inv = w.get(e, 'Inventory'), p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), P = w.get(job.on, 'Structure'), s = storeOf(w, v);
      if (job.phase === 'fetch') { if (!by(ctx, e, totem(ctx)) || !take(s, 'wood', 1)) return 'FAIL'; job.log = true; job.bag = takeMeat(s, Math.min(room(inv), Math.max(2, ctx.villagers ?? 2))); const a = amount(job.bag); if (!a) return 'FAIL'; putAll(inv, job.bag); job.n = a; job.phase = 'cook'; job.left = 240; job.label = 'Llevando carne al asador'; return to(ctx, e, job.on) ? 'RUNNING' : 'FAIL'; }
      if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x); P.heat = 1; P.lit = true; job.log = false; job.act = 'stir'; job.label = 'Asando carne'; P.raw = job.n; if (job.left % 40 === 0) burst(q.x, q.y - 0.4, 'smoke', rng); if (--job.left > 0) return 'RUNNING';
      roast(P, takeBag(inv, job.bag)); P.raw = 0; practice(ctx, e, 'gather', 0.01); tryLore(ctx, e, 'Roast'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.on != null && ctx.w.has(job.on, 'Structure')) ctx.w.get(job.on, 'Structure').raw = 0; if (job.log) { const s = storeOf(ctx.w, ctx.village); if (s) put(s, 'wood', 1); job.log = false; } },
  },

  // Cuelga carne cruda en el ahumadero, o baja la que ya está y la lleva al tótem. Humo hay mientras quede carne colgada.
  SmokeMeat: {
    label: 'Yendo al ahumadero',
    start(ctx, e, job) {
      const { w, village: v } = ctx; job.on = smokerOf(w, v); job.t = 0; job.ok = false; if (job.on == null) return; const K = w.get(job.on, 'Structure');
      if (K.ready > 0) { job.phase = 'down'; job.ok = to(ctx, e, job.on); } else { job.phase = 'fetch'; job.label = 'Yendo a buscar carne para ahumar'; job.ok = to(ctx, e, totem(ctx)); } if (!job.ok) rest(ctx, e, 'SmokeMeat', 400);
    },
    step(ctx, e, job) {
      const { w, rng, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || w.get(job.on, 'Structure').loose || ++job.t > 2500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const inv = w.get(e, 'Inventory'), p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), K = w.get(job.on, 'Structure'), s = storeOf(w, v);
      if (job.phase === 'fetch') { if (!by(ctx, e, totem(ctx)) || !take(s, 'wood', 1)) return 'FAIL'; job.bag = takeMeat(s, Math.min(room(inv), SMOKE_ROOM)); const a = amount(job.bag); if (!a) { put(s, 'wood', 1); return 'FAIL'; } putAll(inv, job.bag); job.n = a; job.phase = 'hang'; job.left = 160; job.label = 'Llevando carne al ahumadero'; return to(ctx, e, job.on) ? 'RUNNING' : 'FAIL'; }
      if (job.phase === 'store') { if (!by(ctx, e, totem(ctx))) return 'FAIL'; putAll(s, takeBag(inv, job.bag)); return 'DONE'; }
      if (gap(p, q) > 2.8) return 'FAIL'; facing(p, q.x); job.act = 'stir';
      if (job.phase === 'hang') { job.label = 'Colgando carne en el humo'; if (job.left % 40 === 0) burst(q.x, q.y - 0.5, 'smoke', rng); if (--job.left > 0) return 'RUNNING'; const hang = takeBag(inv, job.bag), C = (K.cuts ??= {}); for (const k in hang) C[k] = (C[k] ?? 0) + hang[k]; K.hung = (K.hung ?? 0) + amount(hang); K.left = null; practice(ctx, e, 'gather', 0.01); tryLore(ctx, e, 'SmokeMeat'); return 'DONE'; }
      job.left ??= 80; job.label = 'Bajando la carne ahumada'; if (--job.left > 0) return 'RUNNING'; job.n = Math.min(room(inv), K.ready ?? 0); if (!job.n) return 'FAIL'; K.ready -= job.n; job.bag = smoked(K, job.n); putAll(inv, job.bag); job.phase = 'store'; job.act = null; job.label = 'Llevando la carne ahumada al tótem'; return to(ctx, e, totem(ctx)) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { job.act = null; },
  },

  // De noche, alrededor del fuego: comen lo que hay asado, uno toca el tambor y otro cuenta una hazaña.
  WarDrum: {
    label: 'Yendo al fuego',
    start(ctx, e, job) {
      const { w, grid } = ctx, a = pitOf(w, ctx.village); job.on = a; job.t = 0; job.ok = false; if (a == null) return;
      const q = w.get(a, 'Position'), taken = new Set(); for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'WarDrum' && j.seat != null) taken.add(j.seat); }
      for (let k = 0; k < 16; k++) { const s = (k * 5 + e) % 16, x = Math.floor(q.x + Math.cos(s / 8 * Math.PI) * 2.8), y = Math.floor(q.y + 0.6 + Math.sin(s / 8 * Math.PI) * 2.2), id = y * grid.w + x; if (taken.has(id) || !grid.passable(x, y) || !goTo(ctx, e, x, y, { maxNodes: 4000 })) continue; job.seat = id; job.ok = true; break; }
      if (!job.ok) rest(ctx, e, 'WarDrum', 400);
    },
    step(ctx, e, job) {
      const { w, tick, clock, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || w.get(job.on, 'Structure').loose) return 'FAIL'; if (!arrived(ctx, e)) return ++job.t > 2500 ? 'FAIL' : 'RUNNING'; const n = w.get(e, 'Needs'), P = w.get(job.on, 'Structure'); if ((clock.hour >= 22 || clock.hour < 18.5) && !(job.bite > 0) && !(n.hunger < 0.8 && (P.meat ?? 0) >= 1)) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), kid = lifeStage(w, e) === 'young'; facing(p, q.x); n.fun = Math.min(1, (n.fun ?? 1) + 0.0012); job.lead = false; if (P.lit && n.warm != null) n.warm = Math.min(1, n.warm + 0.002);
      if (job.bite > 0) { job.act = null; job.label = `Comiendo ${ITEM_NAMES[job.cut] ?? 'carne'} asada`; if (--job.bite === 0) { ate(w.get(e, 'Brain'), job.cut ?? 'meat', true, 0.3, 'human'); n.hunger = Math.min(1, n.hunger + 0.5 * richness(job.cut)); } return 'RUNNING'; }
      if (n.hunger < 0.8 && (P.meat ?? 0) >= 1 && gap(p, q) < 4) { job.cut = serve(P, k => taste(w.get(e, 'Brain'), k, 'human')); job.bite = 70; return 'RUNNING'; }
      const free = o => o == null || w.get(o, 'Brain')?.job?.type !== 'WarDrum'; if (!kid && free(P.drum)) P.drum = e;
      if (P.drum === e) { if (!P.lit) { const s = storeOf(w, v); if (countOf(s, 'wood') > 2 && take(s, 'wood', 1)) { P.heat = 1; P.lit = true; } } job.lead = true; job.act = 'pat'; job.label = 'Tocando el tambor'; if (tick % 700 === 0) P.drum = null; return 'RUNNING'; }
      const on = tick < (P.until ?? 0);
      if (P.by === e && on) { job.act = 'speak'; job.label = `Contando ${P.tale}`; return 'RUNNING'; }
      if (!on && !kid && (headOf(w, v) === e || tick > (P.until ?? 0) + 120) && tick - (w.get(e, 'Brain').sungAt ?? -1e9) > 500) { P.by = e; P.until = tick + 220; const ears = [...w.query('Person', 'Brain')].filter(o => o !== e && w.get(o, 'Brain').job?.type === 'WarDrum' && w.get(o, 'Brain').job.on === job.on), k = lessonAll(w, v, e, ears, tick); P.tale = k ? `lo que sabe de ${loreOf(v)[k].name}` : boastOf(w, v, e); tryLore(ctx, e, 'WarDrum'); w.get(e, 'Brain').sungAt = tick; const d = Math.floor(tick / TPD); if (v.sungDay !== d) { v.sungDay = d; (v.log ??= []).push({ day: d + 1, text: `De noche, junto al tambor, ${nameOf(w, e)} contó ${P.tale}` }); } return 'RUNNING'; }
      job.act = on ? null : (tick + e * 13) % 90 < 45 ? 'shake' : null; job.label = on ? `Escuchando a ${nameOf(w, P.by)}` : 'Marcando el ritmo con los suyos'; return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.lead = false; const P = job.on != null && ctx.w.has(job.on, 'Structure') ? ctx.w.get(job.on, 'Structure') : null; if (P?.drum === e) P.drum = null; if (P && job.bite > 0) { roast(P, { [job.cut ?? 'meat']: 1 }); job.bite = 0; } },
  },

  // Los dos van al círculo y se pelean a mano limpia hasta que uno afloja.
  Duel: {
    label: 'Yendo al círculo a pelear por el mando',
    start(ctx, e, job) {
      const { w, village: v } = ctx, D = v?.duel, r = D ? ringOf(w, v) : null; job.t = 0; job.ok = false; if (r == null) { if (D) v.duel = null; return; }
      const q = w.get(r, 'Position'), s = D.a === e ? -1 : 1; job.on = r; job.foe = D.a === e ? D.b : D.a; job.ok = goTo(ctx, e, Math.floor(q.x) + s, Math.floor(q.y), { maxNodes: 6000 }) || to(ctx, e, r); if (!job.ok) v.duel = null;
    },
    step(ctx, e, job) {
      const { w, tick, rng, village: v } = ctx, D = v.duel; if (!job.ok || !D || !w.has(job.on, 'Structure')) return D ? 'FAIL' : 'DONE'; if (!arrived(ctx, e)) return ++job.t > 1500 ? 'FAIL' : 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), o = job.foe, oj = w.get(o, 'Brain')?.job; if (gap(p, q) > 3) return 'FAIL'; facing(p, q.x);
      if (oj?.type !== 'Duel' || w.get(o, 'Mover').path.length) { job.act = null; job.label = `Espera a ${nameOf(w, o)} en el círculo`; if (oj?.type !== 'Duel') w.get(o, 'Brain').nextThink = tick; return 'RUNNING'; }
      squareUp(ctx, e, o, job.phase === 'fight' ? NEAR : 1);
      if ((job.k = (job.k ?? 0) + 1) < 60) { job.act = 'shake'; job.label = `Midiéndose con ${nameOf(w, o)}`; return 'RUNNING'; }
      if (job.phase !== 'fight') { job.phase = 'fight'; job.next = tick + 4 + Math.floor(rng() * 12); (D.will ??= {})[e] = 0.22 + mindOf(w, e).bold * 0.2; }
      job.act = 'guard'; job.label = `Peleando con ${nameOf(w, o)} por el mando`; D.until = Math.max(D.until, tick + 200);
      if (job.lands && tick >= job.lands) {
        job.lands = 0; const mine = might(w, v, e), his = might(w, v, o);
        if (rng() < 0.3 + 0.5 * mine / (mine + his)) {
          D.hurt[o] = (D.hurt[o] ?? 0) + blow(w, e, o, tick, 0.035 + rng() * 0.035, 0.4); const z = w.get(o, 'Position'); burst(z.x, z.y - 0.5, 'dust', rng); floatText(z.x, z.y - 1, '¡Pum!'); jolt(ctx, o, e, 0.12); const h = w.get(o, 'Health');
          if (D.hurt[o] > (D.will?.[o] ?? 0.3) || h.hp < h.max * 0.45) { floatText(z.x, z.y - 1.2, '¡Está bien, mandás vos!'); duelOver(w, v, e, o, tick); return 'DONE'; }
        }
      }
      if (tick >= job.next) { job.next = tick + 15 + Math.floor(rng() * 14); job.lands = tick + (SWING >> 1); swing(w, e, tick); } return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; ctx.w.get(e, 'Brain').swing = null; },
  },
  WatchDuel: {
    label: 'Yendo a ver la pelea',
    start(ctx, e, job) {
      const { w, grid } = ctx, r = ringOf(w, ctx.village); job.on = r; job.t = 0; job.ok = false; if (r == null) return; const q = w.get(r, 'Position');
      for (let k = 0; k < 12; k++) { const a = ((k * 5 + e) % 12) / 6 * Math.PI, x = Math.floor(q.x + Math.cos(a) * 3.4), y = Math.floor(q.y + Math.sin(a) * 2.6); if (grid.passable(x, y) && goTo(ctx, e, x, y, { maxNodes: 4000 })) { job.ok = true; break; } } if (!job.ok) rest(ctx, e, 'WatchDuel', 500);
    },
    step(ctx, e, job) {
      const { w, tick, village: v } = ctx; if (!job.ok || !w.has(job.on, 'Structure')) return 'FAIL'; if (!v.duel) return 'DONE'; if (!arrived(ctx, e)) return ++job.t > 1500 ? 'FAIL' : 'RUNNING';
      facing(w.get(e, 'Position'), w.get(job.on, 'Position').x); const n = w.get(e, 'Needs'); n.fun = Math.min(1, (n.fun ?? 1) + 0.001); const D = v.duel, on = D.hurt && Object.keys(D.hurt).length > 0; job.act = (tick + e * 17) % (on ? 60 : 160) < 34 ? 'shake' : null; job.label = on ? 'Alentando a los gritos' : 'Espera que empiece la pelea'; return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; },
  },

  // Va por una fiera que alguien vio cerca. No ataca solo. El que da el último golpe vuelve con el trofeo.
  TrophyHunt: {
    label: 'Saliendo a buscar un trofeo',
    start(ctx, e, job) {
      const { w, village: v } = ctx, B = v.beast, K = v.skull; job.t = 0;
      if (K?.who === e) { v.skull = null; job.ok = w.has(K.e, 'Carcass') && to(ctx, e, K.e, 12000); if (!job.ok) return; job.foe = K.e; job.id = K.id; job.beast = NAMED[K.id]; job.phase = 'skull'; job.label = `Llevando al tótem el cráneo de ${job.beast}`; return; }
      job.a = armedOf(w, e); job.ok = !!B && aliveX(w, B.e); if (!job.ok) { rest(ctx, e, 'TrophyHunt', 600); return; } job.foe = B.e; job.id = B.id; job.beast = NAMED[B.id]; B.on = true; job.label = `Va por un trofeo: busca ${job.beast}`; },
    step(ctx, e, job) {
      const { w, tick, rng, grid, village: v } = ctx, stop = r => { rest(ctx, e, 'TrophyHunt', Math.round(TPD * 0.5)); return r; }, p = w.get(e, 'Position'), mv = w.get(e, 'Mover'), hp = w.get(e, 'Health'); if (!job.ok) return 'FAIL';
      if (job.phase === 'home') { if (!arrived(ctx, e)) return 'RUNNING'; if (by(ctx, e, totem(ctx))) trophy(w, v, e, job.id, tick); return stop('DONE'); }
      if (job.phase === 'skull') { if (!arrived(ctx, e)) return 'RUNNING'; job.phase = null; job.won = true; }
      if (!aliveX(w, job.foe)) {
        if (!job.won || !w.has(job.foe, 'Carcass')) return stop('DONE'); if (!(v.kills ??= []).includes(job.foe)) v.kills.push(job.foe);
        v.beast = null; v.nextBeast = tick + Math.round(TPD * 0.8); job.phase = 'home'; job.act = null; job.label = `Llevando al tótem el cráneo de ${job.beast}`; mv.run = false; return to(ctx, e, totem(ctx), 12000) ? 'RUNNING' : stop('FAIL');
      }
      if (++job.t > 2200 || hp.hp < hp.max * 0.4) return stop('DONE');
      const q = w.get(job.foe, 'Position'), d = gap(p, q); if (Math.hypot(q.x - v.center[0], q.y - v.center[1]) > 40) { v.beast = null; return stop('DONE'); }
      if (d > 7) { if (!mv.path.length || tick % 80 === 0) if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 6000 })) return stop('FAIL'); mv.run = false; return 'RUNNING'; }
      const pals = [...w.query('Person', 'Brain', 'Position')].filter(o => o !== e && w.get(o, 'Brain').job?.type === 'TrophyHunt' && gap(p, w.get(o, 'Position')) < 7).length;
      if (!pals && !job.in) { if ((job.wait = (job.wait ?? 0) + 1) > 500) return stop('DONE'); mv.path.length = 0; job.label = 'Espera a los suyos antes de atacar'; return 'RUNNING'; }
      job.in = 1; if (v.beast?.e === job.foe && !(v.beast.band ??= []).includes(e)) v.beast.band.push(e); job.label = `Peleando con ${job.beast} por el trofeo`; const near = engage(ctx, e, job.foe, job, { maxNodes: 900 }); if (near === 'no') return stop('FAIL'); job.act = near === 'there';
      if (blowNow(ctx, e, job, near === 'there', 24 + Math.floor(rng() * 10)) !== 'hit') return 'RUNNING'; jolt(ctx, job.foe, e); hit(w, grid, rng, tick, e, job.foe, job); if (!aliveX(w, job.foe)) job.won = true; return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; ctx.w.get(e, 'Brain').swing = null; },
  },

  // Uno sale a mirar lejos, para el lado que todavía nadie miró, y vuelve a contar lo que vio.
  Scout: {
    label: 'Saliendo a mirar lejos si hay caza',
    start(ctx, e, job) {
      const { w, grid, rng, village: v } = ctx, c = v.center, seen = (v.looked ??= []); job.t = 0; job.n = 0; job.ok = false; const L = [];
      for (let k = 0; k < 16; k++) for (const r of [44, 34, 25]) { const a = k / 8 * Math.PI, x = Math.round(c[0] + Math.cos(a) * r), y = Math.round(c[1] + Math.sin(a) * r); if (grid.inside(x, y) && grid.passable(x, y)) L.push([x, y, seen.reduce((s, [q, z]) => s + (Math.hypot(q - x, z - y) < 18 ? 1 : 0), 0) + rng() * 0.5 - r * 0.005]); }
      for (const [x, y] of L.sort((a, b) => a[2] - b[2]).slice(0, 5)) if (goTo(ctx, e, x, y, { maxNodes: 14000 })) { job.ok = true; seen.push([x, y]); if (seen.length > 8) seen.shift(); break; } if (!job.ok) rest(ctx, e, 'Scout', 600);
    },
    step(ctx, e, job) {
      const { w, tick, village: v } = ctx; if (!job.ok || ++job.t > 5000) return 'FAIL'; const p = w.get(e, 'Position');
      if (!job.back && tick % 20 === 0 && Math.hypot(p.x - v.center[0], p.y - v.center[1]) > 20) { const n = lookout(w, e, tick, townKnows(v, 'signal') ? 15 : 10); if (n > job.n) { job.n = n; job.x = Math.floor(p.x); job.y = Math.floor(p.y); } if (n >= 8) w.get(e, 'Mover').path.length = 0; }
      if (!arrived(ctx, e)) return 'RUNNING';
      if (!job.back) { job.back = true; job.label = job.n >= 3 ? 'Vuelve a contar que encontró caza' : 'Vuelve sin haber visto caza'; return to(ctx, e, totem(ctx), 14000) ? 'RUNNING' : 'FAIL'; }
      if (!by(ctx, e, totem(ctx), 4)) return 'FAIL'; rest(ctx, e, 'Scout', Math.round(TPD * 0.3)); tryLore(ctx, e, 'Scout'); if (job.n < 3) return 'DONE';
      v.spotted = { x: job.x, y: job.y, n: job.n, by: nameOf(w, e) }; floatText(p.x, p.y - 1.2, '¡Hay caza allá!', '#f2c94c'); return 'DONE';
    },
    end() {},
  },

  // Se muda el campamento: cada uno desarma una cosa, la arrastra y la vuelve a armar. El jefe lleva el tótem con la comida, y los demás arman alrededor de donde lo clava.
  Decamp: {
    label: 'Levantando el campamento',
    start(ctx, e, job) {
      const { w, village: v } = ctx, M = v.move; job.t = 0; job.ok = false; if (!M) return; const p = w.get(e, 'Position'), chief = chiefOf(w, v);
      const L = mineOf(w, v).filter(s => { const q = w.get(s, 'Structure'); return q.kind !== 'work' && q.camp !== M.since && q.drag == null; }).sort((a, b) => gap(p, w.get(a, 'Position')) - gap(p, w.get(b, 'Position')));
      const pick = chief === e ? L.find(s => s === v.storage) ?? L[0] : L.find(s => s !== v.storage) ?? (chief == null || ctx.tick - M.since > TPD * 0.5 ? L[0] : null);
      if (pick == null) { job.st = 'walk'; job.label = 'Yendo al lugar nuevo'; job.ok = gap(p, { x: M.at[0], y: M.at[1] }) > 7 ? goTo(ctx, e, M.at[0], M.at[1], { adjacent: true, maxNodes: 16000 }) : true; rest(ctx, e, 'Decamp', 200); return; }
      job.on = pick; w.get(pick, 'Structure').drag = e; job.st = 'go'; job.ok = to(ctx, e, pick, 12000); if (!job.ok) { w.get(pick, 'Structure').drag = null; rest(ctx, e, 'Decamp', 300); }
    },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, M = v.move; if (!job.ok || !M || ++job.t > 5000) return M ? 'FAIL' : 'DONE'; if (job.st === 'walk') return arrived(ctx, e) ? 'DONE' : 'RUNNING'; if (!w.has(job.on, 'Structure')) return 'FAIL';
      const st = w.get(job.on, 'Structure'), p = w.get(e, 'Position'), q = w.get(job.on, 'Position'); if (st.drag !== e) return 'FAIL'; const isTotem = !!st.totem;
      if (job.st === 'go') { if (!arrived(ctx, e)) return 'RUNNING'; if (gap(p, q) > 2.9) return 'FAIL'; facing(p, q.x); job.act = 'hammer'; job.label = isTotem ? 'Arrancando el tótem' : 'Desarmando para mudarse'; job.left ??= st.loose ? 10 : townKnows(v, 'wheel') ? 65 : 130; if (--job.left > 0) return 'RUNNING'; job.left = null; job.act = null; if (!st.loose) pack(w, grid, v, job.on); job.st = 'drag'; job.label = isTotem ? 'Arrastrando el tótem y la comida' : 'Arrastrando su carga al lugar nuevo'; return haulTo(ctx, e, M, isTotem) ? 'RUNNING' : 'FAIL'; }
      if (job.st === 'drag') {
        const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 1.05) { q.x = p.x + dx / d * 1.05; q.y = p.y + dy / d * 1.05; }   // va atrás, tirante, por donde pasó
        if (!arrived(ctx, e)) return 'RUNNING';
        if (isTotem) { const at = campSpotOk(grid, M.at) ?? M.at; job.at = at; job.st = 'set'; } else if (!M.planted) { job.label = 'Espera que claven el tótem'; return 'RUNNING'; } else { const a = isWide(st) ? clearing(w, grid, v, 6, false, WIDE) : clearing(w, grid, v, 4, st.kind === 'pit'); if (!a) return 'FAIL'; job.at = a; job.st = 'set'; }
        return gap(p, { x: job.at[0] + 0.5, y: job.at[1] + 0.5 }) < 2.2 || goTo(ctx, e, ...job.at, { adjacent: true, maxNodes: 6000 }) ? 'RUNNING' : 'FAIL';
      }
      const dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 1.05) { q.x = p.x + dx / d * 1.05; q.y = p.y + dy / d * 1.05; } if (!arrived(ctx, e)) return 'RUNNING';
      if (!isTotem && (!campSpotOk(grid, job.at, 0, artOf(w, job.on)) || !roomFor(w, grid, job.on, job.at))) { job.st = 'drag'; return 'RUNNING'; }                             // otro armó ahí primero: busca al lado
      facing(p, job.at[0] + 0.5); job.act = 'hammer'; job.label = isTotem ? 'Clavando el tótem' : 'Armando de nuevo'; job.left ??= townKnows(v, 'wheel') ? 75 : 150; if (--job.left > 0) return 'RUNNING'; tryLore(ctx, e, 'Decamp'); plant(w, grid, v, job.on, job.at[0], job.at[1], tick); burst(job.at[0] + 0.5, job.at[1] + 0.4, 'dust', ctx.rng); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.on != null && ctx.w.has(job.on, 'Structure')) { const s = ctx.w.get(job.on, 'Structure'); if (s.drag === e) s.drag = null; } },
  },
};
// Cada carga va a un lugar distinto alrededor de donde va el tótem: así no se apilan mientras esperan.
function haulTo(ctx, e, M, isTotem) {
  const far = { adjacent: true, maxNodes: 16000 }; if (!isTotem) for (let k = 0; k < 4; k++) { const a = ((e * 5 + k * 3) % 11) / 11 * Math.PI * 2, x = Math.round(M.at[0] + Math.cos(a) * 6), y = Math.round(M.at[1] + Math.sin(a) * 4.5); if (ctx.grid.passable(x, y) && goTo(ctx, e, x, y, far)) return true; }
  return goTo(ctx, e, M.at[0], M.at[1], far);
}
function campSpotOk(grid, [x, y], r = 4, box = undefined) { let best = null, bd = 1e9; for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const d = Math.hypot(dx, dy); if (d < bd && canHut(grid, x + dx, y + dy, box)) { bd = d; best = [x + dx, y + dy]; } } return best; }
