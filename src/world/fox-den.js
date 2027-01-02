// La madriguera de los zorros. El zorro grande duerme afuera casi todo el año: la madriguera es para criar. Se guarda con
// las demás (grid.burrows, sp: 'fox'), pero la vida adentro es otra, así que está aparte de world/warren.js.
// · La zorra preñada busca dónde parir: vuelve a la suya del año pasado, se queda con una abandonada, agranda una de conejos
//   (los de adentro escapan por otra boca) o cava una nueva en tierra blanda, tapada y lejos del agua.
// · Pare adentro. Los primeros días casi no se separa de los cachorros: les da calor y leche.
// · El padre y la madre cazan para ellos: el conejo o la gallina los llevan enteros en la boca hasta la entrada, y con la
//   panza llena devuelven comida. Todo sale de presas de verdad y de su propia panza.
// · Los cachorros pasan los primeros días adentro. Después asoman, juegan junto a la boca, comen lo que les dejan y corren
//   adentro si ven un lobo, un oso, un jaguar, un águila o una persona. De más grandes la dejan y salen con la madre.
import { giveMilk } from './reserves.js';
import { dozes } from '../ai/sleep.js';
import { SPECIES } from '../data/species.js';
import { coldAt } from './frost.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText, burst } from '../core/fx.js';
import { clamp } from '../core/math.js';
import { lifeStage } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { tileOf, preyNear } from '../ai/senses.js';
import { closeIn, bodyFood } from '../ai/reach.js';
import { mindOf, dangerAt, remember } from '../ai/mind.js';
import { scentTrail } from '../ai/smell.js';
import { myKill, forgetKill, uncover } from '../ai/larder.js';
import { suckling } from './animal-life.js';
import { count } from '../ai/ethology.js';
import { troubleText } from './den-trouble.js';
import { burrowById, residents, siteScore, bolt, note, nextBurrow, hideable, done, NAMES } from './warren.js';

import { fussOver, awayFrom, readyToMove, MOVE_JOBS } from './fox-move.js';

export const CUB_IN = 2, CUB_HOME = 5, CUB_MEAT = 1.1;             // días adentro; días que vive en la madriguera; desde cuándo come carne
const DIG_DAYS = 0.9, SMALL = 12, PILE = 8, CUB_MEAL = 3;           // SMALL: la presa más grande que lleva en la boca (carne); PILE: cuánto dejan junto a la boca
const need = v => (1 - v) ** 2;
const isFox = (w, e) => w.get(e, 'Species')?.id === 'fox';
export const foxDen = (grid, b) => { const o = burrowById(grid, b?.warren); return o?.sp === 'fox' ? o : null; };

