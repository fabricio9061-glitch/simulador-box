// Lo que hace la gente de la isla de hielo (world/ice-folk.js): levantar el iglú bloque por bloque, cazar focas arrastrándose o esperándolas en el
// borde, juntar los troncos que trae el mar y cuidar la lámpara de grasa.
import { meatIn } from '../../entities/meat.js';
import { deposit } from '../../world/economy.js?v=937';
import { onesOf } from '../../world/kinds.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { floatText as fxText, burst } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { practice, pace, skill } from '../../world/skills.js';
import { hasSpear, SPEAR_USES } from '../../world/hunting.js';
import { hasKnife, hasTackle, gearUp, wearKnife } from '../../world/bow.js?v=937';
import { toss, tossLands, pickUp } from '../../world/spear.js?v=937';
import { nameOf } from '../../world/family.js';
import { die, mindOfC } from '../../world/critter-mind.js';
import { isleAt, isleTile } from '../../world/ice-isle.js';
import { dangerAt } from '../mind.js';
import { seaAt, seaBy } from '../../world/cold-shore.js';
import { sealScare, sealAshore } from '../../world/seals.js';
import { iceTown, knows, openIgloo, igloosOf, storeOf, layBlock, iglooDone, sealFor, edgeBy, logsAshore, sealsToSpare, LAMP_FULL } from '../../world/ice-folk.js?v=937';

import { ashoreScores, boatScores } from './ice-boat-jobs.js?v=937';

const REACH = 4.2;                                         // el arpón va liviano, atado y con un palo que alarga el brazo: llega bastante más que la lanza de caza
const floatText = (x, y, text, color) => fxText(x, y, text, color, 'people');
const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const log = (ctx, text) => { const v = ctx.village; if (v) (v.log ??= []).push({ day: Math.floor(ctx.tick / TICKS_PER_DAY) + 1, text }); };
const doing = (w, type, not) => { let n = 0; for (const e of w.query('Person', 'Brain')) if (e !== not && w.get(e, 'Brain').job?.type === type) n++; return n; };

