// El erizo africano: un caminante nocturno y solitario de la sabana (lo pidió el dueño el 27 dic).
// Cómo es el de verdad (Atelerix albiventris; animaldiversity.org), y qué se tomó de ahí:
// · De día duerme hecho una bola en un refugio: un hueco con hojas al pie de una mata, un árbol o una piedra. De noche camina kilómetros
//   olfateando el suelo. Ve poco: lo guían la nariz y el oído.
// · Come bichos, arañas y hasta escorpiones: el veneno casi no le hace nada. Escarba y saca lo que está a poca profundidad.
// · Con hambre y sin bichos cerca, también mordisquea fruta caída y bayas bajas: un poco de planta entra en su comida.
// · Si algo lo asusta se cierra en una bola de púas. Si le insisten, resopla y pega saltitos para pinchar.
// · Un olor o un sabor nuevo lo mastica hasta hacer espuma y se la pasa por las púas con la lengua, todo torcido.
// · Vive solo. Si dos se cruzan, se huelen y cada uno se va por su lado. El macho da vueltas y vueltas alrededor de la hembra, que bufa.
// · Las crías nacen con las púas tapadas por la piel. Maman unas cinco semanas; después salen detrás de la madre y al final se van.
// · Con mucho frío o en la seca, si está gordo, se queda durmiendo varios días.
// Decisiones del juego: un mes son dos días (el año tiene 24). Tienen cría una vez por año, en primavera o verano.
import { canMilk, milk } from './reserves.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { burst } from '../core/fx.js';
import { coldAt } from './frost.js';
import { YEAR } from '../core/calendar.js?v=953';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { lineDry, groundVia } from './ground-path.js';
import { treads } from './ford.js';
import { icy } from './ice-isle.js';
import { bornAt, goingHome, homeward, rateAt } from './habitat.js';
import { die, mindOfC, notices, scared } from './critter-mind.js';
import { accepts, farFor, inMood, ownHours } from '../ai/own-hours.js?v=953';
import { hunterName } from './critters.js';
import { tucked } from './scorpions.js';
import { smellIsoca, isocaMeal } from './toritos.js';
import { smellWorm, wormMeal } from './worms.js';
import { ignore, unbothered, usedTo } from './harmless.js';
import { pounceOn, mouthTo } from './bite.js';
import { findFruit, biteFruit, fruitName, juicy } from '../ai/forage.js';
import { plantOf } from './harvest.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { fightBack, shunned } from '../ai/fight.js';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { remember } from '../ai/mind.js';
import { ate } from '../ai/diet.js';
import { eats } from '../data/foodweb.js';
import { openSpot, openNear, openRoute } from './open-spot.js';
import { startFew } from './start-count.js';

const DAY = TICKS_PER_DAY;
const WALK = 0.016, TROT = 0.036, CARRY = 2.4 * DAY, NURSE = 2 * DAY, LEAVE = 4 * DAY, ALONE = 3.2;   // preñez, cuánto maman, cuándo se van, y a qué distancia ya le molesta otro erizo
const BITE = { cricket: 0.2, hopper: 0.18, beetle: 0.22, spider: 0.15, caterpillar: 0.2, maggot: 0.1, termite: 0.05, ant: 0.03 };
const NAME = { worm: 'una lombriz', isoca: 'una isoca', torito: 'un bicho torito', maggot: 'una larva', cricket: 'un grillo', hopper: 'un saltamontes', beetle: 'un escarabajo', spider: 'una araña', caterpillar: 'una oruga', ant: 'una hormiga', termite: 'una termita', scorpion: 'un escorpión' };
const NEW = { worm: 'una lombriz', cricket: 'un grillo', hopper: 'un saltamontes', beetle: 'un escarabajo', spider: 'una araña', scorpion: 'un escorpión', isoca: 'una isoca', torito: 'un bicho torito', caterpillar: 'una oruga' };

export const newHedgehog = (sex, x, y, rng, extra = {}) => (being({ k: 'hedgehog', x, y, z: 0, s: 'still', t: 20, face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, sz: 0.9 + rng() * 0.2, home: null, knows: [], tx: x, ty: y, ...extra }));
export const balled = c => c.s === 'curl' || c.s === 'den' || c.s === 'pup';   // hecho una bola
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const doorOf = (grid, i) => [i % grid.w + 0.5, ((i / grid.w) | 0) + 0.7];
const soil = (grid, i) => i >= 0 && grid.passable(i % grid.w, (i / grid.w) | 0, false) && !grid.built[i] && !grid.tree[i] && !grid.blocked?.[i] && !grid.farm?.[i] && !grid.road?.[i] && !grid.lakeWet?.[i] && !grid.brook?.[i];
const ME = [0.24, 0.32, 0.03];
const roomy = (grid, i) => soil(grid, i) && !icy(grid, i) && openSpot(grid, ...doorOf(grid, i), ME);
const others = (grid, o) => onesOf(grid, 'hedgehog').filter(c => c !== o && c.k === 'hedgehog' && !c.gone);
const outside = (o, env) => ownHours(o, env, 18.6, 6) && !(env.wet && env.hour > 5);
// ¿Se queda durmiendo varios días? Con frío de verdad, o si hace días que no encuentra bichos, y algo de reservas; el hambre lo despierta. Lo dice su cuerpo, no el calendario.
// También el joven que ya vive solo, y el que viene flaco: si espera a estar gordo para dormirse, en un invierno sin bichos se muere buscándolos.
const torpid = (grid, o) => (coldAt(grid, o.x, o.y) || (o.cond ?? 1) < 0.42) && !o.kids && !o.mom && (o.vf ?? 1) > (o.slow ? 0.2 : 0.4);

