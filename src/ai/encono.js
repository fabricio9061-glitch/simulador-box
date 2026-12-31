// El Encono: el orco que mutó (world/mutagen.js y world/person-mutant.js). La mente que comparten los mutantes de tierra está en ai/mutant-mind.js. Lo propio de él sale de dos
// animales de verdad: el búfalo cafre herido, que no se va a morir lejos sino que da la vuelta, se esconde al costado de su propia huella y espera al que lo sigue
// (outdoorlife.com/hunting/wounded-cape-buffalo), y el elefante en musth, que anda semanas con la cabeza llena de furia, ataca lo que se le cruce y se le ven dos chorreaduras oscuras en la sien
// (en.wikipedia.org/wiki/Musth).
// · Cada herida lo enfurece más (eth.fury, de 0 a 1): corre más, pega más fuerte y más seguido, y se le encienden las venas. Lastimarlo de a poco es lo peor que se le puede hacer.
//   La bronca le baja sola con el tiempo, si nadie lo toca, y nunca baja del todo mientras esté herido.
// · Embiste: escarba el suelo, baja los cuernos y va derecho. No sabe doblar: el que se corre a un costado se salva. Contra un árbol o una casa se da la cabeza y queda mareado.
// · Al que tiene pegado lo levanta de una mano y se lo tira a los otros.
// · Herido, y sin nadie a la vista, da la vuelta y espera agachado entre los árboles al que lo persiga.
// · Come lo que mata. Le queda el círculo de los duelos: cuando extraña mucho vuelve, se golpea el pecho y espera a que alguien entre.
import { dozes } from './sleep.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=766';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { cutTree } from '../world/trees.js';
import { rise } from '../world/powers.js?v=766';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { scare, thud, flatten, breakWall, WALLS } from './coloso.js?v=766';
import { foeHitting } from './struck.js?v=766';
import { mutantScores, enraged, inLair } from './mutant-mind.js?v=766';
import { mindOf } from './mind.js';
import { inWater } from './mutant-swim.js?v=766';
import { FOLK, around, at, dist, face, feeding, harm, kindOf, lifeOf, meatNear, memo, nameOf, near, wasText } from './folk-kit.js?v=766';

export const isEncono = (w, e) => w.get(e, 'Species')?.id === 'encono';
const PAW = 15, RUSH = [3.2, 13], HOLD = 17, LURK = 260, CHEST = 150, GRAV = 0.032;   // cuánto escarba antes de salir; de cuánto a cuánto embiste; cuánto lo tiene en el aire; cuánto espera escondido; cuánto se golpea el pecho
export const furyOf = M => M?.fury ?? 0;
const light = (w, o) => !w.has(o, 'Critter') && lifeOf(w, o).max <= 260 && !w.get(o, 'Mover')?.swim;