const goTo = (ctx, e, x, y, opts) => {
  const [a, b] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, a, b, x, y, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
const toDen = (ctx, e, x, y) => { const p = ctx.w.get(e, 'Position'); return Math.hypot(x + 0.5 - p.x, y + 0.5 - p.y); };
const enter = (b, o, tick) => { b.inDen = true; b.burrow = o.id; o.used = tick; };
const leave = b => { b.inDen = false; b.burrow = null; b.asleep = false; };
const ageOf = (w, e) => (w.get(e, 'Age')?.ticks ?? 0) / TPD;

// Los cachorros que viven en una madriguera, por padre y por madre (se junta una vez por tick).
let fam = { tick: -1, w: null, m: new Map() };
export function denCubs(w, e, tick) {
  if (fam.tick !== tick || fam.w !== w) {
    const m = new Map();
    for (const c of w.query('Brain', 'Family', 'Species', 'Health')) {
      if (!isFox(w, c) || w.get(c, 'Brain').warren == null || lifeStage(w, c) !== 'young') continue;
      const f = w.get(c, 'Family');
      for (const p of [f.mother, f.father]) if (p != null) m.has(p) ? m.get(p).push(c) : m.set(p, [c]);
    }
    fam = { tick, w, m };
  }
  return (fam.m.get(e) ?? []).filter(c => w.has(c, 'Health') && w.get(c, 'Brain').warren != null);
}
// Lo que los padres dejaron junto a la boca.
function pileOf(w, o) {
  const out = [];
  for (const c of w.query('Carcass', 'Position')) {
    const car = w.get(c, 'Carcass'), q = w.get(c, 'Position');
    if (car.den === o.id && car.meat > 0 && Math.hypot(q.x - o.x - 0.5, q.y - o.y - 0.5) < 2.2) out.push(c);
  }
  return out;
}
const meatIn = (w, pile) => pile.reduce((t, c) => t + w.get(c, 'Carcass').meat, 0);

// Lo que hace correr adentro a un cachorro: los que se comen a un zorro, el águila y la gente, despiertos y a la vista.
const SCARY = new Set(['lion', 'wolf', 'bear', 'human']), SCARY_C = new Set(['jaguar', 'eagle', 'caiman']);
const scares = new Map();
function menace(ctx, o) {
  const { w, grid, tick } = ctx, c = scares.get(o.id);
  if (c && c.grid === grid && tick >= c.at && tick < c.at + 12) return c.k;
  let k = null;
  for (const e of w.query('Species', 'Position', 'Health')) {
    const id = w.get(e, 'Species').id;
    if (!SCARY.has(id) || w.get(e, 'Brain')?.asleep || w.get(e, 'Brain')?.inside) continue;
    const q = w.get(e, 'Position');
    if (Math.hypot(q.x - o.x, q.y - o.y) < 7) { k = id; break; }
  }
  if (!k) for (const q of grid.critters ?? []) if (SCARY_C.has(q.k) && !q.gone && Math.hypot(q.x - o.x, q.y - o.y) < 6) { k = q.k; break; }
  scares.set(o.id, { at: tick, k, grid });
  return k;
}

// ---------------- sus ganas (desde ai/utility.js, después de las de siempre) ----------------
export function denScores(ctx, e, o) {
  const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), job = b.job?.type;
  if (w.has(e, 'Livestock')) return;
  const own = foxDen(grid, b);
  if (b.warren != null && !own) { b.warren = null; b.kit = false; }   // se inundó o se derrumbó
  b.denSkip = null;
  if (lifeStage(w, e) === 'young') { if (own) cubScores(ctx, e, o, own, b, n, job); return; }
  const preg = w.get(e, 'Pregnancy'), thirst = n.thirst ?? 1, fine = n.hunger > 0.3 && thirst > 0.3;
  if (preg) {
    const left = (preg.dueAt - tick) / TPD, ready = own && done(own);
    if (!ready && left < SPECIES.fox.gestationDays * 0.7 && fine && n.energy > 0.25) o.DenDig = (left < 1.5 ? 0.95 : 0.5) + (job === 'DenDig' ? 0.1 : 0);
    if (own && hideable(own) && left < 0.3) { o.DenNest = 2.2; return; }
  } else if (job === 'DenNest') { o.DenNest = 2.2; return; }
  const cubs = denCubs(w, e, tick);
  if (!cubs.length) return;
  if (own && !done(own) && fine) o.DenDig = job === 'DenDig' ? 0.45 : 0.35;   // parió con el túnel a medias: lo termina de a ratos
  const home = burrowById(grid, w.get(cubs[0], 'Brain').warren);
  if (!home) return;
  b.home = [home.x, home.y];                                              // mientras cría, su querencia es la madriguera
  if (o.Flee > 0 || o.FleeFire > 0 || o.Protect > 0 || o.Threaten > 0.9 || o.Charge > 0.9) return;
  const fem = w.get(e, 'Sex')?.sex === 'F';
  if (fem) {                                                              // si no se siente segura, los muda (world/fox-move.js)
    fussOver(ctx, e, home, cubs, menace(ctx, home));
    if (job === 'DenMove' || readyToMove(ctx, e, cubs) && thirst > 0.15) o.DenMove = 1.7;
    else if (b.moving && fine && n.energy > 0.2) o.DenDig = job === 'DenDig' ? 1.05 : 0.9;   // primero, la nueva
  }
  const kits = cubs.some(c => w.get(c, 'Brain').kit);
  const hungry = Math.min(...cubs.map(c => w.get(c, 'Needs').hunger)), age = Math.max(...cubs.map(c => ageOf(w, c))), pile = meatIn(w, pileOf(w, home));
  // Lo que está junto a la boca es para los cachorros (y para la madre mientras les da la leche): el padre no lo toca salvo que se muera de hambre.
  if (n.hunger > (fem ? kits ? 0.6 : 0.45 : 0.2)) b.denSkip = home.id;
  // Darles de comer adentro: ella, la leche; él, lo que trae en la panza cuando ya comen carne (o si la madre no está).
  const milk = fem && cubs.some(c => suckling(w, c)), able = milk ? n.hunger > (job === 'DenTend' ? 0.2 : 0.35) : n.hunger > (job === 'DenTend' ? 0.45 : 0.6) && age >= CUB_MEAT;
  const inside = cubs.some(c => w.get(c, 'Brain').inDen && w.get(c, 'Needs').hunger < (job === 'DenTend' ? 0.95 : 0.6));
  if (able && thirst > 0.12 && (inside || milk && hungry < 0.45)) o.DenTend = need(hungry) * 1.5 + 0.55;
  if (fem && age < 0.8 && n.hunger > 0.45 && thirst > 0.4) o.DenTend = Math.max(o.DenTend ?? 0, 0.75);   // recién nacidos: no los deja
  // Llevarles la presa.
  const kill = myKill(w, b, tick);
  if (kill?.car.den === home.id) o.Larder = 0;
  else if (kill && PREY[kill.car.id] && (kill.car.m0 ?? kill.car.meat) <= SMALL && kill.car.meat > 1 && pile < PILE && n.hunger > 0.35 && toDen(ctx, e, kill.x, kill.y) < 45) o.DenFood = 1.55;
  // Cazar para ellos aunque él no tenga hambre.
  if (hungry < 0.75 && pile < 2 && thirst > 0.4 && n.energy > 0.3 && !(o.DenFood > 0)) {
    if (job === 'Hunt') o.Hunt = Math.max(o.Hunt ?? 0, 0.6);
    else if (tick >= (b.denLook ?? 0)) {
      b.denLook = tick + 30; b.denPrey = preyNear(w, e, SPECIES.fox.sight * 1.2, tick) != null;
    }
    if (b.denPrey) o.Hunt = Math.max(o.Hunt ?? 0, 0.6);
    else if (scentTrail(b, tick)) o.Track = Math.max(o.Track ?? 0, 0.45);
  }
}
function cubScores(ctx, e, o, own, b, n, job) {
  const { w, tick } = ctx, age = ageOf(w, e), f = w.get(e, 'Family');
  const mom = f?.mother != null && w.has(f.mother, 'Health') ? f.mother : null, dad = f?.father != null && w.has(f.father, 'Health') ? f.father : null;
  const alone = mom == null && dad == null;
  if (b.held != null) { for (const k of Object.keys(o)) o[k] = 0; o.DenCarried = 5; return; }   // en la boca de la madre
  if (b.kit) {
    if (age < CUB_IN && !(alone && age > CUB_MEAT && n.hunger < 0.3)) { for (const k of Object.keys(o)) o[k] = 0; o.DenStay = 4; return; }
    b.kit = false; leave(b);
    floatText(own.x + 0.5, own.y - 0.2, 'Se asoma por primera vez', '#f0d8b0'); note(own, tick, `${w.get(e, 'Sex')?.sex === 'F' ? 'Una zorrita' : 'Un zorrito'} se asomó por primera vez`); count(ctx.grid, 'zorritoSale');
  }
  if (age > CUB_HOME || (alone && n.hunger < 0.3)) {                       // ya anda con la madre (o quedó solo y tiene que arreglárselas)
    b.warren = null; leave(b);
    note(own, tick, alone ? 'Un cachorro se quedó solo y salió a buscar comida' : 'Un cachorro ya sale con su madre'); return;
  }
  if (o.FleeFire > 0) return;
  const d = toDen(ctx, e, own.x, own.y), scare = menace(ctx, own);
  if (scare) b.denWhy = scare;
  o.DenHide = scare ? 2.7 : job === 'DenHide' ? 1.3 : 0;
  o.Follow = 0; o.Regroup = 0; o.Investigate = 0; o.Shelter = 0; o.Loaf = 0; o.Track = 0; o.RaidBurrow = 0; o.Wander = 0;
  if (n.hunger > 0.12) { o.Hunt = 0; o.EatBerries = 0; o.Root = 0; }
  if ((n.thirst ?? 1) > 0.25) o.Drink = 0;                                 // la leche también le quita la sed
  if (mom == null || toDen(ctx, mom, own.x, own.y) > 6 || w.get(mom, 'Needs').hunger < 0.35) o.Nurse = 0;      // la espera, no sale a buscarla; flaca, ella se va a comer antes que dar más leche
  if (d > 5) o.Play = 0;
  o.DenRoam = d > 5 ? 0.7 : 0.1;
  if (n.hunger < (job === 'DenEat' ? 0.95 : 0.8) && pileOf(w, own).length) o.DenEat = need(n.hunger) * 1.6 + 0.5;
}
// ¿Duerme en la madriguera? El cachorro siempre; la zorra, cuando está por parir o cría.
export function sleepsInDen(ctx, e) {
  const { w, grid, tick } = ctx;
  if (!isFox(w, e)) return false;
  const own = foxDen(grid, w.get(e, 'Brain'));
  if (!own || !hideable(own) || toDen(ctx, e, own.x, own.y) > 20) return false;
  return lifeStage(w, e) === 'young' || w.has(e, 'Pregnancy') || denCubs(w, e, tick).some(c => ageOf(w, c) < CUB_IN) || grid.weather === 'rain' || grid.weather === 'snow';
}

