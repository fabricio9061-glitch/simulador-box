// El topo de nariz estrellada: vive bajo tierra, cerca del agua, y es el que frena a las isocas (lo pidió el dueño el 27 dic).
// Cómo es el de verdad (Condylura cristata; animaldiversity.org), y qué se tomó de ahí:
// · Casi no ve. Alrededor de la nariz tiene 22 dedos rosados con los que toca todo lo que hay adelante; reconoce y come un bicho en un instante.
// · Cava galerías en tierra húmeda y cada tanto saca la que sobra: son los montoncitos. El nido es una cámara forrada con hojas secas.
// · Varias galerías salen abajo del agua. Nada muy bien, en zigzag, y come larvas del fondo, renacuajos y pececitos: lo del agua es una parte
//   grande de su comida, sobre todo cuando en la tierra hay poco.
// · Anda de día y de noche, y todo el año. Come muchísimo para su tamaño: a cada rato sale de nuevo.
// · En primavera forman pareja por esa temporada. La madre cría de 2 a 7 (casi siempre unas 5) en el nido; al mes cada una se va a
//   buscar su propio lugar, y ahí, caminando por arriba, es cuando más las cazan búhos, zorros y gatos.
// Decisiones del juego: un mes son dos días. La que viene mal comida no entra en celo, y la que comió justo tiene menos crías: así no nacen
// más topos que los que la tierra puede llenar.
import { canMilk, milk } from './reserves.js';
import { sleeps } from '../ai/sleep.js';
import { onesOf } from './kinds.js';
import { being, plain } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { burst } from '../core/fx.js';
import { YEAR } from '../core/calendar.js?v=951';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { groundVia } from './ground-path.js';
import { bornAt, goingHome, homeward, rateAt } from './habitat.js';
import { die, mindOfC, scared } from './critter-mind.js';
import { accepts, farFor, inMood } from '../ai/own-hours.js?v=951';
import { smellIsoca, isocaMeal } from './toritos.js';
import { smellWorm, wormMeal } from './worms.js';
import { steer } from './steer.js';
import { openSpot } from './open-spot.js';
import { hunterName } from './critters.js';
import { pounceOn } from './bite.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { remember } from '../ai/mind.js';
import { ate } from '../ai/diet.js';
import { eats } from '../data/foodweb.js';
import { startFew } from './start-count.js';

const DAY = TICKS_PER_DAY;
const GO = { tunnel: 0.022, dash: 0.05, walk: 0.02, swim: 0.032 };
const CARRY = 3 * DAY, NURSE = 2.2 * DAY, HILLS = 7, HILL_LIFE = 3 * DAY;   // la preñez, cuánto tarda en irse la cría, cuántos montoncitos tiene cada uno y cuánto duran
const BITE = { wriggler: 0.12, maggot: 0.12, cricket: 0.22, beetle: 0.25, spider: 0.15, caterpillar: 0.2, ant: 0.04, termite: 0.06, nymph: 0.22 };
const NAME = { worm: 'una lombriz', isoca: 'una isoca', torito: 'un bicho torito', maggot: 'una larva', wriggler: 'una larva de mosquito', cricket: 'un grillo', beetle: 'un escarabajo', spider: 'una araña', caterpillar: 'una oruga', ant: 'una hormiga', termite: 'una termita', nymph: 'una cría de libélula', pfish: 'un pececito', tadpole: 'un renacuajo' };

export const newMole = (sex, x, y, rng, extra = {}) => (being({ k: 'mole', x, y, z: 0, s: 'under', deep: true, t: 0, face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, sz: 0.9 + rng() * 0.2, home: null, hills: [], tx: x, ty: y, ...extra }));
const r1 = v => Math.round(v * 10) / 10;
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const doorOf = (grid, i) => [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.6];
// ¿Puede cavar por acá? Pasa por abajo de árboles y matas, pero no de piedras, casas ni caminos de piedra, y en el agua nada.
const earthy = (grid, x, y) => { const i = tileOf(grid, x, y); return i >= 0 && grid.terrainPassable(Math.floor(x), Math.floor(y)) && !grid.lakeWet?.[i] && !grid.brook?.[i] && !grid.built[i] && !grid.ore?.[i] && !grid.rocky?.[i]; };
const wetAt = (grid, x, y) => { const i = tileOf(grid, x, y); return i >= 0 && !!grid.lakeWet?.[i] && (grid.lakeId?.[i] ?? -1) >= 0 && !grid.lakes[grid.lakeId[i]].sea; };
const ME = [0.35, 0.3, 0.1];
const others = (grid, o) => onesOf(grid, 'mole').filter(c => c !== o && c.k === 'mole' && !c.gone);
const straight = (grid, x0, y0, x1, y1) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 0.3); for (let k = 1; k <= n; k++) if (!earthy(grid, x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n)) return false; return true; };
export const inEarth = c => !!c.deep;                                      // bajo tierra: no se lo ve ni se lo caza

