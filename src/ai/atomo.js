// El atomosaurio: la lagartija que mutó (world/mutagen.js). Al mutar cambia también por dentro (ai/mutant-mind.js, la mente que comparte con el coloso). Es el más
// agresivo de los dos. Lo propio de él, tomado de los reptiles grandes:
// · Es de sangre fría (world/cold-blood.js): a la mañana se echa al sol. Con el sol, y sobre la tierra radiactiva, junta aliento (Brain.eth.charge, de 0 a 1).
// · Come poco seguido y mucho, como el dragón de Komodo: caza a los animales grandes con la boca, y una comida le alcanza para días.
// · El aliento atómico no es fuego común: un rayo fino y derecho que derrite lo que toca y deja el suelo apenas radiactivo. Antes de largarlo se le encienden las
//   esquirlas, de la cola a la nuca. Lo usa contra el que está lejos y contra las casas. De vez en cuando lo larga para arriba.
import { kinds } from '../core/kinds.js';
import { dozes } from './sleep.js';
import { kidText, size, vigor } from '../world/mutant-kid.js?v=954';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { structures, ignite, fuelAt } from '../world/fire.js';
import { irradiate, radAt } from '../world/radiation.js?v=954';
import { topple } from '../world/bombs.js?v=954';
import { morphTick } from '../world/mutagen.js?v=954';
import { die } from '../world/critter-mind.js';
import { canopy, isCold, sunUp } from '../world/cold-blood.js?v=954';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { thud, scare, prey } from './coloso.js?v=954';
import { foeHitting } from './struck.js?v=954';
import { hooks } from '../world/mad.js';
import { mutantScores, trample, guardLair, goWild, stirBeast, nightAt, enraged, inLair, quarry } from './mutant-mind.js?v=954';
import { afloat, inWater } from './mutant-swim.js?v=954';
import { spend } from './mutant-itch.js?v=954';
import { tileOf } from './senses.js';
import { hourOf } from '../core/calendar.js?v=954';

export const isAtomo = (w, e) => w.get(e, 'Species')?.id === 'atomo';
const FURY = 0.34, FAR = 12, NEAR = 4, MOUTH = 2.3, HIGH = 3.1, ROAR = 22;   // con cuánta furia va al pueblo; entre qué distancias tira; dónde tiene la boca (casillas para adelante y para arriba); a cuánto se lo oye
const BLOW = 30;                                                          // cuánto dura el rayo, en ticks
const at = (w, e) => w.get(e, 'Position'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), memo = (w, e) => memoOf(w.get(e, 'Brain'));
const atomos = w => kinds(w, 'atomo', k => k === 'atomo', 'Brain', 'Health').filter(e => !w.has(e, 'Carcass'));
const face = (w, e, x) => { const p = at(w, e); if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1; };

// ---- a qué le tira ----
function foeOf(ctx, e, M) {                                               // al que va a atacar, si está lejos (al que tiene pegado lo muerde)
  const { w, tick } = ctx, f = M.foe ?? (tick - (M.hurtAt ?? -1e9) < 250 ? w.get(e, 'Brain').ire?.foe : null); if (typeof f !== 'number' || !w.has(f, 'Position') || !w.has(f, 'Health') || w.has(f, 'Carcass') || w.get(f, 'Brain')?.inside) return null;
  const p = at(w, e), q = at(w, f), dx = Math.abs(q.x - p.x); return dist(p, q) < FAR && dx > NEAR + 1 && Math.abs(q.y - p.y) < dx ? f : null;
}
const housed = (ctx, e, M) => [...structures(ctx.w, ctx.grid).values()].find(q => q.e === M.house) ?? ((M.rage ?? 0) > FURY && M.town != null ? prey(ctx, e, M) : null);
const inShot = (p, s) => { const dx = Math.abs(s.ax + 0.5 - p.x), dy = Math.abs(s.ay + 0.5 - p.y); return dx >= NEAR && dx <= FAR && dy < dx * 0.75; };

