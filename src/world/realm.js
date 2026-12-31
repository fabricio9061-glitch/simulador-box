// El reino: un rey y sus pueblos. La gente que se instala lejos de todos no conoce a ningún rey: funda su propio reino, con su nombre,
// su color y su corona (foundRealm). Son del mismo reino los pueblos que nacen de él (las colonias) y los que se rinden en una guerra. Quien manda en la capital es el rey o la reina; en los demás pueblos manda un gobernador que nombra el rey.
// village.realm es el id de la capital. Está suelto por pueblo a propósito: un pueblo puede cambiar de reino o quedarse solo.
import { TICKS_PER_DAY } from '../core/time.js';
import { allVillages, factionOf } from './kingdoms.js';
import { lifeStage } from '../entities/spawn.js';
import { assignHome } from './village.js';
import { childrenOf, nameOf } from './family.js';
import { findPath } from '../ai/pathfinding.js';
import { mindOf } from '../ai/mind.js';
import { wantsRule } from './own-call.js?v=817';
import { WAYS } from './polity.js?v=817';

export const realmId = v => v?.realm ?? v?.id ?? 0;
export const sameRealm = (a, b) => realmId(a) === realmId(b);
export const isCapital = v => realmId(v) === (v?.id ?? 0);
export const townsOf = (root, id) => allVillages(root).filter(v => realmId(v) === id);
export const capitalOf = (root, v) => allVillages(root).find(t => (t.id ?? 0) === realmId(v)) ?? v;
export const capitalsOf = root => allVillages(root).filter(isCapital);
// Cómo se llama el reino de cada raza. Van todos en masculino: hay textos que dicen «el» y «del» adelante.
const REALM = { orc: 'Clan', dwarf: 'Salón', elf: 'Bosque', alien: 'Pueblo', neander: 'Grupo' };
export const realmName = cap => `${REALM[cap.race] ?? WAYS[cap.polity?.k]?.realm ?? (cap.crowned && cap.polity !== undefined ? 'Pueblo' : 'Reino')} de ${factionOf(cap).name}`;

// Qué es quien manda en un pueblo: 'king' en la capital cuando ya hay ayuntamiento u otro pueblo en el mapa; 'gov' en los demás; antes, 'leader'.
export function rankIn(w, root, v) {
  if (!root) return 'leader';
  if (!isCapital(v)) return 'gov';
  return v.crowned || v.polity?.k === 'crown' || allVillages(root).length > 1 || w.get(v.storage, 'Structure')?.hall ? 'king' : 'leader';
}
export const RANK = { king: ['rey', 'reina'], gov: ['gobernador', 'gobernadora'], leader: ['líder', 'líder'] };
// Con qué nombre se lo llama: depende de cómo se gobiernan (polity.js). Mientras no lo decidieron, es quien los guía y nada más.
export const rankLabel = (w, e, rank = w.get(e, 'Leader')?.rank ?? 'leader') => {
  const p = w.get(e, 'Leader')?.pol, F = w.get(e, 'Sex')?.sex === 'F' ? 1 : 0;
  return (rank === 'gov' || !p || p === 'crown' ? RANK[rank] : p === 'new' ? RANK.leader : WAYS[p].title)[F];
};

function log(v, tick, text) { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); }

// Nombres de los pueblos que se fundan (el primero es Valdoro).
export const TOWN_NAMES = ['Brisaclara', 'Sauceda', 'Altamira', 'Robledal', 'Fuentesol', 'Lomaverde', 'Villacorza', 'Peñaroja', 'Valleluz', 'Arroyuelo', 'Montenegro', 'Riosanto',
  'Campoalegre', 'Piedralba', 'Vallehondo', 'Aguamansa', 'Trigales', 'Nogalera', 'Cerroviejo', 'Marisma', 'Dosríos', 'Espinar', 'Lunaria', 'Zarzal', 'Olmeda', 'Calderas', 'Ventisca', 'Juncal'];
// 24 colores que no se confunden ni en la ropa ni en la frontera (con el rojo de Valdoro). El reino nuevo toma, de los libres, el más distinto a los
// que ya están; si no queda ninguno libre, repite el del reino que le queda más lejos en el mapa.
export const COLORS = ['#c4473d', '#3d7bd9', '#8a4fd0', '#3f9a5a', '#e08a2e', '#2fa6a0', '#d65fa0', '#7a5a3a', '#e6c53c', '#5a6b86', '#a8c94a', '#27348b',
  '#8fd8ee', '#64285f', '#b9a5ee', '#1f5a3a', '#8c1f35', '#efe4c4', '#2c2f3a', '#f29b8e', '#b52c93', '#7fe0b0', '#77802c', '#a9adb5'];
