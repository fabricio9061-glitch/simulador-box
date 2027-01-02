// Escorpiones: los cazadores chicos del desierto. Cómo son los de verdad, y qué se tomó de ahí:
// · Viven solos, cada uno en la cueva que cava en la arena (la entrada tiene forma de medialuna). De día y con lluvia no salen.
// · De noche esperan quietos cerca de la cueva. Casi no ven: sienten en las patas cómo tiembla la arena cuando camina un bicho,
//   corren, lo agarran con las pinzas y lo pican si se resiste. El agua la sacan de lo que comen.
// · Gastan poquísimo: con un bicho cada tanto les alcanza. Si falta comida, el grande se come al chico.
// · Pican para defenderse (al que los pisa o los quiere cazar). Duele mucho, pero no mata a uno grande y sano.
// · El macho busca a la hembra por el olor y bailan agarrados de las pinzas. Nacen vivos, blanquitos, y viajan en el lomo de la
//   madre los primeros días. Después cada uno se va y cava su cueva.
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { burst } from '../core/fx.js';
import { B } from './biomes.js';
import { icy } from './ice-isle.js';
import { YEAR } from '../core/calendar.js?v=937';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { lineDry, groundVia } from './ground-path.js';
import { treads } from './ford.js';
import { bornAt, goingHome, homeward, rateAt } from './habitat.js';
import { die, mindOfC, notices, scared } from './critter-mind.js';
import { accepts, farFor, ownHours } from '../ai/own-hours.js?v=937';
import { hunterName } from './critters.js';
import { buriedBeetle } from './beetles.js';
import { pounceOn } from './bite.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { fightBack, stepSting } from '../ai/fight.js';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { ate } from '../ai/diet.js';
import { eats } from '../data/foodweb.js';
import { openSpot, openNear, openRoute } from './open-spot.js';

const DAY = TICKS_PER_DAY;
const WALK = 0.012, RUN = 0.045, DIG = 260, FEEL = 2.6, RIDE = 2 * DAY, CARRY = 3 * DAY, ENOUGH = 60;   // FEEL: hasta dónde siente temblar la arena
const BITE = { cricket: 0.35, hopper: 0.3, caterpillar: 0.3, butterfly: 0.15, fly: 0.1, beetle: 0.2, ant: 0.07, termite: 0.08, spider: 0.15 };
const NAME = { cricket: 'un grillo', hopper: 'un saltamontes', caterpillar: 'una oruga', butterfly: 'una mariposa', fly: 'una mosca', beetle: 'un escarabajo', ant: 'una hormiga', termite: 'una termita', spider: 'una araña', scorpion: 'un escorpión más chico' };

export const newScorpion = (sex, x, y, rng, extra = {}) => (being({ k: 'scorpion', x, y, z: 0, s: 'walk', t: 0, face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, sz: 0.9 + rng() * 0.2, home: null, site: null, tx: x, ty: y, ...extra }));
export const tucked = c => c.s === 'hole' || c.s === 'ride';             // adentro de la cueva, o en el lomo de la madre: no se lo ve suelto
const upAndAbout = (o, env) => ownHours(o, env, 18.3, 6.2) && !env.wet;
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const doorOf = (grid, i) => [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.6];
const soil = (grid, i) => i >= 0 && grid.passable(i % grid.w, (i / grid.w) | 0, false) && !grid.built[i] && !grid.tree[i] && !grid.blocked?.[i] && !grid.farm?.[i] && !grid.road?.[i] && !grid.lakeWet?.[i] && !grid.brook?.[i];
// Parado, no se queda pegado a una piedra, un cactus ni un tronco: ME es lo que mide él, y DOOR, la boca de su cueva.
const ME = [0.3, 0.42, 0.03], DOOR = [0.42, 0.25, 0.25];
const roomy = (grid, i) => soil(grid, i) && !icy(grid, i) && openSpot(grid, ...doorOf(grid, i), DOOR);
const others = (grid, o) => onesOf(grid, 'scorpion').filter(c => c !== o && c.k === 'scorpion' && !c.gone);

