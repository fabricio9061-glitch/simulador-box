import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { childrenOf, nameOf } from './family.js';
import { foodIn } from '../ai/jobs/villager-jobs.js';

// Orden social: un líder elegido por votación (o heredero), su carácter y la aprobación del pueblo.
// carácter: justo (+aprobación), generoso (mucha aprobación, se trabaja un poco menos), tirano (-aprobación, se trabaja más).
export const TEMPERS = {
  justo: { label: 'justo', approval: 0.05, work: 1 },
  generoso: { label: 'generoso', approval: 0.1, work: 0.95 },
  tirano: { label: 'tirano', approval: -0.15, work: 1.12 },
};
export const temperOf = (w, e) => w.get(e, 'Person')?.temper ?? 'justo';
// Carácter con el género del aldeano: justo/justa, generoso/generosa, tirano/tirana.
export const temperLabel = (w, e) => { const t = TEMPERS[temperOf(w, e)].label; return w.get(e, 'Sex')?.sex === 'F' ? t.slice(0, -1) + 'a' : t; };
const adults = w => [...w.query('Person', 'Health', 'Home')].filter(e => lifeStage(w, e) !== 'young');

function log(village, tick, text) {
  (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text });
  if (village.log.length > 30) village.log.shift();
}

// Respeto: los mayores y los que tienen familia grande; cada uno vota al más respetado, con un plus para su familia.
function respect(w, e) {
  const a = w.get(e, 'Age'), f = w.get(e, 'Family');
  return a.ticks / TICKS_PER_DAY + childrenOf(w, e).length * 6 + (f.partner != null ? 4 : 0) + (w.get(e, 'Health').hp / w.get(e, 'Health').max) * 5;
}
function kin(w, a, b) {
  const fa = w.get(a, 'Family'), fb = w.get(b, 'Family');
  return fa.partner === b || fa.mother === b || fa.father === b || fb.mother === a || fb.father === a || (fa.mother != null && fa.mother === fb.mother);
}
function elect(w, village, tick, exclude = null) {
  const people = adults(w).filter(e => e !== exclude);
  if (!people.length) return null;
  const votes = new Map();
  for (const voter of people) {
    let best = null, bs = -Infinity;
    for (const c of people) {
      const s = respect(w, c) + (kin(w, voter, c) ? 15 : 0) + (c === voter ? 5 : 0);
      if (s > bs) { bs = s; best = c; }
    }
    votes.set(best, (votes.get(best) ?? 0) + 1);
  }
  const [winner, n] = [...votes].sort((a, b) => b[1] - a[1])[0];
  setLeader(w, village, winner);
  log(village, tick, `${nameOf(w, winner)} fue ${w.get(winner, 'Sex').sex === 'F' ? 'elegida' : 'elegido'} líder con ${n} de ${people.length} votos (${temperLabel(w, winner)})`);
  return winner;
}
function setLeader(w, village, e) {
  if (village.leader != null) w.remove(village.leader, 'Leader');
  village.leader = e; village.leaderName = e != null ? nameOf(w, e) : null;   // el nombre queda aunque el cuerpo desaparezca
  if (e != null) w.add(e, 'Leader', { since: 0 });
  village.lowSince = null;
}

// Aprobación objetivo según cómo vive la gente; la real se acerca de a poco.
function targetApproval(w, village) {
  const people = adults(w);
  if (!people.length) return 0.5;
  const store = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  const food = foodIn(store) / people.length;
  let t = 0.55 + (food >= 6 ? 0.15 : food >= 2 ? 0.05 : -0.2);
  let hungry = 0, homeless = 0, grieving = 0;
  for (const e of people) {
    if (w.get(e, 'Needs').hunger < 0.3) hungry++;
    if (w.get(e, 'Home').hut == null) homeless++;
    if (w.has(e, 'Grief')) grieving++;
  }
  t -= (hungry / people.length) * 0.4 + (homeless / people.length) * 0.2 + Math.min(0.15, grieving * 0.03);
  let houses = 0; for (const h of village.huts) if ((w.get(h, 'Structure')?.level ?? 1) > 1) houses++;
  t += Math.min(0.1, houses * 0.03);                                  // buenas casas
  if (village.leader != null) t += TEMPERS[temperOf(w, village.leader)].approval;
  t += Math.min(0.1, (store?.items?.gold ?? 0) * 0.01);              // el tesoro de oro enorgullece al pueblo
  return Math.max(0, Math.min(1, t));
}

export function societySystem(w, village, tick) {
  if (!village || tick % 300) return;
  village.approval ??= 0.6;
  const leader = village.leader;
  if (leader != null && !w.has(leader, 'Health')) {                  // murió el líder: hereda un hijo adulto si el pueblo lo acepta
    const name = village.leaderName ?? nameOf(w, leader);
    const heir = childrenOf(w, leader).filter(c => w.has(c, 'Home') && lifeStage(w, c) !== 'young').sort((a, b) => w.get(b, 'Age').ticks - w.get(a, 'Age').ticks)[0];
    village.leader = null;
    if (heir != null && village.approval >= 0.5) { setLeader(w, village, heir); log(village, tick, `Murió ${name}; ${w.get(heir, 'Sex').sex === 'F' ? 'su hija' : 'su hijo'} ${nameOf(w, heir)} hereda el liderazgo`); }
    else { log(village, tick, `Murió ${name}, el líder; la aldea vota de nuevo`); elect(w, village, tick); }
  } else if (leader == null) elect(w, village, tick);
  village.approval += (targetApproval(w, village) - village.approval) * 0.25;
  if (village.approval < 0.25) {                                      // descontento: si dura 2 días, revuelta
    village.lowSince ??= tick;
    if (tick - village.lowSince >= 2 * TICKS_PER_DAY && village.leader != null) {
      const old = village.leader;
      log(village, tick, `Revuelta: la aldea depuso a ${village.leaderName}`);
      setLeader(w, village, null);
      elect(w, village, tick, old);
      village.approval = 0.45;
    }
  } else village.lowSince = null;
}

// Cuánto rinde el trabajo según la aprobación y el carácter del líder (0.8 a 1.3).
export function workFactor(w, village) {
  if (!village) return 1;
  const t = village.leader != null ? TEMPERS[temperOf(w, village.leader)].work : 1;
  return (0.8 + 0.4 * (village.approval ?? 0.6)) * t;
}
