import { wary } from './life.js?v=816';
import { esteem } from './renown.js?v=816';
import { doubtShare } from './whisper.js?v=816';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { childrenOf, nameOf } from './family.js';
import { foodIn } from '../ai/jobs/villager-jobs.js';
import { factionOf } from './kingdoms.js';
import { findPath } from '../ai/pathfinding.js';
import { wantsRule } from './own-call.js?v=816';
import { rankIn, rankLabel, heirOf, appoint, moveTo, capitalOf, isCapital, kinWord } from './realm.js?v=816';

// Orden social: quien manda (votado, heredero o nombrado por el rey, ver realm.js), su carácter y la aprobación del pueblo.
// carácter: justo (+aprobación), generoso (mucha aprobación, se trabaja un poco menos), tirano (-aprobación, se trabaja más).
export const TEMPERS = {
  justo: { label: 'justo', approval: 0.05, work: 1 },
  generoso: { label: 'generoso', approval: 0.1, work: 0.95 },
  tirano: { label: 'tirano', approval: -0.15, work: 1.12 },
};
export const temperOf = (w, e) => w.get(e, 'Person')?.temper ?? 'justo';
// Carácter con el género del aldeano: justo/justa, generoso/generosa, tirano/tirana.
export const temperLabel = (w, e) => { const t = TEMPERS[temperOf(w, e)].label; return w.get(e, 'Sex')?.sex === 'F' ? t.slice(0, -1) + 'a' : t; };
const willing = (w, L) => { const Q = L.filter(e => wantsRule(w, e)); return Q.length ? Q : L; };   // solo se vota o se nombra al que quiere mandar; si nadie quiere, le toca igual al que elijan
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
// En un pueblo del reino decide el rey; en la capital (o si el reino está sin rey) se vota.
function choose(w, grid, root, village, tick, exclude = null) {
  const cap = root && !isCapital(village) ? capitalOf(root, village) : null, king = cap?.leader, real = w.real ?? w;
  if (king == null || !real.has(king, 'Health')) return elect(w, village, tick, exclude, root);
  exclude ??= village.rebel ?? null;
  const people = adults(w).filter(e => e !== exclude);
  if (!people.length) return null;
  const best = willing(w, people).reduce((a, b) => (respect(w, b) > respect(w, a) ? b : a)), e = appoint(real, grid, root, village, king, best, exclude), kin = kinWord(real, king, e);
  setLeader(w, village, e, 'gov');
  const text = `${rankLabel(real, king) === 'reina' ? 'La reina' : rankLabel(real, king) === 'rey' ? 'El rey' : 'El líder'} ${nameOf(real, king)} nombró ${rankLabel(real, e, 'gov')} de ${factionOf(village).name} a ${kin ? `${kin}, ` : ''}${nameOf(real, e)}`;
  log(village, tick, text); log(cap, tick, text);
  return e;
}
function elect(w, village, tick, exclude = null, root = null) {
  const people = adults(w).filter(e => e !== exclude);
  if (!people.length) return null;
  const votes = new Map(), runs = willing(w, people);
  for (const voter of people) {
    let best = null, bs = -Infinity;
    for (const c of runs) {
      const s = respect(w, c) + (kin(w, voter, c) ? 15 : 0) + (c === voter ? 5 : 0) + 22 * esteem(w, voter, c) - 25 * wary(w, voter, c, tick).k;           // y al que hizo una hazaña, si se enteró (renown.js)
      if (s > bs) { bs = s; best = c; }
    }
    votes.set(best, (votes.get(best) ?? 0) + 1);
  }
  let [[winner, n], second] = [...votes].sort((a, b) => b[1] - a[1] || respect(w, b[0]) - respect(w, a[0]));
  if (second && n * 2 <= people.length) {                                  // nadie juntó a la mitad (cada uno quería a los suyos): se vuelve a votar entre los dos primeros
    const like = (o, c) => respect(w, c) + (kin(w, o, c) ? 15 : 0) + (c === o ? 5 : 0) + 22 * esteem(w, o, c) - 25 * wary(w, o, c, tick).k, a = winner, b = second[0], forA = people.filter(o => like(o, a) >= like(o, b)).length;
    [winner, n] = forA * 2 >= people.length ? [a, forA] : [b, people.length - forA];
  }
  setLeader(w, village, winner, rankIn(w, root, village));
  if (people.length === 1 && w.get(winner, 'Leader').rank === 'king') log(village, tick, `${nameOf(w, winner)} se coronó ${rankLabel(w, winner)} de ${factionOf(village).name}`);   // vive solo: no hay nadie más que vote
  else log(village, tick, `${nameOf(w, winner)} fue ${w.get(winner, 'Sex').sex === 'F' ? 'elegida' : 'elegido'} ${rankLabel(w, winner)} con ${n} de ${people.length} votos (${temperLabel(w, winner)})`);
  return winner;
}
export { setLeader as seatLeader };                           // quien guía a los que fundan un pueblo queda al mando (settlers.js)
function setLeader(w, village, e, rank = 'leader') {
  if (village.leader != null) w.remove(village.leader, 'Leader');
  village.leader = e; village.leaderName = e != null ? nameOf(w, e) : null;   // el nombre queda aunque el cuerpo desaparezca
  if (e != null) { w.add(e, 'Leader', { since: 0, rank }); const f = w.get(e, 'Family'); village.leaderFamily = f && { mother: f.mother, father: f.father }; }
  village.lowSince = null;
}

