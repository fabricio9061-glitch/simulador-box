// Cómo trata cada persona a los perros y gatos que andan por el pueblo. Cada una tiene su gusto (a unas les encantan, otras no
// los quieren cerca) y se va encariñando o cansando con cada animal (b.hum.pets): lo acaricia, le da de comer si sobra, lo echa si
// está de malas o falta comida. Si se encariña, un adulto con casa puede querer adoptarlo: se lo pregunta a su pareja, que puede
// decir que no, y el animal también tiene que confiar. La familia decide si entra a la casa, y puede cambiar de idea.
import { RAW_MEATS, meatTable } from '../../data/meats.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { lifeStage } from '../../entities/spawn.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { floatText } from '../../core/fx.js';
import { hash } from '../../core/rng.js';
import { feel } from '../../world/feelings.js';
import { nameOf } from '../../world/family.js';
import { PET_NAMES, COLLARS } from '../../data/pets.js?v=899';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { around, goTo, learnPerson, nearTo, outNow, petMem, stop, trust } from '../pets.js?v=899';

const at = (w, e) => w.get(e, 'Position'), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), round = v => Math.round(v * 1000) / 1000;
const count = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const first = (w, e) => nameOf(w, e).split(' ')[0];
const humOf = b => (b.hum ??= { y: {} });
const fem = (w, o) => w.get(o, 'Sex')?.sex === 'F';
export const kindOf = (w, o) => (w.get(o, 'Species')?.id === 'cat' ? 'gat' : 'perr') + (fem(w, o) ? 'a' : 'o');
const theName = (w, o) => w.get(o, 'Pet')?.name ?? `${fem(w, o) ? 'la' : 'el'} ${kindOf(w, o)}`;
const aName = (w, o) => w.get(o, 'Pet')?.name ?? `un${fem(w, o) ? 'a' : ''} ${kindOf(w, o)}`;
const to = s => (s.startsWith('el ') ? `al ${s.slice(3)}` : `a ${s}`);
// Cuánto le gustan los perros (o los gatos) a esta persona: es de cada uno, y no cambia.
export const likes = (w, e, id) => { const m = mindOf(w, e); return clamp(0.5 + (m.social - 0.5) * 0.4 + (m.curious - 0.5) * 0.25 + (hash(e, id === 'cat' ? 71 : 37, 5) - 0.5) * 0.8, 0, 1); };
const fond = (w, e, o) => w.get(e, 'Brain')?.hum?.pets?.[o]?.v ?? 0;
function warm(w, e, o, dv, tick) {
  const F = (humOf(w.get(e, 'Brain')).pets ??= {}), f = (F[o] ??= { v: 0 }); f.v = round(clamp(f.v + dv, -1, 1)); f.at = tick;
  const ks = Object.keys(F); if (ks.length > 10) delete F[ks.sort((a, c) => (F[a].at ?? 0) - (F[c].at ?? 0))[0]];
  return f;
}
const hutOf = (w, e) => { const h = w.get(e, 'Home')?.hut; return h != null && w.has(h, 'Structure') ? h : null; };
const petsIn = (w, hut) => [...w.query('Pet')].filter(o => w.get(o, 'Pet').hut === hut && w.has(o, 'Health'));
const adultsIn = (w, hut) => (w.get(hut, 'Structure')?.owners ?? []).filter(o => w.has(o, 'Person') && w.has(o, 'Health') && lifeStage(w, o) !== 'young');
const FEED = { dog: [...RAW_MEATS, 'fish', 'bread', 'egg', 'milk'], cat: ['fish', ...RAW_MEATS, 'milk', 'egg'] }, WORTH = { ...meatTable(0.34), fish: 0.3, bread: 0.28, egg: 0.2, milk: 0.2 };
const foodFor = (inv, id, spare = 0) => (inv ? FEED[id].find(k => countOf(inv, k) > spare) ?? null : null);
// Lo que puede darle: algo que lleva, o del almacén si hay de sobra.
function offer(ctx, e, id) {
  const { w } = ctx, st = w.get(e, 'Home')?.storage; if (foodFor(w.get(e, 'Inventory'), id)) return 'hand';
  return st != null && (ctx.village?.lowFood ?? 0) === 0 && foodFor(w.get(st, 'Inventory'), id, 2) ? 'store' : null;
}

