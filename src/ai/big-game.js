// La presa que puede con uno: el lobo ante un alce grande.
// En la vida real los lobos prueban a muchos alces y dejan a la mayoría: al que se planta casi nunca lo matan, y una patada puede
// matarlos. Uno solo a veces puede, casi siempre con uno viejo, enfermo o lastimado (Isle Royale: Mech, Peterson). Con presas
// peligrosas ayuda ser más, y cada uno se guarda según el riesgo que ve (MacNulty y otros, 2012 y 2014).
// Acá nada lo prohíbe. Cada lobo mira cuántos son, cómo está él y cómo está el alce, y se acuerda de cómo le fue y de si lo
// dejaron solo. Con eso y su carácter decide si va, si espera a los suyos o si lo deja. Lo vuelve a pensar mientras caza.
import { lifeStage } from '../entities/spawn.js';
import { forceOf } from '../world/mettle.js?v=943';
import { fearOf, huntSkill } from './learning.js';
import { mindOf, remember } from './mind.js';
import { foreign } from './pride.js';
import { frailty, vitalOf } from './vitality.js';
import { TICKS_PER_DAY } from '../core/time.js';

const HARD = { wolf: { moose: 3 } };                                     // cuántos adultos sanos emparejan a uno grande y sano
const NEAR = 6, HEAR = 12;                                               // a cuánto ya están juntos; hasta dónde sabe de los suyos
const idOf = (w, x) => w.get(x, 'Species')?.id;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const gap = (w, a, b) => { const p = w.get(a, 'Position'), q = w.get(b, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };
// La madre que está al lado de su cría: para llegar a la chica hay que pasar por ella.
function mumOf(w, o) { const m = lifeStage(w, o) === 'young' ? w.get(o, 'Family')?.mother : null; return m != null && w.has(m, 'Health') && !w.has(m, 'Carcass') && gap(w, o, m) < 7 ? m : null; }
export const isHard = (w, e, o) => !!HARD[idOf(w, e)]?.[idOf(w, o)] && (lifeStage(w, o) !== 'young' || mumOf(w, o) != null);

const life = (w, x) => { const h = w.get(x, 'Health'); return clamp(h.hp / h.max, 0, 1); };
const might = (w, x) => (w.get(x, 'Genes')?.size ?? 1) * forceOf(w, x) * (0.25 + 0.75 * life(w, x)) * (1 - 0.5 * (vitalOf(w, x)?.injury?.sev ?? 0)) * (lifeStage(w, x) === 'young' ? 0.3 : 1);
// Cuánto le quedó de cuando salió contando con los suyos y no fueron (se le pasa en unos días).
const alone = (b, tick) => { const a = b.learn?.alone; return a ? a.v * Math.exp(-Math.max(0, tick - a.at) / (8 * TICKS_PER_DAY)) : 0; };
function setAlone(b, v, tick) { (b.learn ??= { fear: {}, hunt: {} }).alone = { v: Math.round(clamp(v, 0, 1) * 100) / 100, at: tick }; }

// Cómo se ve contra ese: 1 es parejo. pals: [quién, cuánto cuenta con él].
function chance(w, e, o, pals, tick) {
  const b = w.get(e, 'Brain'), k = idOf(w, o); let sum = might(w, e);
  for (const [x, much] of pals) sum += might(w, x) * much;
  const mum = mumOf(w, o), x = mum ?? o;                                 // con la cría no hace falta ganarle a la madre: alcanza con que uno la distraiga
  const tough = Math.max(0.15, (w.get(x, 'Genes')?.size ?? 1) * forceOf(w, x) * life(w, x) / frailty(w, x) * (mum != null ? 0.65 : 1));
  return sum / (HARD[idOf(w, e)][k] * tough) * (0.76 + 0.6 * huntSkill(b, k, 0.4)) / (1 + 1.2 * fearOf(b, k, tick));
}
// Qué tan parejo lo necesita ver para animarse: el valiente con menos, el nervioso con más, y con mucha hambre se arriesga cualquiera.
function needs(w, e) {
  const m = mindOf(w, e), hunger = w.get(e, 'Needs')?.hunger ?? 1;
  return Math.max(0.12, 0.95 - 0.35 * m.bold + 0.2 * m.nervous - 0.6 * clamp(1 - hunger / 0.35, 0, 1));
}
const fit = (w, e, x) => x !== e && idOf(w, x) === idOf(w, e) && w.has(x, 'Health') && !w.has(x, 'Carcass') && lifeStage(w, x) !== 'young' && !foreign(w, e, x);

// Antes de salir: ¿se le anima? Cuenta con los que ve cerca y despiertos; menos con el que está lleno o rengo, y menos si otras veces lo dejaron solo.
export function dareHard(w, e, o, tick) {
  const pals = [], trust = 1 - 0.6 * alone(w.get(e, 'Brain'), tick);
  for (const x of w.query('Species', 'Brain', 'Health')) {
    if (!fit(w, e, x) || w.get(x, 'Brain').asleep || gap(w, e, x) > HEAR) continue;
    pals.push([x, (w.get(x, 'Needs')?.hunger > 0.92 || (vitalOf(w, x)?.injury?.sev ?? 0) > 0.4 || w.get(x, 'Brain').retreat ? 0.1 : 0.9) * trust]);
  }
  return chance(w, e, o, pals, tick) >= needs(w, e);
}

// Mientras la caza: null, sigue; 'RUNNING', espera a los suyos; 'FAIL', la deja.
export function weighHard(ctx, e, t, job, d) {
  const { w, tick } = ctx; if (tick < (job.weighAt ?? 0)) return job.waits ? hold(ctx, e, t, job) : null;
  job.weighAt = tick + 12;
  const b = w.get(e, 'Brain'), here = [], all = [];
  for (const x of w.query('Species', 'Brain', 'Health')) {
    if (!fit(w, e, x)) continue; const y = w.get(x, 'Brain'), on = y.job?.type === 'Hunt' && y.job.target === t;
    if (!on && !(y.packHunt?.t === t && tick < y.packHunt.until)) continue;   // el que dijo que venía y todavía no arrancó
    if (on && gap(w, x, t) < Math.max(NEAR, d + 1.5)) here.push([x, 1]);
    all.push([x, 1]);
  }
  const need = needs(w, e) * (job.in ? 0.8 : 1);                         // ya metido, le cuesta más largar
  job.most = Math.max(job.most ?? 0, all.length); job.waits = false;
  if (chance(w, e, t, here, tick) >= need) { if (d < 3) job.in = true; if (here.length > 1 && alone(b, tick) > 0.05) setAlone(b, alone(b, tick) - 0.1, tick); return null; }
  if (all.length > here.length && !job.in && chance(w, e, t, all, tick) >= need) {
    job.waitTo ??= tick + 160 + Math.round(200 * (1 - mindOf(w, e).nervous));
    if (tick < job.waitTo) { if (d > NEAR + 1.5) return null; job.waits = true; return hold(ctx, e, t, job); }
  }
  // No le cierra: lo deja. Si contaba con otros y no fueron, se acuerda.
  const left = job.pack && !all.length; if (left) setAlone(b, alone(b, tick) + 0.3, tick);
  b.spotted = [...(b.spotted ?? []).filter(s => s.until > tick && s.e !== t), { e: t, until: tick + 900 }].slice(-3);
  b.gaveUp = { k: idOf(w, t), at: tick, big: left ? 'solo' : all.length ? 'pocos' : 'fuerte' }; (b.cooldown ??= {}).Hunt = tick + 80;
  if (d < 4.5) { const q = w.get(t, 'Position'); b.retreat = { x: q.x, y: q.y, until: tick + 140 }; b.nextThink = tick; }
  if (mumOf(w, t) != null) b.gaveUp.big = 'madre'; tally(ctx.grid, left ? 'loboQuedoSolo' : 'loboNoLeCierra'); return 'FAIL';
}
function hold(ctx, e, t, job) {
  const { w } = ctx, m = w.get(e, 'Mover'), p = w.get(e, 'Position'), q = w.get(t, 'Position');
  if (Math.hypot(p.x - q.x, p.y - q.y) < 4) { job.weighAt = 0; job.waitTo = 0; }   // el alce se le vino: a decidir ya
  m.path.length = 0; m.run = false; p.face = q.x >= p.x ? 1 : -1; job.giveUpAt++; job.repathAt = 0; job.label = 'Espera a los suyos: sin ellos no se arrima';
  if (!job.waited) { job.waited = true; tally(ctx.grid, 'loboEsperaALosSuyos'); }
  return 'RUNNING';
}
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };

// Un alce plantado le bufa a alguien que no lo está cazando: ese decide si le hace lugar. El valiente a veces ni se corre, y el que se muere de sed o de hambre, tampoco.
export function makeRoom(ctx, x, from) {
  const { w, tick, rng, grid } = ctx, b = w.get(x, 'Brain'), n = w.get(x, 'Needs'); if (!b || w.has(x, 'Person')) return false;
  const m = mindOf(w, x), p = w.get(from, 'Position'), worst = Math.min(n?.hunger ?? 1, n?.thirst ?? 1);
  if (rng() < clamp(0.05 + 0.3 * m.bold - 0.25 * m.nervous - 0.5 * fearOf(b, idOf(w, from), tick) + (worst < 0.15 ? 0.45 : 0), 0.02, 0.8)) { tally(grid, 'noLeHaceLugar'); return false; }
  b.asleep = false; b.retreat = { x: p.x, y: p.y, until: tick + 130 }; b.packHunt = null; b.nextThink = tick; remember(b, 'danger', p.x, p.y, tick, 0.4, idOf(w, from));
  tally(grid, 'leHaceLugar'); return true;
}
// Lo que piensa el que la dejó.
export const bigThought = g => g.big === 'madre' ? 'La cría está con la madre, y esa patea. Así no me meto.' : g.big === 'solo' ? 'Los míos no vinieron. Solo no me meto con un alce.' : g.big === 'pocos' ? 'Somos pocos para ese alce. Mejor lo dejamos.' : 'Ese alce está entero: me puede matar de una patada. Busco otra cosa.';
