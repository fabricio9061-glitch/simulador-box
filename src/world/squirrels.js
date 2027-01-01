// La ardilla roja: vive en los árboles y guarda para después (la pidió el dueño el 31 dic y dijo «empieza» el 1 ene).
// Cómo es la de verdad (Sciurus vulgaris; en.wikipedia.org/wiki/Red_squirrel, pmc.ncbi.nlm.nih.gov/articles/PMC3827212), y qué se tomó de ahí:
// · Va de copa en copa: corre por la rama hasta la punta y salta a la del árbol de al lado. Si no llega, baja de cabeza por el tronco y cruza a los saltos,
//   parándose cada tanto a mirar. Sale con el sol y duerme de noche.
// · Arma una bola de ramitas con musgo adentro en una horqueta alta. La lleva de a una en la boca. Ahí duerme y ahí nacen las crías.
// · Come semillas de pino, bellotas, nueces, frutas, hongos y, si no hay otra cosa, brotes.
// · Con la panza llena entierra de a una, lejos del árbol de donde la sacó y lejos de las otras. Se acuerda de dónde, pero se olvida de algunas: de esas
//   nacen árboles. Los hongos no los entierra: los cuelga de una rama para que se sequen.
// · Las demás miran dónde entierra y van a robarle. Si se siente mirada, hace como que la entierra y se la lleva en la boca a otro lado.
// · Vive sola. El macho corre a la hembra de árbol en árbol, y ella decide. Nacen dos o tres, ciegas; salen del nido a las seis semanas.
// · Si algo la asusta sube al tronco más cercano y se pega del otro lado. Ya arriba, le grita y le mueve la cola.
// Cada bocado sale de algo que está ahí y se gasta: la fruta, el hongo, o lo que da un árbol por día (browseTree, el mismo que usan los monos).
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY as DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { burst, floatText } from '../core/fx.js';
import { YEAR, phaseOf } from '../core/calendar.js?v=897';
import { coldAt } from './frost.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { lineDry, groundVia } from './ground-path.js';
import { treads } from './ford.js';
import { bornAt, goingHome, homeward } from './habitat.js';
import { die, mindOfC, notices, scared } from './critter-mind.js';
import { accepts, farFor, inMood, ownHours } from '../ai/own-hours.js?v=897';
import { hunterName } from './critters.js';
import { branchy, perchFit } from './boughs.js';
import { browseTree, trunkAt } from './monkeys.js';
import { treeAt, growFrom } from './trees.js';
import { pounceOn } from './bite.js';
import { findFruit, pickings, biteFruit, fruitName } from '../ai/forage.js';
import { decide } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { shunned } from '../ai/fight.js';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { remember } from '../ai/mind.js';
import { ate } from '../ai/diet.js';
import { eats } from '../data/foodweb.js';
import { startPairs } from './start-count.js';

const GROUND = 0, CLIMB = 1, BOUGH = 2, LEAP = 3, SPEED = [0.055, 0.045, 0.05, 0.15], HURRY = [0.1, 0.09, 0.08, 0.18];
const CARRY = 1.4 * DAY, NURSE = 1.9 * DAY, LEAVE = 3.6 * DAY, AGAIN = 4.6 * DAY;   // preñez, hasta cuándo no sale del nido, cuándo se va, y cuánto pasa entre camadas
export const LOADS = 6, HALF = 3;                                         // viajes de ramitas que lleva el nido, y desde cuándo ya se puede dormir adentro
const KEEPS = 11 * DAY, MOUND = DAY, DRIED = 0.6 * DAY, HANG = 9 * DAY;   // cuánto aguanta una semilla enterrada, cuánto se ve la tierra removida, en cuánto se seca un hongo y cuánto dura
// Lo que lleva en la boca: [cuánto la llena, qué come (foodweb.js), cómo se llama, ¿se entierra?, el árbol que nace (PLANTED, trees.js)]
const ITEM = {
  walnut: [0.17, 'frutos', 'una nuez', true, 8], oak: [0.12, 'semillas', 'una bellota', true, 1], pine: [0.12, 'semillas', 'una piña', true, 3], birch: [0.06, 'semillas', 'semillas de abedul', true, 2],
  shroom: [0.1, 'hongos', 'un hongo', false, 0], fruit: [0.08, 'frutos', 'fruta', false, 0], bud: [0.045, 'hojas', 'unos brotes', false, 0],
};
const SEED = ['walnut', 'oak', 'pine', 'birch'];
// Cuánto da cada árbol en cada cuarto del año: lo más, en el tercero, cuando maduran bellotas y piñas.
const MAST = { oak: [0.3, 0.35, 1, 0.5], birch: [0.25, 0.8, 1, 0.3], pine: [0.55, 0.65, 1, 0.8] }, STOCK = [0.3, 0.5, 1, 0.55];

export const newSquirrel = (sex, x, y, rng, extra = {}) => being({ k: 'squirrel', x, y, z: 0, s: 'sit', t: 20, face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, sz: 0.92 + rng() * 0.16, coat: Math.min(2, Math.floor(rng() ** 1.5 * 3)), tag: 1 + Math.floor(rng() * 1e9), home: null, on: -1, tx: x, ty: y, hoard: [], spied: [], ...extra });
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const others = (grid, o) => onesOf(grid, 'squirrel').filter(c => c !== o && c.k === 'squirrel' && !c.gone);
const firm = (grid, i) => i >= 0 && branchy(grid, i) && !grid.fire?.[i];
const soil = (grid, i) => i >= 0 && grid.passable(i % grid.w, (i / grid.w) | 0, false) && !grid.built[i] && !grid.tree[i] && !grid.blocked?.[i] && !grid.farm?.[i] && !grid.road?.[i] && !grid.lakeWet?.[i] && !grid.brook?.[i] && !grid.rocky?.[i] && !grid.ore?.[i] && !grid.bush?.[i];
const aloftT = o => o.on >= 0 && (o.z ?? 0) > 0.3;
export const tucked = o => o.s === 'drey' || o.s === 'pup';

// ---- los lugares de un árbol ----
// La rama de un lado o del otro: [x, y, altura]. y es el pie del tronco: la altura va aparte.
function seat(grid, i, side) { const [x, y] = trunkAt(grid, i), [z, near] = perchFit(grid, i); return [x + side * near * 0.6, y, z]; }
export function dreySpot(grid, i) { const [x, y] = trunkAt(grid, i), [z] = perchFit(grid, i); return [x + (i % 2 ? 0.16 : -0.16), y, z + 0.02]; }
// Por dónde se baja al suelo: adelante del tronco, o por un costado. null: está encerrado entre otros árboles.
function foot(grid, i) {
  const [x, y] = trunkAt(grid, i); for (const [a, b] of [[0, 0.3], [-0.75, 0.05], [0.75, 0.05], [-0.6, 0.35], [0.6, 0.35]]) if (soil(grid, tileOf(grid, x + a, y + b))) return [x + a, y + b];
  return null;
}
// De copa en copa: los árboles que tiene a un salto.
function beside(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0, [ax, ay] = trunkAt(grid, i), L = [];
  for (let b = -2; b <= 2; b++) for (let a = -3; a <= 3; a++) { if (!(a || b) || !grid.inside(x + a, y + b)) continue; const j = i + a + b * grid.w; if (!firm(grid, j)) continue; const [jx, jy] = trunkAt(grid, j), d = Math.hypot(jx - ax, (jy - ay) * 1.15); if (d < 2.9) L.push([j, d]); }
  return L;
}
// El camino por las copas de i hasta el que cumpla ok (o el que quede más cerca de goal). Devuelve los árboles, sin el primero; null si no hay.
function canopy(grid, i, goal, most = 260) {
  if (i === goal) return [];
  const gx = goal % grid.w, gy = (goal / grid.w) | 0, H = j => Math.hypot(j % grid.w - gx, ((j / grid.w) | 0) - gy), came = new Map([[i, -1]]), cost = new Map([[i, 0]]), open = [[H(i), i]]; let n = 0;
  while (open.length && n++ < most) {
    let k = 0; for (let q = 1; q < open.length; q++) if (open[q][0] < open[k][0]) k = q;
    const [, at] = open.splice(k, 1)[0]; if (at === goal) { const way = []; for (let c = at; c !== i; c = came.get(c)) way.unshift(c); return way; }
    for (const [j, d] of beside(grid, at)) { const g = cost.get(at) + d + 0.4; if (g < (cost.get(j) ?? 1e9)) { cost.set(j, g); came.set(j, at); open.push([g + H(j), j]); } }
  }
  return null;
}
// El árbol de esa copa corrida que queda más cerca de (x, y).
function nearestAbove(grid, i, x, y) {
  let at = i, bd = 1e9; const d0 = j => { const p = trunkAt(grid, j); return Math.hypot(p[0] - x, p[1] - y); }; bd = d0(i); const way = [], was = new Set([i]);
  for (let k = 0; k < 14; k++) { let best = -1, b = bd; for (const [j] of beside(grid, at)) if (!was.has(j) && d0(j) < b - 0.3) { b = d0(j); best = j; } if (best < 0) break; at = best; bd = b; was.add(at); way.push(at); }
  return way;
}

