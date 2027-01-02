// La guardia: quién vela mientras los demás duermen, y quién camina la frontera.
//
// Nadie reparte los turnos. Cada guerrero mira cómo están cubiertos y elige (turnOf): si nadie cuida de noche, eso pesa más que su gusto; si ya
// hay quien, decide lo que prefiere (al nervioso le cuesta dormir, y al que le gusta la gente no le gusta la noche). Cada tantos días lo vuelve a
// pensar. El que vela duerme de día (offHours, ai/bedtime.js).
// La ronda (tarea Watch): el primero de cada turno camina la frontera, de tramo en tramo; si hay más de uno a la misma hora, el otro anda entre
// las casas. Con ganas de todo lo demás: si tiene sed, hambre o frío, primero va a eso, y el rendido se va a dormir.
// Lo que ve (look): a un lobo, un oso, un jaguar o un oso polar que entra en su tierra le sale al paso, le grita y, de noche, le muestra el fuego.
// El animal decide: compara el miedo con las ganas que tiene de entrar (shy). Casi todos se van; al que no, el guardia da la voz y salen a pelearlo
// (tarea Defend). Lo mismo si ve venir a un soldado enemigo, aunque todavía no haya pisado el pueblo.
import { HOUR } from '../core/calendar.js?v=948';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { floatText } from '../core/fx.js';
import { findPath } from '../ai/pathfinding.js';
import { mindOf, aName, perceives, remember } from '../ai/mind.js';
import { fearFor, idOf, aliveX, keyOf, byKey } from '../ai/temper.js';
import { inTown, warWith } from './invaders.js?v=948';
import { nameOf } from './family.js';
import { offDuty } from './motherhood.js?v=948';

const REACH = 5, SIGHT = 11, STEPS = 28;     // REACH: hasta cuántas casillas afuera de la frontera le importa lo que se acerca; STEPS: en cuántos tramos se parte la vuelta
const BEASTS = new Set(['lion', 'wolf', 'bear']), PROWL = new Set(['jaguar', 'polar']);
const at = (w, e) => w.get(e, 'Position'), far = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);
const townOf = (w, e) => w.get(e, 'Home')?.village ?? 0;
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const hidden = (o, k, value) => Object.defineProperty(o, k, { value, writable: true, enumerable: false, configurable: true });   // no se guarda

// ---- los turnos ----
export const fit = (w, e) => { const h = w.get(e, 'Health'); return h.hp > h.max * 0.4 && (w.get(e, 'Sick')?.severity ?? 0) < 0.3 && !w.get(e, 'Mood')?.break; };
const mates = (w, e, vid, tick) => [...w.query('Soldier', 'Health', 'Brain', 'Position')].filter(o => o !== e && townOf(w, o) === vid && fit(w, o) && !offDuty(w, o, tick));   // la que lleva un bebé no cubre ningún turno: otro lo nota y lo toma si quiere
export function turnOf(ctx, e) {
  const { w, tick, village } = ctx, b = w.get(e, 'Brain'), W = b.watch;
  if (W && tick < W.until && tick % 40 >= 20) return W.turn;             // lo piensa de a ratos
  const others = mates(w, e, village?.id ?? 0, tick), night = others.filter(o => w.get(o, 'Brain').watch?.turn === 'night').length;
  const gap = !night ? 'night' : night === others.length ? 'day' : null;   // nadie de noche, o todos: se nota
  if (W && tick < W.until && (!gap || gap === W.turn)) return W.turn;
  const m = mindOf(w, e), like = 0.5 + 0.4 * (m.nervous - 0.5) - 0.4 * (m.social - 0.5) + (((e * 0.6180339) % 1) - 0.5) * 0.3 + (W?.turn === 'night' ? 0.08 : 0);
  const turn = gap ?? (like > 0.35 + 0.5 * night / Math.max(1, others.length) ? 'night' : 'day');
  if (W?.turn !== turn) tally(ctx.grid, `turno:${turn}`);
  b.watch = { turn, until: tick + Math.round((3 + ctx.rng() * 3) * TICKS_PER_DAY), k: W?.k };
  return turn;
}
export const nightWatch = (w, e) => w.has(e, 'Soldier') && w.get(e, 'Brain')?.watch?.turn === 'night';
// Las horas de dormir de cada uno: al que vela le tocan de mañana.
export const offHours = (w, e, clock) => nightWatch(w, e) ? clock.hour >= 6 && clock.hour < 15 : clock.isNight;
export const bedHour = (w, e, clock) => nightWatch(w, e) ? clock.hour >= 6.5 && clock.hour < 13 : clock.hour >= 21.5 || clock.hour < 5;
// Lleva una antorcha: de noche, haciendo la ronda, y si tiene que pelear no la suelta.
export const torchOf = (w, e, hour) => { const b = w.get(e, 'Brain'); const j = b?.job?.type; return (j === 'Watch' || ((j === 'Defend' || j === 'Succor' || j === 'Stand') && nightWatch(w, e))) && !b.inside && !b.asleep && (hour >= 19.3 || hour < 5.8); };
export const watchName = (w, e) => { const t = w.has(e, 'Soldier') && w.get(e, 'Brain')?.watch?.turn; return !t ? null : t === 'night' ? 'Guardia de noche' : 'Guardia de día'; };

