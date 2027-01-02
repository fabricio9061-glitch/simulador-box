// Tortugas de tierra: viven despacio y muchos años. Cada una es un individuo con su propia mente, como cualquier criatura.
// · Son de sangre fría (cold-blood.js): su calor (o.warm) sube al sol y baja de noche y con la lluvia, y con frío caminan más lento. Por
//   eso a la mañana salen a tomar sol antes de ir a comer, y en el mediodía de los días de calor se meten abajo de una mata.
// · Pastan: el pasto que comen es el de su casilla y se gasta; las bayas salen del arbusto. Casi toda el agua la sacan de
//   ahí, y cuando no alcanza caminan hasta una laguna (drinking.js).
// · Si algo les da miedo no corren: se meten en el caparazón. A una grande el zorro y el lobo no le pueden hacer nada; el
//   jaguar tiene mandíbulas para quebrarlo, y el águila levanta a las medianas y las suelta sobre las piedras. Las recién
//   nacidas tienen el caparazón blando: las comen el zorro, la serpiente, el águila y el jaguar.
// · En la época de cría el macho sigue a la hembra y le da topetazos. Dos machos que se encuentran se empujan, y a veces uno da
//   vuelta al otro: patas para arriba tiene que hamacarse hasta darse vuelta, y otra que ande cerca puede ayudarla.
// · Después la hembra busca tierra pelada al sol, cava un pozo, entierra de 3 a 6 huevos y no vuelve. El
//   calor de la tierra decide si nacen hembras o machos. Los zorros, los jabalíes y las serpientes desentierran nidos,
//   sobre todo las primeras noches, cuando todavía se huelen.
import { owes, liking } from '../ai/kith.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { hatch } from './hatching.js';
import { tipOver } from './turtle-hand.js?v=947';
import { homeward, goingHome, dislike, rate, WORTH } from './habitat.js';
import { plantOf, fungiAt, eatFungi } from './harvest.js';
import { plantFood } from '../ai/forage.js';
import { SNAKES, isSnake } from '../data/snake-kinds.js?v=947';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { smellsNest } from '../ai/jobs/dig-nest.js';
import { pounceOn } from './bite.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=947';
import { floatText, burst } from '../core/fx.js';
import { B, isWood } from './biomes.js';
import { fed } from './vitals.js';
import { coldAt } from './frost.js';
import { freezing, heatSay, isCold, offSnow, pace } from './cold-blood.js?v=947';
import { clamp, hunterName, nearestLand } from './critters.js';
import { scared, attacked, die, notices, fleeScale, mindOfC } from './critter-mind.js';
import { open, wooed, picky, keenMale, laysNow, tortGrown } from '../ai/tortoise-mind.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { contest, rivalOf } from '../ai/relations.js';
import { ate } from '../ai/diet.js';
import { groundVia } from './ground-path.js';
import { treads } from './ford.js';
import { shelterAt } from './animal-life.js';
import { dryBody, dryNear, dryTile } from './waterline.js';
import { parSnap } from './pond-life.js';
import { beachOf } from './shore-life.js';
import { tally } from '../ai/wild-ethology.js';
import { startFew } from './start-count.js';
import { spoil, count } from './egg-fate.js';

const DAY = TICKS_PER_DAY;
export const TORT_NEST_DAYS = 7;                                         // días que tardan los huevos en nacer
const WALK = 0.011, HURRY = 0.017;
const RAIDERS = { fox: 'Un zorro', boar: 'Un jabalí', cerdoli: 'Un cerdolí', cobra: 'Una cobra', bear: 'Un oso' };   // los que desentierran nidos
const HARMLESS = new Set(['lion', 'fox', 'wolf', ...SNAKES, 'bear']);             // a una grande adentro del caparazón no le pueden hacer nada

export function newTortoise(rng, x, y, sex, extra = {}) {
  const big = Math.round((sex === 'F' ? 0.92 + rng() * 0.22 : 0.78 + rng() * 0.2) * 100) / 100;   // la hembra es más grande
  return being({ k: 'tortoise', x, y, z: 0, s: 'walk', t: Math.floor(rng() * 60), face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex, tx: x, ty: y, hx: x, hy: y, warm: 0.5, big, sz: big, ...extra });
}
const tile = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const say = (grid, key, tick, wait, x, y, text, color = '#e8e0b0') => {
  const cs = grid.critterState; if (tick < (cs.said[key] ?? -1e9)) return;
  cs.said[key] = tick + wait; floatText(x, y, text, color);
};
const awake = c => c.s !== 'hib' && c.s !== 'sleep' && c.s !== 'carried' && c.s !== 'fall';
export const tortoiseHidden = c => c.s === 'hib';
// Lo que vale su caparazón: blando al nacer, duro de grande.
const armor = o => clamp(((o.sz ?? 1) - 0.2) / 0.45, 0, 1);

