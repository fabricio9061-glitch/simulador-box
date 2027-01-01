// El viaje del comerciante, paso a paso (quién va y adónde lo decide world/trade.js; cuánto vale cada cosa, world/market.js).
// Todo lo que hace falta para seguir está en Brain.trade: si lo interrumpe un lobo, el sueño o que se cierre la partida, retoma desde ahí.
//   load: arma el fardo en su almacén · dock: va al barco · sail: navega · visit: camina al almacén del otro pueblo · deal: habla con alguien de allá y
//   cambian · return: vuelve al barco · sailback · back: camina a su almacén y guarda lo que trajo
// A pie no hay dock, sail, return ni sailback. A bordo lleva Brain.canoe (el barco), igual que el del bote de cuero.
import { believes, learnThere } from '../../world/tidings.js?v=897';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { floatText as fxText, burst } from '../../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { countOf, put, take } from '../../entities/inventory.js';
import { lifeStage } from '../../entities/spawn.js';
import { GOOD_FOODS } from '../../data/harvest.js';
import { DRY_MEATS, RAW_MEATS, meatTable } from '../../data/meats.js';
import { ate } from '../../world/stress.js';
import { temperOf } from '../../world/society.js?v=897';
import { practice, skill } from '../../world/skills.js';
import { bond } from '../../world/social.js';
import { nameOf } from '../../world/family.js';
import { allVillages, factionOf } from '../../world/kingdoms.js';
import { seaRoute } from '../../world/fishing.js';
import { settle } from '../../world/umiak.js?v=897';
import { mendLater } from '../../world/envoy-boat.js?v=897';
import { riding, fallIn } from '../../world/shark-boat.js?v=897';
import { seaAt } from '../../world/cold-shore.js';
import { ITEM_NAMES } from '../../world/build.js';
import { bundle, count, VALUE } from '../../world/market.js';
import { frontOf, inBooth, keeperOf, onCounter, slipIn, stallOf, toBooth } from '../../world/stall.js?v=897';
import { following, herdText, letGo, payFor, pickHerd, roomIn, takeRope } from '../../world/drive.js?v=897';
import { penOf } from '../../world/ranch.js?v=897';
import { penSpot } from './villager-jobs.js';
import { consign, closeSide, homecoming, lots, sums } from '../../world/ventures.js?v=897';
import { keepsOwn } from '../../world/economy.js?v=897';
import { agree, atWarWith, closeDeal, HOLD, loadFor, log, poor, reberth, storeOf, viewOf } from '../../world/trade.js?v=897';
import { arrive } from '../../world/refuge.js?v=897';
import { asks } from '../../world/alone.js?v=897';

