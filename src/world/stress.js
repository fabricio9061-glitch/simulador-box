import { isMeat, rawOf } from '../data/meats.js';
import { likedTask } from './dreams.js';
import { ate as tasteAte, favMeat } from '../ai/diet.js';
import { noteHumanMeal } from '../ai/social.js';
import { friendsOf, foesOf } from './social.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { coldFor } from './frost.js';
import { lifeStage } from '../entities/spawn.js';
import { temperOf } from './society.js?v=936';
import { nameOf } from './family.js';

// Estrés: sube si comen siempre lo mismo, duermen en el suelo, pasan hambre, están enfermos o de duelo;
// baja durmiendo en su cama, comiendo variado y con pareja. Al llegar a 100% el adulto tiene una crisis:
// se queda sin hacer nada (apatía), se pone violento (furia) o vaga sin rumbo. Después queda a la mitad.
// Mood { stress 0..1, meals: últimos bocados, why: motivos, break: null | { kind, until } }
export const BREAKS = {
  apatia: { name: 'apatía', label: 'En crisis: no quiere hacer nada' },
  furia: { name: 'furia', label: 'En crisis: busca pelea' },
  vagar: { name: 'deambular', label: 'En crisis: vaga sin rumbo' },
};
const STEP = 20, DT = STEP / TICKS_PER_DAY, BREAK_TICKS = Math.round(0.4 * TICKS_PER_DAY);
export const MEALS = 12;

export const moodOf = (w, e) => {
  if (!w.has(e, 'Mood')) w.add(e, 'Mood', { stress: 0.1, meals: [], why: [], break: null });
  return w.get(e, 'Mood');
};
export function ate(w, e, item) {
  const m = w.get(e, 'Mood');
  if (!m) return;
  m.meals.push(item);
  if (m.meals.length > MEALS) m.meals.shift();
  const b = w.get(e, 'Brain');
  if (b && isMeat(item) && favMeat(b) === rawOf(item)) m.stress = Math.max(0, m.stress - 0.015);   // comió la carne que más le gusta
  if (b) { tasteAte(b, item, true, 0.3, 'human'); noteHumanMeal(w, e, item); }   // se le hace costumbre; y los de al lado lo ven comer
}

function log(village, tick, text) { if (village) (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); }

function startBreak(w, e, m, rng, tick, village) {
  const t = temperOf(w, e), r = rng();
  const kind = r < (t === 'tirano' ? 0.55 : 0.25) ? 'furia' : r < 0.65 ? 'apatia' : 'vagar';
  m.break = { kind, until: tick + BREAK_TICKS + Math.floor(rng() * 400) };
  const f = w.get(e, 'Sex')?.sex === 'F';
  const what = { furia: `se volvió ${f ? 'violenta' : 'violento'}`, apatia: 'dejó de trabajar', vagar: 'se fue a vagar sin rumbo' }[kind];
  log(village, tick, `${nameOf(w, e)} tuvo una crisis nerviosa y ${what}${m.why.length ? ` (${m.why[0]})` : ''}`);
  const b = w.get(e, 'Brain'); if (b) b.nextThink = tick;                           // deja lo que estaba haciendo ya mismo
}