// ---- caminar ----
function goTo(grid, o, x, y) {
  const via = groundVia(grid, o.x, o.y, x, y, 1500, o);
  if (!via) return false;
  o.tx = x; o.ty = y; o.via = via; return true;
}
// Un paso hacia donde iba: true si llegó (o si algo le cortó el camino).
function stride(grid, o, v, tick) {
  v *= pace(o) * (o.sk ?? 1) * (0.6 + 0.4 * (o.sz ?? 1));   // con frío, renga o chiquita: más despacio
  const p = o.via?.length ? o.via[0] : null, tx = p ? p[0] : o.tx, ty = p ? p[1] : o.ty;
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  if (d <= v) { o.x = tx; o.y = ty; if (p) { o.via.shift(); return false; } return true; }
  const nx = o.x + dx / d * v, ny = o.y + dy / d * v;
  if (tile(grid, nx, ny) !== tile(grid, o.x, o.y) && !treads(grid, o, nx, ny) && grid.passable(Math.floor(o.x), Math.floor(o.y), false)) { o.via = null; o.tx = o.x; o.ty = o.y; return true; }
  o.x = nx; o.y = ny;
  if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1;
  return false;
}
// La mejor casilla cerca según un puntaje (null si ninguna sirve).
function pick(grid, rng, x, y, r, n, score) {
  let best = null, bs = 0;
  for (let k = 0; k < n; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r);
    if (!grid.inside(tx, ty) || !grid.passable(tx, ty, false)) continue;
    const i = ty * grid.w + tx, s = score(i, tx, ty) / (1 + Math.hypot(tx + 0.5 - x, ty + 0.5 - y) * 0.12);
    if (s > bs) { bs = s; best = [tx + 0.3 + rng() * 0.4, ty + 0.4 + rng() * 0.4]; }
  }
  return best;
}
const LONG = 0.24;                                                         // medio largo del caparazón
const shade = (grid, x, y) => shelterAt(grid, Math.floor(x), Math.floor(y));
const underBush = (grid, rng, o, r = 6) => pick(grid, rng, o.x, o.y, r, 40, (i, x, y) => (grid.built?.[i] || (coldAt(grid, x, y) && !coldAt(grid, o.x, o.y)) || !dryTile(grid, x, y, LONG, 0.1) ? 0 : Math.max(0, shelterAt(grid, x, y) - 0.3)));
// El lugar seco más cercano, si está donde la moja el agua (null: ya está en seco).
const toDry = (grid, o) => { const p = dryBody(grid, o.x, o.y, LONG) ? null : dryNear(grid, o.x, o.y, LONG, (x, y) => grid.passable(x, y, false), 6, 0); return p && [p[0] + 0.5, p[1] + 0.5]; };

