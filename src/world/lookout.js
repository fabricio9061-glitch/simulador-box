// La torre de vigía: quién sube a mirar, qué ve desde arriba y a quién le avisa.
//
// Nadie manda a nadie. Sube el que tiene ganas (lookoutScore): al que le cuesta estar tranquilo y al curioso les tira más; si hace poco anduvo un
// león, un oso o gente enemiga, a cualquiera le parece más importante. Con el almacén vacío, primero la comida. De día sube un vecino o un guardia;
// de noche, solo el guardia que vela, y prefiere la torre el que no es tan valiente (el otro camina la frontera: watch.js).
// Desde arriba ve el doble que el que está en el suelo, y de noche o con lluvia, menos. No por ver un animal pega el grito: el que anda lejos en lo
// suyo solo se vigila. Avisa si entra en su tierra, o si está cerca de alguno de los suyos que está afuera (cry). El que oye decide: el chico corre a
// casa, el nervioso se encierra, el guardia sale, y todos recuerdan por dónde anda. Está arriba de verdad: una fiera no lo alcanza.
import { HOUR } from '../core/calendar.js?v=802';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText } from '../core/fx.js';
import { findPath } from '../ai/pathfinding.js';
import { mindOf, aName, remember } from '../ai/mind.js';
import { idOf, aliveX, keyOf } from '../ai/temper.js';
import { inTown, warWith } from './invaders.js?v=802';
import { markSpotted, nightWatch, offHours } from './watch.js?v=802';
import { homeUnsafe } from './shelter.js?v=802';
import { nameOf } from './family.js';

export const SEES = 24, HEARD = 34;                    // hasta dónde ve de día, y hasta dónde se lo oye
const CLIMB = 34, BEASTS = new Set(['lion', 'wolf', 'bear']), PROWL = new Set(['jaguar', 'polar']), AGAIN = TICKS_PER_DAY / 4;   // CLIMB: lo que tarda en subir la escalera; AGAIN: por el mismo no vuelve a gritar enseguida
const at = (w, e) => w.get(e, 'Position'), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y), townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
const whatIs = (w, x) => ((typeof x === 'number' ? w.get(x, 'Brain') : x)?.mad?.z ? 'un zombie' : aName(idOf(w, x)));
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); };

export const towerOf = (w, v) => (v?.lookout != null && w.has(v.lookout, 'Structure') && w.get(v.lookout, 'Structure').kind === 'lookout' ? v.lookout : null);
// Quién está en la torre t (o subiendo), o null.
export function lookoutAt(w, t) {
  const e = w.get(t, 'Structure')?.guard; if (e == null) return null;
  const j = w.has(e, 'Health') && w.get(e, 'Brain')?.job; return j && j.type === 'Lookout' && j.hut === t ? e : null;
}
// ¿Hace falta? La pide el pueblo que ya pasó un susto: enseguida si fue hace poco; si no, cuando tiene unas cuantas casas.
export const wantsTower = (v, tick) => v.threatUntil != null && v.huts.length >= (v.threatUntil > tick ? 3 : 5);

export function lookoutScore(ctx, e) {
  const { w, grid, tick, village: v } = ctx, t = towerOf(w, v); if (t == null) return 0;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), h = w.get(e, 'Health'), on = b.job?.type === 'Lookout', up = lookoutAt(w, t);
  if ((up != null && up !== e) || lifeStage(w, e) === 'young' || lifeStage(w, e) === 'old' || w.has(e, 'Pregnancy') || w.has(e, 'Sick') || h.hp < h.max * 0.5) return 0;
  if (offHours(w, e, ctx.clock) || grid.storm || (!on && (n.hunger < 0.45 || (n.thirst ?? 1) < 0.45 || n.energy < 0.4 || (n.warm ?? 1) < 0.4))) return 0;   // con tormenta no se queda nadie en lo más alto
  const m = mindOf(w, e), scare = (v.threatUntil ?? 0) > tick, hungry = scare ? (v.lowFood === 2 ? 0.6 : v.lowFood ? 0.9 : 1) : v.lowFood === 2 ? 0.25 : v.lowFood ? 0.7 : 1;
  if (w.has(e, 'Soldier')) return nightWatch(w, e) ? (ctx.clock.isNight ? 0.64 + 0.14 * (1 - m.bold) + 0.05 * m.curious : 0) : 0.38 + 0.12 * (1 - m.bold);
  return ((scare ? 0.5 : 0.17) + 0.18 * m.nervous + 0.1 * m.curious - 0.08 * m.active) * hungry;
}

