// Los camaleones: toman el color de donde están (los pidió el dueño el 27 dic).
// Cómo son los de verdad (Furcifer pardalis; animaldiversity.org y nationalgeographic.com), y qué se tomó de ahí:
// · El color, en los de verdad, muestra más lo que sienten que el fondo. El dueño lo quiere acorde al suelo: así que toman el del suelo, la mata
//   o la corteza (coverOf), más oscuro para juntar sol y más claro dormidos, y solo se encienden en los duelos y el cortejo.
// · Son de sangre fría (lo recordó el dueño): el calor (o.warm) les sube al sol y les baja de noche, con lluvia, a la sombra y en la nieve. Con frío
//   andan lentos, no pelean ni cortejan, gastan menos comida y buscan una mata al sol. La lengua casi no lo nota: sale por un resorte.
// · Viven de día, solos, cada uno en su mata o su árbol. Caminan muy despacio, hamacándose como una hoja, y al menor susto se quedan duros.
// · Los ojos se mueven cada uno por su lado. Cuando ven un bicho apuntan los dos y disparan la lengua, larga como el cuerpo.
// · Dos machos se encuentran y se inflan, se ponen de los colores más fuertes y se miden. El que pierde se apaga, marrón oscuro, y se va.
// · La hembra que acepta se pone rosada; preñada, casi negra con rayas naranjas, y corre a los machos a bufidos. Baja al suelo, cava un
//   pozo, pone de 10 a 46 huevos y lo tapa. Las crías nacen sabiendo todo y se arreglan solas: casi ninguna llega a grande.
// · Trepan despacio y sin saltar: cada pinza se cierra apenas apoya, tiran del cuerpo doblando las patas, van pegados a la corteza y la cola
//   enroscada hace de ancla (Higham y Jayne 2004, biomechanics.ucr.edu; biorxiv 10.1101/2020.08.21.260596). Que bajen de cabeza lo elegimos nosotros.
// Decisiones del juego: un mes son dos días (el año tiene 24). De cada puesta se siguen solo las pocas crías que pasan los primeros días.
import { onesOf } from './kinds.js';
import { being, gnat } from './being.js';
import { hatch } from './hatching.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { clamp } from '../core/math.js';
import { BIOMES, FIRST_LAND } from './biomes.js';
import { coldAt } from './frost.js';
import { COLD, canopy, freezing, heatSay, pace, warmOf } from './cold-blood.js?v=888';
import { burst } from '../core/fx.js';
import { YEAR } from '../core/calendar.js?v=888';
import { fed } from './vitals.js';
import { groundVia, lineDry } from './ground-path.js';
import { treads } from './ford.js';
import { goingHome, homeward, rateAt } from './habitat.js';
import { die, mindOfC, notices, scared } from './critter-mind.js';
import { accepts, farFor, inMood, ownHours } from '../ai/own-hours.js?v=888';
import { hunterName } from './critters.js';
import { trunkAt } from './monkeys.js';
import { branchy, reachOf } from './boughs.js';
import { openSpot } from './open-spot.js';
import { pounceOn } from './bite.js';
import { ignore, unbothered } from './harmless.js';
import { decide } from '../ai/critter-brain.js';
import { breedBlockC } from '../ai/vitality.js';
import { restless, setOff, settle, leg, tallyMove } from '../ai/moving.js';
import { dangerAt, remember } from '../ai/mind.js';
import { ate } from '../ai/diet.js';
import { eats } from '../data/foodweb.js';
import { startFew } from './start-count.js';
import { hatchable, count } from './egg-fate.js';
import { coldTile } from './bug-cold.js';

const DAY = TICKS_PER_DAY;
const CREEP = 0.011, CLIMB = 0.008, REACH = 1.4, CARRY = 2 * DAY, HATCH = 0.3 * YEAR, GROW = 0.375 * YEAR;   // REACH: hasta dónde llega la lengua
const BITE = { mosquito: 0.08, fly: 0.14, cricket: 0.3, hopper: 0.28, caterpillar: 0.26, butterfly: 0.22, spider: 0.18, beetle: 0.22, dragonfly: 0.26, bee: 0.12, ant: 0.05, termite: 0.06 };
const NAME = { mosquito: 'un mosquito', fly: 'una mosca', cricket: 'un grillo', hopper: 'un saltamontes', caterpillar: 'una oruga', butterfly: 'una mariposa', spider: 'una araña', beetle: 'un escarabajo', dragonfly: 'una libélula', bee: 'una abeja', ant: 'una hormiga', termite: 'una termita' };

export const newChameleon = (sex, x, y, rng, extra = {}) => (being({ k: 'chameleon', x, y, z: 0, s: 'still', t: 20, face: rng() < 0.5 ? -1 : 1, sex, ph: rng() * 6, sz: 0.9 + rng() * 0.2, at: -1, tone: 'calm', tx: x, ty: y, ...extra }));
const tileOf = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const others = (grid, o) => onesOf(grid, 'chameleon').filter(c => c !== o && c.k === 'chameleon' && !c.gone);
const sunny = (o, env) => ownHours(o, env, 6.6, 19);                       // cada uno a su hora (ai/own-hours.js)
const free = (grid, x, y) => grid.passable(Math.floor(x), Math.floor(y), false);

