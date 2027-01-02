// Lo que hacen los aliens (world/alien-folk.js): dar forma a la tierra con luz, cuidar la cúpula de hongos, mirar a los demás seres, contarse el día alrededor de la
// antena, criar y espantar con un destello. Y lo que hace la gente la primera vez que ve a uno (GazeAlien).
import { findPath } from '../pathfinding.js';
import { tileOf, threatNear } from '../senses.js';
import { mindOf } from '../mind.js';
import { stands } from '../own-way.js?v=943';
import { TICKS_PER_DAY } from '../../core/time.js';
import { burst } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { isAlien } from '../../data/races.js?v=943';
import { nearestWater } from '../../world/lakes.js';
import { feel } from '../../world/feelings.js';
import { nameOf } from '../../world/family.js';
import { headOf, heart, lessonAll, loreOf, townKnows, tryLore, uncarved } from '../../world/race-lore.js?v=943';
import { TOWN_LABEL } from '../../data/race-town.js?v=943';
import { loreScores } from './lore-jobs.js?v=943';
import { TURN, alienTown, antennaOf, bedSpot, babyNeeds, canFlash, count, cradlesOf, domesOf, flash, freshNote, heavy, isWide, jobAt, scopeOf, spireOf, meltPart, podsOf, ripeIn, siteOf, storeOf, takeNote, tell, TRIP, WATER_MAX, YIELD } from '../../world/alien-folk.js?v=943';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const to = (ctx, e, o, n = 4000) => goTo(ctx, e, ...tileOf(ctx.w.get(o, 'Position')), { adjacent: true, maxNodes: n });
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const facing = (p, x) => { p.dir = 'side'; p.face = Math.sign(x - p.x) || p.face; };
const reach = st => (isWide(st) ? 5.2 : 2.6);                               // desde cuán cerca trabajan: la torre es ancha
const sideOf = st => (!st.plants || !st.spire ? null : [0, 1].map(s => [s, st.plants.slice(s * 3, s * 3 + 3)]));   // en la torre, los hongos están en dos jardines: tres y tres
const ripeSide = st => { const L = sideOf(st); return L && L.map(([s, P]) => [s, P.filter(g => g >= 1).length]).sort((a, b) => b[1] - a[1])[0][0]; };
const toBed = (ctx, e, h, side) => { const s = bedSpot(ctx.w, ctx.grid, h, side); return s != null && goTo(ctx, e, s[0], s[1], { maxNodes: 8000 }) || to(ctx, e, h, 8000); };
const lookBed = (p, q, st, side) => facing(p, q.x + (st.spire ? (side ? 2.6 : -2.6) : 0));
const busy = (w, type, not, on) => { let n = 0; for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== not && j?.type === type && (on == null || j.on === on)) n++; } return n; };

// Lo que siguen haciendo igual que cualquiera. Discutir, pelearse con un vecino o separar a dos también es de cualquiera. Todo lo demás (talar, cazar, domar, comerciar) no es de ellos.
export const SAME = new Set(['EatDead', 'DarkDeed', 'RunForHelp', 'HideHome', 'TurnIn', 'CoverFor', 'EatStored', 'StockHome', 'Forage', 'PickFruit', 'Haul', 'Rest', 'Sleep', 'DrinkWater', 'Bathe', 'Leisure', 'WarmUp', 'Flee', 'FleeFire', 'Hide', 'Evacuate', 'Rescue', 'Retreat', 'Wander', 'Follow', 'Mate', 'Hold', 'SickBed',
  'TreatPatient', 'Breakdown', 'Mourn', 'Bury', 'Farewell', 'SeeDead', 'SeekKin', 'MeetRisen', 'GazeRisen', 'Comfort', 'BringFood', 'MakeUp', 'Pray', 'Offer', 'Rite', 'RaiseAltar', 'Feast', 'Topple', 'Dazed', 'ShipDazed', 'WatchShip', 'PetPat', 'Extinguish', 'Mend', 'FollowLuck', 'Heed', 'Carried', 'Brawl', 'PartFight', 'Filch']);
