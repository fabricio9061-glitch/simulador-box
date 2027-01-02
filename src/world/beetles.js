// Escarabajos de la carroña (los histéridos: redondos, negros y brillantes como una gota). Cazan las larvas y los huevos de mosca que hay en los
// cadáveres. Qué se tomó de los de verdad (Wikipedia «Histeridae»; ukbeetles.co.uk; Universidad de Florida, IN1163; PMC7445194):
// · Vuelan bien y encuentran la carroña por el olor. Llegan cuando ya hay larvas: comen larvas, huevos y, si no hay otra cosa, un poco de carne.
// · Andan sobre todo de noche. De día, y cuando no huelen nada, están enterrados: así gastan muy poco y aguantan muchos días sin comer.
// · Si algo los asusta se hacen los muertos, con las patas y las antenas recogidas. Al que pica le llama menos la atención.
// · La hembra entierra unos pocos huevos junto a la carroña. La cría también caza larvas, se entierra, se hace pupa y sale escarabajo.
//   Amontonados y con hambre, se comen a las crías más chicas de su especie.
// Cada uno decide con lo que siente (hambre, sueño, miedo, ganas de pareja), su carácter y lo que recuerda: think(), más abajo.
import { being } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { hourOf } from '../core/calendar.js?v=912';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die, mindOfC, scared } from './critter-mind.js';
import { remember, bestMemory, dangerAt } from '../ai/mind.js';
import { openNear } from './open-spot.js';
import { coldTile } from './bug-cold.js';
import { tileAt, wetAt } from './anywhere.js';
import { BODY, eachOrganic, keyOf, organicAt } from './rot.js';
import { nearWater, dryBody } from './waterline.js';
import { tallyMove } from '../ai/moving.js';
import { hatchable } from './egg-fate.js';

const DAY = TICKS_PER_DAY, EVERY = 20, THINK = 40;
const SMELL = 26, SEE = 1.7;                                             // a cuántas casillas huele la carroña, y a cuántas siente una larva
const reek = p => SMELL + Math.min(45, grubsAt(p) * 5);                   // con larvas la carne huele mucho más fuerte: se siente de lejos
const BITE = { larva: 0.07, huevos: 0.02, carne: 0.05, cría: 0.12 };
const GROWS = { larva: 0.2, huevos: 0.08, carne: 0.05, cría: 0.3 };       // la cría crece con lo que caza: unas cinco larvas
const EGG = 0.25 * DAY, YOUNG = 0.7 * DAY, PUPA = 0.7 * DAY;              // en los de verdad: cuatro días, unos diez y una semana, a la escala del juego
const ME = [0.2, 0.25, 0.08];                                            // lo que ocupa su dibujo, para no enterrarse pegado a nada
const r2 = v => Math.round(v * 100) / 100;

export const newBeetle = (x, y, tick, rng, extra = {}) => (being({ k: 'beetle', x, y, z: 0, s: 'under', t: Math.floor(rng() * THINK), sex: rng() < 0.5 ? 'M' : 'F', born: tick, dies: tick + Math.floor((20 + rng() * 24) * DAY), ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, ...extra }));
export const buriedBeetle = b => b.k === 'beetle' && (b.s === 'under' || b.s === 'pupa');   // bajo tierra: el que pasa por arriba no lo ve
export const beetleAloft = b => b.k === 'beetle' && (b.z ?? 0) > 0.3;

const dry = (grid, x, y) => { const i = tileAt(grid, x, y); return i >= 0 && !wetAt(grid, i) && grid.terrainPassable(i % grid.w, (i / grid.w) | 0); };
const shown = (grid, x, y) => !nearWater(grid, Math.floor(x), Math.floor(y)) || dryBody(grid, x, y, 0.22);   // la orilla dibujada se mete en las casillas de tierra: donde se ve agua, no pisa (waterline.js)
const good = (grid, x, y) => dry(grid, x, y) && shown(grid, x, y) && !coldTile(grid, x, y);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const raining = grid => grid.weather === 'rain' || grid.weather === 'snow';
const preyLarva = b => b.k === 'maggot' && !b.gone && !b.wet && !b.aloft && b.wet != null;
const grubsAt = p => p.n + p.eggs / 3;

