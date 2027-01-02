// El castillo: la casa de quien guía el pueblo. Se levanta aparte, lejos del campamento, con piedra y a la vista, y solo si lo quieren los que deciden.
// · Quién lo decide: quien manda, si manda uno solo; con un consejo o una asamblea, más de la mitad (deciders, polity.js). Un tirano o un rico lo quieren antes; a una asamblea le cuesta.
// · Quién vive ahí: quien guía, su pareja, sus hijos y sus padres. Cuando cambia quien guía, se muda el que sigue, y el otro vuelve a una casa común si hay cama.
//   Con un rey que no gobierna (parl), el castillo es del rey.
// · Es un Structure más de v.huts ({ kind: 'hut', hall: true }), así dormir, la despensa y la puerta son las de cualquier casa; v.castle guarda cuál es.
// Hasta la v919 el castillo era el mismo campamento, que se convertía solo: las partidas viejas lo conservan en el centro y cuenta como el castillo del pueblo.
import { BUILD, KINDS, placePlan } from './build.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { countOf } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { canHut, overRuin, spacious } from './housing.js';
import { CASTLE, CASTLE_AIR, waterIn } from './dry-land.js';
import { rockIn } from './ground.js';
import { chooseSite } from './townplan.js';
import { deciders, headIn, voiceOf } from './polity.js?v=929';
import { childrenOf, nameOf } from './family.js';
import { factionOf } from './kingdoms.js';

export const CASTLE_BEDS = 6, CASTLE_PEOPLE = 8, CASTLE_HOUSES = 4, CASTLE_STONE = 12;   // la piedra que tiene que haber junta antes de empezar: el resto lo van picando
const say = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text }); if (v.log.length > 30) v.log.shift(); };
// El castillo de un pueblo, o null: el que levantaron aparte, o el del centro de una partida vieja.
export function castleOf(w, v) {
  if (v?.castle != null && w.has(v.castle, 'Structure') && w.get(v.castle, 'Structure').hall) return v.castle;
  return v?.storage != null && w.has(v.storage, 'Structure') && w.get(v.storage, 'Structure').hall ? v.storage : null;
}
export const isCastle = st => st.kind === 'hut' && !!st.hall;             // el que va aparte, con camas
const planned = (grid, v) => grid.planList.some(i => grid.plan[i] === BUILD.CASTLE && grid.planOwner[i] === (v.id ?? 0)) || !!grid.newHuts?.some(i => grid.built[i] === BUILD.CASTLE && grid.planOwner[i] === (v.id ?? 0));

