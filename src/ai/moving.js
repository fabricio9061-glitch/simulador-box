// Mudarse cuando el lugar ya no da: cada animal lleva la cuenta de los días que viene pasando hambre (o sed) donde vive y
// un día decide irse. No hay una regla de afuera que lo mueva: el valiente y el curioso se van antes, el nervioso aguanta
// más, y el que tiene huevos o crías en el nido no las deja. Si se acuerda de un lugar donde comió bien, va para allá; si no,
// elige un rumbo y lo sostiene (así salen de verdad los que se quedan sin comida: derecho, sin dar vueltas por lo que ya
// conocen), comiendo lo que encuentra por el camino. Donde vuelve a comer bien, se queda.
// Cómo lo hace cada uno:
//   cocodrilo: camina por tierra, sobre todo de noche o con lluvia, hasta otra laguna (la que recuerda, la que ve o la que huele)
//   rana: a los saltos, de noche o con humedad (critters.js) · águila, buitre: a otro árbol u otro risco (con su pareja)
//   murciélago: a otra cueva · mono: la tropa va detrás del guía a otro monte · cangrejo: cava su cueva en otra parte de la playa
//   oso hormiguero, tortuga de tierra y los animales grandes: caminan con rumbo fijo; las manadas, detrás de la que guía
//   el que está en un bioma que no es el suyo se vuelve a uno que le sirva (world/habitat.js): o.mv lleva bio, adónde va
//   suricata, tejón de la miel, cerdo hormiguero: al salir a buscar comida (Grub, OpenMound) piden onwardSpot; si no, volvían siempre a su madriguera
//   loro, tucán: la pareja vuela a otro grupo de árboles y duerme ahí (jungle-birds.js)
//   abejas y hormigas: la colonia entera se va a otro árbol o hace otro hormiguero (insects.js)
// (El búho, el pato, la garza, el jaguar, el tiburón y la mosca ya se mudaban por su cuenta. Los peces no pueden salir del agua.)
//
// o.mv (o Brain.mv): el viaje { a: rumbo, at: cuándo salió, x, y: de dónde, turn: hasta cuándo sostiene el rumbo, dry }.
// o.lean: días que lleva pasándola mal acá. o.settled2: cuándo encontró lugar nuevo.
import { onesOf } from '../world/kinds.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { SPECIES } from '../data/species.js';
import { mindOf, bestMemory } from './mind.js';
import { mindOfC } from '../world/critter-mind.js';
import { lineDry, groundVia } from '../world/ground-path.js';
import { leaderOf } from './herd.js';
import { soloWish } from './temper.js';
import { lifeStage } from '../entities/spawn.js';
import { nearestWater } from '../world/lakes.js';
import { isleAt } from '../world/ice-isle.js';
import { rateAt, rate, outOfPlace, startHome, endHome, goingHome, trail, homeThought, rateLake, lakesFor, kindId } from '../world/habitat.js';
import { coldAt } from '../world/frost.js';
import { suits } from '../world/body-heat.js?v=898';
import { inClan, clanFood, callClan, followClan, guideOf, settleClan, towardGoal, arrivedClan, goodHour, rove } from '../world/clan-move.js?v=898';

const DAY = TICKS_PER_DAY, LOW = 0.45, FULL = 0.65;
const r2 = v => Math.round(v * 100) / 100;
export const tallyMove = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const news = (grid, text) => { grid.moveNews ??= text; };
// Cuánto aguanta cada uno antes de irse (por 1): el valiente y el curioso, menos; el nervioso, más.
const patience = m => Math.max(0.6, 1.2 - 0.45 * (m.bold - 0.5) - 0.6 * (m.curious - 0.5) + 0.4 * (m.nervous - 0.5));
// Días malos seguidos: suman con hambre (más, cuanta más hambre) y se olvidan rápido cuando vuelve a comer.
function feel(lean, food, days, dry = false, low = LOW) {
  if (dry) return Math.min(9, lean + days * 2);
  if (food < low) return Math.min(9, lean + days * (0.6 + (low - food) * 1.6));
  return food > low + 0.2 ? Math.max(0, lean - days * 2) : lean;
}