// ---- moverse ----
function step(grid, o, x, y, v) {
  v *= (o.sk ?? 1) * (0.7 + 0.3 * (o.sz ?? 1));
  const p = o.via?.[0]; if (p) { x = p[0]; y = p[1]; }
  const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
  if (d <= v) { o.x = x; o.y = y; if (!p) return true; o.via.shift(); if (!o.via.length) o.via = null; return false; }
  const nx = o.x + dx / d * v, ny = o.y + dy / d * v;
  if (!earthy(grid, nx, ny) && earthy(grid, o.x, o.y)) { o.via = null; return 'wall'; }
  o.x = nx; o.y = ny; o.hx = dx / d; o.hy = dy / d; if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1;
  return false;
}
// Sale para (x, y) por abajo (o caminando, si up) y al llegar hace `next`.
function goTo(grid, o, x, y, next, v = GO.tunnel, up = false) {
  o.via = null;
  if (!straight(grid, o.x, o.y, x, y)) { const way = groundVia(grid, o.x, o.y, x, y, 900); if (!way?.length || way.some(p => !earthy(grid, p[0], p[1]))) return false; o.via = way.map(p => [p[0], p[1]]); }
  o.s = up ? 'walk' : 'under'; o.deep = !up; o.tx = x; o.ty = y; o.next = next; o.v = v; o.t = 1200; return true;
}
const rest = (o, t) => { o.s = 'still'; o.deep = true; o.t = t; o.next = null; o.via = null; o.prey = null; o.tx = o.x; o.ty = o.y; };
function spot(grid, rng, o, cx, cy, r) {
  for (let k = 0; k < 16; k++) { const a = rng() * 6.283, d = r * (0.35 + rng() * 0.65), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d; if (earthy(grid, x, y) && rateAt(grid, 'mole', x, y, o.likes) !== 'bad' && straight(grid, o.x, o.y, x, y)) return [x, y]; }
  return null;
}
const goNest = (grid, o, v) => o.home != null && goTo(grid, o, ...doorOf(grid, o.home), 'nest', v);

// ---- los montoncitos ----
// hills: [x, y, cuándo, x, y, cuándo...]. El del nido no se borra mientras viva ahí.
const hillAt = (grid, x, y, r) => (grid.critters ?? []).some(c => { if (c.k !== 'mole' || c.gone || !c.hills) return false; for (let k = 0; k < c.hills.length; k += 3) if (Math.hypot(c.hills[k] - x, c.hills[k + 1] - y) < r) return true; return false; });
function pushHill(grid, rng, o, tick) {
  o.hills.push(r1(o.x), r1(o.y), tick); if (o.hills.length > HILLS * 3) o.hills.splice(0, 3);
  o.dugX = o.x; o.dugY = o.y; burst(o.x, o.y, 'soil', rng); tallyMove(grid, 'topoMonticulo');
}
// ¿Por qué montoncito asoma? El que tenga acá mismo; si no hay, empuja la tierra y hace uno.
function comeUp(grid, rng, o, tick, then) {
  if (!hillAt(grid, o.x, o.y, 0.7)) {
    const i = tileOf(grid, o.x, o.y);
    if (!openSpot(grid, o.x, o.y, ME) || grid.farm?.[i] || grid.road?.[i]) return false;
    o.s = 'dig'; o.t = 45; o.next = then; return true;
  }
  o.s = then; o.deep = false; o.t = then === 'eat' ? o.t : 50 + Math.floor(rng() * 70); return true;
}

// ---- el nido ----
function nearWater(grid, x, y, r) { for (let d = 1; d <= r; d++) for (let k = 0; k < 8; k++) if (wetAt(grid, x + Math.cos(k * 0.785) * d, y + Math.sin(k * 0.785) * d)) return d; return r + 4; }
const roomy = (grid, i) => { const x = i % grid.w, y = (i / grid.w) | 0; return earthy(grid, x + 0.5, y + 0.6) && !grid.tree[i] && !grid.bush?.[i] && !grid.farm?.[i] && !grid.road?.[i] && openSpot(grid, x + 0.5, y + 0.6, ME); };
function makeHome(grid, rng, o) {
  const all = others(grid, o); let best = null, bs = 1e9;
  for (let k = 0; k < 26; k++) {
    const x = Math.floor(o.x + (rng() - 0.5) * 12), y = Math.floor(o.y + (rng() - 0.5) * 12), i = tileOf(grid, x, y);
    if (i < 0 || !roomy(grid, i) || !straight(grid, o.x, o.y, x + 0.5, y + 0.6)) continue;
    const crowd = all.some(c => c.home != null && c !== o.mate && Math.hypot(c.home % grid.w - x, ((c.home / grid.w) | 0) - y) < 6), wet = nearWater(grid, x, y, 8);
    const s = Math.hypot(x - o.x, y - o.y) * 0.4 + wet + (wet < 2 ? 5 : 0) + (crowd ? 12 : 0) + (rateAt(grid, 'mole', x, y, o.likes) === 'home' ? 0 : 4) - (smellIsoca(grid, x, y, 4, grid.tickNow ?? 0) ? 3 : 0);
    if (s < bs) { bs = s; best = i; }
  }
  if (best == null || !goTo(grid, o, ...doorOf(grid, best), 'dignest')) { const p = spot(grid, rng, o, o.x, o.y, 6); if (!p || !goTo(grid, o, p[0], p[1], 'on')) rest(o, 100); return; }
  o.site = best;
}

