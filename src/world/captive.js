// Los prisioneros. Vale para la gente y para todas las razas. Nada pasa solo: quien le ganó decide si lo deja ir o se lo lleva, y el prisionero piensa en irse.
// · Brain.captive = { town, home, by, at, war, phase, spot, saw, go }: led, lo llevan de una soga con las manos atadas; held, atado a un poste en el pueblo de quien lo agarró.
//   go: ya decidieron soltarlo ('paz' o 'perdon') y falta que alguien vaya a desatarlo.
// · Brain.freed: hasta cuándo lo dejan pasar sin pelearle. Brain.walk = { to, at, tries }: está libre y vuelve a su casa.
// Quién decide qué: ai/jobs/captive-jobs.js.
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { opinion } from './social.js';
import { temperOf } from './society.js';
import { warWith } from './invaders.js?v=894';
import { rulerOf } from './peoples.js';

const LEAN = { orc: 0.2, dwarf: 0.04, elf: -0.35, alien: -0.12 };          // los orcos muestran a quien vencieron; los elfos no encierran a nadie, salvo alguno muy enojado
export const townId = (w, e) => w.get(e, 'Home')?.village ?? 0;
export const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
export function note(v, tick, text) { if (!v) return; (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }

// Cuántas ganas tiene de llevárselo. Más de 0.12: se lo lleva. El compasivo lo deja ir aunque pueda.
export function wantsHim(w, e, x, town) {
  const m = mindOf(w, e), R = rulerOf(w, town), t = R != null ? temperOf(w, R) : null;
  return 0.12 + 0.4 * m.bold - 0.55 * m.social + (LEAN[w.get(e, 'Person')?.race] ?? 0) - 0.5 * opinion(w, e, x) + (t === 'tirano' ? 0.15 : t === 'generoso' ? -0.15 : 0);
}
// Los que están presos en ese pueblo (se junta una vez para todos).
let L = { at: -1, w: null, list: [] };
export function captives(w, tick, town = null) {
  if (L.w !== w || tick < L.at || tick - L.at >= 10) { const list = []; for (const e of w.query('Person', 'Brain', 'Health')) if (w.get(e, 'Brain').captive && !w.has(e, 'Carcass')) list.push(e); L = { at: tick, w, list }; }
  return L.list.filter(e => { const C = w.get(e, 'Brain')?.captive; return C && (town == null || C.town === town); });
}
export const adultsAt = (w, town) => [...w.query('Person', 'Health', 'Home')].filter(e => townId(w, e) === town && !w.has(e, 'Carcass') && lifeStage(w, e) !== 'young' && !w.get(e, 'Brain')?.captive);

// ¿Ya lo sueltan? 'paz', 'perdon', 'solos' (no queda nadie que lo tenga) o null. Lo decide quien manda ahí, y si no hay, el que lo trajo.
export function verdict(w, T, e, tick) {
  const C = w.get(e, 'Brain').captive; if (!T || !adultsAt(w, C.town).length) return 'solos';
  const war = warWith(T, C.home); if (C.war && !war) return 'paz';
  const R = rulerOf(w, T) ?? (w.has(C.by, 'Person') ? C.by : null), m = R != null ? mindOf(w, R) : { social: 0.5, bold: 0.5 }, t = R != null ? temperOf(w, R) : null;
  const days = (0.6 + 2.6 * (1 - m.social) + 0.6 * m.bold) * (t === 'tirano' ? 1.6 : t === 'generoso' ? 0.5 : 1) * (war ? 1 : 0.35);
  return tick - C.at > days * TICKS_PER_DAY ? 'perdon' : null;
}
// Queda libre donde está. pass: lo dejan pasar sin pelearle (al que se escapa, no).
export function release(w, e, tick, pass) {
  const b = w.get(e, 'Brain'), h = w.get(e, 'Home'); b.captive = undefined; b.nextThink = tick; b.asleep = b.resting = false; b.freed = pass ? tick + TICKS_PER_DAY : undefined;
  b.walk = h?.storage != null && w.has(h.storage, 'Position') ? { at: tick, tries: 0 } : undefined;
}
