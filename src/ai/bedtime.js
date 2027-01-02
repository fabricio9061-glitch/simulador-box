// El sueño de los aldeanos: cuándo dejan todo para irse a dormir, cuánto duermen y dónde.
// · El cansado deja las tareas que pueden esperar y sale para su casa con tiempo para llegar (cuenta lo que le falta de camino).
// · El que se durmió no se levanta por cualquier cosa: duerme hasta reponerse. Lo despiertan el fuego, un ataque, el hambre o la sed de verdad.
// · Con casa, se duerme en casa: al que lo venció el sueño en el camino se echa, junta fuerzas y termina de llegar.
import { BED, RESTED, UP, oweHours } from './sleep.js';
import { findPath } from './pathfinding.js';
import { tileOf } from './senses.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { coldFor } from '../world/frost.js';
import { underAttack } from '../world/invaders.js?v=934';
import { onRoad } from '../world/on-road.js';
import { bedHour, nightWatch, offHours } from '../world/watch.js?v=934';
import { foodIn } from './jobs/villager-jobs.js';
import { homeFood } from '../world/pantry.js?v=934';
import { lifeStage } from '../entities/spawn.js';
import { mateHere } from '../world/make-room.js?v=934';
import { covered } from '../world/drawn-room.js';
import { fireOf } from '../world/human-needs.js';
import { leanOf } from '../world/lean-to.js?v=934';
import { dryFor } from './dry-bed.js';

const DRAIN = 0.006;                                                     // sueño que junta mientras camina una casilla
const NEAR = 3;                                                          // a esta distancia del medio de la casa ya está en la puerta
// El que debe sueño o vive lejos no espera a la hora de todos: sale al caer el sol, con tiempo para llegar y dormir lo que le falta antes de que amanezca. Antes todos salían a las nueve y media,
// el camino les llevaba hasta tres horas y terminaban durmiendo de día, sin comer (v934). Los pueblos sin luz eléctrica se duermen unas tres horas después del ocaso, se despiertan antes del alba
// y casi no duermen la siesta: pmc.ncbi.nlm.nih.gov/articles/PMC4720388. El que está descansado se queda con los demás alrededor del fuego.
const DUSK = 18.5, LIE = 21.5, DAWN = 30, SLACK = 0.5, STEP_H = 21 * 24 / TICKS_PER_DAY;   // LIE: a qué hora quiere estar acostado; STEP_H: horas que lleva cada casilla, cansado y con las vueltas del camino
export function goNow(w, e, clock, hut) {
  if (clock.hour < DUSK || nightWatch(w, e)) return false;
  const s = w.get(e, 'Needs').sleep ?? 1, there = clock.hour + (hut != null ? gapTo(w, e, hut) * STEP_H : 0);   // a qué hora llegaría
  return s < BED && (there >= LIE || there + SLACK + oweHours(s, 'human', lifeStage(w, e) === 'young') >= DAWN);
}
// La cena que no lo desvía: la que lleva encima, o la del almacén si está al lado. Por ir a cenar a treinta casillas se acostaban de madrugada.
const supperBy = (w, e) => { const s = w.get(e, 'Home')?.storage; return foodIn(w.get(e, 'Inventory')) > 0 || (s != null && w.has(s, 'Position') && gapTo(w, e, s) < 8) || atHome(w, e) && homeFood(w, e) > 0; };
// Lo que no espera a que duerma.
const URGENT = new Set(['EatDead', 'DarkDeed', 'RunForHelp', 'HideHome', 'TurnIn', 'CoverFor', 'Rest', 'Flee', 'FleeFire', 'Retreat', 'Hide', 'Defend', 'Succor', 'Repel', 'Stand', 'Protect', 'Rescue', 'Unbind', 'CarryHome', 'Extinguish', 'Evacuate', 'SickBed', 'Breakdown', 'Expel', 'Bury', 'Farewell', 'SeeDead', 'MeetRisen', 'Dazed', 'ShipDazed', 'SeekKin']);
const AWAY = new Set(['FishBoat', 'Caravan', 'Envoy', 'TieVisit', 'March', 'Raid', 'WhaleHunt', 'Umiak']);                   // en alta mar o en la guerra no se vuelve a mitad de camino
const FEED = new Set(['EatStored', 'Forage', 'PickFruit', 'HuntGame', 'Farm', 'FishShore']);

export const homeOf = (w, e) => { const h = w.get(e, 'Home')?.hut; return h != null && w.has(h, 'Structure') && w.has(h, 'Position') ? h : null; };
const gapTo = (w, e, h) => { const p = w.get(e, 'Position'), q = w.get(h, 'Position'); return Math.hypot(p.x - q.x, p.y - q.y); };
export const beside = (w, e, h) => h != null && w.has(h, 'Structure') && gapTo(w, e, h) <= NEAR;
export const atHome = (w, e) => beside(w, e, homeOf(w, e));
const onTrek = (ctx, e) => (!!ctx.village?.trek?.go && ctx.village.trek.members.includes(e)) || onRoad(ctx.w, e);   // se está mudando: no desanda el viaje para volver a la casa vieja. Lo mismo el que salió a comerciar