// ---- caminar ----
function step(grid, o, x, y, v) {
  v *= (o.sk ?? 1) * (0.55 + 0.45 * (o.sz ?? 1));
  const p = o.via?.[0]; if (p) { x = p[0]; y = p[1]; }
  const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
  if (d <= v) { o.x = x; o.y = y; if (!p) return true; o.via.shift(); if (!o.via.length) o.via = null; return false; }
  const nx = o.x + dx / d * v, ny = o.y + dy / d * v;
  if (!treads(grid, o, nx, ny) && grid.passable(Math.floor(o.x), Math.floor(o.y), false)) { o.via = null; return 'wall'; }
  o.x = nx; o.y = ny; o.hx = dx / d; o.hy = dy / d; if (Math.abs(dx) > d * 0.15) o.face = dx > 0 ? 1 : -1;
  return false;
}
function goTo(grid, o, x, y, next, v = WALK) {
  o.via = null;
  const round = openRoute(grid, o.x, o.y, x, y, ME, (a, b) => grid.passable(Math.floor(a), Math.floor(b), false));
  if (round) { if (round.length > 1) o.via = round; } else if (!lineDry(grid, o.x, o.y, x, y)) { const way = groundVia(grid, o.x, o.y, x, y, 1500, o); if (!way?.length) return false; o.via = way.map(p => [p[0], p[1]]); }
  o.s = 'walk'; o.tx = x; o.ty = y; o.next = next; o.v = v; o.t = 1500; return true;
}
function spot(grid, rng, o, cx, cy, r) {
  for (let k = 0; k < 24; k++) {
    const a = rng() * 6.283, d = r * (0.3 + 0.7 * rng()), x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, i = tileOf(grid, x, y);
    if (soil(grid, i) && openSpot(grid, x, y, ME) && rateAt(grid, 'hedgehog', x, y, o.likes) !== 'bad' && lineDry(grid, o.x, o.y, x, y)) return [x, y];
  }
  return null;
}
const halt = (o, t) => { o.s = 'still'; o.t = t; o.next = null; o.via = null; o.prey = null; o.tx = o.x; o.ty = o.y; };
const goHome = (grid, o, v = WALK) => o.home != null && goTo(grid, o, ...doorOf(grid, o.home), 'den', v);

// ---- el refugio ----
// Al lado de algo que lo tape: una mata, un árbol o una piedra, y lejos de otro erizo.
const shelter = (grid, x, y) => { for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const i = tileOf(grid, x + a, y + b); if (i >= 0 && (grid.bush?.[i] || grid.tree[i] || grid.ore?.[i])) return true; } return false; };
function makeHome(grid, rng, o) {
  const all = others(grid, o); let best = null, bs = 1e9;
  for (let k = 0; k < 40; k++) {
    const x = Math.floor(o.x + (rng() - 0.5) * 16), y = Math.floor(o.y + (rng() - 0.5) * 16), i = tileOf(grid, x, y);
    if (i < 0 || !roomy(grid, i) || !lineDry(grid, o.x, o.y, x + 0.5, y + 0.7)) continue;
    const near = all.some(c => c.home != null && Math.hypot(c.home % grid.w - x, ((c.home / grid.w) | 0) - y) < 6);
    const s = Math.hypot(x - o.x, y - o.y) * 0.5 + (near ? 12 : 0) + (shelter(grid, x, y) ? 0 : 7) + (rateAt(grid, 'hedgehog', x, y, o.likes) === 'home' ? 0 : 4); if (s < bs) { bs = s; best = i; }
  }
  if (best == null || !goTo(grid, o, ...doorOf(grid, best), 'nest')) { const p = spot(grid, rng, o, o.x, o.y, 7); if (!p || !goTo(grid, o, p[0], p[1], 'on')) halt(o, 120); return; }
  o.site = best;
}