// Lo que se huele en la isla (se arma una vez cada 20 ticks, para todos): cada cadáver en tierra, con cuántas larvas y huevos tiene encima.
function smells(w, grid, tick) {
  const S = grid.beetleNose;
  if (S && tick - S.at < EVERY && tick >= S.at) return S.list;
  const by = new Map(), list = [];
  for (const e of w.query('Carcass', 'Position')) {
    const c = w.get(e, 'Carcass'), p = w.get(e, 'Position');
    if (c.meat > 0.05 && good(grid, p.x, p.y + BODY)) { const o = { e, x: p.x, y: p.y + BODY, meat: c.meat, n: 0, eggs: 0 }; by.set('c' + e, o); list.push(o); }
  }
  eachOrganic(w, grid, 0, 0, 1e9, h => { if (h.t === 'carcass') return; const q = organicAt(w, grid, h); if (q && good(grid, q.x, q.y)) { const o = { x: q.x, y: q.y, meat: 0, n: 0, eggs: 0 }; by.set(keyOf(h), o); list.push(o); } });   // y la bosta o la fruta podrida: no la come, pero ahí hay larvas
  for (const b of grid.bugs) if (preyLarva(b)) { const o = by.get(keyOf(b.home)); if (o) o.n++; }
  for (const g of grid.bugLife?.flyEggs ?? []) if (!g.done) { const o = by.get(keyOf(g.home)); if (o) o.eggs += g.n; }
  for (let k = list.length; k--;) if (!list[k].meat && !list[k].n && !list[k].eggs) list.splice(k, 1);
  grid.beetleNose = { at: tick, list };
  return list;
}

// ---- moverse ----
function walk(grid, b, x, y, v) {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy);
  if (Math.abs(dx) > 0.02) b.face = dx > 0 ? 1 : -1;
  if (d <= v) { b.x = x; b.y = y; return true; }
  const nx = b.x + dx / d * v, ny = b.y + dy / d * v;
  if (!dry(grid, nx, ny) || (!shown(grid, nx, ny) && shown(grid, b.x, b.y))) return null;                                   // agua, una pared o la lava: por ahí no
  b.x = nx; b.y = ny; return false;
}
function go(b, s, goal, x, y) { b.s = s; b.goal = goal; b.tx = x; b.ty = y; b.prey = null; b.t = THINK; }
const lie = (b, s, t) => { b.s = s; b.t = t; b.goal = null; b.prey = null; b.tx = b.ty = undefined; };
// Un lugar despejado para enterrarse: ni pegado a una planta o una piedra, ni encima de un cadáver o de otro enterrado.
function burySpot(w, grid, b, tick, r = 2.6) {
  const near = grid.bugs.filter(o => o !== b && buriedBeetle(o) && !o.gone && dist(o, b) < r + 1), meat = smells(w, grid, tick);
  return openNear(grid, b.x, b.y, ME, r, (x, y) => good(grid, x, y) && !near.some(o => Math.hypot(o.x - x, o.y - y) < 0.45) && !meat.some(p => Math.hypot(p.x - x, p.y - y) < 0.9));
}
// Sale volando para el lado al que venía yendo (el curioso, más lejos) y baja en tierra firme.
function roam(grid, rng, b) {
  const far = b.young ? 1.5 + rng() * 2 : 7 + rng() * 6 + mindOfC(b).curious * 8; b.hd ??= rng() * 6.283;
  for (let k = 0; k < 12; k++) {
    const a = b.hd + (rng() - 0.5) * (0.8 + k * 0.5), d = far * (k < 7 ? 1 : 0.5), x = b.x + Math.cos(a) * d, y = b.y + Math.sin(a) * d;
    if (good(grid, x, y)) { b.hd = r2(a); go(b, canFly(grid, b) ? 'fly' : 'walk', 'look', x, y); return true; }
  }
  b.hd = rng() * 6.283; return false;
}
const canFly = (grid, b) => !b.young && (b.ve ?? 1) > 0.2 && !raining(grid);

