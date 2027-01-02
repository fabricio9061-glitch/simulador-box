// Aprender de los demás: ningún animal aprende solo. Vale para todos (animales grandes, aves, peces, insectos, criaturas
// chicas y la gente), cada uno con sus propios ojos:
// · La cría copia a la madre: nace con sus gustos (su comida favorita, lo que a ella le gusta y lo nuevo que aprendió) y,
//   mientras anda con ella, mira lo que come y dónde, y lo copia (le gusta más eso y se acuerda del lugar).
// · Mirando a los demás: el que ve a otro de su especie comer algo cerca, aprende un poco (le gusta algo más, se acuerda
//   de dónde había comida). Si el otro come algo que su especie no suele comer, el curioso también se anima a probarlo.
// · Los peligros: el que ve cómo cazan a uno de los suyos aprende a tenerle miedo a ese cazador (más si era de su familia)
//   y se acuerda del lugar. Nadie le dice nada: lo tiene que haber visto (si estaba dormido o lejos, no se entera).
// Los avisos (lo que comió alguien, a quién cazaron y dónde) se juntan durante el tick y se reparten cada medio minuto
// entre los que estaban cerca de verdad.
import { TEMPER } from './temper.js';
import { goThrough, lostKid } from './lived.js?v=926';
import { GOOD_FOOD_LIST, GOOD_NAMES } from '../data/harvest.js';
import { plantFood } from './forage.js';
import { FOODWEB } from '../data/foodweb.js';
import { SPECIES } from '../data/species.js';
import { idOf, taste } from './diet.js';
import { isMeat, rawOf } from '../data/meats.js';
import { learnFear } from './learning.js';
import { remember, tickNow } from './mind.js';
import { dozing, hasMind } from '../world/critter-mind.js';
import { lifeStage } from '../entities/spawn.js';

