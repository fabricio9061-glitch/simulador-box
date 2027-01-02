// Los enanos: gente de abajo de la tierra, que solo llega desde el menú Vida. Viven de la piedra y de lo que hacen con ella.
// · Salen por un túnel, y esa boca queda de despensa y de mina. Adentro la roca es una galería con lo que tiene de verdad (piedra, hierro, carbón, oro): cuando se
//   agota abren otra más honda, que lleva puntales de madera, da más oro y cuesta más.
// · Comen setas, que crecen en un sótano a oscuras sobre troncos cortados. Así se cultivaron los champiñones en las canteras subterráneas de París
//   (atlasobscura.com/articles/paris-catacomb-mushrooms), y así crecen las setas de tronco: comiéndose la madera, así que sin leña no hay setas.
// · En la mitología nórdica los enanos son los herreros de los dioses, viven en la piedra y el sol los sorprende (worldhistory.org/article/1695). De ahí salen la
//   fragua en el medio del pueblo, las obras con nombre propio y que de día prefieran estar abajo. Lo demás (la piedra de los agravios, las canciones) es nuestro.
// · Con lo que van descubriendo (race-lore.js) bajan: abren un patio hondo con las casas en las paredes, como las casas pozo de Matmata, en Túnez
//   (en.wikipedia.org/wiki/Matmata,_Tunisia), y después más pisos, con agua y respiraderos, como Derinkuyu, la ciudad subterránea de Turquía donde entraban
//   miles de personas (en.wikipedia.org/wiki/Derinkuyu_underground_city).
// · Les cuesta olvidar: si un animal hiere o mata a uno, queda tallado en una piedra. Cuando se juntan tres con ganas salen a buscarlo; si muere, el agravio se
//   salda. Cada uno decide cuánto le dura: algunos perdonan, y a ese ya no lo salen a buscar (ai/own-way.js).
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js';
import { countOf, take } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { isDwarf, RACES } from '../data/races.js?v=924';
import { aName, mindOf } from '../ai/mind.js';
import { attackers } from '../ai/stand.js';
import { letGoOf, owedBy } from '../ai/own-way.js?v=924';
import { aliveX, byKey, idOf } from '../ai/temper.js';
import { burst } from '../core/fx.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { rehome } from './housing.js';
import { toolsIn } from './workshops.js?v=924';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=924';
import { headOf, headSystem, headTitle, LORE, loreSystem, loreThought, lessonAll, stageOf, townKnows, uncarved } from './race-lore.js?v=924';
import { guestsOf } from './indoors.js';
import { TOWN_COST, TOWN_FIRST, TOWN_ORDER, TOWN_WHY, isCivic, townDone, townHalf } from '../data/race-town.js?v=924';
import { civicDone, civicSite, civicSystem, guardSystem, civicWish } from './race-town.js?v=924';

