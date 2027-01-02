// Monos: viven en tropas en el bosque. De día la tropa recorre los árboles comiendo frutas, hojas y brotes, y baja al
// suelo a buscar bayas de los arbustos e insectos (compiten con los osos y los aldeanos por las bayas). Lo que más le tira es la
// fruta madura: cada uno la ve o la huele, se acuerda del árbol donde la encontró y vuelve. De noche duermen
// todos juntos en un árbol. Si ven un zorro, un lobo, una serpiente o un oso, dan la alarma a los gritos y la tropa entera
// sube a los árboles; a las crías y a los que están en el suelo los caza el águila. Cada hembra bien comida tiene una cría
// por año, que viaja colgada del lomo de la madre hasta que se anima. Si hay poca comida,
// los flacos pasan hambre. El que se harta de su tropa se va a otra, o arma la suya.
import { whoK } from '../ai/who-scares.js?v=913';
import { bedC } from '../ai/sleep.js';
import { forceOf } from './mettle.js?v=913';
import { onesOf } from './kinds.js';
import { being, plain } from './being.js';
import { rateAt, outOfPlace, goalOf, goingHome } from './habitat.js';
import { SNAKES } from '../data/snake-kinds.js?v=913';
import { restless, setOff, settle, tallyMove } from '../ai/moving.js';
import { plantOf, eatFallen, fallenNear, fungiAt, eatFungi } from './harvest.js';
import { GOOD_FOODS, GOOD_NAMES } from '../data/harvest.js';
import { weaned, canBreed, suitor, itches, joins, newGroup, adult } from '../ai/monkey-mind.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR } from '../core/calendar.js?v=913';
import { hash } from '../core/rng.js';
import { floatText, burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { B, isWood } from './biomes.js';
import { clamp, perchOf } from './critters.js';
import { treeAt } from './trees.js';
import { treeJitter } from './insects.js';
import { lineDry, groundVia } from './ground-path.js';
import { treads } from './ford.js';
import { wantsDrink } from './drinking.js';
import { scared, fleeScale, notices, die, mindOfC } from './critter-mind.js';
import { decide } from '../ai/critter-brain.js';
import { palOf, groomStep, startGroom, crackStep } from '../ai/critter-ethology.js';
import { alertAnimals, bestMemory, dangerAt, remember, forget } from '../ai/mind.js';
import { encounter, view, standing, metRecently, winsText } from '../ai/rank.js';
import { startFew } from './start-count.js';

const DAY = TICKS_PER_DAY;
const TROOP_MAX = 14;
const NAMES = ['del Río', 'del Barranco', 'de la Higuera', 'del Claro', 'de las Lianas', 'del Cerro', 'Grande', 'del Sauce', 'Vieja', 'del Arroyo'];
export const EAT_TREE = 0.75;                                                // cuánta fruta y brote hay en los árboles
// La fruta de verdad que cuelga de los árboles (world/harvest.js): la misma que cosechan los aldeanos. De la planta come la que
// se abre con las manos y los dientes; la nuez y el coco son duros, y a la palmera y al cactus no se trepa (sí come lo que cae).
const HARD = new Set(['walnut', 'coconut']);
const softFruit = p => !!p && !!GOOD_FOODS[p.item] && !HARD.has(p.item);
export const ripeFor = (grid, i) => { const p = plantOf(grid, i); return p?.tree && softFruit(p) && monkeyTree(grid, i) ? Math.floor(grid.fruit[i]) : 0; };
const FULL = 0.97, BITE = 0.2;                                           // cinco bocados por fruta
// ¿Ya no hay lugar en ese árbol? En el bananero entran dos; en los demás, tres (cuentan los que están yendo).
const ON = new Set(['tree', 'eat', 'jump', 'up', 'walk']);
function packed(grid, o, i) { let n = plantOf(grid, i)?.item === 'banana' ? 2 : 3; for (const m of grid._monkeys ?? []) if (m !== o && m.goal === i && !m.mom && ON.has(m.s) && --n <= 0) return true; return false; }
// El árbol con fruta madura que más le conviene entre los que ve o huele: mucha fruta, cerca y sin malos recuerdos.
function fruitTree(grid, o, r, tick, any = false) {                      // any: aunque esté ocupado
  let best = -1, bs = 0;
  for (const i of grid.plantList ?? []) {
    const d = Math.hypot(i % grid.w + 0.5 - o.x, ((i / grid.w) | 0) + 0.9 - o.y); if (d > r) continue;
    const n = ripeFor(grid, i); if (!n) continue;
    const s = (1 + Math.min(n, 6) * 0.3) / (3 + d) / (1 + dangerAt(o, i % grid.w, (i / grid.w) | 0, tick));
    if (s > bs && !(o.noT === i && tick < o.noAt) && (any || !packed(grid, o, i))) { bs = s; best = i; }
  }
  return best;
}
// El frutal del que se acuerda (aunque desde acá no lo vea), o -1. Si al llegar no hay nada, se le borra el recuerdo.
function fruitRecall(grid, o, tick, any = false) {
  const m = o.mem ? bestMemory({ ...plain(o), mem: { ...o.mem, food: (o.mem.food ?? []).filter(f => f.k === 'frutos') } }, 'food', o.x, o.y, 30, tick) : null; if (!m) return -1;
  for (const i of grid.plantList ?? []) { const p = plantOf(grid, i); if (p?.tree && softFruit(p) && monkeyTree(grid, i) && Math.hypot(i % grid.w - m.x, ((i / grid.w) | 0) - m.y) < 3 && !(o.noT === i && tick < o.noAt)) return any || !packed(grid, o, i) ? i : -1; }
  forget(o, 'food', m.x, m.y);                                            // talaron el frutal
  return -1;
}
// El árbol donde está subido: el del tronco más cercano.
function treeHere(grid, o) {
  let t = -1, bd = 1.6;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const x = Math.floor(o.x) + dx, y = Math.floor(o.y - 0.5) + dy, i = y * grid.w + x; if (!grid.inside(x, y) || !grid.tree[i]) continue;
    const k = trunkAt(grid, i), d = Math.hypot(k[0] - o.x, k[1] - o.y); if (d < bd) { bd = d; t = i; }
  }
  return t;
}
// Come del árbol donde está. Primero la fruta madura, si tiene; si no, hojas y brotes: cada árbol tiene lo suyo por día
// (según la estación) y se gasta. Si la tropa lo dejó pelado, ese día ya no da más. o.fr: lo que tiene en la mano (el dibujo).
function browse(grid, o, tick) {
  const t = treeHere(grid, o); o.fr = null;
  if (t < 0) return false;
  const p = plantOf(grid, t);
  if (ripeFor(grid, t)) {
    if ((o.vf ?? 1) > FULL) return false;                                 // lleno: no la desperdicia
    grid.fruit[t] = Math.max(0, grid.fruit[t] - BITE); o.fr = p.item;
    const n = (grid.monkeyAte ??= {}); n[p.item] = Math.round(((n[p.item] ?? 0) + BITE) * 10) / 10;
    if (tick % 100 === 0) remember(o, 'food', t % grid.w, (t / grid.w) | 0, tick, 0.5, 'frutos');
    return true;
  }
  if (p?.tree && softFruit(p) && (o.mem?.food ?? []).some(f => f.k === 'frutos' && Math.hypot(f.x - t % grid.w, f.y - ((t / grid.w) | 0)) < 3)) { forget(o, 'food', t % grid.w, (t / grid.w) | 0); o.noT = t; o.noAt = tick + DAY; }   // venía por la fruta y ya no hay: mañana será
  if (!browseTree(grid, t, tick)) return false;
  o.fr = 'leaf';
  return true;
}
// Un bocado de hojas, semillas o brotes del árbol t: lo que da por día es uno solo para monos, perezosos, loros y tucanes.
export function browseTree(grid, t, tick) {
  const day = Math.floor(tick / TICKS_PER_DAY), m = (grid.browse?.day === day ? grid.browse : (grid.browse = { day, m: new Map() })).m, used = m.get(t) ?? 0;
  if (used >= EAT_TREE * 0.6) return false;
  m.set(t, used + 0.03);
  return true;
}
const DANGER = new Set(['lion', 'fox', 'wolf', ...SNAKES, 'bear']);

