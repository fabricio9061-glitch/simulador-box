// Pie Grande: qué hace cada noche. El del menú Vida se queda; el que aparece solo está de paso (world/bigfoot-visit.js, y acá BfLeave).
// · Es tímido. De día está metido en lo más cerrado del monte, durmiendo o sentado. De noche sale a comer hojas, bayas y pescado.
// · Es curioso: algunas noches se arrima al pueblo, se queda atrás de un árbol mirando las casas y, si hay algo colgado en el secadero, se lo lleva.
// · Si alguien lo mira, se va al monte y no vuelve a asomarse por un rato. Si lo siguen, avisa: golpea un tronco con un palo, y después tira piedras cerca.
//   No quiere lastimar a nadie. Pelea solo si le pegan o lo encierran (ai/temper.js), y lastimado se escapa.
// · Grita de noche. Si hay otro en la isla, le contesta.
// · Deja huellas enormes en la tierra (grid.bigSteps): la lluvia las borra, y con los días se pierden.
// Qué hace la gente: world/bigfoot-sight.js. Lo que él sabe está en Brain.eth: lair (su lugar), seen (quién lo mira), bother (cuánto lo están siguiendo).
import { kinds } from '../core/kinds.js';
import { dozes } from './sleep.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { FISH_ID } from '../data/foodweb.js';
import { onesOf } from '../world/kinds.js';
import { die } from '../world/critter-mind.js';
import { allVillages } from '../world/kingdoms.js';
import { rackOf, hungOn } from '../world/drying.js?v=950';
import { sights, heardIt } from '../world/bigfoot-sight.js?v=950';
import { onRock } from '../world/ground.js';
import { isleTile } from '../world/ice-isle.js';
import { KNOCK_EVERY, PRINTS } from '../data/bigfoot.js?v=950';
import { memoOf, count, treeBy, leavesLeft, takeLeaves } from './ethology.js';
import { mealFrac, ate } from './diet.js';
import { closeIn, treeFood, bushFood, FEET } from './reach.js';
import { goTo, walking } from './meerkats.js';
import { fishingSpot, catchable } from './small-fare.js';
import { alertAnimals, dangerAt, mindOf, remember, tickNow } from './mind.js';
import { coverFrom } from './cover.js?v=950';
import { tileOf } from './senses.js';

export const isBigfoot = (w, e) => w.get(e, 'Species')?.id === 'bigfoot';
const at = (w, e) => w.get(e, 'Position'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), memo = (w, e) => memoOf(w.get(e, 'Brain'));
const all = w => kinds(w, 'bigfoot', k => k === 'bigfoot', 'Brain', 'Health').filter(e => !w.has(e, 'Carcass'));
const face = (w, e, x) => { const p = at(w, e); if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1; };
const stop = (w, e) => { const m = w.get(e, 'Mover'); m.path = []; m.run = false; };
const need = v => (1 - v) ** 2, SHY = 110, PRUDENT = 15;                   // cuánto se queda escondido después de que lo miran; a cuántas casillas de una casa ya anda con cuidado
export const homes = w => [...w.query('Structure', 'Position')].filter(h => ['hut', 'storage', 'camp', 'tent'].includes(w.get(h, 'Structure').kind));
const nearHome = (w, p, r) => { let b = null, bd = r; for (const h of homes(w)) { const d = dist(at(w, h), p); if (d < bd) { bd = d; b = h; } } return b; };

// Su lugar: donde el monte es más cerrado y más lejos queda de las casas. Lo busca cerca de donde está; si lo talan, se muda.
export const woods = (grid, x, y, r = 3) => { let n = 0; for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (grid.inside(x + u, y + v) && grid.tree[(y + v) * grid.w + x + u]) n++; return n; };
function lairFor(w, grid, e) {
  const p = at(w, e), bad = memo(w, e).bad ?? [], H = homes(w).map(h => at(w, h)); let best = null, bs = 2;
  for (let y = 4; y < grid.h - 4; y += 3) for (let x = 4; x < grid.w - 4; x += 3) {
    const d = Math.hypot(x - p.x, y - p.y); if (d > 60) continue;
    const n = woods(grid, x, y); if (n < 4 || bad.some(q => Math.hypot(q[0] - x, q[1] - y) < 16)) continue;   // donde ya lo encontraron de día no vuelve a dormir
    let near = 99; for (const q of H) near = Math.min(near, Math.hypot(q.x - x, q.y - y));
    const s = n + Math.min(26, near) * 0.45 - d * 0.08; if (s <= bs) continue;
    const c = coverFrom(grid, { x, y }, null, 3, 1); if (c) { bs = s; best = c; }
  }
  return best;
}
const night = clock => clock.isNight;
const watched = (M, tick) => !!M.seen && tick - M.seen.at < 24;

