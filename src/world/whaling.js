// Aprovechar las ballenas: las que deja el mar y, solo para un pueblo muy avanzado, las que salen a cazar.
// · La ballena varada. El que pasa y ve una ballena muerta en la playa avisa en el pueblo (village.whales). Va el que quiere, con cuchillo si
//   tiene, y corta la grasa, los huesos y la carne mientras está fresca. Todo sale de ese cuerpo (o.blub, o.bon, o.meat) y se termina.
//   La grasa se derrite en una olla en el almacén (receta whaleoil, workshops.js) y da aceite: para las lámparas (lamps.js) o para comer.
// · El barco ballenero. Hace falta castillo (o un campamento que ya sea cabaña), puerto, herrería, casas de piedra y mucha gente (advanced). El líder lo propone cuando
//   falta aceite; suben los que se animan (crewScore), entre 3 y 4. Buscan donde las vieron, el arponero clava el arpón, la ballena
//   arrastra el barco hasta cansarse y puede cortar la soga o golpear el barco. Al costado sacan la grasa y la derriten a bordo.
// · Cuidan que no se acaben: cuentan las que vieron estos días. No tocan crías, madres con cría ni preñadas, y tienen que quedar dos parejas.
// Lo que hace la ballena está en whales.js; los gestos de la gente, en ai/jobs/whale-jobs.js.
import { meatIn } from '../entities/meat.js';
import { onesOf } from './kinds.js';
import { hourOf } from '../core/calendar.js?v=922';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { burst } from '../core/fx.js';
import { countOf, put } from '../entities/inventory.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf } from '../ai/mind.js';
import { nameOf } from './family.js';
import { allVillages } from './kingdoms.js';
import { BOATS, seaRoute } from './fishing.js';
import { openSpot, seaWetAt } from './sea.js';
import { shipScare } from './whales.js';
import { die } from './critter-mind.js';
import { skill } from './skills.js';
import { respect } from './claims.js?v=922';
import { castleOf } from './castle.js?v=922';

const BLUB = 45, BONES = 10, FRESH = 3 * TPD;                             // grasa y huesos de una ballena adulta; hasta cuándo sirve la carne para la gente
const SEEN = 12 * TPD, EYES = 16, LOOKOUT = 21;                          // cuánto se acuerdan de una ballena; desde dónde la ven en tierra y desde el palo del barco
const CREW_MIN = 3, CREW_MAX = 4, OUT = Math.round(TPD * 1.2);
const say = (v, tick, text) => { (v.log ??= []).push({ day: Math.floor(tick / TPD) + 1, text }); if (v.log.length > 30) v.log.shift(); };
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const has = (w, e) => e != null && w.has(e, 'Structure');
const uidOf = o => o.uid ??= 1 + Math.floor(Math.random() * 2 ** 30);

// ---- el cuerpo ----
export const isWhaleBody = o => o.k === 'stranded' && o.what === 'whale' && o.dead && !o.gone && !o.bones;
export function stock(o) {                                               // lo que se le puede sacar
  const s = (o.sz ?? 1) ** 2;
  o.blub ??= Math.round(BLUB * s); o.bon ??= Math.max(1, Math.round(BONES * s));
  return o;
}
export const freshMeat = o => (o.t0 ?? 12 * TPD) - o.t < FRESH;
export const bodyById = (grid, bid) => (grid.critters ?? []).find(o => o.bid === bid && isWhaleBody(o)) ?? null;
const meatGoal = people => people * 4;
export const wantsMeat = (o, store, people) => freshMeat(o) && o.meat > 6 && meatIn(store) < meatGoal(people);
const useful = (o, store, people) => { stock(o); return o.blub > 0 || o.bon > 0 || wantsMeat(o, store, people); };