// ---- lo que decide ----
export function enconoScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, m = mindOf(w, e), only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  if (b.job?.busy) return only(job, 46);
  const wet = inWater(w, grid, e), wild = enraged(M, tick), by = foeHitting(w, e, tick), F = furyOf(M), H = w.get(e, 'Health');
  if (M.roar && !wet) return only('EncRoar', 40);
  const away = !wild && !wet && by == null && F < 0.5 && !(tick < (M.lairAt ?? 0)) && (!M.lair || !inLair(w, e, M, 4)) && !(M.raidAt <= tick && !clock.isNight) && n.hunger > 0.3 && (n.thirst ?? 1) > 0.2;
  if (away && job !== 'Savage' && job !== 'Rampage') { M.nextAt = Math.max(M.nextAt ?? 0, tick + 30); M.wreckAt = Math.max(M.wreckAt ?? 0, tick + 30); }
  mutantScores(ctx, e, o); if (o.MutantSwim > 1 || wet) return;
  // Cuando extraña de verdad, al atardecer o de noche, va: no lo frenan ni el sueño, ni un poco de hambre, ni un bicho que pasa lejos.
  const longs = b.mutant?.home && !b.asleep && !wild && n.hunger > 0.3 && (n.thirst ?? 1) > 0.25 && n.sleep > 0.12 && (job === 'EncRing' || (clock.hour > 16.5 || clock.hour < 4) && (M.miss ?? 0) >= 1 && tick >= (M.ringAt ?? 0));
  if (longs && by == null && o.Savage && job !== 'Savage' && !(M.foe != null && at(w, M.foe) && (w.has(M.foe, 'Person') || dist(at(w, e), at(w, M.foe)) < 2.5))) o.Savage = 0;
  const p = at(w, e), Z = size(w, e, tick), go = job === 'Savage' ? b.job.foe : M.foe, q = o.Savage && go != null && near(w, go) ? at(w, go) : null, d = q ? dist(p, q) : 0;
  // A uno liviano que tiene pegado, si hay otros cerca, le dan ganas de usarlo de piedra. Más ganas cuanto más furioso.
  if (q && d < 2.2 * Z && light(w, go) && tick >= (M.tossAt ?? 0) && 0.3 + F * 0.5 + m.bold * 0.3 > 0.62) { M.aim = go; o.EncToss = 8.7; return; }
  if (q && d > RUSH[0] && d < RUSH[1] && tick >= (M.rushAt ?? 0) && Math.abs(q.y - p.y) < d * 0.9) { M.aim = go; o.EncCharge = 8.6; return; }
  // Herido y sin nadie enfrente: da la vuelta y espera. El muy valiente no se esconde: sale a buscarlo.
  if (!o.Savage && by == null && (job === 'EncLurk' || F > 0.3 && H.hp < H.max * 0.8 && tick - (M.hurtAt ?? -1e9) < 900 && tick >= (M.lurkAt ?? 0) && m.bold < 0.92)) { o[wild ? 'Wander' : 'MutantGo'] = 0; o.Rampage = 0; o.EncLurk = 6.4; return; }
  if (!longs && n.hunger < (job === 'EncFeed' ? 0.97 : wild ? 0.4 : 0.8) && (!o.Savage || n.hunger < 0.3 && by == null) && (job === 'EncFeed' || tick >= (M.feedAt ?? 0))) { if (job === 'EncFeed' || meatNear(ctx, e)) { o.EncFeed = 7.9; return; } M.feedAt = tick + 60; }
  if (o.Savage || o.Rampage > 1 || wild) return;
  if (longs) { o.EncFeed = o.Sleep = 0; o.EncRing = 3.2; return; }
  if (away && !b.asleep && n.sleep > 0.12) { o.Sleep = 0; o.MutantGo = 3; return; }
  if (clock.isNight && n.hunger > 0.15) o.Sleep = Math.max(o.Sleep ?? 0, dozes(b, n) ? 1.4 : 0);
}
// Entre los árboles, al costado de donde lo lastimaron.
function hideout(ctx, e, M) {
  const { w, grid, rng } = ctx, p = at(w, e), [hx, hy] = M.hurtBy ?? [p.x, p.y]; let best = null, bv = -1;
  for (let k = 0; k < 50; k++) {
    const x = Math.floor(p.x + (rng() - 0.5) * 20), y = Math.floor(p.y + (rng() - 0.5) * 16); if (!grid.inside(x, y) || !grid.passable(x, y, false) || grid.lakeWet?.[y * grid.w + x]) continue;
    let v = 0; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (grid.inside(x + a, y + b) && grid.tree[(y + b) * grid.w + x + a]) v++; const d = Math.hypot(x - hx, y - hy); v = Math.min(5, v) - Math.abs(d - 7) * 0.4; if (v > bv) { bv = v; best = [x, y]; }
  }
  return best;
}

