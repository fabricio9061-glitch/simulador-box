// Los aliens: gente de otro mundo que solo llega desde el menú Vida. No talan, no pican, no cazan ni pelean.
// · Llegan en una cápsula, que queda de despensa. Lo que levantan lo sacan del suelo: derriten la tierra con luz y le van dando forma, por partes.
// · Comen hongos de luz, que crecen en una cúpula cerrada con agua que traen del lago. Los hongos que brillan existen de verdad (la bioluminiscencia de
//   Omphalotus y Mycena sale de una reacción con oxígeno; en.wikipedia.org/wiki/List_of_bioluminescent_fungus_species), y crecen con humedad y sin sol.
// · Vinieron a mirar: cada uno sigue a los animales y a la gente sin molestarlos, y anota lo que hacían (Brain.notes). De noche se juntan alrededor de la antena y
//   se lo cuentan con luces, como los calamares y las luciérnagas, que se hablan así.
// · La luz de las antenas dice cómo están (lampOf). Si algo los ataca no pelean: sueltan un destello que espanta, y tardan en juntar luz para otro.
// · Las crías crecen a la vista en una cuna, y solo mientras los suyos les den luz.
// · Crecen por etapas (race-lore.js), hasta una ciudad de estrellas, toda apoyada en la tierra (el dueño, 29 dic: "mejor deja todas las construcciones en la tierra").
//   Construir mirando el cielo es de verdad: las trece torres de Chankillo, en Perú, marcan por dónde sale el sol (en.wikipedia.org/wiki/Chanquillo).
//   La tierra para lo grande la traen derretida, en una bola que flota, de unos pasos más allá.
import { viewOf } from './life.js?v=924';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage, spawnAnimal, displayName } from '../entities/spawn.js';
import { SPECIES } from '../data/species.js';
import { isAlien } from '../data/races.js?v=924';
import { mindOf } from '../ai/mind.js';
import { inherit } from '../systems/genetics.js';
import { burst } from '../core/fx.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { canHut, rehome } from './housing.js';
import { guestsOf } from './indoors.js';
import { assignHome } from './village.js';
import { scared } from './critter-mind.js';
import { stranded } from './ship-crew.js?v=924';
import { headOf, headSystem, loreSystem, loreThought, stageOf, townKnows } from './race-lore.js?v=924';
import { TOWN_COST, TOWN_FIRST, TOWN_ORDER, TOWN_WHY, isCivic, townDone, townHalf } from '../data/race-town.js?v=924';
import { civicDone, civicSite, civicSystem, guardSystem, civicWish } from './race-town.js?v=924';

export const PARTS = { pod: 10, dome: 8, antenna: 9, cradle: 6, scope: 10, pod2: 8, spire1: 16, spire2: 16, spire3: 20, bigpod: 18, skycity: 52, ...TOWN_COST.alien };   // en cuántas veces se levanta cada cosa. Las dos últimas son las ya agrandadas, puestas de una desde Construir
export const DONE = {
  pod: { kind: 'hut', name: 'Vaina', pod: true, beds: 2, level: 1 }, dome: { kind: 'dome', name: 'Cúpula de hongos', beds: 0 },
  antenna: { kind: 'antenna', name: 'Antena', beds: 0 }, cradle: { kind: 'cradle', name: 'Cuna', beds: 0 },
  scope: { kind: 'scope', name: 'Observatorio', beds: 0 }, bigpod: { kind: 'hut', name: 'Vaina grande', pod: true, beds: 4, level: 2 },
  ...townDone('alien'),
  spire1: { kind: 'hut', name: 'Torre de luz', pod: true, spire: 1, beds: 4, level: 1 }, skycity: { kind: 'hut', name: 'Ciudad de estrellas', pod: true, spire: 3, beds: 14, level: 1 },
};
// Lo que se agranda donde ya está: qué queda y qué hay que saber. Lo que falta va en Structure.up, igual que en una obra nueva.
export const GROW = {
  pod2: { needs: 'glass', set: { level: 2, beds: 4, name: 'Vaina grande' }, label: 'Le están sumando burbujas de vidrio' },
  spire2: { needs: 'store', set: { spire: 2, beds: 8, name: 'Torre con jardines' }, label: 'Le están haciendo los jardines' },
  spire3: { needs: 'sky', set: { spire: 3, beds: 14, name: 'Ciudad de estrellas' }, label: 'Le están sumando las casas de vidrio' },
};
export const jobAt = st => (st?.kind === 'melt' ? st : st?.up ?? null);     // lo que se está haciendo ahí
export const WIDE = [-4, 4, -4, 1], isWide = st => !!st.spire || st.of === 'spire1' || st.of === 'skycity';   // el lugar que ocupa la torre, con una casilla libre alrededor
// Dónde pararse para trabajar en un jardín (side: 0 el de la izquierda, 1 el de la derecha): al costado, mirándolo.
export function bedSpot(w, grid, e, side) { const q = w.get(e, 'Position'), x = Math.floor(q.x), y = Math.floor(q.y), s = side ? 1 : -1; return [[x + s * 4, y], [x + s * 4, y + 1], [x + s * 3, y + 1], [x + s * 2, y + 1]].find(([a, b]) => grid.inside(a, b) && grid.passable(a, b)) ?? null; }
export const heavy = of => !['pod', 'dome', 'antenna', 'cradle', 'guard', 'market'].includes(of);   // para esto no alcanza la tierra del lugar: hay que traer más
export const HALF = { pod: 'Vaina a medio formar', dome: 'Cúpula a medio formar', antenna: 'Antena a medio formar', cradle: 'Cuna a medio formar', scope: 'Observatorio a medio formar', bigpod: 'Vaina grande a medio formar', spire1: 'Torre a medio alzar', skycity: 'Ciudad a medio alzar', ...townHalf('alien') };
export const PLANTS = 6, YIELD = 3, WATER_MAX = 6, TRIP = 3;              // hongos por cúpula, cuánto da cada uno, cuánta agua entra y cuánta trae un viaje
export const TURN = 130;                                                  // lo que habla cada uno en la ronda, en tics
export const GROWN = 3;                                                   // días de luz que lleva una cría en la cuna
export const FLASH_REST = Math.round(TPD * 0.12), NOTES = 12;             // lo que tarda en juntar luz, y cuántas cosas recuerda de lo que miró

