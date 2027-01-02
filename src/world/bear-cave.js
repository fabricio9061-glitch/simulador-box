// Los osos y las cuevas de piedra. No todos cavan: donde hay roca, los osos pardos de verdad usan muchísimo las cuevas (en el
// Velebit, Croacia, 77 de cada 100 oseras son cuevas; en el Trentino, Italia, 19 de 21 eran huecos naturales). Cada oso compara
// lo que conoce y elige:
// · A favor de la cueva: no hay que cavarla y no se hunde. En contra: puede quedar lejos, ser fría (una boca ancha deja entrar el
//   viento), tener la entrada muy angosta para él, estar cerca de la gente o ya tener dueño. Desde afuera no sabe cómo es:
//   tiene que ir, olerla y meterse. El que nació en una cueva las prefiere; y cada uno tiene su gusto.
// · Adentro sigue todo igual que en la osera cavada: hace la cama, duerme, la osa pare. Los murciélagos quedan colgados arriba.
// · Si ya es de otro, lo huele. Mide al dueño contra sus ganas de quedarse (el valiente, el que no tiene otra opción o el que está
//   por parir se animan más) y se va o lo desafía. Casi siempre alcanza con pararse en dos patas y rugir: el más chico se
//   va. Si están parejos y ninguno afloja, se pelean a zarpazos y mordiscos. Cada uno decide, golpe a golpe, si sigue; el que se
//   va, se va herido, y si ninguno larga la cueva, uno muere. La madre con oseznos adentro no afloja.
//   (Los osos grandes a veces matan a otro en su osera: está registrado en osos polares, Amstrup y otros, 2006.)
// Una cueva usada por osos es una osera más de grid.bearDens, con `cave`: el número de la cueva en grid.caves.
import { pickBoth, landed, armsLength, hugging, HUG } from '../ai/fight-moves.js?v=907';
import { forceOf } from './mettle.js?v=907';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { floatText, burst } from '../core/fx.js';
import { findPath } from '../ai/pathfinding.js';
import { tileOf } from '../ai/senses.js';
import { mindOf, dangerAt } from '../ai/mind.js';
import { view, remember1v1 } from '../ai/rank.js';
import { senescence } from '../ai/vitality.js';
import { count } from '../ai/ethology.js';
import { YEAR } from '../core/calendar.js?v=907';
import { caveForm } from './caves.js';
import { denById, insideDen } from './bear-den.js';

const REACH = 34, HIT = 24, TALK = 150;   // hasta dónde conoce; vida por zarpazo; cuánto se miden antes de pelear
export const caveId = k => `c${k}`;
export const caveDen = (grid, k) => denById(grid, caveId(k));
const nameOf = o => o.name.replace(/^./, c => c.toLowerCase());
const fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const alive = (w, e) => e != null && w.has(e, 'Health') && w.get(e, 'Health').hp > 0;
const sizeOf = (w, e) => w.get(e, 'Genes')?.size ?? 1;
const note = (o, tick, txt) => { (o.log ??= []).unshift({ t: tick, txt }); if (o.log.length > 6) o.log.length = 6; };
const cubsIn = (w, e, o) => insideDen(w, o.id).some(c => w.get(c, 'Brain').cub && w.get(c, 'Family')?.mother === e);

export const fitsCave = (w, grid, e, k) => sizeOf(w, e) <= caveForm(grid, k).room;
// La madre, el hijo o el hermano: a esos no les pelea la cueva.
function family(w, a, b) {
  const A = w.get(a, 'Family'), B = w.get(b, 'Family');
  return A?.mother === b || B?.mother === a || (A?.mother != null && A.mother === B?.mother);
}