// ---- dónde se trepa ----
// Una mata (arriba de las hojas) o un árbol (a una rama baja, al costado del tronco). [x, y, altura, y del pie, y en un árbol: de qué lado sale la rama,
// el x de la corteza por donde trepa, el x del pie]. Sube por el lado de atrás, cruza por delante del tronco y sale por la rama.
const GRIP = 0.05, FOOT = 0.24, HANG = 0.2, SAG = 0.2;                   // HANG: a esta altura ya tiene todo el cuerpo en el tronco; SAG: cuánto más abajo nace la rama
export function perchAt(grid, i) {
  if (i < 0 || grid.fire?.[i] || (grid.burnt?.[i] ?? 0) > 40) return null;
  const tx = i % grid.w, ty = (i / grid.w) | 0;
  if (grid.bush?.[i]) return [tx + 0.5, ty + 1.02, 0.5, 0.14];
  if (!branchy(grid, i)) return null;
  const [x, y] = trunkAt(grid, i), side = (tx * 7 + ty * 13) % 2 ? 1 : -1; return [x + side * reachOf(grid, i, 0.34), y + 0.07, 0.62, 0.14, side, x - side * GRIP, x - side * FOOT];
}
const holds = (grid, o) => o.at >= 0 && !!perchAt(grid, o.at);
const taken = (grid, i, o) => others(grid, o).some(c => c.at === i || c.goal === i);
const footOf = p => [p[6] ?? p[0], p[1] + p[3]];
function pick(grid, rng, o, cx, cy, r, tick, any = false) {
  let best = -1, bs = 1e9; const X = Math.floor(cx), Y = Math.floor(cy), R = Math.ceil(r);
  for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
    if (!grid.inside(X + dx, Y + dy)) continue; const i = (Y + dy) * grid.w + X + dx; if (i === o.at || !(grid.bush?.[i] || grid.tree[i])) continue;
    const p = perchAt(grid, i); if (!p) continue; const [fx, fy] = footOf(p); if (!free(grid, fx, fy) || taken(grid, i, o)) continue;
    const rate = rateAt(grid, 'chameleon', fx, fy, o.likes); if (rate === 'bad' && !any) continue;
    let bugs = 0; for (const b of grid.bugs ?? []) if (BITE[b.k] && !b.gone && Math.abs(b.x - fx) < 2 && Math.abs(b.y - fy) < 2) bugs++;
    const s = Math.hypot(fx - cx, fy - cy) * 0.6 + canopy(grid, i) * 2 - Math.min(6, bugs) * (0.4 + 1.8 * (1 - (o.vf ?? 1))) + (grid.bush?.[i] ? 0 : 0.8) + (rate === 'home' ? 0 : 2.5) + dangerAt(o, fx, fy, tick) * 5 + rng() * 1.5 + (i === o.was ? 3 : 0);
    if (s < bs) { bs = s; best = i; }
  }
  return best;
}
function walkTo(grid, o, x, y, next) {
  o.via = null;
  if (!lineDry(grid, o.x, o.y, x, y)) { const way = groundVia(grid, o.x, o.y, x, y, 1600, o); if (!way?.length) return false; o.via = way.map(p => [p[0], p[1]]); }
  o.s = 'walk'; o.tx = x; o.ty = y; o.next = next; o.t = 2600; return true;
}
// Sale para otra mata: primero baja, después cruza y al final trepa.
function leave(grid, o, i) {
  if (i < 0) return false; const p = perchAt(grid, i); if (!p) return false; o.goal = i;
  if (o.z > 0.03) { o.was = o.at; o.s = 'down'; o.at = -1; return true; }
  if (walkTo(grid, o, ...footOf(p), 'up')) return true; o.goal = null; return false;
}
// Por el tronco, de a tirones: agarra, tira, y descansa un momento agarrado. o.cl es la etapa (el cuerpo la lee para acomodarse, render/chameleon-body.js):
// subiendo, 1 se prende, 2 trepa, 3 sale por la rama; bajando, 4 vuelve al tronco, 5 baja de cabeza, 6 apoya las manos en el suelo. true: llegó.
function climbTree(o, p, up, v, tick) {
  const f = p[4], [fx, fy] = footOf(p); v *= ((tick >> 1) + Math.floor(o.ph * 5)) % 6 > 3 ? 0 : 1.5;
  if (up ? !(o.cl >= 1 && o.cl <= 3) : !(o.cl >= 4)) o.cl = up ? 1 : o.z > p[2] - 0.1 && Math.abs(o.x - p[0]) < 0.06 ? 4 : o.z > HANG ? 5 : 6;
  const near = () => { const k = clamp(o.z / HANG, 0, 1); o.x = fx + (p[5] - fx) * k; o.y = fy + (p[1] - fy) * k; }, hug = () => { o.x += clamp(p[5] - o.x, -0.02, 0.02); o.y += clamp(p[1] - o.y, -0.02, 0.02); };
  const onLimb = () => p[2] - SAG * clamp(1 - f * (o.x - p[5] - f * GRIP) / Math.abs(p[0] - p[5] - f * GRIP), 0, 1) ** 1.7;   // la rama sube desde el tronco (limbIn, render/in-trees.js)
  o.face = up ? f : -f;
  switch (o.cl) {
    case 1: o.z = Math.min(HANG, o.z + v); near(); if (o.z >= HANG) o.cl = 2; return false;
    case 2: hug(); o.z = Math.min(p[2] - SAG, o.z + v); if (o.z >= p[2] - SAG) o.cl = 3; return false;
    case 3: o.x += clamp(p[0] - o.x, -v, v); o.z = onLimb(); if (Math.abs(p[0] - o.x) > 0.001) return false; o.cl = 0; return true;
    case 4: o.x += clamp(p[5] - o.x, -v, v); o.z = onLimb(); if (Math.abs(p[5] - o.x) < 0.001) o.cl = 5; return false;
    case 5: hug(); o.z = Math.max(HANG, o.z - v); if (o.z <= HANG) o.cl = 6; return false;
    default: o.z = Math.max(0, o.z - v); near(); if (o.z > 0) return false; o.cl = 0; return true;
  }
}
function step(grid, o, x, y, v) {
  v *= pace(o) * (o.sk ?? 1) * (0.6 + 0.4 * (o.sz ?? 1)); const p = o.via?.[0]; if (p) { x = p[0]; y = p[1]; }
  const dx = x - o.x, dy = y - o.y, d = Math.hypot(dx, dy);
  if (d <= v) { o.x = x; o.y = y; if (!p) return true; o.via.shift(); if (!o.via.length) o.via = null; return false; }
  const nx = o.x + dx / d * v, ny = o.y + dy / d * v; if (!treads(grid, o, nx, ny) && free(grid, o.x, o.y)) { o.via = null; return 'wall'; }
  o.x = nx; o.y = ny; if (Math.abs(dx) > d * 0.15) o.face = dx > 0 ? 1 : -1; return false;
}
const halt = (o, t) => { o.s = 'still'; o.t = t; o.next = null; o.via = null; o.prey = null; };