export function bigfootScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), H = w.get(e, 'Health'), M = memoOf(b), job = b.job?.type, p = at(w, e), dark = night(clock) || !!M.visit && grid.weather === 'rain', m = mindOf(w, e), due = k => tick >= (M[k] ?? 0), V = M.visit;
  o.Mate = 0; b.heat = null; o.Regroup = 0; o.Loaf = 0; o.Shelter = 0;                    // no anda en manada ni tiene cría, y la lluvia no le hace nada
  if (n.hunger > 0.12) o.Graze = 0;                                        // el pasto, solo si no hay nada más
  if (o.FleeFire > 0 || b.asleep && n.sleep < 0.1) return;
  const hurt = H.hp < H.max * 0.45; if (hurt) { o.Charge = 0; o.Threaten = 0; }   // lastimado no se queda a pelear
  if (o.Charge > 0 || o.Protect > 0 || o.Threaten > 0.8) return;
  // Lo están mirando: al monte. Cada vez que lo siguen se harta un poco más, y entonces avisa.
  const S = M.seen, eyes = watched(M, tick);
  if (job === 'BfHide') { o.BfHide = 3; }
  else if (eyes || hurt && b.ire && tick - (b.ire.at ?? 0) < 300) { o.BfHide = 3; b.asleep = false; }
  if (job === 'BfThrow') { o.BfThrow = 3.4; return; }
  if (S && tick - S.at < 40 && S.d > 2.6 && S.d < 8 && (M.bother ?? 0) > 90 - 40 * m.bold && due('throwAt')) { M.aim = { who: S.who, x: S.x, y: S.y }; o.BfThrow = 3.3; return; }
  if (S && tick - S.at < 300 && !eyes && (M.bother ?? 0) > 30 && due('knockAt') && S.d < 14 && job !== 'BfHide' && trunk(ctx, e) >= 0) { o.BfKnock = 2.6; return; }
  if (o.BfHide > 0) return;
  if (V && (job === 'BfLeave' || tick >= V.until && !b.asleep && due('goAt'))) { o.BfLeave = 2.8; return; }   // ya es hora: a lo más tupido, y ahí nadie lo vuelve a ver
  if (V && !V.cry && night(clock) && due('howlAt') && !nearHome(w, p, 9)) { o.BfHowl = 1.5; return; }        // el grito a lo lejos
  if (job === 'BfNet' || M.loot) { o.BfNet = 1.5; return; }                 // también si salió corriendo con lo del secadero en la mano: ya sin nadie mirando, se lo come
  if (job === 'BfKnock' || job === 'BfHowl') { o[job] = 1.4; return; }

  if (!dark) {                                                             // de día: su lugar, a dormir y a estar sentado
    const l = lair(ctx, e, M), home = l && Math.hypot(l[0] + 0.5 - p.x, l[1] + 0.5 - p.y) < 1.6;
    for (const k of ['Investigate', 'Wander', 'EatBerries']) if (o[k] > 0 && n.hunger > 0.3) o[k] *= 0.2;
    if (l && !home) o.BfRest = 0.95; else if (dozes(b, n)) o.Sleep = Math.max(o.Sleep ?? 0, 1.1); else o.BfRest = 0.5;
    if (n.hunger < (job === 'BfForage' ? 0.55 : 0.3) && due('leafAt')) o.BfForage = 1.15;
    return;
  }
  if (n.sleep > 0.22 && !b.asleep) o.Sleep = 0; else if (b.asleep && n.sleep > 0.55) o.Sleep = 0.1;
  const fed = n.hunger, v = need(fed);
  if (fed < (job === 'BfForage' ? 0.93 : 0.8) && (job === 'BfForage' || due('leafAt') && leafy(ctx, e) >= 0)) o.BfForage = v * 1.5 + 0.34;
  if (o.EatBerries > 0) o.EatBerries += 0.12;
  if (fed < (job === 'BfFish' ? 0.95 : 0.85) && (job === 'BfFish' || due('fishAt') && spot(ctx, e, M))) o.BfFish = v * 1.6 + 0.3;
  if (fed < 0.9 && due('netAt') && !eyes) { const r = rackFor(ctx, e); if (r) o.BfNet = v * 1.2 + 0.5 + 0.2 * m.bold; else M.netAt = tick + 200; }
  // Se arrima a mirar el pueblo. El curioso casi todas las noches; el nervioso, muy de vez en cuando.
  if (job === 'BfWatch') o.BfWatch = 0.72; else if (due('watchAt') && fed > 0.3 && (n.thirst ?? 1) > 0.3) o.BfWatch = 0.3 + 0.4 * m.curious;
  if (due('knockAt') && trunk(ctx, e) >= 0) o.BfKnock = M.answer && tick - M.answer < 400 ? 0.9 : 0.42;
  if (due('howlAt') && !nearHome(w, p, 9)) o.BfHowl = M.answer && tick - M.answer < 400 ? 0.95 : 0.44;
}
function lair(ctx, e, M) {
  const { w, grid, tick } = ctx; if (M.lair && tick < (M.lairAt ?? 0)) return M.lair;
  if (M.lair && M.seen && !ctx.clock.isNight && tick - M.seen.at < 600 && Math.hypot(M.seen.x - M.lair[0], M.seen.y - M.lair[1]) < 9) { (M.bad ??= []).push(M.lair); if (M.bad.length > 4) M.bad.shift(); M.lair = null; }
  if (!M.lair || woods(grid, ...M.lair) < 3 || !grid.passable(...M.lair, false)) M.lair = lairFor(w, grid, e);
  M.lairAt = tick + 600; return M.lair;
}
const trunk = ({ w, grid }, e) => { const [x, y] = tileOf(at(w, e)); return treeBy(grid, x, y, 5, () => true); };
const leafy = ({ w, grid, tick }, e) => { const [x, y] = tileOf(at(w, e)), M = memo(w, e), b = w.get(e, 'Brain'); return treeBy(grid, x, y, 18, (i, tx, ty) => i !== M.noTree && leavesLeft(grid, i, tick) > 0.15 && dangerAt(b, tx, ty, tick) < 0.8); };
const spot = (ctx, e, M) => { if (ctx.tick < (M.shoreAt ?? 0)) return M.shore; M.shoreAt = ctx.tick + 200; const s = fishingSpot(ctx, e, M); return (M.shore = s ? { x: s.x, y: s.y, wx: s.wx, wy: s.wy, lake: s.lake } : null); };
// Un secadero con algo colgado y sin nadie despierto al lado.
function rackFor({ w, village }, e) {
  const p = at(w, e);
  for (const v of allVillages(village)) {
    const r = rackOf(w, v); if (r == null || !hungOn(w.get(r, 'Structure')).length) continue; const q = at(w, r); if (dist(p, q) > 48) continue;
    if ([...w.query('Person', 'Brain', 'Position')].some(o => { const b = w.get(o, 'Brain'); return !b.asleep && !b.inside && dist(at(w, o), q) < 7; })) continue;
    return { r, v, x: Math.floor(q.x), y: Math.floor(q.y) };
  }
  return null;
}
function thud(grid, x, y, r) { (grid.thuds ??= []).push({ x, y, r }); if (grid.thuds.length > 12) grid.thuds.shift(); }