// ---- cada tick ----
export function tortoiseStep(grid, rng, o, tick, env) {
  switch (o.s) {
    case 'carried': if (!o.by || o.by.gone || o.by.load !== o) { o.by = null; o.s = 'fall'; o.vz = 0; } return;   // en las garras del águila: la mueve ella
    case 'fall': fall(grid, rng, o, tick, env); return;
    case 'flip': flipped(grid, rng, o, tick, env); return;
    case 'shell': if (--o.t <= 0) { o.s = 'walk'; o.t = 0; o.tx = o.x; o.ty = o.y; o.via = null; } return;   // asoma la cabeza y, si no hay nadie, sigue
    case 'hib':
      if (env.hour > 9 && env.hour < 16) { o.s = 'bask'; o.t = 500; o.warm = 0.2; burst(o.x, o.y, 'dust'); }   // la que quedó enterrada de cuando había invierno
      return;
  }
  const dark = env.hour < 6.5 || env.hour >= 19.5;
  if (o.s === 'sleep') { if (!dark && env.hour >= 6.5 + (o.ph % 1)) { o.s = env.wet ? 'walk' : 'bask'; o.t = coldAt(grid, o.x, o.y) ? 120 : 500; } return; }
  if (dark && o.s !== 'bed' && o.s !== 'dig') {                          // de noche duerme abajo de una mata, o donde esté
    const wet = toDry(grid, o), p = !wet && shade(grid, o.x, o.y) >= 0.6 ? null : underBush(grid, rng, o, 6) ?? wet;
    if (p && goTo(grid, o, p[0], p[1])) o.s = 'bed'; else o.s = 'sleep';
    return;
  }
  switch (o.s) {
    case 'bed': if (stride(grid, o, WALK, tick)) o.s = 'sleep'; return;
    case 'bask':                                                         // al sol hasta entrar en calor
      if (env.wet || (o.warm ?? 0) > 0.85 || --o.t <= 0) { o.s = 'walk'; o.t = 0; o.tx = o.x; o.ty = o.y; }
      return;
    case 'rest': if (--o.t <= 0) { o.s = 'walk'; o.t = 0; } return;
    case 'graze': {
      const i = tile(grid, o.x, o.y);
      if (--o.t > 0 && (o.vf ?? 0) < 0.98 && (grid.grass[i] ?? 0) > 0.03) return;
      if (o.gz) { ate(o, 'pasto', true, 0.3); o.gz = 0; }
      o.s = 'walk'; o.t = 0; break;
    }
    case 'eat': {                                                        // las bayas de las ramas bajas (se gastan)
      if (o.t % 30 === 0) { if (offer(grid, o.bush) >= 0.3) { if (fungiAt(grid, o.bush)) eatFungi(grid, o.bush, 0.3); else (grid.bush[o.bush] ? grid.berries : grid.fallen)[o.bush] -= 0.3; fed(o, 0.07); o.vw = Math.min(1, (o.vw ?? 1) + 0.03); o.gz = 1; } else o.t = 1; }
      if (--o.t > 0 && (o.vf ?? 0) < 0.98) return;
      if (o.gz) { ate(o, o.ate, true, 0.4); o.gz = 0; }
      o.s = 'walk'; o.t = 0; break;
    }
    case 'dig': lay(grid, rng, o, tick, env); return;
    case 'court': court(grid, rng, o, tick, env); return;
    case 'ram': ram(grid, rng, o, tick, env); return;
    case 'help': help(grid, rng, o, tick); return;
  }
  // caminando a algún lado
  if (o.s !== 'walk') o.s = 'walk';
  if (!stride(grid, o, o.next === 'dig' ? HURRY : WALK, tick)) {
    if (tick % 20 === 0) meet(grid, rng, o, tick, env);
    return;
  }
  if (o.next) { const n = o.next; o.next = null; if (arrive(grid, rng, o, n, tick, env)) return; }
  if (o.t > 0) { o.t--; return; }
  think(grid, rng, o, tick, env);
}
// Lo que hay para ella en esa casilla: bayas de la mata, hongos o fruta caída.
const offer = (grid, j) => (grid.bush[j] ? grid.berries?.[j] : fungiAt(grid, j) || grid.fallen?.[j]) ?? 0;
function arrive(grid, rng, o, n, tick, env) {
  if (n === 'graze') { o.s = 'graze'; o.t = 260 + Math.floor(rng() * 300); o.gz = 1; return true; }
  if (n === 'eat') { if (offer(grid, o.bush) < 0.3) return false; o.s = 'eat'; o.ate = plantFood(grid.bush[o.bush] ? null : plantOf(grid, o.bush)?.item ?? 'fruta'); o.t = 300; o.face = o.bush % grid.w + 0.5 >= o.x ? 1 : -1; return true; }
  if (n === 'rest') { o.s = 'rest'; o.t = 300 + Math.floor(rng() * 400); return true; }
  if (n === 'dig') { o.s = 'dig'; o.t = 420; return true; }
  return false;
}
const female = (o, tick) => o.sex === 'F' && !o.young && !o.gone;
// Qué hace ahora: el mismo cerebro que todos (ai/critter-brain.js), con lo que puede hacer una tortuga.
function think(grid, rng, o, tick, env) {
  const { hour } = env, i = tile(grid, o.x, o.y);
  const dt = Math.min(600, tick - (o.leanAt ?? tick)); o.leanAt = tick;
  if (!o.young || !o.mv) { const p = homeward(grid, o, mindOfC(o), tick, (x, y) => goTo(grid, o, x, y), 6); if (p && (o.vf ?? 1) > 0.2) { o.hx = p[0]; o.hy = p[1]; o.t = 5; o.next = null; return; } }   // en un bioma que no es el suyo: se va, despacio (habitat.js)
  if (goingHome(o)) { /* sigue viaje cuando pueda */ }
  else if (o.mv) { if ((o.vf ?? 1) > 0.65) settle(o, tick); else if (tick - o.mv.at > 6 * DAY) o.mv = null; }
  else if (!o.young && dt && restless(o, dt)) { setOff(o, tick, rng); tallyMove(grid, 'tortugaSeVa'); }
  if (o.sex === 'F' && laysNow(o, tick, env.year) && !isCold(o) && hour > 8 && hour < 17 && !env.wet) {   // con huevos: busca tierra pelada al sol
    const p = pick(grid, rng, o.x, o.y, 9, 50, (j, x, y) => (grid.built?.[j] || grid.farm?.[j] || grid.road?.[j] || shelterAt(grid, x, y) >= 0.6 ? 0 : 1.2 - (grid.grass[j] ?? 0)));
    if (p && goTo(grid, o, p[0], p[1])) { o.next = 'dig'; return; }
  }
  if (grid.hot && hour >= 11 && hour < 16 && !env.wet && (o.vf ?? 1) > 0.3) {   // el sol del mediodía la cocina: a la sombra
    if (shade(grid, o.x, o.y) >= 0.6) { o.s = 'rest'; o.t = 300; tally(grid, 'tortugaSombra'); return; }
    const p = underBush(grid, rng, o); if (p && goTo(grid, o, p[0], p[1])) { o.next = 'rest'; return; }
  }
  if (isCold(o)) { const p = offSnow(grid, o.x, o.y); if (p && goTo(grid, o, p[0], p[1])) { o.t = 0; return; } }   // a dos pasos del pasto: sale de la nieve
  if (isCold(o) && !env.wet && hour > 6.6 && hour < 17) { o.s = 'bask'; o.t = coldAt(grid, o.x, o.y) ? 120 : 400; tally(grid, 'tortugaBuscaSol'); return; }   // (en la nieve, un rato corto: lo primero es irse)
  let bush = -1, bd = 7;                                                // un arbusto con bayas, fruta caída u hongos, a la vista
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) {
    const j = tile(grid, o.x + dx, o.y + dy); if (j < 0 || offer(grid, j) < 1) continue;
    const d = Math.hypot(dx, dy); if (d < bd) { bd = d; bush = j; }
  }
  let mate = null, md = 12;
  if (keenMale(o, tick)) for (const f of onesOf(grid, 'tortoise')) if (f.k === 'tortoise' && female(f) && awake(f) && f.s !== 'flip' && open(f, tick) && !(o.shunE === f.e && tick - (o.shunAt ?? 0) < DAY)) { const d = gap(f, o); if (d < md) { md = d; mate = f; } }
  const grass = grid.grass[i] ?? 0, full = (o.vf ?? 1) > 0.95;
  const want = decide(o, tick, rng, { can: [...(full ? [] : ['Graze', ...(bush >= 0 ? ['Eat'] : [])]), 'Explore', 'Rest', ...(mate ? ['Court'] : [])], food: grass > 0.3 ? 1 : 0.4, share: { Graze: 0.9 }, night: false, extra: mate ? { Court: 0.4 + mindOfC(o).bold * 0.3 } : {} });
  if (want === 'Court') { o.s = 'court'; o.mt = mate; o.t = 900; return; }
  if (want === 'Eat') {
    const p = besideOf(grid, bush, o); if (p && goTo(grid, o, p[0], p[1])) { o.bush = bush; o.next = 'eat'; return; }
  }
  if (want === 'Graze' || want === 'Eat') {
    if (grass > 0.35) { arrive(grid, rng, o, 'graze', tick, env); return; }
    const p = pick(grid, rng, o.x, o.y, 5, 30, j => (grid.farm?.[j] || grid.built?.[j] ? 0 : Math.max(0, (grid.grass[j] ?? 0) - 0.15)));
    if (p && goTo(grid, o, p[0], p[1])) { o.next = 'graze'; return; }
    const m = foodMemory(o, tick, 25);                                   // acá no hay nada: va adonde se acuerda que comió
    if (m && goTo(grid, o, m.x + 0.5, m.y + 0.5)) { o.next = 'graze'; return; }
  }
  if (want === 'Rest') { o.s = 'rest'; o.t = 200 + Math.floor(rng() * 300); return; }
  if (o.mv && !goingHome(o)) {                                            // se va de su zona: despacio, siempre para el mismo lado (ai/moving.js)
    const p = leg(grid, rng, o, o.mv, 6);
    if (p && goTo(grid, o, p[0], p[1])) { o.hx = p[0]; o.hy = p[1]; o.t = 10; return; }
  }
  // pasear: por su zona, que con hambre se corre de a poco
  const r = (o.vf ?? 1) < 0.4 ? 14 : 7;
  for (let k = 0; k < 8; k++) {
    const x = Math.floor((o.hx + o.x) / 2 + (rng() - 0.5) * 2 * r) + 0.5, y = Math.floor((o.hy + o.y) / 2 + (rng() - 0.5) * 2 * r) + 0.6;
    if (grid.inside(Math.floor(x), Math.floor(y)) && !grid.built?.[tile(grid, x, y)] && (k > 6 || !dislike(grid, 'tortoise', o.x, o.y, x, y, o.likes)) && goTo(grid, o, x, y)) { o.hx += (x - o.hx) * 0.15; o.hy += (y - o.hy) * 0.15; o.t = 20 + Math.floor(rng() * 60); return; }
  }
  o.t = 60;
}
function besideOf(grid, i, o) {
  const x = i % grid.w, y = (i / grid.w) | 0;
  let best = null, bd = 99;
  for (const [dx, dy] of [[-0.62, 0.36], [0.62, 0.36], [0, 0.62]]) {
    const px = x + 0.5 + dx, py = y + 0.5 + dy, j = tile(grid, px, py);
    if (j < 0 || !grid.passable(Math.floor(px), Math.floor(py), false)) continue;
    const d = Math.hypot(px - o.x, py - o.y); if (d < bd) { bd = d; best = [px, py]; }
  }
  return best;
}