// ---- moverse ----
const sideOn = (grid, o) => (o.on >= 0 && o.x < trunkAt(grid, o.on)[0] ? -1 : 1);
const hug = (grid, i, side) => trunkAt(grid, i)[0] + side * 0.13;         // pegada al tronco, de un lado
function legsAcross(grid, L, from, x0, way) {                             // salta de uno al otro
  let at = from, x = x0;
  for (const j of way) {
    const a = trunkAt(grid, at), b = trunkAt(grid, j), s = b[0] >= a[0] ? 1 : -1, out = seat(grid, at, s), land = seat(grid, j, -s);
    if (Math.abs(out[0] - x) > 0.05) L.push([...out, BOUGH, at]); L.push([...land, LEAP, j]); at = j; x = land[0];
  }
  return [at, x];
}
function legsDown(grid, L, i, side) { const f = foot(grid, i); if (!f) return null; const z = seat(grid, i, side)[2], y = trunkAt(grid, i)[1]; L.push([hug(grid, i, side), y, z, BOUGH, i], [hug(grid, i, side), y, 0, CLIMB, i], [f[0], f[1], 0, GROUND, -1, 1]); return f; }
function legsUp(grid, L, i, side) { const y = trunkAt(grid, i)[1], s = seat(grid, i, side); L.push([hug(grid, i, side), y, 0, GROUND, -1, 1], [hug(grid, i, side), y, s[2], CLIMB, i], [...s, BOUGH, i]); }
function groundLegs(grid, L, x0, y0, x1, y1, max = 1800, o = null) { const w = groundVia(grid, x0, y0, x1, y1, max, o); if (!w) return false; for (const p of w) L.push([p[0], p[1], 0, GROUND, -1]); L.push([x1, y1, 0, GROUND, -1]); return true; }
// Si quedó a mitad del tronco, primero termina de subir: nunca va por el aire de ahí a una rama.
function rise(grid, L, o) { const [x, y] = trunkAt(grid, o.on), z = perchFit(grid, o.on)[0]; if (o.z < z - 0.08 && Math.abs(o.x - x) < 0.25) L.push([hug(grid, o.on, sideOn(grid, o)), y, z, CLIMB, o.on]); }
const start = (o, L, next, run) => { if (!L.length) return false; o.s = 'go'; o.via = L; o.next = next; o.fast = !!run; o.t = 2400; o.wait = 0; o.lp = null; o.hug = false; o.act = null; return true; };
// A una rama del árbol i. Por las copas si se puede; si no, por el suelo.
function goTree(grid, o, i, next, { side = 0, run = false, near = 99 } = {}) {
  if (!firm(grid, i)) return false;
  const L = []; side ||= i % 2 ? 1 : -1;
  if (aloftT(o)) {
    rise(grid, L, o); if (o.on === i) { L.push([...seat(grid, i, side), BOUGH, i]); return start(o, L, next, run); }
    const way = canopy(grid, o.on, i); if (way && way.length <= near) { const [at] = legsAcross(grid, L, o.on, o.x, way); L.push([...seat(grid, at, side), BOUGH, at]); return start(o, L, next, run); }
    const f = legsDown(grid, L, o.on, sideOn(grid, o)), g = foot(grid, i); if (!f || !g || !groundLegs(grid, L, f[0], f[1], g[0], g[1], 1800, o)) return false;
  } else { const g = foot(grid, i); if (!g || !groundLegs(grid, L, o.x, o.y, g[0], g[1], run ? 400 : 1800, o)) return false; }
  legsUp(grid, L, i, side); return start(o, L, next, run);
}
// A un punto del suelo: se acerca por arriba todo lo que puede y recién ahí baja.
function goSpot(grid, o, x, y, next, run = false) {
  const L = []; let x0 = o.x, y0 = o.y;
  if (aloftT(o)) {
    rise(grid, L, o); const way = nearestAbove(grid, o.on, x, y); while (way.length && !foot(grid, way[way.length - 1])) way.pop();
    const [at, ax] = legsAcross(grid, L, o.on, o.x, way), f = legsDown(grid, L, at, ax < trunkAt(grid, at)[0] ? -1 : 1); if (!f) return false; [x0, y0] = f;
  }
  return groundLegs(grid, L, x0, y0, x, y, 1800, o) && start(o, L, next, run);
}
const halt = (o, t = 20) => { o.s = 'sit'; o.t = t; o.next = null; o.via = null; o.wait = 0; o.lp = null; o.hug = o.climb = false; o.mode = 0; o.fast = false; o.tx = o.x; o.ty = o.y; };
// Un paso por el tramo que toca. true: llegó al final; 'wall': no se puede pasar.
function advance(grid, rng, o) {
  const p = o.via?.[0]; if (!p) return true;
  const mode = o.mode = p[3], v = (o.fast ? HURRY : SPEED)[mode] * (o.sk ?? 1) * (o.got && mode !== LEAP ? 0.9 : 1) * (0.7 + 0.3 * (o.sz ?? 1));
  o.tx = p[0]; o.ty = p[1]; o.climb = mode !== GROUND || !!p[5];              // climb: solid.js no lo corre, está contra el tronco a propósito
  if (mode === GROUND) {                                                   // a los saltos, y cada tanto se para a mirar
    if (o.wait > 0) { o.wait--; return false; }
    if (!o.fast && rng() < 0.022) { o.wait = 7 + Math.floor(rng() * 18); return false; }
    o.z = 0;
  }
  const dx = p[0] - o.x, dy = p[1] - o.y, dz = p[2] - o.z, d = Math.hypot(dx, dy, dz);
  if (mode === LEAP) {
    const A = o.lp ??= [o.x, o.y, o.z, 0]; if (!firm(grid, p[4])) { o.via = null; return 'fall'; }
    const all = Math.hypot(p[0] - A[0], p[1] - A[1], p[2] - A[2]), N = Math.max(6, Math.round(all / v)), u = Math.min(1, ++A[3] / N), up = 0.12 + all * 0.13;
    o.x = A[0] + (p[0] - A[0]) * u; o.y = A[1] + (p[1] - A[1]) * u; o.z = A[2] + (p[2] - A[2]) * u + Math.sin(u * Math.PI) * up;
    o.face = p[0] >= A[0] ? 1 : -1; o.pitch = clamp(-Math.cos(u * Math.PI) * 0.75 + (p[1] - p[2] - A[1] + A[2]) / all * 0.5, -1, 1);
    if (u < 1) return false; o.lp = null; o.on = p[4];
  } else {
    if (d > v) {
      const nx = o.x + dx / d * v, ny = o.y + dy / d * v;
      if (mode === GROUND && o.on < 0 && !treads(grid, o, nx, ny) && grid.passable(Math.floor(o.x), Math.floor(o.y), false) && !p[5]) { o.via = null; return 'wall'; }
      o.x = nx; o.y = ny; o.z += dz / d * v;
      if (mode === CLIMB) { const left = o.x < trunkAt(grid, p[4])[0]; o.down = dz < 0; o.face = left === o.down ? -1 : 1; } else if (Math.abs(dx) > d * 0.15) o.face = dx > 0 ? 1 : -1;
      return false;
    }
    o.x = p[0]; o.y = p[1]; o.z = p[2]; o.on = p[4];
  }
  o.via.shift(); if (o.via.length) return false; o.via = null; return true;
}

