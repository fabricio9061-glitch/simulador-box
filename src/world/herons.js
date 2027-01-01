// Garza: la cazadora de ranas de las lagunas. De día se para en la orilla con las patas en el agua, quieta como un
// palo, y espera: cuando una rana se asoma o un renacuajo pasa cerca, estira el cuello de golpe y lo ensarta con el pico.
// Si no le sale nada, camina despacio unos pasos por la orilla; si en esa laguna ya no quedan ranas, vuela a otra.
// Prefiere las ranas y los renacuajos; cuando no hay, se arregla con alguna carpa chica (así no se muere de
// hambre). De noche duerme arriba de un árbol cerca del agua.
// Qué hace en cada momento lo decide ella (ai/heron-mind.js): pescar, descansar, dormir, irse a otra laguna, buscar pareja, hacer el nido o
// turnarse con los huevos. Acá está el cuerpo: cómo lo hace. Los pichones se quedan arriba hasta que vuelan y los padres les traen comida.
// Cada garza es un individuo: su carácter, su memoria, sus gustos (taste) y lo que aprende cazando (learnHunt), como cualquier criatura.
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatch } from './hatching.js';
import { rateLake, lakesFor } from './habitat.js';
import { toNest, bringStep, cruise } from './bite.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { treeAt } from './trees.js';
import { YEAR } from '../core/calendar.js?v=883';
import { fed } from './vitals.js';
import { axoHidden, axoSlips, axolotlScare } from './axolotls.js?v=883';
import { frogLake, ringOf, waterBeside, fly3, perchOf } from './critters.js';
import { die, attacked, mindOfC } from './critter-mind.js';
import { dangerAt } from '../ai/mind.js';
import { taste, ate, mealFrac } from '../ai/diet.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { hasNestlings } from './critter-life.js';
import { waterDepth, wadeClear, wadeSpot, WADE_MAX } from './wading.js';
import { heronWant, betterWater, learnWater, learnHour, mateOf, clutchOf, chicksOf, cryOf, stays, lets, season, TWIGS } from '../ai/heron-mind.js';
import { floatText } from '../core/fx.js';
import { heronTrick, trickStep, alarmCue } from '../ai/wild-ethology.js';
import { spoil, cracks, leaveEgg, nestId } from './egg-fate.js';

const STEP_V = 0.012, FLY_V = 0.07;
// Cada una con sus gustos: la mayoría prefiere los peces, que son casi todo lo que come una garza de verdad (biokids.umich.edu, Ardea cinerea); otras, las ranas o los renacuajos.
const tasteOf = rng => { const r = v => Math.round(v * 100) / 100, k = rng(), fav = k < 0.6 ? 'carpa' : k < 0.88 ? 'frog' : 'tadpole', of = (id, lo) => r(fav === id ? 1.6 : lo + rng() * 0.2); return { fav, like: { carpa: of('carpa', 1), trucha: r(1 + rng() * 0.2), pezsol: r(1 + rng() * 0.2), frog: of('frog', 0.8), tadpole: of('tadpole', 0.8) }, tried: {} }; };
export const newHeron = (sex, x, y, rng, extra = {}) => (being({ k: 'heron', x, y, z: 0, s: 'wade', t: 60, face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, miss: 0, taste: tasteOf(rng), ...extra }));