// ---- criaturas chicas ----
// Cuántos días de hambre aguanta cada una en su lugar antes de pensar en irse (según lo que tarda en vaciarse su panza).
const WAIT_C = { camazotz: 4, kraken: 4, axolotl: 3, octopus: 1.2, caiman: 2.4, frog: 1.4, eagle: 1.3, vulture: 2.2, bat: 0.7, monkey: 1, scorpion: 3, chameleon: 1.6, lizard: 1.2, fairy: 0.9, squirrel: 0.9, hedgehog: 0.9, mole: 0.5, crab: 2, anteater: 0.5, tortoise: 2, parrot: 0.9, toucan: 0.9 };
// ¿Ya no aguanta más acá? Se llama cada `every` ticks. dry: se está quedando sin agua.
export function restless(o, every, dry = false) {
  o.lean = r3(feel(o.lean ?? 0, Math.min(o.vf ?? 1, o.k === 'caiman' || o.k === 'frog' ? 1 : (o.vw ?? 1) + 0.25), every / DAY, dry));
  return o.lean > (WAIT_C[o.k] ?? 1.5) * patience(mindOfC(o));
}
const r3 = v => Math.round(v * 1000) / 1000;
// Empieza el viaje: hacia lo que recuerda (lejos de acá) o con un rumbo propio.
export function setOff(o, tick, rng, from = [o.x, o.y], maxMem = 90) {
  let a = rng() * 6.283;
  const far = (o.mem?.food ?? []).filter(m => { const d = Math.hypot(m.x - from[0], m.y - from[1]); return d > 14 && d < maxMem; }).sort((p, q) => q.at - p.at)[0];
  if (far) a = Math.atan2(far.y - o.y, far.x - o.x);
  o.mv = { a: r2(a), at: tick, x: r2(from[0]), y: r2(from[1]), mem: far ? 1 : 0 };
  o.lean = 0; o.settled2 = null;
  return far ?? null;
}
export function settle(o, tick) { o.mv = null; o.lean = 0; o.settled2 = tick; }
// El próximo tramo del viaje a pie: derecho para donde iba; si hay agua, un barranco o una casa, dobla lo menos posible.
export function leg(grid, rng, o, m, len = 6) {
  const sway = (rng() - 0.5) * 0.3;
  for (const L of [len, len / 2, 1.5]) for (const t of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 1.9, -1.9, 2.5, -2.5]) {
    const side = (m.side ??= rng() < 0.5 ? 1 : -1), a = m.a + sway + t * side, x = o.x + Math.cos(a) * L, y = o.y + Math.sin(a) * L;
    if (x < 2 || y < 2 || x > grid.w - 2 || y > grid.h - 2 || !lineDry(grid, o.x, o.y, x, y)) continue;
    if (t) m.a = r2(a);                                                  // el agua le cierra el paso: sigue por la costa
    return [x, y];
  }
  m.a = r2(m.a + Math.PI * (0.7 + rng() * 0.6));
  return null;
}