// ---- caminar ----
// Un paso hacia (x, y). true: llegó; 'wall': no hay por dónde.
function step(grid, o, x, y, v) {
  v *= (o.sk ?? 1) * (0.6 + 0.4 * (o.sz ?? 1));
  const p = o.via?.[0]; if (p) { x = p[0]; y = p[1]; }
  const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
  if (d <= v) { o.x = x; o.y = y; if (p) { o.via.shift(); if (o.via.length) return false; o.via = null; return false; } return true; }
  const nx = o.x + dx / d * v, ny = o.y + dy / d * v;
  if (!treads(grid, o, nx, ny) && grid.passable(Math.floor(o.x), Math.floor(o.y), false)) { o.via = null; return 'wall'; }
  o.x = nx; o.y = ny; o.hx = dx / d; o.hy = dy / d;
  if (Math.abs(dx) > d * 0.15) o.face = dx > 0 ? 1 : -1;
  return false;
}
function goTo(grid, o, x, y, next, v = WALK) {
  o.via = null;
  const round = openRoute(grid, o.x, o.y, x, y, ME, (a, b) => grid.passable(Math.floor(a), Math.floor(b), false));   // rodea piedras y cactus
  if (round) { if (round.length > 1) o.via = round; } else if (!lineDry(grid, o.x, o.y, x, y)) { const way = groundVia(grid, o.x, o.y, x, y, 1500, o); if (!way?.length) return false; o.via = way.map(p => [p[0], p[1]]); }
  o.s = 'walk'; o.tx = x; o.ty = y; o.next = next; o.v = v; o.t = 1500; return true;
}
// Un lugar suelto a menos de r casillas de (cx, cy).
function spot(grid, rng, o, cx, cy, r) {
  for (let k = 0; k < 24; k++) {
    const x = cx + (rng() - 0.5) * 2 * r, y = cy + (rng() - 0.5) * 2 * r, i = tileOf(grid, x, y);
    if (soil(grid, i) && openSpot(grid, x, y, ME) && rateAt(grid, 'scorpion', x, y, o.likes) !== 'bad' && lineDry(grid, o.x, o.y, x, y)) return [x, y];
  }
  return null;
}
const lie = (o, t) => { o.s = 'wait'; o.t = t; o.next = null; o.via = null; o.tx = o.x; o.ty = o.y; };
const clearing = (grid, o) => openNear(grid, o.x, o.y, ME, 3.5, (x, y) => soil(grid, tileOf(grid, x, y)));
const fleeHome = (grid, o) => o.home != null && goTo(grid, o, ...doorOf(grid, o.home), 'home', RUN);

// ---- la cueva ----
function pickSite(grid, rng, o) {
  const all = others(grid, o); let best = null, bs = 1e9;
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(o.x + (rng() - 0.5) * 14), y = Math.floor(o.y + (rng() - 0.5) * 14), i = tileOf(grid, x, y);
    if (!roomy(grid, i) || !lineDry(grid, o.x, o.y, x + 0.5, y + 0.6)) continue;
    const near = all.some(c => { const h = c.home ?? c.site; return h != null && Math.hypot(h % grid.w - x, ((h / grid.w) | 0) - y) < 3; });   // cada uno vive solo
    const s = Math.hypot(x - o.x, y - o.y) + (near ? 12 : 0) + (rateAt(grid, 'scorpion', x, y, o.likes) === 'home' ? 0 : 5); if (s < bs) { bs = s; best = i; }
  }
  return best;
}
function makeHome(grid, rng, o) {
  const i = pickSite(grid, rng, o);
  if (i == null || !goTo(grid, o, ...doorOf(grid, i), 'dig')) { lie(o, 200); return; }
  o.site = i; o.dug = 0;
}

