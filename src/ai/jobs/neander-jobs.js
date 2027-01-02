// Lo que hacen los neandertales (world/neander-folk.js): armar el refugio, tallar la punta de piedra y atarla al palo, asar en el hogar, sentarse alrededor
// del fuego y cuidar al que no puede solo. Cazar cazan como la gente (HuntGame, villager-jobs.js), pero de a varios y sin tirar la lanza.
import { amount, dryIn, meatIn, putAll, richness, roast, serve, takeMeat } from '../../entities/meat.js';
import { DRY_MEATS, RAW_MEATS, rawOf } from '../../data/meats.js';
import { ITEM_NAMES } from '../../world/build.js';
import { taste } from '../diet.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { burst } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { isNeander } from '../../data/races.js?v=919';
import { feel } from '../../world/feelings.js';
import { ate } from '../../world/stress.js';
import { alongside } from '../../world/war-chief.js?v=919';
import { gameAround, hasSpear, hearsOf, leftOn, quarryOf, sparesFor, hurtPrey, felled } from '../../world/hunting.js';
import { nameOf } from '../../world/family.js';
import { bond } from '../../world/social.js';
import { pace, practice } from '../../world/skills.js';
import { SAME } from './alien-jobs.js?v=919';
import { caveScores } from './cave-jobs.js?v=919';
import { loreScores } from './lore-jobs.js?v=919';
import { storeOf } from '../../world/alien-folk.js?v=919';
import { headOf, lessonAll, loreOf, townKnows, tryLore } from '../../world/race-lore.js?v=919';
import { COST, foodOf, meatWant, hearthOf, lacks, neanderTown, needy, carers, tiePart, waiting, workOf } from '../../world/neander-folk.js?v=919';

const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const to = (ctx, e, o, n = 6000) => goTo(ctx, e, ...tileOf(ctx.w.get(o, 'Position')), { adjacent: true, maxNodes: n });
// Al lado del fuego, de costado, para que se vea lo que hace con las manos.
const beside = (ctx, e, o) => { const p = ctx.w.get(e, 'Position'), [x, y] = tileOf(ctx.w.get(o, 'Position')), s = p.x < x ? -1 : 1; for (const [dx, dy] of [[s, 0], [s * 2, 0], [s * 2, 1], [-s, 0], [-s * 2, 0], [-s * 2, 1]]) if (ctx.grid.passable(x + dx, y + dy) && goTo(ctx, e, x + dx, y + dy, { maxNodes: 6000 })) return true; return to(ctx, e, o); };
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const facing = (p, x) => { p.dir = 'side'; p.face = Math.sign(x - p.x) || p.face; };
const doing = (w, type, not, v) => { let n = 0; for (const o of w.query('Person', 'Brain', 'Home')) if (o !== not && (w.get(o, 'Home').village ?? 0) === (v.id ?? 0) && w.get(o, 'Brain').job?.type === type) n++; return n; };
const room = inv => Math.max(0, (inv.cap ?? 8) - total(inv));
const by = (ctx, e, o, r = 2.8) => gap(ctx.w.get(e, 'Position'), ctx.w.get(o, 'Position')) <= r;
const hearth = ctx => ctx.village.storage;
const EATS = [...DRY_MEATS, ...RAW_MEATS, 'berries', 'apple', 'walnut'];
const weak = (w, e) => { const h = w.get(e, 'Health'); return lifeStage(w, e) !== 'adult' || h.hp < h.max * 0.6 || w.has(e, 'Pregnancy'); };