// ---------------- dónde parir ----------------
function pickDen(ctx, e) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'), b = w.get(e, 'Brain'), m = mindOf(w, e);
  let best = null, bs = 0.3;
  const take = (s, v) => { if (s > bs && awayFrom(grid, b, v.x, v.y)) { bs = s; best = v; } };
  for (const o of grid.burrows ?? []) {
    const d = Math.hypot(o.x - p.x, o.y - p.y), R = residents(w, o.id, tick);
    if (o.sp === 'fox') { if (d < 30 && !R.home.length && o.prog > 0.3) take(3 - d * 0.05 - dangerAt(b, o.x, o.y) * 2, { x: o.x, y: o.y, id: o.id }); continue; }
    if (o.sp === 'aardvark' && hideable(o) && d < 20 && !R.home.length && !R.inside.length) { take(3.2 - d * 0.05 - dangerAt(b, o.x, o.y) * 2, { x: o.x, y: o.y, id: o.id }); continue; }   // la que dejó un cerdo hormiguero ya es de su tamaño
    if (o.sp !== 'rabbit' || !done(o) || d > 14 || R.kits.length || (o.raid?.until ?? 0) > tick) continue;   // donde no hay gazapos
    take(2.5 + 1.2 * (1 - m.active) - d * 0.06 - dangerAt(b, o.x, o.y) * 2, { x: o.x, y: o.y, id: o.id });   // la perezosa prefiere agrandar una hecha
  }
  for (let k = 0; k < 50; k++) {
    const a = rng() * 6.283, r = (b.moving ? 8 : 2) + rng() * 10, x = Math.round(p.x + Math.cos(a) * r), y = Math.round(p.y + Math.sin(a) * r), s = siteScore(grid, w, e, x, y, 'fox', tick);
    if (s <= 0) continue;
    let shut = 0;                                                         // con la boca despejada: se entra y se sale sin tropezar con un tronco ni una mata
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, 1], [-1, 1], [1, 1], [0, 2]]) if (grid.inside(x + dx, y + dy) && (grid.tree[(y + dy) * grid.w + x + dx] || grid.bush[(y + dy) * grid.w + x + dx])) shut += 0.5;
    take(s - r * 0.04 - shut, { x, y });
  }
  return best;
}
// La de los conejos pasa a ser suya: los de adentro escapan por otra boca y se quedan sin casa.
function evict(ctx, e, o) {
  const { w, tick } = ctx, R = residents(w, o.id, tick);
  for (const v of R.inside) if (v !== e && w.has(v, 'Health')) bolt(ctx, v, o, e);
  for (const v of R.home) {
    const vb = w.get(v, 'Brain');
    if (!vb || v === e) continue;
    vb.warren = null; vb.kit = false; remember(vb, 'danger', o.x, o.y, tick, 1.2, 'fox');
    if (vb.job && (vb.job.id === o.id || vb.job.burrow === o.id)) { vb.job = null; vb.nextThink = tick; vb.inDen = false; vb.burrow = null; }
  }
  const wide = o.sp === 'aardvark';
  Object.assign(o, { sp: 'fox', from: 'rabbit', owner: e, prog: 0.45, dmg: 0, rooms: 0, roomProg: 0, larder: {}, raid: null, stored: 0, eaten: 0 });
  if (wide) { o.from = 'aardvark'; o.prog = 0.75; note(o, tick, 'Una zorra se quedó con la madriguera vacía de un cerdo hormiguero'); count(ctx.grid, 'heredaMadriguera'); return; }
  note(o, tick, 'Una zorra se la quedó: echó a los conejos y la agranda'); count(ctx.grid, 'zorraAgranda');
}

