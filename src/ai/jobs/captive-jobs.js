// Tomar prisionero a alguien, y lo que pasa después (el estado: world/captive.js).
// · Capture: el que lo venció, si quiere (es duro, o su raza es así), lo alcanza, le ata las manos y se lo lleva de una soga; al que no puede caminar, en brazos. Al compasivo ni se le ocurre.
//   Un valiente que todavía tiene fuerzas se zafa antes de que lo aten.
// · Captive: camina atrás de quien lo lleva; en el pueblo queda atado a un poste. De noche, si nadie lo vigila, se saca la soga y se escapa: pesa cuánto se anima y cómo está.
// · TendCaptive: alguien de ahí le lleva comida del almacén y agua del pozo o del lago (el que tiene corazón, antes), o lo desata cuando ya decidieron soltarlo.
// · WalkFree: vuelve a su casa. Al que trataron bien y no tiene a nadie esperándolo puede darle por quedarse.
import { dozes } from '../sleep.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { floatText } from '../../core/fx.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { heldBy, lift, putDown, strong } from '../../world/carry.js?v=928';
import { adultsAt, captives, note, release, tally, townId, verdict, wantsHim } from '../../world/captive.js?v=928';
import { forceOf } from '../../world/mettle.js?v=928';
import { yielded } from '../../world/military.js';
import { nameOf } from '../../world/family.js';
import { feel } from '../../world/feelings.js';
import { warWith } from '../../world/invaders.js?v=928';
import { allVillages, factionOf } from '../../world/kingdoms.js';
import { moveTo } from '../../world/realm.js';
import { opinion, bond } from '../../world/social.js';
import { VALUE } from '../human-mind.js?v=928';
import { mindOf } from '../mind.js';
import { tileOf } from '../senses.js';
import { foeHitting } from '../struck.js?v=928';
import { upTo } from './carry-jobs.js?v=928';
import { atWater, atWell, goToWater, waterSource } from './human-jobs.js';
import { goTo } from './ethology-jobs.js';

const FRESH = 220, REACH = 11, TIE = 34, GRAB = 0.12, ROPE = 1.05;         // cuánto hace que se rindió; hasta dónde va a buscarlo; lo que tarda en atarlo; desde qué ganas; largo de la soga al caminar
let foods = null; const FOOD = () => (foods ??= Object.keys(VALUE).sort((a, b) => VALUE[b] - VALUE[a]));   // (al usarla: human-mind.js todavía no terminó de cargar)
const at = (w, e) => w.get(e, 'Position'), gap = (w, a, b) => Math.hypot(at(w, a).x - at(w, b).x, at(w, a).y - at(w, b).y), fem = (w, e) => w.get(e, 'Sex')?.sex === 'F', o_ = (w, e) => (fem(w, e) ? 'a' : 'o'), first = (w, e) => nameOf(w, e).split(' ')[0];
const townOf = (ctx, k) => allVillages(ctx.root).find(v => (v.id ?? 0) === k) ?? null, name = v => (v ? factionOf(v).name : 'el otro pueblo');
const halt = (w, e) => { const m = w.get(e, 'Mover'); m.path.length = 0; m.run = false; };
const facing = (w, e, x) => { const p = at(w, e); p.dir = 'side'; if (Math.abs(x - p.x) > 0.05) p.face = x > p.x ? 1 : -1; };
const night = ctx => ctx.clock.hour >= 22 || ctx.clock.hour < 5;

