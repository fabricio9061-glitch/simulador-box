// Los guerreros de las razas: orcos, enanos, elfos y aliens forman los suyos en su pueblo, como la gente forma soldados (military.js). No se sueltan desde el menú.
// Nadie los alista: cada adulto piensa si es para eso (will), y da el paso el que más ganas tiene, mientras haga falta otro. Usan la misma ficha que el soldado
// (componente Soldier) con el arma de su raza (data/race-arms.js), que se hacen en su taller o en la fragua (ai/jobs/army-jobs.js).
import { guardK, useOf } from './customs.js?v=809';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { mindOf } from '../ai/mind.js';
import { RACE_ARMS, armsOf } from '../data/race-arms.js?v=809';
import { feel } from './feelings.js';
import { nameOf } from './family.js';
import { hostilesNear } from './military.js';
import { enemiesOf } from './diplomacy.js';
import { adultsOf, rulerOf } from './peoples.js?v=809';
import { opinion } from './social.js';
import { forgeOf } from './dwarf-folk.js?v=809';
import { shopOf } from './race-town.js?v=809';
import { settled, storeOf } from './trade.js?v=809';

const SHARE = { orc: 3, dwarf: 4, elf: 5, alien: 6 }, LOVE = { orc: 0.12, dwarf: 0.05, elf: 0, alien: 0 };   // uno de cada cuántos adultos, en paz
const WORD = { orc: ['guerrero', 'guerrera'], dwarf: ['guerrero', 'guerrera'], elf: ['centinela', 'centinela'], alien: ['centinela', 'centinela'] };
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
export const warriorWord = (w, e, v) => (WORD[v?.race] ?? ['soldado', 'soldada'])[w.get(e, 'Sex')?.sex === 'F' ? 1 : 0];

// Cuántos hacen falta: pocos en paz, más si hay fieras rondando o guerra.
export function warriorsWanted(w, grid, v, tick) {
  const n = adultsOf(w, v).length, war = enemiesOf(v).length > 0, alert = war || (v.threatUntil ?? 0) > tick; if (n < (war ? 3 : 4)) return 0;
  return Math.max(1, Math.floor(n / Math.max(2, SHARE[v.race] - (war ? 1 : 0)) + n * guardK(v)) + (alert && !war && n >= 8 ? 1 : 0));
}
// Las ganas de cada uno: lo valiente que es, lo que quiere a su gente y lo que ve alrededor.
function will(w, v, e, alert) {
  const m = mindOf(w, e), R = rulerOf(w, v), b = w.get(e, 'Brain'), hurt = b.struck != null || Object.keys(b.fears ?? {}).length > 3;
  return 0.6 * m.bold + 0.15 * (1 - m.nervous) + 0.12 * (R != null && R !== e ? opinion(w, e, R) : 0.4) + LOVE[v.race] + (alert ? 0.15 : 0) + (hurt ? 0.05 : 0) + 0.15 * useOf(w, e, 'arms');   // y lo que aprendió en su pueblo (customs.js)
}
const fit = (w, e) => { const h = w.get(e, 'Health'), b = w.get(e, 'Brain'); return h.hp > h.max * 0.6 && !w.has(e, 'Pregnancy') && !w.has(e, 'Sick') && !w.has(e, 'Grief') && !w.get(e, 'Mood')?.break && !b.mad && !b.asleep && !b.envoy && !b.trade && !b.march && b.canoe == null; };
export function armySystem(w, grid, v, tick) {
  if (tick % 300 !== 150 || !SHARE[v.race] || !settled(w, v)) return;
  if (hostilesNear(w, v, tick, grid).length) v.threatUntil = tick + 2 * TPD;
  const L = adultsOf(w, v), S = L.filter(e => w.has(e, 'Soldier')), war = enemiesOf(v).length > 0, alert = war || (v.threatUntil ?? 0) > tick, want = warriorsWanted(w, grid, v, tick);
  if (S.length < want && tick >= (v.nextWarrior ?? 0)) {
    let who = null, best = war ? 0.36 : 0.44; for (const e of L) { if (w.has(e, 'Soldier') || !fit(w, e)) continue; const k = will(w, v, e, alert); if (k > best) { best = k; who = e; } }
    if (who == null) return;
    const M = mindOf(w, who), why = war ? 'están en guerra y quiere cuidar a los suyos' : alert ? 'vio fieras cerca de los suyos' : M.social > 0.6 ? 'quiere cuidar a los suyos' : M.bold > 0.7 ? 'no le tiene miedo a nada' : M.curious > 0.6 ? 'quiere saber de qué es capaz' : 'alguien tiene que cuidar a los demás';
    w.add(who, 'Soldier', { xp: 0, weapon: null, kills: 0, why, since: tick }); v.nextWarrior = tick + (war ? 300 : TPD / 2);
    log(v, tick, `${nameOf(w, who)} se hizo ${warriorWord(w, who, v)}: ${why}`); feel(w, who, 'orgullo', `decidió ser ${warriorWord(w, who, v)}`, tick, 400); w.get(who, 'Brain').nextThink = tick;
  } else if (S.length > want + (alert ? 1 : 0) && !alert) {              // hay de más: el que menos ganas tiene vuelve a lo suyo
    const e = S.sort((a, b) => will(w, v, a, false) - will(w, v, b, false))[0]; if (tick - (w.get(e, 'Soldier').since ?? 0) < 3 * TPD || w.get(e, 'Brain').march) return;
    w.remove(e, 'Soldier'); log(v, tick, `${nameOf(w, e)} dejó las armas y volvió a lo suyo`);
  }
}

// ---- el arma ----
// Dónde la hace: los enanos en la fragua, los demás en su taller y, si todavía no hay, al lado de lo guardado.
export const armoryOf = (w, v) => (v.race === 'dwarf' ? forgeOf(w, v) : null) ?? shopOf(w, v) ?? v.storage;
// Cuál quiere: el valiente, la de pegar de cerca; el prudente, la que le deja distancia. Si no hay con qué hacer esa, la otra.
export function raceArm(w, e, v) {
  const s = w.get(e, 'Soldier'), store = storeOf(w, v); if (!s || !store) return null;
  const shop = shopOf(w, v), st = shop != null ? w.get(shop, 'Structure') : null, has = C => Object.entries(C).every(([k, n]) => countOf(store, k) >= n), costOf = A => [A.cost ?? {}, A.alt].find(C => C && has(C)) ?? null, can = A => !!costOf(A) && (!A.leaf || !st || (st.n ?? 0) >= A.leaf);   // sin telar todavía, la rama la da el árbol madre
  if (s.weapon) { const A = RACE_ARMS[s.weapon]; return A?.bolts && !(s.bolts > 2) && has(A.more) ? { what: s.weapon, cost: A.more, at: armoryOf(w, v), make: A.make, label: A.again } : null; }
  const m = mindOf(w, e), L = armsOf(v.race).sort((a, b) => Math.abs(RACE_ARMS[a].bold - m.bold) - Math.abs(RACE_ARMS[b].bold - m.bold)), k = L.find(k => can(RACE_ARMS[k])); if (!k) return null;
  const A = RACE_ARMS[k]; return { what: k, cost: costOf(A), leaf: st ? A.leaf : 0, at: armoryOf(w, v), make: A.make, label: A.doing, spark: A.spark };
}