const PREY = { rabbit: 'un conejo', chicken: 'una gallina', mouse: 'un ratón', snake: 'una culebra', duck: 'un pato', frog: 'una rana' };
// ---------------- las tareas ----------------
export const DEN_JOBS = {
  ...MOVE_JOBS((w, e, tick) => denCubs(w, e, tick)),
  DenDig: {
    label: 'Buscando dónde hacer su madriguera',
    start(ctx, e, job) {
      const b = ctx.w.get(e, 'Brain'), old = foxDen(ctx.grid, b), own = old && old.id === b.moving?.from ? null : old, t = own ?? pickDen(ctx, e);   // la que deja no cuenta
      job.t = 0; job.site = t && { x: t.x, y: t.y, id: t.id };
      job.ok = !!t && goTo(ctx, e, t.x, t.y, { maxNodes: 2500 });
      job.label = own ? 'Va a seguir cavando su madriguera' : t?.id != null ? 'Va a revisar una madriguera para sus crías' : 'Va a cavar una madriguera para sus crías';
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), s = job.site;
      if (toDen(ctx, e, s.x, s.y) > 1.6) return 'FAIL';
      let o = burrowById(grid, s.id);
      if (s.id != null && !o) return 'FAIL';
      if (!o) {
        if (siteScore(grid, w, e, s.x, s.y, 'fox', tick) < 0) return 'FAIL';
        const id = nextBurrow(grid);
        o = { id, x: s.x, y: s.y, sp: 'fox', name: NAMES[(id * 7) % NAMES.length], prog: 0, rooms: 0, dmg: 0, larder: {}, owner: e, dug: tick, used: tick, log: [] };
        (grid.burrows ??= []).push(o); s.id = id; note(o, tick, 'Una zorra empezó a cavar'); count(grid, 'zorraCava');
      }
      if (b.warren !== o.id) {
        if (o.sp !== 'fox') evict(ctx, e, o);
        else if (o.owner !== e) { if (residents(w, o.id, tick).home.length) return 'FAIL'; o.owner = e; note(o, tick, 'Una zorra se quedó con la madriguera abandonada'); }
        b.warren = o.id; b.home = [o.x, o.y];
      }
      job.t++; o.used = tick;
      o.prog = Math.min(1, o.prog + (coldAt(grid, o.x, o.y) ? 0.7 : 1) * (0.8 + 0.4 * mindOf(w, e).active) / (DIG_DAYS * TPD));   // con la tierra helada cuesta más
      o.dmg = Math.max(0, (o.dmg ?? 0) - 0.002);
      n.energy = Math.max(0, n.energy - 0.00006);
      const deep = o.prog >= 0.5 && job.t % 90 < 55;                     // ya cabe: cava adentro y sale a tirar la tierra
      if (deep) enter(b, o, tick); else leave(b);
      if (job.t % 14 === 0) burst(o.x + 0.5 + (rng() - 0.5) * 0.6, o.y + 0.8, 'soil', rng);
      job.label = `${o.from ? 'Agranda una madriguera de conejos' : 'Cava su madriguera'} (${Math.round(o.prog * 100)}%)`;
      if (done(o)) { floatText(o.x + 0.5, o.y - 0.4, '¡Lista para las crías!', '#f0d8b0'); note(o, tick, 'La zorra la terminó'); return 'DONE'; }
      return job.t > 320 && (n.hunger < 0.5 || (n.thirst ?? 1) < 0.5) || job.t > 700 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { leave(ctx.w.get(e, 'Brain')); },
  },
  // Parir adentro.
  DenNest: {
    label: 'Va a parir a su madriguera',
    start(ctx, e, job) { const o = foxDen(ctx.grid, ctx.w.get(e, 'Brain')); job.id = o?.id; job.ok = !!o && goTo(ctx, e, o.x, o.y, { maxNodes: 3000 }); },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, o = burrowById(grid, job.id), b = w.get(e, 'Brain');
      if (!o || toDen(ctx, e, o.x, o.y) > 1.6) return 'FAIL';
      enter(b, o, tick); b.asleep = true; job.label = 'En la madriguera, a punto de parir';
      if (w.has(e, 'Pregnancy')) return tick - (job.since ??= tick) > TPD ? 'DONE' : 'RUNNING';
      if (!job.until) {
        let k = 0;
        for (const c of w.query('Family', 'Brain', 'Age')) {
          if (w.get(c, 'Family').mother !== e || w.get(c, 'Age').ticks > 200) continue;
          const cb = w.get(c, 'Brain'), q = w.get(c, 'Position');
          cb.kit = true; cb.warren = o.id; enter(cb, o, tick); cb.home = [o.x, o.y]; q.x = o.x + 0.5; q.y = o.y + 0.5; k++;
        }
        if (k) { note(o, tick, `Nacieron ${k} ${k === 1 ? 'zorrito' : 'zorritos'}`); floatText(o.x + 0.5, o.y - 0.4, `¡Nacieron ${k} ${k === 1 ? 'zorrito' : 'zorritos'}!`, '#f0d8b0'); count(grid, 'zorraPare'); }
        o.litters = (o.litters ?? 0) + (k ? 1 : 0); o.meals = 0; job.until = tick + 250;
      }
      job.label = 'Lame y da calor a sus recién nacidos';
      return tick < job.until ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { leave(ctx.w.get(e, 'Brain')); },
  },
  // Darles de comer adentro: leche (la madre) o lo que trae en la panza (el padre, o ella cuando ya no maman).
  DenTend: {
    label: 'Va a darles de comer a sus cachorros',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, c = denCubs(w, e, tick)[0], o = c != null ? burrowById(grid, w.get(c, 'Brain').warren) : null;
      job.id = o?.id; job.t = 0; job.ok = !!o && goTo(ctx, e, o.x, o.y, { maxNodes: 3000 });
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, o = burrowById(grid, job.id), b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), fem = w.get(e, 'Sex')?.sex === 'F';
      if (!o || toDen(ctx, e, o.x, o.y) > 1.6) return 'FAIL';
      const cubs = denCubs(w, e, tick).filter(c => w.get(c, 'Brain').inDen && toDen(ctx, c, o.x, o.y) < 1.2);   // los que están adentro con él
      if (!cubs.length) return 'DONE';
      if (!job.t++) count(grid, fem ? 'zorraAmamanta' : 'zorroDaDeComer');
      enter(b, o, tick);
      let full = true;
      for (const c of cubs) {
        const cn = w.get(c, 'Needs'), milk = fem && suckling(w, c);
        if (cn.hunger >= 0.97 || (!milk && ageOf(w, c) < CUB_MEAT) || n.hunger < (milk ? 0.2 : 0.45)) continue;
        const g = Math.min(milk ? 0.01 : 0.004, 1 - cn.hunger);
        cn.hunger += g; if (milk) giveMilk(n, g * 0.25); else n.hunger -= g;                 // la leche rinde; lo que devuelve de la panza es lo que él pierde
        cn.thirst = Math.min(1, (cn.thirst ?? 1) + g * (milk ? 1.5 : 0.5)); full = false;
      }
      if (!full) { b.asleep = false; job.label = fem ? 'Amamanta a sus cachorros en la madriguera' : 'Les devuelve comida a los cachorros en la madriguera'; return 'RUNNING'; }
      if (fem && cubs.some(c => ageOf(w, c) < 0.8) && n.hunger > 0.45 && (n.thirst ?? 1) > 0.4) { b.asleep = dozes(b, n); job.label = 'Echada con sus recién nacidos, dándoles calor'; return 'RUNNING'; }
      return 'DONE';
    },
    end(ctx, e) { leave(ctx.w.get(e, 'Brain')); },
  },
  // Llevar la presa en la boca hasta la madriguera.
  DenFood: {
    label: 'Va a buscar la presa para sus cachorros',
    start(ctx, e, job) {
      const { w, grid, tick } = ctx, c = denCubs(w, e, tick)[0], o = c != null ? burrowById(grid, w.get(c, 'Brain').warren) : null, k = myKill(w, w.get(e, 'Brain'), tick);
      job.t = 0; job.id = o?.id; job.ok = !!o && !!k && goTo(ctx, e, ...tileOf(k), { adjacent: true, maxNodes: 2500 });
    },
    step(ctx, e, job) {
      if (!job.ok || ++job.t > 2500) return 'FAIL';
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), o = burrowById(grid, job.id), k = myKill(w, b, tick), p = w.get(e, 'Position');
      if (!o || !k) return 'FAIL';
      const q = w.get(k.e, 'Position');
      if (!job.carry) {
        if (walking(ctx, e) && !job.near) return 'RUNNING';
        if (Math.hypot(q.x - p.x, q.y - p.y) > 2.3) return 'FAIL';
        const at = closeIn(ctx, e, bodyFood(w, k.e), job);               // la agarra con la boca
        if (at === 'going') return 'RUNNING';
        if (at === 'no' || !goTo(ctx, e, o.x, o.y, { maxNodes: 3000 })) return 'FAIL';
        job.carry = true; uncover(k.car); job.label = `Lleva ${PREY[k.car.id] ?? 'su presa'} en la boca para sus cachorros`;
      }
      if (walking(ctx, e)) { const f = p.face ?? 1; q.x = p.x + f * 0.35; q.y = p.y + 0.05; q.face = f; return 'RUNNING'; }
      if (toDen(ctx, e, o.x, o.y) > 1.6) return 'FAIL';
      q.x = o.x + 0.5 + (p.face ?? 1) * 0.75; q.y = o.y + 0.95;          // la deja al lado de la boca
      k.car.den = o.id; forgetKill(b); o.meals = (o.meals ?? 0) + 1; o.used = tick;
      const what = PREY[k.car.id] ?? 'comida';
      floatText(q.x, q.y - 0.8, `Les trajo ${what}`, '#f0d8b0'); note(o, tick, `${w.get(e, 'Sex')?.sex === 'F' ? 'La madre' : 'El padre'} les trajo ${what}`); count(grid, 'zorroTraePresa');
      return 'DONE';
    },
  },
  // El cachorro chico, adentro. Cuando ya tiene dientes come de lo que les dejan en la boca de la madriguera.
  DenStay: {
    label: 'En la madriguera, con sus hermanos',
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, b = w.get(e, 'Brain'), o = foxDen(grid, b), n = w.get(e, 'Needs');
      if (!o || !b.kit) return 'DONE';
      const p = w.get(e, 'Position');
      if (n.hunger < (job.eat ? 0.95 : 0.8) && ageOf(w, e) >= CUB_MEAT) { // se asoma a comer lo que les dejaron en la boca
        const c = pileOf(w, o)[0], at = c != null ? (leave(b), b.asleep = false, closeIn(ctx, e, bodyFood(w, c), job)) : 'no';
        job.eat = at === 'there';
        if (at !== 'no') { if (job.eat) chew(w, c, n, 0.02); job.label = 'Come lo que le trajeron'; return 'RUNNING'; }
      }
      job.eat = false;
      p.x = o.x + 0.5; p.y = o.y + 0.5; w.get(e, 'Mover').path.length = 0;
      enter(b, o, tick); b.asleep = n.hunger > 0.4 && dozes(b, n, 0.85);
      job.label = b.asleep ? 'Duerme amontonado con sus hermanos' : 'Espera a sus padres en la madriguera';
      return 'RUNNING';
    },
    end(ctx, e) { leave(ctx.w.get(e, 'Brain')); },
  },
  // El cachorro que ya sale: anda alrededor de la boca.
  DenRoam: {
    label: 'Anda cerca de la madriguera',
    start(ctx, e, job) {
      const o = foxDen(ctx.grid, ctx.w.get(e, 'Brain')), t = o && ctx.grid.nearbyTile(ctx.rng, o.x, o.y, 2);
      job.wait = 40 + Math.floor(ctx.rng() * 80); job.ok = !!t && goTo(ctx, e, t[0], t[1], { maxNodes: 800 });
    },
    step(ctx, e, job) { return !job.ok ? 'FAIL' : walking(ctx, e) || --job.wait > 0 ? 'RUNNING' : 'DONE'; },
  },
  DenEat: {
    label: 'Va a comer lo que le trajeron',
    start(ctx, e, job) {
      const { w, grid } = ctx, o = foxDen(grid, w.get(e, 'Brain')), c = o && pileOf(w, o)[0];
      job.food = c ?? null; job.ok = c != null && goTo(ctx, e, ...tileOf(w.get(c, 'Position')), { adjacent: true, maxNodes: 500 });
    },
    step(ctx, e, job) {
      const { w } = ctx, n = w.get(e, 'Needs');
      if (!job.ok || !w.has(job.food, 'Carcass')) return 'FAIL';
      if (walking(ctx, e) && !job.near) return 'RUNNING';
      const p = w.get(e, 'Position'), q = w.get(job.food, 'Position');
      if (Math.hypot(q.x - p.x, q.y - p.y) > 2.3) return 'FAIL';
      const at = closeIn(ctx, e, bodyFood(w, job.food), job);
      if (at !== 'there') return at === 'no' ? 'FAIL' : 'RUNNING';
      if (!job.at) { job.at = true; count(ctx.grid, 'zorritoCome'); }
      job.label = 'Come lo que le trajeron';
      chew(w, job.food, n, 0.02);
      return n.hunger >= 0.95 || w.get(job.food, 'Carcass').meat <= 0 ? 'DONE' : 'RUNNING';
    },
  },
  DenHide: {
    label: 'Corre a la madriguera',
    start(ctx, e, job) {
      const o = foxDen(ctx.grid, ctx.w.get(e, 'Brain'));
      job.id = o?.id; job.ok = !!o && goTo(ctx, e, o.x, o.y, { maxNodes: 800 }); ctx.w.get(e, 'Mover').run = true;
    },
    step(ctx, e, job) {
      if (!job.ok) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      const { w, grid, tick } = ctx, o = burrowById(grid, job.id);
      if (!o || toDen(ctx, e, o.x, o.y) > 1.6) return 'FAIL';
      w.get(e, 'Mover').run = false; enter(w.get(e, 'Brain'), o, tick);
      if (!job.until) { count(grid, 'zorritoSeEsconde'); job.until = tick + 160 + Math.floor(ctx.rng() * 160); }
      job.label = 'A salvo en la madriguera';
      if (menace(ctx, o)) job.until = Math.max(job.until, tick + 100);
      return tick < job.until ? 'RUNNING' : 'DONE';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; leave(ctx.w.get(e, 'Brain')); },
  },
};
function chew(w, c, n, bite) {
  const car = w.get(c, 'Carcass'), k = Math.min(car.meat, bite);
  car.meat -= k; n.hunger = Math.min(1, n.hunger + k / CUB_MEAL); n.thirst = Math.min(1, (n.thirst ?? 1) + k * 0.1);   // la carne fresca también moja
}

