// El Raigón: el elfo que mutó (world/mutagen.js y world/person-mutant.js), mitad persona y mitad árbol. La mente que comparten los mutantes de tierra está en ai/mutant-mind.js. Lo propio de él
// sale de plantas de verdad: la venus atrapamoscas y el higuerón estrangulador (world/roots.js); las plantas carnívoras, que viven en tierra pobre y le sacan al bicho lo que el suelo no
// les da; y las plantas heridas, que largan un olor al aire y las de al lado lo sienten («Volatile signaling in plant-plant interactions», pherobase.com/literature/data/details/M/36252).
// · Es lento, así que no corre a nadie: hunde las manos en la tierra y las raíces salen lejos, abajo del otro. Al agarrado lo arrastra hasta él.
// · Al que tiene al lado y sujeto lo abraza y le chupa la vida. Si no tiene hambre ni está lastimado, lo aplasta y listo.
// · De día, si está tranquilo, se planta al sol con los brazos abiertos: de eso vive y así se le cierran las heridas. Con lluvia, más.
// · En su lugar deja nudos de raíces enterrados. El que los pisa dos veces queda agarrado, y él lo siente.
// · Los árboles son suyos: no rompe ninguno y siente de lejos cuando alguien corta uno. Va a buscarlo.
// · Las casas las levanta desde abajo con las raíces, sin arrimarse.
// · Le tiene miedo al fuego: la madera arde. No persigue a nadie adentro de las llamas, y si se prende se tapa con tierra.
// · Le queda el árbol que plantó y el claro de la danza: cuando extraña mucho vuelve, se hamaca como si hubiera música y deja plantado un árbol.
import { dozes } from './sleep.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=882';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { structures } from '../world/fire.js';
import { topple } from '../world/bombs.js?v=882';
import { spend } from './mutant-itch.js?v=882';
import { plantable, plantTree } from '../world/trees.js';
import { freeAll, freeRoot, knotSpot, plantKnot, rooted, sendRoot, SPEED } from '../world/roots.js?v=882';
import { tooBig } from '../world/snares.js?v=882';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { scare, thud, prey } from './coloso.js?v=882';
import { foeHitting } from './struck.js?v=882';
import { mutantScores, enraged, inLair } from './mutant-mind.js?v=882';
import { inWater } from './mutant-swim.js?v=882';
import { FOLK, around, at, dist, face, harm, keyOf, lifeOf, memo, nameOf, near, wasText } from './folk-kit.js?v=882';

export const isRaigon = (w, e) => w.get(e, 'Species')?.id === 'raigon';
const PLANT = 12, REACH = [2.3, 9], PULL = 0.075, NEAR = 1.75, KNOTS = 7, SWAY = 190, AXE = 22;   // cuánto tarda en hundir las manos; de cuánto a cuánto le llegan las raíces; qué tan rápido arrastra; a cuánto abraza; cuántos nudos deja; cuánto se hamaca; de cuán lejos siente un hacha
const fireAt = (grid, x, y, r = 1) => { if (!grid.fire) return false; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const X = Math.floor(x) + a, Y = Math.floor(y) + b; if (grid.inside(X, Y) && grid.fire[Y * grid.w + X]) return true; } return false; };
const burning = (w, e, tick) => w.has(e, 'OnFire') || (w.get(e, 'Health')?.aflame ?? 0) > tick;
// Los que tiene agarrados, el más cerca primero.
function held(w, grid, e) {
  const p = at(w, e), L = []; for (const o of w.query('Brain', 'Health', 'Position')) if (rooted(w, o)?.by === e && near(w, o)) L.push([dist(at(w, o), p), o]);
  for (const c of grid.critters ?? []) if (rooted(w, c)?.by === e && !c.gone && c.e != null) L.push([dist(c, p), c.e]); return L.sort((a, b) => a[0] - b[0]);
}
const still = m => { m.path = []; m.run = false; };

