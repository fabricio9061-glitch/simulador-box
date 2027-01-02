// Cangrejos y tortugas marinas: la vida de la playa.
// · Cangrejos: cada uno tiene su cueva en la arena de la playa. Salen al atardecer, de noche y temprano a la mañana
//   (al mediodía el sol los cocina); recorren la orilla mojada comiendo restos que deja el mar, carroña y alguna
//   tortuguita recién nacida. Si alguien se acerca, corren de costado a su cueva. Los zorros los cazan de noche y las
//   águilas de día. A veces se meten un rato al agua bajita: mojan las branquias, que se les secan, y raspan algas del
//   fondo. Ahí los pueden agarrar las nutrias marinas y los pulpos. Una vez por año las hembras sueltan los huevos en el mar; las larvas viajan
//   con la corriente y después salen del agua los cangrejitos (si hay lugar en la playa).
// · Tortugas marinas: viven en el mar cerca de la costa comiendo medusas y pastos marinos. De noche, cada
//   hembra (no todos los años) sale a la playa, cava un pozo, pone unos 100 huevos y vuelve al mar. A los días nacen las
//   tortuguitas, de noche, y corren hacia el agua: los cangrejos, los zorros y las águilas se comen algunas. Las que llegan
//   al mar pasan años afuera y casi todas mueren; las pocas que sobreviven vuelven a la misma playa ya grandes. El calor de
//   la arena decide si salen machos o hembras. Los zorros, los jabalíes y las serpientes desentierran nidos.
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { fromSea, cloud } from './tiny-birth.js';
import { hatch } from './hatching.js';
import { restless, setOff, settle, tallyMove } from '../ai/moving.js';
import { lineDry } from './ground-path.js';
import { glideTo } from './steer.js';
import { smellsNest } from '../ai/jobs/dig-nest.js';
import { mouthTo, meatAt, pounceOn } from './bite.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=913';
import { hash } from '../core/rng.js';
import { floatText, burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { coldAt } from './frost.js';
import { icyAt } from './ice-sea.js';
import { NUMB, freezing, isCold, pace, warmOf } from './cold-blood.js?v=913';
import { B } from './biomes.js';
import { clamp, coastOf, waterNear, hunterName } from './critters.js';
import { fightBack } from '../ai/fight.js';
import { blockedFrom } from '../ai/spoils.js';
import { scared, die } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { bedC } from '../ai/sleep.js';
import { algaeOf, eatAlgae } from './algae.js';
import { seaAt } from './cold-shore.js';
import { dangerAt } from '../ai/mind.js';
import { crabHour, crabDue, crabGrown, crabReady, likesHim, fatten, layNight, layPlace } from '../ai/shore-mind.js';
import { FISH_ID, eats } from '../data/foodweb.js';
import { ate, mealFrac } from '../ai/diet.js';
import { higher, holeWater, mendStep, tendHole } from './crab-hole.js';
import { might, waveWant, waveStep, sandBall, baskWant, tally } from '../ai/wild-ethology.js';
import { count as badCount } from './egg-fate.js';

const DAY = TICKS_PER_DAY;
const NEST_DAYS = 8;                                                    // días que tardan los huevos en nacer
const RAIDERS = new Set(['fox', 'boar', 'cerdoli', 'cobra', 'bear', 'wolf']);     // los que desentierran nidos de tortuga

function move(c, tx, ty, v) {
  if (c.k === 'turtle' && !c.young) v *= pace(c);                        // con frío se arrastra más lento (cold-blood.js)
  v *= c.sk ?? 1;                                                        // rengo, enfermo o viejo: más lento (ai/vitality.js)
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= v) { c.x = tx; c.y = ty; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.hx = dx / d; c.hy = dy / d;
  if (Math.abs(dx) > d * 0.2) c.face = dx > 0 ? 1 : -1;
  return false;
}
// La tortuga marina en el agua: gira con las aletas, de a poco (steer.js).
const paddle = (grid, o, tx, ty, v) => glideTo(o, tx, ty, v * (warmOf(o) < NUMB ? 0.15 : pace(o)), 0.07, (x, y) => { const i = Math.floor(y) * grid.w + Math.floor(x); return !!grid.lakeWet?.[i]; });
function say(grid, key, tick, wait, x, y, text, color = '#f4e8c8') {
  const cs = grid.critterState, at = cs.said[key] ?? -1e9;
  if (tick < at) return;
  cs.said[key] = tick + wait;
  floatText(x, y, text, color);
}
const tileXY = (grid, i) => [i % grid.w, (i / grid.w) | 0];

// La playa: casillas de arena a 3 o menos del mar, libres (sin casas, árboles ni cráteres). wet: las que tocan el agua.
export function beachOf(grid) {
  const v = `${grid.map.version ?? 0}:${grid.buildVersion ?? 0}:${grid.lakesFor ?? 0}:${grid.craterAt ? `${grid.craters.length}.${grid.craters.at(-1)?.at ?? 0}` : ''}`;
  if (grid._beach?.v === v) return grid._beach;
  const sea = grid.lakes?.find(L => L.sea), tiles = [], wet = new Set(), dist = new Map();
  if (sea) {
    const { W, H, bio } = grid.map;
    for (let i = 0; i < bio.length; i++) {
      if (bio[i] !== B.beach || grid.built[i] || grid.tree[i] || grid.blocked?.[i] || grid.craterAt?.[i]) continue;   // (en el cráter de una bomba no se cava)
      const x = i % W, y = (i / W) | 0;
      let near = 9;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < W && ny < H && grid.lakeId[ny * W + nx] === sea.id) near = Math.min(near, Math.max(Math.abs(dx), Math.abs(dy)));
      }
      if (near <= 3) { tiles.push(i); dist.set(i, near); if (near === 1) wet.add(i); }
    }
  }
  return (grid._beach = { v, tiles, set: new Set(tiles), wet, near: dist, sea });
}
// El agua de mar más cercana a (x, y) (radio r), o null.
function seaNear(grid, x, y, r = 8) {
  const sea = beachOf(grid).sea; if (!sea) return null;
  const cx = Math.floor(x), cy = Math.floor(y);
  for (let k = 1; k <= r; k++) for (let dy = -k; dy <= k; dy++) for (let dx = -k; dx <= k; dx += (Math.abs(dy) === k ? 1 : 2 * k)) {
    const tx = cx + dx, ty = cy + dy;
    if (grid.inside(tx, ty) && grid.lakeId[ty * grid.w + tx] === sea.id) return [tx + 0.5, ty + 0.5];
  }
  return null;
}
// Una casilla de playa cerca de (x, y), a lo sumo a r (null si no hay).
function beachNear(grid, rng, x, y, r, wetFirst = false) {
  const b = beachOf(grid);
  for (let k = 0; k < 24; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r);
    if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx;
    if (b.set.has(i) && (!wetFirst || k > 14 || b.wet.has(i))) return i;
  }
  return -1;
}

