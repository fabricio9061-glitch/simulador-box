// Los pájaros de la selva: loros (guacamayos rojos) y tucanes. Cómo son los de verdad, y qué se tomó de ahí:
// · El loro anda siempre en pareja, que dura toda la vida: vuelan juntos y a los gritos. Come fruta, semillas y brotes, y parte
//   con el pico las nueces y los cocos que nadie más abre. Baja a la orilla a tomar agua y a mordisquear el barro. Los pichones
//   se quedan con los padres casi un año.
// · El tucán anda en grupitos, salta de rama en rama y casi no vuela lejos. Come fruta blanda y bayas, y también bichos, huevos y
//   pichones de otros nidos cuando los padres no están.
// · Ninguno de los dos arma nido: usan un hueco en el tronco de un árbol grande. Ahí la hembra empolla y el macho le trae comida.
// Cada uno es un individuo: su carácter, su memoria (dónde comió, dónde lo asustaron) y lo que decide (ai/critter-brain.js).
import { whoK } from '../ai/who-scares.js?v=903';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatch } from './hatching.js';
import { rateAt, dislike, outOfPlace, nearestHome } from './habitat.js';
import { SNAKES } from '../data/snake-kinds.js?v=903';
import { restless, setOff, settle, tallyMove } from '../ai/moving.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=903';
import { hash } from '../core/rng.js';
import { burst } from '../core/fx.js';
import { GOOD_FOODS, GOOD_NAMES } from '../data/harvest.js';
import { B } from './biomes.js';
import { treeAt } from './trees.js';
import { plantOf } from './harvest.js';
import { fly3, perchOf } from './critters.js';
import { fed } from './vitals.js';
import { bringStep, toNest } from './bite.js';
import { broodStep } from './brood.js';
import { hasNestlings } from './critter-life.js';
import { bushNear, browseTree, EAT_TREE } from './monkeys.js';
import { holeOf, holeHidden } from './trunk-hole.js';
import { die, scared, mindOfC, fleeScale } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { awake, single, kin, grow, company, canLay, fledges, goesAway } from '../ai/parrot-mind.js';
import { bestMemory, dangerAt, remember, forget } from '../ai/mind.js';
import { shout } from '../ai/inner.js';
import { spoil, cracks, leaveEgg, nestId } from './egg-fate.js';

const DAY = TICKS_PER_DAY;
export const isJungleBird = c => c.k === 'parrot' || c.k === 'toucan';
// v: velocidad de vuelo · r: cuánto se aleja a buscar fruta · fledge/leave: más o menos a qué edad (en años) los
// pichones salen del hueco y se van a vivir por su cuenta (el loro, casi al año).
const KINDS = {
  parrot: { v: 0.075, r: 26, clutch: [2, 1], fledge: 0.2, leave: 0.8, in: 'parrotIn', one: 'un loro', f: 'una lora' },
  toucan: { v: 0.055, r: 14, clutch: [2, 2], fledge: 0.2, leave: 0.45, in: 'toucanIn', one: 'un tucán', f: 'una tucana' },
};
const HARD = new Set(['walnut', 'coconut', 'baobab']);
const FULL = 0.97, BITE = 0.2;
const NO_PERCH = new Set(['saguaro', 'fern', 'bush']), NO_HOLE = new Set(['saguaro', 'fern', 'banana', 'palm', 'date', 'mesquite']);
const kindAt = (grid, i) => treeAt(grid, i)?.[0];
const canPerch = (grid, i) => !!grid.tree[i] && !grid.fire?.[i] && i >= grid.w * 3 && !NO_PERCH.has(kindAt(grid, i));

export const newJungleBird = (k, sex, x, y, rng, extra = {}) => being({ k, x, y, z: 0, s: 'perch', t: 20 + Math.floor(rng() * 80), face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, home: -1, ...extra });