// ---- qué hay para comer ----
const kindOf = (grid, i) => treeAt(grid, i)?.[0];
const spent = (grid, i, tick) => (grid.browse?.day === Math.floor(tick / DAY) ? grid.browse.m.get(i) ?? 0 : 0) > 0.36;
// Las opciones que ve o recuerda, con lo que vale cada una. store: busca algo para guardar.
function options(grid, o, tick, rng, store = false) {
  const q = phaseOf(tick), hunger = 1 - (o.vf ?? 1), r = Math.round(7 + hunger * 7), out = [], add = (v, d, e) => out.push([v / (2.5 + d), e]), x = Math.floor(o.x), y = Math.floor(o.y - 0.5);
  const off = o.skip && tick < o.skip[1] ? o.skip[0] : -1;
  for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) {
    if (!grid.inside(x + a, y + b)) continue; const i = (y + b) * grid.w + x + a; if (!grid.tree[i] || i === off || !firm(grid, i)) continue;
    const k = kindOf(grid, i), d = Math.hypot(a, b), m = MAST[k]?.[q] ?? 0;
    if (m && !spent(grid, i, tick)) add(ITEM[k][0] * m * (0.8 + rng() * 0.4), d, { t: 'tree', i, k });
    else if (!store && !spent(grid, i, tick)) add(0.018 + (q ? 0 : 0.012), d, { t: 'tree', i, k: 'bud' });
  }
  const f = findFruit(grid, 'squirrel', o, o.x, o.y, r + 2, tick);
  if (f >= 0 && f !== off) { const P = pickings(grid, 'squirrel', f), k = P.item === 'walnut' ? 'walnut' : P.item === 'shroom' ? 'shroom' : 'fruit'; if (!store || k !== 'fruit') add(ITEM[k][0] * 1.3, Math.hypot(f % grid.w + 0.5 - o.x, ((f / grid.w) | 0) + 0.5 - o.y), { t: 'plant', i: f, k, high: P.high }); }
  if (!store) {
    for (const own of [1, 0]) for (const n of (own ? o.hoard : o.spied) ?? []) { const d = Math.hypot(n[0] - o.x, n[1] - o.y); if (d < 26) add(ITEM[SEED[n[2]]][0] * (own ? 1 : 0.8 + mindOfC(o).bold * 0.5) * (STOCK[q] > 0.9 ? 0.35 : 1), d, { t: 'dug', n, k: SEED[n[2]] }); }
    for (const h of grid.hungFungi ?? []) if (tick - h.at > DRIED && h.i !== off) { const d = Math.hypot(h.x - o.x, h.y - o.y); if (d < 18) add(0.1 * (h.by === o.tag ? 1 : 0.7), d, { t: 'hung', h, i: h.i, k: 'shroom' }); }
  }
  return out.sort((a, b) => b[0] - a[0]).slice(0, 4).map(e => e[1]);
}
function plantFoot(grid, i) {                                              // dónde se para para agarrar lo que está en el suelo
  const x = i % grid.w + 0.5, y = ((i / grid.w) | 0); for (const [a, b] of [[0, 1.12], [-0.6, 0.9], [0.6, 0.9], [0, 0.6]]) if (soil(grid, tileOf(grid, x + a, y + b)) || (!grid.tree[i] && !grid.bush[i] && b < 1 && grid.passable(Math.floor(x + a), Math.floor(y + b), false))) return [x + a, y + b];
  return null;
}
function seek(grid, rng, o, tick, goal) {
  for (const e of options(grid, o, tick, rng, goal === 'store')) {
    let ok = false;
    if (e.t === 'tree' || e.high) ok = goTree(grid, o, e.i, 'pick');
    else if (e.t === 'plant') { const p = plantFoot(grid, e.i); ok = !!p && goSpot(grid, o, p[0], p[1], 'pick'); }
    else if (e.t === 'dug') ok = goSpot(grid, o, e.n[0], e.n[1], 'unearth');
    else if (e.t === 'hung') ok = goTree(grid, o, e.i, 'pick', { side: e.h.x < trunkAt(grid, e.i)[0] ? -1 : 1 });
    if (ok) { o.goal = { ...e, want: goal }; o.site = e.t === 'dug' ? e.n.slice() : e.i; o.act = goal === 'store' ? 'store' : e.t; return true; }
    if (e.i >= 0) o.skip = [e.i, tick + 600];
  }
  return false;
}
function take(grid, o, tick) {                                            // lo arranca, lo junta o lo descuelga. Sale de ahí de verdad
  const g = o.goal; if (!g) return null; let k = null;
  if (g.t === 'tree') { if (firm(grid, g.i) && o.on === g.i && browseTree(grid, g.i, tick)) k = g.k; }
  else if (g.t === 'plant') { const P = pickings(grid, 'squirrel', g.i); if (P && biteFruit(grid, 'squirrel', g.i)) { k = P.item === 'walnut' ? 'walnut' : P.item === 'shroom' ? 'shroom' : 'fruit'; o.fruitName = k === 'fruit' ? fruitName(P.item) : null; } }
  else if (g.t === 'hung') { const L = grid.hungFungi ?? [], q = L.indexOf(g.h); if (q >= 0) { L.splice(q, 1); k = 'shroom'; tallyMove(grid, g.h.by === o.tag ? 'ardillaHongoSeco' : 'ardillaRobaHongo'); } }
  if (!k) o.skip = [g.i, tick + 900]; return k;
}

