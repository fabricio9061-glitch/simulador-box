// Lo que pide el líder y lo que pasa si le dicen que no. El líder ve qué falta en el pueblo, va hasta alguien y se lo pide (la tarea Command). El otro
// decide solo (answer): pesa si le cae bien, si está cansado o con hambre, si él también ve que hace falta, su carácter y el miedo que haya en el pueblo.
// Si dice que no, el líder reacciona según quién es (react) y se acuerda de cuántas veces le pasó con esa persona (b.hum.defied):
// · el generoso lo entiende; · el justo reta al que siempre se niega y, si sigue, lo pone a votación: el pueblo decide si se tiene que ir;
// · el tirano amenaza la primera vez y a la segunda lo echa o lo condena a muerte (v.sentence).
// Una condena no se cumple sola. El soldado al que se lo encargan puede negarse; el condenado puede rogar, escaparse o pelear (plead); y los que lo quieren
// pueden ponerse adelante (shields). Después el pueblo queda con más miedo (v.fear: obedecen más) y con más bronca (v.cruel: baja la aprobación, y con
// eso viene la revuelta de society.js). Las dos cosas se van pasando con los días.
import { TICKS_PER_DAY } from '../core/time.js';
import { lifeStage } from '../entities/spawn.js';
import { countOf } from '../entities/inventory.js';
import { mindOf, tickNow } from '../ai/mind.js';
import { exiled, wary } from './life.js?v=817';
import { opinion, bond } from './social.js';
import { nameOf } from './family.js';
import { feel } from './feelings.js';
import { rankLabel } from './realm.js?v=817';
import { allVillages, factionOf } from './kingdoms.js';
import { fit, gap, humOf, kin, tally } from './brawl.js?v=817';
import { temperOf } from './society.js?v=817';
import { freeWay } from './polity.js?v=817';
import { banish } from './settlers.js?v=817';
import { refugeSystem } from './refuge.js?v=817';
import { aloneSystem } from './alone.js?v=817';

const TPD = TICKS_PER_DAY, FORGET = 8 * TPD, MIN_KILL = 10, MIN_EXILE = 4;
const first = (w, e) => nameOf(w, e).split(' ')[0], fem = (w, e) => w.get(e, 'Sex')?.sex === 'F';
const log = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const title = (w, L) => `${fem(w, L) ? 'La' : 'El'} ${rankLabel(w, L)} ${nameOf(w, L)}`;
const clip = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const adultsOf = (w, v) => [...w.query('Person', 'Health', 'Home', 'Brain')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && lifeStage(w, e) !== 'young');
export const ASKS = { comida: 'juntar comida', casa: 'levantar casas', lena: 'juntar leña', piedra: 'picar piedra' };
const TASK = { comida: 'gatherer', casa: 'builder', lena: 'logger', piedra: 'miner' };

