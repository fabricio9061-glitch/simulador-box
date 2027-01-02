// Las serpientes, cada una como vive de verdad (Animal Diversity Web; SANBI; Discover Wildlife; National Zoo):
// · Culebra (pradera y bosque): no tiene veneno. Caza ranas en la orilla y cruza lagunas nadando. Si la agarran, larga un olor horrible y
//   se hace la muerta, panza arriba y con la lengua afuera.
// · Víbora cornuda (desierto): sale de noche. Se hunde en la arena con un meneo, de atrás para adelante, y quedan afuera los ojos y los
//   cuernitos. Así duerme de día y así caza: espera a que algo pase cerca. Molesta, frota las escamas y suena como una lima.
// · Cobra (sabana): sale de día y busca comida ella: ratones en sus cuevas, huevos, pichones y otras serpientes. No quiere pelear: se para,
//   abre el capuchón y sopla para que el otro se vaya. De noche se mete en una madriguera vacía.
// · Boa (selva): pasa el día enroscada en una rama y de noche espera quieta, ahí o al pie. No pica: agarra, se enrosca y aprieta. Después
//   tarda días en digerir. Es la única que pare las crías vivas; las otras ponen huevos escondidos en un lugar tibio y se van.
import { dozes } from './sleep.js';
import { onesOf } from '../world/kinds.js';
import { openSpot } from '../world/open-spot.js';
import { boaBough, strong } from '../world/boughs.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { SPECIES } from '../data/species.js';
import { isSnake } from '../data/snake-kinds.js?v=905';
import { B } from '../world/biomes.js';
import { lifeStage } from '../entities/spawn.js';
import { layEgg, rest } from '../systems/reproduction.js';
import { burrowById, hideable, residents } from '../world/warren.js';
import { shelterAt } from '../world/animal-life.js';
import { threatNear, tileOf } from './senses.js';
import { mindOf, dangerAt, raiseAlarm, remember } from './mind.js';
import { fightBack } from './fight.js';
import { trodOf } from './trodden.js';
import { hooks } from '../world/mad.js';
import { memoOf, count } from './ethology.js';
import { die, mindOfC, scared } from '../world/critter-mind.js';
import { goTo, walking } from './meerkats.js';
import { goTree } from '../world/monkeys.js';
import { catchLizard } from '../world/lizards.js';
import { freezing, heatSay, isCold, pace } from '../world/cold-blood.js?v=905';

const kindOf = (w, e) => w.get(e, 'Species')?.id;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const at = (grid, x, y) => y * grid.w + x;
const feed = (n, v) => { n.hunger = Math.min(1, n.hunger + v); };
// Arena suelta donde hundirse: ni pasto alto, ni una planta, ni nada construido.
const sandy = (grid, x, y) => { const i = at(grid, x, y); return grid.inside(x, y) && (grid.map.bio[i] === B.desert || grid.map.bio[i] === B.beach) && grid.passable(x, y) && !grid.tree[i] && !grid.bush[i] && !grid.built[i] && !grid.farm[i]; };
// El mejor lugar cerca, según lo que a cada una le importa. ok(x, y): puntaje, o null si no sirve.
function bestSpot(ctx, e, r, ok) {
  const { w, grid, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), [x, y] = tileOf(p); let best = null, bs = -1e9;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = x + dx, ty = y + dy, d = Math.hypot(dx, dy); if (d > r || !grid.inside(tx, ty)) continue;
    const v = ok(tx, ty); if (v == null) continue;
    const s = v - d * 0.06 - dangerAt(b, tx, ty) + rng() * 0.3;
    if (s > bs) { bs = s; best = [tx, ty]; }
  }
  return best;
}
// La boa elige un árbol con un pie libre donde subir, y que no tenga ya otra boa.
function pickTree(ctx, e, r) {
  const { w, grid } = ctx, taken = new Set();
  for (const o of w.query('Brain', 'Species')) if (o !== e && kindOf(w, o) === 'boa') { const t = w.get(o, 'Brain').perched ?? w.get(o, 'Brain').job?.tree; if (t != null) taken.add(t); }
  const best = bestSpot(ctx, e, r, (x, y) => { const i = at(grid, x, y); return !strong(grid, i) || taken.has(i) || !grid.inside(x, y + 1) || !grid.passable(x, y + 1) ? null : grid.map.bio[i] === B.jungle ? 0.6 : 0.2; });
  return best && at(grid, best[0], best[1]);
}
// Una madriguera vacía para pasar la noche (la cobra).
function emptyBurrow(ctx, e) {
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'); let best = null, bd = 14;
  for (const o of grid.burrows ?? []) {
    const d = Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y);
    if (d < bd && hideable(o) && !dangerAt(b, o.x, o.y) && !residents(w, o.id, tick).inside.length && !residents(w, o.id, tick).home.length) { bd = d; best = o; }
  }
  return best;
}
// Una rana sentada en la orilla, para la culebra.
function frogNear(grid, p, r) {
  let best = null, bd = r;
  for (const f of onesOf(grid, 'frog')) if (f.k === 'frog' && !f.gone && f.s === 'sit') { const d = dist(f, p); if (d < bd) { bd = d; best = f; } }
  return best;
}
// La otra orilla: en línea recta por el agua, a no más de diez casillas.
function farShore(ctx, e) {
  const { w, grid, rng } = ctx, p = w.get(e, 'Position'), wet = (x, y) => (grid.lakeWet?.[at(grid, x, y)] ?? 0) > 0;
  for (let k = 0; k < 24; k++) {
    const a = rng() * 6.283; let n = 0;
    for (let r = 1; r <= 11; r += 0.5) {
      const x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r);
      if (!grid.inside(x, y)) break;
      if (wet(x, y)) { n++; continue; }
      if (n >= 4 && grid.passable(x, y)) return [x + 0.5, y + 0.5];
      if (n || r > 1.6 || !grid.passable(x, y)) break;
    }
  }
  return null;
}
// El que se le arrima a la cobra: alguien grande y despierto que no es su comida.
const SMALL = new Set(['mouse', 'rabbit', 'chicken', 'meerkat']);
function crowding(w, e, r) {
  const p = w.get(e, 'Position'); let best = null, bd = r;
  for (const o of w.query('Species', 'Position', 'Health', 'Brain')) {
    if (o === e || SMALL.has(kindOf(w, o)) || isSnake(kindOf(w, o))) continue;
    const q = w.get(o, 'Position'); if (Math.abs(q.x - p.x) > bd || Math.abs(q.y - p.y) > bd) continue;
    const b = w.get(o, 'Brain'), d = dist(p, q); if (d >= bd || b.asleep || b.inDen || b.inside) continue;
    bd = d; best = o;
  }
  return best;
}

