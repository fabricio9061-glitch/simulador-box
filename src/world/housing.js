import { upgradeOf, BRICK_HOUSE } from './pottery.js';
import { GOOD_FOOD_LIST } from '../data/harvest.js';
import { BUILD, placePlan, bigKind } from './build.js';
import { FARM, fieldOwner } from './farm.js';
import { canSettle } from './ground.js';
import { HOUSE_ART, PITCH, besides, roomToBuild } from './build-room.js?v=924';
import { chooseSite } from './townplan.js';
import { opinion } from './social.js';
import { factionOf } from './kingdoms.js';
import { lifeStage } from '../entities/spawn.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { landSite, startGrab } from './encroach.js?v=924';
import { raiseWorks } from './raise-works.js?v=924';
import { courtOf, isCastle, openBeds } from './castle.js?v=924';
import { agreed } from './plea.js?v=924';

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
export function canHut(grid, x, y, box = HOUSE_ART, row = false) {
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
  return roomToBuild(grid, x, y, box, grid._cw, row);
}

// La aldea deja aire entre sus edificios: ningún otro edificio ni obra grande a menos de 4 casillas,
// así queda lugar para caminos y el pueblo no se ve amontonado. Las casas sí van pegadas a las de su hilera (row).
const SPREAD = 4;
export function spacious(grid, x, y, row = false, r = SPREAD) {
  const at = row ? besides(grid, x, y) : null;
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
export const hutSite = (grid, village, kind = 'hut') => (kind === 'hut' ? [SPREAD] : [SPREAD, SPREAD - 1]).reduce((s, r) => s ?? chooseSite(grid, village, kind, { fits: (x, y) => canHut(grid, x, y, HOUSE_ART, kind === 'hut') && spacious(grid, x, y, kind === 'hut', r) && !overRuin(grid, x, y) }), null);   // un pueblo grande que ya no tiene claros arma más apretado, sin encimar: si no, se quedaba sin molino

// En una isla muy chica ya no queda otro lugar: antes que dormir afuera usan el que se guardaba para el castillo o corren un sendero (v885).
// Hasta la v884 el pueblo se quedaba con dos casas, o con ninguna, y la madera amontonada, sin decir por qué.
function snugSite(w, grid, village) {
  const st = w.get(village.storage, 'Structure'); if (!st || st.kind !== 'camp' || st.hall) return null;
  const was = st.snug; st.snug = 1; grid.takenAt = null;
  const at = chooseSite(grid, village, 'hut', { snug: true, fits: (x, y) => canHut(grid, x, y, HOUSE_ART, true) && spacious(grid, x, y, true) && !overRuin(grid, x, y) });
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
// Quien sobra en una choza llena (primero los solteros, nunca separando una pareja) pasa a una con lugar.
const isAdult = (w, e) => lifeStage(w, e) !== 'young';
const adultsIn = (w, s) => s.owners.filter(o => isAdult(w, o)).length;
function setHut(w, e, hut) {
  const home = w.get(e, 'Home');
  if (home.hut != null && w.has(home.hut, 'Structure')) { const s = w.get(home.hut, 'Structure'); s.owners = s.owners.filter(o => o !== e); }
  home.hut = hut;
  if (hut != null) w.get(hut, 'Structure').owners.push(e);
}
export function rehome(w, village) {
  const huts = village.huts.filter(h => w.has(h, 'Structure'));
  village.huts = huts;
  const fort = huts.find(h => isCastle(w.get(h, 'Structure'))) ?? null, common = huts.filter(h => !isCastle(w.get(h, 'Structure')));   // las camas del castillo son de la familia de quien guía
  const roomy = () => common.find(h => { const s = w.get(h, 'Structure'); return adultsIn(w, s) < s.beds; });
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
  for (const h of huts) {
    const s = w.get(h, 'Structure');
    let extra = adultsIn(w, s) - s.beds;
    if (extra <= 0) continue;
    const partnered = o => { const p = w.get(o, 'Family')?.partner; return p != null && s.owners.includes(p); };
    const movable = s.owners.filter(o => isAdult(w, o)).sort((a, b) => partnered(a) - partnered(b));
    for (const o of movable) { if (extra-- <= 0) break; homeless.push(o); }
  }
  const free = h => { const s = w.get(h, 'Structure'); return s.beds - adultsIn(w, s); };
  for (const e of homeless) {
    const p = w.get(e, 'Family')?.partner, ph = p != null && w.has(p, 'Home') ? w.get(p, 'Home').hut : null;
    if (fort != null && w.get(e, 'Home').hut === fort && !common.length) continue;
    const h = common.includes(ph) && ph !== w.get(e, 'Home').hut && free(ph) > 0 ? ph : (p != null ? common.find(q => free(q) > 1) : null) ?? roomy();   // con su pareja; si no, donde entren los dos
    if (h == null) break;
    setHut(w, e, h);
  }
  reunite(w, common);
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
function reunite(w, huts) {
  const hutOf = e => { const h = w.has(e, 'Home') ? w.get(e, 'Home').hut : null; return huts.includes(h) ? h : null; };
  for (const h of huts) for (const m of [...w.get(h, 'Structure').owners]) {
    const f = w.get(m, 'Family')?.partner;
    if (w.get(m, 'Sex')?.sex !== 'M' || f == null || w.get(f, 'Family')?.partner !== m || !isAdult(w, m) || !isAdult(w, f)) continue;
    const a = hutOf(m), b = hutOf(f);
    if (a == null || b == null || a === b || opinion(w, m, f) + opinion(w, f, m) < -0.2) continue;
    const s = [[f, a, b], [m, b, a]], go = s.find(([, to]) => { const S = w.get(to, 'Structure'); return adultsIn(w, S) < S.beds; });
    if (go) { setHut(w, go[0], go[1]); continue; }
    for (const [who, to, from] of s) {
      const o = w.get(to, 'Structure').owners.find(x => x !== m && x !== f && isAdult(w, x) && hutOf(w.get(x, 'Family')?.partner) !== to);
      if (o != null) { setHut(w, o, from); setHut(w, who, to); break; }
    }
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

export function housingSystem(w, grid, village, tick) {
  if (!village) return;
  raiseWorks(w, grid, village);                                      // chozas y talleres terminados: pasan a ser edificios de la aldea
  if (tick % 300) return;
  planUpgrade(w, grid, village, tick);
  rehome(w, village);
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
    for (let n = pending; n < pending + (people - beds >= 6 ? 2 : 1) && room(n); n++) {
      const over = landSite(grid, village, tick), site = over ?? hutSite(grid, village) ?? snugSite(w, grid, village);   // si quien manda se anima, del otro lado de la frontera (encroach.js)
      if (site && placePlan(grid, site[0], site[1], BUILD.HUT, village.id ?? 0) && over) startGrab(grid, village, site[1] * grid.w + site[0], tick);
      village.cramped = !site && !n && people > beds;
      if (village.cramped) noRoom(village, tick);
      if (!site) break;
    }
  } else if (people <= beds) village.cramped = false;
}
