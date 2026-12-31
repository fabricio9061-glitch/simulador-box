// El Amasijo: el alien que mutó (world/mutagen.js y world/person-mutant.js). La mente que comparten los mutantes de tierra está en ai/mutant-mind.js. Lo propio de él sale de un ser
// blando de verdad, el moho mucilaginoso (Physarum, «el blob»), que no tiene cerebro y sin embargo decide; y de lo que ya sabían hacer los aliens, que es hablar con la mente:
// · Deja un rastro de baba, y esa baba es su memoria: por donde ya pasó no vuelve a buscar, salvo que no le quede otra (pmc.ncbi.nlm.nih.gov/articles/PMC3491460).
// · Si le arrancan un pedazo, el pedazo se arrastra hasta él y se vuelve a juntar (pbs.org/wgbh/nova/article/slime-mold-smart-brainless-cognition). Lo que se pisa o se quema no vuelve.
// · No le gusta la luz fuerte (la misma nota): el sol lo seca. Sin agua se hace una costra dura y espera la noche o la lluvia, como hace el moho cuando se seca.
// · Come envolviendo.
// · Lo que piensa mueve las cosas (eth.focus, de 0 a 1: cuánta fuerza le queda en la mente). Levanta gente, animales, piedras y árboles y los tira; desarma las casas tabla por tabla
//   sin tocarlas. Cada cosa le cuesta, y si le pegan fuerte se distrae y se le cae todo.
// · Le quedan las estrellas: cuando extraña mucho vuelve a la antena, hace girar piedras como su cielo y llama. Nadie contesta.
import { dozes } from './sleep.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=848';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=848';
import { floatText, burst } from '../core/fx.js';
import { cutTree } from '../world/trees.js';
import { rise } from '../world/powers.js?v=848';
import { structures } from '../world/fire.js';
import { topple } from '../world/bombs.js?v=848';
import { memoOf, count, treeBy } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { scare, thud, breakWall, prey, WALLS, wallTo } from './coloso.js?v=848';
import { canPush } from './elephants.js';
import { foeHitting } from './struck.js?v=848';
import { spend } from './mutant-itch.js?v=848';
import { mutantScores, enraged, inLair } from './mutant-mind.js?v=848';
import { mindOf } from './mind.js';
import { tileOf } from './senses.js';
import { inWater } from './mutant-swim.js?v=848';
import { FOLK, around, at, dist, face, feeding, harm, lifeOf, meatNear, memo, nameOf, near, wasText } from './folk-kit.js?v=848';

export const isAmasijo = (w, e) => w.get(e, 'Species')?.id === 'amasijo';
const REACH = [2.3, 9], RAISE = 16, HOLD = 34, GRAV = 0.032, HIGH = 2.1, TEAR = 60, FROM = 5.4, STARS = 260;   // de cuánto a cuánto levanta; cuánto tarda en subirlo y cuándo lo suelta; a qué altura; cuánto tarda en desarmar una casa y desde dónde; cuánto mira las estrellas
const COST = { rock: 0.14, tree: 0.24 }, HEAVY = 700, GAP = 2.2, SLIME = 70, BITS = 5;   // lo que le cuesta cada cosa; lo más pesado que levanta; cada cuánto deja baba y cuánta recuerda; cuántos pedazos sueltos puede tener
export const focusOf = M => M?.focus ?? 1;
const liftable = (w, o) => !w.has(o, 'Critter') && lifeOf(w, o).max <= HEAVY && !w.get(o, 'Mover')?.swim;
const price = (w, o) => 0.16 + lifeOf(w, o).max / 1800;

// ---- lo que tiene en el aire ---- grid.floats: [{ by, k: 'rock' | 'tree' | 'plank' | 'bit', x, y, z, s, until }]. Es solo para dibujar (render/floats.js): no se guarda, y lo que nadie sostiene desaparece.
export function hang(grid, tick, by, id, k, x, y, z, s = 0) {
  const L = grid.floats ??= [], f = L.find(q => q.by === by && q.id === id); if (f) Object.assign(f, { lx: f.x, ly: f.y, lz: f.z, k, x, y, z, s, until: tick + 2 }); else L.push({ by, id, k, x, y, z, lx: x, ly: y, lz: z, s, until: tick + 2 });
}
const drop = (grid, tick, by) => { for (const f of grid.floats ?? []) if (f.by === by && f.k !== 'bit') f.until = tick - 1; };
export function throwIt(grid, tick, f, x1, y1) {
  const T = Math.max(8, Math.round(Math.hypot(x1 - f.x, y1 - f.y) * 1.7)), s = { x0: f.x, y0: f.y - f.z, x1, y1, at: tick, T, big: f.k !== 'tree', tree: f.k === 'tree' }; (grid.tossed ??= []).push(s); if (grid.tossed.length > 20) grid.tossed.shift(); return s;
}

