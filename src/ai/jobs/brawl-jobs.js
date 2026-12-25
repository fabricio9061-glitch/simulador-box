// Encarar a otro y pelearse a golpes, separar a los que se pelean y robar comida por hambre. Por qué y cuándo: world/brawl.js.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { TICKS_PER_DAY } from '../../core/time.js';
import { floatText, burst } from '../../core/fx.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { nameOf } from '../../world/family.js';
import { bond } from '../../world/social.js';
import { mindOf } from '../mind.js';
import { force } from '../../world/claims.js?v=348';
import { openWay } from '../../world/height.js';
import { FEET } from '../../world/solid.js';
import { SWING, WHY, blow, fit, foodOn, filchFrom, gap, humOf, rage, swing, tally, toPart, wrong } from '../../world/brawl.js?v=348';

const TPD = TICKS_PER_DAY, NEAR = 0.8;                                    // NEAR: a esa distancia se alcanzan con el puño
const posOf = (w, e) => w.get(e, 'Position');
// Va hacia el otro; devuelve 'there' cuando lo tiene al lado, 'no' si no hay forma de llegar.
function reach(ctx, e, job, o, near, run) {
  const { w, grid, tick } = ctx, m = w.get(e, 'Mover'), p = posOf(w, e), q = posOf(w, o);
  const d = Math.hypot(p.x - q.x, p.y - q.y);
  if (d <= near || (d < 2.1 && !m.path.length && job.repathAt)) { m.path.length = 0; m.run = false; return 'there'; }   // (al lado en diagonal: lo que falta lo camina squareUp)
  if (!m.path.length || tick >= (job.repathAt ?? 0)) {
    const [x, y] = tileOf(p), [tx, ty] = tileOf(q), path = findPath(grid, x, y, tx, ty, { adjacent: true, maxNodes: 2500 });
    if (!path || (!path.length && (job.stuck = (job.stuck ?? 0) + 1) > 12)) return 'no';
    m.path = path; job.repathAt = tick + 14;
  }
  m.run = run;
  return 'going';
}
// Frente a frente, uno a cada lado, para que se los vea a los dos y las piñas lleguen. Cada uno da su pasito; nunca adonde no se puede pisar.
function squareUp(ctx, e, o, want) {
  const { w, grid } = ctx, p = posOf(w, e), q = posOf(w, o), side = p.x < q.x || (p.x === q.x && e < o) ? -1 : 1;
  const tx = (p.x + q.x) / 2 + side * want / 2, ty = (p.y + q.y) / 2, dx = tx - p.x, dy = ty - p.y, d = Math.hypot(dx, dy);
  p.face = -side; p.dir = 'side';
  if (d < 0.03) return;
  const v = Math.min(0.05, d), x = p.x + dx / d * v, y = p.y + dy / d * v;
  if (grid.passable(Math.floor(x), Math.floor(y)) && openWay(grid, p.x, p.y + FEET, x, y + FEET)) { p.x = x; p.y = y; }
}
const shove = (ctx, e, dir, k) => { const { w, grid } = ctx, p = posOf(w, e), x = p.x + dir * k; if (grid.passable(Math.floor(x), Math.floor(p.y)) && openWay(grid, p.x, p.y + FEET, x, p.y + FEET)) p.x = x; };
const stress = (w, e, d) => { const m = w.get(e, 'Mood'); if (m) m.stress = Math.max(0, Math.min(0.97, m.stress + d)); };
const log = (v, tick, text) => { if (!v) return; (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const rowOf = (grid, a, b) => grid.brawls?.find(f => (f.a === a && (f.b === b || f.mad)) || (f.a === b && f.b === a && !f.mad));

// Terminó la pelea, para los dos. loser: quien aflojó (null: los separaron).
function over(ctx, a, b, why, loser, by = null) {
  const { w, grid, tick, village } = ctx, win = loser === a ? b : a;
  for (const [x, y] of [[a, b], [b, a]]) {
    const H = humOf(w.get(x, 'Brain'));
    H.fight = { who: y, why, at: tick, end: loser == null ? 'parted' : loser === x ? 'lost' : 'won' };
    H.calmAt = tick + Math.round(1.3 * TPD); if (H.wrong?.who === y) H.wrong = null;   // ya se lo dijo a las piñas
  }
  if (loser == null) { bond(w, a, b, -0.1); stress(w, a, -0.1); stress(w, b, -0.1); if (by != null) for (const x of [a, b]) bond(w, x, by, 0.04, false); }
  else {
    bond(w, loser, win, -0.25, false); bond(w, win, loser, -0.12, false); stress(w, win, -0.25); stress(w, loser, 0.08);
    if (mindOf(w, loser).bold > 0.55) wrong(w, loser, win, 'golpe', tick, 0.3);          // el orgulloso no se lo olvida
  }
  if (grid.brawls) grid.brawls = grid.brawls.filter(f => f !== rowOf(grid, a, b));
  tally(grid, loser == null ? 'losSeparan' : 'unoAfloja');
  log(village, tick, `${nameOf(w, a)} y ${nameOf(w, b)} se pelearon a golpes ${WHY[why]}: ${loser == null ? `${by != null ? nameOf(w, by) : 'alguien'} los separó` : `${nameOf(w, loser)} aflojó`}`);
}

export const BRAWL_JOBS = {
  // Los dos hacen esta tarea, cada uno la suya. lead: el que fue a encarar.
  Brawl: {
    label: 'Discutiendo',
    start(ctx, e, job) {
      const B = ctx.w.get(e, 'Brain').brawl;
      job.t = 0; job.k = 0; job.ok = !!B && ctx.w.has(B.who, 'Health'); job.hurt = 0;
      if (!job.ok) return;
      job.foe = B.who; job.why = B.why; job.lead = !!B.lead; job.phase = 'go';
      job.label = job.lead ? `Va a encarar a ${nameOf(ctx.w, job.foe)}` : `Discutiendo con ${nameOf(ctx.w, job.foe)}`;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, o = job.foe, m = w.get(e, 'Mover');
      if (!job.ok || !w.has(o, 'Health') || w.has(o, 'Carcass') || ++job.t > 520) return 'FAIL';
      const ob = w.get(o, 'Brain'), F = ob.job?.type === 'Brawl' && ob.job.foe === e ? ob.job : null;
      if (job.phase === 'off') { m.run = false; return m.path.length ? 'RUNNING' : 'DONE'; }   // se va caminando, dolorido
      if (job.phase === 'go') {
        if (job.lead && !F && !fit(w, o)) return 'DONE';                  // ya no es momento
        const r = job.lead ? reach(ctx, e, job, o, 1.25, gap(w, e, o) > 3) : 'there';
        if (r === 'no') return 'FAIL';
        if (r === 'going') return 'RUNNING';
        if (job.lead && !F) {                                             // lo llama: el otro deja lo que hacía y le hace frente
          if (ob.brawl?.who !== e) { if (ob.brawl || ob.job?.type === 'Brawl') return 'DONE'; ob.brawl = { who: e, why: job.why, lead: false, until: tick + 30 }; ob.nextThink = tick; w.get(o, 'Mover').path.length = 0; floatText(posOf(w, e).x, posOf(w, e).y - 1.2, '¡Eh, vos!'); }
          return ++job.k > 25 ? 'DONE' : 'RUNNING';                       // no le dio bolilla (huía, se fue)
        }
        job.phase = 'argue'; job.k = 0; job.label = `Discutiendo con ${nameOf(w, o)} ${WHY[job.why]}`;
        if (job.lead) tally(grid, 'discuten');
        return 'RUNNING';
      }
      if (!F || F.phase === 'off') return 'DONE';                         // el otro se fue
      if (gap(w, e, o) > 3) return 'DONE';
      m.path.length = 0; m.run = false; m.vx = m.vy = 0;
      squareUp(ctx, e, o, job.phase === 'fight' ? NEAR : 1);
      if (job.phase === 'argue') {
        job.act = Math.floor((job.t + (job.lead ? 0 : 14)) / 14) % 2 ? 'shake' : null;     // se gritan por turnos, con el puño en alto
        if (!job.lead || ++job.k < 38) return 'RUNNING';
        // El encarado lo piensa: ¿se disculpa o se planta? Pesa su coraje, quién es más fuerte y la bronca que él también tenga.
        const nerve = mindOf(w, o).bold + (force(w, o) - force(w, e)) * 0.4 + Math.max(0, rage(w, o, e, 0.1)) * 0.25 - (job.why === 'robo' ? 0.08 : 0);
        if (nerve < 0.5) {
          floatText(posOf(w, o).x, posOf(w, o).y - 1.2, 'Perdón...'); tally(grid, 'seDisculpa');
          const H = humOf(w.get(e, 'Brain')); if (H.wrong?.who === o) H.wrong = null; H.calmAt = tick + 0.5 * TPD;
          bond(w, o, e, -0.06, false); bond(w, e, o, 0.03, false); stress(w, e, -0.1);
          if (job.why === 'robo') { const k = foodOn(w, o); if (k && take(w.get(o, 'Inventory'), k, 1)) put(w.get(e, 'Inventory'), k, 1); }   // y le devuelve lo que le quede
          this.leave(ctx, o, F, e); return 'DONE';
        }
        for (const [x, j, y] of [[e, job, o], [o, F, e]]) { j.phase = 'fight'; j.act = null; j.next = tick + 4 + Math.floor(rng() * 12); j.hurt = 0; j.will = 0.14 + mindOf(w, x).bold * 0.22 + rng() * 0.06; j.label = `Peleándose a golpes con ${nameOf(w, y)}`; }
        (grid.brawls ??= []).push({ a: e, b: o, until: tick + 400, blows: 0, by: null }); tally(grid, 'seAgarran');
        return 'RUNNING';
      }
      // a los golpes: cada uno tira cuando puede; a mitad del gesto llega (o el otro la esquiva)
      const row = rowOf(grid, e, o);
      if (job.lands && tick >= job.lands) {
        job.lands = 0; if (row) row.blows++;
        const mine = force(w, e), his = force(w, o), p = posOf(w, e), q = posOf(w, o);
        if (rng() < 0.28 + 0.5 * mine / (mine + his)) {
          F.hurt += blow(w, e, o, tick, 0.035 + rng() * 0.035); F.next = Math.max(F.next, tick + 7);   // lo sacude
          burst(q.x, q.y - 0.5, 'dust', rng); floatText(q.x, q.y - 1, '¡Pum!'); shove(ctx, o, Math.sign(q.x - p.x) || 1, 0.12);
          const oh = w.get(o, 'Health');
          if (F.hurt > F.will || oh.hp < oh.max * 0.4) {                   // no da más: afloja y se va
            const [a, b] = job.lead ? [e, o] : [o, e];
            floatText(q.x, q.y - 1.2, '¡Ay, basta!'); over(ctx, a, b, job.why, o); this.leave(ctx, o, F, e); return 'DONE';
          }
        }
      }
      if (tick >= job.next) { job.next = tick + 15 + Math.floor(rng() * 14); job.lands = tick + (SWING >> 1); swing(w, e, tick); }
      return 'RUNNING';
    },
    // Se aparta unos pasos del otro.
    leave(ctx, e, job, from) {
      const { w, grid, rng } = ctx, p = posOf(w, e), q = posOf(w, from), a0 = Math.atan2(p.y - q.y, p.x - q.x), [x, y] = tileOf(p);
      job.phase = 'off'; job.act = null; job.label = `Se aparta de ${nameOf(w, from)}`; w.get(e, 'Mover').path = [];
      for (let k = 0; k < 8; k++) {
        const a = a0 + (rng() - 0.5) * (0.6 + k * 0.4), r = 6 - k * 0.4, tx = Math.floor(p.x + Math.cos(a) * r), ty = Math.floor(p.y + Math.sin(a) * r);
        if (!grid.inside(tx, ty) || !grid.passable(tx, ty)) continue;
        const path = findPath(grid, x, y, tx, ty, { maxNodes: 600 }); if (path?.length) { w.get(e, 'Mover').path = path; return; }
      }
    },
    end(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'); b.brawl = null; b.swing = null; w.get(e, 'Mover').run = false;
      const H = humOf(b); H.calmAt = Math.max(H.calmAt ?? 0, tick + 300);
      if (grid.brawls && job.foe != null) grid.brawls = grid.brawls.filter(f => f !== rowOf(grid, e, job.foe));
    },
  },

  // Meterse en el medio y separarlos.
  PartFight: {
    label: 'Va a separar una pelea',
    start(ctx, e, job) {
      const f = toPart(ctx, e); job.ok = !!f; job.t = 0; job.k = 0;
      if (f) { f.by = e; job.a = f.a; job.b = f.b; job.label = `Va a separar a ${nameOf(ctx.w, f.a)} y ${nameOf(ctx.w, f.b)}`; }
    },
    step(ctx, e, job) {
      const { w, grid } = ctx;
      if (!job.ok || ++job.t > 260) return 'FAIL';
      const row = rowOf(grid, job.a, job.b); if (!row) return 'DONE';     // terminó sola
      const r = reach(ctx, e, job, job.a, 1.6, true); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING';
      const p = posOf(w, e), q = posOf(w, job.a); p.face = q.x > p.x ? 1 : -1; p.dir = 'side'; job.act = 'shake';
      if (job.k++ === 0) floatText(p.x, p.y - 1.2, '¡Basta!');
      if (job.k < 16) return 'RUNNING';
      const ja = w.get(job.a, 'Brain')?.job, jb = w.get(job.b, 'Brain')?.job;
      if (row.mad) {                                                      // al que está en crisis lo sujeta hasta que afloja
        if (ja?.type !== 'Breakdown') return 'DONE';
        ja.held = true; tally(grid, 'loAgarran'); grid.brawls = grid.brawls.filter(f => f !== row); bond(w, job.b, e, 0.05, false);
        const M = w.get(job.a, 'Mood'); if (M) M.stress = Math.max(0.4, M.stress - 0.15);
        log(ctx.village, ctx.tick, `${nameOf(w, e)} agarró a ${nameOf(w, job.a)}, que estaba fuera de sí`);
        return 'DONE';
      }
      if (ja?.type !== 'Brawl' || jb?.type !== 'Brawl') return 'DONE';
      over(ctx, job.a, job.b, ja.why, null, e);
      BRAWL_JOBS.Brawl.leave(ctx, job.a, ja, job.b); BRAWL_JOBS.Brawl.leave(ctx, job.b, jb, job.a);
      const H = humOf(w.get(e, 'Brain')); H.parted = (H.parted ?? 0) + 1;
      return 'DONE';
    },
    end(ctx, e, job) { ctx.w.get(e, 'Mover').run = false; const row = job.a != null && rowOf(ctx.grid, job.a, job.b); if (row?.by === e) row.by = null; },
  },

  // Sacarle comida a un vecino. Si estaba despierto, casi siempre se da cuenta.
  Filch: {
    label: 'Buscando qué comer',
    start(ctx, e, job) { job.to = filchFrom(ctx, e); job.ok = job.to != null; job.t = 0; job.k = 0; if (job.ok) job.label = `Se le acerca a ${nameOf(ctx.w, job.to)}: tiene comida`; },
    step(ctx, e, job) {
      const { w, tick, rng, grid } = ctx, o = job.to;
      if (!job.ok || !w.has(o, 'Health') || ++job.t > 300) return 'FAIL';
      const item = foodOn(w, o); if (!item) return 'FAIL';
      const r = reach(ctx, e, job, o, 1.3, false); if (r !== 'there') return r === 'no' ? 'FAIL' : 'RUNNING';
      if (++job.k < 8) return 'RUNNING';
      const n = Math.min(2, countOf(w.get(o, 'Inventory'), item)); take(w.get(o, 'Inventory'), item, n); put(w.get(e, 'Inventory'), item, n);
      const ob = w.get(o, 'Brain'); tally(grid, 'robaComida');
      if (!ob.asleep && rng() < 0.6 + mindOf(w, o).curious * 0.35) { wrong(w, o, e, 'robo', tick, 0.55); bond(w, o, e, -0.2, false); ob.nextThink = tick; humOf(ob).beefAt = 0; }
      return 'DONE';
    },
    end(ctx, e) { humOf(ctx.w.get(e, 'Brain')).filchAt = ctx.tick + Math.round(0.7 * TPD); },
  },
};
