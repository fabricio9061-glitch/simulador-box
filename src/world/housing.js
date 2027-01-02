import { finishSteps } from '../core/slices.js';
import { upgradeOf, BRICK_HOUSE } from './pottery.js';
import { GOOD_FOOD_LIST } from '../data/harvest.js';
import { BUILD, placePlan, bigKind } from './build.js';
import { FARM, fieldOwner } from './farm.js';
import { canSettle } from './ground.js';
import { HOUSE_ART, PITCH, besides, roomToBuild, taken } from './build-room.js?v=952';
import { chooseSite } from './townplan.js';
import { bond, opinion } from './social.js';
import { besideMate, frail, gives, mateHere, tellGave, tellLeft, tellRoom, welcomes } from './make-room.js?v=952';
import { nameOf, withKin } from './family.js';
import { parentsIn, wantsOut } from './home-room.js?v=952';
import { factionOf } from './kingdoms.js';
import { lifeStage } from '../entities/spawn.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { landSite, startGrab } from './encroach.js?v=952';
import { raiseWorks } from './raise-works.js?v=952';
import { courtOf, isCastle, openBeds } from './castle.js?v=952';
import { agreed } from './plea.js?v=952';

// Viviendas: cuando faltan camas, la aldea traza el plano de una choza nueva y los aldeanos la levantan.
export const BEDS_PER_HUT = 2;
// Niveles de vivienda: cada mejora pide más material y da más camas.
export const LEVELS = {
  1: { name: 'Choza', beds: 2, cost: { wood: 6 }, ticks: 240 },     // (esto lo paga el campamento: una familia la levanta de cero, build.js)
  2: { name: 'Casa de madera', beds: 3, cost: { wood: 8 }, ticks: 300 },
  3: { name: 'Casa de piedra', beds: 4, cost: { stone: 6, wood: 2 }, ticks: 450 },
};
// El campamento crece igual que una casa: carpa, choza, cabaña de madera y casa de piedra (lo pidió el dueño el 2 ene). Sin `level` es la carpa.
const CAMP_NEWS = { 1: 'Cambiaron la carpa del campamento por una choza', 2: 'El campamento ya es una cabaña de madera', 3: 'El campamento ya es una casa de piedra' };
const campReady = (v, lv, adults) => (lv === 0 ? v.huts.length >= 2 : lv === 1 ? v.huts.length >= 3 && adults >= 5 : v.huts.length >= 5 && adults >= 8);
// Material que todavía falta para la mejora en curso.
export function upgradeMissing(st) {
  const up = st.upgrade, out = {};
  if (!up) return out;
  for (const [k, n] of Object.entries(upgradeOf(st).cost)) if (n - (up.have[k] ?? 0) > 0) out[k] = n - (up.have[k] ?? 0);
  return out;
}
export function finishUpgrade(w, grid, village, hut, tick = grid.tickNow ?? 0) {
  const st = w.get(hut, 'Structure'), lv = upgradeOf(st), camp = st.kind === 'camp';
  if (camp) (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: CAMP_NEWS[st.upgrade.to] });
  if (st.upgrade.brick) st.brick = 1;
  st.level = st.upgrade.to; st.beds = lv.beds; st.name = lv.name;
  if (st.kind === 'camp') { st.name = `${lv.name.replace(/^Casa de madera$/, 'Cabaña')} del campamento`; grid.buildVersion++; }   // sigue siendo el depósito de todos; la fogata pasa al costado (camp-fire.js)
  delete st.upgrade; village.upgrading = null; village.upgradeNeed = null; village.upgradeBy = null;
}