export function snakeScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, id = kindOf(w, e); if (!isSnake(id) || o.FleeFire > 0) return;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, sp = SPECIES[id], night = clock.isNight, thirst = n.thirst ?? 1, [x, y] = tileOf(w.get(e, 'Position'));
  const dry = !w.get(e, 'Mover')?.swim && !w.get(e, 'Mover')?.out, full = b.digest && tick < b.digest;
  if (job !== 'BurySand') b.buried = false;                               // (al cargar una partida las tareas empiezan de nuevo)
  if (job !== 'Perch') b.perched = null;
  if (job === 'Trodden' || trodOf(b, tick)) { o.Trodden = 7; return; }
  if (o.SwimHome > 0.9 && job === 'SwimHome') return;                    // se está yendo de la isla de hielo
  if (job !== 'SwimAcross' && job !== 'SwimHome' && w.get(e, 'Mover')?.stroke) w.get(e, 'Mover').stroke = false;
  o.Follow = 0; o.Regroup = 0; o.Play = 0;                                             // nacen sabiendo todo: ninguna sigue a su madre
  if (isCold(b)) { o.Hunt = (o.Hunt ?? 0) * (n.hunger < 0.15 ? 0.8 : 0.4); o.Play = 0; }   // con frío casi no caza: gasta poco y espera el sol
  if (b.toLay) { o.LayEggs = o.Flee > 0 ? 0 : 2; }
  if (id === 'snake') {
    if (job === 'PlayDead') { o.PlayDead = 6; return; }
    const t = o.Flee > 0 && tick > (M.dead ?? 0) ? threatNear(w, e) : null;
    if (t && t.d < 2.4 && lifeStage(w, e) !== 'young') { M.dead = tick + 60; if (ctx.rng() < 0.66) o.PlayDead = 6; }   // dos de cada tres lo hacen
    if (o.Flee > 0) return;
    const eat = n.hunger < (job === 'FrogHunt' ? 0.9 : 0.75) && !full && tick > (M.frogAt ?? 0) && !(o.Hunt > 0);
    o.FrogHunt = eat ? ((1 - n.hunger) * 1.6 + 0.25) * (isCold(b) ? 0.4 : 1) : 0;
    o.SwimAcross = job === 'SwimAcross' ? (b.job.on ? 5 : 0.8) : dry && !night && !full && !isCold(b) && n.energy > 0.4 && tick > (M.swimAt ?? 0) ? 0.35 : 0;
  } else if (id === 'viper') {
    const under = b.buried, near = under && b.job?.near > tick;
    if (under && !(w.get(e, 'Health').hp < w.get(e, 'Health').max * 0.6)) { o.Flee = 0; o.Alert = 0; if (!near) o.Hunt = 0; }   // confía en que no la ven, y no sale si la presa no está encima
    const need = n.hunger < 0.08 || thirst < 0.12;
    if (!night && !need) { o.BurySand = 0.98; o.Wander = 0; o.Sleep = under ? 0 : o.Sleep; }
    else if (night && n.hunger < 0.75 && !full) o.BurySand = job === 'BurySand' ? 0.9 : tick > (M.buryAt ?? 0) ? 0.62 : 0;
    if (tick < (M.noSand ?? 0)) o.BurySand = 0;
  } else if (id === 'cobra') {
    if (job === 'HoodUp') { o.HoodUp = 6; return; }
    if (tick > (M.hood ?? 0) && !b.asleep && !b.inDen && !(job === 'Hunt' && b.job.eat)) { const f = crowding(w, e, 2.9); if (f != null) { M.foe = f; o.HoodUp = 6; return; } }
    if (o.Flee > 0) return;
    if (night && n.hunger > 0.15 && thirst > 0.15) o.InHole = job === 'InHole' ? 1.25 : tick > (M.holeAt ?? 0) && emptyBurrow(ctx, e) ? 1.05 : 0;
  } else if (id === 'boa') {
    if (b.perched != null) { o.Flee = 0; o.Alert = 0; o.Sleep = 0; if (!(b.job?.near > tick)) o.Hunt = 0; }
    if (o.Flee > 0) return;
    const need = n.hunger < 0.06 || thirst < 0.15;
    o.Perch = b.job?.catch ? 1.4 : need || tick < (M.perchAt ?? 0) || w.has(e, 'Pregnancy') && w.get(e, 'Pregnancy').dueAt - tick < 0.2 * TPD ? 0 : !night || full ? 0.98 : job === 'Perch' ? 0.8 : 0.5;
    if (full && o.Perch) o.Larder = 0;                                   // digiere arriba, donde nadie la molesta
  }
}

