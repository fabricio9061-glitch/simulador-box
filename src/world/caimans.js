// Cocodrilo de bañados y lagunas (id interno: caiman). Vive en los lagos de agua dulce grandes, los que no se secan.
// Pasa casi todo el día flotando quieto, con solo los ojos y la nariz afuera. Caza al acecho: se acerca sin hacer ruido,
// sumergido, a los patos que nadan, a las ranas de la orilla y a los peces, y espera en la orilla donde los animales
// bajan a tomar agua (conejos, ciervos, cerdos, chanchos de monte, ovejas y cabras sueltas, monos): cuando uno se agacha a
// tomar, sale de golpe, lo agarra y lo arrastra marcha atrás al agua (croc-haul.js), donde lo come de a poco. Con sol, sale a tierra a calentarse: se
// queda echado en la orilla con la boca abierta (así se refresca) y al menor peligro se tira al agua. Una vez por año la hembra hace un nido de pasto en la
// orilla, lo cuida y a los días nacen los cocodrilitos, que se quedan cerca de ella. Cada uno decide con su propia cabeza
// (el mismo cerebro de utilidad que el resto): con hambre caza, lleno toma sol o flota tranquilo.
import { holdsC } from '../ai/seek.js';
import { spares } from '../ai/kith.js';
import { axoHidden } from './axolotls.js?v=892';
import { edge } from './mettle.js?v=892';
import { nestCovered } from './drawn-room.js';
import { swimBlow, swimAim } from './swim-blows.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatch, lastDry } from './hatching.js';
import { rateLake, lakesFor } from './habitat.js';
import { logTo } from './steer.js';
import { mouthTo, mouthOf, meatAt, afloat } from './bite.js';
import { FEET } from '../ai/reach.js';
import { haulStart, haulStep, fetchStart, fetchStep } from './croc-haul.js';
import { crocKid, crocKidTrek, brood, kidDoing } from './croc-kids.js';
import { ferryStep, hatchlingCry } from '../ai/critter-ethology.js';
import { tally } from '../ai/wild-ethology.js';
import { lady, courting, accepts, holdOut, CARRY } from '../ai/croc-mind.js';
import { letsGo } from '../ai/growing.js';
import { ONLY_YOUNG } from '../data/prey-age.js';
import { lifeStage } from '../entities/spawn.js';
import { preyIn, FISH_ID } from '../data/foodweb.js';
import { taste, ate, mealFrac } from '../ai/diet.js';
import { armedOf, strikeBack } from './armed.js';
import { SPECIES } from '../data/species.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=892';
import { floatText, burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { freezing, isCold, pace, warmOf } from './cold-blood.js?v=892';
import { FIRST_LAND } from './biomes.js';
import { die, mindOfC, dozing } from './critter-mind.js';
import { hidden, guarded } from '../ai/senses.js';
import { remember } from '../ai/mind.js';
import { decide } from '../ai/critter-brain.js';
import { parSnap } from './pond-life.js';
import { learnHunt, huntSkill, fearOf } from '../ai/learning.js';
import { leapAt, leapOdds, leapOver } from '../ai/craft-small.js';
import { fightBack, shunned, fearCost, passedBy } from '../ai/fight.js';
import { contest, rivalOf, bond, defend } from '../ai/relations.js';
import { crocLeaves, crocTrek, settle } from '../ai/moving.js';
import { claim, myKill, biteC, fillOf, cover, killText } from '../ai/larder.js';
import { spoil, cracks, leaveEgg, besides } from './egg-fate.js';

const DAY = TICKS_PER_DAY;
const ECS_PREY = new Set(preyIn('caiman', Object.keys(SPECIES)).filter(b => b !== 'human'));   // (a una persona, aparte: más abajo)   // de la cadena alimentaria (foodweb.js)
const ODDS = { axolotl: 0.35, human: 0.4, caiman: 0.3, duck: 0.35, frog: 0.45, pfish: 0.25, monkey: 0.3, parrot: 0.25, toucan: 0.25, sloth: 0.5, anteater: 0.25, rabbit: 0.4, mouse: 0.5, deer: 0.3, elephant: 0.08, pig: 0.35, cerdoli: 0.28, boar: 0.2, sheep: 0.35, goat: 0.3, fox: 0.3, chicken: 0.45 };
export const CAIMAN_ATE = { axolotl: 'un ajolote', human: 'a una persona', caiman: 'un cocodrilito ajeno', duck: 'un pato', frog: 'una rana', pfish: 'un pez', monkey: 'un mono', parrot: 'un loro', toucan: 'un tucán', sloth: 'un perezoso', anteater: 'un oso hormiguero', rabbit: 'un conejo', mouse: 'un ratón', deer: 'un ciervo', elephant: 'una cría de elefante', pig: 'un cerdo', cerdoli: 'un cerdolí', boar: 'un jabalí', sheep: 'una oveja', goat: 'una cabra', fox: 'un zorro', chicken: 'una gallina', carrion: 'carroña' };

const tileOf = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
const wetIn = (grid, L, x, y) => { const i = tileOf(grid, x, y); return i >= 0 && !!grid.lakeWet?.[i] && grid.lakeId[i] === L.id; };
const landAt = (grid, x, y) => { const i = tileOf(grid, x, y); return i >= 0 && !grid.lakeWet?.[i] && grid.map.bio[i] >= FIRST_LAND && grid.terrainPassable(Math.floor(x), Math.floor(y)) && !grid.built[i]; };
// Lagos donde puede vivir: agua dulce, grande y que no se seca.
export const caimanLake = L => !L.sea && L.size >= 45 && (L.spring || L.size >= 90) && L.level > 25;
export const caimanRoom = L => Math.max(2, Math.min(4, Math.floor(L.size / 90)));   // un superpredador: pocos por laguna (pirámide trófica)

// En el agua dobla solo si avanza, en una curva ancha, como un tronco que nada; cuando ataca, cerrada, de un coletazo (steer.js). En tierra camina derecho.
let G = null;                                                            // la grilla de este paso (caimanStep)
const wetAt = (x, y) => !!G?.lakeWet?.[tileOf(G, x, y)];
function move(c, tx, ty, v) {
  if (v <= 0.04) v *= pace(c);                                           // con frío nada y camina más lento; el ataque sale igual (cold-blood.js)
  if (wetAt(c.x, c.y)) return logTo(c, tx, ty, v, (c.young ? 0.45 : 1) * (v > 0.04 ? 0.4 : 1.1), wetAt);
  v *= c.sk ?? 1;                                                        // rengo, enfermo o viejo: más lento (ai/vitality.js)
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= v) { c.x = tx; c.y = ty; return true; }
  c.x += dx / d * v; c.y += dy / d * v;
  c.hx = dx / d; c.hy = dy / d; if (Math.abs(dx) > d * 0.25) c.face = dx > 0 ? 1 : -1;
  return false;
}
// Las fauces en la presa. En el agua se la mira desde arriba: se arrima derecho, sin darse vuelta en el lugar. En tierra, de costado (bite.js).
function jawsTo(o, f, v, ok) {
  if (!wetAt(o.x, o.y) || o.hx == null) return mouthTo(o, f, v, ok);
  const a = afloat(f), L = mouthOf(o) + a.r, tx = a.x - o.hx * L, ty = a.y - (o.hy ?? 0) * L, dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  if (!wetAt(tx, ty)) return mouthTo(o, f, v, ok);
  if (d > 1.5) { logTo(o, f.x, f.y, v, 0.4, wetAt); return false; }
  if (d <= Math.max(v, 0.04)) { o.x = tx; o.y = ty; return true; }
  o.x += dx / d * v; o.y += dy / d * v;
  return false;
}
function say(grid, key, tick, wait, x, y, text, color = '#d8f0b0') {
  const cs = grid.critterState, at = cs.said[key] ?? -1e9;
  if (tick < at) return;
  cs.said[key] = tick + wait;
  floatText(x, y, text, color);
}
// Un punto de agua del lago cerca, sin cruzar tierra (se busca por tanteo).
function waterSpot(grid, L, x, y, r, rng) {
  for (let k = 0; k < 24; k++) {
    const a = rng() * 6.283, d = 1 + rng() * r, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d;
    if (wetIn(grid, L, tx, ty) && wetIn(grid, L, (x + tx) / 2, (y + ty) / 2)) return [tx, ty];
  }
  return null;
}
// La orilla: un lugar de tierra pegado al agua del lago, al sol (sin árbol), para salir a calentarse.
function bankSpot(grid, L, x, y, rng) {
  for (let k = 0; k < 40; k++) {
    const tx = x + (rng() - 0.5) * 12, ty = y + (rng() - 0.5) * 12;
    if (!landAt(grid, tx, ty) || grid.tree[tileOf(grid, tx, ty)] || nestCovered(grid, Math.floor(tx) + 0.5, Math.floor(ty) + 0.55)) continue;   // ni debajo de una casa: ahí toma sol y ahí hace el nido
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (wetIn(grid, L, tx + dx, ty + dy)) return { x: Math.floor(tx) + 0.5, y: Math.floor(ty) + 0.55, wx: Math.floor(tx + dx) + 0.5, wy: Math.floor(ty + dy) + 0.5 };
  }
  return null;
}
export function newCaiman(L, x, y, sex, rng, extra = {}) {
  return being({ k: 'caiman', L: L.id, x, y, z: 0, s: 'float', t: 60 + Math.floor(rng() * 200), face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex, tx: x, ty: y, ...extra });
}