// ---- guardar ----
// Dónde enterrarla: lejos del árbol (más lejos cuanto más vale) y de las otras que ya enterró.
function burySpot(grid, rng, o, k) {
  const far = k === 'walnut' ? 9 : 6.5, x0 = o.goal?.i >= 0 ? o.goal.i % grid.w + 0.5 : o.x, y0 = o.goal?.i >= 0 ? ((o.goal.i / grid.w) | 0) + 0.5 : o.y; let best = null, bs = -1e9;
  for (let n = 0; n < 18; n++) {
    const a = rng() * 6.283, d = 2.6 + rng() * (far - 2), x = x0 + Math.cos(a) * d, y = y0 + Math.sin(a) * d, i = tileOf(grid, x, y); if (!soil(grid, i) || coldAt(grid, x, y) && rng() < 0.5) continue;
    let near = 9; for (const h of o.hoard ?? []) near = Math.min(near, Math.hypot(h[0] - x, h[1] - y)); if (near < 0.9) continue;
    const s = Math.min(near, 3) + rng() * 2 - Math.hypot(x - o.x, y - o.y) * 0.12; if (s > bs) { bs = s; best = [x, y]; }
  }
  return best;
}
const watchers = (grid, o) => others(grid, o).filter(c => !tucked(c) && c.s !== 'sleep' && c.mom !== o && Math.hypot(c.x - o.x, c.y - o.y) < 6);
function toBury(grid, rng, o) { for (let n = 0; n < 3; n++) { const p = burySpot(grid, rng, o, o.got); if (p && goSpot(grid, o, p[0], p[1], 'bury')) { o.act = 'bury'; return true; } } return false; }
function toHang(grid, o) {                                                 // el hongo va a una rama
  const at = aloftT(o) ? o.on : nearTree(grid, o.x, o.y, 9); return at >= 0 && goTree(grid, o, at, 'hang', { side: (grid.hungFungi ?? []).some(h => h.i === at && h.x < trunkAt(grid, at)[0]) ? 1 : -1 }) && !!(o.act = 'hang');
}
function bury(w, grid, rng, o, tick) {
  const seen = watchers(grid, o), entry = [Math.round(o.x * 100) / 100, Math.round(o.y * 100) / 100, SEED.indexOf(o.got), tick];
  for (const c of seen) if (notices(w, c, { x: o.x, y: o.y, id: 'squirrel', e: o.e }, Math.hypot(c.x - o.x, c.y - o.y), false)) { (c.spied ??= []).push(entry.slice()); if (c.spied.length > 8) c.spied.shift(); }
  if (o.fake) { o.fake = false; o.faked = (o.faked ?? 0) + 1; tallyMove(grid, 'ardillaEngana'); if (o.handy) tallyMove(grid, 'ardillaEnganaTuya'); if (!toBury(grid, rng, o)) halt(o, 20); return; }
  (grid.nutCaches ??= []).push({ x: entry[0], y: entry[1], k: entry[2], by: o.tag, at: tick, ...(o.handy ? { h: 1 } : {}) }); (o.hoard ??= []).push(entry); tallyMove(grid, 'ardillaEntierra');
  o.got = null; o.faked = 0; halt(o, 20 + Math.floor(rng() * 30));
}
function unearth(grid, rng, o, tick) {
  const N = o.goal?.n, L = grid.nutCaches ?? []; let q = -1, bd = 0.5; for (let k = 0; k < L.length; k++) { const d = Math.hypot(L[k].x - o.x, L[k].y - o.y); if (d < bd) { bd = d; q = k; } }
  const mine = N && o.hoard?.some(n => n[0] === N[0] && n[1] === N[1]); for (const k of ['hoard', 'spied']) if (o[k] && N) o[k] = o[k].filter(n => n[0] !== N[0] || n[1] !== N[1]);
  if (q < 0) { tallyMove(grid, mine ? 'ardillaYaNoEsta' : 'ardillaNadaAhi'); if (mine) o.robbed = Math.min(6, (o.robbed ?? 0) + 1); o.goal = null; o.miss = tick; halt(o, 30); return; }   // se la robaron, o nunca estuvo
  const n = L.splice(q, 1)[0]; o.got = SEED[n.k]; tallyMove(grid, n.by === o.tag ? 'ardillaDesentierra' : 'ardillaRoba'); o.loot = n.by !== o.tag; burst(o.x, o.y, 'soil', rng); toEat(grid, rng, o);
}
function toEat(grid, rng, o) {                                            // en el suelo no se queda tranquila: muchas veces sube a comer
  const up = !aloftT(o) && rng() < 0.35 + mindOfC(o).nervous * 0.6 ? nearTree(grid, o.x, o.y, 4) : -1;
  if (up >= 0 && goTree(grid, o, up, 'eat')) { o.act = 'eat'; return; } halt(o); o.s = 'eat'; o.t = o.got === 'bud' ? 50 : 90;
}
function nearTree(grid, x, y, r, foe = null) {
  let best = -1, bd = 1e9; const X = Math.floor(x), Y = Math.floor(y), R = Math.ceil(r);
  for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { if (!grid.inside(X + a, Y + b)) continue; const i = (Y + b) * grid.w + X + a; if (!grid.tree[i] || !firm(grid, i) || !foot(grid, i)) continue; const t = trunkAt(grid, i), d = Math.hypot(t[0] - x, t[1] - y); if (d > r) continue; const s = d - (foe ? Math.hypot(t[0] - foe.x, t[1] - foe.y) * 0.6 : 0); if (s < bd) { bd = s; best = i; } }
  return best;
}

// ---- el nido ----
const taken = (grid, o, i) => (grid.critters ?? []).some(c => c !== o && c.home === i && !c.gone && c.mom !== o && o.mom !== c) || (grid.bareNests ?? []).some(n => n.i === i);
function findHome(grid, rng, o) {
  const x = Math.floor(o.x), y = Math.floor(o.y), all = others(grid, o); let best = -1, bs = -1e9;
  for (let n = 0; n < 70; n++) {
    const a = Math.round((rng() - 0.5) * 24), b = Math.round((rng() - 0.5) * 24); if (!grid.inside(x + a, y + b)) continue; const i = (y + b) * grid.w + x + a;
    if (!grid.tree[i] || !firm(grid, i) || taken(grid, o, i)) continue;
    const k = kindOf(grid, i), close = all.some(c => c.home >= 0 && c.home != null && Math.hypot(c.home % grid.w - x - a, ((c.home / grid.w) | 0) - y - b) < 4);
    const s = (k === 'oak' || k === 'pine' ? 3 : k === 'birch' ? 1.5 : 0) + Math.min(5, beside(grid, i).length) * 0.8 - Math.hypot(a, b) * 0.22 - (close ? 3 : 0) + rng(); if (s > bs) { bs = s; best = i; }
  }
  return best;
}
const housed = o => o.home != null && o.home >= 0 && (o.drey ?? 0) >= HALF;
const inDrey = (grid, o) => { const p = dreySpot(grid, o.home); return Math.hypot(p[0] - o.x, p[1] - o.y) < 0.1 && Math.abs(p[2] - o.z) < 0.15; };
function goDrey(grid, o, run = false, next = 'drey') { if (!(o.home >= 0) || !goTree(grid, o, o.home, next, { side: o.home % 2 ? 1 : -1, run })) return false; o.via.push([...dreySpot(grid, o.home), BOUGH, o.home]); return true; }
function fetchTwig(grid, rng, o) {                                       // una ramita de un árbol de al lado; al final, musgo para forrarlo
  const L = beside(grid, o.home).filter(q => foot(grid, q[0]) || aloftT(o)), i = L.length ? L[Math.floor(rng() * L.length)][0] : o.home; if (!goTree(grid, o, i, 'twig')) return false; o.act = 'twig'; return true;
}

