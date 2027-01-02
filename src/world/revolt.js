// Pueblos que se rebelan. Cada pueblo del reino tiene su lealtad al rey (0 a 1), que se mueve de a poco según cómo lo tratan: la
// distancia, cuántos pueblos tiene el rey, cómo se vive, el carácter del rey y si gobierna alguien de su familia. Cada adulto además
// piensa por su cuenta (wantsOut). Con la lealtad por el piso y la mayoría en contra durante un día, el pueblo se separa: color propio,
// rey propio. El rey viejo primero intenta calmarlos; si se van, casi siempre declara la guerra. La capital nunca se rebela.
import { GOOD_FOOD_LIST } from '../data/harvest.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { allVillages, factionOf } from './kingdoms.js';
import { lifeStage } from '../entities/spawn.js';
import { findPath } from '../ai/pathfinding.js';
import { AFOOT } from './ford.js';
import { floatText, burst } from '../core/fx.js';
import { nameOf } from './family.js';
import { temperOf } from './society.js?v=935';
import { doubtOf, doubtShare } from './whisper.js?v=935';
import { tickNow } from '../ai/mind.js';
import { relation, setState } from './diplomacy.js';
import { countOf } from '../entities/inventory.js';
import { foodIn } from '../ai/jobs/villager-jobs.js';
import { capitalOf, foundRealm, isCapital, joinRealm, kinWord, moveTo, rankLabel, realmId, realmName, tieRealms, townsOf } from './realm.js?v=935';

const STEP = 300, YOUNG = 6 * TICKS_PER_DAY, REST = 5 * TICKS_PER_DAY, MIN_ADULTS = 4;
const SHOUTS = ['¡Basta!', '¡Que se vayan!', '¡Queremos ser libres!', '¡Acá mandamos nosotros!'];

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }
function tell(root, vs, tick, text) { for (const v of new Set([...vs, root])) log(v, tick, text); }   // la noticia también llega a la capital del jugador
const adultsOf = (w, v) => [...w.query('Person', 'Health', 'Home')].filter(e => (w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && lifeStage(w, e) !== 'young');
const headcount = (w, towns) => { const ids = new Set(towns.map(t => t.id ?? 0)); let n = 0; for (const e of w.query('Person', 'Health', 'Home')) if (ids.has(w.get(e, 'Home').village ?? 0)) n++; return n; };
const kingOf = (w, cap) => (cap.leader != null && w.has(cap.leader, 'Health') ? cap.leader : null);
const theKing = (w, e) => `${w.get(e, 'Sex')?.sex === 'F' ? 'la' : 'el'} ${rankLabel(w, e, 'king')} ${nameOf(w, e)}`;
const toKing = (w, e) => `A ${theKing(w, e)}`.replace(/^A el /, 'Al ');
const kw = (w, e) => `${w.get(e, 'Sex')?.sex === 'F' ? 'la' : 'el'} ${rankLabel(w, e, 'king')}`, ofKw = (w, e) => `de ${kw(w, e)}`.replace(/^de el /, 'del ');   // rey, presidenta, vocero... (polity.js)
const ruler = (w, root, v) => { const k = kingOf(w, capitalOf(root, v)); return k != null ? kw(w, k) : 'quien manda'; };
const upper = s => s[0].toUpperCase() + s.slice(1);

// Hacia dónde va la lealtad, con sus motivos (de más a menos peso) para la ficha.
export function loyaltyGoal(w, root, v, tick) {
  const cap = capitalOf(root, v), king = kingOf(w, cap), why = [], add = (n, text) => { if (Math.abs(n) >= 0.03) why.push([n, text]); return n; };
  let t = 0.72;
  const d = Math.hypot(v.center[0] - cap.center[0], v.center[1] - cap.center[1]), towns = townsOf(root, realmId(v)).length;
  t += add(-Math.min(0.25, Math.max(0, d - 35) / 180), 'queda lejos de la capital');
  t += add(-Math.min(0.2, Math.max(0, towns - 2) * 0.05), 'el reino tiene muchos pueblos para una sola capital');
  const life = ((v.approval ?? 0.6) - 0.55) * 0.7; t += add(life, life < 0 ? 'se vive mal' : 'se vive bien');
  if (king == null) t += add(-0.1, 'no manda nadie');
  else {
    const temper = temperOf(w, king), F = w.get(king, 'Sex')?.sex === 'F';
    if (temper === 'tirano') t += add(-0.28, `${kw(w, king)} es ${F ? 'una tirana' : 'un tirano'}`);
    else if (temper === 'generoso') t += add(0.1, `${kw(w, king)} es ${F ? 'generosa' : 'generoso'}`);
    if (v.leader != null && kinWord(w, king, v.leader)) t += add(0.15, `gobierna ${kinWord(w, king, v.leader).replace(/^su/, 'un').replace(/^un (hija|hermana)/, 'una $1')} ${ofKw(w, king)}`);
  }
  const doubt = doubtShare(w, adultsOf(w, v), king, tick); if (doubt > 0) t += add(-0.95 * doubt, `muchos desconfían ${ofKw(w, king)}`);   // de boca en boca (whisper.js)
  if (v.calmUntil > tick) t += add(0.25, 'llegó ayuda de la capital');
  if (v.incited != null) t += add(-0.7, `corre la voz de que ${ruler(w, root, v)} no los cuida`);
  return { t: Math.max(0, Math.min(1, t)), why: why.sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])) };
}