// ---- cangrejos ----
export const crabRoom = grid => clamp(Math.round(beachOf(grid).tiles.length / 5), 6, 50);
export function newCrab(grid, i, rng, extra = {}) {
  const [x, y] = tileXY(grid, i);
  return being({ k: 'crab', x: x + 0.5, y: y + 0.6, z: 0, s: 'hole', home: i, t: Math.floor(rng() * 300), face: 1, ph: rng() * 6, sex: rng() < 0.5 ? 'M' : 'F', tx: x + 0.5, ty: y + 0.6, ...extra });
}
// Cada cangrejo grande quiere su pedazo de playa: con otro viviendo pegado se miden las pinzas, y el más flojo se tiene que ir a cavar a otra parte.
const ELBOW = 1.9;                                                        // a cuántas casillas de su cueva no banca a otro
const homeDist = (grid, i, j) => Math.hypot(i % grid.w - j % grid.w, ((i / grid.w) | 0) - ((j / grid.w) | 0));
const crabHomes = (grid, o) => onesOf(grid, 'crab').filter(c => c !== o && c.k === 'crab' && !c.gone && !c.young).map(c => c.site ?? c.home).filter(i => i != null);
function crabElbow(grid, rng, o, tick) {
  const c = onesOf(grid, 'crab').find(c => c !== o && c.k === 'crab' && !c.gone && !c.young && c.home != null && homeDist(grid, c.home, o.home) < ELBOW);
  if (!c || rng() > 0.5) return;
  const [win, lose] = might(o) + rng() * 0.3 >= might(c) + rng() * 0.3 ? [o, c] : [c, o];
  win.duels = (win.duels ?? 0) + 1; scared(lose, win.x, win.y, tick, 'crab', 0.4); lose.vh = Math.max(0.05, (lose.vh ?? 1) - 0.08); tallyMove(grid, 'cangrejoEcha');
  burst(lose.x, lose.y, 'dust'); Object.assign(lose, { home: null, site: null, plug: false, s: 'walk' });
}
// Un cangrejito afuera de su cueva: los grandes se lo comen, y si los ve venir sale corriendo.
function crablet(grid, o) {
  if (o.young || (o.vf ?? 0.7) > 0.92) return null; let best = null, bd = 4;
  for (const c of onesOf(grid, 'crab')) if (c.k === 'crab' && c.young && !c.gone && crabOut(c)) { const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < bd) { bd = d; best = c; } }
  return best;
}
export const crabOut = c => c.s !== 'hole' && c.s !== 'hib';
function crabTarget(grid, rng, o) {
  const [hx, hy] = tileXY(grid, o.home), i = beachNear(grid, rng, hx + 0.5, hy + 0.5, 5, rng() < 0.6);
  if (i < 0) { o.tx = hx + 0.5; o.ty = hy + 0.6; return; }
  const [x, y] = tileXY(grid, i); o.tx = x + 0.2 + rng() * 0.6; o.ty = y + 0.3 + rng() * 0.6;
}
// El cangrejo camina por la arena y no cruza el agua: si el próximo paso cae al agua, no lo da ('wall').
function crabMove(grid, c, tx, ty, v) {
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d > v) {
    const nx = c.x + dx / d * v, ny = c.y + dy / d * v;
    if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny)) && grid.terrainPassable(Math.floor(c.x), Math.floor(c.y))) return 'wall';
  }
  return move(c, tx, ty, v);
}
// Sin cueva: camina hasta un pedazo de playa sano, escarba un rato y recién ahí tiene cueva nueva (o.site: dónde la va a hacer).
const DIG_TICKS = 170;
function crabMoveOut(grid, rng, o, b) {
  if (!b.tiles.length) { if (grid.craterAt) o.s = 'walk'; else o.gone = true; return; }   // toda la playa es un cráter: espera a que se tape
  if (o.site == null || !b.set.has(o.site)) {
    const homes = crabHomes(grid, o), far = 3 + (o.lostWay ?? 0) * 4;   // si no pudo llegar, prueba más lejos
    let best = -1, bd = Infinity;
    for (const i of b.tiles) { const [x, y] = tileXY(grid, i), d = Math.hypot(x + 0.5 - o.x, y + 0.6 - o.y) + rng() * far + (homes.some(j => homeDist(grid, i, j) < ELBOW) ? 9 : 0) + higher(o, b, i); if (d < bd) { bd = d; best = i; } }
    Object.assign(o, { home: null, site: best, dug: 0, s: 'walk', t: 1500, plug: false, meal: null, prey: null, lured: null, toMeal: false, toWave: false, toWet: false });
  }
  const [x, y] = tileXY(grid, o.site);
  if (o.s === 'pick') {
    o.dug = (o.dug ?? 0) + 1;                                            // si lo asustan, después sigue desde donde iba
    if (o.dug % 24 === 0) burst(o.x, o.y, 'dust');
    if (o.dug >= DIG_TICKS) { o.home = o.site; o.dug = o.flood = o.dmg = 0; o.site = null; o.lostWay = 0; o.s = 'hole'; o.t = 120 + Math.floor(rng() * 300); }
    return;
  }
  o.s = 'walk';
  const r = crabMove(grid, o, x + 0.5, y + 0.6, 0.035);
  if (r === 'wall' || --o.t <= 0) { o.site = null; o.lostWay = Math.min(12, (o.lostWay ?? 0) + 1); }
  else if (r) o.s = 'pick';
}
export function crabStep(w, grid, rng, o, tick, env) {
  const b = beachOf(grid);
  if (o.young && tick % 100 === 41 && crabGrown(o, tick)) o.young = false;
  if (!b.set.has(o.home)) { crabMoveOut(grid, rng, o, b); return; }      // le taparon la cueva, se la llevó el mar o la reventó una bomba: cava otra
  const [hx0, hy0] = tileXY(grid, o.home), hx = hx0 + 0.5, hy = hy0 + 0.6;
  if (holeWater(grid, rng, o, tick, b, env)) return;                      // el agua que le entra a la cueva (crab-hole.js)
  if (tick % 100 === 41 && !o.young && crabOut(o) && crabHour(o, env)) { crabElbow(grid, rng, o, tick); if (o.home == null) return; }
  if (o.s === 'hib') { o.s = 'hole'; o.plug = false; }                   // partidas de cuando pasaban el invierno enterrados
  if (o.s === 'hib') { o.s = 'hole'; o.t = 60 + Math.floor(rng() * 200); }
  if (tick % 100 === 41 && !o.young) {                                    // muchos días con hambre: cava su cueva en otra parte de la playa (ai/moving.js)
    if (o.mv) { if ((o.vf ?? 1) > 0.65) settle(o, tick); else if (tick - o.mv.at > 3 * DAY) o.mv = null; }
    else if (restless(o, 100) && crabHour(o, env)) {
      const taken = new Set(onesOf(grid, 'crab').filter(c => c.k === 'crab' && c !== o && !c.gone).map(c => c.site ?? c.home));
      for (let k = 0; k < 150 && b.tiles.length; k++) {
        const i = b.tiles[Math.floor(rng() * b.tiles.length)], [x, y] = tileXY(grid, i), d = Math.hypot(x - o.x, y - o.y);
        if (d < 7 || d > 26 || taken.has(i) || !lineDry(grid, o.x, o.y, x + 0.5, y + 0.6)) continue;
        setOff(o, tick, rng); tallyMove(grid, 'cangrejoSeMuda');
        Object.assign(o, { home: null, site: i, dug: 0, s: 'walk', t: 1500, plug: false, meal: null, prey: null, lured: null, toMeal: false, toWave: false, toWet: false });
        return;
      }
      o.lean = 0;
    }
  }
  if (o.s === 'hole') { if (o.seal) return; const on = crabHour(o, env); if (!on && !o.plug) { o.plug = true; tally(grid, 'cangrejoTapa'); } if (on && --o.t <= 0) {
    o.plug = false; const way = tendHole(rng, o, b);
    if (way === 'move') { Object.assign(o, { home: null, site: null, dug: 0, flood: 0, dmg: 0, s: 'walk' }); o.washed ??= 1; tallyMove(grid, 'cangrejoSubeSuCueva'); return; }   // antes de que se le caiga, cava más arriba
    if (way) { o.s = 'mend'; return; }
    o.s = 'walk'; crabThink(grid, rng, o, tick, env);
  } return; }
  if (o.s === 'mend') { if (!mendStep(grid, o, tick) || !crabHour(o, env)) { o.s = 'hole'; o.t = 60 + Math.floor(rng() * 120); } return; }
  if (o.s === 'home') { const r = crabMove(grid, o, hx, hy, o.v ?? 0.035); if (r === 'wall') { const i = beachNear(grid, rng, o.x, o.y, 4); if (i >= 0) o.home = i; return; } if (r) { o.s = 'hole'; o.v = null; o.t = 120 + Math.floor(rng() * 300); } return; }
  if (!crabHour(o, env)) { o.s = 'home'; return; }
  if (o.s === 'eat') {                                                   // comiendo carroña
    const c = env.w?.get(o.meal, 'Carcass'), f = c?.meat > 0 ? meatAt(env.w, o.meal) : null, dry = (x, y) => grid.terrainPassable(Math.floor(x), Math.floor(y));
    if (f && Math.hypot(f.x - o.x, f.y - o.y) < 2 + f.r && !mouthTo(o, f, 0.028, dry)) return;   // con las pinzas en la carne
    if (f && o.t % 20 === 0) { const k = Math.min(c.meat, 0.06); c.meat -= k; fed(o, k); }
    if (f && --o.t > 0 && (o.vf ?? 0) < 0.98) return;
    o.meal = null; o.s = 'walk'; crabThink(grid, rng, o, tick, env); return;
  }
  if (o.s === 'dip') { dipStep(grid, rng, o, tick, b); return; }
  if (o.s === 'chase' && o.prey?.k === 'crab') {                         // tras un cangrejito
    const h = o.prey, r = h.gone || !crabOut(h) || --o.t <= 0 ? 'wall' : crabMove(grid, o, h.x, h.y, 0.05);
    if (r === 'wall') { o.prey = null; o.s = 'walk'; crabTarget(grid, rng, o); return; }
    if (h.s !== 'home' && Math.hypot(h.x - o.x, h.y - o.y) < 1.2) { h.s = 'home'; h.v = 0.045; h.prey = null; scared(h, o.x, o.y, tick, 'crab', 0.6); }
    if (!r && Math.hypot(h.x - o.x, h.y - o.y) > 0.3) return;
    o.prey = null; o.s = 'pick'; o.t = 80;
    if (rng() < 0.6) { die(h, 'cangrejo'); burst(h.x, h.y, 'dust'); fed(o, 0.35); tallyMove(grid, 'cangrejoComeCria'); }
    return;
  }
  if (o.s === 'chase') {                                                 // tras una tortuguita
    const h = o.prey;
    if (!h || h.gone || h.s !== 'run') { o.prey = null; o.s = 'walk'; crabTarget(grid, rng, o); return; }
    const r = crabMove(grid, o, h.x, h.y, 0.032);
    if (r === 'wall') { o.prey = null; o.s = 'walk'; crabTarget(grid, rng, o); }
    else if (r) {
      if (rng() < 0.55) { hatchlingLost(grid, h, 'cangrejo'); fed(o, 0.6); say(grid, 'crabhatch', tick, 600, o.x, o.y - 0.6, 'Un cangrejo atrapó una tortuguita', '#f4d8b0'); }
      o.prey = null; o.s = 'pick'; o.t = 80;
    } else if (--o.t <= 0) { o.prey = null; o.s = 'walk'; crabTarget(grid, rng, o); }
    return;
  }
  if (env.wet && o.pel?.length && tick % 100 === 0) o.pel.splice(0, 2);    // la lluvia deshace las bolitas
  if ((tick + Math.floor(o.ph * 10)) % 40 === 0 && (o.vf ?? 0.7) < 0.9 && !o.toMeal) {   // cada tanto mira si hay algo mejor que comer
    const k = crabThink(grid, rng, o, tick, env, true);
    if (k) return;
  }
  if (o.s === 'wave') { if (waveStep(grid, rng, o, tick, env)) { o.s = 'walk'; crabThink(grid, rng, o, tick, env); } return; }   // saluda con la pinza al lado de su cueva
  if (o.s === 'pick') { if (o.t % 45 === 20) sandBall(o, rng); if (--o.t <= 0) { o.s = 'walk'; crabThink(grid, rng, o, tick, env); } return; }   // ya comió lo que encontró (algas, al escarbar)
  const r = crabMove(grid, o, o.tx, o.ty, 0.028);
  if (r === 'wall') { o.toMeal = o.toWave = o.toWet = false; o.lured = null; o.toSee = undefined; crabTarget(grid, rng, o); return; }
  if (r) {
    if (o.toSee != null) { visit(grid, o, tick, env.year); return; }
    if (o.toMeal && o.meal != null) { o.toMeal = false; o.s = 'eat'; o.face = o.hx < 0 ? -1 : 1; o.t = 120 + Math.floor(rng() * 120); return; }
    if (o.toWet && rng() < DIPS && wadeIn(grid, rng, o)) { o.toWet = false; tallyMove(grid, 'cangrejoSeMoja'); return; }
    if (o.toWet) { o.toWet = false; o.s = 'pick'; o.t = 40 + Math.floor(rng() * 140); if (b.sea && b.wet.has(Math.floor(o.y) * grid.w + Math.floor(o.x)) && eatAlgae(grid, b.sea, 0.02)) fed(o, 0.15); return; }   // llegó a la arena mojada: escarba y come
    if (o.toWave) { o.toWave = false; o.s = 'wave'; o.t = 260 + Math.floor(rng() * 260); o.waves = (o.waves ?? 0) + 1; tally(grid, 'cangrejoSaluda'); return; }
    if (o.lured) { o.lured = null; o.s = 'pick'; o.t = 50; return; }     // llegó al lado del que la saludaba: mira
    o.toMeal = false; crabThink(grid, rng, o, tick, env);
  }
}
// Se mete al mar por la orilla donde está, a una casilla o menos. Si ahí lo asustaron hace poco, no se anima.
const DIPS = 0.45;                                                        // cuántas de las veces que baja a la arena mojada sigue hasta el agua
function wadeIn(grid, rng, o) {
  if (dangerAt(o, o.x, o.y) > 0.35) return false;
  for (let k = 0, a = rng() * 6.283; k < 8; k++, a += 0.785) {
    const r = 0.8 + rng() * 0.6, x = o.x + Math.cos(a) * r, y = o.y + Math.sin(a) * r;
    if (!seaAt(grid, x, y) || !seaAt(grid, x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2) || icyAt(grid, Math.floor(x), Math.floor(y))) continue;
    o.s = 'dip'; o.t = 260 + Math.floor(rng() * 420); o.land = [o.x, o.y]; o.back = 0; o.tx = x; o.ty = y; return true;
  }
  return false;
}
// Sacude la panza en el agua y suelta las larvas: se las lleva la corriente, y las que vuelven lo hacen a los tres o cuatro días.
function spawn(grid, o, tick) {
  const cs = grid.critterState, L = Array.isArray(cs.crabLarvae) ? cs.crabLarvae : (cs.crabLarvae = cs.crabLarvae > 0 ? [[cs.crabLarvae, tick + 2 * DAY]] : []);
  L.push([4 + Math.round((o.vf ?? 0.6) * 4), tick + Math.round(DAY * (2.6 + Math.random() * 1.6))]); o.preg = undefined; cloud(grid, o.x, o.y, 24, tick); tally(grid, 'cangrejaSuelta');
  cs.turtleNews ??= 'Una cangreja soltó sus huevos en el mar: las larvas viajan con la corriente y en unos días vuelven a la playa';
}
function dipStep(grid, rng, o, tick, b) {
  if (o.back || !o.land) {                                                // vuelve por donde entró
    if (!o.land || move(o, o.land[0], o.land[1], 0.022)) { o.land = null; o.back = 0; o.wetAt = tick; o.s = 'pick'; o.t = 40 + Math.floor(rng() * 60); }
    return;
  }
  if (--o.t <= 0) { o.back = 1; return; }
  if (!move(o, o.tx, o.ty, 0.018)) return;
  if (o.preg != null && crabDue(o, { hour: tick % DAY / DAY * 24 }, tick) && seaAt(grid, o.x, o.y)) { spawn(grid, o, tick); return; }
  if ((tick + (o.e ?? 0)) % 90 === 0 && b.sea && seaAt(grid, o.x, o.y) && eatAlgae(grid, b.sea, 0.01)) fed(o, 0.05);
  if (rng() < 0.012) { const x = o.x + (rng() - 0.5) * 0.7, y = o.y + (rng() - 0.5) * 0.3; if (seaAt(grid, x, y) && Math.hypot(x - o.land[0], y - o.land[1]) < 1.8) { o.tx = x; o.ty = y; } }   // unos pasos de costado por el fondo
}
// Qué hace ahora, con el mismo cerebro que todos (ai/critter-brain.js): una tortuguita que corre al mar, un pescado
// muerto, escarbar la arena mojada, ir a ver otra parte de la playa o volver a la cueva. opp: solo si aparece algo mejor.
// El macho que va a ir a ver: el más cerca de los que todavía no descartó, y mejor si la está saludando.
function suitor(grid, o, tick) {
  let best = null, bd = 34;
  for (const c of onesOf(grid, 'crab')) if (c.k === 'crab' && c.sex === 'M' && !c.young && !c.gone && c.home != null && !(o.shunE === c.e && tick - (o.shunAt ?? 0) < DAY)) {
    const [x, y] = tileXY(grid, c.home), d = Math.hypot(x + 0.5 - o.x, y + 0.6 - o.y) - (c.s === 'wave' ? 8 : 0); if (d < bd && lineDry(grid, o.x, o.y, x + 0.5, y + 0.6)) { bd = d; best = c; }
  }
  return best;
}
// Llegó a la puerta: mira la cueva y al que la hizo, y se queda o sigue.
function visit(grid, o, tick, year) {
  const m = onesOf(grid, 'crab').find(c => c.e === o.toSee && !c.gone); o.toSee = undefined; o.s = 'pick'; o.t = 90; if (!m || m.home == null || !crabReady(o, year, tick)) return;
  if (!likesHim(o, m, might(m), (tick % YEAR) / YEAR)) { o.shunE = m.e; o.shunAt = tick; tally(grid, 'cangrejaSigue'); return; }
  o.preg = tick; o.mateY = year; m.courts = (m.courts ?? 0) + 1; o.t = 160; tally(grid, 'cangrejoPareja');
}
function crabThink(grid, rng, o, tick, env, opp = false) {
  let hatch = null, hd = 3.5, meal = null, md = 99, mx = 0, my = 0;
  for (const c of onesOf(grid, 'turtle')) if (c.k === 'turtle' && c.s === 'run' && !c.gone) { const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < hd) { hd = d; hatch = c; } }
  if (!hatch) { const c = crablet(grid, o); if (c) { hatch = c; hd = Math.hypot(c.x - o.x, c.y - o.y); } }
  const w2 = env.w;
  if (w2) for (const e of w2.query('Carcass', 'Position')) {
    const p = w2.get(e, 'Position'), car = w2.get(e, 'Carcass'), d = Math.hypot(p.x - o.x, p.y - o.y);
    if (car.meat > 0.5 && !blockedFrom(o, e, tick) && d < md && d < 6 + Math.min(20, Math.sqrt(car.meat))) { md = d; meal = e; mx = p.x; my = p.y; }   // el olor de una ballena varada llega lejos por la playa
  }
  if (opp && !hatch && meal == null) return false;
  if (!opp && !hatch && meal == null && waveWant(grid, rng, o, tick, env)) { const [x, y] = tileXY(grid, o.home); o.s = 'walk'; o.toWave = true; o.tx = x + 0.85; o.ty = y + 0.65; return true; }
  o.toWave = false; o.toWet = false; o.lured = null; o.toSee = undefined;
  if (!opp && crabDue(o, env, tick)) {                                    // le pesan los huevos: baja al agua
    if (wadeIn(grid, rng, o)) return true; const b = beachOf(grid); let i = -1, bd = 14;
    for (const j of b.wet) { const d = Math.hypot(j % grid.w + 0.5 - o.x, ((j / grid.w) | 0) + 0.5 - o.y) + rng(); if (d < bd && d > 0.6) { bd = d; i = j; } }
    if (i >= 0) { o.s = 'walk'; o.tx = i % grid.w + 0.25 + rng() * 0.5; o.ty = ((i / grid.w) | 0) + 0.3 + rng() * 0.5; return true; }
  }
  const him = !opp && crabReady(o, env.year, tick) ? suitor(grid, o, tick) : null;
  const want = decide(o, tick, rng, {
    can: [...(him ? ['Court'] : []), ...(hatch ? ['Hunt'] : []), ...(meal != null ? ['Eat'] : []), 'Forage', 'Explore', 'Hide', 'Rest'],
    prey: hatch ? 1 - hd / 3.5 : 0, huntBelow: 0.9, food: meal != null ? 1 : 0, share: { Forage: 0.7 },
    extra: { ...(meal != null ? {} : { Eat: 0 }), ...(him ? { Court: 0.35 + (o.vf ?? 0.6) * 0.35 } : {}) }, add: { Forage: Math.min(0.35, (tick - (o.wetAt ?? o.born ?? 0)) / DAY * 0.35) },   // hace rato que no se moja: se le secan las branquias
  });
  if (want === 'Hunt') { o.s = 'chase'; o.prey = hatch; o.t = 160; return true; }
  if (want === 'Eat') { const f = meatAt(w2, meal), s = o.x < f.x ? -1 : 1; o.meal = meal; o.tx = f.x + s * (f.r + 0.1); o.ty = f.y + (rng() - 0.5) * 0.12; o.s = 'walk'; o.toMeal = true; return true; }
  if (opp) return false;
  if (want === 'Court') { const [x, y] = tileXY(grid, him.home); o.toSee = him.e; o.s = 'walk'; o.tx = x + 0.5 + (o.x > x + 0.5 ? 0.6 : -0.6); o.ty = y + 0.65; return true; }   // va a mirar la cueva de aquel
  if (want === 'Forage') {
    if (rng() < DIPS && wadeIn(grid, rng, o)) { tallyMove(grid, 'cangrejoSeMoja'); return true; }
    const b = beachOf(grid), wetTile = q => b.wet.has(q);
    if (!wetTile(Math.floor(o.y) * grid.w + Math.floor(o.x))) {          // el mar deja las algas en la arena mojada: primero baja hasta ahí
      let i = -1, bd = 9; for (const j of b.wet) { const d = Math.hypot(j % grid.w + 0.5 - o.x, ((j / grid.w) | 0) + 0.5 - o.y) + rng(); if (d < bd) { bd = d; i = j; } }
      if (i >= 0) { o.s = 'walk'; o.toWet = true; o.tx = i % grid.w + 0.25 + rng() * 0.5; o.ty = ((i / grid.w) | 0) + 0.3 + rng() * 0.5; return true; }
    }
    o.s = 'pick'; o.t = 40 + Math.floor(rng() * 140); if (b.sea && wetTile(Math.floor(o.y) * grid.w + Math.floor(o.x)) && eatAlgae(grid, b.sea, 0.02)) fed(o, 0.15); return true;
  }   // escarba la arena mojada: algas y restos que trae el mar
  if (want === 'Hide' || want === 'Rest') { o.s = 'home'; return true; }   // a la cueva un rato
  o.s = 'walk'; crabTarget(grid, rng, o); return true;
}