// ---------------- cuánto le conviene ----------------
// Cuánto le gusta la cueva k, con lo que sabe (null: no la tiene en cuenta).
export function caveWorth(ctx, e, k) {
  const { w, grid, tick } = ctx, c = grid.caves?.[k], b = w.get(e, 'Brain'), p = w.get(e, 'Position');
  if (!c) return null;
  const d = Math.min(Math.hypot(c.x - p.x, c.y - p.y), b.home ? Math.hypot(c.x - b.home[0], c.y - b.home[1]) + 6 : 1e9);
  if (d > REACH) return null;
  const no = b.caveNo?.[k];
  if (no && (no.why === 'angosta' || tick - no.at < YEAR * 0.7)) return null;
  for (const f of w.query('Structure')) if (w.get(f, 'Structure').cave === k) return null;   // ahí vive gente (cave-art.js)
  const known = b.caves?.includes(k), m = mindOf(w, e);
  let s = 0.7 + 1.4 * (known ? caveForm(grid, k).warm : 0.7) - d * 0.035 + (hash(e, 23, 11) - 0.5) * 1.1;
  s += b.born === 'cueva' ? 0.5 : b.born === 'cavada' ? -0.3 : 0;
  s -= dangerAt(b, c.x, c.y) * 2 + 0.4 * m.nervous * ((c.food ?? 0) > 0 ? 1 : 0);   // muchos murciélagos: ruido
  if (b.lastCave === k) s += 0.5;                                        // la conoce: ya durmió ahí
  for (const f of w.query('Structure', 'Position')) { const q = w.get(f, 'Position'); if (Math.hypot(q.x - c.x, q.y - c.y) < 13) { s -= 1.5; break; } }
  return s;
}
export function bestCave(ctx, e) {
  let best = null;
  (ctx.grid.caves ?? []).forEach((c, k) => { const s = caveWorth(ctx, e, k); if (s != null && (!best || s > best.s)) best = { k, s }; });
  return best;
}
// Cueva o cavar: digS es lo que le gusta el mejor lugar que encontró para cavar (null: ninguno), old si es una osera
// abandonada, que ya está casi hecha. Cavar cuesta: más al que no le gusta moverse.
export function chooseDen(ctx, e, digS, old) {
  const c = bestCave(ctx, e), m = mindOf(ctx.w, e);
  const dig = digS == null ? -1 : digS - (old ? 0.2 : 0.9 + 0.6 * (1 - m.active));
  return c && c.s > dig ? { k: c.k, s: c.s, dig, at: ctx.tick } : { k: null, s: c?.s ?? null, dig, at: ctx.tick };
}

// ---------------- medirse y pelear ----------------
// Lo que impone: tamaño, salud, edad, reservas. La madre con los suyos adentro vale por más.
export function might(w, e, o) {
  const h = w.get(e, 'Health'), n = w.get(e, 'Needs');
  return sizeOf(w, e) * forceOf(w, e) * (0.45 + 0.55 * h.hp / h.max) * (1 - 0.4 * senescence(w, e)) * (0.9 + 0.2 * (n.fat ?? 0)) * (fem(w, e) ? 0.92 : 1.05) * (o && cubsIn(w, e, o) ? 1.35 : 1);
}
// Las ganas de pelear por la cueva: carácter, lo que vale para él, cómo ve al otro y cómo le fue antes con ese oso.
const nerve = (w, e, foe, ratio, value, tick) => 0.5 * mindOf(w, e).bold + 0.5 * value + (ratio - 1) * 1.6 + 0.4 * view(w.get(e, 'Brain').dom, foe, tick);
const refuse = (b, k, why, tick) => { (b.caveNo ??= {})[k] = { why, at: tick }; b.denPlan = null; };
const letGo = (w, e, o) => { const b = w.get(e, 'Brain'); if (b.osera === o.id) b.osera = null; };

// Se la ocuparon mientras no estaba: recién se entera cuando vuelve y lo huele. Entonces decide si se la pelea.
export function squatter(ctx, e, own) {
  const { w, tick } = ctx, b = w.get(e, 'Brain');
  if (own?.cave == null || own.owner == null || own.owner === e || !alive(w, own.owner)) return false;
  if (dist(ctx, e, own) > 5) return false;                                // todavía no lo sabe
  const p = w.get(e, 'Position');
  floatText(p.x, p.y - 1.4, '¡Hay otro oso en su cueva!', '#ffd890'); count(ctx.grid, 'cuevaVuelve');
  b.osera = null; b.denPlan = { k: own.cave, s: 2, dig: 0.4, at: tick };
  return true;
}

function claim(ctx, e, k, how) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), c = grid.caves[k], she = fem(w, e);
  let o = caveDen(grid, k);
  if (!o) { o = { id: caveId(k), cave: k, x: c.x, y: c.y, name: c.name, prog: 1, dmg: 0, bed: 0, owner: null, dug: tick, used: tick, births: 0, log: [], told: 1 }; (grid.bearDens ??= []).push(o); }
  o.owner = e; o.used = tick; b.osera = o.id; b.lastCave = k; b.denPlan = null; b.home = [o.x, o.y];
  if (b.caveNo) delete b.caveNo[k];
  if (how) { note(o, tick, `${she ? 'Una osa' : 'Un oso'} ${how}`); }
  count(grid, 'cuevaElige');
  return o;
}