// ---- el hueco del tronco ----
const THIN = new Set(['birch', 'pine', 'orange', 'olive', 'cherry', 'apple']);   // tronco flaco: entra, pero prefiere uno grueso
// Cuál es el hueco y quién lo tapa: trunk-hole.js.
export { holeOf, holeHidden };
// Un árbol grande con el tronco a la vista y sin otro nido: mejor una ceiba. Si cerca todos tienen otra copa adelante, mira cada vez más lejos.
function holeTree(grid, rng, x, y, r) {
  const taken = new Set((grid.critters ?? []).filter(c => !c.gone && c.home >= 0 && c.home != null).map(c => c.home)), x0 = Math.floor(x), y0 = Math.floor(y);
  let best = -1, bs = -1e9, clear = false;
  for (let R = Math.ceil(r), was = -1; R < r * 6 && !clear; was = R, R = Math.ceil(R * 1.6)) for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    const tx = x0 + dx, ty = y0 + dy, i = ty * grid.w + tx;
    if (Math.max(Math.abs(dx), Math.abs(dy)) <= was || !grid.inside(tx, ty) || !canPerch(grid, i) || NO_HOLE.has(kindAt(grid, i)) || taken.has(i)) continue;
    const hid = holeHidden(grid, i), s = (kindAt(grid, i) === 'ceiba' ? 2 : 0) - (THIN.has(kindAt(grid, i)) ? 2.5 : 0) - (hid ? 8 + hid * 2 : 0) +
      (grid.map.bio[i] === B.jungle ? 1 : 0) - 6 * dislike(grid, 'parrot', x, y, tx, ty) - (rateAt(grid, 'parrot', tx, ty) === 'bad' ? 50 : 0) - Math.hypot(tx - x, ty - y) / r + rng() * 0.3;
    if (s > -20 && !hid) clear = true;
    if (s > bs) { bs = s; best = i; }
  }
  return bs < -20 ? -1 : best;                                           // en la nieve no anida (habitat.js)
}
// Al abrir una partida: la pareja que tenía otra copa encima del hueco pasa a un tronco a la vista, con sus huevos y sus pichones.
export function clearHoles(grid, rng) {
  let n = 0;
  for (const f of grid.critters ?? []) {
    if (!isJungleBird(f) || f.gone || f.young || !(f.home >= 0) || !grid.tree[f.home] || !holeHidden(grid, f.home)) continue;
    const old = f.home, h = holeTree(grid, rng, old % grid.w, (old / grid.w) | 0, 9); if (h < 0 || holeHidden(grid, h)) continue;
    const [x, y, z] = holeOf(grid, h); n++;
    for (const c of grid.critters) if (isJungleBird(c) && !c.gone && c.home === old) {
      c.home = h; if (c.eggs) c.eggs.home = h;
      if (c.sit || (c.young && c.nest)) { c.x = x; c.y = y; c.z = z; }
    }
  }
  return n;
}
// ---- ramas ----
// Un lugar libre en el árbol i: dos pájaros no se paran uno encima del otro. null si está lleno.
function seat(grid, o, i) {
  const h = Math.floor(o.ph * 1000);
  for (let k = 0; k < 6; k++) {
    const [x, y, z] = perchOf(grid, i, (h + k) % 2 === 1), q = hash(h, i, 4 + (k >> 1)), p = [x + (q - 0.5) * 0.5, y + 0.03, z * (0.68 + ((h + k) % 3) * 0.13)];
    if (!birds(grid).some(c => c !== o && c.on === i && Math.abs((c.s === 'fly' ? c.tx : c.x) - p[0]) < 0.42 && Math.abs((c.s === 'fly' ? c.tz : c.z) - p[2]) < 0.42)) return p;
  }
  return null;
}
let cache = null, cacheAt = -1, cacheG = null;
function birds(grid) {                                                   // los de este tick (se busca una sola vez)
  if (cacheAt !== grid.tickNow || cacheG !== grid) { cache = (grid.critters ?? []).filter(c => !c.gone && isJungleBird(c)); cacheAt = grid.tickNow; cacheG = grid; }
  return cache;
}
function treeNear(grid, rng, x, y, r) {
  for (let k = 0; k < 30; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r), i = ty * grid.w + tx;
    if (grid.inside(tx, ty) && canPerch(grid, i)) return i;
  }
  return -1;
}
function treeFar(grid, rng, x, y) {
  for (const r of [5, 10, 20, 45, 90]) { const t = treeNear(grid, rng, x, y, r); if (t >= 0) return t; }
  return -1;
}
function flyTo(grid, o, i, next = 'perch') {
  const p = i >= 0 ? seat(grid, o, i) : null; if (!p) return false;
  [o.tx, o.ty, o.tz] = p; o.on = i; o.s = 'fly'; o.next = next; o.fr = null;
  return true;
}
// ---- fruta ----
const eats = (o, p) => !!p?.tree && (o.k === 'parrot' ? HARD.has(p.item) || !!GOOD_FOODS[p.item] : !!GOOD_FOODS[p.item] && !HARD.has(p.item));
const ripe = (grid, o, i) => { const p = plantOf(grid, i); return eats(o, p) && canPerch(grid, i) ? Math.floor(grid.fruit?.[i] ?? 0) : 0; };
function fruitTree(grid, o, r, tick) {
  let best = -1, bs = 0;
  for (const i of grid.plantList ?? []) {
    const d = Math.hypot(i % grid.w + 0.5 - o.x, ((i / grid.w) | 0) + 0.9 - o.y); if (d > r) continue;
    const n = ripe(grid, o, i); if (!n || (o.noT === i && tick < o.noAt)) continue;
    const s = (1 + Math.min(n, 6) * 0.3) / (3 + d) / (1 + dangerAt(o, i % grid.w, (i / grid.w) | 0, tick));
    if (s > bs) { bs = s; best = i; }
  }
  return best;
}
// Un bocado, posado en el árbol: la fruta madura y, si no tiene, las semillas y los brotes de ese árbol (que se gastan).
function peckTree(grid, o, tick) {
  const i = o.on; o.fr = null;
  if (i == null || i < 0 || !grid.tree[i]) return false;
  if (ripe(grid, o, i)) {
    if ((o.vf ?? 1) > FULL) return false;
    grid.fruit[i] = Math.max(0, grid.fruit[i] - BITE); o.fr = plantOf(grid, i).item;
    if (tick % 100 === 0) remember(o, 'food', i % grid.w, (i / grid.w) | 0, tick, 0.5, 'frutos');
    return true;
  }
  if (eats(o, plantOf(grid, i))) { forget(o, 'food', i % grid.w, (i / grid.w) | 0); o.noT = i; o.noAt = tick + DAY; }
  if (!browseTree(grid, i, tick)) return false;
  o.fr = 'seed'; return true;
}
// ---- el tucán busca bichos, bayas y nidos sin cuidar ----
const bugNear = (grid, o, r) => {
  let best = null, bd = r;
  for (const b of grid.bugs ?? []) if (!b.gone && (b.k === 'hopper' || b.k === 'cricket' || b.k === 'caterpillar' || (b.k === 'spider' && b.g > 0.5)) && ((b.z ?? 0) < 0.3 || b.k === 'spider')) { const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < bd) { bd = d; best = b; } }
  return best;
};
const eggsHere = c => (c.k === 'duck' ? c.eggs > 0 && c.nx != null && c.s !== 'brood' : c.eggs?.n > 0 && c.home >= 0 && !c.sit);
function openNest(grid, o, tick) {                                       // huevos o pichones chiquitos, sin ningún grande al lado
  let best = null, bd = 16;
  for (const c of grid.critters) {
    if (c.gone || c === o || c.k === 'toucan' || c.k === 'eagle' || c.k === 'vulture') continue;   // con el nido del águila no se mete
    const egg = eggsHere(c), kid = !egg && c.young && c.nest && c.home >= 0 && (c.k === 'heron' || c.k === 'parrot') && tick - (c.born ?? 0) < 2 * DAY;
    if (!egg && !kid) continue;
    const at = c.k === 'duck' ? [c.nx, c.ny, 0] : c.k === 'parrot' ? holeOf(grid, c.home) : perchOf(grid, c.home), d = Math.hypot(at[0] - o.x, at[1] - o.y);
    if (d >= bd || watched(grid, c, at)) continue;
    bd = d; best = { c, at, kid };
  }
  return best;
}
const watched = (grid, c, at) => onesOf(grid, c.k).some(p => !p.gone && !p.young && p.k === c.k && (p.home === c.home || p === c) && Math.hypot(p.x - at[0], p.y - at[1]) < 2.2);
function raid(grid, o, tick) {
  const R = o.raid; o.raid = null;
  if (!R || R.c.gone || (R.kid ? !R.c.nest : !eggsHere(R.c))) return false;
  if (watched(grid, R.c, R.at)) { scared(o, R.at[0], R.at[1], tick, R.c.k, 0.4); return false; }   // volvió el dueño: lo corre
  if (R.kid) die(R.c, 'tucán');
  else if (R.c.k === 'duck') {
    const c = R.c; c.eggs--;
    if (c.eggs <= 0) c.lost = { at: tick, x: Math.round(c.nx * 10) / 10, y: Math.round(c.ny * 10) / 10, stage: c.hatch > c.laid ? Math.round(Math.min(1, (tick - c.laid) / (c.hatch - c.laid)) * 100) / 100 : 0, by: 'toucan' };
  } else if (--R.c.eggs.n <= 0) R.c.eggs = null;
  fed(o, 0.3); o.fr = R.kid ? 'chick' : 'egg'; if (hasNestlings(grid, o)) o.kidMeal = 0.35;
  remember(o, 'food', o.x, o.y, tick, 0.5, 'huevos');
  return true;
}