// ---- cazar ----
const moving = b => b.k === 'ant' || b.k === 'termite' || b.s === 'crawl' || b.s === 'hop' || b.s === 'fly' || b.s === 'go';
function feelPrey(grid, o) {
  if ((o.vf ?? 1) > 0.95) return null;
  const reach = FEEL * (0.6 + 0.4 * (o.sz ?? 1)); let best = null, bd = reach;
  for (const b of grid.bugs ?? []) {
    if (!BITE[b.k] || b.gone || (b.z ?? 0) > 0.15 || b.s === 'wing' || buriedBeetle(b)) continue;
    const d = Math.hypot(b.x - o.x, b.y - o.y) * (moving(b) ? 1 : 1.8);   // el que está quieto casi no hace temblar la arena
    if (d < bd) { bd = d; best = b; }
  }
  if (!best && (o.vf ?? 1) < 0.5) for (const c of onesOf(grid, 'scorpion')) {        // con hambre, uno de los suyos, si es bastante más chico
    if (c.k !== 'scorpion' || c === o || c.gone || tucked(c) || c.mom === o || (c.sz ?? 1) > (o.sz ?? 1) * 0.62) continue;
    const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < bd) { bd = d; best = c; }
  }
  return best;
}
function catchIt(grid, rng, o, b, tick) {
  if (rng() > (b.k === 'fly' || b.k === 'hopper' || b.k === 'butterfly' ? 0.55 : 0.85)) { o.prey = null; if (b.k !== 'scorpion' && b.s === 'sit') b.t = 0; lie(o, 60); return; }   // se le escapó
  die(b, 'escorpión'); burst(b.x, b.y, 'dust');
  const n = b.k === 'scorpion' ? 0.4 : BITE[b.k];
  o.prey = null; o.meal = Math.min(0.5, n / (0.4 + 0.6 * (o.sz ?? 1))); o.ate = b.k; o.stung = b.k === 'cricket' || b.k === 'hopper' || b.k === 'scorpion' ? tick : null;
  o.caught = (o.caught ?? 0) + 1; ate(o, b.k, true, n); tallyMove(grid, 'escorpionCaza');
  const p = openSpot(grid, o.x, o.y, ME) ? null : clearing(grid, o);        // contra un cactus o una piedra: se lo lleva a un claro
  if (p && goTo(grid, o, p[0], p[1], 'eat')) return;
  o.s = 'eat'; o.t = 60 + Math.round(n * 500);
}

