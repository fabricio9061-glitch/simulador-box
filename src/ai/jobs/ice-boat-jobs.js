// El bote de cuero (world/umiak.js): armarlo pieza por pieza, y los viajes. El que va a bordo lleva Brain.canoe, que se guarda con la partida: así,
// al abrirla en medio del mar, sigue remando a casa. El que bajó en la costa de enfrente lleva Brain.trip y ahí hace lo que haría cualquiera.
import { meatIn } from '../../entities/meat.js';
import { onesOf } from '../../world/kinds.js';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { floatText as fxText, burst } from '../../core/fx.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { practice, pace, skill } from '../../world/skills.js';
import { hasSpear } from '../../world/hunting.js';
import { hasTackle, castNet } from '../../world/bow.js?v=901';
import { toss, tossLands, pickUp } from '../../world/spear.js?v=901';
import { seaSpot, takeFish } from '../../world/fishing.js';
import { nameOf } from '../../world/family.js';
import { die } from '../../world/critter-mind.js';
import { lakeAt } from '../../world/lakes.js';
import { REACH as LINE, willFish, catchPlan, noBite } from '../fisher-mind.js?v=901';
import { isleAt } from '../../world/ice-isle.js';
import { seaAt } from '../../world/cold-shore.js';
import { sealScare, sealAshore, isPup } from '../../world/seals.js';
import { iceTown, knows, storeOf, igloosOf, sealsToSpare } from '../../world/ice-folk.js?v=901';
import { boatOf, seaworthy, settle, farShore, route, umiakDone, FRAME, PARTS } from '../../world/umiak.js?v=901';
import { riding, fallIn } from '../../world/shark-boat.js?v=901';

const floatText = (x, y, text, color) => fxText(x, y, text, color, 'people');
const goTo = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const rest = (ctx, e, k, t) => { (ctx.w.get(e, 'Brain').cooldown ??= {})['no' + k] = ctx.tick + t; };
const SPEAR = 4.2, LANDED = ['Chop', 'Forage', 'Mine'];