export const BIGFOOT_JOBS = {
  // Se va atrás de los árboles, lejos del que lo mira. Llega, se agacha y espera a que se vaya.
  BfHide: {
    label: 'Lo vieron: se mete en el monte',
    start(ctx, e, job) { job.t = 0; job.still = 0; job.tries = 0; job.food = memo(ctx.w, e).loot?.food; this.go(ctx, e, job); },
    go(ctx, e, job) {
      const { w, grid } = ctx, M = memo(w, e), S = M.seen, p = at(w, e), from = S ?? null; job.tries++;
      const c = coverFrom(grid, p, from, 14, 1.2, (x, y) => !S || Math.hypot(x + 0.5 - S.x, y + 0.5 - S.y) > 6) ?? M.lair;
      job.ok = !!c && goTo(ctx, e, c[0], c[1], { maxNodes: 3000 }); w.get(e, 'Mover').run = !S || S.d < 9; job.at = ctx.tick;
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, M = memo(w, e), m = w.get(e, 'Mover'), S = M.seen, eyes = watched(M, tick); if (++job.t > 900) return 'DONE';
      if (walking(ctx, e)) { m.run = !S || S.d < 9 || tick - S.at < 40; return 'RUNNING'; }
      m.run = false; if (S) face(w, e, S.x);
      if (eyes && tick - job.at > 30 && job.tries < 7) { job.label = 'Lo siguen: se va más adentro del monte'; job.still = 0; this.go(ctx, e, job); return 'RUNNING'; }
      job.low = S && S.d < 9 && tick - S.at < 90; job.label = job.low ? 'Agachado atrás de un árbol, no se mueve' : 'Espía desde atrás de un árbol';
      return ++job.still < SHY * (0.7 + mindOf(w, e).nervous) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); ctx.w.get(e, 'Mover').run = false; M.watchAt = Math.max(M.watchAt ?? 0, ctx.tick + Math.round(0.15 * TPD)); if (job.t > 5) count(ctx.grid, 'pieGrandeSeVa'); },
  },
  // El que está de paso se vuelve a lo más tupido. Si quien juega lo mira, no desaparece: espera un rato, sigue con lo suyo y después prueba otra vez.
  BfLeave: {
    label: 'Se va a lo más tupido del monte',
    start(ctx, e, job) { const { w, grid } = ctx, p = at(w, e), M = memo(w, e), S = M.seen; job.t = 0; job.still = 0; const c = lairFor(w, grid, e) ?? coverFrom(grid, p, S, 14, 1.4); job.ok = !!c && (Math.hypot(c[0] + 0.5 - p.x, c[1] + 0.5 - p.y) < 1.2 || goTo(ctx, e, c[0], c[1], { maxNodes: 9000 })); },
    step(ctx, e, job) {
      if (!job.ok || ++job.t > 2500) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      job.label = 'Quieto en lo más tupido del monte'; job.low = true; return ++job.still < 200 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { memo(ctx.w, e).goAt = ctx.tick + Math.round((job.still ? 0.12 : 0.03) * TPD); },
  },
  // Se arrima al borde del monte y mira el pueblo.
  BfWatch: {
    label: 'Se arrima despacio a mirar el pueblo',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, M = memo(w, e), p = at(w, e), h = nearHome(w, p, 60); job.t = 0; if (h == null) { M.watchAt = tick + Math.round(TPD / 2); return; }
      const q = at(w, h), c = coverFrom(grid, { x: q.x, y: q.y }, null, 15, 0.6, (x, y) => Math.hypot(x - q.x, y - q.y) > 5); job.h = h;
      job.ok = !!c && goTo(ctx, e, c[0], c[1], { maxNodes: 9000 });
    },
    step(ctx, e, job) {
      const { w } = ctx; if (!job.ok || !w.has(job.h, 'Position')) return 'FAIL'; if (walking(ctx, e)) return ++job.t < 1500 ? 'RUNNING' : 'FAIL';
      const q = at(w, job.h); if (!job.at0) { job.at0 = ctx.tick; job.t = 0; count(ctx.grid, 'pieGrandeMira'); } face(w, e, q.x); job.label = 'Mira el pueblo desde atrás de un árbol';
      return ++job.t < 180 + 220 * mindOf(w, e).curious ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) {
      const M = memo(ctx.w, e), { tick, rng } = ctx, h = job.at0 && ctx.w.has(job.h, 'Position') ? at(ctx.w, job.h) : null; M.watchAt = tick + Math.round((job.ok ? 0.25 + 0.5 * mindOf(ctx.w, e).nervous : 0.4) * TPD);
      if (h && !watched(M, tick) && tick >= (M.throwAt ?? 0) && dist(h, at(ctx.w, e)) < 10 && rng() < 0.5) { M.aim = { house: job.h, x: h.x, y: h.y - 0.9 }; M.lob = tick; }   // a veces, antes de irse, una piedra al techo
      else if (h) M.knockAt = Math.min(M.knockAt ?? tick, tick);
    },
  },
  // Dos golpes con un palo contra el tronco, se queda escuchando, y otra vez.
  BfKnock: {
    label: 'Busca un tronco para golpear',
    start(ctx, e, job) { const i = trunk(ctx, e), W = ctx.grid.w; job.tree = i; job.n = 0; job.t = 0; job.ok = i >= 0 && goTo(ctx, e, i % W, (i / W) | 0, { adjacent: true, maxNodes: 500 }); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e); if (!job.ok || !grid.tree[job.tree]) return 'FAIL'; if (++job.t > 500) return 'FAIL';
      const f = treeFood(grid, job.tree); if (walking(ctx, e) && !job.near) return 'RUNNING';
      if (!job.at0) { const c = closeIn(ctx, e, f, job, { gap: 0.25 }); if (c !== 'there') return c === 'no' ? 'FAIL' : 'RUNNING'; job.at0 = tick; job.label = 'Golpea un tronco con un palo'; }
      face(w, e, f.x); const u = tick - job.at0;
      if (job.listen) { if (u < 60) return 'RUNNING'; job.listen = false; job.at0 = tick; return 'RUNNING'; }
      if (u % KNOCK_EVERY === Math.round(KNOCK_EVERY * 0.8)) { floatText(f.x, f.y - 1.2, '¡Toc, toc!', '#d8b98a'); burst(f.x, f.y - 1.8, 'leaf', rng); thud(grid, f.x, f.y - 0.4, 0.5); }
      if (u < KNOCK_EVERY * 3) return 'RUNNING';
      const p = at(w, e); if (!job.n++) { heardIt(w, grid, p.x, p.y, 20, 'golpes', tick); count(grid, 'pieGrandeGolpea'); }
      for (const q of all(w)) if (q !== e && dist(at(w, q), p) < 70) memo(w, q).answer = tick;
      if (job.n >= 2 || M.seen && tick - M.seen.at < 30) return 'DONE';
      job.listen = true; job.at0 = tick; job.label = 'Escucha si alguien le contesta'; return 'RUNNING';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); M.knockAt = ctx.tick + Math.round((job.n ? 0.22 + ctx.rng() * 0.3 : 0.05) * TPD); M.answer = 0; if (job.n) M.bother = Math.max(0, (M.bother ?? 0) - 12); },
  },
  // Levanta una piedra, la lleva atrás de la cabeza y la tira. A la gente le tira cerca, para que se vaya.
  BfThrow: {
    label: 'Levanta una piedra',
    start(ctx, e, job) { const { w, tick } = ctx, M = memo(w, e); stop(w, e); job.a = M.aim; job.ok = !!M.aim; job.stoop = true; job.at0 = tick; job.letGo = tick + 34; if (job.a) face(w, e, job.a.x); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, a = job.a, p = at(w, e); if (!job.ok) return 'FAIL'; stop(w, e);
      job.stoop = tick - job.at0 < 16; if (!job.stoop) job.label = a.house != null ? 'Le tira una piedra a una casa' : 'Tira una piedra para que se vayan';
      if (a.who != null && w.has(a.who, 'Position') && tick < job.letGo) { const q = at(w, a.who); a.x = q.x; a.y = q.y; } face(w, e, a.x);
      if (tick === job.letGo) {
        const off = a.house != null ? 0 : 0.7 + rng() * 0.8, an = rng() * 6.283, x1 = a.x + Math.cos(an) * off, y1 = a.y + Math.sin(an) * off * 0.7, hit = a.who != null && rng() < 0.12, T = Math.max(7, Math.round(Math.hypot(x1 - p.x, y1 - p.y) * 1.7));
        job.fly = { x0: p.x + (p.face ?? 1) * 0.5, y0: p.y - 1.5, x1: hit ? a.x : x1, y1: hit ? a.y : y1, at: tick, T, hit }; (grid.tossed ??= []).push(job.fly); if (grid.tossed.length > 20) grid.tossed.shift(); count(grid, 'pieGrandePiedra');
      }
      if (job.fly && tick === job.fly.at + job.fly.T) land(ctx, e, a, job.fly);
      return tick < job.letGo + Math.max(14, (job.fly?.T ?? 0) + 1) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); M.aim = null; M.lob = 0; M.throwAt = ctx.tick + (job.a?.house != null ? Math.round(0.6 * TPD) : 130); M.bother = Math.max(0, (M.bother ?? 0) - 30); },
  },
  BfHowl: {
    label: 'Huele el aire de la noche',
    start(ctx, e, job) { job.t = 0; stop(ctx.w, e); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e); job.t++; job.up = job.t > 30 && job.t < 90 || job.t > 112 && job.t < 160;
      if (job.t === 32 || job.t === 114) {
        job.label = 'Grita en la noche'; floatText(p.x, p.y - 2, '¡Uoooooh!', '#cfe0d8'); heardIt(w, grid, p.x, p.y, 30, 'grito', tick); alertAnimals(w, tick, p.x, p.y, 16, p.x, p.y, 'bigfoot', 'bigfoot', e);
        for (const q of all(w)) if (q !== e && dist(at(w, q), p) < 90) memo(w, q).answer = tick; if (job.t === 32) { count(grid, 'pieGrandeGrita'); const V = memo(w, e).visit; if (V) V.cry = 1; }
      }
      return job.t < 175 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { const M = memo(ctx.w, e); M.howlAt = ctx.tick + Math.round((0.45 + ctx.rng() * 0.6) * TPD); M.answer = 0; },
  },
  // Hojas y brotes, con la mano. Cuando ya tiene un puñado se sienta a comerlo.
  BfForage: {
    label: 'Busca hojas tiernas',
    start(ctx, e, job) { const i = leafy(ctx, e), W = ctx.grid.w, M = memo(ctx.w, e); job.tree = i; job.t = 0; job.ok = i >= 0 && goTo(ctx, e, i % W, (i / W) | 0, { adjacent: true, maxNodes: 1800 }); if (!job.ok) { M.noTree = i; M.leafAt = ctx.tick + 120; } },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'); if (!job.ok) return 'FAIL'; if (walking(ctx, e) && !job.near) return 'RUNNING';
      const tree = !!grid.tree[job.tree]; if (!tree && !grid.bush[job.tree]) return 'DONE';
      const f = tree ? treeFood(grid, job.tree) : bushFood(grid, job.tree), c = closeIn(ctx, e, f, job); if (c !== 'there') { if (c === 'no') memo(w, e).noTree = job.tree; return c === 'no' ? 'FAIL' : 'RUNNING'; }
      if (!job.t) remember(w.get(e, 'Brain'), 'food', f.x, f.y, tick, 0.5, 'hojas');
      job.sat = job.t % 120 >= 50; job.label = job.sat ? 'Sentado, come hojas y brotes' : 'Junta hojas tiernas con la mano'; if (!job.sat && job.t % 25 === 8) burst(f.x, f.y - 1.6, 'leaf', rng);
      if (++job.t % 10 === 0) { if (!takeLeaves(grid, job.tree, tick, 0.02)) { memo(w, e).noTree = job.tree; return 'DONE'; } n.hunger = Math.min(1, n.hunger + 0.022); n.thirst = Math.min(1, (n.thirst ?? 1) + 0.005); }
      return n.hunger < 0.95 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { memo(ctx.w, e).leafAt = ctx.tick + 40; if (job.t > 30) count(ctx.grid, 'pieGrandeHojas'); },
  },
  // Quieto en la orilla, con las manos sobre el agua; cuando pasa un pez lo saca de un manotazo.
  BfFish: {
    label: 'Va a pescar',
    start(ctx, e, job) { const M = memo(ctx.w, e), s = spot(ctx, e, M), [x, y] = tileOf(at(ctx.w, e)); Object.assign(job, { s, t: 0, miss: 0, hitAt: -99, ok: !!s && (x === s.x && y === s.y || goTo(ctx, e, s.x, s.y, { maxNodes: 3500 })) }); if (!job.ok) M.fishAt = ctx.tick + 400; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, s = job.s, p = at(w, e), n = w.get(e, 'Needs'), b = w.get(e, 'Brain'); if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      if (Math.hypot(s.x + 0.5 - p.x, s.y + 0.5 - p.y) > 1.2) return 'FAIL';
      if (job.sat) { if (++job.t < 80) return 'RUNNING'; n.hunger = Math.min(1, n.hunger + job.meal.v); job.sat = false; job.food = null; job.t = 0; return n.hunger < 0.9 ? 'RUNNING' : 'DONE'; }
      if (s.wx !== s.x) p.face = s.wx > s.x ? 1 : -1; job.label = 'Quieto en la orilla, espera un pez';
      if (tick >= job.hitAt + 30 && tick % 4 === 0) {
        const f = onesOf(grid, 'pfish').find(c => catchable(grid, c) && Math.hypot(c.x - p.x, c.y - p.y - FEET) < 2.2);
        if (f) {
          job.hitAt = tick; p.face = f.x > p.x ? 1 : -1; burst(f.x, f.y, 'splash', rng);
          if (rng() < 0.4) {
            const id = FISH_ID[f.sp ?? 0]; job.meal = { id, v: Math.max(0.1, mealFrac('bigfoot', id, f.sz ?? 1) * 1.5) }; die(f, 'pie grande'); const L = grid.lakes[f.L]; if (L) L.fish = Math.max(0, (L.fish ?? 0) - 1);
            ate(b, id, true, job.meal.v, 'bigfoot'); remember(b, 'food', s.x, s.y, tick, 1, 'peces'); count(grid, 'pieGrandePesca'); job.sat = true; job.food = 'fish'; job.t = 0; job.label = 'Sentado en la orilla, se come lo que pescó'; return 'RUNNING';
          }
          job.miss++; const a = Math.atan2(f.y - p.y, f.x - p.x); f.s = 'flee'; f.prey = null; f.t = 40; f.tx = f.x + Math.cos(a) * 1.8; f.ty = f.y + Math.sin(a) * 1.8;
        }
      }
      if (++job.t < 260 && job.miss < 5) return 'RUNNING'; (memo(w, e).noFish ??= {})[s.lake] = tick + 0.4 * TPD; return 'DONE';
    },
    end(ctx, e) { const M = memo(ctx.w, e); M.fishAt = Math.max(M.fishAt ?? 0, ctx.tick + Math.round(0.4 * TPD)); M.shoreAt = 0; },
  },
  // Se lleva lo que el pueblo colgó en el secadero, y se lo come en el monte.
  BfNet: {
    label: 'Va despacio hasta el secadero',
    start(ctx, e, job) { const M = memo(ctx.w, e); if (M.loot) { job.t = 0; job.ok = true; job.took = M.loot.n; job.food = M.loot.food; M.loot = undefined; stop(ctx.w, e); return; } const R = rackFor(ctx, e); job.t = 0; job.R = R && { r: R.r, id: R.v.id ?? 0, x: R.x, y: R.y }; job.ok = !!R && goTo(ctx, e, R.x, R.y, { adjacent: true, maxNodes: 9000 }); if (!job.ok) M.netAt = ctx.tick + Math.round(0.3 * TPD); },
    step(ctx, e, job) {
      const { w, grid, tick, village } = ctx, R = job.R, M = memo(w, e), n = w.get(e, 'Needs'), p = at(w, e); if (!job.ok || ++job.t > 2600) return 'FAIL'; if (walking(ctx, e)) return 'RUNNING';
      if (!job.took) {
        if (!w.has(R.r, 'Structure') || Math.hypot(p.x - R.x - 0.5, p.y - R.y - 0.5) > 2.4) return 'FAIL'; face(w, e, R.x + 0.5); const st = w.get(R.r, 'Structure'); job.label = 'Descuelga lo que hay en el secadero'; job.wait = (job.wait ?? 0) + 1; if (job.wait % 14 === 1) job.hitAt = tick; if (job.wait < 40) return 'RUNNING';
        const got = hungOn(st).splice(0, 3); if (!got.length) return 'FAIL'; job.took = got.length; job.food = got[0].k === 'fish' ? 'fish' : 'meat'; count(grid, 'pieGrandeRoba');
        const v = allVillages(village).find(q => (q.id ?? 0) === R.id); if (v) { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: 'Algo se llevó de noche lo que había en el secadero, y dejó unas huellas enormes' }); if (v.log.length > 30) v.log.shift(); }
        const c = coverFrom(grid, p, { x: R.x, y: R.y }, 13, 1.2) ?? M.lair; job.label = 'Se lleva la comida al monte'; if (c) goTo(ctx, e, c[0], c[1], { maxNodes: 4000 }); return 'RUNNING';
      }
      if (!job.sat) { job.sat = true; job.t = 0; job.eat = 0; job.label = 'Sentado, se come lo que se llevó del secadero'; }
      if (++job.eat % 60) return 'RUNNING'; n.hunger = Math.min(1, n.hunger + 0.13); return --job.took > 0 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); if (job.took > 0) M.loot = { n: job.took, food: job.food }; if (job.ok) M.netAt = ctx.tick + Math.round((job.took != null ? 1.4 : 0.12) * TPD); },
  },
  BfRest: {
    label: 'Vuelve a lo más cerrado del monte',
    start(ctx, e, job) { const { w } = ctx, l = memo(w, e).lair, p = at(w, e); job.t = 0; stop(w, e); if (l && Math.hypot(l[0] + 0.5 - p.x, l[1] + 0.5 - p.y) > 1.4) goTo(ctx, e, l[0], l[1], { maxNodes: 9000 }) || (memo(w, e).lair = null); },
    step(ctx, e, job) { const { w } = ctx; if (walking(ctx, e)) return ++job.t < 2500 ? 'RUNNING' : 'FAIL'; const n = w.get(e, 'Needs'); n.energy = Math.min(1, n.energy + 0.0002); w.get(e, 'Brain').resting = true; job.label = 'Sentado entre los árboles, espera la noche'; return ++job.t < 260 ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; },
  },
};
// Cayó la piedra: un poco de polvo, y el susto.
function land(ctx, e, a, f) {
  const { w, grid, tick, rng } = ctx; burst(f.x1, f.y1, 'dust', rng); thud(grid, f.x1, f.y1, 0.5);
  if (a.house != null) { floatText(f.x1, f.y1 - 0.5, '¡Toc!', '#d8b98a'); heardIt(w, grid, a.x, a.y, 6, 'piedra', tick); return; }
  if (a.who == null || !w.has(a.who, 'Brain')) return; const b = w.get(a.who, 'Brain'), K = b.bigfoot, H = w.get(a.who, 'Health');
  if (f.hit && H && dist(at(w, a.who), { x: f.x1, y: f.y1 }) < 1) { H.hp -= H.max * 0.06; H.cause = 'pie grande'; b.reel = tick; }
  if (K) { K.st = 'run'; K.at = tick; K.done = 0; K.track = 0; } b.nextThink = tick; const j = b.job; if (j && ['SpyBigfoot', 'TrackBigfoot'].includes(j.type)) j.ok = false;   // entendió el mensaje
}

