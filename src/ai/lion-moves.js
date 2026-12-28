// Cómo pelea y cómo agarra a su presa el león; cómo se prenden de la suya el lobo y el oso, cada uno a su manera, está en WAY (San Diego Zoo Wildlife Alliance; African Lion & Environmental Research Trust).
// Lo que se ve lo dibuja render/lion-acts.js, que lee lo que queda anotado en la tarea:
//   job.move  el golpe que prepara ('swat' manotazo, 'snap' tarascón, 'clinch' los dos parados y agarrados) o cómo tiene a la presa
//             ('pounce' le salta, 'cling' prendido del anca, 'choke' de la garganta, 'throat' se la aprieta ya caída)
//   job.next  cuándo llega ese golpe · job.hitAt y job.did  cuándo llegó el último y cuál fue
// Quien se prende de la presa va con ella: lo lleva Mover.on, y a ella la frena Mover.clung (systems/movement.js).
import { openWay } from '../world/height.js';
import { halfLong } from '../world/bodies-apart.js';
import { FEET } from '../world/solid.js';
import { lifeStage } from '../entities/spawn.js';
import { burst } from '../core/fx.js';
import { mindOf } from './mind.js';
import { count } from './ethology.js';
import { closeIn, muzzleOf } from './reach.js';

const at = (w, e) => w.get(e, 'Position');
const LEAP = 3, HOLD = 45, BIG = 0.29;                                      // ticks que dura el salto; ticks que aprieta la garganta; desde qué medio largo la presa es grande

// ---- entre leones ----
export const PREPARE = 9;                                                 // con cuánta anticipación, en ticks, se ve venir el golpe
// Elige el golpe que sigue. El valiente se agarra más; para agarrarse hacen falta dos, así que los dos quedan con el mismo golpe a la misma hora.
export function pickMove(ctx, e, foe, job) {
  const { w, tick, rng } = ctx, bold = mindOf(w, e).bold, o = w.get(foe, 'Brain').job, r = rng();
  const ready = o?.type === 'LionDuel' && o.foe === e && o.stage === 'fight' && o.move !== 'clinch' && o.next - tick > PREPARE && tick - (o.hitAt ?? -99) > 6;
  if (ready && job.did && job.did !== 'clinch' && r < 0.2 + 0.25 * bold) { job.move = o.move = 'clinch'; o.next = job.next; return; }
  job.move = r > 0.72 ? 'snap' : 'swat';
}
// Para el manotazo se paran un poco más lejos que para agarrarse.
export const gapFor = (job, tick) => (job.move === 'clinch' && job.next - tick < PREPARE + 3 ? 0.08 : 0.5);