function move(c, tx, ty, v) {
  v *= c.sk ?? 1;                                                        // rengo, enfermo o viejo: más lento (ai/vitality.js)
  const dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy);
  if (d <= v) { c.x = tx; c.y = ty; return true; }
  c.x += dx / d * v; c.y += dy / d * v;
  if (Math.abs(dx) > d * 0.2) c.face = dx > 0 ? 1 : -1;
  return false;
}
function move3(c, tx, ty, tz, v) {                                       // salta de rama en rama (o baja al suelo)
  const dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { c.x = tx; c.y = ty; c.z = tz; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.z += dz / d * v;
  if (Math.abs(dx) > 0.01) c.face = dx > 0 ? 1 : -1;
  return false;
}
function say(grid, key, tick, wait, x, y, text, color = '#f2e0b8') {
  const cs = grid.critterState, at = cs.said[key] ?? -1e9;
  if (tick < at) return;
  cs.said[key] = tick + wait;
  floatText(x, y, text, color);
}
const SPINY = new Set(['palm', 'saguaro', 'date', 'fern', 'bush']);
export const monkeyTree = (grid, i) => !!grid.tree[i] && !grid.fire?.[i] && !SPINY.has(treeAt(grid, i)?.[0]);
// Un árbol cerca de (x, y) (radio r), o -1.
export function treeNear(grid, rng, x, y, r) {
  for (let k = 0; k < 30; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r);
    if (ty >= 3 && grid.inside(tx, ty) && monkeyTree(grid, ty * grid.w + tx)) return ty * grid.w + tx;
  }
  return -1;
}
// Un árbol buscando cada vez más lejos (si se quemó o talaron el bosque de alrededor); si no queda ninguno cerca, otro bosque.
function treeFar(grid, rng, x, y) {
  for (const r of [6, 12, 25, 50]) { const t = treeNear(grid, rng, x, y, r); if (t >= 0) return t; }
  const f = forestSample(grid, rng, 800); if (f.length) return f[0];
  for (let k = 0; k < 2000; k++) { const i = Math.floor(rng() * grid.tree.length); if (monkeyTree(grid, i)) return i; }
  return -1;
}
// Ir a un árbol: si está cerca, saltando de rama en rama; si está lejos, bajan y van caminando (y después trepan).
// Por el tronco: para bajar, va por la rama hasta el tronco y baja pegado a él; para subir, camina hasta la base y trepa.
// o.via: los puntos del camino (x, y, z) antes del destino final (tx, ty, tz). o.climb: está subiendo o bajando por el tronco.
export function trunkAt(grid, i) { const x = i % grid.w, y = (i / grid.w) | 0; return [x + 0.5 + treeJitter(x, y), y + 0.95]; }
function trunkUnder(grid, o) {                                           // el tronco del árbol donde está el mono
  const ty = Math.floor(o.y - 0.5); let best = null, bd = 1.2;
  for (const dy of [0, 1]) for (let dx = -1; dx <= 1; dx++) {
    const tx = Math.floor(o.x) + dx, y = ty + dy; if (!grid.inside(tx, y) || !grid.tree[y * grid.w + tx]) continue;
    const t = trunkAt(grid, y * grid.w + tx), d = Math.hypot(t[0] - o.x, t[1] - o.y);
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
// Bajar por el tronco (si está arriba) y, si se le da un destino, caminar por tierra hasta ahí rodeando el agua. Los puntos
// quedan en o.via (el destino final lo pone quien llama). false: por tierra no se llega.
function climbDown(grid, o, x = null, y = null) {
  const t = o.z > 0.3 ? trunkUnder(grid, o) : null, down = t ? [[t[0], t[1], o.z], [t[0], t[1], 0]] : [];
  let walk = [];
  if (x != null) { const [fx, fy] = t ?? [o.x, o.y]; walk = groundVia(grid, fx, fy, x, y, 8000, o); if (!walk) return false; }
  o.via = down.length || walk.length ? [...down, ...walk] : null;
  return true;
}
// El camino hasta una rama del árbol t: de rama en rama si está cerca y abajo no hay agua (un mono no salta un lago); si no,
// baja por el tronco, camina por tierra rodeando los lagos y trepa por el tronco del otro. Deja o.via y el destino; devuelve
// cómo va ('jump' por el aire, 'up' desde el suelo, 'walk' caminando) o null si por tierra no se llega.
export function routeBranch(grid, o, t, minZ = 0, hop = 8) {
  const [bx, by, b0] = branch(grid, t, o), bz = Math.max(b0, minZ);
  if (o.z > 0.3 && Math.hypot(bx - o.x, by - o.y) < hop && lineDry(grid, o.x, o.y, bx, by)) { o.via = null; o.tx = bx; o.ty = by; o.tz = bz; return 'jump'; }
  const tr = trunkAt(grid, t), top = o.z > 0.3 ? trunkUnder(grid, o) : null, [fx, fy] = top ?? [o.x, o.y];
  const walk = groundVia(grid, fx, fy, tr[0], tr[1] + 0.04, 8000, o);
  if (!walk) return null;
  o.via = [...(top ? [[top[0], top[1], o.z], [top[0], top[1], 0]] : []), ...walk, [tr[0], tr[1] + 0.04, 0], [tr[0], tr[1], bz]];
  o.tx = bx; o.ty = by; o.tz = bz;
  return o.z > 0.3 || Math.hypot(tr[0] - fx, tr[1] - fy) > 8 ? 'walk' : 'up';
}
// Avanza por el camino: devuelve true al llegar al destino final. En el suelo, si el agua le cortó el paso (el lago creció),
// se para: o.stuck queda en true para que busque otro camino.
export function trek(grid, o, v) {
  o.climb = false; o.stuck = false;
  const [x, y, z] = o.via?.length ? o.via[0] : [o.tx, o.ty, o.tz];
  const vertical = Math.hypot(x - o.x, y - o.y) < 0.05 && Math.abs(z - o.z) > 0.05;
  if (o.force > 0) o.force--;                                              // recién buscó otro camino: sigue sin mirar
  else if (!vertical && o.z < 0.05 && z < 0.05) {
    const d = Math.hypot(x - o.x, y - o.y), nx = o.x + (x - o.x) / (d || 1) * Math.min(d, 0.4), ny = o.y + (y - o.y) / (d || 1) * Math.min(d, 0.4);
    if (d > 0.05 && !treads(grid, o, nx, ny) && grid.passable(Math.floor(o.x), Math.floor(o.y), false)) { o.stuck = true; return false; }
  }
  if (o.via?.length) {
    if (vertical) { o.climb = true; o.climbSide = o.climbSide ?? (o.face ?? 1); }
    if (move3(o, x, y, z, vertical ? v * 0.6 : v)) o.via.shift();
    if (vertical) o.face = o.climbSide;
    return false;
  }
  o.climbSide = null;
  return move3(o, o.tx, o.ty, o.tz, v);
}
export function goTree(grid, o, t) {
  const how = routeBranch(grid, o, t);
  if (!how) return false;
  o.s = how; o.goal = t;
  return true;
}
// En camino pero el agua le cortó el paso: vuelve a buscar cómo llegar (o se queda donde está, buscando comida).
function reroute(grid, rng, o) {
  o.force = 40;
  const t = o.goal != null && monkeyTree(grid, o.goal) ? o.goal : treeNear(grid, rng, o.x, o.y, 4);
  if (t < 0 || !goTree(grid, o, t)) { o.s = o.z < 0.3 ? 'forage' : 'tree'; o.via = null; o.t = 60; }
}
// La tropa duerme repartida en el árbol elegido y hasta dos vecinos (no todos amontonados en uno).
function bedTrees(grid, i) {
  const x = i % grid.w, y = (i / grid.w) | 0, out = [i];
  for (let r = 1; r <= 2 && out.length < 3; r++) for (let dy = -r; dy <= r && out.length < 3; dy++) for (let dx = -r; dx <= r && out.length < 3; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r || !grid.inside(x + dx, y + dy)) continue;
    const j = (y + dy) * grid.w + x + dx;
    if (monkeyTree(grid, j)) out.push(j);
  }
  return out;
}
function bedOf(grid, T, o) {
  const beds = (T.beds ?? []).filter(i => monkeyTree(grid, i));
  return beds.length ? beds[Math.floor(hash(Math.floor(o.ph * 1000), 7, 3) * beds.length)] : T.sleep;
}
// Una rama del árbol i (cada mono en un lugar un poco distinto).
function branch(grid, i, o) {
  const [x, y, z] = perchOf(grid, i, hash(Math.floor(o.ph * 100), i, 3) < 0.5);
  const h = hash(Math.floor(o.ph * 1000), i, 4);
  return [x + (h - 0.5) * 0.5, y + 0.02, z * (0.62 + h * 0.25)];
}
// Bosque para monos: casillas de bosque con árbol (cuántas hay, y un punto al azar).
export function forestSample(grid, rng, n = 400) {
  const out = []; const { bio } = grid.map;
  for (let k = 0; k < n; k++) { const i = Math.floor(rng() * bio.length); if (isWood(bio[i]) && monkeyTree(grid, i)) out.push(i); }
  return out;
}
export const monkeyRoom = grid => { let n = 0; const { bio } = grid.map; for (let i = 0; i < bio.length; i += 7) if (isWood(bio[i]) && grid.tree[i]) n++; return clamp(Math.round(n * 7 / 70), 0, 40); };

export function newMonkey(rng, troop, x, y, z, extra = {}) {
  return being({ k: 'monkey', troop, x, y, z, s: 'tree', t: Math.floor(rng() * 100), face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex: rng() < 0.5 ? 'M' : 'F', tx: x, ty: y, tz: z, ...extra });
}
const troopOf = (cs, id) => (cs.troops ??= []).find(t => t.id === id);

// La tropa: un punto que se mueve por el bosque (los monos lo siguen) y el árbol donde duermen.
export function troopsTick(grid, rng, tick, env) {
  grid._monkeys = onesOf(grid, 'monkey').filter(c => c.k === 'monkey' && !c.gone);
  if (tick % DAY === 1060) grid.critterState.troops = (grid.critterState.troops ?? []).filter(T => grid._monkeys.some(c => c.troop === T.id));   // tropas que se quedaron sin monos
  for (const T of grid.critterState.troops ?? []) troopStep(grid, rng, T, tick, env);
}
// ---- quién manda y a quién siguen (sale de lo que cada mono recuerda: ai/rank.js) ----
const uidOf = o => o.uid ??= 1 + Math.floor(Math.random() * 2 ** 30);
const adultM = c => !c.young && !c.gone;
// Fuerza para medirse: el macho adulto es más grande (como el carayá negro), la salud, la vejez y las heridas.
const rhpM = c => forceOf(null, c) * (c.sex === 'M' ? 1.35 : 1) * (0.6 + 0.4 * (c.vh ?? 1)) * (1 - 0.5 * clamp(((c.age ?? 0) / (c.agemax || 1) - 0.78) / 0.3, 0, 1)) * (1 - 0.45 * (c.vt?.injury?.sev ?? 0)) * Math.min(1, 0.4 + (c.age ?? 0) / (c.agemax || 1) * 3);
// A quién sigue cada uno: al que le gana (lo recuerda) o al más grande de edad, que conoce los árboles de la zona.
function trustM(c, o, tick) { const v = view(c.dom, o.uid, tick); return (v < -0.1 ? -v : 0) + ((o.age ?? 0) / (o.agemax || 1) > (c.age ?? 0) / (c.agemax || 1) ? ((o.age ?? 0) / (o.agemax || 1)) * 0.8 : 0); }
export function followOf(c, troop, tick) {
  let best = null, bt = 0.15;
  for (const o of troop) if (o !== c && adultM(o)) { const t = trustM(c, o, tick); if (t > bt) { bt = t; best = o; } }
  return best;
}
// El guía de la tropa: el que más monos siguen (cada uno elige a quién, con lo que sabe).
function guideOf(T, troop, tick) {
  const votes = new Map();
  for (const c of troop) { if (!adultM(c)) continue; uidOf(c); const f = followOf(c, troop, tick); if (f) votes.set(f, (votes.get(f) ?? 0) + 1); }
  let g = null, gv = 0;
  for (const [o, v] of votes) if (v > gv || (v === gv && (o.age ?? 0) > (g?.age ?? 0))) { gv = v; g = o; }
  T.guide = g?.uid ?? null; T.votes = gv;
  return g;
}
// Dos de la tropa quieren la misma fruta: cada uno decide si cede o se mide (gritos, empujones).
function squabble(grid, o, tick) {
  if (o.young || tick % 20 !== 0) return;
  for (const p of grid._monkeys ?? []) {
    if (p === o || p.troop !== o.troop || p.young || p.s !== 'eat' || Math.abs(p.x - o.x) > 0.9 || Math.abs(p.y - o.y) > 0.9) continue;
    uidOf(o); uidOf(p);
    if (metRecently(o.dom, p.uid, tick) || (o.pals?.[p.uid] ?? 0) > 0.35) continue;   // con su compañero de espulgue no se pelea: comen juntos
    const m = c => ({ h: c, key: c.uid, rhp: rhpM(c), bold: mindOfC(c).bold, submits: false });
    const r = encounter(m(o), m(p), tick, (o.e ?? 1) * 31 + (p.e ?? 2));
    if (!r) return;
    const L = r.lose.h;
    L.t = 1;                                                             // se va a otro árbol
    if (r.kind === 'pelea') { floatText(r.win.h.x, r.win.h.y - 1.4, '¡Uuuh!', '#f0d080'); if (L.vt) { L.vt.stress = Math.min(1, L.vt.stress + 0.15); L.vt.why = 'perdió una pelea en su tropa'; } }
    return;
  }
}
// Para la ficha: su lugar en la tropa y a quién sigue.
export function troopText(grid, c, tick) {
  if (c.k !== 'monkey' || c.young) return '';
  const troop = onesOf(grid, 'monkey').filter(o => o.k === 'monkey' && !o.gone && o.troop === c.troop && o !== c && !o.young);
  if (!troop.length) return '';
  const s = standing(c, troop.map(o => o.uid).filter(Boolean), tick), fem = c.sex === 'F';
  const T = (grid.critterState?.troops ?? []).find(t => t.id === c.troop), f = followOf(c, troop.concat([c]), tick);
  const out = [s.known ? `En la tropa ${winsText(s, fem)}` : 'Todavía no se midió con los de su tropa'];
  if (T?.guide === c.uid) out.push(`la tropa ${fem ? 'la' : 'lo'} sigue: ${T.votes} ${T.votes === 1 ? 'mono va' : 'monos van'} detrás cuando cambia de árbol`);
  else if (f) out.push(`sigue a ${f.sex === 'F' ? 'una hembra' : 'un macho'} ${view(c.dom, f.uid, tick) < -0.1 ? 'que le gana' : 'más grande, que conoce los árboles'}`);
  return out.join(' · ');
}
// El guía viene pasando hambre hace días en este monte: se lleva a la tropa a otro, donde recuerda fruta o para un lado que elige.
function guideLeaves(grid, rng, T, g, tick) {
  const dt = Math.min(1500, tick - (T.leanAt ?? tick)); T.leanAt = tick;
  const r = rateAt(grid, 'monkey', T.hx, T.hy, g.likes);
  if (outOfPlace(g, r, grid.map.bio[Math.floor(T.hy) * grid.w + Math.floor(T.hx)], dt, mindOfC(g), g.vf ?? 1)) {   // ese no es su bioma: se lleva a la tropa a la selva, o a un bosque (habitat.js)
    const to = goalOf(grid, 'monkey', g.x, trunkUnder(grid, g)?.[1] ?? g.y), i = to ? treeNear(grid, rng, to[0], to[1], 7) : -1; g.astray = undefined;
    if (i >= 0) {
      const tx = i % grid.w, ty = (i / grid.w) | 0;
      g.mv = { a: Math.round(Math.atan2(ty - g.y, tx - g.x) * 100) / 100, at: tick, x: Math.round(g.x), y: Math.round(g.y), bio: grid.map.bio[i], cold: r === 'bad' ? 1 : 0 };
      T.x = T.hx = tx + 0.5; T.y = T.hy = ty + 0.5; T.sleep = null; tallyMove(grid, 'vuelve_monkey');
      for (const c of grid._monkeys ?? []) if (c.troop === T.id && c !== g) c.mv = { ...g.mv };
      return true;
    }
  }
  if (g.mv) { if (goingHome(g) ? Math.hypot(g.x - T.hx, g.y - T.hy) < 9 : (g.vf ?? 1) > 0.65) { settle(g, tick); g.settled2 = null; } else if (tick - g.mv.at > 3 * DAY) g.mv = null; return false; }
  if (!dt || !restless(g, dt)) return false;
  const far = setOff(g, tick, rng, [T.hx, T.hy]);
  for (let k = 0; k < 10; k++) {
    const a = k < 2 ? g.mv.a : rng() * 6.283, r = 24 + rng() * 26, x = far && k < 2 ? far.x : T.hx + Math.cos(a) * r, y = far && k < 2 ? far.y : T.hy + Math.sin(a) * r;
    if (!grid.inside(Math.floor(x), Math.floor(y))) continue;
    const i = treeNear(grid, rng, x, y, 7); if (i < 0 || bedTrees(grid, i).length < 2) continue;
    const tx = i % grid.w, ty = (i / grid.w) | 0; if (!groundVia(grid, g.x, trunkUnder(grid, g)?.[1] ?? g.y, tx + 0.5, ty + 1.1, 9000)) continue;   // tiene que poder llegar caminando
    g.mv.a = Math.round(a * 100) / 100; T.x = T.hx = tx + 0.5; T.y = T.hy = ty + 0.5; tallyMove(grid, 'tropaSeMuda');
    grid.moveNews ??= 'Una tropa de monos se quedó sin fruta en su monte: el guía se la llevó a otro';
    for (const c of grid._monkeys ?? []) if (c.troop === T.id && c !== g) c.mv = { ...g.mv, with: 1 };
    return true;
  }
  g.mv = null; return false;
}
function troopStep(grid, rng, T, tick, env) {
  if (env.night) {
    if (T.sleep == null || !monkeyTree(grid, T.sleep)) { T.sleep = treeNear(grid, rng, T.x, T.y, 4); T.beds = T.sleep >= 0 ? bedTrees(grid, T.sleep) : null; }
    return;
  }
  T.sleep = null; T.beds = null;
  if (--T.t > 0) return;
  T.t = 300 + Math.floor(rng() * 400);
  // Adónde va la tropa lo decide el guía (el que más siguen): a un árbol cerca de él, mejor si hay bayas o si se acuerda
  // de haber comido bien ahí; sin alejarse demasiado de su zona.
  const g = guideOf(T, (grid._monkeys ?? []).filter(c => c.troop === T.id), tick);
  const gx = g && !g.gone ? g.x : T.x, gy = g && !g.gone ? g.y : T.y, mem = g?.mem ? bestMemory(g, 'food', gx, gy, 12, tick) : null;
  if (g && !g.gone && guideLeaves(grid, rng, T, g, tick)) return;
  let best = -1, bs = -1;
  const ripe = g && !g.gone ? fruitTree(grid, g, 14, tick, true) : -1, known = ripe < 0 && g && !g.gone ? fruitRecall(grid, g, tick, true) : -1;   // la fruta que el guía ve, huele o recuerda
  for (let k = 0; k < 14; k++) {
    const i = k === 0 && (ripe >= 0 || known >= 0) ? Math.max(ripe, known) : treeNear(grid, rng, mem && k < 5 ? mem.x : gx, mem && k < 5 ? mem.y : gy, 9); if (i < 0) continue;
    const x = i % grid.w, y = (i / grid.w) | 0;
    let food = 0;
    for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) if (grid.inside(x + dx, y + dy)) food += (grid.berries[(y + dy) * grid.w + x + dx] ?? 0) + ripeFor(grid, (y + dy) * grid.w + x + dx) * 0.6;
    if (i === known) food += 2;
    const s = food + rng() * 2 - Math.hypot(x - T.hx, y - T.hy) * 0.15;
    if (s > bs) { bs = s; best = i; }
  }
  if (best >= 0) { T.x = best % grid.w + 0.5; T.y = ((best / grid.w) | 0) + 0.5; }
  else { const h = treeFar(grid, rng, T.hx, T.hy); if (h >= 0) { T.x = h % grid.w + 0.5; T.y = ((h / grid.w) | 0) + 0.5; if (Math.hypot(T.x - T.hx, T.y - T.hy) > 12) { T.hx = T.x; T.hy = T.y; } } }   // se quedó sin árboles: busca otro bosque
}

