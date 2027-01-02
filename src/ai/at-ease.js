// Los animales libres se acostumbran a quien no les hace nada: a esa persona o a ese animal, no a todos los de su clase.
//   · De a poco: cada rato que lo tienen a la vista y no pasa nada suma un cruce tranquilo. El curioso aprende rápido; el muy nervioso, casi nunca.
//   · Lo dejan acercarse más antes de huir, y su olor deja de anotarse como un peligro. Pero miran lo que hace: si acecha o se les viene a la carrera,
//     corren igual que siempre (las presas de verdad pastan a la vista de un león echado, y corren cuando se levanta a cazar).
//   · Del que se los come nunca se confían del todo (TRUST_EATER).
//   · Un solo susto borra casi todo: si los corre, los lastima o ataca a alguien delante de ellos.
//   · Cada cría lo aprende sola, con lo que vive. Nada se hereda; pero tener a la madre tranquila al lado mientras pasa alguien también es algo que vivió.
// Los alces de Jasper se acostumbraron a la gente que no les hacía nada, unos más rápido que otros, y los que corrieron a propósito volvieron a huir de
// lejos (pmc.ncbi.nlm.nih.gov/articles/PMC5367311). Las criaturas chicas ya lo hacían, por clase de animal (ai/who-scares.js).
// brain.ease[quién] = [cuánto, cuándo]. Solo se mira cuando ya tiene a alguien a la vista: no le agrega trabajo a cada paso.
import { FOODWEB } from '../data/foodweb.js';
import { clamp } from '../core/math.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { fearOf } from './learning.js';
import { mindOf } from './mind.js';

export const EASY = 0.5;                                                  // desde cuánto ya no lo ve como un peligro
const TRUST_EATER = 0.4, TRUST_FOLK = 0.8, TRUST = 0.9;
const CROSS = 90, PAUSE = 400, FADE = 24 * TICKS_PER_DAY, KEEP = 12;
const CALM = new Set(['quieto', 'pasa', 'ocupado', 'come']);
const MEET = new WeakMap();                                               // el cruce de ahora: { e, from, last }

export function easeOf(b, k, tick) { const r = b?.ease?.[k]; return r ? r[0] * Math.exp(-Math.max(0, tick - r[1]) / FADE) : 0; }
const top = (w, e, o) => w.has(o, 'Person') ? TRUST_FOLK : FOODWEB[w.get(o, 'Species')?.id]?.eats.includes(w.get(e, 'Species').id) ? TRUST_EATER : TRUST;
function put(b, k, v, tick) {
  const E = (b.ease ??= {}); if (v < 0.01) { delete E[k]; return; }
  E[k] = [Math.round(v * 1000) / 1000, tick];
  const ks = Object.keys(E); if (ks.length > KEEP) { let out = null; for (const q of ks) if (+q !== k && (out == null || easeOf(b, q, tick) < easeOf(b, out, tick))) out = q; delete E[out]; }
}
// Cuánto aprende de un cruce tranquilo, de 0 a 1.
export const learnsEase = m => clamp(1.05 - 1.2 * m.nervous + 0.5 * (m.curious - 0.5) + 0.3 * (m.bold - 0.5), 0, 1);

// Lo tiene a la vista: suma si no pasa nada. Devuelve cuánto se le achica la distancia de huida (1: nada).
export function easeK(w, e, t, tick) {
  const b = w.get(e, 'Brain'); if (!b || w.has(e, 'Person') || w.has(e, 'Livestock') || !t.seen) return 1;
  const calm = CALM.has(t.intent), M = MEET.get(b);
  if (t.intent === 'carga') { MEET.delete(b); if (easeOf(b, t.e, tick) > 0) spoilEase(b, t.e, tick, 0.4); return 1; }
  if (!calm) { MEET.delete(b); return t.intent === 'viene' ? 1 - 0.3 * easeOf(b, t.e, tick) : 1; }
  if (!M || M.e !== t.e || tick - M.last > 120 || tick < M.last) MEET.set(b, { e: t.e, from: tick, last: tick });
  else {
    M.last = tick;
    if (tick - M.from >= CROSS) {
      M.from = tick + PAUSE; const m = mindOf(w, e), v = easeOf(b, t.e, tick), cap = top(w, e, t.e);
      if (v < cap) put(b, t.e, Math.min(cap, v + 0.14 * learnsEase(m) * (1 - fearOf(b, w.get(t.e, 'Species').id, tick)) * (motherCalm(w, e, t.e) ? 1.5 : 1)), tick);
    }
  }
  return 1 - 0.65 * easeOf(b, t.e, tick);
}
// La madre está ahí al lado, lo ve también y sigue tranquila.
function motherCalm(w, e, o) {
  if (lifeStage(w, e) !== 'young') return false;
  const mom = w.get(e, 'Family')?.mother, B = mom != null && w.has(mom, 'Health') ? w.get(mom, 'Brain') : null; if (!B || B.asleep || B.aware?.e !== o || B.job?.type === 'Flee') return false;
  const p = w.get(e, 'Position'), q = w.get(mom, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y) < 6;
}
// Lo corrió, lo lastimó o lo vio atacar a alguien.
export function spoilEase(b, k, tick, left = 0.15) { const v = easeOf(b, k, tick); if (v > 0) put(b, k, v * left, tick); }

// Para la ficha.
export function easeText(w, e, tick) {
  const b = w.get(e, 'Brain'); let n = 0, folk = 0, name = null;
  for (const k in b?.ease ?? {}) if (w.has(+k, 'Health') && easeOf(b, k, tick) >= EASY) { if (w.has(+k, 'Person')) { folk++; name = w.get(+k, 'Person').name; } else n++; }
  const out = [];
  if (folk) out.push(`Se acostumbró a ${folk === 1 ? name : `${folk} personas`}: nunca ${w.get(e, 'Sex')?.sex === 'F' ? 'la' : 'lo'} molestaron y ya no les escapa de lejos.`.replace(/molestaron y ya no les/, folk === 1 ? 'molestó y ya no le' : '$&'));
  if (n) out.push(`También está tranquil${w.get(e, 'Sex')?.sex === 'F' ? 'a' : 'o'} cerca de ${n === 1 ? 'un animal que conoce' : `${n} animales que conoce`}.`.replace('También está', folk ? 'También está' : 'Está'));
  return out.join(' ');
}