// ---- pareja ----
const ready = (o, env) => !o.young && !o.mom && o.bredYear !== env.year && (o.vf ?? 0) > 0.4 && !breedBlockC(o);
const willing = (f, env, tick) => f.sex === 'F' && ready(f, env) && f.preg == null && !f.kids && !f.mate2 && tick > (f.noT ?? 0);
function findBride(grid, o, env, tick) {
  let best = null, bd = 26;                                              // la encuentra por el olor
  for (const f of others(grid, o)) if (willing(f, env, tick) && f.s !== 'dig' && o.no !== f.e) { const d = farFor(o, f, Math.hypot(f.x - o.x, f.y - o.y)); if (d < bd) { bd = d; best = f; } }
  if (!best) o.no = null;                                                  // no hay otra: más adelante le insiste a la que no quiso
  return best;
}
function meet(grid, rng, o, f, env, tick) {
  if (!willing(f, env, tick) || !accepts(f, o, tick, f.born)) { o.no = f.e; f.noT = tick + 300; lie(o, 100); return; }   // no quiso
  const side = [1, -1].find(k => grid.passable(Math.floor(o.x + k * 0.5), Math.floor(o.y), false)); if (!side) { lie(o, 60); return; }
  f.x = clamp(f.x, o.x - 0.6, o.x + 0.6); f.y = o.y;
  for (const [a, b] of [[o, f], [f, o]]) { a.s = 'dance'; a.t = 420; a.mate2 = b; a.via = null; a.next = null; a.prey = null; a.dir = side; }
  o.floor = pairFits(grid, o, o.x, o.y) ? null : openNear(grid, o.x + side * 0.23, o.y, PAIR, 2, (x, y) => soil(grid, tileOf(grid, x, y)) && lineDry(grid, o.x, o.y, x, y));   // si acá no entran los dos, la lleva hasta un claro
}
const PAIR = [0.56, 0.42, 0.03], pairFits = (grid, o, x, y) => openSpot(grid, x + o.dir * 0.23, y, PAIR);
// La danza: agarrados de las pinzas, el macho la lleva para adelante y para atrás hasta dar con el lugar.
function dance(grid, o, env, tick) {
  const f = o.mate2;
  if (!f || f.gone || f.s !== 'dance' || f.mate2 !== o) { o.mate2 = null; lie(o, 40); return; }
  if (o.sex !== 'M') return;                                             // la mueve él
  const P = o.floor, gap = 0.46 * o.dir; let x = o.x + Math.sin(o.t / 38) * 0.006, y = o.y;
  if (P) { const dx = P[0] - gap / 2 - o.x, dy = P[1] - o.y, d = Math.hypot(dx, dy); if (d < 0.02) o.floor = null; else { const v = Math.min(d, 0.012); x = o.x + dx / d * v; y = o.y + dy / d * v; } }
  if (grid.passable(Math.floor(x), Math.floor(y), false) && grid.passable(Math.floor(x + gap), Math.floor(y), false) && (P || pairFits(grid, o, x, y))) { o.x = x; o.y = y; } else o.floor = null;
  o.face = o.dir; f.face = -o.dir; f.x += clamp(o.x + gap - f.x, -0.03, 0.03); f.y += clamp(o.y - f.y, -0.03, 0.03);
  o.tx = o.x; o.ty = o.y; f.tx = f.x; f.ty = f.y;
  if (--o.t > 0) return;
  o.mate2 = f.mate2 = null; o.bredYear = f.bredYear = env.year; f.mate = o; f.preg = tick; tallyMove(grid, 'escorpionBaila');
  lie(f, 80); if (!fleeHome(grid, o)) lie(o, 40);                          // él se va rápido: no vaya a ser que tenga hambre
}
function giveBirth(grid, rng, f, tick) { f.preg = null; f.kids = 0; labor(f, tick, 4 + Math.floor(rng() * 4 + (f.vf ?? 0.5))); }
onBirth('scorpion', (grid, rng, f, tick, k, n) => {
  const c = newScorpion(rng() < 0.5 ? 'M' : 'F', f.x, f.y, rng, { sz: 0.3, young: true, mom: f, born: tick, vf: 0.9, s: 'ride' });
  grid.critters.push(c); f.kids = k + 1; if (!k) tallyMove(grid, 'escorpionNace'); return c;
});