export function monkeyStep(w, grid, rng, o, tick, env) {
  const cs = grid.critterState; let T = troopOf(cs, o.troop);
  if (T && (tick + (o.e ?? 0)) % LIFE === 0) { lifeStep(grid, rng, o, T, tick, env); T = troopOf(cs, o.troop); }
  if (o.fr && o.s !== 'eat' && o.s !== 'forage') o.fr = null;               // ya no tiene nada en la mano
  if (o.young && o.mom) {                                                // la cría va colgada del lomo de la madre
    const m = o.mom;
    if (m.gone) { o.mom = null; o.young = tick - (o.born ?? tick) < YEAR * 0.5; if (o.young) { die(o, 'huérfano'); return; } }   // huérfana muy chica: no sobrevive
    else { o.face = m.face; o.x = m.x - (m.face ?? 1) * 0.1; o.y = m.y + 0.01; o.z = m.z + 0.28; o.s = m.s === 'sleep' ? 'sleep' : 'ride'; fed(o, 0.002); return; }
  }
  if (!T) { o.troop = (cs.troops ??= [])[0]?.id ?? -1; if (o.troop < 0) o.gone = true; return; }
  if (o.s === 'flee') {                                                  // va antes que irse a dormir: de noche también se escapa (hasta la v685, si le pegaban de noche seguía para su cama)
    if (trek(grid, o, 0.07)) { o.s = rng() < EAT_TREE ? 'eat' : 'tree'; o.t = 150 + Math.floor(rng() * 150); }   // ya a salvo arriba, siguen comiendo
    else if (o.stuck) reroute(grid, rng, o);
    return;
  }
  if (env.night && o.s === 'bed' || bedC(o, env.night)) {                 // a dormir todos juntos (el que no tiene sueño sigue despierto)
    // Sin árbol de la tropa (es de día, o no hay ninguno cerca) se arregla solo: siesta donde está o en el árbol más cercano. Antes se quedaba duro hasta morir de sed.
    const bed = T.sleep != null && T.sleep >= 0 ? bedOf(grid, T, o) : -1;
    if (o.s === 'walk') { if (trek(grid, o, 0.04)) o.s = 'tree'; else if (o.stuck) reroute(grid, rng, o); return; }   // de viaje: llega y después sube a dormir con la tropa
    if (o.s !== 'sleep') {
      if (o.s !== 'bed') {
        if (bed < 0 && o.z > 0.3 && o.s !== 'jump' && o.s !== 'up' && o.s !== 'down') { o.s = 'sleep'; o.via = null; return; }
        o.s = 'bed';
        if (bed < 0 || !routeBranch(grid, o, bed)) {                                 // la tropa duerme del otro lado del agua: duerme en un árbol de acá
          let t = treeNear(grid, rng, o.x, o.y, 3); if (t < 0) t = treeNear(grid, rng, o.x, o.y, 10);
          if (t < 0 || !routeBranch(grid, o, t)) { o.s = 'sleep'; return; }
        }
      }
      if (trek(grid, o, 0.05)) o.s = 'sleep';
      else if (o.stuck) o.s = 'tree';                                     // el agua le cortó el paso: lo vuelve a intentar
    }
    return;
  }
  if (o.s === 'sleep' || o.s === 'bed') { o.s = o.z < 0.3 ? 'forage' : 'tree'; o.t = Math.floor(rng() * 80); o.via = null; o.climb = false; }
  if (o.z > 0.3 && (o.s === 'tree' || o.s === 'eat') && grid.fire?.[Math.floor(o.y - 0.9) * grid.w + Math.floor(o.x)]) { const t = treeFar(grid, rng, o.x, o.y); if (t >= 0) goTree(grid, o, t); }   // ¡se prende fuego su árbol!
  if (o.s === 'walk' || o.s === 'jump' || o.s === 'down' || o.s === 'up') {   // en camino: caminando a otro bosque, de rama en rama, bajando o trepando
    const v = o.s === 'walk' ? (o.z > 0.05 ? 0.05 : 0.04) : o.s === 'down' || o.s === 'up' ? 0.04 : 0.045;
    if (!trek(grid, o, v)) { if (o.stuck) { if (o.s === 'down') { o.s = 'forage'; o.via = null; o.t = 60; } else reroute(grid, rng, o); } return; }
    if (o.s === 'down') { o.s = 'forage'; o.t = 120 + Math.floor(rng() * 160); return; }
    if (o.z < 0.3) { reroute(grid, rng, o); return; }                    // llegó al suelo (un viaje de antes): trepa
    const came = o.frGo != null && o.frGo === o.goal; o.frGo = null;
    o.s = came || rng() < EAT_TREE + ((o.vf ?? 1) < 0.4 ? 0.3 : 0) ? 'eat' : 'tree';   // con hambre buscan hasta la corteza y los brotes
    o.t = 100 + Math.floor(rng() * 200);
    return;
  }
  if (o.s !== 'forage') o.crack = null;
  if (o.s === 'forage') {                                                // en el suelo: bayas e insectos
    if (crackStep(grid, rng, o, tick)) return;               // parte frutos duros con una piedra (si aprendió)
    const i = Math.floor(o.y) * grid.w + Math.floor(o.x);
    if (tick % 20 === 0) {
      o.fr = null;
      const f = (o.vf ?? 1) <= FULL ? [i, i - grid.w].find(j => ((grid.fallen?.[j] ?? 0) >= BITE || fungiAt(grid, j) >= BITE) && softFruit(plantOf(grid, j))) : null;   // la fruta que se cayó al pie
      if ((grid.berries[i] ?? 0) >= 0.3) { grid.berries[i] -= 0.3; fed(o, 0.07); o.fr = 'berries'; }
      else if (f != null) { (fungiAt(grid, f) ? eatFungi : eatFallen)(grid, f, BITE); fed(o, 0.03); o.fr = plantOf(grid, f).item; const n = (grid.monkeyAte ??= {}); n.piso = Math.round(((n.piso ?? 0) + BITE) * 10) / 10; if (o.t < 25) o.t = 25; }
      for (const b of grid.bugs ?? []) if (!b.gone && (b.k === 'hopper' || b.k === 'cricket' || b.k === 'caterpillar' || b.k === 'spider') && Math.abs(b.x - o.x) < 1.2 && Math.abs(b.y - o.y) < 1.2 && rng() < 0.3) { o.face = b.x >= o.x ? 1 : -1; o.x = b.x - o.face * 0.18; o.y = b.y; die(b, 'mono'); fed(o, 0.06); break; }
    }
    if (wantsDrink(o, env) && (o.dkNo ?? 0) < tick) return;               // bajó a tomar agua: no se vuelve a subir antes de salir hacia la orilla
    if (--o.t <= 0 || Math.hypot(o.x - T.x, o.y - T.y) > 10) {
      let t = treeNear(grid, rng, o.x, o.y, 3);
      if (t < 0 || !goTree(grid, o, t)) {
        t = treeNear(grid, rng, T.x, T.y, 3);
        if (t < 0) { t = treeFar(grid, rng, o.x, o.y); if (t >= 0) { T.x = t % grid.w + 0.5; T.y = ((t / grid.w) | 0) + 0.5; } }
        if (t < 0 || !goTree(grid, o, t)) o.t = 40;
      }
    }
    return;
  }
  // en un árbol: come o descansa; después salta a otro árbol cerca de la tropa, o baja a un arbusto con bayas
  if (o.groom) { if (o.s === 'tree') groomStep(grid, o, tick); else o.groom = null; }
  if (o.s === 'eat' && tick % 20 === 0) { if (browse(grid, o, tick)) fed(o, 0.03); else if (o.t > 1) o.t = 1; squabble(grid, o, tick); }   // si este árbol ya no tiene, se va a otro
  const dry = wantsDrink(o, env) && (o.dkNo ?? 0) < tick;
  if (dry && o.t > 40 && o.z > 0.3) o.t = 40;                            // con sed no se queda mucho arriba: enseguida vuelve a bajar a tomar
  if (--o.t > 0) return;
  if (dry && o.z > 0.3) {                                                // con sed: baja por el tronco para ir al agua
    o.s = 'down'; climbDown(grid, o); const b = o.via?.[1] ?? [o.x, o.y + 0.3];
    o.tx = b[0] + (rng() - 0.5) * 0.6; o.ty = b[1] + 0.25; o.tz = 0;
    if (!lineDry(grid, b[0], b[1], o.tx, o.ty)) { o.tx = b[0]; o.ty = b[1]; }   // al pie del tronco, no en el agua
    return;
  }
  // Qué hace ahora: el mismo cerebro que todos (ai/critter-brain.js). Come fruta y brotes si hay en el árbol, baja a una
  // mata con bayas, se queda descansando o espulgándose, se acerca a la tropa, se va a mirar otros árboles; las crías juegan.
  const starving = (o.vf ?? 1) < 0.4, hungry = (o.vf ?? 1) < FULL;
  let bush = bushNear(grid, o.x, o.y, starving ? 7 : 4);
  // Fruta madura: la que ve o huele y, si no hay a la vista, la del árbol que recuerda. Casi lleno solo va a la que tiene al
  // lado: cuanto más hambre, más lejos se arriesga (en el suelo lo espera el jaguar).
  const lack = 1 - (o.vf ?? 1), seen = hungry ? fruitTree(grid, o, Math.min(18, 4 + lack * 25), tick) : -1, fruit = seen >= 0 || lack < 0.2 ? seen : fruitRecall(grid, o, tick);
  if (bush < 0 && hungry) { const f = fallenNear(grid, o.x, o.y, starving ? 8 : 5); if (f >= 0 && softFruit(plantOf(grid, f))) bush = f; }   // o fruta caída al pie de un árbol
  const fungi = hungry ? fungiNear(grid, o.x, o.y, starving ? 8 : 6) : -1; if (fungi >= 0) bush = fungi;   // hongos a la vista: el curioso baja aunque arriba haya fruta, como los macacos
  const far = Math.hypot(o.x - T.x, o.y - T.y);
  const want = decide(o, tick, rng, {
    can: ['Eat', ...(bush >= 0 ? ['Forage'] : []), 'Rest', 'Groom', 'Social', 'Explore', ...(o.young ? ['Play'] : [])],
    food: fruit >= 0 ? 1 : EAT_TREE, alone: Math.min(1, far / 6), scale: { Eat: 0.3 + (fruit >= 0 ? 1.5 + mindOfC(o).curious * 0.4 : EAT_TREE) + (starving ? 0.3 : 0), Groom: 1.7 + mindOfC(o).social, ...(fungi >= 0 ? { Forage: 1.5 + mindOfC(o).curious * 0.9 } : {}) },
  });
  if (want === 'Eat' && fruit >= 0 && fruit !== treeHere(grid, o)) {     // va hasta el frutal, de rama en rama o caminando
    if (goTree(grid, o, fruit)) { o.frGo = fruit; return; }
    o.noT = fruit; o.noAt = tick + DAY;                                   // está del otro lado del agua
  }
  if (want === 'Eat') { o.s = 'eat'; o.t = 100 + Math.floor(rng() * 200); return; }
  if (want === 'Groom') {                                               // va a sentarse al lado de su compañero preferido
    const p = palOf(o, grid._monkeys ?? []);
    if (p && Math.hypot(p.x - o.x, p.y - o.y) < 1.6 && (p.s === 'tree' || p.s === 'eat')) { startGroom(o, p, tick); return; }
    if (p && (p.s === 'tree' || p.s === 'eat') && Math.hypot(p.x - o.x, p.y - o.y) < 7) { const t = treeNear(grid, rng, p.x, p.y - 0.6, 1); if (t >= 0 && goTree(grid, o, t)) return; }
  }
  if (want === 'Rest' || want === 'Groom') { o.s = 'tree'; o.t = 100 + Math.floor(rng() * 200); return; }
  if (want === 'Forage' && bush >= 0) {
    const bx = bush % grid.w + 0.3 + rng() * 0.4, by = ((bush / grid.w) | 0) + 0.7;
    if (climbDown(grid, o, bx, by)) { o.s = 'down'; o.tx = bx; o.ty = by; o.tz = 0; return; }   // baja y va hasta la mata (rodeando el agua)
  }
  let t = want === 'Explore' ? treeNear(grid, rng, o.x, o.y, 5) : want === 'Play' ? treeNear(grid, rng, o.x, o.y, 2) : treeNear(grid, rng, T.x, T.y, 3);
  if (t < 0) t = treeNear(grid, rng, T.x, T.y, 3);
  if (t < 0) { t = treeFar(grid, rng, o.x, o.y); if (t >= 0) { T.x = t % grid.w + 0.5; T.y = ((t / grid.w) | 0) + 0.5; T.hx = T.x; T.hy = T.y; } }   // se quemó o talaron su bosque: la tropa se muda
  if (t < 0 || !goTree(grid, o, t)) o.t = 60;
}
// Los hongos que asoman cerca, o -1.
function fungiNear(grid, x, y, r) {
  let best = -1, bd = r; for (const i of grid.plantList ?? []) { const d = Math.hypot(i % grid.w + 0.5 - x, ((i / grid.w) | 0) + 0.5 - y); if (d < bd && fungiAt(grid, i) >= 1) { bd = d; best = i; } }
  return best;
}
export function bushNear(grid, x, y, r) {
  const cx = Math.floor(x), cy = Math.floor(y);
  let best = -1, bd = r + 1;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const tx = cx + dx, ty = cy + dy; if (!grid.inside(tx, ty)) continue;
    const i = ty * grid.w + tx;
    if ((grid.berries[i] ?? 0) >= 1 && grid.terrainPassable(tx, ty)) { const d = Math.hypot(dx, dy); if (d < bd) { bd = d; best = i; } }
  }
  return best;
}

