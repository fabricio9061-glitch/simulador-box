import { wary } from './life.js?v=903';
import { esteem } from './renown.js?v=903';
import { opinion } from './social.js';
import { doubtOf, doubtShare } from './whisper.js?v=903';
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, tickNow } from '../ai/mind.js';
import { childrenOf, nameOf } from './family.js';
import { townFood } from './pantry.js?v=903';
import { factionOf } from './kingdoms.js';
import { findPath } from '../ai/pathfinding.js';
import { AFOOT } from './ford.js';
import { wantsRule } from './own-call.js?v=903';
import { due, freeWay, picks, seated, strongest, turnOf, wayOf } from './polity.js?v=903';
import { rankIn, rankLabel, heirOf, appoint, moveTo, capitalOf, isCapital, kinWord } from './realm.js?v=903';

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
  if (king == null || !real.has(king, 'Health') || freeWay(wayOf(root, village))) return elect(w, village, tick, exclude, root);
  exclude ??= village.rebel ?? null;
  const people = adults(w).filter(e => e !== exclude);
  if (!people.length) return null;
  const best = willing(w, people).reduce((a, b) => (respect(w, b) > respect(w, a) ? b : a)), e = appoint(real, grid, root, village, king, best, exclude), kin = kinWord(real, king, e);
  setLeader(w, village, e, 'gov', root);
  const text = `${w.get(king, 'Sex')?.sex === 'F' || real.get(king, 'Sex')?.sex === 'F' ? 'La' : 'El'} ${rankLabel(real, king)} ${nameOf(real, king)} nombró ${rankLabel(real, e, 'gov')} de ${factionOf(village).name} a ${kin ? `${kin}, ` : ''}${nameOf(real, e)}`;
  log(village, tick, text); log(cap, tick, text);
  return e;
}
// Cuánto lo quiere al frente. Entra lo que sabe de él, si es de los suyos, cómo se llevan y, si ya los guía, cómo le va a quien vota.
function likes(w, o, c, village, tick) {
  const now = village.leader === c && c !== o ? (w.get(o, 'Needs').hunger < 0.35 ? -8 : 2) - 14 * (0.55 - Math.min(0.55, village.approval ?? 0.6)) : 0;
  return respect(w, c) + (kin(w, o, c) ? 15 : 0) + (c === o ? 5 : 0) + 22 * esteem(w, o, c) - 25 * wary(w, o, c, tick).k + 10 * opinion(w, o, c) + now;   // y al que hizo una hazaña, si se enteró (renown.js)
}
function elect(w, village, tick, exclude = null, root = null) {
  const people = adults(w).filter(e => e !== exclude);
  if (!people.length) return null;
  const votes = new Map(), P0 = village.polity, other = people.filter(e => e !== P0?.king), runs = willing(w, other.length ? other : people);   // el rey que no gobierna no se presenta
  for (const voter of people) {
    let best = null, bs = -Infinity;
    for (const c of runs) {
      const s = likes(w, voter, c, village, tick);
      if (s > bs) { bs = s; best = c; }
    }
    votes.set(best, (votes.get(best) ?? 0) + 1);
  }
  let [[winner, n], second] = [...votes].sort((a, b) => b[1] - a[1] || respect(w, b[0]) - respect(w, a[0]));
  if (second && n * 2 <= people.length) {                                  // nadie juntó a la mitad (cada uno quería a los suyos): se vuelve a votar entre los dos primeros
    const like = (o, c) => likes(w, o, c, village, tick), a = winner, b = second[0], forA = people.filter(o => like(o, a) >= like(o, b)).length;
    [winner, n] = forA * 2 >= people.length ? [a, forA] : [b, people.length - forA];
  }
  const P = village.polity, F = w.get(winner, 'Sex').sex === 'F', votes_ = `con ${n} de ${people.length} votos`; if (P) P.votedAt = tick;
  const all = new Map(runs.map(c => [c, people.reduce((s, o) => s + likes(w, o, c, village, tick), 0)])), Q = picks(w, P, runs, [...runs].sort((a, b) => all.get(b) - all.get(a)), tick);
  if (Q?.seats?.length === 1 && other.length > 1) {                        // uno solo no es un consejo: le piden al que más quieren que lo acompañe
    const [e] = other.filter(c => c !== Q.seats[0]).sort((a, b) => people.reduce((s, o) => s + likes(w, o, b, village, tick) - likes(w, o, a, village, tick), 0) || a - b); Q.seats.push(e); Q.text += `, y le pidieron a ${nameOf(w, e)} que ${w.get(Q.seats[0], 'Sex').sex === 'F' ? 'la' : 'lo'} acompañe`;
  }
  if (Q) { const e = Q.lead ?? Q.seats[0]; if (Q.seats) P.seats = Q.seats; log(village, tick, Q.text); if (e !== village.leader) setLeader(w, village, e, rankIn(w, root, village), root); return e; }
  if (P && winner === village.leader) { if (P.k === 'vote' || P.k === 'parl') log(village, tick, `Votaron de nuevo: ${nameOf(w, winner)} sigue al frente ${votes_}`); return winner; }
  const was = village.leader != null && (P?.k === 'vote' || P?.k === 'parl') && w.has(village.leader, 'Person') ? nameOf(w, village.leader) : null;
  setLeader(w, village, winner, rankIn(w, root, village), root);
  if (was) { log(village, tick, `Votaron de nuevo: ${nameOf(w, winner)} le ganó a ${was} ${votes_} y es ahora ${rankLabel(w, winner)}`); return winner; }
  if (people.length === 1 && w.get(winner, 'Leader').rank === 'king' && P?.k === 'crown') log(village, tick, `${nameOf(w, winner)} se coronó ${rankLabel(w, winner)} de ${factionOf(village).name}`);   // vive solo: no hay nadie más que vote
  else log(village, tick, `${nameOf(w, winner)} fue ${F ? 'elegida' : 'elegido'} ${rankLabel(w, winner)} ${votes_} (${temperLabel(w, winner)})`);
  return winner;
}
export { setLeader as seatLeader };                           // quien guía a los que fundan un pueblo queda al mando (settlers.js)
function setLeader(w, village, e, rank = 'leader', root = null) {
  if (village.leader != null) w.remove(village.leader, 'Leader');
  if (e !== village.leader) village.seatAt = tickNow();
  village.leader = e; village.leaderName = e != null ? nameOf(w, e) : null;   // el nombre queda aunque el cuerpo desaparezca
  if (e != null) { w.add(e, 'Leader', { since: 0, rank, pol: wayOf(root, village) ?? 'new' }); const f = w.get(e, 'Family'); village.leaderFamily = f && { mother: f.mother, father: f.father }; }
  village.lowSince = null;
}