// ---- cada tick ----
export function scorpionStep(w, grid, rng, o, tick, env) {
  if (o.mom) {                                                           // en el lomo de la madre: vive de la yema que trae
    const m = o.mom;
    if (m.gone || tick - (o.born ?? tick) > RIDE + (o.ph % 1) * DAY * 0.5 && upAndAbout(o, env)) {
      o.mom = null; if (!m.gone) m.kids = Math.max(0, (m.kids ?? 1) - 1);
      const p = spot(grid, rng, o, o.x, o.y, 4); if (!p || !goTo(grid, o, p[0], p[1], 'settle')) lie(o, 40);
      return;
    }
    o.x = m.x; o.y = m.y; o.face = m.face; o.s = 'ride'; o.vf = Math.max(o.vf ?? 0.9, 0.7); return;
  }
  if (o.home != null && !soil(grid, o.home)) { o.home = null; if (o.s === 'hole') lie(o, 1); }   // le taparon o le inundaron la cueva
  if (o.home != null && o.s === 'wait' && (tick + Math.floor(o.ph * 100)) % 100 === 50 && !roomy(grid, o.home)) o.home = null;   // le creció algo encima de la boca: hace otra
  if (o.preg != null && tick - o.preg > CARRY && (o.s === 'hole' || o.s === 'wait')) giveBirth(grid, rng, o, tick);
  if ((tick + Math.floor(o.ph * 100)) % 100 === 0 && !goingHome(o)) {    // días sin comer: se va a otra parte
    if (o.mv) { if ((o.vf ?? 1) > 0.65) settle(o, tick); else if (tick - o.mv.at > 6 * DAY) o.mv = null; }
    else if (!o.kids && restless(o, 100)) { setOff(o, tick, rng); o.home = o.site = null; if (o.s === 'hole') lie(o, 1); tallyMove(grid, 'escorpionSeVa'); }
  }
  const up = upAndAbout(o, env);
  switch (o.s) {
    case 'hole': {
      if (!up || --o.t > 0) return;
      const court = o.sex === 'M' && ready(o, env) && findBride(grid, o, env, tick);
      const want = decide(o, tick, rng, { can: ['Rest', 'Hunt', 'Explore', ...(court ? ['Court'] : [])], prey: 0.6, huntBelow: 0.93, extra: { Rest: o.kids || o.preg != null ? 0.34 : (o.vf ?? 1) > 0.9 ? 0.4 : 0.16, ...(court ? { Court: 0.75 } : {}) } });
      if (want === 'Rest') { o.t = 160 + Math.floor(rng() * 200); return; }
      go(grid, rng, o, want, court, tick); return;
    }
    case 'dance': dance(grid, o, env, tick); return;
    case 'rear': if (--o.t <= 0 && !fleeHome(grid, o)) lie(o, 60); return;   // plantado, con las pinzas abiertas y la cola en alto
    case 'eat':
      if (--o.t > 0) return;
      fed(o, o.meal ?? 0); o.meal = null; lie(o, 80 + Math.floor(rng() * 160)); return;
    case 'dig': {
      if (o.site == null || !soil(grid, o.site)) { o.site = null; lie(o, 20); return; }
      o.dug = (o.dug ?? 0) + 1 / DIG; if (Math.round(o.dug * DIG) % 30 === 0) burst(o.x, o.y, 'dust');
      if (o.dug >= 1) { o.home = o.site; o.site = null; o.s = 'hole'; o.t = 60 + Math.floor(rng() * 200); }
      return;
    }
    case 'dash': {
      const b = o.prey;
      if (!b || b.gone || (b.z ?? 0) > 0.3 || (b.k === 'scorpion' && tucked(b)) || --o.t <= 0) { o.prey = null; lie(o, 60); return; }
      const d = Math.hypot(b.x - o.x, b.y - o.y); o.tx = b.x; o.ty = b.y;
      if (d < 0.24) { o.face = b.x >= o.x ? 1 : -1; catchIt(grid, rng, o, b, tick); return; }
      if (step(grid, o, b.x, b.y, RUN) === 'wall') { o.prey = null; lie(o, 60); }
      return;
    }
    case 'under': if (up) lie(o, 1); return;                               // sin cueva y de día: aplastado contra la arena
    case 'walk': {
      if ((tick + Math.floor(o.ph * 10)) % 10 === 0 && o.next !== 'home' && o.next !== 'dig' && o.next !== 'mate' && o.next !== 'eat' && !goingHome(o)) { const b = feelPrey(grid, o); if (b) { chase(o, b); return; } }
      if (o.next === 'mate') {
        const f = o.bride; if (!f || f.gone || !willing(f, env, tick)) { o.bride = null; lie(o, 40); return; }
        if (Math.hypot(f.x - o.x, f.y - o.y) < 0.7) { o.bride = null; meet(grid, rng, o, f, env, tick); return; }
        if (!o.via && f.s !== 'hole') { o.tx = f.x; o.ty = f.y; }
      }
      const r = step(grid, o, o.tx, o.ty, o.v ?? WALK);
      if (r === 'wall' || --o.t <= 0) { if (o.next === 'home') o.home = null; o.site = null; lie(o, 30); return; }   // no hay por dónde volver: hará otra
      if (r !== true) return;
      const nx = o.next; o.next = null; o.v = null;
      if (o.meal != null) { o.s = 'eat'; o.t = 60 + Math.round(o.meal * 400); } else if (nx === 'home') { o.s = 'hole'; o.t = 100 + Math.floor(rng() * 250); } else if (nx === 'dig') o.s = 'dig'; else if (nx === 'settle') makeHome(grid, rng, o); else lie(o, nx === 'on' ? 10 : 150 + Math.floor(rng() * 250));
      return;
    }
  }
  // quieto en la arena, atento a lo que tiembla
  if (o.s !== 'wait') lie(o, 40);
  if (o.meal != null) { o.s = 'eat'; o.t = 60; return; }
  if ((tick + Math.floor(o.ph * 10)) % 15 === 0 && !openSpot(grid, o.x, o.y, ME)) { const p = clearing(grid, o); if (p && goTo(grid, o, p[0], p[1], 'wait')) return; }
  if (up && (tick + Math.floor(o.ph * 10)) % 5 === 0) { const b = feelPrey(grid, o); if (b) { chase(o, b); return; } }
  if (--o.t > 0 && (up || o.home == null)) return;
  const way = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y));   // en un lugar que no es para él: se va (habitat.js)
  if (way) { o.home = o.site = null; if (!up && env.hour > 8) o.s = 'under'; else if (!goTo(grid, o, way[0], way[1], 'on')) lie(o, 100); return; }
  if (o.mv && !goingHome(o)) { const p = up && leg(grid, rng, o, o.mv, 7); if (p && goTo(grid, o, p[0], p[1], 'on')) return; if (!up) o.s = 'under'; else lie(o, 60); return; }
  if (o.home == null) { makeHome(grid, rng, o); return; }
  if (!up) { if (!fleeHome(grid, o)) { o.home = null; lie(o, 30); } else o.v = WALK * 1.6; return; }
  const court = o.sex === 'M' && ready(o, env) && findBride(grid, o, env, tick);
  const want = decide(o, tick, rng, { can: ['Rest', 'Hunt', 'Explore', ...(court ? ['Court'] : [])], prey: 0.6, huntBelow: 0.93, extra: { Rest: 0.14 + (o.kids ? 0.1 : 0) + (1 - (o.ve ?? 1)) * 0.6, ...(court ? { Court: 0.75 } : {}) } });
  if (want === 'Rest') { if (fleeHome(grid, o)) o.v = WALK; else { o.home = null; lie(o, 30); } return; }
  go(grid, rng, o, want, court, tick);
}
const chase = (o, b) => { o.prey = b; o.s = 'dash'; o.t = 90; o.via = null; o.next = null; o.site = null; };
function go(grid, rng, o, want, bride, tick) {
  if (want === 'Court' && bride) { if (goTo(grid, o, bride.x, bride.y, 'mate', WALK * 1.4)) { o.bride = bride; return; } o.no = bride.e; }
  const [hx, hy] = o.home != null ? doorOf(grid, o.home) : [o.x, o.y], hungry = 1 - (o.vf ?? 1);
  const mem = want === 'Hunt' && rng() < 0.5 ? foodMemory(o, tick, 14) : null;
  const p = mem ? spot(grid, rng, o, mem.x, mem.y, 1.5) : spot(grid, rng, o, hx, hy, want === 'Explore' ? 5 : 2 + hungry * 11);   // lleno, espera en la puerta; con hambre, se aleja
  if (!p || !goTo(grid, o, p[0], p[1], 'wait')) lie(o, 80);
}