// Lo que piensa cada uno: parte de cómo está el pueblo y suma lo suyo. La familia del rey no lo traiciona.
export function wantsOut(w, root, v, e) {
  const cap = capitalOf(root, v), king = kingOf(w, cap), m = w.get(e, 'Genes')?.mind, own = ((e * 0.6180339) % 1 - 0.5) * 0.5;
  if (king != null && kinWord(w, king, e)) return false;
  const s = (v.loyalty ?? 0.7) + own - (w.get(e, 'Needs')?.hunger < 0.3 ? 0.2 : 0) - (w.get(e, 'Mood')?.stress ?? 0) * 0.2 - ((m?.bold ?? 0.5) - 0.5) * 0.2 - doubtOf(w.get(e, 'Brain'), king, tickNow()) * 0.4;
  return s < 0.3;
}
export const loyaltyWord = v => { const l = v.loyalty ?? 0.7; return v.incited != null || l < 0.2 ? 'a punto de rebelarse' : l < 0.35 ? 'muy descontentos' : l < 0.55 ? 'con dudas' : 'fieles a la corona'; };

// El jugador siembra la rebelión: en unas horas el pueblo se levanta, y al rey no le gusta nada.
export function incite(w, root, v, tick) {
  if (!v || isCapital(v)) return { text: 'La capital no se rebela contra su propio rey' };
  const name = factionOf(v).name;
  if (v.incited != null) return { text: `En ${name} ya están por levantarse` };
  if (adultsOf(w, v).length < MIN_ADULTS || w.get(v.storage, 'Structure')?.kind === 'stash') return { text: `${name} es muy chico para arreglarse solo: le hacen falta un campamento y ${MIN_ADULTS} adultos` };
  v.incited = tick; v.loyalty = Math.min(v.loyalty ?? 0.7, 0.12);
  return { ok: true, text: `En ${name} corre la voz: ${ruler(w, root, v)} no los cuida. Se viene una rebelión` };
}

// Lo que hace el rey cuando se entera de las quejas, a lo sumo cada 4 días.
function answer(w, root, v, cap, king, tick) {
  if (v.kingAt != null && tick - v.kingAt < 4 * TICKS_PER_DAY) return;
  v.kingAt = tick;
  const from = w.get(cap.storage, 'Inventory'), to = w.get(v.storage, 'Inventory'), name = factionOf(v).name;
  if (temperOf(w, king) === 'tirano') { tell(root, [v, cap], tick, `${toKing(w, king)} no le gustó que ${name} se queje: no piensa darle nada`); return; }
  if (v.incited != null || !from || !to || foodIn(from) < 30) { tell(root, [v, cap], tick, `${toKing(w, king)} no le gustan los rumores que llegan de ${name}`); return; }
  let left = 12;
  for (const k of ['bread', 'wheat', 'berries', 'fish', 'meat', ...GOOD_FOOD_LIST]) { const n = Math.min(left, countOf(from, k)); if (n > 0) { from.items[k] -= n; to.items[k] = (to.items[k] ?? 0) + n; left -= n; } }
  v.calmUntil = tick + 3 * TICKS_PER_DAY;
  tell(root, [v, cap], tick, `${upper(theKing(w, king))} mandó ${12 - left} de comida a ${name} para que se calmen`);
}