// ---- el cocodrilo ----
// Los de verdad caminan kilómetros de una laguna a otra cuando se secan o escasea la comida, casi siempre de noche o con
// lluvia (al sol se recalientan). Conoce las lagunas donde vivió y siente el agua que tiene cerca.
const SENSE = 22;
const wetTiles = (grid, L) => { let n = 0; for (const i of L.tiles) if (grid.lakeWet[i]) n++; return n; };
export const drying = (grid, L) => { const n = wetTiles(grid, L); return n < 14 || n < L.size * 0.22; };
const lakeOf = (grid, x, y) => { const k = grid.lakeId?.[Math.floor(y) * grid.w + Math.floor(x)] ?? -1; return k >= 0 ? grid.lakes[k] : null; };
function crocGoal(grid, o, m, tick) {
  let best = null, bs = Infinity;
  const away = goingHome(o), wet = grid.lakes.filter(L => !L.sea && L.id !== m.from && L.size >= 24 && rateLake(grid, 'caiman', L) !== 'bad'), lakes = away && wet.length ? lakesFor(grid, 'caiman', wet) : wet;
  for (const L of lakes) {
    const known = (o.knew ?? []).some((v, k, A) => k % 2 === 0 && lakeOf(grid, v, A[k + 1]) === L), reach = away ? 1e9 : known ? 80 : SENSE;   // (el que salió de la nieve no se queda en la primera: va hasta una de su bioma)
    if (m.no?.includes(L.id)) continue;
    let spot = null, bd = reach;
    for (const i of L.tiles) {
      if (!grid.lakeWet[i] || grid.lakeRank[i] !== L.shown + 1) continue;   // el borde del agua
      const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - o.x, y - o.y); if (d < bd) { bd = d; spot = [x, y]; }
    }
    if (!spot || wetTiles(grid, L) < 20) continue;
    const back = o.fromAt && tick - o.fromAt[2] < 8 * DAY && lakeOf(grid, o.fromAt[0], o.fromAt[1]) === L;   // de ahí se fue hace poco por hambre
    const s = bd + (back ? 60 : 0); if (s < bs) { bs = s; best = { L, spot }; }
  }
  return best;
}
// El camino por tierra hasta el agua: hasta una casilla de orilla seca y de ahí, adentro.
function crocPath(grid, o, goal) {
  const [x, y] = goal.spot;
  let land = null, bd = 1e9;
  for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
    const tx = Math.floor(x) + dx, ty = Math.floor(y) + dy;
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty, false)) continue;
    const d = Math.hypot(dx, dy) * 3 + Math.hypot(tx - o.x, ty - o.y); if (d < bd) { bd = d; land = [tx + 0.5, ty + 0.5]; }
  }
  if (!land) return null;
  const via = groundVia(grid, o.x, o.y, land[0], land[1], 9000);
  return via && [...via.map(p => [p[0], p[1]]), land, [x, y]];
}
// ¿Se va? (cada 100 ticks, con el cocodrilo tranquilo en su laguna). Devuelve true si salió.
export function crocLeaves(grid, rng, o, L, tick, env) {
  if ((tick + Math.floor((o.ph ?? 0) * 100)) % 100) return false;
  const gone = !L.tiles.some(i => grid.lakeWet[i]), dry = gone || drying(grid, L);
  const cold = !gone && rateLake(grid, 'caiman', L) === 'bad' && grid.lakes.some(q => !q.sea && q.size >= 24 && rateLake(grid, 'caiman', q) !== 'bad');   // laguna en la nieve: no es para él
  const go = restless(o, 100, dry) || cold;
  if (!gone) {
    if (!go || !['float', 'bask'].includes(o.s) || o.prey || o.nest && !o.nest.done) return false;
    if (onesOf(grid, 'caiman').some(c => c.k === 'caiman' && c.young && c.mom === o && !c.gone && tick - (c.born ?? 0) < 2 * DAY)) return false;   // las crías recién nacidas no aguantan el viaje
    if (!cold && !(env.wet || env.hour >= 18 || env.hour < 5)) return false;       // espera a que baje el sol
  }
  const at = [L.tiles[0] % grid.w, (L.tiles[0] / grid.w) | 0];
  setOff(o, tick, rng);
  Object.assign(o.mv, { from: L.id, dry: dry ? 1 : 0, no: [] });
  if (cold && !dry) { Object.assign(o.mv, { bio: -1, cold: 1 }); tallyMove(grid, 'vuelve_caiman'); }
  o.fromAt = [...at, tick];
  const K = o.knew ?? []; if (!K.some((v, k) => k % 2 === 0 && v === at[0] && K[k + 1] === at[1])) o.knew = [...K, ...at].slice(-8);
  if (o.nest && !o.nest.done) o.nest = null;
  o.s = 'trek'; o.out = 1; o.via = null; o.tx = o.x; o.ty = o.y; o.t = 0; o.prey = null; o.meal = null; o.toKill = false;
  tallyMove(grid, 'cocodriloSeVa');
  news(grid, cold && !dry ? `Un cocodrilo salió de la nieve: camina a buscar una laguna donde no haga frío` : dry ? `El ${L.name} se está secando: un cocodrilo salió caminando a buscar otra laguna` : `Un cocodrilo pasaba hambre en el ${L.name}: salió caminando a buscar otra laguna`);
  return true;
}
// Un paso del viaje. move: cómo camina (caimans.js). Devuelve la laguna a la que llegó, o null.
export function crocTrek(grid, rng, o, tick, env, move) {
  const m = o.mv, here = lakeOf(grid, o.x, o.y), i = Math.floor(o.y) * grid.w + Math.floor(o.x);
  if (here && !here.sea && here.id !== m.from && grid.lakeWet[i] && wetTiles(grid, here) >= 20) return here;
  if (tick % 40 === 0 && nearestWater(grid, o.x, o.y, 2)) o.vw = 1;      // un charco en el camino: toma
  o.rest = !env.wet && env.hour >= 9.5 && env.hour < 17 && (o.vw ?? 1) > 0.25 && tick - m.at > 200 && !here && !coldAt(grid, o.x, o.y);   // al sol se recalienta: se echa hasta la tarde
  if (o.rest) return null;
  if (m.see && !o.via?.length) { m.see = 0; o.tx = o.x; o.ty = o.y; }   // recién cargada la partida: vuelve a buscar el camino
  const p = o.via?.[0];
  if (!move(o, p ? p[0] : o.tx, p ? p[1] : o.ty, 0.014)) return null;
  if (p) o.via.shift();
  if (o.via?.length) return null;
  m.see = 0;
  const goal = crocGoal(grid, o, m, tick);
  if (goal) {
    const via = crocPath(grid, o, goal);
    if (via?.length) { o.via = via; m.see = 1; return null; }
    (m.no ??= []).push(goal.L.id);                                      // está del otro lado de un barranco o del mar: no llega
  }
  if (tick - m.at > 5 * DAY) {                                           // no encontró nada: si su laguna todavía tiene agua, se vuelve
    const L = grid.lakes[m.from]; if (L && !L.sea && wetTiles(grid, L) >= 14) { m.from = -1; m.no = []; m.at = tick; m.back = 1; o.fromAt = null; }
  }
  const t = leg(grid, rng, o, m, 5) ?? leg(grid, rng, o, m, 5);
  if (t) { o.tx = t[0]; o.ty = t[1]; } else {                            // entre el agua: sale por donde pueda
    const a = rng() * 6.283, x = o.x + Math.cos(a) * 2, y = o.y + Math.sin(a) * 2;
    if (grid.inside(Math.floor(x), Math.floor(y)) && (grid.terrainPassable(Math.floor(x), Math.floor(y)) || grid.lakeWet[Math.floor(y) * grid.w + Math.floor(x)])) { o.tx = x; o.ty = y; }
  }
  return null;
}