const say = (v, tick, text, big) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, ...(big && { w: 1 }) }); };
export const alienTown = v => v?.race === 'alien';
const grown = (w, e) => lifeStage(w, e) !== 'young';
export const folkOf = (w, v) => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && !w.has(e, 'Carcass'));
export const storeOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Inventory') ? w.get(v.storage, 'Inventory') : null);
const mineOf = (w, v, kind) => { const out = []; for (const e of w.query('Structure', 'Position')) { const s = w.get(e, 'Structure'); if (s.alien && s.kind === kind && (s.village ?? 0) === (v.id ?? 0)) out.push(e); } return out; };
export const domesOf = (w, v) => [...mineOf(w, v, 'dome'), ...mineOf(w, v, 'hut').filter(e => w.get(e, 'Structure').plants)];   // los jardines de la torre se cuidan igual que una cúpula
export const scopeOf = (w, v) => mineOf(w, v, 'scope')[0] ?? null;
export const spireOf = (w, v) => mineOf(w, v, 'hut').find(e => w.get(e, 'Structure').spire) ?? null;
export const cradlesOf = (w, v) => mineOf(w, v, 'cradle');
export const antennaOf = (w, v) => mineOf(w, v, 'antenna')[0] ?? null;
export const podsOf = (w, v) => (v.huts ?? []).filter(h => w.has(h, 'Structure') && w.get(h, 'Structure').pod);
export const siteOf = (w, v) => (v?.meltAt != null && w.has(v.meltAt, 'Structure') && jobAt(w.get(v.meltAt, 'Structure')) ? v.meltAt : null);

// ---- la luz de las antenas: cómo está, a la vista ----
export const LAMPS = { calma: '#7ff0e0', alegria: '#c8ff7a', miedo: '#ff7a4a', pena: '#5a8cff', curioso: '#d09bff', sueño: '#4a6a80', apagada: '#3a4650' };
export function lampOf(w, e) {
  if (w.has(e, 'Carcass')) return LAMPS.apagada;
  const b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), j = b?.job?.type, k = b?.emo?.k;
  if (!b) return LAMPS.calma; if (b.asleep) return LAMPS['sueño'];
  if (j === 'Flash' || j === 'Flee' || j === 'FleeFire' || j === 'Hide' || k === 'miedo') return LAMPS.miedo;
  if (k === 'tristeza' || k === 'duelo' || (n?.hunger ?? 1) < 0.25 || (n?.thirst ?? 1) < 0.2) return LAMPS.pena;
  if (j === 'Observe' || j === 'Scan') return LAMPS.curioso;
  if (j === 'Ring' || j === 'CradleCare' || k === 'alegria' || k === 'amor' || k === 'orgullo') return LAMPS.alegria;
  return LAMPS.calma;
}
const LAMP_WORD = { calma: 'turquesa: en calma', alegria: 'verde claro: con alegría', miedo: 'naranja: con miedo', pena: 'azul: con pena, hambre o sed', curioso: 'violeta: con curiosidad', 'sueño': 'casi apagada: duerme', apagada: 'apagada' };
export const lampText = (w, e) => { const c = lampOf(w, e); return LAMP_WORD[Object.keys(LAMPS).find(k => LAMPS[k] === c)]; };

