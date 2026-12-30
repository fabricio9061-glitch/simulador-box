// Lo que comparten los mutantes que antes eran gente, de cualquier raza (world/person-mutant.js): el Engendro, el Socavón y los que sigan. Cada uno se anota en FOLK con lo suyo:
// first(M, b): recién terminó de mutar · forget: qué recuerdos suyos se borran al volver · hurt(ctx, e, M, cuánto): le acaban de pegar · step(ctx, e, M, b): cada tick · always: ídem, también mudando y muerto.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { morphTick } from '../world/mutagen.js?v=719';
import { hooks } from '../world/mad.js';
import { die } from '../world/critter-mind.js';
import { forceOf } from '../world/mettle.js?v=719';
import { size, vigor } from '../world/mutant-kid.js?v=719';
import { comeBack, townSees } from '../world/person-mutant.js?v=719';
import { memoOf, count } from './ethology.js';
import { goTo, walking } from './meerkats.js';
import { tileOf } from './senses.js';
import { burst } from '../core/fx.js';
import { FARM } from '../world/farm.js';
import { foeHitting } from './struck.js?v=719';
import { trample, guardLair, goWild } from './mutant-mind.js?v=719';
import { afloat } from './mutant-swim.js?v=719';
import { aName, mindOf } from './mind.js';