// La presa que pasa al alcance de la que espera quieta: avisa a Hunt para que salte.
function lurk(ctx, e, job, r) {
  const { w, tick } = ctx, sp = SPECIES[kindOf(w, e)], p = w.get(e, 'Position'), n = w.get(e, 'Needs');
  if (n.hunger > 0.85 || (tick + e) % 5 || (w.get(e, 'Brain').digest ?? 0) > tick) return null;
  for (const o of w.query('Species', 'Position', 'Health')) {
    const id = kindOf(w, o); if (!sp.prey.includes(id) && !(sp.preyYoung.includes(id) && lifeStage(w, o) === 'young')) continue;
    const ob = w.get(o, 'Brain'); if (ob?.inDen || w.get(o, 'Livestock')?.penned || dist(w.get(o, 'Position'), p) > r) continue;
    job.near = tick + 30; w.get(e, 'Brain').nextThink = tick; return o;
  }
  return null;
}

export const SNAKE_JOBS = {
  // ---- la víbora cornuda ----
  BurySand: {
    label: 'Busca arena suelta',
    start(ctx, e, job) {
      const { grid, tick, w } = ctx, s = bestSpot(ctx, e, 9, (x, y) => (sandy(grid, x, y) ? 0.4 + 0.3 * shelterAt(grid, x, y) : null));
      Object.assign(job, { t: 0, dug: 0, ok: !!s && goTo(ctx, e, s[0], s[1], { maxNodes: 700 }) });
      if (!job.ok) memoOf(w.get(e, 'Brain')).noSand = tick + 400;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), night = ctx.clock.isNight;
      if (job.dug < 40) { job.dug++; job.label = 'Se hunde en la arena meneando el cuerpo'; if (job.dug % 8 === 0) burst(p.x, p.y, 'dust', rng); return 'RUNNING'; }
      if (!b.buried) { b.buried = true; count(grid, 'viboraEnterrada'); }
      b.resting = true; n.energy = Math.min(1, n.energy + 0.0009);
      job.label = night ? 'Enterrada: espera que pase una presa' : 'Enterrada en la arena, con los ojos afuera';
      lurk(ctx, e, job, 1.5);
      if ((tick + e) % 10 === 0 && n.hunger < 0.9) {                       // lo chico que le pasa por delante de la boca
        for (const c of onesOf(grid, 'scorpion')) if (c.k === 'scorpion' && !c.gone && !(c.z > 0.1) && c.s !== 'home' && dist(c, p) < 0.9 && rng() < 0.25) { die(c, 'víbora cornuda'); feed(n, 0.12); count(grid, 'viboraAtrapa'); break; }
        for (const g of grid.bugs ?? []) if ((g.k === 'cricket' || g.k === 'hopper') && !g.gone && dist(g, p) < 0.8 && rng() < 0.25) { die(g, 'víbora cornuda'); feed(n, 0.05); count(grid, 'viboraAtrapa'); break; }
        for (const c of onesOf(grid, 'lizard')) if (c.k === 'lizard' && !c.gone && !(c.z > 0.1) && c.s !== 'den' && dist(c, p) < 0.9 && rng() < 0.25) { feed(n, 0.14 * catchLizard(grid, rng, c, 'víbora cornuda', tick, p)); count(grid, 'viboraAtrapa'); break; }
      }
      const f = (tick + e) % 10 === 0 && tick > (job.rasp ?? 0) ? crowding(w, e, 1.7) : null;
      if (f != null) { job.rasp = tick + 160; count(grid, 'viboraRaspa'); floatText(p.x, p.y - 0.4, '¡Sss!', '#e0c890'); if (rng() < 0.6) { const fb = w.get(f, 'Brain'); if (!w.has(f, 'Person')) { fb.retreat = { x: p.x, y: p.y, until: tick + 60 }; fb.nextThink = tick; } remember(fb, 'danger', p.x, p.y, tick, 0.5, 'viper'); } }
      return ++job.t > (night ? 900 : 4000) ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'), p = ctx.w.get(e, 'Position'); if (b.buried) burst(p.x, p.y, 'dust', ctx.rng); b.buried = false; b.resting = false; memoOf(b).buryAt = ctx.tick + 250 + ctx.rng() * 350; },
  },
  // ---- la cobra ----
  HoodUp: {
    label: 'Se para y abre el capuchón',
    start(ctx, e, job) { const { w, grid } = ctx; job.foe = memoOf(w.get(e, 'Brain')).foe; job.t = 0; job.gone = 0; w.get(e, 'Mover').path = []; count(grid, 'cobraAvisa'); const p = w.get(e, 'Position'); floatText(p.x, p.y - 1, '¡Sss!', '#c8e07a'); },
    step(ctx, e, job) {
      const { w, tick, rng } = ctx, f = job.foe, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), q = f != null && w.has(f, 'Health') ? w.get(f, 'Position') : null;
      if (!q || ++job.t > 260) return 'DONE';
      const d = dist(p, q); p.face = q.x >= p.x ? 1 : -1;
      if (d > 3.4) return ++job.gone > 25 ? 'DONE' : 'RUNNING';
      job.gone = 0;
      if (job.t === 12 || job.t % 60 === 0) {                              // el que la ve parada, casi siempre lo piensa mejor
        const fb = w.get(f, 'Brain'), m = mindOf(w, f), person = w.has(f, 'Person');
        remember(fb, 'danger', p.x, p.y, tick, person ? 0.8 : 0.6, 'cobra');
        if (kindOf(w, f) !== 'ratel' && !person && rng() < 0.55 + 0.35 * m.nervous) { fb.retreat = { x: p.x, y: p.y, until: tick + 110 }; fb.nextThink = tick; (fb.cooldown ??= {}).Hunt = tick + 300; count(ctx.grid, 'cobraEspanta'); }
        floatText(p.x, p.y - 1, '¡Sss!', '#c8e07a');
      }
      return 'RUNNING';
    },
    end(ctx, e, job) {                                                     // y apenas puede, se va ella
      const { w, tick, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), q = job.foe != null && w.has(job.foe, 'Health') ? w.get(job.foe, 'Position') : null, p = w.get(e, 'Position');
      M.hood = tick + 220 + rng() * 200; if (q && dist(p, q) < 6) b.retreat = { x: q.x, y: q.y, until: tick + 90 };
    },
  },
  InHole: {
    label: 'Busca una madriguera vacía para dormir',
    start(ctx, e, job) { const h = emptyBurrow(ctx, e); job.id = h?.id; job.t = 0; job.ok = !!h && goTo(ctx, e, h.x, h.y, { maxNodes: 900 }); },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, h = burrowById(grid, job.id), b = w.get(e, 'Brain'), n = w.get(e, 'Needs');
      if (!job.ok || !h || !hideable(h)) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (!b.inDen && residents(w, h.id, tick).inside.some(o => o !== e)) return 'FAIL';   // llegó otro antes
      if (!b.inDen) count(grid, 'cobraDuermeEnCueva');
      b.inDen = true; b.burrow = h.id; b.asleep = dozes(b, n); b.resting = !b.asleep; job.label = b.asleep ? 'Duerme en una madriguera vacía' : 'Quieta en una madriguera vacía';
      return ctx.clock.isNight || n.sleep < 0.6 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.inDen = b.asleep = b.resting = false; b.burrow = null; memoOf(b).holeAt = ctx.tick + 500; },
  },
  // ---- la boa ----
  Perch: {
    label: 'Busca un árbol donde enroscarse',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, i = pickTree(ctx, e, 10); Object.assign(job, { tree: i, t: 0, up: 0, ok: false });
      if (i == null || !goTo(ctx, e, i % grid.w, ((i / grid.w) | 0) + 1, { maxNodes: 900 })) { memoOf(w.get(e, 'Brain')).perchAt = tick + 400; return; }
      job.ok = true; job.long = 700 + ctx.rng() * 1100;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), i = job.tree, x = i % grid.w, y = (i / grid.w) | 0, night = ctx.clock.isNight;
      if (!strong(grid, i)) return 'FAIL';
      if (job.up < 60) {                                                   // trepa por el tronco, despacio
        job.from ??= { x: p.x, y: p.y }; const u = ++job.up / 60, [bx, by, bz] = boaBough(grid, i); job.pz = Math.max(0.01, u * bz);
        p.x = job.from.x + (x + 0.5 - job.from.x) * Math.min(1, u * 1.6) + (bx - x - 0.5) * Math.max(0, u * 4 - 3); p.y = job.from.y + (by - job.from.y) * u; job.label = 'Trepa por el tronco'; return 'RUNNING';
      }
      if (b.perched == null) { b.perched = i; count(grid, 'boaEnArbol'); }
      if (job.catch) { pressUp(ctx, e, job); return 'RUNNING'; }
      b.resting = true; n.energy = Math.min(1, n.energy + 0.0007);
      job.label = (b.digest ?? 0) > tick ? 'Enroscada en una rama, haciendo la digestión' : night ? 'Quieta en la rama, esperando que pase una presa' : 'Enroscada en una rama';
      if (night || n.hunger < 0.4) {
        lurk(ctx, e, job, 1.7);
        if ((tick + e) % 10 === 0 && n.hunger < 0.8 && !((b.digest ?? 0) > tick)) for (const c of grid.critters ?? []) {   // lo que se le posa en el árbol
          if (c.gone || !(c.k === 'parrot' || c.k === 'toucan' || (c.k === 'monkey' && c.young) || c.k === 'squirrel' || c.k === 'frog') || dist(c, p) > 1.3 || rng() > 0.02 * (1.3 - mindOfC(c).nervous)) continue;
          seizeUp(ctx, e, job, c); break;
        }
      }
      return ++job.t > job.long && night ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position');
      if (job.catch) { job.catch.coil = 0; job.catch = null; job.squeeze = false; }   // la bajaron de golpe: la presa queda libre
      if (job.pz) { const x = job.tree % grid.w, y = ((job.tree / grid.w) | 0) + 1; p.x = x + 0.5; p.y = grid.passable(x, y) ? y + 0.4 : job.from.y; }   // se descuelga al pie
      job.pz = 0; b.perched = null; b.resting = false; memoOf(b).perchAt = Math.max(memoOf(b).perchAt ?? 0, tick + 150 + rng() * 300);
    },
  },
  // ---- la culebra ----
  FrogHunt: {
    label: 'Busca ranas en la orilla',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, f = frogNear(grid, w.get(e, 'Position'), 16); job.t = 0; job.frog = f; job.ok = !!f && goTo(ctx, e, Math.floor(f.x), Math.floor(f.y), { adjacent: true, maxNodes: 1200 });
      if (!job.ok) memoOf(w.get(e, 'Brain')).frogAt = tick + 500;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      const { w, tick } = ctx, f = job.frog, p = w.get(e, 'Position'), b = w.get(e, 'Brain');
      if (f.gone) return 'DONE';
      job.label = 'Se acerca despacio a una rana';
      if (walking(ctx, e)) return dist(p, f) > 18 ? 'FAIL' : 'RUNNING';
      if (dist(p, f) > 2) { memoOf(b).frogAt = tick + 200; return 'DONE'; }   // se tiró al agua
      job.label = 'Quieta, al lado de una rana'; p.face = f.x >= p.x ? 1 : -1;   // el bocado lo resuelven las ranas (world/critters.js)
      if (++job.t > 120) { memoOf(b).frogAt = tick + 300; return 'DONE'; }
      return 'RUNNING';
    },
  },
  SwimAcross: {
    label: 'Va hasta la orilla',
    start(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, s = bestSpot(ctx, e, 8, (x, y) => (grid.passable(x, y) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, c]) => grid.inside(x + a, y + c) && grid.lakeWet?.[at(grid, x + a, y + c)]) ? 0.4 : null));
      memoOf(w.get(e, 'Brain')).swimAt = tick + (0.5 + rng()) * TPD; job.t = 0; job.ok = !!s && goTo(ctx, e, s[0], s[1], { maxNodes: 600 });
    },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx, p = w.get(e, 'Position'), m = w.get(e, 'Mover');
      if (!job.ok) return 'FAIL';
      if (!job.on) {
        if (walking(ctx, e)) return 'RUNNING';
        job.to = farShore(ctx, e); if (!job.to) return 'DONE';
        job.on = true; m.stroke = true; m.swim = 1; count(grid, 'culebraNada'); burst(p.x, p.y, 'splash', rng);
      }
      job.label = 'Cruza el agua nadando'; job.t++; m.swim = 1;
      const dx = job.to[0] - p.x, dy = job.to[1] - p.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.1) p.face = dx > 0 ? 1 : -1;
      if (d < 0.08 || job.t > 900) { m.swim = 0; return 'DONE'; }
      const v = Math.min(d, 0.036 * pace(w.get(e, 'Brain'))); p.x += dx / d * v; p.y += dy / d * v; return 'RUNNING';
    },
    end(ctx, e, job) { const m = ctx.w.get(e, 'Mover'), p = ctx.w.get(e, 'Position'); m.stroke = false; if (job.on) m.swim = ctx.grid.passable(Math.floor(p.x), Math.floor(p.y)) ? 0 : 2; },   // si la cortan en el medio, sigue hasta la orilla más cercana (world/flood.js)
  },
  PlayDead: {
    label: 'Se hace la muerta',
    start(ctx, e, job) { const { w, grid } = ctx; job.t = 0; job.long = 130 + ctx.rng() * 110; w.get(e, 'Mover').path = []; job.foe = threatNear(w, e)?.e ?? null; count(grid, 'culebraSeHaceLaMuerta'); },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, f = job.foe; job.label = 'Se hace la muerta y larga un olor horrible';
      if (job.t === 20 && f != null && w.has(f, 'Health')) {               // el cazador la huele, la ve floja, y muchas veces la deja
        const fb = w.get(f, 'Brain'); if (rng() < 0.6) { (fb.cooldown ??= {}).Hunt = tick + 500; fb.retreat = { ...w.get(e, 'Position'), until: tick + 90 }; fb.nextThink = tick; count(grid, 'culebraEngaña'); }
      }
      if (++job.t > job.long) { const t = threatNear(w, e); if (!t || t.d > 4 || job.t > 420) return 'DONE'; }
      return 'RUNNING';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).dead = ctx.tick + 0.4 * TPD; },
  },
  // ---- los huevos de las tres que ponen ----
  LayEggs: {
    label: 'Busca un lugar tibio y escondido para sus huevos',
    start(ctx, e, job) {
      const { w, grid } = ctx, viper = kindOf(w, e) === 'viper', s = bestSpot(ctx, e, 8, (x, y) => (!grid.passable(x, y) || grid.lakeWet?.[at(grid, x, y)] || !openSpot(grid, x + 0.5, y + 0.6, [0.42, 0.25, 0.1]) ? null : viper ? (sandy(grid, x, y) ? 1 : 0) : shelterAt(grid, x, y) * 1.2 + (grid.grass[at(grid, x, y)] ?? 0) * 0.5));
      job.t = 0; if (s) goTo(ctx, e, s[0], s[1], { maxNodes: 600 });
    },
    step(ctx, e, job) {
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), L = b.toLay, sp = SPECIES[kindOf(w, e)]; if (!L) return 'DONE';
      job.label = 'Pone sus huevos';
      if (++job.t < 60) return 'RUNNING';
      L.genes.forEach((g, i) => { const q = w.get(layEgg(w, e, tick, true, g, L.father, i, true), 'Position'), r = Math.floor(i / 3); q.x = Math.floor(q.x) + 0.22 + (i % 3) * 0.28 - (r % 2) * 0.1 + 0.05; q.y = Math.floor(q.y) + 0.4 + r * 0.17; });   // uno al lado del otro, sin taparse
      b.toLay = null; rest(w, e, tick, sp.gestationDays * sp.restAfterBirth); count(grid, 'huevosSerpiente'); return 'DONE';
    },
  },
};