// ---- quién las vio ----
const eyesOf = w => { const out = []; for (const e of w.query('Person', 'Position', 'Brain')) { const b = w.get(e, 'Brain'); if (!b.asleep && !b.inside) out.push([e, w.get(e, 'Position'), w.get(e, 'Home')?.village ?? 0]); } return out; };
const showing = (o, tick) => (o.dp ?? 0) < 0.35 || tick - (o.spout ?? -1e9) < 60 || o.s === 'breach';   // abajo no se la ve
const note = (v, o, tick) => { (v.seenWhales ??= {})[uidOf(o)] = [tick, Math.round(o.x), Math.round(o.y), o.sex === 'M' ? 1 : 0, o.young ? 0 : 1]; };
function lookAround(w, grid, towns, tick) {
  const whales = (grid.critters ?? []).filter(o => !o.gone && (isWhaleBody(o) && o.tow == null || o.k === 'whale' && !o.away && showing(o, tick)));
  if (!whales.length) return;
  for (const [e, p, vid] of eyesOf(w)) {
    const v = towns.find(t => (t.id ?? 0) === vid); if (!v) continue;
    for (const o of whales) {
      if (Math.abs(o.x - p.x) > EYES || Math.abs(o.y - p.y) > EYES || Math.hypot(o.x - p.x, o.y - p.y) > EYES) continue;
      if (o.k === 'whale') { note(v, o, tick); continue; }
      if (o.afloat || (v.whales ??= []).some(q => q.bid === o.bid)) continue;
      v.whales.push({ bid: o.bid, at: tick, by: e });
      say(v, tick, `${nameOf(w, e)} encontró una ballena muerta en la playa y avisó a todos`); tally(grid, 'avisaBallena');
    }
  }
}

// ---- la varada: quién va ----
export const flensers = (w, bid) => { let n = 0; for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'Flense' && j.bid === bid) n++; } return n; };
export function bodyFor(ctx, e, store, people) {
  const { w, grid, village: v } = ctx, p = w.get(e, 'Position'), bar = v?.whales?.length ? respect(ctx, e, 'game') : null;
  let best = null, bd = 70;
  for (const q of v?.whales ?? []) {
    const o = bodyById(grid, q.bid); if (!o || o.afloat || !useful(o, store, people)) continue;
    const d = Math.hypot(o.x - p.x, o.y - p.y) + (bar?.(Math.floor(o.y) * grid.w + Math.floor(o.x)) ?? 0);
    if (d < bd) { bd = d; best = o; }
  }
  return best;
}
export function flenseScore(ctx, e, { job, store, room, people, lowStock }) {
  const v = ctx.village; if (job === 'Flense') return 0.95;
  if (!v?.whales?.length || !store || room < 5) return 0;
  const h = hourOf(ctx.tick); if (h < 6 || h > 18.5) return 0;
  const o = bodyFor(ctx, e, store, people);
  if (!o || flensers(ctx.w, o.bid) >= Math.max(2, Math.ceil(people / 3))) return 0;
  return 0.8 + mindOf(ctx.w, e).active * 0.1 + mindOf(ctx.w, e).curious * 0.05 + (lowStock && wantsMeat(o, store, people) ? 0.1 : 0);
}