// ---- lo que ve ----
// Todo lo que puede ser un peligro, del más cercano al más lejano: { x: quién, q: dónde, d }.
function inSight(ctx, e, t) {
  const { w, grid, tick, village: v, clock } = ctx, p = at(w, t), R = SEES * (clock.isNight ? 0.5 : 1) * (grid.weather === 'rain' ? 0.75 : 1), out = [];
  const add = (x, q) => { const d = far(p, q); if (d < R) out.push({ x, q, d }); };
  for (const o of w.query('Species', 'Brain', 'Health', 'Position')) {
    const person = w.has(o, 'Person'), ob = w.get(o, 'Brain'), z = ob.mad?.z; if (!person && !z && !BEASTS.has(idOf(w, o))) continue;
    if (ob.asleep || ob.inside || ob.inDen || !aliveX(w, o) || (ob.retreat && tick < ob.retreat.until)) continue;
    if (z) { add(o, at(w, o)); continue; }   // un zombie, sea quien haya sido
    if (person ? !warWith(v, townOf(w, o)) || !(w.has(o, 'Soldier') || ob.job?.type === 'Raid' || ob.march?.what === 'raid') : lifeStage(w, o) === 'young') continue;
    add(o, at(w, o));
  }
  for (const o of w.query('Critter')) { const c = w.get(o, 'Critter'); if (c && PROWL.has(c.k) && !c.young && !c.under && c.s !== 'sleep' && c.s !== 'swim' && aliveX(w, c)) add(c, c); }
  return out.sort((a, b) => a.d - b.d);
}
// ¿Hay que avisar? Entró (o está entrando) en su tierra, o anda cerca de uno de los suyos que está afuera.
function threatens(ctx, X, folk) {
  if (inTown(ctx.grid, ctx.village, X.q, 4)) return true;
  return folk.some(o => { const b = ctx.w.get(o, 'Brain'); return !b.inside && !b.inDen && !ctx.w.has(o, 'Soldier') && far(at(ctx.w, o), X.q) < 9; });
}
function cry(ctx, e, job, X, folk) {
  const { w, grid, tick, village: v } = ctx, t = at(w, job.hut), who = typeof X.x === 'number' && w.has(X.x, 'Person') ? 'gente armada del reino enemigo' : whatIs(w, X.x), st = w.get(job.hut, 'Structure');
  job.saw[keyOf(X.x)] = tick + AGAIN; job.cry = tick + 60; v.lookCry = tick + 150; st.cries = (st.cries ?? 0) + 1;
  floatText(t.x, t.y - 2.5, '¡Alerta!', '#ff8a7a', 'human'); tally(grid, 'torreAvisa');
  if (inTown(grid, v, X.q, 4)) { markSpotted(v, X.x, tick); v.threatUntil = Math.max(v.threatUntil ?? 0, tick + 2 * TICKS_PER_DAY); }
  for (const o of folk) {
    const q = at(w, o); if (o === e || far(q, t) > HEARD) continue;
    const b = w.get(o, 'Brain'); b.alertUntil = Math.max(b.alertUntil ?? 0, tick + 200); b.alertAt = [Math.floor(X.q.x), Math.floor(X.q.y)];
    remember(b, 'danger', X.q.x, X.q.y, tick, 0.6, typeof X.x === 'number' && w.has(X.x, 'Person') ? 'human' : idOf(w, X.x));
    if (w.has(o, 'Soldier') || lifeStage(w, o) === 'young' || far(q, X.q) < 14) b.nextThink = Math.min(b.nextThink ?? tick, tick + 4);
  }
  if (tick - (v.towerLog ?? -1e9) > TICKS_PER_DAY / 3) { log(v, tick, `${nameOf(w, e)} avisó desde la torre: se acerca ${who}`); v.towerLog = tick; }
}

// El que está arriba, o en la escalera. Si algo le importa más, no aparece abajo de golpe: baja (y apurado, si es a pelear, a apagar o a ayudar).
const HURRIED = new Set(['Defend', 'Repel', 'Stand', 'FleeFire', 'Extinguish', 'Rescue', 'Heed']);
export const aloft = job => job?.type === 'Lookout' && job.k > 0;
export function comeDown(job, why) { if (HURRIED.has(why)) job.fast = true; if (!job.down) { job.down = true; job.label = 'Bajando de la torre de vigía'; } }

