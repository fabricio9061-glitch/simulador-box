// Lo que hace el que tiene un arco, además de salir a cazar (HuntGame, villager-jobs.js): tirarle de lejos al lobo o al enemigo que se mete
// en el pueblo, cazar un pato en la orilla y volver a buscar las flechas que erró. El tiro en sí está en world/bow.js.
import { meatIn } from '../../entities/meat.js';
import { felt } from '../../world/felt.js';
import { onesOf } from '../../world/kinds.js';
import { findPath } from '../pathfinding.js';
import { tileOf, threatNear } from '../senses.js';
import { floatText } from '../../core/fx.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { countOf, put, total } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { nameOf } from '../../world/family.js';
import { practice, skill } from '../../world/skills.js';
import { hostilesNear } from '../../world/military.js';
import { guardHit } from '../../world/shield.js';
import { die, scared } from '../../world/critter-mind.js';
import { mindOf, aName } from '../mind.js';
import { shootable, arrowed } from '../stand.js';
import { QUIVER, RANGE, aim, arrowDamage, bowOdds, bowReady, shotLands, stuckNear, wearKnife } from '../../world/bow.js?v=901';
import { abroadText, tookAbroad, trackAbroad } from '../../world/claims.js?v=901';
import { humOf, tally } from '../../world/brawl.js?v=901';