// ---- decidir ----
// Cada tanto pesa lo que siente y hace lo que más ganas le da. b.why: sus ganas, para la ficha.
const FEELS = { eat: 'Hunt', rest: 'Rest', look: 'Explore', mate: 'Court', lay: 'Lay' };
function think(w, grid, rng, b, tick) {
  const m = mindOfC(b), hour = hourOf(tick), night = hour < 6.5 || hour >= 19, hunger = 1 - (b.vf ?? 1), kid = !!b.young;
  const meat = smells(w, grid, tick);
  let grub = null, gd = SEE * (b.s === 'under' ? 0.6 : 1);
  for (const o of grid.bugs) if (preyLarva(o)) { const d = dist(o, b); if (d < gd && good(grid, o.x, o.y)) { gd = d; grub = o; } }
  let place = null, ps = 0;                                              // la carroña que más le conviene: larvas, cerca, y no donde lo asustaron
  for (const p of meat) {
    const d = Math.hypot(p.x - b.x, p.y - b.y); if (d > (kid ? 6 : reek(p))) continue;
    const s = (Math.min(1, grubsAt(p) / 8) + (hunger > 0.6 ? 0.25 : 0)) / (1 + d / 12) * Math.max(0.3, 1 - dangerAt(b, p.x, p.y, tick) * 0.4);
    if (s > ps) { ps = s; place = p; }
  }
  const here = meat.find(p => Math.hypot(p.x - b.x, p.y - b.y) < 1.6) ?? null;
  const want = {
    rest: 0.22 + (1 - (b.ve ?? 1)) * 0.9 + (night ? 0 : 0.2) + (raining(grid) ? 0.15 : 0) + (0.5 - m.active) * 0.2,
    eat: hunger * 1.25 + (kid && b.g < 1 ? 0.35 : 0) + (grub && hunger > 0.08 ? 0.3 : 0) + ps * 0.8 - (grub || place ? 0 : 0.35),
    look: (night ? 0.08 + hunger * 0.35 : hunger * 0.1) + (kid ? 0 : m.curious * 0.2) + Math.max(0, hunger - 0.6) * 1.6 - (place ? 0.4 : 0),
    mate: 0, lay: 0,
  };
  let bride = null;
  if (!kid && (b.vf ?? 0) > 0.4 && tick >= (b.wooAt ?? 0)) {
    if (b.sex === 'M') { let bd = 4; for (const f of grid.bugs) if (f.k === 'beetle' && f.sex === 'F' && !f.young && !f.gone && !f.sp && f.s !== 'fly' && f.s !== 'play') { const d = dist(f, b); if (d < bd) { bd = d; bride = f; } } if (bride) want.mate = 0.5 + m.social * 0.25; }
    else if (b.sp && here && grubsAt(here) >= 2 && tick >= (b.layAt ?? 0) && (b.vf ?? 0) > 0.5) {   // prueba primero cuántos de los suyos ya viven de esas larvas
      const kin = grid.bugs.filter(o => o.k === 'beetle' && o.young && !o.gone && dist(o, here) < 3).length + (grid.bugLife?.beetleEggs ?? []).reduce((n, g) => n + (Math.hypot(g.x - here.x, g.y - here.y) < 3 ? g.n : 0), 0);
      if (kin < grubsAt(here) / 2.5) want.lay = 0.85;
    }
  }
  let top = 'rest'; for (const k in want) if (want[k] + (b.top === k ? 0.08 : 0) > want[top] + (b.top === top ? 0.08 : 0)) top = k;   // sigue con lo que hacía, salvo que otra cosa le tire más
  b.top = top; b.why = Object.entries(want).filter(([, v]) => v > 0.02).sort((x, y) => (y[0] === top) - (x[0] === top) || y[1] - x[1]).slice(0, 3).map(([k, v]) => [FEELS[k], r2(v)]);   // para la ficha
  if (top === 'mate') { go(b, 'walk', 'mate', bride.x, bride.y); b.bride = bride; return; }
  if (top === 'lay') { const p = burySpot(w, grid, b, tick, 2); if (p) { go(b, 'walk', 'lay', p[0], p[1]); return; } top = b.top = 'rest'; }
  if (top === 'eat') {
    if (grub) { b.s = 'hunt'; b.prey = grub; b.goal = null; b.t = 160; return; }
    if (here?.eggs) { go(b, 'walk', 'eggs', here.x, here.y); return; }
    if (hunger > 0.35) {                                                 // sin larvas: una cría de los suyos, si están amontonados o no da más; si no, carne
      const kid2 = grid.bugs.find(o => o !== b && o.k === 'beetle' && o.young && o.s !== 'pupa' && !o.gone && (o.g ?? 0) < (kid ? (b.g ?? 0) - 0.15 : 0.7) && dist(o, b) < 0.8);
      if (kid2 && hunger > 0.6 && rng() < 0.4) { b.s = 'hunt'; b.prey = kid2; b.goal = null; b.t = 80; return; }
      if (here?.meat) { go(b, 'walk', 'meat', here.x + (rng() - 0.5) * 0.4, here.y + (rng() - 0.5) * 0.1); return; }
    }
    if (place && place !== here) {
      const d = Math.hypot(place.x - b.x, place.y - b.y), x = place.x + (rng() - 0.5) * 0.6, y = place.y + (rng() - 0.5) * 0.2;
      go(b, d > 2.5 && canFly(grid, b) ? 'fly' : 'walk', 'smell', x, y); return;
    }
    const at = !kid && hunger > 0.3 && bestMemory(b, 'food', b.x, b.y, 40, tick);   // no huele nada: prueba donde comió otras veces
    if (at && Math.hypot(at.x - b.x, at.y - b.y) > 3 && good(grid, at.x, at.y) && canFly(grid, b)) { go(b, 'fly', 'memory', at.x, at.y); return; }
    top = hunger > 0.6 ? 'look' : 'rest'; b.top = top;
  }
  if (top === 'look' && roam(grid, rng, b)) return;
  if (b.s === 'under') { b.t = THINK * 2; return; }                       // ya está enterrado: sigue ahí
  const p = burySpot(w, grid, b, tick);
  if (p) go(b, 'walk', 'bury', p[0], p[1]); else if (!roam(grid, rng, b)) lie(b, 'rest', 120);
}