const EVERY = 30;
const meals = [], deaths = [];
let now = 0;
// Quién lo cazó, por el nombre de la causa ('búho', 'lobo', 'cazado'...).
const KILLER = Object.fromEntries(Object.entries(FOODWEB).map(([id, f]) => [f.name.toLowerCase(), id]));
Object.assign(KILLER, { cazado: 'human', cazada: 'human', soldados: 'human', ejecución: 'human', asesinato: 'human', aldeanos: 'human', pescado: 'human', 'un cazador': 'human' });
export function killerOf(cause) {
  if (typeof cause !== 'string') return null;
  const c = cause.toLowerCase();
  if (KILLER[c]) return KILLER[c];
  for (const [n, id] of Object.entries(KILLER)) if (n.length > 3 && c.includes(n)) return id;
  return null;
}
const EAT = { camazotz: ['drink'], dragon: [], spider: [], polar: ['eat'], parrot: ['eat'], fairy: ['sip', 'bite', 'gift'], toucan: ['eat', 'bush'], sloth: ['eat'], heron: ['eat'], tortoise: ['graze', 'eat'], bee: ['sip'], butterfly: ['sit'], hopper: ['sit'], cricket: ['sit'], caterpillar: ['crawl'], beetle: ['eat'], duck: ['dabble', 'forage'], owl: ['eat'], eagle: ['eat'], vulture: ['eat'], monkey: ['eat'], anteater: ['dig'], scorpion: ['eat'], crab: ['pick', 'eat'], jaguar: ['eat'], caiman: ['eat'], turtle: ['eat'], pfish: ['eat'], tadpole: ['graze'], whale: ['feed'], krill: ['graze'] };   // (lo mismo que critter-mind.js)
const BUG = new Set(['bee', 'ant', 'termite', 'fly', 'mosquito', 'maggot', 'wriggler', 'butterfly', 'hopper', 'cricket', 'caterpillar', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm']);
const reach = k => BUG.has(k) ? 3 : k === 'pfish' || FOODWEB[k]?.kind === 'pfish' || k === 'tadpole' || k === 'frog' || k === 'crab' || k === 'scorpion' ? 5 : 9;   // hasta dónde se ve bien lo que hace el otro
const NORM = { hongos: 'hongos', frutos: 'frutos', bayas: 'bayas', araña: 'spider', person: 'human', sleeping: 'monkey', hatchling: 'turtle', fish: 'carpa', carrion: 'carroña', mosca: 'fly', larva: 'wriggler', gusano: 'maggot', ninfa: 'nymph', roe: 'carpa', sea: 'algas' };
const norm = p => typeof p !== 'string' ? null : FOODWEB[p] || p === 'carroña' ? p : NORM[p] ?? null;

// ---- avisos ----
// Comió (el que caza o pasta lo avisa con diet.ate; acá llega con su posición).
function sawMeal(o, sp, prey, x = o?.x, y = o?.y, e = o?.e) {
  if (meals.length >= 300 || x == null || !prey) return;
  meals.push({ o, sp, prey, x, y, e, tick: now });
}
globalThis.__sbMeal = (c, id, prey) => { if (c.x != null) sawMeal(c, id, prey); };       // (el Brain de los animales grandes no trae posición: lo ve socialTick)
function sawDeath(sp, cause, x, y, e, momE) {
  const k = killerOf(cause);
  if (!k || deaths.length >= 100 || x == null) return;
  deaths.push({ sp, k, x, y, e, momE });
}
globalThis.__sbDeath = (c, cause) => {
  sawDeath(idOf(c), cause, c.x, c.y, c.e, c.fam?.[0]);
  const m = c.young && c.mom; if (m && m.mi && !m.gone && !c.egg) lostKid(null, m, TEMPER[m.k]?.care ?? 0, Math.hypot(m.x - c.x, m.y - c.y) < NOTICES, tickNow());   // perdió a una cría (ai/lived.js)
};
const NOTICES = 14;                                                      // hasta qué distancia se da cuenta de que le falta
// A la madre, al padre que cuida, a la pareja y a la cría que queda: a cada uno le deja algo distinto. La gente se entera por su lado (world/farewell.js).
function leaves(w, e, p, id) {
  const T = TEMPER[id], f = w.get(e, 'Family'), t = tickNow(); if (!T || !f || w.has(e, 'Person')) return;
  const near = o => { const q = w.get(o, 'Position'); return !!q && Math.hypot(q.x - p.x, q.y - p.y) < NOTICES; }, live = o => o != null && w.has(o, 'Health') && w.get(o, 'Health').hp > 0 && !w.has(o, 'Carcass');
  if (w.has(e, 'Age') && lifeStage(w, e) === 'young') { if (live(f.mother)) lostKid(w, f.mother, T.care, near(f.mother), t); if (T.dad && live(f.father)) lostKid(w, f.father, T.dad, near(f.father), t); return; }
  if (T.dad && live(f.partner) && near(f.partner)) goThrough(w, f.partner, 'mate', t, 0.8);
  if (T.care >= 0.4) for (const o of w.query('Family', 'Brain', 'Age')) if (w.get(o, 'Family').mother === e && lifeStage(w, o) === 'young' && live(o) && near(o)) goThrough(w, o, 'parent', t);
}
// Un animal grande o una persona que se murió (desde systems/death.js).
export function noteEcsDeath(w, e, cause) {
  const p = w.get(e, 'Position'), id = w.get(e, 'Species')?.id;
  if (p && id) { sawDeath(id, cause, p.x, p.y, e, w.get(e, 'Family')?.mother); leaves(w, e, p, id); }
}
// Una persona comió algo del depósito (desde world/stress.js).
export function noteHumanMeal(w, e, item) {
  const p = w.get(e, 'Position'), b = w.get(e, 'Brain');
  if (p && b) sawMeal(b, 'human', item, p.x, p.y, e);
}

// ---- gustos copiados ----
// (los gustos de cada uno están en c.taste: ai/diet.js los arma la primera vez que se le pregunta)
const tastes = (c, id) => { if (!c.taste) taste(c, '_', id); return c.taste; };
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function newFav(t) {
  const best = Object.entries(t.like).sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] > (t.like[t.fav] ?? 0) + 0.15) t.fav = best[0];   // cambió de comida favorita
}
// La cría copia los gustos de la madre: su comida favorita (casi siempre), lo que a ella le gusta y lo nuevo que ella aprendió.
export function inheritTaste(child, mom, id) {
  const m = mom?.taste, t = tastes(child, id);
  t.inh = 1;
  if (!m) return;
  const learned = (t.mom ??= {});
  for (const [b, v] of Object.entries(m.like)) {
    if (!(b in t.like) && !m.tried?.[b] && !isMeat(b)) continue;
    t.like[b] = Math.round(((t.like[b] ?? (isMeat(b) ? taste(child, b, id) : 0.6)) * 0.35 + v * 0.65) * 100) / 100;
  }
  for (const b of Object.keys(m.tried ?? {})) { t.tried[b] = 1; learned[b] = (learned[b] ?? 0) + 1; }
  const s = child.uid ?? child.e ?? 1;
  if (m.fav && (t.like[m.fav] != null) && hash(s, 9) < 0.8) { t.fav = m.fav; t.like[m.fav] = Math.max(t.like[m.fav], 1.5); learned[m.fav] = (learned[m.fav] ?? 0) + 1; }
}
// Vio a otro de su especie comer algo: si es la madre, lo copia mucho (le gusta más y lo anota); si es otro, un poco.
// Lo que no come su especie pero el otro sí aprendió a comer: el curioso también se anima.
export function learnTaste(c, prey, fromMom, id) {
  if (typeof prey !== 'string') return false;
  const t = tastes(c, id); if (id === 'human' && isMeat(prey)) { prey = rawOf(prey); t.like[prey] ??= Math.round(taste(c, prey, id) * 100) / 100; }
  const inDiet = prey in t.like;
  if (!inDiet) {
    const mi = c.mi ?? [], curious = mi[1] ?? 0.5;
    if (!fromMom && curious < 0.6) return false;
    t.like[prey] = 0.5; t.tried[prey] = 1;
  }
  const v = t.like[prey], cap = fromMom ? 1.7 : 1.3;
  if (v < cap) t.like[prey] = Math.round(Math.min(cap, v + (fromMom ? 0.06 : 0.02)) * 100) / 100;
  const book = fromMom ? (t.mom ??= {}) : (t.seen ??= {});
  book[prey] = Math.min(99, (book[prey] ?? 0) + 1);
  newFav(t);
  return true;
}