const freezing = (ctx, e) => coldFor(ctx.w, ctx.grid, e);                // en la tierra nevada, dormir afuera mata: llega a casa aunque sea arrastrándose

// ¿Todavía le falta dormir? (el que está dormido)
export const sleepy = (n, night) => (n.sleep ?? 1) < (night ? RESTED : UP);

// Recién le pegaron, y no está bajo techo: primero se defiende o se va. Vale también para el enfermo, el malherido y el que está en crisis.
export const justHit = (b, tick) => !!b?.struck && !b.inside && tick >= b.struck.at && tick - b.struck.at < 150;
export function roused(ctx, e, S) { if (justHit(ctx.w.get(e, 'Brain'), ctx.tick)) for (const k of ['Rest', 'SickBed']) if (S[k] > 0) S[k] = 0; }

// Desde think(), con todas las ganas ya puestas: si le toca dormir, lo que puede esperar queda por debajo de Rest.
export function bedtime(ctx, e, S) {
  if (!(S.Rest > 0)) return;
  let early = false;
  const { w, clock } = ctx, b = w.get(e, 'Brain'), n = w.get(e, 'Needs'), job = b.job?.type, asleep = job === 'Rest' && (b.asleep || b.job.up != null), thirst = n.thirst ?? 1;
  if (asleep) { if (b.inside && atHome(w, e)) S.Flee = 0; if (!sleepy(n, offHours(w, e, clock))) return; }   // con la puerta cerrada, el lobo queda afuera
  else {
    const hut = homeOf(w, e), h = hut != null && onRoad(w, e) && gapTo(w, e, hut) > 15 ? null : hut, late = bedHour(w, e, clock) || (early = job === 'Rest' && clock.hour >= DUSK && n.sleep < BED && !nightWatch(w, e) || goNow(w, e, clock, h ?? leanOf(w, e)));                 // el que vela de noche duerme de mañana (world/watch.js)
    if (n.sleep >= (late ? BED : 0.15 + (h != null ? Math.min(0.2, gapTo(w, e, h) * DRAIN * 1.5) : 0))) return;
  }
  const hungry = n.hunger < (asleep ? 0.12 : 0.3), dry = thirst < (asleep ? 0.12 : 0.3), cold = !b.inside && (n.warm ?? 1) < 0.15;
  const spent = n.sleep < (underAttack(ctx) ? 0.08 : asleep ? 0.5 : 0.15);                        // el soldado rendido no sirve para pelear: que vayan los otros. Con el enemigo adentro del pueblo se levanta igual, salvo que no dé más
  for (const k of Object.keys(S)) {
    if ((URGENT.has(k) && !(k === 'Defend' && spent)) || S[k] < S.Rest || (AWAY.has(k) && k === job)) continue;
    if ((k === 'DrinkWater' && dry) || (hungry && FEED.has(k)) || (early && k === 'EatStored' && n.hunger < (k === job ? 0.9 : 0.5) && supperBy(w, e)) || (k === 'WarmUp' && cold) || ((k === 'Mate' || (k === 'Hold' && b.hold?.love)) && !asleep && n.sleep > 0.3) || (k === 'Scan' && k === job && w.get(e, 'Brain').job.map && n.sleep > 0.12) || (k === 'HuntGame' && k === job && !asleep && n.sleep > 0.15 && ['chase', 'butcher', 'home'].includes(b.job.phase)) || (k === 'LeanTo' && k === job && !asleep && n.sleep > 0.08) || (k === 'TreatPatient' && !asleep && n.sleep > 0.12)) continue;
    S[k] = S.Rest - 0.01;
  }
}

