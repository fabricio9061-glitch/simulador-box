// Lo vivido le cambia el carácter a cada uno, de a poco y distinto. Lo pidió el dueño (30 y 31 dic): que tras perder a una cría una madre se vuelva más protectora,
// otra más desconfiada y otra busque a su grupo. Vale para la gente, las razas y los animales, grandes y chicos.
// · En la vida real: las hembras de babuino que pierden a alguien cercano pasan un mes con las hormonas del estrés altas, y en los tres meses siguientes acicalan a más
//   compañeras que antes (de unas 2 a casi 4): buscan a su grupo (Engh y otros, 2006, pmc.ncbi.nlm.nih.gov/articles/PMC1560071). Y las truchas audaces o tímidas
//   cambian según cómo les fue en una pelea o lo que vieron que le pasó a otra (Frost y otros, 2007, pmc.ncbi.nlm.nih.gov/articles/PMC1702388).
// · Acá: lo que pasa no dice cómo queda uno. Compiten varias formas de tomárselo, y gana la que más va con él: su carácter, si es de vivir en grupo, y cómo se tomó
//   las veces anteriores (lo que ya hizo una vez le sale más fácil). Por eso la misma pérdida cambia distinto a dos hermanas.
// · Qué cambia: un rasgo del carácter, apenas (drift, en ai/inner.js, con su porqué), y una manera de andar (ways) que se le nota y se va pasando con los días:
//   guard: cuida más a los suyos y se enoja antes por ellos · wary: ve peligro antes y se va antes · group: busca más a los otros · low: anda sin ganas.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { SPECIES } from '../data/species.js';
import { mindOf, tickNow } from './mind.js';
import { mindOfC } from '../world/critter-mind.js';
import { driftC, driftE } from './inner.js';

const isE = x => typeof x === 'number', holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const HALF = 10;                                                          // en cuántos días se le pasa a la mitad
// Lo que va quedando, con los días descontados.
export const way = (H, k, tick = tickNow()) => { const r = H?.ways?.[k]; return r ? r.v * Math.pow(0.5, Math.max(0, tick - r.at) / TPD / HALF) : 0; };
export const wayE = (w, e, k) => way(w.get(e, 'Brain'), k);

// Los que viven en grupo tienen a quién buscar. El solitario, casi no.
const LONE = new Set(['bear', 'polar', 'jaguar', 'anteater', 'aardvark', 'ratel', 'moose', 'unicorn', 'fox', 'cat', 'snake', 'viper', 'cobra', 'boa', 'owl', 'eagle', 'heron', 'caiman', 'leopard', 'bigfoot']);
const flocks = (w, x) => { const id = isE(x) ? w.get(x, 'Species')?.id : x.k; return isE(x) && w.has(x, 'Person') ? 1 : LONE.has(id) ? 0.2 : SPECIES[id]?.herd ? 1.05 : 0.7; };