// Un árbol cerca de la laguna para dormir y anidar (ni un cactus, ni un helecho, ni una mata alta: ahí quedaría parada en el aire).
const FRAIL = new Set(['saguaro', 'fern', 'bush']), holdsHeron = (grid, i) => !!grid.tree[i] && !FRAIL.has(treeAt(grid, i)?.[0]);
function roostNear(grid, L, rng) {
  const ring = ringOf(grid, L).tiles;
  for (let k = 0; k < 60 && ring.length; k++) {
    const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w, y = (i / grid.w) | 0;
    for (let r = 1; r <= 8; r++) for (let a = 0; a < 8; a++) {
      const tx = x + Math.round(Math.cos(a * 0.785 + k) * r), ty = y + Math.round(Math.sin(a * 0.785 + k) * r);
      if (grid.inside(tx, ty) && ty >= 3 && holdsHeron(grid, ty * grid.w + tx) && !grid.built?.[ty * grid.w + tx]) return ty * grid.w + tx;
    }
  }
  return -1;
}
// Un lugar de la orilla, con el agua al lado (donde se para a esperar).
function shoreSpot(grid, L, rng, near = null, within = 7) {
  const ring = ringOf(grid, L).tiles;
  for (let k = 0; k < (within < 7 ? 160 : 30) && ring.length; k++) {
    const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
    if (near && Math.hypot(x - near[0], y - near[1]) > within && k < (within < 7 ? 150 : 20)) continue;
    const w = waterBeside(grid, x, y), p = w && wadeSpot(grid, x, y, w, rng);
    if (p) return [...p, w];                                             // en lo bajito, con las patas en el agua
  }
  return null;
}
// Hasta ahí, vadeando si hay por dónde; si hay que cruzar lo hondo, de un vuelo corto.
function goSpot(grid, o, p) {
  o.tx = p[0]; o.ty = p[1];
  if (wadeClear(grid, o.x, o.y, o.tx, o.ty)) { o.s = 'walk'; return; }
  o.s = 'fly'; o.tz = 0; o.next = 'wade';
}
// Vuela: toma altura, cruza y baja al llegar. true: ya se posó.
function glideTo(o) {
  const v = FLY_V * (o.sk ?? 1), dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), k = d > v ? v / d : 1;
  o.x += dx * k; o.y += dy * k; if (Math.abs(dx) > 0.01) o.face = dx > 0 ? 1 : -1;
  const up = Math.min(1.6, (d - d * k) * 0.6); o.z += Math.max(-0.06, Math.min(0.04, up - o.z));
  if (d > v || o.z > 0.03) return false;
  o.z = 0; return true;
}
// Ranas y renacuajos (y peces chicos) de una laguna: cuántos hay (para elegir adónde volar).
function preyIn(list, L) {
  let n = 0;
  for (const c of list) if (!c.gone && c.L === L.id && ((c.k === 'frog' && c.s !== 'hib') || c.k === 'tadpole')) n++;
  return n;
}
// La presa a tiro del pico: una rana en la orilla, un renacuajo o una carpa chica en el agua baja.
function preyAt(grid, list, o, far = 1) {
  let best = null, bs = 0;
  for (const c of list) {
    if (c.gone || c.L !== o.L) continue;
    let id, r;
    if (c.k === 'frog' && (c.s === 'sit' || c.s === 'jump' || c.s === 'flee') && (c.z ?? 0) < 0.4) { id = 'frog'; r = 2.4 * far; }
    else if (c.k === 'tadpole') { id = 'tadpole'; r = 2 * far; }
    else if (c.k === 'pfish' && (c.sp === 0 || c.sp === 10 || ((c.sp === 1 || c.sp === 5) && (c.sz ?? 1) < 0.7)) && !(c.hide > 0)) { id = c.sp === 0 ? 'carpa' : c.sp === 10 ? 'pezsol' : c.sp === 5 ? 'piranha' : 'trucha'; r = 2.2 * far; }   // carpas y truchas chicas
    else if (c.k === 'axolotl' && !axoHidden(c)) { id = 'axolotl'; r = 2 * far; }
    else continue;
    const d = Math.hypot(c.x - o.x, c.y - o.y);
    if (d > r || waterDepth(grid, c.x, c.y) > WADE_MAX + NECK) continue;   // donde no hace pie ni llega con el cuello, no la busca
    const s = taste(o, id) * (0.5 + huntSkill(o, id, ODDS[id])) / (0.5 + d);   // la que más le gusta, la que mejor le sale y la más cerca
    if (s > bs) { bs = s; best = { c, id }; }
  }
  return best;
}
const spy = (grid, o) => { const p = preyAt(grid, grid.critters, o, 6); return p && [p.c.x, p.c.y]; };   // algo que se mueve en lo bajito, hasta unos doce pasos
const NECK = 0.62, CREEP = 0.035;                                         // hasta dónde llega el pico, y el paso cuando acecha
const ODDS = { axolotl: 0.35, frog: 0.3, tadpole: 0.4, carpa: 0.45, pezsol: 0.45, trucha: 0.35, piranha: 0.35 };   // la rana muchas veces la ve venir y se tira al agua