// ---- lo que levantan ----
// Dónde: cerca de la cápsula (no detrás: ahí va el cartel con el nombre), sin tocar un árbol ni una planta: buscan el claro.
const siteFor = (w, grid, v, of) => isCivic({ kind: of }) ? civicSite(w, grid, v, of) : of === 'spire1' ? clearing(w, grid, v, 6, false, WIDE) : clearing(w, grid, v, of === 'antenna' || of === 'cradle' ? 3 : 4, of === 'antenna');
export function clearing(w, grid, v, tight, middle = false, room = [-2, 2, -2, 1]) {       // tight: a cuánto de lo que ya hay; middle: bien al medio
  const [cx, cy] = v.center, S = [];
  for (const e of w.query('Structure', 'Position')) { const p = w.get(e, 'Position'); const x = Math.floor(p.x), y = Math.floor(p.y), st = w.get(e, 'Structure'); S.push([x, y]); if (st.deep || st.grove || isWide(st) || (st.horde && !st.loose) || ['deep1', 'grove1', 'sacred', 'horde1', 'horde'].includes(st.of)) S.push([x - 2, y - 1], [x + 2, y - 1], [x - 2, y - 3], [x + 2, y - 3]); }   // la ciudad de los enanos es ancha, y el bosque de los elfos también
  for (const R of [12, 22, 34]) {
    let best = null, bs = Infinity;
    for (let y = cy - R; y <= cy + R; y++) for (let x = cx - R; x <= cx + R; x++) {
      const d = Math.hypot(x - cx, (y - cy) * 1.2); if (d < 3 || d > R || (Math.abs(x - cx) < 4 && y < cy && y > cy - 5) || S.some(([a, b]) => Math.abs(a - x) < tight && Math.abs(b - y) < tight)) continue;
      const s = d + (middle ? 0 : 2.5) + ((x * 7 + y * 13) % 5) * 0.4 + (middle && y > cy ? -1.5 : 0); if (s >= bs) continue;
      let ok = true, extra = 0;
      for (let dy = room[2]; dy <= room[3] && ok; dy++) for (let dx = room[0]; dx <= room[1] && ok; dx++) { const i = (y + dy) * grid.w + x + dx; if (!grid.inside(x + dx, y + dy) || !grid.terrainPassable(x + dx, y + dy) || grid.blocked[i] || grid.ore?.[i]) ok = false; else extra += grid.tree[i] ? 1.3 : grid.bush[i] ? 0.8 : 0; }   // mejor un claro, pero antes un árbol fundido con la tierra que un pueblo desparramado
      if (ok && s + extra < bs && canHut(grid, x, y, room)) { bs = s + extra; best = [x, y]; }
    }
    if (best) return best;
  }
  return null;
}
// Qué hace falta ahora, de a una cosa: techo, comida, la antena, la cuna y después lo que pida la gente que haya.
function nextNeed(w, v, people) {
  const pods = podsOf(w, v).length, beds = podsOf(w, v).reduce((n, h) => n + w.get(h, 'Structure').beds, 0), adults = people.filter(e => grown(w, e)), domes = domesOf(w, v).length, food = countOf(storeOf(w, v), 'glow');
  if (!pods) return 'pod';
  if (!domes) return 'dome';
  if (antennaOf(w, v) == null) return 'antenna';
  if (beds < adults.length) return 'pod';
  if (domes < Math.ceil(people.length / 5)) return 'dome';
  const pair = ['M', 'F'].every(s => adults.some(e => w.get(e, 'Sex').sex === s));
  if (pair && cradlesOf(w, v).length < Math.max(1, Math.floor(adults.length / 6))) return 'cradle';
  const aim = wish(w, v, adults); if (aim) return aim;
  return pair && beds < people.length + 2 && food >= people.length * 3 ? 'pod' : null;   // con comida de sobra, hacen lugar para uno más
}
// Con lo primero en pie, quien guía elige qué sigue, según cómo es (v.aim guarda qué pidió y por qué).
const WHY = { spire: ['quiere que se los vea desde lejos', 'quiere algo que no se haya hecho nunca'], pod2: ['quiere que los suyos duerman más cerca unos de otros', 'le gusta que haya lugar para todos'], scope: ['quiere mirar sin asustar a nadie', 'no aguanta las ganas de saber qué hay más lejos'], ...TOWN_WHY.alien };
const ORDER = { spire1: 'alzar una torre de luz', spire2: 'hacerle jardines a la torre', spire3: 'hacer una ciudad con la forma de su cielo', pod2: 'agrandar una vaina con burbujas de vidrio', scope: 'levantar un observatorio', ...TOWN_ORDER.alien };
export const orderText = v => `${v.aim.who} pidió ${ORDER[v.aim.of]}: ${v.aim.why}`;
function wish(w, v, adults) {
  const e = headOf(w, v); if (e == null || adults.length < 3) return null; const m = mindOf(w, e), S = [], k = q => townKnows(v, q), T = spireOf(w, v), t = T != null ? w.get(T, 'Structure').spire : 0;
  if (!t && k('hum')) S.push(['spire1', 0.6 + m.bold * 0.5, 'spire']); else if (t && t < 3 && k(GROW[`spire${t + 1}`].needs)) S.push([`spire${t + 1}`, 0.55 + m.bold * 0.5, 'spire', T]);
  if (k('glass')) { const h = podsOf(w, v).find(o => { const s = w.get(o, 'Structure'); return !s.spire && (s.level ?? 1) < 2; }); if (h != null) S.push(['pod2', 0.3 + m.social * 0.6, 'pod2', h]); }
  if (k('lens') && scopeOf(w, v) == null) S.push(['scope', 0.5 + m.curious * 0.6, 'scope']);
  civicWish(w, v, m, S);
  if (!S.length) return null; const [of, s, why, on, alt] = S.sort((a, b) => b[1] - a[1])[0]; v.aim = { of, who: nameOf(w, e), why: WHY[why][alt ?? (s > 0.9 ? 1 : 0)], on }; return of;
}
const begin = of => ({ of, parts: 0, by: [] });
// Desde Construir, sobre la torre que ya tienen. now la deja hecha; si no, la agrandan ellos. Devuelve false si no hay qué agrandar.
export function growSpire(w, grid, v, of, now) {
  const e = of === 'skycity' ? spireOf(w, v) : null, st = e != null ? w.get(e, 'Structure') : null; if (!st || st.spire >= 3) return false;
  if (now) { if (st.up) { st.up = undefined; if (v.meltAt === e) v.meltAt = null; } Object.assign(st, GROW.spire3.set); garden(st); rehome(w, v); grid.buildVersion++; return true; }
  if (st.up || siteOf(w, v) != null) return !!st.up; st.up = begin(`spire${st.spire + 1}`); v.meltAt = e; v.aim = null; return true;
}
const garden = st => { if (st.spire > 1 && !st.plants) { st.water = 0; st.plants = Array.from({ length: PLANTS }, (_, i) => 0.15 + (i % 3) * 0.1); } };
function planMelt(w, grid, v, tick, people) {
  if (siteOf(w, v) != null || !people.some(e => grown(w, e))) return;
  if (tick < (v.noMelt ?? 0)) return;
  v.aim = null; const of = nextNeed(w, v, people); if (!of) return;
  if (GROW[of]) { w.get(v.aim.on, 'Structure').up = begin(of); v.meltAt = v.aim.on; say(v, tick, orderText(v)); return; }
  const at = siteFor(w, grid, v, of); if (!at) { v.noMelt = tick + TPD / 4; return; }
  const e = w.create(); w.add(e, 'Position', { x: at[0] + 0.5, y: at[1] + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'melt', of, name: HALF[of], alien: true, parts: 0, by: [], owners: [], beds: 0, village: v.id ?? 0 });
  grid.blocked[at[1] * grid.w + at[0]] = 1; grid.buildVersion++; v.meltAt = e; if (v.aim) say(v, tick, orderText(v));
}
const FIRSTS = {
  pod: n => `${n} hizo la primera vaina: derritió la tierra con luz y le dio forma con las manos`, dome: n => `${n} cerró la primera cúpula: adentro van a crecer hongos de luz`,
  antenna: n => `${n} levantó la antena: de noche se juntan alrededor a contarse el día`, cradle: n => `${n} hizo una cuna: ya hay dónde criar`,
  scope: n => `${n} pulió el ojo del observatorio: ahora miran lejos sin moverse`, pod2: n => `${n} sopló la última burbuja de la primera vaina grande`, spire1: n => `${n} prendió la torre: se ve desde toda la isla`,
  spire2: n => `${n} terminó los jardines de la torre: ya no hay que ir lejos a cosechar`, spire3: n => `${n} prendió en el piso la última estrella: es el cielo de su mundo`,
  ...TOWN_FIRST.alien,
};
// Una parte más. Devuelve true si quedó terminada.
export function meltPart(w, grid, v, e, who, tick) {
  const st = w.get(e, 'Structure'), U = jobAt(st); if (!U) return true; U.parts++; if (!U.by.includes(who)) U.by.push(who);
  if (U.parts < PARTS[U.of]) return false;
  if (st.up) {
    const g = U.of; st.up = undefined; Object.assign(st, GROW[g].set); st.by = [...new Set([...(st.by ?? []), ...U.by])]; garden(st); v.meltAt = null; v.aim = null; grid.buildVersion++; rehome(w, v);
    if (!(v.firsts ??= {})[g]) { v.firsts[g] = 1; say(v, tick, FIRSTS[g](nameOf(w, who)), true); } return true;
  }
  const of = st.of, first = !(v.firsts ??= {})[of]; v.firsts[of] = 1; v.meltAt = null; v.aim = null;
  Object.assign(st, DONE[of]); st.of = st.parts = undefined;
  if (st.kind === 'hut') { v.huts.push(e); garden(st); rehome(w, v); }
  civicDone(w, v, e);
  if (of === 'dome') { st.water = v.sphere ? TRIP : 0; v.sphere = undefined; st.plants = Array.from({ length: PLANTS }, (_, i) => 0.25 + (i % 3) * 0.1); }   // las esporas las trajeron encima
  grid.buildVersion++;
  if (first && FIRSTS[of]) say(v, tick, FIRSTS[of](nameOf(w, who)), of !== 'dome' && of !== 'cradle');
  return true;
}