// ---- tortugas marinas ----
export const turtleRoom = grid => clamp(Math.round(beachOf(grid).tiles.length / 60), 2, 8);
export function newTurtle(grid, x, y, sex, rng, extra = {}) {
  const sea = beachOf(grid).sea;
  return being({ k: 'turtle', L: sea?.id ?? 0, x, y, z: 0, s: 'swim', t: 0, face: 1, ph: rng() * 6, tx: x, ty: y, hx: 1, hy: 0, sex, ...extra });
}
// El agua de mar sin hielo más cercana.
function warmSea(grid, sea, x, y) {
  let best = null, bd = 1e9;
  for (let b = -40; b <= 40; b += 2) for (let a = -40; a <= 40; a += 2) {
    const d = Math.hypot(a, b), X = Math.floor(x + a), Y = Math.floor(y + b); if (d >= bd || !grid.inside(X, Y)) continue;
    const i = Y * grid.w + X; if (grid.lakeWet?.[i] && grid.lakeId[i] === sea.id && !icyAt(grid, X, Y)) { bd = d; best = [X + 0.5, Y + 0.5]; }
  }
  return best;
}
const turtleNight = env => env.hour >= 21 || env.hour < 4;
function hatchlingLost(grid, h, by = 'cazado') { die(h, by); }
export function turtleStep(w, grid, rng, o, tick, env) {
  const cs = grid.critterState, b = beachOf(grid), sea = b.sea;
  if (!sea) { o.gone = true; return; }
  if (o.young) {                                                         // tortuguita: corre al mar
    if (o.s !== 'run') return;
    if (!o.goal) o.goal = seaNear(grid, o.x, o.y, 12) ?? [o.x, o.y + 4];
    const v = 0.016 + (o.ph % 1) * 0.006;
    move(o, o.goal[0] + (Math.sin(tick / 9 + o.ph * 3) * 0.3), o.goal[1], v);
    const i = Math.floor(o.y) * grid.w + Math.floor(o.x);
    if (grid.lakeId?.[i] === sea.id || Math.hypot(o.goal[0] - o.x, o.goal[1] - o.y) < 0.3) {   // llegó: se la lleva el mar
      o.gone = true; o.reached = true;
      const y = cs.turtleYouth ??= [], c = y.find(q => q.y === env.year);
      if (c) c.n += o.w ?? 1; else y.push({ y: env.year, n: o.w ?? 1 });
      burst(o.x, o.y, 'splash');
    }
    return;
  }
  switch (o.s) {
    case 'swim': {
      if (o.sex === 'F' && (tick + (o.e ?? 0)) % 50 === 0) {               // juntó grasa: una noche sale a poner (ai/shore-mind.js)
        fatten(o, 50);
        if (layNight(o, env, tick) && !o.flee && !coldAt(grid, Math.floor(o.x), Math.floor(o.y)) && rng() < 0.06 && onesOf(grid, 'turtle').some(c => c.k === 'turtle' && c.sex === 'M' && !c.young && !c.gone)) {
          const i = layPlace(grid, rng, o, b, cs.turtleNests ?? [], tick), [x, y] = i >= 0 ? tileXY(grid, i) : [0, 0], p = i >= 0 && seaNear(grid, x + 0.5, y + 0.5, 8);
          if (p) { Object.assign(o, { s: 'out', sun: false, nap: 0, fish: null, tx: p[0], ty: p[1], nx: x + 0.5, ny: y + 0.55 }); return; }
          o.layNo = tick + 0.5 * DAY;
        }
      }
      if (tick % 100 === 0 && icyAt(grid, o.x, o.y)) {                      // agua helada: nada hacia la templada más cercana, mientras le respondan las aletas
        const p = warmSea(grid, sea, o.x, o.y); if (p) { if (!o.flee) tally(grid, 'tortugaEscapaDelHielo'); o.flee = true; o.want = 'Explore'; o.fish = null; o.nap = 0; o.tx = p[0]; o.ty = p[1]; o.t = 900; }
      } else if (o.flee && !icyAt(grid, o.x, o.y)) { o.flee = false; o.t = 0; }
      if (o.flee) { paddle(grid, o, o.tx, o.ty, 0.012); return; }
      const chilly = isCold(o) && !env.wet && env.hour > 8 && env.hour < 15;
      if (tick % 50 === 0 && (chilly || baskWant(grid, rng, o, tick, env))) {          // a tomar sol en la arena mojada más cercana
        let i = -1, bd = 26;
        for (const j of b.wet) { const d = Math.hypot(j % grid.w + 0.5 - o.x, ((j / grid.w) | 0) + 0.5 - o.y); if (d < bd && !coldAt(grid, j % grid.w, (j / grid.w) | 0)) { bd = d; i = j; } }
        if (i >= 0) {
          const [x, y] = tileXY(grid, i), p = seaNear(grid, x + 0.5, y + 0.5, 4);
          if (p) { o.s = 'out'; o.sun = true; o.nap = 0; o.tx = p[0]; o.ty = p[1]; o.nx = x + 0.5; o.ny = y + 0.55; return; }
        }
      }
      if ((o.nap ?? 0) > tick) return;                                     // dormida abajo del agua, quieta
      if (o.nap) {                                                         // sube a respirar; si todavía tiene sueño, vuelve a bajar
        if (bedC(o, !!env.night)) { o.up = tick + 40; o.nap = tick + 300 + Math.floor(rng() * 300); return; }
        o.nap = 0; o.t = 0; o.up = tick + 60; o.want = null;
      }
      if (o.want === 'Graze' && tick % 60 === 0) { if (eatAlgae(grid, sea, 0.05)) fed(o, 0.09); else o.t = 0; }   // ramonea las algas de la costa; si no quedan, busca otra cosa
      if (o.want === 'Hunt' && o.fish) {                                   // persigue una sardina (o una lisa) que pasó cerca
        const f = o.fish;
        if (f.gone) { o.fish = null; o.t = 0; }
        else { o.tx = f.x; o.ty = f.y;
          if (Math.hypot(f.x - o.x, f.y - o.y) < 0.6) {
            const id = FISH_ID[f.sp ?? 0], ok = rng() < 0.35;
            if (ok) { const mf = mealFrac('turtle', id, f.sz ?? 1); die(f, 'tortuga'); fed(o, Math.max(0.15, mf)); burst(f.x, f.y, 'splash'); cs.turtleNews ??= 'Una tortuga marina atrapó un pez'; }
            else f.s = 'flee';
            ate(o, id, ok, 0.2, 'turtle'); o.fish = null; o.t = 0;
          }
        }
      }
      if (paddle(grid, o, o.tx, o.ty, o.want === 'Graze' ? 0.006 : o.want === 'Hunt' ? 0.016 : 0.01) || --o.t <= 0) {   // qué hace ahora: el mismo cerebro que todos
        let fish = null, fd = 3;                                          // un pez chico al alcance
        if ((o.vf ?? 1) < 0.75) for (const c of onesOf(grid, 'pfish')) if (c.k === 'pfish' && !c.gone && c.L === sea.id && (c.sp === 2 || c.sp === 4)) { const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < fd) { fd = d; fish = c; } }
        const want = decide(o, tick, rng, { night: !!env.night, can: ['Graze', 'Rest', 'Sleep', 'Explore', ...(fish ? ['Hunt'] : [])], food: algaeOf(grid, sea) > 0.05 ? 1 : 0, prey: fish ? 1 - fd / 3 : 0, huntBelow: 0.75 });   // algas de la costa y algún pez
        if (want === 'Hunt' && fish) { o.fish = fish; o.tx = fish.x; o.ty = fish.y; o.t = 200; return; }
        const p = waterNear(grid, sea, o.x, o.y, want === 'Explore' ? 10 : want === 'Graze' ? 2 : 0.5, rng);
        if (want === 'Sleep') { o.fish = null; o.nap = tick + 300 + Math.floor(rng() * 300); tally(grid, 'tortugaDuerme'); return; }   // baja y duerme quieta en el fondo
        if (p && !icyAt(grid, p[0], p[1])) { o.tx = p[0]; o.ty = p[1]; }   // al hielo no se mete sola
        o.t = 200 + Math.floor(rng() * 300);
        if (want === 'Rest' || rng() < 0.2) o.up = tick + (want === 'Rest' ? 240 : 60);   // sube a respirar (y a descansar flotando)
      }
      return;
    }
    case 'out': if (paddle(grid, o, o.tx, o.ty, 0.012)) { o.s = 'crawl'; } return;          // nada hasta la orilla
    case 'crawl':                                                        // se arrastra por la arena, despacio
      if (move(o, o.nx, o.ny, 0.005)) { if (o.sun) { o.s = 'bask'; o.t = 600 + Math.floor(rng() * 500); tally(grid, 'tortugaSol'); } else { o.s = 'dig'; o.t = 500 + Math.floor(rng() * 200); } }
      return;
    case 'bask':                                                         // tomando sol; si se nubla del todo o baja el sol, vuelve
      if (--o.t > 0 && !env.wet && env.hour < 17) return;
      { const p = seaNear(grid, o.x, o.y, 8); o.s = 'back'; o.sun = false; o.tx = p?.[0] ?? o.x; o.ty = p?.[1] ?? o.y + 2; }
      return;
    case 'dig':
      if (tick % 40 === 0) burst(o.x, o.y + 0.1, 'dust');
      if (--o.t > 0) return;
      {
        const n = 80 + Math.floor(rng() * 40);
        (cs.turtleNests ??= []).push({ x: o.x, y: o.y + 0.05, n, laid: n, at: tick + NEST_DAYS * DAY, hot: 0.55 });
        o.lastNest = o.nestYear = env.year; o.fat = 0; o.nestAt2 = [Math.round(o.x), Math.round(o.y)]; tally(grid, 'tortugaPone');
        cs.turtleNews = `Una tortuga marina salió del mar y enterró ${n} huevos en la playa`;
        const p = seaNear(grid, o.x, o.y, 8); o.s = 'back'; o.tx = p?.[0] ?? o.x; o.ty = p?.[1] ?? o.y + 2;
      }
      return;
    case 'back': if (move(o, o.tx, o.ty, o.v ?? 0.006)) { o.s = 'swim'; o.v = null; o.t = 0; burst(o.x, o.y, 'splash'); } return;
    default: o.s = 'swim';
  }
}