// ---- comer ----
function sniff(grid, o, tick) {
  const vf = o.vf ?? 1; if (vf > 0.85) return null;                       // lleno no caza: lo que no le entra lo desperdiciaría
  const r = 2.4 + (1 - vf) * 3.2; let best = null, bd = r;
  for (const b of grid.bugs ?? []) {
    if (!BITE[b.k] || b.gone || (b.z ?? 0) > 0.12 || b.net != null || b.s === 'wing' || b.s === 'fly' || b === o.lost) continue;
    const dx = b.x - o.x, dy = b.y - o.y; if (Math.abs(dx) > r || Math.abs(dy) > r) continue;
    const d = Math.hypot(dx, dy) * (BITE[b.k] < 0.08 ? 1.7 : 1); if (d < bd && lineDry(grid, o.x, o.y, b.x, b.y)) { bd = d; best = b; }
  }
  const iso = smellIsoca(grid, o.x, o.y, Math.min(bd, 2.4), tick);         // las que están a poca profundidad las huele y las desentierra
  if (iso && lineDry(grid, o.x, o.y, iso.x, iso.y)) { best = iso; bd = Math.hypot(iso.x - o.x, iso.y - o.y); }
  const worm = smellWorm(grid, o.x, o.y, Math.min(bd, r), tick); if (worm && lineDry(grid, o.x, o.y, worm.x, worm.y)) { best = worm; bd = Math.hypot(worm.x - o.x, worm.y - o.y); }   // la que asomó a buscar hojas
  for (const c of onesOf(grid, 'scorpion')) if (c.k === 'scorpion' && !c.gone && !tucked(c) && !o.young) { const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < bd && lineDry(grid, o.x, o.y, c.x, c.y)) { bd = d; best = c; } }
  return best;
}
// Sin bichos a mano y con hambre: la fruta caída o una mata con bayas que tenga cerca.
// openSpot no sirve acá: cuenta el dibujo de la misma planta, y pegado a la comida siempre da que no.
const stands = (grid, x, y) => { const i = tileOf(grid, x, y); return i >= 0 && grid.passable(Math.floor(x), Math.floor(y), false) && !grid.rocky?.[i] && !grid.ore?.[i] && !grid.lakeWet?.[i]; };
// En una mata se para adelante, al pie, para no quedar metido entre las hojas; si ahí no hay lugar, bien al costado.
function fruitSpot(grid, i) {
  const x = i % grid.w + 0.5, y = (i / grid.w) | 0; if (!grid.bush[i]) return { x, y: y + 0.78, r: 0.1 };
  return stands(grid, x - 0.35, y + 1.1) && stands(grid, x + 0.35, y + 1.1) ? { x, y: y + 1.1, r: 0.1 } : { x, y: y + 0.96, r: 0.5 };
}
function toFruit(grid, o, tick) {
  const vf = o.vf ?? 1; if (vf > 0.6) return false;
  const i = findFruit(grid, 'hedgehog', o, o.x, o.y, 5 + (1 - vf) * 11, tick); if (i < 0) return false;
  const f = fruitSpot(grid, i), side = o.x <= f.x ? -1 : 1;
  for (const s of [side, -side]) { const x = f.x + s * (f.r + 0.2); if (stands(grid, x, f.y) && goTo(grid, o, x, f.y, 'fruit')) { o.fruit = i; return true; } }
  o.noFruit = { i, until: tick + 1500 }; return false;
}
function nibble(grid, o, tick) {
  const i = o.fruit, f = i != null ? fruitSpot(grid, i) : null; if (!f || Math.hypot(f.x - o.x, f.y - o.y) > 1 || --o.t < 0) { halt(o, 20); return; }
  if (!mouthTo(o, f, WALK, (x, y) => grid.passable(Math.floor(x), Math.floor(y), false))) return;
  const item = grid.bush[i] ? null : plantOf(grid, i)?.item, v = biteFruit(grid, 'hedgehog', i); if (!v) { halt(o, 20); return; }
  const food = item ? 'frutos' : 'bayas'; o.meal = v; o.ate = food; o.fruitName = fruitName(item); if (juicy(item)) o.vw = Math.min(1, (o.vw ?? 1) + 0.03);
  ate(o, food, true, v); if (o.mem) remember(o, 'food', Math.floor(o.x), Math.floor(o.y), tick, 0.4); tallyMove(grid, 'erizoFruta'); o.s = 'eat'; o.t = 70;
}
const chase = (o, b) => { o.prey = b; o.s = 'chase'; o.t = 170; o.via = null; o.next = null; };
function seize(w, grid, rng, o, b, tick) {
  const iso = b.k === 'isoca' || b.k === 'torito'; o.prey = null; o.face = b.x >= o.x ? 1 : -1;
  if (!iso && rng() > (b.k === 'hopper' || b.k === 'cricket' ? 0.55 : 0.85)) { o.lost = b; halt(o, 25); return; }
  if (b.k === 'scorpion') { fightBack(w, rng, tick, o, b, { cornered: true }); if (o.gone) return; }   // lo pica, y casi no le hace nada (TOUGH, en ai/fight.js)
  const v = b.k === 'worm' ? wormMeal(b) * 0.9 : iso ? isocaMeal(b).v : b.k === 'scorpion' ? 0.35 : BITE[b.k];
  die(b, 'erizo'); if (iso) burst(b.x, b.y, 'soil', rng);
  o.meal = v; o.ate = b.k; o.caught = (o.caught ?? 0) + 1; ate(o, b.k, true, v); tallyMove(grid, iso ? 'erizoIsoca' : 'erizoCaza');
  if (o.mem) remember(o, 'food', Math.floor(o.x), Math.floor(o.y), tick, 0.5);
  o.s = 'eat'; o.t = 26 + Math.round(v * 170);
}