// Un desafío: los dos quedan frente a frente delante de la boca. Lo lleva el que desafía (job BearDuel, lead).
function challenge(ctx, e, foe, o, value) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), fb = w.get(foe, 'Brain'), id = o.id;
  const side = w.get(e, 'Position').x < o.x + 0.5 ? -1 : 1;
  b.duel = { foe, den: id, lead: true, side, until: tick + 1500, stage: 'come', value };
  fb.duel = { foe: e, den: id, side: -side, until: tick + 1500 };
  fb.nextThink = tick;
  count(ctx.grid, 'cuevaDesafio');
  if (fb.inDen && fb.asleep) floatText(o.x + 0.5, o.y - 0.8, '¡Lo despertaron!', '#ffd890');
}
const over = (w, a, f) => { for (const x of [a, f]) if (w.has(x, 'Brain')) { const b = w.get(x, 'Brain'); b.duel = null; b.nextThink = 0; } };
// Uno afloja (o cae): la cueva es del otro.
function settle(ctx, win, lose, o, how, tellFight) {
  const { w, grid, tick } = ctx, dead = !alive(w, lose), lb = w.get(lose, 'Brain'), wb = w.get(win, 'Brain'), k = o.cave, was = o.owner === win;
  letGo(w, lose, o); refuse(lb, k, 'perdió', tick); lb.duel = null; lb.nextThink = tick;
  const q = w.get(lose, 'Position'), p = w.get(win, 'Position');
  if (!dead) { lb.retreat = { x: o.x, y: o.y, until: tick + 260 }; floatText(q.x, q.y - 1.4, tellFight ? 'Se va herido' : 'Afloja y se va', '#c8c8c8'); }
  else floatText(q.x, q.y - 1.4, '¡Murió peleando!', '#ff9a80');
  remember1v1(wb, win, lb, lose, tick);
  if (!was) claim(ctx, win, k, null);
  wb.duel = null; wb.nextThink = tick;
  floatText(p.x, p.y - 1.5, was ? '¡La defendió!' : '¡Es su cueva!', '#f2c94c');
  const W = fem(w, win) ? 'una osa' : 'un oso', L = fem(w, lose) ? (fem(w, win) ? 'otra osa' : 'una osa') : fem(w, win) ? 'un oso' : 'otro oso';
  note(o, tick, dead ? `${W[0].toUpperCase() + W.slice(1)} mató a ${L} peleando por ella` : was ? `${W[0].toUpperCase() + W.slice(1)} la defendió de ${L} ${how}` : `${W[0].toUpperCase() + W.slice(1)} se la ganó a ${L} ${how}`);
  if (tellFight) o.say = dead ? `Dos osos pelearon por la ${nameOf(o)} y uno murió` : `Dos osos pelearon por la ${nameOf(o)}: ${was ? 'la defendió su dueño' : 'cambió de dueño'}`;
  count(grid, dead ? 'cuevaMuerte' : tellFight ? 'cuevaPelea' : 'cuevaCede');
}

const goTo = (ctx, e, x, y, opts) => { const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, opts); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const dist = (ctx, e, o) => { const p = ctx.w.get(e, 'Position'); return Math.hypot(o.x + 0.5 - p.x, o.y + 0.5 - p.y); };
const ease = (p, x, y, v = 0.045) => { p.x += clamp(x - p.x, -v, v); p.y += clamp(y - p.y, -v, v); };

export const duelOn = (w, e, tick) => { const b = w.get(e, 'Brain'), d = b.duel; if (!d) return false; if (tick < d.until && alive(w, d.foe) && w.get(d.foe, 'Brain').duel?.foe === e) return true; b.duel = null; return false; };