// Nidos: los desentierran zorros, jabalíes y serpientes; nacen de noche.
function nestStep(w, grid, rng, tick, env, cs) {
  const nests = cs.turtleNests; if (!nests?.length) return null;
  let news = null;
  for (const n of nests) {
    if (n.done) continue;
    if (env.night && w && tick % 100 === 0) {
      for (const e of w.query('Species', 'Position')) {
        const id = w.get(e, 'Species').id;
        if (!RAIDERS.has(id) || w.has(e, 'Livestock') || w.has(e, 'Carcass') || w.get(e, 'Brain')?.asleep) continue;
        const p = w.get(e, 'Position');
        if (Math.hypot(p.x - n.x, p.y - n.y) > 9 || rng() > 0.12 || !smellsNest(w, e, n, true, tick)) continue;   // va, escarba y come ahí (ai/jobs/dig-nest.js)
        break;
      }
    }
    if (!n.done && tick >= n.at && (env.hour >= 20 || env.hour < 4)) {   // nacen todas juntas, de noche
      n.done = true;
      const hot = n.hot ?? 0.5, born = Math.round(n.n * (0.78 + rng() * 0.12 - Math.max(0, hot - 0.75) * 2 - Math.max(0, 0.25 - hot) * 2)); badCount(grid, 'rot', n.n - born);   // la arena muy caliente los cocina, y la empapada los enfría
      if (born <= 0) continue;
      const shown = Math.min(born, 14);
      for (let k = 0; k < shown; k++) {
        const t = newTurtle(grid, n.x + (rng() - 0.5) * 0.8, n.y + (rng() - 0.5) * 0.4, rng() < n.hot ? 'F' : 'M', rng, { young: true, s: 'run', w: born / shown, born: tick });
        grid.critters.push(hatch(t, tick, k));
      }
      news = `De ${n.n} huevos nacieron ${born} tortuguitas en la playa: corren de noche hacia el mar (${n.hot > 0.6 ? 'la arena caliente hizo más hembras que machos' : n.hot < 0.4 ? 'la arena estuvo fresca: hay más machos que hembras' : 'hay machos y hembras por igual'})`;
    }
  }
  if (nests.some(n => n.done)) cs.turtleNests = nests.filter(n => !n.done);
  return news;
}