// Desde think(), antes que todo lo demás: el que está preso, el que lleva a uno y el que vuelve a su casa. Devuelve la tarea o null.
export function captiveState(ctx, e, o) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), C = b.captive, m = w.get(e, 'Mover'), job = b.job?.type;
  if (C) {
    if (m.aloft || m.swim || b.mad?.z || b.mutant) { b.captive = undefined; return null; }
    if (b.borne) return null;                                               // malherido: lo lleva en brazos (carry-jobs.js)
    const f = foeHitting(w, e, tick);
    if (o.FleeFire > 0 || (typeof f === 'number' && w.has(f, 'Species') && !w.has(f, 'Person'))) { tally(ctx.grid, 'presoZafaPeligro'); release(w, e, tick, false); return null; }   // el fuego o una fiera: tironea hasta soltarse
    return 'Captive';
  }
  if (job === 'Capture' && b.job.ok !== false) { const h = w.get(e, 'Health'); if (!(o.FleeFire > 0) && h.hp > h.max * 0.3 && foeHitting(w, e, tick) == null) return 'Capture'; return null; }
  if (b.walk) {
    const h = w.get(e, 'Home'), to = h?.storage, n = w.get(e, 'Needs');
    if (to == null || !w.has(to, 'Position') || gap(w, e, to) < 9 || tick - b.walk.at > 3 * TPD) { b.walk = undefined; return null; }
    if (o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || n.hunger < 0.2 || (n.thirst ?? 1) < 0.2 || n.energy < 0.1 || b.down || tick < (b.walk.next ?? 0)) return null;
    return 'WalkFree';
  }
  return null;
}
export function captiveScores(ctx, e, S) {
  const { w, tick, village: v } = ctx, b = w.get(e, 'Brain'); if (!v || b.asleep || lifeStage(w, e) === 'young' || S.Flee > 0 || S.FleeFire > 0) return;
  const me = townId(w, e), cd = b.cooldown ?? {};
  if (!(tick < (cd.Capture ?? 0)) && !b.inside && !b.march?.over && b.canoe == null && w.get(e, 'Health').hp > w.get(e, 'Health').max * 0.4 && !w.has(e, 'Pregnancy') && v.storage != null) {
    for (const x of w.query('Person', 'Brain', 'Health')) {
      const X = w.get(x, 'Brain'), y = X.yielded; if (!y || y.to !== e || tick - y.at > FRESH || X.captive || X.inside || X.borne || X.canoe != null || X.march?.over || X.untied === e || w.has(x, 'Carcass') || townId(w, x) === me || lifeStage(w, x) === 'young' || gap(w, e, x) > REACH) continue;
      if (b.spared === x) continue; if (wantsHim(w, e, x, v) <= GRAB) { b.spared = x; tally(ctx.grid, 'dejaIrVencido'); continue; }
      b.takes = x; S.Capture = 3; break;
    }
  }
  if (tick < (cd.TendCaptive ?? 0) || b.march || b.trade || b.envoy) return;
  const m = mindOf(w, e), job = b.job?.type === 'TendCaptive' ? b.job.to : null; let best = null, top = 0.5;
  for (const x of captives(w, tick, me)) {
    const X = w.get(x, 'Brain'), C = X.captive, n = w.get(x, 'Needs'), low = Math.min(n.hunger, n.thirst ?? 1); if (C.phase !== 'held' || (C.helper != null && C.helper !== e && tick < C.helpUntil && w.has(C.helper, 'Brain') && w.get(C.helper, 'Brain').job?.type === 'TendCaptive')) continue;
    if (!C.go && low > 0.5 && job !== x) continue;
    const want = (C.go ? 0.75 : 0.25 + (0.6 - low) * 1.1) + 0.35 * m.social + (C.by === e ? 0.25 : 0) - Math.min(0.3, gap(w, e, x) * 0.01) + (job === x ? 0.3 : 0); if (want > top) { top = want; best = x; }
  }
  if (best != null) { b.tends = best; S.TendCaptive = Math.max(S.TendCaptive ?? 0, 0.55 + 0.4 * Math.min(1.4, top)); }
}

// Quién de los suyos lo puede soltar ahora. Tiene que estar al lado, sano y sin nadie encima; y si los de acá que están cerca y en pie
// son tantos como ellos, no lo dejan ni arrimarse. En el medio de una batalla, entonces, no se lo desata con solo pasar cerca.
function saviour(w, e, C, tick) {
  let best = null, bd = 1.8, ours = 0, theirs = 0;
  for (const f of w.query('Person', 'Brain', 'Home')) {
    if (f === e || gap(w, e, f) > 5) continue; const b = w.get(f, 'Brain'), h = w.get(f, 'Health'), t = townId(w, f); if ((t !== C.home && t !== C.town) || b.captive || b.asleep || b.inside || w.has(f, 'Carcass') || lifeStage(w, f) === 'young' || h.hp < h.max * 0.3 || yielded(w, f, tick)) continue;
    if (t === C.town) { theirs++; continue; } ours++; const d = gap(w, e, f); if (d < bd && b.job?.act !== 'fight') { bd = d; best = f; }
  }
  return ours > theirs ? best : null;
}

