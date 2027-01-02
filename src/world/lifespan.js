// Cuánto va a vivir cada uno. Lo pidió el dueño (30 dic): «cada criatura debería tener un cuadrado de vida como los insectos [...] con un promedio de vida, puede
// superarlo o morir antes, claro, depende de enfermedades o salud, órganos, etc.».
//
// · Cada especie tiene su promedio (meanDays) y cada uno nace con su propia cuerda, cerca de ese promedio. Desde ahí la mueve lo que le pasa: enfermarse, quedar
//   lastimado, pasar hambre o sed, vivir asustado o reventado de cansancio se la acorta; vivir sano, comido y tranquilo se la alarga. En los de verdad pesa mucho:
//   una hembra de babuino sin desgracias de chica vive unos 24 años, y con tres o más, unos 9 (Tung y otros, 2016, PMC4838827).
// · Lo que se mueve es Age.max (agemax en las criaturas; en los insectos que nacen con fecha, también dies): de ahí salen la vejez y la muerte (systems/aging.js,
//   senescence en ai/vitality.js), así que lo que dice la ficha es lo que de verdad le va a pasar. Nunca pasa de GROW ni baja de SHRINK de la que trajo al nacer.
// · Órganos: corazón, pulmones (branquias en los del agua), panza y riñones. Cada desgracia gasta el suyo, se recuperan muy despacio, y uno muy gastado le sigue
//   comiendo vida hasta que falla. Uno viene flojo de nacimiento: a los felinos y al oso polar viejos les fallan sobre todo los riñones y a las aves los pulmones
//   (Merck Vet Manual, «Common Disorders and Procedures of Zoo Animals»); a los grandes simios, el corazón. En los demás, a cada uno el que le tocó.
// Los insectos viven días: les cuenta cómo viven, sin órganos. Las crías de insecto y el renacuajo no: su fecha es la de cambiar de cuerpo.
//
// Se guarda en una lista de números, para que viaje sola con la partida: Toll (los grandes y la gente) o c.toll (las criaturas).
//   [corazón, pulmones, panza, riñones (gastado, de 0 a 1), y los días ganados o perdidos por: enfermedad, heridas, hambre, sed, nervios, cansancio, órganos, buena vida]
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { YEAR_DAYS } from '../core/calendar.js?v=921';
import { hash } from '../core/rng.js';
import { SPECIES } from '../data/species.js';
import { LIFE } from './critter-mind.js';

const STEP = 20, TURNS = 6, DT = STEP * TURNS / DAY;                       // a cada uno le toca cada 120 pasos, repartidos
const GROW = 1.15, SHRINK = 0.5;
export const COR = 0, PUL = 1, PAN = 2, RIN = 3;
const ILL = 4, HURT = 5, HUNGER = 6, THIRST = 7, NERVES = 8, TIRED = 9, ORGAN = 10, GOOD = 11, SIZE = 12;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r4 = v => Math.round(v * 1e4) / 1e4;

export const LARVA = new Set(['caterpillar', 'maggot', 'wriggler', 'nymph', 'isoca', 'tadpole']);
const BUGS = new Set(['bee', 'ant', 'termite', 'fly', 'mosquito', 'butterfly', 'hopper', 'cricket', 'beetle', 'spider', 'dragonfly', 'torito', 'worm']);
// Los insectos con fecha: el promedio de lo que sale de sus nacimientos (insects.js, flies.js, beetles.js...). La libélula y el torito, ya de adultos.
const BUG_DAYS = { hopper: 6.2, cricket: 7.5, butterfly: 2.5, beetle: 19, fly: 3.2, mosquito: 3.15, dragonfly: 5.8, torito: 6, worm: 12, spider: 10.5 };
const MALE_DAYS = { mosquito: 1.75 };                                     // el macho del mosquito vive bastante menos
const NO_ORGANS = new Set(['krill', 'coral', 'clam', 'urchin', 'ring', 'fish', 'stranded']);   // tampoco duermen: no les cuenta el sueño
const GILLS = new Set(['pfish', 'shark', 'octopus', 'axolotl', 'crab', 'kraken']);
const HEARTY = new Set(['human', 'gorilla', 'monkey', 'bigfoot', 'coloso', 'engendro']), KIDNEY = new Set(['cat', 'lion', 'jaguar', 'polar']);
const LUNGS = new Set(['chicken', 'duck', 'owl', 'eagle', 'vulture', 'heron', 'swallow', 'parrot', 'toucan', 'penguin']);
// Qué gasta cada enfermedad, además de la vida.
const HITS = { fiebre: [PUL], gripe: [PUL], nariz: [PUL], punto: [PUL], botulismo: [PUL], peste: [PUL, PAN], mixo: [PAN], amarilla: [PAN], mutageno: [PAN, RIN], quitridio: [COR], infeccion: [RIN, COR], radiacion: [PAN, RIN], sarna: [] };