// ---- pareja y crías ----
const ready = (o, tick) => !o.young && !o.mom && tick - (o.bredAt ?? -1e9) > AGAIN && (o.vf ?? 0) > 0.45 && (o.cond ?? o.vf ?? 0) > 0.58 && inMood(o, tick, 0.55) && !breedBlockC(o);
// Para criar, la hembra necesita un pedazo de bosque propio: si otra más vieja ya tiene su nido cerca, espera o se muda (Wauters y Dhondt, 1992).
const apart = (grid, a, b) => Math.hypot(a.home % grid.w - b.home % grid.w, ((a.home / grid.w) | 0) - ((b.home / grid.w) | 0));
const ownWood = (grid, f) => !others(grid, f).some(c => c.sex === 'F' && !c.mom && !c.young && housed(c) && (c.born ?? 0) < (f.born ?? 0) && apart(grid, c, f) < 11);
const willing = (grid, f, tick) => f.sex === 'F' && f.preg == null && !f.kids && housed(f) && ownWood(grid, f) && tick > (f.noT ?? 0) && ready(f, tick);
function findBride(grid, o, tick) {
  let best = null, bd = 1e9; for (const f of others(grid, o)) if (willing(grid, f, tick) && o.no !== f.e && f.s !== 'sleep' && f.s !== 'pup') { const r = Math.hypot(f.x - o.x, f.y - o.y), d = farFor(o, f, r); if (r < 60 && d < bd) { bd = d; best = f; } }
  if (!best) o.no = null; return best;
}
// La persecución: ella salta a otro árbol y él va atrás, varias veces. Recién después se deja alcanzar, o no.
function suit(grid, rng, o, tick) {
  const f = o.bride; if (!f || f.gone || !willing(grid, f, tick) || f.s === 'drey' && !aloftT(o)) { o.bride = null; halt(o, 40); return; }
  const rival = others(grid, o).find(c => c.bride === f && c.sex === 'M' && Math.hypot(c.x - o.x, c.y - o.y) < 2.5);
  if (rival && (rival.sz ?? 1) + mindOfC(rival).bold * 0.3 > (o.sz ?? 1) + mindOfC(o).bold * 0.3) { o.bride = null; o.no = f.e; tallyMove(grid, 'ardillaRival'); const away = aloftT(o) ? beside(grid, o.on) : []; if (!away.length || !goTree(grid, o, away[Math.floor(rng() * away.length)][0], 'sit', { run: true })) halt(o, 60); return; }
  if (f.on !== o.on || !aloftT(o)) { if (!(f.on >= 0) || !goTree(grid, o, f.on, 'suit', { run: true, side: sideOn(grid, f) * -1 })) { o.bride = null; halt(o, 60); } else o.act = 'suit'; return; }
  f.woo = (f.woo ?? 0) + 1;
  if (f.woo < 4) { const L = beside(grid, f.on).filter(q => q[0] !== o.on); if (L.length && goTree(grid, f, L[Math.floor(rng() * L.length)][0], 'sit', { run: true })) { f.act = 'tease'; halt(o, 22); o.s = 'sit'; o.next = 'suit'; return; } }
  f.woo = 0;
  if (accepts(f, o, tick, f.bredAt ?? f.born)) { halt(f, 150); halt(o, 150); f.s = o.s = 'court'; f.t = o.t = 150; f.bride = o; f.face = o.x >= f.x ? 1 : -1; o.face = -f.face; } else { f.noT = tick + 700; o.no = f.e; o.bride = null; f.s = 'scold'; f.t = 60; floatText(f.x, f.y - f.z, '¡Chuc, chuc, chuc!'); halt(o, 40); }
}
function courtStep(grid, rng, o, tick) {
  const f = o.bride; if (!f || f.gone || f.s !== 'court') { o.bride = null; halt(o, 30); return; } if (--o.t > 0) return;
  if (o.sex === 'M') { o.bredAt = tick; f.bredAt = tick; f.mate = o; f.preg = tick; tallyMove(grid, 'ardillaPareja'); f.bride = null; halt(f, 30); o.bride = null; halt(o, 40); }
}
onBirth('squirrel', (grid, rng, f, tick, k, n) => {
  const par = [f, f.mate && !f.mate.gone ? f.mate : null].map(p => (p?.mi ? { e: p.e, mi: p.mi, gen: p.gen ?? 0 } : null)).filter(Boolean), pa = f.mate && !f.mate.gone ? f.mate : f;
  const c = newSquirrel(rng() < 0.5 ? 'M' : 'F', f.x + (k - (n - 1) / 2) * 0.06, f.y + 0.004, rng, { z: f.z, on: f.home, home: f.home, sz: 0.3, young: true, mom: f, born: tick, vf: 0.8, s: 'pup', slot: k, coat: (rng() < 0.5 ? f : pa).coat ?? 0, ...(f.handy ? { handy: true } : {}), ...(par.length ? { par: [par[0], par[1] ?? par[0]] } : {}) });
  grid.critters.push(c); f.kids = k + 1; if (!k) tallyMove(grid, 'ardillaNace'); return c;
});
// La cría: los primeros días adentro del nido, después asoma la cabeza, y al final sale a jugar por su árbol y los de al lado. Devuelve true si no decide ella.
function pupStep(grid, rng, o, tick, env) {
  const m = o.mom, age = tick - (o.born ?? tick), gone = !m || m.gone, home = o.home;
  if (tick % 20 === 0) {
    if (!gone && tucked(o) && m.s === 'drey' && (m.vf ?? 0) > 0.1 && (o.vf ?? 0) < 0.95) { o.vf = Math.min(1, (o.vf ?? 0) + 0.03); m.vf = Math.max(0, m.vf - 0.0035); }
    if ((o.vf ?? 0) > 0.25) o.sz = Math.min(0.82, (o.sz ?? 0.3) + 0.5 * 20 / LEAVE);
  }
  if (gone ? (o.sz ?? 0) > 0.45 : age > LEAVE + (o.ph % 1) * DAY * 0.6) { if (!gone) m.kids = Math.max(0, (m.kids ?? 1) - 1) || null; o.mom = null; o.slot = undefined; o.home = null; o.drey = 0; halt(o, 20); tallyMove(grid, 'ardillaSeVa'); return false; }
  if (o.s === 'pup') {
    if (!firm(grid, home)) { if (gone) o.home = null; o.s = 'fall'; return true; }
    if (!gone && m.home !== home && m.home >= 0) { o.home = m.home; }
    const day = ownHours(o, env, 7, 18) && !env.wet, out = age > NURSE && day && (o.vf ?? 0) > 0.45 && rng() < 0.006;
    if (out && goTree(grid, o, home, 'sit', { side: rng() < 0.5 ? 1 : -1 })) o.act = 'play'; return true;
  }
  return false;
}
function pupThink(grid, rng, o, env) {                                   // afuera: juega en su árbol, y vuelve al nido con hambre, con sueño o al rato
  const day = ownHours(o, env, 7, 18) && !env.wet, tired = (o.vf ?? 1) < 0.4 || !day || rng() < 0.12;
  if (tired) { if (!goDrey(grid, o, false, 'pup')) halt(o, 60); return; }
  const near = beside(grid, o.home), i = rng() < 0.45 && near.length ? near[Math.floor(rng() * near.length)][0] : o.on >= 0 && rng() < 0.5 ? o.on : o.home;
  if (!goTree(grid, o, i, 'sit', { side: rng() < 0.5 ? 1 : -1, run: rng() < 0.6, near: 2 })) halt(o, 40); else o.act = 'play';
}