// ---- lo que decide ----
export function raigonScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, H = w.get(e, 'Health'), only = (k, v) => { for (const q in o) o[q] = 0; o[k] = v; };
  if (b.morph) return only('Morph', 50);
  const wet = inWater(w, grid, e); if (burning(w, e, tick) && !wet && job !== 'RaiDouse') return only('RaiDouse', 60);
  if (b.job?.busy) return only(job, 46);
  const wild = enraged(M, tick), by = foeHitting(w, e, tick), day = !clock.isNight, hurt = H.hp < H.max * 0.97, p = at(w, e), Z = size(w, e, tick);
  if (M.roar && !wet) return only('RaiRoar', 40);
  const away = !wild && !wet && by == null && (M.rage ?? 0) < 0.34 && !(tick < (M.lairAt ?? 0)) && (!M.lair || !inLair(w, e, M, 4)) && !(M.raidAt <= tick && day) && n.hunger > 0.3 && (n.thirst ?? 1) > 0.2;
  if (away && job !== 'Savage' && job !== 'RaiUproot') { M.nextAt = Math.max(M.nextAt ?? 0, tick + 30); M.wreckAt = Math.max(M.wreckAt ?? 0, tick + 30); }
  mutantScores(ctx, e, o); o.Scavenge = 0; if (o.MutantSwim > 1 || wet) return;
  const longs = b.mutant?.home && !b.asleep && !wild && n.hunger > 0.25 && (n.thirst ?? 1) > 0.25 && n.sleep > 0.12 && (job === 'RaiGrove' || (clock.hour > 16.5 || clock.hour < 4) && (M.miss ?? 0) >= 1 && tick >= (M.groveAt ?? 0));
  if (longs && by == null && o.Savage && job !== 'Savage' && !(M.foe != null && at(w, M.foe) && (w.has(M.foe, 'Person') || dist(p, at(w, M.foe)) < 2.5))) o.Savage = 0;
  const go = job === 'Savage' ? b.job.foe : M.foe, q = o.Savage && go != null && near(w, go) ? at(w, go) : null, d = q ? dist(p, q) : 0;
  if (q && d > 2 && fireAt(grid, q.x, q.y)) { (M.skip ??= {})[go] = tick + 200; o.Savage = 0; M.nextAt = tick + 20; count(grid, 'raigonFuego'); return; }   // al fuego no se arrima
  // A los que ya agarró. Si otro le está pegando, primero ése.
  const L = held(w, grid, e), got = L[0], hitter = by != null ? keyOf(by) : null;
  if (got && (hitter == null || L.some(x => x[1] === hitter) || dist(p, at(w, hitter)) > 2.6)) {
    M.aim = got[1]; if (got[0] > NEAR * Z) { o.RaiReel = 8.9; return; }
    if (n.hunger < 0.85 || H.hp < H.max * 0.75) { o.RaiSap = 8.9; return; }
    M.foe = got[1]; o.Savage = Math.max(o.Savage ?? 0, 7.8); return;
  }
  if (q && d > REACH[0] * Z && d < REACH[1] && tick >= (M.rootAt ?? 0) && !tooBig(w, w.get(go, 'Critter') ?? go) && !(w.get(go, 'Brain')?.silkOff > tick)) { M.aim = go; o.RaiSnare = 8.6; return; }
  if (o.Savage || o.RaiUproot > 1) return;
  if ((n.thirst ?? 1) < 0.25 && !b.asleep) return;
  if (day && by == null && (n.hunger < (job === 'RaiSun' ? 0.97 : 0.55) || !away && !wild && (hurt || n.hunger < 0.9) || job === 'RaiSun' && n.hunger < 0.97) && tick >= (M.sunAt ?? 0)) { o.Sleep = 0; o.RaiSun = n.hunger < 0.4 ? 7.6 : 2.7; if (wild) o.Wander = 0; if (n.hunger < 0.4) return; }
  if (wild) return;
  if (longs) { o.Sleep = o.RaiSun = 0; o.RaiGrove = 3.2; return; }
  if (away && !b.asleep && n.sleep > 0.12) { o.Sleep = o.RaiSun = 0; o.MutantGo = 3; return; }
  if (!b.asleep && M.lair && inLair(w, e, M, 4) && tick >= (M.knotAt ?? 0) && (grid.rootKnots ?? []).filter(k => k.own === e).length < KNOTS) o.RaiKnot = 2.9;
  if (!day) o.Sleep = Math.max(o.Sleep ?? 0, dozes(b, n) ? 1.6 : 0);
}

