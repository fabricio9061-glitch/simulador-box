// Lo que comparten las criaturas del menú Mitología cuando la gente las ve (unicorn-folk.js, fairy-folk.js, bigfoot-sight.js, dragon-folk.js).
// Cada una causa lo suyo; acá están solo las cuentas que se repiten.
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { mindOf } from '../ai/mind.js';
import { driftE } from '../ai/inner.js';
import { feel } from './feelings.js';
import { bond } from './social.js';
import { nameOf } from './family.js';
import { lived } from './life.js?v=882';
import { allVillages, factionOf } from './kingdoms.js';

export const pick = S => Object.keys(S).reduce((a, k) => (S[k] > S[a] ? k : a));       // lo que más pesa
// Un recuerdo para toda la vida, y el carácter que se mueve un poco. drift: { carácter: cuánto }
export function marked(w, e, by, how, tick, drift, why, x = 0.65) {
  for (const k in drift ?? {}) driftE(w, e, k, drift[k], why, tick);
  lived(w, e, { k: 'marvel', who: null, tie: 'yo', by, how, w: x }, tick);
}
// Lo contó y se le rieron.
export function laughedAt(w, e, o, K, tick) {
  K.jeers = (K.jeers ?? 0) + 1; bond(w, e, o, -0.05, false); feel(w, e, mindOf(w, e).bold > 0.5 ? 'enojo' : 'tristeza', `${nameOf(w, o)} se rio de lo que vio`, tick, 300);
}
// Cada tanto cuenta cabezas: si en un pueblo lo vieron varios y la mayoría lo cree, ya es una leyenda de ahí. Nadie la decreta.
// C: { key (Brain), mark (dónde queda en el pueblo), saw(K), yes(K), min, share, text(cuántos), news(pueblo), tally, list (dónde van las noticias) }
export function legendOf(w, grid, root, tick, C) {
  if (!root) return; const T = {};
  for (const e of w.query('Person', 'Brain', 'Home')) {
    if (!w.has(e, 'Health') || w.has(e, 'Carcass') || w.get(e, 'Person').baby) continue; const K = w.get(e, 'Brain')[C.key], q = (T[w.get(e, 'Home').village ?? 0] ??= { all: 0, saw: 0, yes: 0 });
    q.all++; if (C.saw(K)) q.saw++; if (C.yes(K)) q.yes++;
  }
  for (const v of allVillages(root)) {
    const q = T[v.id ?? 0]; if (!q || v[C.mark] || q.saw < C.min || q.yes < q.all * C.share) continue; v[C.mark] = tick;
    (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text: C.text(q.saw), w: 1 }); const E = (grid.eth ??= {}); E[C.tally] = (E[C.tally] ?? 0) + 1; (grid[C.list] ??= []).push(C.news(factionOf(v).name));
  }
}
