// Las mañas en el cuerpo de los animales grandes: qué hace cada uno distinto según lo que aprendió (ai/craft.js).
// Cazar (Hunt): 'near' se arrima más antes de correr, 'far' sale de más lejos y aguanta más, 'back' da la vuelta para
// llegarle por donde no mira. Escapar (Flee): 'early' corre antes, 'dodge' quiebra cuando lo tienen encima (el que lo corre
// sigue de largo) y 'cover' se mete entre las matas y se queda quieto.
import { SPECIES } from '../data/species.js';
import { SNAKES } from '../data/snake-kinds.js?v=829';
import { mindOf, heading } from './mind.js';
import { wayOf, learnWay } from './craft.js';
import { shelterAt, coverAt } from '../world/animal-life.js';
import { goTo } from './meerkats.js';
import { threatNear } from './senses.js';
import { cover, eyeOf } from '../world/view.js';

const count = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const idOf = (w, e) => w.get(e, 'Species')?.id;
const SNAKY = new Set(SNAKES);
// Lo que el cuerpo de cada uno puede hacer. La vaca, el alce y el elefante no quiebran ni entran en una mata.
const DODGES = new Set(['rabbit', 'mouse', 'deer', 'goat', 'sheep', 'chicken', 'fox', 'cat', 'dog', 'meerkat', 'boar', 'otter']);
const HIDES = new Set(['rabbit', 'mouse', 'chicken', 'fox', 'cat', 'meerkat', 'boar', 'cerdoli', 'pig']);
export const canRun = id => ['own', 'early', ...(DODGES.has(id) ? ['dodge'] : []), ...(HIDES.has(id) ? ['cover'] : [])];
const canHunt = id => (SNAKY.has(id) ? null : ['own', 'near', 'far', 'back']);   // la serpiente espera quieta: su salto llega hasta donde llega
const learns = (w, e) => !w.has(e, 'Person') && !SPECIES[idOf(w, e)]?.mutant;

// ---- cazar ----
export function startWay(ctx, e, job) {
  const { w } = ctx, t = job.target; if (t == null || w.has(t, 'Carcass') || !learns(w, e) || !canHunt(idOf(w, e))) return;
  job.way = wayOf(w.get(e, 'Brain'), 'hunt', idOf(w, t)); job.min = 99;
  if (job.way === 'far' || job.way === 'near') job.giveUpAt += 150;      // el que la corre de lejos aguanta más; el que se arrima, le tiene paciencia
  if (job.way !== 'own') count(ctx.grid, `caza:${job.way}`);
}
// A cuánto sale a correr.
export const rushAt = (job, base) => (job.way === 'near' ? Math.max(1.8, base * 0.55) : job.way === 'far' ? base * 1.6 : base);
// La presa quebró: el que viene corriendo pegado atrás sigue derecho, frena y recién ahí dobla. Al pesado le cuesta más. Devuelve true mientras dobla.
export function slips(ctx, e, t, d, job) {
  const { w, tick } = ctx, m = w.get(e, 'Mover'), k = w.get(t, 'Brain')?.job?.turned;
  if (k != null && k !== job.sawTurn && m.run && d < 3.6) { job.sawTurn = k; job.slip = tick + Math.round(7 + 9 * Math.min(1, (w.get(e, 'Health')?.max ?? 50) / 150)); }
  if (tick >= (job.slip ?? 0)) return false;
  m.run = false; job.repathAt = job.slip; return true;
}
// Da la vuelta sin acercarse, hasta quedar donde la presa no mira. Devuelve true mientras rodea.
export function goBehind(ctx, e, t, d, base, job) {
  if (job.way !== 'back' || job.pack || job.round === 'done') return false;
  const { w, tick, grid } = ctx, p = w.get(e, 'Position'), q = w.get(t, 'Position'), h = heading(w, t), m = w.get(e, 'Mover');
  const off = Math.abs(Math.atan2(Math.sin(Math.atan2(p.y - q.y, p.x - q.x) - h), Math.cos(Math.atan2(p.y - q.y, p.x - q.x) - h)));   // 0: lo tiene de frente
  job.roundTo ??= tick + 320;
  if (off > 2.3 || d < 2.5 || tick > job.roundTo || w.get(t, 'Mover')?.run) { job.round = 'done'; job.repathAt = 0; return false; }
  if (d > base + 6) return false;                                        // todavía está lejos: se acerca como siempre
  if (tick >= job.repathAt || !m.path.length) {
    const side = Math.sin(Math.atan2(p.y - q.y, p.x - q.x) - h) >= 0 ? 1 : -1, r = Math.max(4, Math.min(d, base + 1)), a = h + side * Math.min(Math.PI, off + 0.8);
    const x = Math.round(q.x + Math.cos(a) * r), y = Math.round(q.y + Math.sin(a) * r);
    if (!grid.passable(x, y) || !goTo(ctx, e, x, y, { maxNodes: 600 })) { job.round = 'done'; job.repathAt = 0; return false; }
    job.repathAt = tick + 25;
  }
  m.run = false; job.label = 'Da la vuelta para llegarle por atrás';
  return true;
}
// Terminó la caza: aprende el cazador y aprende la presa que se salvó. why: por qué se le fue.
export function huntOver(ctx, e, t, job, ok, why = null) {
  const { w, tick, rng } = ctx, k = t != null && idOf(w, t); if (!job.way || job.told || !k) return;
  job.told = true; const id = idOf(w, e), b = w.get(e, 'Brain');
  if (learnWay(b, 'hunt', k, job.way, ok ? 1 : 0, why, canHunt(id), tick, rng, mindOf(w, e).curious)) count(ctx.grid, 'cambiaCaza');
  const j = w.get(t, 'Brain')?.job;
  if (!ok && w.has(t, 'Health') && w.get(t, 'Health').hp > 0 && why !== 'hurt') ranOff(ctx, t, id, j, job.min < 1.8 ? 0.45 : 1, 'caught');   // por un pelo no es lo mismo que de lejos
}