// Una choza necesita su casilla y las 8 vecinas libres, y no pegarse a otra obra de choza.
// box: lo que tapa su dibujo, si no es una casa. row: es una casa de la gente, que puede ir pegada a otra (build-room.js).
export function canHut(grid, x, y, box = HOUSE_ART, row = false, space = null) {
  if (!canSettle(grid, x, y)) return false;                          // al lado de la cueva de un oso, sobre un hormiguero, en un lago seco... no
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const tx = x + dx, ty = y + dy;
    if (!grid.inside(tx, ty) || !grid.terrainPassable(tx, ty)) return false;
    const i = ty * grid.w + tx;
    if (grid.blocked[i] || grid.built[i] || grid.farm[i] !== FARM.NONE) return false;
    if (grid.plan[i] && (dx || dy)) return false;
  }
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++)
    if (grid.inside(x + dx, y + dy) && bigKind(grid.plan[(y + dy) * grid.w + x + dx])) return false;
  return roomToBuild(grid, x, y, box, grid._cw, row, space);
}

// La aldea deja aire entre sus edificios: ningún otro edificio ni obra grande a menos de 4 casillas,
// así queda lugar para caminos y el pueblo no se ve amontonado. Las casas sí van pegadas a las de su hilera (row).
const SPREAD = 4;
export function spacious(grid, x, y, row = false, r = SPREAD, space) {
  const at = row ? besides(grid, x, y, grid._cw, space) : null;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (!grid.inside(x + dx, y + dy)) continue;
    const i = (y + dy) * grid.w + x + dx;
    if (!dy && ((dx === -PITCH && at?.l) || (dx === PITCH && at?.r))) continue;
    if (grid.blocked[i] || bigKind(grid.plan[i]) || (grid.pen?.[i] ?? -1) >= 0 || grid.plan[i] === BUILD.FENCE || grid.built[i] === BUILD.FENCE) return false;   // tampoco dentro de un corral
  }
  return true;
}
// Dónde va un edificio nuevo: lo piensa townplan.js según para qué es. Devuelve [x, y] (con .why, el motivo) o null.
export const overRuin = (grid, x, y, r = 3) => (grid.saveSpots ?? []).some(q => Math.abs(q[0] - x) < r && Math.abs(q[1] - y) < r);   // ahí hay algo que se puede arreglar (ruins.js)
export function hutSite(...args) { return finishSteps(hutSite.parts(...args)); }
hutSite.parts = function* (grid, village, kind = 'hut', terrain = {}, snug = false) {
  const row = kind === 'hut', space = taken(grid);
  // El segundo plano ya ve el primero. Solo las distancias por el terreno siguen valiendo.
  const find = r => chooseSite.parts(grid, village, kind, { terrain, snug, fits: (x, y) =>
    canHut(grid, x, y, HOUSE_ART, row, space) && spacious(grid, x, y, row, r, space) && !overRuin(grid, x, y) });
  const first = yield* find(SPREAD);
  if (first || row) return first;
  return yield* find(SPREAD - 1);  // si no entra el molino, probar con menos separación
}

// En una isla muy chica ya no queda otro lugar: antes que dormir afuera usan el que se guardaba para el castillo o corren un sendero (v885).
// Hasta la v884 el pueblo se quedaba con dos casas, o con ninguna, y la madera amontonada, sin decir por qué.
function snugSite(w, grid, village, terrain) {
  const st = w.get(village.storage, 'Structure'); if (!st || st.kind !== 'camp' || st.hall) return null;
  const was = st.snug; st.snug = 1; grid.takenAt = null;
  const at = hutSite(grid, village, 'hut', terrain, true);
  if (!at && !was) { delete st.snug; grid.takenAt = null; }
  return at;
}
// No entra ni una más: que se sepa, una vez cada tanto.
function noRoom(village, tick) {
  if ((village.fullAt ?? -1e9) + 8 * TICKS_PER_DAY > tick) return;
  village.fullAt = tick;
  (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: `En ${factionOf(village).name} no queda lugar para otra casa: van a agrandar las que tienen. Con más tierra podrían hacer otras` });
}