// Cada 10 ticks (desde critters.js): alarma cuando aparece un cazador cerca de la tropa.
export function monkeyReact(w, grid, rng, list, tick, env, closest, seen) {
  if (env.night) return;
  const cs = grid.critterState;
  for (const T of cs.troops ?? []) {
    if ((T.alarm ?? 0) > tick) continue;
    let hit = null;
    for (const c of list) {
      if (c.k !== 'monkey' || c.gone || c.troop !== T.id || c.mom) continue;
      const t = seen(c, c.z < 0.3 ? 4 : 2.5, o => o.kind === 'hunter' && !o.asleep && DANGER.has(o.id));   // el que lo vio (u oyó) avisa
      if (t) { hit = t.o; break; }
    }
    if (!hit) for (const j of list) {                                    // ¡un jaguar!
      if (j.k !== 'jaguar' || j.gone || j.young || j.s === 'rest' || j.s === 'eat') continue;
      if (list.some(c => c.k === 'monkey' && !c.gone && c.troop === T.id && Math.hypot(c.x - j.x, c.y - j.y) < (c.z < 0.3 ? 5 : 2.5) * fleeScale(c, tick) * whoK(c, j, tick) && notices(w, c, { x: j.x, y: j.y, noise: j.s === 'stalk' ? 0.8 : 2.5 }, Math.hypot(c.x - j.x, c.y - j.y), env.night))) { hit = j; break; }
    }
    if (!hit) continue;
    T.alarm = tick + 300;
    const hk = hit.id ?? hit.k ?? null;
    alertAnimals(w, tick, hit.x, hit.y, 10, hit.x, hit.y, hk, 'monkey');   // los gritos los oyen todos los animales del bosque
    for (const c of list) {
      if (c.k !== 'monkey' || c.gone || c.troop !== T.id || c.mom || Math.hypot(c.x - hit.x, c.y - hit.y) > 14) continue;
      if (c.dk) {                                                        // iba a tomar agua
        if (Math.hypot(c.dk.x - hit.x, c.dk.y - hit.y) < 10) c.dkBad = { x: hit.x, y: hit.y, until: tick + 1500 };   // el peligro está en esa orilla: la próxima vez va a otra
        if ((c.vw ?? 1) < 0.42 && Math.hypot(c.x - hit.x, c.y - hit.y) > 5) continue;   // con sed sigue hacia el agua, salvo que lo tenga encima
      }
      scared(c, hit.x, hit.y, tick, hk, 0.5);
      monkeyScare(grid, rng, c, hit);
    }
    say(grid, 'monkalarm' + T.id, tick, 500, hit.x, hit.y - 1.2, '¡Uh-uh-ah-ah! Los monos dan la alarma y suben a los árboles', '#f6e0a0');
  }
}