// ---- el pedido ----
// Qué falta: lo ve el que manda, que tampoco es adivino. El tirano pide aunque no falte nada.
function lacking(w, v, L, people) {
  const inv = w.get(v.storage, 'Inventory'), out = [], homeless = people.filter(e => w.get(e, 'Home').hut == null).length;
  if (v.lowFood) out.push(['comida', 0.4 + v.lowFood * 0.3]);
  if (homeless) out.push(['casa', 0.3 + homeless / people.length * 0.5]);
  if (countOf(inv, 'wood') < 14) out.push(['lena', 0.5]);
  if (temperOf(w, L) === 'tirano') out.push(['piedra', 0.3], ['lena', 0.25]);
  return [...new Set(out.sort((a, b) => b[1] - a[1]).map(q => q[0]))];
}
// En condiciones de ir a hablar: una reina embarazada también manda.
const able = (w, L) => { const h = w.get(L, 'Health'), b = w.get(L, 'Brain'); return !!h && h.hp > h.max * 0.5 && !b.asleep && !b.inside && !w.get(L, 'Mood')?.break; };
// A quién se lo pide: alguien cerca, despierto, que no lo haya prometido ya. { who, what } o null.
export function toCommand(ctx, L) {
  const { w, tick, village: v, clock } = ctx, H = humOf(w.get(L, 'Brain'));
  if (!v || v.leader !== L || w.get(L, 'Leader')?.pol === 'folk' || !w.has(v.storage, 'Inventory') || v.sentence || v.evac || v.trek || v.council || clock.hour < 7 || clock.hour > 18 || tick < (H.cmdAt ?? 0) || !able(w, L)) return null;
  H.cmdAt = tick + 120;
  const people = adultsOf(w, v); if (people.length < 3) return null;
  const needs = lacking(w, v, L, people); if (!needs.length) return null;
  const tyrant = temperOf(w, L) === 'tirano';                             // el tirano vuelve sobre el que ya le dijo que no: quiere ver si se anima otra vez
  for (const what of needs) {                                             // si para lo más urgente ya están todos, pide lo que sigue
    let best = null, bd = 26;
    for (const e of people) {
      const b = w.get(e, 'Brain'), h = humOf(b);
      if (e === L || w.has(e, 'Soldier') || w.has(e, 'Healer') || !fit(w, e) || b.task === TASK[what] || (h.vow && tick < h.vow.until) || tick - (h.order?.at ?? -1e9) < 0.8 * TPD) continue;
      const d = gap(w, L, e) - (b.job?.type === 'Leisure' || b.job?.type === 'Wander' ? 8 : 0) - (tyrant && H.defied?.[e] ? 14 : 0); if (d < bd) { bd = d; best = e; }
    }
    if (best != null) return { who: best, what };
  }
  return null;
}
// ¿Le hace caso? Lo decide él. why: por qué no.
export function answer(w, e, L, v, what) {
  const m = mindOf(w, e), n = w.get(e, 'Needs'), op = opinion(w, e, L), t = temperOf(w, L), fear = (v.fear ?? 0) * (0.35 + m.nervous * 0.6);
  const sees = what === 'comida' ? (v.lowFood ?? 0) * 0.15 : what === 'casa' ? (w.get(e, 'Home').hut == null ? 0.25 : 0) : what === 'lena' ? 0.06 : -0.08;
  const no = [[n.energy < 0.45 ? 0.3 : 0, 'cansado'], [n.hunger < 0.4 ? 0.25 : 0, 'hambre'], [Math.max(0, -op) * 0.8 + (t === 'tirano' ? 0.12 : 0), 'bronca'], [Math.max(0, m.bold - 0.45) * 0.8 + Math.max(0, 0.5 - m.social) * 0.4, 'suya'], [(w.get(e, 'Brain').leave?.w ?? 0) * 0.3, 'irse'], [Math.max(0, 0.5 - m.active) * 0.5, 'vago'], [wary(w, e, L, tickNow()).k * 0.4, 'recuerdo']];
  const s = 0.56 + Math.max(0, op) * 0.4 + sees + fear + (t === 'generoso' ? 0.1 : 0) + (kin(w, e, L) ? 0.1 : 0) - no.reduce((a, q) => a + q[0], 0);
  return { yes: s > 0.5, why: no.sort((a, b) => b[0] - a[0])[0][1] };
}
const WHY = { cansado: f => `estaba ${f ? 'cansada' : 'cansado'}`, hambre: () => 'tenía hambre', bronca: () => 'no lo aguanta', suya: () => 'prefiere hacer la suya', irse: () => 'tiene ganas de irse', vago: () => 'no tenía ganas', recuerdo: () => 'le cuesta confiar en quien manda' };