// Lo que tiene a tiro desde el agua: patos que nadan, ranas en la orilla, peces del lago, y los que bajan a tomar agua.
function findPrey(w, grid, o, L, env, tick) {
  const R = (o.vf ?? 1) < 0.35 ? 10 : 7;
  let best = null, bd = R;
  const sees = (o, c, e, q) => holdsC(w, o, c, e, q.x, q.y, Math.hypot(q.x - o.x, q.y - o.y), env.night, R);
  for (const c of env.near(o, R)) {
    if (c.gone || c === o || c.mom === o) continue;
    let id = null;
    if (c.k === 'duck' && !c.flock && (c.z ?? 0) < 0.3 && c.L === L.id && !c.land) id = 'duck';
    else if (c.k === 'frog' && c.s === 'sit' && c.L === L.id) id = 'frog';
    else if (c.k === 'axolotl' && c.L === L.id && !axoHidden(c) && (c.sz ?? 1) > 0.5) id = 'axolotl';
    else if (c.k === 'pfish' && c.L === L.id && (c.sz ?? 1) >= 0.6 && !c.hide && (c.sp !== 5 || (o.vf ?? 1) < 0.35)) id = 'pfish';   // con las pirañas, apretadas y a los mordiscos, solo se mete con mucha hambre
    else if (c.k === 'sloth' && c.swim > 1) id = 'sloth';                // cruzando a nado
    else if ((c.k === 'monkey' || c.k === 'anteater' || c.k === 'parrot' || c.k === 'toucan') && c.dk?.ph === 'sip' && !c.mom) id = c.k;   // tomando agua en la orilla
    else if (c.k === 'caiman' && c.young && c.L === L.id && (o.vf ?? 1) < 0.35 && !o.young && c.mom !== o.mate && c.mom !== o) id = 'caiman';   // con hambre, a las crías ajenas (no a las de su pareja)
    if (!id || (c.k !== 'pfish' && !sees(o, c, null, c))) continue;     // algo se lo tapa y no lo oye
    const tid = id === 'pfish' ? FISH_ID[c.sp ?? 0] : id, like = taste(o, tid); if (like <= 0) continue;
    if (shunned(o, id, tick, (o.vf ?? 1) < 0.15)) { passedBy(o, id, tick); continue; }   // ya lo lastimó uno de esos
    const d = fearCost(o, id, tick) * Math.hypot(c.x - o.x, c.y - o.y) * (1.3 - huntSkill(o, id, ODDS[id])) / like;   // lo que mejor le sale y lo que más le gusta (cada uno el suyo): los peces son su comida de todos los días
    if (d < bd) { bd = d; best = { c, id }; }
  }
  if (w) for (const e of w.query('Species', 'Position', 'Health')) {   // los que se agachan a tomar agua en su orilla
    const id = w.get(e, 'Species').id;
    if (!ECS_PREY.has(id) || (ONLY_YOUNG.caiman?.[id] && lifeStage(w, e) !== 'young') || w.has(e, 'Carcass') || w.has(e, 'Livestock') && w.get(e, 'Livestock').penned) continue;
    const b = w.get(e, 'Brain'), p = w.get(e, 'Position');
    const d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d > R || !sees(o, null, e, p)) continue;
    const drinking = b?.job?.type === 'Drink';
    if (!drinking && d > 2.5) continue;                                  // los que pasan por la orilla, solo si están muy cerca
    if (hidden(w, e, tick) && !drinking || spares(o, e, tick, (o.vf ?? 1) < 0.15)) continue;
    if (shunned(o, id, tick, (o.vf ?? 1) < 0.15)) { passedBy(o, id, tick); continue; }
    const dd = d * fearCost(o, id, tick) * (drinking ? 0.6 : 1.2) * (1.3 - huntSkill(o, id, ODDS[id])) / Math.max(0.05, taste(o, id));   // el que toma agua está distraído: es el mejor blanco
    if (dd < bd) { bd = dd; best = { e, id }; }
  }
  // Una persona en la orilla: si la ve durmiendo, tomando agua o pescando, y es grande y se anima (con hambre, o valiente
  // y curioso: se le ocurre a él, no a todos), la intenta agarrar. A alguien armado o acompañado casi nunca.
  if (w && !o.young && (o.vf ?? 1) < 0.6) for (const e of w.query('Person', 'Position', 'Health')) {
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - o.x, p.y - o.y);
    if (d > R || w.has(e, 'Carcass') || grid.built?.[Math.floor(p.y) * grid.w + Math.floor(p.x)]) continue;
    const b = w.get(e, 'Brain'), job = b?.job?.type, shore = b?.asleep || job === 'Drink' || job === 'DrinkWater' || job === 'FishShore' || job === 'Bathe';
    if (!shore && d > 2) continue;
    const like = taste(o, 'human'), arm = armedOf(w, e);
    if (like <= 0 || (arm >= 1 && (o.vf ?? 1) > 0.15) || guarded(w, e)) continue;
    const dd = d * (b?.asleep ? 0.5 : 1) * (1.3 - huntSkill(o, 'human', ODDS.human)) / like;
    if (dd < bd) { bd = dd; best = { e, id: 'human' }; }
  }
  return best;
}
const preyPos = (w, p) => p.c ? [p.c.x, p.c.y] : (() => { const q = w?.get(p.e, 'Position'); return q ? [q.x, q.y] : null; })();
const preyGone = (w, p) => p.c ? p.c.gone || (p.id === 'duck' && (p.c.flock || (p.c.z ?? 0) > 0.3)) || (p.id === 'frog' && p.c.s !== 'sit' && p.c.s !== 'hop') || (p.id === 'axolotl' && axoHidden(p.c)) : !w?.has(p.e, 'Health') || w.has(p.e, 'Carcass');

