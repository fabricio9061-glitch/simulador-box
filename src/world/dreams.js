import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { SKILLS, skill } from './skills.js';
import { childrenOf, nameOf } from './family.js';
import { friendsOf } from './social.js';

// Gustos y sueños: cada adulto tiene un oficio que le gusta (hacerlo lo calma, hacer otra cosa todo el día lo aburre)
// y un sueño propio: una casa mejor, tener hijos, ser experto en su oficio, tener muchos amigos. Cuando lo cumple
// (Tener hijos ya no se reparte: es una meta que cada uno toma o no, en aims.js; al que ya lo soñaba le sigue valiendo.)
// se pone feliz (el estrés baja mucho) y elige otro. Se asignan de forma estable a partir del número de la persona.
export const DREAMS = {
  casa: { label: 'vivir en una casa de madera o de piedra', done: (w, e) => { const h = w.get(e, 'Home')?.hut; return h != null && w.has(h, 'Structure') && (w.get(h, 'Structure').level ?? 1) >= 2; } },
  hijos: { label: 'tener hijos', done: (w, e) => childrenOf(w, e).length >= 2 },
  maestro: { label: 'ser experto en su oficio', done: (w, e) => skill(w, e, w.get(e, 'Person').likes) >= 0.6 },
  amigos: { label: 'tener muchos amigos', done: (w, e) => friendsOf(w, e).length >= 3 },
};
const KEYS = Object.keys(DREAMS).filter(k => k !== 'hijos'), TRADES = Object.keys(SKILLS).filter(k => k !== 'mine' && k !== 'trade');
const pick = (e, salt, list) => list[((e * 2654435761 + salt * 97) >>> 0) % list.length];
const TASK_OF = { farm: 'farmer', wood: 'logger', build: 'builder', fish: 'fisher', gather: 'gatherer', herd: 'herder' };
export const likedTask = (w, e) => TASK_OF[w.get(e, 'Person')?.likes] ?? null;

export function dreamSystem(w, village, tick) {
  if (tick % 600) return;
  for (const e of w.query('Person', 'Health')) {
    if (lifeStage(w, e) === 'young') continue;
    const p = w.get(e, 'Person');
    p.likes ??= pick(e, 1, TRADES);
    p.dream ??= pick(e, 2 + (p.dreamsDone ?? 0), KEYS);
    const d = DREAMS[p.dream];
    if (d.done(w, e)) {
      const m = w.get(e, 'Mood'); if (m) m.stress = Math.max(0, m.stress - 0.6);
      p.dreamsDone = (p.dreamsDone ?? 0) + 1;
      if (village) (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `${nameOf(w, e)} cumplió su sueño: ${d.label}` });
      const next = KEYS.filter(k => k !== p.dream && !DREAMS[k].done(w, e));
      p.dream = next.length ? pick(e, 7 + p.dreamsDone, next) : null;
      if (!p.dream) p.dream = 'amigos';
    }
  }
}
export function dreamText(w, e) {
  const p = w.get(e, 'Person');
  if (!p?.likes || lifeStage(w, e) === 'young') return '';
  const f = w.get(e, 'Sex')?.sex === 'F';
  return `Le gusta: ${SKILLS[p.likes].name}${p.dream ? ` · Sueña con ${DREAMS[p.dream].label}` : ''}${p.dreamsDone ? ` · cumplió ${p.dreamsDone} ${p.dreamsDone === 1 ? 'sueño' : 'sueños'}` : ''}`.replace('experto', f ? 'experta' : 'experto');
}