// ---- una vez por día ----
export function shoreDay(w, grid, rng, list, tick, env, cs) {
  const { year } = env;
  let news = null;
  for (const n of cs.turtleNests ?? []) n.hot = clamp((n.hot ?? 0.5) + (grid.weather === 'clear' ? 0.05 : grid.weather === 'rain' ? -0.12 : -0.03), 0.1, 0.9);   // el sol calienta la arena y la lluvia la enfría: eso decide el sexo
  // tortugas: las que nacieron acá vuelven de grandes a los cuatro años
  {
    const youth = cs.turtleYouth ??= [];
    for (const q of youth) q.n *= 0.9564;                                // en el mar abierto casi todas mueren (siete de cada diez llegan a otro año)
    const adults = list.filter(c => c.k === 'turtle' && !c.young && !c.gone);
    let back = 0;
    for (const q of youth) {
      if (year - q.y < 4) continue;
      let k = q.n * 0.006; q.n *= 0.86;                                  // cada una vuelve cuando le toca
      let n = Math.floor(k) + (rng() < k % 1 ? 1 : 0);
      for (; n > 0 && adults.length + back < turtleRoom(grid); n--) {
        const c = coastOf(grid, beachOf(grid).sea ?? { tiles: [] }).tiles; if (!c.length) break;
        const i = c[Math.floor(rng() * c.length)];
        list.push(newTurtle(grid, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, rng() < 0.6 ? 'F' : 'M', rng, { born: tick - 4 * YEAR })); back++;
      }
    }
    cs.turtleYouth = youth.filter(q => q.n >= 0.5);
    if (back) news = back === 1 ? 'Volvió una tortuga marina que nació en esta playa hace cuatro años' : `Volvieron ${back} tortugas marinas que nacieron en esta playa hace cuatro años`;
  }
  return news;
}
// Las larvas que el mar devuelve: casi todas se las comieron los peces.
function larvaeBack(grid, rng, tick, cs) {
  const L = cs.crabLarvae; if (!Array.isArray(L) || !L.length || tick % 100) return null; let made = 0; const S = (grid.eth ??= {});
  for (const q of L) if (tick >= q[1]) {
    const b = beachOf(grid), src = b.wet.size ? [...b.wet] : b.tiles, grown = onesOf(grid, 'crab').filter(c => c.k === 'crab' && !c.gone && !c.young && c.home != null);
    for (let k = 0; k < q[0] && src.length; k++) {
      if (rng() > 0.3) continue; const i = src[Math.floor(rng() * src.length)], big = grown.find(c => homeDist(grid, c.home, i) < 3.5);   // salió del mar justo en la puerta de uno grande: casi siempre se lo come
      if (big && rng() < 0.7) { fed(big, 0.12); S.cangrejoComeCria = (S.cangrejoComeCria ?? 0) + 1; continue; }
      const kid = newCrab(grid, i, rng, { young: true, born: tick, s: 'pick', t: 60 }), sea = seaNear(grid, kid.x, kid.y, 5); grid.critters.push(sea ? fromSea(kid, tick, sea, made) : kid); made++;
    }
    q[0] = 0;
  }
  if (L.some(q => !q[0])) cs.crabLarvae = L.filter(q => q[0]);
  return made >= 2 ? `Salieron del mar ${made} cangrejitos: son las crías de las cangrejas de la playa` : null;
}
// Cada pocos ticks: nidos y avisos.
export function shoreTick(w, grid, rng, tick, env, cs) {
  let news = nestStep(w, grid, rng, tick, env, cs) ?? larvaeBack(grid, rng, tick, cs);
  if (cs.turtleNews) { news ??= cs.turtleNews; cs.turtleNews = null; }
  return news;
}