// ---- lo que decide ----
export function amasijoScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, m = mindOf(w, e), only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  if (b.job?.busy) return only(job, 46);
  const wet = inWater(w, grid, e), wild = enraged(M, tick), by = foeHitting(w, e, tick), F = focusOf(M), sun = sunny(ctx, e), dry = n.thirst ?? 1;
  if (M.roar && !wet) return only('AmaRoar', 40);
  if (!wet && by == null && (job === 'AmaCurl' || dry < 0.1 && sun && job !== 'Drink')) return only('AmaCurl', 38);   // no llegó al agua: se hace una costra
  const away = !wild && !wet && by == null && (M.rage ?? 0) < 0.34 && !(tick < (M.lairAt ?? 0)) && (!M.lair || !inLair(w, e, M, 4)) && !(M.raidAt <= tick && !clock.isNight) && n.hunger > 0.3 && dry > 0.2;
  if (away && job !== 'Savage' && job !== 'AmaWreck') { M.nextAt = Math.max(M.nextAt ?? 0, tick + 30); M.wreckAt = Math.max(M.wreckAt ?? 0, tick + 30); }
  mutantScores(ctx, e, o); if (o.MutantSwim > 1 || wet) return;
  const longs = b.mutant?.home && !b.asleep && !wild && n.hunger > 0.3 && dry > 0.25 && n.sleep > 0.12 && (job === 'AmaStars' || (clock.hour > 18 || clock.hour < 4) && (M.miss ?? 0) >= 1 && tick >= (M.starsAt ?? 0));
  if (longs && by == null && o.Savage && job !== 'Savage' && !(M.foe != null && at(w, M.foe) && dist(at(w, e), at(w, M.foe)) < 3)) o.Savage = 0;
  const p = at(w, e), go = job === 'Savage' ? b.job.foe : M.foe, q = o.Savage && go != null && near(w, go) ? at(w, go) : null, d = q ? dist(p, q) : 0;
  // Al que está lejos no lo corre: lo agarra con la mente. Al que tiene pegado le pega con el cuerpo, salvo que sean varios y le quede fuerza para sacárselos.
  if (q && tick >= (M.liftAt ?? 0) && F > 0.3) {
    const crowd = d < REACH[0] ? around(ctx, e, p.x, p.y, 2.4, () => {}) : 0;
    if (d > REACH[0] && d < REACH[1] || crowd > 1 && F > 0.45 + 0.2 * (1 - m.nervous)) { M.aim = go; o.AmaLift = 8.6; return; }
  }
  if (!longs && n.hunger < (job === 'AmaFeed' ? 0.97 : wild ? 0.4 : 0.8) && (!o.Savage || n.hunger < 0.3 && by == null) && (job === 'AmaFeed' || tick >= (M.feedAt ?? 0))) { if (job === 'AmaFeed' || meatNear(ctx, e)) { o.AmaFeed = 7.9; return; } M.feedAt = tick + 60; }
  if (o.Savage || o.AmaWreck > 1 || wild) return;
  if (longs) { o.AmaFeed = o.Sleep = 0; o.AmaStars = 3.2; return; }
  if (away && !b.asleep && n.sleep > 0.12) { o.Sleep = 0; o.MutantGo = 3; return; }
  if (!b.asleep && n.hunger < 0.62 && n.sleep > 0.15 && dry > 0.3 && (!sun || n.hunger < 0.3) && (job === 'AmaCreep' || tick >= (M.creepAt ?? 0))) { M.nextAt = Math.min(M.nextAt ?? 0, tick); o.MutantRest = 0; o.AmaCreep = 2.2; return; }
  if (clock.isNight && n.hunger > 0.15) o.Sleep = Math.max(o.Sleep ?? 0, dozes(b, n) ? 1.4 : 0);
}
// Le da el sol de lleno: de día, sin lluvia y sin un árbol al lado.
function sunny({ w, grid, tick }, e) {
  const h = hourOf(tick); if (h < 7 || h > 18.5 || grid.weather === 'rain') return false;
  const [x, y] = tileOf(at(w, e)); for (let b = -1; b <= 2; b++) for (let a = -1; a <= 1; a++) if (grid.inside(x + a, y + b) && grid.tree[(y + b) * grid.w + x + a]) return false; return true;
}
const slimeAt = (M, x, y) => { let v = 0; for (const s of M.slime ?? []) { const d = Math.hypot(s[0] - x, s[1] - y); if (d < 5) v += 5 - d; } return v; };
// Un árbol para arrancar.
const trunk = ({ grid, w }, e, r) => { const [x, y] = tileOf(at(w, e)); return treeBy(grid, x, y, r, i => canPush(grid, i)); };
// Con qué lo ataca: si puede con él, casi siempre lo levanta a él. El curioso, más. Al muy pesado, o cuando la mente no le da, le tira cosas.
function choose(ctx, e, M, foe) {
  const { w, rng } = ctx, m = mindOf(w, e), F = focusOf(M), can = foe != null && liftable(w, foe) && F > price(w, foe) + 0.06 && dist(at(w, e), at(w, foe)) < 7; return can && rng() < 0.3 + 0.3 * m.curious + 0.25 * m.bold ? 'take' : 'throw';
}