// La boa ya agarró a la presa: se enrosca y aprieta (lo llama Hunt, en jobs/animal-jobs.js).
// La presa no se queda quieta: patalea, muerde y grita, cada vez con menos fuerza, y los suyos que la ven pueden venir a sacársela de encima. Pasa de verdad: los monos
// capuchinos le sacaron una cría a una boa a mordiscos y tirones, en 18 segundos (Jack et al., Scientific Reports, 2020). Si a la boa le duele mucho, larga.
// ---- la que agarra arriba del árbol ----
// Muerde, enrosca y aprieta: la sangre deja de llegarle enseguida, pero no muere al instante. Mientras tanto aletea o patalea, y se puede zafar. A una cría de mono la
// tropa la puede venir a rescatar, como se vio en los monos capuchinos: cada grande decide si va, y le pegan y la muerden hasta que la suelta.
export function seizeUp(ctx, e, job, c) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), monkey = c.k === 'monkey';
  job.catch = c; job.squeeze = true; job.n = 0; job.saves = []; job.from2 = { x: c.x, y: c.y, z: c.z ?? 0 }; c.coil = tick + 3; w.get(e, 'Brain').resting = false; count(grid, 'boaAgarraEnArbol');
  burst(c.x, c.y - (c.z ?? 0), monkey || c.k === 'squirrel' || c.k === 'frog' ? 'dust' : 'feather'); if (monkey) floatText(c.x, c.y - (c.z ?? 0) - 0.5, '¡IIIIH!');
  for (const o of grid.critters ?? []) {
    if (o === c || o.gone || o.young || o.coil > tick || o.k !== c.k || dist(o, p) > 6 || (monkey && o.troop !== c.troop)) continue;
    const m = mindOfC(o); scared(o, p.x, p.y, tick, 'boa', 0.7);
    if (monkey && !['sleep', 'flee', 'bed'].includes(o.s) && m.bold + (c.mom === o ? 0.6 : 0) - m.nervous * 0.3 > 0.25 + rng() * 0.4 && goTree(grid, o, job.tree)) job.saves.push(o);
  }
}
function pressUp(ctx, e, job) {
  const { w, grid, tick, rng } = ctx, c = job.catch, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), k = ++job.n, F = job.from2, monkey = c.k === 'monkey', need = c.k === 'frog' ? 30 : monkey ? 130 : 70;
  const free = quit => { job.catch = null; job.squeeze = false; c.coil = 0; b.digest = Math.max(b.digest ?? 0, quit ? tick + 400 : 0); scared(c, p.x, p.y, tick, 'boa', 0.9); if (c.vh != null) c.vh = Math.max(0.1, c.vh - 0.25 * k / need); hooks.bolt?.(c, p, tick); count(grid, quit ? 'laBoaLargaEnArbol' : 'seZafaEnArbol'); };
  if (c.gone || c.aloft) { job.catch = null; job.squeeze = false; return; }
  const u = Math.min(1, k / 8), live = 1 - k / need, sh = k % 6 < 3 ? 0.03 * live : -0.03 * live; b.resting = false; c.coil = tick + 3;
  c.x = F.x + (p.x - F.x) * u + sh; c.y = F.y + (p.y + 0.02 - F.y) * u; c.z = F.z + ((job.pz ?? 0.6) + 0.12 - F.z) * u; if (live > 0.3 && k % 11 === 0) c.face = -(c.face ?? 1);
  job.label = job.saves.length && k > 20 ? 'La tropa vino a sacarle la presa' : 'Aprieta lo que agarró, arriba del árbol';
  if (live > 0.3 && k % 16 === 8) { burst(c.x, c.y - c.z, monkey || c.k === 'squirrel' || c.k === 'frog' ? 'dust' : 'feather'); if (rng() < (monkey ? 0.02 : 0.04) * (1 + live)) return free(false); }
  if (k % 12 === 6) for (const o of job.saves) if (!o.gone && dist(o, p) < 1.4 && rng() < 0.35) {   // le pegan y la muerden
    const H = w.get(e, 'Health'); o.face = p.x > o.x ? 1 : -1; H.hp -= Math.min(H.hp * 0.5, H.max * 0.035); H.cause = 'pelea'; burst(p.x, p.y - (job.pz ?? 0), 'dust'); job.hits = (job.hits ?? 0) + 1;
    if (rng() < 0.07 * job.hits) { count(grid, 'rescatadoDeLaBoa'); return free(true); }
  }
  if (k < need) return;
  job.catch = null; job.squeeze = false; die(c, 'boa'); if (!c.gone) return;
  feed(n, c.k === 'frog' ? 0.06 : c.k === 'squirrel' ? 0.15 : monkey ? 0.8 : 0.4); if (c.k !== 'frog') b.digest = tick + Math.round(TPD * 1.2); count(grid, 'boaAtrapaEnArbol');
}