// ---- cada tick ----
const up = (o, env) => ownHours(o, env, 5.9, 19);
const spotG = (grid, rng, o, cx, cy, r) => { for (let k = 0; k < 20; k++) { const a = rng() * 6.283, d = r * (0.3 + 0.7 * rng()), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (soil(grid, tileOf(grid, x, y))) return [x, y]; } return null; };
export function squirrelStep(w, grid, rng, o, tick, env) {
  const beat = (tick + Math.floor(o.ph * 100)) % 100;
  if (beat % 10 === 0) {
    if (o.on >= 0 && !branchy(grid, o.on) && o.z > 0.05 && o.s !== 'fall') { if (tucked(o)) o.drey = 0; halt(o); o.s = 'fall'; o.act = null; }   // le cortaron el árbol: se va al piso
    if (o.on >= 0 && o.home === o.on && grid.fire?.[o.on] && tucked(o)) { o.s = 'sit'; o.t = 0; }
    o.cold = coldAt(grid, o.x, o.y) || (env.temp ?? 15) < 8;
  }
  if (beat === 0) {
    o.cond = Math.round(((o.cond ?? o.vf ?? 0.8) + ((o.vf ?? 0.8) - (o.cond ?? o.vf ?? 0.8)) * 0.014) * 1000) / 1000;
    if (o.home != null && o.home >= 0 && !branchy(grid, o.home) && !o.mom) { o.home = null; o.drey = 0; }
    if (!goingHome(o) && !o.mom) {
      if (o.mv) { if ((o.vf ?? 1) > 0.65) settle(o, tick); else if (tick - o.mv.at > 5 * DAY) o.mv = null; }
      else if (!o.kids && o.preg == null && restless(o, 100)) { setOff(o, tick, rng); o.home = null; o.drey = 0; if (o.s === 'drey') halt(o, 1); tallyMove(grid, 'ardillaSeMuda'); }
    }
    if (o.z > 0.3 && !(o.on >= 0) && o.s !== 'go') o.s = 'fall';
  }
  if (o.mom && pupStep(grid, rng, o, tick, env)) return;
  if (o.preg != null && tick - o.preg > CARRY && o.s === 'drey') { o.preg = null; o.kids = 0; labor(o, tick, clamp(1 + Math.floor(((o.cond ?? 0.6) - 0.45) * 3 + rng() * 1.4), 1, 4)); }
  switch (o.s) {
    case 'pup': return;
    case 'fall': o.z = Math.max(0, o.z - 0.12); if (o.z <= 0) { o.on = -1; o.y += 0.25; burst(o.x, o.y, 'dust', rng); halt(o, 30); } return;
    case 'eat': if (o.t % 30 === 15 && !aloftT(o)) { const s = watchers(grid, o).find(c => Math.hypot(c.x - o.x, c.y - o.y) < 1); if (s) o.face = s.x > o.x ? 1 : -1; }
      if (--o.t > 0) return; { const I = ITEM[o.got]; if (I) { fed(o, I[0]); ate(o, I[1], true, I[0]); if (o.got === 'fruit') o.vw = Math.min(1, (o.vw ?? 1) + 0.03); if (o.mem) remember(o, 'food', Math.floor(o.x), Math.floor(o.y), tick, 0.4); tallyMove(grid, 'ardillaCome'); } o.got = null; o.loot = false; o.goal = null; halt(o, 12 + Math.floor(rng() * 30)); } return;
    case 'dig': if (o.t % 14 === 0) burst(o.x + o.face * 0.2, o.y, 'soil', rng); if (--o.t <= 0) bury(w, grid, rng, o, tick); return;
    case 'unearth': if (o.t % 14 === 0) burst(o.x + o.face * 0.2, o.y, 'soil', rng); if (--o.t <= 0) unearth(grid, rng, o, tick); return;
    case 'pick': if (--o.t > 0) return; { const g = o.goal, k = take(grid, o, tick), I = ITEM[k]; if (!k) { o.goal = null; halt(o, 15); return; } o.got = k;
      if (g.want === 'store' && (I[3] ? toBury(grid, rng, o) : k === 'shroom' && toHang(grid, o))) return; toEat(grid, rng, o); } return;
    case 'hang': if (--o.t > 0) return; if (o.got && aloftT(o)) { const n = (grid.hungFungi ??= []), [tx] = trunkAt(grid, o.on); if (n.filter(h => h.i === o.on).length < 4) { n.push({ i: o.on, x: Math.round((o.x + (o.x > tx ? 0.1 : -0.1) + (rng() - 0.5) * 0.1) * 100) / 100, y: o.y, z: Math.round((o.z - 0.02) * 100) / 100, at: tick, by: o.tag }); o.got = null; tallyMove(grid, 'ardillaCuelga'); } } if (o.got) { toEat(grid, rng, o); return; } halt(o, 30); return;
    case 'twig': if (--o.t > 0) return; o.got = (o.drey ?? 0) >= LOADS - 2 ? 'moss' : 'twig'; if (!goDrey(grid, o, false, 'build')) { o.got = null; halt(o, 30); } else o.act = 'build'; return;
    case 'build': if (--o.t > 0) return; if (o.got) { o.got = null; o.drey = Math.min(LOADS, (o.drey ?? 0) + 1); grid.nestV = (grid.nestV ?? 0) + 1; if (o.drey === LOADS) tallyMove(grid, 'ardillaNido'); } halt(o, 20); return;
    case 'court': courtStep(grid, rng, o, tick); return;
    case 'scold': if (o.t % 22 === 0) floatText(o.x, o.y - o.z, '¡Chuc, chuc, chuc!'); if (--o.t <= 0) halt(o, 20); return;
    case 'hide': if (--o.t > 0) return; if (aloftT(o)) { if (goTree(grid, o, o.on, 'scold')) return; } halt(o, 30); return;
    case 'drey': if (!(o.home >= 0) || !inDrey(grid, o)) { halt(o, 5); return; } if (--o.t > 0 || (!up(o, env) && (o.vf ?? 1) > 0.1)) return; break;
    case 'sleep': if (--o.t > 0 || (!up(o, env) && (o.vf ?? 1) > 0.1)) return; break;
    case 'go': {
      const r = advance(grid, rng, o); if (r === false && --o.t > 0) return;
      if (r === 'fall') { o.s = 'fall'; return; }
      if (r !== true) { if (o.goal?.i >= 0) o.skip = [o.goal.i, tick + 900]; if (o.got && ITEM[o.got]) { toEat(grid, rng, o); return; } halt(o, 25); return; }
      const nx = o.next; o.next = null; o.fast = false; o.mode = 0; arrive(grid, rng, o, nx); return;
    }
    default: if (o.s !== 'sit') halt(o, 20); if (--o.t > 0) return;
  }
  if (o.next === 'suit') { o.next = null; suit(grid, rng, o, tick); return; }
  if (o.mom) { pupThink(grid, rng, o, env); return; }
  think(grid, rng, o, tick, env);
}
function arrive(grid, rng, o, nx) {
  halt(o, 20 + Math.floor(rng() * 50));
  switch (nx) {
    case 'pick': o.s = 'pick'; o.t = 26; if (o.goal?.i >= 0 && !aloftT(o)) o.face = o.goal.i % grid.w + 0.5 >= o.x ? 1 : -1; return;
    case 'eat': o.s = 'eat'; o.t = 90; return;
    case 'bury': { const m = mindOfC(o), seen = watchers(grid, o).length; o.fake = seen > 0 && (o.faked ?? 0) < 2 && rng() < 0.3 + m.nervous * 0.5 + (o.robbed ?? 0) * 0.12; o.s = 'dig'; o.t = o.fake ? 40 : 56; return; }
    case 'unearth': o.s = 'unearth'; o.t = 50; return;
    case 'hang': case 'twig': o.s = nx; o.t = 34; return;
    case 'build': o.s = 'build'; o.t = 44; return;
    case 'drey': o.s = 'drey'; o.t = 150 + Math.floor(rng() * 200); return;
    case 'pup': o.s = 'pup'; return;
    case 'sleep': o.s = 'sleep'; o.t = 200; return;
    case 'suit': o.next = 'suit'; o.t = 4; return;
    case 'scold': o.s = 'scold'; o.t = 90; return;
    case 'hide': o.s = 'hide'; o.t = 70 + Math.floor(rng() * 80); o.hug = true; return;
  }
}
function toSleep(grid, o) {
  if (housed(o)) { if (o.s === 'drey') { o.t = 120; return true; } if (goDrey(grid, o)) { o.act = 'bed'; return true; } }
  if (aloftT(o)) { if (o.s === 'sleep') { o.t = 120; return true; } o.s = 'sleep'; o.t = 200; return true; }
  const i = nearTree(grid, o.x, o.y, 12); return i >= 0 && goTree(grid, o, i, 'sleep');
}
function think(grid, rng, o, tick, env) {
  const day = up(o, env), vf = o.vf ?? 1;
  if (o.got && ITEM[o.got]) { toEat(grid, rng, o); return; } o.got = null;   // la asustaron con algo en la boca
  const way = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y)); if (way) { o.home = null; o.drey = 0; if (!goSpot(grid, o, way[0], way[1], 'sit')) halt(o, 80); return; }
  if (!day && vf > 0.1) { if (!toSleep(grid, o)) halt(o, 200); return; }
  if (o.mv && !goingHome(o)) { const p = leg(grid, rng, o, o.mv, 9); if (!p || !goSpot(grid, o, p[0], p[1], 'sit')) halt(o, 50); return; }
  if (!(o.home >= 0) || o.home == null) { const h = findHome(grid, rng, o); if (h >= 0 && goTree(grid, o, h, 'sit')) { o.home = h; o.drey = 0; o.act = 'house'; return; } const p = spotG(grid, rng, o, o.x, o.y, 11); if (!p || !goSpot(grid, o, p[0], p[1], 'sit')) halt(o, 90); if (vf < 0.7 && o.s === 'sit') seek(grid, rng, o, tick, 'eat'); return; }
  const q = phaseOf(tick), kids = o.kids ? others(grid, o).filter(c => c.mom === o) : [], babies = kids.filter(k => tick - k.born < NURSE), cry = babies.length ? 1 - Math.min(...babies.map(k => k.vf ?? 1)) : 0;
  const bride = o.sex === 'M' && ready(o, tick) ? findBride(grid, o, tick) : null, full = (o.hoard?.length ?? 0), built = o.drey ?? 0;
  const want = decide(o, tick, rng, { can: ['Eat', 'Rest', 'Explore', 'Store', ...(built < LOADS ? ['Den'] : []), ...(bride ? ['Court'] : []), ...(kids.length ? ['Nurse'] : [])], food: 0.5,
    extra: { Store: vf > 0.5 ? STOCK[q] * (0.5 + mindOfC(o).active * 0.25) * (1 - Math.min(0.75, full * 0.03)) + (vf - 0.5) * 0.25 : 0, Rest: 0.08 + (1 - (o.ve ?? 1)) * 0.7 + (env.wet ? 0.3 : 0) + (o.preg != null ? 0.15 : 0) + (q === 3 ? 0.12 : 0), Den: vf > 0.35 ? 0.5 + (o.preg != null ? 0.5 : 0) + (built < HALF ? 0.2 : 0) : 0, ...(bride ? { Court: 0.8 } : {}), ...(kids.length ? { Nurse: 0.06 + cry * 1.7 } : {}) } });
  if (want === 'Eat' && seek(grid, rng, o, tick, 'eat')) return;
  if (want === 'Store' && seek(grid, rng, o, tick, 'store')) return;
  if (want === 'Den' && fetchTwig(grid, rng, o)) return;
  if (want === 'Court') { o.bride = bride; suit(grid, rng, o, tick); return; }
  if (want === 'Nurse' || want === 'Rest') { if (o.s === 'drey') { o.t = 100 + Math.floor(rng() * 120); return; } if (housed(o) && (want === 'Nurse' || env.wet || rng() < 0.4) && goDrey(grid, o)) { o.act = want === 'Nurse' ? 'nurse' : 'bed'; return; } if (aloftT(o)) { halt(o, 90 + Math.floor(rng() * 90)); return; } }
  // de paseo: de rama en rama, sin perder de vista el nido
  const far = Math.hypot(o.home % grid.w - o.x, ((o.home / grid.w) | 0) - o.y), lim = kids.length ? 9 : 20, near = aloftT(o) ? beside(grid, o.on) : [];
  if (far > lim) { if (goTree(grid, o, o.home, 'sit')) return; }
  if (near.length) { let i = o.on; for (let n = 1 + Math.floor(rng() * 4); n > 0; n--) { const L = beside(grid, i); if (!L.length) break; i = L[Math.floor(rng() * L.length)][0]; } if (i !== o.on && goTree(grid, o, i, 'sit')) return; }
  const t = nearTree(grid, o.x + (rng() - 0.5) * 8, o.y + (rng() - 0.5) * 8, 7); if (t >= 0 && goTree(grid, o, t, 'sit')) return;
  const p = spotG(grid, rng, o, o.x, o.y, 6); if (!p || !goSpot(grid, o, p[0], p[1], 'sit')) halt(o, 60);
}

