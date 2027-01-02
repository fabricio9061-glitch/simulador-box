// La suricata, como vive de verdad (Kalahari Meerkat Project, Cambridge):
// · Vive en grupos que comparten una madriguera (world/warren.js). Casi siempre cría una sola, la hembra que manda; las demás la ayudan.
//   Cuando muere, ocupa su lugar la hembra más vieja que queda, por lo general una hija.
// · Come lo que desentierra: camina oliendo y escarba. Un lugar recién escarbado no tiene nada hasta que pasan unos días.
// · Mientras los demás escarban con la cabeza en el pozo, uno se sube a algo alto (un termitero, si hay) y vigila parado. Va diciendo
//   bajito "acá estoy" y, si ve algo, da el grito del águila o el de los cazadores de tierra (ai/inner.js: CALLS). Se turnan según quién comió.
// · Cuando el grupo sale, alguien se queda en la puerta con las crías. Las que ya salen siguen a los grandes pidiendo comida, y cualquiera
//   les da lo que encuentra: a las más chicas el escorpión muerto, después vivo y sin aguijón, y a las grandes entero. Así aprenden.
// · A la serpiente no le escapan: la rodean con la cola parada y le bufan hasta que se va.
// · A la mañana salen a la puerta y se paran a tomar sol de frente, con la panza oscura al calor.
import { kinds } from '../core/kinds.js';
import { onesOf } from '../world/kinds.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { isSnake } from '../data/snake-kinds.js?v=945';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { hash } from '../core/rng.js';
import { B } from '../world/biomes.js';
import { onRock } from '../world/ground.js';
import { isTermite } from '../world/savanna.js';
import { burrowById, residents, hideable } from '../world/warren.js';
import { bugToPeck } from '../world/insects.js';
import { catchLizard } from '../world/lizards.js';
import { pounceOn } from '../world/bite.js';
import { bugMenu } from '../data/bug-menu.js?v=945';
import { smellIsoca, isocaMeal } from '../world/toritos.js';
import { smellWorm, wormMeal } from '../world/worms.js';
import { onwardSpot } from './moving.js';
import { die } from '../world/critter-mind.js';
import { findPath } from './pathfinding.js';
import { tileOf, threatNear } from './senses.js';
import { mindOf, dangerAt, remember, bestMemory } from './mind.js';
import { memoOf, count } from './ethology.js';
import { lodgerScores, lodgingIn } from './lodgers.js?v=945';

export const isMeerkat = (w, e) => w.get(e, 'Species')?.id === 'meerkat';
const grown = (w, e) => lifeStage(w, e) !== 'young';
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
export const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const calmDown = (n, k) => { if (n.social != null) n.social = Math.min(1, n.social + k); };

// ---- el grupo ----
// Con quiénes vive: los de su misma madriguera (o, si no tienen, los que andan juntos).
export function gang(w, e, r = 16) {
  const b = w.get(e, 'Brain'), p = w.get(e, 'Position'), out = [];
  for (const o of kinds(w, 'meerkat', k => k === 'meerkat', 'Brain', 'Position', 'Health')) {
    if (o === e) continue;
    const ob = w.get(o, 'Brain');
    if (b.warren != null ? ob.warren === b.warren : dist(p, w.get(o, 'Position')) < r) out.push(o);
  }
  return out;
}
// La que manda: la hembra más vieja del grupo. Es la única que cría.
export function leads(w, e) {
  if (w.get(e, 'Sex')?.sex !== 'F' || !grown(w, e)) return false;
  const a = w.get(e, 'Age').ticks;
  return !gang(w, e).some(o => w.get(o, 'Sex')?.sex === 'F' && grown(w, o) && (w.get(o, 'Age').ticks > a || (w.get(o, 'Age').ticks === a && o < e)));
}