export function squeeze(ctx, e, job) {
  const { w, tick, rng, grid } = ctx, t = job.held, h = w.get(t, 'Health'), p = w.get(e, 'Position'), b = w.get(e, 'Brain');
  if (!h || h.hp <= 0 || w.has(t, 'Carcass')) { job.held = null; job.squeeze = false; return 'RUNNING'; }
  const q = w.get(t, 'Position'), tb = w.get(t, 'Brain'), m = w.get(t, 'Mover');
  const loose = quit => {
    job.held = null; job.squeeze = false;
    if (tb) { tb.hold = null; tb.nextThink = tick; tb.retreat = { x: p.x, y: p.y, until: tick + 150 }; remember(tb, 'danger', p.x, p.y, tick, 1, 'boa'); }
    if (quit) { b.retreat = { x: q.x, y: q.y, until: tick + 240 }; (b.cooldown ??= {}).Hunt = tick + 500; } count(grid, quit ? 'laBoaLarga' : 'seZafaDeLaBoa'); return 'FAIL';
  };
  if (dist(p, q) > 1.6) { job.held = null; job.squeeze = false; return 'FAIL'; }
  job.squeeze = true; job.label = 'Se enrosca en la presa y aprieta'; const left = h.hp / h.max;
  m.path.length = 0; m.run = false;
  if (tb) { tb.asleep = false; tb.hold = { until: tick + 6, label: left > 0.6 ? 'La agarró una boa: patalea y muerde' : left > 0.25 ? 'La boa la aprieta: casi no puede respirar' : 'Ya no le quedan fuerzas', score: 9, grip: left > 0.25, face: e }; if (tb.job?.type !== 'Hold') tb.nextThink = tick; else tb.job.foe = e; }
  p.x += (q.x - p.x) * 0.3; p.y += (q.y + 0.04 - p.y) * 0.3;
  h.hp -= h.max * 0.012; h.cause = 'boa'; job.grip = (job.grip ?? 0) + 1;
  if (h.hp <= 0) { count(grid, 'boaAprieta'); return 'RUNNING'; }
  if (job.grip % 14 === 7 && left > 0.25 && rng() < 0.35 + left * 0.6) {   // un tirón: se retuerce y le pega con lo que tiene
    const r = fightBack(w, rng, tick, e, t, { cornered: true, pinned: true }); count(grid, r ? 'leDaALaBoa' : 'forcejeaConLaBoa'); burst(q.x, q.y, 'dust'); if (tb) { raiseAlarm(ctx, t, p.x, p.y, 'boa'); }
    if (r?.dead) return 'DONE'; if (r?.quit) return loose(true);
  }
  if (job.grip % 20 === 10) hooks.saw?.(w, grid, tick, e, t, false);       // los suyos que lo ven (ai/witness.js)
  if (tick % 10 === 0 && rng() < 0.004 * h.max * left) return loose();     // la grande se le puede zafar
  return 'RUNNING';
}