function canWalk(w, grid, e, to) {
  const p = w.get(e, 'Position');
  return !!findPath(grid, Math.floor(p.x), Math.floor(p.y), to[0], to[1], { wade: AFOOT, maxNodes: 12000, adjacent: true });
}

// El pueblo se separa del reino.
export function secede(w, grid, root, v, rng, tick) {
  const cap = capitalOf(root, v), king = kingOf(w, cap), name = factionOf(v).name, people = adultsOf(w, v), out = people.filter(e => wantsOut(w, root, v, e)), gov = v.leader;
  // la familia del rey y algún otro que le sigue fiel se vuelven a la capital, si hay camino
  const stay = people.filter(e => !out.includes(e) && !w.has(e, 'Soldier') && w.get(e, 'Family')?.partner == null);
  const leaving = (gov != null && king != null && kinWord(w, king, gov) ? [gov] : []).concat(stay.filter(e => e !== gov).slice(0, 2)).filter(e => people.length > MIN_ADULTS && cap.center && canWalk(w, grid, e, cap.center));
  for (const e of leaving) {
    if (e === gov) { w.remove(e, 'Leader'); v.leader = null; }
    moveTo(w, cap, e);
  }
  foundRealm(root, v, tick);
  v.sacked = cap.sacked = 0; v.freeAt = cap.lostAt = tick;
  for (const t of allVillages(root)) if (t !== v) for (const [a, b] of [[v, t], [t, v]]) Object.assign(relation(a, b.id ?? 0), { opinion: t === cap ? -0.9 : 0, state: 'neutral', seeded: true, since: tick, peaceAt: null });
  let head = '';
  if (v.leader != null && w.has(v.leader, 'Leader')) { w.get(v.leader, 'Leader').rank = 'king'; head = ` con ${nameOf(w, v.leader)} como ${rankLabel(w, v.leader, 'king')}`; }
  tell(root, [v, cap], tick, `¡Rebelión! ${name} se separó del ${realmName(cap)}${head}: ${out.length} de ${people.length} querían irse`);
  if (leaving.length) tell(root, [cap], tick, `${leaving.map(e => nameOf(w, e)).join(' y ')} ${leaving.length > 1 ? 'dejaron' : 'dejó'} ${name} y ${leaving.length > 1 ? 'volvieron' : 'volvió'} a la capital`);
  for (const e of out) { const p = w.get(e, 'Position'); if (p) { floatText(p.x, p.y - 1, '¡Libertad!', v.faction.color, 'human'); burst(p.x, p.y - 0.4, 'spark'); } }
  if (king != null && temperOf(w, king) === 'generoso' && rng() < 0.4) { relation(v, cap.id ?? 0).opinion = relation(cap, v.id ?? 0).opinion = -0.2; tell(root, [v, cap], tick, `${upper(theKing(w, king))} aceptó que ${name} sea libre: no va a haber guerra`); }
  else { v.brokeFrom = cap.id ?? 0; v.warPop = headcount(w, [v]); cap.warPop = headcount(w, townsOf(root, cap.id ?? 0)); setState(root, v, cap, 'war', tick); if (king != null) tell(root, [cap, v], tick, `${upper(theKing(w, king))} le declaró la guerra a ${name} por rebelarse`); }
  tieRealms(root);
  return { kind: 'revolt', v, cap };
}