// ---- lo que hay bajo tierra ----
// Cada casilla escarbada queda vacía unos días. No se guarda con la partida: al volver, el suelo descansó.
const DUG = new WeakMap(), REST = 2.5 * TPD;
const dugOf = grid => { let m = DUG.get(grid); if (!m) DUG.set(grid, m = new Map()); return m; };
const RICH = { [B.savanna]: 1, [B.desert]: 0.85, [B.meadow]: 0.75, [B.forest]: 0.8, [B.jungle]: 0.8, [B.cherry]: 0.7, [B.hills]: 0.6, [B.beach]: 0.25, [B.frost]: 0.15, [B.waste]: 0.1 };
export function soil(grid, x, y, tick) {
  if (!grid.inside(x, y) || !grid.passable(x, y) || onRock(grid, x, y)) return 0;
  const i = y * grid.w + x, at = dugOf(grid).get(i);
  if (grid.built?.[i] || grid.farm?.[i]) return 0;
  return (RICH[grid.map.bio[i]] ?? 0.4) * (at == null ? 1 : Math.min(1, Math.max(0, (tick - at) / REST))) * (grid.weather === 'rain' ? 1.2 : 1);
}
export const emptied = (grid, x, y, tick) => { dugOf(grid).set(y * grid.w + x, tick); };   // la dejó vacía otro (ai/aardvarks.js)
const DEEP = 3;
// Un escorpión de verdad (world/scorpions.js) caminando cerca o metido en su cueva: lo encuentran por el olor, que desde el fondo de la
// cueva casi no sale. Si los huelen a todos por igual, en una semana no queda ninguno.
function smellScorpion(grid, x, y, r) {
  let best = null, bd = r;
  for (const c of onesOf(grid, 'scorpion')) if (c.k === 'scorpion' && !c.gone && c.s !== 'ride') { const d = Math.hypot(c.x - x, c.y - y) * (c.s === 'hole' ? DEEP : 1); if (d < bd) { bd = d; best = c; } }
  for (const c of onesOf(grid, 'lizard')) if (c.k === 'lizard' && !c.gone && !(c.z > 0.1)) { const d = Math.hypot(c.x - x, c.y - y) * (c.s === 'den' ? DEEP * 0.8 : 1.4); if (d < bd) { bd = d; best = c; } }   // y a la lagartija metida en su grieta
  return best;
}
// Qué sale del pozo. Nada aparece de la nada: es una isoca o un bicho torito que vivía ahí abajo (world/toritos.js), o un escorpión del lugar.
function unearth(grid, x, y, tick, rng, eater) {
  const s = soil(grid, x, y, tick), m = dugOf(grid);
  m.set(y * grid.w + x, tick);
  if (m.size > 4000) for (const [i, at] of m) if (tick - at > REST) m.delete(i);
  const sc = smellScorpion(grid, x + 0.5, y + 0.5, 1.6);
  if (sc?.k === 'lizard') { if (sc.s !== 'den' && Math.hypot(sc.x - x - 0.5, sc.y - y - 0.5) > 0.8 || rng() < 0.6) return null; const got = catchLizard(grid, rng, sc, eater, tick); return got < 1 ? { name: 'la cola de una lagartija', v: 0.04 } : { name: 'una lagartija', v: eater === 'suricata' ? 0.3 : 0.12 }; }
  if (sc && (sc.s !== 'hole' || rng() < 0.35)) { die(sc, eater); return { name: 'un escorpión', v: eater === 'suricata' ? 0.32 : 0.14, sting: true }; }   // la cueva es honda: muchas veces no llegan al fondo
  const bug = smellIsoca(grid, x + 0.5, y + 0.5, 1.3, tick), worm = !bug && eater === 'suricata' ? smellWorm(grid, x + 0.5, y + 0.5, 1.3, tick, true) : null;
  if (!(bug || worm) || rng() > (worm ? 0.65 : 0.8)) return null;           // la galería es honda: a veces no llega
  if (worm) { die(worm, eater); count(grid, 'suricataLombriz'); return { name: 'una lombriz', v: wormMeal(worm) * 0.6 }; }
  die(bug, eater); const meal = isocaMeal(bug); if (eater === 'suricata') meal.v = Math.min(0.5, meal.v * 1.3); return meal;   // pesa menos de un kilo: una isoca gorda le llena media panza
}
// Lo más cercano que huele bajo la tierra: una isoca o, donde la tierra es húmeda, una lombriz (llena menos: va por ella si está bastante más cerca).
function smellFood(grid, x, y, r, tick) {
  const g = smellIsoca(grid, x, y, r, tick), l = smellWorm(grid, x, y, Math.min(r, 5), tick, true); if (!g || !l) return g ?? l;
  return Math.hypot(l.x - x, l.y - y) * 1.6 < Math.hypot(g.x - x, g.y - y) ? l : g;
}
// Camina con la nariz contra el suelo: si en el camino huele algo, o ve un bicho grande, va para ahí en vez de seguir de largo.
function sniff(ctx, e, job) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain');
  const bug = bugToPeck(grid, p.x, p.y, 5, MEATY);
  if (bug && dangerAt(b, bug.x, bug.y) < 0.5 && goTo(ctx, e, Math.floor(bug.x), Math.floor(bug.y), { maxNodes: 200 })) { job.bug = bug; job.scent = true; job.label = 'Corre atrás de un bicho'; return; }
  const g = smellFood(grid, p.x, p.y, 5, tick);
  if (!g || soil(grid, Math.floor(g.x), Math.floor(g.y), tick) < 0.1 || dangerAt(b, g.x, g.y) > 0.5) return;
  if (!goTo(ctx, e, Math.floor(g.x), Math.floor(g.y), { maxNodes: 200 })) return;
  job.spot = [Math.floor(g.x), Math.floor(g.y)]; job.long = 34 + rng() * 26; job.scent = true; job.label = 'Olió algo bajo la tierra';
}
// Escarbar buscando comida. La usan la suricata y el tejón de la miel (ai/ratel.js), que mueve mucha más tierra.
export const GRUB = {
  label: 'Busca comida bajo tierra',
  start(ctx, e, job) {
    const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), [x, y] = tileOf(p), kat = isMeerkat(w, e);
    Object.assign(job, { t: 0, eat: 0, bug: null, scent: false, food: null, ok: false, holes: job.holes ?? 0 });
    const hun = w.get(e, 'Needs').hunger, bug = (kat && hun < 0.7 ? bugToPeck(grid, p.x, p.y, hun < 0.25 ? 17 : hun < 0.5 ? 12 : 8, MEATY) : null) ?? bugToPeck(grid, p.x, p.y, kat ? 4 : 2.5, bugMenu(kat ? 'meerkat' : 'ratel'));   // con hambre, la suricata va más lejos por un bicho grande
    if (bug && !((bug.k === 'ant' || bug.k === 'termite') && hun < 0.6 && !(kat && bug.k === 'termite')) && rng() < 0.8 && goTo(ctx, e, Math.floor(bug.x), Math.floor(bug.y), { maxNodes: 200 })) { job.bug = bug; job.ok = true; job.label = 'Corre atrás de un bicho'; return; }
    const trip = onwardSpot(ctx, e, x, y);                                // se muda porque acá no hay qué comer (moving.js), o va detrás de la que guía: ya no da vueltas a su madriguera
    const own = kat && !trip && !b.mv ? burrowById(grid, b.warren) : null, pals = kat ? gang(w, e, 12) : [];
    let best = null, bs = 0.12;
    for (let k = 0; k < 26; k++) {
      const r = k < 14 ? 1 + rng() * 4 : 4 + rng() * 7, a = rng() * 6.283, tx = Math.round(x + Math.cos(a) * r), ty = Math.round(y + Math.sin(a) * r), s0 = soil(grid, tx, ty, tick);
      if (!s0) continue;
      let s = s0 - r * 0.05 - dangerAt(b, tx, ty) * 0.6;
      if (own) s -= Math.max(0, Math.hypot(tx - own.x, ty - own.y) - 16) * 0.05;   // no se van lejos de casa
      for (const o of pals) { const q = w.get(o, 'Position'), d = Math.hypot(q.x - tx, q.y - ty); s += d < 1 ? -0.4 : d < 7 ? 0.03 : 0; }   // cerca de los suyos, pero cada uno en su pozo
      if (s > bs) { bs = s; best = [tx, ty]; }
    }
    const sc = rng() < 0.3 ? smellScorpion(grid, p.x, p.y, kat ? 6 : 8) : null;   // huele un escorpión: va derecho a sacarlo
    if (sc && !own || sc && Math.hypot(sc.x - own.x, sc.y - own.y) < 20) best = [Math.floor(sc.x), Math.floor(sc.y)];
    else {
      const low = w.get(e, 'Needs').hunger < 0.4, home = (X, Y) => !own || Math.hypot(X - own.x, Y - own.y) < (low ? 34 : 22);
      const g = (kat ? smellFood : smellIsoca)(grid, p.x, p.y, (kat ? 7 : 8) + (low ? 5 : 0), tick);   // huele una isoca bajo la tierra
      if (g && grid.passable(Math.floor(g.x), Math.floor(g.y)) && dangerAt(b, g.x, g.y) < 0.5 && home(g.x, g.y)) best = [Math.floor(g.x), Math.floor(g.y)];
      else if (trip) { best = trip; job.trip = true; }
      else {                                                              // acá no queda nada: camina más lejos, primero a donde ya encontró
        const m = bestMemory(b, 'food', p.x, p.y, 24, tick); let far = m && Math.hypot(m.x - p.x, m.y - p.y) > 5 && home(m.x, m.y) ? [Math.floor(m.x), Math.floor(m.y)] : null;
        for (let k = 0; k < 10 && !far; k++) { const a = rng() * 6.283, r = 7 + rng() * 6, X = Math.floor(p.x + Math.cos(a) * r), Y = Math.floor(p.y + Math.sin(a) * r); if (home(X, Y) && soil(grid, X, Y, tick) > 0.3 && dangerAt(b, X, Y) < 0.3) far = [X, Y]; }
        if (far) best = far;
      }
    }
    if (!best) return;
    job.spot = best; job.ok = goTo(ctx, e, best[0], best[1], { maxNodes: 500 }); job.label = job.trip ? b.mv?.rove ? 'Va a otro grupo a buscar pareja' : 'Se va a buscar un lugar con más comida' : kat ? 'Camina oliendo la tierra' : 'Anda con la nariz pegada al suelo'; job.trip = false;
    job.long = kat ? (smellFood(grid, best[0] + 0.5, best[1] + 0.5, 1.3, tick) ? 34 + rng() * 26 : 12 + rng() * 10) : 50 + rng() * 40;   // si ahí no huele a nada, prueba con unas pocas paladas y sigue
    job.nose = 0;
  },
  step(ctx, e, job) {
    if (!job.ok) return 'FAIL';
    const { w, grid, tick, rng } = ctx, n = w.get(e, 'Needs'), p = w.get(e, 'Position'), kat = isMeerkat(w, e);
    if (job.done) return --job.done > 0 ? 'RUNNING' : 'DONE';               // le está dando de comer a una cría
    if (job.eat) {
      if (--job.eat > 0) return 'RUNNING';
      const pup = kat && job.food ? beggar(w, e) : null;
      if (pup != null && n.hunger > 0.3) { job.give = pup; job.eat = 0; return feedPup(ctx, e, job, pup); }
      n.hunger = Math.min(1, n.hunger + (job.food?.v ?? 0.05) * (kat ? 1 : 0.7)); job.food = null;
      if (n.hunger >= 0.97 || ++job.holes > 7) return 'DONE';
      this.start(ctx, e, job); return job.ok ? 'RUNNING' : 'DONE';
    }
    if (job.bug) {
      if (job.bug.gone) { job.bug = null; return 'DONE'; }
      const d = dist(job.bug, p);
      if (d < 0.8) { const k = job.bug.k; die(job.bug, kat ? 'suricata' : 'tejón'); job.food = { name: BUG[k] ?? 'un bicho', v: k === 'ant' ? 0.02 : k === 'termite' ? (kat ? 0.06 : 0.03) : !kat ? 0.08 : k === 'torito' ? 0.4 : k === 'isoca' ? 0.3 : k === 'fly' || k === 'maggot' ? 0.1 : k === 'mosquito' ? 0.04 : 0.22 }; job.bug = null; job.eat = 14; job.label = `Se come ${job.food.name}`; return 'RUNNING'; }
      // El grillo salta apenas la tiene cerca: por eso, a un paso, se le tira encima con las dos manos. Si le erra, lo corre un rato más.
      if (d < 1.35 && job.bug.s !== 'hop' && tick >= (job.snap ?? 0)) {
        job.snap = tick + 25;
        if (rng() < (kat ? 0.6 : 0.35) && pounceOn(w, grid, e, job.bug.x, job.bug.y, tick)) return 'RUNNING';   // cayó justo encima: en el próximo paso lo muerde
      }
      if (walking(ctx, e)) return 'RUNNING';
      if (++job.t > 4 || d > 6 || !goTo(ctx, e, Math.floor(job.bug.x), Math.floor(job.bug.y), { maxNodes: 200 })) return 'DONE';
      return 'RUNNING';
    }
    if (walking(ctx, e)) { if (kat && !job.scent && ++job.nose % 15 === 0) sniff(ctx, e, job); return 'RUNNING'; }
    job.scent = false;
    if (++job.t % 9 === 0) burst(p.x + (p.face ?? 1) * 0.3, p.y, 'soil', rng);
    job.label = 'Escarba buscando bichos';
    if (kat && job.t % 24 > 18) job.scan = true; else job.scan = false;    // cada tanto saca la cabeza y mira
    if (job.t < job.long) return 'RUNNING';
    job.food = unearth(grid, job.spot[0], job.spot[1], tick, rng, kat ? 'suricata' : 'tejón');
    if (job.food) remember(w.get(e, 'Brain'), 'food', p.x, p.y, tick, 0.5);
    if (!job.food) { if (++job.holes > 7) return 'DONE'; this.start(ctx, e, job); return job.ok ? 'RUNNING' : 'DONE'; }
    if (job.food.sting) { count(grid, kat ? 'suricataEscorpion' : 'tejonEscorpion'); job.label = kat ? 'Le arranca el aguijón a un escorpión' : 'Se come un escorpión, con aguijón y todo'; job.eat = 34; }   // el veneno no les hace casi nada
    else { job.label = `Se come ${job.food.name}`; job.eat = 18; }
    return 'RUNNING';
  },
  end(ctx, e, job) { if (!job.ok) memoOf(ctx.w.get(e, 'Brain')).grubAt = ctx.tick + 60; },
};
const MEATY = new Set(['cricket', 'hopper', 'caterpillar', 'beetle', 'spider', 'maggot', 'torito', 'isoca']);   // los que valen una corrida
const BUG = { spider: 'una araña', cricket: 'un grillo', hopper: 'un saltamontes', caterpillar: 'una oruga', ant: 'una hormiga', termite: 'una termita', butterfly: 'una mariposa', fly: 'una mosca', mosquito: 'un mosquito', maggot: 'una larva', beetle: 'un escarabajo', dragonfly: 'una libélula', nymph: 'una cría de libélula', isoca: 'una isoca', torito: 'un bicho torito' };