// ---- entre ellas ----
// Camina y se cruza con otra: la que está patas para arriba, o un rival.
function meet(grid, rng, o, tick, env) {
  if (o.young || o.next === 'dig') return;
  for (const c of grid.critters) {
    if (c === o || c.k !== 'tortoise' || c.gone || Math.abs(c.x - o.x) > 4 || Math.abs(c.y - o.y) > 4) continue;
    if (c.s === 'flip' && tick > (o.helpAt ?? 0) && gap(c, o) < 4) {
      o.helpAt = tick + 900;
      if (rng() < 0.25 + mindOfC(o).social * 0.5 + 0.5 * liking(o, c.e, tick) && rivalOf(o, c, tick) == null) { o.s = 'help'; o.mt = c; o.t = 700; return; }
    }
    if (o.sex === 'M' && c.sex === 'M' && !c.young && c.s === 'walk' && gap(c, o) < 1.6 && tick > (o.duelAt ?? 0) && tick > (c.duelAt ?? 0) && liking(o, c.e, tick) < 0.3) {   // al que lo dio vuelta no lo choca
      if (rivalOf(o, c, tick)?.won === false) { o.via = null; const a = Math.atan2(o.y - c.y, o.x - c.x); if (!goTo(grid, o, o.x + Math.cos(a) * 5, o.y + Math.sin(a) * 5)) o.t = 0; o.duelAt = tick + 600; return; }   // ya le ganó una vez: lo esquiva
      for (const [a, b] of [[o, c], [c, o]]) { a.s = 'ram'; a.mt = b; a.t = 180; a.via = null; a.next = null; a.duelAt = tick + DAY; a.face = b.x >= a.x ? 1 : -1; }
      say(grid, 'tortram', tick, 1500, o.x, o.y - 0.8, '¡Toc! ¡Toc! (dos machos se chocan los caparazones)');
      tally(grid, 'tortugaPelea'); return;
    }
  }
}
function ram(grid, rng, o, tick, env) {
  const c = o.mt;
  if (!c || c.gone || c.s !== 'ram' || c.mt !== o) { o.s = 'walk'; o.t = 0; o.mt = null; o.tx = o.x; o.ty = o.y; return; }
  o.face = c.x >= o.x ? 1 : -1;
  const d = gap(o, c), far = 0.55 + 0.25 * Math.max(0, Math.sin(o.t * 0.22));   // toma envión y choca
  if (Math.abs(d - far) > 0.04) { const k = clamp((d - far) * 0.5, -0.02, 0.03); o.x += (c.x - o.x) / (d || 1) * k; o.y += (c.y - o.y) / (d || 1) * k; }
  if (--o.t > 0 || (o.uid ?? 0) > (c.uid ?? 0) && c.t > 0) return;
  const [win, lose] = contest(o, c, tick, rng);
  win.s = 'walk'; win.t = 40; win.tx = win.x; win.ty = win.y; win.mt = lose.mt = null; win.duels = (win.duels ?? 0) + 1;
  if (rng() < 0.4) { turnOver(grid, lose, tick, env); lose.flipBy = 1; say(grid, 'tortflip', tick, 600, lose.x, lose.y - 0.8, '¡La dio vuelta!', '#ffd890'); }
  else { lose.s = 'walk'; lose.t = 0; const a = Math.atan2(lose.y - win.y, lose.x - win.x); if (!goTo(grid, lose, lose.x + Math.cos(a) * 6, lose.y + Math.sin(a) * 6)) { lose.tx = lose.x; lose.ty = lose.y; } }
}
function turnOver(grid, o, tick, env) { o.s = 'flip'; o.t = 0; o.tip = 0; o.via = null; o.next = null; o.pose = null; o.z = 0; o.flipAt = tick; tally(grid, 'tortugaPatasArriba'); env.news('Una tortuga de tierra quedó patas arriba: la podés ayudar con la Mano'); }
// Patas para arriba: estira el cuello, se hamaca y patalea hasta darse vuelta. Al rayo del sol, si tarda, se muere.
function flipped(grid, rng, o, tick, env) {
  if (o.tip) { tipOver(o, 0.12); return; }                               // la está ayudando la mano de quien juega
  o.t++;
  if (o.t % 20) return;
  if (grid.hot && env.hour > 11 && env.hour < 16 && !env.wet && shade(grid, o.x, o.y) < 0.6 && o.t > 600) { o.vh = Math.max(0, (o.vh ?? 1) - 0.015); if (o.vh <= 0) { die(o, 'calor'); return; } }
  if (rng() < 0.018 + 0.02 * (o.ve ?? 0.5) * (o.vh ?? 1)) { upright(o); say(grid, 'tortup', tick, 400, o.x, o.y - 0.7, 'Se hamacó hasta darse vuelta'); }
}
function upright(o) { o.s = 'walk'; o.t = 40; o.tx = o.x; o.ty = o.y; o.via = null; o.rights = (o.rights ?? 0) + 1; }
function help(grid, rng, o, tick) {
  const c = o.mt;
  if (!c || c.gone || c.s !== 'flip' || --o.t <= 0) { o.s = 'walk'; o.t = 0; o.mt = null; o.tx = o.x; o.ty = o.y; return; }
  o.face = c.x >= o.x ? 1 : -1; o.via = null; o.tx = c.x - o.face * 0.5; o.ty = c.y + 0.02;
  if (gap(o, c) > 0.75) { stride(grid, o, HURRY, tick); return; }
  if (o.t % 25 === 0) { burst(c.x, c.y, 'dust'); if (rng() < 0.25) { upright(c); owes(null, c, o, 0.5, tick, 'dio vuelta'); c.helped = (c.helped ?? 0) + 1; o.helps = (o.helps ?? 0) + 1; tally(grid, 'tortugaAyuda'); say(grid, 'torthelp', tick, 300, c.x, c.y - 0.8, 'La empujó hasta darla vuelta', '#c8f0b0'); } }
}
// El macho la sigue, le cierra el paso y le da topetazos hasta que ella se queda quieta.
function court(grid, rng, o, tick, env) {
  const f = o.mt;
  if (!f || f.gone || !awake(f) || f.s === 'flip' || !open(f, tick) || --o.t <= 0) { o.s = 'walk'; o.t = 0; o.mt = null; o.courtAt = tick + 700; o.tx = o.x; o.ty = o.y; return; }
  o.face = f.x >= o.x ? 1 : -1;
  if (gap(o, f) > 0.8) { o.via = null; o.tx = f.x - o.face * 0.6; o.ty = f.y + 0.05; if (stride(grid, o, HURRY, tick) && gap(o, f) > 0.9) o.t = 0; return; }
  o.knock = tick;
  if (o.t % 40) return;
  say(grid, 'tortcourt', tick, 1500, f.x, f.y - 0.8, '¡Toc, toc! (el macho la corteja a topetazos)', '#f4c8d8');
  const like = wooed(f, o);
  if (like < picky(f)) { if (rng() < 0.15) { o.shunE = f.e; o.shunAt = tick; o.t = 1; f.t = 0; f.s = 'walk'; tally(grid, 'tortugaRechaza'); } else if (f.s === 'walk' && rng() < 0.3) f.t = 0; return; }   // no le gusta: sigue de largo hasta que él se cansa
  if (breedBlockC(f) || breedBlockC(o) || (f.vf ?? 1) < 0.35) { if (rng() < 0.1) o.t = 1; return; }
  if (rng() < like * 0.16) { f.wed = tick; f.dad = parSnap(o); f.s = 'rest'; f.t = 200; f.via = null; f.next = null; o.courts = (o.courts ?? 0) + 1; o.t = 1; tally(grid, 'tortugaPareja'); burst(f.x, f.y - 0.5, 'heart'); }
  else if (f.s === 'walk' && rng() < 0.3) f.t = 0;
}
function lay(grid, rng, o, tick, env) {
  if (o.t % 45 === 0) burst(o.x, o.y + 0.1, 'dust');
  if (--o.t > 0) return;
  const n = 3 + Math.floor(rng() * 2 + (o.vf ?? 0.5) * 1.6);
  (grid.critterState.tortNests ??= []).push({ x: o.x, y: o.y + 0.08, n, laid: tick, at: tick + TORT_NEST_DAYS * DAY, hot: 0.5, par: [parSnap(o), o.dad ?? parSnap(o)] });
  o.laidY = env.year; o.s = 'walk'; o.t = 0; o.vf = Math.max(0, (o.vf ?? 0.5) - 0.08); tally(grid, 'tortugaNido');
  env.news(`Una tortuga de tierra cavó un pozo y enterró ${n} huevos`);
}