// La guerra por la independencia termina: el pueblo vuelve al reino, o el rey lo deja ir.
function settle(w, root, v, tick) {
  const cap = allVillages(root).find(t => (t.id ?? 0) === v.brokeFrom), name = factionOf(v).name;
  if (!cap || !isCapital(cap) || !isCapital(v)) { v.brokeFrom = null; return null; }
  const folk = c => headcount(w, townsOf(root, c.id ?? 0)), mineLeft = folk(v) / (v.warPop || 1), kingLeft = folk(cap) / (cap.warPop || 1);
  if (relation(v, cap.id ?? 0).state !== 'war') { v.brokeFrom = null; tell(root, [v, cap], tick, `El ${realmName(cap)} reconoció que ${name} es un reino libre`); return { kind: 'free', v, cap }; }
  // se rinde quien perdió a uno de cada cuatro o vio su almacén saqueado tres veces; si los dos están igual de mal, el rey los deja ir
  const beaten = (v.sacked ?? 0) >= 3 || mineLeft <= 0.75, kingBeaten = (cap.sacked ?? 0) >= 3 || kingLeft <= 0.75;
  if (beaten && (!kingBeaten || mineLeft < kingLeft)) {
    const mine = townsOf(root, v.id ?? 0);
    if (v.leader != null) { v.rebel = v.leader; w.remove(v.leader, 'Leader'); v.leader = null; }   // el rey nombra a otra persona (society.js): nunca a quien encabezó la rebelión
    v.crowned = false; v.brokeFrom = null;
    for (const t of mine) { joinRealm(root, t, cap); t.raid = null; t.loyalty = 0.5; t.freeAt = tick; }
    for (const t of townsOf(root, cap.id ?? 0)) if (t.raid && mine.some(m => (m.id ?? 0) === t.raid.target)) t.raid = null;
    tieRealms(root);
    tell(root, [v, cap], tick, `${name} se rindió: vuelve a ser del ${realmName(cap)}`);
    return { kind: 'back', v, cap };
  }
  if (kingBeaten) {
    Object.assign(relation(v, cap.id ?? 0), { opinion: -0.3, peaceAt: tick }); Object.assign(relation(cap, v.id ?? 0), { opinion: -0.3, peaceAt: tick });
    setState(root, v, cap, 'neutral', tick); tieRealms(root);
  }
  return null;
}

export function revoltSystem(w, grid, root, rng, tick) {
  if (!root || tick % STEP) return null;
  let news = null;
  for (const v of allVillages(root)) {
    if (v.brokeFrom != null) { news = settle(w, root, v, tick) ?? news; continue; }
    if (isCapital(v) || !v.center || !w.has(v.storage, 'Structure')) continue;
    const { t, why } = loyaltyGoal(w, root, v, tick), cap = capitalOf(root, v), king = kingOf(w, cap), name = factionOf(v).name;
    v.loyalty = v.loyalty == null ? 0.7 : v.loyalty + (t - v.loyalty) * 0.05;
    v.loyalWhy = why.slice(0, 3);
    if (v.loyalty > 0.45) v.grumble = false;
    if (v.loyalty >= 0.35 && v.incited == null) { v.unrest = null; continue; }
    if (!v.grumble) { v.grumble = true; const bad = why.find(q => q[0] < 0); tell(root, [v, cap], tick, `En ${name} hablan mal ${ruler(w, root, v) === 'la reina' ? 'de la reina' : 'del rey'}${bad ? `: ${bad[1]}` : ''}`); }
    if (king != null) answer(w, root, v, cap, king, tick);
    const people = adultsOf(w, v), out = people.filter(e => wantsOut(w, root, v, e));
    for (const e of out) if (rng() < 0.25) { const p = w.get(e, 'Position'); if (p && !w.get(e, 'Brain')?.asleep) floatText(p.x, p.y - 1, SHOUTS[Math.floor(rng() * SHOUTS.length)], '#ffb08a', 'human'); }
    if (v.incited != null) { if (tick - v.incited >= 900) news = people.length >= MIN_ADULTS ? secede(w, grid, root, v, rng, tick) : (v.incited = null, news); continue; }
    if (v.loyalty >= 0.25 || people.length < MIN_ADULTS || out.length * 2 <= people.length) { v.unrest = null; continue; }
    const early = [v.founded, v.freeAt].some(a => a != null && tick - a < YOUNG) || (cap.lostAt != null && tick - cap.lostAt < REST);   // recién fundado, recién vuelto o justo después de otra rebelión: aguantan
    if (early) continue;
    v.unrest ??= tick;
    if (tick - v.unrest >= TICKS_PER_DAY) news = secede(w, grid, root, v, rng, tick);
  }
  return news;
}
