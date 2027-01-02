// El fanático. Lo pidió el dueño (1 ene): «puede haber alguno que crea a ciegas en cualquier dios y cumpla todas sus voluntades».
// · No nace así ni lo elige nadie: a muy poca gente, si ya cree mucho y es poco curiosa, una noche difícil la hace aferrarse del todo. Puede ser a vos o a un dios que inventaron ellos.
// · Cree pase lo que pase: si no le contestan es una prueba, y si lo castigan, algo hizo mal. A vos te da todo lo que pedís. A su dios le reza todos los días y le organiza las fiestas. Le cuesta aguantar al que cree otra cosa.
// · Puede abrir los ojos: si pierde a alguien suyo, sobre todo por ese dios, alguna noche deja de creer a ciegas, y le queda la bronca.
// De la vida real: el que siente algo como sagrado no lo cambia por nada, y actúa aunque le cueste caro (Atran, «The Devoted Actor», Current Anthropology 2016). Cuántos hay y qué los cambia lo decidimos nosotros.
// fe.zeal = { k: en quién, at }   fe.woke = { k, at, why }   blind(w, e, k), en faith.js, lo consultan los demás archivos.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { hourOf } from '../core/calendar.js?v=913';
import { hash } from '../core/rng.js';
import { mindOf } from '../ai/mind.js';
import { allVillages } from './kingdoms.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { tally } from './brawl.js?v=913';
import { adultsOf } from './orders.js?v=913';
import { creed, feOf, godById, nudge } from './faith.js?v=913';

const PRONE = 0.1, log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text, w: 1 }); if (v.log.length > 30) v.log.shift(); };
const inWho = k => (k === 'you' ? 'en vos' : `en ${godById(k)?.name ?? 'un dios que ya nadie nombra'}`);
// Esta persona, por como es, ¿podría llegar a creer a ciegas?
export const prone = (w, e) => hash(e, 41, 991) < PRONE && mindOf(w, e).curious < 0.58;
function grip(w, grid, v, e, tick) {                                       // ¿se aferra esta noche?
  const c = creed(w, e), m = mindOf(w, e), q = feOf(w, e); if (!c.k || c.c < 0.55 || q.hide || (q.woke && tick - q.woke.at < 20 * TPD)) return;
  const hard = (w.has(e, 'Grief') ? 0.25 : 0) + 0.3 * (w.get(e, 'Mood')?.stress ?? 0) + (w.has(e, 'Sick') ? 0.1 : 0) + (q.last?.k === 'gift' && tick - q.last.at < TPD ? 0.2 : 0);
  if (0.6 * c.c + 0.2 * m.nervous - 0.3 * m.curious + hard + (hash(e, tick, 992) - 0.5) * 0.3 < 0.58) return;
  q.zeal = { k: String(c.k), at: tick }; if (c.k === 'you') q.view = Math.max(0.3, q.view ?? 0); nudge(w, e, c.k, 0.4); tally(grid, 'fanatico'); log(v, tick, `${nameOf(w, e)} ya no duda de nada: cree a ciegas ${inWho(c.k)}`);
}
function wake(w, grid, v, e, tick) {                                       // ¿abre los ojos?
  const q = feOf(w, e), m = mindOf(w, e), L = q.lost && q.zeal.k === 'you' && tick - q.lost.at < 2 * TPD ? q.lost.k * (q.lost.kid ? 1 : 0.7) : 0, hurt = L + (w.has(e, 'Grief') ? 0.15 : 0); if (!hurt && q.zeal.k !== 'you' && godById(q.zeal.k)) return;
  if (hurt + 0.35 * m.curious + 0.15 * m.bold + (hash(e, tick, 993) - 0.5) * 0.3 < 0.95 && (q.zeal.k === 'you' || godById(q.zeal.k))) return;
  const k = q.zeal.k; q.zeal = undefined; q.woke = { k, at: tick }; nudge(w, e, k, -0.5); if (k === 'you' && L) q.view = Math.min(q.view ?? 0, -0.4); tally(grid, 'abreLosOjos');
  feel(w, e, 'tristeza', 'creyó a ciegas y ahora no sabe en qué creer', tick, 800); log(v, tick, `${nameOf(w, e)} dejó de creer a ciegas ${inWho(k)}`);
}
export function zealotSystem(w, grid, root, tick) {
  const h = hourOf(tick), day = Math.floor(tick / TPD); if (h < 21) return;
  for (const v of allVillages(root)) { if (!v.center || v.zealDay === day) continue; v.zealDay = day; for (const e of adultsOf(w, v)) { if (w.get(e, 'Brain').mad?.z || !feOf(w, e)) continue; if (feOf(w, e).zeal) wake(w, grid, v, e, tick); else if (prone(w, e)) grip(w, grid, v, e, tick); } }
}

// ---- en palabras ----
export function zealRow(w, e, tick) {
  const q = feOf(w, e), f = w.get(e, 'Sex')?.sex === 'F'; if (q?.zeal) return ['star', `${inWho(q.zeal.k)}. Para ${f ? 'ella' : 'él'} todo lo que pasa es su voluntad`, 'Cree a ciegas:'];
  return q?.woke && tick - q.woke.at < 4 * TPD ? ['think', `creía a ciegas ${inWho(q.woke.k)}, y ya no`, 'Abrió los ojos:'] : null;
}
export function zealTownRow(w, v) { const L = adultsOf(w, v).filter(e => feOf(w, e)?.zeal?.k === 'you'); return L.length ? [['star', `${L.slice(0, 2).map(e => nameOf(w, e)).join(' y ')}${L.length > 2 ? ` y ${L.length - 2} más` : ''}`, L.length > 1 ? 'Creen a ciegas en vos:' : 'Cree a ciegas en vos:']] : []; }
export function zealThought(w, e, tick) { const q = feOf(w, e); if (!q?.zeal || tick % 1300 > 260) return null; const n = q.zeal.k === 'you' ? null : godById(q.zeal.k)?.name; return n ? `Todo lo que pasa lo quiso ${n}.` : 'Todo lo que pasa es su voluntad.'; }