// ---- la sangre fría ----
const HOT = 0.8;                                                         // ya está listo para salir. Cómo sube y baja su calor: cold-blood.js
const shady = (grid, o) => o.at >= 0 && canopy(grid, o.at) > 1;

// ---- el color ----
// Qué color le toca ahora: lo que siente manda. El dibujo pasa de uno a otro de a poco (render/chameleon-body.js).
export function toneFor(o, env, tick) {
  if (o.s === 'display' || o.s === 'court') return o.sex === 'F' && o.s === 'court' ? 'rosy' : 'blaze';
  if (o.beatAt != null && tick - o.beatAt < 900) return 'beaten';
  if (o.fearAt != null && tick - o.fearAt < 220) return 'afraid';
  if (o.preg != null) return 'gravid';
  if (o.s === 'sleep') return 'pale';
  if (o.s === 'bask' || (warmOf(o) < COLD && sunny(o, env))) return 'dusky';
  if (o.s === 'aim' || o.s === 'tongue') return 'keen';
  if (o.young) return 'kid';
  return 'calm';
}
// Sobre qué está, para tomarle el color: su mata, la corteza de su árbol, lo quemado o el suelo de ese bioma. En el agua queda como venía.
export function coverOf(grid, o) {
  const up = o.at >= 0 ? o.at : o.tr >= 0 ? o.tr : -1; if (up >= 0 && o.z > (grid.bush?.[up] ? 0.3 : 0.15)) return grid.bush?.[up] ? 'bush' : 'tree';
  const i = tileOf(grid, o.x, o.y), b = i < 0 ? -1 : grid.map.bio[i]; if (b < FIRST_LAND) return o.on ?? 'meadow';
  return (grid.burnt?.[i] ?? 0) > 40 ? 'ash' : BIOMES[b].id;
}
function paint(grid, o, env, tick) {
  const n = toneFor(o, env, tick), on = tick - (o.toneAt ?? -1e9) > 80 || o.on == null ? coverOf(grid, o) : o.on; if (n === o.tone && on === o.on) return;   // cambia del todo antes de tomar otro suelo
  o.tone0 = o.tone; o.on0 = o.on ?? on; o.tone = n; o.on = on; o.toneAt = tick; o.shifts = (o.shifts ?? 0) + 1;
}

// ---- cazar ----
function spy(grid, o) {
  if ((o.vf ?? 1) > 0.95) return null; let best = null, bd = REACH * (0.55 + 0.45 * (o.sz ?? 1));
  for (const b of grid.bugs ?? []) {
    if (!BITE[b.k] || b.gone || b.net != null || b === o.lost || (b.young && b.k !== 'caterpillar') || Math.abs(b.x - o.x) > 1.5 || Math.abs(b.y - o.y) > 2) continue;
    if ((b.k === 'beetle' || b.k === 'bee') && (b.s === 'under' || b.s === 'pupa' || b.s === 'in')) continue;
    const d = Math.hypot(b.x - o.x, (b.y - (b.z ?? 0)) - (o.y - (o.z ?? 0))) * (b.k === 'bee' ? 1.5 : 1); if (d < bd) { bd = d; best = b; }
  }
  return best;
}
function quarry(grid, o) {                                                // uno que ande por el suelo, a la vista
  let best = null, bd = 5; for (const b of grid.bugs ?? []) if (BITE[b.k] >= 0.14 && !gnat(b) && !b.gone && b.net == null && !(b.z > 0.3) && !(b.k === 'beetle' && b.s !== 'walk')) { const d = Math.hypot(b.x - o.x, b.y - o.y); if (d < bd && free(grid, b.x, b.y)) { bd = d; best = b; } }
  return best;
}
function shoot(grid, rng, o, tick) {
  const b = o.prey, d = b && !b.gone ? Math.hypot(b.x - o.x, (b.y - (b.z ?? 0)) - (o.y - (o.z ?? 0))) : 9;
  if (d > REACH * 1.1) { o.prey = null; halt(o, 20); return; }
  o.s = 'tongue'; o.t = 9; o.lx = b.x; o.ly = b.y - (b.z ?? 0); o.face = b.x >= o.x ? 1 : -1; o.got = null;
  if (rng() < (o.young ? 0.6 : 0.82) - (gnat(b) || b.k === 'dragonfly' ? 0.12 : 0)) {
    const v = BITE[b.k] / (0.4 + 0.6 * (o.sz ?? 1)); die(b, 'camaleón'); o.got = b.k; o.ateAt = tick; o.meal = Math.min(0.5, v); o.ate = b.k; o.caught = (o.caught ?? 0) + 1; ate(o, b.k, true, BITE[b.k]); tallyMove(grid, 'camaleonLengua');
    if (o.mem) remember(o, 'food', Math.floor(o.x), Math.floor(o.y), tick, 0.4);
  } else { o.lost = b; tallyMove(grid, 'camaleonErra'); }
  o.prey = null;
}