// ---- las ganas ----
const BARE = ['PlantOrchard', 'Forage', 'PickFruit', 'Farm', 'Manure', 'Chop', 'Mine', 'MineIron', 'MineGold', 'MineObsidian', 'MineCoal', 'DigClay', 'Uproot', 'Honey'];
export function iceScores(ctx, e, S) {
  const { w, grid, village: v, tick } = ctx; if (!iceTown(grid, v) || lifeStage(w, e) === 'young') return;
  if (ashoreScores(ctx, e, S)) return;                                     // cruzó en el bote y está juntando cosas en la costa
  const p = w.get(e, 'Position'); if (!isleAt(grid, p.x, p.y)) return;
  boatScores(ctx, e, S);
  const job = w.get(e, 'Brain').job?.type, n = w.get(e, 'Needs'), home = w.get(e, 'Home'), store = storeOf(w, v), inv = w.get(e, 'Inventory'), hungry = n.hunger < 0.35, site = openIgloo(w, v);
  const cd = w.get(e, 'Brain').cooldown ?? {}, can = k => job === k || (tick >= (cd[k] ?? 0) && tick >= (cd['no' + k] ?? 0));   // si recién no pudo, no insiste enseguida
  for (const k of BARE) if (S[k]) S[k] = 0;                                // en el hielo no crece nada: ni leña, ni fruta, ni piedra que picar
  if (S.WarmUp > 0) S.WarmUp = igloosOf(w, v).some(h => w.get(h, 'Structure').lit) ? Math.min(S.WarmUp, 0.9) : 0;   // al lado de qué: sin una lámpara prendida no hay dónde calentarse
  // Sin techo es lo primero; el que ya tiene el suyo da una mano igual.
  if (site != null && can('Iglu') && knows(w, e, 'iglu')) S.Iglu = hungry && countOf(store, 'fish') + meatIn(store) + countOf(store, 'berries') > 0 ? 0.3 : home?.hut == null ? 0.95 : 0.42;
  const h = home?.hut, st = h != null && w.has(h, 'Structure') ? w.get(h, 'Structure') : null;
  if (st?.igloo && can('TendLamp') && knows(w, e, 'lampara') && (job === 'TendLamp' || (!doingAt(w, h, e) && (st.fat ?? 0) < (st.lit ? 1 : 2) && countOf(store, 'blubber') > 0 && (st.qulliq || countOf(store, 'lamp') > 0)))) S.TendLamp = st.lit ? 0.4 : 0.7;
  const food = countOf(store, 'fish') + meatIn(store) + countOf(store, 'berries'), people = ctx.villagers ?? 4, need = food ? 0 : (1 - n.hunger) * 0.35;   // sin nada guardado, cuanta más hambre, más se apura
  if (can('FishShore') && food < people * 4 && (job === 'FishShore' || ((hasTackle(w, e) || countOf(store, 'rod') > 0) && total(inv) + 2 <= (inv?.cap ?? 8)))) S.FishShore = Math.max(S.FishShore ?? 0, (food < people * 2 ? 0.52 : 0.4) + need);   // acá no hay otra cosa que comer: el que tiene caña, pesca
  const dead = can('SealHunt') && job !== 'SealHunt' ? deadSeal(w, grid, p, tick) : null;
  if (dead != null) S.SealHunt = 0.6;                                      // una foca que otro dejó por el camino: no se tira nada
  else if (job === 'SealHunt' && (w.get(e, 'Brain').job.body != null || w.get(e, 'Brain').job.phase === 'fetch')) S.SealHunt = 0.9;   // con la foca cazada no la deja tirada
  else if (can('SealHunt') && knows(w, e, 'foca') && (job === 'SealHunt' || (hasSpear(w, e) || countOf(store, 'spear') > 0) && doing(w, 'SealHunt', e) < Math.max(2, Math.ceil(people / (food < people * 2 ? 2 : 3))))) {
    const lamps = igloosOf(w, v).length;
    const spare = sealsToSpare(grid), lack = Math.max(food < people * (spare?.plenty ? 3 : 1.5) ? 1 : food < people * 7 && spare?.plenty ? 0.4 : 0, countOf(store, 'blubber') < lamps * 4 ? 0.8 : 0, countOf(store, 'hide') < 2 && !w.has(e, 'Coat') ? 0.7 : 0);
    if (job === 'SealHunt' || (lack && spare)) S.SealHunt = 0.28 + need * 0.6 + lack * 0.3 + skill(w, e, 'hunt') * 0.05;
  }
  if (can('Driftwood') && (job === 'Driftwood' || (total(inv) + 2 <= (inv?.cap ?? 8) && logsAshore(grid).some(o => o.by == null || o.by === e || !w.has(o.by, 'Brain') || w.get(o.by, 'Brain').job?.type !== 'Driftwood')))) S.Driftwood = countOf(store, 'wood') < 2 ? 0.46 : countOf(store, 'wood') < 12 ? 0.27 : 0;
}
const doingAt = (w, hut, not) => { for (const e of w.query('Person', 'Brain')) if (e !== not && w.get(e, 'Brain').job?.type === 'TendLamp' && w.get(e, 'Home')?.hut === hut) return true; return false; };

// De dónde corta la nieve: una casilla del hielo a dos o tres pasos de la obra, lejos de donde cortan los demás.
function cutSpot(ctx, e, site) {
  const { w, grid, rng } = ctx, q = w.get(site, 'Position'), x0 = Math.floor(q.x), y0 = Math.floor(q.y), p = w.get(e, 'Position'), taken = [];
  for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'Iglu' && j.cut) taken.push(j.cut); }
  let best = null, bs = Infinity;
  for (let dy = -4; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
    const x = x0 + dx, y = y0 + dy, d = Math.hypot(dx, dy * 1.2); if (d < 3 || d > 5.4 || !grid.inside(x, y) || !grid.passable(x, y) || grid.blocked[y * grid.w + x] || !isleTile(grid.map, y * grid.w + x) || taken.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) < 2)) continue;
    const s = d + Math.hypot(p.x - x, p.y - y) * 0.25 + rng(); if (s < bs) { bs = s; best = [x, y]; }
  }
  return best;
}