export function makeHut(w, grid, village, x, y) {
  const hut = w.create();
  w.add(hut, 'Position', { x: x + 0.5, y: y + 0.5, face: 1 });
  w.add(hut, 'Structure', { kind: 'hut', name: 'Choza', beds: BEDS_PER_HUT, level: 1, owners: [], village: village?.id ?? 0 });
  grid.blocked[y * grid.w + x] = 1;
  village?.huts.push(hut);
  return hut;
}

// Reparte camas. Las camas son para adultos: los niños duermen con su madre.
// Primero, las parejas donde entren los dos; después los solteros, en las camas sueltas. Quien sobra en una choza llena (el último que llegó, y la pareja junta) pasa a una con lugar.
// Con tick (la vuelta de cada 300 pasos) además deciden ellos: si les hacen lugar apretados, si uno deja su cama o si prefieren dormir afuera juntos (make-room.js).
const isAdult = (w, e) => lifeStage(w, e) !== 'young';
const adultsIn = (w, s) => s.owners.filter(o => isAdult(w, o)).length;
function setHut(w, e, hut) {
  const home = w.get(e, 'Home');
  if (home.hut != null && w.has(home.hut, 'Structure')) { const s = w.get(home.hut, 'Structure'); s.owners = s.owners.filter(o => o !== e); }
  home.hut = hut;
  if (hut != null) w.get(hut, 'Structure').owners.push(e);
}
export function rehome(w, village, tick = null, grid = null) {
  const huts = village.huts.filter(h => w.has(h, 'Structure'));
  village.huts = huts;
  const fort = huts.find(h => isCastle(w.get(h, 'Structure'))) ?? null, common = huts.filter(h => !isCastle(w.get(h, 'Structure')));   // las camas del castillo son de la familia de quien guía
  const id = village.id ?? 0, ours = e => (w.get(e, 'Home').village ?? 0) === id;   // solo la gente de este pueblo: w puede ser el mundo entero
  for (const h of huts) { const s = w.get(h, 'Structure'); s.owners = s.owners.filter(o => w.has(o, 'Home') && ours(o)); }
  const homeless = [];
  for (const e of w.query('Home')) {
    if (!ours(e)) continue;
    const home = w.get(e, 'Home'), mom = w.get(e, 'Family')?.mother;
    if (!isAdult(w, e)) {                                            // el niño sigue a su madre
      const mh = mom != null && w.has(mom, 'Home') ? w.get(mom, 'Home').hut : home.hut;
      if (mh !== home.hut && mh != null && w.has(mh, 'Structure')) setHut(w, e, mh);
      continue;
    }
    if (home.hut == null || !w.has(home.hut, 'Structure') || !w.get(home.hut, 'Structure').owners.includes(e)) { home.hut = null; homeless.push(e); }   // o su casa era de otro pueblo (partidas de antes de la v534)
  }
  if (fort != null) moveCourt(w, village, fort, common);
  const free = h => { const s = w.get(h, 'Structure'); return s.beds - adultsIn(w, s); }, hutOf = e => w.get(e, 'Home').hut;
  const snug = () => common.reduce((a, h) => (free(h) > 0 && (a == null || free(h) < free(a)) ? h : a), null);   // la casa donde queda menos lugar: las de dos camas libres son para una pareja
  const goTo = (pair, h) => { if (h == null) return false; for (const e of pair) if (hutOf(e) !== h) setHut(w, e, h); return true; };
  if (fort != null) {                                                 // la pareja de quien guía duerme con él en el castillo aunque esté lleno; el hijo que armó su vida se va con la suya si hay lugar
    const court = courtOf(w, village), king = court[0];
    for (const o of w.get(fort, 'Structure').owners.filter(o => isAdult(w, o))) { const p = mateHere(w, o), h = p != null ? hutOf(p) : null; if (p == null || h === fort) continue; if (o === king) setHut(w, p, fort); else if (common.includes(h) && !court.includes(p)) { if (free(h) > 0) setHut(w, o, h); else if (tick != null) squeeze(w, village, common, o, p, tick); } }
    while (free(fort) < 0) { const o = w.get(fort, 'Structure').owners.filter(o => isAdult(w, o) && o !== king && o !== w.get(king, 'Family')?.partner && !withKin(w, o, fort)).reverse().find(o => mateHere(w, o) == null), h = o != null ? snug() : null; if (h == null) break; setHut(w, o, h); }
  }
  const pairs = [], alone = [], seen = new Set();
  for (const e of homeless) { if (seen.has(e) || hutOf(e) != null) continue; const p = mateHere(w, e); if (p == null) alone.push(e); else { seen.add(p); pairs.push([e, p]); } }
  const apart = pairs.filter(([e, p]) => !(common.includes(hutOf(p)) && free(hutOf(p)) > 0 ? goTo([e], hutOf(p)) : goTo([e, p], common.find(h => free(h) > 1))));
  // Una casa pasada de gente: la pareja nueva de la familia, o la que no es de ahí, se va junta si hay una casa. Al soltero lo pasan a otra cama solo si no vive con los suyos:
  // el hijo que creció se queda con su familia aunque estén apretados (hasta la v927 iba a la primera cama libre, sin preguntarle).
  for (const h of common) for (let n = 0; n < 9 && free(h) < 0; n++) {
    const in_ = w.get(h, 'Structure').owners.filter(o => isAdult(w, o)).reverse(), mateIn = o => { const p = mateHere(w, o); return p != null && in_.includes(p) ? p : null; };
    const duo = in_.find(o => { const p = mateIn(o); return p != null && (parentsIn(w, o, h).length || parentsIn(w, p, h).length || !(withKin(w, o, h) || withKin(w, p, h))); });
    if (duo != null && goTo([duo, mateIn(duo)], common.find(q => free(q) > 1))) continue;
    const one = in_.find(o => mateIn(o) == null && !withKin(w, o, h)), to = one != null ? snug() : null;
    if (to == null) break;
    setHut(w, one, to);
  }
  for (const e of alone) { const h = common.find(h => free(h) > 0 && withKin(w, e, h)) ?? snug(); if (h == null) break; setHut(w, e, h); }   // con los suyos, si hay lugar
  if (tick != null) for (const [e, p] of apart) {                     // no hay una casa para los dos: lo deciden ellos
    if (squeeze(w, village, common, e, p, tick)) continue;
    const h = hutOf(p), bed = snug();
    if (h == null) { const in1 = frail(w, p) && !frail(w, e) ? p : e, o = in1 === e ? p : e; if (bed != null && (frail(w, in1) || besideMate(w, in1, o, null, grid) < 0.4)) setHut(w, in1, bed); }
    else if (h !== fort && gives(w, p, e)) { setHut(w, p, null); setHut(w, e, h); tellGave(w, village, p, e, tick); }
    else if (besideMate(w, p, e, h, grid) > 0.5) { setHut(w, p, null); tellLeft(w, village, p, e, tick); }
    else if (bed != null) setHut(w, e, bed);                          // cada uno con su cama, aunque sea en dos casas
  }
  reunite(w, common, village, tick);
  if (tick != null) leaveNest(w, common, village, tick);
}
// El que creció y quiere su propia casa se va cuando hay una vacía y nadie durmiendo afuera; primero las parejas. Uno por vez, y siempre porque quiere.
function leaveNest(w, huts, village, tick) {
  const empty = huts.find(h => { const s = w.get(h, 'Structure'); return s.beds > 1 && !s.owners.length && !s.igloo && !s.cave; });
  if (empty == null) return;
  for (const e of w.query('Home')) if ((w.get(e, 'Home').village ?? 0) === (village.id ?? 0) && w.get(e, 'Home').hut == null && isAdult(w, e)) return;
  let who = null, best = 0;
  for (const h of huts) for (const e of w.get(h, 'Structure').owners) {
    if (!isAdult(w, e) || !parentsIn(w, e, h).length) continue;
    const p = mateHere(w, e), k = p != null && w.get(p, 'Home').hut !== h ? 0 : wantsOut(w, e, h, p != null) + (p != null ? 0.5 : 0);
    if ((p != null ? k > 0.5 : k > 0) && k > best) { best = k; who = p != null ? [e, p] : [e]; }
  }
  if (!who) return;
  for (const e of who) setHut(w, e, empty);
  const f = w.get(who[0], 'Sex')?.sex === 'F';
  (village.log ??= []).push({ day: Math.floor(tick / TICKS_PER_DAY) + 1, text: who[1] != null ? `${nameOf(w, who[0])} y ${nameOf(w, who[1])} se fueron a vivir a su propia casa` : `${nameOf(w, who[0])} se fue a vivir ${f ? 'sola' : 'solo'}: quería su propia casa` });
}
// Una cama para los dos en la casa de otros, si los de ahí quieren: primero la del que ya tiene casa.
function squeeze(w, village, huts, e, p, tick) {
  const at = [w.get(p, 'Home').hut, w.get(e, 'Home').hut];
  for (const h of [...new Set([...at.filter(h => huts.includes(h)), ...huts])]) {
    const s = w.get(h, 'Structure'), came = [e, p].filter(o => !s.owners.includes(o));
    if (adultsIn(w, s) + came.length > s.beds + (parentsIn(w, e, h).length || parentsIn(w, p, h).length ? 2 : 1) || !welcomes(w, h, [e, p])) continue;
    const hosts = s.owners.filter(o => o !== e && o !== p && isAdult(w, o));
    for (const o of came) { setHut(w, o, h); for (const q of hosts) bond(w, o, q, 0.05, false); }
    if (hosts.length) tellRoom(w, village, hosts, came, came[0] === e ? p : e, tick);
    return true;
  }
  return false;
}
// Quién duerme en el castillo (castle.js). El que ya no es de la familia de quien guía se va cuando hay una cama en otra casa: nadie queda en la calle.
function moveCourt(w, village, fort, common) {
  const s = w.get(fort, 'Structure'), court = courtOf(w, village), free = h => { const q = w.get(h, 'Structure'); return q.beds - adultsIn(w, q); };
  for (const o of s.owners.filter(o => isAdult(w, o) && !court.includes(o))) { const h = common.find(q => free(q) > 0); if (h == null) break; setHut(w, o, h); }
  for (const e of court) {
    if (w.get(e, 'Home').hut === fort || !isAdult(w, e) || (e !== court[0] && free(fort) <= 0)) continue;   // los hijos chicos van con la madre
    const mate = w.get(e, 'Family')?.partner; if (e !== court[0] && mate != null && mate !== court[0] && w.has(mate, 'Home') && !court.includes(mate)) continue;   // un hijo o una madre que ya armó su casa se queda en ella
    setHut(w, e, fort);
  }
}
// La pareja que quedó en casas distintas (las primeras casas se llenan de a uno, a medida que se levantan) se muda junta si se lleva bien:
// a la que tenga una cama libre o cambiándose con alguien que tampoco vive ahí con su pareja. Sin esto, dos de cada tres parejas dormían separadas (v821).
function reunite(w, huts, village, tick) {
  const hutOf = e => { const h = w.has(e, 'Home') ? w.get(e, 'Home').hut : null; return huts.includes(h) ? h : null; };
  for (const h of huts) for (const m of [...w.get(h, 'Structure').owners]) {
    const f = w.get(m, 'Family')?.partner;
    if (w.get(m, 'Sex')?.sex !== 'M' || f == null || w.get(f, 'Family')?.partner !== m || !isAdult(w, m) || !isAdult(w, f)) continue;
    const a = hutOf(m), b = hutOf(f);
    if (a == null || b == null || a === b || opinion(w, m, f) + opinion(w, f, m) < -0.2) continue;
    const fresh = huts.find(h => { const s = w.get(h, 'Structure'); return s.beds > 1 && !s.owners.length; });   // una casa vacía para los dos
    if (fresh != null) { setHut(w, f, fresh); setHut(w, m, fresh); continue; }
    const s = [[f, a, b], [m, b, a]], go = s.find(([, to]) => { const S = w.get(to, 'Structure'); return adultsIn(w, S) < S.beds; });
    if (go) { setHut(w, go[0], go[1]); continue; }
    let met = false;
    for (const [who, to, from] of s) {
      const o = w.get(to, 'Structure').owners.find(x => x !== m && x !== f && isAdult(w, x) && !withKin(w, x, to) && hutOf(w.get(x, 'Family')?.partner) !== to);
      if (o != null) { setHut(w, o, from); setHut(w, who, to); met = true; break; }
    }
    if (!met && tick != null) squeeze(w, village, huts, f, m, tick);
  }
}