// Sale para su casa. Devuelve true si va en camino (o ya está en la puerta).
export function headHome(ctx, e, spare = 0.12) {
  const { w, tick } = ctx, b = w.get(e, 'Brain'), h = homeOf(w, e), m = w.get(e, 'Mover');
  if (h == null || !m || (onTrek(ctx, e) && gapTo(w, e, h) > 15)) return false;
  if (gapTo(w, e, h) < 1.6) { m.path = []; return true; }                 // ya está en la puerta
  if (tick < (b.noRouteHomeUntil ?? 0)) return false;
  const [x, y] = tileOf(w.get(e, 'Position')), [hx, hy] = tileOf(w.get(h, 'Position'));
  const path = findPath(ctx.grid, x, y, hx, hy, { adjacent: true, maxNodes: 20000 });
  if (!path && !atHome(w, e)) { b.noRouteHomeUntil = tick + 400; return false; }   // no repetir la búsqueda enseguida
  if (path && !freezing(ctx, e) && path.length * DRAIN > w.get(e, 'Needs').sleep + spare) return false;   // está demasiado lejos: primero duerme acá
  m.path = path ?? [];
  return true;
}
// Sin casa los dos: el que se acuesta último busca a su pareja, que ya duerme, y se echa a su lado. Devuelve true si va en camino.
export function toMate(ctx, e, dry) {
  const { w, grid } = ctx, m = w.get(e, 'Mover'), p = homeOf(w, e) == null ? mateHere(w, e) : null, b = p != null ? w.get(p, 'Brain') : null;
  if (!m || !b?.asleep || b.inside || homeOf(w, p) != null || onTrek(ctx, e)) return false;
  const d = gapTo(w, e, p); if (d < 1.6 || d > 25) return false;
  const [x, y] = tileOf(w.get(e, 'Position')), [px, py] = tileOf(w.get(p, 'Position'));
  for (const [tx, ty] of [[px, py + 1], [px, py - 1]]) {
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty, false) || !dry(tx, ty)) continue;
    const path = findPath(grid, x, y, tx, ty, { maxNodes: 3000 }); if (path?.length) { m.path = path; return true; }
  }
  return false;
}
// Sin casa: va a su refugio de ramas (job.lean) o, si no se hizo uno, se echa cerca del fuego del pueblo (job.byFire).
export function toLean(ctx, e, job) {
  const { w, grid } = ctx, m = w.get(e, 'Mover'); if (!m || homeOf(w, e) != null || onTrek(ctx, e)) return;
  const [x, y] = tileOf(w.get(e, 'Position')), walk = (tx, ty) => { if (!grid.inside(tx, ty) || !grid.passable(tx, ty)) return false; if (x === tx && y === ty) { m.path = []; return true; } const path = findPath(grid, x, y, tx, ty, { maxNodes: 5000 }); if (path) m.path = path; return !!path; };
  const h = leanOf(w, e);
  if (h != null && gapTo(w, e, h) < 40) { const [hx, hy] = tileOf(w.get(h, 'Position')); for (const [a, b] of [[0, 1], [-1, 1], [1, 1], [0, 0], [-2, 0], [2, 0]]) if (walk(hx + a, hy + b)) { job.lean = h; job.label = 'Yendo a dormir a su refugio'; return; } }
  const f = mateHere(w, e) == null && ctx.village ? fireOf(w, ctx.village) : null, dry = f && dryFor(w, e, grid); if (!f || w.get(e, 'Needs').sleep < 0.04 || Math.hypot(f[0] - x, f[1] - y) > 25 || Math.hypot(f[0] - x, f[1] - y) < 4) return;
  const used = [...w.query('Person', 'Brain')].filter(o => o !== e && w.get(o, 'Brain').job?.type === 'Rest').map(o => w.get(o, 'Mover').path.at(-1) ?? tileOf(w.get(o, 'Position')));
  for (const [a, b] of [[3, 1], [-3, 1], [0, 3], [3, -1], [-3, -1], [2, 3], [-2, 3], [4, 2], [-4, 2], [0, 4]]) { const tx = Math.floor(f[0]) + a, ty = Math.floor(f[1]) + b; if (used.some(q => Math.abs(q[0] - tx) < 2 && Math.abs(q[1] - ty) < 1) || !dry(tx, ty) || covered(grid, ty * grid.w + tx)) continue; if (walk(tx, ty)) { job.byFire = true; job.label = 'Yendo a dormir cerca del fuego'; return; } }
}
// Un paso del camino a casa: 'go' (sigue), 'in' (llegó) o 'drop' (no da más o no hay cómo pasar: se echa donde está).
export function walkHome(ctx, e, job) {
  const { w, tick } = ctx, m = w.get(e, 'Mover'), p = w.get(e, 'Position');
  if (!m.path.length) {
    if (atHome(w, e)) return 'in';
    return (job.tries = (job.tries ?? 0) + 1) <= 3 && headHome(ctx, e) ? 'go' : 'drop';   // algo le cortó el paso: busca otro camino
  }
  if (w.get(e, 'Needs').sleep <= 0.01 && m.path.length > 30 && !freezing(ctx, e)) { m.path = []; return 'drop'; }
  const s = job.seen;
  if (!s || Math.hypot(p.x - s[0], p.y - s[1]) > 0.6) job.seen = [p.x, p.y, tick];
  else if (tick - s[2] > 150) { m.path = []; job.seen = null; return atHome(w, e) ? 'in' : 'go'; }   // hace rato que no avanza
  return 'go';
}