// Se escapa de un peligro: trepa al árbol más cercano que no quede para el lado del peligro.
export function monkeyScare(grid, rng, c, from) {
  if (c.mom) return;                                                     // la cría va con la madre
  const far = c.z > 0.3 ? [3] : [3, 7, 7, 14, 14, 24, 24, 24];              // en el suelo y sin árboles al lado, corre hasta el más cercano: antes seguía caminando como si nada
  for (const r of far) {
    const k = r > 3 ? r * 0.6 : 2, t = treeNear(grid, rng, c.x - Math.sign(from.x - c.x) * k, c.y - Math.sign(from.y - c.y) * k, r);
    if (t >= 0 && routeBranch(grid, c, t, 1.3)) { c.s = 'flee'; return; }   // desde el suelo, trepan por el tronco (y no se tiran al agua)
  }
  if (c.z <= 0.3) for (let k = 0; k < 6; k++) { const t = treeFar(grid, rng, c.x, c.y); if (t >= 0 && routeBranch(grid, c, t, 1.3)) { c.s = 'flee'; return; } }   // para ese lado no hay ninguno: al que sea
}

// Lo suyo, cada uno a su tiempo (ai/monkey-mind.js): la cría que se baja, con quién cría la mona, y el que se harta y se va.
const snapM = o => ({ e: o.e, mi: o.mi, gen: o.gen ?? 0 });
onBirth('monkey', (grid, rng, f, tick) => { const c = newMonkey(rng, f.troop, f.x, f.y, f.z + 0.28, { young: true, mom: f, born: tick, vf: 0.8, s: 'ride', par: [snapM(f), snapM(f.mate?.mi ? f.mate : f)] }); grid.critters.push(c); return c; },
  (grid, rng, f, tick, env) => { f.mate = null; env.news?.('Nació un monito: viaja colgado del lomo de su madre'); });