export const RAIGON_JOBS = {
  // Lo primero: se mira las manos, que son ramas. También brama cada vez que se descarga.
  RaiRoar: {
    label: 'Se mira las manos: son raíces',
    start(ctx, e, job) { job.t = 0; job.first = memo(ctx.w, e).roar === 'first'; still(ctx.w.get(e, 'Mover')); job.act = job.first ? 'look' : 'roar'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e), t0 = job.first ? 44 : 6; job.t++;
      if (job.t === t0) { job.act = 'roar'; job.label = job.first ? 'Quiere cantar y le sale un crujido' : 'Cruje entero, y se oye de lejos'; floatText(p.x, p.y - 4.8, '¡KROOOAK!', '#c8dc90'); scare(w, grid, e, tick, 22, 'raigon'); thud(grid, p.x, p.y, 1.2); count(grid, 'raigonCruje'); }
      return job.t < t0 + 44 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { memo(ctx.w, e).roar = false; },
  },
  // Hunde las manos y las raíces van por abajo hasta donde está el otro. Salen ahí: si se corrió, no lo agarran.
  RaiSnare: {
    label: 'Hunde las manos en la tierra',
    start(ctx, e, job) { const { w } = ctx, M = memo(w, e); still(w.get(e, 'Mover')); job.foe = M.aim; job.t = 0; job.ok = job.foe != null && near(w, job.foe); job.busy = job.ok; job.act = 'plant'; if (job.ok) face(w, e, at(w, job.foe).x); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); if (!job.ok) return 'FAIL'; job.t++;
      if (job.t < PLANT) { if (!near(w, job.foe)) return 'FAIL'; face(w, e, at(w, job.foe).x); if (job.t > 6 && job.t % 3 === 0) burst(p.x + (p.face ?? 1), p.y + 0.2, 'soil', rng); return 'RUNNING'; }
      if (job.t === PLANT) {
        if (!near(w, job.foe)) return 'FAIL'; const q = at(w, job.foe), m = w.get(job.foe, 'Mover'), T = dist(p, q) / SPEED, step = m?.path?.[0], v = step ? 0.6 * Math.min(1.6, T * 0.045) : 0, l = step ? Math.hypot((step.x ?? step[0]) + 0.5 - q.x, (step.y ?? step[1]) + 0.5 - q.y) || 1 : 1;   // al que camina le apunta un poco adelante
        const x = q.x + (step ? ((step.x ?? step[0]) + 0.5 - q.x) / l * v : 0) || q.x, y = q.y + (step ? ((step.y ?? step[1]) + 0.5 - q.y) / l * v : 0) || q.y, r = sendRoot(grid, p, { x, y }, e, tick); job.end = tick + r.n + 5; job.act = 'delve'; job.label = `Le manda las raíces por abajo a ${nameOf(w, job.foe)}`; count(grid, 'raigonRaiz');
        let more = 0; around(ctx, e, q.x, q.y, 4, (o, d) => { if (more < 2 && o !== job.foe && d > 1.2 && !tooBig(w, w.get(o, 'Critter') ?? o)) { more++; const z = at(w, o); sendRoot(grid, p, z, e, tick); } }); thud(grid, p.x, p.y, 0.8);
      }
      return tick < job.end ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { job.busy = false; const M = memo(ctx.w, e); M.aim = null; M.rootAt = ctx.tick + 45 + Math.round(ctx.rng() * 45); },
  },
  // Recoge la raíz con el otro en la punta.
  RaiReel: {
    label: 'Tira de las raíces',
    start(ctx, e, job) { const { w } = ctx; still(w.get(e, 'Mover')); job.foe = memo(w, e).aim; job.t = 0; job.act = 'reel'; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), c = w.get(job.foe, 'Critter'), S = job.foe != null && at(w, job.foe) ? rooted(w, c ?? job.foe) : null, q = S && at(w, job.foe), Z = size(w, e, tick); if (!q || S.by !== e || ++job.t > 320) return 'DONE';
      const d = dist(p, q), side = q.x > p.x ? 1 : -1; face(w, e, q.x); job.label = `Arrastra a ${nameOf(w, job.foe)} con las raíces`; S.reel = tick; if (job.t === 2) count(grid, 'raigonArrastra');
      const tx = p.x + side * 1.2 * Z, dx = tx - q.x, dy = p.y + 0.05 - q.y, l = Math.hypot(dx, dy); if (l < 0.15 || d < NEAR * 0.8 * Z) return 'DONE';
      const v = Math.min(l, PULL * (0.55 + 0.45 * Math.sin(tick * 0.45) ** 2) * Math.min(1.3, 13 / Math.sqrt(lifeOf(w, job.foe).max + 20))), X = q.x + dx / l * v, Y = q.y + dy / l * v;   // a tirones; el pesado cuesta más
      if (!grid.passable(Math.floor(X), Math.floor(Y), false) && grid.passable(Math.floor(q.x), Math.floor(q.y), false)) { S.str -= 6; if ((job.stuck = (job.stuck ?? 0) + 1) > 24) { freeRoot(w, grid, c ?? job.foe, tick, 'fuerza'); return 'DONE'; } return 'RUNNING'; }   // se trabó contra algo
      q.x = X; q.y = Y; if (tick % 5 === 0) burst(q.x, q.y + 0.25, 'dust', rng); return 'RUNNING';
    },
  },
  // Lo abraza y le chupa la vida, como las plantas carnívoras. Lo que le saca lo come él y le cierra las heridas.
  RaiSap: {
    label: 'Abraza al que agarró',
    start(ctx, e, job) { const { w } = ctx; still(w.get(e, 'Mover')); job.foe = memo(w, e).aim; job.t = 0; job.act = 'sap'; count(ctx.grid, 'raigonAbraza'); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), n = w.get(e, 'Needs'), H = w.get(e, 'Health'), c = w.get(job.foe, 'Critter'), S = job.foe != null && at(w, job.foe) && near(w, job.foe) ? rooted(w, c ?? job.foe) : null; if (!S || S.by !== e || ++job.t > 400) return 'DONE';
      const by = keyOf(foeHitting(w, e, tick)); if (by != null && by !== job.foe && at(w, by) && dist(at(w, by), p) < 2.4) { memo(w, e).foe = by; return 'DONE'; }   // le pega otro: lo deja en las raíces y se da vuelta
      const q = at(w, job.foe), Z = size(w, e, tick), f = q.x > p.x ? 1 : -1, tx = p.x + f * 0.78 * Z, ty = p.y + 0.04, l = Math.hypot(tx - q.x, ty - q.y); p.face = f; if (l > 0.03) { const v = Math.min(l, 0.08); q.x += (tx - q.x) / l * v; q.y += (ty - q.y) / l * v; } q.face = -f; job.near = l < 0.25;
      job.label = `Abraza a ${nameOf(w, job.foe)} y le chupa la vida`; S.str = Math.max(S.str, 12);
      if (job.near && job.t % 10 === 0) {
        const v = 5 + lifeOf(w, job.foe).max * 0.07 * vigor(w.get(e, 'Brain'), tick); n.hunger = Math.min(1, n.hunger + 0.035); n.thirst = Math.min(1, (n.thirst ?? 1) + 0.025); H.hp = Math.min(H.max, H.hp + v * 0.8); burst((p.x + q.x) / 2, p.y - 0.9, 'leaf', rng);
        const S0 = c ? null : w.get(job.foe, 'Brain'); if (harm(ctx, e, job.foe, v, 0.1)) { count(grid, 'raigonSeca'); return 'DONE'; } if (S0) S0.reel = null;
      }
      if (rng() < 0.004 * (1 + lifeOf(w, job.foe).hp / 120)) { freeRoot(w, grid, c ?? job.foe, tick, 'fuerza'); return 'DONE'; }   // el fuerte a veces se le escurre
      return 'RUNNING';
    },
  },
  // Se planta al sol. Es su comida de todos los días.
  RaiSun: {
    label: 'Se planta al sol',
    start(ctx, e, job) { still(ctx.w.get(e, 'Mover')); job.t = 0; job.act = 'sun'; },
    step(ctx, e, job) {
      const { w, grid, tick, clock, rng } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), H = w.get(e, 'Health'), rain = grid.weather === 'rain' || grid.weather === 'storm'; if (clock.isNight || n.hunger >= 0.97 && H.hp >= H.max * 0.99) return 'DONE';
      b.resting = true; n.hunger = Math.min(1, n.hunger + (rain ? 0.00025 : 0.0006)); if (rain) n.thirst = Math.min(1, (n.thirst ?? 1) + 0.002); H.hp = Math.min(H.max, H.hp + H.max * (rain ? 0.00035 : 0.0002)); n.energy = Math.min(1, n.energy + 0.0002);
      job.label = rain ? 'Plantado bajo la lluvia, con los brazos abiertos' : 'Plantado al sol, con los brazos abiertos'; if (job.t++ === 30) count(grid, 'raigonSol'); if (tick % 90 === 0) burst(at(w, e).x + rng() - 0.5, at(w, e).y - 2.4, 'leaf', rng);
      return job.t < 500 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; memo(ctx.w, e).sunAt = ctx.tick + 20; },
  },
  // Un nudo de raíces enterrado, cerca de su lugar.
  RaiKnot: {
    label: 'Busca dónde enterrar una raíz',
    start(ctx, e, job) { const { w, grid, rng } = ctx, M = memo(w, e), s = M.lair && knotSpot(grid, M.lair[0], M.lair[1], 6, rng); job.t = 0; job.ok = !!s; if (!s) return; job.x = s[0]; job.y = s[1]; job.ok = Math.hypot(at(w, e).x - job.x, at(w, e).y - job.y) < 1.6 || goTo(ctx, e, Math.floor(job.x), Math.floor(job.y), { adjacent: true, maxNodes: 2500 }); },
    step(ctx, e, job) {
      const { w, grid, rng } = ctx, p = at(w, e); if (!job.ok) return 'FAIL'; if (walking(ctx, e)) return ++job.t < 500 ? 'RUNNING' : 'FAIL'; if (Math.hypot(p.x - job.x, p.y - job.y) > 2.4) return 'FAIL';
      face(w, e, job.x); job.act = 'plant'; job.label = 'Entierra un nudo de raíces: el que lo pise queda agarrado'; job.k = (job.k ?? 0) + 1; if (job.k % 8 === 0) burst(job.x, job.y, 'soil', rng); if (job.k < 46) return 'RUNNING'; plantKnot(grid, job.x, job.y, e); job.done = true; return 'DONE';
    },
    end(ctx, e, job) { memo(ctx.w, e).knotAt = ctx.tick + (job.done ? 160 + Math.round(ctx.rng() * 200) : 500); },
  },
  // Levanta una casa desde abajo, sin arrimarse. Las raíces pasan por abajo de las murallas.
  RaiUproot: {
    label: 'Va hacia una casa',
    start(ctx, e, job) {
      const { w, grid } = ctx, M = memo(w, e), s = [...structures(w, grid).values()].find(q => q.e === M.house) ?? prey(ctx, e, M); job.ok = !!s; job.t = job.k = 0; if (!s) return; job.house = s.e; job.town = s.st.village ?? 0; job.x = s.ax + 0.5; job.y = s.ay + 0.3; const p = at(w, e);
      if (Math.hypot(p.x - job.x, p.y - job.y) < 6 || goTo(ctx, e, s.ax, s.ay, { adjacent: true, maxNodes: 6000 })) return;
      job.ok = false; for (let k = 0; k < 10 && !job.ok; k++) { const a = Math.atan2(p.y - job.y, p.x - job.x) + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, X = Math.floor(job.x + Math.cos(a) * 5), Y = Math.floor(job.y + Math.sin(a) * 5); job.ok = grid.inside(X, Y) && grid.passable(X, Y, false) && goTo(ctx, e, X, Y, { maxNodes: 3000 }); }   // hay una muralla: alcanza con quedar cerca
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, M = memo(w, e), p = at(w, e), m = w.get(e, 'Mover'); if (!job.ok || ++job.t > 900) return 'FAIL'; const gone = !w.has(job.house, 'Structure') || w.get(job.house, 'Structure').kind === 'ruin'; if (gone && !job.done) return 'DONE';
      const d = Math.hypot(p.x - job.x, p.y - job.y); if (!job.k && d > 4.6 && m.path.length) { m.run = true; job.act = null; return 'RUNNING'; } if (!job.k && d > 7) return 'FAIL';
      still(m); face(w, e, job.x); job.close = true; const k = job.k++; job.act = k < 10 ? 'plant' : k < 64 ? 'heave' : 'delve';
      if (k === 10) { const r = sendRoot(grid, p, { x: job.x, y: job.y + 0.4 }, e, tick, { house: true }); job.lift = 14 + r.n; job.label = 'Le mete las raíces abajo a una casa'; }
      if (k > (job.lift ?? 99) && !job.done && k % 6 === 0) { thud(grid, job.x, job.y, 1.4); burst(job.x + (rng() - 0.5) * 2, job.y + 0.3, 'soil', rng); burst(job.x + (rng() - 0.5) * 2, job.y - rng(), 'wood', rng); job.label = 'Levanta una casa desde abajo, con las raíces'; }
      if (k === (job.lift ?? 99) + 42) {
        const s = [...structures(w, grid).values()].find(q => q.e === job.house); job.done = true; job.hitAt = tick; if (!s) return 'DONE';
        const R = grid.colosoNews ??= { news: [], destroyed: false }, inside = [...w.query('Person', 'Brain', 'Health')].filter(o => { const b = w.get(o, 'Brain'); return b.inside && (s.st.owners?.includes(o) || b.job?.tav === s.e); });
        topple(w, grid, s, { wreck: false }, false, R, 'raigon'); thud(grid, job.x, job.y, 3.4); floatText(job.x, job.y - 1.8, '¡CRAC!', '#f0d8a0'); for (const o of inside) { const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= H.max * (0.2 + rng() * 0.35); H.cause = 'raigon'; b.asleep = false; b.nextThink = tick; }
        if (!(tick < (M.toldAt ?? 0))) { R.news.push([job.town, 'raigon']); M.toldAt = tick + TPD; } M.rage = Math.max(0, (M.rage ?? 0) - 0.12); spend(M); scare(w, grid, e, tick, 12, 'raigon'); count(grid, 'colosoRompeCasa');
      }
      return k < (job.lift ?? 99) + 56 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e), t = ctx.tick; ctx.w.get(e, 'Mover').run = false; M.wreckAt = t + (!job.done ? 220 : enraged(M, t) || M.town != null ? 30 : 200); M.house = null; M.turn = false; if (!job.done) M.rage = (M.rage ?? 0) * 0.7; if ((M.rage ?? 0) <= 0.34 && job.done && M.town != null) { M.roar = true; M.town = null; } },
  },
  // Se prendió: se tapa con tierra hasta apagarse.
  RaiDouse: {
    label: '¡Se quema! Se tapa con tierra',
    start(ctx, e, job) { still(ctx.w.get(e, 'Mover')); job.t = 0; job.act = 'douse'; const p = at(ctx.w, e); floatText(p.x, p.y - 4.2, '¡Kraaak!', '#ffb27a'); count(ctx.grid, 'raigonSeApaga'); if (fireAt(ctx.grid, p.x, p.y)) for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, r = 3 + k % 3, X = Math.floor(p.x + Math.cos(a) * r), Y = Math.floor(p.y + Math.sin(a) * r); if (ctx.grid.inside(X, Y) && ctx.grid.passable(X, Y, false) && !fireAt(ctx.grid, X, Y) && goTo(ctx, e, X, Y, { maxNodes: 600 })) break; } },
    step(ctx, e, job) {
      const { w, tick, grid, rng } = ctx, p = at(w, e), m = w.get(e, 'Mover'); if (m.path.length && job.t++ < 60) { m.run = true; return 'RUNNING'; } still(m); job.k = (job.k ?? 0) + 1; if (job.k % 4 === 0) burst(p.x + (rng() - 0.5) * 1.4, p.y - rng() * 2, 'soil', rng);
      if (job.k > 34 && !fireAt(grid, p.x, p.y, 0)) { w.remove(e, 'OnFire'); w.get(e, 'Health').aflame = 0; for (let k = 0; k < 4; k++) burst(p.x + rng() - 0.5, p.y - 1 - k * 0.4, 'smoke', rng); return 'DONE'; } return job.k < 120 && burning(w, e, tick) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; memo(ctx.w, e).scorch = ctx.tick; },
  },
  // El claro de la danza, el árbol madre o donde vivía. Se hamaca como si hubiera música, y deja un árbol plantado.
  RaiGrove: {
    label: 'Camina hacia un lugar que le suena',
    start(ctx, e, job) {
      const { w } = ctx, H = w.get(e, 'Brain').mutant.home, p = at(w, e); let bd = 16; job.x = H[0]; job.y = H[1]; job.t = job.k = 0;
      for (const s of w.query('Structure', 'Position')) { const S = w.get(s, 'Structure'); if (S.kind !== 'glade' && !S.heart) continue; const q = at(w, s), d = Math.hypot(q.x - H[0], q.y - H[1]) - (S.kind === 'glade' ? 6 : 0); if (d < bd) { bd = d; job.x = q.x; job.y = q.y; job.glade = S.kind === 'glade'; } }
      job.ok = Math.hypot(p.x - job.x, p.y - job.y) < 3 || goTo(ctx, e, Math.floor(job.x), Math.floor(job.y + (job.glade ? 0 : 1)), { adjacent: true, maxNodes: 9000 });
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e); if (!job.ok || ++job.t > 2800) { job.lost = true; return 'FAIL'; } if (walking(ctx, e)) return 'RUNNING'; if (Math.hypot(p.x - job.x, p.y - job.y) > 6) { job.lost = true; return 'FAIL'; }
      job.k++; if (job.k === 2) { count(grid, 'raigonClaro'); floatText(p.x, p.y - 4.4, 'Ñiiiec... ñiiiec...', '#dfe8c0'); }
      if (job.k < SWAY) { job.act = 'sway'; job.label = job.glade ? 'Se hamaca en el claro de la danza, sin música' : 'Se hamaca donde vivía, como si alguien cantara'; if (job.k % 40 === 0) burst(p.x + rng() - 0.5, p.y - 2.6, 'leaf', rng); return 'RUNNING'; }
      job.act = 'plant'; job.label = 'Deja un árbol plantado'; if (job.k % 8 === 0) burst(p.x + (p.face ?? 1) * 1.2, p.y + 0.1, 'soil', rng); if (job.k < SWAY + 40) return 'RUNNING';
      const W = grid.w, free = (x, y) => { const i = y * W + x; return plantable(grid, x, y) && grid.passable(x, y, false) && !grid.tree[i] && !grid.treeCutUntil[i] && !grid.farm[i] && !grid.built[i] && !grid.plan[i] && !grid.road?.[i] && !grid.blocked[i] && !grid.herb?.[i] && !grid.herb?.[i - W] && !grid.ore?.[i] && !(grid.pen?.[i] >= 0); };
      for (let r = 2; r < 8 && !job.done; r++) for (let k = 0; k < 12 && !job.done; k++) { const a = k / 12 * 6.283, x = Math.floor(p.x + Math.cos(a) * r), y = Math.floor(p.y + Math.sin(a) * r); if (grid.inside(x, y) && free(x, y)) { plantTree(grid, y * W + x, tick, rng); job.done = true; count(grid, 'raigonPlanta'); burst(x + 0.5, y + 0.5, 'leaf', rng); } } return 'DONE';
    },
    end(ctx, e, job) { const { w, tick, rng } = ctx, M = memo(w, e); if (job.k >= SWAY) { M.miss = 0; M.itch = Math.min(1.2, (M.itch ?? 0) + 0.25); } else M.groveAt = tick + (job.lost ? Math.round((0.1 + rng() * 0.2) * TPD) : 20); },   // nadie cantó: se va callado, con más bronca adentro
  },
};