// Llegó adonde iba.
function arrive(w, grid, rng, b, tick) {
  const g = b.goal;
  if ((g === 'bury' || g === 'pupate') && grid.bugs.some(o => o !== b && buriedBeetle(o) && !o.gone && dist(o, b) < 0.4)) return lie(b, 'rest', 5);   // otro se enterró ahí primero: busca al lado
  if (g === 'bury') return lie(b, 'under', THINK * 2);
  if (g === 'pupate') { lie(b, 'pupa', 0); b.up = tick + Math.floor(PUPA * (0.8 + rng() * 0.4)); return; }
  if (g === 'lay') {
    tallyMove(grid, 'escarabajoPone');
    const kin = [b, b.sp?.mi ? b.sp : b].map(o => ({ e: o.e, mi: o.mi, gen: o.gen ?? 0 }));
    (grid.bugLife.beetleEggs ??= []).push({ x: b.x, y: b.y, n: 2 + (rng() < 0.4 ? 1 : 0), at: tick + Math.floor(EGG * (0.8 + rng() * 0.4)), par: kin });
    b.vf = Math.max(0, b.vf - 0.1); b.layAt = tick + Math.floor(DAY * 0.5); return lie(b, 'rest', 50);
  }
  if (g === 'mate') {
    const f = b.bride; b.bride = null; b.wooAt = tick + 400;
    if (f && !f.gone && !f.sp && f.s !== 'fly' && dist(f, b) < 0.35 && f.mi && (f.vf ?? 0) > 0.35) { f.sp = { e: b.e, mi: b.mi, gen: b.gen ?? 0 }; lie(b, 'rest', 60); if (f.s !== 'under') lie(f, 'rest', 60); return; }
    return lie(b, 'rest', 20);
  }
  if (g === 'eggs') {
    const n = (grid.bugLife?.flyEggs ?? []).find(o => !o.done && Math.hypot(o.x - b.x, o.y - b.y) < 1.2);
    if (n && walk(grid, b, n.x, n.y, 0.3) != null && Math.hypot(n.x - b.x, n.y - b.y) < 0.25) { n.n--; if (n.n <= 0) n.done = true; return chew(grid, b, 'huevos', tick); }
    return lie(b, 'rest', n ? 1 : 15);
  }
  if (g === 'meat') {
    const p = smells(w, grid, tick).find(o => Math.hypot(o.x - b.x, o.y - b.y) < 0.7), c = p?.meat ? w.get(p.e, 'Carcass') : null;
    if (c?.meat > 0.02) { c.meat = Math.max(0, c.meat - 0.003); return chew(grid, b, 'carne', tick); }
  }
  lie(b, 'rest', g === 'smell' || g === 'memory' ? 1 : 25);
}
function chew(grid, b, what, tick) {
  tallyMove(grid, 'escarabajo ' + what); fed(b, BITE[what]); if (b.young) b.g = Math.min(1, (b.g ?? 0) + GROWS[what]);
  lie(b, 'eat', what === 'huevos' ? 20 : 55); b.meal = what; b.ate = (b.ate ?? 0) + (what === 'larva' ? 1 : 0);
  if (what !== 'carne') remember(b, 'food', b.x, b.y, tick, 0.25);
}