export function jungleBirdStep(w, grid, rng, o, tick, env) {
  const S = KINDS[o.k], v = S.v, m = o.mate;
  if (m && (m.gone || m.mate !== o)) o.mate = null;                       // se quedó sin pareja
  if (o.home >= 0 && (!grid.tree[o.home] || grid.fire?.[o.home])) {      // cayó el árbol del nido
    if (o.eggs) o.eggs = null;
    o.home = -1; if (o.young && o.nest) { o.nest = false; o.s = 'fly'; o.on = null; }
  }
  if ((tick + (o.e ?? 0)) % LIFE === 0) { const n = lifeStep(grid, rng, o, tick, env); if (n) env.news?.(n); }
  if (o.young && o.nest) {                                               // el pichón, asomado al hueco
    const [x, y, z] = holeOf(grid, o.home), n = birds(grid).filter(c => c.young && c.nest && c.home === o.home), k = n.indexOf(o);
    o.x = x + (k - (n.length - 1) / 2) * 0.13; o.y = y; o.z = z; o.s = 'nest'; o.face = k % 2 ? -1 : 1; return;
  }
  if (o.home >= 0) {
    const h = holeOf(grid, o.home);
    if (bringStep(grid, o, h, fly3, fed, v, true)) { o.on = null; return; }
    if (o.s === 'bring') { o.s = 'fly'; o.on = null; o.kidMeal = 0; }
    if (o.sex === 'F' && o.eggs && o.s !== 'flee' && !o.dk) { if (broodStep(o, h, h, fly3, 'roost')) { o.on = null; return; } }
    else if (o.k === 'toucan' && o.sex === 'M' && m?.eggs && m.off && !m.sit && (o.vf ?? 1) > 0.4 && o.s !== 'flee' && !o.dk) {   // ella salió a comer: el tucán se echa él
      o.sit = !!fly3(o, h[0], h[1], h[2], v); o.s = o.sit ? 'roost' : 'home'; o.on = null; return;
    }
    else if (o.sit) { o.sit = false; o.s = 'fly'; o.on = null; }
  }
  if (o.s === 'bring') o.s = 'perch';
  if (o.s === 'fly' || o.s === 'flee' || o.s === 'home') {
    if (o.on == null && !flyTo(grid, o, treeFar(grid, rng, o.home >= 0 ? o.home % grid.w : o.x, o.home >= 0 ? (o.home / grid.w) | 0 : o.y))) { if (o.next !== 'bug' && o.next !== 'bush' && o.next !== 'raid') { land(grid, o); return; } }
    const far = Math.hypot(o.tx - o.x, o.ty - o.y), z = far > 5 && o.k === 'parrot' ? Math.max(o.tz, 2.9) : o.tz;   // el loro vuela alto y derecho; el tucán, de rama en rama
    if (!fly3(o, o.tx, o.ty, z, o.s === 'flee' ? v * 1.3 : v)) return;
    o.s = o.next ?? 'perch'; o.next = null; o.t = 60 + Math.floor(rng() * 140); o.hop = 0;
    if (o.s === 'raid') { o.s = raid(grid, o, tick) ? 'eat' : 'perch'; o.t = o.s === 'eat' ? 60 : 1; o.on = null; o.away = undefined; }
    return;
  }
  if (!awake(o, env)) {                                                     // de noche: cerca del hueco, con los suyos
    if (o.s === 'roost') return;
    const near = m && m.s === 'roost' && m.on != null && !m.sit ? m.on : -1, hx = o.home >= 0 ? o.home % grid.w : o.x, hy = o.home >= 0 ? (o.home / grid.w) | 0 : o.y;
    const ok = o.on != null && o.z > 0.3 && Math.hypot(o.x - hx, o.y - hy) < 4;
    if (ok || (!flyTo(grid, o, near >= 0 ? near : treeNear(grid, rng, hx, hy, 3), 'roost') && !flyTo(grid, o, treeFar(grid, rng, hx, hy), 'roost'))) o.s = 'roost';
    return;
  }
  if (o.s === 'roost') { o.s = 'perch'; o.t = 30 + Math.floor(rng() * 200); }
  if (o.z > 0.3 && o.on != null && (!grid.tree[o.on] || grid.fire?.[o.on])) { birdScare(grid, rng, o, { x: o.x, y: o.y }); return; }   // talaron o se quema su árbol
  if (o.s === 'bug' || o.s === 'bush') { ground(grid, rng, o, tick); return; }
  if (o.s === 'eat') {
    if (tick % 20 === 0 && o.on != null) {
      if (peckTree(grid, o, tick)) { fed(o, HARD.has(o.fr) ? 0.045 : 0.032); if (hasNestlings(grid, o) && (o.vf ?? 0) > 0.4) o.kidMeal = Math.min(0.7, (o.kidMeal ?? 0) + 0.05); }
      else if (o.t > 1) o.t = 1;
    }
    if (--o.t > 0) return;
    o.fr = null; o.s = 'perch'; o.t = 20 + Math.floor(rng() * 40);
    if ((o.kidMeal ?? 0) > 0.2 && toNest(grid, o, 'fly')) { o.on = null; return; }
    return;
  }
  // posado: si la pareja sale volando, la sigue
  if (m && o.k === 'parrot' && m.s === 'fly' && m.on != null && m.on !== o.on && (o.vf ?? 1) > 0.3 && !o.eggs && Math.hypot(m.tx - o.x, m.ty - o.y) > 3 && rng() < 0.05 + mindOfC(o).social * 0.1 && flyTo(grid, o, m.on)) return;
  if (--o.t > 0) {
    if (o.k === 'toucan' && o.t % 90 === 45 && o.on != null && rng() < 0.5) hopBranch(grid, o);   // cambia de rama de un saltito
    return;
  }
  choose(w, grid, rng, o, tick, env);
}
function hopBranch(grid, o) {
  const [x, y, z] = perchOf(grid, o.on, o.x < perchOf(grid, o.on)[0]);
  if (birds(grid).some(c => c !== o && c.on === o.on && Math.hypot(c.x - x, c.z - z * 0.8) < 0.45)) return;
  o.tx = x; o.ty = y + 0.03; o.tz = z * (0.7 + ((o.t >> 3) % 3) * 0.1); o.s = 'fly'; o.next = 'perch'; o.hop = 1;
}
function land(grid, o) {                                                 // no queda ni un árbol: se posa en el suelo
  if (o.z > 0.02) { o.z = Math.max(0, o.z - 0.05); return; }
  o.s = 'perch'; o.t = 400; o.on = null;
}
// Hace días que por acá no hay fruta: se va con su pareja a otro grupo de árboles, en el bioma que sea, y duerme allá (ai/moving.js).
function moveAway(grid, rng, o, tick, dt) {
  if (o.young || o.eggs || o.mate?.eggs || hasNestlings(grid, o)) return false;
  if (o.mv) { if ((o.vf ?? 1) > 0.65) settle(o, tick); else if (tick - o.mv.at > 2 * TICKS_PER_DAY) o.mv = null; return false; }
  if (!dt || !restless(o, dt)) return false;
  const far = setOff(o, tick, rng);
  for (let k = 0; k < 10; k++) {
    const a = k < 1 ? o.mv.a : rng() * 6.283, r = 24 + rng() * 26, x = far && k < 2 ? far.x : o.x + Math.cos(a) * r, y = far && k < 2 ? far.y : o.y + Math.sin(a) * r;
    if (x < 2 || y < 2 || x > grid.w - 3 || y > grid.h - 3) continue;
    const t = treeNear(grid, rng, x, y, 6); if (t < 0 || rateAt(grid, o.k, t % grid.w, (t / grid.w) | 0, o.likes) === 'bad' || !flyTo(grid, o, t)) continue;
    o.mv.a = Math.round(Math.atan2(((t / grid.w) | 0) - o.y, t % grid.w - o.x) * 100) / 100; const den = holeTree(grid, rng, t % grid.w, (t / grid.w) | 0, 7), home = den >= 0 ? den : t; o.home = home; o.likes = grid.map.bio[t];
    if (o.mate && !o.mate.gone && !o.mate.young) { o.mate.home = home; o.mate.mv = { ...o.mv, with: 1 }; o.mate.lean = 0; o.mate.likes = o.likes; }
    tallyMove(grid, o.k + 'SeMuda'); return true;
  }
  o.mv = null; return false;
}
function choose(w, grid, rng, o, tick, env) {
  const dt = Math.min(600, tick - (o.strayAt ?? tick)); o.strayAt = tick;
  if (!hasNestlings(grid, o) && !o.eggs && !o.mate?.eggs && outOfPlace(o, rateAt(grid, o.k, o.x, o.y, o.likes), grid.map.bio[Math.floor(o.y) * grid.w + Math.floor(o.x)], dt, mindOfC(o), o.vf ?? 1)) {   // fuera de la selva: vuela para allá (habitat.js)
    const g = nearestHome(grid, o.k, o.x, o.y); o.astray = undefined;
    if (g && flyTo(grid, o, treeNear(grid, rng, g[0], g[1], 8))) { if (!o.young) o.home = -1; const E = (grid.eth ??= {}); E['vuelve_' + o.k] = (E['vuelve_' + o.k] ?? 0) + 1; return; }
  }
  if (moveAway(grid, rng, o, tick, dt)) return;
  const S = KINDS[o.k], vf = o.vf ?? 1, lack = 1 - vf, kids = hasNestlings(grid, o), keen = vf < FULL || kids;
  let fruit = keen ? fruitTree(grid, o, Math.min(S.r, 5 + lack * S.r + (kids ? 8 : 0)), tick) : -1;
  if (fruit < 0 && lack > 0.25) { const q = o.mem ? bestMemory(o, 'food', o.x, o.y, 40, tick) : null; if (q && Math.hypot(q.x - o.x, q.y - o.y) > 3) { const t = treeNear(grid, rng, q.x, q.y, 1.5); if (t >= 0 && t !== o.on) fruit = t; } }
  const bush = o.k === 'toucan' && keen ? bushNear(grid, o.x, o.y, 6) : -1, bug = o.k === 'toucan' && vf < 0.85 ? bugNear(grid, o, 5) : null;
  const nest = o.k === 'toucan' && vf < 0.7 && env.phase <= 1 ? openNest(grid, o, tick) : null;
  const own = birds(grid).filter(c => c !== o && c.k === o.k && !c.nest && !c.sit);
  const pal = company(o, own, tick), pd = pal ? Math.hypot(pal.x - o.x, pal.y - o.y) * (o.mate && pal !== o.mate ? 0.5 : 1) : 0;   // al amigo lo extraña menos que a su pareja
  const base = EAT_TREE;
  const want = decide(o, tick, rng, {
    can: ['Eat', ...(bush >= 0 || bug ? ['Forage'] : []), ...(nest ? ['Hunt'] : []), 'Rest', 'Groom', 'Social', 'Explore', ...(o.young ? ['Play'] : [])],
    food: fruit >= 0 ? 1 : base, prey: nest ? 1 : 0, huntBelow: 0.7, alone: pal ? Math.min(1, pd / (o.k === 'parrot' ? 5 : 8) + (single(o, tick) && pd > 2 ? 0.25 : 0)) : undefined,
    scale: { Eat: fruit >= 0 ? 1.8 : 0.4 + base, Groom: 1.5 + mindOfC(o).social }, extra: kids ? { Eat: 0.9 } : {},
  });
  if (want === 'Hunt' && nest) { o.raid = nest; [o.tx, o.ty, o.tz] = nest.at; o.on = null; o.s = 'fly'; o.next = 'raid'; o.on = -1; return; }
  if (want === 'Forage') {
    const [x, y] = bug ? [bug.x - 0.16, bug.y] : [bush % grid.w + 0.25 + rng() * 0.5, ((bush / grid.w) | 0) + 0.8];
    o.bug = bug; o.tx = x; o.ty = y; o.tz = 0; o.on = -1; o.s = 'fly'; o.next = bug ? 'bug' : 'bush'; return;
  }
  if (want === 'Eat') {
    if (fruit >= 0 && fruit !== o.on) { if (flyTo(grid, o, fruit, 'eat')) return; o.noT = fruit; o.noAt = tick + 200; }
    if (o.on != null && o.on >= 0 && !(o.bare === o.on && tick < o.bareAt)) { o.s = 'eat'; o.t = 100 + Math.floor(rng() * 200); o.bare = o.on; o.bareAt = tick + 500; return; }
    if (flyTo(grid, o, treeNear(grid, rng, o.x, o.y, 4), 'eat')) return;   // acá ya comió: a otro árbol
  }
  if (want === 'Social' && pal && pd > 1.5) { if (flyTo(grid, o, pal.on >= 0 && pal.on != null ? pal.on : treeNear(grid, rng, pal.x, pal.y, 2)) || flyTo(grid, o, treeNear(grid, rng, pal.x, pal.y, 2))) return; }
  if (want === 'Explore' || want === 'Play') {
    const far = o.home >= 0 && Math.hypot(o.x - o.home % grid.w, o.y - ((o.home / grid.w) | 0)) > S.r;
    if (flyTo(grid, o, far ? treeNear(grid, rng, o.home % grid.w, (o.home / grid.w) | 0, 5) : treeNear(grid, rng, o.x, o.y, o.k === 'parrot' ? 12 : 5))) return;
  }
  o.s = 'perch'; o.t = 100 + Math.floor(rng() * 200); o.groomAt = want === 'Groom' ? tick + o.t : 0;
  if (o.on == null || o.on < 0) flyTo(grid, o, treeFar(grid, rng, o.x, o.y));
}
// En el suelo, a los saltitos: un bicho o las bayas de una mata.
function ground(grid, rng, o, tick) {
  if (o.s === 'bug') {
    const b = o.bug; o.bug = null;
    if (b && !b.gone && Math.hypot(b.x - o.x, b.y - o.y) < 0.8) { o.face = b.x >= o.x ? 1 : -1; o.x = b.x - o.face * 0.16; o.y = b.y; die(b, 'tucán'); fed(o, 0.07); o.fr = 'bug'; if (hasNestlings(grid, o)) o.kidMeal = Math.min(0.7, (o.kidMeal ?? 0) + 0.12); }
    else o.fr = null;
    o.s = 'bush'; o.t = 30; return;
  }
  const i = Math.floor(o.y) * grid.w + Math.floor(o.x);
  if (tick % 20 === 0) {
    if ((grid.berries?.[i] ?? 0) >= 0.3 && (o.vf ?? 1) < FULL) { grid.berries[i] -= 0.3; fed(o, 0.07); o.fr = 'berries'; if (hasNestlings(grid, o)) o.kidMeal = Math.min(0.7, (o.kidMeal ?? 0) + 0.08); }
    else if (o.fr !== 'bug') { o.fr = null; o.t = Math.min(o.t, 1); }
  }
  if (--o.t > 0) return;
  o.fr = null;
  if ((o.kidMeal ?? 0) > 0.2 && toNest(grid, o, 'fly')) { o.on = null; return; }
  if (!flyTo(grid, o, treeFar(grid, rng, o.x, o.y))) o.t = 60;
}