// ---- la cúpula ----
function growDome(st, k, thrift) {                                         // k: días de juego; thrift: con las esporas hermanas gasta la mitad
  if (!st.plants) return;
  const wet = (st.water ?? 0) > 0; if (!wet) return;            // en seco no crecen, pero aguantan
  let any = false; for (let i = 0; i < st.plants.length; i++) if (st.plants[i] < 1) { st.plants[i] = Math.min(1, st.plants[i] + k * 1.1); any = true; }
  st.water = Math.max(0, st.water - k * (any ? 3 : 1) * (thrift ? 0.5 : 1));
}
export const ripeIn = st => (st.plants ?? []).filter(g => g >= 1).length;

// ---- la cuna ----
export function freeCradle(w, v, vid) {
  for (const e of w.query('Structure')) { const s = w.get(e, 'Structure'); if (s.alien && s.kind === 'cradle' && !s.baby && (s.village ?? 0) === (vid ?? v?.id ?? 0)) return e; }
  return null;
}
// En vez de embarazo: los dos dejan una luz en la cuna. (La llama conceive, systems/reproduction.js.)
export function cradleConceive(w, mom, dad, tick) {
  const c = freeCradle(w, null, w.get(mom, 'Home')?.village ?? 0); if (c == null) return false;
  w.get(c, 'Structure').baby = { mother: mom, father: dad, genes: { ...w.get(dad, 'Genes') }, mg: { ...w.get(mom, 'Genes') }, tone: w.get((mom + tick) % 2 ? mom : dad, 'Person')?.tone ?? 0, at: tick, dev: 0, glow: 1 };
  const b = w.get(mom, 'Breeding') ?? w.add(mom, 'Breeding', { restUntil: 0 }); b.restUntil = Math.max(b.restUntil, tick + (GROWN + 2) * TPD);
  for (const o of [mom, dad]) feel(w, o, 'amor', 'hay una cría nueva en la cuna', tick, TPD / 3);
  return true;
}
export const babyNeeds = st => !!st.baby && st.baby.glow < 0.55;
function growCradle(ctx, v, e, ticks) {
  const { w, grid, rng, tick, stats } = ctx, st = w.get(e, 'Structure'), B = st.baby; if (!B) return;
  if (B.glow > 0) B.dev = Math.min(1, B.dev + ticks / (GROWN * TPD));       // sin luz no crece: espera
  B.glow = Math.max(0, B.glow - ticks / (TPD * (townKnows(v, 'store') ? 1.2 : 0.6)));
  if (B.dev < 1) return;
  const p = w.get(e, 'Position'), sp = SPECIES.human, alive = o => w.has(o, 'Health'), mom = alive(B.mother) ? B.mother : null;
  const at = grid.nearbyTile(rng, Math.floor(p.x), Math.floor(p.y) + 1, 2) ?? [Math.floor(p.x), Math.floor(p.y) + 1];
  const kid = spawnAnimal(w, rng, 'human', at[0], at[1], { ageFrac: 0, genes: inherit(B.mg, B.genes, sp, rng), mother: mom, race: 'alien', tone: B.tone });
  Object.assign(w.get(kid, 'Family'), { mother: B.mother, father: B.father });   // también si murió antes de que saliera de la cuna
  for (const o of [mom, alive(B.father) ? B.father : null]) if (o != null) { w.get(o, 'Family').children++; feel(w, o, 'alegria', `${nameOf(w, kid)} salió de la cuna`, tick, TPD / 2); }
  assignHome(w, v, kid, mom != null ? w.get(mom, 'Home')?.hut : null);
  if (stats?.births) stats.births.human = (stats.births.human ?? 0) + 1;
  st.baby = null; burst(p.x, p.y - 0.6, 'spark', rng); say(v, tick, `${nameOf(w, kid)} salió de la cuna: ya camina solo`, true);
}