// El que se le escapó se acuerda: ese lugar de la orilla es peligroso (no vuelve a tomar agua ahí por un tiempo).
function warnVictim(w, p, x, y, tick, scare) {
  if (p.c) { scare?.(p.c, x, y); return; }
  const b = w?.get(p.e, 'Brain');
  if (b) remember(b, 'danger', Math.floor(x), Math.floor(y), tick, 1, 'cocodrilo');
}

function nearWet(grid, L, x, y) {                                       // el agua más cercana de su lago
  let best = null, bd = 1e9;
  for (const i of L.tiles) { if (!grid.lakeWet[i]) continue; const d = Math.hypot(i % grid.w + 0.5 - x, ((i / grid.w) | 0) + 0.5 - y); if (d < bd) { bd = d; best = i; } }
  return best == null ? null : [best % grid.w + 0.5, ((best / grid.w) | 0) + 0.5];
}
export function caimanStep(w, grid, rng, o, tick, env) {
  G = grid;
  const L = grid.lakes[o.L];
  if (o.young && o.mom && !o.mom.gone && o.mom.mv && o.mom.s === 'trek') { crocKidTrek(o, o.mom, tick, rng, move); return; }   // su madre se muda: van detrás
  if (o.mv && o.s === 'trek') {                                         // se va a otra laguna por tierra (ai/moving.js)
    const to = crocTrek(grid, rng, o, tick, env, move);
    if (to) {
      const same = to.id === o.L; settle(o, tick); o.via = null; o.rest = false;
      if (same) o.settled2 = null;
      o.L = to.id; o.s = 'float'; o.t = 60; o.out = 0; o.tx = o.x; o.ty = o.y;
      for (const c of onesOf(grid, 'caiman')) if (c.k === 'caiman' && c.young && c.mom === o && !c.gone) c.L = to.id;
      burst(o.x, o.y, 'splash'); env.splash?.(o.x, o.y, true); tally(grid, 'cocodriloLlega');
      grid.moveNews ??= same ? `Un cocodrilo no encontró otra laguna y volvió al ${to.name}` : `Un cocodrilo llegó caminando al ${to.name}: se queda a vivir ahí`;
    }
    return;
  }
  if (o.mv) { o.mv = null; o.via = null; o.rest = false; o.lean = 3; }                              // algo le cortó el viaje (cayó a otra agua, lo levantaron)
  if (o.s === 'trek') {                                                 // caminando por tierra hasta el agua (lo soltaron lejos)
    if (!L) {                                                           // no hay lago: busca agua sin encontrar
      if (move(o, o.tx, o.ty, 0.012) || --o.t <= 0) { const a = rng() * 6.28; o.tx = o.x + Math.cos(a) * 6; o.ty = o.y + Math.sin(a) * 6; o.t = 400; o.face = o.tx >= o.x ? 1 : -1; }
      if (!grid.terrainPassable(Math.floor(o.tx), Math.floor(o.ty))) o.t = 0;
      return;
    }
    if (move(o, o.tx, o.ty, 0.014) || wetIn(grid, L, o.x, o.y)) { o.s = 'float'; o.t = 30; burst(o.x, o.y, 'splash'); env.splash?.(o.x, o.y, true); }
    return;
  }
  if (!L || L.sea) { o.gone = true; return; }
  if (!(o.young && o.mom && !o.mom.gone) && crocLeaves(grid, rng, o, L, tick, env)) return;   // muchos días de hambre, o el agua que se va: busca otra laguna
  if (o.young && o.mom && !o.mom.gone) { youngStep(grid, rng, o, o.mom, L, tick, env); return; }
  if (o.young && o.mom?.gone) { o.mom = null; o.inMouth = false; }
  if (o.sex === 'F' && !o.young && ferryStep(grid, o, tick, false, (x, y) => nearWet(grid, L, x, y))) { if (o.s === 'nest' || o.s === 'bask') o.s = 'climb', o.tx = o.x, o.ty = o.y; return; }   // lleva a los recién nacidos al agua, acude si chillan
  const wet = wetIn(grid, L, o.x, o.y), sunny = !env.wet && env.hour >= 9 && env.hour < 16.5;
  switch (o.s) {
    case 'nest': {                                                       // la hembra cuida el nido en la orilla
      if (!o.nest || tick > o.nest.hatch + DAY) { o.s = 'float'; o.t = 0; o.nest = null; return; }
      if ((o.vf ?? 1) < holdOut(o) && rng() < 0.01) { o.s = 'float'; o.t = 0; return; }   // con mucha hambre lo deja un rato
      if (o.nest.open > tick && Math.hypot(o.x - o.nest.x, o.y - o.nest.y) <= 1.1) { const by = o.nest.y - 0.5; if (Math.abs(o.y - by) > 0.02 && landAt(grid, o.x, by)) o.y += Math.sign(by - o.y) * 0.015; o.face = o.nest.x >= o.x ? 1 : -1; if (o.nest.open - tick > 200 && tick % 14 === 0) burst(o.nest.x, o.nest.y, 'soil'); return; }   // escarba y espera a que salgan
      if (Math.hypot(o.x - o.nest.x, o.y - o.nest.y) > 0.8) { move(o, o.nest.x + 0.6, o.nest.y + 0.2, 0.02); return; }
      return;
    }
    case 'bask':                                                        // echado al sol en la orilla
      if ((--o.t > 0 || warmOf(o) < 0.5 || dozing(o) && (o.vf ?? 1) > 0.25) && sunny && !o.fright) return;  // el que salió con frío no vuelve hasta templarse
      o.fright = false; o.s = 'slide'; o.tx = o.wx ?? o.x; o.ty = o.wy ?? o.y; return;
    case 'climb':                                                       // sale del agua a la orilla
      if (move(o, o.tx, o.ty, 0.018)) { o.s = 'bask'; o.t = 600 + Math.floor(rng() * 1400); }
      return;
    case 'slide':                                                       // se tira al agua
      if (move(o, o.tx, o.ty, 0.05) || wetIn(grid, L, o.x, o.y)) { o.s = 'float'; o.t = 20; burst(o.x, o.y, 'splash'); env.splash?.(o.x, o.y, true); }
      return;
    case 'drag': haulStep(w, grid, rng, o, L, tick, env); return;       // lleva la presa al agua
    case 'fetch': fetchStep(w, grid, o, L, tick, move); return;          // va a buscar la que dejó en tierra
    case 'eat': {                                                       // lo come de a poco (y lo sacude en el agua)
      if (haulStart(w, grid, o, L, tick)) return;                        // en tierra no come: primero la lleva al agua
      const c = o.meal != null ? w?.get(o.meal, 'Carcass') : null;
      if (c && !jawsTo(o, meatAt(w, o.meal), 0.025, (x, y) => wetIn(grid, L, x, y) || grid.terrainPassable(Math.floor(x), Math.floor(y)))) return;   // las fauces en la presa
      if (c && tick % 40 === 0) { biteC(o, c, Math.min(1.5, 0.12 / fillOf('caiman', c, 1))); if (c.meat <= 0) o.meal = null; }
      if (tick % 90 === 0 && wet) env.splash?.(o.x, o.y);
      if (--o.t > 0 && (!c || (o.vf ?? 1) < 0.98)) return;
      if (c && c.meat > 2) {                                            // lleno: lo que sobra lo deja en el agua de la orilla y se queda cerca
        claim(w, o.meal, o, o.e, 'caiman', tick);
        const q = w.get(o.meal, 'Position'); if (q && wetIn(grid, L, q.x, q.y + FEET)) { cover(c, 'water', tick); c.hid = 0.6; }
      }
      o.meal = null; o.s = 'float'; o.t = 100; return;
    }
    case 'stalk': case 'lunge': {
      const p = o.prey;
      if (!p || preyGone(w, p)) { o.prey = null; o.s = 'float'; o.t = 30; return; }
      const pos = preyPos(w, p); if (!pos) { o.prey = null; o.s = 'float'; return; }
      const d = Math.hypot(pos[0] - o.x, pos[1] - o.y);
      if (o.s === 'stalk') {
        if (d > 12 || --o.t <= 0) { o.prey = null; o.s = 'float'; o.t = 60; return; }
        if (d < leapAt(o, p.id, 1.4)) { o.s = 'lunge'; o.t = 25; o.lx = pos[0]; o.ly = pos[1]; return; }
        if (p.c?.k === 'duck' && d < 3 && (tick + (o.ph ?? 0) * 100 | 0) % 10 === 0) {
          // El pato puede ver los ojos y la nariz que asoman: con la cabeza fuera del agua lo ve mucho antes que metido a
          // comer o dormido; el nervioso y el que ya se salvó de un cocodrilo, antes todavía. Si lo ve, se va volando y se acuerda
          // del lugar; el cocodrilo se queda sin esa presa.
          const c = p.c, m = mindOfC(c), head = c.s === 'dabble' ? 0.35 : c.s === 'sleep' || c.s === 'rest' ? 0.25 : 1;
          if (rng() < (0.03 + 0.06 * m.nervous + 0.3 * fearOf(c, 'caiman', tick)) * head * (1 + (3 - d) / 3)) {
            env.notice?.(c, o.x, o.y); leapOver(grid, o, p.id, false, 'seen', tick, rng); o.prey = null; o.s = 'float'; o.t = 90; return;
          }
        }
        const step = 0.012 + ((o.vf ?? 1) < 0.3 ? 0.004 : 0);             // se acerca sumergido, muy despacio
        const nx = o.x + (pos[0] - o.x) / d * 0.6, ny = o.y + (pos[1] - o.y) / d * 0.6;
        if (wetIn(grid, L, nx, ny)) move(o, pos[0], pos[1], step);
        else if (d > 1.6) { o.prey = null; o.s = 'float'; o.t = 40; return; }   // no llega por agua
        else { o.s = 'lunge'; o.t = 25; o.lx = pos[0]; o.ly = pos[1]; }
        return;
      }
      // el ataque: sale de golpe del agua
      if (d > 0.62) {                                                    // hasta que las fauces llegan
        swimAim(o, p.c ?? p.e, { x: pos[0], y: pos[1] }, tick, 'bite');
        move(o, pos[0], pos[1], Math.min(0.11, d - 0.55));
        if (--o.t > 0) return;
        warnVictim(w, p, o.x, o.y, tick, env.scare); learnHunt(o, p.id, false); leapOver(grid, o, p.id, false, 'ran', tick, rng); o.prey = null; o.s = 'float'; o.t = 120;   // se le escapó: mordió el aire
        burst(o.x, o.y, 'splash'); return;
      }
      burst(o.x, o.y, 'splash'); env.splash?.(o.x, o.y, true);
      swimBlow(o, p.c ?? p.e, { x: pos[0], y: pos[1] }, tick, p.id === 'frog' || p.id === 'axolotl' || p.id === 'pfish' || p.id === 'duck' ? 'bite' : 'grab');   // lo chico se lo traga; a lo grande lo prende y gira
      o.prey = null;
      if (p.c && defend(p.c, o, tick, rng)) {                          // la madre sale a defenderla: se le tira encima
        const m = p.c.mom; burst(m.x, m.y, 'splash'); learnHunt(o, p.id, false);
        say(grid, 'defend', tick, 600, m.x, m.y - 0.8, '¡La madre defiende a su cría!');
        o.s = 'float'; o.t = 200;
        if (!wetIn(grid, L, o.x, o.y)) { const s = waterSpot(grid, L, o.x, o.y, 3, rng); if (s) { o.s = 'slide'; o.tx = s[0]; o.ty = s[1]; } }
        return;
      }
      const arm = p.id === 'human' ? armedOf(w, p.e) : 0, asleep = p.id === 'human' && w.get(p.e, 'Brain')?.asleep;
      const fb = p.id !== 'human' ? fightBack(w, rng, tick, o, p.c ?? p.e, { surprise: true }) : null;   // la presa pelea (un jabalí, un ciervo, otro cocodrilo)
      if (o.gone) return;                                                // murió peleando
      if (!fb?.quit && rng() < leapOdds(p.id, o, 1.4) * edge(w, o, p.c ?? p.e) * (fb ? 0.7 : 1) * (ODDS[p.id] ?? 0.3) * ((o.vf ?? 1) < 0.25 ? 1.2 : 1) * (asleep ? 1.6 : 1) / (1 + arm * 2)) {
        (grid.caimanKills ??= {})[p.id] = (grid.caimanKills[p.id] ?? 0) + 1;
        o.ate = p.id; o.fedAt = tick; learnHunt(o, p.id, true); leapOver(grid, o, p.id, true, null, tick, rng); remember(o, 'food', o.x, o.y, tick, p.c ? 0.4 : 0.8);   // acá se come bien: vuelve a esperar
        const tid = p.id === 'pfish' ? FISH_ID[p.c?.sp ?? 0] : p.id, mf = mealFrac('caiman', tid, p.c?.sz ?? 1);   // un pato no lo llena como un ciervo
        ate(o, tid, true, mf);
        if (p.c) { die(p.c, 'cocodrilo'); fed(o, mf); o.s = 'eat'; o.t = p.id === 'frog' || p.id === 'axolotl' || p.id === 'pfish' ? 60 : 300; }
        else {
          const h = w.get(p.e, 'Health'); h.hp = 0; h.cause = 'cocodrilo'; o.meal = p.e; o.s = 'eat'; o.t = 900;   // lo tiene en las fauces: lo lleva al agua y lo va comiendo de a poco (ai/larder.js)
        }
        say(grid, 'caiman', tick, 1200, o.x, o.y - 0.8, `¡Un cocodrilo atrapó ${CAIMAN_ATE[p.id]}!`);
      } else {
        warnVictim(w, p, o.x, o.y, tick, env.scare); learnHunt(o, p.id, false); leapOver(grid, o, p.id, false, fb?.quit ? 'hurt' : 'ran', tick, rng); ate(o, p.id === 'pfish' ? FISH_ID[p.c?.sp ?? 0] : p.id, false);
        if (p.id === 'human' && !asleep) {                              // la persona se defiende (armada, lo lastima en serio)
          o.vh = Math.max(0, (o.vh ?? 1) - strikeBack(arm) * 2); o.hitBy = 'una persona';
          floatText(o.x, o.y - 1, arm >= 1 ? '¡Le dieron con la lanza!' : '¡Se soltó a los golpes!', '#ffd890');
          if (o.vh <= 0.05 && arm >= 1) { die(o, arm >= 1 ? 'soldados' : 'cazado'); return; }
        }
        o.s = 'float'; o.t = 120;
        if (!wetIn(grid, L, o.x, o.y)) { const s = waterSpot(grid, L, o.x, o.y, 3, rng); if (s) { o.s = 'slide'; o.tx = s[0]; o.ty = s[1]; } }
      }
      return;
    }
  }
  // flotando: solo los ojos y la nariz afuera
  if (!wet) {                                                           // quedó en tierra: vuelve al agua
    const s = waterSpot(grid, L, o.x, o.y, 4, rng);
    if (s) { o.s = 'slide'; o.tx = s[0]; o.ty = s[1]; return; }
  }
  if (o.s === 'hib') o.s = 'float';
  const arrived = move(o, o.tx, o.ty, o.toKill ? 0.025 : 0.008);   // (a su presa va derecho)
  if (!arrived && --o.t > 0 && (tick + Math.floor(o.ph * 10)) % 40) return;
  if (rivals(grid, rng, o, L, env, tick)) return;
  o.toKill = false;
  const own = myKill(w, o, tick);                                       // lo que dejó en la orilla: vuelve a comer, y mientras tanto lo cuida
  const ashore = own && !wetIn(grid, L, own.x, own.y + (own.car.crit ? 0 : FEET));
  if (ashore && !scaryBank(w, own, env) && fetchStart(w, grid, o, L, own, tick)) return;   // quedó en tierra: la va a buscar
  if (own && !ashore && Math.hypot(own.x - o.x, own.y - o.y) < 30) {
    if ((o.vf ?? 1) < 0.85) {
      if (Math.hypot(own.x - o.x, own.y - o.y) < 1.6) { o.meal = own.e; o.s = 'eat'; o.t = 600; own.car.hid = Math.min(own.car.hid ?? 0, 0.3); return; }
      o.tx = own.x; o.ty = own.y; o.t = 200; o.toKill = true; return;
    }
  }
  const below = isCold(o) ? 0.35 : 0.65, hungry = (o.vf ?? 1) < below;   // con frío digiere mal: caza solo si tiene mucha hambre
  const p = hungry ? findPrey(w, grid, o, L, env, tick) : null;
  if (o.preg != null && tick - o.preg > CARRY && layNest(grid, L, o, rng, tick, env)) return;
  const her = !own && lady(grid, o, tick, env.year, caimanRoom(L));
  const want = decide(o, tick, rng, {
    can: ['Hunt', 'Rest', 'Sleep', 'Explore', ...(her ? ['Court'] : [])], prey: p ? 1 : 0, huntBelow: below, night: !sunny && (env.hour >= 21 || env.hour < 5),
    extra: { ...(her ? { Court: courting(o, tick) } : {}), Rest: sunny ? 0.35 + (1 - mindOfC(o).active) * 0.2 + Math.max(0, 0.65 - warmOf(o)) * 1.2 : 0.08 },   // con sol, salir a calentarse
  });
  if (want === 'Hunt' && p) { o.prey = p; o.s = 'stalk'; o.t = 600; return; }
  if (want === 'Court') {
    if (Math.hypot(her.x - o.x, her.y - o.y) > 2.6) { o.tx = her.x; o.ty = her.y; o.t = 160; if (wetIn(grid, L, her.x, her.y)) return; const s = waterSpot(grid, L, her.x, her.y, 2.2, rng); if (s) { o.tx = s[0]; o.ty = s[1]; } return; }
    burst(o.x, o.y, 'splash'); env.splash?.(o.x, o.y); o.calls = (o.calls ?? 0) + 1; o.t = 120;
    if (o.calls < 3) return; o.calls = 0;
    if (accepts(her, o, tick)) { her.preg = tick; her.bredYear = env.year; her.mate = o; o.mate = her; bond(her, o, tick); o.want = null; tally(grid, 'cocodrilaElige'); }
    else { o.shunE = her.e; o.shunAt = tick; tally(grid, 'cocodrilaNo'); const s = waterSpot(grid, L, her.x, her.y, 8, rng); if (s && her.s === 'float') { her.tx = s[0]; her.ty = s[1]; her.t = 400; } }
    return;
  }
  if ((want === 'Rest' || isCold(o)) && sunny && !o.young) {
    const b = bankSpot(grid, L, o.x, o.y, rng);
    if (b && !scaryBank(w, b, env)) { if (isCold(o)) tally(grid, 'cocodriloBuscaSol'); o.s = 'climb'; o.tx = b.x; o.ty = b.y; o.wx = b.wx; o.wy = b.wy; return; }
  }
  if (dozing(o) && !own) { o.tx = o.x; o.ty = o.y; return; }            // duerme donde está, a flote
  // flota a la deriva o se va a esperar a una orilla donde suelen tomar agua
  const goal = want === 'Explore' && (o.vf ?? 1) < 0.85 ? drinkSpot(w, grid, L, o, rng) : null;
  if (!goal && !own && o.t > 0 && !arrived) return;         // sigue en lo que estaba: no cambia de rumbo a cada rato
  const s = goal ?? (own && want !== 'Explore' ? waterSpot(grid, L, own.x, own.y, 2.5, rng) : null) ?? nursery(grid, L, o, rng) ?? onward(grid, L, o, want === 'Explore' ? 7 : 3.5, rng);   // con presa guardada, flota al lado
  if (s) { o.tx = s[0]; o.ty = s[1]; }
  o.t = 300 + Math.floor(rng() * 500);
}
// Con crías: da vueltas cerca de donde están, si llega por agua.
function nursery(grid, L, o, rng) {
  const b = o.sex === 'F' ? brood(o, grid._cayoung?.l.filter(c => c.mom === o && !c.gone)) : null, s = b && waterSpot(grid, L, b.x, b.y, 2.4, rng);
  if (!s) return null;
  for (let k = 1; k < 12; k++) if (!wetIn(grid, L, o.x + (s[0] - o.x) * k / 12, o.y + (s[1] - o.y) * k / 12)) return null;
  return s;
}
// Paseando: de unos cuantos lugares, el que le queda más de frente. Así va a la deriva sin parar, en curvas largas.
function onward(grid, L, o, r, rng) {
  let best = null, bs = -9;
  for (let k = 0; k < 5; k++) {
    const s = waterSpot(grid, L, o.x, o.y, r, rng); if (!s) continue;
    const dx = s[0] - o.x, dy = s[1] - o.y, d = Math.hypot(dx, dy), q = (dx * (o.hx ?? 1) + dy * (o.hy ?? 0)) / (d || 1) + Math.min(1, d / 2);
    if (q > bs) { bs = q; best = s; }
  }
  return best;
}
// Machos grandes en la misma laguna: se miden. Al que ya le ganó lo corre; al que le perdió le escapa;
// a uno nuevo lo enfrenta (golpes de cabeza y coletazos en el agua). El que pierde se va a otra punta de la laguna.
function rivals(grid, rng, o, L, env, tick) {
  if (o.sex !== 'M' || o.young || (o.fightAt && tick - o.fightAt < DAY)) return false;
  for (const r of env.near(o, 5)) {
    if (r === o || r.k !== 'caiman' || r.gone || r.sex !== 'M' || r.young || r.L !== o.L || r.s === 'hib' || r.s === 'eat' || r.s === 'drag' || r.s === 'fetch') continue;
    const known = rivalOf(o, r, tick);
    let loser;
    if (known) loser = known.won ? r : o;                               // ya se conocen: no hace falta pelear
    else {
      const [win, lose] = contest(o, r, tick, rng); loser = lose;
      burst((o.x + r.x) / 2, (o.y + r.y) / 2, 'splash'); env.splash?.((o.x + r.x) / 2, (o.y + r.y) / 2, true);
      say(grid, 'fight', tick, 800, win.x, win.y - 0.8, '¡Dos cocodrilos machos se pelean por la laguna!');
      win.wins = (win.wins ?? 0) + 1;
    }
    o.fightAt = r.fightAt = tick;
    const s = waterSpot(grid, L, loser.x, loser.y, 8, rng);
    if (s) { loser.s = 'float'; loser.tx = s[0]; loser.ty = s[1]; loser.t = 600; loser.prey = null; }
    return loser === o;
  }
  return false;
}
// La orilla donde los animales bajan a tomar agua (la recuerda: ahí comió otras veces), o una al azar.
function drinkSpot(w, grid, L, o, rng) {
  const m = o.mem?.food?.filter(f => grid.lakeId?.[f.y * grid.w + f.x] === L.id || Math.abs(f.x - o.x) + Math.abs(f.y - o.y) < 20);
  if (!m?.length || rng() > 0.6) return null;
  const f = m[Math.floor(rng() * m.length)], tx = f.x + 0.5, ty = f.y + 0.5;
  for (const k of [0.2, 0.4, 0.6, 0.8, 1]) if (!wetIn(grid, L, o.x + (tx - o.x) * k, o.y + (ty - o.y) * k)) return null;   // por agua, sin cruzar tierra
  return [tx, ty];
}
function scaryBank(w, b, env) {                                         // gente o fieras cerca: no sale
  return env.near(b, 4).some(c => c.k === 'jaguar') || (w && [...w.query('Person', 'Position')].some(e => { const p = w.get(e, 'Position'); return Math.hypot(p.x - b.x, p.y - b.y) < 5; }));
}
// Los cocodrilitos: cada uno en lo suyo, cerca de la madre (croc-kids.js).
function youngStep(grid, rng, o, m, L, tick, env) {
  if (!o.inMouth && tick % 40 === 0 && letsGo(o, tick, 0.75)) { o.mom = null; tally(grid, 'cocodrilitoSeVa'); return; }   // ya se las arregla solo: antes el atrevido y bien comido
  if (hatchlingCry(grid, o, m, tick)) { o.s = o.inMouth ? 'float' : 'bask'; return; }   // en la boca de la madre, o esperándola en el nido
  crocKid(grid, rng, o, m, L, tick, env, move);
}