// ---- con la presa ----
// Cómo la agarra cada uno. air: con qué entra · small: lo que le hace a la chica · far: a qué distancia queda · drag: cuánto puede correr la presa con uno
// encima y con dos · slip: qué tan fácil se le zafa. El lobo muerde de atrás, arriba de las patas, o del hocico, y se deja arrastrar: frena poco cada uno,
// por eso cazan juntos; a las medianas les va a la garganta. El oso le echa una mano por encima, la sujeta con la otra y le muerde la nuca.
// (en.wikipedia.org/wiki/Hunting_behavior_of_gray_wolves; Arctic 31-4: osos cazando caribúes.)
const WAY = {
  lion: { air: 'pounce', high: 0.3, small: 'swat', far: 0.4, hold: front => (front ? 'choke' : 'cling'), drag: [0.42, 0.2], slip: 0.2, say: 'Le salta encima', tag: 'leonSeAgarra', free: 'seZafaDelLeon' },
  wolf: { air: 'spring', high: 0.07, small: 'nip', far: 0.42, hold: (front, half) => (!front ? 'haunch' : half < 0.36 ? 'gullet' : 'nose'), drag: [0.75, 0.5], slip: 0.42, say: 'Se le prende con los dientes', tag: 'loboSePrende', free: 'seZafaDelLobo' },
  bear: { air: 'spring', high: 0.05, small: 'maul', far: 0.36, hold: () => 'pin', drag: [0.55, 0.4], slip: 0.2, say: 'Le echa las manos encima', tag: 'osoAgarra', free: 'seZafaDelOso' },
};
export const holder = (w, e) => WAY[w.get(e, 'Species')?.id] ?? null;
const holders = (w, t, e) => { const out = []; for (const o of w.query('Species', 'Brain')) { if (o === e) continue; const j = w.get(o, 'Brain').job; if (j?.grab && !j.grab.small && j.target === t) out.push(j.grab); } return out; };
const canStand = (grid, q, x, y) => grid.inside(Math.floor(x), Math.floor(y)) && grid.passable(Math.floor(x), Math.floor(y), false) && openWay(grid, q.x, q.y + FEET, x, y + FEET);
export function letGo(ctx, e, job) { const m = ctx.w.get(e, 'Mover'); if (m) m.on = null; job.grab = null; job.pz = 0; if (!(job.move === 'swat' || job.move === 'nip' || job.move === 'maul')) job.move = null; }
// A la presa grande le salta encima y se queda prendido. Hay lugar para dos leones, uno de cada lado: el de atrás del anca y el de adelante de la
// garganta. Devuelve true mientras está en el aire; prendido, muerde como siempre.
export function grab(ctx, e, t, job) {
  const { w, grid, tick } = ctx, K = holder(w, e), p = at(w, e), q = at(w, t), m = w.get(e, 'Mover'), tm = w.get(t, 'Mover');
  let g = job.grab;
  if (!g) {
    if (tick < (job.loose ?? 0) || !tm || w.has(t, 'Person') || lifeStage(w, e) === 'young') return false;
    const small = halfLong(w, t) < BIG; if (small && tick < job.nextBite - LEAP) return false;
    const L = small ? 0.62 : halfLong(w, t) + K.far, busy = holders(w, t, e), side = p.x < q.x ? -1 : 1, s = [side, -side].find(k => !busy.some(o => o.side === k) && canStand(grid, q, q.x + k * L, q.y));
    if (!s || (s !== side && Math.abs(p.x - q.x) > 0.5)) return false;     // ese costado ya es de otra
    g = job.grab = { side: s, L, small, at: tick, fx: p.x - q.x, fy: p.y - q.y }; if (!small) count(grid, K.tag);
  }
  const u = Math.min(1, (tick - g.at + 1) / LEAP), dx = g.fx + (g.side * g.L - g.fx) * u, dy = g.fy + (0.05 - g.fy) * u;
  if (Math.hypot(p.x - q.x, p.y - q.y) > 1.9 || !canStand(grid, q, q.x + dx, q.y + dy)) { const n = g.small ? 0 : 12; letGo(ctx, e, job); job.loose = tick + n; return false; }
  m.path.length = 0; m.run = false; m.on = { e: t, dx, dy, until: tick + 2 }; p.face = -g.side;
  if (u < 1) { job.move = K.air; job.pz = Math.sin(Math.PI * u) * K.high; job.label = K.say; return true; }
  if (job.pz) { job.pz = 0; burst(q.x, q.y, 'dust', ctx.rng); }
  if (g.small) { job.move = K.small; return false; }                      // a la chica le cae al lado: un manotazo o un tarascón
  const front = (q.face ?? 1) === g.side; job.move = K.hold(front, halfLong(w, t));
  tm.clung = tick; tm.drag = K.drag[holders(w, t, e).length ? 1 : 0];        // con uno encima corre mucho menos
  return false;
}
// Después de cada mordisco, la presa se sacude: la que todavía está entera a veces se zafa.
export function shaken(ctx, e, t, job, h) {
  if (!job.grab || h.hp <= 0) return false;
  if (job.grab.small) { letGo(ctx, e, job); job.loose = ctx.tick + 5; return false; }
  const K = holder(ctx.w, e), n = 1 + holders(ctx.w, t, e).length; if (ctx.rng() >= K.slip * (h.hp / h.max) * (halfLong(ctx.w, t) / 0.4) / n) return false;
  letGo(ctx, e, job); job.loose = ctx.tick + 14; job.nextBite = ctx.tick + 14; ctx.w.get(e, 'Brain').reel = ctx.tick; count(ctx.grid, K.free);
  return true;
}
// Ya cayó: el que la bajó le aprieta la garganta un rato antes de comer. Devuelve true mientras tanto.
export function throttle(ctx, e, t, job) {
  if (!job.felled) return false;
  const { w, tick } = ctx, q = at(w, t), half = halfLong(w, t);
  if (half < BIG || tick > job.felled + HOLD * 3) { job.felled = 0; return false; }
  const p = at(w, e), m = w.get(e, 'Mover'), f = q.face ?? 1, X = half * 0.62, far = X + muzzleOf(w, e); let r;
  // Da la vuelta por atrás hasta quedar del lado de la cabeza: así no tapa el cuerpo ni lo pisa. Si ahí no hay lugar, desde donde esté.
  job.round ??= canStand(ctx.grid, q, q.x + f * far, q.y) ? { fx: p.x - q.x, fy: p.y - q.y, at: tick, n: 4 + Math.round(Math.abs(p.x - q.x - f * far) * 9) } : 0;
  if (job.round) {
    const g = job.round, u = Math.min(1, (tick - g.at + 1) / g.n), dx = g.fx + (f * far - g.fx) * u, dy = g.fy + (0.06 - g.fy) * u - Math.sin(Math.PI * u) * Math.min(0.4, g.n * 0.03);
    m.path.length = 0; m.on = { e: t, dx, dy, until: tick + 2 }; p.face = u < 1 && Math.abs(f * far - g.fx) > 0.3 ? Math.sign(f * far - g.fx) : -f; r = u < 1 ? 'going' : 'there';
  } else r = closeIn(ctx, e, { x: q.x + f * X, y: q.y + FEET, r: 0.02 }, job);
  job.label = 'Le aprieta la garganta hasta que no se mueve más'; job.move = r === 'there' ? 'throat' : job.round ? 'round' : null;
  if (r === 'there') job.press = (job.press ?? 0) + 1;
  if (r === 'no' || job.press > HOLD) { job.felled = 0; job.near = null; job.move = null; job.round = null; job.press = 0; m.on = null; return false; }
  return true;
}
export const isLion = (w, e) => w.get(e, 'Species')?.id === 'lion';