// Se lo pidió y el otro contestó. Devuelve true si aceptó.
export function commanded(ctx, L, e, what) {
  const { w, grid, tick, village: v } = ctx, A = answer(w, e, L, v, what), H = humOf(w.get(e, 'Brain'));
  H.order = { from: L, name: nameOf(w, L), what, at: tick, yes: A.yes, why: A.why }; tally(grid, A.yes ? 'obedece' : 'desobedece');
  if (A.yes) { H.vow = { what, until: tick + TPD, task: TASK[what], or: null, by: nameOf(w, L) }; bond(w, L, e, 0.05, false); w.get(e, 'Brain').task = TASK[what]; return true; }
  react(ctx, L, e, A.why); return false;
}
// Cómo le cae que le digan que no.
function react(ctx, L, e, why) {
  const { w, tick, village: v, grid } = ctx, H = humOf(w.get(L, 'Brain')), D = (H.defied ??= {}), O = humOf(w.get(e, 'Brain')).order, t = temperOf(w, L), m = mindOf(w, L), F = fem(w, e);
  for (const k of Object.keys(D)) if (tick - D[k].at > FORGET || !w.has(+k, 'Health')) delete D[k];
  const d = (D[e] ??= { n: 0 }); d.n++; d.at = tick;
  const reason = why === 'cansado' || why === 'hambre', people = adultsOf(w, v).length;
  const anger = d.n * 0.3 + { tirano: 0.35, justo: 0, generoso: -0.3 }[t] + (m.bold - 0.5) * 0.4 + (w.get(L, 'Mood')?.stress ?? 0) * 0.3 - opinion(w, L, e) * 0.4 - (reason && t !== 'tirano' ? 0.3 : 0) - (kin(w, L, e) ? 0.4 : 0);
  const sting = (o, s) => { bond(w, L, e, -o, false); bond(w, e, L, -o * 0.8, false); const M = w.get(e, 'Mood'); if (M) M.stress = Math.min(1, M.stress + s); };
  const free = freeWay(w.get(L, 'Leader')?.pol);                          // al que lo pusieron los demás no le alcanza con querer echar a uno: lo tienen que votar
  if (t === 'tirano' && !free) {
    sting(0.18, 0.1); O.said = 'amenaza'; feel(w, L, 'enojo', `${first(w, e)} le dijo que no`, tick, 400);
    if (d.n < 2) return;
    if (d.n >= 2 && anger > 0.9 && people >= MIN_KILL && !kin(w, L, e) && (m.bold > 0.55 || d.n >= 3) && tick - (v.killAt ?? -1e9) > 4 * TPD) return sentence(ctx, L, e, 'kill');
    if (anger > 0.65 && people >= MIN_EXILE) sentence(ctx, L, e, 'exile');
    return;
  }
  if ((t === 'justo' || t === 'tirano') && anger > 0.55) {
    sting(0.07, 0.05); O.said = 'reto';
    if (d.n >= 4 && people >= MIN_EXILE + 1) {                            // no decide solo: lo pone a votación
      const voters = adultsOf(w, v).filter(o => o !== e), out = voters.filter(o => o === L || (!kin(w, o, e) && opinion(w, o, L) - opinion(w, o, e) > 0.25));
      d.n = 2; tally(grid, 'votanEchar');
      if (out.length * 2 > voters.length) { log(v, tick, `El pueblo votó que ${nameOf(w, e)} se tiene que ir, porque nunca quiere ayudar: ${out.length} de ${voters.length}`); sentence(ctx, L, e, 'exile', true); }
      else log(v, tick, `${title(w, L)} quiso echar a ${nameOf(w, e)} por no ayudar nunca, pero el pueblo votó que se quede`);
    }
    return;
  }
  O.said = 'entiende'; if (t === 'generoso') bond(w, e, L, 0.03, false);
}