// ---- la gente ----
export const HUMAN_FOODS = { fish: 'pescado', meat: 'carne', milk: 'leche', egg: 'huevos', bread: 'pan', berries: 'bayas', honey: 'miel', ...Object.fromEntries(GOOD_FOOD_LIST.map(k => [k, GOOD_NAMES[k]])) };
// Lo que le gusta a una persona (para la ficha del aldeano).
export function humanTasteText(b) {
  if (!b) return '';
  const t = tastes(b, 'human'), fav = t.fav ? HUMAN_FOODS[t.fav] : null;
  const top = (o, n) => Object.entries(o ?? {}).filter(([k, v]) => v >= n && HUMAN_FOODS[k]).sort((a, c) => c[1] - a[1]).slice(0, 3).map(([k]) => HUMAN_FOODS[k]);
  const mom = top(t.mom, 1), seen = top(t.seen, 3).filter(x => !mom.includes(x));
  return `${fav ? `Su comida preferida: ${fav}.` : ''}${mom.length ? ` Lo aprendió de su madre: ${mom.join(', ')}.` : ''}${seen.length ? ` Lo copió mirando a otros: ${seen.join(', ')}.` : ''}`.trim();
}

// ---- qué está comiendo ahora cada uno ----
const firstFood = id => { const d = FOODWEB[id]?.eats ?? []; return d.find(b => !FOODWEB[b] && b !== 'carroña' && b !== 'sangre') ?? d[0]; };
const FLY = { carcass: 'carroña', herd: 'sangre', dung: 'bosta', fruit: 'frutos' };
function critterMeal(c, grid) {
  if (c.k === 'butterfly' && !(c.f >= 0 && grid?.flower?.[c.f])) return null;   // posada en el pasto (o volando) no está comiendo: solo en una flor
  if (c.k === 'fly') return c.s === 'buzz' && c.z < 0.3 ? FLY[c.home?.t] ?? null : null;   // posada en lo que come
  if (c.k === 'mosquito') return c.goal === 'digest' ? 'sangre' : c.goal === 'sweet' && c.z < 0.2 ? 'nectar' : null;
  if (c.k === 'monkey' && c.fr === 'shroom') return 'hongos';
  if (!EAT[c.k]?.includes(c.s)) return null;
  if (c.s === 'eat' && c.ate) return norm(c.ate) ?? firstFood(idOf(c));
  return c.k === 'duck' && typeof c.caught === 'string' ? norm(c.caught) ?? 'algas' : firstFood(idOf(c));
}
function ecsMeal(w, e, b) {
  const j = b.job;
  if (!j || w.get(e, 'Mover')?.path.length) return null;
  if (j.type === 'Graze') return j.scan || j.bug ? null : j.crop ? 'cultivos' : SPECIES[w.get(e, 'Species').id]?.seeds ? 'semillas' : 'pasto';
  if (j.type === 'EatBerries') return plantFood(j.fruit);
  if (j.type === 'Browse' || j.type === 'EatBranch' || j.type === 'Twigs') return 'hojas';
  if (j.type === 'RaidHive') return 'miel';
  if (j.type === 'Hunt' && j.target != null && w.has(j.target, 'Carcass')) return w.get(j.target, 'Carcass').human ? 'human' : w.get(j.target, 'Species')?.id ?? 'carroña';
  return null;
}

