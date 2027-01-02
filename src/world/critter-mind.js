// La mente de las criaturas chicas es la misma que la de los animales grandes (ai/mind.js): cada pato, rana, mono,
// cangrejo, búho o jaguar es una entidad del mundo (componente 'Critter') con su propio carácter, sus sentidos y su
// memoria.
// · Carácter: los cinco rasgos de siempre (valiente, curioso, nervioso, sociable, inquieto), heredados de los padres
//   (los pichones del nido, de la pareja que lo cuida; las ranitas, de las ranas del lago) y con algo de azar.
// · Sentidos: ven hacia donde miran (las presas casi todo alrededor, los cazadores al frente), de noche ven menos los
//   que viven de día, y oyen lo que hace ruido (el que corre se oye de lejos; el que acecha, recién encima).
//   Solo huyen de lo que vieron u oyeron: el pato dormido con la cabeza bajo el ala no ve venir al zorro.
// · Huida: el miedoso se escapa antes y el valiente deja que se acerquen; donde ya lo asustaron, se escapa antes.
// · Memoria: dónde lo asustaron o lo atacaron (y quién), dónde comió y dónde tomó agua; con los días se le borra.
//   Las crías nacen sabiendo lo que sabe la madre (un poco más borroso).
// · Alarmas: oyen los avisos de los animales grandes (el ¡Fff! del ciervo, el ¡Pum, pum! del conejo) y se ponen a salvo;
//   y su alarma (el ¡Cuac! del pato, el grito de los monos) la oyen también los animales grandes.
// · Vida (la misma de los animales grandes): salud, hambre, energía y sed (Health, Needs), edad (Age, con los años que
//   vive cada especie: envejece con agingSystem y se muere de vieja) y familia (Family: madre, padre, generación y crías).
//   Cuando se muere (de hambre, de sed, de vieja o cazada) cuenta en las estadísticas del mundo como cualquier animal,
//   y cada nacimiento también.
import { scareK } from '../ai/lived.js?v=951';
import { hooks } from './mad.js';
import { bornWith, brave, ofMi } from './mettle.js?v=951';
import { isBeing } from './being.js';
import { dareOfC } from '../ai/dare.js';
import { learnFear, wariness, teach } from '../ai/learning.js';
import { closeCall, earlyC } from '../ai/craft-small.js';
import { TRAITS } from '../systems/genetics.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=951';
import { hash } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { remember, dangerAt, strength, tidyMemory, noiseOf } from '../ai/mind.js';
import { radBorn } from './mutants.js?v=951';
import { survivedC } from '../ai/inner.js';
import { escapes } from './luck.js';
import { carries } from './carried.js';
import { cover, inView, tallC, tallOf } from './view.js';