// ---- los otros ----
const season = (o, tick) => inMood(o, tick, 0.75), AGAIN = 2.5 * DAY, KEEP = 0.6 * YEAR, FAR = 1.5 * DAY;                 // las de verdad ponen varias veces por año; entre puesta y puesta, se reponen
const ready = (o, env) => !o.young && env.tick > (o.againAt ?? 0) && (o.vf ?? 0) > 0.45 && !breedBlockC(o);
const willing = (f, env, tick) => f.sex === 'F' && season(f, tick) && ready(f, env) && f.preg == null && tick > (f.noT ?? 0);
function findBride(grid, o, env, tick) {
  if (!season(o, tick)) return null; let best = null, bd = 1e9; if (o.cant && tick > o.cant[1]) o.cant = null;
                 // en celo camina lejos: baja al suelo y cruza el campo hasta dar con una hembra
  for (const f of others(grid, o)) if (willing(f, env, tick) && o.no !== f.e && o.cant?.[0] !== f.e && f.s !== 'court') { const r = Math.hypot(f.x - o.x, f.y - o.y), d = farFor(o, f, r); if (r < 60 && d < bd) { bd = d; best = f; } }
  if (!best) o.no = null;                                                  // no hay otra: más adelante le insiste a la que no quiso
  return best;
}
// Va hasta la mata de ella: baja y busca el camino entero por tierra. Lo que no alcanza a andar en el día lo sigue al siguiente.
function woo(grid, o, f, tick) {
  if (o.z > 0.03) { o.was = o.at; o.s = 'down'; o.at = -1; o.goal = null; o.next = 'woo'; return; }
  const [x, y] = holds(grid, f) ? footOf(perchAt(grid, f.at)) : [f.x, f.y], way = groundVia(grid, o.x, o.y, x, y, 8000, o);
  if (!way) { o.cant = [f.e, tick + FAR]; halt(o, 30); return; }           // hay agua o un barranco en el medio: prueba con otra
  o.via = way.length ? way.map(p => [p[0], p[1]]) : null; o.s = 'walk'; o.tx = x; o.ty = y; o.next = 'on'; o.t = 0.5 * DAY; tallyMove(grid, 'camaleonVaPorElla');
}
const facing = (a, b) => { a.face = b.x >= a.x ? 1 : -1; };
function pairUp(o, f, s, t) { for (const [a, b] of [[o, f], [f, o]]) { a.s = s; a.t = t; a.with = b; a.via = null; a.next = null; a.prey = null; a.goal = null; facing(a, b); } }
function finish(grid, rng, o, env, tick) {                                // termina el duelo o el cortejo (lo resuelve uno solo de los dos)
  const f = o.with, duel = o.s === 'display'; o.with = null; if (!f || f.with !== o) { halt(o, 40); return; } f.with = null;
  if (duel) {
    const force = c => (c.sz ?? 1) * 1.4 + (c.vf ?? 0.5) * 0.6 + mindOfC(c).bold * 0.6 + rng() * 0.5, [win, lose] = force(o) >= force(f) ? [o, f] : [f, o];
    lose.beatAt = tick; win.wins = (win.wins ?? 0) + 1; halt(win, 80); halt(lose, 1); lose.shy = win.e; tallyMove(grid, 'camaleonDuelo');
    const dx = lose.x - win.x || 1, dy = lose.y - win.y, d = Math.hypot(dx, dy) || 1; leave(grid, lose, pick(grid, rng, lose, lose.x + dx / d * 5, lose.y + dy / d * 5, 5, tick)); return;
  }
  const m = o.sex === 'M' ? o : f, h = m === o ? f : o;
  if (accepts(h, m, tick)) { m.againAt = tick + 0.6 * DAY; h.againAt = tick + CARRY + AGAIN; h.preg = tick; h.mate = m; h.seed = tick + KEEP; tallyMove(grid, 'camaleonPareja'); } else { m.no = h.e; h.noT = tick + 600; }
  halt(m, 60); halt(h, 90);
}
function lookAround(grid, rng, o, env, tick) {                            // ¿hay otro camaleón a la vista?
  if (o.young || o.with || o.preg != null && o.sex !== 'F' || warmOf(o) < COLD) return false;
  for (const c of others(grid, o)) {
    if (c.young || c.with || warmOf(c) < COLD || c.s === 'sleep' || c.s === 'dig' || c.s === 'up' || c.s === 'down' || Math.hypot(c.x - o.x, c.y - o.y) > 2.6) continue;
    if (o.sex === 'M' && c.sex === 'M' && (o.beatAt == null || tick - o.beatAt > 1.5 * DAY) && (c.beatAt == null || tick - c.beatAt > 1.5 * DAY)) { pairUp(o, c, 'display', 260); return true; }
    if (o.sex === 'M' && willing(c, env, tick) && ready(o, env) && season(o, tick) && o.no !== c.e) { pairUp(o, c, 'court', 300); return true; }
  }
  return false;
}
// Los pozos con huevos: [{ x, y, at, n, par }], en critterState.chamNests (se guardan con las criaturas).
function lay(grid, rng, o, tick) {
  const n = 10 + Math.floor(rng() * 25 + (o.vf ?? 0.5) * 11), par = [o, o.mate && !o.mate.gone ? o.mate : null].map(p => (p?.mi ? { e: p.e, mi: p.mi, gen: p.gen ?? 0 } : null)).filter(Boolean);
  ((grid.critterState ??= {}).chamNests ??= []).push({ x: Math.round(o.x * 100) / 100, y: Math.round(o.y * 100) / 100, at: tick, n, ...(par.length ? { par: [par[0], par[1] ?? par[0]] } : {}) });
  o.preg = null; o.mate = null; tallyMove(grid, 'camaleonPone');
}