export const COST = { home: 10, cellar: 8, forge: 12, stele: 5, deep1: 16, home2: 8, forge2: 10, deep2: 14, deep3: 18, deep4: 20, bighome: 18, bigforge: 22, city: 68, ...TOWN_COST.dwarf };   // cuántas piedras lleva cada cosa: una por parte. Las tres últimas son las ya agrandadas, puestas de una desde Construir
// Lo que se agranda sin levantarlo de nuevo: qué queda, y qué hay que saber (race-lore.js). La obra va en Structure.up; las demás, en una construcción «work».
export const GROW = {
  home2: { needs: 'arch', set: { level: 2, beds: 4, name: 'Casa labrada' }, label: 'Agrandando la casa con arcos' },
  forge2: { needs: 'bellows', set: { level: 2, name: 'Gran fragua' }, label: 'Armando el fuelle doble' },
  deep2: { needs: 'channel', set: { deep: 2, beds: 8, name: 'Salones de abajo' }, label: 'Abriendo otro piso hacia abajo' },
  deep3: { needs: 'vault', set: { deep: 3, beds: 12, name: 'Ciudad de abajo' }, label: 'Cerrando la gran bóveda' },
  deep4: { needs: 'runes', set: { deep: 4, beds: 16, name: 'Ciudad que alumbra' }, label: 'Tallando las runas de la ciudad' },
};
// Lo que se está haciendo ahí ({ of, parts, have, by }), sea una obra nueva o algo que se agranda.
export const jobAt = st => (st?.kind === 'work' ? st : st?.up ?? null);
const DONE = {
  home: { kind: 'hut', name: 'Casa de piedra', stone: true, beds: 3, level: 1 }, cellar: { kind: 'cellar', name: 'Sótano de setas', beds: 0 },
  forge: { kind: 'forge', name: 'Fragua', beds: 0 }, stele: { kind: 'stele', name: 'Piedra de los agravios', beds: 0 },
  deep1: { kind: 'hut', deep: 1, name: 'Patio hondo', beds: 4, level: 1 },
  bighome: { kind: 'hut', name: 'Casa labrada', stone: true, beds: 4, level: 2 }, bigforge: { kind: 'forge', name: 'Gran fragua', beds: 0, level: 2 }, city: { kind: 'hut', deep: 4, name: 'Ciudad que alumbra', beds: 16, level: 1 },
  ...townDone('dwarf'),
};
export const HALF = { home: 'Casa de piedra a medio hacer', cellar: 'Sótano a medio cavar', forge: 'Fragua a medio hacer', stele: 'Piedra a medio tallar', deep1: 'Patio a medio cavar', bighome: 'Casa labrada a medio hacer', bigforge: 'Gran fragua a medio hacer', city: 'Ciudad a medio cavar', ...townHalf('dwarf') };
export const LOGS = 8, CROP = 3, LOG_MAX = 6, PROPS = 4;                  // setas por sótano, cuánto da cada una, cuántos troncos entran, y los puntales de una galería
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const dwarfTown = v => v?.race === 'dwarf';
const grown = (w, e) => lifeStage(w, e) !== 'young';
const mine = (w, v, kind) => { const out = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'); if (s.folk === 'dwarf' && s.kind === kind && (s.village ?? 0) === (v.id ?? 0)) out.push(e); } return out; };
export const cellarsOf = (w, v) => mine(w, v, 'cellar');
export const forgeOf = (w, v) => mine(w, v, 'forge')[0] ?? null;
export const steleOf = (w, v) => mine(w, v, 'stele')[0] ?? null;
export const homesOf = (w, v) => (v.huts ?? []).filter(h => w.has(h, 'Structure') && w.get(h, 'Structure').folk === 'dwarf');
export const workOf = (w, v) => (v?.workAt != null && w.has(v.workAt, 'Structure') && jobAt(w.get(v.workAt, 'Structure')) ? v.workAt : null);
export const deepOf = (w, v) => homesOf(w, v).find(h => w.get(h, 'Structure').deep) ?? null;

// ---- la galería ----
export const VEIN = ['stone', 'iron', 'coal', 'gold'];
const newVein = d => ({ stone: 50 + d * 10, iron: 7 + d * 2, coal: 6 + d * 2, gold: Math.max(0, d * 2 - 1) });
export const leftIn = st => (st.vein ? VEIN.reduce((n, k) => n + st.vein[k], 0) : 0);
// Un pedazo de lo que queda, al azar pero en proporción: no se elige lo que sale de la roca.
export function hew(st, rng) {
  let r = rng() * leftIn(st);
  for (const k of VEIN) { if (r < st.vein[k]) { st.vein[k]--; st.dug = (st.dug ?? 0) + 1; return k; } r -= st.vein[k]; }
  return null;
}
export const hewTime = (st, hard = false) => Math.round(105 * (1 + 0.12 * ((st.depth ?? 1) - 1)) * (hard ? 0.75 : 1));   // hard: con un pico templado en el fuelle doble
export const propsOf = v => (townKnows(v, 'stair') ? PROPS / 2 : PROPS);
export function deepen(w, v, e, tick) {
  const st = w.get(v.storage, 'Structure'), store = storeOf(w, v); if (leftIn(st) > 0 || countOf(store, 'wood') < propsOf(v)) return false; take(store, 'wood', propsOf(v));
  st.depth = (st.depth ?? 1) + 1; st.vein = newVein(st.depth); if (townKnows(v, 'stair')) for (const k of ['iron', 'coal', 'gold']) st.vein[k] = Math.ceil(st.vein[k] * 1.35); say(v, tick, `${nameOf(w, e)} abrió la galería ${st.depth}: más honda, y con más oro`, true); return true;
}

// ---- lo que levantan ----
// Lo primero no se discute: techo, comida, fuego. Con eso hecho, quien guía elige qué sigue, según cómo es (v.aim guarda qué mandó y por qué).
function nextWork(w, v, people) {
  const all = homesOf(w, v), homes = all.length, beds = all.reduce((n, h) => n + (w.get(h, 'Structure').beds ?? 0), 0), adults = people.filter(e => grown(w, e)), cellars = cellarsOf(w, v).length, food = countOf(storeOf(w, v), 'shroom');
  if (!homes) return 'home';
  if (!cellars) return 'cellar';
  if (forgeOf(w, v) == null) return 'forge';
  if (beds < adults.length) return 'home';
  if (cellars < Math.ceil(people.length / 5)) return 'cellar';
  if (steleOf(w, v) == null && ((v.grudges?.length ?? 0) > 0 || (v.fallen?.length ?? 0) > 0 || uncarved(v).length > 1)) return 'stele';
  const aim = wish(w, v, all, adults); if (aim) return aim;
  const pair = ['M', 'F'].every(s => adults.some(e => w.get(e, 'Sex').sex === s));
  return pair && beds < people.length + 2 && food >= people.length * 3 ? 'home' : null;
}
const WHY = { deep: ['quiere que vivan abajo, como los de antes', 'no se conforma con lo que ya tienen'], home2: ['quiere que todos duerman más cómodos', 'prefiere casas que duren'], forge2: ['quiere obras más finas', 'le puede la curiosidad por ese fuego'], ...TOWN_WHY.dwarf };
function wish(w, v, homes, adults) {
  const e = headOf(w, v); if (e == null || adults.length < 3) return null; const m = mindOf(w, e), L = [], D = deepOf(w, v), d = D != null ? w.get(D, 'Structure').deep : 0, f = forgeOf(w, v), k = q => townKnows(v, q);
  if (!d && k('arch') && k('stair')) L.push(['deep1', 0.7 + m.bold * 0.5, 'deep']); else if (d && d < 4 && k(GROW[`deep${d + 1}`].needs)) L.push([`deep${d + 1}`, 0.6 + m.bold * 0.5, 'deep', D]);
  const h = homes.find(o => { const s = w.get(o, 'Structure'); return !s.deep && (s.level ?? 1) < 2; }); if (h != null && k('arch')) L.push(['home2', 0.3 + m.social * 0.6, 'home2', h]);
  if (f != null && (w.get(f, 'Structure').level ?? 1) < 2 && k('bellows')) L.push(['forge2', 0.35 + m.curious * 0.6, 'forge2', f]);
  civicWish(w, v, m, L);
  if (!L.length) return null; const [of, s, why, on, alt] = L.sort((a, b) => b[1] - a[1])[0]; v.aim = { of, who: nameOf(w, e), why: WHY[why][alt ?? (s > 0.95 ? 1 : 0)], on }; return of;
}
function plan(w, grid, v, tick, people) {
  if (workOf(w, v) != null || !people.some(e => grown(w, e)) || tick < (v.noWork ?? 0)) return;
  v.aim = null; const of = nextWork(w, v, people); if (!of) return;
  if (GROW[of]) { const st = w.get(v.aim.on, 'Structure'); st.up = { of, parts: 0, have: 0, by: [] }; v.workAt = v.aim.on; say(v, tick, orderText(v)); return; }
  const at = isCivic({ kind: of }) ? civicSite(w, grid, v, of) : of === 'deep1' ? clearing(w, grid, v, 6, false, [-4, 4, -5, 1]) : clearing(w, grid, v, of === 'stele' ? 3 : 4, of === 'forge'); if (!at) { v.noWork = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'work', of, name: HALF[of], folk: 'dwarf', parts: 0, have: 0, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.workAt = e; if (v.aim) say(v, tick, orderText(v));
}
// Desde Construir, sobre lo que ya tienen (la Gran fragua, la Ciudad): now la deja hecha ahí mismo; si no, empiezan a agrandarla ellos. Devuelve false si no hay qué agrandar.
export function growWork(w, grid, v, of, now) {
  const deep = of === 'city', e = deep ? deepOf(w, v) : of === 'bigforge' ? forgeOf(w, v) : null, st = e != null ? w.get(e, 'Structure') : null; if (!st || (deep ? st.deep >= 4 : (st.level ?? 1) > 1)) return false;
  const key = deep ? `deep${st.deep + 1}` : 'forge2'; if (now) { if (st.up) { st.up = undefined; if (v.workAt === e) v.workAt = null; } Object.assign(st, GROW[deep ? 'deep4' : key].set); rehome(w, v); grid.buildVersion++; return true; }
  if (st.up || workOf(w, v) != null) return !!st.up; st.up = { of: key, parts: 0, have: 0, by: [] }; v.workAt = e; v.aim = null; return true;
}
const ORDER = { deep1: 'abrir un patio hondo', home2: 'agrandar una casa con arcos', forge2: 'armar el fuelle doble en la fragua', deep2: 'bajar otro piso y llevar el agua', deep3: 'cerrar la gran bóveda', deep4: 'tallar las runas de la ciudad', ...TOWN_ORDER.dwarf };
export const orderText = v => `${v.aim.who} mandó ${ORDER[v.aim.of]}: ${v.aim.why}`;
const FIRSTS = {
  home: n => `${n} puso la última piedra de la primera casa`, cellar: n => `${n} terminó el sótano: abajo, a oscuras, van a crecer setas`,
  forge: n => `${n} prendió la fragua: ahora sí es un pueblo de enanos`, stele: n => `${n} plantó la piedra de los agravios: lo que quede ahí no se olvida`,
  deep1: n => `${n} terminó el patio hondo: ya hay casas en las paredes de la tierra`, home2: n => `${n} cerró el primer arco: la casa ahora es de dos pisos`, forge2: n => `${n} probó el fuelle doble: la fragua ruge`,
  deep2: n => `${n} abrió la última compuerta: el agua corre por la ciudad de abajo`, deep3: n => `${n} puso la piedra que cierra la gran bóveda`, deep4: n => `${n} talló la última runa, y toda la ciudad se encendió`,
  ...TOWN_FIRST.dwarf,
};
// Una piedra más. Devuelve true si quedó terminada.
export function layStone(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'), U = jobAt(st); if (!U || U.have <= U.parts) return false; U.parts++; if (!U.by.includes(who)) U.by.push(who);
  if (U.parts < COST[U.of]) return false;
  if (st.up) {
    const of = U.of, D = GROW[of]; st.up = undefined; Object.assign(st, D.set); v.workAt = null; v.aim = null; if (st.kind === 'hut') st.by = [...new Set([...(st.by ?? []), ...U.by])]; grid.buildVersion++; if (st.kind === 'hut') rehome(w, v);
    if (!(v.firsts ??= {})[of]) { v.firsts[of] = 1; say(v, tick, FIRSTS[of](nameOf(w, who)), true); } return true;
  }
  const of = st.of, first = !(v.firsts ??= {})[of]; v.firsts[of] = 1; v.workAt = null;
  Object.assign(st, DONE[of]); st.of = st.parts = st.have = undefined;
  if (st.kind === 'hut') { v.huts.push(e); rehome(w, v); } v.aim = null; civicDone(w, v, e);
  if (of === 'cellar') { st.logs = 1; st.caps = Array.from({ length: LOGS }, (_, i) => 0.2 + (i % 4) * 0.12); }   // el tronco, sembrado con las setas que trajeron en el bolsillo
  grid.buildVersion++;
  if (first && FIRSTS[of]) say(v, tick, FIRSTS[of](nameOf(w, who)), of !== 'cellar');
  return true;
}

// ---- el sótano: las setas se comen la madera ----
function growCellar(st, k) {                                              // k: días de juego
  if (!st.caps || !(st.logs > 0)) return;
  let n = 0; for (let i = 0; i < st.caps.length; i++) if (st.caps[i] < 1) { st.caps[i] = Math.min(1, st.caps[i] + k * (st.wet ? 1.3 : 1)); n++; }
  st.logs = Math.max(0, st.logs - k * n * 0.3);
}
export const ripeCaps = st => (st.caps ?? []).filter(g => g >= 1).length;

// ---- la fragua: herramientas, y obras con nombre propio ----
export const PIECES = { hacha: 'Hacha', yelmo: 'Yelmo', copa: 'Copa', martillo: 'Martillo', anillo: 'Anillo', cuerno: 'Cuerno' };
export const FINE = ['Tosca, pero la primera', 'Bien hecha', 'Fina', 'De maestro', 'De las que se cantan'];
export function nextSmith(w, v, people) {
  const s = storeOf(w, v), fuel = countOf(s, 'coal') > 0 ? 'coal' : countOf(s, 'wood') > 2 ? 'wood' : null; if (!fuel || !countOf(s, 'iron')) return null;
  const held = k => toolsIn(s, k) + people.filter(e => w.get(e, 'Tool')?.kind === k).length, grownUps = people.filter(e => grown(w, e)).length;
  if (countOf(s, 'wood') > (fuel === 'wood' ? 1 : 0)) { if (held('pick') < Math.max(1, Math.ceil(grownUps / 2))) return { make: 'pick', iron: 1, wood: 1, fuel }; if (held('axe') < Math.max(1, Math.ceil(grownUps / 4))) return { make: 'axe', iron: 1, wood: 1, fuel }; }
  return countOf(s, 'iron') >= 3 ? { make: 'piece', iron: 2, gold: countOf(s, 'gold') > 0 ? 1 : 0, fuel } : null;   // con hierro de sobra
}
export function pieceDone(w, v, e, gold, rng, tick) {
  const b = w.get(e, 'Brain'), k = (b.works = (b.works ?? 0) + 1), [W0, W1] = RACES.dwarf.works, one = l => l[Math.floor(rng() * l.length)], fine = Math.min(4, Math.floor((k - 1) / 2) + gold + ((w.get(forgeOf(w, v), 'Structure')?.level ?? 1) > 1 ? 1 : 0)), L = (v.hoard ??= []);
  const what = gold ? one(['copa', 'anillo', 'yelmo', 'cuerno']) : one(['hacha', 'yelmo', 'martillo', 'cuerno']); let name = one(W0) + one(W1); for (let t = 0; t < 20 && L.some(q => q.name === name); t++) name = one(W0) + one(W1);
  const it = { what, name, by: nameOf(w, e), who: e, fine, gold, day: Math.floor(tick / TPD) + 1 }; L.push(it); if (L.length > 40) L.splice(L.findIndex(q => q.fine === Math.min(...L.map(z => z.fine))), 1);   // en la sala entran cuarenta: sale la más pobre
  feel(w, e, 'orgullo', 'terminó una obra con nombre propio', tick, TPD / 4);
  if (L.length === 1 || fine >= 3) say(v, tick, `${it.by} terminó una obra y le puso nombre: ${PIECES[what]} «${name}»`, fine >= 3);
  return it;
}

// ---- los agravios ----
// Se anota de verdad: quién (ese animal, no la especie), a quién y si lo mató. Se salda cuando ese animal muere, lo mate quien lo mate.
export const openGrudges = v => (v.grudges ?? []).filter(g => !g.paid);
function grudges(w, world, v, tick, people) {
  const ids = new Set(people);
  for (const { x, v: who } of attackers(world, tick)) {
    if (!ids.has(who)) continue; const h = w.get(who, 'Health'), L = (v.grudges ??= []); if (!h || h.hp >= h.max) continue;   // solo si lo lastimó
    const G = L.find(g => g.foe === x && !g.paid); if (G) { if (!G.hurt.includes(nameOf(w, who))) G.hurt.push(nameOf(w, who)); G.at = tick; continue; }
    const beast = aName(idOf(world, byKey(world, x))), who1 = nameOf(w, who); const f = w.get(who, 'Family'); L.push({ foe: x, beast, hurt: [who1], e: who, kin: people.filter(o => o === f?.partner || o === f?.mother || o === f?.father || w.get(o, 'Family')?.mother === who || w.get(o, 'Family')?.father === who), at: tick, day: Math.floor(tick / TPD) + 1 }); if (L.length > 24) L.splice(Math.max(0, L.findIndex(g => g.paid)), 1);
    say(v, tick, `Un agravio más: ${beast} atacó a ${who1}`);
  }
  for (const g of openGrudges(v)) {
    if (!g.dead && !w.has(g.e, 'Health') && tick - g.at < TPD / 3) { g.dead = 1; g.at = tick; for (const o of people) feel(w, o, 'enojo', 'le mataron a uno de los suyos', tick, TPD / 4); }
    const X = byKey(world, g.foe); if (aliveX(world, X)) continue;
    g.paid = Math.floor(tick / TPD) + 1; v.settle = null; say(v, tick, `Agravio saldado: murió ${g.beast} que había atacado a ${g.hurt[0]}`, true);
    for (const o of people) if (grown(w, o)) feel(w, o, 'orgullo', 'un agravio quedó saldado', tick, 400);
  }
}
// Cada enano decide si lo sigue queriendo cobrar (ai/own-way.js). Cuando ya nadie grande lo quiere, el agravio queda tallado y se termina ahí.
function forgive(w, v, tick, people) {
  for (const g of openGrudges(v)) {
    let new1 = null; for (const e of people) if (letGoOf(w, e, g, tick)) new1 = e;
    if (new1 != null && !people.some(e => grown(w, e) && owedBy(w, e, g))) { g.paid = Math.floor(tick / TPD) + 1; g.let = 1; if (v.settle === g.foe) v.settle = null; say(v, tick, `Nadie le guarda ya rencor a ${g.beast}, que había atacado a ${g.hurt[0]}: el último en perdonar fue ${nameOf(w, new1)}`); }
  }
}
// Los que ya no están: su nombre se talla también.
function roll(w, world, v, tick, people) {
  const now = new Map(people.map(e => [e, nameOf(w, e)]));
  for (const [e, n] of v.known ?? []) if (!now.has(e) && !world.has(e, 'Health')) { (v.fallen ??= []).push({ name: n, day: Math.floor(tick / TPD) + 1 }); if (v.fallen.length > 40) v.fallen.shift(); }
  v.known = [...now];
}

// ---- cada pueblo ----
export function dwarfTownSystem(w, world, grid, v, rng, tick) {
  guardSystem(w, world, grid, v, rng, tick);
  const st = w.get(v.storage, 'Structure'); if (!st) return;
  if (!st.gate) return;                                                    // todavía la están cavando (world/race-start.js)
  if (tick % 20) return;
  const people = folkOf(w, v); civicSystem(w, world, grid, v, rng, tick); grudges(w, world, v, tick, people);
  if (tick % 100 === 0) {
    loreSystem(w, v, tick, people, standing(w, v)); if (v.stageNews) { say(v, tick, `${v.faction?.name ?? 'El pueblo'} ${stageOf(v)?.said ?? ''}`, true); v.stageNews = 0; }
    headSystem(w, v, tick, people, e => (v.hoard ?? []).reduce((n, q) => n + (q.who === e ? 0.3 + q.fine * 0.2 : 0), 0) + ((w.get(e, 'Skills')?.build ?? 0) + (w.get(e, 'Skills')?.mine ?? 0)) * 1.2); v.slab = steleOf(w, v);
    const D = deepOf(w, v); if (D != null) { const s = w.get(D, 'Structure'); s.lit = guestsOf(w, D).length; v.well = s.deep >= 2 ? D : null; } plan(w, grid, v, tick, people); roll(w, world, v, tick, people); forgive(w, v, tick, people); for (const e of people) w.get(e, 'Brain').owed = openGrudges(v).filter(g => owedBy(w, e, g)).length || undefined; }
  if (tick % 300 === 0) rehome(w, v, tick, grid);
  for (const c of cellarsOf(w, v)) { const s = w.get(c, 'Structure'); s.wet = (v.well != null) || undefined; growCellar(s, 20 / TPD); }
  const f = forgeOf(w, v); if (f != null) { const F = w.get(f, 'Structure'); F.hot = Math.max(0, (F.hot ?? 0) - 20 / (TPD * 0.25)); F.shown = v.hoard?.length ?? 0; }
}
function standing(w, v) { const D = deepOf(w, v); return { homes: homesOf(w, v).length, cellar: cellarsOf(w, v).length > 0, forge: forgeOf(w, v) != null, deep: D != null ? w.get(D, 'Structure').deep : 0 }; }
export function gateOpen(st, grid, x, y, rng) { Object.assign(st, { gate: true, folk: 'dwarf', name: 'Boca del túnel', depth: 1, vein: newVein(1) }); grid.buildVersion++; for (const k of ['dust', 'stone', 'dust']) burst(x + 0.5, y + 0.4, k, rng); }

// ---- lo que se cuenta de noche alrededor de la fragua: un agravio sin saldar, una obra, o la roca que sacaron ----
export function songOf(w, v, e, ears = [], tick = 0) {
  if (w.get(e, 'Brain').lastSong !== 'l') { const k = lessonAll(w, v, e, ears, tick); if (k) return { k: 'l', text: `cómo se hace ${LORE.dwarf[k].name}` }; }
  const n = nameOf(w, e), G = openGrudges(v).filter(g => owedBy(w, e, g)), mineG = G.find(g => g.hurt.includes(n)) ?? (w.get(e, 'Brain').lastSong !== 'g' ? G.at(-1) : null);
  if (mineG) return { k: 'g', text: `${mineG.beast} atacó a ${mineG.hurt[0]}, y sigue vivo` };
  const it = (v.hoard ?? []).filter(q => q.who === e).at(-1) ?? (w.get(e, 'Brain').lastSong !== 'o' ? (v.hoard ?? []).at(-1) : null);
  if (it) return { k: 'o', text: `${PIECES[it.what]} «${it.name}», de ${it.by}` };
  return { k: 'r', text: 'la roca que abrieron con las manos' };
}

// ---- lo que piensan ----
export function dwarfThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, t = j?.type;
  if (!isDwarf(w, e)) {
    const S = b.sawStar; if (S?.race !== 'dwarf' || tick - S.at > TPD * 2) return '';
    if (t === 'GazeAlien') return S.st === 'run' ? '¡Salió de abajo de la tierra! Yo me voy a casa.' : S.st === 'greet' ? 'Me dio la mano y casi me la rompe. Me cae bien.' : 'Es bajito, pero ¡qué brazos!';
    return Math.floor(tick / 500 + e) % 4 ? '' : 'De noche se los oye cantar alrededor de la fragua.';
  }
  const wise = loreThought(w, e, tick); if (wise) return wise;
  if (t === 'Delve') return j.phase === 'work' ? 'La roca suena distinto cuando hay hierro atrás.' : j.phase === 'prop' ? 'Sin buenos puntales no entra nadie.' : 'Abajo se piensa mejor.';
  if (t === 'Mason') return 'Una piedra bien puesta dura más que quien la puso.';
  if (t === 'Cellar') return j.phase === 'feed' ? 'Las setas se comen el tronco. Hay que darles de comer.' : 'Oscuridad, madera y paciencia. No hace falta más.';
  if (t === 'Smith') return j.what?.make === 'piece' ? 'Esta va a llevar nombre.' : 'Con buen hierro, el pico vuelve solo a la piedra.';
  if (t === 'Forgesong') return j.lead ? 'Que lo escuchen todos: esto no se olvida.' : 'Esta me la sé.';
  if (t === 'GrudgeHunt') return 'Lo que está tallado en la piedra se cobra.';
  if (t === 'Carve') return 'Que lo lean los que todavía no nacieron.';
  if (Math.floor(tick / 400 + e) % 3) return '';
  const h = hourOf(tick); return b.owed ? 'Tenemos algo pendiente. No se me va de la cabeza.' : h > 9 && h < 17 ? 'Demasiado sol. No sé cómo aguantan acá arriba.' : 'Cuando baje el sol, a la fragua.';
}
export const braveEnough = (w, e, k = 0.35) => mindOf(w, e).bold > k;

// ---- luces de noche: la fragua prendida, el farol de la boca y el de cada casa habitada ----
const FIRE = [0.95, 0.52, 0.2], LAMP = [0.9, 0.62, 0.3];
export function dwarfLights(w) {
  const out = [];
  for (const e of w.query('Structure', 'Position')) {
    const s = w.get(e, 'Structure'); if (s.folk !== 'dwarf' || s.kind === 'work') continue; const p = w.get(e, 'Position');
    if (s.kind === 'forge') out.push([p.x, p.y + 0.2, 2.6 + (s.hot ?? 0) * 1.2, 0.34 + (s.hot ?? 0) * 0.3, FIRE]); else if (s.deep) out.push([p.x, p.y - 1.2, 2.2 + s.deep * 0.5, 0.26 + Math.min(4, s.lit ?? 0) * 0.04 + (s.deep >= 4 ? 0.16 : 0), LAMP]); else if (s.gate) out.push([p.x, p.y + 0.4, 2.4, 0.34, LAMP]); else if (s.kind === 'hut' && s.owners?.length) out.push([p.x + 0.4, p.y + 0.4, 1.7, 0.26, LAMP]);
  }
  return out;
}