// ---- el pueblo muy avanzado ----
const shipOf = (w, v) => { for (const b of w.query('Boat')) { const bt = w.get(b, 'Boat'); if (bt.kind === 'whaler' && (bt.village ?? 0) === (v.id ?? 0) && has(w, bt.dock)) return b; } return null; };
const adultsOf = (w, v) => { let n = 0; for (const e of w.query('Person', 'Home')) if ((w.get(e, 'Home').village ?? 0) === (v.id ?? 0) && lifeStage(w, e) !== 'young') n++; return n; };
export function advanced(w, v) {
  const stone = (v.huts ?? []).filter(h => (w.get(h, 'Structure')?.level ?? 1) >= 3).length;
  return (castleOf(w, v) != null || (w.get(v.storage, 'Structure')?.level ?? 0) >= 2) && has(w, v.port) && has(w, v.smithy) && stone >= 5 && adultsOf(w, v) >= 14;
}
const oilGoal = v => 16 + (v.huts?.length ?? 0) * 4;
// De las que vieron estos días: ¿pueden sacar una de ese sexo y que queden dos parejas?
function spare(v, sex, tick) {
  const n = [0, 0];
  for (const [at, , , m, adult] of Object.values(v.seenWhales ?? {})) if (adult && tick - at < SEEN) n[m]++;
  const m = sex === 'M' ? 1 : 0;
  return n[m] > 2 && n[1 - m] >= 2;
}
function fair(grid, v, o, tick) {                                         // las que se pueden cazar
  return o.k === 'whale' && !o.gone && !o.away && !o.young && !o.preg && o.s !== 'beached' && !onesOf(grid, 'whale').some(c => c.k === 'whale' && c.young && c.mom === o && !c.gone) && spare(v, o.sex, tick);
}
function plan(w, grid, v, tick) {
  for (const [k, q] of Object.entries(v.seenWhales ?? {})) if (tick - q[0] > SEEN) delete v.seenWhales[k];
  if (v.whales) v.whales = v.whales.filter(q => bodyById(grid, q.bid));
  if (v.auto === false && shipOf(w, v) == null) return;
  const store = w.get(v.storage, 'Inventory'), ship = shipOf(w, v), lead = v.leader != null && w.has(v.leader, 'Person') ? v.leader : null;
  if (!store) return;
  if (ship == null) {
    const want = lead != null && advanced(w, v) && countOf(store, 'oil') < oilGoal(v) && Object.keys(v.seenWhales ?? {}).length > 0;
    if (want && !v.wantWhaler) say(v, tick, `${nameOf(w, lead)} quiere que el pueblo tenga un barco grande para salir a cazar ballenas`);
    v.wantWhaler = want;
    return;
  }
  v.wantWhaler = false;
  const bt = w.get(ship, 'Boat'), h = hourOf(tick);
  if (v.whaleCall || bt.trip || lead == null || h < 6 || h > 9 || (v.whaleNext ?? 0) > tick || held(bt) > 0 || grid.weather === 'storm' || v.evac || v.raid) return;
  if (countOf(store, 'oil') >= oilGoal(v)) return;
  v.whaleNext = tick + 2 * TPD;
  if (!spare(v, 'M', tick) && !spare(v, 'F', tick)) {
    if (tick - (v.whaleSpare ?? -1e9) > 10 * TPD) { v.whaleSpare = tick; say(v, tick, 'Vieron pocas ballenas: este año el barco ballenero no sale'); tally(grid, 'perdonanBallenas'); }
    return;
  }
  v.whaleCall = { id: tick, ship, until: tick + 800 };
  bt.hands = []; bt.hull ??= 1;
  say(v, tick, `${nameOf(w, lead)} propuso salir a cazar una ballena: busca quién se anime a subir`);
}

// ---- la tripulación ----
export const held = bt => Object.values(bt.hold?.items ?? {}).reduce((a, b) => a + b, 0);
export const holdOf = bt => { const H = bt.hold ??= { items: {}, cap: BOATS.whaler.hold }; H.cap ??= BOATS.whaler.hold; return H; };
const calledTo = (w, v) => { let n = 0; for (const e of w.query('Person', 'Brain')) { const j = w.get(e, 'Brain').job; if (j?.type === 'WhaleHunt' && (w.get(e, 'Home')?.village ?? 0) === (v.id ?? 0)) n++; } return n; };
export function crewScore(ctx, e, { job, n }) {
  const { w, village: v, tick } = ctx, b = w.get(e, 'Brain'), c = v?.whaleCall;
  if (job === 'WhaleHunt') return b.job.aboard ? 4 : 1;                  // en alta mar no se baja
  if (!c) return 0;
  if (b.whaleSay?.id !== c.id) {                                         // lo piensa una vez por salida: el valiente y el curioso se animan; el que la pasó mal, no tanto
    const m = mindOf(w, e), h = w.get(e, 'Health'), scared = b.sailFear != null && tick - b.sailFear < 20 * TPD;
    const able = !w.has(e, 'Pregnancy') && !w.has(e, 'Sick') && !w.has(e, 'Leader') && !w.has(e, 'Soldier') && !w.has(e, 'Healer') && v.caravan?.trader !== e && h.hp > h.max * 0.7;
    b.whaleSay = { id: c.id, yes: able && m.bold * 0.6 + m.curious * 0.25 + ctx.rng() * 0.3 - (scared ? 0.35 : 0) > 0.42 };
    tally(ctx.grid, b.whaleSay.yes ? 'seAnimaABallenas' : 'noVaABallenas');
  }
  return b.whaleSay.yes && n.energy > 0.55 && n.hunger > 0.45 && calledTo(w, v) < CREW_MAX ? 1 : 0;
}
export const shipToUnload = (w, v) => { const s = v ? shipOf(w, v) : null, bt = s != null ? w.get(s, 'Boat') : null; return bt && !bt.trip && !bt.path.length && held(bt) > 0 ? s : null; };
export function unloadScore(ctx, e, { job, room }) {
  if (job === 'UnloadShip') return 0.95;
  if (room < 5 || shipToUnload(ctx.w, ctx.village) == null) return 0;
  let n = 0; for (const o of ctx.w.query('Person', 'Brain')) if (ctx.w.get(o, 'Brain').job?.type === 'UnloadShip') n++;
  return n < 4 ? 0.9 : 0;
}