// El promedio de su especie, en días. null: no tiene uno que decir (las termitas viven según su oficio).
export function meanDays(k, x = null) {
  if (SPECIES[k]) return SPECIES[k].maxAgeDays;
  if (x?.core && k !== 'termite') return k === 'bee' ? 13 : 80;             // la reina del panal y la del hormiguero
  if (BUG_DAYS[k]) return (x?.sex === 'M' && MALE_DAYS[k]) || BUG_DAYS[k];
  return LIFE[k] ? (LIFE[k][0] + LIFE[k][1] / 2) * YEAR_DAYS : null;
}
export const hasOrgans = k => !BUGS.has(k) && !LARVA.has(k) && !NO_ORGANS.has(k);
// El que trae flojo de nacimiento.
export function weakOrgan(k, e) {
  const own = HEARTY.has(k) ? COR : KIDNEY.has(k) ? RIN : LUNGS.has(k) ? PUL : null;
  return own != null && hash(e, 5, 301) < 0.6 ? own : Math.floor(hash(e, 6, 301) * 4);
}
export const tollOf = (w, e) => w.get(e, 'Toll') ?? w.get(e, 'Critter')?.toll;
const shifted = T => { let s = 0; if (T) for (let i = ILL; i < SIZE; i++) s += T[i] ?? 0; return s; };

export function lifespanSystem(w, tick) {
  if (tick % STEP) return;
  const ages = w.stores.get('Age'), healths = w.stores.get('Health'), turn = tick / STEP % TURNS;
  if (!ages || !healths) return;
  for (const [e, a] of ages) if (e % TURNS === turn && healths.has(e)) live(w, e, a, healths.get(e));
}
function live(w, e, a, h) {
  const c = w.get(e, 'Critter'), b = c ?? w.get(e, 'Brain'), k = c ? c.k : w.get(e, 'Species')?.id;
  if (!k || !(a.max > 0) || !(h.hp > 0) || b?.mad?.z || LARVA.has(k)) return;   // al zombie no le corre la edad
  const n = w.get(e, 'Needs'), v = w.get(e, 'Vital'), s = w.get(e, 'Sick'), ill = v?.ill ?? s, sev = ill ? ill.sev ?? ill.severity ?? 0 : 0;
  const food = n?.hunger ?? 1, water = n?.thirst ?? 1, nrg = Math.min(n?.energy ?? 1, NO_ORGANS.has(k) ? 1 : n?.sleep ?? 1), nerves = v?.chronic ?? w.get(e, 'Mood')?.stress ?? 0;
  const hurt = Math.max(v?.injury?.sev ?? 0, clamp(1 - 2 * h.hp / h.max, 0, 1));
  const hunger = clamp(1 - food / 0.25, 0, 1), thirst = clamp(1 - water / 0.2, 0, 1), scared = clamp((nerves - 0.4) / 0.6, 0, 1), worn = clamp(1 - nrg / 0.12, 0, 1);
  const T = (c ? c.toll : w.get(e, 'Toll')) ?? new Array(SIZE).fill(0), mean = meanDays(k, c) ?? a.max / DAY;
  const well = !sev && !hurt && food > 0.45 && water > 0.4 && nerves < 0.25;
  let bad = 0;
  if (hasOrgans(k)) {                                                      // lo que se gasta y lo que se repone
    const quick = clamp(100 / mean, 0.5, 1.5) * DT, weak = weakOrgan(k, e), kind = ill?.k ?? ill?.kind;
    const wear = (i, by) => { if (by > 0) T[i] = Math.min(1, r4(T[i] + by * quick * (i === weak ? 1.5 : 1))); };
    if (sev) for (const i of HITS[kind] ?? [PAN]) wear(i, 0.2 * sev);
    wear(COR, 0.12 * scared + 0.08 * worn); wear(PAN, 0.2 * hunger); wear(RIN, 0.2 * thirst);
    if (well) for (let i = 0; i < 4; i++) if (T[i]) T[i] = Math.max(0, r4(T[i] - 0.02 * quick));
    bad = clamp((Math.max(T[0], T[1], T[2], T[3]) - 0.35) / 0.65, 0, 1);
  }
  // Los días que gana o pierde por cada día así (son nuestros: un enfermo grave pierde cinco): el que vive más, también los cuenta más largos.
  const size = clamp(Math.sqrt(mean / 100), 0.15, 1.6) * DT, born = a.max / DAY - shifted(T), room = a.max / DAY - born * SHRINK, top = born * GROW - a.max / DAY;
  const by = [-5 * sev, -2.5 * hurt, -4 * hunger, -3 * thirst, -3 * scared, -worn, -3 * bad, well ? 0.05 : 0];
  let d = 0; for (const q of by) d += q * size;
  if (!d) { if (T.some(Boolean)) keep(w, e, c, T); return; }
  const f = d < 0 ? clamp(room / -d, 0, 1) : clamp(top / d, 0, 1); if (f) { by.forEach((q, i) => { if (q) T[ILL + i] = r4(T[ILL + i] + q * size * f); }); }
  const ticks = d * f * DAY; a.max += ticks; if (c?.dies != null) c.dies += ticks;
  keep(w, e, c, T);
}
function keep(w, e, c, T) { if (c) c.toll = T; else if (!w.has(e, 'Toll')) w.add(e, 'Toll', T); }