// ---- cada tick ----
export function chameleonStep(w, grid, rng, o, tick, env) {
  paint(grid, o, env, tick);
  if (o.at >= 0) { o.tr = o.at; if (o.s === 'down') o.at = -1; } else if (!(o.z > 0) && o.tr >= 0) { o.tr = -1; o.cl = 0; }   // tr: por dónde trepó, para bajar por ahí mismo
  const beat = (tick + Math.floor(o.ph * 100)) % 100;
  if (o.z > 0.03 && o.s !== 'down' && o.s !== 'up' && !holds(grid, o)) { o.at = -1; o.s = 'down'; o.goal = null; }   // le talaron o le quemaron la mata
  if (beat === 0 && !goingHome(o)) {
    if (o.mv) { if ((o.vf ?? 1) > 0.65) settle(o, tick); else if (tick - o.mv.at > 5 * DAY) o.mv = null; }
    else if (o.preg == null && restless(o, 100)) { setOff(o, tick, rng); tallyMove(grid, 'camaleonSeMuda'); }
  }
  const day = sunny(o, env), climb = CLIMB * pace(o);
  switch (o.s) {
    case 'down': { const on = o.tr >= 0 ? perchAt(grid, o.tr) : null; if (on?.[4]) { if (!climbTree(o, on, false, climb, tick)) return; } else { o.z = Math.max(0, o.z - climb); if (o.z > 0) return; o.cl = 0; if (free(grid, o.x, o.y + 0.14)) o.y += 0.14; } } { const p = o.goal != null ? perchAt(grid, o.goal) : null; if (o.stalk) { const [a, b] = o.stalk; o.stalk = null; if (!walkTo(grid, o, a, b, 'on')) halt(o, 30); return; } if (o.next === 'dig') { o.next = null; if (!digSpot(grid, rng, o)) halt(o, 60); return; } if (o.next === 'woo') { o.next = null; const f = findBride(grid, o, env, tick); if (f) woo(grid, o, f, tick); else halt(o, 30); return; } if (!p || !walkTo(grid, o, ...footOf(p), 'up')) { o.goal = null; halt(o, 30); } } return;
    case 'up': { const p = perchAt(grid, o.at); if (!p) { o.at = -1; o.s = 'down'; return; } if (p[4]) { if (!climbTree(o, p, true, climb, tick)) return; } else o.z = Math.min(p[2], o.z + climb); o.x += clamp(p[0] - o.x, -0.01, 0.01); o.y += clamp(p[1] - o.y, -0.01, 0.01); if (o.z < p[2]) return; o.upAt = tick; o.x = p[0]; o.y = p[1]; if (p[4]) o.face = p[4]; halt(o, 60 + Math.floor(rng() * 80)); return; }
    case 'walk': {
      if ((tick + Math.floor(o.ph * 10)) % 10 === 0 && day && o.next !== 'dig') { const b = spy(grid, o); if (b && (o.vf ?? 1) < 0.8) { o.keep = o.goal; o.prey = b; o.s = 'aim'; o.t = 26; return; } if (lookAround(grid, rng, o, env, tick)) return; }
      if (o.frozen > tick) return;                                        // duro, hasta que pase el susto
      const sway = ((tick >> 2) + Math.floor(o.ph * 5)) % 9; if (sway > 5) return;   // un paso, se hamaca, otro paso
      const r = step(grid, o, o.tx, o.ty, CREEP * 1.5);
      if (r === 'wall' || --o.t <= 0) { o.goal = null; halt(o, 30); return; } if (r !== true) return;
      const nx = o.next; o.next = null;
      if (nx === 'up' && o.goal != null && perchAt(grid, o.goal)) { o.at = o.goal; o.goal = null; o.s = 'up'; } else if (nx === 'dig') { o.s = 'dig'; o.t = 420; } else { o.goal = null; halt(o, 15); }
      return;
    }
    case 'aim': { const b = o.prey; if (!b || b.gone) { o.prey = null; back(grid, o); return; } facing(o, b); if (--o.t <= 0) shoot(grid, rng, o, tick); return; }   // los dos ojos al mismo punto
    case 'tongue': if (--o.t > 0) return; if (o.got) { o.s = 'eat'; o.t = 40; } else back(grid, o); return;
    case 'eat': if (--o.t > 0) return; fed(o, o.meal ?? 0); o.meal = null; o.got = null; back(grid, o); return;
    case 'display': case 'court': { const f = o.with; if (!f || f.gone || f.with !== o || f.s !== o.s) { o.with = null; halt(o, 30); return; } facing(o, f); if (--o.t <= 0) finish(grid, rng, o, env, tick); return; }
    case 'dig': if (o.t % 25 === 0) burst(o.x, o.y, 'soil', rng); if (--o.t > 0) return; lay(grid, rng, o, tick); halt(o, 20); return;
    case 'sleep': if (!day) return; if (env.wet || shady(grid, o)) halt(o, 40); else { o.s = 'bask'; o.t = 700; } return;   // recién despierto: frío y oscuro, de costado al sol
    case 'bask': if (--o.t > 0 && !env.wet && day && warmOf(o) < HOT) return; halt(o, 10); return;
    default: {
      if (o.s !== 'still') halt(o, 20);
      if (day && (tick + Math.floor(o.ph * 10)) % 10 === 0 && !(o.frozen > tick)) { const b = spy(grid, o); if (b) { o.prey = b; o.s = 'aim'; o.t = 24 + Math.floor(rng() * 16); return; } if (tick % 20 === 0 && lookAround(grid, rng, o, env, tick)) return; }
      if (--o.t > 0) return;
    }
  }
  think(grid, rng, o, tick, env, day);
}
function back(grid, o) { if (o.keep != null && o.z < 0.05) { const p = perchAt(grid, o.keep); o.goal = o.keep; o.keep = null; if (p && walkTo(grid, o, ...footOf(p), 'up')) return; o.goal = null; } o.keep = null; halt(o, 20); }
function digSpot(grid, rng, o) {
  for (let k = 0; k < 20; k++) { const x = o.x + (rng() - 0.5) * 5, y = o.y + (rng() - 0.5) * 5, i = tileOf(grid, x, y); if (i >= 0 && free(grid, x, y) && !grid.farm?.[i] && !grid.road?.[i] && !grid.lakeWet?.[i] && openSpot(grid, x, y, [0.3, 0.3, 0.05]) && walkTo(grid, o, x, y, 'dig')) return true; }
  return false;
}
function think(grid, rng, o, tick, env, day) {
  const up = o.z > 0.3;
  if (!day) { if (up) { o.s = 'sleep'; return; } if (!leave(grid, o, pick(grid, rng, o, o.x, o.y, 5, tick, true))) o.s = 'sleep'; return; }
  const way = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y));
  if (way) { if (!leave(grid, o, pick(grid, rng, o, way[0], way[1], 4, tick, true)) && !(up ? (o.s = 'down') : walkTo(grid, o, way[0], way[1], 'on'))) halt(o, 80); return; }
  if (o.mv && !goingHome(o)) { const p = leg(grid, rng, o, o.mv, 7); if (!p || !leave(grid, o, pick(grid, rng, o, p[0], p[1], 5, tick))) { if (up || !p || !walkTo(grid, o, p[0], p[1], 'on')) halt(o, 80); } return; }
  if (o.sex === 'F' && o.preg == null && o.seed != null && ready(o, env) && (o.vf ?? 0) > 0.6) {   // le quedó esperma del último encuentro: hace otra puesta sin volver a juntarse
    if (tick < o.seed && season(o, tick)) { o.preg = tick; o.againAt = tick + CARRY + AGAIN; tallyMove(grid, 'camaleonGuarda'); } o.seed = null;
  }
  if (o.preg != null && tick - o.preg > CARRY) { if (up) { o.s = 'down'; o.at = -1; o.goal = null; o.next = 'dig'; } else if (!digSpot(grid, rng, o)) halt(o, 80); return; }
  if (!up) { if (!leave(grid, o, pick(grid, rng, o, o.x, o.y, 7, tick, true)) && !leave(grid, o, pick(grid, rng, o, o.x, o.y, 14, tick, true))) halt(o, 150); return; }
  const cold = warmOf(o) < COLD;
  if (cold && !env.wet) {                                                 // primero, entrar en calor: donde está, o en una mata con sol
    const out = coldAt(grid, o.x, o.y) ? pick(grid, rng, o, o.x, o.y, 6, tick) : -1; if (out >= 0 && leave(grid, o, out)) return;   // en el borde de la nieve: a una mata que no la tenga
    if (!shady(grid, o)) { o.s = 'bask'; o.t = coldAt(grid, o.x, o.y) ? 120 : 500; tallyMove(grid, 'camaleonSol'); return; }
    else { const i = pick(grid, rng, o, o.x, o.y, 6, tick); if (i >= 0 && canopy(grid, i) <= 1 && leave(grid, o, i)) { tallyMove(grid, 'camaleonBuscaSol'); return; } }
  }
  if (cold) { o.s = 'still'; o.t = 200 + Math.floor(rng() * 200); return; }   // con lluvia y frío, a esperar
  const bride = o.sex === 'M' && ready(o, env) ? findBride(grid, o, env, tick) : null, hungry = 1 - (o.vf ?? 1);
  const want = decide(o, tick, rng, { can: ['Rest', 'Hunt', 'Explore', ...(bride ? ['Court'] : [])], prey: 0.6, huntBelow: 0.9, extra: { Rest: 0.35 + (1 - (o.ve ?? 1)) * 0.6, Explore: 0.02 + hungry * 0.2, Hunt: hungry * 0.5, ...(bride ? { Court: 0.7 } : {}) } });
  if (want === 'Court') { woo(grid, o, bride, tick); return; }
  o.upAt ??= tick;
  // Espera quieto, pero no para siempre: si pasan las horas del día y no cayó nada, se corre a otra mata, a donde vea bichos.
  if (hungry > 0.2 && tick - Math.max(o.ateAt ?? -1e9, o.upAt) > (0.3 + 0.4 * (1 - mindOfC(o).curious)) * DAY && leave(grid, o, pick(grid, rng, o, o.x, o.y, 5 + hungry * 9, tick))) { tallyMove(grid, 'camaleonCambiaDeMata'); return; }
  // Con hambre y un bicho a la vista, baja y se le acerca despacito, hasta que lo alcance la lengua.
  if (want === 'Hunt' && hungry > 0.2) { const b = quarry(grid, o); if (b) { o.stalk = [b.x, b.y]; o.was = o.at; o.at = -1; o.goal = null; o.s = 'down'; tallyMove(grid, 'camaleonAcecha'); return; } }
  // Cazar es esperar: si hace rato que por acá no pasa nada, prueba en otra mata.
  if ((want === 'Hunt' && hungry > 0.25 && rng() < 0.45 + hungry * 0.5) || (want === 'Explore' && rng() < 0.6)) { if (leave(grid, o, pick(grid, rng, o, o.x, o.y, 5 + hungry * 6, tick))) return; }
  o.s = 'still'; o.t = 120 + Math.floor(rng() * 220);
}