export const LOOKOUT_JOBS = {
  Lookout: {
    label: 'Yendo a la torre de vigía',
    start(ctx, e, job) {
      const { w, grid } = ctx, t = towerOf(w, ctx.village); job.ok = false; if (t == null || lookoutAt(w, t) != null && lookoutAt(w, t) !== e) return;
      const p = at(w, e), q = at(w, t), path = findPath(grid, Math.floor(p.x), Math.floor(p.y), Math.floor(q.x), Math.floor(q.y) + 1, { maxNodes: 6000 }); if (!path) return;
      w.get(e, 'Mover').path = path; w.get(t, 'Structure').guard = e;
      Object.assign(job, { ok: true, hut: t, up: 0, k: 0, saw: {}, eye: null, left: Math.round((2 + ctx.rng() * 2) * HOUR) });
    },
    step(ctx, e, job) {
      const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), n = w.get(e, 'Needs');
      if (!job.ok || !w.has(job.hut, 'Structure') || lookoutAt(w, job.hut) !== e || homeUnsafe(w, grid, job.hut)) return 'FAIL';
      const p = at(w, e), q = at(w, job.hut);
      if (!b.inside && !job.down) {
        if (m.path.length) return 'RUNNING';
        if (Math.abs(p.x - q.x) > 1.6 || Math.abs(p.y - q.y - 1) > 1.4) return 'FAIL';
        b.inside = true; job.label = 'Subiendo a la torre de vigía'; return 'RUNNING';
      }
      m.path.length = 0;
      if (job.down) { job.act = null; job.k = Math.max(0, job.k - (job.fast ? 2 : 1)); job.up = job.k / CLIMB; if (job.k > 0) return 'RUNNING'; return 'DONE'; }
      if (job.k < CLIMB) { job.k++; job.up = job.k / CLIMB; p.dir = 'up'; return 'RUNNING'; }
      if (--job.left <= 0 || n.hunger < 0.3 || (n.thirst ?? 1) < 0.3 || n.energy < 0.15 || (n.warm ?? 1) < 0.25 || grid.storm) { job.down = true; p.dir = 'up'; job.label = 'Bajando de la torre de vigía'; return 'RUNNING'; }
      if (tick >= (job.look ?? 0) && !(job.cry > tick)) { job.look = tick + 24 + Math.floor(ctx.rng() * 30); if (!job.eye) { const k = Math.floor(ctx.rng() * 4); p.dir = k < 2 ? 'side' : k === 2 ? 'down' : 'up'; p.face = k ? 1 : -1; } }   // mira para un lado y para el otro
      job.act = job.cry > tick ? 'shake' : null;
      if ((tick + e) % 10) return 'RUNNING';
      const L = inSight(ctx, e, job.hut), folk = L.length ? [...w.query('Person', 'Brain', 'Position', 'Health')].filter(o => townOf(w, o) === (v.id ?? 0)) : [];
      const X = L.find(o => threatens(ctx, o, folk)) ?? L[0]; job.eye = X ? keyOf(X.x) : null;
      if (!X) { job.label = ctx.clock.isNight ? 'Vigilando desde la torre, con la antorcha' : 'Vigilando desde la torre'; return 'RUNNING'; }
      p.dir = 'side'; p.face = X.q.x > q.x ? 1 : -1;
      const who = typeof X.x === 'number' && w.has(X.x, 'Person') ? 'gente armada' : whatIs(w, X.x), near = threatens(ctx, X, folk);
      job.label = near ? `Avisando desde la torre que se acerca ${who}` : `Vigilando desde la torre a ${who} que anda lejos`;
      if (near && tick >= (job.saw[keyOf(X.x)] ?? 0) && tick >= (v.lookCry ?? 0)) cry(ctx, e, job, X, folk);
      return 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), st = w.has(job.hut, 'Structure') ? w.get(job.hut, 'Structure') : null;
      if (st?.guard === e) st.guard = null;
      if (b.inside) { b.inside = false; const p = at(w, e); p.dir = 'down'; }
      if (job.k > 0 || job.down) (b.cooldown ??= {}).Lookout = tick + (w.has(e, 'Soldier') ? 2 : 9) * HOUR;   // ya hizo su turno: ahora le toca a otro
    },
  },
};
export function lookoutThought(w, e) {
  const j = w.get(e, 'Brain')?.job; if (j?.type !== 'Lookout') return null;
  if (j.cry > 0 && j.eye) return '¡Que todos lo oigan! Desde acá se lo ve venir.';
  return j.eye ? 'Anda lejos, pero no le saco los ojos de encima.' : j.up >= 1 ? 'Desde acá arriba se ve todo. Por ahora, nada raro.' : 'Me toca mirar un rato desde la torre.';
}
