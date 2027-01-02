// La marcha de una raza contra otro pueblo, o para ayudar a un aliado (quién la decide y quién va: world/race-war.js). Todo está en Brain.march: si lo interrumpe
// el sueño o que se cierre la partida, sigue desde ahí.
//   arm: busca un arma y algo de comer en su almacén · muster: se junta con los demás alrededor del tótem o de la boca del túnel, hasta que quien guía dice que salen
//   go: marcha · loot: entra al almacén y se lleva lo que puede · homes: se mete en una casa (world/sack-homes.js) · guard: (si vino a ayudar) pelea con los atacantes y se queda un rato · back: vuelve a su casa
// A quien no pelea no se le pega. El que se rinde o ve que son muchos menos se vuelve solo.
import { CRY } from '../../world/war-chief.js?v=924';
import { award, hates, spooked } from '../../world/renown.js?v=924';
import { forceOf } from '../../world/mettle.js?v=924';
import { findPath } from '../pathfinding.js';
import { tileOf } from '../senses.js';
import { mindOf } from '../mind.js';
import { floatText, burst } from '../../core/fx.js';
import { TICKS_PER_DAY as TPD } from '../../core/time.js';
import { countOf, put, take, total } from '../../entities/inventory.js';
import { ate } from '../../world/stress.js';
import { nameOf } from '../../world/family.js';
import { feel } from '../../world/feelings.js';
import { armedOf, lancer } from '../../world/armed.js';
import { allVillages, factionOf } from '../../world/kingdoms.js';
import { blowNow, engage, jolt } from '../../world/melee.js?v=924';
import { attackOf, defenseOf, giveUp, yielded } from '../../world/military.js';
import { raceArmOf, smashed, sweep, volley } from '../../world/race-strike.js?v=924';
import { homing, invaders, invaderNear, struckBy } from '../../world/invaders.js?v=924';
import { guardHit } from '../../world/shield.js';
import { hasSpear, SPEAR_USES } from '../../world/hunting.js';
import { bundle, count, FOOD, refuses } from '../../world/market.js';
import { relation } from '../../world/diplomacy.js';
import { storeOf, viewOf } from '../../world/trade.js?v=924';
import { canFlash } from '../../world/alien-folk.js?v=924';
import { settle } from '../../world/umiak.js?v=924';
import { goes, helps, marchers, stoodBy, warLog } from '../../world/race-war.js?v=924';
import { doorOf as sillOf, goFront, startVisit } from '../doorway.js?v=924';
import { atHomeDoor, entersHomes, homeFirst, pickHome, roomIn, sackHome, whoseHome } from '../../world/sack-homes.js?v=924';
import { HANDS, takeSeats } from '../../world/war-fleet.js?v=924';
import { fleetGo, fleetStep, homeward, lateBoats } from './fleet-steps.js?v=924';
import { KEEPS, MEALS, ROAD } from './trade-jobs.js';

const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), arrived = (ctx, e) => !ctx.w.get(e, 'Mover').path.length, id = v => v?.id ?? 0, room = inv => Math.max(0, (inv.cap ?? 8) - total(inv));
const goTo = (ctx, e, [tx, ty], opts) => { const [x, y] = tileOf(ctx.w.get(e, 'Position')), path = findPath(ctx.grid, x, y, tx, ty, { adjacent: true, maxNodes: 20000, gates: true, ...opts }); ctx.w.get(e, 'Mover').path = path ?? []; return path != null; };
const townOf = (ctx, k) => allVillages(ctx.root).find(v => id(v) === k) ?? null;
const doorOf = (w, v) => (v?.storage != null && w.has(v.storage, 'Position') ? tileOf(w.get(v.storage, 'Position')) : null);
const FIGHTING = new Set(['Defend', 'Repel', 'Succor', 'Stand', 'Raid', 'March']);
const WAIT = 420;                                                          // hasta cuánto esperan a los que dijeron que iban