// Busca dónde y hace el nido. Si no hay un lugar a mano, sigue buscando.
function layNest(grid, L, f, rng, tick, env) {
  const b = bankSpot(grid, L, f.x, f.y, rng); if (!b) return false;
  f.preg = undefined; f.nest = { x: b.x, y: b.y, eggs: 3 + Math.floor(rng() * 2 + (f.vf ?? 0.6) * 2), hatch: tick + Math.round(4.1 * DAY) }; f.s = 'nest';
  env.news?.('Una hembra de cocodrilo armó su nido de pasto en la orilla: lo va a cuidar hasta que nazcan'); return true;
}
// Los nidos: el sol los apura, nacen y se deshacen. Y los que ya son grandes.
export function caimanDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'caiman' && !c.gone);
  let news = null;
  for (const c of all) if (c.young && !c.mom && letsGo(c, tick, 1.5)) c.young = false;   // a los dos años, más o menos, ya es grande
  for (const f of all) if (f.nest && !f.nest.done && tick < f.nest.hatch - DAY && grid.weather === 'clear') f.nest.hatch -= 24;
  for (const f of all) if (f.nest?.done && tick > f.nest.hatch + DAY && !(f.nest.open > tick)) f.nest = null;   // el nido viejo se deshace, esté la madre donde esté (antes quedaba para siempre, y ella no volvía a criar)
  for (const f of all) if (f.nest && tick >= f.nest.hatch && !f.nest.done) {
    f.nest.done = true;
    const L = grid.lakes[f.L]; if (!L) continue;
    const bad = (f.vf ?? 0.6) > 0.5 ? 0 : 0.5; let n = 0;                 // la que pasa hambre deja el nido solo para ir a cazar: se moja, se enfría o se recalienta
    for (let k = 0, j = 0; k < f.nest.eggs; k++) { const why = cracks(rng, 'caiman', f, 1) ? 'broken' : spoil(rng, 'caiman', bad); if (why) leaveEgg(grid, 'caiman', why, tick, besides(f.nest.x, f.nest.y + 0.1, j++)); else n++; }   // los de abajo se aplastan con el peso
    const males = all.filter(m => m.sex === 'M' && !m.young && m.L === f.L);   // el padre: su pareja de antes, o el macho que manda en la laguna
    const dad = males.includes(f.mate) ? f.mate : males.sort((a, b) => (b.wins ?? 0) - (a.wins ?? 0))[0];
    if (dad) bond(f, dad, tick);
    const par = [parSnap(f), parSnap(dad) ?? parSnap(f)];   // hijos de los dos: heredan su carácter
    const kids = []; for (let k = 0; k < n; k++) kids.push(hatch(newCaiman(L, f.nest.x + (k - (n - 1) / 2) * 0.13, f.nest.y - 0.16 + (k % 2) * 0.1, rng() < 0.5 ? 'M' : 'F', rng, { young: true, mom: f, born: tick, vf: 0.8, par }), tick, k));
    list.push(...kids); f.nest.open = n ? lastDry(kids) : undefined;                    // los oye llamar desde adentro de los huevos, y abre el nido (su paso, más arriba)
    if (n) news ??= `${n === 1 ? 'Nació un cocodrilito' : `Nacieron ${n} cocodrilitos`} en la orilla del ${L.name}: ${n === 1 ? 'se queda' : 'se quedan'} cerca de su madre`;
  }
  return news;
}