// A los que tiene arriba los tira contra otro, si hay; si no, contra el suelo.
function letFly(ctx, e, job) {
  const { w, grid, tick, rng } = ctx, p = at(w, e); job.at = tick; if (job.how !== 'take') return; let to = null, bd = 9; around(ctx, e, p.x, p.y, 9, (o, d) => { if (!job.held.some(h => h.e === o) && d < bd) { bd = d; to = o; } });
  for (const h of job.held) { const A = w.get(h.e, 'Mover').aloft, q = at(w, h.e); A.by = null; if (to != null) { const z = at(w, to), T = Math.max(10, Math.min(20, dist(z, q) * 2.6)); A.vx = (z.x - q.x) / T; A.vy = (z.y - q.y) / T; A.vz = GRAV * T / 2 - A.z / T; } else { A.vx = (rng() - 0.5) * 0.04; A.vy = 0; A.vz = -0.3; } }
  job.label = to != null ? `Se lo tira a ${nameOf(w, to)}` : `Estrella a ${job.name} contra el suelo`; count(grid, to != null ? 'amasijoTira' : 'amasijoEstrella');
}
function shoot(ctx, e, job, f) {
  const { w, grid, tick, rng } = ctx, q = near(w, job.foe) ? at(w, job.foe) : null; f.shot = true; if (q) { job.x = q.x; job.y = q.y; } const a = rng() * 6.283, r = 0.15 + rng() * 0.7;
  job.shots.push(throwIt(grid, tick, { ...f, x: f.X, y: f.Y }, (job.x ?? f.X + (at(w, e).face ?? 1) * 4) + Math.cos(a) * r, (job.y ?? f.Y) + Math.sin(a) * r * 0.7)); for (const z of grid.floats ?? []) if (z.by === e && z.k === f.k && Math.hypot(z.x - f.X, z.y - f.Y) < 0.6) z.until = tick - 1;
  job.label = `Le tira ${f.k === 'tree' ? 'un árbol' : 'piedras'} a ${job.name}`; count(grid, 'amasijoTiraCosas');
}

