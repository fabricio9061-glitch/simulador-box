// El elefante de la sabana, como vive de verdad:
// · Las familias son de hembras emparentadas con sus crías y siguen a la más vieja, que se acuerda de dónde hay agua y pasto
//   (ai/herd.js). El macho se va al hacerse grande y anda solo, o cerca de otro macho (ai/temper.js: soloWish).
// · Come casi todo el día: pasto, y con la trompa baja ramas y pela corteza. Al que le quedó con hambre, y se anima, empuja el
//   árbol con la frente hasta voltearlo y se come la copa. Así los elefantes mantienen abierta la sabana. Al baobab no lo tumba.
// · No transpira: abanica las orejas, se moja en la orilla y se tira tierra encima, que le protege la piel del sol y de los bichos.
// · Les tiene miedo a las abejas: si oye un panal, avisa con un ronquido y se va.
// · A las crías las cuidan todas las hembras, no solo la madre (ai/temper.js), y se tranquilizan tocándose con la trompa.
// · Cuando encuentran a uno muerto se quedan un rato con él y lo tocan, sea o no de su familia.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { SPECIES } from '../data/species.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { hotNow } from '../world/climate.js';
import { cutTree, treeAt } from '../world/trees.js';
import { drinkableNear } from '../world/lakes.js';
import { findPath } from './pathfinding.js';
import { tileOf } from './senses.js';
import { mindOf } from './mind.js';
import { closeIn, treeFood } from './reach.js';
import { groupOf, kin } from './herd.js';
import { vitalOf } from './vitality.js';
import { plantOf } from '../world/harvest.js';
import { memoOf, count, treeBy, leavesLeft, takeLeaves } from './ethology.js';

const BEES = 4, NEAR_TREE = 8, NEAR_DEAD = 14;
export const isElephant = (w, e) => w.get(e, 'Species')?.id === 'elephant';
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const big = (w, e) => lifeStage(w, e) !== 'young';
const dist = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };
const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const calmDown = (w, e, k) => { const v = vitalOf(w, e); if (v) { v.stress = Math.max(0, v.stress - k); v.chronic = Math.max(0, v.chronic - k * 0.3); } };
const beesNear = (grid, x, y, r = BEES) => (grid.hives ?? []).find(h => !h.dead && Math.hypot(h.x + 0.5 - x, h.y + 0.5 - y) < r) ?? null;
// De cuán lejos las esquiva: con mucha sed o hambre se arrima igual (los cercos de panales de verdad fallan más en los años de sequía).
const shy = n => { const k = Math.min(n.thirst ?? 1, n.hunger); return k < 0.2 ? 0 : k < 0.4 ? 1.6 : BEES; };
// Un árbol al que ir a comer: con hojas, sin abejas y que no sea del pueblo.
const leafy = (ctx, e) => {
  const { w, grid, tick } = ctx, [x, y] = tileOf(w.get(e, 'Position')), no = memoOf(w.get(e, 'Brain')).noTree;
  return treeBy(grid, x, y, NEAR_TREE, (i, tx, ty) => i !== no && leavesLeft(grid, i, tick) > 0.1 && !beesNear(grid, tx, ty, shy(w.get(e, 'Needs'))));
};
// ¿Lo puede voltear? El baobab y la ceiba son demasiado gordos; el que está pegado a una casa o a un corral, no.
export function canPush(grid, i) {
  const kind = treeAt(grid, i)?.[0];
  if (!grid.tree[i] || kind === 'baobab' || kind === 'ceiba') return false;
  const x = i % grid.w, y = (i / grid.w) | 0;
  for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (grid.inside(x + dx, y + dy) && grid.built?.[i + dy * grid.w + dx]) return false;
  return true;
}
// El cuerpo de un elefante cerca del que todavía no se despidió.
function lost(w, e, M, tick) {
  let best = null, bd = NEAR_DEAD;
  for (const o of w.query('Carcass', 'Species', 'Position')) {
    if (!isElephant(w, o) || w.get(o, 'Carcass').hid || tick - (M.vigil?.[o] ?? -1e9) < TPD) continue;
    const d = dist(w, e, o); if (d < bd) { bd = d; best = o; }
  }
  return best;
}
function toTouch(w, e) {                                                   // primero su cría o una cría de la familia; si no, una de los suyos
  let best = null, bs = 0;
  for (const o of groupOf(w, e, 6)) {
    if (w.get(o, 'Brain').asleep || !w.has(o, 'Health')) continue;
    const s = (w.get(o, 'Family')?.mother === e ? 3 : !big(w, o) ? 2 : kin(w, e, o) ? 1.5 : 1) - dist(w, e, o) * 0.12;
    if (s > bs) { bs = s; best = o; }
  }
  return best;
}