const GRASSY = ['#3f9a5a', '#1f5a3a', '#77802c', '#a8c94a'];                // de lejos se pierden en el pasto y el bosque: quedan para el final
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const unlike = (a, b) => { const [r, g, l] = rgb(a), [s, h, m] = rgb(b), t = (r + s) / 512; return Math.sqrt((2 + t) * (r - s) ** 2 + 4 * (g - h) ** 2 + (3 - t) * (l - m) ** 2); };   // distancia a ojo (redmean)
function freshColor(root, v) {
  const others = allVillages(root).filter(t => t !== v), used = new Set(others.map(t => factionOf(t).color)), left = COLORS.filter(c => !used.has(c)), bright = left.filter(c => !GRASSY.includes(c)), free = bright.length ? bright : left;
  const best = (list, f) => list.reduce((a, b) => (f(b) > f(a) ? b : a));
  if (free.length) return best(free, c => Math.min(...[...used].map(u => unlike(c, u))));
  const far = c => Math.min(...others.filter(t => factionOf(t).color === c).map(t => (t.center && v.center ? Math.hypot(t.center[0] - v.center[0], t.center[1] - v.center[1]) : 0)));
  return best(COLORS, far);
}
// Un pueblo que no le debe nada a nadie es un reino aparte: él es la capital, con un color que nadie usa. A los demás todavía no los conoce.
export function foundRealm(root, v, tick) {
  v.realm = v.id ?? 0; v.crowned = true; v.polity = null; v.polDay = null;   // cómo se van a gobernar lo hablan ellos (polity.js)
  v.mother = null; v.raid = null;
  v.faction = { name: factionOf(v).name, color: freshColor(root, v) };
  v.incited = v.unrest = v.calmUntil = v.kingAt = v.loyalty = null;
  for (const t of allVillages(root)) if (t !== v) for (const [a, b] of [[v, t], [t, v]]) (a.relations ??= {})[b.id ?? 0] = { opinion: 0, state: 'neutral', since: tick };
}

// Entre la v267 y la v295 todo pueblo que ponía el jugador quedaba bajo el rey del más cercano, aunque fueran desconocidos. Al abrir una de
// esas partidas (una sola vez) cada uno pasa a ser su propio reino, salvo que gobierne alguien de la familia del rey o ya se haya rendido en una guerra.
export function freeStrangers(w, root, tick) {
  if (root.strangersFree) return [];
  root.strangersFree = true;
  if (root.godStart == null) return [];
  const free = allVillages(root).filter(v => {
    const king = capitalOf(root, v).leader;
    return !isCapital(v) && v.mother == null && v.freeAt == null && !(king != null && v.leader != null && w.has(king, 'Family') && w.has(v.leader, 'Family') && kinWord(w, king, v.leader));
  });
  for (const v of free) {
    foundRealm(root, v, tick);
    if (v.leader != null && w.has(v.leader, 'Leader')) w.get(v.leader, 'Leader').rank = 'king';
    for (const t of new Set([v, root])) log(t, tick, `${factionOf(v).name} es ahora un reino aparte, con su propia corona`);
  }
  if (free.length) tieRealms(root);
  return free;
}

// Un pueblo pasa a ser de un reino: toma su color y queda en paz con los demás pueblos de ese reino.
export function joinRealm(root, v, cap) {
  v.realm = cap.id ?? 0; v.polity = null;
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
  const first = kids.find(e => wantsRule(w, e)); if (first != null) return first;                       // el que no quiere mandar deja pasar al que sigue (own-call.js)
  const f = w.get(dead, 'Family') ?? v.leaderFamily;
  return f?.mother == null ? null : childrenOf(w, f.mother).filter(e => e !== dead && ok(e) && wantsRule(w, e)).sort(byAge(w))[0] ?? null;
}

// El rey nombra a quien gobierna un pueblo: primero alguien de su familia que viva ahí; si no, un hijo soltero que se anime a mudarse
// (y pueda llegar caminando); si no, la persona más respetada del pueblo.
export function appoint(w, grid, root, v, king, best, exclude = null) {
  const here = e => (w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0), f = w.get(king, 'Family') ?? {};
  const family = [...childrenOf(w, king), ...(f.mother != null ? childrenOf(w, f.mother) : [])].filter(e => e !== king && e !== exclude && grown(w, e) && wantsRule(w, e));
  const local = family.filter(here).sort(byAge(w))[0];
  if (local != null) return local;
  const single = family.filter(e => w.get(e, 'Family').partner == null && !w.has(e, 'Leader') && !w.has(e, 'Soldier') && !w.has(e, 'Sick') && !childrenOf(w, e).length && (w.get(e, 'Home').village ?? 0) === realmId(v) && mindOf(w, e).curious + mindOf(w, e).bold > 0.9).sort(byAge(w))[0];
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
    if (rank === 'king' && !v.crowned) { v.crowned = true; if (L.pol === 'crown') log(v, tick, `${nameOf(w, v.leader)} se coronó ${rankLabel(w, v.leader)}: nace el ${realmName(v)}`); }
    else if (rank === 'gov' && had != null && had !== 'gov') log(v, tick, `${nameOf(w, v.leader)} gobierna ${factionOf(v).name} en nombre del ${realmName(capitalOf(root, v))}`);
  }
}