// ---- las ganas ----
const nextPart = (bt, store) => ((bt.built ?? 0) < FRAME ? (countOf(store, 'wood') ? 'wood' : countOf(store, 'bones') ? 'bones' : null) : countOf(store, 'hide') ? 'hide' : null);
function wetSeal(grid, p, r) {                                           // una que se pueda cazar desde el bote
  const spare = sealsToSpare(grid); if (!spare) return null; let best = null, bd = r;
  for (const c of onesOf(grid, 'seal')) { if (c.k !== 'seal' || c.gone || c.under || c.s === 'flee' || isPup(c, grid.tickNow ?? 0) || (c.young ? (c.sz ?? 1) < 0.72 : !spare[c.sex]) || !seaAt(grid, c.x, c.y)) continue; const d = gap(c, p); if (d < bd) { bd = d; best = c; } }
  return best;
}
// Para qué sale: lo que más falta hace, de lo que esa persona puede hacer.
function goals(ctx, e, bt) {
  const { w, grid, village: v, tick } = ctx, store = storeOf(w, v), people = ctx.villagers ?? 4, food = countOf(store, 'fish') + meatIn(store) + countOf(store, 'berries'), at = { x: bt.home[0], y: bt.home[1] }, G = {};
  if (hasTackle(w, e) && food < people * 5 && total(w.get(e, 'Inventory')) < 3) G.fish = food < people * 2 ? 0.68 : 0.54;   // mar adentro se saca más que desde el borde: el que está libre a la mañana sale, y los otros pescan en la orilla
  if (hasSpear(w, e) && (countOf(store, 'blubber') < igloosOf(w, v).length * 4 || food < people * (sealsToSpare(grid)?.plenty ? 3 : 1.5)) && wetSeal(grid, at, 22)) G.seal = countOf(store, 'blubber') < 2 ? 0.6 : 0.5;
  if (ctx.clock.hour < 10 && tick >= (v.shoreAt ?? 0) && total(w.get(e, 'Inventory')) < 3) G.shore = countOf(store, 'wood') < 6 || !countOf(store, 'stone') || food < people * 2 ? 0.72 : 0.3;   // allá hay leña, piedra y bayas
  return Object.entries(G).sort((a, b) => b[1] - a[1])[0] ?? null;
}
// Todavía lejos de casa, en la costa: ¿sigue juntando o vuelve? true si ya puso las ganas.
export function ashoreScores(ctx, e, S) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), T = b.trip; if (!T) return false;
  const p = w.get(e, 'Position'); if (!w.has(T.boat, 'Boat') || (isleAt(grid, p.x, p.y) && b.canoe == null)) { b.trip = null; return false; }
  const n = w.get(e, 'Needs'), inv = w.get(e, 'Inventory'), room = (inv?.cap ?? 8) - total(inv), cd = b.cooldown ?? {}, job = b.job?.type, ok = k => tick >= (cd[k] ?? 0), store = storeOf(w, ctx.village), wood = countOf(store, 'wood');
  for (const k of ['Haul', 'EatStored', 'Command', 'Council', 'Craft', 'WarmUp', 'Leisure', 'Bathe']) if (S[k] && !(k === 'EatStored' && total(inv) > 0 && n.hunger < 0.35)) S[k] = 0;   // lo suyo quedó del otro lado del mar
  const late = clock.hour >= 18 || clock.hour < 5, done = room < 2 || late || n.energy < 0.3 || (n.hunger < 0.25 && !countOf(inv, 'berries')) || tick - T.at > TPD * 0.45 || LANDED.every(k => job !== k && !ok(k));
  if (done || job === 'Umiak') { S.Umiak = 2.2; if (S.Rest < 2.4) S.Rest = 0; return true; }
  if (room >= 3 && ok('Chop')) S.Chop = Math.max(S.Chop ?? 0, countOf(inv, 'wood') >= 6 || wood >= 12 ? 0.3 : wood < 4 && n.hunger > 0.35 ? 1 : 0.55);   // si en casa no queda leña, es lo primero
  if (ok('Forage')) S.Forage = n.hunger < 0.35 ? 1 : countOf(inv, 'wood') < 4 && ok('Chop') ? 0.3 : 0.45;   // primero la leña, que allá no crece
  if (room >= 3 && ok('Mine') && countOf(inv, 'stone') < 2 && countOf(store, 'stone') < 2) S.Mine = Math.max(S.Mine ?? 0, wood >= 4 ? 0.95 : 0.5);   // para otra lámpara: con leña en casa, la piedra va primero
  return true;
}
export function boatScores(ctx, e, S) {                                  // desde la isla
  const { w, village: v, tick, clock } = ctx; if (!iceTown(ctx.grid, v) || lifeStage(w, e) === 'young' || !knows(w, e, 'bote')) return;
  const b = boatOf(w, v); if (b == null) return;
  const bt = w.get(b, 'Boat'), br = w.get(e, 'Brain'), job = br.job?.type, cd = br.cooldown ?? {}, can = k => job === k || (tick >= (cd[k] ?? 0) && tick >= (cd['no' + k] ?? 0)), n = w.get(e, 'Needs');
  if (!seaworthy(bt)) { if (can('SkinBoat') && n.hunger > 0.35 && (job === 'SkinBoat' || nextPart(bt, storeOf(w, v)))) S.SkinBoat = br.exit ? 0.8 : 0.47; return; }
  if (job === 'Umiak') { S.Umiak = 0.7; return; }
  if ((w.get(e, 'Pregnancy')?.dueAt ?? Infinity) - tick < TPD) return;   // le falta poco para parir: se queda en tierra
  if (!bt.ashore || bt.at || bt.crew != null || bt.out != null || !can('Umiak') || clock.hour < 6.5 || clock.hour > 14 || n.hunger < 0.4 || n.energy < 0.45 || (n.warm ?? 1) < 0.2 || ctx.storm) return;   // se sale temprano, con la panza llena y con todo el día por delante
  const g = goals(ctx, e, bt); if (g) S.Umiak = g[1] * (0.85 + skill(w, e, 'fish') * 0.3);
}