export function newCapsule(st, grid) { Object.assign(st, { capsule: true, alien: true, name: 'Cápsula' }); grid.buildVersion++; }

// ---- cada pueblo ----
export function alienTownSystem(w, world, grid, v, rng, tick, stats) {
  guardSystem(w, world, grid, v, rng, tick);
  const st = w.get(v.storage, 'Structure'); if (!st) return;
  if (!st.capsule) return;                                                 // todavía la están haciendo (world/race-start.js)
  if (tick % 20) return; civicSystem(w, world, grid, v, rng, tick);
  if (tick % 100 === 0) {
    const people = folkOf(w, v); planMelt(w, grid, v, tick, people); v.slab = antennaOf(w, v);
    loreSystem(w, v, tick, people, standing(w, v)); if (v.stageNews) { say(v, tick, `${v.faction?.name ?? 'El pueblo'} ${stageOf(v)?.said ?? ''}`, true); v.stageNews = 0; }
    headSystem(w, v, tick, people, e => { const s = w.get(e, 'Brain').star ?? {}; return Math.min(0.9, (s.told ?? 0) * 0.12) + Math.min(0.9, (s.made ?? 0) * 0.03) + Math.min(0.7, (s.fed ?? 0) * 0.1) + Math.min(0.5, (w.get(e, 'Age')?.ticks ?? 0) / TPD / 60); });
  }
  if (tick % 300 === 0) rehome(w, v, tick, grid);
  if (tick % 100 === 0) { const T = spireOf(w, v); if (T != null) { const s = w.get(T, 'Structure'); s.lit = guestsOf(w, T).length; if (s.spire > 2 && s.name === 'Ciudad que flota') s.name = DONE.skycity.name; } }   // las de la v634 flotaban
  const ctx = { w, grid, rng, tick, stats };
  for (const d of domesOf(w, v)) growDome(w.get(d, 'Structure'), 20 / TPD, townKnows(v, 'spores'));
  for (const c of cradlesOf(w, v)) growCradle(ctx, v, c, 20);
}
function standing(w, v) { const T = spireOf(w, v); return { homes: podsOf(w, v).length, domes: domesOf(w, v).length, antenna: antennaOf(w, v) != null, scope: scopeOf(w, v) != null, spire: T != null ? w.get(T, 'Structure').spire : 0 }; }