const tell = (grid, k) => { (grid.eth ??= {})[k] = (grid.eth[k] ?? 0) + 1; };
const LIFE = 60;
function lifeStep(grid, rng, o, T, tick, env) {
  const all = grid._monkeys ?? [], troop = all.filter(c => c.troop === o.troop);
  uidOf(o);
  if (o.mom) { if (weaned(o, tick)) { o.mom = null; o.young = false; o.s = 'tree'; o.t = 0; tell(grid, 'monoSeBaja'); } return; }
  if (o.young) { if (weaned(o, tick)) o.young = false; return; }         // huérfana que ya se las arregla
  if (o.preg) { if (tick - o.preg > DAY && !o.lab && o.s === 'tree') { o.preg = undefined; labor(o, tick); tell(grid, 'monaPare'); } return; }
  const y = (tick % YEAR) / YEAR;
  if ((o.s === 'tree' || o.s === 'eat') && canBreed(o, env.year, y, all.length / Math.max(1, monkeyRoom(grid)), tick) && !all.some(c => c.mom === o)) {
    const m = suitor(o, troop, tick, y); if (m) { o.mate = m; o.preg = tick; o.bredYear = env.year; tell(grid, 'monaElige'); return; }
  }
  if (!adult(o, tick) || o.mv || troop.length < 2 || !itches(o, troop, tick, LIFE) || (o.s !== 'tree' && o.s !== 'eat')) return;
  // Se va. Con él, los que se quieran ir también.
  const cs = grid.critterState, go = [o, ...troop.filter(c => c !== o && adult(c, tick) && joins(c, o))].slice(0, 6), mem = N => all.filter(c => c.troop === N.id);
  let N = newGroup(o, cs.troops ?? [], mem, TROOP_MAX), news = null;
  if (!N && go.length > 2 && go.some(c => c.sex === 'F') && go.some(c => c.sex === 'M')) {   // son varios: arman la suya
    const spot = ownWood(grid, rng, o, cs.troops ?? []); if (spot >= 0) { N = newTroop(cs, spot % grid.w + 0.5, ((spot / grid.w) | 0) + 0.5, rng); news = `Unos monos dejaron la Tropa ${T.name} y formaron la Tropa ${N.name} en otro bosque`; }
  }
  if (!N) { o.itch = 0.7; return; }                                       // no conoce otra tropa ni tiene con quién: por ahora se queda
  for (const c of go) { c.wasTroop = T.id; c.troop = N.id; c.itch = 0; c.roved = 1; c.newAt = tick; c.groom = null; for (const b of all) if (b.mom === c) b.troop = N.id; tell(grid, 'monoSeVa'); }
  env.news?.(news ?? (o.sex === 'M' ? `Un mono dejó la Tropa ${T.name}${go.length > 1 ? ' con los suyos' : ''} y se arrimó a la Tropa ${N.name}` : `Una mona dejó la Tropa ${T.name} y se arrimó a la Tropa ${N.name}`));
}
// Un monte sin dueño adonde se pueda llegar por tierra; primero, donde se acuerda de haber comido fruta.
function ownWood(grid, rng, o, troops) {
  const free = (x, y) => troops.every(t => Math.hypot(x - t.hx, y - t.hy) > 25), m = o.mem ? bestMemory(o, 'food', o.x, o.y, 60, 0) : null;
  for (let k = 0; k < 14; k++) {
    const a = rng() * 6.283, r = 26 + rng() * 34, x = k === 0 && m ? m.x : o.x + Math.cos(a) * r, y = k === 0 && m ? m.y : o.y + Math.sin(a) * r;
    if (!grid.inside(Math.floor(x), Math.floor(y)) || !free(x, y)) continue;
    const i = treeNear(grid, rng, x, y, 6); if (i < 0 || bedTrees(grid, i).length < 2) continue;
    if (groundVia(grid, o.x, trunkUnder(grid, o)?.[1] ?? o.y, i % grid.w + 0.5, ((i / grid.w) | 0) + 1.1, 9000)) return i;
  }
  return -1;
}
function newTroop(cs, x, y, rng) {
  const id = (cs.troopNext ??= 1); cs.troopNext++;
  const used = new Set((cs.troops ?? []).map(t => t.name));
  const name = NAMES.find(n => !used.has(n)) ?? `${id}`;
  const T = { id, name, x, y, hx: x, hy: y, t: 0, sleep: null };
  (cs.troops ??= []).push(T);
  return T;
}