// Dónde lo atan: al lado del cuartel o del depósito, sobre tierra libre, y no encima de otro preso.
function stake(ctx, T) {
  const { w, grid, tick } = ctx, c = T.barracks != null && w.has(T.barracks, 'Position') ? T.barracks : T.storage; if (c == null || !w.has(c, 'Position')) return null;
  const [cx, cy] = tileOf(at(w, c)), used = captives(w, tick, T.id ?? 0).map(x => w.get(x, 'Brain').captive.spot).filter(Boolean), ok = (x, y) => grid.inside(x, y) && grid.passable(x, y) && !grid.tree?.[y * grid.w + x] && !grid.farm?.[y * grid.w + x] && !grid.plan?.[y * grid.w + x] && !grid.built?.[y * grid.w + x];
  const roofs = [...w.query('Structure', 'Position')].map(h => at(w, h)), hid = (x, y) => roofs.some(q => Math.abs(q.x - x - 0.5) < 3.9 && q.y - y > -1.5 && q.y - y < 7) || [1, 2, 3, 4].some(j => [-1, 0, 1].some(i => grid.inside(x + i, y + j) && grid.tree?.[(y + j) * grid.w + x + i]));   // atrás de una casa o de un árbol no se lo ve
  for (const last of [false, true]) for (const r of [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) for (let k = 0; k < 16; k++) { const a = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 8, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r); if (ok(x, y) && (last || !hid(x, y)) && ok(x, y - 1) && ok(x, y + 1) && ok(x + 1, y) && ok(x - 1, y) && !used.some(q => Math.hypot(q[0] - x, q[1] - y) < 2)) return [x, y]; }
  return null;
}