export const CAVE_JOBS = {
  // Va a ver la cueva, la huele, se mete y decide.
  BearCave: {
    label: 'Va a ver una cueva',
    start(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain'), k = b.denPlan?.k, c = ctx.grid.caves?.[k];
      job.k = k; job.t = 0; job.phase = 'go'; job.ok = !!c && goTo(ctx, e, c.x, c.y, { maxNodes: 7000 });
      if (c) job.label = `Va a ver la ${nameOf(c)}`;
      if (c && !job.ok) refuse(b, k, 'lejos', ctx.tick);
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, c = grid.caves?.[job.k], b = w.get(e, 'Brain'), p = w.get(e, 'Position'), k = job.k;
      if (!c || dist(ctx, e, c) > 1.8) return 'FAIL';
      const o = caveDen(grid, k), own = o?.owner, foe = own != null && own !== e && alive(w, own) && w.get(own, 'Brain').osera === o.id ? own : null;
      if (job.phase === 'go') { job.phase = 'sniff'; job.label = `Huele la entrada de la ${nameOf(c)}`; }
      if (job.phase === 'sniff') {
        if (foe != null && duelOn(w, foe, tick)) { job.label = 'Mira de lejos cómo se pelean por la cueva'; if ((job.wait = (job.wait ?? 0) + 1) < 700) { ease(p, c.x + 3, c.y + 2.5); p.face = -1; return 'RUNNING'; } refuse(b, k, 'dueño', tick); return 'DONE'; }
        ease(p, c.x + 0.5 + 0.4 * (job.side ??= rng() < 0.5 ? -1 : 1), c.y + 1.35); p.face = -job.side;
        if (++job.t < 80) return 'RUNNING';
        if (foe == null) { job.phase = 'in'; job.t = 0; if (!fitsCave(w, grid, e, k)) { refuse(b, k, 'angosta', tick); floatText(p.x, p.y - 1.4, 'Muy angosta: no entra', '#d8d0c0'); count(grid, 'cuevaAngosta'); return 'DONE'; } job.label = `Revisa la ${nameOf(c)} por adentro`; }
        else {                                                             // huele a otro oso
          if (family(w, e, foe)) { refuse(b, k, 'familia', tick); return 'DONE'; }
          if (!fitsCave(w, grid, e, k)) { refuse(b, k, 'angosta', tick); return 'DONE'; }
          const seen = might(w, e) / might(w, foe, o) * (0.88 + 0.24 * rng());
          const value = clamp(((caveWorth(ctx, e, k) ?? 1) - (b.denPlan?.dig ?? 0)) / 2, 0, 1);
          const home = w.get(foe, 'Brain').den === o.id || dist(ctx, foe, o) < 12;
          if (nerve(w, e, foe, seen, value, tick) < (home ? 0.46 : 0.42)) {
            refuse(b, k, 'dueño', tick); floatText(p.x, p.y - 1.4, 'Huele a otro oso: se va', '#c8c8c8'); count(grid, 'cuevaRespeta'); return 'DONE';
          }
          if (home) { challenge(ctx, e, foe, o, value); return 'DONE'; }
          floatText(p.x, p.y - 1.4, 'El dueño no está: se la queda', '#f2c94c'); claim(ctx, e, k, 'se metió mientras el dueño no estaba'); return 'DONE';
        }
      }
      b.inDen = true; b.den = caveId(k); p.x = c.x + 0.5; p.y = c.y + 0.7;
      if (++job.t < 90) return 'RUNNING';
      if (!(b.caves ??= []).includes(k)) b.caves.push(k);
      const s = caveWorth(ctx, e, k) ?? 0;                                 // ahora sabe cómo es de verdad
      if (s < (b.denPlan?.dig ?? 0)) { refuse(b, k, 'fría', tick); floatText(c.x + 0.5, c.y - 0.8, 'Muy fría: mejor cavar', '#d8d0c0'); count(grid, 'cuevaFria'); return 'DONE'; }
      claim(ctx, e, k, 'la eligió para vivir').news = 1;
      floatText(c.x + 0.5, c.y - 0.8, '¡Esta le gusta!', '#f0d8b0');
      return 'DONE';
    },
    end(ctx, e) { const b = ctx.w.get(e, 'Brain'); b.inDen = false; b.den = null; },
  },
  // Frente a frente por la cueva. El que desafió lleva la pelea; el dueño sale, le hace frente y decide lo suyo.
  BearDuel: {
    label: 'Frente a otro oso, por la cueva',
    start(ctx, e, job) {
      const { w, grid } = ctx, d = w.get(e, 'Brain').duel, o = denById(grid, d?.den);
      job.ok = !!o; job.stage = 'come'; job.t = 0; if (!o) return;
      const b = w.get(e, 'Brain'); b.asleep = false; w.get(e, 'Mover').path.length = 0;
      if (dist(ctx, e, o) > 2.2) { job.ok = goTo(ctx, e, o.x, o.y, { maxNodes: 3000 }); w.get(e, 'Mover').run = !d.lead; }
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), d = b.duel, o = denById(grid, d?.den);
      if (!job.ok || !o || !duelOn(w, e, tick)) return 'FAIL';
      const p = w.get(e, 'Position'), foe = d.foe, fb = w.get(foe, 'Brain');
      if (walking(ctx, e)) return 'RUNNING';
      if (dist(ctx, e, o) > 3) return 'FAIL';
      const L = d.lead ? d : fb.duel, gap = L.stage === 'fight' ? (hugging(L, tick) ? HUG : armsLength(w, e, foe) / 2 + 0.08) : 1.05;
      ease(p, o.x + 0.5 + d.side * gap, o.y + 1.45, L.stage === 'fight' ? 0.06 : 0.04); p.face = -d.side;
      job.stage = L.stage; job.t++; job.foe = foe; job.next = L.next; job.move = L.mv?.[d.lead ? 0 : 1];
      if (L.hitAt) landed(job, L.hitAt, L.did[d.lead ? 0 : 1], L.by === e);   // con qué pegó cada uno (ai/fight-moves.js)
      job.up = L.stage === 'fight' ? (tick + (d.lead ? 0 : 35)) % 70 < 38 : L.stage === 'face' && (tick + (d.lead ? 0 : 60)) % 120 < 60;   // se para en dos patas para verse más grande
      job.label = L.stage === 'fight' ? '¡Pelea por la cueva!' : d.lead ? 'Le ruge al dueño de la cueva' : 'Le hace frente al que quiere su cueva';
      if (!d.lead) return 'RUNNING';
      const fp = w.get(foe, 'Position');
      if (d.stage === 'come') {                                            // espera a que el otro salga
        if (fb.job?.type === 'BearDuel' && fb.job.ok && Math.hypot(fp.x - (o.x + 0.5), fp.y - (o.y + 1.45)) < 1.7) { d.stage = 'face'; d.t = 0; }
        return 'RUNNING';
      }
      const mine = might(w, e, o), theirs = might(w, foe, o), mom = cubsIn(w, foe, o), bh = w.get(e, 'Health'), fh = w.get(foe, 'Health');
      if (d.stage === 'face') {
        if (d.t === 5) floatText(p.x, p.y - 1.5, '¡Grrr!', '#ffd890'); if (d.t === 60) floatText(fp.x, fp.y - 1.5, '¡GRAAA!', '#ffb070');
        if (++d.t < TALK) return 'RUNNING';
        const r = mine / theirs, na = nerve(w, e, foe, r * (0.94 + 0.12 * rng()), d.value, tick), nf = nerve(w, foe, e, 1 / r * (0.94 + 0.12 * rng()), 0.85, tick) + (mom ? 1 : 0);   // de cerca se ven bien; el dueño juega en su casa
        if (na < 0.48 && na <= nf) { settle(ctx, foe, e, o, 'sin llegar a pelear'); return 'DONE'; }
        if (nf < 0.48) { settle(ctx, e, foe, o, 'sin llegar a pelear'); return 'DONE'; }
        d.stage = 'fight'; d.t = 0; d.next = tick + 40; d.mv = pickBoth(ctx, e, foe); floatText(o.x + 0.5, o.y - 0.2, '¡Se pelean!', '#ff9a80');
        return 'RUNNING';
      }
      if (tick < d.next) return 'RUNNING';
      d.next = tick + 26 + Math.floor(rng() * 16);
      const hitE = rng() < theirs / (mine + theirs), [vic, hv, att] = hitE ? [e, bh, foe] : [foe, fh, e], q = w.get(vic, 'Position');   // el más fuerte pega más seguido
      d.hitAt = tick; d.by = att; d.did = d.mv ?? ['maul', 'maul']; d.mv = pickBoth(ctx, e, foe); w.get(vic, 'Brain').reel = tick;
      const crit = rng() < 0.08;                                           // un mordisco en el cuello
      hv.hp -= HIT * sizeOf(w, att) * (0.5 + 0.8 * rng()) * (crit ? 2 : 1); hv.cause = 'otro oso';
      burst(q.x, q.y - 0.5, 'dust', rng); if (rng() < 0.6) floatText(q.x, q.y - 1.3, crit ? '¡Lo mordió en el cuello!' : ['¡Zas!', '¡Ñam!', '¡Zarpazo!'][Math.floor(rng() * 3)], '#ffb070');
      for (const x of [e, foe]) { const n = w.get(x, 'Needs'); n.energy = Math.max(0.1, n.energy - 0.01); }
      const [win, lose] = hitE ? [foe, e] : [e, foe];
      if (hv.hp <= 0) { settle(ctx, win, lose, o, '', true); return 'DONE'; }
      // ¿Sigue? Cada uno aguanta según su carácter y lo que se juega: el valiente que no tiene otra casa aguanta casi hasta el final.
      const m = mindOf(w, vic), stake = vic === e ? d.value : 0.85;
      const lim = vic === foe && mom ? 0 : 0.84 - 0.42 * m.bold - 0.3 * stake;
      if (hv.hp / hv.max < lim) { settle(ctx, win, lose, o, 'a zarpazos', true); return 'DONE'; }
      return 'RUNNING';
    },
    end(ctx, e, job) {
      const { w } = ctx; w.get(e, 'Mover').run = false;
      const b = w.get(e, 'Brain'), d = b.duel;
      if (d) over(w, e, d.foe);                                            // se cortó (un fuego, uno que se fue): cada cual a lo suyo
    },
  },
};