// El mundo arranca con una tropa por cada bosque grande (también en partidas viejas).
export function initMonkeys(grid, rng, list, tick, env, cs) {
  const room = monkeyRoom(grid);
  if (room < 6) return;
  const nTroops = clamp(Math.floor(room / 14), 1, 3);
  const pts = forestSample(grid, rng, 2000), wild = i => +(grid.map.bio[i] === B.jungle);
  pts.sort((a, b) => wild(b) - wild(a));                                  // la primera tropa, en la selva si hay
  for (let k = 0; k < nTroops && pts.length; k++) {
    const i = pts.find(p => (cs.troops ?? []).every(o => Math.hypot(p % grid.w - o.hx, ((p / grid.w) | 0) - o.hy) > 25));
    if (i == null) break;
    const T = newTroop(cs, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, rng);
    const n = startFew(grid, 8, 5) + Math.floor(rng() * 4);
    for (let q = 0; q < n; q++) {
      const t = treeNear(grid, rng, T.x, T.y, 3); if (t < 0) continue;
      const m = newMonkey(rng, T.id, 0, 0, 0, { sex: q % 2 ? 'F' : 'M', born: tick - Math.floor((2 + rng() * 5) * YEAR) });
      [m.x, m.y, m.z] = branch(grid, t, m); m.tx = m.x; m.ty = m.y; m.tz = m.z;
      list.push(m);
    }
  }
}