// Cuántas ganas tiene de hacer la ronda ahora (tarea Watch).
export function watchScore(ctx, e, n) {
  const { w, clock, village } = ctx, b = w.get(e, 'Brain'), hp = w.get(e, 'Health');
  if (!village?.center || hp.hp < hp.max * 0.4) return 0;
  const m = mindOf(w, e), night = turnOf(ctx, e) === 'night';
  if (b.job?.type === 'Watch' && b.job.foe != null) return 1.75;         // no deja a medias al que está echando
  if (night) return clock.isNight ? 0.66 + 0.12 * m.bold : 0;
  return clock.hour >= 6.5 && clock.hour < 19.5 ? 0.36 + 0.1 * m.bold : 0;
}

// ---- la frontera ----
// La vuelta a la tierra del pueblo: el borde partido en tramos, y de cada uno la casilla más de afuera donde se puede estar parado.
// Del lado del mar no hace falta: por ahí no entra nadie caminando.
export function beatOf(grid, village) {
  const key = `${grid.terrVersion ?? 0}|${grid.buildVersion ?? 0}`, B = village._beat;
  if (B?.grid === grid && B.key === key) return B;
  const T = grid.terr, W = grid.w, id = village.id ?? 0, [cx, cy] = village.center, best = new Array(STEPS).fill(null), sea = new Array(STEPS).fill(null);
  const mine = (x, y) => grid.inside(x, y) && T[y * W + x] === id, dry = (x, y) => grid.inside(x, y) && grid.terrainPassable(x, y);
  if (T) for (let y = 0; y < grid.h; y++) for (let x = 0; x < W; x++) {
    if (T[y * W + x] !== id || !grid.passable(x, y) || (mine(x + 1, y) && mine(x - 1, y) && mine(x, y + 1) && mine(x, y - 1))) continue;
    const a = Math.atan2(y - cy, x - cx), d = Math.hypot(x - cx, y - cy), k = Math.min(STEPS - 1, Math.floor((a + Math.PI) / (2 * Math.PI) * STEPS));
    const L = dry(Math.round(x + Math.cos(a) * 3), Math.round(y + Math.sin(a) * 3)) ? best : sea;
    if (!L[k] || d > L[k].d) L[k] = { x, y, d };
  }
  const land = best.filter(Boolean), pts = (land.length >= 4 ? best : best.map((p, i) => p ?? sea[i])).filter(Boolean);
  const N = { grid, key, pts, seen: B?.grid === grid && B.pts.length === pts.length ? B.seen : pts.map(() => 0) };
  hidden(village, '_beat', N); return N;
}
const goTo = (ctx, e, x, y, max) => {
  const p = at(ctx.w, e), path = findPath(ctx.grid, Math.floor(p.x), Math.floor(p.y), x, y, { adjacent: true, maxNodes: max });
  ctx.w.get(e, 'Mover').path = path ?? []; return path != null;
};
// El tramo que sigue. Va para un lado o para el otro según el que lleva más tiempo sin que nadie lo mire.
function nextStep(ctx, e, job) {
  const { w, tick, village } = ctx, B = beatOf(ctx.grid, village), n = B.pts.length, p = at(w, e); if (!n) return false;
  if (job.i == null || job.n !== n) { let bd = 1e9; job.n = n; B.pts.forEach((q, i) => { const d = far(p, q); if (d < bd) { bd = d; job.i = i; } }); const L = (job.i + n - 1) % n, R = (job.i + 1) % n; job.way = B.seen[L] < B.seen[R] || (B.seen[L] === B.seen[R] && e % 2) ? -1 : 1; }
  else job.i = (job.i + job.way + n) % n;
  for (let t = 0; t < 5; t++, job.i = (job.i + job.way + n) % n) {
    if (tick < (B.shut?.[job.i] ?? 0)) continue;
    if (goTo(ctx, e, B.pts[job.i].x, B.pts[job.i].y, 5000)) return true;
    (B.shut ??= [])[job.i] = tick + TICKS_PER_DAY;                       // por ahí no se llega (un corral, un peñón): no insiste hasta mañana
  }
  return false;
}
function aroundHomes(ctx, e, job) {
  const { w, village, rng } = ctx, p = at(w, e), [cx, cy] = village.center;
  const L = [...w.query('Structure', 'Position')].filter(o => (w.get(o, 'Structure').village ?? 0) === (village.id ?? 0) && Math.hypot(at(w, o).x - cx, at(w, o).y - cy) < 26 && o !== job.last && far(p, at(w, o)) > 3);
  if (!L.length) return false;
  const o = job.last = L[Math.floor(rng() * L.length)], q = at(w, o); return goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), 4000);
}