// ---- cada tick ----
export function beetleStep(w, grid, rng, b, tick) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (b.s === 'fly') {
    if (b.tx == null) { b.tx = b.x; b.ty = b.y; }
    const dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy), v = Math.min(d, 0.075);
    if (Math.abs(dx) > 0.05) b.face = dx > 0 ? 1 : -1;
    if (d > 0.001) { b.x += dx / d * v; b.y += dy / d * v; }
    const up = d > 1.2 ? 0.85 : d * 0.7; b.z += Math.max(-0.05, Math.min(0.05, up - b.z));
    if (d < 0.01 && b.z < 0.06) {
      if (!dry(grid, b.x, b.y)) { b.out = 1; b.z = 0; lie(b, 'rest', 10); return; }   // el agua subió mientras volaba: patalea hasta la orilla
      b.z = 0; arrive(w, grid, rng, b, tick);
    }
    return;
  }
  b.z = 0;
  if (!dry(grid, b.x, b.y)) {                                            // el agua le llegó (o lo rodeó la lava)
    if (b.s === 'pupa') { b.off = (b.off ?? 0) + 1; if (b.off > 360) die(b, 'ahogada'); return; }
    lie(b, 'walk', 20); b.out = 1; return;
  }
  b.off = undefined;
  if (b.s === 'pupa') { if (tick >= b.up) { b.young = undefined; b.g = undefined; b.up = undefined; lie(b, 'under', 60); } return; }   // el mismo de siempre: con su carácter y lo que recuerda
  if (b.s === 'hunt') {
    const p = b.prey;
    if (!p || p.gone || p.wet || p.aloft || --b.t <= 0 || dist(p, b) > 3) { lie(b, 'rest', 8); return; }
    const near = walk(grid, b, p.x, p.y, b.young ? 0.012 : 0.02);
    if (near == null) { lie(b, 'rest', 30); return; }
    if (dist(p, b) < 0.12) { const kin = p.k === 'beetle'; die(p, 'escarabajo'); chew(grid, b, kin ? 'cría' : 'larva', tick); }   // recién cuando la tiene en las mandíbulas
    return;
  }
  if (b.s === 'walk' && b.tx != null) {
    if (b.goal === 'mate' && b.bride) { if (b.bride.gone || b.bride.s === 'fly') { b.bride = null; lie(b, 'rest', 10); return; } b.tx = b.bride.x + (b.x < b.bride.x ? -0.22 : 0.22); b.ty = b.bride.y; }
    const r = walk(grid, b, b.tx, b.ty, (b.goal === 'flee' ? 0.028 : b.goal === 'mate' ? 0.018 : 0.014) * (b.young ? 0.7 : 1));
    if (r === null) { b.hd = r2(((b.hd ?? 0) + 2) % 6.283); if (!canFly(grid, b) || !roam(grid, rng, b)) lie(b, 'rest', 15); }   // el agua le corta el paso: la cruza volando
    else if (r) arrive(w, grid, rng, b, tick);
    else if (b.goal === 'smell' && --b.t <= 0) think(w, grid, rng, b, tick);   // de camino vuelve a olfatear
    return;
  }
  if (--b.t > 0) return;
  if (b.young && b.g >= 1 && tick - b.born > YOUNG) { const p = burySpot(w, grid, b, tick, 3); if (p) { go(b, 'walk', 'pupate', p[0], p[1]); return; } }
  think(w, grid, rng, b, tick);
}