FOLK.raigon = {
  first: M => { M.roar = 'first'; }, forget: ['rootAt', 'sunAt', 'knotAt', 'groveAt', 'aim', 'felt', 'axe', 'scorch'],
  always(ctx, e, M) { if (ctx.w.has(e, 'Carcass') && !M.fell) { M.fell = true; freeAll(ctx.w, ctx.grid, e, ctx.tick); } },
  hurt(ctx, e, M, v) { const { w, tick, rng } = ctx, H = w.get(e, 'Health'), p = at(w, e); if (burning(w, e, tick) && H.hp > 0) { H.hp = Math.max(1, H.hp - v * 0.8); H.cause = 'fuego'; } else if (v > H.max * 0.02) burst(p.x, p.y - 1.6, rng() < 0.5 ? 'wood' : 'leaf', rng); },   // la madera seca arde el doble
  step(ctx, e, M, b) {
    const { w, grid, tick } = ctx, p = at(w, e);
    if (M.felt && tick - M.felt.at < 60) { if (!enraged(M, tick) && near(w, M.felt.e)) { b.asleep = b.resting = false; M.foe = M.aim = M.felt.e; M.nextAt = tick; b.nextThink = tick; } M.felt = null; }   // tembló un nudo
    if (tick % 15 !== e % 15 || tick < (M.axe ?? 0)) return;
    for (const o of w.query('Person', 'Brain', 'Position')) {              // siente el hacha: el árbol herido se lo dice
      const j = w.get(o, 'Brain').job; if (j?.type !== 'Chop' || !(j.tile >= 0) || w.get(o, 'Mover')?.path?.length || !near(w, o) || dist(at(w, o), p) > AXE || M.skip?.[o] > tick) continue;
      M.axe = tick + 400; M.foe = o; M.nextAt = 0; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.2); b.asleep = b.resting = false; b.nextThink = tick; floatText(p.x, p.y - 4.6, '¡Krooo!', '#c8dc90'); count(grid, 'raigonHacha'); M.cut = tick; break;
    }
  },
  back(w, e) { for (const o of w.query('Brain')) { const S = rooted(w, o); if (S?.by === e) { S.by = null; S.str = Math.min(S.str, 20); } } },
};