export function neanderScores(ctx, e, S) {
  const { w, tick, village: v } = ctx; if (!neanderTown(v) || (w.get(e, 'Person').race && !isNeander(w, e))) return;   // lo decide el lugar: el neandertal que vive con la gente trabaja como ellos, y la persona que vive con neandertales hace vida de fuego y caza
  const b = w.get(e, 'Brain'), job = b.job?.type, stand = S.Stand ?? 0, chop = S.Chop ?? 0, mine = S.Mine ?? 0;
  for (const k in S) if (S[k] && !SAME.has(k) && k !== 'GazeAlien') S[k] = 0;
  if (stand > 0) { S.Stand = stand; return; }
  if (w.get(e, 'Mood')?.break) return; const H = hearthOf(w, v), store = storeOf(w, v); if (!H || !store) return;
  const n = w.get(e, 'Needs'), hp = w.get(e, 'Health'), m = mindOf(w, e), kid = lifeStage(w, e) === 'young', hour = ctx.clock.hour, people = ctx.villagers ?? 2, cd = b.cooldown ?? {}, can = k => job === k || (tick >= (cd[k] ?? 0) && tick >= (cd['no' + k] ?? 0));
  const food = foodOf(store), wood = countOf(store, 'wood'), hungry = n.hunger < 0.35, safe = !(S.Flee > 0) && !(S.Hide > 0);
  if (food + (H.meat ?? 0) > 1) for (const k of ['Forage', 'PickFruit', 'EatStored']) if (S[k] > 0) S[k] *= (H.meat ?? 0) >= 1 ? 0.35 : k === 'EatStored' ? 1 : 0.55;   // comen sobre todo carne: la fruta queda para cuando no hay, o para el que pasa al lado
  if (safe && can('FireNight')) {
    if (hour >= 18.5 && hour < 22 && n.hunger > 0.1 && n.energy > 0.12 && (H.lit || wood > 0)) { S.FireNight = 0.9; if (H.lit && S.WarmUp > 0) S.WarmUp = 0; }
    else if ((H.meat ?? 0) >= 1 && n.hunger < 0.72) S.FireNight = 1.15 - n.hunger;
  }
  if (kid) return;
  const sick = !hungry && safe && can('NeaCare') ? needy(w, v, e, tick) : null;
  if (job === 'NeaCare') S.NeaCare = 0.8; else if (sick != null && doing(w, 'NeaCare', e, v) < carers(w, v)) S.NeaCare = 0.42 + m.social * 0.4;   // el más compañero va antes
  const site = workOf(w, v), W = site != null ? w.get(site, 'Structure') : null, inv = w.get(e, 'Inventory'), has = W && lacks(W).some(([k]) => countOf(inv, k) > 0);
  if (has && can('BuildShelter')) S.Haul = 0;
  if (W && can('BuildShelter') && (has || waiting(W) > 0 || job === 'BuildShelter' || lacks(W).some(([k]) => countOf(store, k) > 0) && doing(w, 'BuildShelter', e, v) < 2)) S.BuildShelter = hungry ? 0.3 : w.get(e, 'Home')?.hut == null ? 0.75 : 0.5;
  loreScores(ctx, e, S); if (safe) caveScores(ctx, e, S);
  const short = W ? Math.max(0, COST[W.of].wood - (W.got?.wood ?? 0)) : 0, noHide = countOf(store, 'hide') < COST.shelter.hide;
  // cazar: uno se decide, y a los que lo ven salir les dan ganas de ir (de cerca y entre varios es como se animan a lo grande)
  const armed = hasSpear(w, e) || sparesFor(w, e, store) > 0, out = doing(w, 'HuntGame', e, v);
  const want = meatWant(w, e, food + (H.meat ?? 0), people), Q = quarryOf(w, e, tick) ?? (want > 0.25 && job !== 'HuntGame' ? hearsOf(w, e, tick) : null);
  if (job === 'HuntGame') S.HuntGame = Math.max(0.66, want);
  else if (can('HuntGame') && room(w.get(e, 'Inventory')) >= 4 && n.energy > 0.15 && felled(w, e)) S.HuntGame = 0.95;   // la que cayó y falta carnear
  else if (can('HuntGame') && hour > 6 && hour < 18 && armed && hp.hp > hp.max * 0.6 && room(inv) >= 4 && n.energy > 0.4 && Q != null) S.HuntGame = (hurtPrey(w, Q) ? 0.95 : 0.76) * (b.quarry.by != null ? 0.55 + 0.3 * m.bold + 0.25 * m.social : 1) + Math.max(0, want - 0.6) * 1.2;   // la que se les escapó: vuelve por ella
  else if (can('HuntGame') && hour > 6 && hour < 17 && !w.has(e, 'Pregnancy') && hp.hp > hp.max * 0.6 && room(inv) >= 4 && n.energy > 0.3 && out < Math.max(1, Math.ceil(people * 0.6))) {
    const G = (v.sight ??= {}), k = armed ? 'a' : 'n'; if (tick - (G['t' + k] ?? -1e9) > 200) { G['t' + k] = tick; G[k] = gameAround(w, tick, v.center, armed) || !!v.kills?.some(x => leftOn(w, x)); }
    if (G[k]) S.HuntGame = Math.max(want, noHide ? 0.6 : 0) + (out ? 0.06 + m.social * 0.12 + alongside(w, v, e, 'HuntGame') : (m.bold - 0.3) * 0.12);
  }
  const spears = countOf(store, 'spear') + [...w.query('Person', 'Spear', 'Home')].filter(o => (w.get(o, 'Home').village ?? 0) === (v.id ?? 0)).length;
  if (S.HuntGame && n.hunger < 0.4 && !felled(w, e)) S.HuntGame *= 0.2 + n.hunger * 2;   // con la panza vacía no se aguanta una persecución de medio día: primero come algo, lo que haya a mano
  if (can('Knap') && (job === 'Knap' || (spears < Math.ceil(people * 0.8) && wood > 0 && !doing(w, 'Knap', e, v)))) S.Knap = spears < 2 ? 0.66 : 0.38;
  if (can('Knap') && !armed && want > 0.5 && wood > 0 && spears + doing(w, 'Knap', e, v) < people && hp.hp > hp.max * 0.6 && !w.has(e, 'Pregnancy')) S.Knap = Math.max(S.Knap ?? 0, want * (0.8 + 0.3 * m.bold));   // quiere carne y no tiene con qué: se hace la suya, sin esperar a que otro termine
  if (spears < 2 && countOf(store, 'stone') + countOf(store, 'bones') < 1 && mine > 0) S.Mine = Math.min(mine, 0.4);
  if (can('HearthCook') && (job === 'HearthCook' || (hour > ((H.meat ?? 0) < 1 ? 7 : 15.5) && hour < 21 && meatIn(store) + dryIn(store) > 0 && wood > 0 && (H.meat ?? 0) < people && !doing(w, 'HearthCook', e, v)))) S.HearthCook = 0.68;
  if (wood < 6 + short && can('Chop')) S.Chop = Math.max(Math.min(chop, 0.6), job === 'Chop' || doing(w, 'Chop', e, v) < 1 + Math.floor(people / 4) ? (wood < 2 + short ? 0.62 : 0.4) : 0.1);
}