// Va volando a un lugar de un árbol; then: qué hace cuando se posa.
function goTree(grid, o, i, then = null, mid = false) {
  const [x, y, z] = perchOf(grid, i, o.sex === 'F'); o.s = 'home'; o.wooing = undefined;
  o.tx = mid ? (x + perchOf(grid, i, o.sex !== 'F')[0]) / 2 : x; o.ty = y; o.tz = z; o.then = then;
}
// El árbol donde duerme y, si es macho, el que ofrece para el nido: mira unos cuantos y se queda con el que más cerca le queda y donde nunca la asustaron.
function pickTree(grid, o, rng, tick) {
  const L = grid.lakes[o.L]; let best = -1, bs = -1e9;
  if (o.home >= 0 && holdsHeron(grid, o.home)) return o.home;
  if (L) for (let k = 0; k < 5; k++) { const i = roostNear(grid, L, rng); if (i < 0) break; const x = i % grid.w, y = (i / grid.w) | 0, s = -Math.hypot(x - o.x, y - o.y) * 0.05 - dangerAt(o, x, y, tick) - (onesOf(grid, 'heron').some(c => c !== o && !c.gone && c.home === i) ? 1 : 0); if (s > bs) { bs = s; best = i; } }
  return (o.home = best);
}
// Baja del árbol, o cruza volando, hasta un lugar de la orilla.
function toShore(grid, o, rng, near = null, within = 7) {
  const L = grid.lakes[o.L], p = L && shoreSpot(grid, L, rng, near, within); if (!p) return false;
  o.s = 'fly'; o.tx = p[0]; o.ty = p[1]; o.tz = 0; o.next = 'wade'; return true;
}
// Los huevos: mientras alguno de los dos está echado, maduran; si se enfrían mucho rato, se pierden.
function eggStep(grid, rng, o, tick) {
  const E = o.eggs, m = mateOf(o);
  if (o.sit || m?.sit && m.home === o.home) E.cold = Math.max(0, (E.cold ?? 0) - 10);
  else { E.cold = (E.cold ?? 0) + 20; E.cc = (E.cc ?? 0) + 20; if (E.cold > 300) E.at += 20; }
  if (E.cold > TICKS_PER_DAY * 0.6 || !holdsHeron(grid, o.home)) { if (holdsHeron(grid, o.home)) for (let q = 0; q < E.n; q++) leaveEgg(grid, 'heron', 'rot', tick, { nest: nestId('heron', o.home), cold: 1 }); o.eggs = null; o.sit = undefined; if (m) m.sit = undefined; return null; }
  const at = { nest: nestId('heron', o.home) };
  if ((o.sit || m?.sit) && cracks(rng, 'heron', o.sit ? o : m, 20 / (4 * TICKS_PER_DAY) * E.n)) { leaveEgg(grid, 'heron', 'broken', tick, at); if (--E.n <= 0) { o.eggs = null; o.sit = undefined; if (m) m.sit = undefined; return null; } }
  if (tick - E.at < 4 * TICKS_PER_DAY) return null;
  const [x, y, z] = perchOf(grid, o.home);
  const bad = (E.cc ?? 0) / (4 * TICKS_PER_DAY); let born = 0;
  for (let k = 0; k < E.n; k++) { const why = spoil(rng, 'heron', bad); if (why) { leaveEgg(grid, 'heron', why, tick, { ...at, ...(why === 'rot' && bad > 0.2 ? { cold: 1 } : {}) }); continue; } grid.critters.push(hatch(newHeron(rng() < 0.5 ? 'M' : 'F', x, y, rng, { z, young: true, nest: true, home: o.home, L: o.L, born: tick, mom: null, s: 'nest', vf: 0.7, par: null }), tick, born++)); }
  o.eggs = null; if (!born) { o.sit = undefined; if (m) m.sit = undefined; return null; }
  return 'Nacieron pichones de garza en el nido: los padres les traen ranitas y renacuajos';
}
const patience = (o, rng) => Math.round((90 + rng() * 100) * (1.4 - mindOfC(o).active * 0.8) * (o.young ? 0.7 : 1));   // cuánto espera quieta antes de probar otra cosa
// Hace lo que quiere hacer.
function act(grid, rng, o, tick, env, up) {
  const list = grid.critters, L = grid.lakes[o.L], m = mindOfC(o);
  const seen = o.t > 0 && up ? null : preyAt(grid, list, o, 1.6), lakes = grid.lakes.filter(frogLake), at = q => { const i = ringOf(grid, q).tiles[0]; return i == null ? null : [i % grid.w, (i / grid.w) | 0]; };
  const move = betterWater(o, lakes, at, q => rateLake(grid, 'heron', q) === 'bad', tick);
  const was = o.want, [want, to] = heronWant(grid, rng, o, tick, env, { prey: seen ? 1 : 0, move, up });
  o.t = 50 + Math.floor(rng() * 50);
  if ((want === 'Sleep' || want === 'Rest' || want === 'Brood') && (o.kidMeal ?? 0) > 0.04 && toNest(grid, o, 'back')) return;   // antes de descansar, lo que tenga en el buche va al nido
  if (want !== 'Brood' && want !== 'Lay' && o.sit) o.sit = undefined;
  if (want !== 'Court') o.wooing = undefined;
  switch (want) {
    case 'Sleep':
      if (up && o.on === o.home) return;
      if (pickTree(grid, o, rng, tick) >= 0) goTree(grid, o, o.home);
      return;
    case 'Brood':
      if (o.sit) return;
      goTree(grid, o, o.home, 'brood', true); return;
    case 'Lay':
      if (up && o.on === o.home && mateOf(o)) {
        o.eggs = { n: 2 + (rng() < 0.4 ? 1 : 0), at: tick, dad: o.mate.e, cold: 0 }; o.bredYear = o.mate.bredYear = env.year; o.sit = true; o.sitAt = tick; o.x = (perchOf(grid, o.home)[0] + perchOf(grid, o.home, true)[0]) / 2;
        return 'Una pareja de garzas hizo su nido arriba de un árbol, al lado de la laguna';
      }
      goTree(grid, o, o.home); return;
    case 'Den': {                                                        // corta una ramita de un árbol de por ahí y la lleva
      if (o.twig) { goTree(grid, o, o.home, 'build'); return; }
      let i = -1, bd = 1e9; const hx = o.home % grid.w, hy = (o.home / grid.w) | 0;
      for (let k = 0; k < 4; k++) { const j = roostNear(grid, L, rng), d = j < 0 || j === o.home ? 1e9 : Math.hypot(j % grid.w - hx, ((j / grid.w) | 0) - hy); if (d < bd) { bd = d; i = j; } }
      if (i < 0) return;
      goTree(grid, o, i, 'snap'); return;
    }
    case 'Court':
      if (o.sex === 'M') {
        if (up && o.on === o.home) { o.wooing = true; o.t = 60 + Math.floor(rng() * 60); if (rng() < 0.5) floatText(o.x, o.y - o.z, '¡Craaa!'); return; }
        if (pickTree(grid, o, rng, tick) >= 0) goTree(grid, o, o.home, 'show');
        return;
      }
      o.bride = to; goTree(grid, o, to.home, 'visit'); return;
    case 'Spar': {                                                       // se le planta: el que menos lo necesita, o el más débil, se va
      const lose = stays(o, to, tick) >= stays(to, o, tick) ? to : o, by = lose === o ? to : o;
      o.chaseAt = to.chaseAt = tick + 600; by.chased = (by.chased ?? 0) + 1; lose.lostAt = tick; lose.shooE = by.e; learnWater(lose, o.L, -0.2, tick);
      (grid.eth ??= {}).garzaEcha = (grid.eth.garzaEcha ?? 0) + 1; floatText(by.x, by.y - 1.2, '¡Craaa!'); by.face = lose.x >= by.x ? 1 : -1; by.look = { x: lose.x, y: lose.y, until: tick + 60 };
      for (let k = 0; k < 6; k++) if (toShore(grid, lose, rng) && Math.hypot(lose.tx - by.x, lose.ty - by.y) > 8) break;
      lose.t = 1; return;                                                // adónde pescar después, lo piensa cuando se posa
    }
    case 'Move': goLake(grid, o, to, rng); o.roam = undefined; return;
    case 'Hide': {                                                       // acá no se siente segura: otro pedazo de orilla, o arriba del árbol
      for (let k = 0; k < 5; k++) { const p = shoreSpot(grid, L, rng); if (p && dangerAt(o, p[0], p[1], tick) < 0.15 && Math.hypot(p[0] - o.x, p[1] - o.y) > 4) { o.s = 'fly'; o.tx = p[0]; o.ty = p[1]; o.tz = 0; o.next = 'wade'; return; } }
      if (!up && pickTree(grid, o, rng, tick) >= 0) goTree(grid, o, o.home);
      return;
    }
  }
  if (up) {                                                              // está arriba del árbol
    if (want === 'Hunt') { const s = spy(grid, o); toShore(grid, o, rng, s, s ? 2.5 : 7); }   // desde arriba ve en qué parte de la orilla se mueve algo
    else if (want === 'Explore') toShore(grid, o, rng);
    return;                                                              // (descansa o se acicala ahí mismo)
  }
  if (want === 'Explore') { const p = shoreSpot(grid, L, rng, rng() < m.curious ? null : [o.x, o.y]); if (p) goSpot(grid, o, p); return; }
  if (want !== 'Hunt') { o.t = 80 + Math.floor(rng() * 120); return; }
  o.miss = was === 'Hunt' ? o.miss ?? 0 : 0;
  o.t = patience(o, rng);
}
// Esperó y no pasó nada: anota que acá, y a esta hora, no sale; y prueba otra cosa.
function dull(grid, rng, o, tick, env) {
  const L = grid.lakes[o.L];
  o.miss = (o.miss ?? 0) + 1; learnWater(o, o.L, -0.05, tick); if (o.miss % 3 === 0) learnHour(o, env.hour, false);
  if (heronTrick(grid, rng, o, tick, waterBeside(grid, o.x, o.y) ?? waterBeside(grid, Math.floor(o.x) + 0.5, Math.floor(o.y) + 0.5))) return true;
  const s = spy(grid, o), p = shoreSpot(grid, L, rng, s ?? (o.miss % 3 ? [o.x, o.y] : null), s ? 2.5 : 7);   // vio algo moverse más allá; si no, unos pasos por la orilla, y a la tercera otra parte de la laguna
  if (p) goSpot(grid, o, p);
  return !!p;
}
// Se posó en un árbol: para qué había ido.
function perched(grid, rng, o, tick, env) {
  const then = o.then; o.then = null; o.s = 'roost'; o.t = 1; o.on = o.home;
  if (then === 'brood') {
    const pal = mateOf(o); if (!clutchOf(o) && !chicksOf(grid, o).length) return;
    if (pal?.sit) { pal.sit = undefined; pal.off = tick + Math.round(TICKS_PER_DAY * 0.25); pal.t = 1; pal.x += pal.sex === 'F' ? 0.35 : -0.35; (grid.eth ??= {}).garzaRelevo = (grid.eth.garzaRelevo ?? 0) + 1; }   // «ya estoy»: el otro queda libre
    o.sit = true; o.sitAt = tick; o.t = 60; return;
  }
  if (then === 'show') { o.wooing = true; o.t = 60; return; }
  if (then === 'snap') { o.on = -1; o.twig = true; goTree(grid, o, o.home, 'build'); return; }
  if (then === 'build') { o.twig = undefined; o.twigs = Math.min(TWIGS, (o.twigs ?? 0) + 1); return; }
  if (then === 'visit') {
    const m = o.bride; o.bride = null; o.on = -1; o.t = 60;
    if (!m || m.gone || !m.wooing || mateOf(m) || Math.hypot(m.x - o.x, m.y - o.y) > 1.5) return;   // ya no está, u otra llegó antes
    m.look = { x: o.x, y: o.y, until: tick + 90 };
    if (lets(m, o, rng)) {
      m.mate = o; o.mate = m; o.exE = m.e; m.exE = o.e; o.home = o.on = m.home; m.wooing = undefined; m.twigs = 0; m.calls = 0; o.L = m.L; m.t = 1; (grid.eth ??= {}).garzaPareja = (grid.eth.garzaPareja ?? 0) + 1;
    } else {                                                             // la echa: ella se va, y verá si vuelve a probar
      m.calls = (m.calls ?? 0) + 1; o.shunE = m.e; o.shunAt = tick; (grid.eth ??= {}).garzaNo = (grid.eth.garzaNo ?? 0) + 1; floatText(m.x, m.y - m.z, '¡Craaa!'); toShore(grid, o, rng);
    }
  }
}
export function heronStep(grid, rng, o, tick, env) {
  const list = grid.critters, L = grid.lakes[o.L];
  if (o.young && o.nest) {                                               // el pichón, en el nido
    if (o.home >= 0) { const [x, y, z] = perchOf(grid, o.home); o.x = (x + perchOf(grid, o.home, true)[0]) / 2; o.y = y; o.z = z; }
    o.s = 'nest'; return;
  }
  const news = o.eggs && (tick + o.e) % 20 === 0 ? eggStep(grid, rng, o, tick) : null;
  if (o.mate && !mateOf(o)) { o.mate = null; if (!o.eggs) o.twigs = undefined; }   // se quedó sin pareja
  if (o.home >= 0 && bringStep(grid, o, perchOf(grid, o.home), fly3, fed, FLY_V, true)) return news;   // con el buche lleno, al nido
  if (o.s === 'bring') { o.s = 'wade'; o.kidMeal = 0; }
  if (!L || !frogLake(L)) {                                              // se secó su laguna: a otra
    const to = pickLake(grid, list, o);
    if (!to) { o.s = 'wade'; return news; }
    goLake(grid, o, to, rng);
  }
  switch (o.s) {
    case 'home':
      if (cruise(o, o.tx, o.ty, o.tz, FLY_V, fly3)) perched(grid, rng, o, tick, env);
      return news;
    case 'roost':
      if (!(o.home >= 0) || o.on === o.home && !holdsHeron(grid, o.home)) { o.home = -1; o.sit = o.wooing = undefined; if (toShore(grid, o, rng)) return news; }   // se quedó sin árbol
      if (--o.t > 0) return news;
      return act(grid, rng, o, tick, env, true) ?? news;
    case 'fly':
      if (glideTo(o)) { o.s = o.next ?? 'wade'; o.t = 20 + Math.floor(rng() * 40); o.next = null; if (o.L !== o.at && o.s === 'wade') { o.at = o.L; if (preyAt(grid, list, o, 3)) learnWater(o, o.L, 0.1, tick); } }   // recién llega: mira qué hay
      return news;
    case 'walk': {
      const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
      if (d < STEP_V) { o.s = 'wade'; o.t = o.want === 'Hunt' ? patience(o, rng) : 10; return news; }
      const nx = o.x + dx / d * STEP_V, ny = o.y + dy / d * STEP_V;
      if (waterDepth(grid, nx, ny) > WADE_MAX) { o.s = 'wade'; o.t = 40; return news; }   // más allá no hace pie
      o.x = nx; o.y = ny; o.face = dx >= 0 ? 1 : -1;
      if (tick % 6 === 0 && o.want === 'Hunt') { const p = preyAt(grid, list, o); if (p) { o.s = 'wade'; o.t = 1; } }   // vio algo: se queda quieta
      return news;
    }
    case 'stir': case 'bait': {                                          // revolviendo el barro o esperando con la carnada
      if (trickStep(grid, rng, o, tick)) { o.s = 'wade'; o.t = 20; return news; }
      const p = tick % 5 === 0 ? preyAt(grid, list, o) : null;
      if (p) aim(o, p, tick);
      return news;
    }
    case 'strike': {                                                     // se le acerca a pasos largos, sin ruido, hasta que el cuello alcanza
      const c = o.prey, d = c && !c.gone ? Math.hypot(c.x - o.x, c.y - o.y) : 0;
      if (d > NECK) {
        const nx = o.x + (c.x - o.x) / d * CREEP, ny = o.y + (c.y - o.y) / d * CREEP;
        o.creep = (o.creep ?? 0) + 1; o.face = c.x >= o.x ? 1 : -1;
        if (o.creep > 70 || d > 3 || waterDepth(grid, nx, ny) > WADE_MAX || !grid.inside(Math.floor(nx), Math.floor(ny))) { o.prey = null; o.creep = 0; o.s = 'wade'; o.t = 20; return news; }   // muy hondo, o se le fue
        o.x = nx; o.y = ny; return news;
      }
      if (--o.t > 0) return news;
      o.creep = 0;
      strike(grid, rng, o, tick, env);
      return news;
    }
    case 'eat':
      if (--o.t <= 0 && !((o.kidMeal ?? 0) >= 0.3 - cryOf(grid, o) * 0.35 && toNest(grid, o, 'back'))) { o.s = 'wade'; o.t = 30 + Math.floor(rng() * 50); }   // junta un buche y lo lleva: cuanto más hambre pasan, con menos se vuelve
      return news;
    case 'back': o.s = 'roost'; o.on = o.home; o.t = 1; return news;     // ya les dio de comer: arriba, piensa qué hace ahora
  }
  // parada en la orilla
  o.s = 'wade';
  if (tick % 40 === 0) {
    const deep = waterDepth(grid, o.x, o.y);
    if (!deep || deep > WADE_MAX) { const p = shoreSpot(grid, L, rng, [o.x, o.y]); if (p) { goSpot(grid, o, p); return news; } }   // el lago subió o bajó, o la soltaron ahí: busca dónde hace pie
  }
  if (o.want === 'Hunt' && tick % 5 === 0) {
    const p = preyAt(grid, list, o);
    if (p) { aim(o, p, tick); return news; }
  }
  if (--o.t > 0) return news;
  const fishing = o.want === 'Hunt', r = act(grid, rng, o, tick, env, false) ?? news;
  if (fishing && o.want === 'Hunt' && o.s === 'wade') dull(grid, rng, o, tick, env);
  return r;
}
function aim(o, p, tick) { o.trick = o.s === 'bait' || o.s === 'stir' ? o.s : null; o.s = 'strike'; o.t = 4; o.creep = 0; o.prey = p.c; o.pid = p.id; o.face = p.c.x >= o.x ? 1 : -1; o.look = { x: p.c.x, y: p.c.y, until: tick + 30 }; }
function strike(grid, rng, o, tick, env) {
  const p = o.prey, id = o.pid; o.prey = null;
  if (!p || p.gone || Math.hypot(p.x - o.x, p.y - o.y) > NECK + 0.3) { o.s = 'wade'; o.t = 20; return; }
  const E = grid.eth ??= {}; E.garzaTira = (E.garzaTira ?? 0) + 1;
  if (p.k === 'pfish') alarmCue(grid, env.pond?.get(o.L)?.fish, p, o, tick, rng, 'heron');   // los otros peces se enteran
  if (rng() < (ODDS[id] ?? 0.4) * 0.6 + huntSkill(o, id, ODDS[id] ?? 0.4) * 0.4) {   // la práctica ayuda un poco; la suerte, mucho
    if (p.k === 'axolotl' && axoSlips(grid, p, o, tick, rng)) { fed(o, 0.03); o.s = 'eat'; o.t = 20; o.ate = id; return; }   // se le escapó dejándole un pedazo
    die(p, 'garza'); E.garzaPesca = (E.garzaPesca ?? 0) + 1; const mf = mealFrac('heron', id, p.sz ?? 1);
    if (o.trick === 'bait') o.bait = Math.min(1, (o.bait ?? 0.2) + 0.08);   // le salió: la próxima vez se anima más
    fed(o, mf); ate(o, id, true, mf); learnHunt(o, id, true); if (hasNestlings(grid, o)) o.kidMeal = Math.min(0.9, (o.kidMeal ?? 0) + mf * 0.6);
    o.s = 'eat'; o.t = 25 + Math.floor(rng() * 25); o.miss = 0; o.ate = id; o.fedAt = tick; learnWater(o, o.L, 0.12, tick); learnHour(o, env.hour, true);
  } else {
    learnHunt(o, id, false); ate(o, id, false);
    if (p.k === 'frog') { attacked(p, o.x, o.y, tick, 'heron'); env.dive?.(p); }   // la rana se salvó: se tira al agua y ahora le tiene miedo a la garza
    else if (p.k === 'axolotl') axolotlScare(grid, rng, p, o, tick);
    else p.hide = 60;                                                    // el pez o el renacuajo se va al fondo
    o.s = 'wade'; o.t = 60 + Math.floor(rng() * 60);
  }
}
// La laguna con más ranas y renacuajos (las cercanas pesan más).
const tied = (grid, o) => o.home >= 0 && (!!mateOf(o) && o.mate.home === o.home && (o.twigs ?? o.mate.twigs) != null || !!o.eggs || hasNestlings(grid, o));
function pickLake(grid, list, o, maxD = 1e9) {
  let best = null, bs = 0;
  const hx = o.home >= 0 ? o.home % grid.w : o.x, hy = o.home >= 0 ? (o.home / grid.w) | 0 : o.y;
  for (const L of grid.lakes) {
    if (!frogLake(L)) continue;
    const ring = ringOf(grid, L).tiles; if (!ring.length) continue;
    const i = ring[0], d = Math.hypot(i % grid.w - o.x, ((i / grid.w) | 0) - o.y);
    if (maxD < 1e9 && Math.hypot(i % grid.w - hx, ((i / grid.w) | 0) - hy) > maxD) continue;
    const herons = list.filter(c => c.k === 'heron' && !c.gone && c !== o && c.L === L.id && !c.young).length;
    const s = (preyIn(list, L) + 2) / (1 + d / 40) / (1 + herons * 0.8) * (rateLake(grid, 'heron', L) === 'bad' ? 0.05 : 1);   // compartir laguna con otras garzas rinde menos
    if (s > bs) { bs = s; best = L; }
  }
  return best;
}
function goLake(grid, o, L, rng) {
  const p = shoreSpot(grid, L, rng);
  if (!p) return;
  if (o.L !== L.id && !tied(grid, o)) o.home = -1;                      // otra laguna: otro árbol para dormir (salvo que tenga nido)
  if (o.L !== L.id) o.lakeAt = grid.tickNow ?? 0;
  o.L = L.id; o.s = 'fly'; o.tx = p[0]; o.ty = p[1]; o.tz = 0; o.next = 'wade'; o.miss = 0;
}