export const CAPTIVE_JOBS = {
  Capture: {
    label: 'Va a agarrar a uno que se rindió',
    start(ctx, e, job) { const { w } = ctx, b = w.get(e, 'Brain'), x = job.who = b.takes; job.ok = x != null && w.has(x, 'Brain'); job.t = 0; job.phase = 'go'; if (job.ok) { job.label = `Va a agarrar a ${nameOf(w, x)}, que se rindió`; tally(ctx.grid, 'vaPorPreso'); } },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), x = job.who; if (!job.ok || !v || !w.has(x, 'Health') || w.has(x, 'Carcass') || ++job.t > 6000) return 'FAIL';
      const X = w.get(x, 'Brain'), hx = w.get(x, 'Health'), q = at(w, x), mx = w.get(x, 'Mover');
      if (job.phase === 'go') {
        if (X.inside || X.captive || mx.aloft || mx.swim || job.t > 500) return 'FAIL';
        m.run = true; if (gap(w, e, x) > 0.85) { if (gap(w, e, x) < 1.7) { upTo(ctx, e, x); m.run = true; } else if ((!m.path.length || job.t % 12 === 0) && !goTo(ctx, e, ...tileOf(q), { adjacent: true, maxNodes: 4000 })) return 'FAIL'; return 'RUNNING'; }
        halt(w, e);
        if (mindOf(w, x).bold > 0.68 && hx.hp > hx.max * 0.32 && !((mindOf(w, e).bold + 0.1) * forceOf(w, e) > (mindOf(w, x).bold + 0.2) * forceOf(w, x))) {   // todavía tiene con qué: de un tirón se va
          X.untied = e; X.nextThink = tick; tally(grid, 'seZafa'); feel(w, x, 'orgullo', `se le zafó a ${first(w, e)}`, tick, 300); feel(w, e, 'enojo', `${first(w, x)} se le zafó`, tick, 300); return 'FAIL';
        }
        X.captive = { town: townId(w, e), home: townId(w, x), by: e, at: tick, war: warWith(v, townId(w, x)), phase: 'led', spot: null, saw: 0, go: null }; X.march = null; X.walk = undefined; X.nextThink = tick; halt(w, x); job.phase = 'tie'; job.left = TIE;
      }
      const C = X.captive; if (!C || C.by !== e) return 'DONE';                                         // se soltó
      if (job.phase === 'tie') {
        facing(w, e, q.x); facing(w, x, at(w, e).x); job.act = 'shake'; job.label = `Le ata las manos a ${nameOf(w, x)}`; if (--job.left > 0) return 'RUNNING';
        job.act = null; tally(grid, 'tomaPreso'); const H = townOf(ctx, C.home), t = `${nameOf(w, e)}, de ${name(v)}, tomó prisioner${o_(w, x)} a ${nameOf(w, x)}, de ${name(H)}`; for (const u of [v, H]) note(u, tick, t);
        feel(w, x, 'miedo', `${first(w, e)} l${o_(w, x)} tomó prisioner${o_(w, x)}`, tick, 600); feel(w, e, 'orgullo', `tomó prisioner${o_(w, x)} a ${first(w, x)}`, tick, 400); bond(w, x, e, -0.3, false);
        const mate = w.get(x, 'Family')?.partner; if (mate != null && w.has(mate, 'Brain')) feel(w, mate, 'tristeza', `se llevaron a ${first(w, x)}`, tick, 900);
        if (b.march) b.march.phase = 'back'; job.phase = 'lead';
        if (hx.hp < hx.max * 0.24 && strong(w, e, tick)) { lift(w, e, x, 'lay', tick); job.arms = true; }   // no puede ni caminar
      }
      if (job.phase === 'lead') {
        C.spot ??= stake(ctx, v); if (!C.spot) return 'FAIL'; const [sx, sy] = C.spot, p = at(w, e), near = Math.hypot(p.x - sx - 0.5, p.y - sy - 0.5) < 1.9;
        if (job.arms && heldBy(w, e) !== x) return 'FAIL'; m.haul = job.arms ? 0.62 : 0.72; m.run = false; job.label = job.arms ? `Se lleva en brazos a ${nameOf(w, x)}, prisioner${o_(w, x)}` : `Se lleva atad${o_(w, x)} a ${nameOf(w, x)}`;
        if (!job.arms && gap(w, e, x) > 2.3) { m.path.length = 0; facing(w, e, q.x); if ((job.wait = (job.wait ?? 0) + 1) > 400) return 'FAIL'; return 'RUNNING'; } job.wait = 0;   // lo espera: la soga no da más
        if (!near) { if (!m.path.length && !goTo(ctx, e, sx, sy, { adjacent: true, maxNodes: 20000 }) && ++job.fails > 3) return 'FAIL'; job.fails ??= 0; if (!m.path.length && ++job.fails > 40) return 'FAIL'; return 'RUNNING'; }
        halt(w, e); m.haul = 0; if (job.arms) { putDown(w, grid, e, tick); job.arms = false; X.down = undefined; } C.phase = 'held'; X.nextThink = tick; job.phase = 'stake'; job.left = 40;
      }
      facing(w, e, q.x); if (Math.hypot(q.x - C.spot[0] - 0.5, q.y - C.spot[1] - 0.5) > 0.7 && (job.slow = (job.slow ?? 0) + 1) < 400) return 'RUNNING';
      job.act = 'hammer'; job.label = `Ata a ${nameOf(w, x)} a un poste`; C.post = true; if (--job.left > 0) return 'RUNNING';
      job.done = true; tally(grid, 'atadoAlPoste'); return 'DONE';
    },
    end(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), X = job.who != null && w.has(job.who, 'Brain') ? w.get(job.who, 'Brain') : null; m.haul = 0; m.run = false; job.act = null; b.takes = undefined;
      if (job.arms) putDown(w, grid, e, tick); job.arms = false;
      if (!job.done && X?.captive?.by === e && !(X.captive.phase === 'held' && X.captive.post)) { tally(grid, 'sueltaPreso'); release(w, job.who, tick, false); }   // tuvo que soltar la soga
      (b.cooldown ??= {}).Capture = tick + (job.done ? 100 : 300);
    },
  },

  Captive: {
    label: 'Prisionero',
    start(ctx, e, job) { halt(ctx.w, e); job.t = 0; },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), C = b.captive, m = w.get(e, 'Mover'), n = w.get(e, 'Needs'), h = w.get(e, 'Health'); if (!C) return 'DONE'; const T = townOf(ctx, C.town), a = o_(w, e); job.t++; m.run = false;
      if (job.t % 10 === 0) {                                      // llegó uno de los suyos: si no hay quien se lo impida, corta la soga y se van
        const f = saviour(w, e, C, tick); if (f == null || f !== C.saver) { C.saver = f ?? undefined; C.cut = 0; }
        else if (++C.cut >= 5) {
          const F = first(w, f); tally(grid, 'loRescatan'); for (const u of [T, townOf(ctx, C.home)]) note(u, tick, `${nameOf(w, f)} liberó a ${nameOf(w, e)}, que estaba prisioner${a} en ${name(T)}`); bond(w, e, f, 0.4); feel(w, e, 'alegria', `${F} l${a} fue a buscar`, tick, 600); release(w, e, tick, false); return 'DONE';
        }
      }
      if (C.phase === 'led') {
        const K = w.has(C.by, 'Brain') ? w.get(C.by, 'Brain').job : null; if (K?.type !== 'Capture' || K.who !== e) { if ((job.lost = (job.lost ?? 0) + 1) > 12) { release(w, e, tick, false); return 'DONE'; } return 'RUNNING'; } job.lost = 0;
        job.label = `Prisioner${a} de ${first(w, C.by)}`; if (K.phase === 'tie') { halt(w, e); return 'RUNNING'; }
        if (gap(w, e, C.by) < ROPE) { halt(w, e); facing(w, e, at(w, C.by).x); } else if (!m.path.length || job.t % 24 === 0) { if (gap(w, e, C.by) > 2.8 || !upTo(ctx, e, C.by)) goTo(ctx, e, ...tileOf(at(w, C.by)), { adjacent: gap(w, e, C.by) > 2.8, maxNodes: 3000 }); }   // tan cerca, a su lado y no a la casilla de al lado
        return 'RUNNING';
      }
      const [sx, sy] = C.spot, p = at(w, e), off = Math.hypot(p.x - sx - 0.5, p.y - sy - 0.5);
      if (off > 12) { release(w, e, tick, false); return 'DONE'; }
      if (off > 0.75) { if (!m.path.length && !goTo(ctx, e, sx, sy, { maxNodes: 2000 })) { C.spot = tileOf(p); } job.set = 0; return 'RUNNING'; }
      if ((job.set ?? 0) < 60) { job.set = (job.set ?? 0) + 1; const path = [[sx, sy]]; path.spot = [sx + 0.3, sy + 0.7]; if (Math.hypot(p.x - sx - 0.3, p.y - sy - 0.7) > 0.12) { m.path = path; return 'RUNNING'; } job.set = 60; }   // delante del poste y a un costado, para que se vean los dos
      halt(w, e); p.dir = 'down';
      if (tick % 60 === e % 60 && !C.go) { const V = verdict(w, T, e, tick); if (V === 'solos') { release(w, e, tick, false); return 'DONE'; } if (V) { C.go = V; tally(grid, V === 'paz' ? 'presoPaz' : 'presoPerdon'); } }
      // De noche mira si alguien lo vigila. Sacarse la soga lleva un buen rato, y con un guardia despierto cerca no se anima.
      const bold = mindOf(w, e).bold, watched = () => adultsAt(w, C.town).some(g => { const B = w.get(g, 'Brain'); return !B.asleep && !B.inside && gap(w, e, g) < (w.has(g, 'Soldier') ? 7 : 5); });
      const tries = night(ctx) && !C.go && h.hp > h.max * (0.75 - 0.4 * bold) && bold + 0.4 * (1 - n.hunger) - 0.5 * Math.max(0, opinion(w, e, C.by)) > 0.52;
      if (tries && tick % 10 === 0) { job.seen = watched(); if (!job.seen) C.saw += 10; }
      if (tries && !job.seen) {
        b.asleep = false; job.label = 'Se afloja la soga sin hacer ruido'; if (C.saw < 900 - 400 * bold) return 'RUNNING';
        tally(grid, 'seEscapa'); for (const u of [T, townOf(ctx, C.home)]) note(u, tick, `${nameOf(w, e)} se escapó de noche de ${name(T)}, donde estaba prisioner${a}`); feel(w, e, 'orgullo', `se escapó de ${name(T)}`, tick, 600); release(w, e, tick, false); return 'DONE';
      }
      b.asleep = night(ctx) && dozes(b, n); if (b.asleep || !night(ctx)) n.energy = Math.min(1, n.energy + (b.asleep ? 0.0012 : 0.0002));
      job.label = C.go ? `Prisioner${a} en ${name(T)}: l${a} van a soltar` : b.asleep ? `Prisioner${a} en ${name(T)}, duerme contra el poste` : `Prisioner${a} en ${name(T)}, atad${a} a un poste`; return 'RUNNING';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; },
  },

  TendCaptive: {
    label: 'Va a ver al prisionero',
    start(ctx, e, job) {
      const { w, tick } = ctx, x = job.to = w.get(e, 'Brain').tends, C = x != null ? w.get(x, 'Brain')?.captive : null; job.ok = !!C; job.t = 0; if (!C) return; C.helper = e; C.helpUntil = tick + 1600; job.free = !!C.go;
      const inv = w.get(e, 'Inventory'), n = w.get(x, 'Needs'), st = w.get(e, 'Home')?.storage; job.water = !job.free && (n.thirst ?? 1) < 0.75; job.jug = 0;
      job.phase = job.free ? 'go' : n.hunger < 0.75 && !FOOD().some(f => countOf(inv, f) > 0) ? 'fetch' : job.water ? 'water' : 'go'; this.next(ctx, e, job, st);
    },
    next(ctx, e, job, st = ctx.w.get(e, 'Home')?.storage) {                 // el camino de cada parte
      const { w } = ctx, x = job.to;
      if (job.phase === 'fetch') { job.label = `Busca comida para ${nameOf(w, x)}, que está prisioner${o_(w, x)}`; if (st == null || !w.has(st, 'Inventory') || !FOOD().some(f => countOf(w.get(st, 'Inventory'), f) > 0) || !goTo(ctx, e, ...tileOf(at(w, st)), { adjacent: true, maxNodes: 6000 })) job.phase = job.water ? 'water' : 'go'; else return; }
      if (job.phase === 'water') { job.label = `Junta agua para ${nameOf(w, x)}`; if (goToWater(ctx, e, job, waterSource(ctx, e))) return; job.water = false; job.phase = 'go'; }
      job.label = job.free ? `Va a soltar a ${nameOf(w, x)}` : `Le lleva algo a ${nameOf(w, x)}, que está prisioner${o_(w, x)}`; job.ok = goTo(ctx, e, ...tileOf(at(w, x)), { adjacent: true, maxNodes: 8000 }) || gap(w, e, x) < 2;
    },
    step(ctx, e, job) {
      const { w, tick, grid, village: v } = ctx, x = job.to; if (!job.ok || !w.has(x, 'Health') || ++job.t > 1800) return 'FAIL'; const X = w.get(x, 'Brain'), C = X.captive; if (!C) return 'DONE';
      const m = w.get(e, 'Mover'), inv = w.get(e, 'Inventory'), n = w.get(x, 'Needs');
      if (m.path.length) return 'RUNNING';
      if (job.phase === 'fetch') { const from = w.get(w.get(e, 'Home')?.storage, 'Inventory'); let k = 0; if (from) for (const f of FOOD()) while (k < 3 && countOf(from, f) > 0 && put(inv, f, 1)) { take(from, f, 1); k++; } job.phase = job.water ? 'water' : 'go'; this.next(ctx, e, job); return 'RUNNING'; }
      if (job.phase === 'water') { if (!atWater(ctx, e, job)) job.water = false; else { atWell(ctx, e, job, 'wash'); if (job.up < 26) return 'RUNNING'; job.jug = 1; } job.act = null; job.phase = 'go'; this.next(ctx, e, job); return 'RUNNING'; }
      if (gap(w, e, x) > 0.95 && !job.close) { if (gap(w, e, x) > 2.2) return 'FAIL'; job.close = true; if (upTo(ctx, e, x)) return 'RUNNING'; }
      facing(w, e, at(w, x).x); job.act = 'pat'; job.left = (job.left ?? 30) - 1; X.asleep = false; job.label = job.free ? `Desata a ${nameOf(w, x)}` : `Le da de comer a ${nameOf(w, x)}`; if (job.left > 0) return 'RUNNING';
      if (job.free) { const H = townOf(ctx, C.home), a = o_(w, x), t = `${nameOf(w, e)}, de ${name(v)}, soltó a ${nameOf(w, x)}, de ${name(H)}${C.go === 'paz' ? ': ya hay paz' : ''}`; for (const u of [v, H]) note(u, tick, t); tally(grid, 'loSueltan'); bond(w, x, e, 0.25); feel(w, x, 'alegria', `${first(w, e)} l${a} soltó`, tick, 600); release(w, x, tick, true); stays(ctx, x, v, e); return 'DONE'; }
      const f = FOOD().find(k => countOf(inv, k) > 0); let gave = false; if (job.jug) { n.thirst = Math.min(1, (n.thirst ?? 0) + 0.8); job.jug = 0; gave = true; }
      if (f && n.hunger < 0.85) { take(inv, f, 1); n.hunger = Math.min(1, n.hunger + VALUE[f]); gave = true; }
      if (!gave) return job.n ? 'DONE' : 'FAIL'; if (!job.n) { bond(w, x, e, 0.1, false); tally(grid, 'daDeComerAlPreso'); } job.n = (job.n ?? 0) + 1; job.left = 22; return 'RUNNING';
    },
    end(ctx, e, job) { const { w, tick } = ctx, b = w.get(e, 'Brain'), C = job.to != null && w.has(job.to, 'Brain') ? w.get(job.to, 'Brain').captive : null; job.act = null; b.tends = undefined; if (C?.helper === e) C.helper = null; (b.cooldown ??= {}).TendCaptive = tick + (job.n || job.free ? 60 : 400); },
  },

  WalkFree: {
    label: 'Vuelve a su casa',
    start(ctx, e, job) { const { w, tick } = ctx, b = w.get(e, 'Brain'), W = b.walk, to = w.get(e, 'Home')?.storage; job.ok = !!W && to != null && goTo(ctx, e, ...tileOf(at(w, to)), { adjacent: true, maxNodes: 24000 }); w.get(e, 'Mover').run = !(b.freed > tick); job.label = b.freed > tick ? 'Libre, vuelve a su casa' : 'Se escapa: corre a su casa'; if (!job.ok && W) { W.next = tick + 200; if (++W.tries > 6) b.walk = undefined; } },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : ctx.w.get(e, 'Mover').path.length ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};