// Aprobación objetivo según cómo vive la gente; la real se acerca de a poco.
function targetApproval(w, village, tick) {
  const people = adults(w);
  if (!people.length) return 0.5;
  const store = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  const food = townFood(w, village, store) / people.length;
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
const canCome = (w, grid, v, e) => { if (!grid || !v.center || (w.get(e, 'Home').village ?? 0) === (v.id ?? 0)) return true; const p = w.get(e, 'Position'); return !!findPath(grid, Math.floor(p.x), Math.floor(p.y), v.center[0], v.center[1], { wade: AFOOT, maxNodes: 20000, adjacent: true }); };

// ¿Este quiere sacar a quien los guía? Lo piensa cada uno: cómo le va, cómo se lleva con él y cuánto hace que está. Al que recién llega no le echan la culpa de lo que ya estaba mal:
// con los de verdad también pasa, los primeros meses la gente culpa al anterior (ajps.org/2021/03/04/presidential-approval-and-the-inherited-economy). Hasta la v858 lo decidía un número
// del pueblo, y con hambre cambiaban de guía cada tres días. (Cuánto pesa cada cosa lo decidimos nosotros.)
function fedUp(w, v, e, tick) {
  const L = v.leader; if (e === L) return false; const n = w.get(e, 'Needs'), days = (tick - (seated(v.polity?.k) && v.polity.votedAt || v.seatAt || 0)) / TICKS_PER_DAY;
  return 0.3 + (n.hunger < 0.35 ? 0.35 : n.hunger < 0.55 ? 0.15 : 0) + (w.get(e, 'Home').hut == null ? 0.12 : 0) - 0.55 * opinion(w, e, L) + 0.25 * (mindOf(w, e).bold - 0.5) + 0.4 * doubtOf(w.get(e, 'Brain'), L, tick) + 0.35 * (v.cruel ?? 0) - 0.3 * (v.fear ?? 0)
    + (temperOf(w, L) === 'tirano' ? 0.08 : 0) - (kin(w, e, L) ? 0.35 : 0) - 0.45 * Math.exp(-Math.max(0, days) / 6) > 0.5;
}

export function societySystem(w, village, tick, root = null, grid = null) {
  if (!village || tick % 300) return;
  village.approval ??= 0.6;
  const R = village.recall, P = village.polity, alive = e => e != null && w.has(e, 'Health') && w.has(e, 'Person') && (w.get(e, 'Home')?.village ?? 0) === (village.id ?? 0);
  if (R) {                                                                // cambió la forma de gobernarse (polity.js): se ve quién queda al frente
    village.recall = null;
    if (alive(R.lead)) { if (R.lead !== village.leader) setLeader(w, village, R.lead, rankIn(w, root, village), root); }
    else { if (R.out != null && R.out === village.leader) setLeader(w, village, null); choose(w, grid, root, village, tick, R.out); }
  } else if (due(P, tick)) { if (adults(w).length > 1) elect(w, village, tick, null, root); }
  else if (seated(P?.k)) { const e = turnOf(w, P, tick, alive); if (e != null && e !== village.leader) setLeader(w, village, e, rankIn(w, root, village), root); }
  const leader = village.leader, way = wayOf(root, village), line = !way || way === 'crown';   // line: hereda la familia
  const moved = leader != null && w.has(leader, 'Health') && w.has(leader, 'Person') && (w.get(leader, 'Home')?.village ?? 0) !== (village.id ?? 0);   // se fue a otro pueblo (a heredar la corona)
  if (moved) { village.leader = null; choose(w, grid, root, village, tick); }
  else if (leader != null && !(w.has(leader, 'Health') && w.has(leader, 'Person'))) {             // murió quien mandaba: en la capital hereda su familia si el pueblo lo acepta; en los demás nombra el rey
    const name = village.leaderName ?? nameOf(w, leader), B = w.has(leader, 'Health') && !w.has(leader, 'Carcass') ? w.get(leader, 'Brain') : null, ship = grid?.naveLog?.chief === leader, notDead = !!B || ship, gone = B?.mutant ? `${name} mutó y ya no conoce a los suyos` : B?.mad?.z ? `${name} es un zombie` : ship ? `La nave nodriza se llevó a ${name}` : `Murió ${name}`;   // puede que no haya muerto
    const rank = rankIn(w, root, village), was = { king: '', gov: 'que gobernaba el pueblo', leader: 'el líder' }[rank], real = w.real ?? w;
    let heir = root ? (rank === 'gov' ? null : heirOf(real, root, village, leader)) : childrenOf(w, leader).filter(c => w.has(c, 'Home') && lifeStage(w, c) !== 'young')[0] ?? null;
    if (heir != null && (!line || !canCome(real, grid, village, heir))) heir = null;
    village.leader = null;
    if (heir != null && village.approval >= 0.5) {
      const from = w.get(heir, 'Home').village ?? 0;
      if (from !== (village.id ?? 0)) moveTo(real, village, heir);         // vivía en otro pueblo del reino: vuelve a la capital
      const other = w.get(heir, 'Leader') != null; if (other) w.remove(heir, 'Leader');
      setLeader(w, village, heir, rank, root);
      const kin = childrenOf(w, leader).includes(heir) ? (w.get(heir, 'Sex').sex === 'F' ? 'su hija' : 'su hijo') : w.get(heir, 'Sex').sex === 'F' ? 'su hermana' : 'su hermano';
      log(village, tick, `${gone}; ${kin} ${nameOf(w, heir)} ${rank === 'king' && way === 'crown' ? `hereda la corona y es ${w.get(heir, 'Sex').sex === 'F' ? 'la nueva reina' : 'el nuevo rey'}` : 'hereda el liderazgo'}`);
    }
    else if (way === 'force' && rank !== 'gov') {                         // no hay heredero que valga: queda el más fuerte de los que quieren
      const e = strongest(w, adults(w)); log(village, tick, `${gone}${e != null ? `, y ${nameOf(w, e)} se quedó con el mando: nadie se animó a discutirle` : ''}`); if (e != null) setLeader(w, village, e, rank, root);
    }
    else if (rank !== 'gov' && way && !line) { log(village, tick, `${gone}, que hablaba por todos`.replace('que hablaba por todos', way === 'vote' || way === 'parl' ? 'que los guiaba: vuelven a votar' : way === 'lot' ? 'que los guiaba: sortean de nuevo' : seated(way) ? 'que era del consejo: se fijan de nuevo quiénes quedan' : 'que llevaba la palabra: eligen a otro')); elect(w, village, tick, null, root); }
    else { log(village, tick, rank === 'king' && way === 'crown' ? notDead ? `${gone}, y no hay nadie que herede la corona: la capital vota` : `Murió ${name} sin nadie que heredara la corona: la capital vota` : rank === 'gov' ? notDead ? gone : `${gone}, ${was}` : notDead || !was ? `${gone}; la aldea vota de nuevo` : `${gone}, ${was}; la aldea vota de nuevo`); choose(w, grid, root, village, tick); }
  } else if (leader == null) choose(w, grid, root, village, tick);
  village.approval += (targetApproval(w, village, tick) - village.approval) * 0.25;
  if (village.approval < 0.25) {                                      // descontento: si dura 2 días, revuelta
    village.lowSince ??= tick;
    const people = village.leader != null && tick - village.lowSince >= 2 * TICKS_PER_DAY ? adults(w) : [], out = people.filter(e => fedUp(w, village, e, tick)).length;
    if (people.length && out * 2 <= people.length) village.lowSince += TICKS_PER_DAY / 2;   // están mal, pero la mayoría no le echa la culpa: al otro rato lo vuelven a pensar
    else if (people.length) {
      const old = village.leader, heir = P?.k === 'force' && isCapital(village) ? strongest(w, people.filter(e => e !== old)) : null;
      log(village, tick, `Revuelta: la aldea depuso a ${village.leaderName} (${out} de ${people.length} no aguantaban más)`);
      setLeader(w, village, null);
      if (heir != null) { setLeader(w, village, heir, rankIn(w, root, village), root); log(village, tick, `${nameOf(w, heir)} se quedó con el mando: nadie se animó a discutirle`); }   // donde manda el más fuerte no se vota
      else choose(w, grid, root, village, tick, old);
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
