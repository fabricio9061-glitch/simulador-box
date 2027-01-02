// El perro y el gato, como viven de verdad cerca de la gente (fuentes en docs/ARQUITECTURA.md):
// · Muchos no son de nadie: andan por el pueblo, comen lo que les tiran, piden, y descansan cerca de la gente. Cada uno se
//   acuerda de cada persona (b.pet.who): quién le dio de comer, quién lo acarició y quién lo echó. De cachorro aprende más rápido.
// · Se acercan sobre todo por comida. Al que conocen lo reciben: el perro moviendo la cola, el gato con la cola parada y frotándose.
// · El perro sigue a quien quiere, se echa cerca y le ladra al zorro, al lobo, al oso y a la gente de otro pueblo.
// · El gato duerme más de la mitad del día, caza ratones por su cuenta y al perro que no conoce le bufa.
// · Si una familia lo adoptó (componente Pet) vuelve a dormir a su casa: adentro si lo dejan entrar, o en la puerta.
// La gente decide por su lado: ai/jobs/pet-jobs.js.
import { isMeat } from '../data/meats.js';
import { BED, NAP, RESTED } from './sleep.js';
import { onesOf } from '../world/kinds.js';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { floatText } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { hash } from '../core/rng.js';
import { isPet } from '../data/pets.js?v=952';
import { findPath } from './pathfinding.js';
import { tileOf } from './senses.js';
import { mindOf, remember } from './mind.js';
import { shelterReason } from '../world/animal-life.js';
import { beside } from './bedtime.js';
import { feel } from '../world/feelings.js';