// ---- lo que ve ----
export const spotted = (village, x, tick) => (village?._spotted?.get(x) ?? -1) > tick;
export const markSpotted = (village, X, tick) => { if (!village._spotted) hidden(village, '_spotted', new Map()); village._spotted.set(keyOf(X), tick + 300); hidden(village, '_hostiles', null); hidden(village, '_invaders', null); };   // lo usa también la torre (lookout.js)
function report(ctx, e, X, name) {                                        // ¡Alerta!: se despiertan los que lo oyen, y los guardias salen
  const { w, tick, village } = ctx, p = at(w, e), q = typeof X === 'number' ? at(w, X) : X, again = spotted(village, keyOf(X), tick); markSpotted(village, X, tick);
  village.threatUntil = Math.max(village.threatUntil ?? 0, tick + 2 * TICKS_PER_DAY);
  if (again || tick < (village._alertAt ?? 0)) return;
  hidden(village, '_alertAt', tick + 200); floatText(p.x, p.y - 1.2, '¡Alerta!', '#ff8a7a', 'human'); tally(ctx.grid, 'guardiaAvisa');
  for (const o of w.query('Soldier', 'Brain', 'Position')) if (townOf(w, o) === (village.id ?? 0) && far(at(w, o), p) < 30) {
    const b = w.get(o, 'Brain'); b.alertUntil = Math.max(b.alertUntil ?? 0, tick + 200); b.alertAt = [Math.floor(q.x), Math.floor(q.y)]; b.nextThink = Math.min(b.nextThink ?? tick, tick + 4);
  }
  log(village, tick, `${nameOf(w, e)}, que estaba de guardia, dio la alerta: ${name}`);
}
// Lo más cercano que no tendría que estar ahí.
function look(ctx, e) {
  const { w, grid, tick, village } = ctx, p = at(w, e), b = w.get(e, 'Brain'), lit = torchOf(w, e, ctx.clock.hour); let best = null, bd = SIGHT;
  const near = q => { const d = far(p, q); return d < bd && inTown(grid, village, q, REACH) ? d : null; };
  for (const o of w.query('Species', 'Brain', 'Health', 'Position')) {
    const person = w.has(o, 'Person'); if (!person && !BEASTS.has(idOf(w, o))) continue;
    const q = at(w, o), d = near(q); if (d == null) continue;
    const ob = w.get(o, 'Brain'); if (ob.asleep || ob.inside || !aliveX(w, o) || (ob.retreat && tick < ob.retreat.until) || (b.let?.x === o && tick < b.let.until)) continue;
    if (person ? !warWith(village, townOf(w, o)) || !(w.has(o, 'Soldier') || ob.job?.type === 'Raid' || ob.march?.what === 'raid') : lifeStage(w, o) === 'young') continue;
    if (perceives(w, e, o, lit ? d * 0.8 : d, q)) { bd = d; best = o; }
  }
  for (const o of w.query('Critter')) {
    const c = w.get(o, 'Critter'); if (!c || !PROWL.has(c.k) || c.young || c.under || c.s === 'sleep' || c.s === 'swim' || !aliveX(w, c)) continue;
    const d = near(c); if (d != null && d < (lit || !ctx.clock.isNight ? 9 : 6) && !(b.let?.x === c.e && tick < b.let.until)) { bd = d; best = c; }
  }
  return best;
}
// La fiera despierta que se le acerca a quien él acompaña. A la que está echada no la va a molestar.
const IDLE = /Rest|Bed|Nap|Sleep|Bask/;
export function nearWard(ctx, e, who, r = 8) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), c = at(w, who), p = at(w, e); let best = null, bd = r;
  for (const o of w.query('Species', 'Brain', 'Health', 'Position')) {
    if (!BEASTS.has(idOf(w, o))) continue;
    const q = at(w, o), d = far(c, q), B = w.get(o, 'Brain'); if (d >= bd || B.asleep || B.inside || IDLE.test(B.job?.type ?? '') || (B.retreat && tick < B.retreat.until) || !aliveX(w, o) || lifeStage(w, o) === 'young' || (b.let?.x === o && tick < b.let.until)) continue;
    if (perceives(w, e, o, far(p, q), q)) { bd = d; best = o; }
  }
  return best;
}
// Lo que siente el animal cuando le salen al paso: el miedo a la persona, más lo que suma cada grito (y el fuego, mucho), contra sus ganas de entrar.
function shy(ctx, e, X, job, fire) {
  const { w, tick } = ctx, big = typeof X === 'number', H = big ? w.get(X, 'Brain') : X, m = big ? mindOf(w, X) : null;
  const hunger = big ? w.get(X, 'Needs')?.hunger ?? 1 : X.vf ?? 1;
  job.push = (job.push ?? 0) + (fire ? 0.2 : 0.11);
  const nerve = 0.55 + 0.45 * (m?.bold ?? 0.6) + Math.max(0, 0.45 - hunger) * 0.9 + (H.protect ? 0.5 : 0);
  return fearFor(w, X, e, tick, 0) + job.push > nerve;
}
// Se va para el lado de afuera, aunque el guardia le haya salido desde afuera.
function sendAway(ctx, X, from, out) {
  const { w, grid, tick, village } = ctx, q = typeof X === 'number' ? at(w, X) : X, [cx, cy] = village.center;
  const a = Math.atan2(cy - q.y, cx - q.x), b = Math.atan2(from.y - q.y, from.x - q.x), ka = out ? 0.3 : 1, kb = out ? 1 : 0.5, ox = ka * Math.cos(a) + kb * Math.cos(b), oy = ka * Math.sin(a) + kb * Math.sin(b);   // out: lejos del pueblo importa más que se aparte de ellos
  if (typeof X === 'number') {
    const b = w.get(X, 'Brain'); b.retreat = { x: q.x + ox * 3, y: q.y + oy * 3, until: tick + 240 }; (b.cooldown ??= {}).Hunt = tick + 600; b.nextThink = tick;
    remember(b, 'danger', q.x, q.y, tick, 0.7, 'human'); return;         // se acuerda del lugar: por un tiempo no vuelve por ahí
  }
  X.prey = null; X.wrath = null; X.s = 'walk'; X.t = 160; const c = Math.atan2(-oy, -ox);
  for (const k of [0, 0.7, -0.7, 1.4, -1.4]) { const x = X.x + Math.cos(c + k) * 9, y = X.y + Math.sin(c + k) * 9; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y))) { X.tx = x; X.ty = y; break; } }
}
const turnTo = (p, q) => { p.dir = 'side'; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; };