export function atomoScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type; o.FleeFire = 0;   // el fuego y la radiación no le hacen nada
  if (b.morph) { for (const k in o) o[k] = 0; o.Morph = 50; return; }
  const by = foeHitting(w, e, tick), other = by != null && b.job?.phase === 'charge' && b.job.foe !== (by.e ?? by);   // todavía estaba juntando el aliento para una casa, para otro o para el cielo, y le pegan: larga eso y se da vuelta
  if (job === 'AtomBlast' && b.job.phase !== 'go' && !other) { for (const k in o) o[k] = 0; o.AtomBlast = 40; return; }   // el que ya está juntando aliento no se distrae
  if (M.roar) { for (const k in o) o[k] = 0; o.AtomRoar = 40; return; }
  if (clock.isNight && n.hunger > 0.12 && dozes(b, n)) o.Sleep = Math.max(o.Sleep ?? 0, 1.15); else if (n.sleep > 0.3 && !b.asleep) o.Sleep = 0;
  mutantScores(ctx, e, o);
  if (o.MutantSwim > 1) {                                                  // en el agua también tira: se endereza, con el agua a la cintura, y larga el aliento contra el que tenga a tiro en la costa
    if ((M.charge ?? 0) > 0.35 && tick >= (M.blastAt ?? 0) && inWater(w, grid, e)) { M.foe = quarry(ctx, e, M); if (foeOf(ctx, e, M) != null) { M.house = null; o.AtomBlast = 40; } }
    return;
  }
  if (o.Savage && job !== 'Savage' && !(M.house != null && o.AtomBlast > 7) && (M.charge ?? 0) > 0.35 && tick >= (M.blastAt ?? 0) && foeOf(ctx, e, M) != null) {
    o.AtomBlast = 8; M.house = null;
    if (by != null && job === 'AtomBlast' && b.job.foe !== M.foe) Object.assign(b.job, { foe: M.foe, house: null, sky: false, phase: 'charge', t: 0, ok: true });   // el mismo aliento, pero para el que le pega
  }
  else if (M.sky && !b.asleep && !o.AtomBlast) o.AtomBlast = 0.9;
  if (o.AtomBlast > 1 || o.Savage || b.asleep || clock.isNight || n.hunger < 0.2 || (n.thirst ?? 1) < 0.2) return;
  if (grid.weather !== 'rain' && (job === 'AtomSun' || tick >= (M.sunAt ?? 0)) && (isCold(b) || clock.hour >= 6.8 && clock.hour < ((M.charge ?? 0) < 0.5 ? 16 : 11)) && ((M.charge ?? 0) < 0.97 || isCold(b))) o.AtomSun = isCold(b) ? 1.2 : M.lair && !inLair(w, e, M, 4) ? 0.6 : 0.96;
  if (job === 'AtomRoar' || tick >= (M.beatAt ??= tick + Math.round(0.4 * TPD))) o.AtomRoar = job === 'AtomRoar' ? 2 : 0.55;
}