// ---- el águila la suelta ----
// ¿Hay piedras ahí? Una roca suelta, la montaña o la lava dura.
export const rocky = (grid, i) => i >= 0 && !!(grid.ore?.[i] || grid.basalt?.[i] || grid.map.bio[i] === B.mountain);
function fall(grid, rng, o, tick, env) {
  o.vz = (o.vz ?? 0) + 0.012; o.z = Math.max(0, (o.z ?? 0) - o.vz);
  if (o.z > 0) return;
  const i = tile(grid, o.x, o.y), hard = rocky(grid, i), high = clamp(o.vz / 0.28, 0, 1), e = o.dropBy; o.vz = 0; o.dropBy = null;
  burst(o.x, o.y, 'dust');
  if (!(i >= 0 && grid.passable(Math.floor(o.x), Math.floor(o.y), false))) { const l = nearestLand(grid, Math.floor(o.x), Math.floor(o.y)); if (l && !(grid.lakeWet?.[i])) { o.x = l[0] + 0.5; o.y = l[1] + 0.6; } }
  if (rng() < (hard ? 0.7 : 0.2) * high * (1.25 - 0.5 * armor(o))) {
    say(grid, 'tortcrack', tick, 300, o.x, o.y - 0.8, hard ? '¡Crac! El caparazón se partió contra las piedras' : '¡Crac! Se le partió el caparazón', '#ffb070');
    die(o, 'águila'); if (e && !e.gone) e.cracked = [o.x, o.y];
    return;
  }
  o.vh = Math.max(0.05, (o.vh ?? 1) - 0.3 * high);
  if (e) attacked(o, o.x, o.y, tick, 'eagle');
  o.survived = (o.survived ?? 0) + 1;
  if (rng() < 0.5) turnOver(grid, o, tick, env); else { o.s = 'shell'; o.t = 250; }
  say(grid, 'tortsafe', tick, 300, o.x, o.y - 0.8, 'El caparazón aguantó el golpe', '#c8f0b0');
}