// ---- la salida ----
const at = p => [Math.floor(p.x), Math.floor(p.y)];
function sailTo(grid, bt, p, x, y) { bt.path = seaRoute(grid, at(p), [Math.floor(x), Math.floor(y)], 'whaler') ?? []; return bt.path.length > 0; }
const whaleBy = (grid, uid) => onesOf(grid, 'whale').find(o => o.k === 'whale' && !o.gone && o.uid === uid) ?? null;
const DOING = { sail: 'Buscando ballenas desde el barco', chase: 'Persiguiendo una ballena', tow: 'Aguantando: la ballena arrastra el barco', flense: 'Sacando la grasa y derritiéndola a bordo', home: 'Volviendo al puerto' };
export const tripText = T => DOING[T?.ph] ?? 'Esperando para zarpar';
function hurtHand(w, grid, v, bt, rng, tick) {
  const e = bt.hands[Math.floor(rng() * bt.hands.length)], h = w.get(e, 'Health'); if (!h) return;
  h.hp -= h.max * (0.08 + rng() * 0.14); if (h.hp <= 0) h.cause = 'ballena';
  w.get(e, 'Brain').sailFear = tick; tally(grid, 'heridoPorBallena');
  say(v, tick, `La ballena golpeó el barco con la cola y lastimó a ${nameOf(w, e)}`);
}
function nextSpot(grid, v, T, rng, p, tick) {                              // adonde las vieron; si ahí ya no están, a recorrer
  const known = Object.entries(v.seenWhales ?? {}).filter(([k, q]) => q[4] && tick - q[0] < SEEN && !T.been.includes(+k)).sort((a, b) => Math.hypot(a[1][1] - p.x, a[1][2] - p.y) - Math.hypot(b[1][1] - p.x, b[1][2] - p.y))[0];
  if (known) { T.been.push(+known[0]); return [known[1][1], known[1][2]]; }
  return openSpot(grid, rng, 6, [p.x, p.y], 26);
}
const goHome = (grid, bt, p, why) => { bt.trip.ph = 'home'; bt.trip.why ??= why; bt.trip.pulled = false; bt.trip.act = 0; bt.path = []; };
const free = (grid, T) => { const o = whaleBy(grid, T.tgt); if (o) { o.line = null; o.shipFear = grid.tickNow ?? 0; if (o.s === 'hooked') { o.s = 'flee'; o.t = 0; } } T.pulled = false; };

// Los atacan (ship-defense.js): cortan la soga y sueltan lo que llevaban al costado. why: además, se vuelven; null: se quedan a pelear.
export function breakOff(w, grid, ship, why) {
  const bt = w.get(ship, 'Boat'), T = bt.trip; if (!T || T.ph === 'home') return;
  if (T.ph === 'flense') { const o = grid.critters.find(q => isWhaleBody(q) && q.of === T.of); if (o) o.tow = null; if (held(bt) > 0) T.got = true; }
  if (T.ph === 'tow' || T.ph === 'chase') free(grid, T);
  if (why || T.ph === 'flense') goHome(grid, bt, w.get(ship, 'Position'), why ?? 'tuvieron que soltar la ballena'); else { T.ph = 'sail'; T.tgt = null; }
}