// ---- las ganas ----
export function petPeopleScores(ctx, e, o) {
  const { w, tick, grid } = ctx, A = around(w, tick); if (!A.pets.length) return;
  const b = w.get(e, 'Brain'), H = humOf(b), n = w.get(e, 'Needs'), job = b.job?.type, hour = ctx.clock.hour, p = at(w, e);
  if (o.Flee > 0 || o.FleeFire > 0 || o.Hide > 0 || o.Defend > 0 || ctx.village?.evac || b.asleep) return;
  for (const k of ['PetPat', 'PetFeed', 'PetShoo', 'PetAdopt', 'PetRule']) if (job === k) { o[k] = 1.6; return; }                                 // es un rato: lo que empezó, lo termina
  if (tick < (H.petLook ?? 0) || n.hunger < 0.3 || (n.thirst ?? 1) < 0.3 || n.energy < 0.25 || hour < 6.5 || hour > 21.5) return;
  H.petLook = tick + 50; H.pet = null;
  const young = lifeStage(w, e) === 'young', stress = w.get(e, 'Mood')?.stress ?? 0, low = ctx.village?.lowFood ?? 0, hut = hutOf(w, e);
  // Acariciar es un impulso, no una tarea: al que le gustan los animales se le cruza uno y para un rato lo que está haciendo.
  const urge = 0.045 * (young ? 2.5 : 1) * (stress > 0.6 ? 1.4 : 1) * (1.6 - (n.fun ?? 1));
  let best = null, bs = 0; const add = (k, x, s) => { if (s > bs) { bs = s; best = { k, x }; } };
  for (const x of A.pets) {
    if (!w.has(x, 'Health') || !outNow(w, x)) continue;
    const d = dist(p, at(w, x)); if (d > 9) continue;
    const id = w.get(x, 'Species').id, xb = w.get(x, 'Brain'), j = xb.job, L = likes(w, e, id), pet = w.get(x, 'Pet'), mine = !!pet && pet.hut === hut, T = trust(xb, e);
    let f = warm(w, e, x, (L - 0.42) * 0.012, tick);                      // verlo todos los días: se encariña o se cansa
    if (j?.type === 'Hunt' && j.eat && w.get(j.target, 'Species')?.id === 'mouse' && tick > (f.sawMouse ?? 0)) { f = warm(w, e, x, 0.1, tick); f.mice = (f.mice ?? 0) + 1; f.sawMouse = tick + 600; }   // los ratones que comen el grano
    const asks = j?.type === 'PetBeg' && j.to === e && j.sit, hungry = w.get(x, 'Needs').hunger;
    if (asks || (mine && hungry < 0.6 && !xb.asleep)) {
      if (tick >= (f.fedAt ?? 0) && offer(ctx, e, id) && (mine || L * 0.7 + f.v * 0.6 - low * 0.3 - stress * 0.2 > 0.3)) add('PetFeed', x, 1.45 + 0.1 * f.v);
      else if (asks && !mine && !young && tick >= (H.shooAt ?? 0) && (1 - L) * 0.6 + stress * 0.4 + low * 0.2 - f.v * 0.7 > 0.42) add('PetShoo', x, 1.4);
    }
    if (T > -0.15 && f.v > -0.1 && tick >= (H.patAt ?? 0) && !xb.asleep && !/Flee|Hunt|PetBark|PetHiss|Nurse|Mate/.test(j?.type ?? '') && L * 0.7 + f.v * 0.5 > 0.28 && ctx.rng() < urge * (0.5 + 1.5 * L + 4 * Math.max(0, f.v) + (d < 3 ? 1 : 0))) add('PetPat', x, 1.35);
    if (!young && !pet && hut != null && tick >= (H.adoptAt ?? 0) && f.v > 0.42 && T > 0.2 && !xb.asleep && low < 2 && !petsIn(w, hut).some(q => w.get(q, 'Species').id === id)) add('PetAdopt', x, 1.5);
    if (mine && !young && tick >= (pet.askAt ?? 0)) { pet.askAt = tick + 1.5 * TPD; review(ctx, x, pet, hut); }
  }
  if (best) { H.pet = best.x; o[best.k] = Math.max(o[best.k] ?? 0, bs); }
}
// ¿Lo dejan entrar? Lo que piensan los grandes de la casa, en promedio. Al gato y al cachorro les abren más fácil.
function inFavour(w, hut, x) {
  const A = adultsIn(w, hut); if (!A.length) return 0;
  const id = w.get(x, 'Species').id; let s = 0;
  for (const o of A) s += likes(w, o, id) * 0.55 + Math.max(0, fond(w, o, x)) * 0.45 - (w.get(o, 'Mood')?.stress ?? 0) * 0.2;
  return s / A.length + (id === 'cat' ? 0.08 : 0) + (lifeStage(w, x) === 'young' ? 0.1 : 0);
}
function review(ctx, x, pet, hut) {
  const s = inFavour(ctx.w, hut, x), was = pet.inside; pet.inside = was ? s > 0.34 : s > 0.44;
  if (was !== pet.inside) { say(ctx, pet.inside ? `Ahora dejan que ${pet.name} duerma adentro de la casa` : `${pet.name} ya no puede entrar a la casa: duerme en la puerta`); count(ctx.grid, pet.inside ? 'dejaEntrar' : 'sacaAfuera'); }
}
const say = (ctx, text) => { const v = ctx.village; if (v) { (v.log ??= []).push({ day: Math.floor(ctx.tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); } };
const gone = (w, x) => x == null || !w.has(x, 'Health') || !outNow(w, x);
const start = (ctx, e, job) => { job.to = humOf(ctx.w.get(e, 'Brain')).pet ?? null; job.t = 0; job.k = 0; };
// El animal se queda quieto mientras lo atienden (es él quien se deja: ai/pets.js lee su confianza).
function hold(ctx, x, label, n = 30) { const b = ctx.w.get(x, 'Brain'); b.hold = { until: ctx.tick + n, score: 1.6, label }; b.nextThink = Math.min(b.nextThink, ctx.tick + 1); }

export const PET_PEOPLE_JOBS = {
  PetPat: {
    label: 'Va a acariciar a un animal', start,
    step(ctx, e, job) {
      const { w, tick } = ctx, x = job.to;
      if (gone(w, x) || ++job.t > 500 || job.lost > 2) return job.k > 30 ? 'DONE' : 'FAIL';
      const xb = w.get(x, 'Brain'), young = lifeStage(w, e) === 'young';
      if (job.k === 0 && xb.job?.type === 'Flee') return 'FAIL';
      if (!nearTo(ctx, e, x, job, 1.05, young)) return 'RUNNING';
      if (job.k === 0 && trust(xb, e) < 0 && ctx.rng() < 0.5 + mindOf(w, x).nervous * 0.4) { const p = at(w, e); xb.retreat = { x: p.x, y: p.y, until: tick + 90 }; xb.nextThink = tick; count(ctx.grid, 'noSeDeja'); return 'FAIL'; }   // no se deja
      hold(ctx, x, 'Se deja acariciar'); job.pat = true; job.label = young ? `Juega con ${theName(w, x)}` : `Acaricia ${to(theName(w, x))}`;
      const n = w.get(e, 'Needs'), m = w.get(e, 'Mood'), tired = w.get(x, 'Species').id === 'cat' ? 70 + 110 * Math.max(0, trust(xb, e)) : 190;   // el gato se cansa antes de que lo toquen
      n.fun = Math.min(1, (n.fun ?? 1) + (young ? 0.0016 : 0.0008)); if (m && job.k % 20 === 0) m.stress = Math.max(0, m.stress - 0.012);
      if (job.k === 40) { const p = at(w, x); floatText(p.x, p.y - 0.8, w.get(x, 'Species').id === 'cat' ? 'Prrr...' : '¡Guau!'); }
      return ++job.k > tired ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, x = job.to, H = humOf(w.get(e, 'Brain')); H.patAt = tick + (job.k > 30 ? Math.round((0.12 + hash(e, tick, 2) * 0.25) * TPD) : 250);
      if (x == null || !w.has(x, 'Brain') || job.k <= 30) return;
      const b = w.get(x, 'Brain'), P = petMem(b), again = tick - (P.patted ?? -1e9) < 0.08 * TPD;   // las caricias seguidas ya no le hacen tanto efecto
      learnPerson(w, x, e, 'pat', again ? 0.03 : 0.14, tick); P.patted = tick; b.hold = null; warm(w, e, x, 0.05, tick); count(ctx.grid, 'acaricia');
      feel(w, e, 'alegria', `estuvo un rato con ${aName(w, x)}`, tick, 200);
    },
  },
  PetFeed: {
    label: 'Le da de comer a un animal',
    start(ctx, e, job) {
      const { w } = ctx; start(ctx, e, job); if (job.to == null) return;
      const id = w.get(job.to, 'Species')?.id; if (!FEED[id]) { job.to = null; return; }
      const how = offer(ctx, e, id); job.phase = how === 'hand' ? 'give' : 'fetch'; job.label = `Busca algo para darle ${to(theName(w, job.to))}`;
      if (how !== 'hand') { const st = w.get(e, 'Home')?.storage; job.ok = how != null && goTo(ctx, e, ...tileOf(at(w, st)), { adjacent: true, maxNodes: 4000 }); } else job.ok = true;
    },
    step(ctx, e, job) {
      const { w } = ctx, x = job.to;
      if (gone(w, x) || !job.ok || ++job.t > 900 || job.lost > 2) return 'FAIL';
      const id = w.get(x, 'Species').id, inv = w.get(e, 'Inventory');
      if (job.phase === 'fetch') {
        if (w.get(e, 'Mover').path.length) return 'RUNNING';
        const from = w.get(w.get(e, 'Home').storage, 'Inventory'), k = foodFor(from, id, 2);
        if (!k || !put(inv, k, 1)) return 'FAIL';
        take(from, k, 1); job.phase = 'give';
      }
      if (!nearTo(ctx, e, x, job, 1.2)) return 'RUNNING';
      if (job.k === 0) { const k = foodFor(inv, id); if (!k) return 'FAIL'; take(inv, k, 1); job.food = k; job.label = `Le da de comer ${to(theName(w, x))}`; }
      hold(ctx, x, 'Come lo que le trajeron'); w.get(e, 'Mover').path = [];
      const n = w.get(x, 'Needs'); n.hunger = Math.min(1, n.hunger + WORTH[job.food] * (id === 'cat' ? 1.6 : 1) / 70);
      return ++job.k >= 70 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e, job) {
      const { w, tick } = ctx, x = job.to; if (x == null) return;
      const f = warm(w, e, x, job.k ? 0.07 : 0, tick); f.fedAt = tick + Math.round((job.k ? 0.3 : 0.08) * TPD);
      if (!job.k || !w.has(x, 'Brain')) return;
      f.fed = (f.fed ?? 0) + 1; learnPerson(w, x, e, 'fed', 0.25, tick); const b = w.get(x, 'Brain'); if (b.job?.type === 'PetBeg') b.job.fed = true; b.hold = null; count(ctx.grid, 'daDeComer');
    },
  },
  PetShoo: {
    label: 'Echa a un animal', start,
    step(ctx, e, job) {
      const { w, tick } = ctx, x = job.to; if (gone(w, x) || ++job.t > 200) return 'FAIL';
      const p = at(w, e), q = at(w, x); stop(w, e, q); job.wave = true; job.label = `Echa ${to(theName(w, x))}`;
      if (++job.k === 15) {
        floatText(p.x, p.y - 1.3, '¡Eh, vos! ¡Fuera!'); const b = w.get(x, 'Brain');
        b.retreat = { x: p.x, y: p.y, until: tick + 200 }; b.nextThink = tick; petMem(b).shooed = tick; learnPerson(w, x, e, 'shoo', -0.16, tick); warm(w, e, x, -0.03, tick); count(ctx.grid, 'echa');
      }
      return job.k > 45 ? 'DONE' : 'RUNNING';
    },
    end(ctx, e) { humOf(ctx.w.get(e, 'Brain')).shooAt = ctx.tick + 0.1 * TPD; },
  },
  PetAdopt: {
    label: 'Quiere adoptar a un animal',
    start(ctx, e, job) { start(ctx, e, job); job.phase = 'meet'; if (job.to != null) job.label = `Quiere quedarse con ${theName(ctx.w, job.to)}`; },
    step(ctx, e, job) {
      const { w, tick, grid } = ctx, x = job.to, hut = hutOf(w, e), H = humOf(w.get(e, 'Brain'));
      if (gone(w, x) || w.has(x, 'Pet') || hut == null || ++job.t > 1500 || job.lost > 2) return 'FAIL';
      const mate = w.get(e, 'Family')?.partner, other = mate != null && w.has(mate, 'Health') && w.get(mate, 'Home')?.hut === hut ? mate : null, id = w.get(x, 'Species').id;
      if (job.phase === 'meet') {
        if (!nearTo(ctx, e, x, job, 1.1)) return 'RUNNING';
        hold(ctx, x, 'Se deja acariciar'); job.pat = true; if (++job.k < 80) return 'RUNNING';
        job.pat = false; job.phase = other == null ? 'yes' : 'ask'; job.k = 0; job.repath = 0;
      }
      if (job.phase === 'ask') {                                         // se lo pregunta a su pareja
        const ob = w.get(other, 'Brain'); if (other == null) { job.phase = 'yes'; return 'RUNNING'; }
        if (ob.asleep || ob.inside || ob.inTavern) return 'FAIL';         // ahora no puede: otro día
        job.label = `Le pregunta a ${first(w, other)} si se quedan con ${theName(w, x)}`;
        if (!nearTo(ctx, e, other, job, 1.3)) return 'RUNNING';
        if (++job.k < 60) return 'RUNNING';
        const f = w.get(e, 'Brain').hum.pets?.[x] ?? {}, s = likes(w, other, id) * 0.6 + fond(w, other, x) * 0.5 + ((f.mice ?? 0) > 0 ? 0.08 : 0) + ((f.warned ?? 0) > 0 ? 0.08 : 0) - (ctx.village?.lowFood ?? 0) * 0.15 - (w.get(other, 'Mood')?.stress ?? 0) * 0.15;
        if (s < 0.27) { H.adoptAt = tick + 2.5 * TPD; H.petNo = { by: other, x, at: tick, what: theName(w, x) }; job.told = true; say(ctx, `${first(w, e)} quiso quedarse con ${aName(w, x)}, pero ${first(w, other)} no quiso`); count(grid, 'adopcionNo'); return 'DONE'; }
        job.phase = 'yes'; job.repath = 0;
      }
      if (trust(w.get(x, 'Brain'), e) < 0.15) return 'FAIL';              // el animal ya no quiere
      const used = new Set([...w.query('Pet')].map(q => w.get(q, 'Pet').name)), L = PET_NAMES[id][w.get(x, 'Sex')?.sex ?? 'F'], i0 = Math.floor(ctx.rng() * L.length);
      const name = L.map((_, i) => L[(i0 + i) % L.length]).find(q => !used.has(q)) ?? L[i0], pet = { name, hut, by: e, byName: first(w, e), village: w.get(e, 'Home').village ?? 0, since: tick, askAt: tick + 1.5 * TPD, inside: inFavour(w, hut, x) > 0.4 };
      const kind = kindOf(w, x); w.add(x, 'Pet', pet); w.get(x, 'Brain').collar = COLLARS[Math.floor(ctx.rng() * COLLARS.length)]; learnPerson(w, x, e, 'pat', 0.1, tick);
      for (const o of w.get(hut, 'Structure').owners) if (w.has(o, 'Person') && w.has(o, 'Health')) { warm(w, o, x, o === e ? 0.2 : 0.1, tick); feel(w, o, 'alegria', `en su casa adoptaron a ${name}`, tick, 500); }
      say(ctx, `La familia de ${first(w, e)} adoptó un${fem(w, x) ? 'a' : ''} ${kind}: ${fem(w, x) ? 'la' : 'lo'} llamaron ${name}${pet.inside ? ' y duerme adentro de la casa' : '. Duerme en la puerta'}`); count(grid, 'adopta'); job.done = true;
      return 'DONE';
    },
    end(ctx, e, job) { const H = humOf(ctx.w.get(e, 'Brain')); if (!job.told && !job.done) H.adoptAt = ctx.tick + 0.2 * TPD; },
  },
};

// ---- en palabras ----
export function petPersonThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, H = b.hum, x = j?.to;
  if (x != null && w.has(x, 'Species')) switch (j.type) {
    case 'PetPat': return w.has(x, 'Pet') ? `Qué lindo tenerte en casa, ${theName(w, x)}.` : `Vení, vení. No te hago nada.`;
    case 'PetFeed': return w.has(x, 'Pet') ? `${theName(w, x)} tiene hambre: le doy algo.` : 'Me mira con esa cara... algo le voy a dar.';
    case 'PetShoo': return (H?.pets?.[x]?.v ?? 0) < -0.2 ? 'Otra vez ese animal. ¡Fuera!' : 'No tengo para darle a todo el que pide.';
    case 'PetAdopt': return j.phase === 'ask' ? `Ojalá me digan que sí: quiero que ${theName(w, x)} viva con nosotros.` : `¿Y si ${theName(w, x)} se viene a vivir a casa?`;
  }
  return H?.petNo && tick - H.petNo.at < 0.4 * TPD && w.has(H.petNo.by, 'Person') ? `${first(w, H.petNo.by)} no quiso que nos quedáramos con ${H.petNo.what}.` : '';
}
export function petPersonText(w, e) {
  const F = w.get(e, 'Brain')?.hum?.pets; if (!F) return '';
  const L = Object.entries(F).filter(([x]) => w.has(+x, 'Species') && w.has(+x, 'Health')).sort((a, c) => c[1].v - a[1].v), out = [], hut = hutOf(w, e);
  for (const [x, f] of L) { const pet = w.get(+x, 'Pet'); if (pet && pet.hut === hut) out.push(`En su casa vive ${pet.name}, ${fem(w, +x) ? 'la' : 'el'} ${kindOf(w, +x)}${f.fed ? `: le dio de comer ${f.fed === 1 ? 'una vez' : `${f.fed} veces`}` : ''}.`); }
  const good = L.find(([x, f]) => f.v > 0.3 && w.get(+x, 'Pet')?.hut !== hut), bad = L.findLast(([, f]) => f.v < -0.25);
  if (good) out.push(`Se encariñó con ${aName(w, +good[0])}.`);
  if (bad) out.push(`No quiere cerca ${to(theName(w, +bad[0]))}.`);
  return out.join(' ');
}