// ---- la condena ----
function sentence(ctx, L, e, kind, voted = false) {
  const { w, grid, tick, village: v } = ctx, D = humOf(w.get(L, 'Brain')).defied;
  let doer = null; const refused = [];
  const guards = adultsOf(w, v).filter(o => o !== L && o !== e && w.has(o, 'Soldier') && fit(w, o)).sort((a, b) => gap(w, a, e) - gap(w, b, e));
  for (const s of guards.slice(0, 3)) {                                   // el soldado también es dueño de decir que no
    const m = mindOf(w, s), will = 0.4 + opinion(w, s, L) * 0.6 + (v.fear ?? 0) * 0.3 - Math.max(0, opinion(w, s, e)) * 1.2 - (kind === 'kill' ? 0.12 + (m.social - 0.5) * 0.6 : 0) - (temperOf(w, s) === 'generoso' ? 0.25 : 0) - (kin(w, s, e) ? 1 : 0);
    if (will > 0.25) { doer = s; break; }
    refused.push(s); const d = (D[s] ??= { n: 0 }); d.n++; d.at = tick; humOf(w.get(s, 'Brain')).balked = { who: nameOf(w, e), at: tick, kind }; tally(grid, 'soldadoSeNiega');
  }
  if (refused.length) log(v, tick, `${nameOf(w, refused[0])}, que es soldado, no quiso ${kind === 'kill' ? 'lastimar' : 'echar'} a ${nameOf(w, e)}`);
  if (doer == null) { if (kind === 'kill' && mindOf(w, L).bold < 0.45) kind = 'exile'; doer = L; }
  v.sentence = { who: e, by: L, doer, kind, at: tick, voted, name: nameOf(w, e) }; if (kind === 'kill') v.killAt = tick;
  tally(grid, kind === 'kill' ? 'condenaMuerte' : 'condenaDestierro');
  if (!voted) log(v, tick, kind === 'kill' ? `${title(w, L)} condenó a muerte a ${nameOf(w, e)} por desobedecer` : `${title(w, L)} echó del pueblo a ${nameOf(w, e)} por desobedecer`);
}
// El condenado los ve venir y decide qué hacer: 'beg' (ruega), 'run' (se escapa), 'stand' (pelea) o 'go' (agacha la cabeza y se va).
export function plead(w, S) {
  const m = mindOf(w, S.who);
  if (S.kind === 'exile') return m.bold > 0.72 && opinion(w, S.who, S.by) < -0.1 ? 'stand' : 'go';
  if (m.bold > 0.66) return 'stand';
  return m.nervous - m.bold > 0.12 && m.social > 0.4 ? 'beg' : 'run';
}
export const mercy = (w, S) => { const m = mindOf(w, S.by); return opinion(w, S.by, S.who) * 0.6 + (m.social - 0.5) * 0.7 - (m.bold - 0.5) * 0.4 + (temperOf(w, S.by) === 'tirano' ? -0.02 : 0.3) > 0; };
// Los que lo quieren y se animan a ponerse adelante. Hacen falta dos: uno solo no frena a nadie.
export function shields(w, v, S) {
  return adultsOf(w, v).filter(o => o !== S.who && o !== S.doer && o !== S.by && fit(w, o) && gap(w, o, S.who) < 11 && opinion(w, o, S.who) > 0.35
    && mindOf(w, o).bold + (opinion(w, o, S.who) - opinion(w, o, S.by)) * 0.45 + (kin(w, o, S.who) ? 0.25 : 0) - (v.fear ?? 0) * 0.35 > 0.72);
}
// Cómo terminó: 'dead', 'gone' (se fue), 'fled' (se escapó), 'spared' (lo perdonaron), 'stopped' (lo defendieron) o 'beaten' (no pudieron con él).
export function settled(ctx, S, how, extra = []) {
  const { w, grid, tick, village: v } = ctx, L = S.by, out = how === 'gone' || how === 'fled'; if (v.sentence !== S) return;
  v.sentence = null; tally(grid, `condena:${how}`);
  const alive = w.has(S.who, 'Health'), F = w.has(S.who, 'Sex') && fem(w, S.who), ruler = w.has(L, 'Person') ? title(w, L) : 'El líder';
  if (how === 'dead') log(v, tick, `${S.name} murió por orden de ${ruler[0].toLowerCase()}${ruler.slice(1)}`.replace(' de el ', ' del '));
  if (how === 'fled') log(v, tick, `${S.name} se escapó del pueblo antes de que lo agarraran`.replace('lo agarraran', F ? 'la agarraran' : 'lo agarraran'));
  if (how === 'spared') { log(v, tick, `${ruler} perdonó a ${S.name}, que le rogó por su vida`); if (alive) { const H = humOf(w.get(S.who, 'Brain')); H.vow = { what: 'lena', until: tick + 2 * TPD, task: 'logger', or: null, by: nameOf(w, L) }; H.pardon = { by: nameOf(w, L), at: tick }; } }
  if (how === 'stopped') log(v, tick, `${extra.slice(0, 3).map(o => nameOf(w, o)).join(' y ')} se pusieron adelante y no dejaron que ${S.kind === 'kill' ? 'mataran' : 'echaran'} a ${S.name}`);
  if (how === 'beaten') log(v, tick, `${S.name} no se dejó ${S.kind === 'kill' ? 'matar' : 'echar'} y ${ruler[0].toLowerCase()}${ruler.slice(1)} tuvo que aguantárselo`);
  const D = w.get(L, 'Brain')?.hum?.defied; if (D?.[S.who]) D[S.who].n = how === 'spared' ? 1 : 2;
  if (out && alive) (v.banish ??= []).push({ who: S.who, fled: how === 'fled', by: L });
  if (out || how === 'dead') exiled(w, v, S, how, tick);                  // a los suyos no se les va (life.js)
  if (S.voted) return;                                                    // lo decidió el pueblo: nadie le echa la culpa al líder
  const k = how === 'dead' ? 1 : S.kind === 'kill' ? 0.6 : 0.4, weak = how === 'stopped' || how === 'beaten';
  v.fear = clip((v.fear ?? 0) + (weak ? -0.3 : k * 0.55)); v.cruel = clip((v.cruel ?? 0) + k * 0.6);
  for (const o of adultsOf(w, v)) if (o !== L && o !== S.who) {
    const love = opinion(w, o, S.who) + (kin(w, o, S.who) ? 0.5 : 0);
    bond(w, o, L, love < -0.2 ? 0.02 : -(0.06 + Math.max(0, love) * 0.5) * k, false);
    const M = w.get(o, 'Mood'); if (M) M.stress = clip(M.stress + 0.12 * k);
    humOf(w.get(o, 'Brain')).tyranny = { who: S.name, by: L, how, at: tick, F };
  }
}