// Se le vino uno encima (who, en at, a distancia d): según su carácter y lo que ya vivió se hace el muerto, sale volando o se va caminando.
export function beetleScare(grid, rng, b, at, d, who, tick) {
  if (b.s === 'fly' || b.s === 'play') return;
  if (tick < (b.usedAt ?? 0) && d > 0.45) return;                         // recién se asustó y no pasó nada: no se asusta otra vez de lo mismo
  const m = mindOfC(b); scared(b, at.x, at.y, tick, who, 0.4); b.usedAt = tick + 300 + Math.floor(m.bold * 400);
  if (!b.young && rng() < 0.35 + m.nervous * 0.5 - m.bold * 0.15) { lie(b, 'play', 50 + Math.floor(m.nervous * 130 + rng() * 40)); b.why = [['Hide', 1]]; return; }
  b.why = [['Hide', 1]];
  const a = Math.atan2(b.y - at.y, b.x - at.x), wing = d < 0.8 && canFly(grid, b), r = wing ? 4 + rng() * 3 : 0.9;
  for (let k = 0; k < 7; k++) { const q = a + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.5, x = b.x + Math.cos(q) * r, y = b.y + Math.sin(q) * r; if (good(grid, x, y)) { go(b, wing ? 'fly' : 'walk', 'flee', x, y); return; } }
}