export const ENCONO_JOBS = {
  // Lo primero: se mira las manos, cierra los puños y brama. También cada vez que se descarga.
  EncRoar: {
    label: 'Se mira los puños',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; ctx.w.get(e, 'Mover').path = []; job.act = job.first ? 'look' : 'chest'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e), t0 = job.first ? 44 : 22; job.t++; if (job.act === 'chest' && job.t % 7 === 0) thud(grid, p.x, p.y, 0.5);
      if (job.t === t0) { job.act = 'roar'; job.label = job.first ? 'Quiere decir algo y le sale un bramido' : 'Brama, y se oye de lejos'; floatText(p.x, p.y - 4.4, '¡MUUAAARGH!', '#ff9a7a'); scare(w, grid, e, tick, 22, 'encono'); thud(grid, p.x, p.y, 1.6); count(grid, 'enconoBrama'); }
      return job.t < t0 + 44 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roar = false; },
  },
  // Escarba, baja la cabeza y va derecho, sin poder doblar.
  EncCharge: {
    label: 'Escarba el suelo y baja los cuernos',
    start(ctx, e, job) { const { w, tick } = ctx, M = memo(w, e), m = w.get(e, 'Mover'); m.path = []; m.run = false; job.foe = M.aim; job.ok = job.foe != null && near(w, job.foe); job.busy = job.ok; job.act = 'paw'; job.t = 0; job.went = 0; job.go = tick + Math.round(PAW * (1 - 0.4 * furyOf(M))); job.hit = []; if (job.ok) face(w, e, at(w, job.foe).x); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), M = memo(w, e), F = furyOf(M), Z = size(w, e, tick); if (!job.ok) return 'FAIL'; job.t++;
      if (job.daze != null) { job.act = 'daze'; job.label = 'Se dio la cabeza: está mareado'; return tick < job.daze ? 'RUNNING' : 'DONE'; }
      if (tick < job.go) { if (near(w, job.foe)) face(w, e, at(w, job.foe).x); if (job.t % 5 === 0) { burst(p.x - (p.face ?? 1) * 0.6, p.y + 0.2, 'soil', rng); burst(p.x - (p.face ?? 1) * 0.8, p.y + 0.2, 'dust', rng); } return 'RUNNING'; }
      if (job.dx == null) { if (!near(w, job.foe)) return 'DONE'; const q = at(w, job.foe), d = dist(p, q) || 1; job.dx = (q.x - p.x) / d; job.dy = (q.y - p.y) / d; job.far = d + 2.6; job.act = 'charge'; job.label = `Embiste a ${nameOf(w, job.foe)}`; face(w, e, q.x); floatText(p.x, p.y - 4, '¡GRRROAA!', '#ff9a7a'); count(grid, 'enconoEmbiste'); }
      const v = (0.15 + 0.07 * F) * (0.75 + 0.25 * Z), x = p.x + job.dx * v, y = p.y + job.dy * v, X = Math.floor(x + job.dx * 0.3), Y = Math.floor(y + job.dy * 0.3), i = Y * grid.w + X;
      if (tick % 3 === 0) { burst(p.x, p.y + 0.25, 'dust', rng); thud(grid, p.x, p.y, 1); }
      if (!grid.inside(X, Y) || grid.lakeWet?.[i]) return 'DONE';
      if (!grid.passable(X, Y, false)) {
        if (grid.tree[i]) { cutTree(grid, i, tick, 9); burst(X + 0.5, Y, 'wood', rng); burst(X + 0.5, Y - 1, 'leaf', rng); floatText(X + 0.5, Y - 1.8, '¡Crac!', '#f0d8a0'); thud(grid, X, Y, 2.4); count(grid, 'enconoArbol'); if (F < 0.4) job.crash = true; }   // al árbol lo voltea; si no está muy furioso, el golpe lo frena
        else if (WALLS.has(grid.built[i])) { breakWall(grid, i, tick); burst(X + 0.5, Y, 'wood', rng); burst(X + 0.5, Y, 'dust', rng); thud(grid, X, Y, 2); }
        else job.crash = true;
        if (job.crash) { thud(grid, p.x, p.y, 3); burst(x, y, 'dust', rng); floatText(p.x, p.y - 3.8, '¡Tonk!', '#f0d8a0'); job.daze = tick + Math.round(46 * (1 - 0.6 * F)); count(grid, 'enconoChoca'); return 'RUNNING'; }
      }
      p.x = x; p.y = y; job.went += v; if (tick % 4 === 0) flatten(grid, p.x, p.y, 1, tick, rng, 0.6);
      around(ctx, e, p.x + job.dx * 0.9 * Z, p.y + job.dy * 0.6, 1.1 * Z, (q, d, max) => {
        if (job.hit.includes(q)) return; job.hit.push(q); job.hitAt = tick; thud(grid, p.x, p.y, 2.4); count(grid, 'enconoCornea'); const dead = harm(ctx, e, q, (44 + max * 0.14) * (1 + F), 0.5); if (dead || max > 420 || w.has(q, 'Critter')) { if (max > 420) job.far = Math.min(job.far, job.went + 0.3); return; }
        rise(w, grid, { e: q }, { by: null, vz: 0.22 + 0.06 * F, vx: job.dx * (0.08 + 0.05 * F), vy: job.dy * 0.07 + (rng() - 0.5) * 0.04 });
      });
      return job.went < job.far && job.t < 260 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { job.busy = false; const M = memo(ctx.w, e); M.aim = null; M.rushAt = ctx.tick + Math.round((70 + ctx.rng() * 60) * (1 - 0.6 * furyOf(M))); if (!job.hit?.length) (M.skip ??= {})[job.foe] = ctx.tick + 40; },
  },
  // Lo levanta de una mano y se lo tira a los demás.
  EncToss: {
    label: 'Agarra a uno',
    start(ctx, e, job) { const { w, grid, tick } = ctx, M = memo(w, e), m = w.get(e, 'Mover'); m.path = []; m.run = false; job.foe = M.aim; job.t = 0; job.ok = job.foe != null && near(w, job.foe) && dist(at(w, e), at(w, job.foe)) < 2.6 && light(w, job.foe); if (!job.ok) return; job.busy = true; job.act = 'seize'; job.name = nameOf(w, job.foe); face(w, e, at(w, job.foe).x); job.from = [at(w, job.foe).x, at(w, job.foe).y]; rise(w, grid, { e: job.foe }, { by: 'puño', until: tick + 2 }); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); if (!job.ok) return 'FAIL'; const t = ++job.t, A = w.get(job.foe, 'Mover')?.aloft, q = at(w, job.foe), f = p.face ?? 1, F = furyOf(memo(w, e)), Z = size(w, e, tick);
      if (t <= HOLD) {
        if (!A || A.by !== 'puño' || !q) return 'DONE'; const u = Math.min(1, t / 8); A.until = tick + 2; job.act = t > 6 ? 'hoist' : 'seize'; job.label = `Levanta a ${job.name} de una mano`;
        q.x = job.from[0] + (p.x + f * 0.42 * Z - job.from[0]) * u; q.y = job.from[1] + (p.y + 0.02 - job.from[1]) * u; A.z = 1.35 * Z * u; q.face = -f;
        if (t === HOLD) {
          let to = null, bd = 9; around(ctx, e, p.x, p.y, 9, (o, d) => { if (o !== job.foe && d > 2 && d < bd) { bd = d; to = o; } });                         // a quién se lo tira: el más cerca que no esté pegado
          const z = to != null ? at(w, to) : { x: p.x + f * 5, y: p.y + (rng() - 0.5) * 2 }, T = Math.max(12, Math.min(22, Math.hypot(z.x - q.x, z.y - q.y) * 3)); A.by = null; A.vx = (z.x - q.x) / T; A.vy = (z.y - q.y) / T; A.vz = GRAV * T / 2 - A.z / T; job.to = to; job.act = 'pitch'; job.at = tick; face(w, e, z.x); q.x = p.x + (p.face ?? 1) * 0.42 * Z; job.label = to != null ? `Se lo tira a ${nameOf(w, to)}` : `Tira a ${job.name} por el aire`; count(grid, 'enconoTira');
        }
        return 'RUNNING';
      }
      if (!job.fell && (!A || !q)) { job.fell = true; if (q) { thud(grid, q.x, q.y, 1.6); burst(q.x, q.y, 'dust', rng); let n = 0; around(ctx, e, q.x, q.y, 1.1, (o, d, max) => { if (o !== job.foe) { n++; harm(ctx, e, o, 26 + max * 0.1, 0.4); } }); if (n) count(grid, 'enconoBolos'); if (near(w, job.foe)) harm(ctx, e, job.foe, 22 * (1 + F), 0.5); } }
      return t < HOLD + 14 || !job.fell && t < HOLD + 40 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const { w, tick, rng } = ctx, M = memo(w, e), A = job.foe != null ? w.get(job.foe, 'Mover')?.aloft : null; if (A?.by === 'puño') A.by = null; job.busy = false; M.aim = null; M.tossAt = tick + 90 + Math.round(rng() * 90); },
  },
  // Da la vuelta y espera agachado al que lo sigue.
  EncLurk: {
    label: 'Da la vuelta sin hacer ruido',
    start(ctx, e, job) { const { w } = ctx, M = memo(w, e), h = hideout(ctx, e, M); job.t = job.wait = 0; job.ok = !!h && goTo(ctx, e, h[0], h[1], { maxNodes: 3000 }); w.get(e, 'Mover').run = true; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, M = memo(w, e), p = at(w, e); if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return ++job.t < 400 ? 'RUNNING' : 'FAIL'; w.get(e, 'Mover').run = false;
      if (!job.wait++) count(grid, 'enconoAcecha'); job.act = 'lurk'; job.label = 'Espera agachado al que lo lastimó'; if (M.hurtBy) face(w, e, M.hurtBy[0]);
      if (job.wait % 5 === 0) { let who = null, bd = 7.5; around(ctx, e, p.x, p.y, 7.5, (o, d) => { if (d < bd) { bd = d; who = o; } }); if (who != null) { M.foe = M.aim = who; M.nextAt = M.rushAt = 0; count(grid, 'enconoSorprende'); return 'DONE'; } }
      return job.wait < LURK ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; memo(ctx.w, e).lurkAt = ctx.tick + 500 + Math.round(ctx.rng() * 400); },
  },
  EncFeed: feeding({ look: 'Busca algo que comer', eats: 'Desgarra la carne con los colmillos', count: 'enconoCome' }),
  // El círculo de los duelos, o donde vivía. Se golpea el pecho y espera que alguien entre a pelear.
  EncRing: {
    label: 'Camina hacia un lugar que le suena',
    start(ctx, e, job) {
      const { w } = ctx, H = w.get(e, 'Brain').mutant.home, p = at(w, e); let x = H[0], y = H[1], bd = 14; job.t = job.k = 0;
      for (const s of w.query('Structure', 'Position')) if (w.get(s, 'Structure').kind === 'ring') { const q = at(w, s), d = Math.hypot(q.x - H[0], q.y - H[1]); if (d < bd) { bd = d; x = q.x; y = q.y; job.ring = true; } }
      job.x = x; job.y = y; job.ok = Math.hypot(p.x - x, p.y - y) < 3 || goTo(ctx, e, Math.floor(x), Math.floor(y + (job.ring ? 0 : 1)), { adjacent: true, maxNodes: 9000 });
    },
    step(ctx, e, job) {
      const { w, grid } = ctx, p = at(w, e); if (!job.ok || ++job.t > 2600) { job.lost = true; return 'FAIL'; } if (walking(ctx, e)) return 'RUNNING'; if (Math.hypot(p.x - job.x, p.y - job.y) > 6) { job.lost = true; return 'FAIL'; }
      const u = job.k++ % 50; job.act = u < 26 ? 'chest' : 'glare'; job.label = u < 26 ? (job.ring ? 'Se golpea el pecho en el círculo de los duelos' : 'Se golpea el pecho donde vivía') : 'Espera que alguien entre a pelear'; if (u < 26 && u % 6 === 0) thud(grid, p.x, p.y, 0.6); if (job.k === 2) { count(grid, 'enconoCirculo'); floatText(p.x, p.y - 4, '¡Uh! ¡Uh! ¡Uh!', '#e8d0a0'); }
      return job.k < CHEST ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const { w, tick, rng } = ctx, M = memo(w, e); if (job.k >= CHEST) { M.miss = 0; M.roar = true; M.fury = Math.min(1, furyOf(M) + 0.35); M.wild = Math.max(M.wild ?? 0, tick + 450); M.wreckAt = 0; } else M.ringAt = tick + (job.lost ? Math.round((0.1 + rng() * 0.2) * TPD) : 20); },   // nadie entró, y eso le da más bronca
  },
};