// ---- las que tienen casa: águila, buitre, murciélago ----
// pick(x, y): el árbol, el risco o la cueva libre más cerca de ese lugar (índice, o -1). Vuelan alto y ven lejos.
export function newHomeFlight(grid, rng, o, tick, pick, dist, what) {
  if (o.mv) {                                                            // ya eligió: hasta que llega y come
    if ((o.vf ?? 1) > FULL) settle(o, tick); else if (tick - o.mv.at > 2 * DAY) o.mv = null;
    return false;
  }
  if (!restless(o, 100)) return false;
  const hx = o.home % grid.w, hy = (o.home / grid.w) | 0, far = setOff(o, tick, rng, [hx, hy]);
  for (let k = 0; k < 10; k++) {
    const a = k < 1 ? o.mv.a : rng() * 6.283, r = dist * (0.7 + rng() * 0.6);
    const x = far && k < 2 ? far.x : hx + Math.cos(a) * r, y = far && k < 2 ? far.y : hy + Math.sin(a) * r;
    if (x < 3 || y < 3 || x > grid.w - 3 || y > grid.h - 3) continue;
    const h = pick(x, y); if (h == null || h < 0 || Math.hypot(h % grid.w - hx, ((h / grid.w) | 0) - hy) < dist * 0.45) continue;
    const mate = o.mate && !o.mate.gone && !o.mate.eggs && o.mate.home === o.home ? o.mate : null;
    o.mv.a = r2(Math.atan2(((h / grid.w) | 0) - hy, h % grid.w - hx));
    o.home = h; if (mate) { mate.home = h; mate.mv = { ...o.mv, with: 1 }; mate.lean = 0; }
    tallyMove(grid, what); return true;
  }
  o.mv = null; return false;
}

