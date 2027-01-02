// Con qué golpe pelea cada uno: el lobo, el oso, el elefante y los de cuernos o colmillos (el león: lion-moves.js; el gorila: gorillas.js).
// Lo elige su cabeza: el valiente se prende o se agarra, el prudente tira y sale. Queda anotado en su tarea y lo dibuja render/fight-acts.js:
//   job.move el golpe que prepara · job.next cuándo llega · job.hitAt y job.did cuándo llegó el último y cuál fue.
// Fuentes: lobos, en.wikipedia.org/wiki/Wolf_communication · osos, livescience.com (duelo de dos machos en Katmai) · elefantes, elephantvoices.org (dueling, tusking) ·
// carneros y chivos, sheep101.info/sheepandgoats.html · alces, nps.gov (aps-v5-i1-c7) · ciervas que boxean, Scientific American · cerdos, msdvetmanual.com ·
// jaguar, ielc.libguides.com/sdzg/factsheets/jaguar (mata de un mordisco en el cráneo o de un manotazo) · oso polar, polarbearsinternational.org (la cabeza gacha y las orejas para atrás; parados, a los empujones).
import { forceOf } from '../world/mettle.js?v=947';
import { SPECIES } from '../data/species.js';
import { openWay } from '../world/height.js';
import { halfLong, halfOf } from '../world/bodies-apart.js';
import { FEET, freeAt } from '../world/solid.js';
import { shutBetween } from '../world/gate-swing.js?v=947';
import { mindOf } from './mind.js';
import { mindOfC } from '../world/critter-mind.js';
import { muzzleOf } from './reach.js';

const FIGHTERS = new Set(['wolf', 'bear', 'elephant', 'cow', 'sheep', 'goat', 'deer', 'moose', 'unicorn', 'boar', 'pig', 'cerdoli']);
const CLAWS = new Set(['jaguar', 'polar']);                                // criaturas (world/critters.js) que pelean con golpes propios
const idOf = (w, e) => typeof e === 'number' ? w.get(e, 'Species')?.id : e?.k, male = (w, e) => w.get(e, 'Sex')?.sex === 'M';
export const fighter = (w, e) => typeof e === 'number' ? FIGHTERS.has(idOf(w, e)) : CLAWS.has(e?.k);

const boldOf = (w, e) => (typeof e === 'number' ? mindOf(w, e) : mindOfC(e)).bold;
export function pickMove(ctx, e, foe) {
  const { w, rng } = ctx, id = idOf(w, e), bold = boldOf(w, e), r = rng(), tiny = foe != null && halfOf(w, foe) < 0.26;
  switch (id) {
    case 'wolf': return r < 0.12 + 0.35 * bold ? 'grip' : 'nip';           // el que se siente seguro le aprieta el hocico y no lo suelta
    case 'bear': return r < 0.15 + 0.2 * bold ? 'gnaw' : 'maul';
    case 'jaguar': return r < 0.2 + 0.3 * bold ? 'crunch' : 'swat';        // el mordisco es su arma, pero hay que animarse a entrar
    case 'polar': return tiny || r < 0.3 ? 'slam' : r < 0.45 + 0.25 * bold ? 'gnaw' : 'maul';
    case 'elephant': return r < 0.3 && !tiny ? 'ram' : 'gore';
    case 'cow': return r < 0.35 && !tiny ? 'ram' : 'hook';
    case 'sheep': return 'ram';
    case 'goat': return r < 0.6 ? 'crash' : 'hook';
    case 'deer': return !male(w, e) ? 'stomp' : r < 0.4 ? 'ram' : 'hook';
    case 'moose': return !male(w, e) || r < 0.6 ? 'stomp' : 'hook';
    case 'unicorn': return r < 0.5 ? 'hook' : r < 0.8 && !tiny ? 'ram' : 'stomp';   // primero el cuerno; también patea y muerde (Ctesias)
    case 'pig': return r < (male(w, e) ? 0.5 : 0.2) ? 'slash' : 'nip';
    case 'boar': case 'cerdoli': return r < (male(w, e) ? 0.85 : 0.5) ? 'slash' : 'nip';
  }
  return null;
}
// Dos que pelean parejo eligen a la vez. A los osos les hacen falta los dos para agarrarse parados.
const BEARS = new Set(['bear', 'polar']), BOTH = new Set(['wrestle', 'clinch']);   // BOTH: agarrados, lo hacen los dos a la vez
export function pickBoth(ctx, a, b) {
  const { w, rng } = ctx, two = fighter(w, a) && fighter(w, b);
  const grab = !two ? null : BEARS.has(idOf(w, a)) && BEARS.has(idOf(w, b)) ? 'wrestle' : idOf(w, a) === 'jaguar' && idOf(w, b) === 'jaguar' ? 'clinch' : null;
  if (grab && rng() < 0.15 + 0.2 * (boldOf(w, a) + boldOf(w, b))) return [grab, grab];
  return [fighter(w, a) ? pickMove(ctx, a, b) : null, fighter(w, b) ? pickMove(ctx, b, a) : null];
}
// Agarrados parados están pecho con pecho: dan un paso adelante antes de abrazarse y lo desandan al soltarse. HUG: a cuánto queda cada uno del medio.
export const HUG = 0.34;
export const hugging = (f, tick) => !!(BOTH.has(f.mv?.[0]) && f.next - tick < 10 || BOTH.has(f.did?.[0]) && tick - (f.hitAt ?? -99) < 8);
// Lo que se ve de un golpe que ya llegó: lo muestra el que lo dio (agarrados, los dos).
export function landed(job, at, did, mine) { if (mine || BOTH.has(did)) { job.hitAt = at; job.did = did; } }
// Lo mismo para el jaguar y el oso polar, que no tienen tarea: va en su gesto (c.spo). st: en qué anda · o: { hit, move, did, next, hitAt, reel }.
export function bout(w, c, foe, st, o) {
  if (!CLAWS.has(c.k) || foe == null) return { st, hit: o.hit, next: o.next, who: typeof foe === 'number' ? foe : foe?.e };
  const q = typeof foe === 'number' ? w.get(foe, 'Position') : foe;
  return { st, who: typeof foe === 'number' ? foe : foe.e, ...o, foe: q ? { d: Math.abs(q.x - c.x), half: halfOf(w, foe), kin: idOf(w, foe) === c.k } : null };
}