// ---- el rayo ----
const away = (p, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, u = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(p.x - a.x - dx * u, p.y - a.y - dy * u); };
// Lo que toca de la boca a la punta. Al dragón y a los demás gigantes también los quema, pero de un solo aliento no los mata.
function burnLine(ctx, e, a, b) {
  const { w, grid, tick } = ctx, V = vigor(w.get(e, 'Brain'), tick);
  for (const o of w.query('Position', 'Health', 'Brain', 'Species')) {
    const q = at(w, o), B = w.get(o, 'Brain'); if (o === e || B.inside || B.inDen || w.has(o, 'Carcass') || w.get(o, 'Mover')?.aloft || away(q, a, b) > 0.6) continue;
    const H = w.get(o, 'Health'); H.hp -= Math.max(H.max * 0.05, 35) * V; H.cause = 'atomosaurio'; if (H.hp > 0) hooks.struck?.(w, tick, o, e, 0.15); B.asleep = false; B.nextThink = tick; B.reel = tick; burst(q.x, q.y - 0.3, 'atom');
  }
  for (const c of grid.critters ?? []) if (!c.gone && c.mi && (c.z ?? 0) < 1.5 && c._H && away(c, a, b) < 0.45) { c._H.hp -= Math.min(c._H.max * 0.4, 60) * V; if (c._H.hp <= 0) die(c, 'atomosaurio'); else hooks.struck?.(w, tick, c, e, 0.4); }
}
// Donde pega: prende lo que se quema, y el suelo queda con algo de radiación, que se va en pocos días (la bomba deja mucha más).
const FAINT = 7;
export function scorch(ctx, x, y, r) {
  const { w, grid, tick, rng } = ctx, S = structures(w, grid), R = r * 1.5, X0 = Math.max(0, Math.floor(x - R)), X1 = Math.min(grid.w - 1, Math.floor(x + R)), Y0 = Math.max(0, Math.floor(y - R)), Y1 = Math.min(grid.h - 1, Math.floor(y + R)), was = [];
  for (let ty = Y0; ty <= Y1; ty++) for (let tx = X0; tx <= X1; tx++) was.push(grid.map.rad?.[ty * grid.w + tx] ?? 0);
  for (let ty = Y0; ty <= Y1; ty++) for (let tx = X0; tx <= X1; tx++) { const i = ty * grid.w + tx, d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y); if (d > r) continue; const k = fuelAt(grid, i, tick, S); if (k && k !== 'stone' && k !== 'house' && rng() < 0.6) ignite(grid, i, tick, k); }
  irradiate(grid, x, y, r, tick); let k = 0;
  for (let ty = Y0; ty <= Y1; ty++) for (let tx = X0; tx <= X1; tx++, k++) { const i = ty * grid.w + tx, v = grid.map.rad[i]; if (v > was[k] && v <= 48) grid.map.rad[i] = Math.max(was[k], Math.min(v, FAINT)); }
  (grid.colosoNews ??= { news: [], destroyed: false }).land = true;
}
function melt(ctx, e, M, s) {                                             // la casa: se derrite entera
  const { w, grid, tick, rng } = ctx, R = grid.colosoNews ??= { news: [], destroyed: false }, S = [...structures(w, grid).values()].find(q => q.e === s); if (!S) return;
  const inside = [...w.query('Person', 'Brain', 'Health')].filter(o => { const b = w.get(o, 'Brain'); return b.inside && (S.st.owners?.includes(o) || b.job?.tav === s); });
  topple(w, grid, S, { wreck: false }, false, R, 'atom');
  for (const o of inside) { const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); H.hp -= H.max * (0.25 + rng() * 0.4); H.cause = 'atomosaurio'; b.asleep = false; b.nextThink = tick; }
  if (!(tick < (M.toldAt ?? 0))) { R.news.push([S.st.village ?? 0, 'atomo']); M.toldAt = tick + TPD; }
  M.rage = Math.max(0, (M.rage ?? 0) - 0.14); spend(M); count(grid, 'atomoDerrite');
}