// ---- darles de comer a las crías y enseñarles ----
const begging = (w, o) => isMeerkat(w, o) && !grown(w, o) && !w.get(o, 'Brain').kit && !w.get(o, 'Brain').asleep && (w.get(o, 'Needs')?.hunger ?? 1) < 0.85;
function beggar(w, e) {
  const p = w.get(e, 'Position'); let best = null, bs = 0;
  for (const o of gang(w, e, 9)) {
    if (!begging(w, o)) continue;
    const d = dist(p, w.get(o, 'Position')); if (d > 7) continue;
    const s = 1.2 - w.get(o, 'Needs').hunger - d * 0.06; if (s > bs) { bs = s; best = o; }   // a la que más pide
  }
  return best;
}
function feedPup(ctx, e, job, pup) {
  const { w, grid, tick } = ctx, q = w.get(pup, 'Position'), p = w.get(e, 'Position'), pn = w.get(pup, 'Needs'), pb = w.get(pup, 'Brain'), f = job.food;
  if (dist(p, q) > 1.4) { w.get(e, 'Brain').give = { pup, food: f, at: tick }; return 'DONE'; }   // se la lleva (GivePup)
  p.face = q.x >= p.x ? 1 : -1;
  pn.hunger = Math.min(1, pn.hunger + f.v * 2); calmDown(pn, 0.1); calmDown(w.get(e, 'Needs'), 0.05);
  pb.hold = { until: tick + 26, score: 1.4, label: 'Come lo que le trajeron' }; pb.nextThink = tick;
  count(grid, 'suricataDaComida'); w.get(e, 'Brain').give = null; job.food = null;
  if (f.sting) {                                                          // la lección, según la edad
    const age = (w.get(pup, 'Age')?.ticks ?? 0) / TPD, M = memoOf(pb); M.lessons = (M.lessons ?? 0) + 1;
    job.label = age < 3 ? 'Le da a la cría un escorpión muerto' : age < 5.5 ? 'Le da a la cría un escorpión vivo, sin el aguijón' : 'Le da a la cría un escorpión entero, para que aprenda';
    count(grid, 'suricataEnseña');
  } else job.label = `Le da a una cría ${f.name}`;
  job.done = 26;
  return 'RUNNING';
}