// ---- el mundo arranca con algunas (también en partidas viejas) ----
export function initShore(grid, rng, list, tick, env, cs) {
  const b = beachOf(grid);
  if (!b.sea || b.tiles.length < 12) return;
  const adult = () => tick - Math.floor((0.7 + rng() * 1.5) * YEAR);
  const n = Math.min(8, Math.round(crabRoom(grid) * 0.6));               // unos 8 al empezar (Anibal): después crecen o no según lo que vivan
  for (let k = 0; k < n; k++) list.push(newCrab(grid, b.tiles[Math.floor(rng() * b.tiles.length)], rng, { sex: k % 2 ? 'F' : 'M', born: adult() }));
  if (b.tiles.length >= 30) {
    const coast = coastOf(grid, b.sea).tiles, T = Math.max(2, Math.round(turtleRoom(grid) * 0.7));
    for (let k = 0; k < T && coast.length; k++) {
      const i = coast[Math.floor(rng() * coast.length)];
      list.push(newTurtle(grid, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, k % 2 ? 'M' : 'F', rng, { born: tick - Math.floor((4 + rng() * 6) * YEAR), lastNest: env.year - (k === 2 ? 1 : 2) }));
    }
    cs.turtleYouth = [1, 2, 3].map(a => ({ y: env.year - a, n: 40 * Math.pow(0.7, a) }));   // tortugas jóvenes que andan en el mar abierto
  }
}