export const AMASIJO_JOBS = {
  // Lo primero: se mira las manos, que se le derriten, y grita sin boca. Se oye adentro de la cabeza.
  AmaRoar: {
    label: 'Se mira las manos: gotean',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; ctx.w.get(e, 'Mover').path = []; job.act = job.first ? 'look' : 'roar'; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), t0 = job.first ? 44 : 6; job.t++;
      if (job.t === t0) { job.act = 'roar'; job.label = job.first ? 'Llama a los suyos con la mente y le sale un alarido' : 'Grita con la mente: se oye adentro de la cabeza'; floatText(p.x, p.y - 4, '¡UUUOOOOMM!', '#a8f0e8'); scare(w, grid, e, tick, 22, 'amasijo'); count(grid, 'amasijoGrita'); }
      if (job.t > t0 && job.t % 6 === 0) burst(p.x + (rng() - 0.5) * 2.4, p.y - 1 - rng() * 2, 'mind', rng);
      return job.t < t0 + 48 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roar = false; },
  },
  // Levanta con la mente. how: 'take', a uno (y a los que tenga pegados, si le da); 'throw', un árbol o piedras.
  AmaLift: {
    label: 'Se concentra',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, M = memo(w, e), m = w.get(e, 'Mover'), p = at(w, e); m.path = []; m.run = false; job.t = 0; job.foe = M.aim; job.ok = job.foe != null && near(w, job.foe); if (!job.ok) return; job.busy = true; job.act = 'lift'; job.name = nameOf(w, job.foe); face(w, e, at(w, job.foe).x);
      job.how = choose(ctx, e, M, job.foe); job.held = []; job.shots = []; let F = focusOf(M);
      if (job.how === 'take') {
        const take = o => { const q = at(w, o); F -= price(w, o); rise(w, grid, { e: o }, { by: 'puño', until: tick + 2 }); job.held.push({ e: o, x: q.x, y: q.y }); };
        take(job.foe); const q = at(w, job.foe), more = []; around(ctx, e, q.x, q.y, 2, (o, d) => { if (o !== job.foe && liftable(w, o)) more.push([d, o]); }); more.sort((a, b) => a[0] - b[0]); for (const [, o] of more.slice(0, 2)) if (F > price(w, o) + 0.25) take(o);
        job.label = job.held.length > 1 ? `Levanta a ${job.held.length} con la mente` : `Levanta a ${job.name} con la mente`; count(grid, 'amasijoLevanta');
      } else {
        const i = F > 0.4 ? trunk(ctx, e, 5) : -1, W = grid.w; job.things = [];
        if (i >= 0) { F -= COST.tree; job.things.push({ k: 'tree', i, x: i % W + 0.5, y: Math.floor(i / W) + 0.5 }); }
        for (let k = 0, n = i >= 0 ? 1 : 3; k < n && F > COST.rock + 0.05; k++) { F -= COST.rock; const a = 0.7 + k * 2.1; job.things.push({ k: 'rock', x: p.x + Math.cos(a) * 1.9, y: p.y + Math.sin(a) * 1.1 }); }
        job.label = i >= 0 ? 'Arranca un árbol con la mente' : 'Saca piedras del suelo con la mente'; if (!job.things.length) job.ok = false;
      }
      M.focus = Math.max(0, F);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), p = at(w, e), Z = size(w, e, tick); if (!job.ok) return 'FAIL'; const t = ++job.t, u = Math.min(1, t / RAISE), up = u * u * (3 - 2 * u);
      if (M.broke === tick || M.broke === tick - 1) { job.broke = true; job.label = 'Le pegaron, y se le cayó todo'; floatText(p.x, p.y - 3.6, '¡Blup!', '#a8f0e8'); count(grid, 'amasijoSeDistrae'); return 'DONE'; }   // end lo suelta
      if (t <= HOLD) {
        job.act = t < RAISE ? 'lift' : 'hold';
        if (job.how === 'take') {
          job.held = job.held.filter((h, k) => {
            const A = w.get(h.e, 'Mover')?.aloft, q = at(w, h.e); if (!A || A.by !== 'puño' || !q) return false; A.until = tick + 2;
            const s = tick * 0.16 + k * 2.1; A.z = (HIGH - k * 0.25) * (0.7 + 0.3 * Z) * up + Math.sin(s) * 0.12 * up; q.x = h.x + (p.x - h.x) * 0.25 * up + Math.cos(s) * 0.12 * up; q.y = h.y + (p.y - h.y) * 0.25 * up; if (t % 9 === k) q.face = -(q.face ?? 1);   // patalea
            if (t % 5 === k) burst(q.x + (rng() - 0.5) * 0.7, q.y - A.z - 0.3, 'mind', rng); return true;
          }); if (!job.held.length) return 'DONE';
        } else job.things.forEach((f, k) => {
          if (t === 6 + k * 2) { if (f.k === 'tree') { if (!grid.tree[f.i]) f.gone = true; else { cutTree(grid, f.i, tick, 9); burst(f.x, f.y - 1, 'leaf', rng); burst(f.x, f.y, 'soil', rng); floatText(f.x, f.y - 1.6, '¡Crac!', '#f0d8a0'); count(grid, 'amasijoArbol'); } } else { burst(f.x, f.y, 'soil', rng); burst(f.x, f.y, 'dust', rng); } thud(grid, f.x, f.y, 1.2); }
          if (t < 6 + k * 2 || f.gone) return; const v = Math.min(1, (t - 6 - k * 2) / 12), s = tick * 0.12 + k * 2.1, X = p.x + Math.cos(s) * 1.7, Y = p.y + Math.sin(s) * 0.7; f.X = f.x + (X - f.x) * v; f.Y = f.y + (Y - f.y) * v; f.z = v * (3 * Z + Math.sin(s * 1.7) * 0.2); hang(grid, tick, e, k, f.k, f.X, f.Y, f.z, k); if (t % 6 === k) burst(f.X, f.Y - f.z, 'mind', rng);
        });
        if (near(w, job.foe) || job.how === 'take') { const q = at(w, job.foe); if (q) face(w, e, q.x); }
        if (t === HOLD) letFly(ctx, e, job);
        return 'RUNNING';
      }
      // lo que ya soltó: unos caen, otros llegan
      for (const h of job.held) if (!h.fell && !w.get(h.e, 'Mover')?.aloft) {
        h.fell = true; const q = at(w, h.e); if (!q) continue; thud(grid, q.x, q.y, 2); burst(q.x, q.y, 'dust', rng); if (near(w, h.e)) harm(ctx, e, h.e, 30 + lifeOf(w, h.e).max * 0.16, 0.5);
        let hit = 0; around(ctx, e, q.x, q.y, 1.1, (o, d, max) => { if (!job.held.some(z => z.e === o)) { hit++; harm(ctx, e, o, 24 + max * 0.1, 0.4); } }); if (hit) count(grid, 'amasijoContraOtro');
      }
      for (const [k, f] of (job.things ?? []).entries()) if (!f.gone && !f.shot) { if (t < HOLD + k * 7) hang(grid, tick, e, k, f.k, f.X, f.Y, f.z, k); else shoot(ctx, e, job, f); }
      for (const s of job.shots) if (!s.done && tick >= s.at + s.T) {
        s.done = true; thud(grid, s.x1, s.y1, s.tree ? 3 : 2); burst(s.x1, s.y1, 'dust', rng); burst(s.x1, s.y1, s.tree ? 'wood' : 'soil', rng); if (s.tree) burst(s.x1, s.y1 - 0.4, 'leaf', rng); let hit = 0;
        around(ctx, e, s.x1, s.y1, s.tree ? 1.5 : 1.05, (o, d, max) => { hit++; harm(ctx, e, o, (s.tree ? 50 : 36) + max * 0.1, 0.4); }); if (hit) count(grid, 'amasijoAcierta');
      }
      job.act = t < HOLD + 14 + (job.things?.length ?? 0) * 7 ? 'fling' : null; return t < HOLD + 16 || t < HOLD + 70 && (job.held.some(h => !h.fell) || job.things?.some(f => !f.gone && !f.shot) || job.shots.some(s => !s.done)) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), m = mindOf(w, e); for (const h of job.held ?? []) { const A = w.get(h.e, 'Mover')?.aloft; if (A?.by === 'puño') A.by = null; } drop(grid, tick, e);
      job.busy = false; M.aim = null; M.liftAt = tick + Math.round((job.broke ? 130 : 45) + rng() * 60 * (1.3 - m.active)); if (!job.ok && job.foe != null) M.liftAt = tick + 60;
    },
  },
  // Desarma una casa desde lejos: las tablas se le van desprendiendo y quedan girando alrededor, hasta que se cae.
  AmaWreck: {
    label: 'Va a desarmar una casa',
    start(ctx, e, job) {
      const { w, grid } = ctx, M = memo(w, e), s = [...structures(w, grid).values()].find(q => q.e === M.house) ?? prey(ctx, e, M), p = at(w, e); job.t = job.k = 0; job.ok = false; if (!s) return;
      job.house = s.e; job.town = s.st.village ?? 0; job.x = s.ax + 0.5; job.y = s.ay + 0.3; job.ok = true; if (Math.hypot(p.x - job.x, p.y - job.y) < FROM) { w.get(e, 'Mover').path = []; return; }
      if (goTo(ctx, e, s.ax, s.ay, { adjacent: true, maxNodes: 6000 })) return; const q = wallTo(ctx, e, s); if (!q) { job.ok = false; return; } job.house = null; job.wall = q[1] * grid.w + q[0]; job.x = q[0] + 0.5; job.y = q[1] + 0.4;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), p = at(w, e), m = w.get(e, 'Mover'); if (!job.ok || ++job.t > 900) return 'FAIL';
      if (job.house != null ? !w.has(job.house, 'Structure') || w.get(job.house, 'Structure').kind === 'ruin' : !WALLS.has(grid.built[job.wall])) return 'DONE';
      const d = Math.hypot(p.x - job.x, p.y - job.y); if (!job.k && d > FROM) { if (!walking(ctx, e)) return 'FAIL'; m.run = true; job.label = job.house != null ? 'Va a desarmar una casa' : 'Va a abrir la muralla'; return 'RUNNING'; }
      if (M.broke === tick || M.broke === tick - 1) { job.broke = true; floatText(p.x, p.y - 3.6, '¡Blup!', '#a8f0e8'); count(grid, 'amasijoSeDistrae'); return 'DONE'; }
      m.path = []; m.run = false; face(w, e, job.x); job.act = job.k < 14 ? 'lift' : 'hold'; job.label = job.house != null ? 'Desarma una casa sin tocarla' : 'Arranca la muralla sin tocarla'; const n = ++job.k, all = job.house != null ? TEAR : 26;
      if (n % 8 === 0) { thud(grid, job.x, job.y, 0.8 + n / 40); burst(job.x + (rng() - 0.5) * 1.8, job.y - rng() * 1.6, 'wood', rng); burst(job.x + (rng() - 0.5) * 1.8, job.y - rng(), 'dust', rng); } if (n % 5 === 0) burst(job.x + (rng() - 0.5) * 2, job.y - rng() * 2, 'mind', rng);
      for (let k = 0; k < Math.min(7, Math.floor(n / 7)); k++) { const v = Math.min(1, (n - 7 - k * 7) / 14), s = tick * 0.1 + k * 0.9; hang(grid, tick, e, k, 'plank', job.x + Math.cos(s) * 1.6 * v, job.y + Math.sin(s) * 0.7 * v, 0.7 + v * (1.4 + k * 0.14), k); }
      if (n < all) return 'RUNNING';
      if (job.house == null) { breakWall(grid, job.wall, tick); count(grid, 'colosoMuralla'); return 'DONE'; }
      const s = [...structures(w, grid).values()].find(q => q.e === job.house); if (!s) return 'DONE'; const R = grid.colosoNews ??= { news: [], destroyed: false }, inside = [...w.query('Person', 'Brain', 'Health')].filter(o => { const b = w.get(o, 'Brain'); return b.inside && (s.st.owners?.includes(o) || b.job?.tav === s.e); });
      topple(w, grid, s, { wreck: false }, false, R, 'amasijo'); thud(grid, job.x, job.y, 3.4); for (const o of inside) { const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= H.max * (0.2 + rng() * 0.35); H.cause = 'amasijo'; b.asleep = false; b.nextThink = tick; }
      if (!(tick < (M.toldAt ?? 0))) { R.news.push([job.town, 'amasijo']); M.toldAt = tick + TPD; } M.focus = Math.max(0, focusOf(M) - 0.25); spend(M); M.rage = Math.max(0, (M.rage ?? 0) - 0.1); scare(w, grid, e, tick, 12, 'amasijo'); count(grid, 'colosoRompeCasa'); job.done = true; return 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e), t = ctx.tick; ctx.w.get(e, 'Mover').run = false; drop(ctx.grid, t, e); M.wreckAt = t + (!job.ok ? 200 : enraged(M, t) || M.town != null ? 20 : 200); M.house = null; M.turn = false; if (!job.ok) M.rage = (M.rage ?? 0) * 0.7; if ((M.rage ?? 0) <= 0.34 && job.done && M.town != null) { M.roar = true; M.town = null; } },
  },
  AmaFeed: feeding({ look: 'Busca algo que envolver', eats: 'Lo envuelve y lo deshace de a poco', count: 'amasijoCome' }),
  // Busca comida arrastrándose. Por donde hay baba suya ya buscó: elige lo que no conoce.
  AmaCreep: {
    label: 'Busca donde todavía no pasó',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, M = memo(w, e), p = at(w, e), L = []; job.t = 0; for (let k = 0; k < 24; k++) { const a = rng() * 6.283, r = 7 + rng() * 12, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r); if (grid.inside(x, y) && grid.passable(x, y, false) && !grid.lakeWet?.[y * grid.w + x]) L.push([slimeAt(M, x, y) + rng(), x, y]); }
      L.sort((a, b) => a[0] - b[0]); job.known = L[0]?.[0] > 3; job.ok = L.slice(0, 3).some(([, x, y]) => goTo(ctx, e, x, y, { maxNodes: 3000 })); if (job.ok) count(grid, 'amasijoExplora');
    },
    step(ctx, e, job) { if (!job.ok || ++job.t > 700) return 'FAIL'; job.label = job.known ? 'Toda la zona tiene su baba: busca de nuevo' : 'Busca donde todavía no pasó'; if (job.t % 20 === 0 && meatNear(ctx, e)) { memo(ctx.w, e).feedAt = 0; return 'DONE'; } return walking(ctx, e) ? 'RUNNING' : 'DONE'; },
    end(ctx, e, job) { memo(ctx.w, e).creepAt = ctx.tick + (job.ok ? 30 : 240); },
  },
  // Seco del todo: se junta en una bola con costra. Espera la noche, la lluvia o que alguien lo moleste.
  AmaCurl: {
    label: 'Se seca: se hace una bola',
    start(ctx, e, job) { job.t = 0; ctx.w.get(e, 'Mover').path = []; job.act = 'curl'; count(ctx.grid, 'amasijoCostra'); },
    step(ctx, e, job) {
      const { w, tick } = ctx, n = w.get(e, 'Needs'), M = memo(w, e); job.t++; M.crust = tick + 3; job.label = job.t < 30 ? 'Se seca: se hace una bola' : 'Con una costra dura, espera la noche o la lluvia'; if (foeHitting(w, e, tick) != null && job.t > 60) { M.wild = Math.max(M.wild ?? 0, tick + 250); return 'DONE'; }
      return (n.thirst ?? 1) > (sunny(ctx, e) ? 0.34 : 0.14) ? 'DONE' : 'RUNNING';
    },
  },
  // La antena, o donde vivía. Hace girar piedras como las estrellas de su cielo y llama.
  AmaStars: {
    label: 'Se arrastra hacia un lugar que le suena',
    start(ctx, e, job) {
      const { w } = ctx, H = w.get(e, 'Brain').mutant.home, p = at(w, e); let x = H[0], y = H[1], bd = 14; job.t = job.k = 0;
      for (const s of w.query('Structure', 'Position')) if (w.get(s, 'Structure').kind === 'antenna') { const q = at(w, s), d = Math.hypot(q.x - H[0], q.y - H[1]); if (d < bd) { bd = d; x = q.x; y = q.y; job.mast = true; } }
      job.x = x; job.y = y; job.ok = Math.hypot(p.x - x, p.y - y) < 3 || goTo(ctx, e, Math.floor(x), Math.floor(y + 1), { adjacent: true, maxNodes: 9000 });
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); if (!job.ok || ++job.t > 2600) { job.lost = true; return 'FAIL'; } if (walking(ctx, e)) return 'RUNNING'; if (Math.hypot(p.x - job.x, p.y - job.y) > 6) { job.lost = true; return 'FAIL'; }
      const n = job.k++, up = Math.min(1, n / 40), S = size(w, e, tick); job.act = 'stars'; job.label = n < STARS * 0.6 ? 'Hace girar piedras como las estrellas de su cielo' : job.mast ? 'Llama por la antena, y nadie contesta' : 'Llama a los suyos, y nadie contesta';
      for (let k = 0; k < 7; k++) { const s = tick * 0.045 + k * 0.898, r = 1.3 + (k % 3) * 0.45; hang(grid, tick, e, k, 'pebble', p.x + Math.cos(s) * r, p.y + Math.sin(s) * r * 0.45, up * (2.7 * S + (k % 3) * 0.35), k); }
      if (n === 1) count(grid, 'amasijoEstrellas'); if (n % 60 === 30) floatText(p.x, p.y - 4, 'Mmmuooo...', '#a8f0e8'); if (n % 12 === 0) burst(p.x + (rng() - 0.5) * 3, p.y - 2.6, 'mind', rng); return job.k < STARS ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const { w, grid, tick, rng } = ctx, M = memo(w, e); drop(grid, tick, e); if (job.k >= STARS) { M.miss = 0; M.roar = true; M.wild = Math.max(M.wild ?? 0, tick + 450); M.wreckAt = 0; } else M.starsAt = tick + (job.lost ? Math.round((0.1 + rng() * 0.2) * TPD) : 20); },   // nadie contestó, y se enfurece
  },
};