export { isPet };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), round = v => Math.round(v * 1000) / 1000;
const at = (w, e) => w.get(e, 'Position');
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export const petMem = b => (b.pet ??= { who: {} });
export const trust = (b, person) => b?.pet?.who?.[person]?.v ?? 0;
export const petName = (w, e) => w.get(e, 'Pet')?.name ?? null;
export const goTo = (ctx, e, tx, ty, opts) => {
  const [x, y] = tileOf(at(ctx.w, e)), path = findPath(ctx.grid, x, y, tx, ty, opts);
  ctx.w.get(e, 'Mover').path = path ?? [];
  return path != null;
};
const walking = (ctx, e) => ctx.w.get(e, 'Mover').path.length > 0;
export const stop = (w, e, q) => { const m = w.get(e, 'Mover'), p = at(w, e); m.path = []; m.run = false; if (q && Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; };
// Se arrima a otro que puede moverse. true: ya está al lado.
export function nearTo(ctx, e, o, job, near = 1.2, run = false) {
  const { w, tick } = ctx, p = at(w, e), q = o?.c ?? at(w, o);              // (un jaguar no es una entidad: viene como { c })
  if (dist(p, q) <= near) { stop(w, e, q); return true; }
  if (!walking(ctx, e) || tick >= (job.repath ?? 0)) { const [x, y] = tileOf(q); job.lost = goTo(ctx, e, x, y, { adjacent: true, maxNodes: 2500 }) ? 0 : (job.lost ?? 0) + 1; job.repath = tick + 40; }
  w.get(e, 'Mover').run = run;
  return false;
}
// Lo que aprende de una persona. k: fed, pat, shoo, greet, stranger.
export function learnPerson(w, e, person, k, dv, tick) {
  const b = w.get(e, 'Brain'); if (!b) return;
  const W = petMem(b).who, f = (W[person] ??= { v: 0 }), m = mindOf(w, e);
  const kid = lifeStage(w, e) === 'young' ? 1.8 : 1, sort = dv > 0 ? 0.7 + 0.6 * m.social : 0.7 + 0.6 * m.nervous;
  f.v = round(clamp(f.v + dv * kid * sort, -1, 1)); f[k] = (f[k] ?? 0) + 1; f.at = tick;
  const ks = Object.keys(W); if (ks.length > 12) delete W[ks.sort((a, c) => Math.abs(W[a].v) - Math.abs(W[c].v))[0]];
}

// ---- lo que hay alrededor (se junta una vez para todos) ----
let V = { at: -1, w: null, pets: [], people: [] };
export function around(w, tick) {
  if (V.w === w && tick >= V.at && tick - V.at < 10) return V;
  const pets = []; for (const e of w.query('Species', 'Brain', 'Position', 'Health')) if (isPet(w.get(e, 'Species').id)) pets.push(e);
  return V = { at: tick, w, pets, people: pets.length ? [...w.query('Person', 'Brain', 'Position', 'Health')] : [] };
}
const upAndOut = b => b && !b.asleep && !b.inside && !b.inTavern;
export const outNow = (w, e) => w.has(e, 'Health') && !w.get(e, 'Brain')?.inside && !w.get(e, 'Mover')?.aloft;
function person(w, e, tick, r, score) {
  const p = at(w, e); let best = null, bs = 0;
  for (const o of around(w, tick).people) {
    if (!w.has(o, 'Health') || !upAndOut(w.get(o, 'Brain'))) continue;
    const d = dist(p, at(w, o)); if (d > r) continue;
    const s = score(o, d); if (s > bs) { bs = s; best = o; }
  }
  return best;
}
// A quién quiere más.
export function favourite(w, e) {
  let best = null, bv = 0.3; const W = w.get(e, 'Brain')?.pet?.who ?? {};
  for (const k of Object.keys(W)) if (W[k].v > bv && w.has(+k, 'Person') && w.has(+k, 'Health')) { bv = W[k].v; best = +k; }
  return best;
}
export const homeHut = (w, e) => { const h = w.get(e, 'Pet')?.hut; return h != null && w.has(h, 'Structure') && w.has(h, 'Position') ? h : null; };

// ---- las sobras ----
// El que está comiendo carne, pescado o pan con un perro o un gato cerca le tira lo que le queda (jobs/villager-jobs.js: EatStored).
const LEFT = { meat: 0.24, fish: 0.2, bread: 0.16 }, LIKES = { dog: ['meat', 'fish', 'bread'], cat: ['meat', 'fish'] }, ROT = 0.6 * TPD;
export function dropScrap(ctx, e, item) {
  const { w, grid, tick } = ctx; if (isMeat(item)) item = 'meat'; if (!LEFT[item]) return;
  const p = at(w, e), H = w.get(e, 'Brain')?.hum;
  if (!around(w, tick).pets.some(o => w.has(o, 'Health') && outNow(w, o) && !w.get(o, 'Brain').asleep && dist(at(w, o), p) < 8 && LIKES[w.get(o, 'Species').id].includes(item) && (H?.pets?.[o]?.v ?? 0.1) > 0)) return;
  if (hash(e, tick, 7) < 0.35) return;                                    // no siempre le queda algo
  const a = hash(e, tick, 9) * 6.283, x = p.x + Math.cos(a) * 1.3, y = p.y + Math.sin(a) * 0.9;
  if (!grid.passable(Math.floor(x), Math.floor(y))) return;
  (grid.scraps ??= []).push({ x, y, v: LEFT[item], k: item, by: e, at: tick }); count(grid, 'sobra');
}
function scrapNear(ctx, e, r = 9) {
  const L = ctx.grid.scraps; if (!L?.length) return null;
  const p = at(ctx.w, e), ok = LIKES[ctx.w.get(e, 'Species').id]; let best = null, bd = r;
  for (const s of L) { if (!ok.includes(s.k)) continue; const d = dist(p, s); if (d < bd) { bd = d; best = s; } }
  return best;
}

// ---- a quién le ladra ----
const FOES = new Set(['wolf', 'lion', 'fox', 'bear']);
const townOf = (w, o) => w.get(o, 'Home')?.village ?? null;
function alertAt(ctx, e) {
  const { w, tick, grid } = ctx, p = at(w, e), W = petMem(w.get(e, 'Brain')).who; let best = null, bd = 10;
  for (const o of w.query('Species', 'Position', 'Health')) {
    if (!FOES.has(w.get(o, 'Species').id) || w.get(o, 'Brain')?.inDen) continue;
    const d = dist(p, at(w, o)); if (d < bd) { bd = d; best = o; }
  }
  if (best != null) return best;
  for (const c of onesOf(grid, 'jaguar')) if (c.k === 'jaguar' && !c.gone && dist(p, c) < 9) return { c };
  const pet = w.get(e, 'Pet'), mine = pet?.by != null && w.has(pet.by, 'Person') ? townOf(w, pet.by) : null;
  if (mine != null) for (const o of around(w, tick).people) {
    if (!w.has(o, 'Health') || !upAndOut(w.get(o, 'Brain')) || townOf(w, o) === mine || (W[o]?.v ?? 0) > 0.12 || dist(p, at(w, o)) > 6) continue;
    return o;                                                            // alguien de otro pueblo que no conoce
  }
  return null;
}
const pos = (w, t) => (t?.c ? (t.c.gone ? null : t.c) : w.has(t, 'Health') ? at(w, t) : null);

// ---- las ganas ----
export function petScores(ctx, e, o) {
  const { w, tick, grid, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), id = w.get(e, 'Species').id, P = petMem(b), m = mindOf(w, e), job = b.job?.type, dog = id === 'dog';
  const p = at(w, e), young = lifeStage(w, e) === 'young', hp = w.get(e, 'Health'), th = n.thirst ?? 1, hour = clock.hour, asleep = job === 'PetBed' && b.asleep;
  if (o.FleeFire > 0) return;
  // Ladrar: el valiente, o el que tiene a su gente cerca, no corre: planta cara desde unos pasos y avisa.
  if (dog && !young && !asleep) {
    if (tick >= (P.lookAt ?? 0)) { P.lookAt = tick + 25; const f = alertAt(ctx, e); P.foe = f == null ? null : f.c ? { jag: f.c.e } : f; }
    const t = P.foe == null ? null : foeOf(ctx, P.foe), q = t && pos(w, t);
    if (q && tick >= (P.barkAt ?? 0)) {
      const backed = around(w, tick).people.some(x => w.has(x, 'Health') && trust(b, x) > 0.2 && dist(p, at(w, x)) < 12) || homeHut(w, e) != null && dist(p, at(w, homeHut(w, e))) < 14;
      const brave = m.bold + (backed ? 0.25 : -0.15) - (hp.hp < hp.max * 0.6 ? 0.4 : 0);
      if (backed && brave > 0.35 && dist(p, q) > 1.6) { o.PetBark = job === 'PetBark' ? 3 : 2.7; if (o.Flee > 0) o.Flee = Math.min(o.Flee, 2); }
    }
  }
  if (o.Flee > 0 && !(o.PetBark > 0)) return;
  // El gato y el perro que no conoce.
  if (!dog && !asleep && tick >= (P.hissAt ?? 0)) {
    const d = around(w, tick).pets.find(x => w.has(x, 'Health') && w.get(x, 'Species').id === 'dog' && lifeStage(w, x) !== 'young' && !w.get(x, 'Brain').asleep && outNow(w, x) && dist(p, at(w, x)) < 2.4 && (P.dogs?.[x] ?? 0) < 5);
    if (d != null && !(homeHut(w, e) != null && homeHut(w, e) === homeHut(w, d))) { P.dog = d; o.PetHiss = 1.9; }
  }
  if (job === 'PetHiss') o.PetHiss = 1.9;
  if (suckles(w, e)) return;
  const fine = n.hunger > 0.3 && th > 0.3;
  // Las sobras y pedir comida.
  if (n.hunger < 0.93 && scrapNear(ctx, e)) o.PetScrap = 0.55 + (1 - n.hunger) * 0.9;
  const luck = P.luck ?? 0.5;                                            // si pedir le viene saliendo bien o mal: al que nadie le da, sale a cazar
  if (job === 'PetBeg') o.PetBeg = n.hunger < 0.93 ? 0.5 + (1 - n.hunger) * 0.7 : 0;
  else if (n.hunger < (dog ? 0.72 : 0.6) && tick >= (P.begAt ?? 0) && whoToAsk(ctx, e) != null) o.PetBeg = (dog ? 0.42 : 0.32) + (1 - n.hunger) * 0.9 * luck;
  // Recibir a quien quiere.
  if (job === 'PetGreet') o.PetGreet = 0.6;
  else if (fine && !asleep && tick >= (P.greetAt ?? 0) && whoToGreet(ctx, e) != null) o.PetGreet = 0.42 + 0.15 * m.social;
  // Andar cerca de la gente: el perro sigue a quien quiere; el gato, menos y cuando se le da la gana.
  if (job === 'PetNear') o.PetNear = fine && n.energy > 0.15 ? (dog ? 0.34 : 0.24) : 0;
  else if (fine && !asleep && tick >= (P.nearAt ?? 0) && hour >= 5.5 && hour < 21.5) o.PetNear = dog ? 0.2 + 0.18 * m.social : 0.06 + 0.2 * m.social;
  // Dormir en casa.
  const hut = homeHut(w, e);
  if (hut == null) return;
  const gap = dist(p, at(w, hut)), late = clock.isNight, rain = shelterReason(grid, hour, p), sleepNow = dog ? late && n.sleep < BED || n.sleep < NAP : n.sleep < 0.4 || (late ? hour < 4 && hour > 0 : hour >= 11 && hour < 17) && n.sleep < BED;
  if (n.hunger < 0.12 || th < 0.12) { if (asleep) o.PetBed = 0; return; }
  if (job === 'PetBed') o.PetBed = !b.asleep ? 1.15 : n.sleep < RESTED || (rain && rain !== 'calor') ? 1.15 : 0;
  else if (gap < 45 && tick >= (P.bedAt ?? 0) && (sleepNow || (rain && n.hunger > 0.4 && th > 0.4))) o.PetBed = Math.max(sleepNow ? 0.7 : 0.45, o.Sleep > 0 && o.Sleep < 2.5 ? o.Sleep + 0.05 : 0);
  if (o.PetBed > 0) { if (o.Sleep < 2.5) o.Sleep = 0; o.Shelter = 0; }
}
const suckles = (w, e) => { const a = w.get(e, 'Age'); return lifeStage(w, e) === 'young' && a.ticks < 3 * TPD && w.has(w.get(e, 'Family')?.mother, 'Health'); };
function foeOf(ctx, f) { if (f?.jag != null) { const c = (ctx.grid.critters ?? []).find(x => x.e === f.jag); return c ? { c } : null; } return f; }
function whoToAsk(ctx, e) {
  const { w, tick } = ctx, W = petMem(w.get(e, 'Brain')).who;
  return person(w, e, tick, 10, (o, d) => { const f = W[o], v = f?.v ?? 0, j = w.get(o, 'Brain').job?.type; return v < -0.25 || tick < (f?.no ?? 0) ? 0 : 1 + v + (j === 'EatStored' ? 0.8 : 0) - d * 0.06; });
}
function whoToGreet(ctx, e) {
  const { w, tick } = ctx, W = petMem(w.get(e, 'Brain')).who;
  return person(w, e, tick, 8, (o, d) => { const f = W[o]; return (f?.v ?? 0) < 0.3 || tick < (f.hi ?? 0) ? 0 : 1 + f.v - d * 0.05; });
}
const SAY = { dog: '¡Guau!', cat: 'Miau...' };
const say = (w, e, t) => { const p = at(w, e); floatText(p.x, p.y - 0.8, t); };
const them = (w, o) => (w.get(o, 'Person')?.name ?? 'alguien').split(' ')[0];

export const PET_JOBS = {
  PetBark: {
    label: 'Ladra',
    start(ctx, e, job) { job.t = 0; job.next = 0; job.n = 0; job.foe = petMem(ctx.w.get(e, 'Brain')).foe; },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, b = w.get(e, 'Brain'), t = foeOf(ctx, job.foe), q = t && pos(w, t), p = at(w, e);
      if (!q || ++job.t > 700) return 'DONE';
      const d = dist(p, q), human = typeof t === 'number' && w.has(t, 'Person'), id = t.c ? 'jaguar' : w.get(t, 'Species').id;
      if (d > 13) return 'DONE';                                         // se fue
      if (d > (human ? 4 : 5.5)) nearTo(ctx, e, t, job, human ? 4 : 5.5, !human); else if (d < 2.6 && !human) {
        if (!walking(ctx, e)) { const a = Math.atan2(p.y - q.y, p.x - q.x); goTo(ctx, e, Math.floor(p.x + Math.cos(a) * 4), Math.floor(p.y + Math.sin(a) * 4), { maxNodes: 200 }); w.get(e, 'Mover').run = true; }
      } else stop(w, e, q);
      job.label = human ? 'Le ladra a alguien que no conoce' : `Le ladra ${id === 'fox' ? 'a un zorro' : id === 'bear' ? 'a un oso' : id === 'jaguar' ? 'a un jaguar' : 'a un lobo'} y avisa`;
      if (tick < job.next) return 'RUNNING';
      job.next = tick + 45; job.n++; say(w, e, '¡Guau, guau!'); if (job.n === 1) count(grid, human ? 'ladraGente' : 'ladraFiera');
      if (human) { if (job.n >= 4) { learnPerson(w, e, t, 'stranger', 0.06, tick); return 'DONE'; } return 'RUNNING'; }
      warn(ctx, e, q, id);
      if (typeof t === 'number') {
        const f = w.get(t, 'Brain'), dogs = around(w, tick).pets.filter(x => w.has(x, 'Health') && w.get(x, 'Brain')?.job?.type === 'PetBark' && dist(at(w, x), q) < 9).length;
        const nerve = mindOf(w, t).bold, odds = id === 'fox' ? 0.6 : (id === 'bear' ? 0.1 : 0.14) * dogs * (1.4 - nerve);   // el zorro se va enseguida; el lobo y el oso, si son varios o se hartan
        if (f && !f.asleep && ctx.rng() < odds) { f.retreat = { x: p.x, y: p.y, until: tick + 260 }; (f.cooldown ??= {}).Hunt = tick + 700; f.nextThink = tick; count(grid, 'ladridoEspanta'); b.pet.won = { k: id, at: tick }; }
      }
      return 'RUNNING';
    },
    end(ctx, e, job) { const m = ctx.w.get(e, 'Mover'); m.run = false; petMem(ctx.w.get(e, 'Brain')).barkAt = ctx.tick + (job.t > 600 ? 900 : 200); },
  },
  PetHiss: {
    label: 'Se eriza y le bufa a un perro',
    start(ctx, e, job) { job.d = petMem(ctx.w.get(e, 'Brain')).dog; job.t = 0; stop(ctx.w, e); say(ctx.w, e, '¡Jssss!'); count(ctx.grid, 'gatoBufa'); },
    step(ctx, e, job) {
      const { w } = ctx; if (job.d == null || !w.has(job.d, 'Health') || ++job.t > 70) return 'DONE';
      const q = at(w, job.d); stop(w, e, q);
      return dist(at(w, e), q) > 4 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, P = petMem(w.get(e, 'Brain')); P.hissAt = tick + 160; if (job.d == null) return;
      const D = (P.dogs ??= {}); D[job.d] = (D[job.d] ?? 0) + 1;           // se van acostumbrando
      const f = w.get(job.d, 'Brain'), p = at(w, e); if (f && w.has(job.d, 'Health') && mindOf(w, job.d).bold < 0.75) { f.retreat = { x: p.x, y: p.y, until: tick + 80 }; f.nextThink = tick; }
    },
  },
  PetScrap: {
    label: 'Va a comer unas sobras',
    start(ctx, e, job) { job.s = scrapNear(ctx, e); job.ok = !!job.s && goTo(ctx, e, Math.floor(job.s.x), Math.floor(job.s.y), { maxNodes: 900 }); job.t = 0; },
    step(ctx, e, job) {
      const { w, grid } = ctx, s = job.s;
      if (!job.ok || !grid.scraps?.includes(s)) return 'FAIL';
      if (walking(ctx, e)) return 'RUNNING';
      if (dist(at(w, e), s) > 1) return 'FAIL';
      stop(w, e, s); job.eat = true; job.label = 'Come las sobras';
      if (++job.t < 60) return 'RUNNING';
      grid.scraps.splice(grid.scraps.indexOf(s), 1);
      const n = w.get(e, 'Needs'); n.hunger = Math.min(1, n.hunger + s.v * (w.get(e, 'Species').id === 'cat' ? 1.6 : 1));
      if (w.has(s.by, 'Person')) learnPerson(w, e, s.by, 'fed', 0.08, ctx.tick);
      return 'DONE';
    },
  },
  // Se sienta cerca de alguien que tiene comida y lo mira. Esa persona decide (jobs/pet-jobs.js).
  PetBeg: {
    label: 'Pide comida',
    start(ctx, e, job) { job.to = whoToAsk(ctx, e); job.t = 0; job.sat = 0; },
    step(ctx, e, job) {
      const { w } = ctx, o = job.to;
      if (o == null || !w.has(o, 'Health') || w.get(o, 'Brain').inside || ++job.t > 900 || job.lost > 2) return 'FAIL';
      if (!nearTo(ctx, e, o, job, job.sat ? 2.6 : 1.5)) { job.sit = false; return 'RUNNING'; }
      job.sit = true; job.label = `Le pide comida a ${them(w, o)}`;
      if (++job.sat % 150 === 40) say(w, e, SAY[w.get(e, 'Species').id]);
      if (job.fed && w.get(e, 'Needs').hunger > 0.85) return 'DONE';
      return job.sat > 420 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, P = petMem(w.get(e, 'Brain')); if (job.to == null) return;
      P.begAt = tick + 120; if (job.sat < 60) return;
      P.luck = round(clamp((P.luck ?? 0.5) * 0.75 + (job.fed ? 0.25 : 0), 0.1, 1)); P.begAt = tick + Math.round(0.05 * TPD + 0.3 * TPD * (1 - P.luck) ** 2);
      count(ctx.grid, 'pide');
      if (!job.fed) { learnPerson(w, e, job.to, 'ignored', -0.02, tick); P.who[job.to].no = tick + 0.25 * TPD; }   // esa persona no le dio: prueba con otra
    },
  },
  PetGreet: {
    label: 'Recibe a alguien que quiere',
    start(ctx, e, job) { job.to = whoToGreet(ctx, e); job.t = 0; job.k = 0; },
    step(ctx, e, job) {
      const { w } = ctx, o = job.to, dog = w.get(e, 'Species').id === 'dog';
      if (o == null || !w.has(o, 'Health') || w.get(o, 'Brain').inside || ++job.t > 400 || job.lost > 2) return 'FAIL';
      if (!nearTo(ctx, e, o, job, 1.25, dog)) return 'RUNNING';
      job.glad = true; job.label = dog ? `Recibe a ${them(w, o)} moviendo la cola` : `Se frota contra ${them(w, o)} con la cola parada`;
      if (job.k === 0) say(w, e, dog ? '¡Guau!' : 'Prrr...');
      if (++job.k < 90) return 'RUNNING';
      learnPerson(w, e, o, 'greet', 0.02, ctx.tick);
      const md = w.get(o, 'Mood'), f = w.get(o, 'Brain').hum?.pets?.[e]; if (md && (f?.v ?? 0) > 0.1) md.stress = Math.max(0, md.stress - 0.04);
      if (f) f.v = round(Math.min(1, f.v + 0.03));
      count(ctx.grid, 'recibe'); return 'DONE';
    },
    end(ctx, e, job) { const P = petMem(ctx.w.get(e, 'Brain')); P.greetAt = ctx.tick + 200; if (job.to != null && P.who[job.to]) P.who[job.to].hi = ctx.tick + 0.35 * TPD; },
  },
  // Anda cerca de la gente: sigue a quien quiere, o al que tenga más a mano, y se echa a unos pasos.
  PetNear: {
    label: 'Anda cerca de la gente',
    start(ctx, e, job) {
      const { w, tick } = ctx, fav = favourite(w, e), up = o => o != null && upAndOut(w.get(o, 'Brain')) && dist(at(w, o), at(w, e)) < 45;
      job.to = up(fav) ? fav : person(w, e, tick, 32, (o, d) => 1 + trust(w.get(e, 'Brain'), o) - d * 0.02 - (trust(w.get(e, 'Brain'), o) < -0.25 ? 2 : 0));
      job.keep = 2.2 + hash(e, tick, 3) * 2.2; job.t = 0; job.max = 500 + Math.floor(hash(e, tick, 4) * 700); job.lie = 0;
    },
    step(ctx, e, job) {
      const { w } = ctx, o = job.to, b = w.get(e, 'Brain');
      if (o == null || !w.has(o, 'Health') || w.get(o, 'Brain').inside || job.lost > 2) return 'FAIL';
      if (++job.t > job.max) return 'DONE';
      const far = dist(at(w, e), at(w, o)), mine = trust(b, o) > 0.3;
      if (!nearTo(ctx, e, o, job, job.lie ? job.keep + 2.5 : job.keep, far > 9 && mine)) { job.lie = 0; b.resting = false; job.label = mine ? `Va atrás de ${them(w, o)}` : 'Se arrima a la gente'; return 'RUNNING'; }
      if (++job.lie > 40) { b.resting = true; job.label = mine ? `Descansa cerca de ${them(w, o)}` : 'Descansa cerca de la gente'; }
      return 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.resting = false; ctx.w.get(e, 'Mover').run = false; petMem(b).nearAt = ctx.tick + (job.to == null ? 400 : 150 + Math.floor(hash(e, ctx.tick, 5) * 500)); },
  },
  // A dormir a su casa: adentro si la familia lo deja entrar; si no, en la puerta.
  PetBed: {
    label: 'Vuelve a su casa a dormir',
    start(ctx, e, job) {
      const { w } = ctx, hut = homeHut(w, e); job.hut = hut; job.t = 0; job.ok = false; if (hut == null) return;
      const [x, y] = tileOf(at(w, hut)); job.ok = beside(w, e, hut) || goTo(ctx, e, x, y, { adjacent: true, maxNodes: 9000 });
    },
    step(ctx, e, job) {
      const { w, tick } = ctx, b = w.get(e, 'Brain'), pet = w.get(e, 'Pet');
      if (!job.ok || !pet || !w.has(job.hut, 'Structure') || ++job.t > 1e5) return 'FAIL';
      if (!b.asleep) {
        if (walking(ctx, e)) return job.t > 2500 ? 'FAIL' : 'RUNNING';
        if (!beside(w, e, job.hut)) return 'FAIL';
        stop(w, e); b.asleep = true; b.inside = !!pet.inside; count(ctx.grid, b.inside ? 'duermeAdentro' : 'duermePuerta');
      }
      if (b.inside && !pet.inside && !ctx.clock.isNight) b.inside = false;   // cambiaron de idea: lo sacan a la puerta
      job.label = b.inside ? 'Duerme adentro de su casa' : 'Duerme en la puerta de su casa';
      if (!b.inside && b.alarm && tick - b.alarm.at < 15) return 'DONE';
      return 'RUNNING';
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'); b.asleep = false; b.inside = false; petMem(b).bedAt = ctx.tick + (job.ok ? 60 : 600); },
  },
};
// Los que oyen ladrar miran para ese lado y se cuidan de ese lugar. El que vio que avisó lo aprecia más.
function warn(ctx, e, q, id) {
  const { w, tick } = ctx, p = at(w, e);
  for (const o of around(w, tick).people) {
    const b = w.get(o, 'Brain'); if (!b || !w.has(o, 'Health') || dist(at(w, o), p) > 14) continue;
    remember(b, 'danger', q.x, q.y, tick, 0.4, id);
    if (tick < (b.hum?.warnedAt ?? 0)) continue;
    (b.hum ??= { y: {} }).warnedAt = tick + 0.3 * TPD; const f = ((b.hum.pets ??= {})[e] ??= { v: 0 }); f.v = round(Math.min(1, f.v + 0.1)); f.warned = (f.warned ?? 0) + 1;
  }
}

// ---- cada tanto: su casa, su familia y las sobras viejas ----
export function petSystem(w, grid, towns, tick) {
  if (tick % 40) return;
  if (grid.scraps?.length) grid.scraps = grid.scraps.filter(s => tick - s.at < ROT);
  const news = (v, text) => { if (v) (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); };
  for (const e of [...w.query('Pet')]) {
    const pet = w.get(e, 'Pet'), town = towns.find(v => (v.id ?? 0) === pet.village), kind = w.get(e, 'Species')?.id === 'cat' ? 'gat' : 'perr', f = w.get(e, 'Sex')?.sex === 'F' ? 'a' : 'o';
    const family = (w.get(pet.hut, 'Structure')?.owners ?? []).filter(o => w.has(o, 'Person') && w.has(o, 'Health'));
    if (!w.has(e, 'Health')) {                                           // murió: los de la casa lo lloran
      if (pet.dead) continue; pet.dead = tick;
      for (const o of family) { const c = w.get(o, 'Brain').hum?.pets?.[e]?.v ?? 0.3, md = w.get(o, 'Mood'); feel(w, o, 'tristeza', `se murió ${pet.name}, ${f === 'a' ? 'la' : 'el'} ${kind}${f} de la casa`, tick, Math.round(TPD * (0.4 + c))); if (md) md.stress = Math.min(1, md.stress + 0.08 + 0.12 * c); }
      news(town, `Murió ${pet.name}, ${f === 'a' ? 'la' : 'el'} ${kind}${f} de una familia`); count(grid, 'mascotaMuere'); continue;
    }
    if (family.length) { if (!family.includes(pet.by)) pet.by = family.find(o => lifeStage(w, o) !== 'young') ?? family[0]; pet.village = w.get(pet.by, 'Home')?.village ?? pet.village; continue; }
    const hut = w.has(pet.by, 'Health') ? w.get(pet.by, 'Home')?.hut : null;   // se mudaron: va con quien lo adoptó
    if (hut != null && w.has(hut, 'Structure')) { pet.hut = hut; continue; }
    if (w.has(pet.by, 'Health')) { if (pet.lost == null) pet.lost = tick; if (tick - pet.lost < 3 * TPD) continue; }   // sin techo por ahora: espera con ellos
    news(town, `${pet.name} se quedó sin familia y volvió a andar suelt${f}`); w.remove(e, 'Pet'); w.get(e, 'Brain').collar = null; count(grid, 'mascotaSola');
  }
}

// ---- en palabras ----
export function petThought(w, e, tick) {
  const id = w.get(e, 'Species')?.id; if (!isPet(id)) return '';
  const b = w.get(e, 'Brain'), j = b.job, P = b.pet, dog = id === 'dog', fav = favourite(w, e);
  switch (j?.type) {
    case 'PetBark': return typeof j.foe === 'number' && w.has(j.foe, 'Person') ? '¿Y ese quién es? No es de acá. ¡Guau!' : '¡Fuera de acá! ¡Que me oigan todos!';
    case 'PetHiss': return 'Un perro que no conozco. Me hago grande y le muestro las uñas.';
    case 'PetScrap': return '¡Me dejaron algo!';
    case 'PetBeg': return j.to == null ? '' : trust(b, j.to) > 0.3 ? `${them(w, j.to)} siempre me da algo. Me siento y miro.` : 'Huele a comida. Si me quedo sentado mirando, a lo mejor me dan.';
    case 'PetGreet': return j.to == null ? '' : dog ? `¡Es ${them(w, j.to)}! ¡Volvió!` : `Ahí está ${them(w, j.to)}. Le dejo mi olor, así se sabe que es de los míos.`;
    case 'PetNear': return j.to == null ? '' : trust(b, j.to) > 0.3 ? `Me gusta estar cerca de ${them(w, j.to)}.` : 'Donde hay gente suele haber comida. Me quedo por acá, sin arrimarme mucho.';
    case 'PetBed': return b.asleep ? (b.inside ? 'Zzz... acá adentro está calentito.' : 'Zzz... en la puerta de casa, con una oreja atenta.') : 'Me vuelvo a casa.';
  }
  if (P?.won && tick - P.won.at < 500) return '¡Lo corrí a ladridos!';
  if (P?.shooed && tick - P.shooed < 300) return 'Me echaron. De esa persona me acuerdo.';
  if (P?.patted && tick - P.patted < 200 && fav != null) return `Me gusta cuando ${them(w, fav)} me rasca.`;
  return '';
}
export function petText(w, e) {
  const id = w.get(e, 'Species')?.id; if (!isPet(id)) return '';
  const out = [], pet = w.get(e, 'Pet'), W = w.get(e, 'Brain')?.pet?.who ?? {}, f = w.get(e, 'Sex')?.sex === 'F', lo = f ? 'la' : 'lo';
  if (pet) {
    const fam = (w.get(pet.hut, 'Structure')?.owners ?? []).filter(o => w.has(o, 'Person')).map(o => them(w, o));
    out.push(`Vive con ${fam.length ? fam.join(', ').replace(/, ([^,]*)$/, ' y $1') : 'una familia'}: ${lo} adoptó ${pet.byName}.`, pet.inside ? 'Tiene permiso para dormir adentro de la casa.' : 'Duerme en la puerta: la familia no quiere que entre.');
  } else out.push('No es de nadie: anda suelt' + (f ? 'a' : 'o') + '.');
  const L = Object.entries(W).filter(([o]) => w.has(+o, 'Person') && w.has(+o, 'Health')).sort((a, c) => c[1].v - a[1].v), n = L.filter(([, q]) => q.v >= 0.3), bad = L.filter(([, q]) => q.v <= -0.25);
  if (n.length) out.push(`Quiere a ${n.slice(0, 3).map(([o, q]) => `${them(w, +o)}${q.fed ? ` (le dio de comer ${q.fed === 1 ? 'una vez' : `${q.fed} veces`})` : ''}`).join(', ')}.`);
  if (bad.length) out.push(`Desconfía de ${bad.slice(0, 2).map(([o, q]) => `${them(w, +o)}${q.shoo ? `, que ${lo} echó` : ''}`).join(' y de ')}.`);
  return out.join(' ');
}