// Lo trataron bien, es sociable y en su pueblo no lo espera nadie: se queda. Solo entre gente de la misma raza.
function stays(ctx, x, T, e) {
  const { w, grid, tick } = ctx, H = w.get(x, 'Home'), f = w.get(x, 'Family'), kin = [f?.partner, f?.mother].some(o => o != null && w.has(o, 'Health') && !w.has(o, 'Carcass')) || [...w.query('Person', 'Family')].some(o => w.get(o, 'Family').mother === x);
  if (!H || !T || (w.get(x, 'Person').race ?? '') !== (T.race ?? '') || w.has(x, 'Leader') || kin || mindOf(w, x).social < 0.55 || opinion(w, x, e) < 0.2) return;
  const from = townOf(ctx, H.village ?? 0); if (w.has(x, 'Soldier')) w.remove(x, 'Soldier'); moveTo(w, T, x); w.get(x, 'Brain').walk = undefined; tally(grid, 'presoSeQueda'); for (const u of [T, from]) note(u, tick, `${nameOf(w, x)} quedó libre y eligió quedarse a vivir en ${name(T)}`);
}

export function captiveThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, C = b.captive, o = j?.who ?? j?.to, who = o != null && w.has(o, 'Person') ? first(w, o) : '';
  switch (j?.type) {
    case 'Captive': return C?.phase === 'led' ? (mindOf(w, e).bold > 0.6 ? 'Que mire para otro lado un segundo...' : '¿Adónde me llevan?') : C?.go ? '¿Escuché bien? ¿Me sueltan?' : b.asleep ? '' : /afloja/.test(j.label) ? 'Un poco más... ya casi sale el nudo.' : w.get(e, 'Needs').hunger < 0.4 ? 'Tengo hambre. ¿Se acordarán de mí?' : mindOf(w, e).bold > 0.55 ? 'A la noche, cuando se duerman, me voy.' : 'Los míos van a venir a buscarme.';
    case 'Capture': return j.phase === 'go' ? `${who} se rindió. No se me va a ir.` : `Caminá, ${who}.`;
    case 'TendCaptive': return j.free ? `Ya está, ${who}. Andate a tu casa.` : `Será de otro pueblo, pero ${who} también come.`;
    case 'WalkFree': return b.freed ? 'Vuelvo a casa. No lo puedo creer.' : '¡No mires atrás! ¡Corré!';
  }
  return '';
}