// ---- comer ----
// Lo que siente adelante: las isocas las huele y las toca a través de la tierra; lo de arriba, solo si le pasa encima.
function feel(grid, o, tick) {
  const vf = o.vf ?? 1; if (vf > 0.82) return null;                       // una lombriz grande llena un tercio de la panza: lleno no caza
  const r = 3 + (1 - vf) * 5, worm = smellWorm(grid, o.x, o.y, r, tick, true), grub = smellIsoca(grid, o.x, o.y, r, tick);
  const iso = worm && (!grub || Math.hypot(worm.x - o.x, worm.y - o.y) < Math.hypot(grub.x - o.x, grub.y - o.y) + 0.6) ? worm : grub;   // la mitad de lo que come son lombrices
  let best = iso && straight(grid, o.x, o.y, iso.x, iso.y) ? iso : null, bd = best ? Math.hypot(iso.x - o.x, iso.y - o.y) : r;
  for (const b of grid.bugs ?? []) {
    if (!BITE[b.k] || b.gone || b.k === 'nymph' || (b.z ?? 0) > 0.1 || b.net != null || b.s === 'wing' || b.s === 'fly') continue;
    const near = b.k === 'maggot' || b.k === 'wriggler' ? r : 1.3, dx = b.x - o.x, dy = b.y - o.y; if (Math.abs(dx) > near || Math.abs(dy) > near) continue;
    const d = Math.hypot(dx, dy); if (d < near && d < bd - 0.3 && straight(grid, o.x, o.y, b.x, b.y)) { bd = d; best = b; }
  }
  return best;
}
function seize(grid, rng, o, b, tick) {
  const iso = b.k === 'isoca' || b.k === 'torito', v = iso ? isocaMeal(b).v * 1.4 : b.k === 'worm' ? wormMeal(b) * 1.2 : b.k === 'tadpole' ? 0.2 : BITE[b.k];
  o.prey = null; o.quarry = 0;
  if (!iso && b.k !== 'maggot' && b.k !== 'wriggler' && b.k !== 'worm' && rng() > 0.7) { rest(o, 20); return; }     // se le escapó
  die(b, 'topo'); o.meal = v; o.ate = b.k; o.caught = (o.caught ?? 0) + 1; ate(o, b.k, true, v); tallyMove(grid, b.k === 'isoca' ? 'topoIsoca' : b.k === 'worm' ? 'topoLombriz' : 'topoCaza');
  if (o.mem) remember(o, 'food', Math.floor(o.x), Math.floor(o.y), tick, 0.5);
  o.t = 12 + Math.round(v * 60);                                          // es de los que más rápido comen
  if (!((b.k === 'isoca' || b.k === 'worm') && b.g > 0.4 && rng() < 0.4 && comeUp(grid, rng, o, tick, 'eat'))) { o.s = 'eat'; o.deep = true; }   // la gorda a veces la saca afuera
}