export function alienScores(ctx, e, S) {
  const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), job = b.job?.type;
  if (!isAlien(w, e)) {                                                    // los enanos también: es la primera vez que ven a uno
    const s = b.sawStar; if (s && s.st !== 'nada' && !s.over && tick - s.at < 420 && !(S.Flee > 0 || S.FleeFire > 0)) S.GazeAlien = s.st === 'run' ? 1.6 : 1.25;
    return;
  }
  const stand = S.Stand ?? 0; for (const k in S) if (S[k] && !SAME.has(k)) S[k] = 0;
  if (!alienTown(v)) return;
  const n = w.get(e, 'Needs'), kid = lifeStage(w, e) === 'young', store = storeOf(w, v), food = countOf(store, 'glow'), hungry = n.hunger < 0.35, hour = ctx.clock.hour, cd = b.cooldown ?? {}, can = k => job === k || (tick >= (cd[k] ?? 0) && tick >= (cd['no' + k] ?? 0));
  if (S.WarmUp > 0) S.WarmUp = 0;                                          // en su vaina no hace frío: se calienta durmiendo
  const people = ctx.villagers ?? 2, domes = domesOf(w, v);
  if (food > 0 || domes.length) { if (S.Forage > 0) S.Forage = food < people ? (hungry && !food ? S.Forage : 0.3) : 0; if (S.PickFruit > 0 && food >= people && !w.get(e, 'Brain').pickFungi) S.PickFruit = 0; }   // mientras la cúpula no dé, prueban las bayas de este mundo
  const t = !b.asleep && canFlash(b, tick, townKnows(v, 'store')) ? threatNear(w, e) : null, d = t ? t.d ?? gap(w.get(t.e ?? t, 'Position') ?? { x: 1e9, y: 0 }, w.get(e, 'Position')) : 99;
  if (d < 4.5 || job === 'Flash') { S.Flash = 3.4; return; }
  if (stands(w, e, stand)) { S.Stand = stand; return; }                    // sin destello a mano, el de carácter fuerte pelea (ai/own-way.js)
  const night = hour >= 19.3 && hour < 22, ant = antennaOf(w, v);
  if (ant != null && night && can('Ring') && n.hunger > 0.15) S.Ring = 0.85;
  if (kid) { if (can('Observe')) S.Observe = 0.3; return; }
  const cr = cradlesOf(w, v).find(c => babyNeeds(w.get(c, 'Structure')) && !busy(w, 'CradleCare', e, c)); if (job === 'CradleCare') S.CradleCare = 0.9; else if (cr != null && can('CradleCare')) { const B = w.get(cr, 'Structure').baby; S.CradleCare = B.mother === e || B.father === e ? 0.88 : 0.55; }
  if (siteOf(w, v) != null && can('Meld')) S.Meld = hungry ? 0.3 : w.get(e, 'Home')?.hut == null ? 0.9 : job === 'Meld' || busy(w, 'Meld', e) < 2 ? 0.5 + (v.aim ? heart(w, v, e) : 0) : 0.22;   // con techo para todos alcanza con dos: los demás salen a mirar
  if (domes.length && can('TendDome')) {
    const ripe = domes.some(h => ripeIn(w.get(h, 'Structure')) > 0 && !busy(w, 'TendDome', e, h)), dry = domes.some(h => (w.get(h, 'Structure').water ?? 0) < 1.5 && !busy(w, 'TendDome', e, h));
    if (job === 'TendDome') S.TendDome = 0.75; else if (ripe) S.TendDome = food < people * 2 ? 0.8 : food < people * 10 ? 0.5 : 0.2; else if (dry) S.TendDome = 0.7;
  }
  loreScores(ctx, e, S, ant);
  if (scopeOf(w, v) != null && !(hour >= 19.3 && hour < 22) && can('Scan') && (job === 'Scan' || !busy(w, 'Scan', e))) S.Scan = 0.26 + 0.2 * mindOf(w, e).curious;
  if (job === 'Scan' && b.job.map) S.Scan = 1.2; else if (hour >= 20 && hour < 21.5 && can('Scan') && !b.asleep && n.hunger > 0.15 && b.job?.act !== 'speak' && !busy(w, 'Scan', e)) { const T = spireOf(w, v); if (T != null && w.get(T, 'Structure').spire > 2 && gap(w.get(e, 'Position'), w.get(T, 'Position')) < 13) S.Scan = 1.2 + 0.3 * mindOf(w, e).curious; }   // de a uno, los que están cerca dejan la ronda un rato y van a buscar su mundo en el cielo del piso. Tiene que ganarle a la ronda con su inercia (utility.js), y el que ya salió termina antes de dormir (bedtime.js)
  if (can('Observe')) S.Observe = 0.24 + 0.16 * mindOf(w, e).curious;     // cuando no hace falta otra cosa, miran: para eso vinieron
}