// ---- pareja y crías ----
const season = (o, tick) => inMood(o, tick, 0.5);
const ready = (o, env) => !o.young && !o.mom && o.bredYear !== env.year && (o.vf ?? 0) > 0.45 && (o.cond ?? o.vf ?? 0) > 0.55 && !breedBlockC(o);   // cond: cómo viene comiendo hace un par de días
const willing = (f, env, tick) => f.sex === 'F' && season(f, tick) && ready(f, env) && f.preg == null && !f.kids && tick > (f.noT ?? 0);
function findBride(grid, o, env, tick) {
  if (!season(o, tick)) return null; let best = null, bd = 1e9;
  for (const f of others(grid, o)) if (willing(f, env, tick) && f.s !== 'court' && o.no !== f.e) { const r = Math.hypot(f.x - o.x, f.y - o.y), d = farFor(o, f, r); if (r < 55 && d < bd) { bd = d; best = f; } }
  if (!best) o.no = null;                                                  // no hay otra: más adelante le insiste a la que no quiso
  return best;
}
// La ronda: él camina en círculos alrededor de ella, que gira para mirarlo y le bufa con las púas de la frente paradas.
function court(grid, rng, o, env, tick) {
  const f = o.bride;
  if (!f || f.gone || f.s !== 'court' || f.bride !== o) { o.bride = null; halt(o, 40); return; }
  o.t--; if (o.sex === 'F') { f.bride && (o.face = f.x >= o.x ? 1 : -1); return; }
  const a = Math.atan2((o.y - f.y) * 1.5, o.x - f.x) + 0.028, x = f.x + Math.cos(a) * 0.72, y = f.y + Math.sin(a) * 0.48, dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy) || 1, v = Math.min(d, 0.024);
  if (grid.passable(Math.floor(o.x + dx / d * v), Math.floor(o.y + dy / d * v), false)) { o.x += dx / d * v; o.y += dy / d * v; }
  if (Math.abs(dx) > d * 0.2) o.face = dx > 0 ? 1 : -1; o.tx = o.x; o.ty = o.y;
  if (o.t > 0) return;
  o.bride = f.bride = null;
  if (accepts(f, o, tick, f.born)) { o.bredYear = f.bredYear = env.year; f.mate = o; f.preg = tick; tallyMove(grid, 'erizoPareja'); } else { o.no = f.e; f.noT = tick + 500; }
  halt(f, 60); const p = spot(grid, rng, o, o.x, o.y, 7); if (!p || !goTo(grid, o, p[0], p[1], 'on')) halt(o, 40);   // y cada uno por su lado
}
function giveBirth(grid, rng, f, tick) { f.preg = null; f.kids = 0; labor(f, tick, clamp(1 + Math.floor(((f.cond ?? f.vf ?? 0.6) - 0.4) * 5 + rng() * 2.4), 1, 5)); }
onBirth('hedgehog', (grid, rng, f, tick, k, n) => {
  const par = [f, f.mate && !f.mate.gone ? f.mate : null].map(p => (p?.mi ? { e: p.e, mi: p.mi, gen: p.gen ?? 0 } : null)).filter(Boolean);
  const c = newHedgehog(rng() < 0.5 ? 'M' : 'F', f.x + (k - (n - 1) / 2) * 0.16, f.y + 0.06, rng, { sz: 0.28, young: true, mom: f, born: tick, vf: 0.8, s: 'pup', slot: k, ...(par.length ? { par: [par[0], par[1] ?? par[0]] } : {}) });
  grid.critters.push(c); f.kids = k + 1; if (!k) tallyMove(grid, 'erizoNace'); return c;
});
function pupStep(grid, rng, o, tick, env) {
  const m = o.mom, age = tick - (o.born ?? tick), gone = !m || m.gone;
  if (tick % 20 === 0) {
    if (!gone && m.s === 'den' && Math.hypot(m.x - o.x, m.y - o.y) < 1.2 && canMilk(m, 0.12) && (o.vf ?? 0) < 0.95) { o.vf = Math.min(1, (o.vf ?? 0) + 0.03); milk(m, 0.003); }
    if ((o.vf ?? 0) > 0.25) o.sz = Math.min(0.8, (o.sz ?? 0.28) + 0.52 * 20 / LEAVE);
  }
  if (gone ? (o.sz ?? 0) > 0.42 : age > LEAVE + (o.ph % 1) * DAY * 0.5) {  // ya sabe buscar comida: se va a hacer su vida
    if (!gone) m.kids = Math.max(0, (m.kids ?? 1) - 1); o.mom = null; o.slot = undefined;
    const p = spot(grid, rng, o, o.x, o.y, 9); if (!p || !goTo(grid, o, p[0], p[1], 'nest2')) halt(o, 40); return true;
  }
  if (gone || age < NURSE) { o.s = 'pup'; return true; }
  // Desde las cuatro semanas, sale en fila detrás de la madre.
  if (m.s === 'den') { const [x, y] = [m.x + ((o.slot ?? 0) - 1.5) * 0.16, m.y + 0.06]; if (Math.hypot(x - o.x, y - o.y) < 0.12) { o.s = 'pup'; return true; } o.s = 'walk'; o.next = 'mom'; if (step(grid, o, x, y, TROT) === 'wall') { o.x = x; o.y = y; } return true; }
  if (o.s === 'eat' || o.s === 'curl' || o.s === 'chase') return false;
  const b = (tick + Math.floor(o.ph * 10)) % 10 === 0 && (o.vf ?? 1) < 0.85 ? sniff(grid, o, tick) : null; if (b && Math.hypot(b.x - o.x, b.y - o.y) < 1.4) { chase(o, b); return true; }
  const lead = others(grid, o).find(c => c.mom === m && c.slot === (o.slot ?? 0) - 1 && c.s !== 'curl') ?? m, d = Math.hypot(lead.x - o.x, lead.y - o.y);
  if (d > 0.42) { o.s = 'walk'; o.next = 'mom'; if (step(grid, o, lead.x, lead.y, d > 1.2 ? TROT * 1.5 : WALK * 1.8) === 'wall') { const p = groundVia(grid, o.x, o.y, lead.x, lead.y, 800, o); if (p?.length) o.via = p.map(q => [q[0], q[1]]); } } else { o.s = 'still'; o.via = null; o.next = null; }
  return true;
}