// Reacciones (cada 10 ticks, desde critters.js): los cangrejos corren a la cueva si alguien se acerca; los zorros los
// cazan de noche. Las tortuguitas que corren por la arena también son presa de los zorros.
export function shoreReact(w, grid, rng, list, tick, env, closest, seen) {
  for (const c of list) {
    if (c.gone) continue;
    if (c.k === 'crab' && crabOut(c) && c.s !== 'home') {
      const ok = o => (o.kind === 'person' || o.kind === 'hunter' || o.kind === 'grazer') && !o.asleep;
      const t = closest(c.x, c.y, 2.4, ok);
      if (t && t.o.kind === 'hunter' && eats(t.o.id, 'crab') && t.d < 1 && env.night && rng() < 0.35) {   // ¡lo agarró un zorro!
        if (fightBack(w, rng, tick, t.o.e, c, {})?.quit) { c.s = 'home'; c.v = 0.06; c.prey = null; continue; }   // le apretó la pinza en el hocico: lo soltó
        if (!pounceOn(w, grid, t.o.e, c.x, c.y, tick, 30)) continue;
        die(c, hunterName(w, t.o.e)); burst(c.x, c.y, 'dust');
        const n = w.get(t.o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.12);
        continue;
      }
      const s = seen(c, 2.4, ok);                                         // solo corre de lo que vio u oyó (el miedoso, antes)
      if (!s) continue;
      scared(c, s.o.x, s.o.y, tick, s.o.id, 0.5);
      c.s = 'home'; c.v = 0.06; c.prey = null;
      say(grid, 'crabrun', tick, 400, c.x, c.y - 0.6, 'Los cangrejos corren de costado a sus cuevas', '#f4d8b0');
    } else if (c.k === 'turtle' && !c.young && (c.s === 'bask' || c.s === 'crawl')) {   // tomando sol o yendo a poner: si ve a alguien que le da miedo, al agua. (Cuando ya está cavando no larga)
      const s = seen(c, 3.2, o => (o.kind === 'person' || o.kind === 'hunter') && !o.asleep);
      if (!s) continue;
      scared(c, s.o.x, s.o.y, tick, s.o.id, 0.5);
      if (c.s === 'crawl' && !c.sun) { c.layNo = tick + Math.round(DAY * (0.6 + rng())); tally(grid, 'tortugaSeArrepiente'); }
      const p = seaNear(grid, c.x, c.y, 8); c.s = 'back'; c.sun = false; c.v = 0.012; c.tx = p?.[0] ?? c.x; c.ty = p?.[1] ?? c.y + 2;
    } else if (c.k === 'turtle' && c.young && c.s === 'run') {
      const t = closest(c.x, c.y, 1, o => o.kind === 'hunter' && !o.asleep && eats(o.id, 'turtle'));
      if (t && rng() < 0.3 && pounceOn(w, grid, t.o.e, c.x, c.y, tick, 12)) { hatchlingLost(grid, c, hunterName(w, t.o.e)); const n = w.get(t.o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.05); }
    }
  }
}