// ---- escapar ----
function ranOff(ctx, t, k, job, ok, why) {
  const { w, tick, rng } = ctx, b = w.get(t, 'Brain'); if (!b || !learns(w, t) || ok && job?.paid) return;
  const way = wayOf(b, 'run', k), used = way === 'own' || way === 'early' || (job?.type === 'Flee' && job.used === way) || b.tried?.way === way && tick - b.tried.at < 200;
  if (learnWay(b, 'run', k, used ? way : null, ok, why, canRun(idOf(w, t)), tick, rng, mindOf(w, t).curious)) count(ctx.grid, 'cambiaEscape');
}
// Lo mordieron y sigue vivo: así como escapó, no alcanza.
export const caughtOut = (ctx, t, k) => { const j = ctx.w.get(t, 'Brain')?.job; ranOff(ctx, t, k, j, 0, j?.type === 'Flee' ? 'caught' : 'late'); };
// Vio cómo cazaban a uno de los suyos.
export function sawFall(ctx, o, k) {
  const { w } = ctx; if (!learns(w, o)) return;
  if (learnWay(w.get(o, 'Brain'), 'run', k, null, 0, 'saw', canRun(idOf(w, o)), ctx.tick, ctx.rng, mindOf(w, o).curious)) count(ctx.grid, 'cambiaPorVer');
}
// Cuánto antes corre de ese animal.
export const earlier = (b, k) => (wayOf(b, 'run', k) === 'early' ? 1.4 : 1);