const labels = { fish: 'Remando mar adentro para pescar', seal: 'Remando despacio detrás de una foca', shore: 'Remando hacia la costa de enfrente', home: 'Remando de vuelta a casa' };
export const ICE_BOAT_JOBS = {
  SkinBoat: {
    label: 'Armando el bote de cuero',
    start(ctx, e, job) {
      const { w } = ctx; job.boat = boatOf(w, ctx.village); job.t = 0; job.phase = 'take'; const st = w.get(e, 'Home')?.storage;
      job.ok = job.boat != null && st != null && goTo(ctx, e, ...tileOf(w.get(st, 'Position')), { adjacent: true, maxNodes: 4000 }); if (!job.ok) rest(ctx, e, 'SkinBoat', 300);
    },
    step(ctx, e, job) {
      const { w, rng, tick } = ctx; if (!job.ok || ++job.t > 3000 || !w.has(job.boat, 'Boat')) return 'FAIL'; if (!arrived(ctx, e)) return 'RUNNING';
      const bt = w.get(job.boat, 'Boat'), q = w.get(job.boat, 'Position'), p = w.get(e, 'Position'); if (seaworthy(bt)) return 'DONE';
      if (job.phase === 'take') {
        const k = nextPart(bt, storeOf(w, ctx.village)); if (!k || !take(storeOf(w, ctx.village), k, 1)) { rest(ctx, e, 'SkinBoat', 400); return 'FAIL'; }
        job.have = k; job.phase = 'fit'; job.label = k === 'hide' ? 'Llevando un cuero al bote' : 'Llevando un palo al bote'; job.left = Math.round((k === 'hide' ? 150 : 90) * pace(w, e, 'build'));
        return goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 4000 }) ? 'RUNNING' : 'FAIL';
      }
      if ((job.have === 'hide') !== ((bt.built ?? 0) >= FRAME)) return 'FAIL';   // otro puso esa pieza antes
      job.label = job.have === 'hide' ? 'Cosiendo un cuero de foca al armazón' : 'Atando el armazón del bote con tiras de cuero'; job.act = job.have === 'hide' ? 'knife' : 'pat'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face;
      if (job.left % 30 === 0) burst(q.x, q.y, 'dust', rng);
      if (--job.left > 0) return 'RUNNING';
      job.act = null; job.have = null; bt.built = (bt.built ?? 0) + 1; if (!bt.by.includes(e)) bt.by.push(e); practice(ctx, e, 'build', 0.03);
      if (seaworthy(bt)) { ctx.village.boated = true; umiakDone(w, ctx.village, bt, tick); floatText(q.x, q.y - 1, '¡Un bote!', '#cfe8ff'); }
      return 'DONE';
    },
    end(ctx, e, job) { job.act = null; const s = storeOf(ctx.w, ctx.village); if (job.have && s) put(s, job.have, 1); job.have = null; },
  },

  Umiak: {
    label: 'Yendo al bote de cuero',
    start(ctx, e, job) {
      const { w, grid } = ctx, br = w.get(e, 'Brain'), b = br.canoe ?? br.trip?.boat ?? boatOf(w, ctx.village); job.t = 0; job.boat = b; job.ok = b != null && w.has(b, 'Boat');
      if (!job.ok) { br.canoe = null; br.trip = null; return; }
      const bt = w.get(b, 'Boat');
      if (br.canoe != null) { bt.crew = e; job.goal = 'home'; job.phase = 'back'; return; }   // ya está en el agua (lo interrumpieron, o se abrió la partida ahí): a casa
      if (br.trip) job.goal = 'home'; else { const g = goals(ctx, e, bt); if (!g || bt.crew != null || bt.at) { job.ok = false; rest(ctx, e, 'Umiak', 400); return; } job.goal = g[0]; }
      const at = bt.at ?? bt.land; bt.crew = e; job.phase = 'walk'; job.ok = goTo(ctx, e, at[0], at[1], { adjacent: true, maxNodes: 8000 }); if (!job.ok) { bt.crew = null; rest(ctx, e, 'Umiak', 500); }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village: v } = ctx, br = w.get(e, 'Brain'), m = w.get(e, 'Mover'), p = w.get(e, 'Position');
      if (!job.ok || !w.has(job.boat, 'Boat')) { br.canoe = null; return 'FAIL'; }
      const bt = w.get(job.boat, 'Boat'), q = w.get(job.boat, 'Position');
      if (job.phase === 'walk') {
        if (!arrived(ctx, e)) return 'RUNNING';
        if (gap(p, q) > 2.6) return 'FAIL';
        const from = bt.at ? bt.atSea : bt.home; let way = null;
        if (job.goal === 'home') way = route(grid, from, bt.home);
        else if (job.goal === 'fish') { const s = seaSpot(grid, bt, rng); if (s) { way = s.path; job.spot = s.at; } }
        else if (job.goal === 'seal') { const c = wetSeal(grid, q, 24); if (c) { job.seal = c; way = route(grid, from, [Math.floor(c.x), Math.floor(c.y)]); } }
        else { const s = farShore(grid, from, rng); if (s) { way = s.path; job.land = s.land; job.water = s.water; } else v.shoreAt = tick + TPD * 2; }
        if (!way) { rest(ctx, e, 'Umiak', 600); return 'FAIL'; }
        job.way = way; job.from = from; job.phase = 'push'; job.left = 45; job.label = 'Empujando el bote al agua'; job.act = 'shake'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; return 'RUNNING';
      }
      if (job.phase === 'push') {
        const k = 1 - --job.left / 45, a = bt.at ?? bt.land; q.x = a[0] + 0.5 + (job.from[0] - a[0]) * k; q.y = a[1] + 0.5 + (job.from[1] - a[1]) * k;
        if (job.left > 0) return 'RUNNING';
        job.act = null; bt.ashore = false; bt.at = null; br.canoe = job.boat; br.trip = null; m.path.length = 0; burst(q.x, q.y, 'splash', rng); p.x = q.x; p.y = q.y - 0.15; bt.path = job.way; job.way = null; job.phase = 'sail'; job.label = labels[job.goal];
        if (job.goal === 'shore') { v.shoreAt = tick + TPD * 0.9; }
        return 'RUNNING';
      }
      // a bordo
      m.path.length = 0; m.vx = m.vy = 0; p.dir = 'side'; p.x = q.x; p.y = q.y - 0.15; const n = w.get(e, 'Needs'); if (n.warm != null) n.warm = Math.min(1, n.warm + 0.0006);   // remar calienta
      if (job.body != null) tow(w, job, q);
      const sh = riding(ctx, e, job, bt, q);                              // un tiburón (world/shark-boat.js)
      if (sh === 'fight') return 'RUNNING';
      if (sh === 'over') { if (job.body != null && w.has(job.body, 'Carcass')) w.get(job.body, 'Carcass').taken = null; job.body = null; fallIn(ctx, e, job.boat, seaAt); return 'DONE'; }
      if (sh === 'home' || (bt.torn && job.goal !== 'home')) { job.goal = 'home'; job.phase = 'back'; job.plotted = false; job.dead = null; }
      if (job.phase === 'sail') {
        if (job.goal === 'seal' && !job.seal.gone && tick % 40 === 0 && gap(job.seal, q) > 3) { const c = wetSeal(grid, q, 12) ?? job.seal; job.seal = c; bt.path = route(grid, [Math.floor(q.x), Math.floor(q.y)], [Math.floor(c.x), Math.floor(c.y)]) ?? bt.path; }
        if (job.goal === 'seal' && (gap(job.seal, q) < SPEAR || !bt.path.length)) { bt.path = []; job.phase = 'hunt'; job.left = 700; return 'RUNNING'; }
        if (job.goal === 'home') { job.phase = 'back'; return 'RUNNING'; }
        if (bt.path.length) return 'RUNNING';
        if (job.goal === 'fish') { job.phase = 'fish'; job.left = 200; job.tries = 0; job.label = 'Pescando desde el bote de cuero'; return 'RUNNING'; }
        settle(w, job.boat, job.land); bt.at = job.land; bt.atSea = job.water; bt.crew = null; br.canoe = null; br.trip = { boat: job.boat, at: tick }; p.x = job.land[0] + 0.5; p.y = job.land[1] + 0.5; burst(p.x, p.y, 'splash', rng);
        if (!v.crossed) { v.crossed = true; (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, w: 1, text: `${nameOf(w, e)} cruzó el mar en el bote de cuero y bajó en la costa de enfrente` }); }
        return 'DONE';
      }
      if (job.phase === 'fish') {
        if (--job.left > 0) return 'RUNNING';
        const i = job.spot[1] * grid.w + job.spot[0], L = lakeAt(grid, i); let k = 0;
        if (willFish(ctx, e, L, job.spot[0] + 0.5, job.spot[1] + 0.5)) { castNet(w, e); const plan = catchPlan(ctx, e, L, 3, LINE.boat); k = takeFish(grid, i, plan.n, plan.opt); if (!k) noBite(br, L); }
        if (k) { put(w.get(e, 'Inventory'), 'fish', k); floatText(q.x, q.y - 1, `+${k} pescado`, '#9fd7ff'); burst(q.x, q.y + 0.4, 'splash', rng); practice(ctx, e, 'fish', 0.02); }
        const inv = w.get(e, 'Inventory');
        if (++job.tries < 6 && total(inv) + 2 <= inv.cap && hasTackle(w, e)) { job.left = 110; return 'RUNNING'; }
        job.goal = 'home'; job.phase = 'back'; return 'RUNNING';
      }
      if (job.phase === 'hunt') {
        job.label = 'Con el arpón listo, esperando que la foca saque la cabeza'; const c = job.seal, away = () => { job.goal = 'home'; job.phase = 'back'; return 'RUNNING'; };
        if (job.toss) {
          const hit = tossLands(ctx, e, job, c); if (hit == null) return 'RUNNING';
          pickUp(grid, e, job); const s = w.get(e, 'Spear'); if (s && --s.uses <= 0) w.remove(e, 'Spear');   // va atado: vuelve tirando de la soga
          if (c.gone || !hit) { if (!c.gone) sealScare(grid, rng, c, { x: p.x, y: p.y, k: 'human' }, tick); floatText(c.x, c.y - 0.6, 'Erró', '#cfd6dc'); practice(ctx, e, 'hunt', 0.012); job.cd = tick + 60; if ((job.miss = (job.miss ?? 0) + 1) > 2 || !hasSpear(w, e)) return away(); return 'RUNNING'; }
          job.dead = { x: c.x, y: c.y }; job.look = 40; die(c, 'cazado'); practice(ctx, e, 'hunt', 0.04); return 'RUNNING';
        }
        if (job.dead) {                                                   // la ata al costado
          let f = null, bd = 1.6; for (const o of w.query('Carcass', 'Position')) { const K = w.get(o, 'Carcass'); if (K.crit?.k !== 'seal' || K.taken != null) continue; const d = gap(w.get(o, 'Position'), job.dead); if (d < bd) { bd = d; f = o; } }
          if (f == null) return --job.look > 0 ? 'RUNNING' : away();
          job.body = f; w.get(f, 'Carcass').taken = e; job.dead = null; return away();
        }
        if (--job.left <= 0) return away();
        const o = tick % 10 === 0 ? wetSeal(grid, q, 12) : null; if (o) job.seal = o;
        if (tick % 30 === 0 && !job.seal.gone && gap(job.seal, q) > SPEAR - 0.6) bt.path = (route(grid, [Math.floor(q.x), Math.floor(q.y)], [Math.floor(job.seal.x), Math.floor(job.seal.y)]) ?? []).slice(0, 3);   // sacó la cabeza lejos: se arrima remando despacio
        else if (gap(job.seal, q) < SPEAR - 1.2) bt.path = [];
        const d = gap(job.seal, p); if (!job.seal.gone && d <= SPEAR && !job.seal.under && tick >= (job.cd ?? 0)) { toss(ctx, e, job, job.seal, rng() < Math.min(0.9, (sealAshore(job.seal) ? 0.6 : 0.46) + skill(w, e, 'hunt') * 0.35 - Math.max(0, d - 1.5) * 0.06)); job.label = 'Le tira el arpón a la foca'; }
        return 'RUNNING';
      }
      // de vuelta
      job.label = job.body != null ? 'Remando a casa con una foca atada al costado' : labels.home;
      if (!job.plotted) { job.plotted = true; const at = [Math.floor(q.x), Math.floor(q.y)]; bt.path = at[0] === bt.home[0] && at[1] === bt.home[1] ? [] : route(grid, at, bt.home) ?? [bt.home]; }
      if (job.hold ? job.left2 == null : bt.path.length <= 4 && job.left2 == null) {   // hay un oso en la orilla: no baja encima de él, se queda flotando hasta que se vaya
        const near = (job.held ?? 0) < 900 && bearBy(grid, bt.land);
        if (near) { if (!job.hold) { job.hold = bt.path; bt.path = []; } job.held = (job.held ?? 0) + 1; job.label = bt.shark ? 'Hay un oso en la orilla y un tiburón alrededor: no sabe para dónde ir' : 'Hay un oso en la orilla: espera en el bote a que se vaya'; return 'RUNNING'; }
        if (job.hold) { bt.path = job.hold; job.hold = null; }
      }
      if (bt.path.length) return 'RUNNING';
      if (job.left2 == null) { job.left2 = 45; burst(q.x, q.y, 'splash', rng); }
      const k = 1 - --job.left2 / 45; q.x = bt.home[0] + 0.5 + (bt.land[0] - bt.home[0]) * k; q.y = bt.home[1] + 0.5 + (bt.land[1] - bt.home[1]) * k; job.label = 'Subiendo el bote al hielo';
      if (job.left2 > 0) return 'RUNNING';
      settle(w, job.boat, bt.land); br.canoe = null; bt.crew = null; if (bt.torn) { bt.torn = false; bt.built = PARTS - 1; } const s = stand(grid, bt.land, bt.home); p.x = s[0] + 0.5; p.y = s[1] + 0.5;
      if (job.body != null && w.has(job.body, 'Position')) { const z = w.get(job.body, 'Position'); z.x = p.x + 0.3; z.y = p.y + 0.6; w.get(job.body, 'Carcass').taken = null; job.body = null; }   // queda en el hielo: la carnean como a cualquiera (ice-jobs.js)
      return 'DONE';
    },
    end(ctx, e, job) {
      const { w, grid } = ctx, br = w.get(e, 'Brain'); job.act = null; job.toss = null; if (job.lance) pickUp(grid, e, job);
      if (job.body != null && w.has(job.body, 'Carcass')) w.get(job.body, 'Carcass').taken = null;
      if (w.get(e, 'Mover')?.aloft) { br.canoe = null; br.trip = null; }   // se lo llevaron por el aire: el bote queda solo
      if (job.boat == null || !w.has(job.boat, 'Boat')) return; const bt = w.get(job.boat, 'Boat'); if (bt.crew === e) { bt.crew = null; bt.path = []; bt.moving = false; }
      if (job.phase === 'push') settle(w, job.boat, bt.at ?? bt.land);
    },
  },
};
const tow = (w, job, q) => { if (!w.has(job.body, 'Position')) { job.body = null; return; } const z = w.get(job.body, 'Position'), d = gap(z, q); if (d > 1.1) { const k = (d - 1.1) / d; z.x += (q.x - z.x) * k; z.y += (q.y - z.y) * k; } };
const bearBy = (grid, [x, y]) => onesOf(grid, 'polar').some(c => c.k === 'polar' && !c.gone && c.s !== 'sleep' && Math.hypot(c.x - x - 0.5, c.y - y - 0.5) < 5);
const stand = (grid, [x, y], [wx, wy]) => { const dx = Math.sign(x - wx), dy = Math.sign(y - wy); for (const [a, b] of [[dx, dy], [dy, dx], [-dy, -dx], [0, 0]]) if (grid.passable(x + a, y + b)) return [x + a, y + b]; return [x, y]; };