// ---- frente a frente ----
// A qué distancia, de medio a medio, se tocan estirándose.
export const armsLength = (w, a, b) => (muzzleOf(w, a) * 0.9 + halfLong(w, b) * 0.8 + muzzleOf(w, b) * 0.9 + halfLong(w, a) * 0.8) / 2 + 0.38;
export const spareFor = (w, foe) => (typeof foe === 'number' && w.has(foe, 'Species') && !w.has(foe, 'Person') ? 0.36 : 0.12);   // cuánto más lejos se para para tener lugar de tirar el golpe (world/melee.js: gap)
export function slide(ctx, e, x, y, v) {                                   // un pasito derecho, si se puede pisar ahí
  const { w, grid } = ctx, p = w.get(e, 'Position'), dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.01) return;
  const k = Math.min(v, d) / d, nx = p.x + dx * k, ny = p.y + dy * k, X = Math.floor(nx), Y = Math.floor(ny);
  if (grid.inside(X, Y) && grid.passable(X, Y, !!SPECIES[idOf(w, e)].opensGates) && !shutBetween(grid, p.x, p.y, nx, ny) && openWay(grid, p.x, p.y + FEET, nx, ny + FEET) && (freeAt(grid, w, nx, ny + FEET, 0.05) || !freeAt(grid, w, p.x, p.y + FEET, 0.05))) { p.x = nx; p.y = ny; }   // tampoco contra un tronco o una pared
}
// Los dos en la misma línea, de costado, a la distancia que toca. push: hacia dónde se corren los dos, uno empujando al otro.
function lineUp(ctx, a, b, want, v, push = 0) {
  const { w } = ctx, p = w.get(a, 'Position'), q = w.get(b, 'Position'), s = p.x < q.x || (p.x === q.x && a < b) ? -1 : 1, cx = (p.x + q.x) / 2 + push, cy = (p.y + q.y) / 2;
  slide(ctx, a, cx + s * want / 2, cy, v); slide(ctx, b, cx - s * want / 2, cy, v); p.face = -s; q.face = s;
}