// Le sale al paso, le grita y espera a ver qué hace. Lo usan la ronda y el que acompaña a otro afuera (Escort, en villager-jobs.js).
// ok(q): hasta dónde lo sigue. Cuando termina deja job.foe en null.
export function confront(ctx, e, job, ok, verb, tail) {
  const { w, grid, tick, rng, village } = ctx, mv = w.get(e, 'Mover'), p = at(w, e), b = w.get(e, 'Brain');
  const X = byKey(w, job.foe), kind = aliveX(w, X) ? aName(idOf(w, X)) : null, q = kind && (typeof X === 'number' ? at(w, X) : X), away = kind && typeof X === 'number' && w.get(X, 'Brain').retreat;
  if (!kind || away || tick - job.at > 500 || !ok(q)) { if (kind) b.let = { x: job.foe, until: tick + 250 }; job.foe = null; job.act = null; mv.run = false; job.left = 20; mv.path.length = 0; return 'RUNNING'; }
  const d = far(p, q); job.label = `${verb} ${kind}${tail}`;
  if (d > 4.5) {
    job.act = null;
    if (tick >= job.pathAt) { if (!goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), 2500)) { b.let = { x: job.foe, until: tick + 400 }; job.foe = null; return 'RUNNING'; } job.pathAt = tick + 12; }
    mv.run = d > 6; return 'RUNNING';
  }
  mv.path.length = 0; mv.run = false; turnTo(p, q); job.act = 'shake';
  if (typeof X === 'number' && !(w.get(X, 'Brain').job?.type === 'Hunt') && job.cries) turnTo(q, p);   // lo mira
  if (tick < job.next) return 'RUNNING';
  job.next = tick + 18 + Math.floor(rng() * 8); job.cries++; floatText(p.x, p.y - 1, '¡Fuera de acá!', '#ffe0a0', 'human');
  if (shy(ctx, e, X, job, torchOf(w, e, ctx.clock.hour))) {
    sendAway(ctx, X, p, job.type === 'Escort'); tally(grid, `guardiaEspanta:${idOf(w, X)}`); const s = w.get(e, 'Soldier'); if (s) s.xp += 2;
    if (tick - (village._shooAt ?? -1e9) > TICKS_PER_DAY / 2) log(village, tick, `${nameOf(w, e)} espantó a ${kind} ${job.type === 'Escort' ? `que se le acercó a ${nameOf(w, job.who)}` : 'en la frontera'}`); hidden(village, '_shooAt', tick);
    b.let = { x: job.foe, until: tick + 250 }; job.foe = null; job.act = null; job.left = 40;   // se queda mirando cómo se va
  } else if (job.cries >= 6) { if (typeof X === 'number' && inTown(grid, village, q, REACH)) report(ctx, e, X, `${kind} no se quiere ir`); b.let = { x: job.foe, until: tick + 300 }; job.foe = null; job.act = null; b.nextThink = tick; tally(grid, `guardiaNoPuede:${idOf(w, X)}`); }
  return 'RUNNING';
}