// ---- el peligro ----
// No sabe correr: se queda duro, oscuro, y si lo tienen encima bufa con la boca abierta. Arriba, se deja caer entre las hojas.
export function chameleonScare(grid, o, tick = grid.tickNow ?? 0) {
  if (o.s === 'sleep') return; o.fearAt = tick; o.frozen = tick + 120;
  if (o.with) { o.with.with = null; o.with = null; } if (o.meal != null) { fed(o, o.meal); o.meal = null; }
  if (['aim', 'display', 'court', 'eat', 'bask', 'tongue'].includes(o.s)) halt(o, 160);
}
export function chameleonReact(w, grid, rng, list, tick, env, closest) {
  for (const c of list) {
    if (c.k !== 'chameleon' || c.gone || c.aloft || c.swim) continue;
    const t = closest(c.x, c.y, 2.8, o => o.kind !== 'boat' && !o.asleep); if (!t) continue;
    const { o, d } = t, foe = eats(o.id, 'chameleon'), up = c.z > 0.3;
    if (foe && d < 1 && (w.get(o.e, 'Needs')?.hunger ?? 1) < 0.75 && rng() < (up ? 0.03 : 0.16) * (c.frozen > tick ? 0.6 : 1)) {   // entre las hojas y quieto cuesta mucho verlo
      if (pounceOn(w, grid, o.e, c.x, c.y, tick, 40)) { die(c, hunterName(w, o.e)); burst(c.x, c.y, 'dust'); const n = w.get(o.e, 'Needs'); if (n) n.hunger = Math.min(1, n.hunger + 0.15); continue; }
    }
    const big = o.id !== 'mouse' && w.get(o.e, 'Mover')?.path?.length > 0;
    if (!(foe || (big && d < 1.5)) || (c.fearAt != null && tick - c.fearAt < 100) || !notices(w, c, o, d, env.night)) continue;
    if (!foe && unbothered(c, o.id, tick, rng)) continue;                  // el que pasa siempre y no le hace nada: ni se mosquea (harmless.js)
    if (!foe && rng() > 0.25 + mindOfC(c).nervous * 0.5) { ignore(c, o.id, tick, 100); continue; }
    scared(c, o.x, o.y, tick, o.id, foe ? 0.4 : 0.12); c.face = o.x >= c.x ? 1 : -1; chameleonScare(grid, c, tick);
  }
}