// ---- miedo (cada 10 ticks, desde critters.js) ----
// Se mete en el caparazón si ve u oye cerca a una persona, a un cazador o a un jaguar. Si el mismo anda un rato por ahí y
// no le hace nada, se acostumbra y sigue en lo suyo.
export function hide(o, x, y, k, tick, fright = 0.4) {
  if (o.s === 'hib' || o.s === 'carried' || o.s === 'fall' || o.s === 'flip') return;
  if (o.s !== 'shell') { scared(o, x, y, tick, k, fright); o.s = 'shell'; o.shut = tick; o.via = null; o.next = null; o.pose = null; o.mt = null; o.dk = null; }
  o.t = 90 + Math.floor(mindOfC(o).nervous * 120);
}
export function tortoiseReact(w, grid, rng, list, tick, env, closest) {
  let cats = null;
  for (const c of list) {
    if (c.k !== 'tortoise' || c.gone || c.s === 'hib' || c.s === 'carried' || c.s === 'fall') continue;
    const soft = 1 - armor(c), r = 2.4 * fleeScale(c, tick);
    const t = closest(c.x, c.y, r, o => (o.kind === 'person' || o.kind === 'hunter') && !o.asleep && !(c.used === o.id && tick < c.usedU), c);
    if (t && t.o.kind === 'hunter' && t.d < 1.1 && tick > (c.bitAt ?? 0)) {
      const id = t.o.id, n = w.get(t.o.e, 'Needs'), hungry = (n?.hunger ?? 1) < 0.75;
      if (hungry && (id === 'fox' || id === 'snake' || id === 'cobra') && soft > 0.45 && !(isSnake(id) && (c.sz ?? 1) > 0.3)) {   // una chiquita: el caparazón todavía es blando
        c.bitAt = tick + 40;
        if (rng() < 0.35 * soft * (c.s === 'shell' ? 0.7 : 1) && pounceOn(w, grid, t.o.e, c.x, c.y, tick, 40)) {
          die(c, hunterName(w, t.o.e)); burst(c.x, c.y, 'dust'); n.hunger = Math.min(1, n.hunger + (id === 'fox' ? 0.12 : 0.4));
          say(grid, 'torteaten', tick, 1500, c.x, c.y - 0.6, id === 'fox' ? 'Un zorro se comió una tortuguita' : `Una ${id === 'cobra' ? 'cobra' : 'culebra'} se tragó una tortuguita`, '#ffd890');
          continue;
        }
        attacked(c, t.o.x, t.o.y, tick, id);
      } else if (HARMLESS.has(id) && soft < 0.5 && c.s === 'shell' && hungry && rng() < 0.2) {   // la muerde, la da vueltas y no puede
        c.bitAt = tick + 700; c.foiled = (c.foiled ?? 0) + 1; attacked(c, t.o.x, t.o.y, tick, id); tally(grid, 'tortugaCaparazon');
        say(grid, 'tortsafe', tick, 900, c.x, c.y - 0.8, 'No le puede abrir el caparazón', '#c8f0b0');
      }
    }
    if (t && c.s !== 'flip' && (c.s === 'shell' || notices(w, c, t.o, t.d, env.night))) {
      if (c.s === 'shell' && tick - (c.shut ?? tick) > 260 && t.d > 0.8) { c.used = t.o.id; c.usedU = tick + 1800; }   // ya hace rato que está ahí y no pasó nada
      else hide(c, t.o.x, t.o.y, t.o.id, tick);
      continue;
    }
    if (c.s === 'flip') continue;
    cats ??= list.filter(j => j.k === 'jaguar' && !j.gone && !j.young && (j.z ?? 0) < 0.4 && (j.s === 'walk' || j.s === 'stalk' || j.s === 'pounce'));
    for (const j of cats) { const d = gap(j, c); if (d < 3.6 && notices(w, c, { x: j.x, y: j.y, kind: 'hunter', id: 'jaguar' }, d, env.night)) { hide(c, j.x, j.y, 'jaguar', tick, 0.6); break; } }
  }
}
// Lo que cuesta matarla a un cazador que sí puede: la patas para arriba está indefensa; adentro del caparazón, mucho menos.
export const crackOdds = o => (o.s === 'flip' ? 1.5 : o.s === 'shell' ? 0.6 : 1) * (1.6 - 0.9 * armor(o));