// ---------------- lo que piensa, la ficha ----------------
const WHY = { angosta: 'no entro', fría: 'es muy fría', dueño: 'ya tiene dueño', perdió: 'me la ganó otro', lejos: 'no hay cómo llegar', familia: 'es de mi familia' };
export function caveThought(w, grid, e) {
  const b = w.get(e, 'Brain'), j = b.job, k = b.denPlan?.k, d = b.duel;
  if (j?.type === 'BearDuel') return j.stage === 'fight' ? (d?.lead ? '¡No la suelto! ¡Esta cueva va a ser mía!' : '¡Fuera de mi cueva!') : d?.lead ? 'Me paro bien alto y le rujo: a ver si me deja la cueva sin pelear.' : 'Quiere mi cueva. Que vea lo grande que soy.';
  if (j?.type === 'BearCave') return j.phase === 'in' ? '¿Entrará viento? ¿Me podré dar vuelta? La reviso antes de decidir.' : j.phase === 'sniff' ? '¿Vivirá alguien acá? Huelo la entrada antes de meterme.' : `Una cueva me ahorra cavar: voy a ver cómo es la ${nameOf(grid.caves[k] ?? { name: 'cueva' })}.`;
  return '';
}
export function caveNoText(w, grid, e) {
  const no = Object.entries(w.get(e, 'Brain').caveNo ?? {}).sort((a, b) => b[1].at - a[1].at)[0], c = no && grid.caves?.[no[0]];
  return c ? `La ${nameOf(c)} no: ${WHY[no[1].why]}` : '';
}
// Para la ficha de la cueva: { act, body } o null si nunca la usó un oso.
export function caveBears(w, grid, k, tick) {
  const o = caveDen(grid, k), f = caveForm(grid, k);
  const kind = `<p>${['La boca es ancha: entra un poco de viento.', 'La entrada es una grieta angosta: adentro se guarda el calor, pero los osos muy grandes no pasan.', 'La boca es baja y ancha: hay que agacharse, y adentro no entra el viento.'][f.form]}</p>`;
  if (!o) return { act: '', body: kind };
  const ins = insideDen(w, o.id), kids = ins.filter(e => w.get(e, 'Brain').cub).length, big = ins.filter(e => !w.get(e, 'Brain').cub);
  const bits = [big.length && `${big.length === 1 ? fem(w, big[0]) ? 'una osa' : 'un oso' : `${big.length} osos`} ${big.some(e => w.get(e, 'Brain').asleep) ? 'durmiendo' : ''}`.trim(), kids && (kids === 1 ? 'un osezno' : `${kids} oseznos`)].filter(Boolean);
  const day = t => Math.floor(tick / TPD) - Math.floor(t / TPD), when = t => day(t) <= 0 ? 'hoy' : day(t) === 1 ? 'ayer' : `hace ${day(t)} días`;
  return { act: bits.length ? `Adentro: ${bits.join(' y ')}` : '', bed: o.bed ?? 0,
    body: kind + (alive(w, o.owner) ? `<p class="why">Acá vive ${fem(w, o.owner) ? 'una osa' : 'un oso'}${o.bed > 0.9 ? ', con su cama de pasto y hojas' : ''}.</p>` : '')
      + (o.log?.length ? `<p class="why">Lo que pasó: ${o.log.slice(0, 5).map(x => `${when(x.t)}, ${x.txt[0].toLowerCase()}${x.txt.slice(1)}`).join('; ')}.</p>` : '') };
}