// ---------------- lo que piensa, la ficha ----------------
const FEAR = { lion: 'un león', wolf: 'un lobo', bear: 'un oso', human: 'una persona', jaguar: 'un jaguar', eagle: 'un águila', caiman: 'un cocodrilo' };
export function denThought(w, e) {
  if (!isFox(w, e)) return '';
  const b = w.get(e, 'Brain');
  switch (b.job?.type) {
    case 'DenDig': return b.moving ? `${FEAR[b.moving.why] ? `Anduvo ${FEAR[b.moving.why]} por la puerta` : 'Ya no es segura'}: necesito otra madriguera.` : b.warren == null ? 'Vienen mis crías: necesito un lugar tapado y seco para tenerlas.' : 'Cavo para mis crías: tiene que ser honda, que no entre nadie.';
    case 'DenNest': return 'Ya vienen. Acá abajo nadie nos encuentra.';
    case 'DenTend': return w.get(e, 'Sex')?.sex === 'F' ? 'Mis cachorros tienen hambre: me quedo con ellos.' : 'Vengo con la panza llena: esto es para los cachorros.';
    case 'DenFood': return 'Esto no me lo como: es para mis cachorros.';
    case 'DenMove': return 'Acá ya nos encontraron. Los llevo a otro lado, de a uno.';
    case 'DenCarried': return 'Mamá me lleva. Me quedo quietito.';
    case 'DenStay': return b.asleep ? 'Zzz... amontonado con mis hermanos.' : '¿Cuándo vuelven? Tengo hambre.';
    case 'DenRoam': return 'Miro el mundo, pero sin alejarme de la entrada.';
    case 'DenEat': return '¡Trajeron comida! Antes de que me la saquen mis hermanos...';
    case 'DenHide': return `¡Adentro! Vi ${FEAR[b.denWhy] ?? 'algo grande'}.`;
    default: return '';
  }
}
export function denText(w, grid, e, tick) {
  if (!isFox(w, e)) return '';
  const own = foxDen(grid, w.get(e, 'Brain')), young = lifeStage(w, e) === 'young', cubs = young ? [] : denCubs(w, e, tick);
  if (young) return own ? `Vive en la madriguera ${own.name}. ${w.get(e, 'Brain').kit ? 'Todavía no salió nunca' : 'Ya sale a jugar, siempre cerca de la entrada'}` : '';
  const out = [];
  if (own) out.push(done(own) ? `Tiene su madriguera ${own.name}${own.litters ? ` (crió ahí ${own.litters === 1 ? 'una camada' : `${own.litters} camadas`})` : ''}` : `Está cavando su madriguera ${own.name} (${Math.round(own.prog * 100)}%)`);
  if (cubs.length) out.push(`cría ${cubs.length} ${cubs.length === 1 ? 'cachorro' : 'cachorros'} y les lleva comida`);
  const t = out.join(' · ');
  return t && t[0].toUpperCase() + t.slice(1);
}
export function denCard(w, o, tick, nameOf, when) {
  const R = residents(w, o.id, tick), live = e => w.has(e, 'Health'), cubs = R.home.filter(e => live(e) && lifeStage(w, e) === 'young'), inside = R.inside.filter(live);
  const kits = inside.filter(e => lifeStage(w, e) === 'young').length, big = inside.length - kits, out = cubs.filter(e => !w.get(e, 'Brain').inDen).length, food = meatIn(w, pileOf(w, o));
  const owner = o.owner != null && w.has(o.owner, 'Health') ? nameOf(o.owner) : null;
  const bits = [kits && `${kits} ${kits === 1 ? 'cachorro' : 'cachorros'} adentro`, out && `${out} ${out === 1 ? 'juega' : 'juegan'} afuera`, big && `${big === 1 ? 'un grande' : 'los padres'} adentro`].filter(Boolean);
  const act = !done(o) ? `A medio cavar (${Math.round(o.prog * 100)}%)` : bits.length ? bits.join(' · ') : owner ? 'Vacía ahora: la zorra la guarda para la próxima camada' : 'Abandonada';
  const body = `<p>${o.from ? 'Era de conejos: una zorra los echó y la agrandó.' : 'La cavó una zorra para tener a sus crías.'} Los zorros grandes duermen afuera casi siempre; acá nacen los cachorros, y los padres les traen lo que cazan.</p>`
    + (owner ? `<p class="why">La dueña: ${owner}.</p>` : '')
    + (o.meals ? `<p class="why">A esta camada le trajeron ${o.meals} ${o.meals === 1 ? 'presa' : 'presas'}.${food >= 0.5 ? ' Todavía queda carne junto a la entrada.' : ''}</p>` : '')
    + troubleText(o, tick)
    + (o.log?.length ? `<p class="why">Lo que pasó: ${o.log.slice(0, 4).map(x => `${when(tick, x.t)}, ${x.txt[0].toLowerCase()}${x.txt.slice(1)}`).join('; ')}.</p>` : '');
  return { title: `Madriguera de zorros ${o.name}`, act, body, bars: [['Cavada', clamp(o.prog, 0, 1), '#b08a5a']] };
}