export const ATOMO_JOBS = {
  AtomSun: {
    label: 'Se echa al sol',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, p = at(w, e), [X, Y] = tileOf(p); job.t = 0; if (canopy(grid, Y * grid.w + X) < 0.5) { w.get(e, 'Mover').path = []; return; }
      for (let k = 0; k < 14; k++) { const x = X + Math.round((rng() - 0.5) * 14), y = Y + Math.round((rng() - 0.5) * 10); if (grid.inside(x, y) && grid.passable(x, y, false) && !grid.lakeWet?.[y * grid.w + x] && canopy(grid, y * grid.w + x) < 0.5 && goTo(ctx, e, x, y, { maxNodes: 1500 })) return; }
    },
    step(ctx, e, job) {
      const { w, grid } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), n = w.get(e, 'Needs'); if (walking(ctx, e)) { job.label = 'Busca un lugar al sol'; return 'RUNNING'; }
      b.resting = true; n.energy = Math.min(1, n.energy + 0.0002); M.charge = Math.min(1, (M.charge ?? 0) + 0.0016);
      job.label = isCold(b) ? 'Echado al sol: todavía tiene el cuerpo frío' : 'Echado al sol: junta calor para su aliento'; return ++job.t < 620 && grid.weather !== 'rain' && (M.charge < 1 || isCold(b)) ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Brain').resting = false; memo(ctx.w, e).sunAt = ctx.tick + 400; },
  },
  AtomRoar: {
    label: 'Levanta la cabeza',
    start(ctx, e, job) { job.t = 0; job.first = !!memo(ctx.w, e).roar; ctx.w.get(e, 'Mover').path = []; job.act = 'roar'; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, p = at(w, e); job.t++;
      if (job.t === 8) { job.label = job.first ? 'Se mira las patas y ruge' : 'Ruge: lo oye toda la isla'; floatText(p.x, p.y - 4.6, '¡SKRAAARK!', '#e8b0f0'); thud(grid, p.x, p.y, 2); scare(w, grid, e, tick, ROAR, 'atomo'); count(grid, 'atomoRuge'); }
      return job.t < 64 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) { const M = memo(ctx.w, e); M.roar = false; M.beatAt = ctx.tick + Math.round((0.5 + ctx.rng() * 0.6) * TPD); if (job.first || (M.charge ?? 0) > 0.9 && ctx.rng() < 0.6) M.sky = true; },
  },
  // Junta el aliento y lo larga. Primero se pone a tiro; con poco guardado tarda más en juntarlo.
  AtomBlast: {
    label: '¡Está furioso!',
    start(ctx, e, job) {
      const { w, grid } = ctx, M = memo(w, e), p = at(w, e), f = M.house == null ? foeOf(ctx, e, M) : null, s = f == null ? housed(ctx, e, M) : null; job.t = 0; job.phase = 'charge'; job.act = null; job.ok = true;
      if (f != null) { job.foe = f; w.get(e, 'Mover').path = []; return; }
      if (!s) { job.sky = true; job.ok = !!M.sky; w.get(e, 'Mover').path = []; return; }
      job.town = s.st.village ?? 0; job.house = s.e; job.x = s.ax + 0.5; job.y = s.ay + 0.1; if (inShot(p, s)) { w.get(e, 'Mover').path = []; return; }
      job.phase = 'go'; job.ok = false;
      const spots = []; for (const d of [6, 8, 10]) for (const dy of [0, 2, -2, 4]) for (const side of [-1, 1]) { const x = s.ax + side * d, y = s.ay + dy; if (grid.inside(x, y) && grid.passable(x, y, false) && !grid.lakeWet?.[y * grid.w + x]) spots.push([Math.hypot(x - p.x, y - p.y), x, y]); }
      spots.sort((a, b) => a[0] - b[0]); for (const [, x, y] of spots.slice(0, 5)) if (goTo(ctx, e, x, y, { maxNodes: 6000 })) { job.ok = true; return; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), M = memoOf(b), m = w.get(e, 'Mover'), p = at(w, e); if (!job.ok) return 'FAIL'; job.t++;
      if (job.house != null && job.phase !== 'blow' && (!w.has(job.house, 'Structure') || w.get(job.house, 'Structure').kind === 'ruin')) return 'DONE';
      if (job.foe != null && w.has(job.foe, 'Position') && (job.phase !== 'blow' || job.t < 16)) { const q = at(w, job.foe); job.x = q.x; job.y = q.y - 0.1; }
      if (job.phase === 'go') {
        job.label = M.town != null && M.rage > FURY ? '¡Furioso, va hacia el pueblo que lo lastimó!' : 'Va a derretir una casa'; if (job.t > 1200) return 'FAIL';
        if (inShot(p, { ax: job.x - 0.5, ay: job.y }) && job.t % 4 === 0) { m.path = []; m.run = false; job.phase = 'charge'; job.t = 0; }
        else if (walking(ctx, e)) { m.run = true; return 'RUNNING'; } else return inShot(p, { ax: job.x - 0.5, ay: job.y }) ? 'RUNNING' : 'FAIL';
      }
      m.path = []; m.run = false; if (!job.sky) face(w, e, job.x);
      if (job.phase === 'charge') {
        job.need ??= (M.charge ?? 0) > 0.45 ? 34 : 80; job.act = 'charge'; job.glow = Math.min(1, job.t / job.need); job.label = 'Se le encienden las esquirlas: junta el aliento';
        if (job.t === 2) scare(w, grid, e, tick, 9, 'atomo');
        if (job.t < job.need) return 'RUNNING'; job.phase = 'blow'; job.t = 0; M.charge = Math.max(0, (M.charge ?? 0) - 0.4);
      }
      if (job.phase === 'blow') {
        const f = p.face ?? 1, mouth = { x: p.x + f * MOUTH * size(w, e, tick), y: p.y }; job.act = job.sky ? 'sky' : 'blow'; job.label = job.sky ? 'Larga el aliento para arriba: se ve de toda la isla' : 'Larga su aliento atómico';
        const to = job.sky ? { x: p.x + f * 10, y: p.y - 12 } : { x: job.x + Math.sin(job.t * 0.35) * 0.25, y: job.y };
        job.beam = { ...to, t: job.t, n: BLOW }; job.pitch = job.sky ? null : Math.max(-0.5, Math.min(0.85, Math.atan2(to.y - 0.5 - (p.y - HIGH * size(w, e, tick)), Math.max(0.6, Math.abs(to.x - p.x) - MOUTH * size(w, e, tick)))));
        if (job.t === 1) { floatText(p.x + f * 3, p.y - 4.4, '¡FSSHHHRAAA!', '#ffb0ec'); thud(grid, p.x, p.y, 2.4); scare(w, grid, e, tick, 14, 'atomo'); count(grid, 'atomoAliento'); }
        if (!job.sky && job.t > 5) {
          if (job.t % 5 === 0) burnLine(ctx, e, mouth, to);
          if (job.t % 3 === 0) { burst(to.x + (rng() - 0.5) * 0.8, to.y - rng() * 0.8, 'atom', rng); burst(to.x, to.y, 'smoke', rng); }
          if (job.t === 12) scorch(ctx, to.x, to.y, job.house != null ? 1.7 : 1.1);
          if (job.t === 20) { thud(grid, to.x, to.y, 3); if (job.house != null) melt(ctx, e, M, job.house); }
        }
        if (job.t < BLOW) return 'RUNNING'; job.beam = null; job.phase = 'out'; job.t = 0;
      }
      job.act = 'charge'; job.glow = Math.max(0, 1 - job.t / 14); job.label = 'Recupera el aire'; return job.t < 16 ? 'RUNNING' : 'DONE';
    },
    end(ctx, e, job) {
      const M = memo(ctx.w, e); job.beam = null; ctx.w.get(e, 'Mover').run = false; if (job.sky) M.sky = false;
      M.house = null; if (job.house != null) M.turn = false; M.blastAt = ctx.tick + (enraged(M, ctx.tick) ? 60 : 160); M.wreckAt = ctx.tick + (!job.ok || job.phase === 'go' ? 260 : enraged(M, ctx.tick) || M.town != null ? 40 : 220); if (!job.ok) M.rage = (M.rage ?? 0) * 0.7;
      if (job.house != null && (M.rage ?? 0) <= FURY && job.phase === 'out' && M.town != null) { M.roar = true; M.town = null; }   // se descargó
    },
  },
};