export function makeCastle(w, grid, village, x, y) {
  const e = w.create(), old = village?.castle;
  w.add(e, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(e, 'Structure', { kind: 'hut', hall: true, name: 'Castillo', beds: CASTLE_BEDS, level: 3, owners: [], village: village?.id ?? 0, color: village ? factionOf(village).color : undefined });
  grid.blocked[y * grid.w + x] = 1;
  if (village) { village.huts.push(e); if (old == null || !w.has(old, 'Structure')) village.castle = e; }
  return e;
}

// ---- quién vive ahí ----
// La familia de quien guía, primero él. [] si no hay nadie.
export function courtOf(w, v) {
  const alive = e => e != null && w.has(e, 'Home') && w.has(e, 'Family') && !w.has(e, 'Carcass') && (w.get(e, 'Home').village ?? 0) === (v.id ?? 0), king = v.polity?.k === 'parl' ? v.polity.king : null, L = alive(king) ? king : headIn(v);
  if (!alive(L)) return [];
  const f = w.get(L, 'Family'), mate = alive(f.partner) && w.get(f.partner, 'Family').partner === L ? f.partner : null;
  return [...new Set([L, mate, ...childrenOf(w, L), ...(mate != null ? childrenOf(w, mate) : []), f.mother, f.father].filter(alive))];
}
// Una cama del castillo no es para cualquiera: al contar las que faltan en el pueblo, vale solo la que alguien usa.
export const openBeds = st => (isCastle(st) ? Math.min(st.beds ?? 0, st.owners?.length ?? 0) : st.beds ?? 0);

// ---- ¿lo quieren? ----
const WAY = { crown: 0.2, force: 0.25, rich: 0.25, god: 0.08, parl: 0.1, wise: -0.02, elders: -0.05, council: -0.05, vote: -0.05, lot: -0.12, folk: -0.3 }, TEMPER = { tirano: 0.25, generoso: -0.18, justo: 0 };
export function castleWish(w, v, e, { people = 0, gov = false, k = null, tick = 0 } = {}) {
  const m = mindOf(w, e), hit = tick - (v.raidedAt ?? -1e9) < 10 * TICKS_PER_DAY || (v.threatUntil ?? 0) > tick;
  return 0.3 + 0.35 * (m.bold - 0.5) + 0.15 * (m.active - 0.5) + (WAY[k] ?? 0) + (TEMPER[w.get(e, 'Person')?.temper] ?? 0) + (hit ? 0.12 : 0) + Math.min(0.3, Math.max(0, people - CASTLE_PEOPLE) * 0.015) - (gov ? 0.15 : 0);
}
const WANT = 0.4, AGAIN = 3 * TICKS_PER_DAY;                               // cada cuánto lo vuelven a hablar, si no quisieron
function decide(w, v, tick, people, { gov, k }) {
  const D = deciders(w, v); if (!D.length) return false;
  return D.filter(e => castleWish(w, v, e, { people, gov, k, tick }) > WANT).length * 2 > D.length;
}

// Dónde: aparte del campamento y de las casas, con lugar alrededor, mejor en una loma y nunca con los pies en el agua.
export const castleFits = (grid, x, y) => canHut(grid, x, y, CASTLE) && !waterIn(grid, x, y, CASTLE_AIR) && !rockIn(grid, x, y, CASTLE);
export const castleSite = (grid, v) => [4, 3].reduce((s, r) => s ?? chooseSite(grid, v, 'castle', { fits: (x, y) => castleFits(grid, x, y) && spacious(grid, x, y, false, r) && !overRuin(grid, x, y, 4) }), null);

// Una vez cada tanto: ¿levantan el castillo? w: el mundo visto por la gente de ese pueblo. way: cómo se gobiernan. gov: no es la capital.
export function castleSystem(w, grid, v, tick, { k = null, gov = false } = {}) {
  if (!v || v.race || v.ice || tick % 600 || v.storage == null || !w.has(v.storage, 'Structure')) return;
  if (v.castle != null && !w.has(v.castle, 'Structure')) v.castle = null;
  const plan = planned(grid, v), mine = v.castle != null ? w.get(v.castle, 'Structure') : null, lord = mine ? courtOf(w, v)[0] : null; v.wantCastle = plan;
  if (mine && !v.castleUp) { v.castleUp = 1; say(v, tick, `En ${factionOf(v).name} ya está en pie el castillo`); }
  if (!mine) v.castleUp = v.lord = null;
  else if (lord != null && v.lord !== lord && mine.owners.includes(lord)) { v.lord = lord; say(v, tick, `${nameOf(w, lord)} se mudó al castillo${mine.owners.length > 1 ? ' con su familia' : ''}`); }
  if (v.auto === false || plan || castleOf(w, v) != null || w.get(v.storage, 'Structure').kind === 'stash' || !v.rooted || v.huts.length < CASTLE_HOUSES || (v.castleAt ?? 0) > tick) return;
  let people = 0, out = 0; for (const e of w.query('Person', 'Home')) { if ((w.get(e, 'Home').village ?? 0) !== (v.id ?? 0)) continue; people++; if (lifeStage(w, e) !== 'young' && w.get(e, 'Home').hut == null) out++; }
  if (people < CASTLE_PEOPLE || out > 1 || (v.lowFood ?? 0) > 0) return;    // primero, techo y comida para todos
  const big = grid.planList.filter(i => grid.planOwner[i] === (v.id ?? 0) && KINDS[grid.plan[i]].need > 2); if (big.length > 2 || big.some(i => KINDS[grid.plan[i]].item === 'stone')) return;   // con varias obras a medio hacer, primero terminan esas
  const again = () => { v.castleAt = tick + AGAIN; };
  if (countOf(w.get(v.storage, 'Inventory'), 'stone') < CASTLE_STONE) return;
  if (!decide(w, v, tick, people, { gov, k })) { again(); if (!v.castleNo) { v.castleNo = 1; say(v, tick, `${voiceOf(v)} prefiere no hacer un castillo por ahora: la piedra, para las casas`); } return; }
  const at = castleSite(grid, v); if (!at || !placePlan(grid, at[0], at[1], BUILD.CASTLE, v.id ?? 0)) { again(); return; }
  v.wantCastle = true; v.castleNo = null; const L = headIn(v);
  if (at.why) (v.whys ??= {})[at[1] * grid.w + at[0]] = at.why;
  say(v, tick, `${voiceOf(v)} decidió levantar un castillo${L != null && w.has(L, 'Person') ? ` para ${nameOf(w, L)} y su familia` : ''}${at.why ? `, ${at.why}` : ''}`);
}