// ---- una vez por día ----
// near: cerca de quién ponerlo. Las hembras viven en un pedacito y los machos las recorren: los primeros machos ya andan por donde hay una.
function putIn(grid, rng, list, tick, sex, near = null) {
  for (const need of ['home', 'ok']) for (let k = 0; k < 4000; k++) {
    const i = near && k < 2500 ? tileOf(grid, near.x + (rng() - 0.5) * 28, near.y + (rng() - 0.5) * 28) : Math.floor(rng() * grid.w * grid.h); if (i < 0) continue; if (!(grid.bush?.[i] || (k > 700 && grid.tree[i])) || canopy(grid, i) > (k > 900 ? 2 : 0)) continue; const p = perchAt(grid, i); if (!p || !free(grid, ...footOf(p)) || rateAt(grid, 'chameleon', p[0], p[1] - 0.5) !== need || taken(grid, i, null) || (near && k < 2500 && !lineDry(grid, near.x, near.y + 0.14, ...footOf(p)))) continue;
    list.push(newChameleon(sex, p[0], p[1], rng, { z: p[2], at: i, face: p[4] ?? (rng() < 0.5 ? -1 : 1), vf: 0.8 + rng() * 0.15, born: tick - Math.floor((0.5 + rng() * 0.6) * YEAR) })); return true;
  }
  return false;
}
export function initChameleons(grid, rng, list, tick) { for (let k = 0, n = startFew(grid, 7); k < n; k++) putIn(grid, rng, list, tick, k % 2 ? 'M' : 'F', k % 2 && list.at(-1)?.k === 'chameleon' ? list.at(-1) : null); }
export function chameleonDay(grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'chameleon' && !c.gone); let news = null;
  for (const c of all) if (c.young) { if ((c.vf ?? 0) > 0.3) c.sz = Math.min(1, Math.round(((c.sz ?? 0.35) + 0.65 * DAY / GROW) * 100) / 100); if (c.sz >= 0.95) c.young = false; }
  const N = cs.chamNests ?? [];
  for (const q of N) if (tick - q.at > HATCH) {
    q.gone = true; const n0 = q.n ?? 20, ok = hatchable(rng, 'chameleon', n0, coldTile(grid, q.x, q.y) ? 0.9 : 0); count(grid, 'rot', n0 - ok); if (!ok) continue;
    const live = Math.min(ok, 1 + Math.floor(rng() * 2 + Math.min(1, ok / 25)));   // de todos los huevos, las pocas crías que pasan los primeros días
    for (let k = 0; k < live; k++) list.push(hatch(newChameleon(rng() < 0.5 ? 'M' : 'F', q.x + (k - 1) * 0.14, q.y, rng, { sz: 0.35, young: true, tone: 'kid', vf: 0.75, born: tick, ...(q.par ? { par: q.par } : {}) }), tick, k));
    burst(q.x, q.y, 'soil', rng); tallyMove(grid, 'camaleonNace'); news ??= 'Salieron camaleones chiquitos de un pozo en la tierra';
  }
  if (N.some(q => q.gone)) cs.chamNests = N.filter(q => !q.gone);
  const F = all.some(c => c.sex === 'F'), M = all.some(c => c.sex === 'M');
  if ((!F || !M) && !cs.chamNests?.length && tick - (cs.chamIn ?? -1e9) > 5 * DAY) { cs.chamIn = tick; let n = 0; for (const sex of !F && !M ? ['F', 'M', 'F', 'M'] : [F ? 'M' : 'F']) if (putIn(grid, rng, list, tick, sex)) n++; if (n) news ??= !F && !M ? 'Llegaron camaleones: viven en las matas y los árboles' : 'Llegó otro camaleón'; }
  return news;
}
export function releaseChameleon(grid, x, y, rng, tick, swam = '') {
  const near = others(grid, null).filter(c => !c.young), sex = near.filter(c => c.sex === 'F').length < near.filter(c => c.sex === 'M').length ? 'F' : 'M';
  grid.critters.push(newChameleon(sex, x + 0.5, y + 0.6, rng, { t: 40, out: 1, fearAt: tick, tone: 'afraid', born: tick - Math.floor(0.6 * YEAR) }));
  return `Soltaste ${sex === 'F' ? 'una hembra' : 'un macho'} de camaleón: busca una mata donde treparse y cambia de color según lo que siente${swam}`;
}