function voyage(w, grid, v, ship, bt, rng, tick) {
  const T = bt.trip, p = w.get(ship, 'Position'), harp = bt.hands[0], bow = [p.x + 1.8 * (p.face ?? 1), p.y];
  if (T.act && tick > T.act) T.act = 0;
  if (bt.hands.length < 2 && T.ph !== 'home') { free(grid, T); goHome(grid, bt, p, 'quedaron muy pocos a bordo'); }
  if (tick % 20 === 0) for (const o of onesOf(grid, 'whale')) if (o.k === 'whale' && !o.gone && !o.away && showing(o, tick) && Math.hypot(o.x - p.x, o.y - p.y) < LOOKOUT) note(v, o, tick);   // el que mira desde el palo
  if (T.ph === 'sail' || T.ph === 'chase') {
    if (tick > T.until) { goHome(grid, bt, p, 'no pudieron con ninguna'); return; }
    if (tick % 20 === 0) {
      let best = null, bd = LOOKOUT;
      for (const o of onesOf(grid, 'whale')) { if (o.k !== 'whale' || !showing(o, tick)) continue; const d = Math.hypot(o.x - p.x, o.y - p.y) - (o.uid === T.tgt ? 5 : 0); if (d < bd && fair(grid, v, o, tick)) { bd = d; best = o; } }
      if (best) { if (T.ph === 'sail') tally(grid, 'avistanBallena'); T.ph = 'chase'; T.tgt = uidOf(best); T.lx = best.x; T.ly = best.y; T.saw = tick; }
      else if (T.ph === 'chase' && tick - T.saw > 700) { T.ph = 'sail'; T.tgt = null; bt.path = []; }
    }
  }
  if (T.ph === 'sail') {
    if (bt.path.length) return;
    if (++T.looks > 9) { goHome(grid, bt, p, 'no encontraron ninguna que se pudiera cazar'); return; }
    const q = nextSpot(grid, v, T, rng, p, tick); if (q) sailTo(grid, bt, p, q[0], q[1]);
    return;
  }
  if (T.ph === 'chase') {
    const o = whaleBy(grid, T.tgt); if (!o) { T.ph = 'sail'; return; }
    const d = Math.hypot(o.x - p.x, o.y - p.y);
    if (d < 3.2 && (o.dp ?? 0) < 0.3) {                                   // a tiro: el arponero, parado en la proa
      bt.path = []; if (Math.abs(o.x - p.x) > 0.3) p.face = Math.sign(o.x - p.x);
      if (tick < (T.cd ?? 0)) return;
      T.cd = tick + 70; T.act = tick + 14; T.shot = [tick, o.x, o.y];
      if (rng() < 0.4 + skill(w, harp, 'hunt') * 0.25 + skill(w, harp, 'fish') * 0.1) {
        o.vh = Math.max(0.15, (o.vh ?? 1) - 0.12); o.line = ship; o.s = 'hooked'; o.t = 0; o.tire = 0; o.up = 0;
        shipScare(grid, o, tick); T.ph = 'tow'; T.pulled = true; T.len = 3.4; T.t0 = tick; burst(o.x, o.y, 'splash', rng); tally(grid, 'arponea');
      } else { o.shipFear = tick; o.s = 'flee'; o.t = 0; o.up = 0; burst(o.x + 0.8, o.y, 'splash', rng); tally(grid, 'erraArpon'); }
      return;
    }
    if (tick % 30 === 0 || (!bt.path.length && tick % 10 === 0)) sailTo(grid, bt, p, T.lx, T.ly);
    return;
  }
  if (T.ph === 'tow') {
    const o = whaleBy(grid, T.tgt); if (!o || o.line !== ship) { T.pulled = false; T.ph = 'sail'; T.tgt = null; return; }
    bt.path = [];
    const dx = o.x - p.x, dy = o.y - p.y, d = Math.hypot(dx, dy) || 1;
    if (o.tire > 0.7) T.len = Math.max(1.7, T.len - 0.004);               // se cansa: los de a bordo van recogiendo la soga
    if (d > T.len) {
      const k = Math.min(0.09, d - T.len), nx = p.x + dx / d * k, ny = p.y + dy / d * k;
      if (seaWetAt(grid, nx, ny)) { p.x = nx; p.y = ny; if (Math.abs(dx) > 0.4) p.face = Math.sign(dx); } else if (d > T.len + 2.5) { say(v, tick, 'La ballena se metió entre las rocas y se cortó la soga'); free(grid, T); T.ph = 'sail'; T.tgt = null; tally(grid, 'cortaSoga'); return; }
    }
    if (tick % 90 === 0) {
      const might = (1 - o.tire) * (0.5 + (o.fat ?? 0.5) * 0.5) * (o.vh ?? 1);
      if (rng() < 0.07 * might) { say(v, tick, 'Una ballena arponeada cortó la soga y se escapó'); free(grid, T); T.ph = 'sail'; T.tgt = null; T.looks += 2; tally(grid, 'cortaSoga'); return; }
      if (d < 3.8 && rng() < 0.05 + 0.14 * might) {                       // un coletazo contra el casco
        bt.hull = Math.max(0, (bt.hull ?? 1) - 0.14 - rng() * 0.16); burst(p.x, p.y, 'splash', rng); burst(p.x, p.y - 0.3, 'wood', rng); hurtHand(w, grid, v, bt, rng, tick);
        if (bt.hull < 0.35) { say(v, tick, 'El barco ballenero quedó muy golpeado: cortaron la soga y se vuelven'); free(grid, T); goHome(grid, bt, p, 'el barco quedó muy golpeado'); return; }
      }
    }
    if (o.tire > 0.8 && d < 2.6 && tick >= (T.cd ?? 0)) {                  // agotada, al lado del barco: la lanza
      T.cd = tick + 60; T.act = tick + 14; o.vh = (o.vh ?? 1) - 0.2 - rng() * 0.12; burst(o.x, o.y, 'splash', rng);
      if (o.vh <= 0) { T.of = uidOf(o); T.ph = 'flense'; T.pulled = false; T.cd = 0; T.wait = tick; die(o, 'cazado'); tally(grid, 'cazaBallena'); say(v, tick, `El barco ballenero cazó una ballena: ${nameOf(w, harp)} llevaba el arpón`); }
    }
    return;
  }
  if (T.ph === 'flense') {
    const o = grid.critters.find(q => isWhaleBody(q) && q.of === T.of), H = holdOf(bt);
    if (!o) { if (tick - T.wait > 30) goHome(grid, bt, p, 'perdieron la ballena'); return; }
    if (o.tow == null) { o.tow = ship; o.x = p.x; o.y = p.y + 0.75; o.hx = p.face; }
    stock(o); T.fire = tick;                                              // el horno de a bordo quema los chicharrones de la misma ballena
    if (tick % 45) return;
    const room = H.cap - held(bt);
    if (o.blub > 0 && room > 0) { const k = Math.min(1, o.blub); o.blub -= k; put(H, 'oil', k); }
    if (o.meat > 6 && meatIn(H) < 24 && room > 1) { o.meat -= 3; const car = w.get(o.ce, 'Carcass'); if (car?.whale === o.bid) car.meat = Math.min(car.meat, o.meat); put(H, 'whaleMeat', 1); }
    if (o.bon > 0 && tick % 135 === 0 && room > 2) { o.bon--; put(H, 'bones', 1); }
    if (rng() < 0.3) burst(p.x - 0.3 * p.face, p.y - 1.1, 'smoke', rng);
    if (o.blub <= 0 || held(bt) >= H.cap) { o.tow = null; T.got = true; goHome(grid, bt, p); }   // lo que queda, para los tiburones
    return;
  }
  // de vuelta
  const [hx, hy] = bt.home;
  if (Math.hypot(hx + 0.5 - p.x, hy + 0.5 - p.y) < 0.3) return dock(w, grid, v, ship, bt, tick);
  if (!bt.path.length && !sailTo(grid, bt, p, hx, hy)) dock(w, grid, v, ship, bt, tick);
}
function dock(w, grid, v, ship, bt, tick) {
  const p = w.get(ship, 'Position'), T = bt.trip, H = holdOf(bt);
  p.x = bt.home[0] + 0.5; p.y = bt.home[1] + 0.5; bt.path = [];
  if (T && bt.hands?.length) say(v, tick, T.got || held(H) ? `Volvió el barco ballenero con ${countOf(H, 'oil')} de aceite, ${meatIn(H)} de carne y ${countOf(H, 'bones')} de huesos` : `Volvió el barco ballenero sin nada: ${T.why ?? 'no hubo suerte'}`);
  bt.trip = null; bt.crew = null;                                        // los de a bordo bajan (ai/jobs/whale-jobs.js)
}