// ---- sus ganas (ai/utility.js, al final) ----
export function elephantScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, p = w.get(e, 'Position'), adult = big(w, e);
  if (o.FleeFire > 0) return;
  if (adult && o.Flee > 0) { o.Flee = 0; o.Alert = Math.max(o.Alert ?? 0, 0.6); }   // al grande no lo caza nadie: lo mira de frente (y si se arrima a la cría, ai/temper.js)
  if (job === 'LeaveBees' || (!b.asleep && beesNear(grid, p.x, p.y, shy(n)))) { o.LeaveBees = 2.2; return; }
  if (o.Flee > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9 || o.Alert > 1) return;
  const thirst = n.thirst ?? 1, fine = n.hunger > 0.3 && thirst > 0.3 && n.energy > 0.12, m = mindOf(w, e);
  if (tick % 5 === 0 || M.dead == null || !w.has(M.dead, 'Carcass')) M.dead = lost(w, e, M, tick);
  if (M.dead != null && fine) { o.Vigil = job === 'Vigil' ? 1.35 : 1.15; }
  if (!adult && w.has(w.get(e, 'Family')?.mother, 'Health') && n.hunger > 0.6) return;   // la cría mama y copia a los grandes
  // La copa y la corteza: más si el pasto está comido.
  if (n.hunger < (job === 'EatBranch' ? 0.97 : 0.85)) {
    const [x, y] = tileOf(p), g = grid.grass[y * grid.w + x] ?? 0;
    if (job === 'EatBranch' || (tick >= (M.leafAt ?? 0) && leafy(ctx, e) >= 0)) o.EatBranch = (1 - n.hunger) ** 2 * 1.6 + 0.2 + (g < 0.3 ? 0.14 : 0.03);
    else if (tick >= (M.leafAt ?? 0)) M.leafAt = tick + 80;
  }
  // Ducha o baño de tierra: con calor, o al lado del agua cuando terminó de tomar.
  const hour = clock.hour, wet = !!drinkableNear(grid, Math.floor(p.x), Math.floor(p.y));
  if (fine && !b.aware && hour > 8 && hour < 19 && grid.weather !== 'rain' && (job === 'TrunkBath' || tick >= (M.bath ?? 0)) && (wet || hotNow(grid, hour) || b.cal > 0.15 || job === 'TrunkBath')) o.TrunkBath = job === 'TrunkBath' ? 0.8 : wet ? 0.55 : 0.4;
  if (fine && !b.aware && (job === 'Greet' || tick >= (M.greet ?? 0))) o.Greet = job === 'Greet' ? 0.6 : 0.2 + 0.2 * m.social + (adult && fem(w, e) ? 0.08 : 0);
}