FOLK.encono = {
  first: M => { M.roar = 'first'; M.fury = 0.25; }, forget: ['fury', 'rushAt', 'tossAt', 'lurkAt', 'ringAt', 'feedAt', 'noMeat', 'aim', 'hurtAt', 'hurtBy', 'pace'],
  hurt(ctx, e, M, v) {                                                     // cada herida lo enfurece más
    const { w, tick } = ctx, H = w.get(e, 'Health'), p = at(w, e), was = Math.floor(furyOf(M) * 3), m = mindOf(w, e); M.fury = Math.min(1, furyOf(M) + (tick - (M.hurtAt ?? -99) > 6 ? 0.07 : 0) + v / H.max * (1.6 + m.bold + 0.6 * m.nervous)); M.hurtAt = tick;
    const f = foeHitting(w, e, tick), k = f == null || typeof f === 'number' ? f : f.e; if (k != null && at(w, k)) M.hurtBy = [at(w, k).x, at(w, k).y];
    if (Math.floor(M.fury * 3) > was) { floatText(p.x, p.y - 4, ['', '¡Grrr!', '¡GRRRAH!', '¡MUUAAARGH!'][Math.floor(M.fury * 3)], '#ff7a5a'); scare(w, ctx.grid, e, tick, 9, 'encono'); count(ctx.grid, 'enconoCrece'); }
  },
  step(ctx, e, M) {
    const { w, tick, rng } = ctx, g = w.get(e, 'Genes'), H = w.get(e, 'Health'), F = furyOf(M); M.pace ??= g.speed ?? 1; g.speed = M.pace * (1 + 0.45 * F);
    M.fury = Math.max((1 - H.hp / H.max) * 0.5, F - 1 / (1.1 * TPD)); if (F > 0.66 && tick % 9 === e % 9 && !w.get(e, 'Brain').asleep) { const p = at(w, e); burst(p.x + (p.face ?? 1) * 0.6, p.y - 2.2 * size(w, e, tick), 'dust', rng); }   // resopla
  },
  back(w, e, M) { if (M.pace) w.get(e, 'Genes').speed = M.pace; },
};

