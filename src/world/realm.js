// El reino: un rey y varios pueblos. El primer pueblo es la capital; los que se fundan después son del mismo reino, con su nombre y el
// color de la capital. Quien manda en la capital es el rey o la reina; en los demás pueblos manda un gobernador que nombra el rey.
// village.realm es el id de la capital. Está suelto por pueblo a propósito: un pueblo puede cambiar de reino o quedarse solo.
import { TICKS_PER_DAY } from '../core/time.js';
import { allVillages, factionOf } from './kingdoms.js';
import { lifeStage } from '../entities/spawn.js';
import { assignHome } from './village.js';
import { childrenOf, nameOf } from './family.js';
import { findPath } from '../ai/pathfinding.js';

export const realmId = v => v?.realm ?? v?.id ?? 0;
export const sameRealm = (a, b) => realmId(a) === realmId(b);
export const isCapital = v => realmId(v) === (v?.id ?? 0);
export const townsOf = (root, id) => allVillages(root).filter(v => realmId(v) === id);
export const capitalOf = (root, v) => allVillages(root).find(t => (t.id ?? 0) === realmId(v)) ?? v;
export const capitalsOf = root => allVillages(root).filter(isCapital);
export const realmName = cap => `Reino de ${factionOf(cap).name}`;

// Qué es quien manda en un pueblo: 'king' en la capital cuando ya hay ayuntamiento o un segundo pueblo; 'gov' en los demás; antes, 'leader'.
export function rankIn(w, root, v) {
  if (!root) return 'leader';
  if (!isCapital(v)) return 'gov';
  return v.crowned || townsOf(root, v.id ?? 0).length > 1 || w.get(v.storage, 'Structure')?.hall ? 'king' : 'leader';
}
export const RANK = { king: ['rey', 'reina'], gov: ['gobernador', 'gobernadora'], leader: ['líder', 'líder'] };
export const rankLabel = (w, e, rank = w.get(e, 'Leader')?.rank ?? 'leader') => RANK[rank][w.get(e, 'Sex')?.sex === 'F' ? 1 : 0];

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }

// Un pueblo pasa a ser de un reino: toma su color y queda en paz con los demás pueblos de ese reino.
export function joinRealm(root, v, cap) {
  v.realm = cap.id ?? 0;
  v.faction = { name: factionOf(v).name, color: factionOf(cap).color };
  tieRealms(root);
}

// Dentro de un reino no hay guerras, y hacia afuera todos sus pueblos siguen lo que pasa entre las capitales.
export function tieRealms(root) {
  const towns = allVillages(root), set = (a, b, r) => { (a.relations ??= {})[b.id ?? 0] = { ...a.relations[b.id ?? 0], ...r }; };
  for (const a of towns) for (const b of towns) {
    if (a === b) continue;
    if (sameRealm(a, b)) { set(a, b, { opinion: Math.max(0.8, a.relations?.[b.id ?? 0]?.opinion ?? 0), state: 'ally', seeded: true, since: a.relations?.[b.id ?? 0]?.since ?? 0 }); continue; }
    if (isCapital(a) && isCapital(b)) continue;
    const r = capitalOf(root, a).relations?.[realmId(b)];
    if (r) set(a, b, r);
  }
}

// Partidas de antes de los reinos: los pueblos que puso el jugador y están en paz pasan a ser del primero, y las colonias, de su madre.
export function setRealms(root) {
  for (const v of allVillages(root)) {
    if (v.realm != null) continue;
    const mother = v.mother != null ? allVillages(root).find(t => (t.id ?? 0) === v.mother) : null;
    if (v === root) v.realm = v.id ?? 0;
    else if (mother) joinRealm(root, v, capitalOf(root, mother));
    else if (root.godStart != null && root.relations?.[v.id]?.state === 'ally') joinRealm(root, v, root);
    else v.realm = v.id ?? 0;
  }
  tieRealms(root);
}