// Sentidos de cada una: vista (casillas), oído (cuánto más lejos que lo normal), medio ángulo de vista, y si vive de noche.
// Los cazadores miran al frente (los ojos adelante); las presas, casi todo alrededor.
export const SENSES = { 
  camazotz: { sight: 9, hear: 4, fov: 3.1, noct: true, hunter: true },
  dragon: { sight: 13, hear: 1.3, fov: 2.4, hunter: true },
  duck: { sight: 6, hear: 1, fov: 2.6 }, frog: { sight: 3, hear: 1.1, fov: 2.8, noct: true }, scorpion: { sight: 1.4, hear: 0.7, fov: 3, noct: true }, chameleon: { sight: 5, hear: 0.4, fov: 6 }, lizard: { sight: 4.5, hear: 0.8, fov: 5 }, fairy: { sight: 8, hear: 1.4, fov: 4.6, noct: true }, squirrel: { sight: 6, hear: 1.2, fov: 5.6 }, hedgehog: { sight: 1.6, hear: 1.4, fov: 3, noct: true }, mole: { sight: 0.6, hear: 1.3, fov: 3, noct: true }, crab: { sight: 3.5, hear: 1.2, fov: 3 },
  tortoise: { sight: 5, hear: 0.5, fov: 2.4 }, turtle: { sight: 4, hear: 0.6, fov: 2.4 }, monkey: { sight: 8, hear: 1, fov: 2.2 }, swallow: { sight: 7, hear: 0.8, fov: 2.6 },
  owl: { sight: 9, hear: 2, fov: 1.75, noct: true, hunter: true }, eagle: { sight: 14, hear: 0.8, fov: 1.75, hunter: true },
  vulture: { sight: 12, hear: 0.7, fov: 1.9, hunter: true }, heron: { sight: 7, hear: 0.9, fov: 2.2, hunter: true }, jaguar: { sight: 8, hear: 1.3, fov: 1.75, noct: true, hunter: true },
  seaotter: { sight: 6, hear: 1.1, fov: 2.7 }, kraken: { sight: 12, hear: 3, fov: 3.1 }, axolotl: { sight: 1.6, hear: 0.9, fov: 2.6, noct: true }, octopus: { sight: 6, hear: 0.6, fov: 3, noct: true }, coral: { sight: 0.3, hear: 0.3, fov: 3.1 }, urchin: { sight: 0.7, hear: 0.6, fov: 3.1 }, clam: { sight: 0.3, hear: 0.9, fov: 3.1 },   // el erizo siente la luz con todo el cuerpo; la almeja, el temblor de la arena
  seal: { sight: 6, hear: 1.3, fov: 2.6 }, leopard: { sight: 8, hear: 1.6, fov: 2.2, hunter: true }, penguin: { sight: 6, hear: 1, fov: 2.6 }, polar: { sight: 9, hear: 1.1, fov: 1.8, hunter: true },
  parrot: { sight: 9, hear: 1, fov: 2.7 }, toucan: { sight: 8, hear: 1, fov: 2.6 }, sloth: { sight: 2.5, hear: 0.6, fov: 2 },
  shark: { sight: 4, hear: 1.6, fov: 2.2, hunter: true }, bat: { sight: 2, hear: 2, fov: 3, noct: true }, anteater: { sight: 3, hear: 1.3, fov: 2.4 },
  caiman: { sight: 6, hear: 1.4, fov: 2.6, hunter: true },
  orca: { sight: 7, hear: 5, fov: 2.4, hunter: true },                    // con sus chasquidos "ve" con el oído
  whale: { sight: 5, hear: 6, fov: 2.6 },                                // el sonido viaja lejísimos bajo el agua
  krill: { sight: 1, hear: 1.2, fov: 3 },
  // Los insectos: ojos compuestos que ven casi todo alrededor pero poco lejos; sienten el ruido como temblor del suelo o del aire.
  bee: { sight: 3, hear: 0.5, fov: 3 }, butterfly: { sight: 3, hear: 0.4, fov: 3 }, fly: { sight: 2.5, hear: 0.5, fov: 3.1 }, mosquito: { sight: 1.5, hear: 0.8, fov: 3.1, noct: true }, wriggler: { sight: 0.5, hear: 0.3, fov: 3 },
  hopper: { sight: 2.2, hear: 0.6, fov: 2.9 }, cricket: { sight: 1.6, hear: 0.8, fov: 2.9, noct: true }, ant: { sight: 1, hear: 0.5, fov: 3 }, termite: { sight: 0.3, hear: 0.9, fov: 3, noct: true },
  caterpillar: { sight: 0.8, hear: 0.3, fov: 3 }, beetle: { sight: 1.3, hear: 0.5, fov: 3, noct: true }, maggot: { sight: 0.4, hear: 0.3, fov: 3 }, spider: { sight: 0.6, hear: 0.9, fov: 3.1, noct: true, hunter: true },   // (casi no ve: siente temblar los hilos)
  dragonfly: { sight: 5, hear: 0.3, fov: 3.1, hunter: true }, nymph: { sight: 1.2, hear: 1, fov: 2.4, hunter: true }, isoca: { sight: 0.2, hear: 0.9, fov: 3 }, worm: { sight: 0.1, hear: 1, fov: 3 }, torito: { sight: 1, hear: 0.7, fov: 2.8, noct: true },   // la libélula ve casi todo alrededor
  // Peces y renacuajos: ven poco en el agua turbia, pero sienten el movimiento del agua con la línea del costado.
  pfish: { sight: 3, hear: 1.6, fov: 2.8 }, tadpole: { sight: 1.2, hear: 0.9, fov: 3 },
};
const DEF = { sight: 5, hear: 1, fov: 2.4 };
export const sensesOf = c => SENSES[c.k] ?? DEF;
export const hasMind = c => !!c && c.k !== 'ring' && c.k !== 'fish' && !(c.k === 'stranded' && c.dead);   // el que saltó es un pez de verdad (src); el varado vivo también piensa
// Durmiendo (o escondido): solo oye, y de cerca.
const SLEEP = { camazotz: ['hang', 'sit'], dragon: ['sleep'], kraken: ['lurk'], octopus: ['den'], anteater: ['sleep'], seaotter: ['sleep'], penguin: ['sleep'], parrot: ['roost', 'nest'], toucan: ['roost', 'nest'], sloth: ['sleep'], heron: ['roost', 'nest'], tortoise: ['sleep', 'hib'], bee: ['in'], beetle: ['under', 'pupa'], duck: ['sleep', 'rest'], owl: ['roost'], scorpion: ['hole', 'ride', 'under'], chameleon: ['sleep'], lizard: ['den'], fairy: ['sleep'], squirrel: ['drey', 'pup', 'sleep'], hedgehog: ['den', 'pup'], mole: ['nest', 'pup'], crab: ['hole', 'hib'], monkey: ['sleep'], jaguar: ['rest'], swallow: ['roost'], pfish: ['rest'], whale: ['rest'], orca: ['rest'] };
// La tortuga marina duerme quieta en el fondo (nap) y sube a respirar entre un sueño y otro.
const atBottom = c => c.s === 'swim' && !c.young && !!c.nap;
// Los que duermen en la misma postura en que descansan. Cómo lo hacen los de verdad: el águila y el buitre, de noche en su percha (birds.cornell.edu/k12/do-birds-sleep);
// el murciélago, colgado de día; la foca, en la orilla o flotando (pmc.ncbi.nlm.nih.gov/articles/PMC8665646); el oso polar, 7 u 8 horas y siestas después de comer
// (polarbearsinternational.org); el cocodrilo, al sol o flotando, con un ojo abierto (phys.org/news/2015-10-scientists-crocodiles-eye.pdf); la rana, agachada en la orilla, de día.
const LIE = {
  eagle: c => c.s === 'nest', vulture: c => c.s === 'nest', bat: c => c.s === 'roost', seal: c => c.s === 'rest' || c.s === 'nurse' || c.s === 'pup' || c.s === 'swim' && c.nap > 0, leopard: c => c.s === 'rest' || c.s === 'nurse' || c.s === 'pup' || c.s === 'swim' && c.nap > 0,
  polar: c => c.s === 'rest' && (!c.young || !c.mom || c.mom.s === 'rest'),   // el cachorro que mira cazar a la madre no se duerme
  caiman: c => c.s === 'bask' || c.s === 'float' && (c.want === 'Rest' || c.want === 'Sleep'), frog: c => c.s === 'sit' && c.want === 'Sleep', turtle: atBottom,
};
// wk: está en su lugar de dormir, pero despejado (ai/sleep.js). La que se esconde de noche en su rama no siempre duerme.
const onSand = c => c.k === 'octopus' && c.s === 'still' && c.want === 'Sleep';   // sin cueva cerca, el pulpo duerme quieto en el fondo, del color de la arena
export const dozing = c => c.wooing ? false : LIE[c.k] ? c.wk === false && !c.lab?.[3] && LIE[c.k](c) : !c.wk && !c.lab?.[3] && (SLEEP[c.k]?.includes(c.s) || onSand(c) || false);
// Las que duermen de a ratos, o con medio cerebro mientras nadan o vuelan: les cuenta estar quietas o andar tranquilas (vitals.js, MODES). null: eso mismo.
const LIGHT = new Set(['shark', 'orca', 'whale']);
// Dormita sin moverse de donde tiene que estar: echada sobre los huevos, o la cría encima de la madre.
const DOZE = { duck: 'brood', penguin: 'sit', octopus: 'brood', seaotter: 'belly', monkey: 'ride', anteater: 'ride' };
const sunkFrog = c => c.k === 'frog' && (c.s === 'under' || c.s === 'hib');   // escondida en el fondo: despierta, pero casi no se entera de lo de arriba
export const inBed = c => c.wooing ? false : c.k === 'shark' ? (c.s === 'swim' && !c._fish && (c.want === 'Sleep' || c.want === 'Rest')) : LIGHT.has(c.k) ? null : c.lab?.[3] ? false : LIE[c.k] ? LIE[c.k](c) : SLEEP[c.k] ? SLEEP[c.k].includes(c.s) || onSand(c) || DOZE[c.k] === c.s : null;
// Comiendo: así recuerda dónde hay comida. (La mariposa no está acá: posada no quiere decir que coma; anota la flor
// cuando de verdad le dio néctar, en insects.js.)
const EAT = { camazotz: ['drink'], dragon: [], kraken: ['feed'], axolotl: ['eat'], octopus: ['eat'], seaotter: ['crack'], urchin: ['graze'], coral: ['feed'], clam: ['feed'], penguin: ['feed'], polar: ['eat'], parrot: ['eat'], toucan: ['eat', 'bush'], sloth: ['eat'], heron: ['eat'], tortoise: ['graze', 'eat'], bee: ['sip'], hopper: ['sit'], cricket: ['sit'], caterpillar: ['crawl'], beetle: ['eat'], duck: ['dabble', 'forage'], owl: ['eat'], eagle: ['eat'], vulture: ['eat'], monkey: ['eat'], anteater: ['dig'], scorpion: ['eat'], chameleon: ['eat'], lizard: ['eat'], fairy: ['sip', 'bite', 'gift'], squirrel: ['eat'], hedgehog: ['eat'], mole: ['eat'], crab: ['pick', 'eat', 'dip'], jaguar: ['eat'], caiman: ['eat'], turtle: ['eat'], pfish: ['eat'], tadpole: ['graze'], whale: ['feed'], krill: ['graze'] };