// ---- en el agua ----
// Una galería que sale abajo del agua: la orilla más cercana, a menos de r casillas del nido.
function pool(grid, rng, o, r = 12) {
  const [hx, hy] = o.home != null ? doorOf(grid, o.home) : [o.x, o.y]; let best = null, bd = 1e9;
  for (let k = 0; k < 60; k++) {
    const x = Math.floor(hx + (rng() - 0.5) * 2 * r) + 0.5, y = Math.floor(hy + (rng() - 0.5) * 2 * r) + 0.5; if (!earthy(grid, x, y)) continue;
    const s = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => wetAt(grid, x + a, y + b)); if (!s) continue;
    const d = Math.hypot(x - o.x, y - o.y); if (d < bd && straight(grid, o.x, o.y, x, y)) { bd = d; best = [x, y, x + s[0], y + s[1]]; }
  }
  return best;
}
function catchWet(grid, o) {
  if ((o.vf ?? 1) > 0.95) return null; let best = null, bd = 3.2;
  for (const b of grid.bugs ?? []) if (b.k === 'nymph' && b.wet && !b.gone) { const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < bd) { bd = d; best = b; } }
  for (const b of grid.critters ?? []) if ((b.k === 'tadpole' || b.k === 'pfish' && (b.sz ?? 1) < 0.45 && !b.hide) && !b.gone) { const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < bd) { bd = d; best = b; } }
  return best;
}
function paddle(grid, rng, o, tick) {
  const here = wetAt(grid, o.x, o.y); o.deep = false;
  if (o.s === 'dive') {                                                   // el paso de la galería al agua, y de vuelta
    const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy), v = 0.03; if (Math.abs(dx) > 0.1) o.face = dx > 0 ? 1 : -1;
    if (d > v) { o.x += dx / d * v; o.y += dy / d * v; o.stroke = true; return; }
    burst(o.x, o.y, 'splash', rng);
    if (o.next === 'swim' && here) { o.s = 'paddle'; o.stroke = true; o.sv = 0; o.hx = dx; o.hy = dy || 0.01; o.t = 260 + Math.floor(rng() * 260); o.next = null; o.goal = null; } else { o.stroke = false; rest(o, 60); }
    return;
  }
  if (!here) { o.stroke = false; rest(o, 20); return; }
  o.t--; const cold = o.t <= 0 || (o.ve ?? 1) < 0.15;
  if (!cold && (!o.prey || o.prey.gone) && tick % 8 === 0) o.prey = catchWet(grid, o);
  if (o.prey && !cold) {
    if (o.prey.gone || !wetAt(grid, o.prey.x, o.prey.y)) o.prey = null;
    else if (Math.hypot(o.prey.x - o.x, o.prey.y - o.y) < 0.28) {
      const b = o.prey, v = b.k === 'nymph' ? BITE.nymph : b.k === 'tadpole' ? 0.2 : 0.24; o.prey = null; if (rng() < (b.k === 'pfish' ? 0.45 : 0.65)) { die(b, 'topo'); fed(o, v); o.ate = b.k; o.caught = (o.caught ?? 0) + 1; ate(o, b.k === 'pfish' ? 'alevines' : b.k, true, v); tallyMove(grid, 'topoPesca'); } else o.t -= 60;
      return;
    }
  }
  if (cold && o.shore) {
    const [x, y, wx, wy] = o.shore; if (Math.hypot(wx - o.x, wy - o.y) < 0.4) { o.s = 'dive'; o.tx = x; o.ty = y; o.next = 'land'; return; }
    if (o.t < -500) { o.shore = null; o.stroke = false; return; }          // le secaron o le taparon la vuelta: a la orilla que sea
  }
  if (!o.prey && !cold && (!o.goal || Math.hypot(o.goal[0] - o.x, o.goal[1] - o.y) < 0.6 || rng() < 0.004)) { o.goal = null; for (let k = 0; k < 10 && !o.goal; k++) { const a = rng() * 6.283, d = 1.5 + rng() * 3, x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; if (wetAt(grid, x, y) && wetAt(grid, (x + o.x) / 2, (y + o.y) / 2)) o.goal = [x, y]; } }
  const g = cold && o.shore ? [o.shore[2], o.shore[3]] : o.prey ? [o.prey.x, o.prey.y] : o.goal; if (!g) return;
  const zig = o.prey ? 0 : Math.sin(tick * 0.13 + o.ph) * 0.7, dx = g[0] - o.x, dy = g[1] - o.y, l = Math.hypot(dx, dy) || 1;   // en zigzag
  if (steer(o, g[0] - dy / l * zig, g[1] + dx / l * zig, o.prey ? GO.swim * 1.5 : GO.swim, { wet: (x, y) => wetAt(grid, x, y) })) o.goal = null;
  if (Math.abs(o.hx) > 0.25) o.face = o.hx > 0 ? 1 : -1;
}