// Aprobación objetivo según cómo vive la gente; la real se acerca de a poco.
function targetApproval(w, village, tick) {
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
  t -= (village.cruel ?? 0) * 0.45;                                   // los que echó o mandó matar quien manda (orders.js)
  t += Math.min(0.1, houses * 0.03);                                  // buenas casas
  if (village.leader != null) t += TEMPERS[temperOf(w, village.leader)].approval - 0.75 * doubtShare(w, people, village.leader, tick);   // y si corre la voz de que no es de fiar (whisper.js)
  t += Math.min(0.1, (store?.items?.gold ?? 0) * 0.01);              // el tesoro de oro enorgullece al pueblo
  return Math.max(0, Math.min(1, t));
}

// El que hereda desde otro pueblo tiene que poder llegar caminando: del otro lado del mar no se puede.
const canCome = (w, grid, v, e) => { if (!grid || !v.center || (w.get(e, 'Home').village ?? 0) === (v.id ?? 0)) return true; const p = w.get(e, 'Position'); return !!findPath(grid, Math.floor(p.x), Math.floor(p.y), v.center[0], v.center[1], { maxNodes: 20000, adjacent: true }); };

export function societySystem(w, village, tick, root = null, grid = null) {
  if (!village || tick % 300) return;
  village.approval ??= 0.6;
  const leader = village.leader;
  const moved = leader != null && w.has(leader, 'Health') && w.has(leader, 'Person') && (w.get(leader, 'Home')?.village ?? 0) !== (village.id ?? 0);   // se fue a otro pueblo (a heredar la corona)
  if (moved) { village.leader = null; choose(w, grid, root, village, tick); }
  else if (leader != null && !(w.has(leader, 'Health') && w.has(leader, 'Person'))) {             // murió quien mandaba: en la capital hereda su familia si el pueblo lo acepta; en los demás nombra el rey
    const name = village.leaderName ?? nameOf(w, leader), B = w.has(leader, 'Health') && !w.has(leader, 'Carcass') ? w.get(leader, 'Brain') : null, ship = grid?.naveLog?.chief === leader, notDead = !!B || ship, gone = B?.mutant ? `${name} mutó y ya no conoce a los suyos` : B?.mad?.z ? `${name} es un zombie` : ship ? `La nave nodriza se llevó a ${name}` : `Murió ${name}`;   // puede que no haya muerto
    const rank = rankIn(w, root, village), was = { king: '', gov: 'que gobernaba el pueblo', leader: 'el líder' }[rank], real = w.real ?? w;
    let heir = root ? (rank === 'gov' ? null : heirOf(real, root, village, leader)) : childrenOf(w, leader).filter(c => w.has(c, 'Home') && lifeStage(w, c) !== 'young')[0] ?? null;
    if (heir != null && !canCome(real, grid, village, heir)) heir = null;
    village.leader = null;
    if (heir != null && village.approval >= 0.5) {
      const from = w.get(heir, 'Home').village ?? 0;
      if (from !== (village.id ?? 0)) moveTo(real, village, heir);         // vivía en otro pueblo del reino: vuelve a la capital
      const other = w.get(heir, 'Leader') != null; if (other) w.remove(heir, 'Leader');
      setLeader(w, village, heir, rank);
      const kin = childrenOf(w, leader).includes(heir) ? (w.get(heir, 'Sex').sex === 'F' ? 'su hija' : 'su hijo') : w.get(heir, 'Sex').sex === 'F' ? 'su hermana' : 'su hermano';
      log(village, tick, `${gone}; ${kin} ${nameOf(w, heir)} ${rank === 'king' ? `hereda la corona y es ${w.get(heir, 'Sex').sex === 'F' ? 'la nueva reina' : 'el nuevo rey'}` : 'hereda el liderazgo'}`);
    }
    else { log(village, tick, rank === 'king' ? notDead ? `${gone}, y no hay nadie que herede la corona: la capital vota` : `Murió ${name} sin nadie que heredara la corona: la capital vota` : rank === 'gov' ? notDead ? gone : `${gone}, ${was}` : notDead ? `${gone}; la aldea vota de nuevo` : `${gone}, ${was}; la aldea vota de nuevo`); choose(w, grid, root, village, tick); }
  } else if (leader == null) choose(w, grid, root, village, tick);
  village.approval += (targetApproval(w, village, tick) - village.approval) * 0.25;
  if (village.approval < 0.25) {                                      // descontento: si dura 2 días, revuelta
    village.lowSince ??= tick;
    if (tick - village.lowSince >= 2 * TICKS_PER_DAY && village.leader != null) {
      const old = village.leader;
      log(village, tick, `Revuelta: la aldea depuso a ${village.leaderName}`);
      setLeader(w, village, null);
      choose(w, grid, root, village, tick, old);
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