// ---- dónde vigilar ----
// Lo más alto que haya a mano: un termitero. Si no hay, el montículo de la madriguera o un lugar despejado entre los que comen.
function lookout(ctx, e, pals) {
  const { w, grid } = ctx, p = w.get(e, 'Position'); let cx = p.x, cy = p.y;
  for (const o of pals) { const q = w.get(o, 'Position'); cx += q.x; cy += q.y; }
  cx /= pals.length + 1; cy /= pals.length + 1;
  let best = null, bd = 11;
  for (const a of grid.anthills ?? []) {
    if (a.dead || a.ants < 12 || !isTermite(grid, a)) continue;
    const d = Math.hypot(a.x + 0.5 - cx, a.y + 0.7 - cy); if (d < bd) { bd = d; best = { x: a.x, y: a.y, up: a }; }
  }
  const own = burrowById(grid, w.get(e, 'Brain').warren);
  if (!best && own && Math.hypot(own.x - cx, own.y - cy) < 7) best = { x: own.x, y: own.y };
  return best ?? { x: Math.floor(cx), y: Math.floor(cy) };
}
const snakeBy = (w, e, r) => {
  const p = w.get(e, 'Position'); let best = null, bd = r;
  for (const o of kinds(w, 'snake', isSnake, 'Position', 'Health')) { if (w.get(o, 'Brain')?.asleep || w.get(o, 'Brain')?.buried) continue; const d = dist(p, w.get(o, 'Position')); if (d < bd) { bd = d; best = o; } }
  return best;
};