// ---- pareja y crías ----
const spring = (o, tick) => inMood(o, tick, 0.4);                          // cada uno entra en celo a su tiempo (ai/own-hours.js)
// cond: cómo vino comiendo los últimos dos días. La que viene flaca no entra en celo, y la que comió justo tiene menos crías.
const ready = (o, env) => !o.young && o.bredYear !== env.year && (o.vf ?? 0) > 0.45 && (o.cond ?? o.vf ?? 0) > 0.55 && !breedBlockC(o);
const willing = (f, env, tick) => f.sex === 'F' && spring(f, tick) && ready(f, env) && f.preg == null && !f.kids && (!f.mate || f.mate.gone) && tick > (f.noT ?? 0);
function findBride(grid, o, env, tick) {
  if (!spring(o, tick)) return null; if (o.mate && !o.mate.gone) return willing({ ...plain(o.mate), mate: null }, env, tick) ? o.mate : null;
  let best = null, bd = 1e9;
  for (const f of others(grid, o)) if (willing(f, env, tick) && f.s !== 'paddle' && o.no !== f.e) { const r = Math.hypot(f.x - o.x, f.y - o.y), d = farFor(o, f, r); if (r < 34 && d < bd) { bd = d; best = f; } }
  if (!best) o.no = null;                                                  // no hay otra: más adelante le insiste a la que no quiso
  return best;
}
function meet(grid, rng, o, f, env, tick) {
  if (!accepts(f, o, tick, f.born)) { o.no = f.e; f.noT = tick + 300; rest(o, 60); return; }
  o.mate = f; f.mate = o; o.bredYear = f.bredYear = env.year; f.preg = tick; tallyMove(grid, 'topoPareja'); rest(o, 120); rest(f, 140);
}
function giveBirth(grid, rng, f, tick) { f.preg = null; f.kids = 0; labor(f, tick, clamp(2 + Math.floor(((f.cond ?? f.vf ?? 0.6) - 0.55) * 4 + rng() * 1.4), 2, 5)); }
onBirth('mole', (grid, rng, f, tick, k, n) => {
  const par = [f, f.mate && !f.mate.gone ? f.mate : null].map(p => (p?.mi ? { e: p.e, mi: p.mi, gen: p.gen ?? 0 } : null)).filter(Boolean);
  const c = newMole(rng() < 0.5 ? 'M' : 'F', f.x, f.y, rng, { sz: 0.3, young: true, mom: f, born: tick, vf: 0.8, s: 'pup', home: null, ...(par.length ? { par: [par[0], par[1] ?? par[0]] } : {}) });
  grid.critters.push(c); f.kids = k + 1; if (!k) tallyMove(grid, 'topoNace'); return c;
});
function pupStep(grid, rng, o, tick) {
  const m = o.mom, age = tick - (o.born ?? tick);
  if (tick % 20 === 0) {
    if (m && !m.gone && m.s === 'nest' && canMilk(m, 0.15) && (o.vf ?? 0) < 0.95) { o.vf = Math.min(1, (o.vf ?? 0) + 0.03); milk(m, 0.0025); }   // mama cuando la madre vuelve al nido
    if ((o.vf ?? 0) > 0.25) o.sz = Math.min(0.85, (o.sz ?? 0.3) + 0.55 * 20 / NURSE);
  }
  if ((m && !m.gone && age < NURSE + (o.ph % 1) * DAY * 0.4) || (o.sz ?? 0) < 0.6) return;
  if (m && !m.gone) m.kids = Math.max(0, (m.kids ?? 1) - 1); o.mom = null;   // se va a buscar su lugar, caminando por arriba
  o.roam = 3 + Math.floor(rng() * 3); o.mv = null; roam(grid, rng, o);
}
function roam(grid, rng, o) {
  o.roam--; o.away1 ??= rng() * 6.283;
  for (let k = 0; k < 10; k++) { const a = o.away1 + (rng() - 0.5) * (0.6 + k * 0.5), d = 5 + rng() * 4, x = o.x + Math.cos(a) * d, y = o.y + Math.sin(a) * d; if (earthy(grid, x, y) && rateAt(grid, 'mole', x, y) !== 'bad' && goTo(grid, o, x, y, 'roam', GO.walk, rng() < 0.65)) { o.away1 = a; return; } }
  o.roam = 0; o.away1 = undefined; makeHome(grid, rng, o);
}