// ---- cada tick ----
export function hedgehogStep(w, grid, rng, o, tick, env) {
  if (o.s === 'curl') {                                                   // cerrado: espera a que se vaya lo que lo asustó, y asoma la nariz antes de abrirse
    if (--o.t > 0) return; o.huff = 0; if (o.mom && !o.mom.gone) { o.s = 'still'; return; } halt(o, 30); return;
  }
  if (o.mom && pupStep(grid, rng, o, tick, env)) return;
  const beat = (tick + Math.floor(o.ph * 100)) % 100;
  if (beat === 0) {
    o.cond = Math.round(((o.cond ?? o.vf ?? 0.8) + ((o.vf ?? 0.8) - (o.cond ?? o.vf ?? 0.8)) * 0.014) * 1000) / 1000;
    if (o.home != null && !roomy(grid, o.home)) { o.home = null; if (o.s === 'den') halt(o, 1); }
    if (!goingHome(o)) {
      if (o.mv) { if ((o.vf ?? 1) > 0.65) { settle(o, tick); o.home = null; } else if (tick - o.mv.at > 5 * DAY) o.mv = null; }
      else if (!o.kids && o.preg == null && restless(o, 100)) { setOff(o, tick, rng); o.home = null; if (o.s === 'den') halt(o, 1); tallyMove(grid, 'erizoSeMuda'); }
    }
  }
  if (o.preg != null && tick - o.preg > CARRY && o.s === 'den') giveBirth(grid, rng, o, tick);
  const up = outside(o, env);
  switch (o.s) {
    case 'eat': if (--o.t > 0) return; { const k = o.ate; fed(o, o.meal ?? 0); o.meal = null;
      if (NEW[k] && !(o.knows ??= []).includes(k)) { o.knows.push(k); o.s = 'froth'; o.t = 190; tallyMove(grid, 'erizoEspuma'); return; }   // un sabor nuevo: a pasárselo por las púas
      if (o.mom && !o.mom.gone) { o.s = 'still'; return; }
      if (o.fruit != null && (k === 'frutos' || k === 'bayas') && (o.vf ?? 1) < 0.75) { o.s = 'nibble'; o.t = 120; return; }   // otro bocado de lo mismo
      halt(o, 12 + Math.floor(rng() * 30)); } return;
    case 'nibble': nibble(grid, o, tick); return;
    case 'froth': if (--o.t <= 0) halt(o, 30); return;
    case 'court': court(grid, rng, o, env, tick); return;
    case 'nest': if (--o.t % 30 === 0) burst(o.x, o.y, 'dust', rng); if (o.t <= 0) { o.home = o.site; o.site = null; o.s = 'den'; o.t = 60; } return;   // junta hojas y se acomoda
    case 'chase': {
      const b = o.prey; if (!b || b.gone || (b.z ?? 0) > 0.25 || (b.k === 'scorpion' && tucked(b)) || --o.t <= 0) { if (o.mom && !o.mom.gone) o.s = 'still'; else halt(o, 15); o.prey = null; return; }
      if (Math.hypot(b.x - o.x, b.y - o.y) < 0.24) { seize(w, grid, rng, o, b, tick); return; }
      if (step(grid, o, b.x, b.y, TROT) === 'wall') { o.lost = b; halt(o, 25); } return;
    }
    case 'walk': {
      if (!['den', 'nest', 'mate'].includes(o.next) && (tick + Math.floor(o.ph * 10)) % 10 === 0 && !goingHome(o)) {
        const b = sniff(grid, o, tick); if (b) { chase(o, b); return; }
        const near = o.next !== 'apart' && !o.young && others(grid, o).find(c => !c.mom && c.mom !== o && c.s === 'walk' && Math.hypot(c.x - o.x, c.y - o.y) < ALONE);
        if (near && !(near.sex !== o.sex && season(o, tick))) { const dx = o.x - near.x, dy = o.y - near.y, d = Math.hypot(dx, dy) || 1, p = spot(grid, rng, o, o.x + dx / d * 5, o.y + dy / d * 5, 2.5); if (p && goTo(grid, o, p[0], p[1], 'apart', WALK * 1.4)) { tallyMove(grid, 'erizoAparte'); return; } }   // otro erizo: cada uno por su lado
      }
      if (o.next === 'mate') {
        const f = o.bride; if (!f || f.gone || !willing(f, env, tick) || f.s === 'court') { o.bride = null; halt(o, 30); return; }
        if (Math.hypot(f.x - o.x, f.y - o.y) < 0.8 && f.s !== 'den') { f.s = o.s = 'court'; f.t = o.t = 520; f.bride = o; f.via = o.via = null; f.next = o.next = null; f.prey = null; return; }
        if (!o.via) { o.tx = f.x; o.ty = f.y; if (f.s === 'den' && Math.hypot(f.x - o.x, f.y - o.y) < 0.9) { halt(o, 120); return; } }   // todavía duerme: la espera afuera
      }
      const r = step(grid, o, o.tx, o.ty, o.v ?? WALK);
      if (r === 'wall' || --o.t <= 0) { if (o.next === 'den') o.home = null; o.site = null; halt(o, 30); return; }
      if (r !== true) return;
      const nx = o.next; o.next = null;
      if (nx === 'fruit') { o.s = 'nibble'; o.t = 120; } else if (nx === 'den') { o.s = 'den'; o.t = 120 + Math.floor(rng() * 200); } else if (nx === 'nest' && o.site != null) { o.s = 'nest'; o.t = 120; } else if (nx === 'nest2') makeHome(grid, rng, o); else halt(o, 15 + Math.floor(rng() * 40));
      return;
    }
    case 'den': {
      o.slow = torpid(grid, o) && o.preg == null;
      if (o.slow || (!up && (o.vf ?? 1) > 0.12) || --o.t > 0) return;
      break;
    }
    default: {
      if (o.s !== 'still') halt(o, 20);
      if ((up || (o.vf ?? 1) < 0.3) && tick % 10 === 0) { const b = sniff(grid, o, tick); if (b) { chase(o, b); return; } }
      if (--o.t > 0) return;
    }
  }
  think(grid, rng, o, tick, env, up);
}
function think(grid, rng, o, tick, env, up) {
  const way = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y));
  if (way) { o.home = null; if (!goTo(grid, o, way[0], way[1], 'on')) halt(o, 80); return; }
  if (o.mv && !goingHome(o) && up) { const p = leg(grid, rng, o, o.mv, 8); if (!p || !goTo(grid, o, p[0], p[1], 'on', WALK * 1.4)) halt(o, 50); return; }
  if (o.home == null) { makeHome(grid, rng, o); return; }
  if (!up && (o.vf ?? 1) > 0.12) { if (o.s === 'den') { o.t = 100; return; } if (!goHome(grid, o, WALK * 1.6)) { o.home = null; halt(o, 30); } return; }
  const bride = o.sex === 'M' && ready(o, env) ? findBride(grid, o, env, tick) : null, hungry = 1 - (o.vf ?? 1);
  const kids = o.kids ? others(grid, o).filter(c => c.mom === o && tick - c.born < NURSE) : [], crying = kids.length ? 1 - Math.min(...kids.map(k => k.vf ?? 1)) : 0;
  const want = decide(o, tick, rng, { can: ['Rest', 'Hunt', 'Explore', ...(bride ? ['Court'] : []), ...(kids.length ? ['Nurse'] : [])], prey: 0.6, huntBelow: 0.95,
    extra: { Rest: 0.06 + (1 - (o.ve ?? 1)) * 0.7 + (o.preg != null ? 0.15 : 0), Explore: 0.2, ...(bride ? { Court: 0.75 } : {}), ...(kids.length ? { Nurse: 0.05 + crying * 1.6 } : {}) } });
  if (want === 'Rest' || want === 'Nurse') { if (o.s === 'den') { o.t = 100 + Math.floor(rng() * 120); return; } if (!goHome(grid, o)) { o.home = null; halt(o, 30); } return; }
  if (want === 'Court') { if (goTo(grid, o, bride.x, bride.y, 'mate', WALK * 1.6)) { o.bride = bride; return; } o.no = bride.e; }
  if (want === 'Hunt' && toFruit(grid, o, tick)) return;
  const mem = want === 'Hunt' && rng() < 0.4 ? foodMemory(o, tick, 14) : null, [hx, hy] = doorOf(grid, o.home), far = Math.hypot(hx - o.x, hy - o.y);
  // Camina mucho: cada tramo arranca donde terminó el anterior, sin perder de vista el refugio.
  const reach = 5 + mindOfC(o).curious * 3 + hungry * 6, lim = kids.length ? 7 : 16, cx = far > lim ? (o.x + hx) / 2 : o.x, cy = far > lim ? (o.y + hy) / 2 : o.y;
  const p = mem ? spot(grid, rng, o, mem.x, mem.y, 2) : spot(grid, rng, o, cx, cy, reach);
  if (!p || !goTo(grid, o, p[0], p[1], 'on')) { if (!goHome(grid, o)) halt(o, 60); }
}