// Al empezar a escapar: el que aprendió a esconderse busca la mata más a mano que no quede del lado del cazador.
export function startRun(ctx, e, job, k, q) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'); if (!k || !learns(w, e)) return false;
  const way = wayOf(b, 'run', k); if (way === 'dodge') job.way = way; if (way !== 'cover' || tick < (b.noBush ?? 0)) return false;
  const eye = eyeOf(k), p = w.get(e, 'Position'), sp = SPECIES[idOf(w, e)], X = Math.floor(p.x), Y = Math.floor(p.y), d0 = Math.hypot(p.x - q.x, p.y - q.y); let best = null, bs = 0;
  const f = threatNear(w, e)?.e; if (f != null && w.get(f, 'Mover')?.run && (d0 < 5.5 || cover(q.x, q.y, p.x, p.y, eye, 0.3) < 1)) return false;   // si ya lo corre y lo está viendo, primero hay que sacárselo de encima
  for (let y = Y - 8; y <= Y + 8; y++) for (let x = X - 8; x <= X + 8; x++) {
    if (!grid.inside(x, y) || !grid.passable(x, y)) continue;
    const c = coverAt(grid, sp, x, y) ? 1 : shelterAt(grid, x, y); if (c < 0.6) continue;
    const d = Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y), f = Math.hypot(x + 0.5 - q.x, y + 0.5 - q.y);
    if (d > 8 || f < d + 0.5 || f < Math.min(d0, 3)) continue;           // no llega antes que él
    const s0 = c * 2 + f * 0.12 - d * 0.18 + 1; if (s0 + 1.5 <= bs) continue;
    const hid = cover(q.x, q.y, x + 0.5, y + 0.5, eye, 0.3) >= 1; if (!hid && f < d + 5) continue;   // si lo va a ver entrar, no sirve: tiene que quedar algo en el medio, o llegar con tiempo
    const s = s0 + (hid ? 1.5 : 0); if (s > bs) { bs = s; best = [x, y]; }
  }
  if (!best || !goTo(ctx, e, best[0], best[1], { maxNodes: 400 })) return false;
  job.ok = true; job.bush = 'go'; job.fleeK = k; job.used = 'cover'; job.label = 'Corre a esconderse entre las matas'; w.get(e, 'Mover').run = true; count(grid, 'escapa:cover');
  return true;
}
// Mientras escapa. Devuelve qué hace en este paso, o null si sigue como siempre.
export function runStep(ctx, e, job, threat, there) {
  const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover');
  if (job.bush) {
    if (job.bush === 'go') {
      if (!there) return 'RUNNING';
      job.bush = 'in'; m.run = false; job.hideUntil = tick + 110 + Math.round(120 * mindOf(w, e).nervous); job.label = 'Quieto entre las matas, para que no lo vean';
    }
    const t = threat(); b.tried = { way: 'cover', at: tick };
    if (t && t.d < (w.get(t.e, 'Mover')?.run ? 4.5 : 1.9)) { b.noBush = tick + 150; return 'DONE'; }          // lo encontró: a correr
    if (tick < job.hideUntil) return 'RUNNING';
    if (!t || t.d > 4) { ranOff(ctx, e, job.fleeK, job, 0.7, null); job.paid = true; }   // esperó, y no lo encontró: le sirvió
    return 'DONE';
  }
  if (job.way !== 'dodge' || tick < (job.turnAt ?? 0) || tick % 3) return null;
  const t = threat(); if (!t || t.d > 2.4) return null;                    // de lejos corre derecho: quebrar antes de tiempo lo frena
  const p = w.get(e, 'Position'), q = w.get(t.e, 'Position'), away = Math.atan2(p.y - q.y, p.x - q.x); job.side = -(job.side ?? (ctx.rng() < 0.5 ? 1 : -1));
  for (const s of [job.side, -job.side]) {
    const a = away + s * (0.9 + ctx.rng() * 0.35), x = Math.round(p.x + Math.cos(a) * 4), y = Math.round(p.y + Math.sin(a) * 4);
    if (!grid.passable(x, y) || !goTo(ctx, e, x, y, { maxNodes: 120 })) continue;
    job.side = s; job.turnAt = tick + 14; job.turned = tick; job.used = 'dodge'; b.tried = { way: 'dodge', at: tick }; job.label = '¡Quiebra para un lado y para el otro!'; m.run = true; count(grid, 'escapa:dodge');
    return 'RUNNING';
  }
  job.turnAt = tick + 6; return null;
}
// ¿Está quieto entre las matas porque aprendió a esconderse? (lo mira ai/senses.js)
export const tucked = b => b?.job?.type === 'Flee' && b.job.bush === 'in';