export const MEALS = { fish: 0.35, bread: 0.4, wheat: 0.12, berries: 0.1, egg: 0.2, milk: 0.2, honey: 0.25, fat: 0.25, ...GOOD_FOODS, ...meatTable(0.45) };
export const KEEPS = ['dfish', ...DRY_MEATS, 'walnut', 'glow', 'shroom', 'baobab', 'date', 'bread', 'coconut', 'apple', 'orange', 'fat', 'honey', ...RAW_MEATS, 'fish', 'berries', 'wheat'];   // para el camino, primero lo que más aguanta
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length;
const goTo = (ctx, e, [tx, ty], opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { adjacent: true, maxNodes: 20000, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const townOf = (ctx, k) => allVillages(ctx.root).find(v => (v.id ?? 0) === k) ?? null;
export const aboard = (w, e) => { const T = w.get(e, 'Brain')?.trade ?? w.get(e, 'Brain')?.envoy; return T?.sea?.ship != null && w.get(e, 'Brain').canoe === T.sea.ship; };   // (mientras arma el bote, ship es null; y canoe también, en el que ya navegó alguna vez)

// ---- las ganas ----
// Lo que puede sacarlo del viaje: lo que le pasa al cuerpo, un peligro o alguien que está en apuros ahí mismo. Y si se quedó sin comida, buscarla por el camino.
export const ROAD = new Set(['Caravan', 'Envoy', 'Rest', 'Flee', 'FleeFire', 'Hide', 'Retreat', 'Defend', 'Succor', 'Stand', 'Rescue', 'DrinkWater', 'WarmUp', 'SickBed', 'Breakdown', 'SeeDead', 'TakeCover', 'ArmUp', 'Nurse', 'Wander', 'Labor', 'AfterBirth']), HUNGRY = new Set(['Forage', 'PickFruit']);
export function tradeScores(ctx, e, S) {
  const { w } = ctx, b = w.get(e, 'Brain'), T = b.trade, n = w.get(e, 'Needs'), cur = b.job?.type;
  const cd = b.cooldown ?? {}, may = k => cur === k || ctx.tick >= (cd[k] ?? 0);   // si recién falló (no había camino), un rato después prueba de nuevo
  if (b.host) { if (!hostGood(ctx, b.host)) b.host = null; else if (may('Haggle')) { const m = mindOf(w, e); S.Haggle = 1.15 + 0.3 * m.social + 0.2 * m.curious; } }   // vino alguien de afuera: el curioso y el que se da con la gente dejan casi todo por ir a ver
  if (!T) return;
  const out = T.phase !== 'load' && T.phase !== 'dock', overseas = T.sea && out && T.phase !== 'back';
  if (may('Caravan') || aboard(w, e)) S.Caravan = cur === 'Caravan' ? 1.3 : out ? 1.25 : 1.05;
  if (!out) return;
  const eats = Object.values(T.food).some(k => k > 0);
  for (const k in S) if (!ROAD.has(k) && !(HUNGRY.has(k) && !eats && !overseas)) S[k] = 0;   // lo suyo quedó lejos: mientras viaja, no se pone a otra cosa
  if (S.SickBed > S.Caravan && !T.sea && (T.phase === 'visit' || T.phase === 'deal')) T.phase = 'back';   // se enfermó: a casa, y otra vez será
  if (overseas) { if (S.WarmUp) S.WarmUp = 0; if (n.sleep > 0.12 && S.Rest) S.Rest = 0; if (!eats && n.hunger < 0.35) S.Forage = 1; }
  // Ya llegó: de noche duerme al lado de sus cosas, y si viene molido del viaje descansa de verdad. Antes se dormía y se despertaba a cada rato, y espantaba al que venía a atenderlo (v849).
  if (T.phase === 'deal' && !aboard(w, e) && !T.pact && b.job?.talk == null) { const night = ctx.clock.isNight; if (n.sleep < (cur === 'Rest' ? (night ? 0.9 : 0.45) : night ? 0.6 : 0.12)) S.Rest = 1.4; }
}
const hostGood = (ctx, H) => { const T = ctx.w.get(H.e, 'Brain')?.trade; return !!T && T.phase === 'deal' && ctx.tick < H.until && !ctx.w.has(H.e, 'Carcass'); };

// El puesto adonde va. Si el que atendía se tuvo que ir a mitad del trato, o esperó mucho, va derecho al almacén, donde está todo a mano (T.direct).
const boothFor = (w, u, T) => (u && !T.direct ? stallOf(w, u) : null);

// Lo que le entra de vuelta. Si vino con animales, guarda la mitad para lo que le paguen por ellos.
const roomFor = (w, e, T) => (T.sea ? HOLD : T.herd?.length ? Math.floor(w.get(e, 'Inventory').cap / 2) : w.get(e, 'Inventory').cap);

// ---- con quién habla ----
// El que esté despierto y más a mano. Al que manda le toca más seguido, y al que le gusta regatear también.
function findHost(ctx, e, u, skip = {}) {
  const { w } = ctx, p = w.get(e, 'Position'); let best = null, bs = 24;
  for (const o of w.query('Person', 'Health', 'Home')) {
    if ((w.get(o, 'Home').village ?? 0) !== (u.id ?? 0) || lifeStage(w, o) === 'young' || w.has(o, 'Carcass') || w.has(o, 'Sick') || w.get(o, 'Mood')?.break || ctx.tick < (skip[o] ?? 0)) continue;
    const b = w.get(o, 'Brain'); if (b.asleep || b.inside || b.inDen || b.host || b.guest || b.envoy || b.trade || b.canoe != null || /^(Rest|Flee|FleeFire|Hide|Defend|Succor|Repel|Rescue|Extinguish|Evacuate|FishBoat|Umiak|Raid|Stand)$/.test(b.job?.type ?? '')) continue;
    const s = gap(p, w.get(o, 'Position')) - (w.has(o, 'Leader') || u.head === o ? 6 : 0) - skill(w, o, 'trade') * 8 - mindOf(w, o).social * 3 - (b.job?.type === 'Tend' ? 12 : 0);   // el que está atendiendo el puesto, primero
    if (s < bs) { bs = s; best = o; }
  }
  return best;
}
// Quién regatea mejor: el que ya sabe, el que manda con mano dura; el generoso afloja.
const pull = (w, e) => skill(w, e, 'trade') * 0.2 + ({ tirano: 0.08, generoso: -0.08 }[temperOf(w, e)] ?? 0);

export const sail = (ctx, T, to) => { const { w, grid } = ctx, bt = w.get(T.sea.ship, 'Boat'), q = w.get(T.sea.ship, 'Position'), at = [Math.floor(q.x), Math.floor(q.y)]; bt.path = at[0] === to[0] && at[1] === to[1] ? [] : seaRoute(grid, at, to, bt.kind) ?? []; return bt.path.length > 0 || (at[0] === to[0] && at[1] === to[1]); };

export const footOf = (w, bt) => (w.has(bt.dock, 'Position') ? tileOf(w.get(bt.dock, 'Position')) : bt.home);   // el muelle; si se lo llevó algo, el lugar donde amarraba

export const TRADE_JOBS = {
  Caravan: {
    label: 'Comerciando con otro pueblo',
    start(ctx, e, job) { job.phase = null; job.ok = this.go(ctx, e, job); },
    // Sale hacia donde le toca según el paso en que está. false si no hay cómo llegar.
    go(ctx, e, job) {
      const { w, grid, tick } = ctx, br = w.get(e, 'Brain'), T = br.trade; if (!T) return false;
      if (T.lead != null) return this.board(ctx, e, job);
      const v = townOf(ctx, T.from) ?? ctx.village, u = townOf(ctx, T.to), bt = T.sea && w.has(T.sea.ship, 'Boat') ? w.get(T.sea.ship, 'Boat') : null, name = u ? factionOf(u).name : 'el otro pueblo', stall = boothFor(w, u, T), to = u && storeOf(w, u) && w.has(u.storage, 'Position') ? tileOf(w.get(u.storage, 'Position')) : null;
      if (!v || v.storage == null || !w.has(v.storage, 'Position')) { this.drop(ctx, e); return false; }
      const home = tileOf(w.get(v.storage, 'Position')), swim = aboard(w, e);
      if (T.sea && !bt) this.wreck(ctx, e, v);
      if (!to && !['back', 'return', 'sailback', 'stow'].includes(T.phase)) T.phase = swim ? 'sailback' : T.phase === 'load' || T.phase === 'dock' || !T.sea ? 'back' : 'return';   // el pueblo ya no existe
      if (T.phase === 'sail' && !swim) T.phase = 'dock'; if (T.phase === 'sailback' && !swim) T.phase = 'return';
      if (bt) { bt.crew = e; job.boat = T.sea.ship; }
      job.phase = T.phase; job.spread = false; job.host = null; job.talk = null; job.stall = null; job.pact = null;
      const spot = stall != null && frontOf(w, grid, stall), visit = () => (spot && goTo(ctx, e, spot, { adjacent: false })) || goTo(ctx, e, stall != null ? tileOf(w.get(stall, 'Position')) : to);   // si tienen puesto, va ahí
      const has = bundle(T.bag), brings = count(T.got) ? bundle(T.got) : has;
      let none = null; if (!count(T.bag) && !count(T.got) && T.phase !== 'load' && T.phase !== 'deal') {   // fue a buscar algo a un pueblo hermano, sin nada para dar
        none = ['dock', 'sail', 'visit'].includes(T.phase) && T.want ? `Yendo a buscar ${ITEM_NAMES[T.want]} a ${name}` : 'Volviendo a casa con las manos vacías';
      }
      if (T.move) none = { load: `Juntando sus cosas para irse a ${name}`, dock: 'Yendo al barco para irse', sail: `Cruzando el mar hacia ${name}`, visit: `De viaje a ${name}, a vivir allá` }[T.phase] ?? (T.said ? 'Volviendo a su lugar: no lo recibieron'.replace('lo rec', w.get(e, 'Sex')?.sex === 'F' ? 'la rec' : 'lo rec') : 'Volviendo a casa: no pudo llegar');
      switch (T.phase) {
        case 'load': job.label = none ?? `Armando un fardo para comerciar con ${name}`; return goTo(ctx, e, home);
        case 'dock': job.label = none ?? `Llevando ${has} al barco`; return goTo(ctx, e, bt.kind === 'umiak' ? bt.land : footOf(w, bt), { adjacent: bt.kind === 'umiak' });
        case 'sail': job.label = none ?? `Navegando hacia ${name} con ${has}`; return sail(ctx, T, T.sea.water);
        case 'visit': job.label = none ?? `Yendo a comerciar a ${name} con ${[herdText(w, following(w, e, T)), has].filter(s => s !== 'nada').join(' y ') || 'nada'}`; return visit();
        case 'herd': { const c = (T.herd ?? []).find(c => w.has(c, 'Livestock') && !w.get(c, 'Livestock').led); if (c == null) { T.phase = 'visit'; return this.go(ctx, e, job); } job.cow = c; job.label = `Yendo al corral a buscar ${herdText(w, [c])} para llevar a ${name}`; return goTo(ctx, e, tileOf(w.get(c, 'Position')), { maxNodes: 8000 }); }
        case 'pen': case 'stow': { const pen = roomIn(grid, T.phase === 'pen' ? u : v), at = pen && penSpot(ctx, pen); job.left = 400; if (!at) return false; job.label = T.phase === 'pen' ? `Llevando ${herdText(w, T.herd)} al corral de ${name}` : `Devolviendo ${herdText(w, T.herd)} al corral`; return goTo(ctx, e, at, { adjacent: false, maxNodes: 8000 }); }
        case 'deal': job.label = `Mostrando lo que trajo a ${name}`; job.stall = stall; return gap(w.get(e, 'Position'), w.get(stall ?? u.storage, 'Position')) < (stall != null ? 2.4 : 3.2) || visit();
        case 'return': job.label = none ?? `Volviendo al barco con ${brings}`; return goTo(ctx, e, T.sea.land);
        case 'sailback': job.label = none ?? `Navegando de vuelta a casa con ${brings}`; return sail(ctx, T, bt.home);
        default: T.phase = job.phase = 'back'; job.label = none ?? `Volviendo a casa con ${brings}`; return goTo(ctx, e, home);
      }
    },
    // El que se muda sentado en el barco que lleva otro (world/refuge.js): va hasta la orilla y espera; a bordo, va donde va el barco.
    board(ctx, e, job) {
      const { w } = ctx, br = w.get(e, 'Brain'), T = br.trade, bt = w.has(T.sea?.ship, 'Boat') ? w.get(T.sea.ship, 'Boat') : null; job.phase = T.phase;
      if (br.canoe != null || !bt) return true;
      job.label = 'Yendo al barco para irse'; return goTo(ctx, e, bt.kind === 'umiak' ? bt.land : footOf(w, bt));
    },
    ride(ctx, e, job) {
      const { w } = ctx, br = w.get(e, 'Brain'), T = br.trade, old = T.lead, L = w.has(old, 'Health') && !w.has(old, 'Carcass') ? w.get(old, 'Brain') : null, ok = L?.trade?.move && L.trade.sea?.ship === T.sea?.ship && w.has(T.sea.ship, 'Boat');
      if (br.canoe == null) {                                               // en tierra: si el otro se arrepintió, o ya salió, se queda
        if (!ok || L.canoe != null) { this.drop(ctx, e); return 'DONE'; }
        if (!job.ok) return 'FAIL'; if (arrived(ctx, e)) job.label = 'Esperando para subir al barco'; return 'RUNNING';
      }
      if (!ok) {                                                          // el que remaba ya no está: sigue él
        T.lead = undefined; for (const o of w.query('Person', 'Brain')) { const t = w.get(o, 'Brain').trade; if (o !== e && t?.lead === old) t.lead = e; }
        if (w.has(T.sea.ship, 'Boat')) w.get(T.sea.ship, 'Boat').out = e; T.phase = 'sail'; return this.next(ctx, e, job, 'sail');
      }
      const q = w.get(T.sea.ship, 'Position'), p = w.get(e, 'Position'), m = w.get(e, 'Mover'), n = w.get(e, 'Needs'), k = crewWith(w, old).indexOf(e);
      T.phase = L.trade.phase; m.path.length = 0; m.vx = m.vy = 0; p.dir = 'side'; p.face = q.face ?? p.face; p.x = q.x + [-0.5, 0.5, -0.25, 0.25][k & 3]; p.y = q.y - 0.16; if (n.warm != null) n.warm = Math.min(1, n.warm + 0.0006); job.label = 'Sentado en el barco, cruzando el mar'; if (w.get(e, 'Sex')?.sex === 'F') job.label = 'Sentada en el barco, cruzando el mar'; return 'RUNNING';
    },
    // El barco ya no está. Si iba a bordo, se hunde con la carga y él nada hasta la orilla; si estaba en tierra, sigue a pie, si se puede.
    wreck(ctx, e, v) {
      const { w, tick, rng } = ctx, br = w.get(e, 'Brain'), T = br.trade, p = w.get(e, 'Position'), m = w.get(e, 'Mover'), sunk = br.canoe != null || T.phase === 'sail' || T.phase === 'sailback'; br.canoe = null;
      if (T.phase !== 'load' && T.phase !== 'dock') T.phase = 'back'; T.sea = null; T.lost = true;
      if (!sunk) return;
      const load = count(T.got) ? T.got : T.bag, who = nameOf(w, e), text = count(load) ? `${who} perdió el barco en el mar, con todo lo que llevaba: ${bundle(load)}` : `${who} perdió el barco en el mar`; T.bag = {}; T.got = {}; T.food = {}; m.path.length = 0; if (!m.aloft) { m.swim = 1; burst(p.x, p.y, 'splash', rng); }
      log(v, tick, text);
    },
    next(ctx, e, job, phase) { ctx.w.get(e, 'Brain').trade.phase = phase; job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); },
    // No hay camino: prueba de nuevo más tarde. A la tercera se vuelve, y si tampoco puede volver, se queda con lo que lleva encima.
    stuck(ctx, e) {
      const T = ctx.w.get(e, 'Brain').trade; if (!T) return 'FAIL';
      T.fails = (T.fails ?? 0) + 1;
      if (T.fails === 4 && T.phase === 'back' && T.lost && !T.move && !aboard(ctx.w, e)) return this.castaway(ctx, e);
      if (T.fails >= 3 && !aboard(ctx.w, e)) { if (['load', 'dock'].includes(T.phase) || T.fails > 12) this.drop(ctx, e); else if (['herd', 'pen', 'stow'].includes(T.phase)) { letGo(ctx.w, ctx.grid, T); T.phase = T.phase === 'herd' ? 'visit' : 'back'; } else if (T.phase === 'visit' || T.phase === 'deal') T.phase = T.sea ? 'return' : 'back'; }
      return 'FAIL';
    },
    // Se quedó sin barco del otro lado y por tierra no se vuelve: se va a vivir al pueblo adonde iba a comerciar, si lo reciben y puede llegar a pie (world/refuge.js).
    castaway(ctx, e) {
      const T = ctx.w.get(e, 'Brain').trade, v = townOf(ctx, T.from), u = townOf(ctx, T.to); if (!v || !u?.center || (u.race === 'neander') !== (ctx.w.get(e, 'Person').race === 'neander')) return 'FAIL';
      for (const bag of [T.bag, T.got]) for (const k in bag) T.food[k] = (T.food[k] ?? 0) + bag[k]; T.bag = {}; T.got = {}; T.by = null;
      if (v.caravan?.trader === e) v.caravan = null; T.move = 'Se quedó sin barco del otro lado del mar'; T.ask = 1; T.stuck = 1; T.phase = 'visit'; T.left = ctx.tick; return 'FAIL';
    },
    // Se terminó el viaje, bien o mal: lo que tenga pasa a su bolsa (o al almacén, si está al lado).
    drop(ctx, e, home = false) {
      const { w } = ctx, br = w.get(e, 'Brain'), T = br.trade; if (!T) return;
      const v = townOf(ctx, T.from), st = storeOf(w, v), near = st && w.has(v.storage, 'Position') && (home || gap(w.get(e, 'Position'), w.get(v.storage, 'Position')) < 3.2), to = near ? st : w.get(e, 'Inventory');
      for (const bag of [T.bag, T.got, T.food]) for (const k in bag) if (to) { const q = put(to, k, bag[k]); if (near) bag[k] = q; }
      if (T.herd) letGo(w, ctx.grid, T);
      if (near && v) homecoming(w, v, e, T, ctx.tick, townOf(ctx, T.to) ? factionOf(townOf(ctx, T.to)).name : 'otro pueblo');   // lo que trajo se reparte entre los que pusieron algo (world/ventures.js)
      if (v?.caravan?.trader === e) v.caravan = null;
      if (T.sea && w.has(T.sea.ship, 'Boat')) { const bt = w.get(T.sea.ship, 'Boat'); if (bt.out === e) bt.out = null; if (bt.crew === e) bt.crew = null; }
      br.trade = null; br.tradeAt = ctx.tick;
    },
    step(ctx, e, job) {
      const { w, grid, tick, rng, root } = ctx, br = w.get(e, 'Brain'), T = br.trade, n = w.get(e, 'Needs'), p = w.get(e, 'Position'), m = w.get(e, 'Mover');
      if (!T) return 'FAIL';
      if (T.lead != null) return this.ride(ctx, e, job);
      if (!job.ok) return this.stuck(ctx, e);
      if (n.hunger < 0.5 && tick % 20 === 0) { const k = Object.keys(T.food).find(k => T.food[k] > 0); if (k) { T.food[k]--; ate(w, e, k); n.hunger = Math.min(1, n.hunger + MEALS[k]); } }   // come de lo que llevó
      const v = townOf(ctx, T.from), u = townOf(ctx, T.to), bt = T.sea ? w.get(T.sea.ship, 'Boat') : null, q = T.sea ? w.get(T.sea.ship, 'Position') : null, skin = bt?.kind === 'umiak';
      if (!v || (T.sea && !bt)) { job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); }
      if (!T.sea && (T.phase === 'visit' || T.phase === 'deal') && u && tick - T.left > (T.phase === 'deal' || gap(p, w.get(u.storage, 'Position') ?? p) < gap(p, w.get(v.storage, 'Position') ?? p) ? 4 : 2.5) * TPD) {   // entre sustos y desvíos se le fue el tiempo. Si ya está más cerca de allá que de su casa, sigue un poco más
        log(v, tick, T.move ? `${nameOf(w, e)} pegó la vuelta: no pudo llegar a ${factionOf(u).name}` : `${nameOf(w, e)} pegó la vuelta sin comerciar con ${factionOf(u).name}: el viaje se hizo muy largo`); return this.next(ctx, e, job, 'back');
      }
      // El bote de cuero se empuja hasta el agua, y al llegar se lo sube a la orilla.
      if (job.shove) {
        const s = job.shove, k = 1 - --s.left / 45; q.x = s.a[0] + 0.5 + (s.b[0] - s.a[0]) * k; q.y = s.a[1] + 0.5 + (s.b[1] - s.a[1]) * k; if (s.in) { p.x = q.x; p.y = q.y - 0.15; }
        if (s.left > 0) return 'RUNNING';
        job.shove = null; job.act = null; return s.then();
      }
      if (T.phase === 'load') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const st = storeOf(w, v), inv = w.get(e, 'Inventory');
        if (T.move) {                                                      // se muda: lo que tiene encima es suyo; del almacén, solo algo para el camino
          if (!u) { this.drop(ctx, e); return 'DONE'; }
          let left = 4; for (const k of KEEPS) { const q = left > 0 ? take(st, k, Math.min(left, Math.floor(countOf(st, k) / 3))) : 0; if (q) { T.food[k] = q; left -= q; } }
          T.left = tick; log(v, tick, T.ask ? `${nameOf(w, e)} se quedó ${w.get(e, 'Sex')?.sex === 'F' ? 'sola' : 'solo'} y se va a pedir lugar en ${factionOf(u).name}` : T.sea ? `${nameOf(w, e)} se va de ${factionOf(v).name}: cruza el mar para vivir en ${factionOf(u).name}` : `${nameOf(w, e)} se va de ${factionOf(v).name}, a vivir en ${factionOf(u).name}`); return this.next(ctx, e, job, T.sea ? 'dock' : 'visit');
        }
        for (const k of Object.keys(inv.items)) { const q = take(inv, k, countOf(inv, k)); put(st, k, q); keepsOwn(v, e, k, q); }   // deja lo que traía
        if (!u || believes(w, e, root, v, u, tick) === 'war') { this.drop(ctx, e); return 'DONE'; }   // si no se enteró de la guerra, sale igual (world/tidings.js)
        const A = lots(w, v, e, T.gift), bag = loadFor(w, root, v, u, T, T.sea ? HOLD : Math.max(4, inv.cap), sums(A)); T.herd = T.sea || u.race ? [] : pickHerd(w, grid, v, u); if (!T.herd.length && count(bag) < (T.want ? (T.gift ? 0 : 1) : 3)) { this.drop(ctx, e); return 'DONE'; }   // ya no sobra nada que valga el viaje
        for (const c of T.herd) (grid.cowReserved ??= new Set()).add(c);
        if (T.herd.length && !T.sea) { let n = Math.floor(inv.cap / 2); for (const k in bag) { bag[k] = Math.min(bag[k], n); n -= bag[k]; } }   // arreando no carga tanto: a la vuelta trae lo que le paguen
        for (const k in bag) { const q = take(st, k, bag[k]); if (q) T.bag[k] = q; }
        const trusted = consign(w, v, e, T, tick, A), of = trusted?.length ? `, con cosas de ${trusted.length > 2 ? `${trusted.length} vecinos` : trusted.map(o => nameOf(w, o)).join(' y ')}` : '';
        for (const k of KEEPS) while (n.hunger < 0.9 && take(st, k, 1)) { ate(w, e, k); n.hunger = Math.min(1, n.hunger + MEALS[k]); }   // come bien antes de salir y lleva para el camino
        let left = 5; for (const k of KEEPS) { const q = left > 0 ? take(st, k, left) : 0; if (q) { T.food[k] = q; left -= q; } }
        T.left = tick; if (v.caravan) v.caravan.left = tick;
        const U = factionOf(u).name; log(v, tick, T.herd.length ? `${nameOf(w, e)} salió para ${U} con ${[herdText(w, T.herd), ...(count(T.bag) ? [bundle(T.bag)] : [])].join(' y ')}${of}` : !count(T.bag) ? `${nameOf(w, e)} fue a ${U} a buscar ${ITEM_NAMES[T.want]}` : T.sea ? `${nameOf(w, e)} zarpó a comerciar con ${U}: lleva ${bundle(T.bag)}${of}` : `${nameOf(w, e)} salió a comerciar con ${U}: lleva ${bundle(T.bag)}${of}`);
        return this.next(ctx, e, job, T.sea ? 'dock' : T.herd.length ? 'herd' : 'visit');
      }
      if (T.herd?.length) { const r = this.drive(ctx, e, job, v, u); if (r) return r; }
      if (T.phase === 'dock' || T.phase === 'return') {
        if (!arrived(ctx, e)) return 'RUNNING';
        if (T.phase === 'dock' && grid.storm && !br.canoe) { job.label = 'Esperando que pase la tormenta para salir al mar'; return 'RUNNING'; }
        if (skin && gap(p, q) > 3) return this.stuck(ctx, e);
        if (T.phase === 'dock' && T.move && crewWith(w, e).some(o => gap(w.get(o, 'Position'), p) > 3.5) && (T.hold = (T.hold ?? 0) + 1) < 1200) { job.label = 'Esperando a los que se van con él'; if (w.get(e, 'Sex')?.sex === 'F') job.label = 'Esperando a los que se van con ella'; return 'RUNNING'; }
        const back = T.phase === 'return', on = () => { if (T.move) for (const o of crewWith(w, e)) if (gap(w.get(o, 'Position'), p) < 5) { const O = w.get(o, 'Brain'); O.canoe = T.sea.ship; O.asleep = false; O.nextThink = tick; w.get(o, 'Mover').path.length = 0; } br.canoe = T.sea.ship; bt.ashore = false; bt.at = null; m.path.length = 0; p.x = q.x; p.y = q.y - 0.15; burst(q.x, q.y, 'splash', rng); return this.next(ctx, e, job, back ? 'sailback' : 'sail'); };
        if (!skin) return on();
        job.act = 'shake'; job.label = 'Empujando el bote al agua'; p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face;
        job.shove = { a: back ? T.sea.land : bt.land, b: back ? T.sea.water : bt.home, left: 45, then: on }; return 'RUNNING';
      }
      if (T.phase === 'sail' || T.phase === 'sailback') {
        m.path.length = 0; m.vx = m.vy = 0; p.dir = 'side'; p.x = q.x; p.y = q.y - 0.15; if (n.warm != null) n.warm = Math.min(1, n.warm + 0.0006);
        if (skin) {                                                      // un tiburón (world/shark-boat.js). Al barco de carga no se le arriman
          const sh = riding(ctx, e, job, bt, q);
          if (sh === 'fight') return 'RUNNING';
          if (sh === 'over') { fallIn(ctx, e, T.sea.ship, seaAt); return 'DONE'; }   // la carga va atada: queda en el bote
          if (T.phase === 'sail' && (sh === 'home' || bt.torn)) { const scared = job.vsShark && job.label, r = this.next(ctx, e, job, 'sailback'); if (scared) { job.was = job.label; job.label = scared; } return r; }
        }
        if (!skin && bt.def?.back && T.phase === 'sail') { const W = job.ward, r = this.next(ctx, e, job, 'sailback'); if (W) W.label = job.label; return r; }   // lo atacó un mutante y le queda más cerca su casa (world/ship-defense.js)
        if (T.phase === 'sail' && reberth(w, grid, u, T.sea, tick)) sail(ctx, T, T.sea.water);
        if (bt.path.length) return 'RUNNING';
        const back = T.phase === 'sailback', land = back ? (skin ? bt.land : footOf(w, bt)) : T.sea.land;
        const off = () => {
          br.canoe = null; if (skin) { settle(w, T.sea.ship, land); bt.at = back ? null : land; bt.atSea = back ? null : T.sea.water; if (back) { bt.out = null; mendLater(bt); } }
          else if (back) { bt.out = null; q.x = bt.home[0] + 0.5; q.y = bt.home[1] + 0.5; }
          const s = step1(grid, land, back ? bt.home : T.sea.water); p.x = s[0] + 0.5; p.y = s[1] + 0.5; burst(p.x, p.y, 'splash', rng); if (!grid.passable(...s)) m.swim = 1;
          for (const o of T.move ? crewWith(w, e) : []) { const O = w.get(o, 'Brain'), z = w.get(o, 'Position'); if (O.canoe !== T.sea.ship) continue; O.canoe = null; O.trade.lead = undefined; O.trade.sea = null; O.trade.left = tick; O.trade.phase = back ? 'back' : 'visit'; O.job = null; O.nextThink = tick; z.x = p.x; z.y = p.y; if (m.swim) w.get(o, 'Mover').swim = 1; }   // bajan todos
          return this.next(ctx, e, job, back ? 'back' : 'visit');
        };
        if (!skin) return off();
        job.label = 'Subiendo el bote a la orilla'; job.shove = { a: back ? bt.home : T.sea.water, b: land, left: 45, in: true, then: off }; return 'RUNNING';
      }
      if (T.phase === 'visit') {
        if (!arrived(ctx, e)) return 'RUNNING';
        if (!u) { job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : 'FAIL'; }
        if (T.ask && !asks(w, root, v, u, e, tick)) {                     // le dijeron que no (world/alone.js): se vuelve a lo suyo. El que ya no tiene cómo volver, se arma algo aparte
          if (!T.stuck) { T.said = 1; return this.next(ctx, e, job, 'back'); }
          this.drop(ctx, e); (grid.apart ??= []).push(e); return 'DONE';
        }
        if (T.move) { const inv = w.get(e, 'Inventory'), sea = T.sea; for (const k in T.food) put(inv, k, T.food[k]); if (sea && w.has(sea.ship, 'Boat') && w.get(sea.ship, 'Boat').out === e) w.get(sea.ship, 'Boat').out = skin ? null : e; arrive(w, root, v, u, e, tick); return 'DONE'; }
        if (atWarWith(root, v, u)) { learnThere(w, root, e, v, u, tick); log(v, tick, `${nameOf(w, e)} se volvió sin comerciar: ${factionOf(u).name} está en guerra con los suyos`); return this.next(ctx, e, job, T.sea ? 'return' : 'back'); }
        T.wait = 0; u.visits = (u.visits ?? 0) + 1; (u.guests ??= {})[v.id ?? 0] = [...v.center]; (v.guests ??= {})[u.id ?? 0] = [...u.center]; return this.next(ctx, e, job, 'deal');
      }
      if (T.phase === 'deal') {
        if (!arrived(ctx, e)) return 'RUNNING';
        const away = () => { job.host = null; return this.next(ctx, e, job, T.sea ? 'return' : 'back'); }, alone = !T.pact && job.talk == null;   // la espera corre solo mientras nadie lo atiende: ir y venir del almacén lleva su rato
        if (!u || atWarWith(root, v, u) || (T.wait = (T.wait ?? 0) + (alone && !ctx.clock.isNight ? 1 : 0)) > 2600) { if (u) log(v, tick, `${nameOf(w, e)} volvió de ${factionOf(u).name} con lo que había llevado: nadie salió a comerciar`); return away(); }
        if (alone && !ctx.clock.isNight && (T.idle = (T.idle ?? 0) + 1) > 700) T.direct = true;   // de día y nadie se acerca al puesto. De noche duermen: espera a que abran
        if (job.stall !== boothFor(w, u, T)) { job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); }   // lo levantaron o se vino abajo mientras esperaba
        const S = job.stall; job.spread = true; if (S != null) p.dir = 'up';   // tiende la manta con lo que trajo (render/yard.js), o lo apoya en el mostrador
        let h = job.host; const near = h != null && w.has(h, 'Brain') && gap(p, w.get(h, 'Position')) < 2.4, called = h != null && w.get(h, 'Brain')?.host?.e === e;
        if (called && w.get(h, 'Brain').job?.type !== 'Haggle' && tick - (job.askedAt ?? tick) > 50) { (job.busy ??= {})[h] = tick + 400; w.get(h, 'Brain').host = null; job.host = null; h = null; }   // lo llamó y sigue en lo suyo: le pide a otro
        const K = T.pact; if (h == null && K) {                          // ya había acordado y se fue un rato (el frío, la sed): si el otro sigue en eso, retoma
          const b = w.has(K.h, 'Brain') && w.get(K.h, 'Brain'); if (b && K.S === S && b.host?.e === e && b.job?.type === 'Haggle') { job.host = K.h; job.pact = K.d; job.askedAt = tick; return 'RUNNING'; } T.pact = null; T.direct = true; return 'RUNNING';
        }
        if (h == null || !w.has(h, 'Brain') || !called) {
          if (job.pact) { T.pact = job.pact = null; T.direct = true; return 'RUNNING'; } job.host = null; job.talk = null; if (tick % 40) return 'RUNNING';
          h = findHost(ctx, e, u, job.busy); if (h == null) { job.label = ctx.clock.isNight ? `Esperando que se despierte alguien en ${factionOf(u).name}` : `Esperando que alguien de ${factionOf(u).name} pueda atender`; return 'RUNNING'; }
          job.host = h; job.askedAt = tick; w.get(h, 'Brain').host = { e, until: tick + 900 }; w.get(h, 'Brain').nextThink = tick; return 'RUNNING';
        }
        const deal = d => {
          closeDeal(w, root, v, u, T, roomFor(w, e, T), e, h, tick, 1, d, S); job.act = null; job.pact = T.pact = null;
          const beasts = T.herd?.length ? this.sell(ctx, e, h, v, u, T) : false;
          if (count(d.give) + count(d.get) || beasts) { fxText(p.x, p.y - 1, '¡Trato hecho!', '#f2c94c', 'people'); practice(ctx, e, 'trade', 0.08); practice({ ...ctx, village: u }, h, 'trade', 0.04); bond(w, e, h, 0.06, false); bond(w, h, e, 0.06, false); }
          else log(v, tick, poor(w, u) ? `${nameOf(w, e)} volvió de ${factionOf(u).name} con lo que había llevado: allá no les sobraba nada` : `${nameOf(w, e)} no llegó a un trato en ${factionOf(u).name}`);
          T.want = null; if (w.has(h, 'Brain')) w.get(h, 'Brain').host = null;
          if (beasts) { job.host = null; return this.next(ctx, e, job, 'pen'); }
          return away();
        };
        if (job.pact) {                                                    // ya acordaron: espera a que le traigan lo que falta del almacén
          const H = w.get(h, 'Brain').host; if (H.ready && inBooth(w, h, S)) return deal(job.pact);
          job.label = `Esperando que ${nameOf(w, h)} traiga del almacén lo que acordaron`; return 'RUNNING';
        }
        if (!near) { job.label = `Mostrando lo que trajo a ${factionOf(u).name}`; return 'RUNNING'; }
        const o = w.get(h, 'Position'); if (S == null) p.dir = 'side'; p.face = Math.sign(o.x - p.x) || p.face; job.talk ??= 150; job.label = `Regateando con ${nameOf(w, h)}`; job.act = job.talk % 60 < 22 ? 'pat' : null;
        if (--job.talk > 0) return 'RUNNING';
        const d = agree(w, root, v, u, T, roomFor(w, e, T), 1 + pull(w, e) - pull(w, h), h); job.act = null;
        if (S != null) {                                                   // en el puesto está solo una parte: el resto hay que ir a buscarlo
          const has = onCounter(w, S), miss = {}; for (const k in d.get) if ((has[k] ?? 0) < d.get[k]) miss[k] = d.get[k] - (has[k] ?? 0);
          if (count(miss)) { if (!inBooth(w, h, S)) { job.talk = 20; return 'RUNNING'; } job.pact = d; T.pact = { d, h, S }; Object.assign(w.get(h, 'Brain').host, { fetch: miss, until: tick + 1800 }); return 'RUNNING'; }
        }
        return deal(d);
      }
      // de vuelta en casa
      if (!arrived(ctx, e)) return 'RUNNING';
      if (following(w, e, T).length && roomIn(grid, v)) return this.next(ctx, e, job, 'stow');   // no los quisieron: vuelven a su corral antes de descargar
      if (T.move && !T.said) log(v, tick, `${nameOf(w, e)} no pudo irse y volvió a ${factionOf(v).name}`);
      this.drop(ctx, e, true); return 'DONE';   // el castillo es ancho: ya llegó aunque el centro quede lejos
    },
    // Arreando: los busca en el corral, los espera si se atrasan y los deja adentro. Devuelve el resultado del paso, o null si puede seguir con lo suyo.
    drive(ctx, e, job, v, u) {
      const { w, grid, tick } = ctx, T = w.get(e, 'Brain').trade, p = w.get(e, 'Position'), m = w.get(e, 'Mover');
      if (T.phase === 'herd') {
        const c = job.cow; if (c == null || !w.has(c, 'Livestock') || w.has(c, 'Carcass')) { T.herd = T.herd.filter(o => o !== c); return this.next(ctx, e, job, 'herd'); }
        const q = w.get(c, 'Position'); if (gap(p, q) < 1.8) { m.path.length = 0; p.face = Math.sign(q.x - p.x) || p.face; takeRope(w, grid, e, c, tick); return this.next(ctx, e, job, 'herd'); }
        if (arrived(ctx, e)) return (job.miss = (job.miss ?? 0) + 1) > 12 ? this.stuck(ctx, e) : this.next(ctx, e, job, 'herd'); return 'RUNNING';   // se movió: va otra vez
      }
      const L = following(w, e, T); T.herd = L; if (!L.length) { if (T.phase === 'pen' || T.phase === 'stow') return this.next(ctx, e, job, 'back'); return null; }
      if (T.phase === 'pen' || T.phase === 'stow') {
        for (const c of L) if (!(T.phase === 'pen' && T.keep?.includes(c)) && penOf(grid, w.get(c, 'Position')) >= 0) { const ls = w.get(c, 'Livestock'); ls.led = false; ls.leader = null; ls.penned = true; T.herd = T.herd.filter(o => o !== c); }
        if (!T.herd.some(c => T.phase === 'stow' || !T.keep?.includes(c))) return this.next(ctx, e, job, 'back');   // T.keep: los que no le compraron, vuelven con él
        if (--job.left < -600) { letGo(w, grid, T); return this.next(ctx, e, job, 'back'); }
        if (arrived(ctx, e) && tick % 30 === 0) { const ok = this.go(ctx, e, { ...job }); if (!ok) return this.stuck(ctx, e); }   // ellos entran atrás: da otra vuelta adentro
        return this.lag(ctx, e, job, L) ?? 'RUNNING';
      }
      return ['visit', 'back'].includes(T.phase) ? this.lag(ctx, e, job, L) : null;
    },
    // El que se quedó atrás: se para a esperarlo. Si no llega en un buen rato, sigue sin él.
    lag(ctx, e, job, L) {
      const { w, grid } = ctx, p = w.get(e, 'Position'), far = Math.max(...L.map(c => gap(p, w.get(c, 'Position'))));
      if (!job.lag && far > 4) { job.lag = 1; job.was = job.label; }
      if (!job.lag) return null;
      if (far > 2.2 && job.lag++ < 500) { w.get(e, 'Mover').path.length = 0; job.label = `Esperando a que lo alcance${L.length > 1 ? 'n' : ''} ${herdText(w, L)}`; return 'RUNNING'; }
      if (far > 2.2) { const T = w.get(e, 'Brain').trade, lost = L.filter(c => gap(p, w.get(c, 'Position')) > 2.2); letGo(w, grid, { herd: lost }); T.herd = T.herd.filter(c => !lost.includes(c)); }
      job.lag = 0; job.label = job.was; job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e);
    },
    // Lo que pagan por los animales. Sale del almacén de allá; los animales son de todos, así que lo que traen también.
    sell(ctx, e, h, v, u, T) {
      const { w, grid, tick } = ctx, F = following(w, e, T), pen = roomIn(grid, u), S = storeOf(w, u); if (!F.length || !pen || !S) return false;
      const A = { ...viewOf(w, v) }; for (const k in T.got) A.items[k] = (A.items[k] ?? 0) + T.got[k];
      const all = lots(w, u, h, T.gift), B = { ...viewOf(w, u), sell: sums(all) }, room = w.get(e, 'Inventory').cap - count(T.got) - count(T.bag); let L = null, pay = null;
      for (const X of [F, ...(F.length > 1 ? F.map(c => [c]) : [])]) if (!pay && pen.cap - pen.cows >= X.length && (pay = payFor(w, grid, A, B, v, u, X, room, T.gift))) L = X;   // todos, o si no les alcanza, uno
      if (!pay) return false; T.keep = F.filter(c => !L.includes(c));
      for (const k in pay) { pay[k] = take(S, k, pay[k]); T.got[k] = (T.got[k] ?? 0) + pay[k]; }
      closeSide(w, u, h, all, { give: {}, get: pay }, tick); if (T.by) { T.put ??= {}; T.put[0] = (T.put[0] ?? 0) + Object.entries(pay).reduce((n, [k, q]) => n + q * VALUE[k], 0); }
      const names = herdText(w, L), text = `${nameOf(w, e)}, de ${factionOf(v).name}, dejó ${names} en ${factionOf(u).name}${count(pay) ? ` a cambio de ${bundle(pay)}` : ', de regalo'}`;
      v.deals = [...(v.deals ?? []), { to: u.id ?? 0, give: {}, get: pay, beasts: names, at: tick }].slice(-12); for (const t of [v, u]) log(t, tick, text, true);
      const E = (grid.eth ??= {}); E.arreo = (E.arreo ?? 0) + L.length; return true;
    },
    end(ctx, e, job) {
      const { w } = ctx; job.act = null;
      if (job.host != null && w.get(job.host, 'Brain')?.host?.e === e) w.get(job.host, 'Brain').host = null;
      if (job.boat == null || !w.has(job.boat, 'Boat')) return;
      const bt = w.get(job.boat, 'Boat'), br = w.get(e, 'Brain'); if (bt.crew === e) { bt.crew = null; bt.path = []; bt.moving = false; }
      if (w.get(e, 'Mover')?.aloft) br.canoe = null;                      // se lo llevaron por el aire
      if (job.shove && bt.kind === 'umiak' && br.canoe == null && br.trade) settle(w, job.boat, br.trade.phase === 'return' ? br.trade.sea.land : bt.land);
    },
  },

  // El que atiende al que vino a comerciar: se acerca y se queda hasta que se ponen de acuerdo.
  Haggle: {
    label: 'Yendo a ver qué trajo el comerciante',
    start(ctx, e, job) {
      const { w } = ctx, H = w.get(e, 'Brain').host; job.to = H?.e; job.ok = false; if (H == null || !w.has(H.e, 'Position')) return;
      const S = w.get(H.e, 'Brain').job?.stall ?? null, who = keeperOf(w, S);
      job.ok = S != null && (who == null || who === e) ? toBooth(ctx, e, job, S) : goTo(ctx, e, tileOf(w.get(H.e, 'Position')), { maxNodes: 6000 });   // si hay puesto, atiende desde atrás del mostrador
      if (!job.ok) w.get(e, 'Brain').host = null;
    },
    step(ctx, e, job) {
      const { w } = ctx, b = w.get(e, 'Brain'), H = b.host, S = job.booth ?? null; if (!job.ok) return 'FAIL'; if (!H || !w.has(job.to, 'Position')) return 'DONE';
      const p = w.get(e, 'Position'), q = w.get(job.to, 'Position'), store = storeOf(w, ctx.village);
      if (S != null) {
        if (stallOf(w, ctx.village) !== S || keeperOf(w, S) !== e) return 'FAIL';
        if (H.fetch && !H.ready) {                                         // va al almacén a buscar lo que falta, y vuelve
          if (!job.trip) { job.trip = 1; job.seat = null; job.label = `Yendo al almacén a buscar ${bundle(H.fetch)}`; if (!store || !goTo(ctx, e, tileOf(w.get(ctx.village.storage, 'Position')))) return 'FAIL'; return 'RUNNING'; }
          if (job.trip === 1) {
            if (!arrived(ctx, e)) return 'RUNNING';
            if (gap(p, w.get(ctx.village.storage, 'Position')) > 4.2) return 'FAIL';
            const inv = w.get(e, 'Inventory'); job.hold = {};
            for (const k of Object.keys(inv.items)) { const q = take(inv, k, countOf(inv, k)); put(store, k, q); keepsOwn(ctx.village, e, k, q); }   // deja lo suyo, para que entre
            for (const k in H.fetch) { const q = put(inv, k, Math.min(H.fetch[k], countOf(store, k))); if (q) { take(store, k, q); job.hold[k] = q; } }
            job.trip = 2; job.label = `Llevando al puesto ${bundle(job.hold)}`; return toBooth(ctx, e, job, S) ? 'RUNNING' : 'FAIL';
          }
          const into = slipIn(ctx, e, job, S); if (into === null) return 'FAIL'; if (!into) return 'RUNNING';
          const box = w.get(S, 'Inventory'), inv = w.get(e, 'Inventory'); let more = false;
          for (const k in job.hold) { const q = put(box, k, Math.min(job.hold[k], countOf(inv, k))); take(inv, k, q); H.fetch[k] -= q; }   // lo apoya en el mostrador
          for (const k in H.fetch) { if (!(H.fetch[k] > 0)) delete H.fetch[k]; else if (countOf(store, k) > 0) more = true; }
          if (more && count(job.hold)) { job.trip = 0; H.until = ctx.tick + 1800; } else H.ready = true;   // no le entró todo: otra vuelta
          return 'RUNNING';
        }
        const into = slipIn(ctx, e, job, S); if (into === null) return 'FAIL'; if (!into) return 'RUNNING';
        p.dir = 'down'; job.label = `Regateando con ${nameOf(w, job.to)}`; return gap(p, q) > 3 && !H.ready ? 'FAIL' : 'RUNNING';   // con todo listo, lo espera aunque se haya ido a calentar
      }
      if (!arrived(ctx, e)) return 'RUNNING';
      if (gap(p, q) > 2.4) return 'FAIL';
      p.dir = 'side'; p.face = Math.sign(q.x - p.x) || p.face; job.label = `Regateando con ${nameOf(w, job.to)}`; return 'RUNNING';
    },
    end(ctx, e, job) { const { w } = ctx; w.get(e, 'Brain').host = null; const st = job.booth != null && w.get(job.booth, 'Structure'); if (st && st.keeper === e) st.keeper = null; },
  },
};
// Los que se mudan en el barco que lleva e.
const crewWith = (w, e) => [...w.query('Person', 'Brain', 'Health')].filter(o => w.get(o, 'Brain').trade?.lead === e && !w.has(o, 'Carcass')).sort((a, b) => a - b);
// El primer lugar firme al bajar del barco.
export function step1(grid, [x, y], [wx, wy]) { const dx = Math.sign(x - wx), dy = Math.sign(y - wy); for (const [a, b] of [[0, 0], [dx, dy], [dy, dx], [-dy, -dx]]) if (grid.passable(x + a, y + b)) return [x + a, y + b]; return [x, y]; }