export function stressSystem(w, grid, village, rng, tick) {
  if (tick % STEP) return;
  for (const e of w.query('Person', 'Health')) {
    const m = moodOf(w, e);
    if (m.break) {
      if (tick >= m.break.until) {
        m.break = null; m.stress = 0.5;
        log(village, tick, `${nameOf(w, e)} se calmó después de su crisis`);
        const b = w.get(e, 'Brain'); if (b) b.nextThink = tick;
      }
      continue;
    }
    const n = w.get(e, 'Needs'), h = w.get(e, 'Health'), brain = w.get(e, 'Brain'), job = brain?.job;
    const why = [];
    let rate = -0.12;                                                              // se calma solo, de a poco
    if (m.meals.length >= 6) {
      const kinds = new Set(m.meals).size;
      if (kinds === 1) { rate += 0.2; why.push('come siempre lo mismo'); }
      else if (kinds === 2) rate += 0.06;
      else if (kinds >= 4) rate -= 0.1;
    }
    if (brain?.asleep) {
      const inBed = (job?.type === 'Rest' || job?.type === 'SickBed') && job.going;
      if (inBed) rate -= 0.3;
      else if (job?.lean != null) rate += coldFor(w, grid, e) ? 0.35 : 0;             // un refugio de ramas: ni descansa como en una cama ni la pasa mal
      else if (job?.type === 'Rest') { const cold = coldFor(w, grid, e); rate += cold ? 0.9 : 0.45; why.push(cold ? 'duerme a la intemperie en la nieve' : 'duerme en el suelo'); }
    }
    const grief = w.get(e, 'Grief');
    if (grief) { rate += grief.rel === 'pareja' || grief.rel === 'padre' ? 0.5 : 0.3; why.push(`perdió a ${grief.of}`); }
    const FL = brain?.flesh; if (FL?.n && tick - FL.at < 10 * TICKS_PER_DAY) { rate += 0.3 * (1 - (tick - FL.at) / (10 * TICKS_PER_DAY)); why.push(`no se perdona lo que hizo con ${FL.name}`); }   // world/cannibal.js
    if (n.hunger < 0.25) { rate += 0.4; why.push('pasa hambre'); }
    if ((n.thirst ?? 1) < 0.2) { rate += 0.35; why.push('tiene sed'); }                     // sed, suciedad, aburrimiento y frío
    if ((n.clean ?? 1) < 0.12) { rate += 0.06; why.push('está sucio'); }
    if ((n.fun ?? 1) < 0.2) { rate += 0.12; why.push('no tiene un rato para divertirse'); } else if ((n.fun ?? 1) > 0.8) rate -= 0.04;
    if ((n.warm ?? 1) < 0.15) { rate += 0.2; why.push('pasa frío'); }
    if (w.has(e, 'Sick')) { rate += 0.12; why.push('está enfermo'); }
    if (h.hp < h.max * 0.5) rate += 0.15;
    if (village && (village.approval ?? 1) < 0.35) { rate += 0.08; why.push('no le gusta el líder'); }
    if (w.get(e, 'Family')?.partner != null) rate -= 0.04;
    const likes = likedTask(w, e), task = brain?.task;                             // hacer lo que le gusta calma; lo contrario aburre
    if (likes && task) { if (task === likes) rate -= 0.05; else if (!brain?.asleep) { rate += 0.02; } }
    if (lifeStage(w, e) !== 'young') {                                             // amigos y rencores
      const fr = friendsOf(w, e).length;
      if (fr >= 2) rate -= 0.06; else if (fr === 0 && w.get(e, 'Family')?.partner == null && (w.get(e, 'Age')?.ticks ?? 0) > 30 * TICKS_PER_DAY) { rate += 0.04; why.push('se siente solo'); }
      const p = w.get(e, 'Position');
      for (const o of foesOf(w, e)) { const q = w.get(o, 'Position'); if (p && q && Math.hypot(p.x - q.x, p.y - q.y) < 4) { rate += 0.1; why.push(`no soporta a ${nameOf(w, o)}`); break; } }
      if (m.lostFriend != null) {                                                  // unos días extraña al amigo que murió
        m.lostSince ??= tick;
        if (tick > m.lostSince + 3 * TICKS_PER_DAY) { m.lostFriend = null; m.lostSince = null; }
        else { rate += 0.08; why.push(`extraña a ${m.lostName ?? nameOf(w, m.lostFriend)}`); }
      }
    }
    m.why = why;
    m.stress = Math.max(0, Math.min(1, m.stress + rate * DT));
    if (m.stress >= 1 && lifeStage(w, e) !== 'young' && brain) startBreak(w, e, m, rng, tick, village);
    else if (lifeStage(w, e) === 'young') m.stress = Math.min(m.stress, 0.95);    // los niños lloran, pero no hacen crisis
  }
}

// Para el panel: "estresado porque come siempre lo mismo y duerme en el suelo".
export function stressText(m) {
  if (!m) return '';
  if (m.break) return BREAKS[m.break.kind].label;
  return m.why.length ? `Le estresa: ${m.why.join(', ')}` : m.stress < 0.3 ? 'Tranquilo' : '';
}