// ---- los animales grandes ----
// Cada 100 ticks cada uno siente cómo viene la mano en su querencia.
const kidsAtNest = (w, e) => { for (const k of w.query('Family', 'Brain')) { const f = w.get(k, 'Family'); if ((f.mother === e || f.father === e) && (w.get(k, 'Brain').kit || w.get(k, 'Brain').cub)) return true; } return false; };
const tied = (w, e, b) => !!(b.nest || b.clutch || b.kit || b.cub) || w.has(e, 'Clutch') || kidsAtNest(w, e);
// Los que están en un bioma que no es para ellos (world/habitat.js): sienten que ese no es su lugar y se van al suyo.
function strays(w, grid, tick, dt) {
  for (const e of w.query('Species', 'Brain', 'Needs', 'Position')) {
    if (w.has(e, 'Person') || w.has(e, 'Livestock') || w.has(e, 'Carcass')) continue;
    const m = w.get(e, 'Mover'); if (m?.aloft || m?.swim || m?.out) continue;
    const b = w.get(e, 'Brain'), id = w.get(e, 'Species').id, p = w.get(e, 'Position');
    if (goingHome(b)) {
      const t = trail(grid, kindId(id, b.likes), p.x, p.y, 1);
      if (t && !t.length) {                                               // llegó: esta es su querencia ahora
        b.home = [Math.floor(p.x), Math.floor(p.y)]; endHome(grid, b, id);
        if (b.mem?.food) b.mem.food = b.mem.food.filter(m => rateAt(grid, id, m.x, m.y, b.likes) !== 'bad');   // lo que comió en la nieve no lo hace volver
        if (b.warren != null && SPECIES[id].burrow) { b.moveOut = b.warren; b.moveWhy = 'porque aquel no era su lugar'; }
      } else if (!t || tick - b.mv.at > 8 * DAY) b.mv = null;
      continue;
    }
    const r = rateAt(grid, id, p.x, p.y, b.likes); if (r !== 'bad' && (b.mv || (b.warren != null && r === 'far'))) continue;   // el que ya se está mudando por hambre, o hizo su cueva ahí, sigue con lo suyo
    if (!outOfPlace(b, r, grid.map.bio[Math.floor(p.y) * grid.w + Math.floor(p.x)], dt, mindOf(w, e), b.fed = w.get(e, 'Needs').hunger, id)) continue;
    if (tied(w, e, b)) continue;                                          // con huevos o crías en el nido no se va
    if (startHome(grid, b, id, p.x, p.y, tick)) b.nextThink = Math.min(b.nextThink ?? tick, tick + 5);
  }
}
export function movingSystem(w, grid, rng, tick) {
  const out = grid.moveNews ?? null; grid.moveNews = null;
  if (tick % 40 === 13) strays(w, grid, tick, 40);
  if (tick % 100 !== 63) return out;
  for (const e of w.query('Species', 'Brain', 'Needs', 'Position')) {
    if (w.has(e, 'Person') || w.has(e, 'Livestock') || w.has(e, 'Carcass')) continue;
    const b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id], n = w.get(e, 'Needs'), p = w.get(e, 'Position');
    if (!sp?.hungerDays ) continue;
    const food = clanFood(w, e, Math.min(n.hunger, (n.thirst ?? 1) + 0.15));
    if (goingHome(b)) continue;                                           // va para su bioma: de eso se ocupa strays
    if (b.mv) {
      if (followClan(w, grid, e, tick)) continue;                         // la suricata que va con su grupo: se queda donde se queda la que guía
      const d = Math.hypot(p.x - b.mv.x, p.y - b.mv.y);
      if (arrivedClan(b, p)) { settleClan(w, grid, rng, e, tick, d); b.settled2 = tick; tallyMove(grid, 'seInstala'); b.mv = null; b.lean = 0; continue; }   // llegaron adonde iban
      if (!b.mv.goal && n.hunger > FULL && (n.thirst ?? 1) > 0.4 && (d > 12 || tick - b.mv.at > 2 * DAY) && !isleAt(grid, p.x, p.y)) {   // acá se come bien: se queda
        if (d > 12) {
          b.home = [Math.floor(p.x), Math.floor(p.y)]; b.settled2 = tick; tallyMove(grid, 'seInstala');
          const id = w.get(e, 'Species').id, bio = grid.map.bio[b.home[1] * grid.w + b.home[0]];
          if (rateAt(grid, id, p.x, p.y, b.likes) === 'far') {           // no es su bioma: si su cuerpo se adapta, lo toma como propio; si no, ya comió y se vuelve al suyo
            if (suits(id, bio, b)) b.likes = bio;
            else { b.fed = n.hunger; b.mv = null; if (startHome(grid, b, id, p.x, p.y, tick)) { b.nextThink = Math.min(b.nextThink ?? tick, tick + 5); continue; } }
          }
          if (settleClan(w, grid, rng, e, tick, d)) { /* eligió dónde va a vivir el grupo */ }
          else if (b.warren != null && d > 24 && sp.burrow) { b.moveOut = b.warren; b.moveWhy = 'porque allá ya no había qué comer'; }
        }
        b.mv = null; b.lean = 0;
      } else if (tick - b.mv.at > 6 * DAY) { b.mv = null; b.lean = 0; }
      continue;
    }
    if (rove(w, grid, rng, e, tick)) continue;
    const small = sp.maxHp <= 20 && !inClan(w, e);                                         // conejo, ratón, gallina: lejos de su cueva o su grupo los cazan, así que aguantan mucho más antes de irse
    b.lean = r3(feel(b.lean ?? 0, food, 100 / DAY, false, small ? 0.25 : LOW));
    if (lifeStage(w, e) === 'young') continue;                            // la cría va con su madre
    const wait = sp.hungerDays * (sp.seeds ? 0.55 : small ? 0.3 : 0.2) * patience(mindOf(w, e));
    if (b.lean < wait || tied(w, e, b) || !goodHour(w, e, tick)) continue;
    const l = sp.herd || sp.pack ? leaderOf(w, e, tick) : null;
    if (l != null && l !== e && b.lean < wait * 2 && soloWish(w, e) < 0.7 && !(inClan(w, e) && food < 0.2)) continue;   // sigue a la que guía: que decida ella (salvo que ya no dé más)
    let a = null;
    if (sp.herd) for (const o of w.query('Species', 'Brain', 'Position')) {   // si otro de los suyos ya salió, va para el mismo lado
      const m = w.get(o, 'Brain').mv; if (!m || o === e || w.get(o, 'Species').id !== w.get(e, 'Species').id) continue;
      const q = w.get(o, 'Position'); if (Math.hypot(q.x - p.x, q.y - p.y) < 14) { a = m.a; break; }
    }
    const [hx, hy] = b.home ?? [p.x, p.y], far = a == null ? (b.mem?.food ?? []).filter(m => Math.hypot(m.x - hx, m.y - hy) > 16).sort((u, v) => v.at - u.at)[0] : null;
    b.mv = { a: r2(a ?? (far ? Math.atan2(far.y - p.y, far.x - p.x) : rng() * 6.283)), at: tick, x: r2(p.x), y: r2(p.y), dry: (n.thirst ?? 1) + 0.15 < n.hunger ? 1 : 0, mem: far ? 1 : 0 };
    b.lean = 0; b.settled2 = null; tallyMove(grid, 'seVa_' + w.get(e, 'Species').id); callClan(w, grid, rng, e, tick);
  }
  return out;
}
// Adónde da el próximo tramo (lo pide el paseo, jobs/animal-jobs.js). null: no está de mudanza.
export function onwardSpot(ctx, e, x, y) {
  const { w, grid, rng, tick } = ctx, b = w.get(e, 'Brain'), sp = SPECIES[w.get(e, 'Species').id];
  if (w.has(e, 'Livestock')) return null;
  if (!b.mv) {                                                           // la que guía (o su madre) se va: va con ella
    const mom = lifeStage(w, e) === 'young' ? w.get(e, 'Family')?.mother : null, l = mom != null && w.has(mom, 'Brain') ? mom : sp.herd || sp.pack ? leaderOf(w, e, tick) : null;
    if (l == null || l === e || !w.get(l, 'Brain')?.mv) return null;
    const q = w.get(l, 'Position'); return grid.nearbyTile(rng, Math.round(q.x), Math.round(q.y), 3);
  }
  const g = guideOf(w, b);
  if (g != null && w.get(g, 'Brain').mv) {                               // va con su grupo: si quedó atrás la alcanza; si no, busca comida ahí mismo
    const q = w.get(g, 'Position'); return Math.hypot(q.x - x, q.y - y) > 5 ? grid.nearbyTile(rng, Math.round(q.x), Math.round(q.y), 3) : null;
  }
  const to = towardGoal(w, grid, b, x, y); if (to) return to;
  if (goingHome(b)) {                                                    // por el camino que lleva a su bioma
    const t = trail(grid, kindId(w.get(e, 'Species').id, w.get(e, 'Brain').likes), x, y, 14); if (!t?.length) return null;
    return t[Math.max(0, t.length - 1 - 5 * ((b.mv.miss ?? 0) % 3))];
  }
  const m = b.mv, step = 9 + 6 * mindOf(w, e).curious;
  const old = m.dry ? null : bestMemory(b, 'food', x, y, 60, tick);       // lo que vio por el camino, no lo que dejó atrás
  if (old && Math.hypot(old.x - m.x, old.y - m.y) > 14 && Math.hypot(old.x - x, old.y - y) > 5) return [old.x, old.y];
  m.side ??= rng() < 0.5 ? 1 : -1;
  for (const t of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) {
    const a = m.a + t * m.side, tx = Math.round(x + Math.cos(a) * step), ty = Math.round(y + Math.sin(a) * step);
    if (tx < 2 || ty < 2 || tx > grid.w - 3 || ty > grid.h - 3) continue;
    const s = grid.nearbyTile(rng, tx, ty, 2); if (!s) continue;
    if (rate(w.get(e, 'Species').id, grid.map.bio[s[1] * grid.w + s[0]], b.likes) === 'bad') continue;   // a la nieve no se mete, si no es de ahí
    if (t) m.a = r2(a);
    return s;
  }
  m.a = r2(m.a + Math.PI * 0.8);
  return null;
}