// Se escapa volando para el lado contrario del peligro.
export function birdScare(grid, rng, o, from) {
  if (o.nest || o.sit) return;
  o.dk = null; o.raid = null; o.bug = null;
  const a = Math.atan2(o.y - from.y, o.x - from.x) || rng() * 6.283;
  for (const r of [9, 6, 12, 3]) { const t = treeNear(grid, rng, o.x + Math.cos(a) * r, o.y + Math.sin(a) * r, 3); if (t >= 0 && t !== o.on && flyTo(grid, o, t)) { o.s = 'flee'; o.next = 'perch'; burst(o.x, o.y - o.z, 'feather'); return; } }
}
const HUNTERS = new Set(['lion', 'fox', 'wolf', ...SNAKES, 'bear']);
// Cada 10 ticks: el que ve un cazador cerca (o una persona, si está abajo) se va, y el loro avisa a todos a los gritos.
export function jungleBirdReact(w, grid, rng, list, tick, env, seen) {
  if (env.night) return;
  const cats = list.filter(c => c.k === 'jaguar' && !c.gone && !c.young && c.s !== 'rest' && c.s !== 'eat');
  for (const o of list) {
    if (!isJungleBird(o) || o.gone || o.nest || o.sit || o.s === 'fly' || o.s === 'flee' || o.s === 'bring') continue;
    const low = o.z < 0.3; let hit = null;
    const t = seen(o, low ? 3.5 : 1.8, q => !q.asleep && (q.kind === 'hunter' ? HUNTERS.has(q.id) : low && q.kind === 'person')); if (t) hit = t.o;
    for (const j of cats) if (!hit && Math.hypot(j.x - o.x, j.y - o.y) < (low ? 4 : 2) * fleeScale(o, tick) * whoK(o, j, tick)) hit = j;
    if (!hit) continue;
    const id = hit.id ?? hit.k ?? null;
    scared(o, hit.x, hit.y, tick, hit.kind === 'person' ? null : id, 0.4);
    if (w && hit.kind !== 'person' && tick >= (o.cryAt ?? 0)) { o.cryAt = tick + 300; shout(w, tick, o.x, o.y, o.k, id, o.k === 'parrot' ? 12 : 8); }
    birdScare(grid, rng, o, hit);
  }
}