// ---- las tareas ----
export const ELEPHANT_JOBS = {
  EatBranch: {
    label: 'Va a comer ramas de un árbol',
    start(ctx, e, job) {
      const i = leafy(ctx, e), W = ctx.grid.w;
      job.tree = i; job.t = 0; job.push = 0; job.down = false;
      job.ok = i >= 0 && goTo(ctx, e, i % W, (i / W) | 0, { adjacent: true, maxNodes: 900 });
      if (!job.ok) { const M = memoOf(ctx.w.get(e, 'Brain')); M.noTree = i; M.leafAt = ctx.tick + 200; }
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'), M = memoOf(w.get(e, 'Brain')), at = treeFood(grid, job.tree);
      if (!job.down && !job.push) {
        const c = closeIn(ctx, e, at, job);
        if (c !== 'there') return c === 'no' ? 'FAIL' : 'RUNNING';
        if (!grid.tree[job.tree]) return 'DONE';
        job.label = job.t < 160 ? 'Baja las ramas con la trompa y se las come' : 'Pela la corteza con los colmillos';
        if (job.t % 26 === 8) burst(at.x, at.y - 2.2, 'leaf', rng);
        if (plantOf(grid, job.tree)?.item === 'baobab' && (grid.fruit[job.tree] >= 1 || grid.fallen[job.tree] >= 1)) {   // tiene frutos: lo sacude y se come los que caen, con cáscara y todo
          job.label = 'Sacude el baobab y se come los frutos que caen';
          if (++job.t % 45) return 'RUNNING';
          const T = job.tree;
          if (grid.fruit[T] >= 1) { const k = Math.min(2, Math.floor(grid.fruit[T])); grid.fruit[T] -= k; grid.fallen[T] = Math.min(6, grid.fallen[T] + k); burst(at.x, at.y - 2.2, 'leaf', rng); burst(at.x, at.y, 'dust', rng); }
          if (grid.fallen[T] >= 1) { grid.fallen[T] -= 1; n.hunger = Math.min(1, n.hunger + 0.04); if (!job.baobab) { job.baobab = 1; count(grid, 'elefanteBaobab'); } }
          return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
        }
        if (++job.t % 10 === 0) {
          const left = takeLeaves(grid, job.tree, tick, 0.03);
          if (left) n.hunger = Math.min(1, n.hunger + 0.025);
          else {                                                          // no quedan hojas a su alcance: ¿lo voltea?
            const m = mindOf(w, e), male = !fem(w, e);
            if (n.hunger < 0.85 && big(w, e) && tick >= (M.pushAt ?? 0) && canPush(grid, job.tree) && rng() < (male ? 0.45 : 0.15) * (0.5 + m.bold)) { job.push = 1; job.label = 'Empuja el árbol con la frente'; }
            else return 'DONE';
          }
        }
        return n.hunger >= 0.97 ? 'DONE' : 'RUNNING';
      }
      if (job.push) {
        if (++job.push % 14 === 0) burst(at.x, at.y - 1.6, 'leaf', rng);
        if (job.push < 70) return 'RUNNING';
        job.push = 0; M.pushAt = tick + Math.round((1.5 + rng() * 2) * TPD);
        if (!cutTree(grid, job.tree, tick)) return 'DONE';
        job.down = true; job.t = 0; count(grid, 'elefanteVoltea');
        floatText(at.x, at.y - 1.6, '¡Crac!', '#f0d8a0'); burst(at.x, at.y, 'dust', rng); burst(at.x, at.y - 0.4, 'leaf', rng);
        return 'RUNNING';
      }
      job.label = 'Se come la copa del árbol que volteó';
      if (++job.t % 10 === 0) n.hunger = Math.min(1, n.hunger + 0.03);
      if (job.t % 40 === 0) for (const o of groupOf(w, e, 3)) { const q = w.get(o, 'Needs'); if (q.hunger < 0.9 && !w.get(o, 'Brain').asleep) q.hunger = Math.min(1, q.hunger + 0.05); }   // los que están al lado también comen
      return n.hunger >= 0.97 || job.t > 260 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).leafAt = ctx.tick + 60; },
  },
  TrunkBath: {
    label: 'Se refresca',
    start(ctx, e, job) {
      const [x, y] = tileOf(ctx.w.get(e, 'Position'));
      job.t = 0; job.wet = !!drinkableNear(ctx.grid, x, y);
      ctx.w.get(e, 'Mover').path = [];
    },
    step(ctx, e, job) {
      const { w, rng, grid, tick } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain');
      if (job.t === 0) count(grid, job.wet ? 'elefanteDucha' : 'elefanteTierra');
      job.label = job.wet ? 'Se ducha con la trompa' : 'Se tira tierra en el lomo con la trompa';
      if (job.t % 32 === 24) { burst(p.x, p.y - 1.5, job.wet ? 'splash' : 'dust', rng); burst(p.x - 0.4, p.y - 1.3, job.wet ? 'splash' : 'dust', rng); }
      if (++job.t < 190) return 'RUNNING';
      if (!job.wet) b.mudUntil = Math.max(b.mudUntil ?? 0, tick + Math.round(TPD * 0.25));   // queda del color de la tierra
      calmDown(w, e, 0.08);
      return 'DONE';
    },
    end(ctx, e, job) { memoOf(ctx.w.get(e, 'Brain')).bath = ctx.tick + (job.t > 180 ? Math.round((0.35 + ctx.rng() * 0.4) * TPD) : 300); },
  },
  Greet: {
    label: 'Se acerca a uno de los suyos',
    start(ctx, e, job) { job.pal = toTouch(ctx.w, e); job.t = 0; job.n = 0; job.ok = job.pal != null; },
    step(ctx, e, job) {
      const { w, grid } = ctx;
      if (!job.ok || !w.has(job.pal, 'Health') || ++job.n > 300) return 'FAIL';
      const p = w.get(e, 'Position'), q = w.get(job.pal, 'Position'), kid = !big(w, job.pal);
      if (dist(w, e, job.pal) > 1.9) {
        if (!walking(ctx, e) || job.n % 25 === 0) { const [tx, ty] = tileOf(q); if (!goTo(ctx, e, tx, ty, { adjacent: true, maxNodes: 600 })) return 'FAIL'; }
        return 'RUNNING';
      }
      w.get(e, 'Mover').path = []; p.face = q.x >= p.x ? 1 : -1;
      job.label = kid ? 'Toca a la cría con la trompa' : 'Saluda con la trompa a uno de los suyos';
      if (++job.t < 55) return 'RUNNING';
      calmDown(w, e, 0.1); calmDown(w, job.pal, 0.15); count(grid, 'elefanteToca');
      for (const x of [e, job.pal]) { const n = w.get(x, 'Needs'); if (n.social != null) n.social = Math.min(1, n.social + 0.15); }
      return 'DONE';
    },
    end(ctx, e, job) { memoOf(ctx.w.get(e, 'Brain')).greet = ctx.tick + Math.round((job.t >= 55 ? 0.2 + ctx.rng() * 0.4 : 0.08) * TPD); },
  },
  // Al que se murió no lo dejan enseguida: se acercan callados, lo tocan con la trompa y se quedan.
  Vigil: {
    label: 'Va hacia uno de los suyos que murió',
    start(ctx, e, job) {
      const { w } = ctx, M = memoOf(w.get(e, 'Brain')); job.dead = M.dead ?? lost(w, e, M, ctx.tick); job.t = 0;
      const q = job.dead != null && w.get(job.dead, 'Position');
      job.ok = !!q && goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 1500 });
      job.kin = job.ok && kin(w, e, job.dead); job.long = 220 + ctx.rng() * 160 + (job.kin ? 260 : 0);
      if (!job.ok && job.dead != null) (M.vigil ??= {})[job.dead] = ctx.tick;
    },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx;
      if (!job.ok || !w.has(job.dead, 'Carcass')) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(job.dead, 'Position');
      p.face = q.x >= p.x ? 1 : -1;
      if (job.t === 0) count(grid, 'elefanteVela');
      job.label = 'Toca con la trompa al que murió';
      if (++job.t < job.long) return 'RUNNING';
      const M = memoOf(w.get(e, 'Brain')); M.vigil = Object.fromEntries(Object.entries({ ...M.vigil, [job.dead]: tick }).filter(([, at]) => tick - at < 4 * TPD));
      M.dead = null;
      return 'DONE';
    },
  },
  LeaveBees: {
    label: 'Oye abejas y se aleja',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, p = w.get(e, 'Position'), h = beesNear(grid, p.x, p.y, BEES + 2); job.ok = false;
      if (!h) return;
      const a0 = Math.atan2(p.y - h.y - 0.5, p.x - h.x - 0.5);
      for (let k = 0; k < 14 && !job.ok; k++) {
        const a = a0 + (rng() - 0.5) * (0.6 + k * 0.4), r = 7 + rng() * 3, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r);
        if (grid.inside(x, y) && grid.passable(x, y) && !beesNear(grid, x, y, BEES + 1)) job.ok = goTo(ctx, e, x, y, { maxNodes: 700 });
      }
      if (!job.ok) return;
      w.get(e, 'Mover').run = true; count(grid, 'elefanteAbejas');
      floatText(p.x, p.y - 2, 'Rrrmm...', '#d8d0c8');                      // el ronquido con que se avisan
      for (const o of groupOf(w, e, 10)) { const b = w.get(o, 'Brain'); if (beesNear(grid, w.get(o, 'Position').x, w.get(o, 'Position').y, BEES + 3)) b.nextThink = ctx.tick; }
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};