FOLK.amasijo = {
  first: M => { M.roar = 'first'; M.focus = 1; }, forget: ['focus', 'liftAt', 'broke', 'cut', 'bits', 'slime', 'feedAt', 'noMeat', 'creepAt', 'starsAt', 'crust', 'aim', 'pace', 'meal'],
  hurt(ctx, e, M, v) {
    const { w, grid, tick, rng } = ctx, H = w.get(e, 'Health'), p = at(w, e), f = v / H.max; if (H.hp <= 0) return;
    if (M.crust >= tick) H.hp = Math.min(H.max, H.hp + v * 0.6);            // la costra
    M.strain = (tick - (M.strainAt ?? -99) < 12 ? M.strain ?? 0 : 0) + f; M.strainAt = tick; if (M.strain > 0.035 * (1 + mindOf(w, e).bold)) { M.broke = tick; M.strain = 0; }   // al valiente cuesta más distraerlo
    M.cut = (M.cut ?? 0) + v; if (M.cut > H.max * 0.07 && (M.bits ??= []).length < BITS && !w.has(e, 'OnFire')) { const a = rng() * 6.283; M.bits.push({ x: p.x + Math.cos(a) * 1.2, y: p.y + Math.sin(a) * 0.8, hp: M.cut * 0.7, at: tick, s: Math.floor(rng() * 6) }); M.cut = 0; floatText(p.x, p.y - 2, '¡Blup!', '#a8f0e8'); count(grid, 'amasijoPedazo'); }
  },
  step(ctx, e, M, b) {
    const { w, grid, tick, rng } = ctx, p = at(w, e), H = w.get(e, 'Health'), n = w.get(e, 'Needs'), g = w.get(e, 'Genes'), calm = b.resting || b.asleep; if (b.job?.type !== 'AmaLift' && b.job?.type !== 'AmaWreck') M.focus = Math.min(1, focusOf(M) + (calm ? 1 / 400 : 1 / 650));
    // los pedazos: esperan un momento y se arrastran hasta él
    if (M.bits?.length) M.bits = M.bits.filter((q, k) => {
      const d = dist(q, p), X = Math.floor(q.x), Y = Math.floor(q.y), i = Y * grid.w + X; if (grid.fire?.[i] > 0 || grid.lava?.[i] > 0.02 || q.hp <= 1) { burst(q.x, q.y, 'steam', rng); count(grid, 'amasijoPierdePedazo'); return false; }
      if (tick - q.at > 25) { if (d < 0.8) { H.hp = Math.min(H.max, H.hp + q.hp); count(grid, 'amasijoJunta'); burst(p.x, p.y, 'mind', rng); return false; } const v = 0.034; q.x += (p.x - q.x) / d * v; q.y += (p.y - q.y) / d * v; }
      if (tick % 12 === 0) for (const o of w.query('Position', 'Mover', 'Health')) if (o !== e && w.get(o, 'Mover').path?.length && !w.get(o, 'Mover').aloft && dist(at(w, o), q) < 0.4) { q.hp *= 0.5; burst(q.x, q.y, 'splash', rng); }   // el que lo pisa lo aplasta
      hang(grid, tick, e, 'b' + q.at + q.s, 'bit', q.x, q.y, 0, q.s + (tick - q.at > 25 ? tick % 16 < 8 ? 8 : 16 : 0)); return true;
    });
    if (tick % 10 !== e % 10) return;
    const S = M.slime ??= [], l = S[S.length - 1]; if (!w.get(e, 'Mover').swim && (!l || Math.hypot(l[0] - p.x, l[1] - p.y) > GAP * 0.4)) { (grid.furrows ??= []).push({ x: p.x, y: p.y, r: 0.6 * size(w, e, tick), at: tick, k: 'slime', s: (p.x * 73 + p.y * 131 | 0) & 63 }); if (grid.furrows.length > 160) grid.furrows.shift(); S.push([+p.x.toFixed(1), +p.y.toFixed(1)]); if (S.length > SLIME) S.shift(); }
    const day = 10 / TPD; if (n.thirst != null) { if (grid.weather === 'rain') n.thirst = Math.min(1, n.thirst + day * 6); else if (sunny(ctx, e)) n.thirst = Math.max(0.02, n.thirst - (M.crust >= tick ? 0 : day * 0.5)); else if (n.thirst < 0.5) n.thirst = Math.min(0.5, n.thirst + day * 1.4); }   // el sol lo seca; el rocío y la lluvia lo hinchan
    M.pace ??= g.speed ?? 1; g.speed = M.pace * ((n.thirst ?? 1) < 0.3 ? 0.7 : 1);
  },
  back(w, e, M) { if (M.pace) w.get(e, 'Genes').speed = M.pace; },
};

