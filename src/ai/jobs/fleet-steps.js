// La parte de mar de una marcha (March, war-jobs.js; los botes, world/war-fleet.js). Lo de cada uno está en Brain.march, y se guarda con la partida:
//   build: lleva tablas a la orilla y arma el bote con los demás (M.k: cuál) · muster: con todos los botes listos, esperan la orden de salir
//   dock: lo empujan al agua y suben (M.ship) · sail: reman hasta la otra costa · (go, loot: como a pie) · return: vuelve a su bote · sailback: reman a casa
//   salvage: se quedó del otro lado sin bote: con los árboles de ahí arma otro donde bajaron (M.shore), entre los que quedaron, y se vuelven (return)
// M.over: está del otro lado. Toda vuelta pasa por homeward(M): de la otra costa no se vuelve caminando.
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { burst, floatText } from '../../core/fx.js';
import { countOf, put } from '../../entities/inventory.js';
import { practice } from '../../world/skills.js';
import { nameOf } from '../../world/family.js';
import { factionOf } from '../../world/kingdoms.js';
import { HULLS, hullFor } from '../../world/envoy-boat.js?v=735';
import { seaworthy, settle } from '../../world/umiak.js?v=735';
import { fallIn } from '../../world/shark-boat.js?v=735';
import { seaAt } from '../../world/cold-shore.js';
import { aName } from '../mind.js';
import { aboardOf, crewOf, HANDS, layWarKeel, SEATS, spotDone, warBoats } from '../../world/war-fleet.js?v=735';
import { marchers, warLog } from '../../world/race-war.js?v=735';
import { sail } from './trade-jobs.js';
import { seaMask } from '../../world/fishing.js';
import { findResource } from '../../world/build.js';
import { cutTree } from '../../world/trees.js';