// ---- los machos de jabalí, cerdo y cerdolí ----
// Paleta contra paleta, uno un poco adelante del otro y mirando para lados opuestos: se empujan con el cuero grueso del hombro y desde ahí tiran el
// tajo para arriba. Los empuja para atrás el que puede más. Lo llama cada uno en su turno; los mueve el de número más chico.
const PIGS = new Set(['boar', 'pig', 'cerdoli']);
export const tuskers = (w, a, b) => typeof b === 'number' && PIGS.has(idOf(w, a)) && PIGS.has(idOf(w, b));
export function shoulder(ctx, e, f, job) {
  const { w, tick } = ctx; job.grip = tick; if (e > f) return;
  const p = w.get(e, 'Position'), q = w.get(f, 'Position'), heft = x => (w.get(x, 'Genes')?.size ?? 1) * forceOf(w, x) * w.get(x, 'Health').hp / w.get(x, 'Health').max;
  const s = p.x < q.x ? -1 : 1, want = armsLength(w, e, f) - 0.34, rock = Math.sin(tick * 0.13) * 0.018 - s * Math.max(-0.012, Math.min(0.012, (heft(e) - heft(f)) * 0.06));
  const cx = (p.x + q.x) / 2 + rock, cy = (p.y + q.y) / 2, row = p.y > q.y ? 1 : -1;
  slide(ctx, e, cx + s * want / 2, cy + row * 0.14, 0.04); slide(ctx, f, cx - s * want / 2, cy - row * 0.14, 0.04); p.face = -s; q.face = s;
}

// ---- el celo ----
// Cada especie a su manera: el carnero recula y vuelve a la carrera; el chivo se para en dos patas y se deja caer; el ciervo, el alce, el toro y el
// elefante se chocan, traban astas, cuernos o colmillos y empujan, hasta que uno se suelta y vuelven a chocar.
const EVERY = { sheep: 38, goat: 24 }, SHOW = 45;
// Un tick del duelo; lo lleva el que desafió y mueve a los dos. Devuelve true en el tick en que chocan.
export function spar(ctx, e, f, job, other) {
  const { w, tick, rng } = ctx, id = idOf(w, e), L = armsLength(w, e, f), every = EVERY[id] ?? 24; let hit = false;
  if (!job.on) { job.on = tick; job.next = tick + SHOW; job.move = id === 'goat' ? 'crash' : 'ram'; job.stage = 'show'; }   // primero se miden: la cabeza gacha, rascando el suelo
  const left = job.next - tick, since = tick - (job.hitAt ?? -99); let want = L, v = 0.05, push = 0, run = false;
  const rush = () => Math.min(0.16, Math.max(0.03, (Math.abs(w.get(e, 'Position').x - w.get(f, 'Position').x) - L) / 2 / Math.max(1, left)));   // llegan a la vez que el golpe
  if (tick >= job.next) {
    hit = true; job.hitAt = tick; job.did = job.move; job.next = tick + every + Math.floor(rng() * 6); job.stage = 'fight';
    if (id !== 'sheep' && id !== 'goat') {
      job.hold = job.hold === 'lock' && rng() < 0.3 ? null : 'lock'; job.lockTo = job.hold ? job.next + 1 : 0; job.move = 'ram';   // traban y empujan; a veces se sueltan para volver a chocar
      job.sway = rng() < 0.5 ? -1 : 1;
    }
  } else if (id === 'sheep' && job.stage !== 'show') {
    job.stage = since < 6 ? 'fight' : left > 9 ? 'back' : 'run';
    if (job.stage === 'back') { want = L + 1.7; v = 0.045; } else if (job.stage === 'run') { want = L; v = rush(); run = true; }
  } else if (job.stage === 'show') { want = L + (id === 'sheep' ? 1.1 : 0.4); if (id === 'sheep' && left < 9) { job.stage = 'run'; want = L; v = rush(); run = true; } else if (left < 9) want = L; }
  if (job.hold === 'lock') { want = L - 0.08; push = Math.sin((tick - job.on) * 0.11) * 0.02 + job.sway * 0.006; }
  lineUp(ctx, e, f, want, v, push);
  for (const x of [e, f]) { const m = w.get(x, 'Mover'); m.path.length = 0; m.run = run; }
  for (const k of ['on', 'next', 'move', 'stage', 'hitAt', 'did', 'hold', 'lockTo']) other[k] = job[k];
  return hit;
}
// ¿Ya lo tiene enfrente? Los grandes se miden desde más lejos.
export const squared = (w, e, f, job) => { const p = w.get(e, 'Position'), q = w.get(f, 'Position'), d = Math.hypot(q.x - p.x, q.y - p.y); return d < (job.on ? 4.5 : Math.max(1.5, armsLength(w, e, f) + 0.5)); };