// ---- sus ganas (ai/utility.js, al final) ----
export function meerkatScores(ctx, e, o) {
  const { w, grid, tick, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), M = memoOf(b), job = b.job?.type, adult = grown(w, e), m = mindOf(w, e); let own = burrowById(grid, b.warren);
  if (b.kit || o.FleeFire > 0) return;
  if (own && b.mv) { const q = w.get(e, 'Position'); if (Math.hypot(own.x - q.x, own.y - q.y) > 10) { own = null; o.HoleUp = 0; } }   // de mudanza no vuelve a dormir a la vieja
  const night = clock.isNight, hour = clock.hour, pals = gang(w, e, 14), p = w.get(e, 'Position');
  // Se metió alguien en la madriguera: cada una decide si lo deja o lo echa (ai/lodgers.js).
  if (own && hideable(own) && lodgerScores(ctx, e, own, o)) return;
  // De noche, todos adentro: no salen hasta que hay sol.
  // La que tiene hambre y ya descansó no espera al sol: sale con la primera luz y estira la tarde; la que se está muriendo, hasta que oscurece del todo.
  const starved = (n.hunger < 0.12 && hour >= 5 && hour < 20.5 || n.hunger < 0.35 && hour >= 6 && hour < 19.7) && n.energy > 0.35;
  if ((night || hour < 7.2 || hour > 18.6) && !starved && own && hideable(own)) {
    for (const k of ['Grub', 'EatBerries', 'Wander', 'Play', 'Investigate', 'Loaf', 'Regroup', 'Mate']) o[k] = 0;
    o.HoleUp = Math.max(o.HoleUp ?? 0, 1.15); if (o.Sleep > 0) o.Sleep = Math.max(o.Sleep, 1.3);
    return;
  }
  // De día viven comiendo: las de verdad buscan de cinco a ocho horas, bicho por bicho. Acá esperaban a tener mucha hambre, comían una hora y media
  // y se les iba el día. El susto tampoco las tiene encerradas con la panza a medias.
  if (n.hunger < 0.65 && !b.inDen || n.hunger < 0.55) o.HoleUp = 0;
  if (n.hunger < 0.85 && o.Grub > 0 && !(o.Flee > 0)) o.Grub = Math.max(o.Grub, 0.5 + (0.8 - n.hunger) * 0.9);
  if (o.EatBerries > 0) o.EatBerries = Math.max(o.EatBerries, (o.Grub ?? 0) + 0.04);   // el hambre aprieta y hay fruta a mano: la come, y de paso toma agua
  // Una serpiente: si hay con quién, van todos.
  const sn = tick >= (M.mobAt ?? 0) && n.hunger > 0.25 && !b.asleep && !b.inDen ? snakeBy(w, e, job === 'Mob' ? 9 : 6.5) : null, near = sn == null ? [] : pals.filter(x => grown(w, x) && dist(w.get(x, 'Position'), p) < 12);
  if (sn != null && adult && near.length >= 1) { o.Mob = 2.3; o.Flee = 0; o.Alert = 0; o.Hunt = 0; M.snake = sn; return; }
  // Con hambre no corre a la madriguera por uno que pasa lejos: se para, lo mira y sigue comiendo. Se les iba la quinta parte del día en corridas.
  if (o.Flee > 0 && n.hunger < 0.5 && !b.inDen) { const t = threatNear(w, e); if (!t || t.d > 6) { o.Flee = 0; o.Alert = Math.min(o.Alert ?? 0, 0.5); } }
  if (o.Flee > 0) return;
  if (!adult) { if (n.hunger < 0.8) o.Follow = Math.max(o.Follow ?? 0, 0.3); return; }
  const fine = n.hunger > 0.45 && n.energy > 0.25;
  if (b.give && tick - b.give.at < 200 && w.has(b.give.pup, 'Health')) o.GivePup = 1.6; else b.give = null;
  // A tomar sol apenas salen.
  if (own && grid.weather !== 'rain' && hour < 9.5 && M.sun !== Math.floor(tick / TPD) && n.hunger > 0.3 && Math.hypot(own.x - p.x, own.y - p.y) < 8) o.SunBath = job === 'SunBath' ? 0.95 : 0.85;
  // La niñera: hay crías adentro y nadie en la puerta.
  if (own && fine) {
    const kits = residents(w, own.id, tick).kits;
    const sitter = kits.length && pals.some(x => w.get(x, 'Brain').job?.type === 'Babysit');
    if (kits.length && (job === 'Babysit' || (!sitter && tick >= (M.satAt ?? 0)))) o.Babysit = job === 'Babysit' ? (n.hunger > 0.5 ? 0.9 : 0.4) : 0.5 + 0.25 * m.social;
  }
  // El centinela: hay varios comiendo afuera y nadie vigila. Va el que comió; el miedoso se ofrece menos, el que recién vigiló, no.
  const out = pals.filter(x => !w.get(x, 'Brain').inDen && !w.get(x, 'Brain').asleep), busy = out.some(x => w.get(x, 'Brain').job?.type === 'Sentinel' && dist(w.get(x, 'Position'), p) < 16);
  if (job === 'Sentinel') o.Sentinel = n.hunger > 0.4 && out.length ? 1.05 : 0.2;
  else if (out.length >= 2 && !busy && n.hunger > 0.55 && n.energy > 0.3 && tick >= (M.guardAt ?? 0)) o.Sentinel = 0.35 + 0.45 * n.hunger + 0.15 * m.bold;
  M.guarded = busy ? tick : M.guarded;
  if (o.Grub > 0 && tick < (M.grubAt ?? 0)) o.Grub = 0;
  if (n.hunger > 0.85 && !busy && o.Grub) o.Grub *= 0.7;
}
// Con un centinela arriba, los que comen levantan mucho menos la cabeza.
export const guarded = (w, e, tick) => tick - (memoOf(w.get(e, 'Brain')).guarded ?? -1e9) < 60;