// Desde ai/utility.js, después de los puntajes de cada raza. raw: lo que sentía antes de que su raza ordenara las ganas.
export function warScores(ctx, e, S, raw) {
  const { w, grid, tick, village: v } = ctx, b = w.get(e, 'Brain'), h = w.get(e, 'Health'), cur = b.job?.type; if (!v) return;
  if (v.race && !(S.Defend > 0)) {                                         // (los guerreros salen con Defend: army-jobs.js) atacan el pueblo: cada raza se defiende a su manera
    if (v.race === 'alien') {
      const x = !b.asleep && !b.inside ? invaderNear(ctx, e, 5) : null;
      if (x != null && canFlash(b, tick)) S.Flash = 3.4; else if (raw.Repel > 0 && mindOf(w, e).bold > 0.62) S.Repel = raw.Repel; else if (x != null && h.hp > 0) S.Hide = Math.max(S.Hide ?? 0, 1.8);
    } else if (raw.Repel > 0) { S.Repel = raw.Repel; S.TreeHide = 0; }
  }
  let M = b.march;
  if (!M && !b.trade && !b.envoy) {
    if (v.band && !v.band.left && goes(w, v, e, tick)) M = b.march = { from: id(v), to: v.band.to, what: 'raid', phase: 'arm', at: tick, food: {} };
    else { const t = helps(ctx, e); if (t) { M = b.march = { from: id(v), to: id(t), what: 'help', phase: !w.get(e, 'Soldier')?.weapon && !lancer(w, e) && !hasSpear(w, e) && v.race !== 'elf' && v.race !== 'alien' && Math.hypot(w.get(v.storage, 'Position').x - w.get(e, 'Position').x, w.get(v.storage, 'Position').y - w.get(e, 'Position').y) < 8 ? 'arm' : 'go', at: tick, food: {} }; warLog(v, tick, `${nameOf(w, e)} vio el humo de ${factionOf(t).name} y salió a ayudar`); } }
  }
  if (!M || (cur !== 'March' && tick < (b.cooldown?.March ?? 0))) return;
  const back = homing(M), near = ['arm', 'build', 'muster'].includes(M.phase);
  if (near && (S.Repel > 0 || S.Defend > 0)) return;                                         // todavía está en casa y los atacan: primero eso
  for (const k in S) if (!ROAD.has(k) || k === 'Envoy' || k === 'Caravan' || k === 'Lookout' || k === 'Wander' || (!back && k === 'WarmUp')) S[k] = 0;
  if (!back && h.hp > h.max * 0.4) S.Flee = S.Hide = S.TakeCover = S.Defend = 0;   // ya decidió ir: el miedo lo tuvo antes
  S.March = near ? 1.5 : back ? (M.over ? 1.6 : 1.35) : 1.9;
}

const foeable = (w, o, tick) => { const b = w.get(o, 'Brain'), h = w.get(o, 'Health'); return b && h && !b.inside && !b.asleep && !w.has(o, 'Carcass') && h.hp > h.max * 0.25 && !yielded(w, o, tick); };
// A quién enfrenta: si vino a atacar, a los que se le plantan; si vino a ayudar, a los atacantes.
function foeNear(ctx, e, M, u) {
  const { w, grid, tick } = ctx, p = w.get(e, 'Position'), me = w.get(e, 'Home')?.village ?? 0; let best = null, bd = M.what === 'help' ? 14 : 6;
  const L = foesBy(ctx, e, M, u);
  for (const o of L) { if (!foeable(w, o, tick) || (M.skip?.o === o && tick < M.skip.until)) continue; const d = gap(p, w.get(o, 'Position')) - (o === M.foe ? 1 : 0) - (hates(w, e, o) ? 3 : 0); if (d < bd) { bd = d; best = o; } }
  return best;
}
function foesBy(ctx, e, M, u) {
  const { w, grid, tick } = ctx, me = w.get(e, 'Home')?.village ?? 0;
  return M.what === 'help' ? invaders(w, grid, u, tick) : [...w.query('Person', 'Health', 'Home')].filter(o => { const hb = w.get(o, 'Brain'), t = w.get(o, 'Home').village ?? 0; return t !== me && ((t === id(u) && (FIGHTING.has(hb?.job?.type) || w.has(o, 'Soldier'))) || (hb?.march?.what === 'help' && hb.march.to === id(u)) || (hb?.job?.type === 'Succor' && hb.job.town === id(u))); });
}
// Un lugar alrededor del centro donde se junta cada uno, sin pararse encima de otro.
function musterSpot(ctx, e, v) {
  const { w, grid } = ctx, [cx, cy] = doorOf(w, v), n = marchers(w, v).filter(o => o !== e && w.get(o, 'Brain').march.spot).map(o => w.get(o, 'Brain').march.spot);
  for (const r of [3, 4, 5]) for (let k = 0; k < 14; k++) { const a = Math.PI / 2 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * Math.PI / 7, x = Math.round(cx + Math.cos(a) * r), y = Math.round(cy + Math.sin(a) * r * 0.8); if (grid.inside(x, y) && grid.passable(x, y) && !n.some(q => Math.abs(q[0] - x) < 2 && q[1] === y)) return [x, y]; }
  return [cx, cy + 2];
}