// Los grandes que andan cerca (cada 10 ticks, desde critters.js).
export function scorpionReact(w, grid, rng, list, tick, env, closest) {
  for (const c of list) {
    if (c.k !== 'scorpion' || c.gone || tucked(c) || c.aloft || c.swim) continue;
    const t = closest(c.x, c.y, 2, o => o.kind !== 'boat' && !o.asleep); if (!t) continue;
    const { o, d } = t, foe = eats(o.id, 'scorpion');
    if (foe && d < 1 && rng() < 0.3 && (w.get(o.e, 'Needs')?.hunger ?? 1) < 0.75) {   // se lo quiere comer
      c.s = 'rear'; c.t = 40; c.via = null; c.next = null; c.face = o.x >= c.x ? 1 : -1;
      const f = fightBack(w, rng, tick, o.e, c, { cornered: true }); if (f) c.stingT = tick;
      if (f?.quit) { scared(c, o.x, o.y, tick, o.id, 0.8); continue; }
      if (pounceOn(w, grid, o.e, c.x, c.y, tick, 25)) { die(c, hunterName(w, o.e)); burst(c.x, c.y, 'dust'); const n = w.get(o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.05); }
      continue;
    }
    const walks = w.get(o.e, 'Mover')?.path?.length > 0;
    if (d < 0.5 && walks && rng() < 0.12 * (0.6 + mindOfC(c).nervous)) { c.face = o.x >= c.x ? 1 : -1; c.stingT = tick; c.s = 'rear'; c.t = 30; c.via = null; c.next = null; stepSting(w, rng, tick, c, o.e); tallyMove(grid, 'escorpionPica'); continue; }
    if (c.s === 'rear' || c.s === 'dance' || (c.next === 'home' && c.v === RUN) || o.id === 'mouse' || !(foe || walks) || !notices(w, c, o, d, env.night)) continue;
    scared(c, o.x, o.y, tick, o.id, 0.35);
    if (d < 1.1 && mindOfC(c).bold > 0.4) { c.s = 'rear'; c.t = 50; c.face = o.x >= c.x ? 1 : -1; c.via = null; c.next = null; c.prey = null; } else if (!fleeHome(grid, c)) { c.s = 'rear'; c.t = 40; }
  }
}
export function scorpionScare(grid, o, from) {
  if (tucked(o)) return;
  if (!fleeHome(grid, o)) { o.s = 'rear'; o.t = 50; o.via = null; o.next = null; o.face = from.x >= o.x ? 1 : -1; }
}