// ---- el peligro ----
export function hedgehogScare(grid, o, t = 130) {
  if (o.s === 'den' || o.s === 'pup' || o.swim) return;
  if (o.s === 'court' && o.bride) { o.bride.bride = null; o.bride = null; }
  if (o.s === 'eat') { fed(o, o.meal ?? 0); o.meal = null; }
  o.s = 'curl'; o.t = t; o.via = null; o.next = null; o.prey = null; o.site = null; o.tx = o.x; o.ty = o.y;
}
export function hedgehogReact(w, grid, rng, list, tick, env, closest) {
  for (const c of list) {
    if (c.k !== 'hedgehog' || c.gone || c.aloft || c.swim) continue;
    const t = closest(c.x, c.y, 3.4, o => o.kind !== 'boat' && !o.asleep); if (!t) continue;
    const { o, d } = t, foe = eats(o.id, 'hedgehog');
    const eager = foe && d < 1.1 ? w.get(o.e, 'Needs')?.hunger ?? 1 : 1;
    if (eager < 0.8 && rng() < 0.16 && !shunned(w.get(o.e, 'Brain'), 'hedgehog', tick, eager < 0.15)) {   // el que ya se pinchó feo no insiste, salvo muerto de hambre
      const ball = balled(c); hedgehogScare(grid, c, 160); c.huff = tick;
      const f = fightBack(w, rng, tick, o.e, c, { cornered: true }); tallyMove(grid, 'erizoPincha');   // las púas (DEFENSE, en ai/fight.js)
      if (f?.quit) { scared(c, o.x, o.y, tick, o.id, 0.4); continue; }
      const open = (o.id === 'ratel' ? 0.09 : 0.05) * (ball ? 1 : 2.2) * (c.young ? 1.6 : 1);          // el tejón de la miel es el que sabe abrirlo
      if (rng() < open && pounceOn(w, grid, o.e, c.x, c.y, tick, 60)) { die(c, hunterName(w, o.e)); burst(c.x, c.y, 'dust'); const n = w.get(o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.2); }
      continue;
    }
    if (c.s === 'den' || c.s === 'pup') continue;
    const big = o.id !== 'mouse' && w.get(o.e, 'Mover')?.path?.length > 0;
    if (c.s === 'curl') { if (foe ? d < 2 : big && d < 0.9 && !usedTo(c, o.id)) { c.t = Math.max(c.t, 60); if (d < 1) c.huff = tick; } continue; }
    if (!(foe || (big && d < 1.8)) || !notices(w, c, o, d, env.night)) continue;
    if (!foe && unbothered(c, o.id, tick, rng)) continue;                  // la cabra que pasa todas las noches y nunca le hizo nada (harmless.js)
    if (!foe && rng() > 0.35 + mindOfC(c).nervous * 0.6) { ignore(c, o.id, tick, 100); continue; }
    scared(c, o.x, o.y, tick, o.id, foe ? 0.45 : 0.15);
    hedgehogScare(grid, c, foe ? 170 : 90);
  }
}