// Si sobra comida, la aldea mejora la vivienda de una familia que ya no entra (contando a los niños).
// Cada aldea mejora una casa cada 2 días como mucho, salvo si no tiene lugar para otra. La de piedra llega con 8 adultos.
function planUpgrade(w, grid, village, tick) {
  const cur = village.upgrading;
  if (cur != null && w.has(cur, 'Structure') && w.get(cur, 'Structure').upgrade) {
    village.upgradeNeed = upgradeMissing(w.get(cur, 'Structure'));
    if (village.upgradeBy != null && !w.has(village.upgradeBy, 'Brain')) village.upgradeBy = null;
    return;
  }
  village.huts = village.huts.filter(h => w.has(h, 'Structure'));    // una casa quemada ya no cuenta
  village.upgrading = [village.storage, ...village.huts].find(h => h != null && w.get(h, 'Structure')?.upgrade) ?? null;   // tras cargar una partida
  if (village.upgrading != null) { village.upgradeNeed = upgradeMissing(w.get(village.upgrading, 'Structure')); return; }
  village.upgradeNeed = null;
  if (grid.planList.some(i => grid.plan[i] === BUILD.HUT && grid.planOwner[i] === (village.id ?? 0))) return;               // primero, lugar para todos
  const store = village.storage != null ? w.get(village.storage, 'Inventory') : null;
  let food = 0, adults = 0;
  for (const k of ['berries', 'wheat', 'milk', 'meat', ...GOOD_FOOD_LIST]) food += store?.items[k] ?? 0;
  for (const e of w.query('Home')) if (isAdult(w, e)) adults++;
  const tight = !!village.cramped;                                    // no entra otra casa y hay gente durmiendo afuera: agrandan las que hay, sin esperar a que sobre comida (v885)
  if (!tight && (food < adults * 6 || (village.nextUpgradeAt ?? 0) > tick)) return;
  let best = null, score = -1;
  for (const h of village.huts) {
    const st = w.get(h, 'Structure'), lv = st.level ?? 1;
    if (st.igloo || st.pod || st.folk || st.hall || lv >= 3 || (!tight && (st.owners.length <= st.beds || (lv === 2 && adults < 8)))) continue;
    const s = (3 - lv) * 10 + st.owners.length;
    if (s > score) { score = s; best = h; }
  }
  const camp = !tight && village.storage != null ? w.get(village.storage, 'Structure') : null;
  if (camp?.kind === 'camp' && !camp.hall && !camp.folk && !camp.alien) {     // el del centro es una casa más en la cuenta: lo usan todos
    const lv = camp.level ?? 0; if (lv < 3 && campReady(village, lv, adults) && (3 - lv) * 10 + 3 > score) best = village.storage;
  }
  if (best == null) return;
  const st = w.get(best, 'Structure');
  st.upgrade = { to: (st.level ?? (best === village.storage ? 0 : 1)) + 1, have: {}, work: 0 };
  if (st.upgrade.to === 3 && ((store?.items.brick ?? 0) >= BRICK_HOUSE.cost.brick || (village.clay?.near?.length && (store?.items.stone ?? 0) < LEVELS[3].cost.stone))) st.upgrade.brick = 1;   // con ladrillos, si ya los tienen o si les falta piedra
  village.nextUpgradeAt = tick + 2 * TICKS_PER_DAY;
  village.upgrading = best; village.upgradeNeed = upgradeMissing(st);
}