// ---- una vez por día ----
const desertTiles = grid => { const v = grid.map.version ?? 0; if (grid._sands?.v !== v) { let n = 0; for (const b of grid.map.bio) if (b === B.desert) n++; Object.defineProperty(grid, '_sands', { value: { v, n }, writable: true, configurable: true, enumerable: false }); } return grid._sands.n; };
export const scorpionRoom = grid => clamp(Math.round(desertTiles(grid) / 38), 6, 20);
function putIn(grid, rng, list, tick, sex) {
  const p = bornAt(grid, rng, 'scorpion', i => roomy(grid, i)); if (!p) return false;
  list.push(newScorpion(sex, p[0] + 0.5, p[1] + 0.6, rng, { born: tick - Math.floor((1 + rng() * 2) * YEAR) })); return true;
}
export function initScorpions(grid, rng, list, tick) {
  if (desertTiles(grid) < ENOUGH) return;
  for (let k = 0, n = clamp(Math.round(scorpionRoom(grid) * 0.5), 4, 8); k < n; k++) putIn(grid, rng, list, tick, k % 2 ? 'M' : 'F');
}
export function scorpionDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'scorpion' && !c.gone); let news = null;
  for (const c of all) {
    if (c.sex === 'F' && c.kids != null) { const n = all.filter(k => k.mom === c).length; if (!n) c.kids = null; else { if (tick - (all.find(k => k.mom === c).born ?? 0) < DAY) news ??= 'Nacieron escorpiones: la madre los lleva a todos en el lomo'; c.kids = n; } }
    if (!c.young || c.mom) continue;
    if ((c.vf ?? 0) > 0.35) c.sz = Math.min(1, Math.round(((c.sz ?? 0.3) + 0.04) * 100) / 100);   // crece si come
    if (c.sz >= 0.9) c.young = false;
  }
  const grown = all.filter(c => !c.young), F = grown.some(c => c.sex === 'F'), M = grown.some(c => c.sex === 'M');
  if ((!F || !M) && desertTiles(grid) >= ENOUGH && tick - (cs.scorpionIn ?? -1e9) > 5 * DAY) {
    cs.scorpionIn = tick; let n = 0;
    for (const sex of !F && !M ? ['F', 'M', 'F', 'M'] : [F ? 'M' : 'F']) if (putIn(grid, rng, list, tick, sex)) n++;
    if (n) news ??= !F && !M ? 'Aparecieron escorpiones en el desierto' : 'Llegó otro escorpión al desierto';
  }
  // Ya no entran más: los jóvenes que no encontraron lugar se van lejos, y casi ninguno llega.
  const crowd = all.filter(c => !c.mom).length - scorpionRoom(grid) * 1.6;
  for (const c of all.filter(k => k.young && !k.mom && k.s !== 'hole').slice(0, Math.max(0, Math.floor(crowd)))) if (rng() < 0.5) die(c, 'intemperie');
  return news;
}
export function releaseScorpion(grid, x, y, rng, tick, swam = '') {
  const near = others(grid, null).filter(c => !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newScorpion(sex, x + 0.5, y + 0.6, rng, { s: 'wait', t: 30, out: 1, born: tick - Math.floor(1.5 * YEAR) }));
  return `Soltaste ${sex === 'F' ? 'una hembra' : 'un macho'} de escorpión: busca arena para cavar su cueva y de noche sale a cazar bichos${swam}`;
}