// ---- lo que miran ----
// Anota lo que hacía de verdad ese ser en ese momento. who: 'human', o la especie.
export function takeNote(w, e, o, tick) {
  const b = w.get(e, 'Brain'), big = typeof o === 'number'; if (big && !w.has(o, 'Brain')) return null;
  const did = big ? w.get(o, 'Brain').label : null, name = big ? displayName(w, o) : null; if (!name || !did) return null;
  const N = { id: w.get(o, 'Species').id, who: w.has(o, 'Person') ? 1 : 0, name, did, at: tick, told: 0 }, L = (b.notes ??= []);
  L.push(N); if (L.length > NOTES) L.shift(); return N;
}
export const count = (w, e, k) => { const s = (w.get(e, 'Brain').star ??= {}); s[k] = (s[k] ?? 0) + 1; };   // lo que hizo por los suyos: cuenta para que lo sigan
export const freshNote = b => (b.notes ?? []).findLast?.(n => !n.told) ?? null;
// Alrededor de la antena, el que habla pasa lo suyo a los que lo miran.
export function tell(w, v, e, ears, tick) {
  const N = freshNote(w.get(e, 'Brain')); if (!N) return null; N.told = 1; count(w, e, 'told');
  (v.seen ??= {})[N.id] = (v.seen[N.id] ?? 0) + 1;
  for (const o of ears) { const L = (w.get(o, 'Brain').notes ??= []); if (!L.some(q => q.at === N.at && q.name === N.name)) { L.push({ ...N, by: nameOf(w, e) }); if (L.length > NOTES) L.shift(); } }
  if (v.toldDay !== Math.floor(tick / TPD)) { v.toldDay = Math.floor(tick / TPD); say(v, tick, `Alrededor de la antena, ${nameOf(w, e)} contó con luces lo que vio: ${N.name}, ${N.did.charAt(0).toLowerCase()}${N.did.slice(1)}`); }
  return N;
}