// Una vez cada tanto: el miedo y la bronca se pasan, las condenas viejas caducan y los echados se van (settlers.js).
export function ordersSystem(w, grid, root, rng, tick) {
  if (tick % 20) return;
  refugeSystem(w, grid, root, tick); aloneSystem(w, grid, root, tick);
  for (const v of allVillages(root)) {
    if (tick % 100 === 0) { v.fear = Math.max(0, (v.fear ?? 0) - 0.1 / 36); v.cruel = Math.max(0, (v.cruel ?? 0) - 0.12 / 36); }
    const S = v.sentence;
    if (S && (!w.has(S.who, 'Health') || !w.has(S.by, 'Health') || v.leader !== S.by || tick - S.at > 0.8 * TPD || (w.get(S.who, 'Home')?.village ?? 0) !== (v.id ?? 0))) v.sentence = null;
    if (v.banish?.length && !v.trek) { const B = v.banish.shift(); if (w.has(B.who, 'Health') && (w.get(B.who, 'Home')?.village ?? 0) === (v.id ?? 0)) { const r = banish(w, grid, root, v, B.who, rng, tick, B.fled); if (!r) log(v, tick, `${nameOf(w, B.who)} no encontró adónde ir y volvió al pueblo`); else if (r === 'wait') log(v, tick, `${nameOf(w, B.who)} no tiene en qué cruzar el mar: por ahora sigue en ${factionOf(v).name}`); } }
  }
}

// ---- las ganas ---- (desde ai/human-mind.js)
export function orderScores(ctx, e, o, job) {                                 // (si está cerrando un trato con uno de afuera, no lo deja plantado para ir a mandar)
  const { w, village: v } = ctx, S = v?.sentence;
  if (S?.doer === e && w.has(S.who, 'Health')) { o.Punish = 1.98; return; }
  if (job === 'Command') { o.Command = 1.95; return; }
  if (v?.leader === e && !w.get(e, 'Brain').host && toCommand(ctx, e)) { humOf(w.get(e, 'Brain')).cmdAt = 0; o.Command = 1.95; }
}