// ---- cada tick (main.js) ---- Devuelve { news } o null.
export function bigfootSystem(w, grid, tick, dark, rain) {
  const L = all(w), P = grid.bigSteps;
  if (P?.length && tick % 100 === 0) { const keep = P.filter(s => tick - s.at < PRINTS); if (rain) for (const s of keep) s.at -= 400; grid.bigSteps = keep; }
  const seen = L.length || P?.length ? sights(w, grid, tick, L, dark) : null;
  for (const e of L) {
    const b = w.get(e, 'Brain'), M = memoOf(b), p = at(w, e), m = w.get(e, 'Mover'), S = seen?.get(e);
    if (S) {
      const fresh = !M.seen || tick - M.seen.at > 60; M.seen = { ...S, at: tick }; const t = w.get(S.who, 'Brain')?.job?.type;
      M.bother = Math.min(200, (M.bother ?? 0) + (S.d < 4 ? 5 : t === 'SpyBigfoot' || t === 'TrackBigfoot' ? 3 : 1)); if (fresh && !b.mad) b.nextThink = tick;   // siente que lo miran
    } else if (seen && M.bother) M.bother = Math.max(0, M.bother - 0.4);
    if (M.lob && tick - M.lob < 20 && b.job?.type !== 'BfThrow' && M.aim && !watched(M, tick) && !b.mad) { M.lob = 0; b.want = null; b.job = null; b.job = { type: 'BfThrow' }; BIGFOOT_JOBS.BfThrow.start({ w, grid, tick }, e, b.job); b.nextThink = Math.max(b.nextThink ?? 0, tick + 6); }
    // Las huellas, de un pie y del otro, donde el suelo es blando. Se marca una de cada dos pisadas: todas juntas parecían un camino de tierra.
    const q = M.foot; if (m.swim || m.aloft || b.inside) { M.foot = null; continue; }
    if (!q) { M.foot = { x: p.x, y: p.y, s: 1 }; continue; }
    const dx = p.x - q.x, dy = p.y - q.y, d = Math.hypot(dx, dy); if (d < (m.run ? 1.5 : 1.15)) continue;
    M.foot = { x: p.x, y: p.y, s: -q.s }; if (d > 2.6) continue;
    const ux = dx / d, uy = dy / d, x = p.x - uy * 0.27 * q.s, y = p.y + 0.34 + ux * 0.22 * q.s, tx = Math.floor(x), ty = Math.floor(y), i = ty * grid.w + tx;
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty, false) || isleTile(grid.map, i) || onRock(grid, tx, ty) || grid.road?.[i] || grid.built[i] || grid.farm[i]) continue;
    const R = (grid.bigSteps ??= []); R.push({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100, a: Math.round(Math.atan2(uy, ux) * 100) / 100, s: q.s, at: tick, by: e }); if (R.length > 180) R.shift();
  }
  const N = grid.bigNews; if (!N?.length) return null; grid.bigNews = null; return { news: N };
}