export const CRAB_DOING = { mend: 'arreglando su cueva: saca la arena que se cayó y aprieta las paredes', wave: 'saludando con la pinza grande al lado de su cueva: llama a las cangrejas y corre a los rivales', hole: 'escondido en su cueva de la arena', home: 'corriendo de costado a su cueva', pick: 'escarbando la arena mojada: come las algas que trae el mar', walk: 'caminando de costado por la orilla', dip: 'metido en el agua bajita: moja las branquias y raspa algas del fondo', eat: 'comiendo carroña', chase: '¡persiguiendo una tortuguita!' };
export function shoreInfo(grid, c) {
  if (c.k === 'crab') return `<strong>${c.young ? 'Cangrejito' : 'Cangrejo'}</strong>En la playa · ${c.home == null ? (c.s === 'pick' ? 'cavando una cueva nueva' : c.washed ? 'sin cueva, se la rompió el agua: busca dónde cavar otra' : 'sin cueva: busca dónde cavar otra') : (c.s === 'chase' && c.prey?.k === 'crab' ? '¡persiguiendo a un cangrejito para comérselo!' : CRAB_DOING[c.s]) ?? 'en la playa'} · Sale al atardecer y de noche; al mediodía se esconde del sol. Come algas que trae el mar, carroña, alguna tortuguita y a los cangrejitos que se descuidan. Cada grande defiende su pedazo de playa. Cada tanto se mete al agua bajita para mojarse las branquias. Lo cazan los zorros, las águilas, los pulpos y las nutrias marinas. Una vez por año las hembras sueltan sus huevos en el mar`;
  if (c.k === 'turtle' && c.young) return `<strong>Tortuguita</strong>Recién nacida · ¡corriendo hacia el mar! · Nacen de noche y van hacia el brillo del agua. Los cangrejos, los zorros y las águilas se comen muchas; las que llegan pasan años en el mar abierto y pocas vuelven, ya grandes, a esta misma playa`;
  if (c.k === 'turtle') {
    const doing = { bask: 'tomando sol en la arena', swim: (c.up ?? 0) > (grid.tickNow ?? 0) ? 'asomando la cabeza para respirar' : (c.nap ?? 0) > (grid.tickNow ?? 0) ? 'durmiendo quieta bajo el agua' : 'nadando despacio cerca de la costa', out: c.sun ? 'nadando hacia la playa para tomar sol' : 'nadando hacia la playa para poner sus huevos', crawl: c.sun ? 'arrastrándose por la arena para tomar sol' : 'arrastrándose por la arena, buscando dónde cavar', dig: 'cavando el nido con las aletas de atrás y poniendo los huevos', back: 'volviendo al mar después de poner' }[c.s] ?? 'nadando';
    return `<strong>Tortuga marina</strong>En el mar · ${c.flee ? warmOf(c) < NUMB ? 'dura de frío, flotando a la deriva' : 'escapando del agua helada' : doing}${freezing(c) ? ' · Se está helando: si no llega a agua templada, se muere' : isCold(c) ? ' · Tiene frío: nada lento' : ''} · Come algas y peces chicos (sardinas y lisas); vive muchos años. De noche, las hembras salen a enterrar unos 100 huevos en la playa (no todos los años). Los tiburones grandes a veces las cazan`;
  }
  return null;
}