export const FOLK = {};
export const at = (w, e) => w.get(e, 'Position') ?? w.get(e, 'Critter'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), memo = (w, e) => memoOf(w.get(e, 'Brain'));
export const keyOf = x => (x == null || typeof x === 'number' ? x : x.e), kindOf = (w, x) => w.get(x, 'Species')?.id ?? w.get(x, 'Critter')?.k;
export const nameOf = (w, o) => (w.has(o, 'Person') ? 'una persona' : aName(kindOf(w, o)));
export const face = (w, e, x) => { const p = at(w, e); if (Math.abs(x - p.x) > 0.1) p.face = x > p.x ? 1 : -1; };
export const near = (w, o) => { const b = w.get(o, 'Brain'), m = w.get(o, 'Mover'); return !!at(w, o) && !w.has(o, 'Carcass') && !w.get(o, 'Critter')?.gone && !b?.inside && !b?.inDen && !b?.burrow && !m?.aloft; };
export const lifeOf = (w, o) => w.get(o, 'Health') ?? w.get(o, 'Critter')?._H ?? { hp: 0, max: 1 };
// Un golpe suyo: v, lo que saca; frac, qué tan fuerte lo siente el otro. Devuelve si lo mató.
export function harm(ctx, e, o, v, frac) {
  const { w, tick } = ctx, c = w.get(o, 'Critter'), id = kindOf(w, e); v *= vigor(w.get(e, 'Brain'), tick) * forceOf(w, e);
  if (c) { if (!c._H) return false; c._H.hp -= v; if (c._H.hp <= 0) { die(c, id); return true; } hooks.struck?.(w, tick, c, e, frac); return false; }
  const H = w.get(o, 'Health'), b = w.get(o, 'Brain'); if (!H || !b) return false; H.hp -= v; H.cause = id; b.asleep = false; b.nextThink = tick; b.reel = tick; if (H.hp > 0) hooks.struck?.(w, tick, o, e, frac); return H.hp <= 0;
}
// A todos los que están a menos de r de ese punto: f(quién, a qué distancia, su vida entera).
export function around(ctx, e, x, y, r, f) {
  const { w, grid } = ctx; let n = 0;
  for (const o of [...w.query('Position', 'Health', 'Brain', 'Species')]) { if (o === e || !near(w, o)) continue; const d = Math.hypot(at(w, o).x - x, at(w, o).y - y); if (d < r) { n++; f(o, d, lifeOf(w, o).max); } }
  for (const c of [...grid.critters ?? []]) if (c.e != null && !c.gone && c.mi && c._H && (c.z ?? 0) < 0.6 && !c.under && !c.deep) { const d = Math.hypot(c.x - x, c.y - y); if (d < r) f(c.e, d, c._H.max ?? 1); }
  return n;
}
// Lo que se lleva a la boca un mutante de estos: lo muerto que tenga más cerca o, si no, un cultivo.
export function meatNear(ctx, e, crops = false) {
  const { w, grid } = ctx, p = at(w, e), M = memo(w, e); let best = null, bd = 18;
  for (const o of w.query('Carcass', 'Position')) { const c = w.get(o, 'Carcass'), d = dist(at(w, o), p); if (c.meat > 1 && !c.buried && !(M.noMeat === o) && d < bd && grid.passable(...tileOf(at(w, o)), false)) { bd = d; best = { body: o }; } }
  if (best || !crops) return best; bd = 14; const [X, Y] = tileOf(p);
  for (let y = Y - 14; y <= Y + 14; y++) for (let x = X - 14; x <= X + 14; x++) if (grid.inside(x, y) && grid.farm[y * grid.w + x] === FARM.RIPE) { const d = Math.hypot(x - X, y - Y); if (d < bd) { bd = d; best = { crop: y * grid.w + x }; } }
  return best;
}
// La tarea de comerlo. K: { look, eats: lo que dice, count: qué se cuenta, crop: ídem, si también come cultivos }
export const feeding = K => ({
    label: K.look,
    start(ctx, e, job) { const { w, grid } = ctx, f = meatNear(ctx, e, !!K.crop), W = grid.w; job.t = 0; job.ok = !!f; if (!f) return; Object.assign(job, f); const q = f.body != null ? at(w, f.body) : { x: f.crop % W + 0.5, y: Math.floor(f.crop / W) + 0.5 }; job.side = at(w, e).x > q.x ? 1 : -1; if (dist(at(w, e), q) > 1.7) job.ok = goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 2500 }); if (!job.ok && f.body != null) memo(w, e).noMeat = f.body; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = at(w, e), n = w.get(e, 'Needs'), W = grid.w; if (!job.ok || ++job.t > 900) return 'FAIL'; if (n.hunger >= 0.97) return 'DONE';
      const car = job.body != null ? w.get(job.body, 'Carcass') : null, q = job.body != null ? car && at(w, job.body) : grid.farm[job.crop] === FARM.RIPE ? { x: job.crop % W + 0.5, y: Math.floor(job.crop / W) + 0.5 } : null; if (!q || car && car.meat <= 0.5) return 'DONE';
      if (walking(ctx, e)) return 'RUNNING'; if (dist(p, q) > 2.6) return 'FAIL';
      const u = q.x + job.side * 1.35 * size(w, e, tick) - p.x, v = q.y + 0.05 - p.y, l = Math.hypot(u, v); if (l > 0.12 && (job.fit = (job.fit ?? 0) + 1) < 50) { const k = Math.min(0.06, l) / l, X = p.x + u * k, Y = p.y + v * k; if (grid.passable(Math.floor(X), Math.floor(Y), false)) { p.x = X; p.y = Y; } }
      face(w, e, q.x); job.eating = true; job.label = car ? K.eats : 'Arranca el cultivo y se lo mete en la boca';
      if (tick % 14 === 0) { if (car) { const c = Math.min(car.meat, 9); car.meat -= c; n.hunger = Math.min(1, n.hunger + c / 150); if (rng() < 0.4) burst(q.x, q.y, 'blood', rng); } else if ((job.bites = (job.bites ?? 0) + 1) >= 3) { grid.farm[job.crop] = FARM.ZONED; grid.growth[job.crop] = 0; n.hunger = Math.min(1, n.hunger + 0.09); burst(q.x, q.y, 'grass', rng); count(grid, K.crop); return 'DONE'; } count(grid, K.count); }
      return 'RUNNING';
    },
    end(ctx, e, job) { memo(ctx.w, e).feedAt = ctx.tick + (job.eating ? 4 : 90); },
  });

// Qué era, dicho en una ficha.
const KIN = { neander: ['un neandertal', 'una neandertal', 'una cría de neandertal'], dwarf: ['un enano', 'una enana', 'una cría de enano'], orc: ['un orco', 'una orca', 'una cría de orco'], elf: ['un elfo', 'una elfa', 'una cría de elfo'], alien: ['un alien', 'una alien', 'una cría de alien'] };
export const kinWord = W => (W?.race && KIN[W.race] ? KIN[W.race][W.young ? 2 : W.fem ? 1 : 0] : W?.young ? W.fem ? 'una nena' : 'un nene' : W?.fem ? 'una mujer' : 'un hombre');
export const wasText = b => { const W = b.mutant?.who; return W ? `Era ${W.name}, ${kinWord(W)} del pueblo` : 'Era una persona'; };

