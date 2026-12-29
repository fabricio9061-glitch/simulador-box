// Los enanos: gente de abajo de la tierra, que solo llega desde el menú Vida. Viven de la piedra y de lo que hacen con ella.
// · Salen por un túnel, y esa boca queda de despensa y de mina. Adentro la roca es una galería con lo que tiene de verdad (piedra, hierro, carbón, oro): cuando se
//   agota abren otra más honda, que lleva puntales de madera, da más oro y cuesta más.
// · Comen setas, que crecen en un sótano a oscuras sobre troncos cortados. Así se cultivaron los champiñones en las canteras subterráneas de París
//   (atlasobscura.com/articles/paris-catacomb-mushrooms), y así crecen las setas de tronco: comiéndose la madera, así que sin leña no hay setas.
// · En la mitología nórdica los enanos son los herreros de los dioses, viven en la piedra y el sol los sorprende (worldhistory.org/article/1695). De ahí salen la
//   fragua en el medio del pueblo, las obras con nombre propio y que de día prefieran estar abajo. Lo demás (la piedra de los agravios, las canciones) es nuestro.
// · No olvidan: si un animal hiere o mata a uno, queda tallado en una piedra. Cuando se juntan tres con ganas salen a buscarlo; si muere, el agravio se salda.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js';
import { countOf, take } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { isDwarf, RACES } from '../data/races.js?v=627';
import { aName, mindOf } from '../ai/mind.js';
import { attackers } from '../ai/stand.js';
import { aliveX, byKey, idOf } from '../ai/temper.js';
import { burst } from '../core/fx.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { rehome } from './housing.js';
import { toolsIn } from './workshops.js?v=627';
import { clearing, folkOf, storeOf } from './alien-folk.js?v=627';