// Por dónde mete la mano en el almacén: cada uno por su lado.
function lootSpot(ctx, e, u) {
  const { w, grid } = ctx, [cx, cy] = doorOf(w, u), p = w.get(e, 'Position'), L = [...w.query('Person', 'Brain')].filter(o => o !== e).map(o => w.get(o, 'Brain').march?.hand).filter(Boolean); let best = null, bd = 1e9;
  for (let y = cy - 2; y <= cy + 2; y++) for (let x = cx - 3; x <= cx + 3; x++) { if (!grid.inside(x, y) || !grid.passable(x, y) || L.some(q => Math.abs(q[0] - x) < 2 && q[1] === y)) continue; const d = Math.hypot(x - cx, y - cy) * 3 + Math.hypot(x - p.x, y - p.y) * 0.3; if (d < bd) { bd = d; best = [x, y]; } }
  return best;
}

// ¿Es el primero en entrar? Una vez por guerra.
const firstIn = (v, u, tick) => { const r = relation(v, id(u)); if (r.state !== 'war' || r.breach === r.since) return false; r.breach = r.since; return true; };
export const WAR_JOBS = {
  March: {
    label: 'Marchando con los suyos',
    start(ctx, e, job) { job.next = 0; job.ok = this.go(ctx, e, job); },
    go(ctx, e, job) {
      const { w } = ctx, b = w.get(e, 'Brain'), M = b.march; if (!M) return false; const v = townOf(ctx, M.from), u = townOf(ctx, M.to), home = doorOf(w, v), to = doorOf(w, u), U = u ? factionOf(u).name : 'el otro pueblo', mv = w.get(e, 'Mover');
      if (!home && b.canoe == null) { b.march = null; return false; } if (!to && !homing(M)) M.phase = homeward(M, b.canoe);
      const sea = fleetGo(ctx, e, job, M, v, U); if (sea !== undefined) return sea; job.phase = M.phase; job.act = null; mv.run = false;
      if (M.phase === 'arm') { job.label = M.what === 'help' ? `Agarrando un arma para ir a ayudar a ${U}` : v.band?.sea ? 'Agarrando un arma y tablas para los botes' : `Agarrando un arma: van a marchar contra ${U}`; mv.run = M.what === 'help'; return goTo(ctx, e, home); }
      if (M.phase === 'muster') { M.spot ??= musterSpot(ctx, e, v); job.label = 'Juntándose con los que van a pelear'; return goTo(ctx, e, M.spot, { adjacent: false }) || goTo(ctx, e, home); }
      if (M.phase === 'go') { job.label = M.what === 'help' ? `Corre a ayudar a ${U}` : `Marchando contra ${U}`; mv.run = M.what === 'help'; return goTo(ctx, e, to); }
      if (M.phase === 'loot') { job.label = `Llevándose lo que puede de ${U}`; mv.run = true; job.shown = 0; if (sillOf(w, u.storage)) { M.hand = null; return goFront(ctx, e, u.storage) || goTo(ctx, e, to); } M.hand = lootSpot(ctx, e, u); return (M.hand && goTo(ctx, e, M.hand, { adjacent: false })) || goTo(ctx, e, to); }
      if (M.phase === 'homes') { job.shown = 0; mv.run = true; if (M.house == null || !w.has(M.house, 'Structure')) return false; job.label = `Va a entrar en ${whoseHome(w, M.house)}`; return goFront(ctx, e, M.house); }
      if (M.phase === 'guard') { job.label = `Cuidando a la gente de ${U}`; return gap(w.get(e, 'Position'), w.get(u.storage, 'Position')) < 9 || goTo(ctx, e, to); }
      job.label = yielded(w, e, ctx.tick) ? 'Herido, vuelve a su casa' : count(M.got ?? {}) ? `Volviendo con ${bundle(M.got)}` : M.what === 'help' ? `Volviendo de ayudar a ${U}` : 'Volviendo de la pelea'; return goTo(ctx, e, home);
    },
    to(ctx, e, job, phase) { const b = ctx.w.get(e, 'Brain'), M = b.march; M.phase = phase === 'back' ? homeward(M, b.canoe) : phase; M.foe = null; M.hand = null; if (M.phase !== 'homes') M.house = null; if (M.phase === 'return') M.hold = 0; job.ok = this.go(ctx, e, job); return job.ok ? 'RUNNING' : this.stuck(ctx, e); },
    // Ya está adentro del pueblo: una casa, si se anima y le queda lugar; el almacén, si todavía no fue; o se vuelve.
    onward(ctx, e, job, v, u, home) {
      const { w, tick } = ctx, M = w.get(e, 'Brain').march, room = roomIn(w, e) > 0; M.house = room && (home ?? entersHomes(w, v, e, !!M.bare)) ? pickHome(ctx, e, u, M.done ??= []) : null;
      if (M.house != null) return this.to(ctx, e, job, 'homes'); if (room && !M.store) return this.to(ctx, e, job, 'loot');
      const r = relation(v, id(u)); if (!r.sated && count(M.got ?? {})) r.sated = tick; feel(w, e, 'orgullo', `entró en ${factionOf(u).name}`, tick, 300); return this.to(ctx, e, job, 'back');
    },
    stuck(ctx, e) { const b = ctx.w.get(e, 'Brain'), M = b.march; if (!M) return 'FAIL'; M.fails = (M.fails ?? 0) + 1; if (b.canoe != null) return 'FAIL';
      if (M.over) { if (M.fails > 60) { warLog(townOf(ctx, M.from), ctx.tick, `${nameOf(ctx.w, e)} quedó del otro lado del mar, sin bote para volver`); b.march = null; } else if (M.fails > 2) M.phase = 'return'; return 'FAIL'; }
      if (M.wood && M.fails > 2) { put(ctx.w.get(e, 'Inventory'), 'wood', M.wood); M.wood = 0; } if (M.fails > 8 || (M.fails > 2 && ['arm', 'build', 'muster', 'dock'].includes(M.phase))) { b.march = null; if (b.called) b.called.go = false; } else if (M.fails > 2) M.phase = 'back'; return 'FAIL'; },
    step(ctx, e, job) {
      const { w, grid, tick, rng, root } = ctx, b = w.get(e, 'Brain'), M = b.march; if (!M) return 'DONE'; if (!job.ok) return this.stuck(ctx, e);
      const v = townOf(ctx, M.from), u = townOf(ctx, M.to), h = w.get(e, 'Health'), n = w.get(e, 'Needs'), p = w.get(e, 'Position'), mv = w.get(e, 'Mover'); if (!v) { b.march = null; if (b.canoe != null) { b.canoe = null; mv.swim = 1; } return 'DONE'; }
      if (n.hunger < 0.45 && tick % 20 === 0) { const k = Object.keys(M.food).find(k => M.food[k] > 0); if (k) { M.food[k]--; ate(w, e, k); n.hunger = Math.min(1, n.hunger + MEALS[k]); } }
      if (!homing(M) && (!u || (M.what === 'raid' && relation(v, M.to).state !== 'war') || tick - M.at > (M.ship != null || v.band?.sea ? 3 : 1.5) * TPD)) return this.to(ctx, e, job, 'back');   // firmaron la paz por el camino
      const sea = fleetStep(ctx, e, job, M, v, u, this); if (sea !== undefined) return sea;
      if (M.phase === 'arm') {
        if (!arrived(ctx, e)) return 'RUNNING'; const st = storeOf(w, v), inv = w.get(e, 'Inventory');
        for (const k of Object.keys(inv.items)) put(st, k, take(inv, k, countOf(inv, k)));
        if (!w.get(e, 'Soldier')?.weapon && !lancer(w, e) && !hasSpear(w, e) && take(st, 'spear', 1)) w.add(e, 'Spear', { uses: SPEAR_USES, stone: countOf(st, 'stone') > 0 });
        for (const k of KEEPS) while (n.hunger < 0.9 && take(st, k, 1)) { ate(w, e, k); n.hunger = Math.min(1, n.hunger + MEALS[k]); }
        let left = 3; for (const k of KEEPS) { const q = left > 0 ? take(st, k, left) : 0; if (q) { M.food[k] = q; left -= q; } }
        const B = v.band?.sea; if (B && M.what === 'raid') {               // las tablas, entre todos
          const q = Math.min(7, Math.max(0, B.need - B.taken), Math.max(3, Math.ceil(B.need / (B.spots.length * HANDS)))) || (B.pile < 1 && M.k != null ? 4 : 0); M.wood = (M.wood ?? 0) + (q ? take(st, 'wood', q) : 0); B.taken += M.wood; return this.to(ctx, e, job, 'build');
        }
        return this.to(ctx, e, job, M.what === 'help' ? 'go' : 'muster');
      }
      if (M.phase === 'muster') {
        const B = v.band; if (!B) { b.march = null; return 'DONE'; } const sail = B.sea, next = sail ? 'dock' : 'go'; if (B.left) { if (sail && M.ship == null) { b.march = null; return 'DONE'; } return this.to(ctx, e, job, next); }
        if (!arrived(ctx, e)) return 'RUNNING'; M.ready ??= tick; const c = w.get(sail?.spots[M.k]?.ship ?? v.storage, 'Position') ?? w.get(v.storage, 'Position'); p.dir = 'side'; p.face = Math.sign(c.x - p.x) || p.face; job.act = (tick + e * 37) % 160 < 50 ? 'shake' : null;
        job.label = B.by === e ? 'Dándoles ánimo a los que van a pelear' : 'Esperando la orden de salir'; if (B.by === e && job.act && tick % 40 === 0) floatText(p.x, p.y - 1, CRY[v.race] ?? '¡Por los nuestros!', '#ffcf7a', 'people');
        const L = marchers(w, v), ready = L.filter(o => w.get(o, 'Brain').march.ready != null); if (tick % 10 || (ready.length < L.length && tick - M.ready < (sail ? 1200 : WAIT)) || tick - B.at < 250 || ready.length < 2) return tick - M.ready > (sail ? 3000 : 900) ? (b.march = null, 'DONE') : 'RUNNING';
        B.left = tick; B.n = ready.length; if (sail) { takeSeats(w, B, ready); B.n = ready.filter(o => w.get(o, 'Brain').march.ship != null).length; } warLog(v, tick, `${ready.length} ${sail ? 'salieron al mar para' : 'salieron a'} pelear contra ${factionOf(u).name}: ${ready.slice(0, 4).map(o => nameOf(w, o)).join(', ')}${ready.length > 4 ? ' y otros' : ''}`, true);
        for (const o of ready) { const ob = w.get(o, 'Brain'); ob.nextThink = tick; } if (sail && M.ship == null) { b.march = null; return 'DONE'; } return this.to(ctx, e, job, next);
      }
      if (M.phase === 'back') {
        if (!arrived(ctx, e)) return 'RUNNING'; const st = storeOf(w, v), inv = w.get(e, 'Inventory');
        if (st && gap(p, w.get(v.storage, 'Position')) < 4) for (const k of Object.keys(inv.items)) put(st, k, take(inv, k, countOf(inv, k)));
        if (st) { for (const k in M.food) put(st, k, M.food[k]); if (M.wood) put(st, 'wood', M.wood); } b.march = null; return 'DONE';
      }
      // ---- allá ----
      if (M.dazed > tick) { mv.path.length = 0; mv.run = false; job.lands = 0; job.act = 'cover'; job.label = 'Encandilado: no ve nada'; if (M.dazed - tick < 3) { M.dazed = 0; if ((M.shone ?? 0) > 1 && mindOf(w, e).bold < 0.65) return this.to(ctx, e, job, 'back'); job.ok = this.go(ctx, e, job); } return 'RUNNING'; }
      if (job.fought) {
        if (yielded(w, e, tick) || giveUp(w, e, M.foe, tick) || h.hp < h.max * 0.35) { feel(w, e, 'miedo', 'casi no la cuenta', tick, 300); return this.to(ctx, e, job, 'back'); }
        if (tick % 30 === 0 && M.what === 'raid') { const L = marchers(w, v), up = L.filter(o => !yielded(w, o, tick) && !homing(w.get(o, 'Brain').march)).length; if (up / Math.max(1, v.band?.n ?? L.length) < 0.75 - 0.6 * mindOf(w, e).bold) { feel(w, e, 'miedo', 'vio caer a los suyos', tick, 300); return this.to(ctx, e, job, 'back'); } }
      }
      if (tick % 4 === 0 || M.foe == null || !w.has(M.foe, 'Health')) { const x = foeNear(ctx, e, M, u); if (x !== M.foe) { M.foe = x; job.lands = 0; job.chase = 0; } }
      if (M.foe != null) {
        if (M.what === 'raid' && spooked(w, e, M.foe, tick)) return this.to(ctx, e, job, 'back');   // sabe quién es, y no se anima (renown.js)
        const x = M.foe; job.label = `Peleando contra ${nameOf(w, x)}`; job.fought = true; const shot = volley(ctx, e, x, job), arm = raceArmOf(w, e); if (shot === 0) { job.chase = 0; return 'RUNNING'; }
        const near = shot ? 'there' : engage(ctx, e, x, job, { maxNodes: 900 }); if (!shot) job.act = near === 'there' ? 'fight' : null;
        if (near === 'there') job.chase = 0; else if (near === 'no' || ++job.chase > 160) { M.skip = { o: x, until: tick + 150 }; M.foe = null; return 'RUNNING'; }
        if (!shot && blowNow(ctx, e, job, near === 'there', (arm?.every ?? 18) + Math.floor(rng() * 8)) !== 'hit') return 'RUNNING';
        const f = w.get(x, 'Health'), q = w.get(x, 'Position'); let dmg = (arm ? attackOf(w.get(e, 'Soldier')) * (shot || 1) * 0.8 : 5 + 7 * Math.min(1.6, armedOf(w, e))) * (shot ? 1 : forceOf(w, e)) * (0.7 + 0.6 * rng()); sweep(ctx, e, x, foesBy(ctx, e, M, u), dmg); if (w.has(x, 'Soldier')) dmg = smashed(w, e, dmg, guardHit(w, x, p, dmg, tick, rng)) * (1 - defenseOf(w.get(x, 'Soldier')) * 0.6);
        f.hp -= dmg; f.cause = 'guerra'; struckBy(w, e, x, tick); burst(q.x, q.y - 0.5, 'dust', rng); floatText(q.x, q.y - 1, '¡Zas!', '#ffb070'); jolt(ctx, x, e);
        if (M.what === 'help') stoodBy(w, root, v, u, e, tick); if (f.hp > 0) giveUp(w, x, e, tick); return 'RUNNING';
      }
      if (job.act) { job.act = null; job.ok = this.go(ctx, e, job); return 'RUNNING'; }   // terminó de pelear: retoma lo suyo
      if (M.what === 'help') {
        const on = invaders(w, grid, u, tick).length > 0 || u.smoke > tick;
        if (M.phase === 'go') { if (gap(p, w.get(u.storage, 'Position')) < 8) return this.to(ctx, e, job, 'guard'); if (!on) return this.to(ctx, e, job, 'back'); return arrived(ctx, e) ? this.to(ctx, e, job, 'guard') : 'RUNNING'; }
        if (on) M.calm = tick; M.calm ??= tick; return tick - M.calm > 260 ? this.to(ctx, e, job, 'back') : 'RUNNING';
      }
      if (M.phase === 'go' && lateBoats(w, v, M, tick)) { mv.path.length = 0; job.held = true; job.label = 'Esperando que bajen los de los otros botes'; return 'RUNNING'; } if (job.held) { job.held = false; job.ok = this.go(ctx, e, job); return 'RUNNING'; }
      if (!arrived(ctx, e)) return 'RUNNING';
      if (M.phase === 'go') { if (M.what === 'raid' && firstIn(v, u, tick)) award(w, e, 'wall', { of: factionOf(u).name }); return this.onward(ctx, e, job, v, u, homeFirst(w, v, e, M.at)); }
      if (M.phase === 'homes') {
        const h = M.house; if (h == null || !w.has(h, 'Structure') || !atHomeDoor(w, e, h)) { if (h != null) (M.done ??= []).push(h); return this.onward(ctx, e, job, v, u); }
        if (!job.shown) { job.shown = 1; job.label = `Saqueando ${whoseHome(w, h)}`; if (startVisit(ctx, e, h, true)) return 'RUNNING'; }
        const got = sackHome(ctx, e, v, u, h, true); M.got ??= {}; for (const k in got) M.got[k] = (M.got[k] ?? 0) + got[k]; (M.done ??= []).push(h); return this.onward(ctx, e, job, v, u);
      }
      if (gap(p, w.get(u.storage, 'Position')) > 4.5) { job.ok = this.go(ctx, e, job); return (M.tries = (M.tries ?? 0) + 1) < 5 && job.ok ? 'RUNNING' : this.stuck(ctx, e); }   // mudaron el campamento
      if (!job.shown && sillOf(w, u.storage)) { job.shown = 1; if (startVisit(ctx, e, u.storage, true)) { job.left = 1; return 'RUNNING'; } }   // por la puerta, como en las casas: nadie mete la mano a través de la pared
      job.left ??= 45; job.act = 'pat'; if (--job.left > 0) return 'RUNNING'; job.act = null;
      const st = storeOf(w, u), inv = w.get(e, 'Inventory'), r = relation(v, id(u)), T = viewOf(w, v), had = M.got ?? {}; M.got = {};
      for (const k of [...Object.keys(r.taken ?? {}), ...FOOD]) { if (refuses(T, k)) continue; const q = take(st, k, Math.min(room(inv), Math.ceil(countOf(st, k) / 2))); if (q > 0) { put(inv, k, q); M.got[k] = (M.got[k] ?? 0) + q; } }   // la mitad de lo que hay, como mucho: vienen a cobrarse, no a matarlos de hambre
      if (!r.sated) { r.sated = tick; u.sacked = (u.sacked ?? 0) + 1; u.sackedAt = tick; const t = `Gente de ${factionOf(v).name} entró en ${factionOf(u).name}${count(M.got) ? ` y se llevó ${bundle(M.got)}` : ', y no encontró nada que llevarse'}`; for (const a of [v, u]) warLog(a, tick, t, true); }
      M.store = 1; M.bare = !count(M.got); for (const k in had) M.got[k] = (M.got[k] ?? 0) + had[k]; return this.onward(ctx, e, job, v, u);
    },
    end(ctx, e, job) { const b = ctx.w.get(e, 'Brain'), bt = job.boat != null ? ctx.w.get(job.boat, 'Boat') : null; job.act = null; if (bt?.crew === e) { bt.crew = null; bt.path = []; bt.moving = false; } if (job.shove && b.canoe == null && bt) settle(ctx.w, job.boat, bt.at ?? bt.land); job.shove = null; if (ctx.w.get(e, 'Mover')?.aloft) b.canoe = null; b.swing = null; ctx.w.get(e, 'Mover').run = false; },
  },
};
// Lo que piensa el que se mete en una casa ajena.
export const homeThought = (w, e) => { const m = mindOf(w, e); return m.social > 0.6 ? 'Acá vive gente… Agarro algo y salgo.' : m.bold > 0.6 ? 'A ver qué guardan acá adentro.' : 'Rápido, antes de que vuelvan.'; };
export function raidThought(w, e) { const j = w.get(e, 'Brain').job; return j.phase === 'homes' ? homeThought(w, e) : null; }
export function marchThought(w, e) {
  const b = w.get(e, 'Brain'), M = b.march, bold = mindOf(w, e).bold; if (!M) return 'Ya está. A casa.'; if (M.dazed) return '¡Mis ojos! ¡No veo nada!';
  if (M.foe != null) return bold > 0.6 ? '¡Vengan de a uno!' : '¡Que no me agarre, que no me agarre!';
  if (M.phase === 'build') return bold > 0.6 ? 'Con esto llegamos hasta su puerta.' : 'Que no entre agua, que no entre agua.'; if (M.phase === 'dock' || M.phase === 'sail') return bold > 0.6 ? '¡Remen, que ya se ve la costa!' : 'Si nos damos vuelta acá, no llega nadie.'; if (M.phase === 'salvage') return bold > 0.6 ? 'Nos rompieron el bote. Hacemos otro y listo.' : 'Sin bote, tan lejos de casa… Hay que armar uno, y rápido.'; if (M.phase === 'return') return '¡Al bote! No me quiero quedar acá.';
  if (homing(M)) return yielded(w, e, b.nextThink ?? 0) ? 'Me duele todo. Quiero llegar a casa.' : M.what === 'help' ? 'Ya están a salvo. Me vuelvo.' : count(M.got ?? {}) ? 'Nos lo cobramos.' : 'No salió como pensaba.';
  if (M.what === 'help') return '¡Son amigos! No los voy a dejar solos.';
  return M.phase === 'muster' ? (bold > 0.6 ? '¿Qué esperamos? ¡Salgamos ya!' : 'Ojalá volvamos todos.') : M.phase === 'homes' ? homeThought(w, e) : M.phase === 'loot' ? 'Agarro lo que pueda y me voy.' : bold > 0.6 ? 'Van a ver con quién se metieron.' : 'No me quiero separar de los demás.';
}