// ---- nidos (cada 100 ticks) y vida (una vez por día) ----
export function tortoiseNests(w, grid, rng, tick, env, cs) {
  const nests = cs.tortNests; if (!nests?.length || tick % 100) return null;
  let news = null;
  for (const n of nests) {
    if (n.n <= 0) continue;
    if (w && env.night) {
      const smell = Math.max(0.15, 1 - (tick - n.laid) / (3 * DAY));    // la tierra removida se huele las primeras noches
      for (const e of w.query('Species', 'Position')) {
        const id = w.get(e, 'Species').id;
        if (!RAIDERS[id] || w.has(e, 'Livestock') || w.has(e, 'Carcass') || w.get(e, 'Brain')?.asleep) continue;
        const p = w.get(e, 'Position'); if (Math.hypot(p.x - n.x, p.y - n.y) > 6 || rng() > 0.1 * smell || !smellsNest(w, e, n, false, tick)) continue;   // va, escarba y come ahí (ai/jobs/dig-nest.js)
        break;
      }
    }
    if (n.n > 0 && tick >= n.at && env.hour > 7 && env.hour < 17 && !env.wet) {   // nacen de día, escarbando hacia arriba
      let born = 0; const laid = n.n, bad = 0.2 + Math.max(0, n.hot - 0.75) * 2 + Math.max(0, 0.25 - n.hot) * 2;   // la tierra muy caliente los cocina, y la fría no los deja crecer
      for (let k = 0; k < n.n; k++) {
        const why = spoil(rng, 'tortoise', bad); if (why) { count(grid, why); continue; }
        const sex = rng() < n.hot ? 'F' : 'M', a = rng() * 6.28;
        grid.critters.push(hatch(newTortoise(rng, n.x + Math.cos(a) * 0.3, n.y + Math.sin(a) * 0.2, sex, { young: true, born: tick, sz: 0.2, par: n.par?.[0] ? n.par : null, vf: 0.8, hx: n.x, hy: n.y }), tick, born));
        born++;
      }
      n.n = 0; burst(n.x, n.y, 'dust');
      if (born) news = born === 1 ? 'Nació una tortuguita de tierra: salió sola del pozo' : `${born < laid ? `De ${laid} huevos nacieron` : 'Nacieron'} ${born} tortuguitas de tierra: salieron solas del pozo (${n.hot > 0.62 ? 'la tierra caliente hizo más hembras' : n.hot < 0.38 ? 'la tierra fresca hizo más machos' : 'machos y hembras por igual'})`;
    }
  }
  if (nests.some(n => n.n <= 0)) cs.tortNests = nests.filter(n => n.n > 0);
  return news;
}
export function tortoiseDay(grid, rng, list, tick, env, cs) {
  for (const n of cs.tortNests ?? []) n.hot = clamp(n.hot + (grid.weather === 'clear' ? 0.05 : grid.weather === 'rain' ? -0.1 : -0.02) + (grid.hot ? 0.03 : -0.03), 0.12, 0.88);
  const all = list.filter(c => c.k === 'tortoise' && !c.gone);
  for (const c of all) {                                                // crece despacio: a los dos años ya puede criar y a los tres deja de crecer
    const age = c.age ?? tick - (c.born ?? 0);
    c.sz = Math.round((0.2 + (c.big - 0.2) * clamp(age / (3 * YEAR), 0, 1) ** 0.8) * 1000) / 1000;
    if (c.young && tortGrown(c, tick)) c.young = false;
  }
  // Falta un sexo y no hay crías que lo vayan a cubrir: llega una flotando con la corriente (pasa de verdad: flotan y aguantan semanas en el mar).
  const has = s => all.some(c => c.sex === s);
  if (tick - (cs.tortIn ?? -1e9) > 5 * DAY && !(has('M') && has('F'))) {
    const wet = [...beachOf(grid).wet]; if (!wet.length) return null;
    const near = all[0], i = wet.map(j => [j, near ? Math.hypot(j % grid.w - near.x, ((j / grid.w) | 0) - near.y) : rng()]).sort((a, b) => a[1] - b[1])[0][0];
    const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.6;
    cs.tortIn = tick; list.push(newTortoise(rng, x, y, has('F') ? 'M' : 'F', { born: tick - Math.floor((4 + rng() * 6) * YEAR), hx: near?.x ?? x, hy: near?.y ?? y, vf: 0.4, vw: 0.5 }));
    return 'Llegó una tortuga de tierra flotando con la corriente: salió caminando por la playa';
  }
  return null;
}
// El mundo arranca con tres parejas, en dos lugares con pasto y matas (también en partidas viejas).
export function initTortoises(grid, rng, list, tick) {
  const spots = [];
  for (let k = 0; k < 400; k++) {
    const x = 3 + Math.floor(rng() * (grid.w - 6)), y = 3 + Math.floor(rng() * (grid.h - 6)), i = y * grid.w + x;
    if (!grid.passable(x, y, false) || grid.built?.[i] || grid.farm?.[i] || WORTH[rate('tortoise', grid.map.bio[i])] < (k < 300 ? 3 : 2)) continue;
    let s = 0; for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const j = tile(grid, x + dx, y + dy); if (j >= 0) s += (grid.grass[j] ?? 0) + (grid.bush[j] ? 3 : 0) - (grid.built?.[j] ? 5 : 0); }
    spots.push([s, x, y]);
  }
  spots.sort((a, b) => b[0] - a[0]);
  const a = spots[0]; if (!a) return;
  const b = spots.find(q => { const d = Math.hypot(q[1] - a[1], q[2] - a[2]); return d > 12 && d < 45; }) ?? a;
  for (const [q, n] of [[a, startFew(grid, 6) > 4 ? 2 : 1], [b, 1]]) for (let k = 0; k < n * 2; k++) {
    const p = pick(grid, rng, q[1], q[2], 4, 20, () => 1) ?? [q[1] + 0.5, q[2] + 0.5];
    const o = newTortoise(rng, p[0], p[1], k % 2 ? 'F' : 'M', { born: tick - Math.floor((3 + rng() * 14) * YEAR), hx: q[1], hy: q[2] });
    list.push(o);
  }
}
export function releaseTortoise(grid, list, x, y, rng, tick, swam = '') {
  const sex = rng() < 0.5 ? 'M' : 'F';
  list.push(newTortoise(rng, x + 0.5, y + 0.6, sex, { out: 1, born: tick - Math.floor((3 + rng() * 8) * YEAR) }));
  return `Una tortuga de tierra (${sex === 'M' ? 'macho' : 'hembra'}): toma sol a la mañana, come pasto y bayas, y si algo la asusta se mete en el caparazón${swam}`;
}