// ---- lo suyo, cada uno a su tiempo (ai/parrot-mind.js): pareja, huevos, pichones, y el joven que se va ----
const NAME = { parrot: 'loro', toucan: 'tucan' }, tell = (grid, o, k) => { const n = NAME[o.k] + k; (grid.eth ??= {})[n] = (grid.eth[n] ?? 0) + 1; };
const WARM = { parrot: 2.3, toucan: 1.5 }, CHILL = 0.6, LIFE = 20;       // días de calor que pide un huevo, y cuánto frío aguanta
function eggsStep(grid, rng, f, tick) {                                  // cada huevo, por su cuenta: con calor crece, y si se enfría mucho rato se pierde
  const E = f.eggs, m = f.mate, off = () => { f.eggs = null; f.sit = false; if (m) m.sit = false; }, W = WARM[f.k] * DAY;
  if (E.home !== f.home || f.home < 0) { off(); return null; }
  E.w ??= Array(E.n).fill(tick - E.at);                                  // (de una partida vieja)
  if (f.sit || m?.sit) { E.cool = Math.max(0, (E.cool ?? 0) - LIFE * 2); E.w = E.w.map(v => v + LIFE); } else { E.cool = (E.cool ?? 0) + LIFE; E.cc = (E.cc ?? 0) + LIFE; }   // cc: todo el rato que estuvieron destapados
  if (E.cool > CHILL * DAY) { for (let q = 0; q < E.w.length; q++) leaveEgg(grid, f.k, 'rot', tick, { nest: nestId(f.k, f.home), cold: 1 }); off(); tell(grid, f, 'HuevoFrio'); return null; }
  if (E.more > 0 && tick - E.at > 0.3 * DAY * E.w.length) { if ((f.vf ?? 0) > 0.4) { E.more--; E.w.push(0); } else E.more = 0; }
  const at = { nest: nestId(f.k, f.home) };
  if ((f.sit || m?.sit) && E.w.length && cracks(rng, f.k, f.sit ? f : m, LIFE / W * E.w.length)) { E.w.pop(); leaveEgg(grid, f.k, 'broken', tick, at); if (!E.w.length) { if (E.more > 0 && (f.vf ?? 0) > 0.4) { E.more--; E.w.push(0); } else { off(); return null; } } }
  E.n = E.w.length; if (E.w[0] < W) return null;
  const bad = (E.cc ?? 0) / (W + (E.cc ?? 0)), why = spoil(rng, f.k, bad);
  if (why) { leaveEgg(grid, f.k, why, tick, { ...at, ...(why === 'rot' && bad > 0.2 ? { cold: 1 } : {}) }); E.w.shift(); E.n = E.w.length; if (!E.n) off(); return null; }
  const [x, y, z] = holeOf(grid, f.home), q = f.sib = (f.sib ?? 0) + 1, snap = o => ({ e: o.e, mi: o.mi, gen: o.gen ?? 0 });
  grid.critters.push(hatch(newJungleBird(f.k, rng() < 0.5 ? 'M' : 'F', x, y, rng, { z, young: true, nest: true, home: f.home, born: tick, s: 'nest', vf: 0.75, dadU: m?.uid, par: [snap(f), snap(m?.mi ? m : f)] }), tick, q)); tell(grid, f, 'Nace');
  E.w.shift(); E.n = E.w.length; if (!E.n) off();
  return q > 1 ? null : `Nació un pichón de ${f.k === 'parrot' ? 'loro' : 'tucán'} en el hueco de un árbol`;
}
function lifeStep(grid, rng, o, tick, env) {
  const S = KINDS[o.k], parrot = o.k === 'parrot';
  if (o.young) {
    if (o.nest) { if (!fledges(o, tick, S.fledge)) return null; o.nest = false; o.s = 'fly'; o.on = null; tell(grid, o, 'Vuela'); return parrot ? 'Un pichón de loro salió del hueco del árbol: vuela con sus padres' : 'Un pichón de tucán salió del hueco del árbol y ya vuela'; }
    if (goesAway(o, tick, S.leave)) { o.young = false; o.home = -1; tell(grid, o, 'SeVa'); }
    return null;
  }
  if (o.sex !== 'F') return null;
  if (o.eggs) return eggsStep(grid, rng, o, tick);
  const m = o.mate && !o.mate.gone && o.mate.mate === o ? o.mate : null, all = birds(grid);
  if (!m) {                                                              // sola: se fija en los que andan solos por acá
    if (!single(o, tick)) return null;
    for (const c of all) if (c.k === o.k && c.sex === 'M' && !c.gone && single(c, tick) && !kin(o, c) && Math.hypot(c.x - o.x, c.y - o.y) < 5 && grow(o, c, LIFE)) {
      o.mate = c; c.mate = o; if (o.home < 0) o.home = c.home; c.home = o.home; tell(grid, o, 'Pareja'); return parrot ? 'Dos loros se eligieron: van a andar juntos toda la vida' : 'Dos tucanes hicieron pareja';
    }
    return null;
  }
  if (m.home !== o.home) m.home = o.home;
  const near = (tick + (o.e ?? 0) * 20) % 1200 === 0 || o.home < 0 && tick % 200 < LIFE;
  if (near && (o.home < 0 || !grid.tree[o.home] || holeHidden(grid, o.home)) && !all.some(c => c.nest && c.home === o.home && o.home >= 0)) {   // no tiene hueco, o algo se lo tapó: busca por donde anda
    const h = holeTree(grid, rng, o.x, o.y, 9); if (h >= 0 && (o.home < 0 || !grid.tree[o.home] || !holeHidden(grid, h))) o.home = m.home = h;
  }
  if (o.home < 0 || o.s !== 'perch' && o.s !== 'roost' || Math.hypot(o.x - o.home % grid.w, o.y - ((o.home / grid.w) | 0)) > 6 || all.some(c => c.nest && c.home === o.home)) return null;
  if (!canLay(o, env.year, (tick % YEAR) / YEAR, all.filter(c => c.k === o.k).length / birdRoom(grid), tick)) return null;
  o.eggs = { n: 1, at: tick, home: o.home, w: [0], cool: 0, more: S.clutch[0] - 1 + Math.floor(rng() * (S.clutch[1] + 0.5)) }; o.sib = 0; o.bredYear = env.year; tell(grid, o, 'Pone');
  return parrot ? 'Una pareja de loros puso un huevo en el hueco de un árbol' : 'Una pareja de tucanes puso un huevo en el hueco de un árbol';
}
// Una vez por día: los que llegan de lejos cuando falta uno de los dos.
let roomC = new WeakMap();
export function jungleTrees(grid) {                                      // los árboles de selva que hay (una cuenta por día)
  const d = Math.floor((grid.tickNow ?? 0) / DAY), c = roomC.get(grid); if (c?.d === d && c.v === grid.treeVersion) return c.list;
  const list = []; for (let i = 0; i < grid.map.bio.length; i++) if (grid.map.bio[i] === B.jungle && canPerch(grid, i)) list.push(i);
  roomC.set(grid, { d, v: grid.treeVersion, list }); return list;
}
export const ENOUGH = 40;                                                // con menos árboles de selva no alcanza para vivir
export const birdRoom = grid => Math.max(4, Math.min(16, Math.round(jungleTrees(grid).length / 16)));
export function jungleBirdDay(grid, rng, list, tick, env, cs) {
  let news = null;
  for (const k of ['parrot', 'toucan']) {
    const S = KINDS[k], all = list.filter(c => c.k === k && !c.gone), grown = all.filter(c => !c.young);
    // falta uno de los dos (o no hay ninguno y ya creció una selva): llega volando
    const wood = jungleTrees(grid), lone = !grown.some(c => c.sex === 'M') || !grown.some(c => c.sex === 'F');
    if (lone && wood.length >= ENOUGH && tick - (cs[S.in] ?? -1e9) > 4 * DAY) {
      cs[S.in] = tick; const i = wood[Math.floor(rng() * wood.length)], none = !grown.length;
      for (const sex of none ? ['M', 'F'] : [grown.some(c => c.sex === 'F') ? 'M' : 'F']) {
        const o = newJungleBird(k, sex, sex === 'M' ? 1 : 1.8, (i / grid.w | 0) + 0.5, rng, { z: 2.5, born: tick - Math.floor((2 + rng() * 2) * YEAR) });
        list.push(o); if (!flyTo(grid, o, i)) flyTo(grid, o, treeFar(grid, rng, i % grid.w, (i / grid.w) | 0));
      }
      news ??= k === 'parrot' ? (none ? 'Llegó una pareja de loros volando desde lejos: se queda en la selva' : 'Llegó un loro volando desde lejos') : none ? 'Llegaron dos tucanes volando desde lejos: se quedan en la selva' : 'Llegó un tucán volando desde lejos';
    }
  }
  return news;
}
// Una isla nueva con selva arranca con dos parejas de cada uno.
export function initJungleBirds(grid, rng, list, tick) {
  const wood = jungleTrees(grid); if (wood.length < ENOUGH) return;
  for (const k of ['parrot', 'toucan']) for (let p = 0; p < 2; p++) {
    const at = wood[Math.floor(rng() * wood.length)], home = holeTree(grid, rng, at % grid.w, (at / grid.w) | 0, 7), base = home >= 0 ? home : at;
    const pair = ['M', 'F'].map(sex => newJungleBird(k, sex, 0, 0, rng, { home, born: tick - Math.floor((2 + rng() * 3) * YEAR) }));
    pair[0].mate = pair[1]; pair[1].mate = pair[0];
    for (const o of pair) {
      list.push(o); cacheAt = -1;
      const q = seat(grid, o, base) ?? perchOf(grid, base); [o.x, o.y, o.z] = q; o.on = base;
    }
  }
  cacheAt = -1;
}
export function releaseJungleBird(grid, k, x, y, rng, tick) {
  const near = onesOf(grid, k).filter(c => c.k === k && !c.gone && !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  const o = newJungleBird(k, sex, x + 0.5, y + 0.5, rng, { born: tick - Math.floor(2.5 * YEAR), vf: 0.75, on: null, s: 'fly', z: 0.1 });
  grid.critters.push(o); cacheAt = -1;
  const t = treeFar(grid, rng, x, y); if (t >= 0) flyTo(grid, o, t);
  return `Soltaste ${sex === 'F' ? KINDS[k].f : KINDS[k].one}${t >= 0 ? ': vuela al árbol más cercano' : ': no hay árboles donde posarse'}`;
}

// ---- la ficha ----
const FOOD = { seed: 'semillas y brotes', egg: 'un huevo que robó de un nido', chick: 'un pichón que sacó de un nido', bug: 'un bicho', berries: 'bayas' };
export function jungleBirdDoing(c) {
  const parrot = c.k === 'parrot';
  if (c.sit) return `en el hueco del árbol, dándoles calor a ${c.eggs?.n ?? 'sus'} huevos: el macho le trae la comida`;
  if (c.fr && (c.s === 'eat' || c.s === 'bush' || c.s === 'perch')) return HARD.has(c.fr) ? `partiendo ${c.fr === 'walnut' ? 'una nuez' : c.fr === 'baobab' ? 'un fruto de baobab' : 'un coco'} con el pico` : `comiendo ${GOOD_NAMES[c.fr] ?? FOOD[c.fr] ?? 'fruta'}`;
  return { nest: 'asomado al hueco del árbol, esperando que los padres le traigan comida', roost: 'durmiendo en una rama', bring: 'llevando comida al hueco del árbol', eat: 'buscando qué comer en el árbol', flee: '¡escapando a los gritos!', home: 'volviendo al hueco del árbol',
    fly: c.hop ? 'saltando de rama en rama' : c.next === 'raid' ? 'yendo hacia un nido sin cuidar' : c.next === 'bush' ? 'bajando a una mata con bayas' : parrot && c.mate && c.mate.s === 'fly' ? 'volando al lado de su pareja' : 'volando a otro árbol',
    bug: 'en el suelo, buscando bichos', bush: 'en el suelo, dando saltitos', perch: c.groomAt ? 'acomodándose las plumas con el pico' : 'posado en una rama, mirando alrededor' }[c.s] ?? 'en los árboles';
}
export function jungleBirdInfo(grid, c) {
  const p = c.k === 'parrot', name = c.young ? (c.nest ? `Pichón de ${p ? 'loro' : 'tucán'}` : p ? 'Loro joven' : 'Tucán joven') : p ? (c.sex === 'F' ? 'Lora' : 'Loro') : c.sex === 'F' ? 'Tucana' : 'Tucán';
  const at = c.mate ? 'Con su pareja' : c.young ? 'Con sus padres' : 'Sin pareja';
  return `<strong>${name}</strong>${at} · ${jungleBirdDoing(c)} · ${p ? 'Es un guacamayo rojo. Elige una pareja para toda la vida y vuelan siempre juntos. Come fruta, semillas y brotes, y con el pico parte nueces y cocos. Anida en el hueco de un árbol grande y los pichones se quedan con los padres casi un año. Si ve un cazador, avisa a los gritos. Lo cazan las águilas y el jaguar'
    : 'Su pico es enorme pero liviano: por dentro es casi hueco. Come fruta, bayas y bichos, y roba huevos y pichones de los nidos que quedan solos. Va de rama en rama y anida en el hueco de un árbol. Lo cazan las águilas y el jaguar'}`;
}