export const ALIEN_JOBS = {
  Meld: {
    label: 'Dándole forma a la tierra con luz',
    start(ctx, e, job) { const { w } = ctx; job.on = siteOf(w, ctx.village); job.t = 0; job.clay = 0; const U = job.on != null ? jobAt(w.get(job.on, 'Structure')) : null; job.ok = !!U && (heavy(U.of) ? goClay(ctx, e, job) : to(ctx, e, job.on)); if (!job.ok) rest(ctx, e, 'Meld', 300); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 3000) return 'FAIL';
      const st = w.get(job.on, 'Structure'), U = jobAt(st); if (!U) return 'DONE'; if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), light = townKnows(ctx.village, 'hum');
      if (job.dig) {                                                       // para lo grande, primero derriten tierra a unos pasos y la llevan flotando
        facing(p, job.dig[0]); job.act = 'beam'; job.label = 'Derritiendo tierra para la obra'; job.left ??= 70; if (job.left % 14 === 0) burst(p.x + p.face * 0.8, p.y, 'spark', rng); if (--job.left > 0) return 'RUNNING';
        job.left = null; job.act = null; job.dig = null; job.clay = 2; job.side = U.of === 'spire2' ? U.parts % 2 : null; job.label = 'Llevando tierra derretida por el aire'; return (job.side == null ? to(ctx, e, job.on, 8000) : toBed(ctx, e, job.on, job.side)) ? 'RUNNING' : 'FAIL';
      }
      if (gap(p, q) > reach(st)) return 'FAIL';
      facing(p, q.x + (job.side == null ? 0 : job.side ? 2.6 : -2.6)); job.act = 'beam'; job.label = `Dándole forma a ${{ pod: 'una vaina', dome: 'una cúpula', antenna: 'la antena', cradle: 'una cuna', scope: 'el observatorio', bigpod: 'una vaina grande', pod2: 'una vaina grande', spire1: 'la torre', spire2: 'los jardines de la torre', spire3: 'la ciudad', skycity: 'la ciudad', ...TOWN_LABEL.alien }[U.of]} con luz`;
      job.left ??= Math.round((110 + rng() * 40) * (light ? 0.5 : 1)); if (job.left % 18 === 0) burst(q.x + (job.side == null ? 0 : job.side ? 2.6 : -2.6) + (rng() - 0.5) * 1.6, q.y - 0.2, 'spark', rng);
      if (--job.left > 0) return 'RUNNING';
      job.left = null; job.act = null; count(w, e, 'made'); tryLore(ctx, e, 'Meld'); if (meltPart(w, grid, ctx.village, job.on, e, tick)) { feel(w, e, 'orgullo', 'terminó algo con sus manos', tick, 300); return 'DONE'; }
      if (heavy(U.of) && --job.clay <= 0) { job.t = 0; return goClay(ctx, e, job) ? 'RUNNING' : 'FAIL'; }
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.clay = 0; },
  },

  TendDome: {
    label: 'Cuidando los hongos de luz',
    start(ctx, e, job) {
      const { w, grid } = ctx, v = ctx.village, L = domesOf(w, v).filter(h => !busy(w, 'TendDome', e, h)), S = h => w.get(h, 'Structure'); job.t = 0;
      const ripe = L.filter(h => ripeIn(S(h)) > 0).sort((a, b) => ripeIn(S(b)) - ripeIn(S(a)))[0], dry = L.filter(h => (S(h).water ?? 0) < WATER_MAX - TRIP).sort((a, b) => S(a).water - S(b).water)[0];
      const thirsty = dry != null && S(dry).water < 0.4 && countOf(storeOf(w, v), 'glow') > 0;
      if (ripe != null && !thirsty) { job.on = ripe; job.phase = 'pick'; job.side = ripeSide(S(ripe)); job.label = job.side == null ? 'Yendo a cosechar hongos de luz' : 'Yendo a los jardines a cosechar'; job.ok = job.side == null ? to(ctx, e, ripe) : toBed(ctx, e, ripe, job.side); }
      else if (dry != null) {
        job.on = dry; job.phase = 'fetch'; const p = w.get(e, 'Position'), q = nearestWater(grid, Math.floor(p.x), Math.floor(p.y), 60);
        job.ok = q != null && gap({ x: q[0], y: q[1] }, w.get(dry, 'Position')) < 26 && goTo(ctx, e, q[0], q[1], { maxNodes: 8000 }); job.label = 'Yendo a buscar agua para los hongos'; job.lot = TRIP;
        if (!job.ok) { const pod = podsOf(w, v)[0]; job.lot = 1.5; job.dew = true; job.label = 'Yendo a juntar el rocío de la vaina'; job.ok = pod != null && to(ctx, e, pod); }   // sin lago cerca: la vaina condensa el agua del aire
      } else job.ok = false;
      if (!job.ok) rest(ctx, e, 'TendDome', 300);
    },
    step(ctx, e, job) {
      const { w, rng } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 4000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const st = w.get(job.on, 'Structure'), q = w.get(job.on, 'Position'), p = w.get(e, 'Position'), store = storeOf(w, ctx.village);
      if (job.phase === 'fetch') {
        job.label = job.dew ? 'Juntando el rocío de la vaina' : 'Juntando agua en una esfera'; job.act = 'beam'; p.dir = 'side'; job.left ??= 60; if (--job.left > 0) return 'RUNNING';
        job.left = null; job.act = null; job.orb = true; job.phase = 'pour'; if (st.spire && st.plants) job.side = w.get(e, 'Position').x > q.x ? 1 : 0; job.label = `Llevando una esfera de agua a ${job.side == null ? 'la cúpula' : 'los jardines'}`; return (job.side == null ? to(ctx, e, job.on, 8000) : toBed(ctx, e, job.on, job.side)) ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'pour') {
        if (gap(p, q) > reach(st)) return 'FAIL'; lookBed(p, q, st, job.side); job.orb = false; job.act = 'beam'; job.label = 'Regando los hongos de luz'; job.left ??= 40; if (--job.left > 0) return 'RUNNING';
        { const B = w.get(e, 'Brain'), big = B.gear?.k === 'esfera'; st.water = Math.min(WATER_MAX, (st.water ?? 0) + job.lot * (big ? 2 : 1)); if (big && --B.gear.left <= 0) B.gear = undefined; }   // con la esfera grande trae el doble, hasta que se raja
        burst(job.side == null ? q.x : q.x + (job.side ? 2.6 : -2.6), q.y - 0.3, 'splash', rng); tryLore(ctx, e, 'TendDome'); return 'DONE';
      }
      if (job.phase === 'pick') {
        if (gap(p, q) > reach(st)) return 'FAIL'; const lot = YIELD + (townKnows(ctx.village, 'spores') ? 1 : 0); lookBed(p, q, st, job.side); job.act = 'beam'; job.label = 'Cosechando hongos de luz'; job.left ??= 26; if (--job.left > 0) return 'RUNNING';
        job.left = null; const inv = w.get(e, 'Inventory'), i = st.plants.findIndex((g, k) => g >= 1 && (job.side == null || (k > 2 ? 1 : 0) === job.side));
        if (i >= 0 && total(inv) + lot <= inv.cap) { put(inv, 'glow', lot); st.plants[i] = 0.05; if (ripeIn(st) > 0 && total(inv) + lot <= inv.cap) { const o = ripeSide(st); if (o != null && !st.plants.some((g, k) => g >= 1 && (k > 2 ? 1 : 0) === job.side)) { job.act = null; job.side = o; job.label = 'Yendo al otro jardín'; return toBed(ctx, e, job.on, o) ? 'RUNNING' : 'FAIL'; } return 'RUNNING'; } }   // queda el pie, y vuelve a crecer
        job.act = null; if (!countOf(inv, 'glow')) return 'FAIL'; job.phase = 'store'; job.label = 'Llevando hongos de luz a la cápsula'; return to(ctx, e, w.get(e, 'Home').storage) ? 'RUNNING' : 'FAIL';
      }
      const inv = w.get(e, 'Inventory'); put(store, 'glow', take(inv, 'glow', countOf(inv, 'glow'))); tryLore(ctx, e, 'TendDome'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; job.orb = false; },
  },

  // Sigue a un animal o a una persona a unos pasos, sin que la molesten sus luces, y anota lo que estaba haciendo.
  Observe: {
    label: 'Mirando este mundo',
    start(ctx, e, job) {
      const { w, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), c = ctx.village?.center, last = new Set((b.notes ?? []).slice(-4).map(n => n.id)), kid = lifeStage(w, e) === 'young'; let best = null, bs = 0; job.t = 0;
      for (const o of w.query('Species', 'Brain', 'Position', 'Health')) {
        if (o === e || isAlien(w, o)) continue; const q = w.get(o, 'Position'), B = w.get(o, 'Brain'), d = gap(p, q); if (d > (kid ? 9 : 26) || B.inside || B.inDen || B.mad?.z || (c && Math.hypot(q.x - c[0], q.y - c[1]) > 40)) continue;
        const id = w.get(o, 'Species').id, wild = ['wolf', 'bear', 'lion'].includes(id), s = (last.has(id) ? 0.35 : 1) * (wild ? 0.25 + 0.5 * mindOf(w, e).bold : 1) * (0.5 + rng()) / (6 + d); if (s > bs) { bs = s; best = o; }
      }
      if (best == null) { rest(ctx, e, 'Observe', 500); job.ok = false; return; }
      job.ok = true; job.who = best; job.far = ['wolf', 'bear', 'lion'].includes(w.get(best, 'Species').id) ? 6 : 3.4; job.watch = 0; near(ctx, e, job);
    },
    step(ctx, e, job) {
      const { w, tick } = ctx; if (!job.ok || !w.has(job.who, 'Health') || ++job.t > 1500) return job.note ? 'DONE' : 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(job.who, 'Position'), d = gap(p, q), name = job.name ??= w.has(job.who, 'Person') ? nameOf(w, job.who) : null, B = w.get(job.who, 'Brain'); if (B.inside || B.inDen) return job.note ? 'DONE' : 'FAIL';
      if (!arrived(ctx, e) && d > job.far) { if (tick % 60 === 0) near(ctx, e, job); return 'RUNNING'; }
      if (d > job.far + 2.5) { if (tick % 20 === 0 && !near(ctx, e, job)) return 'FAIL'; return 'RUNNING'; }
      w.get(e, 'Mover').path.length = 0; p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1;
      job.label = name ? `Mirando qué hace ${name}` : 'Mirando a un animal y anotando';
      if (++job.watch === 90) { job.note = takeNote(w, e, job.who, tick); const n = w.get(e, 'Needs'); n.fun = Math.min(1, (n.fun ?? 1) + 0.12); if (!job.note) return 'FAIL'; feel(w, e, 'curioso', 'aprendió algo de este mundo', tick, 200); tryLore(ctx, e, 'Observe'); }
      return job.watch > 190 ? (rest(ctx, e, 'Observe', 200 + Math.floor(ctx.rng() * 300)), 'DONE') : 'RUNNING';
    },
    end() {},
  },

  // De noche, en ronda. Habla uno por vez: sus antenas pasan por los colores de lo que vio, y los demás contestan con los suyos.
  Ring: {
    label: 'Yendo a la antena',
    start(ctx, e, job) {
      const { w, grid } = ctx, a = antennaOf(w, ctx.village); job.on = a; job.t = 0; job.ok = false; if (a == null) return;
      const q = w.get(a, 'Position'), taken = new Set(); for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'Ring' && j.seat != null) taken.add(j.seat); }
      for (let k = 0; k < 16; k++) { const s = (k * 5 + e) % 16, x = Math.floor(q.x + Math.cos(s / 16 * 2 * Math.PI) * 3), y = Math.floor(q.y + 0.4 + Math.sin(s / 16 * 2 * Math.PI) * 2.3), id = y * grid.w + x; if (taken.has(id) || !grid.passable(x, y) || !goTo(ctx, e, x, y, { maxNodes: 4000 })) continue; job.seat = id; job.ok = true; break; }
      if (!job.ok) rest(ctx, e, 'Ring', 400);
    },
    step(ctx, e, job) {
      const { w, tick, clock } = ctx; if (!job.ok || !w.has(job.on, 'Structure')) return 'FAIL'; if (!arrived(ctx, e)) return ++job.t > 2500 ? 'FAIL' : 'RUNNING';
      if (clock.hour >= 22 || clock.hour < 19) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), n = w.get(e, 'Needs'); facing(p, q.x); n.fun = Math.min(1, (n.fun ?? 1) + 0.0012); job.label = job.lead ? (job.about ? `Contando con luces ${job.about}` : 'Contando con luces lo que vio') : 'Mirando las luces de los suyos alrededor de la antena';
      const st = w.get(job.on, 'Structure');
      if (st.speaker === e && tick < st.until && tick >= st.until - TURN) { job.lead = true; job.act = 'speak'; return 'RUNNING'; }
      job.lead = false; job.act = null;
      const b = w.get(e, 'Brain'), v = ctx.village, keep = townKnows(v, 'store') && uncarved(v).find(k => b.lore?.[k]), wise = b.lore && tick - (b.star?.taughtAt ?? -1e9) > TURN * 2;
      if (!(tick < st.until && tick >= st.until - TURN) && (freshNote(b) || keep || wise)) {   // nadie habla: le toca
        const ears = []; for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'Ring' && j.on === job.on && !w.get(o, 'Mover').path.length) ears.push(o); }
        let k = null; if (wise && (headOf(w, v) === e || !freshNote(b) || ctx.rng() < 0.5)) { (b.star ??= {}).taughtAt = tick; k = lessonAll(w, v, e, ears, tick, 0.6); }
        if (k == null && keep) { v.lore[keep].carved = 1; k = keep; (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${nameOf(w, e)} dejó guardado en la antena ${loreOf(v)[keep].name}: ya no se pierde` }); }
        if (k != null) { job.about = loreOf(v)[k].name; st.about = job.about; } else if (freshNote(b)) { job.about = null; st.about = null; tell(w, v, e, ears, tick); } else return 'RUNNING';
        st.speaker = e; st.until = tick + TURN; tryLore(ctx, e, 'Ring');
      }
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.lead = false; },
  },

  CradleCare: {
    label: 'Yendo a la cuna',
    start(ctx, e, job) { const { w } = ctx; job.on = cradlesOf(w, ctx.village).find(c => babyNeeds(w.get(c, 'Structure')) && !busy(w, 'CradleCare', e, c)); job.t = 0; job.ok = job.on != null && to(ctx, e, job.on); if (!job.ok) rest(ctx, e, 'CradleCare', 300); },
    step(ctx, e, job) {
      const { w, tick } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 3000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const B = w.get(job.on, 'Structure').baby, p = w.get(e, 'Position'), q = w.get(job.on, 'Position'); if (!B) return 'DONE'; if (gap(p, q) > 2.6) return 'FAIL';
      facing(p, q.x); job.act = 'beam'; job.label = 'Dándole luz a la cría de la cuna'; B.glow = Math.min(1, B.glow + 0.006); if (B.glow < 1) return 'RUNNING';
      feel(w, e, 'amor', 'le dio de su luz a la cría', tick, 300); count(w, e, 'fed'); tryLore(ctx, e, 'CradleCare'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },

  // Desde el observatorio: de día sigue de lejos a cualquiera, sin que se entere, y lo anota; de noche mira el cielo.
  Scan: {
    label: 'Yendo al observatorio',
    start(ctx, e, job) { const { w } = ctx; job.t = 0;
      const h = ctx.clock.hour, T = spireOf(w, ctx.village), q = T != null && w.get(T, 'Structure').spire > 2 && (h < 6 || h >= 19) ? w.get(T, 'Position') : null;   // con la ciudad hecha, de noche también lo buscan en el cielo del piso
      if (q && goTo(ctx, e, Math.floor(q.x) + (ctx.rng() < 0.5 ? 1 : -1), Math.floor(q.y) + 1, { maxNodes: 6000 })) { job.on = T; job.map = 1; job.ok = true; job.label = 'Yendo al cielo dibujado en el piso'; return; }
      job.on = scopeOf(w, ctx.village); job.ok = job.on != null && to(ctx, e, job.on); if (!job.ok) rest(ctx, e, 'Scan', 400); },
    step(ctx, e, job) {
      const { w, tick, rng, clock } = ctx; if (!job.ok || !w.has(job.on, 'Structure') || ++job.t > 2500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(job.on, 'Position'), n = w.get(e, 'Needs'); if (gap(p, q) > 2.6) return 'FAIL'; if (job.map) p.dir = 'down'; else { facing(p, q.x); job.act = 'beam'; } job.night = clock.hour < 6 || clock.hour >= 19; w.get(job.on, 'Structure').eye = tick;
      job.label = job.map ? 'Buscando su mundo entre las estrellas del piso' : job.night ? 'Mirando las estrellas' : 'Mirando lejos por el ojo grande'; n.fun = Math.min(1, (n.fun ?? 1) + 0.0006); job.left ??= job.map ? 110 : 240; if (--job.left > 0) return 'RUNNING';
      if (!job.night && !job.map) { const F = [...w.query('Species', 'Brain', 'Position', 'Health')].filter(o => { if (isAlien(w, o) || w.has(o, 'Carcass')) return false; const a = w.get(o, 'Position'), B = w.get(o, 'Brain'), d = gap(a, q); return d > 8 && d < 60 && !B.inside && !B.inDen; }); if (F.length) job.note = takeNote(w, e, F[Math.floor(rng() * F.length)], tick); }
      feel(w, e, 'curioso', job.night ? 'miró las estrellas' : 'vio algo muy lejos', tick, 200); tryLore(ctx, e, 'Scan'); tryLore(ctx, e, 'Observe'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; rest(ctx, e, 'Scan', Math.round(TICKS_PER_DAY * 0.08)); },
  },

  Flash: {
    label: '¡Suelta un destello para espantarlo!',
    start(ctx, e, job) { ctx.w.get(e, 'Mover').path.length = 0; job.left = 16; },
    step(ctx, e, job) {
      if (--job.left === 10) { flash(ctx.w, ctx.grid, e, ctx.tick); feel(ctx.w, e, 'miedo', 'algo se le vino encima', ctx.tick, 200); }
      return job.left > 0 ? 'RUNNING' : 'DONE';
    },
    end() {},
  },

  // La gente, la primera vez que ve a uno.
  GazeAlien: {
    label: 'Mirando a alguien de otro mundo',
    start(ctx, e, job) {
      const { w } = ctx, s = w.get(e, 'Brain').sawStar, hut = w.get(e, 'Home')?.hut ?? w.get(e, 'Home')?.storage; job.t = 0; job.run = s.st === 'run';
      if (job.run) { job.ok = hut != null && w.has(hut, 'Position') && to(ctx, e, hut); w.get(e, 'Mover').run = job.ok; job.label = s.race === 'elf' ? 'Vuelve a su casa: vio a un elfo' : s.race === 'orc' ? 'Vuelve a su casa: vio a un orco' : s.race === 'neander' ? 'Vuelve a su casa: vio a un neandertal' : s.race === 'dwarf' ? 'Vuelve a su casa: vio a un enano' : 'Vuelve a su casa: vio a alguien de otro mundo'; }
      else job.ok = w.has(s.e, 'Position') && (gap(w.get(e, 'Position'), w.get(s.e, 'Position')) < 3 || to(ctx, e, s.e, 1500));
    },
    step(ctx, e, job) {
      const { w } = ctx, s = w.get(e, 'Brain').sawStar; if (!s) return 'DONE'; if (!job.ok) { s.over = 1; return 'DONE'; }
      if (job.run) { if (!arrived(ctx, e) && ++job.t < 900) return 'RUNNING'; s.over = 1; return 'DONE'; }
      if (!w.has(s.e, 'Position') || !w.has(s.e, 'Health')) { s.over = 1; return 'DONE'; }
      const p = w.get(e, 'Position'), q = w.get(s.e, 'Position'); if (gap(p, q) > 2.6 && !arrived(ctx, e) && ++job.t < 400) return 'RUNNING';
      w.get(e, 'Mover').path.length = 0; facing(p, q.x); job.act = s.st === 'greet' ? 'speak' : null; job.label = s.race === 'elf' ? (s.st === 'greet' ? 'Saludando a un elfo' : 'Mirando a un elfo') : s.race === 'orc' ? (s.st === 'greet' ? 'Saludando a un orco' : 'Mirando a un orco') : s.race === 'neander' ? (s.st === 'greet' ? 'Saludando a un neandertal' : 'Mirando a un neandertal') : s.race === 'dwarf' ? (s.st === 'greet' ? 'Saludando a un enano' : 'Mirando a un enano') : s.st === 'greet' ? 'Saludando a alguien de otro mundo' : 'Mirando a alguien de otro mundo';
      if ((job.look = (job.look ?? 0) + 1) < 160) return 'RUNNING'; s.over = 1; return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.run) ctx.w.get(e, 'Mover').run = false; },
  },
};
// Adónde va a derretir la tierra que le falta a una obra grande: suelo libre a unos pasos, que no sea de nadie.
function goClay(ctx, e, job) {
  const { w, grid, rng } = ctx, q = w.get(job.on, 'Position');
  for (let k = 0; k < 14; k++) {
    const a = rng() * Math.PI * 2, r = 5.5 + rng() * 3, x = Math.floor(q.x + Math.cos(a) * r), y = Math.floor(q.y + Math.sin(a) * r), i = y * grid.w + x;
    if (!grid.inside(x, y) || !grid.passable(x, y) || grid.farm[i] || grid.built[i] || grid.tree[i] || grid.bush[i] || !goTo(ctx, e, x, y, { maxNodes: 5000 })) continue;
    job.dig = [x + (rng() < 0.5 ? -1 : 2), y]; job.left = null; job.label = 'Yendo a buscar tierra para la obra'; return true;
  }
  return false;
}
// Hasta unos pasos de donde está el otro, por el lado por el que ya viene.
function near(ctx, e, job) {
  const { w, grid, rng } = ctx, p = w.get(e, 'Position'), q = w.get(job.who, 'Position'), d = gap(p, q); if (d <= job.far) return true;
  const k = job.far * 0.85 / d, at = grid.nearbyTile(rng, Math.floor(q.x + (p.x - q.x) * k), Math.floor(q.y + (p.y - q.y) * k), 2); return !!at && goTo(ctx, e, at[0], at[1], { maxNodes: 2500 });
}