// Al empezar: una pareja en cada lago donde pueden vivir (y al menos dos parejas en la isla, si hay lugar).
export function initCaimans(grid, rng, list, tick) {
  const lakes = lakesFor(grid, 'caiman', grid.lakes.filter(caimanLake)).sort((a, b) => b.size - a.size);
  if (!lakes.length) return;
  const pairs = lakes.length === 1 ? (caimanRoom(lakes[0]) >= 4 ? 2 : 1) : Math.min(lakes.length, 3);
  for (let k = 0; k < Math.max(pairs, Math.min(2, lakes.length)); k++) {
    const L = lakes[k % lakes.length];
    for (const sex of ['M', 'F']) {
      const i = L.tiles[Math.floor(rng() * L.tiles.length)];
      if (!grid.lakeWet[i]) continue;
      list.push(newCaiman(L, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, sex, rng, { born: tick - Math.floor((3 + rng() * 8) * YEAR) }));
    }
  }
  const big = lakes[0];                                                 // en la laguna grande hay un macho joven más: le va a disputar el lugar al viejo
  if (big.size >= 100) { const i = big.tiles[Math.floor(rng() * big.tiles.length)]; if (grid.lakeWet[i]) list.push(newCaiman(big, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 'M', rng, { born: tick - Math.floor(2.5 * YEAR) })); }
}
// Soltar uno con la herramienta (en el lago más cercano que le sirva).
// Soltarlo donde se tocó: en el agua, ahí mismo; en tierra, aparece ahí y camina hasta el lago de agua dulce más cercano.
// Si no hay ningún lago, anda por tierra buscando agua (y sin agua se muere).
// El que dejó de ser Sobek (ai/sobek.js): sigue donde quedó, y si está en tierra camina hasta el agua dulce más cercana.
export function backToLake(grid, c) {
  let best = null, bd = 1e9; for (const L of grid.lakes) if (!L.sea) for (const i of L.tiles) { if (!grid.lakeWet[i]) continue; const d = Math.hypot(i % grid.w + 0.5 - c.x, ((i / grid.w) | 0) + 0.5 - c.y); if (d < bd) { bd = d; best = [L, i]; } }
  for (const k of ['mv', 'via', 'toKill', 'ate', 'meal', 'nest', 'inMouth', 'hold']) c[k] = undefined;
  c.rest = false; c.tx = c.x; c.ty = c.y; if (!best) { Object.assign(c, { L: -1, s: 'trek', out: 1, t: 0 }); return; }
  c.L = best[0].id; if (bd < 0.8) { Object.assign(c, { s: 'float', t: 60, out: 0 }); return; }
  Object.assign(c, { s: 'trek', t: 0, out: 1, tx: best[1] % grid.w + 0.5, ty: ((best[1] / grid.w) | 0) + 0.5 }); c.face = c.tx >= c.x ? 1 : -1;
}
export function releaseCaiman(grid, rng, list, x, y) {
  let best = null, bd = 1e9;
  for (const L of grid.lakes) {
    if (L.sea) continue;
    for (const i of L.tiles) { if (!grid.lakeWet[i]) continue; const d = Math.hypot(i % grid.w + 0.5 - x - 0.5, ((i / grid.w) | 0) + 0.5 - y - 0.5) + (Math.floor(x) === i % grid.w && Math.floor(y) === ((i / grid.w) | 0) || rateLake(grid, 'caiman', L) !== 'bad' ? 0 : 200); if (d < bd) { bd = d; best = [L, i]; } }
  }
  const sx = x + 0.5, sy = y + 0.6, born = (grid.tickNow ?? 0) - 4 * YEAR;
  const sex = list.filter(c => c.k === 'caiman' && !c.gone && c.sex === 'M').length * 2 > list.filter(c => c.k === 'caiman' && !c.gone).length ? 'F' : 'M';
  if (!best) { list.push(newCaiman({ id: -1 }, sx, sy, sex, rng, { born, out: 1, s: 'trek', t: 0, tx: sx, ty: sy })); return 'Un cocodrilo en tierra... pero en este mapa no hay ningún lago de agua dulce: va a andar buscando agua'; }
  const [L, i] = best, c = newCaiman(L, sx, sy, sex, rng, { born });
  if (bd < 0.8) return list.push(c), `Soltaste un cocodrilo en el ${L.name}${L.size < 45 ? ' (es chico: va a pasar hambre)' : ''}`;
  c.s = 'trek'; c.out = 1; c.tx = i % grid.w + 0.5; c.ty = ((i / grid.w) | 0) + 0.5; c.face = c.tx >= sx ? 1 : -1; list.push(c);
  return `Un cocodrilo en tierra: camina hasta el ${L.name} para meterse al agua`;
}

