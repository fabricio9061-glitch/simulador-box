// De qué está hecho cada uno: fuerza (cuánto pega), aguante (cuánto resiste) y maña (cuándo y dónde pega). 1 es lo normal de su especie.
// El dueño lo pidió así (30 dic): «En la vida real he visto gallos matar gavilanes, entonces todos tienen al que es bueno».
//
// · Cada ser nace con lo suyo y lo hereda a medias: en la gente, cerca de la mitad de la diferencia de fuerza viene de los padres (0,52 en la revisión de
//   estudios de gemelos, pubmed 27882617). La otra mitad es suerte: de dos campeones puede salir uno del montón, y al revés.
// · Cada tanto (RARE) nace uno fuera de serie, en cualquier especie. Suele ser algo más valiente, sin obligación (30 dic: «todo sale de la mente de los animales, nada debe ser obligado»).
// · La maña pesa sola: hay peleas que gana el más chico porque sabe pegar (Briffa y Lane 2017, PMC5627213). Es la chance de un golpe que da justo (keen):
//   el espolonazo del gallo en el ojo o el pecho. Cuanto más grande el otro, menos le hace: un gallo puede con un gavilán, nunca con un oso.
// Cuánto se separan unos de otros (SD), cada cuánto nace un campeón y los topes los elegimos nosotros.
//
// Dónde vive: en los genes de los grandes (Genes.force, grit, skill), y en los lugares 5, 6 y 7 del carácter de las chicas (c.mi), que ya se hereda y se guarda.
// Al que viene de una partida vieja le sale de su número, siempre lo mismo. Suelto y sin nada pesado importado, para que lo use cualquiera.
import { hash } from '../core/rng.js';
import { RACES } from '../data/races.js?v=768';

export const PARTS = ['force', 'grit', 'skill'];
const SD = [0.16, 0.13, 0.2], LO = 0.55, HI = 1.7, RARE = 1 / 60, GIFT = [0.3, 0.2, 0.45], FROM = 0.52;
const r2 = v => Math.round(v * 100) / 100, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const bell = (s, i, k) => (hash(s, i, k) + hash(s, i, k + 1) + hash(s, i, k + 2) - 1.5) * 2;   // ~normal(0, 1)
let seq = 0; const fresh = () => Math.floor(Math.random() * 1e9) + (++seq);
// Los tres números de uno nuevo. a y b: los de sus padres (si los tiene).
export function bornWith(a = null, b = a, seed = fresh()) {
  const star = hash(seed, 9, 57) < RARE, up = 0.7 + 0.5 * hash(seed, 9, 58), own = a ? Math.sqrt(1 - FROM * FROM / 2) : 1;
  return SD.map((sd, i) => r2(clamp(1 + (a ? FROM * ((a[i] + b[i]) / 2 - 1) : 0) + bell(seed, i, 51) * sd * own + (star ? GIFT[i] * up : 0), LO, HI)));
}
const isE = x => typeof x === 'number';
const mild = (e, i) => r2(clamp(1 + bell((e ?? 0) * 31 + 7, i, 61) * SD[i], LO, HI));           // el que nació antes de que esto existiera
const part = (w, x, i) => {
  if (isE(x)) { const c = w.get(x, 'Critter'); if (!c) { const g = w.get(x, 'Genes'); return !g ? 1 : g[PARTS[i]] ?? mild(x, i); } x = c; }
  return x?.mi ? x.mi[5 + i] ?? mild(x.e, i) : 1;
};
export const forceOf = (w, x) => part(w, x, 0);
export const gritOf = (w, x) => part(w, x, 1);
export const skillOf = (w, x) => part(w, x, 2);
export const mettleOf = (w, x) => PARTS.map((_, i) => part(w, x, i));
export const genesMettle = m => ({ force: m[0], grit: m[1], skill: m[2] });
export const ofGenes = g => (g?.force != null ? [g.force, g.grit, g.skill] : null);
export const ofMi = c => PARTS.map((_, i) => part(null, { mi: c.mi, e: c.e }, i));
// Saberse fuerte da coraje, pero no lo obliga: sigue mandando su carácter, y puede haber un campeón miedoso.
export const isStar = m => m[0] * 0.4 + m[1] * 0.25 + m[2] * 0.35 >= 1.25;
export const brave = (m, bold) => (isStar(m) ? Math.min(0.97, r2(bold + 0.15)) : bold);

// La vida entera de un animal grande o una persona: la de su especie, por lo grande que es y por su aguante. Las razas parten de la suya.
export const lifeFor = (base, g, race = null) => Math.max(1, Math.round((RACES[race]?.life ?? base) * (g.size ?? 1) * (g.grit ?? 1) * 10) / 10);
// Partidas de antes: cada uno recibe lo suyo una sola vez, sin quedar más herido ni más sano de lo que estaba.
export function settleOld(w) {
  for (const e of w.query('Genes', 'Health')) {
    const g = w.get(e, 'Genes'); if (g.force != null) continue;
    Object.assign(g, genesMettle(PARTS.map((_, i) => mild(e, i))));
    const H = w.get(e, 'Health'), M = w.get(e, 'Brain')?.mutant, life = RACES[w.get(e, 'Person')?.race]?.life, k = (g.size ?? 1) * g.grit * (life ? life / 100 : 1);
    H.max = Math.round(H.max * k * 10) / 10; H.hp *= k; const V = w.get(e, 'Vital'); if (V?.hpSeen != null) V.hpSeen = H.hp;
    if (M?.max) M.max *= k; if (M?.kid?.full) M.kid.full *= k;
  }
}

// El golpe que da justo. mine y his: la vida entera de cada uno, que acá hace de tamaño. Devuelve cuánto más le saca (0, casi siempre).
// k: cuánto vale esa manera de pegar (los puños, poco).
const KEEN = 0.04;
// often: el que tiene con qué dar justo (los espolones del gallo: DEFENSE en ai/fight.js) lo hace más seguido.
export function keen(rng, skill, mine, his, k = 1, often = 1) {
  if (rng() >= KEEN * often * skill ** 3) return 0;
  return his * Math.min(0.8, 1.9 * Math.min(1, mine / his) ** 1.6) * (0.4 + 0.9 * rng()) * k;
}
// Cuánto cambia la chance de una caza por cómo son los dos: el fuerte y mañoso agarra más, y al duro cuesta agarrarlo.
export const edge = (w, a, b) => clamp(Math.sqrt(forceOf(w, a) * skillOf(w, a) / (gritOf(w, b) * skillOf(w, b))), 0.6, 1.5);

// Venció a uno mucho más grande: queda en su historia (Brain.feat, o c.feat). H: donde guarda lo que vive; id: a quién.
export function feat(H, id, mine, his) {
  if (!H || !(his > mine * 1.5)) return false;
  const F = H.feat ?? {}; H.feat = { ...F, [id]: (F[id] ?? 0) + 1 }; return true;
}

// ---- en palabras ----
export function mettleText(m, fem) {
  const s = m[0] * 0.4 + m[1] * 0.25 + m[2] * 0.35, a = fem ? 'a' : 'o';
  return isStar(m) ? 'Fuera de serie' : s >= 1.1 ? `Más dur${a} que la mayoría` : s > 0.9 ? `Como la mayoría de los suyos` : s > 0.8 ? `Más floj${a} que la mayoría` : 'De los más débiles';
}