export function enconoThought(w, e) {
  if (!isEncono(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job, F = furyOf(b.eth), n = b.mutant?.who?.name?.split(' ')[0] ?? '';
  if (b.morph) return b.morph.dir > 0 ? 'La sangre me hierve. ¡No entro en mi cuero!' : 'La bronca se va. ¿Dónde está mi toldo?';
  switch (j?.type) {
    case 'EncRoar': return j.act === 'look' ? 'Estas manos podrían arrancar un árbol.' : '¡Que me oigan todos!';
    case 'EncCharge': return j.daze != null ? 'Todo da vueltas. ¿Quién puso eso ahí?' : j.act === 'paw' ? 'Quieto ahí. Quietito.' : '¡DE FRENTE!';
    case 'EncToss': return j.act === 'pitch' ? '¡Ahí va!' : 'No pesa nada.';
    case 'EncLurk': return j.wait ? 'Me siguen. Que vengan. Un poco más cerca.' : 'Creen que me escapo.';
    case 'EncFeed': return j.eating ? 'Carne. Mía.' : null;
    case 'EncRing': return j.wait || j.act ? (j.k > CHEST * 0.6 ? 'Nadie entra. ¡Cobardes!' : 'Acá se peleaba de frente. ¿Quién entra?') : 'Por acá estaba el círculo.';
    case 'Savage': return F > 0.7 ? '¡Más! ¡Pegame más!' : w.has(j.foe, 'Person') ? 'Chiquito. Me miró mal.' : 'Eso también me mira.';
    case 'Rampage': return 'Abajo. Todo abajo.';
    case 'MutantSeek': return 'Quiero algo que se rompa.';
    case 'MutantGo': return 'Lejos. Donde nadie me mire.';
  }
  if (b.asleep) return null; return F > 0.5 ? 'Me arde todo. Alguien la va a pagar.' : n ? `${n}. Así me gritaban en el círculo.` : 'Todavía oigo el tambor.';
}
export function enconoText(w, e) {
  if (!isEncono(w, e)) return null; const b = w.get(e, 'Brain'), F = furyOf(memoOf(b));
  return `${wasText(b)}: ${b.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno lo volvió una bestia. Cuanto más lo lastiman, más rápido y más fuerte se pone. Cuando embiste no puede doblar: hay que correrse a un costado.'}${F > 0.66 ? ' Está fuera de sí: tiene las venas encendidas.' : F > 0.33 ? ' La bronca le está subiendo.' : ''}${kidText(b)}`;
}