// ---- la ficha ----
const DOING = {
  hole: 'escondido en su cueva', wait: 'quieto en la arena, sintiendo con las patas si pasa un bicho', dig: 'cavando su cueva en la arena', dash: '¡corriendo a atrapar un bicho!',
  dance: 'bailando con su pareja, agarrados de las pinzas', rear: '¡con la cola en alto y las pinzas abiertas: se defiende!', under: 'aplastado contra la arena, esperando que baje el sol', ride: 'en el lomo de su madre',
};
export function scorpionDoing(o) {
  if (o.s === 'eat') return `comiendo ${NAME[o.ate] ?? 'un bicho'}`;
  if (o.s === 'walk') return goingHome(o) ? `yéndose de un lugar que no es para ${o.sex === 'F' ? 'ella' : 'él'}` : o.mv ? 'buscando otro lugar para vivir, con más comida' : { home: o.v === RUN ? 'corriendo a su cueva' : 'volviendo a su cueva', dig: 'yendo a cavar su cueva', mate: 'siguiendo el olor de una hembra' }[o.next] ?? 'caminando por la arena';
  const t = DOING[o.s] ?? 'en la arena';
  return o.sex === 'F' ? t.replace(/^(quiet|escondid|aplastad)o/, '$1a') : t;
}
export function scorpionInfo(grid, o) {
  const kids = o.kids ? ` · Lleva ${o.kids === 1 ? 'una cría' : `${o.kids} crías`} en el lomo` : o.preg != null ? ' · Está preñada: las crías nacen vivas' : '';
  const where = o.mom ? 'Con su madre' : o.home != null ? 'Con cueva propia' : 'Todavía sin cueva';
  return `<strong>${o.young ? 'Escorpión joven' : 'Escorpión'}</strong>${where} · ${o.swim ? 'nadando hacia la orilla' : scorpionDoing(o)}${kids} · Sale de noche a cazar grillos, saltamontes, orugas, hormigas y moscas. Come muy de vez en cuando y el agua la saca de sus presas. Pica al que lo pisa: duele mucho, pero no mata a uno grande y sano${o.caught ? ` · Atrapó ${o.caught} ${o.caught === 1 ? 'presa' : 'presas'}` : ''}`;
}
export function scorpionThought(o) {
  if (o.s === 'dance') return o.sex === 'M' ? 'La llevo de las pinzas, despacito, hasta encontrar un buen lugar.' : 'Me lleva de las pinzas. Veremos si baila bien.';
  if (o.s === 'rear') return '¡No te acerques! Tengo la cola lista.';
  if (o.s === 'dig') return 'Cavo mi cueva: abajo está fresco y no me encuentra nadie.';
  if (o.s === 'dash') return '¡Tembló la arena! Ahí hay algo.';
  if (o.s === 'ride') return 'Voy arriba de mamá. Cuando cambie de piel, me bajo.';
  if (o.s === 'under') return 'No tengo cueva y hay sol. Me quedo quieto hasta la noche.';
  if (o.next === 'mate') return 'Por acá huele a hembra: la voy a buscar.';
  if (o.s === 'hole') return o.kids ? 'Mis crías van en mi lomo. Acá adentro estamos a salvo.' : '';
  return o.kids ? 'Camino con cuidado: llevo a mis crías en el lomo.' : '';
}