// ---- las tareas ----
export const MEERKAT_JOBS = {
  Grub: GRUB,
  GivePup: {
    label: 'Le lleva comida a una cría',
    start(ctx, e, job) { const g = ctx.w.get(e, 'Brain').give; job.pup = g?.pup; job.food = g?.food; job.n = 0; job.ok = !!g?.food && ctx.w.has(g.pup, 'Health'); },
    step(ctx, e, job) {
      const { w } = ctx;
      if (job.done) return --job.done > 0 ? 'RUNNING' : 'DONE';
      if (!job.ok || !w.has(job.pup, 'Health') || ++job.n > 160) { w.get(e, 'Brain').give = null; return 'FAIL'; }
      const p = w.get(e, 'Position'), q = w.get(job.pup, 'Position');
      if (dist(p, q) <= 1.4) { w.get(e, 'Mover').path = []; feedPup(ctx, e, job, job.pup); return 'RUNNING'; }
      if ((!walking(ctx, e) || job.n % 15 === 0) && !goTo(ctx, e, Math.floor(q.x), Math.floor(q.y), { maxNodes: 300 })) return 'FAIL';
      return 'RUNNING';
    },
  },
  Sentinel: {
    label: 'Va a buscar un lugar alto para vigilar',
    start(ctx, e, job) {
      const L = lookout(ctx, e, gang(ctx.w, e, 14).filter(x => !ctx.w.get(x, 'Brain').inDen)); job.t = 0; job.up = !!L.up; job.at = L;
      job.ok = goTo(ctx, e, L.x, L.y, { adjacent: job.up, maxNodes: 700 }); job.long = 260 + ctx.rng() * 340;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), n = w.get(e, 'Needs');
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (job.up && !job.from) {                                          // trepa a la torre
        if (job.at.up.dead) return 'FAIL';
        job.from = { x: p.x, y: p.y }; job.climb = 0;
      }
      if (job.up && job.climb < 14) {
        const u = ++job.climb / 14; job.pz = Math.max(0.01, u * 1.3); p.x = job.from.x + (job.at.x + 0.5 - job.from.x) * u; p.y = job.from.y + (job.at.y + 0.82 - job.from.y) * u;
        return 'RUNNING';
      }
      if (job.t++ === 0) { count(grid, job.up ? 'suricataVigilaAlto' : 'suricataVigila'); p.face = rng() < 0.5 ? 1 : -1; }
      job.scan = true;
      job.label = job.up ? 'De centinela, arriba de un termitero' : 'De centinela, en dos patas';
      if (job.t % 55 === 0) p.face = -p.face;
      if (job.t % 150 === 40) floatText(p.x, p.y - 1.4, 'pip... pip...', '#e8dcc0');    // "acá estoy, todo bien"
      return job.t > job.long || n.hunger < 0.4 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w } = ctx; job.pz = 0;
      if (job.from) { const p = w.get(e, 'Position'); p.x = job.from.x; p.y = job.from.y; }   // baja de la torre
      memoOf(w.get(e, 'Brain')).guardAt = ctx.tick + Math.round((job.t > 60 ? 0.12 + ctx.rng() * 0.15 : 0.03) * TPD);
    },
  },
  Babysit: {
    label: 'Se queda a cuidar a las crías',
    start(ctx, e, job) { const o = burrowById(ctx.grid, ctx.w.get(e, 'Brain').warren); job.id = o?.id; job.t = 0; job.ok = !!o && goTo(ctx, e, o.x, o.y, { maxNodes: 900 }); },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, o = burrowById(grid, job.id), n = w.get(e, 'Needs'), p = w.get(e, 'Position');
      if (!job.ok || !o) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (job.t++ === 0) count(grid, 'suricataNiñera');
      if (job.t % 90 === 1) { job.sit = rng() < 0.45; p.face = rng() < 0.5 ? 1 : -1; }
      job.scan = !job.sit; const L = w.get(e, 'Brain').lodge;
      if (L && L.d !== 'tolera' && lodgingIn(w, L.v, o.id)) { job.sit = false; job.scan = true; job.label = 'Vigila al que se metió en la madriguera'; } else
      job.label = 'Cuida a las crías en la puerta de la madriguera';
      return n.hunger < 0.35 || (n.thirst ?? 1) < 0.2 || (job.t % 40 === 0 && !residents(w, o.id, tick).kits.length) || job.t > 1500 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) { memoOf(ctx.w.get(e, 'Brain')).satAt = ctx.tick + Math.round((job.t > 300 ? 0.6 : 0.05) * TPD); },
  },
  SunBath: {
    label: 'Sale a tomar sol',
    start(ctx, e, job) {
      const { w, grid, rng } = ctx, o = burrowById(grid, w.get(e, 'Brain').warren); job.t = 0; job.long = 130 + rng() * 170; job.ok = !!o; if (!o) return;
      for (let k = 0; k < 8; k++) { const x = o.x + Math.round((rng() - 0.5) * 4), y = o.y + Math.round(rng() * 2); if (grid.passable(x, y) && goTo(ctx, e, x, y, { maxNodes: 200 })) return; }
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (job.t++ === 0) { ctx.w.get(e, 'Position').face = 1; count(ctx.grid, 'suricataSol'); }   // todos para el mismo lado: el sol sale por el este
      job.label = 'Toma sol en dos patas para calentarse'; job.scan = true;
      return job.t > job.long ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { memoOf(ctx.w.get(e, 'Brain')).sun = Math.floor(ctx.tick / TPD); },
  },
  Mob: {
    label: '¡Una serpiente! Va con los demás a echarla',
    start(ctx, e, job) {
      const { w, tick } = ctx; job.foe = memoOf(w.get(e, 'Brain')).snake; job.t = 0; job.a = hash(e, 3, 7) * 6.283; job.ok = job.foe != null && w.has(job.foe, 'Health');
      if (job.ok) for (const o of gang(w, e, 14)) { const b = w.get(o, 'Brain'); if (!b.asleep && !b.inDen && b.job?.type !== 'Mob') b.nextThink = tick; }   // los llama
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx;
      if (!job.ok || !w.has(job.foe, 'Health')) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.foe, 'Position'), d = dist(p, q);
      if (d > 11 || job.t > 420) return 'DONE';
      job.close = d < 3.2; w.get(e, 'Mover').run = d > 4;
      if (job.t++ % 12 === 0) {
        const r = 1.9 + 0.5 * Math.sin(job.t / 9 + job.a), a = job.a + job.t * 0.006, x = Math.floor(q.x + Math.cos(a) * r), y = Math.floor(q.y + Math.sin(a) * r);
        if (grid.inside(x, y) && grid.passable(x, y)) goTo(ctx, e, x, y, { maxNodes: 160 });
      }
      if (!walking(ctx, e)) p.face = q.x >= p.x ? 1 : -1;
      if (!job.close) return 'RUNNING';
      if (!job.met) { job.met = true; count(grid, 'suricataSerpiente'); }
      job.label = 'Rodea a la serpiente con la cola parada y le bufa';
      if (job.t % 34 === 5) floatText(p.x, p.y - 1, '¡Jjj! ¡Jjj!', '#ffd98a');
      const sb = w.get(job.foe, 'Brain'), ring = gang(w, e, 14).filter(o => w.get(o, 'Brain').job?.close).length + 1;
      if (sb && ring >= 2 && rng() < 0.004 * ring) {                      // la serpiente afloja: demasiados
        sb.retreat = { x: p.x, y: p.y, until: tick + 260 }; sb.nextThink = tick; (sb.cooldown ??= {}).Hunt = tick + 900; count(grid, 'suricataEcha');
        for (const o of [e, ...gang(w, e, 14)]) memoOf(w.get(o, 'Brain')).mobAt = tick + 500;
        return 'DONE';
      }
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
};

// ---- en palabras ----
export function meerkatThought(w, e) {
  if (!isMeerkat(w, e)) return '';
  const b = w.get(e, 'Brain'), j = b.job;
  switch (j?.type) {
    case 'Grub': return j.food?.sting ? 'Un escorpión. Le saco el aguijón de un mordisco y listo.' : j.eat ? 'Mmm, crujiente.' : 'Huelo algo acá abajo. Escarbo.';
    case 'Sentinel': return j.up ? 'Desde acá veo todo. Si aparece algo, grito.' : 'Me toca vigilar: los demás comen tranquilos.';
    case 'Babysit': return 'Me quedo con las crías hasta que vuelvan los demás.';
    case 'SunBath': return 'Qué fría estuvo la noche. La panza al sol, y a trabajar.';
    case 'Mob': return '¡Todos juntos! Con la cola parada parecemos más grandes.';
    case 'GivePup': return 'Tomá, chiquita: esto es para vos.';
  }
  return !grown(w, e) && !b.asleep && !b.kit && (w.get(e, 'Needs')?.hunger ?? 1) < 0.6 ? '¡Ñi, ñi, ñi! ¿Me das?' : '';
}
export function meerkatText(w, e) {
  if (!isMeerkat(w, e)) return '';
  const n = gang(w, e).length + 1, les = memoOf(w.get(e, 'Brain')).lessons, F = w.get(e, 'Sex')?.sex === 'F';
  const out = [n > 1 ? `Su grupo son ${n}` : 'Se quedó sin grupo'];
  if (grown(w, e)) out.push(leads(w, e) ? 'es la hembra que manda: la única del grupo que tiene crías' : F ? 'ayuda a criar a las crías de la que manda' : 'ayuda a cuidar y alimentar a las crías');
  else if (les) out.push(`le enseñaron ${les} ${les === 1 ? 'vez' : 'veces'} a comer escorpiones`);
  return out.join(' · ');
}