// ---- una vez por día: nidos, pichones, jóvenes que se van, llegadas ----
export function heronDay(grid, rng, list, tick, env, cs) {
  const herons = list.filter(c => c.k === 'heron' && !c.gone);
  const lakes = grid.lakes.filter(frogLake);
  let news = null;
  if (!lakes.length) return null;
  // (La pareja, el nido y los huevos los decide cada una: act y eggStep.) Terminada la crianza, cada uno sigue por su lado y el nido se va desarmando.
  for (const f of herons) if (f.mate && !season(env) && !clutchOf(f) && !chicksOf(grid, f).length) { const m = f.mate; f.mate = null; f.twigs = undefined; if (m.mate === f) { m.mate = null; m.twigs = undefined; } }
  // Los pichones dejan el nido. El joven ya grande siente ganas de irse a otra laguna (roam): cuándo y a cuál, lo decide él.
  for (const c of herons) if (c.young && c.nest && tick - (c.born ?? 0) > YEAR * 0.25) { c.nest = false; c.s = 'wade'; c.z = 0; const p = shoreSpot(grid, grid.lakes[c.L] ?? lakes[0], rng); if (p) { c.x = p[0]; c.y = p[1]; } }
  for (const c of herons) if (c.young && !c.nest && tick - (c.born ?? 0) > YEAR * 0.45) { c.young = false; c.home = -1; c.roam = true; }
  // Ninguna garza (o falta un sexo): llega una desde otra laguna lejana (no hay extinciones).
  const adults = herons.filter(c => !c.young);
  const lastIn = cs.heronIn ?? -1e9;
  if (tick - lastIn > 6 * TICKS_PER_DAY && (adults.length < 2 || !adults.some(c => c.sex === 'M') || !adults.some(c => c.sex === 'F'))) {
    const sex = adults.some(c => c.sex === 'F') ? 'M' : 'F', L = pickLake(grid, list, { x: grid.w / 2, y: grid.h / 2 }) ?? lakes[0];
    const p = shoreSpot(grid, L, rng);
    if (p) { cs.heronIn = tick; list.push(newHeron(sex, 1, p[1], rng, { L: L.id, s: 'fly', tx: p[0], ty: p[1], tz: 0, z: 1.6, next: 'wade', born: tick - Math.floor((1 + rng()) * YEAR) })); news ??= 'Llegó una garza volando desde lejos: se queda a cazar ranas en la laguna'; }
  }
  return news;
}
// El mundo arranca con una pareja (en la laguna más grande con ranas).
export function initHerons(grid, rng, list, tick) {
  const lakes = lakesFor(grid, 'heron', grid.lakes.filter(frogLake)).sort((a, b) => b.size - a.size);
  if (!lakes.length) return;
  for (let k = 0; k < 2; k++) {                                       // una pareja: el resto, si hay comida, nace de ellos
    const L = lakes[0], p = shoreSpot(grid, L, rng);
    if (p) list.push(newHeron(k % 2 ? 'F' : 'M', p[0], p[1], rng, { L: L.id, born: tick - Math.floor((1 + rng() * 3) * YEAR), t: 30 + Math.floor(rng() * 100) }));
  }
}
// Soltada por el jugador: se queda en la laguna con ranas más cercana (o vuela hasta ella).
export function releaseHeron(grid, list, x, y, rng, tick) {
  const lakes = grid.lakes.filter(frogLake);
  if (!lakes.length) return 'No hay lagunas con ranas donde pueda cazar una garza';
  const o = newHeron(rng() < 0.5 ? 'M' : 'F', x + 0.5, y + 0.5, rng, { born: tick - YEAR });
  const L = pickLake(grid, list, o) ?? lakes[0];
  o.L = L.id; list.push(o);
  const p = shoreSpot(grid, L, rng);
  if (p) { o.s = 'fly'; o.tx = p[0]; o.ty = p[1]; o.tz = 0; o.next = 'wade'; }
  return `Soltaste una garza: ${p && Math.hypot(p[0] - o.x, p[1] - o.y) > 3 ? 'vuela hasta la laguna' : 'se para en la orilla'} a cazar ranas`;
}
// Qué está haciendo, para la ficha.
export function heronDoing(o) {
  if (o.s === 'roost') return o.sit ? o.eggs || o.mate?.eggs ? 'empollando los huevos, hasta que venga el otro a relevar' : 'dándoles calor a los pichones recién nacidos'
    : o.wooing ? 'en el árbol que eligió para el nido: estira el cuello y llama a una hembra' : o.want === 'Sleep' ? HERON_DOING.roost : 'arriba de un árbol, mirando la laguna';
  if (o.s === 'home') return { brood: 'volando a cuidar el nido', snap: 'yendo a cortar una ramita para el nido', build: 'llevando una ramita para el nido', visit: 'volando a ver al macho que llama', show: 'volando al árbol que eligió para el nido' }[o.then] ?? HERON_DOING.home;
  if (o.s === 'wade' && o.want !== 'Hunt') return o.want === 'Groom' ? 'acicalándose las plumas en la orilla' : 'descansando en la orilla, sobre sus patas largas';
  return HERON_DOING[o.s];
}
export const HERON_DOING = {
  stir: 'revolviendo el barro con una pata, para que salgan los peces escondidos', bait: 'pescando con carnada: puso una pluma en el agua y espera',
  wade: 'quieta en la orilla con las patas en el agua, esperando que se asome una rana', walk: 'caminando despacio por la orilla',
  strike: '¡estira el cuello de golpe!', eat: 'tragándose lo que cazó', fly: 'volando, con el cuello recogido', home: 'volando a su árbol',
  roost: 'durmiendo arriba de un árbol, al lado de la laguna', nest: 'en el nido, arriba del árbol',
};