export const ICE_JOBS = {
  Iglu: {
    label: 'Levantando un iglú',
    start(ctx, e, job) {
      job.site = openIgloo(ctx.w, ctx.village); job.t = 0; job.ok = job.site != null && toCut(ctx, e, job);
      if (!job.ok) rest(ctx, e, 'Iglu', 300);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position');
      if (!job.ok || ++job.t > 4000 || !w.has(job.site, 'Structure')) return 'FAIL';
      const st = w.get(job.site, 'Structure'), q = w.get(job.site, 'Position'); if (st.kind !== 'igloo') return 'DONE';   // lo terminó otro
      if (!arrived(ctx, e)) return 'RUNNING';
      if (job.phase === 'cut') {                                          // corta el bloque: con cuchillo sale derecho y enseguida; con las manos y un hueso, cuesta
        job.label = 'Cortando un bloque de nieve dura'; job.act = 'knife'; p.dir = 'side';
        if (job.left === 1 || job.left % 14 === 0) burst(p.x + (p.face ?? 1) * 0.4, p.y + 0.2, 'dust', rng);
        if (--job.left > 0) return 'RUNNING';
        if (hasKnife(w, e) && rng() < 0.15) wearKnife(w, e);
        job.act = null; job.phase = 'carry'; job.label = 'Llevando un bloque de nieve al iglú';
        return goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 800 }) ? 'RUNNING' : 'FAIL';
      }
      if (job.phase === 'carry') { job.phase = 'lay'; job.left = Math.round((16 + st.blocks * 0.6) * pace(w, e, 'build')); job.cut = null; }   // los de arriba cuestan más: hay que sostenerlos hasta que calzan
      job.label = 'Acomodando el bloque y tapando las juntas con nieve'; job.act = 'pat'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face;
      if (--job.left > 0) return 'RUNNING';
      job.act = null; practice(ctx, e, 'build', 0.012);
      const n = w.get(e, 'Needs'); if (n.warm != null) n.warm = Math.min(1, n.warm + 0.02);   // moverse calienta
      if (layBlock(w, job.site, e)) { iglooDone(w, grid, ctx.village, job.site, tick, st.by); floatText(q.x, q.y - 1.4, '¡Un iglú!', '#cfe8ff'); return 'DONE'; }
      return toCut(ctx, e, job) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e, job) { job.act = null; job.cut = null; },
  },

  SealHunt: {
    label: 'Yendo a buscar focas',
    start(ctx, e, job) {
      const { w } = ctx, st = w.get(e, 'Home')?.storage; job.t = 0; job.ok = true; job.phase = 'seek';
      const p = w.get(e, 'Position'), dead = deadSeal(w, ctx.grid, p, ctx.tick);
      if (dead != null) { job.phase = 'fetch'; job.body = dead; job.label = 'Yendo a buscar una foca que quedó en el hielo'; w.get(dead, 'Carcass').taken = e; job.ok = goTo(ctx, e, ...tileOf(w.get(dead, 'Position')), { adjacent: true, maxNodes: 5000 }); if (!job.ok) rest(ctx, e, 'SealHunt', 400); return; }
      if (!hasSpear(w, e) && countOf(storeOf(w, ctx.village), 'spear') > 0) { job.phase = 'arm'; job.label = 'Buscando la lanza'; job.ok = goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true, maxNodes: 4000 }); }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, m = w.get(e, 'Mover'), p = w.get(e, 'Position'), store = storeOf(w, ctx.village);
      if (!job.ok || ++job.t > 3600) return 'FAIL';
      if (job.phase === 'arm') {
        if (!arrived(ctx, e)) return 'RUNNING';
        gearUp(w, e, store);
        if (!hasSpear(w, e)) { if (!take(store, 'spear', 1)) return 'FAIL'; w.add(e, 'Spear', { uses: SPEAR_USES, stone: false }); }
        job.phase = 'seek';
      }
      if (job.phase === 'seek') {                                         // elige una: la que descansa, o la que nada pegada al borde
        const busy = new Set(); for (const o of w.query('Person', 'Brain')) { const j = w.get(o, 'Brain').job; if (o !== e && j?.type === 'SealHunt' && j.seal) busy.add(j.seal); }
        const c = sealFor(grid, p, tick, 45, busy); if (!c) { rest(ctx, e, 'SealHunt', 500); return 'FAIL'; }
        job.seal = c; job.label = 'Yendo a buscar focas'; job.near = 0;
        const dry = isleAt(grid, c.x, c.y), at = dry ? [Math.floor(c.x), Math.floor(c.y)] : edgeBy(grid, c.x, c.y, 10);
        if (!at || !goTo(ctx, e, at[0], at[1], { adjacent: dry, maxNodes: 4000 })) { rest(ctx, e, 'SealHunt', 400); return 'FAIL'; }
        job.phase = 'go'; job.dry = dry; return 'RUNNING';
      }
      const c = job.seal;
      if (job.phase === 'go' || job.phase === 'crawl' || job.phase === 'wait') {
        if (!hasSpear(w, e)) return 'FAIL';
        if (job.toss) { const hit = tossLands(ctx, e, job, c); return hit == null ? 'RUNNING' : struck(ctx, e, job, hit); }
        if (job.lance) {                                                  // el arpón va atado con una soga: lo recoge tirando
          job.label = 'Recogiendo la lanza'; if (tick < (job.backAt ??= tick + 30)) return 'RUNNING';
          pickUp(grid, e, job); job.backAt = null; if ((job.miss = (job.miss ?? 0) + 1) > 2) { rest(ctx, e, 'SealHunt', 600); return 'FAIL'; } job.phase = 'seek'; return 'RUNNING';
        }
        if (c.gone) return 'FAIL';
        const d = gap(c, p), wet = seaAt(grid, c.x, c.y);
        if (d <= REACH && !c.under && tick >= (job.cd ?? 0)) {      // la tiene a tiro
          const calm = sealAshore(c), odds = Math.min(0.9, (calm ? 0.62 : 0.52) + skill(w, e, 'hunt') * 0.35 - Math.max(0, d - 1.5) * 0.07);
          toss(ctx, e, job, c, rng() < odds); job.label = 'Le tira la lanza a la foca'; return 'RUNNING';
        }
        if (wet && job.dry && c.s === 'flee') { rest(ctx, e, 'SealHunt', 200); return 'FAIL'; }   // la vio venir: al agua
        if (job.phase === 'go') {
          job.label = 'Yendo a buscar focas';
          if (job.dry && d < 7) { job.phase = 'crawl'; job.next = 0; m.path.length = 0; return 'RUNNING'; }
          if (!arrived(ctx, e)) return 'RUNNING';
          if (job.dry) { if (job.near++ > 4) return 'FAIL'; return goTo(ctx, e, Math.floor(c.x), Math.floor(c.y), { adjacent: true, maxNodes: 2000 }) ? 'RUNNING' : 'FAIL'; }
          job.phase = 'wait'; job.left = 700 + Math.floor(rng() * 700);
        }
        if (job.phase === 'crawl') {                                      // se arrastra cuando la foca apoya la cabeza, y se queda duro cuando la levanta
          if (wet) { job.phase = 'seek'; return 'RUNNING'; }
          const peek = Math.floor((tick + (c.ph ?? 0) * 60) / 45) % 3 === 0; m.crawl = true; m.sneak = true; job.peek = peek;
          job.label = peek ? 'Quieto: la foca levantó la cabeza' : 'Arrastrándose hacia una foca'; p.dir = 'side'; p.face = c.x > p.x ? 1 : -1;
          if (peek) { m.path.length = 0; return 'RUNNING'; }
          if (arrived(ctx, e) || tick >= job.next) { job.next = tick + 40; if (!goTo(ctx, e, Math.floor(c.x), Math.floor(c.y), { adjacent: true, maxNodes: 600 })) return 'FAIL'; }
          return 'RUNNING';
        }
        if (job.left % 70 === 0) lure(grid, rng, p, tick); if (job.left % 70 > 45) { job.label = 'Rascando el hielo para que se acerque una foca curiosa'; job.act = 'knife'; } else { job.act = null; job.label = 'Esperando en el borde a que asome una foca'; }
        m.sneak = true; m.crawl = true; p.dir = 'side'; p.face = c.x > p.x ? 1 : -1;   // sin moverse
        if (--job.left > 0) { if (tick % 10 === 0) { const o = sealFor(grid, p, tick, 9); if (o && o !== c) { job.seal = o; if (isleAt(grid, o.x, o.y)) { job.dry = true; job.phase = 'crawl'; job.next = 0; } } } return 'RUNNING'; }
        rest(ctx, e, 'SealHunt', 500); return 'FAIL';
      }
      const B = job.body, K = B != null && w.has(B, 'Carcass') ? w.get(B, 'Carcass') : null;
      if (job.phase === 'fetch') {                                        // va hasta el cuerpo
        if (!K) { const f = findBody(w, job.at, tick); if (f != null) { job.body = f; w.get(f, 'Carcass').taken = e; if (!reach(ctx, e, job)) return 'FAIL'; return 'RUNNING'; } return ++job.seek > 40 ? 'FAIL' : 'RUNNING'; }
        if (!arrived(ctx, e)) return 'RUNNING';
        const q = w.get(B, 'Position'), d = gap(q, p);
        if (d > 1.1 && seaAt(grid, q.x, q.y)) {                           // cayó en el agua: el arpón va atado con una soga, y la saca tirando
          job.reel = true; job.label = 'Sacando la foca del agua con la soga del arpón'; job.act = 'shake'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; const k = 0.035 / d; q.x += (p.x - q.x) * k; q.y += (p.y - q.y) * k;
          if (tick % 25 === 0) burst(q.x, q.y, 'splash', rng); return 'RUNNING';
        }
        job.act = null; job.reel = false; job.phase = 'drag'; job.label = 'Arrastrando la foca hasta el pueblo'; job.tail = [];
        return goTo(ctx, e, ...tileOf(w.get(w.get(e, 'Home').storage, 'Position')), { adjacent: true, maxNodes: 5000 }) ? 'RUNNING' : 'FAIL';
      }
      if (!K) return 'FAIL';
      if (job.phase === 'drag') {                                         // la tira de una soga: el cuerpo va por donde pasó
        const q = w.get(B, 'Position'), d = gap(q, p); m.haul = 0.7; if (d > 0.95) { const k = (d - 0.95) / d; q.x += (p.x - q.x) * k; q.y += (p.y - q.y) * k; q.face = p.x < q.x ? -1 : 1; }
        if (!arrived(ctx, e)) return 'RUNNING';
        job.phase = 'flay'; job.left = Math.round(170 * pace(w, e, 'hunt') * (hasKnife(w, e) ? 0.65 : 1));
      }
      job.label = 'Carneando la foca: la carne, el cuero, la grasa y los huesos'; job.act = 'knife'; p.dir = 'side'; p.face = Math.sign(w.get(B, 'Position').x - p.x) || p.face; K.rotAt = Math.max(K.rotAt, tick + 400);
      if (--job.left > 0) return 'RUNNING';
      job.act = null; const k = Math.max(0.4, Math.min(1, K.meat / 32)), got = { sealMeat: Math.max(1, Math.round(9 * k)), blubber: Math.max(2, Math.round(8 * k)), hide: 2, bones: k > 0.6 ? 3 : 2 };
      for (const it in got) put(store, it, got[it]); deposit(w, ctx.village, e, got, tick);
      wearKnife(w, e); w.destroy(B); practice(ctx, e, 'hunt', 0.04);
      const v = ctx.village, first = !v.seals; v.seals = (v.seals ?? 0) + 1; floatText(p.x, p.y - 1.2, `+${got.sealMeat} de carne de foca · ${got.blubber} grasa`, '#f2c94c');
      log(ctx, first ? `${nameOf(w, e)} cazó la primera foca: carne para todos, cuero para abrigos y grasa` : `${nameOf(w, e)} trajo una foca: ${got.sealMeat} de carne y ${got.blubber} de grasa`);
      return 'DONE';
    },
    end(ctx, e, job) { const m = ctx.w.get(e, 'Mover'); m.sneak = m.crawl = false; m.haul = 0; job.act = null; job.toss = null; if (job.lance) pickUp(ctx.grid, e, job); if (job.body != null && ctx.w.has(job.body, 'Carcass')) ctx.w.get(job.body, 'Carcass').taken = null; },
  },

  Driftwood: {
    label: 'Yendo a buscar un tronco que trajo el mar',
    start(ctx, e, job) {
      const p = ctx.w.get(e, 'Position'), o = logsAshore(ctx.grid).filter(o => o.by == null || o.by === e || ctx.w.get(o.by, 'Brain')?.job?.type !== 'Driftwood').sort((a, b) => gap(a, p) - gap(b, p))[0];
      job.ok = !!o && goTo(ctx, e, Math.floor(o.x), Math.floor(o.y), { adjacent: true, maxNodes: 5000 }); if (!job.ok) { rest(ctx, e, 'Driftwood', 400); return; }
      o.by = e; job.log = o; job.left = 40;
    },
    step(ctx, e, job) {
      if (!job.ok || job.log.gone) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const { w, grid } = ctx, p = w.get(e, 'Position'), o = job.log; if (gap(o, p) > 2) return 'FAIL';
      job.label = 'Partiendo el tronco para llevarlo'; job.act = 'knife'; p.dir = 'side'; p.face = Math.sign(o.x - p.x) || p.face;
      if (--job.left > 0) return 'RUNNING';
      job.act = null; const n = put(w.get(e, 'Inventory'), 'wood', 2); if (!n) return 'FAIL';
      o.gone = true; grid.critterState.drift = grid.critterState.drift.filter(q => q !== o); floatText(p.x, p.y - 1, `+${n} madera`, '#e2b77a');
      if (!ctx.village.drifted) { ctx.village.drifted = true; log(ctx, `${nameOf(w, e)} encontró un tronco que trajo el mar: en el hielo no hay otra madera`); }
      return 'DONE';
    },
    end(ctx, e, job) { job.act = null; if (job.log?.by === e) job.log.by = null; },
  },

  TendLamp: {
    label: 'Buscando grasa para la lámpara',
    start(ctx, e, job) {
      const { w } = ctx, st = w.get(e, 'Home')?.storage; job.hut = w.get(e, 'Home')?.hut; job.phase = 'take';
      job.ok = st != null && job.hut != null && goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true, maxNodes: 4000 }); if (!job.ok) rest(ctx, e, 'TendLamp', 300);
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx; if (!job.ok || !w.has(job.hut, 'Structure')) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const st = w.get(job.hut, 'Structure'), store = storeOf(w, ctx.village), q = w.get(job.hut, 'Position'), p = w.get(e, 'Position');
      if (job.phase === 'take') {
        if (!st.qulliq && !job.lamp) { if (!take(store, 'lamp', 1)) return 'FAIL'; job.lamp = true; }
        job.fat = take(store, 'blubber', Math.min(countOf(store, 'blubber'), LAMP_FULL - (st.fat ?? 0))); if (!job.fat && !job.lamp) return 'FAIL';
        job.phase = 'light'; job.label = job.lamp ? 'Llevando la lámpara a su iglú' : 'Llevando grasa a la lámpara'; job.left = 50;
        return goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 4000 }) ? 'RUNNING' : 'FAIL';
      }
      job.label = 'Acomodando la mecha de la lámpara'; p.face = Math.sign(q.x - p.x) || p.face; if (--job.left > 0) return 'RUNNING';
      if (job.lamp) { st.qulliq = true; job.lamp = false; if (!ctx.village.lamped) { ctx.village.lamped = true; log(ctx, `${nameOf(w, e)} prendió la primera lámpara de grasa: adentro del iglú ya no hiela, y hay agua de nieve derretida`); } }
      st.fat = (st.fat ?? 0) + job.fat; job.fat = 0; if (!st.lit && st.fat > 0) { st.fat--; st.lit = true; }
      return 'DONE';
    },
    end(ctx, e, job) { const s = storeOf(ctx.w, ctx.village); if (!s) return; if (job.lamp) put(s, 'lamp', 1); if (job.fat > 0) put(s, 'blubber', job.fat); job.lamp = false; job.fat = 0; },   // lo interrumpieron: vuelve a su lugar
  },
};
function toCut(ctx, e, job) {
  const at = cutSpot(ctx, e, job.site); if (!at) return false;
  job.cut = at; job.phase = 'cut'; job.left = Math.round((hasKnife(ctx.w, e) ? 20 : 36) * pace(ctx.w, e, 'build')); job.label = 'Buscando nieve dura para el iglú';
  return goTo(ctx, e, at[0], at[1], { maxNodes: 800 });
}
// Cómo llega al cuerpo: caminando si quedó en el hielo; si cayó al agua cerca, no hace falta, lo trae la soga.
function reach(ctx, e, job) {
  const q = ctx.w.get(job.body, 'Position'); if (gap(q, ctx.w.get(e, 'Position')) < 5.5 && seaAt(ctx.grid, q.x, q.y)) { ctx.w.get(e, 'Mover').path.length = 0; return true; }
  return goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 2000 });
}
// Las focas oyen de lejos y son curiosas: los inuit rascaban el hielo con unas garras atadas a un palo, y la foca venía a ver. Va la que quiere: ni la
// que persigue un pez, ni la que está de viaje, ni la que ya pasó un susto ahí.
function lure(grid, rng, p, tick) {
  const at = seaBy(grid, p.x, p.y, 3); if (!at) return;
  for (const c of onesOf(grid, 'seal')) {
    if (c.k !== 'seal' || c.gone || c.s !== 'swim' || c.fish || c.trip || (c.nap ?? 0) > tick || gap(c, p) > 13 || dangerAt(c, at[0], at[1], tick) > 0.15) continue;
    if (rng() < 0.25 + mindOfC(c).curious * 0.4) { c.tx = at[0] + (rng() - 0.5) * 1.6; c.ty = at[1] + (rng() - 0.5) * 1.6; c.t = 420; c.up = tick + 30; }
  }
}
// La lanza llegó: la mata, o sale disparada al agua.
function struck(ctx, e, job, hit) {
  const { w, grid, tick, rng } = ctx, c = job.seal, p = w.get(e, 'Position'), sp = w.get(e, 'Spear'); job.cd = tick + 40;
  if (sp && --sp.uses <= 0) { w.remove(e, 'Spear'); floatText(p.x, p.y - 1.4, 'Se rompió la lanza', '#cfd6dc'); }
  if (c.gone) return 'FAIL';
  if (!hit) { floatText(c.x, c.y - 0.6, 'Erró', '#cfd6dc'); sealScare(grid, rng, c, { x: p.x, y: p.y, k: 'human' }, tick); practice(ctx, e, 'hunt', 0.03); if (!hasSpear(w, e)) { pickUp(grid, e, job); return 'FAIL'; } return 'RUNNING'; }
  pickUp(grid, e, job); job.at = { x: c.x, y: c.y, tick }; job.seek = 0; job.phase = 'fetch'; job.label = 'Yendo a buscar la foca que cazó'; die(c, 'cazado');
  for (const o of onesOf(grid, 'seal')) if (o.k === 'seal' && o !== c && !o.gone && gap(o, c) < 6) sealScare(grid, rng, o, { x: p.x, y: p.y, k: 'human' }, tick);   // las demás la vieron caer
  const m = w.get(e, 'Mover'); m.sneak = m.crawl = false; return 'RUNNING';
}
// Una foca muerta en el hielo que nadie está llevando (la dejó un cazador rendido, un oso que no terminó, o murió sola).
function deadSeal(w, grid, p, tick) {
  let best = null, bd = 22;
  for (const o of w.query('Carcass', 'Position')) { const K = w.get(o, 'Carcass'); if (K.crit?.k !== 'seal' || K.meat < 10 || K.rotAt <= tick + 100 || (K.taken != null && w.get(K.taken, 'Brain')?.job?.type === 'SealHunt')) continue; const q = w.get(o, 'Position'), d = gap(q, p); if (d < bd && isleAt(grid, q.x, q.y)) { bd = d; best = o; } }
  return best;
}
const findBody = (w, at) => { let best = null, bd = 1.5; for (const o of w.query('Carcass', 'Position')) { const K = w.get(o, 'Carcass'); if (K.crit?.k !== 'seal' || K.taken != null) continue; const d = gap(w.get(o, 'Position'), at); if (d < bd) { bd = d; best = o; } } return best; };