// ---- el destello ----
export const canFlash = (b, tick, quick) => tick - (b.star?.flashAt ?? -1e9) > FLASH_REST * (quick ? 0.5 : 1);
export function flash(w, grid, e, tick) {
  const p = w.get(e, 'Position'), b = w.get(e, 'Brain'); (b.star ??= {}).flashAt = tick;
  grid.flashes = (grid.flashes ?? []).filter(f => tick - f.at < 40 && tick >= f.at); grid.flashes.push({ x: p.x, y: p.y, at: tick });
  let n = 0;
  for (const o of w.query('Brain', 'Position', 'Species')) {
    if (o === e || isAlien(w, o) || !w.has(o, 'Health')) continue; const q = w.get(o, 'Position'), dx = q.x - p.x, dy = q.y - p.y, d = Math.hypot(dx, dy); if (d > 6 || w.get(o, 'Brain').inside || w.get(o, 'Brain').inDen) continue;
    const B = w.get(o, 'Brain'), k = 6 / Math.max(0.5, d); if (w.has(o, 'Person')) { if (B.march?.what === 'raid' && !/^(back|return|sailback|salvage)$/.test(B.march.phase)) { B.march.dazed = tick + 130; B.march.shone = (B.march.shone ?? 0) + 1; } else if (B.job?.type === 'Raid') { B.retreat = { x: q.x + dx * k, y: q.y + dy * k, until: tick + 160 }; B.nextThink = tick; } feel(w, o, 'miedo', 'una luz lo encandiló', tick, 200); continue; }
    B.retreat = { x: q.x + dx * k, y: q.y + dy * k, until: tick + 260 }; (B.cooldown ??= {}).Hunt = tick + 700; B.nextThink = tick; n++;
  }
  for (const c of grid.critters ?? []) if (!c.gone && c.mi && Math.hypot(c.x - p.x, c.y - p.y) < 6) { c.prey = null; scared(c, p.x, p.y, tick, 'human', 0.9); if (c.s === 'stalk' || c.s === 'chase' || c.s === 'hunt') c.s = 'walk'; }
  return n;
}

// ---- la gente que ve por primera vez a alguien de otra raza ----
// Cada uno según cómo es: el nervioso se va para su casa, el curioso se arrima, el sociable saluda, y al resto le da igual. b.sawStar guarda la última
// raza que vio, y b.sawRaces las que ya conoce (las partidas de antes de los enanos solo tienen sawStar, y era un alien).
const MET = { alien: ['conoció a alguien de otro mundo', 'vio a alguien que no es de este mundo', 'a alguien de otro mundo'], dwarf: ['conoció a un enano', 'vio salir a un enano de abajo de la tierra', 'a un enano'], orc: ['conoció a un orco', 'vio llegar a un orco', 'a un orco'], neander: ['conoció a un neandertal', 'vio a un neandertal por primera vez', 'a un neandertal'], elf: ['conoció a un elfo', 'vio a un elfo entre los árboles', 'a un elfo'] };
const knows = (b, r) => !!b.sawRaces?.[r] || (r === 'alien' && !!b.sawStar && !b.sawStar.race);
const townIdOf = (w, o) => w.get(o, 'Home')?.village ?? 0;
export function firstSights(w, grid, towns, tick) {
  if (tick % 10) return;
  const A = []; for (const e of w.query('Person', 'Position', 'Brain', 'Health')) { const r = w.get(e, 'Person').race; if (r && !w.get(e, 'Brain').inside) A.push([e, r]); } if (!A.length) return;
  for (const e of w.query('Person', 'Position', 'Brain', 'Health')) {
    const b = w.get(e, 'Brain'), own = w.get(e, 'Person').race; if (own === 'alien' || b.asleep || b.inside || b.mad?.z || (b.sawStar && !b.sawStar.over && tick - b.sawStar.at < 420)) continue;
    const p = w.get(e, 'Position'), O = A.find(([a, r]) => { const q = w.get(a, 'Position'); return r !== own && !knows(b, r) && Math.hypot(q.x - p.x, q.y - p.y) < 6; }); if (O == null) continue;
    const [o, race] = O, m = mindOf(w, e), kid = lifeStage(w, e) === 'young', shy = race === 'alien' ? 0.62 : race === 'orc' ? 0.55 : race === 'neander' ? 0.66 : 0.74, V = viewOf(w, e, race, townIdOf(w, o), tick).k, st = m.nervous - V * 0.5 > shy + 0.25 * (m.bold - 0.5) ? 'run' : V > 0.25 ? 'greet' : m.curious > 0.55 || kid ? 'look' : m.social > 0.55 ? 'greet' : 'nada';
    if (b.sawStar && !b.sawStar.race) (b.sawRaces ??= {}).alien = 1;
    (b.sawRaces ??= {})[race] = 1; b.sawStar = { at: tick, st, race, e: o, x: w.get(o, 'Position').x, y: w.get(o, 'Position').y }; b.nextThink = tick;
    feel(w, e, st === 'run' ? 'miedo' : st === 'nada' ? 'curioso' : st === 'greet' ? 'alegria' : 'curioso', MET[race][st === 'greet' ? 0 : 1], tick, 300);
    const v = towns.find(t => (t.id ?? 0) === (w.get(e, 'Home')?.village ?? 0)); if (!v || v.met?.[race] || (race === 'alien' && v.metStars)) continue;
    (v.met ??= {})[race] = tick; const n = nameOf(w, e), who = MET[race][2];
    say(v, tick, st === 'run' ? `${n} fue quien vio primero ${who}, y volvió corriendo a contarlo` : st === 'greet' ? `${n} fue quien vio primero ${who}, y lo saludó` : `${n} fue quien vio primero ${who}`, true);
  }
}