// ---- el peligro ----
export function squirrelScare(grid, o, from = null) {
  if (tucked(o) || o.swim || o.s === 'fall' || o.s === 'hide' || (o.s === 'go' && o.fast && (o.next === 'hide' || o.next === 'scold'))) return;
  if (o.bride && o.s === 'court') { o.bride.bride = null; } o.bride = null; o.goal = null; o.fake = false; if (o.got === 'twig' || o.got === 'moss') o.got = null;
  if (o.s === 'go' && o.mode === LEAP) return;                             // en el aire no cambia de idea
  if (aloftT(o)) {                                                         // se pega al tronco, del lado de atrás
    const t = trunkAt(grid, o.on), side = from ? (from.x < t[0] ? 1 : -1) : sideOn(grid, o), z = Math.min(o.z, perchFit(grid, o.on)[0]); start(o, [[hug(grid, o.on, side), t[1], z, BOUGH, o.on]], 'hide', true); return;
  }
  const i = nearTree(grid, o.x, o.y, 9, from); if (i >= 0 && goTree(grid, o, i, 'hide', { run: true, side: from && from.x > trunkAt(grid, i)[0] ? -1 : 1 })) { o.via.pop(); o.via[o.via.length - 1][2] = 0.85; return; }   // se queda en el tronco: no sale a la rama
  if (from) { const d = Math.hypot(o.x - from.x, o.y - from.y) || 1, rng = Math.random; for (let k = 0; k < 8; k++) { const a = Math.atan2(o.y - from.y, o.x - from.x) + (k % 2 ? 1 : -1) * k * 0.25, x = o.x + Math.cos(a) * 5, y = o.y + Math.sin(a) * 5; if (soil(grid, tileOf(grid, x, y)) && lineDry(grid, o.x, o.y, x, y)) { start(o, [[x, y, 0, GROUND, -1]], 'sit', true); return; } } }
}
export function squirrelReact(w, grid, rng, list, tick, env, closest) {
  for (const c of list) {
    if (c.k !== 'squirrel' || c.gone || c.aloft || c.swim || tucked(c)) continue;
    const high = aloftT(c), t = closest(c.x, c.y, high ? 3 : 4.6, o => o.kind !== 'boat' && !o.asleep, c); if (!t) continue;
    const { o, d, k } = t, foe = eats(o.id, 'squirrel');
    if (foe && !high && d < 0.75) {
      const eager = w.get(o.e, 'Needs')?.hunger ?? 1;
      if (eager < 0.8 && !shunned(w.get(o.e, 'Brain'), 'squirrel', tick, eager < 0.15) && rng() < (c.fast ? 0.12 : 0.35) && pounceOn(w, grid, o.e, c.x, c.y, tick, 60)) { die(c, hunterName(w, o.e)); burst(c.x, c.y, 'dust'); const n = w.get(o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.12); continue; }
    }
    if (high) {                                                            // desde arriba le grita al que le da miedo
      if (foe && d < 2.6 && (c.s === 'sit' || c.s === 'eat') && tick > (c.yellAt ?? 0) && rng() < 0.1) { c.yellAt = tick + 900; c.face = o.x >= c.x ? 1 : -1; if (rng() < 0.35 + mindOfC(c).bold * 0.5) { if (c.s === 'eat') continue; c.s = 'scold'; c.t = 110; tallyMove(grid, 'ardillaReta'); } else squirrelScare(grid, c, o); }
      continue;
    }
    if (c.s === 'go' && c.fast) continue;
    const moving = o.id !== 'mouse' && w.get(o.e, 'Mover')?.path?.length > 0; if (!(foe ? d < 4.6 * k : moving && d < 2 * k) || !notices(w, c, o, d, env.night)) continue;
    scared(c, o.x, o.y, tick, o.id, foe ? 0.4 : 0.1); squirrelScare(grid, c, o); tallyMove(grid, 'ardillaEscapa');
  }
}

// ---- una vez por día ----
// Las que nadie fue a buscar brotan cuando arranca el año y hasta la mitad. Las demás se pudren.
export function sproutNuts(grid, rng, tick) {
  const L = grid.nutCaches; if (!L?.length) return 0; let n = 0; const q = phaseOf(tick);
  grid.nutCaches = L.filter(s => {
    const age = tick - s.at; if (age > KEEPS) return false; if (age < 1.5 * DAY || q > 1 || rng() > 0.16) return true;
    const i = tileOf(grid, s.x, s.y); if (i < 0) return false; const x = i % grid.w, y = (i / grid.w) | 0; let crowd = 0;
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) if (grid.inside(x + a, y + b) && (grid.tree[i + a + b * grid.w] || grid.treeCutUntil[i + a + b * grid.w])) crowd++;
    if (crowd > 2 || !growFrom(grid, i, ITEM[SEED[s.k]][4], tick)) return rng() > 0.3;
    n++; tallyMove(grid, 'ardillaArbol'); if (s.h) tallyMove(grid, 'ardillaArbolTuyo'); return false;
  });
  return n;
}
function putIn(grid, rng, list, tick, sex) {
  const p = bornAt(grid, rng, 'squirrel', i => soil(grid, i) && nearTree(grid, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 3) >= 0); if (!p) return false;
  const o = newSquirrel(sex, p[0] + 0.5, p[1] + 0.5, rng, { vf: 0.75 + rng() * 0.2, t: Math.floor(rng() * 200), born: tick - Math.floor((0.9 + rng() * 1.2) * YEAR) }), h = findHome(grid, rng, o);
  if (h >= 0) { o.home = o.on = h; o.drey = LOADS; [o.x, o.y, o.z] = dreySpot(grid, h); o.s = 'drey'; } list.push(o); return true;
}
export function initSquirrels(grid, rng, list, tick) { for (let k = 0, n = startPairs(grid, 4) * 2; k < n; k++) putIn(grid, rng, list, tick, k % 2 ? 'M' : 'F'); }
export function squirrelDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'squirrel' && !c.gone); let news = null;
  const born = sproutNuts(grid, rng, tick); if (born) news = born === 1 ? 'Nació un árbol de una semilla que una ardilla enterró y se olvidó' : `Nacieron ${born} árboles de semillas que las ardillas enterraron y se olvidaron`;
  if (grid.hungFungi?.length) grid.hungFungi = grid.hungFungi.filter(h => grid.tree[h.i] && tick - h.at < HANG);
  for (const c of all) {
    const keep = 0.9 - 0.14 * (1 - mindOfC(c).curious); c.hoard = (c.hoard ?? []).filter(n => tick - n[3] < KEEPS && rng() < keep); c.spied = (c.spied ?? []).filter(n => tick - n[3] < 2 * DAY && rng() < 0.7); if (c.robbed && rng() < 0.3) c.robbed--;
    if (c.kids != null) { const mine = all.filter(k => k.mom === c); if (mine.some(k => tick - k.born < DAY)) news ??= 'Nacieron ardillas en un nido, arriba de un árbol'; c.kids = mine.length || null; }
    if (c.young && !c.mom) { if ((c.vf ?? 0) > 0.3) c.sz = Math.min(1, Math.round(((c.sz ?? 0.8) + 0.07) * 100) / 100); if (c.sz >= 0.97) c.young = false; }
  }
  const F = all.some(c => c.sex === 'F'), M = all.some(c => c.sex === 'M');
  if ((!F || !M) && tick - (cs.squirrelIn ?? -1e9) > 5 * DAY) { cs.squirrelIn = tick; let n = 0; for (const sex of !F && !M ? ['F', 'M', 'F', 'M'] : [F ? 'M' : 'F']) if (putIn(grid, rng, list, tick, sex)) n++; if (n) news ??= !F && !M ? 'Llegaron ardillas: saltan de copa en copa y entierran semillas' : 'Llegó otra ardilla'; }
  return news;
}
export function releaseSquirrel(grid, x, y, rng, tick, swam = '') {
  const near = others(grid, null).filter(c => !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newSquirrel(sex, x + 0.5, y + 0.6, rng, { s: 'sit', t: 25, out: 1, handy: true, born: tick - Math.floor(1.1 * YEAR) }));
  return `Soltaste ${sex === 'F' ? 'una ardilla hembra' : 'una ardilla macho'}: va a buscar un árbol, armar su nido y enterrar semillas${swam}`;
}
// Al cargar una partida: el camino no se guarda, así que vuelve a pensar desde donde está.
export function restSquirrel(c, o) {
  for (const k of ['bride', 'goal', 'fake', 'lp', 'hug', 'act', 'next', 'site', 'fast', 'wait', 'loot', 'skip']) delete o[k];
  if (c.hoard?.length) o.hoard = c.hoard.map(n => [...n]); if (c.spied?.length) o.spied = c.spied.map(n => [...n]); o.mode = 0;
  if (!['drey', 'pup', 'sleep'].includes(c.s)) { o.s = c.z > 0.3 && (c.on < 0 || c.s === 'go') ? 'fall' : 'sit'; o.t = 20; if (c.s === 'go' && c.on >= 0) o.s = 'sit'; }
}