// ---- en palabras ----
export function elephantThought(w, e) {
  if (!isElephant(w, e)) return '';
  const j = w.get(e, 'Brain').job, f = fem(w, e);
  switch (j?.type) {
    case 'EatBranch': return j.push ? 'Arriba quedan las mejores hojas. Apoyo la frente y empujo: este árbol cede.' : j.down ? 'Lo bajé: ahora la copa está a mano para todos.' : 'Las ramas de este árbol están ricas: las bajo con la trompa.';
    case 'TrunkBath': return j.wet ? 'Agua fresca en el lomo. ¡Qué alivio!' : 'Me tiro tierra encima: con esto el sol no me quema y los bichos no me pican.';
    case 'Greet': return w.has(j.pal, 'Health') && !big(w, j.pal) ? 'Le paso la trompa por la cabeza: que sepa que estoy acá.' : 'La trompa con la trompa: así nos saludamos.';
    case 'Vigil': return j.kin ? 'Es de mi familia. Lo toco despacio y no se mueve. Me quedo un rato con él.' : 'Uno de los nuestros está tirado. Lo toco con la trompa y me quedo en silencio.';
    case 'LeaveBees': return 'Oigo abejas. Pican adentro de la trompa: nos vamos de acá.';
  }
  return j?.type === 'Regroup' && !f && big(w, e) ? 'Oigo ronquidos muy graves, de lejos. Voy a ver quién anda.' : '';
}