// ---- lo que piensa (la ficha) ----
export function moveThought(o, tick, fem = false) {
  const m = o.mv, sure = fem ? 'decidida' : 'decidido';
  if (goingHome(o)) return o.rest ? 'El sol pega fuerte y acá no hay agua: me echo hasta que refresque y después sigo.' : homeThought(m);
  if (m) {
    if (o.k === 'caiman') return o.rest ? 'El sol pega fuerte y acá no hay agua: me echo hasta que refresque y después sigo.' : m.back ? 'No encontré otra laguna: me vuelvo a la mía.' : m.see ? '¡Hay agua para allá! Camino derecho hasta la laguna.' : m.dry ? 'Mi laguna se seca: camino por tierra a buscar otra.' : 'En mi laguna ya no quedaba qué comer: camino por tierra a buscar otra.';
    if (m.rove) return 'En mi grupo son todos de mi familia: voy a otro a ver si encuentro pareja.';
    if (m.with) return 'Donde vivíamos no había qué comer: nos mudamos juntos a otro lado.';
    return `${m.dry ? 'Donde vivo ya casi no hay agua' : 'Hace días que donde vivo no encuentro qué comer'}: estoy ${sure} a buscar otro lugar${m.mem ? '. Me acuerdo de uno donde comí bien' : ', siempre para el mismo lado'}.`;
  }
  if (o.settled2 != null && tick - o.settled2 < 900) return o.k === 'caiman' ? '¡Encontré otra laguna! Me quedo a vivir acá.' : 'Acá sí hay qué comer: me quedo a vivir por esta zona.';
  return '';
}