// ---- cada tick ----
export function moleStep(w, grid, rng, o, tick, env) {
  if (o.s === 'pup') return pupStep(grid, rng, o, tick);
  if (o.s === 'paddle' || o.s === 'dive') return paddle(grid, rng, o, tick);
  o.stroke = false;
  const beat = (tick + Math.floor(o.ph * 100)) % 100;
  if (beat === 0) {
    o.cond = Math.round(((o.cond ?? o.vf ?? 0.8) + ((o.vf ?? 0.8) - (o.cond ?? o.vf ?? 0.8)) * 0.014) * 1000) / 1000;
    while (o.hills.length && tick - o.hills[2] > HILL_LIFE) o.hills.splice(0, 3);
    if (o.home != null && !earthy(grid, ...doorOf(grid, o.home))) { o.home = null; if (o.s === 'nest') rest(o, 1); }   // le inundaron o le taparon el nido
    if (!goingHome(o)) {
      if (o.mv) { if ((o.vf ?? 1) > 0.65) { settle(o, tick); o.home = null; } else if (tick - o.mv.at > 5 * DAY) o.mv = null; }
      else if (!o.kids && o.preg == null && restless(o, 100)) { setOff(o, tick, rng); o.home = null; if (o.s === 'nest') rest(o, 1); tallyMove(grid, 'topoSeMuda'); }
    }
  }
  if (o.preg != null && tick - o.preg > CARRY) { if (o.s === 'nest') giveBirth(grid, rng, o, tick); else if (o.s === 'still' && o.home != null) goNest(grid, o); }
  if (o.mate && (o.mate.gone || (o.vf ?? 1) < 0.2 || !spring(o, tick) && !spring(o.mate, tick) && o.preg == null && !o.kids && o.mate.preg == null && !o.mate.kids)) o.mate = null;             // la pareja dura una temporada
  switch (o.s) {
    case 'eat': if (--o.t > 0) return; fed(o, o.meal ?? 0); o.meal = null; rest(o, 15 + Math.floor(rng() * 30)); return;
    case 'up': if (--o.t <= 0) rest(o, 20); return;                       // asomado, tanteando el aire con la estrella
    case 'dig': {
      if (o.t % 15 === 0) burst(o.x, o.y, 'soil', rng);
      if (--o.t > 0) return;
      const nx = o.next; pushHill(grid, rng, o, tick); o.next = null;
      if (nx === 'home') { o.home = o.site; o.site = null; o.s = 'nest'; o.t = 80; return; }
      o.s = nx ?? 'up'; o.deep = false; o.t = nx === 'eat' ? 20 + Math.round((o.meal ?? 0.2) * 90) : 50 + Math.floor(rng() * 60); return;
    }
    case 'chase': {
      const b = o.prey; if (!b || b.gone || b.aloft || (b.z ?? 0) > 0.2 || --o.t <= 0) { rest(o, 10); return; }
      if (Math.hypot(b.x - o.x, b.y - o.y) < 0.2) { seize(grid, rng, o, b, tick); return; }
      if (step(grid, o, b.x, b.y, GO.dash) === 'wall') rest(o, 30); return;
    }
    case 'walk': case 'under': {
      o.deep = o.s === 'under';
      if ((tick + Math.floor(o.ph * 10)) % 10 === 0 && !['nest', 'dignest', 'pool', 'mate'].includes(o.next) && !goingHome(o)) { const b = feel(grid, o, tick); if (b) { chase(o, b); return; } }
      if (o.next === 'mate') {
        const f = o.bride; if (!f || f.gone || f.s === 'paddle') { o.bride = null; rest(o, 30); return; }
        if (Math.hypot(f.x - o.x, f.y - o.y) < 0.8) { o.bride = null; meet(grid, rng, o, f, env, tick); return; }
        if (!o.via) { o.tx = f.x; o.ty = f.y; }
      }
      const r = step(grid, o, o.tx, o.ty, o.v ?? GO.tunnel);
      if (r === 'wall' || --o.t <= 0) { if (o.next === 'nest') o.home = null; o.roam = 0; rest(o, 20); return; }
      if (r !== true) return;
      const nx = o.next; o.next = null;
      if (nx === 'nest') { o.s = 'nest'; o.deep = true; o.t = 150 + Math.floor(rng() * 250); }
      else if (nx === 'dignest') { o.s = 'dig'; o.deep = true; o.t = 160; o.next = 'home'; }
      else if (nx === 'pool' && o.shore) { o.s = 'dive'; o.next = 'swim'; o.tx = o.shore[2]; o.ty = o.shore[3]; o.stroke = true; }
      else if (nx === 'roam' && o.roam > 0) roam(grid, rng, o);
      else if (nx === 'roam') { o.away1 = undefined; makeHome(grid, rng, o); }
      else if (Math.hypot(o.x - (o.dugX ?? -9), o.y - (o.dugY ?? -9)) > 2.6 && rng() < 0.7 && comeUp(grid, rng, o, tick, 'up')) return;   // galería nueva: saca la tierra afuera
      else rest(o, 15 + Math.floor(rng() * 50));
      return;
    }
    case 'nest': {
      o.deep = true; if (tick % 10 === 0) { const b = feel(grid, o, tick); if (b && (o.vf ?? 1) < 0.7) { chase(o, b); return; } }
      if (--o.t > 0) return; break;
    }
    default: {
      if (o.s !== 'still') rest(o, 20);
      if (tick % 10 === 0) { const b = feel(grid, o, tick); if (b) { chase(o, b); return; } }
      if (--o.t > 0) return;
    }
  }
  think(w, grid, rng, o, tick, env);
}
const chase = (o, b) => { o.prey = b; o.s = 'chase'; o.deep = true; o.t = 220; o.via = null; o.next = null; };
function think(w, grid, rng, o, tick, env) {
  const way = homeward(grid, o, mindOfC(o), tick, (x, y) => straight(grid, o.x, o.y, x, y));
  if (way) { o.home = null; if (!goTo(grid, o, way[0], way[1], 'on')) rest(o, 80); return; }
  if (o.mv && !goingHome(o)) { const p = leg(grid, rng, o, o.mv, 7); if (!p || !goTo(grid, o, p[0], p[1], 'on', GO.tunnel * 1.3, env.night && rng() < 0.4)) rest(o, 50); return; }
  if (o.home == null) { makeHome(grid, rng, o); return; }
  const bride = o.sex === 'M' && ready(o, env) ? findBride(grid, o, env, tick) : null, hungry = 1 - (o.vf ?? 1);
  const kids = o.kids ? (grid.critters ?? []).filter(c => c.mom === o && !c.gone) : [], crying = kids.length ? 1 - Math.min(...kids.map(k => k.vf ?? 1)) : 0;
  const wet = tick > (o.poolAt ?? 0);
  const want = decide(o, tick, rng, { can: ['Rest', 'Hunt', 'Explore', ...(wet ? ['Swim'] : []), ...(bride ? ['Court'] : []), ...(kids.length ? ['Nurse'] : [])], prey: 0.6, huntBelow: 0.95,
    extra: { Rest: 0.12 + (1 - (o.ve ?? 1)) * 0.8 + (sleeps(o.s === 'nest' && !o.wk, o.vs ?? 1, true) ? 0.3 + (1 - (o.vs ?? 1)) * 0.6 : 0) + (o.preg != null ? 0.12 : 0), ...(wet ? { Swim: 0.2 + hungry * 1.1 + (o.dry1 ? 0.25 : 0) } : {}), ...(bride ? { Court: 0.7 } : {}), ...(kids.length ? { Nurse: 0.1 + crying * 1.6 } : {}) } });
  if (want === 'Rest' || want === 'Nurse') { if (o.s === 'nest') { o.t = 120 + Math.floor(rng() * 160); return; } if (!goNest(grid, o)) { o.home = null; rest(o, 30); } return; }
  if (want === 'Court') { if (goTo(grid, o, bride.x, bride.y, 'mate', GO.tunnel * 1.5)) { o.bride = bride; return; } o.no = bride.e; }
  if (want === 'Swim') {
    const p = pool(grid, rng, o, 12 + hungry * 8); o.poolAt = tick + (p ? 700 - Math.round(hungry * 450) : 1800); o.dry1 = 0;   // con hambre vuelve al agua enseguida, y va más lejos por una orilla
    if (p && goTo(grid, o, p[0], p[1], 'pool')) { o.shore = p; return; }
  }
  o.dry1 = 1;                                                             // la próxima le tira más el agua
  const [hx, hy] = doorOf(grid, o.home), mem = want === 'Hunt' && rng() < 0.4 ? foodMemory(o, tick, 14) : null;
  const p = mem ? spot(grid, rng, o, mem.x, mem.y, 2) : spot(grid, rng, o, hx, hy, 4 + mindOfC(o).curious * 3 + hungry * 12);
  if (!p || !goTo(grid, o, p[0], p[1], 'on')) { if (!goNest(grid, o)) rest(o, 60); }
}