// ---- carácter ----
// c.mi: [valiente, curioso, nervioso, sociable, inquieto] (números: se guardan con la partida tal cual).
const r2 = v => Math.round(v * 100) / 100;
const bell = (s, i, k) => (hash(s, i, k) + hash(s, i, k + 1) + hash(s, i, k + 2) - 1.5) * 2;   // ~normal(0, 1)
let seq = 0;
// Atrás del carácter van la fuerza, el aguante y la maña (world/mettle.js).
const withMettle = (mi, m) => { mi[0] = brave(m, mi[0]); return [...mi, ...m]; };
function randomMi(seed) { return withMettle(TRAITS.map((_, i) => r2(clamp(0.5 + bell(seed, i, 71) * 0.18, 0.03, 0.97))), bornWith(null, null, seed)); }
function inheritMi(pa, pb, seed) {
  const a = pa.mi, b = pb.mi;
  return withMettle(TRAITS.map((_, i) => {
    const x = a[i] ?? 0.5, y = b[i] ?? 0.5, base = hash(seed, i, 81) < 0.5 ? x : y;
    return r2(clamp(base * 0.7 + (x + y) / 2 * 0.3 + bell(seed, i, 83) * 0.07, 0.02, 0.98));
  }), bornWith(ofMi(pa), ofMi(pb), seed));
}
const cache = new WeakMap();
// El carácter como objeto ({ bold, curious, ... }), igual que el de los animales grandes.
export function mindOfC(c, born = false) {
  if (!c.mi) return { bold: 0.5, curious: 0.5, nervous: 0.5, social: 0.5, active: 0.5 };
  const inside = isBeing(c); let m = inside ? c._mind : cache.get(c);       // se pregunta cientos de veces por paso: queda a mano en la criatura (no se guarda con la partida)
  if (!m || m._src !== c.mi) { m = Object.fromEntries(TRAITS.map((k, i) => [k, c.mi[i] ?? 0.5])); m._src = c.mi; if (inside) c._mind = m; else cache.set(c, m); }
  if (c.sway && !born) return { ...m, bold: Math.max(0.03, Math.min(0.97, m.bold + c.sway[0])), nervous: Math.max(0.03, Math.min(0.97, m.nervous + c.sway[1])) };   // por un día le hace caso a un susurro (whisper.js)
  return m;
}
// Los padres de una cría: la madre (y su pareja), los que cuidan el nido, o las ranas del mismo lago.
function parentsOf(c, list) {
  if (c.par) return c.par;                                               // salió de un huevo: los padres quedaron anotados en la puesta
  const adult = o => o !== c && o.k === c.k && !o.gone && !o.young && o.mi;
  if (c.mom && c.mom.mi) {
    const dad = c.mom.mate?.mi ? c.mom.mate : list.find(o => adult(o) && o.sex === 'M' && (o.troop == null || o.troop === c.mom.troop) && Math.hypot(o.x - c.mom.x, o.y - c.mom.y) < 12);
    return [c.mom, dad ?? c.mom];
  }
  let ps = [];
  if (c.nest != null && c.k === 'swallow') ps = list.filter(o => adult(o) && o.nest === c.nest);
  else if (c.home != null && (c.k === 'owl' || c.k === 'eagle' || c.k === 'vulture' || c.k === 'heron' || c.k === 'parrot' || c.k === 'toucan')) ps = list.filter(o => adult(o) && o.home === c.home);
  else if (c.hv && c.k === 'bee') ps = list.filter(o => adult(o) && o.hv === c.hv);   // hermanas del mismo panal
  else if (c.a && c.k === 'ant') ps = list.filter(o => adult(o) && o.a === c.a);
  else if (c.L != null && (c.k === 'frog' || c.k === 'shark')) ps = list.filter(o => adult(o) && o.L === c.L);
  else ps = list.filter(o => adult(o) && Math.hypot(o.x - c.x, o.y - c.y) < 20);
  if (!ps.length) return null;
  const f = ps.find(o => o.sex === 'F') ?? ps[0], m = ps.find(o => o.sex === 'M' && o !== f) ?? f;
  return [f, m];
}
// ---- vida ----
// Cuántos años vive cada una (más o menos: cada individuo, lo suyo).
export const LIFE = { camazotz: [20, 5], dragon: [160, 40], seal: [18, 5], leopard: [22, 5], kraken: [20, 5], axolotl: [8, 2], octopus: [1.4, 0.5], seaotter: [12, 4], urchin: [6, 2], coral: [120, 80], clam: [5, 2], penguin: [11, 4], polar: [15, 4], parrot: [20, 6], toucan: [9, 3], sloth: [12, 4], heron: [8, 4], tortoise: [40, 15], owl: [4.8, 2.4], eagle: [6.4, 3.2], vulture: [8, 4], shark: [6.4, 3.2], anteater: [4.8, 2.4], swallow: [3.2, 1.6], monkey: [9, 3], jaguar: [10, 3], caiman: [25, 6],
  scorpion: [5, 2], chameleon: [2, 0.6], lizard: [8, 2.5], fairy: [300, 80], squirrel: [3.4, 1.2], hedgehog: [5, 1.5], mole: [3, 1], crab: [2.6, 0.8], turtle: [14, 4], duck: [4, 2], frog: [3, 1.5], bat: [4, 2], pfish: [3, 2], tadpole: [1, 0.2],
  bee: [0.45, 0.22], ant: [1.05, 0.6], fly: [0.3, 0.15], mosquito: [0.3, 0.15], whale: [60, 20], orca: [58, 16], krill: [5, 1.5] };   // (el krill vive 5 o 6 años)   // los otros insectos traen su fecha (dies) de cuando nacen