// Cada tick (main.js). Devuelve { back: [[número de antes, la lagartija]] } o null.
export function atomoSystem(w, grid, tick, rng) {
  let out = null;
  for (const e of atomos(w)) {
    afloat(w, grid, e, tick);
    const b = w.get(e, 'Brain'), M = memoOf(b), H = w.get(e, 'Health'), p = at(w, e);
    if (b.morph) {
      const r = morphTick(w, e, tick, rng); if (r?.grown) { M.roar = true; M.charge = 0.8; goWild(M, tick); }
      if (r?.crit) { grid.critters.push(r.crit); (out ??= { back: [] }).back.push([e, r.crit]); continue; }
      M.hp = H.hp; continue;
    }
    if (M.hp != null && H.hp < M.hp - 0.5) {         // lo lastimaron: junta furia, y se acuerda de dónde es el que fue
      const f = foeHitting(w, e, tick) ?? b.ire?.foe, who = typeof f === 'number' && w.has(f, 'Person') ? f : null; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.04 + (M.hp - H.hp) / H.max * 4); M.hurtAt = tick;
      const v = who != null ? w.get(who, 'Home')?.village : null; if (v != null) M.town = v;
      if (M.rage > FURY && M.town != null && b.job?.type !== 'AtomBlast') b.nextThink = tick;
    }
    M.hp = H.hp; if (M.rage) M.rage = Math.max(0, M.rage - 1 / (0.8 * TPD));
    if (tick % 10 === e % 10 && sunUp(hourOf(tick), grid.weather === 'rain')) M.charge = Math.min(1, (M.charge ?? 0) + 0.002);   // con sol junta aunque ande
    else if (tick % 10 === e % 10) M.charge = Math.min(1, (M.charge ?? 0) + 0.0008);
    if (tick % 10 === e % 10 && radAt(grid, p.x, p.y) > 0.05) M.charge = Math.min(1, (M.charge ?? 0) + 0.012);   // la tierra radiactiva también lo carga
    stirBeast(w, grid, e, M, tick, !nightAt(tick)); trample(w, grid, e, tick, rng); if (tick % 20 === e % 20 && !b.asleep && guardLair(w, grid, e, M, tick)) { M.roar = b.job?.type !== 'Savage' && b.job?.type !== 'AtomBlast'; b.nextThink = tick; }
  }
  return out;
}