// ---- una vez por día ----
const nook = (grid, i) => roomy(grid, i) && shelter(grid, i % grid.w, (i / grid.w) | 0);
function putIn(grid, rng, list, tick, sex) {
  const p = bornAt(grid, rng, 'hedgehog', i => nook(grid, i)); if (!p) return false;
  const i = p[1] * grid.w + p[0], [x, y] = doorOf(grid, i); list.push(newHedgehog(sex, x, y, rng, { home: i, s: 'den', vf: 0.85 + rng() * 0.1, t: Math.floor(rng() * 200), born: tick - Math.floor((0.5 + rng() * 1.5) * YEAR) })); return true;
}
export function initHedgehogs(grid, rng, list, tick) { for (let k = 0, n = startFew(grid, 6); k < n; k++) putIn(grid, rng, list, tick, k % 2 ? 'M' : 'F'); }
export function hedgehogDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'hedgehog' && !c.gone); let news = null;
  for (const c of all) {
    if (c.kids != null) { const mine = all.filter(k => k.mom === c); if (mine.some(k => tick - k.born < DAY)) news ??= 'Nacieron erizos en un refugio de hojas'; c.kids = mine.length || null; }
    if (c.young && !c.mom) { if ((c.vf ?? 0) > 0.3) c.sz = Math.min(1, Math.round(((c.sz ?? 0.8) + 0.05) * 100) / 100); if (c.sz >= 0.95) c.young = false; }
  }
  const F = all.some(c => c.sex === 'F'), M = all.some(c => c.sex === 'M');
  if ((!F || !M) && tick - (cs.hedgeIn ?? -1e9) > 5 * DAY) { cs.hedgeIn = tick; let n = 0; for (const sex of !F && !M ? ['F', 'M', 'F', 'M'] : [F ? 'M' : 'F']) if (putIn(grid, rng, list, tick, sex)) n++; if (n) news ??= !F && !M ? 'Llegaron erizos: de noche salen a buscar bichos' : 'Llegó otro erizo'; }
  return news;
}
export function releaseHedgehog(grid, x, y, rng, tick, swam = '') {
  const near = others(grid, null).filter(c => !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newHedgehog(sex, x + 0.5, y + 0.6, rng, { s: 'curl', t: 60, out: 1, born: tick - Math.floor(0.6 * YEAR) }));
  return `Soltaste ${sex === 'F' ? 'una hembra' : 'un macho'} de erizo africano: de día duerme hecho una bola y de noche sale a buscar bichos${swam}`;
}
// Los colchones de hojas donde duermen, para dibujarlos: [x, y, ¿con crías?].
export const hedgeBeds = grid => onesOf(grid, 'hedgehog').filter(c => c.k === 'hedgehog' && !c.gone && !c.mom && c.home != null).map(c => [...doorOf(grid, c.home), c.kids ? 1 : 0]);