// ---- nacer ----
// Cada 50 ticks: los primeros de la isla, y las crías que salen de los huevos enterrados.
export function beetleLife(w, grid, rng, tick) {
  const bl = grid.bugLife; if (!bl) return;
  const eggs = bl.beetleEggs ??= [], here = grid.bugs.some(b => b.k === 'beetle' && !b.gone);
  const land = () => { for (let k = 0; k < 30; k++) { const i = grid.grassSample[Math.floor(rng() * grid.grassSample.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5; if (good(grid, x, y)) return [x, y]; } return null; };
  if (!bl.beetleInit && grid.grassSample?.length) {                       // mundo nuevo o partida vieja: cinco parejas, enterradas acá y allá
    bl.beetleInit = true; bl.beetleCame = tick;
    if (!here) for (let k = 0; k < 5; k++) { const p = land(); if (p) for (const sex of ['M', 'F']) grid.bugs.push(settle(grid, newBeetle(p[0] + (rng() - 0.5) * 2, p[1] + (rng() - 0.5) * 2, tick, rng, { sex, born: tick - Math.floor(rng() * 8 * DAY) }), p)); }
  } else if (bl.beetleInit && tick % 500 === 0 && tick - (bl.beetleCame ?? 0) > 2 * DAY) {
    // Quedan muy pocos y hay carroña con larvas: desde los campos de alrededor la huelen, y llegan dos parejas volando desde el borde del mapa.
    const n = grid.bugs.filter(b => b.k === 'beetle' && !b.gone).length + eggs.length, ripe = n < 4 ? smells(w, grid, tick).filter(p => grubsAt(p) >= 3) : [];
    const o = ripe[Math.floor(rng() * ripe.length)], p = o ? [o.x, o.y] : n ? null : land();
    if (p) {
      bl.beetleCame = tick;
      const [x, y] = [[0.5, p[1]], [grid.w - 0.5, p[1]], [p[0], 0.5], [p[0], grid.h - 0.5]].sort((a, b) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]))[0];
      for (let k = 0; k < 4; k++) grid.bugs.push(newBeetle(x + (rng() - 0.5), y + (rng() - 0.5), tick, rng, { sex: k % 2 ? 'M' : 'F', s: 'fly', goal: 'smell', z: 0.8, tx: p[0] + (rng() - 0.5) * 0.8, ty: p[1] + (rng() - 0.5) * 0.3 }));
    }
  }
  for (const e of eggs) {
    if (e.at > tick) continue;
    e.done = true; if (!good(grid, e.x, e.y)) continue;                   // se inundó o se heló
    for (let q = 0, n = hatchable(rng, 'beetle', e.n); q < n; q++) grid.bugs.push(hatchTiny(newBeetle(e.x + (rng() - 0.5) * 0.3, e.y + (rng() - 0.5) * 0.2, tick, rng, { young: true, g: 0, s: 'rest', t: 20, par: e.par }), tick, q));
  }
  if (eggs.some(e => e.done)) bl.beetleEggs = eggs.filter(e => !e.done);
}
// Lo deja enterrado en un lugar despejado cerca de donde le tocó.
function settle(grid, b, p) {
  const at = openNear(grid, b.x, b.y, ME, 3, (x, y) => good(grid, x, y) && !grid.bugs.some(o => buriedBeetle(o) && Math.hypot(o.x - x, o.y - y) < 0.45)) ?? p;
  b.x = at[0]; b.y = at[1]; return b;
}
export function releaseBeetles(grid, x, y, tick, rng = Math.random) {
  const wet = !dry(grid, x, y), to = wet ? shoreFrom(grid, x, y) : null;    // en el agua, la lava o un muro no baja: sigue volando hasta la tierra más cercana
  for (let k = 0; k < 4; k++) (grid.bugs ??= []).push(newBeetle(x + 0.5 + (rng() - 0.5) * 1.6, y + 0.5 + (rng() - 0.5) * 1.6, tick, rng, { sex: k % 2 ? 'M' : 'F', ...(to ? { s: 'fly', goal: 'flee', z: 0.8, tx: to[0] + (rng() - 0.5) * 0.8, ty: to[1] + (rng() - 0.5) * 0.8 } : { s: 'rest', out: 1, t: 10 + k * 12 }) }));
  return 'Soltaste dos parejas de escarabajos: huelen la carroña, vuelan hasta ahí y se comen las larvas de mosca';
}
function shoreFrom(grid, x, y) {
  for (let r = 1; r < Math.max(grid.w, grid.h); r++) for (let k = 0, n = 8 * r; k < n; k++) { const a = k / n * 6.283, tx = Math.floor(x + Math.cos(a) * r) + 0.5, ty = Math.floor(y + Math.sin(a) * r) + 0.5; if (good(grid, tx, ty)) return [tx, ty]; }
  return null;
}

// ---- guardar y contar ----
export const packBeetle = b => ({ s: b.s === 'pupa' || b.s === 'under' ? b.s : 'rest', g: b.g == null ? undefined : r2(b.g), up: b.up, hd: b.hd, ate: b.ate, wooAt: b.wooAt, sp: b.sp ? { ...b.sp } : undefined });
export const packBeetleEggs = l => (l ?? []).map(e => ({ ...e, x: r2(e.x), y: r2(e.y) }));