export function atomoThought(w, e) {
  if (!isAtomo(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), j = b.job?.type;
  if (b.morph) return b.morph.dir > 0 ? '¿Por qué se achica todo?' : 'Todo vuelve a ser enorme...';
  if (j === 'AtomBlast') return b.job.sky ? 'Algo me quema adentro. Tiene que salir.' : 'Me arde la garganta. Que se cuiden.';
  if (j === 'MutantSwim') return b.job.phase === 'go' ? 'Huele a sal. Quiero agua honda.' : b.job.hot ? 'Los huelo desde acá. Ya llego.' : 'El agua me lleva. La cola sola sabe.';
  if (j === 'Savage') return b.job.near ? 'Carne.' : 'Corre. Mejor.';
  if (j === 'Hunt') return 'Tengo hambre. Cualquiera me sirve.';
  if (j === 'MutantSeek') return 'Estoy lleno de fuego. Busco dónde largarlo.';
  if (j === 'MutantGo') return 'Muchas patas alrededor. Quiero piedra caliente y nadie cerca.';
  if (j === 'MutantRest') return 'Quieto. Si algo se mueve, lo quemo.';
  if (j === 'AtomSun') return 'Más sol. Más fuego adentro.';
  return isCold(b) ? null : 'Todo es chico. Todo se quema.';
}
export function atomoText(w, e) {
  if (!isAtomo(w, e)) return null; const b = w.get(e, 'Brain'), M = memoOf(b), c = M.charge ?? 0;
  return `Era una lagartija: ${b.morph ? 'está cambiando por el Mutágeno.' : `el Mutágeno le cambió el cuerpo y la cabeza, y ataca a todo lo que se mueve. ${c > 0.45 ? 'Tiene aliento atómico guardado.' : 'Le queda poco aliento: lo junta al sol.'}`}${kidText(b)}${(M.rage ?? 0) > FURY ? ' Está furioso.' : ''}`;
}