// Todos los pasos, justo antes de mover los barcos.
export function whalingSystem(w, grid, root, rng, tick) {
  if (!root) return;
  const out = grid.shipsOut = [], towns = allVillages(root);
  if (tick % 40 === 0) lookAround(w, grid, towns, tick);
  if (tick % 100 === 0) for (const v of towns) if (v.storage != null) plan(w, grid, v, tick);
  for (const s of w.query('Boat', 'Position')) {
    const bt = w.get(s, 'Boat'); if (bt.kind !== 'whaler') continue;
    const v = towns.find(t => (t.id ?? 0) === (bt.village ?? 0)), p = w.get(s, 'Position'); if (!v) continue;
    const call = v.whaleCall?.ship === s ? v.whaleCall : null;
    if (bt.hands) bt.hands = bt.hands.filter(e => { const j = w.get(e, 'Brain')?.job; return w.has(e, 'Health') && j?.type === 'WhaleHunt' && j.aboard; });
    if (bt.trip) {
      if (!bt.hands?.length) { free(grid, bt.trip); dock(w, grid, v, s, bt, tick); continue; }
      out.push({ id: s, x: p.x, y: p.y });
      if (!bt.def?.hold) voyage(w, grid, v, s, bt, rng, tick);             // peleando contra un mutante, no van a ningún lado (ship-defense.js)
    } else if (call) {
      const n = bt.hands?.length ?? 0;
      if (n >= CREW_MAX || (tick > call.until && n >= CREW_MIN)) {
        v.whaleCall = null; bt.crew = bt.hands[0];
        bt.hands.sort((a, b) => skill(w, b, 'hunt') - skill(w, a, 'hunt'));   // el que mejor caza lleva el arpón
        bt.trip = { ph: 'sail', until: tick + OUT, looks: 0, been: [], tgt: null };
        say(v, tick, `Zarpó el barco ballenero con ${n} a bordo`); tally(grid, 'zarpaBallenero');
      } else if (tick > call.until) { v.whaleCall = null; say(v, tick, 'No se juntó gente para el barco ballenero: no salió'); }
    } else if (!bt.path.length && (Math.floor(p.x) !== bt.home[0] || Math.floor(p.y) !== bt.home[1])) { p.x = bt.home[0] + 0.5; p.y = bt.home[1] + 0.5; }   // (partida recién cargada: amanece en el puerto)
    if (!bt.trip && (bt.hull ?? 1) < 1 && tick % 100 === 0) bt.hull = Math.min(1, bt.hull + 0.012);   // en el puerto lo van arreglando
  }
  for (const v of towns) if (v.whaleCall && !w.has(v.whaleCall.ship, 'Boat')) v.whaleCall = null;
}

// ---- la ficha ----
export function strandedWhaleText(o) {
  if (o.bones) return '';
  stock(o);
  return `Los aldeanos que la encuentran le sacan la grasa (quedan ${o.blub}), los huesos (${o.bon})${freshMeat(o) ? ' y la carne, que todavía está fresca' : '; la carne ya no está buena para la gente'}. La grasa se derrite en una olla y da aceite`;
}