export const NEANDER_JOBS = {
  BuildShelter: {
    label: 'Yendo a buscar ramas y cueros',
    start(ctx, e, job) {
      const { w, village: v } = ctx; job.on = workOf(w, v); job.t = 0; job.ok = false; if (job.on == null) return; const st = w.get(job.on, 'Structure'), inv = w.get(e, 'Inventory'), L = lacks(st).map(l => l[0]);
      if (waiting(st) > 0 || L.some(k => countOf(inv, k))) { job.phase = 'tie'; job.ok = to(ctx, e, job.on); } else if (L.some(k => countOf(storeOf(w, v), k))) { job.phase = 'fetch'; job.ok = to(ctx, e, hearth(ctx)); }
      if (!job.ok) rest(ctx, e, 'BuildShelter', 300);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx; if (!job.ok || w.get(job.on, 'Structure')?.kind !== 'work' || ++job.t > 3000) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const st = w.get(job.on, 'Structure'), inv = w.get(e, 'Inventory'), p = w.get(e, 'Position'), q = w.get(job.on, 'Position');
      if (job.phase === 'fetch') {
        if (!by(ctx, e, hearth(ctx))) return 'FAIL'; const s = storeOf(w, v), L = lacks(st); let got = 0; for (const k of ['wood', 'hide']) if (!L.some(l => l[0] === k)) put(s, k, take(inv, k, countOf(inv, k)));   // lo que ya no hace falta en la obra lo deja
        if (!room(inv)) { rest(ctx, e, 'BuildShelter', 400); return 'FAIL'; } for (const [k, n] of L) { const a = take(s, k, Math.min(room(inv), n - (st.got[k] ?? 0))); if (a) { put(inv, k, a); got += a; } } if (!got) return 'FAIL';
        job.phase = 'tie'; job.label = 'Llevando ramas y cueros'; return to(ctx, e, job.on) ? 'RUNNING' : 'FAIL';
      }
      if (gap(p, q) > 3) return 'FAIL'; facing(p, q.x);
      for (const [k, n] of lacks(st)) { const a = take(inv, k, Math.min(countOf(inv, k), n - (st.got[k] ?? 0))); if (a) st.got[k] = (st.got[k] ?? 0) + a; }
      if (waiting(st) <= 0) return 'DONE'; job.act = 'pat'; job.label = 'Armando un refugio de ramas y cueros';
      st.left ??= Math.round(90 * pace(w, e, 'build')); if (st.left % 28 === 0) burst(q.x + (rng() - 0.5), q.y + 0.3, 'dust', rng); if (--st.left > 0) return 'RUNNING';
      st.left = undefined; practice(ctx, e, 'build', 0.02); if (tiePart(w, grid, v, job.on, e, tick)) { feel(w, e, 'orgullo', 'terminó algo con sus manos', tick, 300); return 'DONE'; } return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; },
  },

  // Saca una punta de una piedra a golpes y la ata a un palo. Sin piedra usa un hueso, y sin nada endurece la punta al fuego.
  Knap: {
    label: 'Yendo a tallar una lanza',
    start(ctx, e, job) { job.t = 0; job.ok = beside(ctx, e, hearth(ctx)); if (!job.ok) rest(ctx, e, 'Knap', 400); },
    step(ctx, e, job) {
      const { w, rng, village: v } = ctx; if (!job.ok || ++job.t > 2500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING'; if (!by(ctx, e, hearth(ctx))) return 'FAIL'; const s = storeOf(w, v), q = w.get(hearth(ctx), 'Position');
      if (!job.has) { if (!take(s, 'wood', 1)) return 'FAIL'; job.tip = take(s, 'stone', 1) ? 'stone' : take(s, 'bones', 1) ? 'bones' : null; job.has = true; job.left = 280; }
      facing(w.get(e, 'Position'), q.x); const knock = job.left > 120; job.act = knock && job.tip === 'stone' ? 'pat' : 'knife'; job.label = knock ? (job.tip === 'stone' ? 'Sacándole lascas a una piedra' : job.tip ? 'Afilando un hueso' : 'Endureciendo una punta al fuego') : job.tip ? (townKnows(v, 'pitch') ? 'Pegando la punta con brea' : 'Atando la punta al palo') : 'Afilando el palo';
      if (knock && job.tip === 'stone' && job.left % 26 === 0) burst(q.x + 0.4, q.y + 0.2, 'stone', rng); if (--job.left > 0) return 'RUNNING';
      put(s, 'spear', 1); job.has = false; practice(ctx, e, 'build', 0.02); tryLore(ctx, e, 'Knap'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.has) { const s = storeOf(ctx.w, ctx.village); if (s) { put(s, 'wood', 1); if (job.tip) put(s, job.tip, 1); } job.has = false; } },
  },

  HearthCook: {
    label: 'Yendo a asar carne',
    start(ctx, e, job) { job.t = 0; job.ok = beside(ctx, e, hearth(ctx)); if (!job.ok) rest(ctx, e, 'HearthCook', 400); },
    step(ctx, e, job) {
      const { w, rng, village: v } = ctx, H = hearthOf(w, v), s = storeOf(w, v); if (!job.ok || !H || ++job.t > 2500) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING'; if (!by(ctx, e, hearth(ctx))) return 'FAIL';
      const q = w.get(hearth(ctx), 'Position'); if (!job.n) { const raw = meatIn(s) > 0; if (!raw && !dryIn(s) || !take(s, 'wood', 1)) return 'FAIL'; job.bag = takeMeat(s, Math.max(2, Math.ceil((ctx.villagers ?? 2) * 0.7)), !raw); job.n = amount(job.bag); job.left = 240; }
      facing(w.get(e, 'Position'), q.x); H.heat = 1; H.lit = true; H.raw = job.n; job.act = 'stir'; job.label = 'Asando carne en el hogar'; if (job.left % 40 === 0) burst(q.x, q.y - 0.4, 'smoke', rng); if (--job.left > 0) return 'RUNNING';
      roast(H, job.bag); job.n = 0; H.raw = 0; practice(ctx, e, 'gather', 0.01); tryLore(ctx, e, 'HearthCook'); return 'DONE';
    },
    end(ctx, e, job) { job.act = null; const H = hearthOf(ctx.w, ctx.village); if (H) H.raw = 0; if (job.n) { const s = storeOf(ctx.w, ctx.village); if (s) putAll(s, job.bag); job.n = 0; } },
  },

  // De noche, alrededor del fuego. Primero comen los chicos, los viejos, los lastimados y la que espera una cría; después uno cuenta o enseña.
  FireNight: {
    label: 'Yendo al fuego',
    start(ctx, e, job) {
      const { w, grid } = ctx, a = hearth(ctx), q = w.get(a, 'Position'), taken = new Set(); job.t = 0; job.ok = false;
      for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'FireNight' && j.seat != null) taken.add(j.seat); }
      for (let k = 0; k < 16; k++) { const s = (k * 5 + e) % 16, x = Math.floor(q.x + Math.cos(s / 8 * Math.PI) * 2.5), y = Math.floor(q.y + 0.4 + Math.sin(s / 8 * Math.PI) * 2), id = y * grid.w + x; if (taken.has(id) || !grid.passable(x, y) || !goTo(ctx, e, x, y, { maxNodes: 4000 })) continue; job.seat = id; job.ok = true; break; }
      if (!job.ok) rest(ctx, e, 'FireNight', 400);
    },
    step(ctx, e, job) {
      const { w, tick, clock, village: v } = ctx, H = hearthOf(w, v); if (!job.ok || !H) return 'FAIL'; if (!arrived(ctx, e)) return ++job.t > 2500 ? 'FAIL' : 'RUNNING'; const n = w.get(e, 'Needs'), night = clock.hour >= 18.5 && clock.hour < 22;
      if (!night && !(job.bite > 0) && !(n.hunger < 0.8 && (H.meat ?? 0) >= 1)) return 'DONE';
      const q = w.get(hearth(ctx), 'Position'), kid = lifeStage(w, e) === 'young'; facing(w.get(e, 'Position'), q.x); n.fun = Math.min(1, (n.fun ?? 1) + 0.001); if (H.lit && n.warm != null) n.warm = Math.min(1, n.warm + 0.002);
      if (!H.lit && night && !kid) { const s = storeOf(w, v); if (take(s, 'wood', 1)) { H.heat = 1; H.lit = true; } }
      const all = [...w.query('Person', 'Brain')].filter(o => w.get(o, 'Brain').job?.type === 'FireNight' && (w.get(o, 'Home')?.village ?? 0) === (v.id ?? 0));
      if (job.bite > 0) { job.act = null; job.label = `Comiendo ${ITEM_NAMES[rawOf(job.cut ?? 'meat')]} asada`; if (--job.bite === 0) { ate(w, e, job.cut ?? 'meat'); n.hunger = Math.min(1, n.hunger + (townKnows(v, 'ember') ? 0.65 : 0.5) * richness(job.cut)); } return 'RUNNING'; }
      if (n.hunger < 0.8 && (H.meat ?? 0) >= 1) {
        const first = !weak(w, e) && n.hunger > 0.25 && all.find(o => o !== e && weak(w, o) && w.get(o, 'Needs').hunger < 0.7 && !(w.get(o, 'Brain').job.bite > 0) && !w.get(o, 'Mover').path.length);
        if (first && H.meat < 2 && (job.wait = (job.wait ?? 0) + 1) < 120) { job.act = null; job.label = `Le deja la carne a ${nameOf(w, first)}`; return 'RUNNING'; }
        job.cut = serve(H, k => taste(w.get(e, 'Brain'), k, 'human')); job.bite = 70; return 'RUNNING';
      }
      const on = tick < (H.until ?? 0); if (H.teller === e && on) { job.act = 'speak'; job.label = `Contando ${H.tale}`; return 'RUNNING'; }
      if (!on && !kid && night && all.length > 1 && tick - (w.get(e, 'Brain').sungAt ?? -1e9) > 500) {
        H.teller = e; H.until = tick + 220; const k = lessonAll(w, v, e, all.filter(o => o !== e), tick); H.tale = k ? `lo que sabe de ${loreOf(v)[k].name}` : v.kills?.length ? 'cómo rodearon a la presa' : headOf(w, v) === e ? 'por dónde van a ir mañana' : 'dónde vio huellas'; tryLore(ctx, e, 'FireNight'); w.get(e, 'Brain').sungAt = tick;
        const d = Math.floor(tick / TPD); if (v.sungDay !== d) { v.sungDay = d; (v.log ??= []).push({ day: d + 1, text: `De noche, alrededor del fuego, ${nameOf(w, e)} contó ${H.tale}` }); } return 'RUNNING';
      }
      job.act = null; job.label = on && H.teller != null ? `Escuchando a ${nameOf(w, H.teller)}` : 'Al lado del fuego, con los suyos'; return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; const H = hearthOf(ctx.w, ctx.village); if (H && job.bite > 0) { roast(H, { [job.cut ?? 'meat']: 1 }); job.bite = 0; } },
  },

  // Al que no puede solo le lleva de comer y le atiende la herida.
  NeaCare: {
    label: 'Yendo a cuidar a uno de los suyos',
    start(ctx, e, job) {
      const { w, tick, village: v } = ctx, o = needy(w, v, e, tick); job.t = 0; job.ok = false; if (o == null) { rest(ctx, e, 'NeaCare', 300); return; } job.who = o;
      const inv = w.get(e, 'Inventory'), hungry = w.get(o, 'Needs').hunger < 0.7, s = storeOf(w, v); job.phase = hungry && !EATS.some(k => countOf(inv, k)) && EATS.some(k => countOf(s, k)) && room(inv) ? 'fetch' : 'go';
      job.label = job.phase === 'fetch' ? `Busca comida para ${nameOf(w, o)}` : `Va a cuidar a ${nameOf(w, o)}`; job.ok = to(ctx, e, job.phase === 'fetch' ? hearth(ctx) : o); if (!job.ok) rest(ctx, e, 'NeaCare', 400);
    },
    step(ctx, e, job) {
      const { w, tick, village: v } = ctx, o = job.who; if (!job.ok || !w.has(o, 'Health') || w.has(o, 'Carcass') || !w.has(o, 'Needs') || ++job.t > 1600 || w.get(o, 'Brain').inside) return 'FAIL'; const inv = w.get(e, 'Inventory'), p = w.get(e, 'Position'), q = w.get(o, 'Position'), m = w.get(e, 'Mover');
      if (job.phase === 'fetch') { if (!arrived(ctx, e)) return 'RUNNING'; const s = storeOf(w, v), k = EATS.find(k => countOf(s, k)); if (!by(ctx, e, hearth(ctx)) || !k) return 'FAIL'; put(inv, k, take(s, k, Math.min(2, room(inv)))); job.phase = 'go'; job.label = `Va a cuidar a ${nameOf(w, o)}`; }
      if (gap(p, q) > 1.6) { if (!m.path.length || tick % 60 === 0) if (!goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 4000 })) return 'FAIL'; return 'RUNNING'; }
      m.path.length = 0; facing(p, q.x); const N = w.get(o, 'Needs'), H = w.get(o, 'Health'), k = EATS.find(k => countOf(inv, k)); job.left ??= 130; job.act = 'pat'; job.label = H.hp < H.max * 0.7 ? `Atendiendo la herida de ${nameOf(w, o)}` : `Cuidando a ${nameOf(w, o)}`;
      if (k && N.hunger < 0.8 && job.left % 45 === 0) { take(inv, k, 1); N.hunger = Math.min(1, N.hunger + 0.3); job.label = `Le da de comer a ${nameOf(w, o)}`; }
      if (H.hp > 0 && H.hp < H.max) H.hp = Math.min(H.max, H.hp + H.max * 0.0012); if (--job.left > 0) return 'RUNNING';
      const b = w.get(e, 'Brain'); b.cared = (b.cared ?? 0) + 1; w.get(o, 'Brain').tendedAt = tick; const s = w.get(o, 'Sick'); if (s && s.kind !== 'zombie') s.treatedUntil = Math.max(s.treatedUntil ?? 0, tick + TPD * 0.8);   // le bajan la fiebre, le dan agua y lo abrigan: cuenta como que lo atendieron
      bond(w, o, e, 0.12); bond(w, e, o, 0.05); feel(w, o, 'alegria', `${nameOf(w, e)} se quedó a cuidarlo`, tick, 300); const E = (ctx.grid.eth ??= {}); E.neanderCuida = (E.neanderCuida ?? 0) + 1; return 'DONE';
    },
    end(ctx, e, job) { job.act = null; },
  },
};