// ---- el peligro ----
// Lo asustaron (o lo rozó una garra): para adentro. Caminando, tarda un momento en enterrarse.
export function moleScare(grid, o) {
  if (inEarth(o) || o.s === 'paddle' || o.s === 'dive') { if (o.s === 'paddle') o.t = Math.max(o.t, 40); return; }
  if (o.s === 'up' || o.s === 'eat') { fed(o, o.s === 'eat' ? o.meal ?? 0 : 0); o.meal = null; }
  rest(o, 160);
}
export function moleReact(w, grid, rng, list, tick, env, closest) {
  for (const c of list) {
    if (c.k !== 'mole' || c.gone || inEarth(c) || c.aloft || c.stroke) continue;
    const t = closest(c.x, c.y, 3, o => o.kind !== 'boat' && !o.asleep); if (!t) continue;
    const { o, d } = t, foe = eats(o.id, 'mole');
    if (foe && d < 1.1 && (w.get(o.e, 'Needs')?.hunger ?? 1) < 0.8 && rng() < (c.s === 'walk' ? 0.35 : 0.12)) {
      if (pounceOn(w, grid, o.e, c.x, c.y, tick, 40)) { die(c, hunterName(w, o.e)); burst(c.x, c.y, 'dust'); const n = w.get(o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.12); continue; }
    }
    const steps = w.get(o.e, 'Mover')?.path?.length > 0;                   // no ve casi nada: siente temblar la tierra
    if ((foe || steps) && d < 2.2 && rng() < 0.35 + mindOfC(c).nervous * 0.5) { scared(c, o.x, o.y, tick, o.id, foe ? 0.5 : 0.2); moleScare(grid, c); }
  }
}