// Las ganas que le nacen a él, no a una hora fija (dueño, 30 dic: «todo sale de la mente, nada debe ser obligado»). Se miran cada 20 ticks; van de 0 a 1,2 y al llegar a 1 le ganan.
// · miss: lo que extraña el lugar donde vivía. Crece más en el sociable y en el que dejó a alguien que quería; al furioso y al hambriento no le da por ahí.
// · itch: las ganas de salir a romper un pueblo. Crece más en el valiente, en el inquieto y en el que se acuerda de que lo lastimaron; se le gastan rompiendo.
const EVERY = 20, NEVER = 1e12;
function stir(w, e, b, M, tick) {
  const m = mindOf(w, e), n = w.get(e, 'Needs'), k = EVERY / TPD, calm = !(tick < (M.wild ?? 0)) && n.hunger > 0.3 && (n.thirst ?? 1) > 0.3; M.miss ??= 0.5; M.itch ??= 0;
  const loved = Object.values(b.mutant?.who?.ties ?? {}).filter(t => t[1] > 0.1).length; if (calm && b.mutant?.home) M.miss = Math.min(1.2, M.miss + k * (0.25 + 0.8 * m.social) * (1 + 0.2 * Math.min(4, loved)));
  if (M.raidAt <= tick) { M.itch -= k * 4; if (M.itch <= 0) { M.itch = 0; M.raidAt = NEVER; } }
  else if (calm) { M.itch = Math.min(1.2, M.itch + k * (0.2 + 0.5 * m.bold + 0.4 * m.active + 0.8 * (M.rage ?? 0))); M.raidAt = M.itch >= 1 ? tick : NEVER; }
}

// Cada tick (main.js). Devuelve los que volvieron a ser quienes eran: [{ e, name, what }].
export function folkSystem(w, grid, tick, rng, root) {
  let out = null; const ctx = { w, grid, tick, rng };
  for (const e of [...w.query('Species', 'Brain', 'Health')]) {
    const K = FOLK[w.get(e, 'Species').id]; if (!K) continue; const b = w.get(e, 'Brain'), M = memoOf(b), H = w.get(e, 'Health'); K.always?.(ctx, e, M, b); if (w.has(e, 'Carcass')) continue;
    afloat(w, grid, e, tick); if (tick % 20 === e % 20 && !b.inDen) townSees(w, e, tick);
    if (b.morph) {
      const was = b.mutant, r = morphTick(w, e, tick, rng); if (r?.grown) { K.first(M, b); goWild(M, tick); }
      if (r?.back) { K.back?.(w, e, M); for (const k of [...K.forget, 'miss', 'itch']) delete M[k]; (out ??= []).push({ e, name: comeBack(w, grid, root, e, was), what: was.who.race ? kinWord(was.who) : 'una persona' }); }
      M.hp = H.hp; continue;
    }
    if (M.hp != null && H.hp < M.hp - 0.5) {
      const f = foeHitting(w, e, tick) ?? b.ire?.foe, who = typeof f === 'number' && w.has(f, 'Person') ? f : null; M.rage = Math.min(1.2, (M.rage ?? 0) + 0.04 + (M.hp - H.hp) / H.max * 3);
      const v = who != null ? w.get(who, 'Home')?.village : null; if (v != null) M.town = v; K.hurt?.(ctx, e, M, M.hp - H.hp);
    }
    M.hp = H.hp; if (M.rage) M.rage = Math.max(0, M.rage - 1 / (0.8 * TPD));
    if (tick % EVERY === e % EVERY) stir(w, e, b, M, tick); K.step?.(ctx, e, M, b); if (b.inDen) continue;
    trample(w, grid, e, tick, rng); if (tick % 20 === e % 20 && b.job?.type === 'MutantRest' && guardLair(w, grid, e, M, tick)) b.nextThink = tick;
  }
  return out;
}