// ---- la ficha ----
const PLACE = { bush: 'de su mata', tree: 'de la corteza', ash: 'de la ceniza', beach: 'de la arena', desert: 'de la arena', savanna: 'del pasto seco', frost: 'de la nieve', snow: 'de la nieve', mountain: 'de la roca', hills: 'de la colina', waste: 'de la tierra gris', forest: 'del suelo del bosque', jungle: 'del suelo de la selva' };
const MOODS = { calm: '', kid: '', keen: ', un poco más vivo: vio un bicho', pale: ', más claro: está durmiendo', dusky: ', más oscuro: tiene frío y así junta más sol', afraid: ': tiene miedo y no quiere que lo vean', beaten: ', apagado: perdió un duelo', gravid: ', con rayas naranjas: está preñada y no quiere machos cerca' };
const colorOf = o => o.tone === 'blaze' ? 'amarillo y rojo, para que lo vean' : o.tone === 'rosy' ? 'rosado: le gusta el macho' : `del color ${PLACE[o.on] ?? 'del pasto'}${MOODS[o.tone] ?? ''}`;
export function chameleonDoing(o) {
  const a = o.sex === 'F' ? 'a' : 'o';
  if (o.s === 'eat') return `comiendo ${NAME[o.ate] ?? 'un bicho'}`;
  if (o.s === 'walk') return goingHome(o) ? 'yéndose de un lugar que no es para camaleones' : o.mv ? 'caminando hacia otro lugar, con más comida' : o.next === 'dig' ? 'buscando dónde enterrar sus huevos' : 'cruzando despacito hacia otra mata';
  return { still: o.z > 0.3 ? `quiet${a} en su rama, mirando para dos lados a la vez` : `quiet${a} en el suelo`, up: 'trepando', down: 'bajando', aim: '¡apuntando a un bicho con los dos ojos!', tongue: '¡disparando la lengua!', display: 'inflado y a todo color, midiéndose con otro macho', court: o.sex === 'F' ? 'mirando a un macho que le muestra sus colores' : 'mostrándole sus colores a una hembra', dig: 'cavando un pozo para sus huevos', sleep: `dormid${a}, agarrad${a} con las patas y la cola`, bask: 'de costado al sol, calentándose' }[o.s] ?? 'en su rama';
}
export function chameleonInfo(grid, o) {
  const col = colorOf(o);
  return `<strong>${o.young ? 'Camaleón joven' : 'Camaleón'}</strong>${o.swim ? 'Nadando hacia la orilla' : chameleonDoing(o).replace(/^./, m => m.toUpperCase())} · Ahora es ${col} · Toma el color de donde está parado, y solo se pone llamativo en un duelo o al buscar pareja. Vive solo en las matas y los árboles, y caza insectos con la lengua${o.chill ? ' · Se está helando: si no sale de la nieve, se muere' : warmOf(o) < COLD ? ' · Está frío: es de sangre fría, y hasta calentarse al sol anda lento' : ''}${o.caught ? ` · Atrapó ${o.caught} ${o.caught === 1 ? 'presa' : 'presas'}` : ''}`;
}
export function chameleonThought(o) {
  if (o.s === 'aim') return 'Quieto... los dos ojos ahí... ¡ya casi!';
  if (o.s === 'tongue') return '¡Zas!';
  if (o.s === 'display') return 'Mirá qué grande y qué colorado soy. Esta mata es mía.';
  if (o.s === 'court') return o.sex === 'M' ? 'Me pongo mis mejores colores para ella.' : 'Lindos colores. Veremos.';
  if (freezing(o)) return heatSay(o);
  if (o.s === 'dig') return 'Bien hondo, y después lo tapo. Lo demás es cosa de ellos.';
  if (o.s === 'bask') return 'Me pongo oscuro para que el sol me caliente más rápido.';
  if (warmOf(o) < COLD && o.s !== 'sleep') return 'Qué frío. Hasta que no salga el sol no me muevo.';
  if (o.tone === 'beaten') return 'Era más grande que yo. Me apago y me voy.';
  if (o.tone === 'afraid') return 'Si no me muevo, no estoy.';
  if (o.tone === 'gravid' && o.s !== 'sleep') return 'Estas rayas naranjas dicen que ningún macho se me acerque.';
  return '';
}