// ---- en palabras ----
export function ordersThought(w, e, tick) {
  const b = w.get(e, 'Brain'), j = b.job, H = b.hum, O = H?.order;
  if (j?.type === 'Command' && j.to != null && w.has(j.to, 'Person')) return j.no ? { tirano: '¿Cómo que no? A mí nadie me dice que no.', justo: 'Tendrá sus motivos, pero acá tenemos que ayudar todos.', generoso: 'Está bien, otro día será.' }[temperOf(w, e)] : `Voy a pedirle a ${first(w, j.to)} que ayude a ${ASKS[j.what]}.`;
  if (j?.type === 'Punish') return j.to != null && w.has(j.to, 'Person') && opinion(w, e, j.to) > 0.1 ? 'No me gusta nada esto, pero me lo mandaron.' : 'Una orden es una orden.';
  if (H?.balked && tick - H.balked.at < 0.6 * TPD) return `Soy soldado, no verdugo. A ${H.balked.who.split(' ')[0]} no le toco un pelo.`;
  if (H?.tyranny && tick - H.tyranny.at < 0.5 * TPD) {
    const q = H.tyranny.who.split(' ')[0], m = mindOf(w, e), dead = H.tyranny.how === 'dead', L = H.tyranny.by;
    if (w.has(L, 'Health') && opinion(w, e, L) > 0.35) return 'Quien manda tendrá sus razones. Mejor no preguntar.';
    if (m.nervous - m.bold > 0.08) return `Hoy fue ${q}. Mañana puedo ser yo: mejor hago caso.`;
    if (m.bold > 0.55) return dead ? `Lo que le hicieron a ${q} no se olvida. Así no se manda a nadie.` : `Con ${q} se pasaron. Alguien tiene que decir basta.`;
    return dead ? `Pobre ${q}. Nadie se merece eso por decir que no.` : `Nadie habla de ${q}, pero todos pensamos lo mismo.`;
  }
  if (O && tick - O.at < 0.3 * TPD) return O.yes ? `${O.name.split(' ')[0]} me pidió ${ASKS[O.what]}. Está bien, voy.` : O.said === 'amenaza' ? `Le dije que no a ${O.name.split(' ')[0]}. No me gustó cómo me miró.` : `Le dije que no a ${O.name.split(' ')[0]}. Yo decido lo que hago.`;
  return '';
}
export function ordersText(w, e, tick) {
  const H = w.get(e, 'Brain')?.hum, out = [], O = H?.order, F = fem(w, e); if (!H) return '';
  if (O && tick - O.at < 3 * TPD) out.push(O.yes ? `${O.name} le pidió ${ASKS[O.what]} y aceptó.` : `Le dijo que no a ${O.name}, que le pidió ${ASKS[O.what]}: ${WHY[O.why](F).replace('no lo aguanta', w.has(O.from, 'Sex') && fem(w, O.from) ? 'no la aguanta' : 'no lo aguanta')}.${{ amenaza: ' Lo amenazaron.', reto: ' Lo retaron.', entiende: ' Lo entendieron.' }[O.said]?.replace(' Lo ', F ? ' La ' : ' Lo ') ?? ''}`);
  const bad = Object.entries(H.defied ?? {}).filter(([o, d]) => w.has(+o, 'Health') && d.n > 0 && tick - d.at < FORGET); if (w.has(e, 'Leader') && bad.length) out.push(`Le dijeron que no: ${bad.slice(0, 3).map(([o, d]) => `${nameOf(w, +o)}${d.n > 1 ? ` (${d.n} veces)` : ''}`).join(', ')}.`);
  if (H.pardon) out.push(`${H.pardon.by} le perdonó la vida.`);
  if (H.balked) out.push(`Se negó a ${H.balked.kind === 'kill' ? 'lastimar' : 'echar'} a ${H.balked.who}, aunque se lo mandaron.`);
  return out.join(' ');
}