// ---- la ficha ----
const thing = o => (o.got === 'fruit' ? o.fruitName ?? 'fruta' : ITEM[o.got]?.[2] ?? 'algo');
export function squirrelDoing(o) {
  const f = o.sex === 'F', a = f ? 'a' : 'o', e = o.goal;
  if (o.s === 'pup') return 'en el nido, arriba del árbol';
  if (o.s === 'eat') return `comiendo ${thing(o)}${o.loot ? ', que era de otra' : ''}`;
  if (o.s === 'dig') return o.fake ? `haciendo como que entierra ${thing(o)}, porque otra la está mirando` : `enterrando ${thing(o)} para después`;
  if (o.s === 'unearth') return 'escarbando donde hay una semilla enterrada';
  if (o.s === 'drey') return o.kids ? 'en el nido, con sus crías' : 'hecha un ovillo en su nido';
  if (o.s === 'court') return 'con su pareja, en la rama';
  if (o.s === 'go') {
    if (goingHome(o)) return 'yéndose de un lugar que no es para ella'; if (o.mv) return 'yéndose a otro lado, donde haya más comida';
    if (o.next === 'hide') return '¡escapando al tronco más cercano!';
    return { bury: `llevando ${thing(o)} en la boca: busca dónde enterrarla`, hang: 'llevando un hongo para colgarlo a secar', build: o.got === 'moss' ? 'llevando musgo para forrar el nido' : 'llevando una ramita para el nido', twig: 'yendo a cortar una ramita', bed: 'volviendo a su nido', nurse: 'volviendo al nido, con sus crías', suit: 'corriendo atrás de una hembra, de árbol en árbol', tease: 'saltando de árbol en árbol con un macho atrás', house: 'yendo a un árbol para hacer su nido', play: 'jugando por las ramas', eat: `subiendo a comer ${thing(o)} tranquila`, store: 'buscando algo para guardar', dug: o.hoard?.some(n => n[0] === e?.n?.[0]) ? 'yendo a desenterrar algo que guardó' : 'yendo a robar lo que enterró otra', hung: 'yendo a buscar un hongo que ya se secó', tree: 'yendo a buscar comida', plant: 'yendo a buscar comida' }[o.act] ?? (o.mode === LEAP ? 'saltando a otro árbol' : o.on >= 0 ? 'de rama en rama' : 'cruzando a los saltos');
  }
  return { sit: aloftT(o) ? 'sentada en una rama' : 'parada, mirando para todos lados', pick: e?.t === 'tree' ? 'arrancando algo de la rama' : 'juntando comida', hang: 'colgando un hongo de una rama para que se seque', twig: 'cortando una ramita', build: 'acomodando el nido', scold: 'gritándole a alguien y moviendo la cola', hide: 'pegada al tronco, sin moverse', sleep: 'durmiendo en una rama', fall: '¡cayéndose!' }[o.s] ?? 'en su árbol';
}
export function squirrelInfo(grid, o) {
  const kids = o.kids ? ` · Cría a ${o.kids === 1 ? 'una' : o.kids}` : o.preg != null ? ' · Está preñada' : '', n = o.hoard?.length ?? 0, b = o.drey ?? 0;
  return `<strong>${o.young ? 'Ardilla joven' : 'Ardilla'}</strong>${o.mom ? 'Con su madre' : o.home >= 0 && o.home != null ? b >= LOADS ? 'Con nido propio' : b ? 'Armando su nido' : 'Ya eligió su árbol' : 'Todavía sin nido'} · ${o.swim ? 'nadando hacia la orilla' : squirrelDoing(o)}${kids}${n ? ` · Se acuerda de ${n === 1 ? 'una semilla que enterró' : `${n} semillas que enterró`}` : ''} · Vive en los árboles y salta de copa en copa. Come semillas, nueces, fruta y hongos. Con la panza llena entierra de a una para después; de las que se olvida nacen árboles. Los hongos los cuelga para que se sequen. Las otras ardillas le miran dónde entierra y van a robarle`;
}
export function squirrelThought(o, tick = 0) {
  if (o.s === 'pup') return '¿Ya vuelve mamá?';
  if (o.fake) return 'Me están mirando. Hago como que la dejo acá, y me la llevo.';
  if (o.s === 'dig') return 'Acá abajo no la encuentra nadie.';
  if (o.s === 'unearth') return 'Era por acá… me parece.';
  if (o.miss && o.s === 'sit' && o.robbed) return '¡No está! Alguien me la robó.';
  if (o.loot) return 'La enterró otra, pero ahora es mía.';
  if (o.s === 'scold') return '¡Te vi! ¡Andate de mi árbol!';
  if (o.s === 'hide' || o.next === 'hide') return 'Quieta. Atrás del tronco no me ve.';
  if (o.s === 'hang' || o.act === 'hang' && o.s === 'go') return 'Colgado al sol se seca, y dura mucho más.';
  if (o.act === 'bury' && o.s === 'go') return 'Lejos del árbol, y que no me vea ninguna.';
  if (o.s === 'build' || o.act === 'build' && o.s === 'go') return 'Una ramita más, y que no entre el viento.';
  if (o.act === 'suit' && o.s === 'go') return 'Salta rápido… ¡pero yo también!';
  if (o.act === 'tease' && o.s === 'go') return 'A ver si me alcanza.';
  if (o.act === 'dug' && o.s === 'go') return o.hoard?.some(n => n[0] === o.goal?.n?.[0]) ? 'Yo enterré algo por ahí.' : 'Vi dónde la enterró. Voy antes de que vuelva.';
  if (o.act === 'play') return '¡A que no me agarrás!';
  if (o.s === 'drey') return o.kids ? 'Están tibias y pegadas a mí.' : '';
  return '';
}