export function caimanInfo(grid, c) {
  const cold = freezing(c) ? ' · Se está helando: si no sale de la nieve, se muere' : isCold(c) ? ' · Tiene frío: anda lento y casi no caza' : '';
  if (c.young) return `<strong>Cocodrilito</strong>${kidDoing(c)}${cold} · Come renacuajos, carpitas, ranitas y bichos que pasan cerca (grillos, saltamontes, moscas). Se queda cerca de la madre hasta que se las arregla solo; las garzas y las truchas se comen a muchos`;
  const zz = dozing(c), doing = { float: zz ? 'durmiendo a flote, con un ojo abierto' : 'flotando quieto, con solo los ojos afuera', stalk: '¡acechando una presa, sumergido!', lunge: '¡saliendo de golpe del agua!', eat: 'comiendo lo que cazó', drag: 'llevándose la presa al agua, para comerla ahí', fetch: 'saliendo a buscar la presa que dejó en tierra', bask: zz ? 'durmiendo al sol en la orilla, con un ojo abierto' : 'tomando sol en la orilla, con la boca abierta', climb: 'saliendo a la orilla a tomar sol', slide: 'tirándose al agua', hib: 'pasando el frío en el fondo del agua', nest: 'cuidando su nido en la orilla', trek: c.rest ? 'echado en tierra hasta que baje el sol, camino a otra laguna' : c.mv ? 'caminando por tierra a buscar otra laguna' : 'caminando por tierra hasta el agua' }[c.s] ?? 'en el agua';
  const own = grid._w ? killText(grid._w, c, c.x, c.y, grid.tickNow ?? 0, c.sex === 'F') : '';
  return `<strong>Cocodrilo</strong>${c.toKill ? 'nadando de vuelta a su presa, a comer de nuevo' : c.s === 'eat' && c.ate ? `comiéndose ${CAIMAN_ATE[c.ate] ?? 'su presa'}` : doing}${own ? ` · ${own}` : ''}${cold} · Caza al acecho: patos, ranas, peces y los animales que bajan a tomar agua. Con sol sale a calentarse a la orilla. La hembra cuida el nido y a los cocodrilitos`;
}