export const WATCH_JOBS = {
  Watch: {
    label: 'De guardia',
    start(ctx, e, job) {
      const { w, village, clock, tick } = ctx, others = mates(w, e, village?.id ?? 0, tick).map(o => w.get(o, 'Brain').job).filter(j => j?.type === 'Watch');
      job.edge = !others.some(j => j.edge) || (others.some(j => !j.edge)); job.dark = clock.isNight; job.left = 0; job.legs = 0;
      job.ok = job.edge ? nextStep(ctx, e, job) || !(job.edge = false) && aroundHomes(ctx, e, job) : aroundHomes(ctx, e, job);
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, village } = ctx, mv = w.get(e, 'Mover'), p = at(w, e), b = w.get(e, 'Brain');
      if (!job.ok || !village?.center) return 'FAIL';
      const night = ctx.clock.isNight;
      if (job.foe == null && (tick + e) % 8 === 0) {
        const X = look(ctx, e);
        if (X != null && typeof X === 'number' && w.has(X, 'Person')) { report(ctx, e, X, 'viene gente armada del reino enemigo'); b.nextThink = tick; }
        else if (X != null) { job.foe = keyOf(X); job.push = 0; job.cries = 0; job.next = 0; job.at = tick; job.pathAt = 0; tally(grid, `guardiaVe:${idOf(w, X)}`); }
      }
      if (job.foe != null) return confront(ctx, e, job, q => inTown(grid, village, q, REACH + 2), 'Le sale al paso a', ' para que no entre');
      job.label = job.edge ? `${night ? 'De guardia: recorre' : 'Recorriendo'} la frontera${night ? ' con la antorcha' : ''}` : `${night ? 'De guardia entre las casas' : 'Cuidando el pueblo'}`;
      if (mv.path.length) return 'RUNNING';
      if (job.left-- > 0) { if (job.left % 25 === 0) { p.dir = 'side'; p.face = -(p.face ?? 1); } return 'RUNNING'; }   // se para y mira para los dos lados
      if (job.edge && job.i != null) { const B = beatOf(grid, village); if (B.pts.length === job.n) B.seen[job.i] = tick; }
      if (++job.legs > (job.edge ? STEPS : 12)) { (b.cooldown ??= {}).Watch = tick + (night ? 80 : 4 * HOUR); return 'DONE'; }   // dio la vuelta: de día, un rato para sus cosas
      job.left = Math.round((night ? 14 : 10) + rng() * 20);
      return (job.edge ? nextStep(ctx, e, job) : aroundHomes(ctx, e, job)) ? 'RUNNING' : 'FAIL';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};
export function watchThought(w, e) {
  const b = w.get(e, 'Brain'), j = b?.job; if (j?.type !== 'Watch') return null;
  if (j.foe != null) { const X = byKey(w, j.foe); if (aliveX(w, X)) return `¡Fuera de acá, ${aName(idOf(w, X)).replace(/^una? /, '')}! Al pueblo no entrás.`; }
  return b.watch?.turn === 'night' ? 'Mientras los demás duermen, yo cuido.' : 'Camino la frontera, a ver si anda algo raro.';
}