// ---- una vez por día ----
const suited = (grid, i) => roomy(grid, i) && nearWater(grid, i % grid.w, (i / grid.w) | 0, 7) <= 7;
function putIn(grid, rng, list, tick, sex) {
  const p = bornAt(grid, rng, 'mole', i => suited(grid, i)); if (!p) return false;
  const i = p[1] * grid.w + p[0], [x, y] = doorOf(grid, i); list.push(newMole(sex, x, y, rng, { home: i, s: 'nest', vf: 0.85 + rng() * 0.1, t: Math.floor(rng() * 200), hills: [r1(x), r1(y), tick], born: tick - Math.floor((0.5 + rng() * 1.5) * YEAR) })); return true;
}
export function initMoles(grid, rng, list, tick) { for (let k = 0, n = startFew(grid, 6); k < n; k++) putIn(grid, rng, list, tick, k % 2 ? 'M' : 'F'); }
export function moleDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'mole' && !c.gone); let news = null;
  for (const c of all) {
    if (c.kids != null) { const n = all.filter(k => k.mom === c).length; if (n && all.some(k => k.mom === c && tick - k.born < DAY)) news ??= 'Nacieron topos de nariz estrellada en un nido bajo tierra'; c.kids = n || null; }
    if (c.young && !c.mom) { if ((c.vf ?? 0) > 0.3) c.sz = Math.min(1, Math.round(((c.sz ?? 0.8) + 0.05) * 100) / 100); if (c.sz >= 0.95) c.young = false; }
  }
  const F = all.some(c => c.sex === 'F'), M = all.some(c => c.sex === 'M');
  if ((!F || !M) && tick - (cs.moleIn ?? -1e9) > 5 * DAY) { cs.moleIn = tick; let n = 0; for (const sex of !F && !M ? ['F', 'M', 'F', 'M'] : [F ? 'M' : 'F']) if (putIn(grid, rng, list, tick, sex)) n++; if (n) news ??= !F && !M ? 'Llegaron topos de nariz estrellada: cavan cerca del agua' : 'Llegó otro topo de nariz estrellada'; }
  return news;
}
export function releaseMole(grid, x, y, rng, tick, swam = '') {
  const near = others(grid, null).filter(c => !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newMole(sex, x + 0.5, y + 0.6, rng, { s: 'up', deep: false, t: 60, out: 1, born: tick - Math.floor(0.6 * YEAR) }));
  return `Soltaste ${sex === 'F' ? 'una hembra' : 'un macho'} de topo de nariz estrellada: cava su nido cerca del agua y come lombrices e isocas${swam}`;
}
// Dónde hay tierra removida, para dibujarla: [x, y, cuándo, ¿es el nido?] de cada montoncito.
export function moleHills(grid) {
  const out = [];
  for (const c of onesOf(grid, 'mole')) if (c.k === 'mole' && !c.gone && c.hills) for (let k = 0; k < c.hills.length; k += 3) out.push([c.hills[k], c.hills[k + 1], c.hills[k + 2]]);
  return out;
}

// ---- la ficha ----
export function moleDoing(o) {
  const f = o.sex === 'F';
  if (o.s === 'pup') return 'en el nido, esperando a la madre';
  if (o.s === 'eat') return `comiendo ${NAME[o.ate] ?? 'un bicho'}`;
  if (o.s === 'walk') return o.mv ? 'caminando por arriba en busca de un lugar con más comida' : 'caminando por arriba en busca de un lugar propio';
  if (o.s === 'under') return goingHome(o) ? `yéndose de un lugar que no es para ${f ? 'ella' : 'él'}` : o.mv ? 'cavando hacia otro lugar, con más comida' : { nest: 'volviendo al nido por su galería', dignest: 'yendo a hacer su nido', pool: 'yendo por su galería hacia el agua', mate: 'siguiendo el olor de una hembra', roam: 'buscando un lugar propio' }[o.next] ?? 'cavando una galería, tanteando con la nariz';
  return { nest: `${f ? 'metida' : 'metido'} en su nido de hojas`, still: `${f ? 'quieta' : 'quieto'} en la galería, tanteando la tierra`, dig: 'empujando afuera la tierra que sobra', up: `${f ? 'asomada' : 'asomado'}, tanteando el aire con la nariz`, chase: '¡tocó un bicho y va a buscarlo!', paddle: 'nadando en zigzag, buscando larvas en el fondo', dive: 'pasando de la galería al agua' }[o.s] ?? 'bajo tierra';
}
export function moleInfo(grid, o) {
  const kids = o.kids ? ` · Cría a ${o.kids === 1 ? 'una' : o.kids}` : o.preg != null ? ' · Está preñada' : o.mate && !o.mate.gone ? ' · Tiene pareja esta primavera' : '';
  return `<strong>${o.young ? 'Topo de nariz estrellada joven' : 'Topo de nariz estrellada'}</strong>${o.mom ? 'Con su madre' : o.home != null ? 'Con nido propio' : 'Todavía sin nido'} · ${o.swim ? 'nadando hacia la orilla' : moleDoing(o)}${kids} · Casi no ve: toca todo con los 22 dedos de la nariz. Vive bajo tierra cerca del agua, anda de día y de noche, y come sobre todo lombrices, isocas, y lo que pesca en el agua${o.caught ? ` · Atrapó ${o.caught} ${o.caught === 1 ? 'presa' : 'presas'}` : ''}`;
}
export function moleThought(o) {
  if (o.s === 'pup') return '¿Ya vuelve mamá?';
  if (o.s === 'chase') return '¡Blandito! Eso es comida.';
  if (o.s === 'paddle') return 'En el fondo hay larvas y pececitos. Toco, toco, toco...';
  if (o.s === 'up') return 'Mucha luz. Mejor sigo tocando.';
  if (o.s === 'dig') return 'Esta tierra sobra. ¡Para afuera!';
  if (o.s === 'eat') return 'Ya está. ¿Hay otra?';
  if (o.next === 'mate') return 'Por esta galería huele a hembra.';
  if (o.s === 'walk') return 'No me gusta andar por arriba. Necesito tierra blanda.';
  if (o.s === 'nest') return o.kids ? 'Mis crías están calentitas entre las hojas.' : '';
  return '';
}