const MEAL = { larva: 'comiéndose una larva de mosca', huevos: 'comiendo huevos de mosca', carne: 'comiendo un poco de carne, porque no encontró larvas', cría: 'comiéndose a una cría de su especie: son muchos y no alcanza la comida' };
const GOAL = { bury: 'buscando dónde enterrarse a descansar', lay: 'buscando dónde enterrar sus huevos', pupate: 'buscando dónde enterrarse para hacerse pupa', mate: 'yendo a buscar a una hembra', eggs: 'yendo a comer huevos de mosca', meat: 'yendo a comer carne', smell: 'siguiendo el olor de la carroña', memory: 'volviendo a un lugar donde comió bien', flee: 'escapando', look: 'buscando el olor de alguna carroña' };
const doing = b => (b.tired ? 'rendido: descansa en el suelo' : b.s === 'under' ? 'enterrado, descansando: así gasta muy poco' : b.s === 'play' ? 'haciéndose el muerto, con las patas recogidas' : b.s === 'eat' ? MEAL[b.meal] ?? 'comiendo'
  : b.s === 'hunt' ? (b.prey?.k === 'beetle' ? 'detrás de una cría de su especie' : 'detrás de una larva de mosca') : b.s === 'fly' ? `volando: ${GOAL[b.goal] ?? 'buscando dónde bajar'}` : b.s === 'walk' ? GOAL[b.goal] ?? 'caminando' : 'quieto, olfateando');
export function beetleText(b, tick) {
  if (b.s === 'pupa') return `<strong>Pupa de escarabajo</strong>enterrada: ${(b.up - tick) / DAY < 0.2 ? 'ya está por salir el escarabajo' : 'adentro se está volviendo escarabajo'}`;
  if (b.young) return `<strong>Larva de escarabajo</strong>${doing(b)} · Creció ${Math.round((b.g ?? 0) * 100)}%. Caza larvas de mosca, como sus padres; después se entierra y sale escarabajo`;
  return `<strong>Escarabajo</strong>${doing(b)} · ${b.ate ? `Lleva comidas ${b.ate} ${b.ate === 1 ? 'larva' : 'larvas'} de mosca. ` : ''}Encuentra la carroña por el olor y se come las larvas y los huevos de mosca. Si lo asustan, se hace el muerto`;
}
export function beetleThought(b) {
  const hungry = (b.vf ?? 1) < 0.35;
  if (b.s === 'pupa') return 'Estoy cambiando bajo la tierra. Cuando salga, voy a tener alas.';
  if (b.s === 'play') return 'No me muevo. Que crea que estoy muerto.';
  if (b.s === 'eat') return b.meal === 'carne' ? 'No encontré larvas: algo de carne sirve.' : b.meal === 'cría' ? 'No había otra cosa que comer.' : 'Una menos. ¡Qué rica!';
  if (b.s === 'hunt') return '¡Ahí se mueve una! La agarro.';
  if (b.goal) return { bury: 'Ya está. Me entierro un rato.', lay: 'Acá hay larvas de sobra para mis crías: busco dónde enterrar los huevos.', pupate: 'Ya comí bastante: me entierro a cambiar.', mate: 'Huelo a una hembra cerca. Voy.', eggs: 'Huevos de mosca: esos no se escapan.', meat: 'No hay larvas y tengo hambre: pruebo la carne.',
    smell: 'Huele a carroña con larvas. Voy para allá.', memory: 'Una vez comí bien por ahí. Vuelvo a ver.', flee: '¡Me vio! Me voy.', look: hungry ? 'Tengo mucha hambre y no huelo nada: pruebo más lejos.' : 'Salgo a ver qué se huele por ahí.' }[b.goal] ?? 'Voy para allá.';
  if (b.s === 'under') return hungry ? 'Tengo hambre, pero no huelo ninguna carroña. Espero acá abajo.' : 'Acá abajo estoy fresco y nadie me ve.';
  return hungry ? 'Tengo hambre. ¿Dónde habrá larvas?' : 'Muevo las antenas, a ver qué se huele.';
}