export function snakeThought(w, e, tick) {
  const id = kindOf(w, e); if (!isSnake(id)) return '';
  const b = w.get(e, 'Brain'), j = b.job;
  if (freezing(b)) return heatSay(b);
  switch (j?.type) {
    case 'Bask': return isCold(b) ? 'Tengo el cuerpo duro de frío. Me estiro al sol y espero.' : 'Un poco más de sol y salgo a buscar comida.';
    case 'BurySand': return b.buried ? j.near > tick ? 'Ahí viene. Un poquito más cerca...' : 'Solo se me ven los ojos. Nadie sabe que estoy acá.' : j.dug ? 'Me hundo de a poquito...' : 'Quiero arena suelta, tibia.';
    case 'HoodUp': return '¡No te acerques! No quiero morderte, pero puedo.';
    case 'InHole': return b.inDen ? 'El que la cavó ya no vuelve. Duermo acá.' : 'Esa cueva parece vacía.';
    case 'Perch': return b.perched != null ? (b.digest ?? 0) > tick ? 'Comí para varios días. No me muevo de acá.' : 'Quieta, muy quieta. Alguien va a pasar.' : 'Desde arriba se ve mejor, y nadie me pisa.';
    case 'FrogHunt': return 'Despacito... las ranas no miran para este lado.';
    case 'SwimAcross': return j.on ? 'En el agua soy más rápida que en el pasto.' : 'Voy a cruzar nadando.';
    case 'PlayDead': return 'Estoy muerta. Muertísima. Y tengo un olor espantoso.';
    case 'LayEggs': return 'Que quede tibio y que nadie los vea.';
    case 'Hunt': return j.squeeze ? 'Aprieto un poco más cada vez que larga el aire.' : '';
  }
  return '';
}