const SAFE = 2.6;                                                         // más cerca que esto ya no tira: corre
const at = (w, e) => w.get(e, 'Position') ?? w.get(e, 'Critter'), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const go = (ctx, e, tx, ty, opts) => { const [x, y] = tileOf(at(ctx.w, e)), path = findPath(ctx.grid, x, y, tx, ty, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };

// ---- a qué le tira ----
function foeInRange(ctx, e) {
  const { w, tick } = ctx, p = at(w, e), t = threatNear(w, e), L = hostilesNear(w, ctx.village, tick, ctx.grid).concat(shootable(w, tick));
  if (t?.e != null && w.has(t.e, 'Health') && ['wolf', 'bear', 'lion'].includes(w.get(t.e, 'Species')?.id)) L.push(t.e);
  let best = null, bd = RANGE + 0.8;
  for (const h of L) { if (!at(w, h) || at(w, h).gone || (!w.has(h, 'Critter') && !w.has(h, 'Health')) || w.has(h, 'Carcass')) continue; const d = far(p, at(w, h));   // (la lista es de hace un momento)
    if (d < SAFE) return null; if (d < bd) { bd = d; best = h; } }   // con uno encima no hay tiro que valga
  return best;
}
// Un pato para la olla: adulto, sin huevos, y solo si queda pareja en ese lago y muchos en la isla. Uno por día y por pueblo.
function duckFor(ctx, e) {
  const { grid } = ctx, p = at(ctx.w, e), n = new Map(); let best = null, bd = 18, all = 0;
  if (ctx.tick < (ctx.village?.duckAt ?? 0)) return null;
  const ok = c => c.k === 'duck' && !c.gone && !c.away && !c.flock && !c.young;
  for (const c of grid.critters ?? []) if (ok(c)) { const q = n.get(c.L) ?? n.set(c.L, { M: 0, F: 0 }).get(c.L); q[c.sex === 'M' ? 'M' : 'F']++; all++; }
  if (all < 12) return null;
  for (const c of grid.critters ?? []) {
    if (!ok(c) || c.eggs || c.taken > ctx.tick || ['brood', 'under', 'fly'].includes(c.s) || (c.z ?? 0) > 0.2) continue;
    const q = n.get(c.L); if (c.sex === 'M' ? q.M < 2 || !q.F : q.F < 3 || !q.M) continue;
    const d = far(p, c); if (d < bd && bankBy(grid, c.x, c.y)) { bd = d; best = c; }
  }
  return best;
}
// Desde dónde se lo alcanza a levantar después (cae en el agua: tiene que ser cerca de la orilla).
function bankBy(grid, x, y) {
  const cx = Math.floor(x), cy = Math.floor(y); let best = null, bd = 1.9;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (grid.inside(cx + dx, cy + dy) && grid.passable(cx + dx, cy + dy)) { const d = Math.hypot(cx + dx + 0.5 - x, cy + dy + 0.5 - y); if (d < bd) { bd = d; best = [cx + dx, cy + dy]; } }
  return best;
}

// Plumas para las flechas: las que los patos pierden en la orilla. Cada lago da pocas por día.
function moulted(ctx, e) {
  const { grid, tick, w } = ctx, p = at(w, e); let best = null, bd = 26;
  for (const c of onesOf(grid, 'duck')) {
    if (c.k !== 'duck' || c.gone || c.away || c.flock || c.young || c.s === 'fly' || tick < (grid.moult?.[c.L] ?? 0)) continue;
    const d = far(p, c); if (d >= bd) continue;
    const b = bankBy(grid, c.x, c.y); if (b) { bd = d; best = { b, L: c.L }; }
  }
  return best;
}
function featherScore(ctx, e, o, job) {
  const { w, tick, clock } = ctx, v = ctx.village, st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null, H = humOf(w.get(e, 'Brain'));
  if (!store || o.Flee > 0 || o.FleeFire > 0 || w.has(e, 'Sick')) return;
  if (job === 'PickFeathers') { o.PickFeathers = 0.5; return; }
  if (tick < (H.plumeAt ?? 0) || clock.hour < 7 || clock.hour > 17 || w.get(e, 'Needs').hunger < 0.4 || (v?.lowFood ?? 0) >= 2) return;
  H.plumeAt = tick + 90 + e % 20;
  if (countOf(store, 'feather') > 0 || countOf(store, 'arrow') >= 6 || tick < (v?.plumeAt ?? 0)) return;
  let bows = countOf(store, 'bow'); for (const x of w.query('Bow')) if ((w.get(x, 'Home')?.village ?? 0) === (v?.id ?? 0) && w.get(x, 'Bow').arrows < 4) bows++;
  if (bows && moulted(ctx, e)) { o.PickFeathers = 0.36; H.plumeAt = 0; }
}

// ---- las ganas ---- (desde ai/human-mind.js)
export function bowScores(ctx, e, o, job) {
  const { w, tick, grid } = ctx;
  if (lifeStage(w, e) === 'young') return;
  featherScore(ctx, e, o, job);
  if (!w.has(e, 'Bow')) return;
  const h = w.get(e, 'Health'), n = w.get(e, 'Needs'), H = humOf(w.get(e, 'Brain'));
  if (bowReady(w, e) && !w.has(e, 'Soldier') && !(o.FleeFire > 0) && h.hp > h.max * 0.5 && mindOf(w, e).bold > 0.3 && !w.get(e, 'Brain').inside) {
    if (job === 'Shoot') { if (!(o.Flee > 0) || foeInRange(ctx, e) != null || w.get(e, 'Brain').job.shot) o.Shoot = 2.4; }
    else if ((o.Flee > 0 || hostilesNear(w, ctx.village, tick, ctx.grid).length || shootable(w, tick).length) && foeInRange(ctx, e) != null) o.Shoot = 2.4;
  }
  if (o.Shoot > 0 || o.Flee > 0 || o.FleeFire > 0 || w.has(e, 'Sick') || n.hunger < 0.3 || (n.thirst ?? 1) < 0.35) return;
  if (job === 'FetchArrow') o.FetchArrow = 0.6;
  else if (w.get(e, 'Bow').arrows < QUIVER && stuckNear(grid, tick, at(w, e), 14)) o.FetchArrow = 0.42;
  if (job === 'ShootBird') { o.ShootBird = 0.62; return; }
  const hour = ctx.clock.hour;
  if (!bowReady(w, e) || hour < 6 || hour > 17.5 || tick < (H.birdAt ?? 0)) return;
  H.birdAt = tick + 120;
  const st = w.get(e, 'Home')?.storage, store = st != null ? w.get(st, 'Inventory') : null; if (!store) return;
  const inv = w.get(e, 'Inventory'), want = countOf(store, 'feather') < 3 ? 0.34 : meatIn(store) < (ctx.villagers ?? 6) ? 0.3 : 0;
  if (!want || (inv.cap ?? 8) - total(inv) < 4 || !duckFor(ctx, e)) return;
  o.ShootBird = want + 0.08 * skill(w, e, 'hunt'); H.birdAt = 0;
}

export const BOW_JOBS = {
  // Defender el pueblo con el arco: quieto, desde lejos. Si se le viene encima, corre como cualquiera.
  Shoot: {
    label: 'Tirando con el arco',
    start(ctx, e, job) { job.foe = foeInRange(ctx, e); job.t = 0; job.cd = 0; ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, o = job.foe;
      if (o == null || ++job.t > 500) return 'FAIL';
      const beast = w.get(o, 'Critter'); if (beast ? beast.gone || beast.z > 2.2 : !w.has(o, 'Health') || w.has(o, 'Carcass')) return 'DONE';   // (el dragón que ya se fue por el aire)
      const p = at(w, e), q = at(w, o), d = far(p, q), human = w.has(o, 'Person');
      job.label = `Tirándole flechas a ${human ? nameOf(w, o) : aName(beast?.k ?? w.get(o, 'Species').id)}`;
      if (job.shot) {
        const hit = shotLands(ctx, e, job, q.x, q.y); if (hit == null) return 'RUNNING';
        job.cd = tick + 12;
        if (hit) felt(beast ?? o, e, p, tick);
        if (hit && beast) { practice(ctx, e, 'hunt', 0.02); tally(grid, 'flechaDefiende'); arrowed(w, grid, rng, e, o, arrowDamage(rng), tick); } else if (hit) {
          const h = w.get(o, 'Health'), civil = human && !w.has(o, 'Soldier'), dmg = guardHit(w, o, p, arrowDamage(rng) * (human ? 0.6 : 1), tick, rng);
          h.hp -= civil ? Math.min(dmg, Math.max(0, h.hp - h.max * 0.3)) : dmg; h.cause = human ? 'guerra' : 'cazado';
          practice(ctx, e, 'hunt', 0.02); tally(grid, human ? 'flechaEnGuerra' : 'flechaDefiende');
          if (!human && h.hp > 0) arrowed(w, grid, rng, e, o, dmg, tick);
          const b = w.get(o, 'Brain'); if (b) b.nextThink = tick;
        }
        return 'RUNNING';
      }
      if (d < SAFE || d > RANGE + 1.5 || !bowReady(w, e)) return 'DONE';
      if (tick >= job.cd) aim(ctx, e, job, q.x, q.y, rng() < bowOdds((human ? 0.45 : 0.55) * (0.75 + 0.5 * skill(w, e, 'hunt')), d));
      return 'RUNNING';
    },
    end(ctx, e, job) { job.act = null; job.shot = null; },
  },

  ShootBird: {
    label: 'Buscando patos para cazar',
    start(ctx, e, job) {
      const c = duckFor(ctx, e); job.t = 0; job.ok = !!c; job.cd = 0; if (!c) return;
      job.duck = c.e; c.taken = ctx.tick + 900; job.phase = 'stalk';
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, m = w.get(e, 'Mover'), p = at(w, e);
      if (!job.ok || ++job.t > 900) return 'FAIL';
      if (job.abroad?.held > tick) { m.path.length = 0; return 'RUNNING'; }   // le están reclamando
      if (job.phase === 'stalk') {
        const c = w.get(job.duck, 'Critter'); if (!c || c.gone) return 'FAIL';
        if (!job.shot && !trackAbroad(ctx, e, job, Math.floor(c.y) * grid.w + Math.floor(c.x), 'game')) return 'FAIL';   // el pato es de otro reino y no se anima
        const d = far(p, c);
        if (job.shot) {
          const hit = shotLands(ctx, e, job, c.x, c.y); if (hit == null) return 'RUNNING';
          job.cd = tick + 14;
          for (const o of onesOf(grid, 'duck')) if (o.k === 'duck' && o !== c && !o.gone && far(o, c) < 5) scared(o, p.x, p.y, tick, 'human', 0.6);   // los demás se asustan y se acuerdan
          if (!hit) { scared(c, p.x, p.y, tick, 'human', 0.8); practice(ctx, e, 'hunt', 0.01); return ++job.miss > 2 ? 'FAIL' : 'RUNNING'; }
          job.x = c.x; job.y = c.y; die(c, 'cazado'); practice(ctx, e, 'hunt', 0.04); tally(grid, 'patoCazado'); tookAbroad(ctx, e, job); if (ctx.village) ctx.village.duckAt = tick + TICKS_PER_DAY;
          floatText(c.x, c.y - 0.6, '¡Cazó un pato!'); job.phase = 'fetch'; job.label = 'Va a buscar el pato'; job.wait = 0;
          const b = bankBy(grid, c.x, c.y); if (!b || !go(ctx, e, b[0], b[1], { maxNodes: 3000 })) return 'FAIL';
          return 'RUNNING';
        }
        job.miss ??= 0; job.label = (d < 9 ? 'Acechando un pato' : 'Buscando patos para cazar') + abroadText(ctx, job); m.sneak = d < 9; m.run = false;
        if (c.flock || c.s === 'fly' || d > 26) return 'FAIL';
        if (d < RANGE - 0.6 && c.s !== 'under' && bowReady(w, e) && bankBy(grid, c.x, c.y)) {
          if (tick >= job.cd) aim(ctx, e, job, c.x, c.y, rng() < bowOdds(0.5 * (0.7 + 0.6 * skill(w, e, 'hunt')), d)); else m.path.length = 0;
          return 'RUNNING';
        }
        if (!bowReady(w, e)) return 'FAIL';
        if (!m.path.length || tick >= (job.repathAt ?? 0)) { const b = bankBy(grid, c.x, c.y); job.repathAt = tick + 25; if (b ? !go(ctx, e, b[0], b[1], { maxNodes: 3000 }) : (job.lost = (job.lost ?? 0) + 1) > 6) return 'FAIL'; }
        return 'RUNNING';
      }
      m.sneak = false;
      if (m.path.length) return 'RUNNING';
      let body = null; for (const q of w.query('Carcass', 'Position')) if (w.get(q, 'Carcass').crit?.k === 'duck' && Math.hypot(at(w, q).x - job.x, at(w, q).y - job.y) < 1.2) { body = q; break; }
      if (body == null || far(p, at(w, body)) > 2.8) return ++job.wait > 15 ? 'FAIL' : 'RUNNING';
      p.face = at(w, body).x > p.x ? 1 : -1; p.dir = 'side'; job.act = 'knife';
      if (++job.wait < 40) return 'RUNNING';                              // lo despluma ahí mismo
      const inv = w.get(e, 'Inventory'); put(inv, 'duckMeat', 1); put(inv, 'feather', w.has(e, 'Knife') ? 4 : 3); wearKnife(w, e);
      w.destroy(body);
      return 'DONE';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').sneak = false; job.act = null; job.shot = null; humOf(ctx.w.get(e, 'Brain')).birdAt = ctx.tick + TICKS_PER_DAY * 0.4; },
  },

  PickFeathers: {
    label: 'Yendo a la orilla a juntar plumas',
    start(ctx, e, job) { const m = moulted(ctx, e); job.k = 0; job.ok = !!m && go(ctx, e, m.b[0], m.b[1], { maxNodes: 4000 }); job.L = m?.L; if (ctx.village) ctx.village.plumeAt = ctx.tick + 900; },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (ctx.w.get(e, 'Mover').path.length) return 'RUNNING';
      job.label = 'Juntando plumas de pato en la orilla';
      if (++job.k < 50) return 'RUNNING';
      put(ctx.w.get(e, 'Inventory'), 'feather', 2); (ctx.grid.moult ??= {})[job.L] = ctx.tick + TICKS_PER_DAY; tally(ctx.grid, 'juntaPlumas');
      return 'DONE';
    },
  },

  FetchArrow: {
    label: 'Juntando sus flechas',
    start(ctx, e, job) { const a = stuckNear(ctx.grid, ctx.tick, at(ctx.w, e), 14); job.ok = !!a && go(ctx, e, Math.floor(a.x1), Math.floor(a.y1), { maxNodes: 2000 }); },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : ctx.w.get(e, 'Mover').path.length ? 'RUNNING' : (job.t = (job.t ?? 0) + 1) > 8 ? 'DONE' : 'RUNNING'; },   // al pasar la levanta (arrowSystem)
  },
};
export function bowThought(w, e) {
  return { Shoot: 'Desde acá le doy. Que no se acerque más...', ShootBird: 'Despacito... si me ven, vuelan todos.', PickFeathers: 'Donde duermen los patos siempre quedan plumas: para las flechas.', FetchArrow: 'Las flechas cuestan trabajo: las que sirven, se juntan.' }[w.get(e, 'Brain').job?.type] ?? '';
}