// Las formas de tomárselo. m: su carácter; k: cuánto le importaba.
const HOW = {
  guard: (m, g) => 0.35 + 0.55 * m.bold + 0.25 * (1 - m.nervous),
  wary: m => 0.3 + 0.75 * m.nervous + 0.25 * (1 - m.bold),
  group: (m, g) => (0.2 + 0.95 * m.social) * g,
  low: m => 0.3 + 0.4 * (1 - m.active) + 0.35 * (1 - m.social),
  tough: m => 0.1 + 0.85 * m.bold,
};
// Qué rasgos mueve cada una, por cada vez, cuando lo que pasó es de lo más fuerte.
const MOVES = { guard: [['bold', 0.05]], wary: [['nervous', 0.06], ['bold', -0.02]], group: [['social', 0.06]], low: [['active', -0.05], ['social', -0.02]], tough: [['bold', 0.04], ['nervous', -0.01]] };
// Lo que puede pasar y cómo se lo puede tomar. s: cuánto pega.
const EVENTS = {
  kid: { s: 1, can: ['guard', 'wary', 'group', 'low'], why: ['perdió a una cría', 'perdió a un hijo'] },
  mate: { s: 0.8, can: ['wary', 'group', 'low', 'guard'], why: ['perdió a su pareja', 'perdió a su pareja'] },
  parent: { s: 0.8, can: ['wary', 'group', 'low', 'tough'], why: ['se quedó sin su madre', 'perdió a su padre o a su madre'] },
  kin: { s: 0.6, can: ['wary', 'group', 'low', 'tough'], why: ['perdió a uno de los suyos', 'perdió a un hermano'] },
  pal: { s: 0.5, can: ['wary', 'group', 'low'], why: ['murió uno que quería', 'murió alguien que quería'] },
  attacked: { s: 0.65, can: ['wary', 'wary', 'group', 'tough'], why: ['lo atacaron y sobrevivió', 'lo atacaron y sobrevivió'], light: 1 },
  cast: { s: 0.7, can: ['wary', 'low', 'tough'], why: ['', 'echaron del pueblo a alguien suyo'] },
  saved: { s: 0.5, can: ['group', 'tough'], why: ['', 'lo salvaron'] },
};
// Le pasó algo. Devuelve cómo se lo tomó (o null).
export function goThrough(w, x, what, tick, share = 1) {
  const H = holder(w, x), E = EVENTS[what]; if (!H || !E) return null;
  const m = isE(x) ? w.has(x, 'Genes') && mindOf(w, x) : x.mi && mindOfC(x); if (!m) return null;
  const L = (H.ways ??= {}), n = (L.n = (L.n ?? 0) + 1), g = flocks(w, x), id = isE(x) ? x : x.uid ?? x.e ?? 1;
  let k = null, best = -1; for (const q of new Set(E.can)) { const s = HOW[q](m, g) + 0.45 * way(H, q, tick) + 0.4 * hash(id + n * 17, q.length * 31 + q.charCodeAt(0)); if (s > best) { best = s; k = q; } }
  const s = E.s * share, why = E.why[isE(x) && w.has(x, 'Person') ? 1 : 0];
  for (const [t, d] of MOVES[k]) (isE(x) ? driftE(w, x, t, d * s, why, tick) : driftC(x, t, d * s, why, tick));
  if (k !== 'tough' && !E.light) { const v = way(H, k, tick); L[k] = { v: Math.round(clamp(v + (1 - v) * 0.6 * s, 0, 1) * 100) / 100, at: tick, why }; }
  return k;
}

// ---- se murió una cría ---- (desde ai/social.js) La madre o el padre que la cuidaba y estaba cerca se da cuenta.
// cares: cuánto cuida esa especie a la cría (TEMPER, en ai/temper.js). El que pone cientos de huevos y se va no la echa de menos.
export function lostKid(w, x, care, near, tick) { return care < 0.35 || !near ? null : goThrough(w, x, 'kid', tick, clamp(0.4 + 0.6 * care, 0, 1)); }

// ---- lo que cambia ----
export const careK = (H, tick) => 1 + 0.45 * way(H, 'guard', tick);         // cuánto más le importa la cría
export const scareK = (H, tick) => 1 + 0.35 * way(H, 'wary', tick);         // desde cuánto más lejos se va
export const groupK = (H, tick) => 1 + 0.7 * way(H, 'group', tick);
export const lowK = (H, tick) => 1 - 0.35 * way(H, 'low', tick);

// ---- en palabras ----
const TXT = {
  guard: ['cuida más a los suyos', 'cuida más a los suyos'], wary: ['ve peligro por todos lados', 've peligro por todos lados'],
  group: ['busca más a los otros', 'busca más a los otros'], low: ['anda sin ganas', 'anda sin ganas'],
};
export function waysText(H, fem, tick) {
  const L = Object.keys(TXT).map(k => [way(H, k, tick), k]).filter(q => q[0] > 0.15).sort((a, b) => b[0] - a[0]).slice(0, 2);
  return L.map(([v, k]) => `Desde que ${H.ways[k].why}, ${v > 0.5 ? '' : 'todavía '}${TXT[k][fem ? 1 : 0]}`).join('; ');
}
export function waysThought(H, tick, person) {
  const L = ['guard', 'wary', 'group', 'low'].map(k => [way(H, k, tick), k]).sort((a, b) => b[0] - a[0])[0]; if (!(L?.[0] > 0.3) || !/cría|hijo/.test(H.ways[L[1]].why)) return '';
  return { guard: 'A los que me quedan no les saco los ojos de encima.', wary: 'No me confío más. En cualquier lado puede haber algo.', group: 'Mejor no andar sin compañía. Con los otros se pasa.', low: 'No tengo ganas de nada.' }[L[1]];
}