// ---- en palabras (la ficha) ----
const EATING = { hongos: 'comiendo hongos', frutos: 'comiendo fruta caída' };
const DOING = {
  bask: 'tomando sol con las patas estiradas, para entrar en calor', graze: 'comiendo pasto a mordiscos', eat: 'comiendo bayas de las ramas bajas', rest: 'descansando',
  sleep: 'durmiendo, con la cabeza guardada', bed: 'buscando una mata donde pasar la noche', shell: '¡metida en el caparazón! Espera que se vaya el peligro',
  flip: '¡patas para arriba! Se hamaca para darse vuelta. Podés ayudarla con la Mano, en Divinidad', dig: 'cavando un pozo con las patas de atrás para poner sus huevos',
  hib: 'enterrada, durmiendo', court: 'siguiendo a una hembra y dándole topetazos', ram: 'chocando el caparazón contra otro macho',
  help: 'empujando a una que está patas para arriba', carried: '¡en las garras de un águila!', fall: '¡cayendo!', walk: 'caminando despacio', sip: 'tomando agua',
};
export function tortoiseInfo(grid, c) {
  const baby = (c.sz ?? 1) < 0.45, to = c.s === 'walk' ? { graze: 'caminando hacia un pasto mejor', eat: 'caminando hacia algo rico que vio', rest: 'buscando la sombra', dig: 'buscando tierra pelada al sol para enterrar sus huevos' }[c.next] : null;
  const shade2 = c.s === 'rest' && grid.hot ? 'a la sombra, esperando que baje el sol' : null;
  const warm = c.s === 'hib' ? '' : freezing(c) ? ' · se está helando: si no sale de la nieve, se muere' : isCold(c) ? ' · está fría: camina más lento' : '';
  return `<strong>${baby ? 'Tortuguita de tierra' : c.young ? 'Tortuga de tierra joven' : 'Tortuga de tierra'}</strong>${to ?? shade2 ?? (c.s === 'eat' ? EATING[c.ate] : null) ?? DOING[c.s] ?? 'caminando despacio'}${warm} · Come pasto, bayas y hongos y vive muchísimos años. ${baby ? 'Nadie la cuida: nació sola y su caparazón todavía es blando, así que la buscan zorros, serpientes y águilas' : 'Adentro del caparazón, el zorro y el lobo no pueden hacerle nada; el jaguar lo quiebra con los dientes y el águila levanta a las medianas y las suelta sobre las piedras'}`;
}
export function tortoiseText(c) {
  const out = [], n = (k, one, many) => (k === 1 ? one : `${k} ${many}`), a = c.sex === 'M' ? 'otro macho' : 'otra';
  if (c.foiled) out.push(`El caparazón la salvó ${n(c.foiled, 'una vez', 'veces')} de un cazador`);
  if (c.survived) out.push(`Un águila la soltó desde el aire y aguantó${c.survived > 1 ? ` (${c.survived} veces)` : ''}`);
  if (c.duels) out.push(`Le ganó ${n(c.duels, 'una pelea', 'peleas')} a topetazos a ${a}`);
  if (c.helped) out.push('Otra tortuga la ayudó a darse vuelta');
  if (c.hands) out.push(`La ayudaste ${n(c.hands, 'una vez', 'veces')} a darse vuelta con la mano`);
  if (c.helps) out.push(`Ayudó ${n(c.helps, 'una vez', 'veces')} a otra que estaba patas para arriba`);
  if (c.laidY != null) out.push('Ya puso huevos');
  return out.join(' · ');
}
export function tortoiseThought(c) {
  if (freezing(c) && c.s !== 'sleep') return heatSay(c);
  switch (c.s) {
    case 'bask': return 'Me duelen las patas de frío. Me quedo al sol y después voy a comer.';
    case 'shell': return 'Acá adentro no me toca nadie. Espero.';
    case 'flip': return c.t > 500 ? 'No llego... ¿alguien me empuja?' : 'Estiro el cuello, me hamaco... ya casi.';
    case 'rest': return 'Descanso un poco: apuro no tengo.';
    case 'dig': return 'Esta tierra está tibia: acá van a estar bien.';
    case 'court': return '¡Toc, toc! Mirame: soy yo.';
    case 'ram': return '¡Este lugar es mío! ¡Toc!';
    case 'help': return 'Está patas para arriba. La empujo.';
    case 'carried': return '¡Bajame! ¡Está altísimo!';
  }
  return '';
}