// Se muda a otro pueblo del reino: deja su cama y se lleva lo que tiene encima.
export function moveTo(w, village, e) {
  const h = w.get(e, 'Home'), st = h?.hut != null && w.get(h.hut, 'Structure'), inv = w.get(e, 'Inventory');
  if (st) st.owners = st.owners.filter(o => o !== e);
  w.remove(e, 'Home');
  assignHome(w, village, e);
  if (inv) w.add(e, 'Inventory', inv);
}

const grown = (w, e) => w.has(e, 'Home') && w.has(e, 'Health') && lifeStage(w, e) !== 'young';
const byAge = w => (a, b) => w.get(b, 'Age').ticks - w.get(a, 'Age').ticks;
// Quién hereda: el hijo o la hija mayor y, si no hay, un hermano. Puede vivir en otro pueblo del reino: vuelve a la capital.
export function heirOf(w, root, v, dead) {
  const mine = new Set(townsOf(root, realmId(v)).map(t => t.id ?? 0)), ok = e => grown(w, e) && mine.has(w.get(e, 'Home').village ?? 0);
  const kids = childrenOf(w, dead).filter(ok).sort(byAge(w));
  if (kids.length) return kids[0];
  const f = w.get(dead, 'Family') ?? v.leaderFamily;
  return f?.mother == null ? null : childrenOf(w, f.mother).filter(e => e !== dead && ok(e)).sort(byAge(w))[0] ?? null;
}

// El rey nombra a quien gobierna un pueblo: primero alguien de su familia que viva ahí; si no, un hijo soltero que se anime a mudarse
// (y pueda llegar caminando); si no, la persona más respetada del pueblo.
export function appoint(w, grid, root, v, king, best, exclude = null) {
  const here = e => (w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0), f = w.get(king, 'Family') ?? {};
  const family = [...childrenOf(w, king), ...(f.mother != null ? childrenOf(w, f.mother) : [])].filter(e => e !== king && e !== exclude && grown(w, e));
  const local = family.filter(here).sort(byAge(w))[0];
  if (local != null) return local;
  const single = family.filter(e => w.get(e, 'Family').partner == null && !w.has(e, 'Leader') && !w.has(e, 'Soldier') && !w.has(e, 'Sick') && !childrenOf(w, e).length && (w.get(e, 'Home').village ?? 0) === realmId(v)).sort(byAge(w))[0];
  if (single != null && v.center) {
    const p = w.get(single, 'Position');
    if (findPath(grid, Math.floor(p.x), Math.floor(p.y), v.center[0], v.center[1], { maxNodes: 12000, adjacent: true })) { moveTo(w, v, single); return single; }
  }
  return best;
}

export function kinWord(w, king, e) {
  const F = w.get(e, 'Sex')?.sex === 'F', a = w.get(king, 'Family') ?? {}, b = w.get(e, 'Family') ?? {};
  if (b.mother === king || b.father === king) return F ? 'su hija' : 'su hijo';
  if (a.mother != null && a.mother === b.mother) return F ? 'su hermana' : 'su hermano';
  return '';
}

// Cuando la capital ya da para reino, quien mandaba se corona. El rango queda en la persona para el dibujo y la ficha.
export function crownSystem(w, root, tick) {
  for (const v of allVillages(root)) {
    const L = v.leader != null && w.get(v.leader, 'Leader');
    if (!L) continue;
    const rank = rankIn(w, root, v);
    if (rank === L.rank) continue;
    const had = L.rank; L.rank = rank;
    if (rank === 'king' && !v.crowned) { v.crowned = true; log(v, tick, `${nameOf(w, v.leader)} se coronó ${rankLabel(w, v.leader)}: nace el ${realmName(v)}`); }
    else if (rank === 'gov' && had != null && had !== 'gov') log(v, tick, `${nameOf(w, v.leader)} gobierna ${factionOf(v).name} en nombre del ${realmName(capitalOf(root, v))}`);
  }
}