// ¿Ya se instalaron? Lo primero es techo para todos y un campo sembrado: recién después el corral, el muelle, el cuartel y los talleres,
// que se comían la madera de las casas y de la azada. Donde no se puede sembrar, alcanza con llevar tres días bajo techo.
function settleDown(grid, v, people, beds, tick) {
  if (typeof v.rooted === 'number') { v.stumpsOut = v.rooted; delete v.rooted; }   // de la v851 a la v884, arrancar un tocón anotaba acá mismo: el pueblo se creía instalado sin una casa y marcaba corral y cuartel
  if (v.rooted) return;
  if (v.homesAt == null && (beds >= people || v.huts.length >= 5)) v.homesAt = tick;
  if (v.homesAt == null) return;
  let sown = 0; for (const i of grid.farmList) if (grid.farm[i] >= FARM.SOWN && fieldOwner(grid, i) === (v.id ?? 0)) sown++;
  if (sown >= Math.min(12, people) || tick - v.homesAt > 3 * TICKS_PER_DAY) v.rooted = true;
}

export function housingSystem(...args) { return finishSteps(housingSystem.parts(...args)); }
housingSystem.parts = function* (w, grid, village, tick) {
  if (!village) return;
  raiseWorks(w, grid, village);                                      // chozas y talleres terminados: pasan a ser edificios de la aldea
  if (tick % 300) return;
  planUpgrade(w, grid, village, tick);
  rehome(w, village, tick, grid);
  let people = 0, beds = 0;
  for (const e of w.query('Home')) people += w.has(e, 'Pregnancy') ? 2 : 1;                         // todos, niños incluidos: cada uno tendrá su cama
  for (const h of village.huts) beds += openBeds(w.get(h, 'Structure'));
  const pending = grid.planList.filter(i => grid.plan[i] === BUILD.HUT && grid.planOwner[i] === (village.id ?? 0)).length;
  settleDown(grid, village, people, beds, tick);
  const camped = w.get(village.storage, 'Structure')?.kind !== 'stash';    // modo Dios: primero el campamento, después las chozas
  // Si se pusieron de acuerdo en levantar casas (plea.js), planean una más; un pueblo grande levanta varias a la vez; desde cero las traza el jugador.
  // Recién llegados y casi todos afuera: eligen de a dos lugares por vez (v900). Marcando una sola cada rato, la tercera casa se empezaba al otro día.
  const room = n => people + (agreed(village, 'casa') ? 4 : 2) > beds + n * BEDS_PER_HUT && n < 1 + Math.floor(people / 12) + (people - beds >= 3 ? 1 : 0) + (people - beds >= 8 ? 1 : 0);
  if (camped && village.auto !== false && room(pending)) {
    const terrain = {};
    for (let n = pending; n < pending + (people - beds >= 6 ? 2 : 1) && room(n); n++) {
      yield;
      const over = landSite(grid, village, tick);
      const site = over ?? (yield* hutSite.parts(grid, village, 'hut', terrain)) ?? snugSite(w, grid, village, terrain);   // si quien manda se anima, del otro lado de la frontera (encroach.js)
      if (site && placePlan(grid, site[0], site[1], BUILD.HUT, village.id ?? 0) && over) startGrab(grid, village, site[1] * grid.w + site[0], tick);
      village.cramped = !site && !n && people > beds;
      if (village.cramped) noRoom(village, tick);
      if (!site) break;
    }
  } else if (people <= beds) village.cramped = false;
}