const PART = 80, SEA = new Set(['build', 'dock', 'sail', 'return', 'sailback', 'salvage']), gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const LOG = 4;                                                             // tablas que salen de un árbol
export const homeward = (M, canoe) => (canoe != null ? 'sailback' : M.over ? 'return' : 'back');
const goTo = (ctx, e, [tx, ty], opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { adjacent: true, maxNodes: 20000, gates: true, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
// Un lugar al lado del bote para cada uno: adelante, si se puede, para que se vea qué hace.
const ROUND = [[0, 1], [-2, 1], [2, 1], [-1, 2], [1, 2], [-2, 0], [2, 0], [0, 2], [-3, 1], [3, 1], [0, -1], [-1, -1], [1, -1], [-3, 0], [3, 0], [-1, 3], [1, 3], [0, -2]];
function besides(ctx, e, [x, y], reach = true) {
  const { w, grid } = ctx, used = [...w.query('Person', 'Brain')].filter(o => o !== e).map(o => w.get(o, 'Brain').march?.spot).filter(Boolean);
  for (const [a, b] of ROUND) { const q = [x + a, y + b]; if (!grid.inside(...q) || !grid.passable(...q) || used.some(u => u[0] === q[0] && u[1] === q[1]) || (reach && !findPath(grid, x, y, ...q, { maxNodes: 200 }))) continue; return q; }
  return [x, y];
}
const shipOf = (w, M) => (M.ship != null && w.has(M.ship, 'Boat') ? w.get(M.ship, 'Boat') : null);

// Desde March.go. undefined: ese paso no es de mar.
export function fleetGo(ctx, e, job, M, v, U) {
  const { w } = ctx, b = w.get(e, 'Brain'), B = v?.band; if (b.canoe != null && M.phase !== 'sail') M.phase = 'sailback'; else if (b.canoe == null && (M.phase === 'sail' || M.phase === 'sailback')) M.phase = M.over ? 'return' : 'back';
  if (!SEA.has(M.phase)) return undefined; job.phase = M.phase; job.act = null; w.get(e, 'Mover').run = false;
  if (M.phase === 'build') {
    if (!B?.sea) return false; const S = B.sea.spots, n = S.map((s, k) => marchers(w, v).filter(o => o !== e && w.get(o, 'Brain').march.k === k).length + (spotDone(w, s) ? 9 : 0));
    if (M.k == null || M.k >= S.length) { M.k = n.indexOf(Math.min(...n)); M.spot = null; } M.spot ??= besides(ctx, e, S[M.k].land);
    job.label = M.wood ? 'Llevando tablas a la orilla para armar un bote de guerra' : 'Yendo a la orilla, donde arman los botes de guerra'; job.left = PART; return goTo(ctx, e, M.spot, { adjacent: false }) || goTo(ctx, e, S[M.k].land);
  }
  if (M.phase === 'dock') { job.label = `Subiendo al bote para cruzar a ${U}`; const bt = shipOf(w, M); if (!bt) return false; if (gap(w.get(e, 'Position'), w.get(M.ship, 'Position')) > 3.4) M.spot = besides(ctx, e, bt.land); return goTo(ctx, e, M.spot, { adjacent: false }) || goTo(ctx, e, bt.land); }
  if (M.phase === 'return') {
    if (M.adrift && !w.get(e, 'Mover').swim) { M.adrift = false; const at = w.get(v?.storage, 'Position'); if (at && goTo(ctx, e, tileOf(at))) { M.over = false; M.phase = 'back'; return undefined; } }   // nadó hasta la costa de su casa
    let bt = shipOf(w, M); if (!bt?.at) { const o = warBoats(w, v).find(q => w.get(q, 'Boat').at && crewOf(w, q).length < HANDS) ?? layRaft(ctx, M, v); if (o == null) { job.label = 'Buscando cómo volver a su casa'; return false; } M.ship = o; bt = w.get(o, 'Boat'); M.spot = null; }   // su bote ya no está: se vuelve en otro, o lo arma
    if (!seaworthy(bt)) { M.phase = job.phase = 'salvage'; return salvageGo(ctx, e, job, M, bt); }
    job.label = 'Volviendo al bote para irse a su casa'; M.spot = besides(ctx, e, bt.at); return goTo(ctx, e, M.spot, { adjacent: false }) || goTo(ctx, e, bt.at);
  }
  if (M.phase === 'salvage') { const bt = shipOf(w, M); if (!bt || seaworthy(bt)) { M.phase = 'return'; return fleetGo(ctx, e, job, M, v, U); } return salvageGo(ctx, e, job, M, bt); }
  job.boat = M.ship; job.label = M.phase === 'sail' ? `Remando con los suyos hacia ${U}` : 'Remando de vuelta a casa'; w.get(e, 'Mover').path.length = 0; return true;
}

// Desde March.step. undefined: ese paso no es de mar. J: el trabajo March.
export function fleetStep(ctx, e, job, M, v, u, J) {
  const { w, grid, tick, rng } = ctx, b = w.get(e, 'Brain'), p = w.get(e, 'Position'), m = w.get(e, 'Mover'), done = !m.path.length;
  if (job.phase !== M.phase && SEA.has(M.phase)) { job.shove = null; job.ok = J.go(ctx, e, job); return job.ok ? 'RUNNING' : J.stuck(ctx, e); }   // lo mandó otro: subieron todos juntos
  if (!SEA.has(M.phase)) return undefined;
  if (M.phase === 'build') {
    const B = v.band, inv = w.get(e, 'Inventory'); if (!B?.sea || B.left) { if (M.wood) put(inv, 'wood', M.wood); b.march = null; return 'DONE'; } if (!done) return 'RUNNING';
    const s = B.sea.spots[M.k]; if (M.wood) { B.sea.pile += M.wood; M.wood = 0; } if (s.ship != null && !w.has(s.ship, 'Boat')) s.ship = null;
    const ship = layWarKeel(w, v, s), bt = w.get(ship, 'Boat'), q = w.get(ship, 'Position'), H = HULLS[hullFor(v)], planks = hullFor(v) === 'wood'; if (gap(p, q) > 3.8) { M.spot = null; return J.stuck(ctx, e); } p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face;
    if (seaworthy(bt)) {
      job.act = null; const k = B.sea.spots.findIndex((o, i) => !spotDone(w, o) && marchers(w, v).filter(a => w.get(a, 'Brain').march.k === i).length < 5); if (k >= 0) { M.k = k; M.spot = null; job.ok = J.go(ctx, e, job); return job.ok ? 'RUNNING' : J.stuck(ctx, e); }   // ayuda con el otro
      return J.to(ctx, e, job, 'muster');
    }
    if (planks && B.sea.pile < 1) {                                        // no alcanzan las tablas: si alguien trae más, espera; si no, va él
      job.act = null; job.label = 'Esperando más tablas'; if (tick % 40 || marchers(w, v).some(o => w.get(o, 'Brain').march.wood || w.get(o, 'Brain').march.phase === 'arm')) return 'RUNNING';
      return countOf(w.get(v.storage, 'Inventory'), 'wood') > 0 ? J.to(ctx, e, job, 'arm') : 'RUNNING';
    }
    job.act = H.act; job.label = H.doing.replace(/(del|al) bote$/, '$1 bote de guerra'); if (job.left % 27 === 0) burst(q.x, q.y, 'dust', rng); if (--job.left > 0) return 'RUNNING'; job.left = PART;
    if (planks) B.sea.pile--; bt.built++; if (!bt.by.includes(e)) bt.by.push(e); practice(ctx, e, 'build', 0.02);
    if (seaworthy(bt)) { floatText(q.x, q.y - 1, '¡Listo el bote!', '#cfe8ff', 'people'); if (B.sea.spots.every(o => spotDone(w, o))) { const n = B.sea.spots.length; warLog(v, tick, `Terminaron ${n === 1 ? 'un bote de guerra' : `${n} botes de guerra`} para cruzar el mar hasta ${factionOf(u).name}`, true); } } return 'RUNNING';
  }
  const bt = shipOf(w, M); if (!bt) return wreck(ctx, e, M, v); const ship = M.ship, q = w.get(ship, 'Position'); job.boat = ship;
  if (job.shove) {                                                         // al agua, o arriba de la playa. Lo mueve uno; los demás empujan (bt.push)
    const h = job.shove, k = 1 - --h.left / 45; q.x = h.a[0] + 0.5 + (h.b[0] - h.a[0]) * k; q.y = h.a[1] + 0.5 + (h.b[1] - h.a[1]) * k; bt.push = tick; if (h.in) seat(w, e, ship, q); if (h.left > 0) return 'RUNNING'; job.shove = null; job.act = null; return h.then();
  }
  if (M.phase === 'salvage') return salvage(ctx, e, job, M, v, u, bt, q, J);
  if (M.phase === 'dock' || M.phase === 'return') {
    const back = M.phase === 'return'; if (back && !bt.at) { job.ok = J.go(ctx, e, job); return job.ok ? 'RUNNING' : J.stuck(ctx, e); } if (!done) return 'RUNNING'; if (gap(p, q) > 4.2) { M.spot = null; return J.stuck(ctx, e); }
    p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; const all = crewOf(w, ship), here = all.filter(o => w.get(o, 'Brain').march.phase === M.phase && !w.get(o, 'Brain').asleep && w.get(o, 'Brain').job?.type === 'March' && !w.get(o, 'Mover').path.length && gap(w.get(o, 'Position'), q) < 4.4), push = tick - (bt.push ?? -9) < 3;
    job.act = push ? 'shake' : null; job.label = push ? 'Empujando el bote al agua' : grid.storm && !back ? 'Esperando que pase la tormenta para salir al mar' : back ? 'Al lado del bote, esperando a los que faltan' : 'Esperando para subir al bote';
    if (push || here[0] !== e || (grid.storm && !back)) return 'RUNNING';
    M.hold = (M.hold ?? 0) + 1; if (here.length < all.length && M.hold < (back ? 1500 : 500)) return 'RUNNING';   // a nadie lo dejan atrás, salvo que no aparezca
    const a = back ? bt.at : bt.land, to = back ? bt.far.water : bt.home; if ([...w.query('Boat', 'Position')].some(o => o !== ship && !w.get(o, 'Boat').ashore && Math.abs(w.get(o, 'Position').x - to[0] - 0.5) < 3.2 && Math.abs(w.get(o, 'Position').y - to[1] - 0.5) < 2)) return 'RUNNING';   // pasa otro bote por ahí
    M.hold = 0; job.act = 'shake'; job.shove = { a, b: to, left: 45, then: () => {
      bt.ashore = false; bt.at = null; bt.crew = bt.out = e; bt.leg = null; bt.path = []; burst(q.x, q.y, 'splash', rng);
      for (const o of all) { const O = w.get(o, 'Brain'), T = O.march; if (o !== e && !here.includes(o)) { T.ship = null; if (!back) O.march = null; continue; } O.canoe = ship; O.nextThink = tick; T.shore = { land: [...bt.land], home: [...bt.home], far: { land: [...bt.far.land], water: [...bt.far.water] } }; T.phase = back ? 'sailback' : 'sail'; T.spot = null; w.get(o, 'Mover').path.length = 0; }
      const mates = aboardOf(w, ship); for (const o of mates) seat(w, o, ship, q, mates); job.ok = J.go(ctx, e, job); return 'RUNNING';
    } }; return 'RUNNING';
  }
  // ---- en el mar: el primero lleva el rumbo y los demás reman con él ----
  const mates = aboardOf(w, ship), n = w.get(e, 'Needs'); m.path.length = 0; m.vx = m.vy = 0; seat(w, e, ship, q, mates); if (n.warm != null) n.warm = Math.min(1, n.warm + 0.0006);
  M.turn = mates.length > 1 && (Math.floor(tick / 300) + mates.indexOf(e)) % mates.length === 0; if (n.energy < 0.7) n.energy += 0.0008;   // se turnan para descansar: es un viaje largo
  // Un mutante (world/sea-giant.js) les pegó: si se dio vuelta, caen todos, nadan hasta el bote y se vuelven a subir. Cómo pelean desde la borda, en world/ship-defense.js.
  const H = bt.hit; if (H && !H.seen && tick - H.at < 80 && H.how === 'over') {
    H.seen = true; bt.hit = null; warLog(v, tick, `${aName(H.by).replace(/^./, c => c.toUpperCase())} dio vuelta el bote de guerra de ${nameOf(w, mates[0])} en el mar`, true);
    for (const o of mates) { fallIn({ ...ctx, village: v }, o, ship, seaAt); if (o !== e) w.get(o, 'Brain').job = null; } bt.crew = null; bt.leg = null; return 'DONE';
  }
  if (crewOf(w, ship).some(o => w.get(o, 'Brain').over?.boat === ship)) { bt.path = []; bt.moving = false; if (!job.ward) job.label = 'Esperando que se suban los que cayeron al agua'; job.waits = true; return 'RUNNING'; }
  if (job.waits) { job.waits = false; if (!job.ward) job.label = M.phase === 'sail' ? `Remando con los suyos hacia ${u ? factionOf(u).name : 'la otra costa'}` : 'Remando de vuelta a casa'; }
  if (mates[0] !== e) { if (bt.crew !== mates[0]) bt.crew = null; const ph = w.get(mates[0], 'Brain').march.phase; if (ph !== M.phase) { M.phase = ph; job.ok = J.go(ctx, e, job); } return 'RUNNING'; }
  const back = M.phase === 'sailback', to = back ? bt.home : bt.far.water, there = Math.abs(q.x - to[0] - 0.5) < 0.1 && Math.abs(q.y - to[1] - 0.5) < 0.1; bt.crew = bt.out = e; bt.rowers = Math.max(1, mates.filter(o => !w.get(o, 'Brain').job?.ward).length);   // el que pelea o se agarra no rema
  if (bt.def?.back && M.phase === 'sail') { const W = job.ward, r = J.to(ctx, e, job, 'back'); if (W) W.label = job.label; warLog(v, tick, `${nameOf(w, e)} y los suyos pegaron la vuelta: los atacó un monstruo en el mar`, true); return r; }
  if (bt.leg !== M.phase) { bt.leg = M.phase; bt.path = []; }
  if (!there) { if (!bt.path.length && !sail(ctx, { sea: { ship } }, to)) { M.lost = (M.lost ?? 0) + 1; if (M.lost > 3 && !back) return J.to(ctx, e, job, 'back'); if (M.lost > 9) bt.path = [to]; } return 'RUNNING'; }
  const land = back ? bt.land : bt.far.land; job.label = 'Subiendo el bote a la orilla';
  job.shove = { a: to, b: land, left: 45, in: true, then: () => {
    settle(w, ship, land); bt.at = back ? null : [...land]; bt.atSea = back ? null : [...to]; bt.crew = null; bt.leg = null; if (back) bt.out = null; burst(q.x, q.y, 'splash', rng);
    for (const o of aboardOf(w, ship)) {
      const O = w.get(o, 'Brain'), T = O.march, z = w.get(o, 'Position'), s = besides(ctx, o, land); O.canoe = null; T.spot = s; T.over = !back; T.landed = tick; T.phase = back ? 'back' : 'go'; if (back) T.ship = null;
      z.x = s[0] + 0.5; z.y = s[1] + 0.5; if (!grid.passable(...s)) w.get(o, 'Mover').swim = 1; O.nextThink = tick;
    }
    if (!back && v.band && !v.band.ashore) { v.band.ashore = tick; warLog(v, tick, `${nameOf(w, e)} y los suyos bajaron en la costa de ${u ? factionOf(u).name : 'enfrente'}`); }
    job.boat = null; job.ok = J.go(ctx, e, job); return job.ok ? 'RUNNING' : J.stuck(ctx, e);
  } }; return 'RUNNING';
}
function seat(w, e, ship, q, mates = aboardOf(w, ship)) {
  const L = SEATS[Math.min(HANDS, Math.max(1, mates.length)) - 1], p = w.get(e, 'Position'), f = q.face ?? 1; p.dir = 'side'; p.face = f; p.x = q.x + (L[mates.indexOf(e)] ?? 0) * f; p.y = q.y - 0.15;
}
// Se quedaron sin bote. El que iba a bordo nada hasta la orilla.
function wreck(ctx, e, M, v) {
  const { w, tick, rng } = ctx, b = w.get(e, 'Brain'), m = w.get(e, 'Mover'), p = w.get(e, 'Position'), sunk = b.canoe != null; M.ship = null;
  if (!sunk && (M.phase === 'return' || M.phase === 'salvage')) { M.phase = 'return'; M.hold = (M.hold ?? 0) + 1; return 'FAIL'; } b.canoe = null; if (!sunk) { b.march = null; return 'DONE'; }
  if (M.shore) { M.over = M.adrift = true; M.phase = 'return'; } else b.march = null;   // donde salga, ve cómo volver
  if (!m.aloft) { m.swim = 1; burst(p.x, p.y, 'splash', rng); } warLog(v, tick, `${nameOf(w, e)} perdió el bote en el mar y salió nadando`); return 'DONE';
}
// ---- del otro lado y sin bote ----
// Empieza otro bote donde bajaron, si ahí no hay ya uno.
function layRaft({ w, grid }, M, v) {
  const s = M.shore; if (!s || M.adrift || !v) return null; const [x, y] = s.far.land, [a, b] = s.far.water; if (!grid.passable(x, y) || !seaMask(grid)[b * grid.w + a] || [...w.query('Boat', 'Position')].some(o => gap(w.get(o, 'Position'), { x: x + 0.5, y: y + 0.5 }) < 3)) return null;
  const ship = layWarKeel(w, v, { land: s.land, home: s.home }), bt = w.get(ship, 'Boat'); bt.at = [x, y]; bt.atSea = [a, b]; bt.far = { land: [x, y], water: [a, b] }; bt.raft = true; w.get(ship, 'Position').face = a < x ? -1 : 1; settle(w, ship, [x, y]); return ship;
}
// Un viaje: al árbol más cercano (los elfos solo le sacan ramas; la arena de los aliens ya está ahí) y al bote.
function salvageGo(ctx, e, job, M, bt) {
  const { w, grid, tick } = ctx; job.tree = null; job.left = PART; job.act = null;
  if (M.wood > 0 || bt.hull === 'glass') { job.label = bt.hull === 'leaf' ? 'Llevando ramas a la orilla para armar otro bote' : bt.hull === 'glass' ? 'Yendo a la orilla a hacer otro bote' : 'Llevando madera a la orilla para armar otro bote'; M.spot = besides(ctx, e, bt.at); return goTo(ctx, e, M.spot, { adjacent: false }) || goTo(ctx, e, bt.at); }
  job.label = bt.hull === 'leaf' ? 'Buscando ramas para armar otro bote' : 'Buscando un árbol para armar otro bote: se quedaron sin';
  for (let k = 0; k < 4; k++) { const i = findResource(grid, 'wood', ...tileOf(w.get(e, 'Position')), tick, 40); if (i < 0) return false; if (goTo(ctx, e, [i % grid.w, (i / grid.w) | 0], { maxNodes: 5000 })) { grid.usedUntil[i] = tick + 900; job.tree = i; job.left = 110; return true; } grid.usedUntil[i] = tick + 900; }
  return false;
}
function salvage(ctx, e, job, M, v, u, bt, q, J) {
  const { w, grid, tick, rng } = ctx, p = w.get(e, 'Position'); const next = () => { job.ok = J.go(ctx, e, job); return job.ok ? 'RUNNING' : J.stuck(ctx, e); };
  if (seaworthy(bt)) { M.wood = 0; M.phase = 'return'; M.hold = 0; return next(); } if (w.get(e, 'Mover').path.length) return 'RUNNING';
  if (job.tree != null) {
    const i = job.tree, x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, leaf = bt.hull === 'leaf'; if (!grid.tree[i]) return next(); if (Math.abs(x - p.x) > 0.3) { p.dir = 'side'; p.face = Math.sign(x - p.x); }
    job.act = leaf ? 'twine' : 'chop'; job.label = leaf ? 'Juntando ramas para armar otro bote' : 'Talando un árbol para armar otro bote'; if (job.left % 24 === 0) burst(x, y, leaf ? 'leaf' : 'wood', rng); if (--job.left > 0) return 'RUNNING';
    if (!leaf) { cutTree(grid, i, tick); grid.usedUntil[i] = 0; burst(x, y - 0.6, 'leaf', rng); } M.wood = LOG; return next();
  }
  if (gap(p, q) > 4.2) { M.spot = null; return J.stuck(ctx, e); } p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; const H = HULLS[bt.hull] ?? HULLS.wood; job.act = H.act; job.label = H.doing;
  if (job.left % 27 === 0) burst(q.x, q.y, 'dust', rng); if (--job.left > 0) return 'RUNNING'; job.left = PART; if (bt.hull !== 'glass') M.wood--; bt.built++; if (!bt.by.includes(e)) bt.by.push(e); practice(ctx, e, 'build', 0.02);
  if (seaworthy(bt)) { bt.raft = false; M.fails = 0; floatText(q.x, q.y - 1, '¡Listo el bote!', '#cfe8ff', 'people'); warLog(v, tick, `${nameOf(w, e)} y los suyos se quedaron sin bote del otro lado del mar, y armaron otro para volver`, true); return 'RUNNING'; }
  return M.wood > 0 || bt.hull === 'glass' ? 'RUNNING' : next();
}
// Al bajar esperan a los otros botes, para no ir de a poco.
export const lateBoats = (w, v, M, tick) => M.over && M.landed != null && tick - M.landed < 450 && marchers(w, v).some(o => ['dock', 'sail'].includes(w.get(o, 'Brain').march.phase));