// De qué se murió el que se quedó sin vida: de viejo, o del órgano que ya no daba más.
const NAMES = ['corazón', 'pulmones', 'panza', 'riñones'];
export function endCause(w, e) {
  const T = tollOf(w, e), i = T ? [0, 1, 2, 3].reduce((m, q) => (T[q] > T[m] ? q : m), 0) : 0;
  return !T || T[i] < 0.45 ? 'vejez' : i === PUL && GILLS.has(w.get(e, 'Critter')?.k) ? 'branquias' : NAMES[i];
}
// Un corazón gastado corre menos, y unos pulmones gastados cansan antes (ai/vitality.js).
export const wearOf = (w, e, i) => tollOf(w, e)?.[i] ?? 0;
// Al que vuelve de la muerte porque le falló algo, eso le vuelve a andar (world/revive.js).
export const mendOrgans = T => { if (T) for (let i = 0; i < 4; i++) T[i] = Math.min(T[i], 0.3); };

// ---- para la ficha ----
// old: la vejez de ahora (senescence): los órganos también se gastan con los años.
export function organsOf(k, e, T, old = 0) {
  if (!hasOrgans(k)) return null;
  const weak = weakOrgan(k, e), heart = k === 'octopus' || k === 'kraken' ? 'Corazones' : 'Corazón', air = GILLS.has(k) ? 'Branquias' : 'Pulmones';
  return [heart, air, 'Panza', 'Riñones'].map((name, i) => ({ name, v: clamp(1 - (T?.[i] ?? 0) - old * (i === weak ? 0.5 : 0.3) - (i === weak ? 0.08 : 0), 0.02, 1), weak: i === weak }));
}
const WHY = [[ILL, 'las enfermedades'], [HURT, 'las heridas'], [HUNGER, 'el hambre'], [THIRST, 'la sed'], [NERVES, 'vivir con miedo'], [TIRED, 'el cansancio'], [ORGAN, 'un órgano que anda mal'], [GOOD, 'vivir sano y tranquilo']];
// Lo que ganó o perdió, lo más grande primero: [por qué, días].
export const tollRows = T => (T ? WHY.map(([i, t]) => [t, T[i] ?? 0]).filter(q => Math.abs(q[1]) >= 0.05).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])) : []);