// ---- reparto: cada medio minuto ----
export function socialTick(w, grid, tick) {
  now = tick;
  if (tick % EVERY) return;
  // Todos los que pueden mirar, por especie.
  const by = new Map(), byE = new Map();
  const put = (k, v) => { let a = by.get(k); if (!a) by.set(k, a = []); a.push(v); if (v.e != null) byE.set(v.e, v); };
  for (const list of [grid.critters ?? [], grid.bugs ?? []]) for (const c of list) {
    if (c.gone || !hasMind(c) || c.x == null || c.away) continue;
    put(idOf(c), { o: c, x: c.x, y: c.y, e: c.e, momE: c.mom?.e ?? (c.fam?.[0] >= 0 ? c.fam[0] : null), young: !!c.young, sleep: dozing(c), crit: true });
  }
  for (const e of w.query('Brain', 'Position', 'Species')) {
    const p = w.get(e, 'Position'), b = w.get(e, 'Brain'), id = w.get(e, 'Species').id;
    put(id, { o: b, x: p.x, y: p.y, e, momE: w.get(e, 'Family')?.mother ?? null, young: lifeStage(w, e) === 'young', sleep: !!b.asleep, ecs: true });
    const m = ecsMeal(w, e, b);
    if (m && (tick + e) % (EVERY * 3) < EVERY) sawMeal(b, id, m, p.x, p.y, e);   // pastar se ve todo el rato: cada tanto alcanza
  }
  // Lo que comen las criaturas y los bichos ahora mismo (los cazadores ya avisaron al cazar).
  for (const [k, list] of by) {
    if (k === 'human') continue;
    const many = list.length > 60;
    for (const v of list) {
      if (!v.crit || (many && (v.e + tick / EVERY) % 8)) continue;         // de los enjambres, una muestra
      const m = critterMeal(v.o, grid);
      if (m && (tick + (v.e ?? 0)) % (EVERY * 3) < EVERY) sawMeal(v.o, k, m, v.x, v.y, v.e);
    }
  }
  // Las crías: la primera vez que se las ve, copian los gustos de la madre.
  for (const [k, list] of by) for (const v of list) {
    const t = v.o.taste;
    if (t?.inh || v.o.ti) continue;
    v.o.ti = 1;
    if (!v.young || v.momE == null) continue;
    const mom = byE.get(v.momE);
    if (mom) inheritTaste(v.o, mom.o, k);
  }
  // Lo que vieron comer.
  for (const m of meals.splice(0, 120)) {
    const list = by.get(m.sp);
    if (!list) continue;
    const r = reach(m.o?.k ?? m.sp) * (m.o ? 1 : 0.7), food = m.sp !== 'human';
    for (const v of list) {
      if ((m.e != null && v.e === m.e) || v.o === m.o || v.sleep) continue;
      const mom = v.momE != null && m.e != null && v.momE === m.e;
      const d = Math.hypot(v.x - m.x, v.y - m.y);
      if (d > (mom ? r * 1.6 : r)) continue;
      if (!mom && (v.e ?? 0) % 3 === tick % 3 && list.length > 40) continue;   // en la manada grande no todos miran a todos
      learnTaste(v.o, m.prey, mom, m.sp);
      if (food && (v.o.mem || v.o.mi || v.ecs)) {
        const kk = v.ecs ? (m.prey === 'pasto' || m.prey === 'semillas' ? 'pasto' : m.prey === 'cultivos' ? 'campo' : m.prey) : undefined;
        remember(v.o, 'food', m.x, m.y, tick, mom ? 0.3 : 0.1, kk);
      }
    }
  }
  meals.length = 0;
  // A quién vieron cazar (y los de la especie del cazador, que lo vieron comer).
  for (const d of deaths.splice(0)) {
    if (d.k !== 'human') sawMeal(null, d.k, d.sp, d.x, d.y, null);       // la próxima vuelta
    const list = by.get(d.sp);
    if (!list) continue;
    const r = reach(d.sp) + 2;
    for (const v of list) {
      if (v.e === d.e) continue;
      const dist = Math.hypot(v.x - d.x, v.y - d.y);
      if (dist > r || (v.sleep && dist > 2)) continue;
      const kin = (v.momE != null && v.momE === d.e) || (d.momE != null && d.momE === v.e) || (v.momE != null && v.momE === d.momE);
      learnFear(v.o, d.k, (kin ? 0.25 : 0.12) * (1 - dist / (r + 1) * 0.5), tick, true);
      if (v.o.mem || v.o.mi || v.ecs) remember(v.o, 'danger', d.x, d.y, tick, kin ? 0.9 : 0.5, d.k);
    }
  }
}
