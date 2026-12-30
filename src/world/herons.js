// Garza: la cazadora de ranas de las lagunas. De día se para en la orilla con las patas en el agua, quieta como un
// palo, y espera: cuando una rana se asoma o un renacuajo pasa cerca, estira el cuello de golpe y lo ensarta con el pico.
// Si no le sale nada, camina despacio unos pasos por la orilla; si en esa laguna ya no quedan ranas, vuela a otra.
// Prefiere las ranas y los renacuajos; cuando no hay, se arregla con alguna carpa chica (así no se muere de
// hambre). De noche duerme arriba de un árbol cerca del agua.
// Una vez por año la pareja hace el nido en ese árbol; los pichones se quedan arriba hasta que vuelan, los padres les traen
// comida, y más grandes los jóvenes se van a buscar su propia laguna. Cada garza es un individuo: su carácter, su memoria,
// sus gustos (taste) y lo que aprende cazando (learnHunt), como cualquier criatura.
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatch } from './hatching.js';
import { rateLake, lakesFor } from './habitat.js';
import { toNest, bringStep, cruise } from './bite.js';
import { breedBlockC } from '../ai/vitality.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { treeAt } from './trees.js';
import { PD, YEAR } from '../core/calendar.js?v=754';
import { fed } from './vitals.js';
import { axoHidden, axoSlips, axolotlScare } from './axolotls.js?v=754';
import { frogLake, ringOf, waterBeside, fly3, perchOf } from './critters.js';
import { die, attacked } from './critter-mind.js';
import { taste, ate, mealFrac } from '../ai/diet.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { hasNestlings } from './critter-life.js';
import { waterDepth, wadeClear, wadeSpot, WADE_MAX } from './wading.js';
import { heronTrick, trickStep, heronRival, alarmCue } from '../ai/wild-ethology.js';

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
function shoreSpot(grid, L, rng, near = null) {
  const ring = ringOf(grid, L).tiles;
  for (let k = 0; k < 30 && ring.length; k++) {
    const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
    if (near && Math.hypot(x - near[0], y - near[1]) > 7 && k < 20) continue;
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
const NECK = 0.62, CREEP = 0.035;                                         // hasta dónde llega el pico, y el paso cuando acecha
const ODDS = { axolotl: 0.35, frog: 0.3, tadpole: 0.4, carpa: 0.45, pezsol: 0.45, trucha: 0.35, piranha: 0.35 };   // la rana muchas veces la ve venir y se tira al agua

export function heronStep(grid, rng, o, tick, env) {
  const list = grid.critters, L = grid.lakes[o.L];
  if (o.young && o.nest) {                                               // el pichón, en el nido
    if (o.home >= 0) { const [x, y, z] = perchOf(grid, o.home); o.x = (x + perchOf(grid, o.home, true)[0]) / 2; o.y = y; o.z = z; }
    o.s = 'nest'; return;
  }
  if (o.home >= 0 && bringStep(grid, o, perchOf(grid, o.home), fly3, fed, FLY_V, true)) return;   // con el buche lleno, al nido
  if (o.s === 'bring') { o.s = 'wade'; o.kidMeal = 0; }
  if (!L || !frogLake(L)) {                                              // se secó su laguna: a otra
    const to = pickLake(grid, list, o);
    if (!to) { o.s = 'wade'; return; }
    goLake(grid, o, to, rng);
  }
  const day = env.hour >= 6 && env.hour < 19.5;
  const sitting = env.phase === 0 && o.sex === 'F' && o.eggs;           // la hembra empolla (de noche y a ratos de día)
  if ((!day || (sitting && rng() < 0.002)) && o.s !== 'roost' && o.s !== 'home' && o.s !== 'fly') {
    if (o.home == null || o.home < 0 || !holdsHeron(grid, o.home)) o.home = roostNear(grid, grid.lakes[o.L], rng);
    if (o.home >= 0) { const [x, y, z] = perchOf(grid, o.home, o.sex === 'F'); o.s = 'home'; o.tx = x; o.ty = y; o.tz = z; }
  }
  switch (o.s) {
    case 'home':
      if (cruise(o, o.tx, o.ty, o.tz, FLY_V, fly3)) { o.s = 'roost'; o.t = 0; }
      return;
    case 'roost':
      if (day && !(sitting && env.hour > 11 && env.hour < 15)) { const p = shoreSpot(grid, grid.lakes[o.L], rng); if (p) { o.s = 'fly'; o.tx = p[0]; o.ty = p[1]; o.tz = 0; o.next = 'wade'; } }
      return;
    case 'fly':
      if (glideTo(o)) { o.s = o.next ?? 'wade'; o.t = 40 + Math.floor(rng() * 60); o.next = null; }
      return;
    case 'walk': {
      const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
      if (d < STEP_V) { o.s = 'wade'; o.t = 80 + Math.floor(rng() * 120); return; }
      const nx = o.x + dx / d * STEP_V, ny = o.y + dy / d * STEP_V;
      if (waterDepth(grid, nx, ny) > WADE_MAX) { o.s = 'wade'; o.t = 40; return; }   // más allá no hace pie
      o.x = nx; o.y = ny; o.face = dx >= 0 ? 1 : -1;
      if (tick % 6 === 0) { const p = preyAt(grid, list, o); if (p) { o.s = 'wade'; o.t = 1; } }   // vio algo: se queda quieta
      return;
    }
    case 'stir': case 'bait': {                                          // revolviendo el barro o esperando con la carnada
      if (trickStep(grid, rng, o, tick)) { o.s = 'wade'; o.t = 20; return; }
      const p = tick % 5 === 0 ? preyAt(grid, list, o) : null;
      if (p) aim(o, p, tick);
      return;
    }
    case 'strike': {                                                     // se le acerca a pasos largos, sin ruido, hasta que el cuello alcanza
      const c = o.prey, d = c && !c.gone ? Math.hypot(c.x - o.x, c.y - o.y) : 0;
      if (d > NECK) {
        const nx = o.x + (c.x - o.x) / d * CREEP, ny = o.y + (c.y - o.y) / d * CREEP;
        o.creep = (o.creep ?? 0) + 1; o.face = c.x >= o.x ? 1 : -1;
        if (o.creep > 70 || d > 3 || waterDepth(grid, nx, ny) > WADE_MAX || !grid.inside(Math.floor(nx), Math.floor(ny))) { o.prey = null; o.creep = 0; o.s = 'wade'; o.t = 20; return; }   // muy hondo, o se le fue
        o.x = nx; o.y = ny; return;
      }
      if (--o.t > 0) return;
      o.creep = 0;
      strike(grid, rng, o, tick, env);
      return;
    }
    case 'eat':
      if (--o.t <= 0 && !((o.kidMeal ?? 0) >= 0.3 && toNest(grid, o, 'back'))) { o.s = 'wade'; o.t = 30 + Math.floor(rng() * 50); }   // junta un buche y lo lleva
      return;
    case 'back': { const p = shoreSpot(grid, L, rng); if (p) { o.s = 'fly'; o.tx = p[0]; o.ty = p[1]; o.tz = 0; o.next = 'wade'; } else o.s = 'wade'; }
      return;
  }
  // quieta en la orilla, esperando
  o.s = 'wade';
  if (tick % 40 === 0) {
    const deep = waterDepth(grid, o.x, o.y);
    if (!deep || deep > WADE_MAX) { const p = shoreSpot(grid, L, rng, [o.x, o.y]); if (p) { goSpot(grid, o, p); return; } }   // el lago subió o bajó, o la soltaron ahí: busca dónde hace pie
    const out = heronRival(grid, o, tick);                               // otra se le metió a pescar al lado: una se va
    if (out) {
      out.lostAt = tick; const to = tied(grid, out) ? null : pickLake(grid, list.filter(c => c.k !== 'heron' || c !== o), out);
      if (to && to.id !== out.L) goLake(grid, out, to, rng);
      else { const p = shoreSpot(grid, L, rng); if (p) { out.s = 'fly'; out.tx = p[0]; out.ty = p[1]; out.tz = 0; out.next = 'wade'; } }
      if (out === o) return;
    }
  }
  if ((o.vf ?? 0.6) > (hasNestlings(grid, o) ? 0.9 : 0.7)) { if (--o.t <= 0) { o.t = 200; } return; }   // sin hambre: descansa parada (caza cuando tiene hambre o pichones que alimentar)
  if (tick % 5 === 0) {
    const p = preyAt(grid, list, o);
    if (p) { aim(o, p, tick); return; }
  }
  if (--o.t > 0) return;
  o.miss = (o.miss ?? 0) + 1;
  if (heronTrick(grid, rng, o, tick, waterBeside(grid, o.x, o.y) ?? waterBeside(grid, Math.floor(o.x) + 0.5, Math.floor(o.y) + 0.5))) return;
  if (o.miss >= 5 && (o.vf ?? 0.6) < 0.75) {                          // acá ya no sale nada: a otra laguna (con nido, solo a una cerca)
    const to = pickLake(grid, list, o, tied(grid, o) ? 30 : 1e9);
    if (to && to.id !== o.L) { goLake(grid, o, to, rng); return; }
    o.miss = 2;
  }
  const seen = preyAt(grid, list, o, 5);                                       // vio algo moverse más allá: se acerca por la orilla
  const p = shoreSpot(grid, L, rng, seen ? [seen.c.x, seen.c.y] : [o.x, o.y]);   // (si no, unos pasos por la orilla)
  if (p) goSpot(grid, o, p);
  else o.t = 100;
}
function aim(o, p, tick) { o.trick = o.s === 'bait' || o.s === 'stir' ? o.s : null; o.s = 'strike'; o.t = 4; o.creep = 0; o.prey = p.c; o.pid = p.id; o.face = p.c.x >= o.x ? 1 : -1; o.look = { x: p.c.x, y: p.c.y, until: tick + 30 }; }
function strike(grid, rng, o, tick, env) {
  const p = o.prey, id = o.pid; o.prey = null;
  if (!p || p.gone || Math.hypot(p.x - o.x, p.y - o.y) > NECK + 0.3) { o.s = 'wade'; o.t = 20; return; }
  if (p.k === 'pfish') alarmCue(grid, env.pond?.get(o.L)?.fish, p, o, tick, rng, 'heron');   // los otros peces se enteran
  if (rng() < (ODDS[id] ?? 0.4) * 0.6 + huntSkill(o, id, ODDS[id] ?? 0.4) * 0.4) {   // la práctica ayuda un poco; la suerte, mucho
    if (p.k === 'axolotl' && axoSlips(grid, p, o, tick, rng)) { fed(o, 0.03); o.s = 'eat'; o.t = 20; o.ate = id; return; }   // se le escapó dejándole un pedazo
    die(p, 'garza'); const mf = mealFrac('heron', id, p.sz ?? 1);
    if (o.trick === 'bait') o.bait = Math.min(1, (o.bait ?? 0.2) + 0.08);   // le salió: la próxima vez se anima más
    fed(o, mf); ate(o, id, true, mf); learnHunt(o, id, true); if (hasNestlings(grid, o)) o.kidMeal = Math.min(0.9, (o.kidMeal ?? 0) + mf * 0.6);
    o.s = 'eat'; o.t = 25 + Math.floor(rng() * 25); o.miss = 0; o.ate = id; o.fedAt = tick;
  } else {
    learnHunt(o, id, false); ate(o, id, false);
    if (p.k === 'frog') { attacked(p, o.x, o.y, tick, 'heron'); env.dive?.(p); }   // la rana se salvó: se tira al agua y ahora le tiene miedo a la garza
    else if (p.k === 'axolotl') axolotlScare(grid, rng, p, o, tick);
    else p.hide = 60;                                                    // el pez o el renacuajo se va al fondo
    o.s = 'wade'; o.t = 60 + Math.floor(rng() * 60);
  }
}
// La laguna con más ranas y renacuajos (las cercanas pesan más).
const tied = (grid, o) => o.home >= 0 && (!!o.eggs || hasNestlings(grid, o) || onesOf(grid, 'heron').some(c => c.k === 'heron' && c.eggs && c.home === o.home && !c.gone));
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
  // Primavera: las parejas bien comidas ponen 2 o 3 huevos en el nido del árbol; a los 4 días nacen los pichones.
  if (env.phase === 0 && env.sd === PD[1] && !cs.bred?.heron) {
    (cs.bred ??= {}).heron = true;
    for (const f of herons) {
      if (f.sex !== 'F' || f.young || (f.vf ?? 0) < 0.45 || breedBlockC(f) || f.home == null || f.home < 0) continue;
      const m = herons.find(c => c.sex === 'M' && !c.young && c.L === f.L && (c.vf ?? 0) > 0.35);
      if (!m) continue;
      f.eggs = { n: 2 + (rng() < 0.4 ? 1 : 0), at: tick, dad: m.e }; m.home = f.home;
      news ??= 'Una pareja de garzas hizo su nido arriba de un árbol, al lado de la laguna';
    }
  }
  for (const f of herons) if (f.eggs && tick - f.eggs.at >= 4 * TICKS_PER_DAY) {
    const [x, y, z] = perchOf(grid, f.home);
    for (let k = 0; k < f.eggs.n; k++) list.push(hatch(newHeron(rng() < 0.5 ? 'M' : 'F', x, y, rng, { z, young: true, nest: true, home: f.home, L: f.L, born: tick, mom: null, s: 'nest', vf: 0.7, par: null }), tick, k));
    f.eggs = null; news ??= 'Nacieron pichones de garza en el nido: los padres les traen ranitas y renacuajos';
  }
  // Los pichones dejan el nido, y los jóvenes buscan su propia laguna.
  for (const c of herons) if (c.young && c.nest && tick - (c.born ?? 0) > YEAR * 0.25) { c.nest = false; c.s = 'wade'; c.z = 0; const p = shoreSpot(grid, grid.lakes[c.L] ?? lakes[0], rng); if (p) { c.x = p[0]; c.y = p[1]; } }
  for (const c of herons) if (c.young && !c.nest && tick - (c.born ?? 0) > YEAR * 0.45) { c.young = false; const to = pickLake(grid, list, c); if (to) goLake(grid, c, to, rng); }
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
export const HERON_DOING = {
  stir: 'revolviendo el barro con una pata, para que salgan los peces escondidos', bait: 'pescando con carnada: puso una pluma en el agua y espera',
  wade: 'quieta en la orilla con las patas en el agua, esperando que se asome una rana', walk: 'caminando despacio por la orilla',
  strike: '¡estira el cuello de golpe!', eat: 'tragándose lo que cazó', fly: 'volando, con el cuello recogido', home: 'volando a su árbol',
  roost: 'durmiendo arriba de un árbol, al lado de la laguna', nest: 'en el nido, arriba del árbol',
};