export function bigfootThought(w, e) {
  if (!isBigfoot(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job, M = memoOf(b);
  switch (j?.type) {
    case 'BfHide': return j.low ? 'Quieto. Que pase de largo.' : 'Me vieron. Al monte.';
    case 'BfLeave': return j.still ? 'Acá no me ve nadie.' : 'Ya anduve bastante. Me vuelvo adonde nadie llega.';
    case 'BfWatch': return j.at0 ? 'Adentro de esas cosas hay luz, y ruido. ¿Qué hacen?' : 'Quiero verlos otra vez. Que ellos no me vean a mí.';
    case 'BfKnock': return j.listen ? '¿Hay alguien más como yo?' : 'Que sepan que este monte tiene dueño.';
    case 'BfThrow': return j.a?.house != null ? 'A ver qué hacen si les tiro una.' : 'No los quiero lastimar. Quiero que se vayan.';
    case 'BfHowl': return '¿Me escucha alguno?';
    case 'BfForage': return 'Los brotes de arriba son los más tiernos.';
    case 'BfFish': return j.sat ? 'Fresco. Vale la pena mojarse las manos.' : 'Quieto... Ahí viene uno.';
    case 'BfNet': return j.took ? 'No se van a dar cuenta.' : 'Dejan la comida colgada, y de noche nadie la cuida.';
    case 'BfRest': return 'De día andan por todos lados. Mejor espero.';
  }
  if (M.seen && tickNow() - M.seen.at < TPD / 3) return 'Todavía andan por ahí. Los huelo.';
  return null;
}
export function bigfootText(w, e) {
  if (!isBigfoot(w, e)) return null; const n = [...w.query('Person', 'Brain')].filter(o => w.get(o, 'Brain').bigfoot?.n).length, k = all(w).length;
  if (memo(w, e).visit) return `Nadie lo trajo: anda de paso, y no se queda mucho. Cuando nadie lo mira, se mete en lo más tupido del monte y ya no está. ${n ? `Lo ${n === 1 ? 'vio una persona' : `vieron ${n} personas`}.` : 'Ninguna persona lo vio.'}`;
  return `Vive en soledad${k > 1 ? ', aunque sabe que hay otro' : ''}. De día se esconde en lo más cerrado del monte y sale de noche. ${n ? `Lo ${n === 1 ? 'vio una persona' : `vieron ${n} personas`}.` : 'Todavía nadie lo vio.'}`;
}