export const COST = { home: 10, cellar: 8, forge: 12, stele: 5 };        // cuántas piedras lleva cada cosa: una por parte
const DONE = {
  home: { kind: 'hut', name: 'Casa de piedra', stone: true, beds: 3, level: 1 }, cellar: { kind: 'cellar', name: 'Sótano de setas', beds: 0 },
  forge: { kind: 'forge', name: 'Fragua', beds: 0 }, stele: { kind: 'stele', name: 'Piedra de los agravios', beds: 0 },
};
export const HALF = { home: 'Casa de piedra a medio hacer', cellar: 'Sótano a medio cavar', forge: 'Fragua a medio hacer', stele: 'Piedra a medio tallar' };
export const LOGS = 8, CROP = 3, LOG_MAX = 6, PROPS = 4;                  // setas por sótano, cuánto da cada una, cuántos troncos entran, y los puntales de una galería
const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const dwarfTown = v => v?.race === 'dwarf';
const grown = (w, e) => lifeStage(w, e) !== 'young';
const mine = (w, v, kind) => { const out = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'); if (s.folk === 'dwarf' && s.kind === kind && (s.village ?? 0) === (v.id ?? 0)) out.push(e); } return out; };
export const cellarsOf = (w, v) => mine(w, v, 'cellar');
export const forgeOf = (w, v) => mine(w, v, 'forge')[0] ?? null;
export const steleOf = (w, v) => mine(w, v, 'stele')[0] ?? null;
export const homesOf = (w, v) => (v.huts ?? []).filter(h => w.has(h, 'Structure') && w.get(h, 'Structure').folk === 'dwarf');
export const workOf = (w, v) => (v?.workAt != null && w.has(v.workAt, 'Structure') && w.get(v.workAt, 'Structure').kind === 'work' ? v.workAt : null);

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
export const hewTime = st => Math.round(105 * (1 + 0.12 * ((st.depth ?? 1) - 1)));
export function deepen(w, v, e, tick) {
  const st = w.get(v.storage, 'Structure'), store = storeOf(w, v); if (leftIn(st) > 0 || !take(store, 'wood', PROPS)) return false;
  st.depth = (st.depth ?? 1) + 1; st.vein = newVein(st.depth); say(v, tick, `${nameOf(w, e)} abrió la galería ${st.depth}: más honda, y con más oro`, true); return true;
}

// ---- lo que levantan ----
function nextWork(w, v, people) {
  const homes = homesOf(w, v).length, beds = homes * DONE.home.beds, adults = people.filter(e => grown(w, e)), cellars = cellarsOf(w, v).length, food = countOf(storeOf(w, v), 'shroom');
  if (!homes) return 'home';
  if (!cellars) return 'cellar';
  if (forgeOf(w, v) == null) return 'forge';
  if (beds < adults.length) return 'home';
  if (cellars < Math.ceil(people.length / 5)) return 'cellar';
  if (steleOf(w, v) == null && ((v.grudges?.length ?? 0) > 0 || (v.fallen?.length ?? 0) > 0)) return 'stele';
  const pair = ['M', 'F'].every(s => adults.some(e => w.get(e, 'Sex').sex === s));
  return pair && beds < people.length + 2 && food >= people.length * 3 ? 'home' : null;
}
function plan(w, grid, v, tick, people) {
  if (workOf(w, v) != null || !people.some(e => grown(w, e)) || tick < (v.noWork ?? 0)) return;
  const of = nextWork(w, v, people); if (!of) return;
  const at = clearing(w, grid, v, of === 'stele' ? 3 : 4, of === 'forge'); if (!at) { v.noWork = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'work', of, name: HALF[of], folk: 'dwarf', parts: 0, have: 0, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.workAt = e;
}
const FIRSTS = {
  home: n => `${n} puso la última piedra de la primera casa`, cellar: n => `${n} terminó el sótano: abajo, a oscuras, van a crecer setas`,
  forge: n => `${n} prendió la fragua: ahora sí es un pueblo de enanos`, stele: n => `${n} plantó la piedra de los agravios: lo que quede ahí no se olvida`,
};
// Una piedra más. Devuelve true si quedó terminada.
export function layStone(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'); if (st.have <= st.parts) return false; st.parts++; if (!st.by.includes(who)) st.by.push(who);
  if (st.parts < COST[st.of]) return false;
  const of = st.of, first = !(v.firsts ??= {})[of]; v.firsts[of] = 1; v.workAt = null;
  Object.assign(st, DONE[of]); st.of = st.parts = st.have = undefined;
  if (of === 'home') { v.huts.push(e); rehome(w, v); }
  if (of === 'cellar') { st.logs = 1; st.caps = Array.from({ length: LOGS }, (_, i) => 0.2 + (i % 4) * 0.12); }   // el tronco ya sembrado que trajeron de abajo
  grid.buildVersion++;
  if (first) say(v, tick, FIRSTS[of](nameOf(w, who)), of !== 'cellar');
  return true;
}

// ---- el sótano: las setas se comen la madera ----
function growCellar(st, k) {                                              // k: días de juego
  if (!st.caps || !(st.logs > 0)) return;
  let n = 0; for (let i = 0; i < st.caps.length; i++) if (st.caps[i] < 1) { st.caps[i] = Math.min(1, st.caps[i] + k); n++; }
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
  const b = w.get(e, 'Brain'), k = (b.works = (b.works ?? 0) + 1), [W0, W1] = RACES.dwarf.works, one = l => l[Math.floor(rng() * l.length)], fine = Math.min(4, Math.floor((k - 1) / 2) + gold), L = (v.hoard ??= []);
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
    const beast = aName(idOf(world, byKey(world, x))), who1 = nameOf(w, who); L.push({ foe: x, beast, hurt: [who1], e: who, at: tick, day: Math.floor(tick / TPD) + 1 }); if (L.length > 24) L.splice(Math.max(0, L.findIndex(g => g.paid)), 1);
    say(v, tick, `Un agravio más: ${beast} atacó a ${who1}`);
  }
  for (const g of openGrudges(v)) {
    if (!g.dead && !w.has(g.e, 'Health') && tick - g.at < TPD / 3) { g.dead = 1; for (const o of people) feel(w, o, 'enojo', 'le mataron a uno de los suyos', tick, TPD / 4); }
    const X = byKey(world, g.foe); if (aliveX(world, X)) continue;
    g.paid = Math.floor(tick / TPD) + 1; v.settle = null; say(v, tick, `Agravio saldado: murió ${g.beast} que había atacado a ${g.hurt[0]}`, true);
    for (const o of people) if (grown(w, o)) feel(w, o, 'orgullo', 'un agravio quedó saldado', tick, 400);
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
  const st = w.get(v.storage, 'Structure'); if (!st) return;
  if (!st.gate) { Object.assign(st, { gate: true, folk: 'dwarf', name: 'Boca del túnel', depth: 1, vein: newVein(1) }); grid.buildVersion++; }
  if (tick % 20) return;
  const people = folkOf(w, v); grudges(w, world, v, tick, people);
  if (tick % 100 === 0) { plan(w, grid, v, tick, people); roll(w, world, v, tick, people); const owed = openGrudges(v).length; for (const e of people) w.get(e, 'Brain').owed = owed || undefined; }
  if (tick % 300 === 0) rehome(w, v);
  for (const c of cellarsOf(w, v)) growCellar(w.get(c, 'Structure'), 20 / TPD);
  const f = forgeOf(w, v); if (f != null) { const F = w.get(f, 'Structure'); F.hot = Math.max(0, (F.hot ?? 0) - 20 / (TPD * 0.25)); F.shown = v.hoard?.length ?? 0; }
}
export function gateOpen(st, grid, x, y, rng) { Object.assign(st, { gate: true, folk: 'dwarf', name: 'Boca del túnel', depth: 1, vein: newVein(1) }); grid.buildVersion++; for (const k of ['dust', 'stone', 'dust']) burst(x + 0.5, y + 0.4, k, rng); }

// ---- lo que se cuenta de noche alrededor de la fragua: un agravio sin saldar, una obra, o la roca que sacaron ----
export function songOf(w, v, e) {
  const n = nameOf(w, e), G = openGrudges(v), mineG = G.find(g => g.hurt.includes(n)) ?? (w.get(e, 'Brain').lastSong !== 'g' ? G.at(-1) : null);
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
    if (s.kind === 'forge') out.push([p.x, p.y + 0.2, 2.6 + (s.hot ?? 0) * 1.2, 0.34 + (s.hot ?? 0) * 0.3, FIRE]); else if (s.gate) out.push([p.x, p.y + 0.4, 2.4, 0.34, LAMP]); else if (s.kind === 'hut' && s.owners?.length) out.push([p.x + 0.4, p.y + 0.4, 1.7, 0.26, LAMP]);
  }
  return out;
}