// ---- lo que piensan ----
export function alienThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, t = j?.type;
  if (!isAlien(w, e)) {
    const S = b.sawStar; if (!S || (S.race ?? 'alien') !== 'alien' || tick - S.at > TPD * 2) return '';
    if (t === 'GazeAlien') return S.st === 'run' ? '¡Esos ojos! Yo me voy a casa.' : S.st === 'greet' ? 'No entiende lo que digo, pero le brillan las antenas. Creo que me saludó.' : 'Tiene luces en la cabeza. ¿Qué estará anotando?';
    return Math.floor(tick / 500 + e) % 4 ? '' : S.st === 'run' ? 'Anda por ahí uno que no es de acá. De noche cierro bien.' : S.st === 'nada' ? 'Son raros, pero no molestan a nadie.' : '¿De qué estrella habrán venido?';
  }
  const sad = stranded(w, e, tick); if (sad) return sad;
  if (t === 'Meld') return j.clay ? 'Esta tierra pesa menos cuando la escucho.' : 'La tierra se acuerda de la forma que le doy.';
  if (t === 'Scan') return j.night ? 'Tantas luces. Una de esas es mi casa.' : 'De acá los veo a todos, y ninguno se asusta.';
  if (t === 'TendDome') return j.phase === 'pick' || j.phase === 'store' ? 'Ya brillan del todo: están para comer.' : 'Los hongos tienen sed. En mi mundo el agua no caía del cielo.';
  if (t === 'Observe') return j.note ? `${j.note.name}: «${j.note.did}». Lo anoto.` : 'Despacio. Si me ve, deja de ser verdad lo que hace.';
  if (t === 'Ring') return j.lead ? 'Esto lo tienen que ver todos: lo cuento con luz.' : 'Cada uno trae un pedacito de este mundo.';
  if (t === 'CradleCare') return 'Un poco de mi luz para vos. Crecé tranquilo.';
  if (t === 'Flash') return '¡Atrás! No quiero lastimarte.';
  const wise = loreThought(w, e, tick); if (wise) return wise;
  const N = b.notes?.at(-1); if (N && Math.floor(tick / 400 + e) % 3 === 0) return N.by ? `${N.by} vio algo que yo no: ${N.name}.` : `Sigo pensando en ${N.name}. ¿Por qué lo hará?`;
  return '';
}

// ---- luces de noche (casillas): vainas, cúpulas, antena, cuna, cápsula y las antenas de cada uno. [x, y, radio, fuerza, color] ----
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), TEAL = [0.34, 0.6, 0.68], KNOWN = new Map();
const col = c => KNOWN.get(c) ?? (KNOWN.set(c, rgb(c)), KNOWN.get(c));
export function alienLights(w, tick) {
  const out = [];
  for (const e of w.query('Structure', 'Position')) {
    const s = w.get(e, 'Structure'); if (!s.alien || s.kind === 'melt') continue; const p = w.get(e, 'Position');
    out.push(s.spire ? [p.x, p.y - 2, 2.8 + s.spire * 1.2, 0.26 + s.spire * 0.04, TEAL] : s.kind === 'scope' ? [p.x, p.y - 0.8, 2.2, 0.22, [0.62, 0.5, 0.8]] : s.kind === 'antenna' ? [p.x, p.y - 1.2, 3.2, 0.34, TEAL] : s.kind === 'dome' ? [p.x, p.y, 2.6 + ripeIn(s) * 0.12, 0.24 + ripeIn(s) * 0.04, TEAL] : s.kind === 'cradle' ? [p.x, p.y, 2, s.baby ? 0.16 + s.baby.glow * 0.2 : 0.12, [0.7, 0.8, 0.45]] : [p.x, p.y, 2, 0.19, TEAL]);
  }
  if (out.length) for (const e of w.query('Person', 'Position', 'Brain')) if (isAlien(w, e) && !w.get(e, 'Brain').inside && !w.has(e, 'Carcass')) { const p = w.get(e, 'Position'), c = lampOf(w, e); if (c !== LAMPS['sueño']) out.push([p.x, p.y - 0.9, 1.4, 0.17, col(c)]); }
  return out;
}