export function amasijoThought(w, e) {
  if (!isAmasijo(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job, n = b.mutant?.who?.name?.split(' ')[0] ?? '';
  if (b.morph) return b.morph.dir > 0 ? 'Se me aflojan los huesos. ¡No me quedan bordes!' : 'Vuelvo a tener orillas. Tengo manos.';
  switch (j?.type) {
    case 'AmaRoar': return j.act === 'look' ? 'Los dedos se me juntan. ¿Cuántos tenía?' : '¡OÍGANME TODOS!';
    case 'AmaLift': return j.how === 'take' ? j.t < HOLD ? 'Qué livianos son cuando los pienso.' : 'Ya no lo pienso más.' : j.t < HOLD ? 'Arriba, piedra. Arriba.' : '¡Vayan!';
    case 'AmaWreck': return j.k ? 'Tabla por tabla. Ninguna quiere quedarse.' : 'Tantas cosas atadas entre sí. Las desato.';
    case 'AmaFeed': return j.eating ? 'Lo abrazo y se vuelve yo.' : null;
    case 'AmaCreep': return j.known ? 'Por acá ya fui yo. Por allá también.' : 'Esto todavía no lo probé con los pies.';
    case 'AmaCurl': return 'Quieto. Cerrado. Hasta que llueva.';
    case 'AmaStars': return j.act ? j.k > STARS * 0.6 ? 'Llamo y no contesta nadie. ¡NADIE!' : 'Así giraban. Esta era la mía.' : 'Había un palo que hablaba con el cielo.';
    case 'Savage': return w.has(j.foe, 'Person') ? 'Piensa tan fuerte. Que se calle.' : 'Hace ruido adentro. Afuera con él.';
    case 'MutantGo': return 'Lejos, donde no haya pensamientos ajenos.';
    case 'MutantSeek': return 'Un murmullo de muchas cabezas. ¿De dónde viene?';
  }
  if (b.asleep) return null; if ((w.get(e, 'Needs').thirst ?? 1) < 0.3) return 'Me estoy secando. Agua. Sombra.'; if (b.eth?.bits?.length) return 'Me falta un pedazo. Ya viene.'; return n ? `${n}. Alguien pensaba ese nombre.` : 'Antes éramos muchos en la misma cabeza.';
}
export function amasijoText(w, e) {
  if (!isAmasijo(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), F = focusOf(M), k = M.bits?.length ?? 0;
  return `${wasText(b)}: ${b.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno lo volvió una masa blanda que levanta cosas y gente con la mente. Si le pegan fuerte se distrae y se le cae todo. El sol lo seca.'}${F < 0.3 ? ' Tiene la mente agotada: ahora casi no puede levantar nada.' : ''}${k ? k > 1 ? ` Le arrancaron ${k} pedazos, y vuelven arrastrándose hasta él.` : ' Le arrancaron un pedazo, y vuelve arrastrándose hasta él.' : ''}${M.crust >= 0 && b.job?.type === 'AmaCurl' ? ' Está seco, cubierto por una costra dura.' : ''}${kidText(b)}${(M.rage ?? 0) > 0.34 ? ' Está enfurecido.' : ''}`;
}