export const lifeLog = { births: [], deaths: [] };
const BUGS = new Set(['bee', 'ant', 'termite', 'fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'caterpillar', 'maggot', 'wriggler', 'beetle', 'spider', 'dragonfly', 'nymph', 'isoca', 'torito', 'worm']);                       // para las estadísticas del mundo (main.js)
// La vida de una criatura chica está en ella misma (vh salud, vf hambre, ve energía, vw sed, age, agemax, fam): el código de cada especie la lee y la
// cambia ahí. Sus componentes (Health, Needs, Age, Family) son vistas de esos campos, para los sistemas que tratan a todos por igual.
// Al revés (el dato en el componente y la criatura con un get por campo) V8 guardaba a cada criatura como una tabla y leerle cualquier cosa costaba el triple.
class HealthOf { #c; max = 1; cause = null; constructor(c) { this.#c = c; } get hp() { return this.#c.vh; } set hp(v) { this.#c.vh = v; } }
class NeedsOf {
  #c; constructor(c) { this.#c = c; }
  get hunger() { return this.#c.vf; } set hunger(v) { this.#c.vf = v; }
  get energy() { return this.#c.ve; } set energy(v) { this.#c.ve = v; }
  get sleep() { return this.#c.vs ?? 1; } set sleep(v) { this.#c.vs = v; }
  get thirst() { return this.#c.vw; } set thirst(v) { this.#c.vw = v; }
}
class AgeOf { #c; constructor(c) { this.#c = c; } get ticks() { return this.#c.age; } set ticks(v) { this.#c.age = v; } get max() { return this.#c.agemax; } set max(v) { this.#c.agemax = v; } }
class FamilyOf {                                                       // fam: [madre, padre, generación, hijos]; -1: no se sabe quién
  #c; constructor(c) { this.#c = c; }
  get mother() { const e = this.#c.fam[0]; return e >= 0 ? e : null; } get father() { const e = this.#c.fam[1]; return e >= 0 ? e : null; }
  get generation() { return this.#c.fam[2]; } get children() { return this.#c.fam[3]; } set children(n) { this.#c.fam[3] = n; }
}
const GEN = { get() { return this.fam?.[2]; }, set() {}, enumerable: false, configurable: true };   // siempre el mismo par de funciones: así todas comparten la forma
function lifeOf(w, c, tick, ps) {
  if (c._H && w.get(c.e, 'Health') === c._H) return;
  const [base, spread] = LIFE[c.k] ?? [4, 2], max = Math.round((base + hash(c.e, 3, 77) * spread) * YEAR);
  const fam = Array.isArray(c.fam) ? c.fam : null;
  if (!fam && ps) for (const p of new Set(ps)) { const pf = w.get(p.e, 'Family'); if (pf) pf.children++; }
  c.fam = fam ? [fam[0] ?? -1, fam[1] ?? -1, fam[2] ?? 0, fam[3] ?? 0]
    : [ps?.[0]?.e ?? -1, ps?.[1] && ps[1] !== ps[0] ? ps[1].e ?? -1 : -1, ps ? (ps[0].gen ?? 0) + 1 : 0, 0];
  c.vh ??= 1; c.vf ??= 0.65 + ((c.ph ?? 0.5) % 1) * 0.3; c.ve ??= 0.8; c.vs ??= 0.85 + (c.e * 0.6180339 % 1) * 0.15; c.vw ??= 1;
  c.age ??= c.born != null ? Math.max(0, tick - c.born) : Math.round(hash(c.e, 4, 77) * max * (c.young ? 0.05 : 0.5));   // las del principio, de edades distintas
  if (!fam && !ps && !c.young && !c.mom && !c.egg && !c.nb && c.dies == null && !(c.sz < 0.9) && base >= 2 && LIFE[c.k] && c.age < 0.8 * YEAR) c.age = Math.round((0.8 + hash(c.e, 4, 77) * 0.7) * YEAR);   // el que ya era grande al empezar, llegar o salir del menú: no puede tener 0 días
  c.agemax ??= c.dies != null && c.born != null ? Math.max(1, c.dies - c.born) + (c.k === 'caterpillar' ? TICKS_PER_DAY : 30) : max;   // la mariposa, el saltamontes: lo que vive su especie (la oruga no muere: se hace mariposa)
  const H = new HealthOf(c);
  w.add(c.e, 'Health', H); w.add(c.e, 'Needs', new NeedsOf(c)); w.add(c.e, 'Age', new AgeOf(c)); w.add(c.e, 'Family', new FamilyOf(c));
  Object.defineProperty(c, '_H', { value: H, writable: true, configurable: true, enumerable: false });
  if (!isBeing(c) && !Object.hasOwn(c, 'gen')) Object.defineProperty(c, 'gen', GEN);
}
// Se murió (cazada, de frío...): la misma muerte que la de cualquier animal, con su causa.
export function die(c, cause) {
  if (!c || c.gone) return;
  if (c.luck > 0 && escapes(c, cause)) { c.vh = c.luckHp = 0.3; return; }            // bendecido: se salvó de milagro (world/luck.js)
  if (c._H) { c._H.hp = 0; c._H.cause = cause; }
  c.gone = true;
  globalThis.__sbDeath?.(c, cause);                                                // los suyos que estaban cerca lo vieron (ai/social.js)
}
// El carácter con el que nace, antes de salir al mundo (las abejas y hormigas que todavía están adentro del nido).
export function nature(c) { if (!c.mi) { const seed = Math.floor(Math.random() * 1e9) + (++seq); c.mi = c.par?.[0]?.mi ? inheritMi(c.par[0], c.par[1]?.mi ? c.par[1] : c.par[0], seed) : randomMi(seed); } }
// Cada criatura nueva (o de una partida vieja) se vuelve entidad: id propio, carácter (heredado si es cría), memoria y vida.
export function adopt(w, c, list, tick) {
  if (c.e == null || (w.get(c.e, 'Critter') !== c && w.has(c.e, 'Critter'))) c.e = w.create();   // (si el número quedó tomado, uno nuevo)
  if (!w.has(c.e, 'Critter')) w.add(c.e, 'Critter', c);
  const fresh = !c.mi && (!!c.par || (c.young && (c.born == null || tick - c.born < 2 * TICKS_PER_DAY)));
  const ps = fresh ? parentsOf(c, list) : null;
  lifeOf(w, c, tick, ps);
  if (c.mi) { carries(c); return; }
  if (fresh && c.born != null && !c.first) lifeLog.births.push(c.k);   // first: ya venía con la isla, no nació acá
  const seed = c.e * 7919 + (++seq);
  c.mi = ps && (ps[0]?.mi || ps[1]?.mi) ? inheritMi(ps[0]?.mi ? ps[0] : ps[1], ps[1]?.mi ? ps[1] : ps[0], seed) : randomMi(seed);
  if (ps) radBorn(c, ps);                                                 // las secuelas de la radiación
  if (ps) teach(c, ps[0], tick);                                          // aprende de la madre sus miedos y lo que sabe cazar
  if (ps && ps[0].mem) for (const kind of ['water', 'food', 'danger'])   // nace sabiendo lo que sabe la madre (más borroso)
    for (const m of ps[0].mem[kind] ?? []) { const v = strength(m, kind, tick) * (kind === 'danger' ? 0.5 : 0.7); if (v > 0.1) remember(c, kind, m.x, m.y, tick, v, m.k); }
}
// Se fue del mundo: si fue una muerte (salud en cero), cuenta en las estadísticas; si se fue volando al sur o volvió a la
// cueva, no.
export function release(w, c) {
  if (c.e == null || w.get(c.e, 'Critter') !== c) return;
  if (c._H && c._H.hp <= 0) { hooks.slain?.(w, c, c._H.cause); lifeLog.deaths.push([c.k, c._H.cause ?? 'otra']); }
  w.destroy(c.e);
}
// Las muertes y los nacimientos de las criaturas, a las estadísticas del mundo (como los de los animales grandes).
export function lifeStats(stats) {
  for (const k of lifeLog.births) stats.births[k] = (stats.births[k] ?? 0) + 1;
  for (const [k, cause] of lifeLog.deaths) {
    if (!BUGS.has(k) && k !== 'tadpole') stats.deaths[cause] = (stats.deaths[cause] ?? 0) + 1;   // los insectos, solo en lo de cada especie (si no, taparían todo)
    const dk = ((stats.deathsOf ??= {})[k] ??= {}); dk[cause] = (dk[cause] ?? 0) + 1;
  }
  lifeLog.births.length = 0; lifeLog.deaths.length = 0;
}

// ---- sentidos ----
// Hacia dónde mira: hacia donde va; quieta, hacia el lado del dibujo.
export function headingC(c) {
  if (c.hx != null && Math.abs(c.hx) + Math.abs(c.hy ?? 0) > 0.01) return Math.atan2(c.hy ?? 0, c.hx);
  return (c.face ?? 1) >= 0 ? 0 : Math.PI;
}
export function sightC(c, night) {
  const S = sensesOf(c), m = mindOfC(c);
  return S.sight * (0.85 + 0.3 * m.nervous) * (night && !S.noct ? 0.6 : 1) * (1 - 0.4 * (c.scar ?? 0));   // scar: cataratas que deja la radiación
}
// Hasta dónde oye a alguien que corre (o algo con ese ruido).
export function hearC(c, noise = 7) {
  const S = sensesOf(c), m = mindOfC(c);
  return noise * S.hear * (0.85 + 0.3 * m.nervous) * (dozing(c) || sunkFrog(c) ? 0.35 : 1);
}
// Qué tan fuerte se oye lo que se acerca (o: uno de la lista de reacciones de critters.js).
function noiseOfThing(w, o) {
  if (o.kind === 'boat') return 4;
  if (o.e != null && w.has(o.e, 'Species')) return noiseOf(w, o.e);
  return o.noise ?? 2;
}
// ¿c se da cuenta de o (a distancia d)? 0: no; 1: lo ve; 2: lo oye.
export function notices(w, c, o, d, night) {
  if (d <= hearC(c, noiseOfThing(w, o))) return 2;
  if (dozing(c) || sunkFrog(c)) return 0;                                               // dormida o escondida: no ve
  if (d > sightC(c, night)) return 0;
  if (d < 1.2) return 1;
  let diff = Math.abs(Math.atan2(o.y - c.y, o.x - c.x) - headingC(c)) % (2 * Math.PI);
  if (diff > Math.PI) diff = 2 * Math.PI - diff;
  if (diff > sensesOf(c).fov) return 0;
  return inView(cover(c.x, c.y, o.x, o.y, tallC(c), o.e != null && w.has(o.e, 'Species') ? tallOf(w, o.e) : tallC(o)), d, sightC(c, night)) ? 1 : 0;   // y que nada se lo tape (world/view.js)
}
// A qué distancia sale corriendo (por la distancia normal de su especie): el miedoso antes, el valiente después,
// y antes todavía donde ya lo asustaron.
export function fleeScale(c, tick) {
  const m = mindOfC(c);
  return (1 - 0.6 * dareOfC(c)) * (0.7 + 0.6 * (1 - m.bold)) * (1 + Math.min(0.5, dangerAt(c, c.x, c.y, tick) * 0.25)) * (1 + 0.6 * wariness(c, tick)) * scareK(c, tick) * earlyC(c);   // y el que ya se salvó de uno, más
}
// Se asustó (o lo atacaron) por algo en (x, y): lo recuerda.
export function scared(c, x, y, tick, k, w = 0.6) {
  if (!c) return;
  c.look = { x, y, until: tick + 90 };                                   // y lo mira mientras se pone a salvo
  c.scareAt = tick; c.scareK = w >= 0.8 ? 'hit' : 'scare';               // el susto le sube el estrés (ai/vitality.js)
  if (c.mi) remember(c, 'danger', x, y, tick, w, k);
}
// Lo atacaron de verdad y se salvó: además de acordarse del lugar, aprende a tenerle miedo a ese animal.
export function attacked(c, x, y, tick, k) {
  scared(c, x, y, tick, k, 0.8);
  learnFear(c, k, 0.3, tick); if (c.calm?.[k]) delete c.calm[k];         // creía que no hacía nada (world/harmless.js)
  if (c.mi && tick >= (c.survAt ?? 0)) { c.survAt = tick + 200; survivedC(c, tick); closeCall(c, k, tick); }   // salió vivo: más desconfiado
}
// Vio cómo atacaban a uno de los suyos: aprende un poco (de lejos se aprende menos).
export function witnessed(c, k, tick) { learnFear(c, k, 0.1, tick); if (c.calm) delete c.calm[k]; }
// Lo que le llama la atención (lo que vio u oyó cerca): lo mira un rato. El dibujo lo sigue con la cabeza (render/rig-kit.js).
export function attend(c, x, y, tick, d = 45) {
  if (!c.look || c.look.until < tick + 10) c.look = { x, y, until: tick + d };
  if (c.k === 'duck' && c.s === 'dabble' && mindOfC(c).nervous > ((c.vf ?? 1) < 0.35 ? 0.8 : 0.35)) { c.s = 'idle'; c.t = Math.max(c.t ?? 0, 15); }   // saca la cabeza del agua para mirar (el muy tranquilo sigue comiendo, y el que tiene mucha hambre también)
}

// ---- cada tick (desde critterSystem) ----
const OLD = { camazotz: 'viejo Camazotz', dragon: 'viejo un dragón', kraken: 'viejo el Kraken', axolotl: 'viejo un ajolote', octopus: 'viejo un pulpo', seal: 'vieja una foca', leopard: 'vieja una foca leopardo', seaotter: 'vieja una nutria marina', penguin: 'viejo un pingüino', polar: 'viejo un oso polar', parrot: 'viejo un loro', toucan: 'viejo un tucán', sloth: 'viejo un perezoso', owl: 'viejo un búho', eagle: 'vieja un águila', vulture: 'viejo un buitre', heron: 'vieja una garza', shark: 'viejo un tiburón', anteater: 'viejo un oso hormiguero', swallow: 'vieja una golondrina',
  monkey: 'viejo un mono', jaguar: 'viejo un jaguar', caiman: 'viejo un cocodrilo', turtle: 'vieja una tortuga marina', tortoise: 'vieja una tortuga de tierra', scorpion: 'viejo un escorpión', chameleon: 'viejo un camaleón', lizard: 'vieja una lagartija', fairy: 'vieja un hada', squirrel: 'vieja una ardilla', hedgehog: 'viejo un erizo', mole: 'viejo un topo', whale: 'vieja una ballena', orca: 'vieja una orca' };
export function mindTick(w, list, tick) {
  let news = null; const all = w.stores.get('Critter');                   // son miles por paso: directo de su lista
  for (const c of list) {
    if (c.gone || !hasMind(c)) continue;
    if (c.e == null || !c.mi || !c._H || (all ?? w.stores.get('Critter'))?.get(c.e) !== c) adopt(w, c, list, tick);
    if (c._H.hp <= 0) { c.gone = true; globalThis.__sbDeath?.(c, c._H.cause); if (c._H.cause === 'vejez' && !c.young && OLD[c.k]) news ??= `Murió de ${OLD[c.k]}`; continue; }   // de hambre, de sed o de vieja
    if ((tick + c.e) % 50 === 0) {
      if (EAT[c.k]?.includes(c.s)) remember(c, 'food', c.x, c.y, tick, 0.3);   // acá comió bien
      if (c.dk?.ph === 'sip') remember(c, 'water', c.dk.wx, c.dk.wy, tick, 0.4);   // acá tomó agua
      if ((tick + c.e) % 1000 === 0) tidyMemory(c, tick);
    }
  }
  return news;
}