// ---- la ficha ----
export function hedgehogDoing(o) {
  const f = o.sex === 'F', a = f ? 'a' : 'o';
  if (o.s === 'pup') return 'en el refugio, esperando a la madre';
  if (o.s === 'eat') return `comiendo ${o.ate === 'frutos' || o.ate === 'bayas' ? o.fruitName ?? 'fruta' : NAME[o.ate] ?? 'un bicho'}`;
  if (o.s === 'froth') return `pasándose espuma por las púas: ${NEW[o.ate] ?? 'eso'} fue un sabor nuevo`;
  if (o.s === 'court') return f ? 'bufándole a un macho que le da vueltas' : 'dando vueltas alrededor de una hembra';
  if (o.s === 'den') return o.slow ? 'durmiendo varios días seguidos, hasta que afloje el frío' : `durmiendo hech${a} una bola en su refugio`;
  if (o.s === 'walk') return goingHome(o) ? `yéndose de un lugar que no es para ${f ? 'ella' : 'él'}` : o.mv ? 'caminando hacia otro lugar, con más comida' : { den: 'volviendo a su refugio', nest: 'yendo a armar un refugio', nest2: 'buscando un lugar propio', mate: 'siguiendo el olor de una hembra', apart: 'apartándose de otro erizo', fruit: 'yendo a buscar fruta: no encuentra bichos', mom: 'en fila detrás de su madre' }[o.next] ?? 'caminando con la nariz pegada al suelo';
  return { still: `quiet${a}, olfateando`, chase: '¡olió un bicho y va a buscarlo!', curl: `cerrad${a} en una bola de púas`, nest: 'juntando hojas para su refugio' }[o.s] ?? 'olfateando el suelo';
}
export function hedgehogInfo(grid, o) {
  const kids = o.kids ? ` · Cría a ${o.kids === 1 ? 'una' : o.kids}` : o.preg != null ? ' · Está preñada' : '';
  return `<strong>${o.young ? 'Erizo africano joven' : 'Erizo africano'}</strong>${o.mom ? 'Con su madre' : o.home != null ? 'Con refugio propio' : 'Todavía sin refugio'} · ${o.swim ? 'nadando hacia la orilla' : hedgehogDoing(o)}${kids} · Vive solo. De día duerme y de noche camina olfateando bichos, arañas, isocas y hasta escorpiones: el veneno casi no le hace nada. Si no encuentra, come fruta caída y bayas. Si se asusta se cierra en una bola de púas${o.caught ? ` · Atrapó ${o.caught} ${o.caught === 1 ? 'presa' : 'presas'}` : ''}`;
}
export function hedgehogThought(o) {
  if (o.s === 'pup') return '¿Ya vuelve mamá?';
  if (o.s === 'curl') return 'Púas para afuera. No me muevo hasta que se vaya.';
  if (o.s === 'froth') return '¡Qué olor raro! Me lo paso por todas las púas.';
  if (o.s === 'court') return o.sex === 'M' ? 'Doy una vuelta más. A ver si deja de bufarme.' : '¡Fff! Todavía no me convence.';
  if (o.s === 'chase') return o.prey?.k === 'scorpion' ? 'Un escorpión. Que pique, no me hace nada.' : '¡Ahí hay algo que cruje!';
  if (o.next === 'fruit' || o.s === 'nibble' || (o.s === 'eat' && (o.ate === 'frutos' || o.ate === 'bayas'))) return 'Bichos no hay. Un poco de fruta algo ayuda.';
  if (o.next === 'mom') return 'Voy atrás de mamá, sin perderla.';
  if (o.next === 'apart') return 'Otro erizo. Yo sigo por acá.';
  if (o.next === 'mate') return 'Por acá pasó una hembra.';
  if (o.s === 'den') return o.kids ? 'Mis crías duermen pegadas a mí.' : '';
  return '';
}