export function raigonThought(w, e, tick = 0) {
  if (!isRaigon(w, e)) return null; const b = w.get(e, 'Brain'), j = b.job, M = memoOf(b), n = b.mutant?.who?.name?.split(' ')[0] ?? '';
  if (b.morph) return b.morph.dir > 0 ? 'Me crecen los dedos. ¡Se me van para abajo!' : 'Se me caen las hojas. Tengo pies otra vez.';
  switch (j?.type) {
    case 'RaiRoar': return j.act === 'look' ? 'Cinco dedos. No. Cinco raíces.' : 'Quise cantar. Se me partió la voz.';
    case 'RaiSnare': return 'Abajo se llega más rápido que caminando.';
    case 'RaiReel': return 'Vení. Vení. No tironees.';
    case 'RaiSap': return 'Tibio. Como agua de verano.';
    case 'RaiSun': return j.label.includes('lluvia') ? 'Llueve. Abro todo.' : 'Sol en las hojas. Con esto alcanza.';
    case 'RaiKnot': return 'Una raíz acá. Me va a avisar.';
    case 'RaiUproot': return 'Era madera viva. La clavaron.';
    case 'RaiDouse': return '¡Fuego no! ¡Fuego no!';
    case 'RaiGrove': return j.act === 'plant' ? 'Uno más. Que crezca derecho.' : j.act === 'sway' ? 'Acá cantaban. ¿Por qué no cantan?' : 'Por acá había luces en las ramas.';
    case 'Savage': return M.axe > tick && j.foe != null && w.get(j.foe, 'Brain')?.job?.type === 'Chop' ? 'Lo oí gritar. ¡Al árbol lo oí gritar!' : w.has(j.foe, 'Person') ? 'Camina sobre mis raíces.' : 'Mastica hojas. Mis hojas.';
    case 'MutantSeek': return 'Hay humo. Ahí se quema madera. Voy.';
    case 'MutantGo': return 'Tierra honda. Sin pasos encima.';
  }
  if (b.asleep) return null; return n ? `${n}... Así me decía el viento.` : 'Siento crecer el pasto.';
}
export function raigonText(w, e) {
  if (!isRaigon(w, e)) return null; const b = w.get(e, 'Brain'), H = w.get(e, 'Health');
  return `${wasText(b)}: ${b.morph ? 'está cambiando por el Mutágeno.' : 'el Mutágeno lo volvió mitad árbol. Es lento, pero agarra de lejos con las raíces. Al que tironea lo aprietan más, y al que se queda quieto lo aflojan. Vive del sol y de lo que les chupa a los que agarra. El fuego le hace el doble de daño.'}${H && H.hp < H.max * 0.6 ? ' Está lastimado: al sol se le cierran las heridas.' : ''}${kidText(b)}`;
}