export const MONKEY_DOING = { walk: 'caminando por el suelo hacia otro bosque', tree: 'sentado en una rama, mirando alrededor', eat: 'comiendo frutas y brotes en lo alto del árbol', jump: 'saltando de rama en rama', down: 'bajando del árbol', up: 'trepando a un árbol', forage: 'en el suelo, buscando bayas e insectos', flee: '¡subiendo a los árboles a los gritos!', sleep: 'durmiendo abrazado a los otros en una rama', bed: 'yendo a dormir con la tropa', ride: 'colgado del lomo de su madre' };
// Qué está haciendo, con la fruta que tiene en la mano o la que va a buscar.
export function monkeyDoing(c) {
  if (GOOD_NAMES[c.fr] && (c.s === 'eat' || c.s === 'forage')) return `comiendo ${GOOD_NAMES[c.fr]}${c.s === 'eat' ? ' arriba del árbol' : ' del suelo'}`;
  if (c.fr === 'leaf' && c.s === 'eat') return 'comiendo hojas y brotes en lo alto del árbol';
  if (c.fr === 'berries' && c.s === 'forage') return 'en el suelo, comiendo bayas';
  if (c.frGo != null && (c.s === 'walk' || c.s === 'jump' || c.s === 'up')) return 'yendo a buscar fruta madura';
  return MONKEY_DOING[c.s] ?? 'en los árboles';
}
export function monkeyInfo(grid, c) {
  const T = troopOf(grid.critterState ?? {}, c.troop), n = onesOf(grid, 'monkey').filter(m => m.k === 'monkey' && !m.gone && m.troop === c.troop).length;
  const name = c.young ? 'Monito' : c.sex === 'F' ? 'Mona' : 'Mono';
  return `<strong>${name}</strong>${T ? `Tropa ${T.name} · ${n} monos` : 'En el bosque'} · ${monkeyDoing(c)} · Viven en tropa en el bosque: comen bananas, manzanas, cerezas, naranjas, brotes, bayas y hongos, y en el suelo grillos, saltamontes y orugas. Si ven un zorro, un lobo, una serpiente o un oso, gritan y suben todos a los árboles. Las águilas cazan a los chicos. Cada mona tiene una cría por año, que lleva en el lomo`;
}
