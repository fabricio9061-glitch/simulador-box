// Jaguar: el gran felino del bosque. Vive solo, cada uno en su zona. De día descansa estirado en una rama; al
// atardecer, de noche y temprano a la mañana sale a cazar: acecha despacio y salta encima de la presa. Caza monos (en el
// suelo, o dormidos en los árboles, porque trepa), ciervos, jabalíes, conejos y tortugas que salen a la playa. Lo que deja
// lo aprovechan los buitres. Los monos lo ven y dan la alarma. La hembra tiene una o dos crías por año, si
// comió bien y hay un macho en la isla; las crías la siguen casi un año.
import { canMilk, milk } from './reserves.js';
import { spares } from '../ai/kith.js';
import { edge } from './mettle.js?v=946';
import { hooks } from './mad.js';
import { onesOf } from './kinds.js';
import { being } from './being.js';
import { tagAlong } from '../ai/tag-along.js';
import { homeward, dislike } from './habitat.js';
import { mindOfC, dozing } from './critter-mind.js';
import { bedC } from '../ai/sleep.js';
import { lineDry, groundVia } from './ground-path.js';
import { mouthTo, meatAt } from './bite.js';
import { crackOdds, hide } from './tortoises.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { mothering, pupStep, cradle, expect, nurseryText } from './nursery.js';
import { SPECIES } from '../data/species.js';
import { ONLY_YOUNG } from '../data/prey-age.js';
import { lifeStage } from '../entities/spawn.js';
import { preyIn } from '../data/foodweb.js';
import { taste, ate, mealFrac } from '../ai/diet.js';
import { YEAR } from '../core/calendar.js?v=946';
import { hash } from '../core/rng.js';
import { floatText, burst } from '../core/fx.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import { B, isWood } from './biomes.js';
import { clamp, waterBeside } from './critters.js';
import { catTree, treeUnder, startClimb, startDown, climbStep, climbing, letGo, LIMB_Z } from './cat-climb.js';
import { clawWant, clawMark, readClaws, tally } from '../ai/wild-ethology.js';
import { die, attacked } from './critter-mind.js';
import { treeJitter } from './insects.js';
import { hidden, guarded } from '../ai/senses.js';
import { noteDanger } from './danger.js';
import { armedOf, strikeBack } from './armed.js';
import { findPath } from '../ai/pathfinding.js';
import { letsGo } from '../ai/growing.js';
import { inHeat, dayHunger, famished, restless, roars, heardBy, pull, wants, weighs, answer, CARRY } from '../ai/jaguar-mind.js';
import { decide, foodMemory } from '../ai/critter-brain.js';
import { learnHunt, huntSkill } from '../ai/learning.js';
import { leapAt, leapOdds, leapOver, noticed } from '../ai/craft-small.js';
import { RISKY_HUNGER, fightBack, shunned, fearCost, passedBy } from '../ai/fight.js';
import { blockedFrom } from '../ai/spoils.js';
import { remember } from '../ai/mind.js';
import { rivalOf, bond } from '../ai/relations.js';
import { FEET } from './solid.js';
import { startDuel, duelStep } from './jaguar-duel.js?v=946';
import { scentTrail, nextScent, NOSE } from '../ai/smell.js';
import { claim, myKill, biteC, cover, killText } from '../ai/larder.js';
import { holdsC, newSeek, seekText, spot, whereNow } from '../ai/seek.js';

const DAY = TICKS_PER_DAY;
const ODDS = { gorilla: 0.12, dog: 0.3, cat: 0.25, ratel: 0.12, otter: 0.3, aardvark: 0.35, elephant: 0.1, anteater: 0.35, caiman: 0.3, fox: 0.35, person: 0.3, monkey: 0.3, sleeping: 0.2, sloth: 0.55, hanging: 0.35, parrot: 0.25, toucan: 0.25, turtle: 0.6, tortoise: 0.3, deer: 0.3, boar: 0.25, pig: 0.4, cerdoli: 0.3, rabbit: 0.5 };
const NAME = { gorilla: 'una cría de gorila', dog: 'un perro', cat: 'un gato', ratel: 'un tejón de la miel', otter: 'una nutria', aardvark: 'un cerdo hormiguero', monkey: 'un mono', sleeping: 'un mono dormido en un árbol', sloth: 'un perezoso que había bajado del árbol', hanging: 'un perezoso colgado de un árbol', parrot: 'un loro', toucan: 'un tucán', turtle: 'una tortuga marina en la playa', tortoise: 'una tortuga de tierra: le quebró el caparazón con los dientes', deer: 'un ciervo', elephant: 'una cría de elefante', boar: 'un jabalí', pig: 'un cerdo', cerdoli: 'un cerdolí', rabbit: 'un conejo', carrion: 'carroña', person: 'a una persona', anteater: 'un oso hormiguero', caiman: 'un cocodrilo en la orilla', fox: 'un zorro' };
const ECS_PREY = new Set(preyIn('jaguar', Object.keys(SPECIES)).filter(b => b !== 'human'));   // de la cadena alimentaria (foodweb.js)

function move3(c, tx, ty, tz, v) {
  const dx = tx - c.x, dy = ty - c.y, dz = tz - c.z, d = Math.hypot(dx, dy, dz);
  if (d <= v) { c.x = tx; c.y = ty; c.z = tz; return true; }
  c.x += dx / d * v; c.y += dy / d * v; c.z += dz / d * v;
  if (Math.abs(dx) > 0.01) c.face = dx > 0 ? 1 : -1;
  return false;
}
function say(grid, key, tick, wait, x, y, text, color = '#f6d890') {
  const cs = grid.critterState, at = cs.said[key] ?? -1e9;
  if (tick < at) return;
  cs.said[key] = tick + wait;
  floatText(x, y, text, color);
}
function treeNear(grid, rng, x, y, r) {
  for (let k = 0; k < 30; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r);
    if (ty >= 3 && grid.inside(tx, ty) && catTree(grid, ty * grid.w + tx)) return ty * grid.w + tx;
  }
  return -1;
}
// Un árbol para echarse, cerca de (x, y): prefiere uno con el tronco despejado (sin otros árboles pegados adelante) y a mano.
function restTree(grid, rng, x, y, r) {
  let best = -1, bs = 1e9;
  for (let k = 0; k < 60; k++) {
    const tx = Math.floor(x + (rng() - 0.5) * 2 * r), ty = Math.floor(y + (rng() - 0.5) * 2 * r), i = ty * grid.w + tx;
    if (ty < 3 || !grid.inside(tx, ty) || !catTree(grid, i)) continue;
    let s = Math.hypot(tx + 0.5 - x, ty + 1 - y);
    for (let dy = 1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) if (grid.inside(tx + dx, ty + dy) && grid.tree[i + dy * grid.w + dx]) s += dx ? 2 : 4;
    if (s < bs) { bs = s; best = i; }
  }
  return best;
}
// El cerezal es más ralo que el bosque: cada árbol suyo cuenta un poco más, así da el mismo lugar por casilla.
export const jaguarRoom = grid => { let n = 0; const { bio } = grid.map; for (let i = 0; i < bio.length; i += 7) if (isWood(bio[i]) && grid.tree[i]) n += bio[i] === B.cherry ? 1.35 : 1; return clamp(Math.floor(n * 7 / 550), 0, 4); };
export function newJaguar(rng, x, y, extra = {}) {
  return being({ k: 'jaguar', x, y, z: 0, s: 'walk', t: 0, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex: rng() < 0.5 ? 'M' : 'F', tx: x, ty: y, tz: 0, hx: x, hy: y, ...extra });
}

// La presa grande la arrastra hasta lo tupido del monte (al pie de un árbol cercano) antes de comer: ahí no la ven los buitres.
function hideKill(w, grid, rng, o, c) {
  o.dragged = true;
  const t = treeNear(grid, rng, o.x, o.y, 7);
  if (t < 0) return false;
  const tx = t % grid.w + 0.5, ty = Math.floor(t / grid.w) + 1.2;
  if (Math.hypot(tx - o.x, ty - o.y) < 1.5 || !grid.inside(Math.floor(tx), Math.floor(ty)) || !grid.terrainPassable(Math.floor(tx), Math.floor(ty))) { cover(c, 'leaves', 0); c.hid = 0.6; return false; }
  o.tx = tx; o.ty = ty; o.dt = 700; o.s = 'drag'; o.face = tx >= o.x ? 1 : -1;
  return true;
}
// Arriba del árbol (no llega de un salto: trepa por el tronco) o en el suelo, es el mismo animal.
const UP = { sleeping: 'monkey', hanging: 'sloth' }, asSpecies = kind => UP[kind] ?? kind;
// A las presas a las que no hay por dónde llegar (del otro lado del agua o de un barranco) las deja por un rato: antes se le iban los días
// yendo siempre hacia la misma. noWay: de cada jaguar, cuáles y hasta cuándo.
const noWay = new WeakMap(), WAIT = TICKS_PER_DAY / 4;
const skipped = (o, key, tick) => (noWay.get(o)?.get(key) ?? 0) > tick;
function giveUp(o, p, tick) {
  const M = noWay.get(o) ?? new Map(); noWay.set(o, M);
  for (const [k, until] of M) if (until <= tick) M.delete(k);
  M.set(p.c ?? p.e, tick + WAIT); o.prey = null; o.s = 'walk'; o.t = 0;
}
// Algo le corta el paso: busca por dónde rodear. p.via: los puntos por los que tiene que pasar. Devuelve false si no hay camino, o queda lejísimos.
function goRound(grid, o, p, x, y) {
  const via = groundVia(grid, o.x, o.y, x, y, 2500, o);
  if (!via?.length) return false;
  let len = 0, a = o.x, b = o.y; for (const [vx, vy] of [...via, [x, y]]) { len += Math.hypot(vx - a, vy - b); a = vx; b = vy; }
  if (len > 45) return false;
  p.via = via; o.t = Math.max(o.t, 400 + Math.ceil(len / 0.03)); return true;
}
const FAMILY = new Set(['elephant', 'gorilla']);
const parched = o => (o.vw ?? 1) < 0.3;
// ¿Alguno de sus cachorros tiene hambre? Entonces caza aunque ella no la tenga, y no deja la presa hasta que coman.
const cubsHungry = (grid, o, below) => o.sex === 'F' && !o.young && onesOf(grid, 'jaguar').some(c => c.k === 'jaguar' && c.mom === o && !c.gone && (c.vf ?? 1) < below);
// ¿Sabe que está ahí? Lo ve (de lejos, si no hay nada en el medio), lo oye o lo tiene pegado.
const finds = (w, o, c, e, q, night) => { const d = Math.hypot(q.x - o.x, q.y - o.y); return holdsC(w, o, c, e, q.x, q.y, d, night, 30); };
// ¿Qué hay para cazar cerca? (lo más cercano, entre monos, tortugas en la playa y animales del monte)
function findPrey(w, grid, o, tick, env) {
  const dark = env.night;
  let best = null, bd = (o.vf ?? 1) < 0.4 ? 30 : 16;                  // con mucha hambre busca más lejos
  for (const c of grid.critters) {
    if (c.gone || c.mom) continue;
    let kind = null;
    if (c.k === 'monkey') kind = c.z < 0.3 ? 'monkey' : c.s === 'sleep' ? 'sleeping' : null;
    else if (c.k === 'sloth') kind = c.z < 0.3 ? 'sloth' : c.s !== 'move' && Math.hypot(c.x - o.x, c.y - o.y) < ((o.vf ?? 1) < 0.4 ? 5 : 1.6) ? 'hanging' : null;   // arriba, quieto y verde: solo lo ve de cerca
    else if ((c.k === 'parrot' || c.k === 'toucan') && c.z < 0.3 && c.s !== 'fly') kind = c.k;
    else if (c.k === 'turtle' && !c.young && (c.s === 'crawl' || c.s === 'dig' || c.s === 'back' || c.s === 'bask')) kind = 'turtle';
    else if (c.k === 'tortoise' && c.s !== 'hib' && c.s !== 'carried' && c.s !== 'fall' && (c.sz ?? 1) > 0.45) kind = 'tortoise';   // tiene la mordida más fuerte de los gatos: quiebra el caparazón
    else if (c.k === 'anteater' && !c.young && !c.mom && (c.z ?? 0) < 0.2) kind = 'anteater';   // se defiende con las garras: cuesta
    else if (c.k === 'caiman' && (c.s === 'bask' || c.s === 'nest' || c.s === 'trek' || c.s === 'climb')) kind = 'caiman';   // en la orilla, tomando sol: el jaguar lo muerde en la nuca
    if (!kind) continue;
    if (skipped(o, c, tick) || spares(o, c.e, tick, (o.vf ?? 1) < 0.15)) continue;   // a esa la deja: lo lastimó, o lo ayudó (ai/kith.js)
    const fk = asSpecies(kind);
    if (Math.hypot(c.x - o.x, c.y - o.y) > 31 || !finds(w, o, c, null, c, dark)) continue;   // tapado por los árboles o una piedra, y callado: no sabe que está
    if (shunned(o, fk, tick, (o.vf ?? 1) < 0.15)) { passedBy(o, fk, tick); continue; }   // lo lastimó uno de esos: por ahora no lo busca
    const d = fearCost(o, fk, tick) * Math.hypot(c.x - o.x, c.y - o.y) * (1.3 - huntSkill(o, kind, ODDS[kind])) * (kind === 'anteater' || kind === 'caiman' ? 1.8 : kind === 'tortoise' ? 1.5 : 1) / Math.max(0.05, taste(o, fk));   // presas peligrosas: solo si se le cruzan; y cada uno tiene sus gustos   // prefiere lo que mejor le sale (a los monos, al principio, les cuesta)
    if (d < bd) { bd = d; best = { c, kind }; }
  }
  if (w) for (const e of w.query('Species', 'Position', 'Health')) {
    const id = w.get(e, 'Species').id;
    if (!ECS_PREY.has(id) || (ONLY_YOUNG.jaguar?.[id] && lifeStage(w, e) !== 'young') || w.has(e, 'Livestock') || w.has(e, 'Carcass') || w.get(e, 'Brain')?.inDen || hidden(w, e, tick) || skipped(o, e, tick) || spares(o, e, tick, (o.vf ?? 1) < 0.15)) continue;
    if (FAMILY.has(id) && (o.vf ?? 1) > RISKY_HUNGER) continue;           // la manada entera la defiende: solo con mucha hambre
    if (shunned(o, id, tick, (o.vf ?? 1) < 0.15)) { passedBy(o, id, tick); continue; }
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - o.x, p.y - o.y); if (d > 31 || !finds(w, o, null, e, p, dark)) continue;
    const dd = d * fearCost(o, id, tick) * (1.3 - huntSkill(o, id, ODDS[id])) * (id === 'fox' ? 1.8 : 1) / Math.max(0.05, taste(o, id));   // al zorro lo caza si se le cruza, no lo busca
    if (dd < bd * 0.9) { bd = dd; best = { e, kind: id }; }                // prefiere la carne grande si está igual de cerca
  }
  // Una persona: casi nunca. Solo con mucha hambre (más si es madre con cría), a alguien solo, lejos de las casas y mejor de
  // noche. Si ya le fue mal con la gente (lo corrieron, lo lastimaron), aprende a no meterse.
  const starving = (o.vf ?? 1) < (o.cubs ? 0.35 : 0.25), night = env.hour >= 19 || env.hour < 6;
  if (w && starving && !o.young && huntSkill(o, 'person', ODDS.person) > 0.15 && hash(o.uid ?? o.e ?? 1, Math.floor(tick / TICKS_PER_DAY), 91) < (night ? 0.6 : 0.25))
    for (const e of w.query('Person', 'Position', 'Health')) {
      const p = w.get(e, 'Position'), d = Math.hypot(p.x - o.x, p.y - o.y);
      if (d > 14 || grid.built?.[Math.floor(p.y) * grid.w + Math.floor(p.x)] || guarded(w, e) || nearHouses(w, p, (o.vf ?? 1) < 0.12 ? 3 : 7)) continue;
      if (armedOf(w, e) >= 1 && (o.vf ?? 1) > 0.08) continue;                // a un soldado armado no se le anima (salvo muerto de hambre)   // adentro de una casa, acompañado o pegado al pueblo: no
      const dd = d * (night ? 1 : 1.4) * (w.has(e, 'Soldier') ? 2 : 1);
      if (dd < bd) { bd = dd; best = { e, kind: 'person' }; }
    }
  if (w && (o.vf ?? 1) < 0.45) for (const e of w.query('Carcass', 'Position')) {   // con hambre no le hace asco a la carroña
    if (w.get(e, 'Carcass').meat <= 4 || blockedFrom(o, e, tick) || skipped(o, e, tick)) continue;   // (se la dejó a otro: ai/spoils.js)
    const p = w.get(e, 'Position'), d = Math.hypot(p.x - o.x, p.y - o.y) * 0.8;
    if (d < bd) { bd = d; best = { e, kind: 'carrion' }; }
  }
  return best;
}
function nearHouses(w, p, r) {
  for (const e of w.query('Structure', 'Position')) { const q = w.get(e, 'Position'); if (Math.abs(q.x - p.x) < r && Math.abs(q.y - p.y) < r) return true; }
  return false;
}
// El ataque a una persona: grita, los que están cerca se alertan, la aldea recuerda el lugar. El que se salvó corre a casa.
function cry(w, grid, e, o, tick, hurt) {
  const p = w.get(e, 'Position');
  noteDanger(grid, Math.floor(o.x), Math.floor(o.y), 'jaguar', tick, hurt);
  floatText(p.x, p.y - 1, hurt ? '¡Auxilio, un jaguar!' : '¡Un jaguar!', '#ff8a7a');
  for (const q of w.query('Person', 'Brain', 'Position')) {
    const r = w.get(q, 'Position'); if (Math.hypot(r.x - p.x, r.y - p.y) > 12) continue;
    const b = w.get(q, 'Brain'); b.alertUntil = tick + 250; b.alertAt = [Math.floor(o.x), Math.floor(o.y)];
    remember(b, 'danger', Math.floor(o.x), Math.floor(o.y), tick, hurt ? 1 : 0.7, 'jaguar');
  }
}
function runHome(w, grid, e) {
  const st = w.get(e, 'Home')?.storage, q = st != null ? w.get(st, 'Position') : null, p = w.get(e, 'Position'), m = w.get(e, 'Mover');
  if (!q || !m) return;
  const path = findPath(grid, Math.floor(p.x), Math.floor(p.y), Math.floor(q.x), Math.floor(q.y), { adjacent: true, maxNodes: 2500 });
  if (path) { m.path = path; m.run = true; }
}
const preyPos = (w, p) => p.c ? [p.c.x, p.c.y, p.c.z] : (() => { const q = w?.get(p.e, 'Position'); return q ? [q.x, q.y, 0] : null; })();
const preyGone = (w, p) => p.c ? p.c.gone : p.kind === 'carrion' ? !w?.has(p.e, 'Carcass') || w.get(p.e, 'Carcass').meat <= 1 : !w?.has(p.e, 'Health') || w.has(p.e, 'Carcass');

// La cría no va pegada a la madre como un carrito: tiene su propio ritmo. Se queda atrás oliendo algo, se distrae,
// y cuando la ve lejos trota (o corre) para alcanzarla y frena al llegar. Si la madre acecha, se queda quieta y agachada
// donde la dejó; si la madre descansa o come, juega alrededor (corretea, se agazapa, salta) y al rato se echa a su lado.
function wetSpot(grid, rng, m) {                                          // un lugar de la orilla cerca de la madre
  for (let k = 0; k < 14; k++) { const x = m.x + (rng() - 0.5) * 8, y = m.y + (rng() - 0.5) * 8; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y)) && waterBeside(grid, x, y)) return [x, y]; }
  return null;
}
function splashStart(grid, o, tick) {                                     // llegó a la orilla: a chapotear
  if (!o.wetGo) return false;
  o.wetGo = false; o.goal = null;
  if (!waterBeside(grid, o.x, o.y)) return false;
  o.wetPlay = tick + 200; o.cool = 200; o.s = 'play'; tally(grid, 'cachorroAgua');
  return true;
}
function cubStep(grid, rng, o, m, tick) {
  const d = Math.hypot(m.x - o.x, m.y - o.y);
  if (tick % 200 === 0 && tick - (o.born ?? tick) < YEAR * 0.5 && d < 2 && Math.abs(m.z - o.z) < 0.9 && (o.vf ?? 1) < 0.8 && canMilk(m, 0.25)) { fed(o, 0.05); milk(m, 0.006); }   // mama hasta los cinco o seis meses, aunque ya coma carne
  const side = o.side ?? (o.side = rng() < 0.5 ? 1 : -1);
  const go = (tx, ty, tz, v) => {
    const fx = o.x + Math.sign(tx - o.x) * 0.3, fy = o.y + Math.sign(ty - o.y) * 0.3;
    if (tz < 0.1 && !grid.terrainPassable(Math.floor(fx), Math.floor(fy))) { o.x = tx; o.y = ty; o.z = tz; return true; }   // por donde pasó la madre
    return move3(o, tx, ty, tz, v);
  };
  o.cool = Math.max(0, (o.cool ?? 0) - 1);
  const up = m.z > 0.3 && m.ct != null && (m.s === 'rest' || m.s === 'eat');   // la madre, echada en su rama
  if (climbing(o)) {                                                    // trepando o bajando por su cuenta, a su ritmo
    if (!up && o.cp === 'go') { letGo(o); return; }
    const r = climbStep(grid, o, 0.028);
    if (r) { o.s = r === 'up' ? 'rest' : 'play'; o.cool = 30; }
    return;
  }
  if (o.ct != null && o.z > 0.3) { if (up && m.ct === o.ct) o.s = 'rest'; else startDown(grid, o); return; }   // echado en su rama, hasta que la madre baja
  if (m.s === 'stalk' || m.s === 'pounce') {                            // la madre caza: quieta y escondida, salvo que la pierda de vista
    if (d > 9) { go(m.x, m.y, 0, 0.03); o.s = 'walk'; } else o.s = 'hide';
    o.goal = null; return;
  }
  if (m.z > 0.3 || (climbing(m) && m.cp !== 'go')) {                    // la madre en el árbol: sube uno a la rama de abajo, del otro lado; el resto la espera al pie
    o.goal = null;
    const taken = onesOf(grid, 'jaguar').some(c => c !== o && c.k === 'jaguar' && c.mom === m && !c.gone && c.ct === m.ct && c.ct != null);
    if (up && !taken && o.cool === 0 && d < 5 && o.z < 0.05) { if (startClimb(grid, o, m.ct, LIMB_Z * 0.62, -(m.cf ?? 1))) return; o.cool = 300; }
    if (o.z < 0.05) { if (go(m.x - 0.7 * side, m.y + 0.25, 0, 0.022)) o.s = up ? 'rest' : 'play'; else o.s = 'walk'; return; }
  }
  if (o.z > 0.05) { go(o.x, o.y + 0.1, 0, 0.018); o.s = 'down'; return; }
  if (o.wetPlay > tick && d < 4.5) {                                    // chapoteando en la orilla
    o.s = 'play';
    if (tick % 25 === 0) { const q = waterBeside(grid, o.x, o.y); if (q) { burst((o.x + q[0]) / 2, (o.y + q[1]) / 2, 'splash'); o.face = q[0] >= o.x ? 1 : -1; } }
    return;
  }
  const still = m.s === 'rest' || m.s === 'eat';
  if (still) {                                                          // juega alrededor y vuelve; con sueño se echa al lado
    const w = grid._w, car = m.s === 'eat' && m.meal != null ? w?.get(m.meal, 'Carcass') : null;
    if (car && car.meat > 0.3 && (o.vf ?? 1) < 0.98) {                  // come de la presa de la madre, del otro lado o al lado de ella
      const f = meatAt(w, m.meal);
      if (mouthTo(o, { ...f, y: f.y + 0.1 * side + 0.08 }, 0.03)) { o.s = 'eat'; if (tick % 12 === 0) biteC(o, car, 0.05); } else o.s = 'walk';
      return;
    }
    if (m.s === 'eat') { go(m.x - 0.6 * side, m.y + 0.2, 0, 0.03); o.s = 'walk'; return; }
    if (o.goal) {
      if (go(o.goal[0], o.goal[1], 0, o.goal[2]) || --o.goal[3] <= 0) { if (splashStart(grid, o, tick)) return; o.goal = null; o.cool = 40 + Math.floor(rng() * 120); o.s = o.lie ? 'rest' : 'play'; }
      else o.s = 'walk';
      return;
    }
    if (o.cool > 0) return;
    if ((o.ve ?? 1) < 0.5 || rng() < 0.35) { o.goal = [m.x - 0.55 * side, m.y + 0.18, 0.014, 300]; o.cool = 400 + Math.floor(rng() * 600); o.s = 'walk'; o.lie = true; return; }
    o.lie = false;
    const a = rng() * Math.PI * 2, r = 0.8 + rng() * 1.4;
    const gx = m.x + Math.cos(a) * r, gy = m.y + Math.sin(a) * r * 0.7;
    const wet = rng() < 0.6 ? wetSpot(grid, rng, m) : null;               // si hay agua cerca, a la orilla: les encanta
    if (wet) { o.goal = [wet[0], wet[1], 0.03, 300]; o.wetGo = true; return; }
    if (grid.terrainPassable(Math.floor(gx), Math.floor(gy))) o.goal = [gx, gy, rng() < 0.4 ? 0.05 : 0.02, 200];
    return;
  }
  if (o.lie && o.s === 'rest' && o.cool > 0 && d < 1.5) return;          // se despereza un momento antes de seguirla
  o.lie = false;
  // la madre camina: va por donde ella pisó, a su propio paso (ai/tag-along.js)
  const T = tagAlong(o, m, tick, rng, 0.016, { max: 0.07 });
  if (o.goal) {                                                         // algo le llamó la atención: va a olerlo
    if (d > 4.5 || go(o.goal[0], o.goal[1], 0, o.wetGo ? 0.03 : 0.016) || --o.goal[3] <= 0) { if (splashStart(grid, o, tick)) return; o.goal = null; o.sniff = 40 + Math.floor(rng() * 80); }
    o.s = 'walk'; return;
  }
  if (o.sniff > 0) { o.sniff--; o.s = 'play'; if (d < 3.6) return; o.sniff = 0; }
  if (d < 2.2 && rng() < 0.0035) {                                     // se distrae: se para a oler, o se desvía a ver algo
    const wet = rng() < 0.6 ? wetSpot(grid, rng, m) : null;
    if (wet) { o.goal = [wet[0], wet[1], 0, 200]; o.wetGo = true; } else if (rng() < 0.6) o.sniff = 50 + Math.floor(rng() * 110);
    else { const a = rng() * Math.PI * 2; o.goal = [o.x + Math.cos(a) * 0.8, o.y + Math.sin(a) * 0.5, 0, 140]; }
    return;
  }
  if (!T.go) { o.s = 'play'; if (rng() < 0.004 && d < 2) { const a = rng() * Math.PI * 2; o.goal = [o.x + Math.cos(a) * 0.9, o.y + Math.sin(a) * 0.6, 0, 120]; } return; }
  go(T.tx, T.ty, 0, T.v); o.s = 'walk';
}

export function jaguarStep(w, grid, rng, o, tick, env) {
  if (o.young && o.mom) {                                                // la cría sigue a la madre a todos lados
    const m = o.mom;
    if (m.gone) { o.mom = null; if (tick - (o.born ?? tick) < YEAR * 0.5) { die(o, 'huérfano'); return; } o.young = false; }
    else if (pupStep(grid, o, m, tick)) return;
    else { cubStep(grid, rng, o, m, tick); return; }
  }
  if (o.clash && duelStep(w, grid, rng, o, tick, (win, lose) => partWays(win, lose, tick))) return;   // midiéndose con otro macho (jaguar-duel.js)
  if (climbing(o)) {                                                     // trepando o bajando, agarrado al tronco (cat-climb.js)
    const hunt = UP[o.prey?.kind] ? o.prey.c : null;
    if (hunt && o.s === 'climb' && (hunt.gone || hunt.s !== 'sleep')) { o.prey = null; if (o.cp === 'go' || o.cp === 'set') letGo(o), o.s = 'walk', o.t = 0; else startDown(grid, o); return; }   // el mono se despertó y se fue
    const r = climbStep(grid, o);
    if (r === 'up') { if (hunt) { o.s = 'pounce'; o.t = 40; } else { o.s = 'rest'; o.t = 200 + Math.floor(rng() * 300); } }
    else if (r === 'ground') { o.s = 'walk'; o.t = 0; o.prey = null; o.tx = o.x; o.ty = o.y; }
    return;
  }
  if (o.z > 0.3 && o.s === 'walk') { startDown(grid, o); return; }       // terminó lo que hacía arriba: baja por el tronco
  if (o.s === 'rest' && o.z > 0.3 && o.ct != null && !catTree(grid, o.ct)) { startDown(grid, o); return; }   // le talaron el árbol
  if (o.s === 'rest' && o.z < 0.3 && o.ct != null) { letGo(o); o.s = 'walk'; o.t = 0; return; }   // el fuego lo hizo bajar
  if (o.s === 'climb' || o.s === 'down') { startDown(grid, o); return; }   // (de una partida vieja, a mitad de camino)
  if ((o.s === 'walk' || o.s === 'rest') && o.z < 0.3 && mothering(grid, rng, o, tick, 0.02, 0.02, () => bear(grid, rng, o, tick))) return;
  if (o.bolt > tick) {                                                     // malherido o corrido: se escapa a toda velocidad, sin pensar en otra cosa
    const nx = o.x + Math.sign(o.tx - o.x) * 0.6, ny = o.y + Math.sign(o.ty - o.y) * 0.6;
    if (o.s !== 'walk' || o.z > 0.3 || !grid.terrainPassable(Math.floor(nx), Math.floor(ny)) || move3(o, o.tx, o.ty, 0, 0.1)) o.bolt = 0; else return;
  }
  const active = env.hour >= 17 || env.hour < 8 || (o.vf ?? 1) < dayHunger(o) || restless(o, tick);   // con hambre caza también de día, y tras un rugido no se echa a dormir
  switch (o.s) {
    case 'eat': {                                                        // come de a bocados hasta llenarse
      const c = o.meal != null ? w?.get(o.meal, 'Carcass') : null;
      if (o.grip > tick) return;   // no la suelta: aprieta hasta que deja de moverse
      if (c && !o.dragged && o.ate !== 'person' && o.ate !== 'carrion' && hideKill(w, grid, rng, o, c)) return;   // primero la arrastra a un lugar tapado
      if (c && o.z < 0.3 && !mouthTo(o, meatAt(w, o.meal), 0.03, (x, y) => grid.terrainPassable(Math.floor(x), Math.floor(y)))) { if (--o.t <= 0 || parched(o)) { o.meal = null; o.s = 'walk'; o.t = 0; } return; }   // el hocico en la presa (si no llega, no se queda para siempre)
      if (c && o.t % 12 === 0) biteC(o, c, 0.15);
      if (--o.t > 0 && !(parched(o) && o.z < 0.3) && (!c || (c.meat > 0.3 && ((o.vf ?? 1) < 0.98 || cubsHungry(grid, o, 0.9))))) return;
      if (c && c.meat > 2) { claim(w, o.meal, o, o.e, 'jaguar', tick); o.hx = o.x; o.hy = o.y; }   // lo que sobra es suyo: se queda por la zona y vuelve
      o.meal = null; o.dragged = false; o.s = 'walk'; o.t = 0;
      if (o.z > 0.3) startDown(grid, o);                                 // comió en la rama (un mono): baja por el tronco
      return;
    }
    case 'drag': {                                                       // la arrastra con los dientes hasta el monte
      const c = o.meal != null ? w?.get(o.meal, 'Carcass') : null, q = c ? w.get(o.meal, 'Position') : null;
      if (!c || !q) { o.s = 'walk'; o.meal = null; o.t = 0; return; }
      const done = move3(o, o.tx, o.ty, 0, 0.012) || --o.dt <= 0;
      q.x = o.x - (o.face ?? 1) * 0.55; q.y = o.y + 0.05; q.face = -(o.face ?? 1);
      if (tick % 6 === 0 && rng() < 0.3) burst(q.x, q.y, 'dust');
      if (!done) return;
      o.dragged = true; cover(c, 'leaves', tick); c.hid = 0.7;           // entre las matas: los buitres no la ven desde arriba
      o.s = 'eat'; o.t = Math.max(o.t, 250); return;
    }
    case 'rest':                                                         // estirado en una rama
      if ((active && --o.t <= 0 && (!dozing(o) || famished(o))) || parched(o)) {   // dormido no se levanta hasta que se le pasa el sueño; con mucha sed baja a tomar, aunque sea de día
        if (o.z > 0.3) startDown(grid, o); else { o.s = 'walk'; o.t = 0; o.want = null; }
      }
      return;
    case 'rake': {                                                       // parado contra el tronco, lo rasguña
      if (!grid.tree[o.rk]) { o.s = 'walk'; o.t = 0; return; }
      if (o.t > 150) { if (move3(o, o.tx, o.ty, 0, 0.02)) { o.t = 150; o.face = o.rk % grid.w + 0.5 > o.x ? 1 : -1; } else o.t--; return; }
      if (o.t % 30 === 0) burst(o.x + (o.face ?? 1) * 0.45, o.y - 0.5, 'dust');
      if (--o.t <= 0) { clawMark(grid, o, o.rk, tick, treeJitter(o.rk % grid.w, (o.rk / grid.w) | 0)); o.s = 'walk'; o.t = 0; }
      return;
    }
    case 'stalk': case 'pounce': {
      const p = o.prey;
      if (!p || preyGone(w, p)) { o.prey = null; o.s = 'walk'; o.t = 0; return; }
      const pos = preyPos(w, p); if (!pos) { o.prey = null; o.s = 'walk'; return; }
      let d = Math.hypot(pos[0] - o.x, pos[1] - o.y);
      if (o.s === 'stalk' && p.kind !== 'carrion' && d >= 2.6) {             // ¿todavía la ve o la oye? Si algo se la tapó, va a donde la vio y la busca (ai/seek.js)
        const S = (p.S ??= newSeek(pos[0], pos[1], tick));
        if (tick % 4 === 0 && holdsC(w, o, p.c, p.e, pos[0], pos[1], d, env.night, 18)) { if (!S.on) p.via = null; spot(S, pos[0], pos[1], tick); }
        else if (!S.on || tick % 4 === 0) {
          if (S.on) p.via = null;
          if (!whereNow(grid, S, o, p.c ? p.c.e : p.e, 'jaguar', tick, rng, mindOfC(o).bold, (x, y) => grid.terrainPassable(Math.floor(x), Math.floor(y)))) { learnHunt(o, p.kind, false); o.prey = null; o.s = 'walk'; o.t = 0; return; }
          if (S.moved) { S.moved = false; p.via = null; if ((p.more ?? 0) < 500) { p.more = (p.more ?? 0) + 60; o.t += 60; } }
          pos[0] = S.gx; pos[1] = S.gy; pos[2] = 0;
          if (d > 34 || --o.t <= 0) { o.prey = null; o.s = 'walk'; o.t = 0; return; }
          if (p.via) { if (!p.via.length) p.via = null; else { if (move3(o, p.via[0][0], p.via[0][1], 0, 0.026)) p.via.shift(); return; } }
          const g = Math.hypot(pos[0] - o.x, pos[1] - o.y) || 1, nx = o.x + (pos[0] - o.x) / g * 0.5, ny = o.y + (pos[1] - o.y) / g * 0.5;
          if (g > 0.5 && !grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { if (!goRound(grid, o, p, pos[0], pos[1])) S.till = 0, S.gx = o.x, S.gy = o.y; return; }
          move3(o, pos[0], pos[1], 0, 0.022); return;
        }
      }
      if (o.s === 'stalk') {
        if ((d > (p.via ? 30 : 18) && !p.own) || --o.t <= 0) { o.prey = null; o.s = 'walk'; o.t = 0; return; }   // se le alejó
        if (p.kind === 'carrion' && d < 1.3) {                              // carroña (o su propia presa, que vuelve a comer)
          o.meal = p.e; o.ate = p.own ? o.ate : 'carrion'; o.dragged = true; o.prey = null; o.s = 'eat'; o.t = 400;
          const cc = w.get(p.e, 'Carcass'); if (cc?.hid) cc.hid = 0.5;    // corre las hojas para comer
          return;
        }
        if (d < 2.6 && UP[p.kind]) {                           // un mono dormido en la copa: no vuela hasta él, trepa por el tronco
          if ((p.kind === 'sleeping' && p.c.s !== 'sleep') || !startClimb(grid, o, treeUnder(grid, p.c.x, p.c.y), clamp(p.c.z, 0.7, 1.6))) { o.prey = null; o.s = 'walk'; o.t = 0; }
          return;
        }
        if (p.kind !== 'carrion' && noticed(o, p.kind, d, 2.2, p.c ?? w.get(p.e, 'Brain'), 'jaguar', tick, rng)) {   // de tan cerca que se arrimó, lo vio
          learnHunt(o, p.kind, false); leapOver(grid, o, p.kind, false, null, tick, rng); if (p.c) attacked(p.c, o.x, o.y, tick, 'jaguar'); else hooks.struck?.(w, tick, p.e, o, 0);
          o.prey = null; o.s = 'walk'; o.t = 60; o.tx = o.x; o.ty = o.y; return;
        }
        if (d < leapAt(o, p.kind, 2.2) && p.kind !== 'carrion') { o.s = 'pounce'; o.t = 60; return; }
        if (p.via) {                                                       // rodeando lo que le corta el paso
          if (!p.via.length || (tick % 20 === 0 && lineDry(grid, o.x, o.y, pos[0], pos[1]))) p.via = null;
          else { if (move3(o, p.via[0][0], p.via[0][1], 0, 0.03)) p.via.shift(); return; }
        }
        const nx = o.x + (pos[0] - o.x) / (d || 1) * 0.5, ny = o.y + (pos[1] - o.y) / (d || 1) * 0.5;
        if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { if (!goRound(grid, o, p, pos[0], pos[1])) giveUp(o, p, tick); return; }
        move3(o, pos[0], pos[1], 0, p.kind === 'carrion' ? 0.04 : 0.016);                              // se acerca agachado, despacio
        return;
      }
      o.near = UP[p.kind] ? null : d;                                    // a cuánto está: el dibujo salta cuando llega (render/jaguar-acts.js)
      if (o.near != null) {                                              // le cae con las manos y la boca encima, no con todo el cuerpo
        const s = o.x <= pos[0] ? -1 : 1, x = pos[0] + s * 0.32, y = pos[1] + (p.c ? 0.02 : FEET + 0.02);
        if (grid.terrainPassable(Math.floor(x), Math.floor(y))) { pos[0] = x; pos[1] = y; o.near = Math.hypot(x - o.x, y - o.y); o.face = -s; }
      }
      if (!move3(o, pos[0], pos[1], pos[2], UP[p.kind] ? 0.06 : 0.1)) {
        if (--o.t > 0) return;
        o.prey = null; o.s = 'walk'; o.t = 60; o.tx = o.x; o.ty = o.y; if (o.z > 0.3) startDown(grid, o);   // no lo alcanzó
        learnHunt(o, p.kind, false); leapOver(grid, o, p.kind, false, 'ran', tick, rng); return;
      }
      o.prey = null;
      if (p.kind === 'person') {                                         // una persona no es una presa más: grita, pelea, la ayudan
        const h = w.get(p.e, 'Health'), arm = armedOf(w, p.e), soldier = arm >= 1, asleep = w.get(p.e, 'Brain')?.asleep;
        const odds = ODDS.person * (asleep ? 1.5 : 1) / (1 + arm * 2) * (guarded(w, p.e) ? 0.3 : 1);   // armado, casi no tiene chance
        if (rng() < odds) {
          h.hp -= h.max * (asleep ? 0.9 : 0.6); h.cause = 'jaguar'; burst(o.x, o.y, 'dust'); if (h.hp > 0) hooks.struck?.(w, tick, p.e, o, 0.6);
          if (h.hp <= 0) {
            o.meal = p.e; o.s = 'eat'; o.t = 450; o.z = 0; fed(o, mealFrac('jaguar', 'human')); o.ate = 'person'; learnHunt(o, 'person', true); ate(o, 'human', true, 1);
            (grid.jagKills ??= {}).person = (grid.jagKills.person ?? 0) + 1;
            cry(w, grid, p.e, o, tick, true);
            say(grid, 'jaguar', tick, 300, o.x, o.y - 1.2, '¡Un jaguar mató a una persona!', '#ff8a7a');
            return;
          }
          cry(w, grid, p.e, o, tick, true); runHome(w, grid, p.e);           // herido, pero se salvó: corre a casa
        } else {
          cry(w, grid, p.e, o, tick, false); runHome(w, grid, p.e);
          const hit = strikeBack(arm) * (asleep ? 0.3 : 1);
          if (arm > 0 || rng() < 0.3) {
            o.vh = Math.max(0, (o.vh ?? 1) - hit * 2); o.hitBy = soldier ? 'soldados' : 'una persona';
            if (o.vh <= 0.05 && arm >= 1) { die(o, soldier ? 'soldados' : 'cazado'); say(grid, 'jaguar', tick, 300, o.x, o.y - 1.2, '¡Mataron al jaguar que los atacó!', '#ffd890'); return; }
            floatText(o.x, o.y - 1, arm >= 1.5 ? '¡Le clavaron la lanza!' : soldier ? '¡El soldado lo hirió!' : arm ? '¡Lo corrieron con el hacha!' : '¡Le dieron con un palo!', '#ffd890');
          }
        }
        learnHunt(o, 'person', false); learnHunt(o, 'person', false);      // le cuesta caro: aprende rápido a no meterse con la gente
        o.s = 'walk'; o.z = 0; o.t = 200;                                  // se va lejos de ahí
        const a = Math.atan2(o.y - pos[1], o.x - pos[0]); o.tx = o.x + Math.cos(a) * 12; o.ty = o.y + Math.sin(a) * 12;
        return;
      }
      const fb = p.kind !== 'carrion' ? fightBack(w, rng, tick, o, p.c ?? p.e, { surprise: true }) : null;   // la presa se da vuelta y pelea (ai/fight.js)
      if (o.gone) return;                                                // murió peleando
      if (!fb?.quit && rng() < ODDS[p.kind] * leapOdds(p.kind, o, 2.2) * edge(w, o, p.c ?? p.e) * (fb ? 0.7 : 1) * (p.kind === 'tortoise' ? crackOdds(p.c) : 1)) {
        if (p.c) { die(p.c, 'jaguar'); burst(o.x, o.y, 'dust'); o.s = 'eat'; o.t = 300; }
        else { const h = w.get(p.e, 'Health'); h.hp = 0; h.cause = 'jaguar'; o.meal = p.e; o.s = 'eat'; o.t = 600; o.dragged = false; }
        (grid.jagKills ??= {})[p.kind] = (grid.jagKills[p.kind] ?? 0) + 1;
        const prey = asSpecies(p.kind), mf = mealFrac('jaguar', prey, p.c?.sz ?? 1);
        if (!UP[p.kind]) { o.z = 0; o.grip = tick + 40; } if (p.c) fed(o, mf); o.ate = p.kind; ate(o, prey, true, mf);   // lo chico se lo come entero; lo grande, de a bocados (y lo que sobra lo guarda)
        say(grid, 'jaguar', tick, 900, o.x, o.y - 1.2, `¡El jaguar cazó ${NAME[p.kind]}!`, '#ffd890');
        learnHunt(o, p.kind, true); leapOver(grid, o, p.kind, true, null, tick, rng);
      } else {                                                           // se le escapó
        learnHunt(o, p.kind, false); leapOver(grid, o, p.kind, false, fb?.quit ? 'hurt' : 'ran', tick, rng); ate(o, asSpecies(p.kind), false);
        if (p.c) attacked(p.c, o.x, o.y, tick, 'jaguar');
        if (p.kind === 'tortoise') { hide(p.c, o.x, o.y, 'jaguar', tick, 0.8); p.c.foiled = (p.c.foiled ?? 0) + 1; }
        else { const b = w?.get(p.e, 'Brain'); if (b) remember(b, 'danger', Math.floor(o.x), Math.floor(o.y), tick, 0.8, 'jaguar'); }
        o.tx = o.x; o.ty = o.y + 0.3; o.t = 80; if (o.z > 0.3) startDown(grid, o); else o.s = 'walk';
      }
      return;
    }
  }
  // caminando por su zona: decide con su propia cabeza qué hace ahora (mismo cerebro de utilidad que el resto)
  const arrived = move3(o, o.tx, o.ty, 0, o.want === 'Court' ? 0.032 : (o.vf ?? 1) < 0.45 ? 0.025 : 0.02) || --o.t <= 0;
  if (arrived || (tick + Math.floor(o.ph * 10)) % 30 === 0) {
    const own = myKill(w, o, tick);                                      // se acuerda de dónde dejó su presa
    const kids = cubsHungry(grid, o, 0.6);
    if (own && !skipped(o, own.e, tick) && ((o.vf ?? 1) < 0.85 || kids) && Math.hypot(own.x - o.x, own.y - o.y) < 40) { o.prey = { e: own.e, kind: 'carrion', own: true }; o.s = 'stalk'; o.t = 1500; return; }   // vuelve a comer (de día también: no hay que cazar)
    if (!o.young) {                                                       // en un bioma que no es el suyo: se va (habitat.js)
      const h = homeward(grid, o, mindOfC(o), tick, (x, y) => lineDry(grid, o.x, o.y, x, y));
      if (h) { [o.tx, o.ty] = h; o.hx = h[0]; o.hy = h[1]; o.t = 300; return; }
    }
    const sore = (o.vh ?? 1) < 0.5 && (o.vf ?? 1) > 0.3;                  // malherido no sale a cazar: primero se cura (salvo con mucha hambre)
    const hungry = ((o.vf ?? 1) < 0.7 || kids) && active && !sore;
    const p = hungry ? findPrey(w, grid, o, tick, env) : null;
    const t = !active ? (own ? restTree(grid, rng, own.x, own.y, 5) : -1) : -1;
    const sleepy = active && !famished(o) && bedC(o, false);                              // a deshora, solo si no da más (ai/sleep.js)
    const t2 = t >= 0 ? t : !active || sleepy ? restTree(grid, rng, o.x, o.y, 6) : -1;
    if (active && rivals(grid, rng, o, tick, env)) return;
    readClaws(grid, o, tick);                                            // las marcas de otros jaguares
    if (active && !p && clawWant(grid, rng, o, tick)) {
      const i = treeNear(grid, rng, o.x, o.y, 4);
      if (i >= 0) { const tx = i % grid.w + 0.5 + treeJitter(i % grid.w, (i / grid.w) | 0), sd = o.x < tx ? -1 : 1, x = tx + sd * 0.45, y = ((i / grid.w) | 0) + 0.98; if (grid.terrainPassable(Math.floor(x), Math.floor(y))) { o.s = 'rake'; o.rk = i; o.t = 500; o.tx = x; o.ty = y; return; } }
    }
    const heat = active && !sore && !kids && inHeat(grid, o, tick, env.year, jaguarRoom(grid)), her = active && !sore && !o.young && (o.sex === 'M' || heat) ? pull(grid, o, tick) : null;
    const want = decide(o, tick, rng, {
      can: ['Explore', 'Hunt', 'Sleep', 'Rest', ...(heat ? ['Call'] : []), ...(her ? ['Court'] : [])], prey: p ? 1 : 0, night: !active, huntBelow: kids ? 1 : 0.7, add: kids && p ? { Hunt: 0.5 } : {},
      extra: active ? { ...(sleepy ? {} : { Sleep: 0 }), Rest: (o.ve ?? 1) < 0.15 ? 1 : 0, ...(heat ? { Call: roars(o) } : {}), ...(her ? { Court: wants(o) } : {}) } : {},     // es nocturno: de día duerme en una rama
    });
    if (want === 'Hunt' && p) { o.prey = p; o.s = 'stalk'; o.t = 900; return; }
    if (want === 'Court' && her) { court(grid, o, her, tick, env); return; }
    if (want === 'Call' && tick - (o.callAt ?? -1e9) > 500) { o.callAt = tick; heardBy(grid, o, tick); tally(grid, 'jaguarRuge'); }   // ruge y sigue camino
    if ((want === 'Sleep' || want === 'Rest') && t2 >= 0) { if (startClimb(grid, o, t2)) return; }   // (si tiene presa guardada, en un árbol al lado)
    if ((want === 'Sleep' || want === 'Rest') && !o.young && !grid.lakeWet?.[Math.floor(o.y) * grid.w + Math.floor(o.x)]) { o.s = 'rest'; o.t = 200 + Math.floor(rng() * 300); return; }   // sin una rama cerca, se echa ahí mismo
    const tr = hungry && !p && want !== 'Sleep' && want !== 'Rest' ? scentTrail(o, tick) : null;   // huele una presa que no ve: sigue el rastro
    if (tr && (arrived || !o.trk)) {
      const nx = nextScent(grid, o.x, o.y, tr, NOSE.jaguar, tick, grid.wind ?? { x: 0, y: 0, s: 0 }), g = nx ?? tr, side = (o.zig = -(o.zig ?? 1));
      if (nx) { tr.x = nx.x; tr.y = nx.y; tr.at = Math.max(tr.at, nx.at); tr.seen = tick; }
      const a = Math.atan2(g.y - o.y, g.x - o.x), tx = g.x - Math.sin(a) * side * 0.7, ty = g.y + Math.cos(a) * side * 0.7;   // zigzagueando
      if (grid.inside(Math.floor(tx), Math.floor(ty)) && grid.terrainPassable(Math.floor(tx), Math.floor(ty))) { o.tx = tx; o.ty = ty; o.t = 220; o.trk = true; return; }
    }
    if (!tr) o.trk = false;
    if (arrived) {
      const m = (o.vf ?? 1) < 0.6 && tick > (o.ateNo ?? 0) ? foodMemory(o, tick, 60) : null;   // con hambre vuelve adonde ya cazó; si ahí no hay nada, por un tiempo no insiste
      if (m && lineDry(grid, o.x, o.y, m.x, m.y)) { if (Math.hypot(m.x - o.x, m.y - o.y) > 4) { o.tx = m.x; o.ty = m.y; o.t = 700; o.hx = m.x; o.hy = m.y; return; } o.ateNo = tick + TICKS_PER_DAY; }
      const far = (o.vf ?? 1) < 0.35 + mindOfC(o).curious * 0.2, r = 30 + Math.max(0, 0.75 - (o.vf ?? 1)) * 110;   // cuanta más hambre, más lejos busca, y al final se muda
      for (let k = 0; k < 10; k++) {                                     // recorre su zona (no se aleja de su centro)
        const x = Math.floor(o.hx + (rng() - 0.5) * r), y = Math.floor(o.hy + (rng() - 0.5) * r);
        if (grid.inside(x, y) && grid.terrainPassable(x, y) && (k > 7 || !dislike(grid, 'jaguar', o.x, o.y, x, y, o.likes))) { o.tx = x + 0.5; o.ty = y + 0.6; if (far) { o.hx = o.tx; o.hy = o.ty; } break; }
      }
      o.t = 300 + Math.floor(rng() * 300);
    }
  }
  const nx = o.x + Math.sign(o.tx - o.x) * 0.6, ny = o.y + Math.sign(o.ty - o.y) * 0.6;
  if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { o.tx = o.x; o.ty = o.y; o.t = 0; }
}

// Va hacia donde la oyó; cuando la encuentra, anda a su lado hasta que ella se decide.
function court(grid, o, her, tick, env) {
  const f = her.f, d = Math.hypot(her.x - o.x, her.y - o.y), a = Math.atan2(o.y - her.y, o.x - her.x), r = f ? 0.9 : 0, x = her.x + Math.cos(a) * r, y = her.y + Math.sin(a) * r;
  const via = d < 0.5 ? [] : groundVia(grid, o.x, o.y, x, y, 9000, o);
  if (!via) { o.shunE = o.lure.e; o.shunAt = tick; o.lure = null; o.t = 0; return; }   // está del otro lado del agua: no hay por dónde ir
  [o.tx, o.ty] = via[0] ?? [x, y]; o.t = 200 + Math.ceil(Math.hypot(o.tx - o.x, o.ty - o.y) / 0.02); o.hx = o.tx; o.hy = o.ty;
  if (o.sex === 'F') { if (d < 2.5) { o.tx = o.x; o.ty = o.y; o.t = 90; } else if (!f && d < 4) o.lure = null; return; }   // ella le sale al encuentro y lo espera
  answer(grid, o, tick);
  if (!f) { if (d < 2) o.lure = null; return; }
  o.lure.at = tick; o.lure.x = f.x; o.lure.y = f.y;
  if (d > 3) return;
  const v = weighs(f, o, tick);
  if (v < 0) { o.shunE = f.e; o.shunAt = tick; o.lure = null; tally(grid, 'jaguarRechaza'); return; }
  if (v > 0) { f.bredYear = env.year; bond(f, o, tick); f.due = tick + CARRY; f.wooing = null; o.lure = null; tally(grid, 'jaguarPareja'); }
}

// Dos machos en la misma zona: se miden (gruñidos, zarpazos). El que pierde se muda lejos y después le escapa a ESE;
// el que gana se queda con la zona. Si ya se conocen, no pelean: el que perdió se va solo.
function rivals(grid, rng, o, tick, env) {
  if (o.sex !== 'M' || o.young || (o.fightAt && tick - o.fightAt < TICKS_PER_DAY)) return false;
  for (const r of env.near(o, 6)) {
    if (r === o || r.k !== 'jaguar' || r.gone || r.sex !== 'M' || r.young || (r.z ?? 0) > 0.2 || r.s === 'eat' || r.s === 'rest') continue;
    const known = rivalOf(o, r, tick);
    if (!known) {
      if (r.clash || r.s !== 'walk' || r.cp || !lineDry(grid, o.x, o.y, r.x, r.y)) continue;
      startDuel(o, r, tick); o.fightAt = r.fightAt = tick;
      say(grid, 'jfight', tick, TICKS_PER_DAY * 3, o.x, o.y - 1.6, '¡Dos jaguares machos se pelean por la zona!');
      return true;
    }
    const [win, lose] = known.won ? [o, r] : [r, o];
    o.fightAt = r.fightAt = tick; partWays(win, lose, tick);
    return lose === o;
  }
  return false;
}
function partWays(win, lose, tick) {                                      // el que perdió se muda lejos
  const a = Math.atan2(lose.y - win.y, lose.x - win.x);
  lose.hx = win.hx + Math.cos(a) * 45; lose.hy = win.hy + Math.sin(a) * 45; lose.prey = null; lose.s = 'walk'; lose.t = 200; win.t = 0;
  lose.tx = lose.x + Math.cos(a) * 8; lose.ty = lose.y + Math.sin(a) * 8;
}

const bear = (grid, rng, f, tick) => labor(f, tick, rng() < 0.4 ? 2 : 1);
onBirth('jaguar', (grid, rng, f, tick, k) => { const { x, y, ...at } = cradle(f, k), c = newJaguar(rng, x, y, { young: true, mom: f, born: tick, vf: 0.8, hx: f.hx, hy: f.hy, s: 'rest', ...at }); grid.critters.push(c); return c; });

// Cada rato: a la que le toca parir, y el cachorro que se va.
export function jaguarDay(w, grid, rng, list, tick, env, cs) {
  const all = list.filter(c => c.k === 'jaguar' && !c.gone);
  if (!all.length) return null;
  let news = null;
  for (const c of all) if (c.young && c.mom && letsGo(c, tick, 1)) {
    c.mom = null; c.young = false; c.s = 'walk'; c.t = 0; if (c.z < 0.3) letGo(c);   // si está en una rama, baja solo
    c.hx = c.x + (rng() - 0.5) * 50; c.hy = c.y + (rng() - 0.5) * 50;     // se va a buscar su propia zona
    if (all.some(o => !o.young && o !== c)) news ??= 'El cachorro de jaguar ya es grande: dejó a su madre y se fue a buscar su propia zona';
  }
  for (const f of all) if (f.due && tick >= f.due) { f.due = undefined; expect(f, tick); }   // le toca parir: se va a buscar dónde (nursery.js)
  const pups = all.filter(c => c.lair && c.mom && tick - (c.born ?? 0) < 200).length;
  if (pups) news ??= pups > 1 ? 'Nacieron cachorros de jaguar: su madre los tiene escondidos en el monte' : 'Nació un cachorro de jaguar: su madre lo tiene escondido en el monte';
  return news;
}

// El mundo arranca con una pareja si hay bosque grande (también en partidas viejas).
export function initJaguars(grid, rng, list, tick, env, cs) {
  if (jaguarRoom(grid) < 2) return;
  const pts = []; const { bio } = grid.map;
  for (let k = 0; k < 3000 && pts.length < 80; k++) { const i = Math.floor(rng() * bio.length); if ((k < 2500 ? bio[i] === B.jungle || bio[i] === B.forest : isWood(bio[i])) && grid.terrainPassable(i % grid.w, (i / grid.w) | 0)) pts.push(i); }
  if (pts.length < 2) return;
  const home = pts.findIndex(i => bio[i] === B.jungle); if (home > 0) pts.unshift(...pts.splice(home, 1));   // el macho arranca en la selva, si hay
  const a = pts[0], b = pts.reduce((best, i) => Math.hypot(i % grid.w - a % grid.w, ((i / grid.w) | 0) - ((a / grid.w) | 0)) > Math.hypot(best % grid.w - a % grid.w, ((best / grid.w) | 0) - ((a / grid.w) | 0)) ? i : best, pts[1]);
  for (const [i, sex] of [[a, 'M'], [b, 'F']]) {
    const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.6;
    list.push(newJaguar(rng, x, y, { sex, born: tick - Math.floor((3 + rng() * 4) * YEAR) }));
  }
}

export function jaguarInfo(grid, c) {
  const kin = nurseryText(c, grid.tickNow ?? 0);
  if (c.young) return `<strong>Cachorro de jaguar</strong>${kin ?? (c.mom ? 'siguiendo a su madre' : 'solo')} · Aprende a cazar mirando a su madre; cuando cumple casi un año se va a buscar su propia zona`;
  const doing = { rake: c.t > 150 ? 'yendo a un árbol a dejar su marca' : 'rasguñando un árbol: marca su zona', rest: `${dozing(c) ? 'durmiendo' : 'descansando'} ${c.z > 0.3 ? 'estirado en una rama' : 'echado en el suelo'}`, climb: c.cp === 'go' ? 'yendo a un árbol para trepar' : 'trepando a un árbol, abrazado al tronco', down: 'bajando del árbol de cola, agarrado al tronco', walk: c.clash ? c.clash.stage === 'fight' ? 'peleando con otro macho por la zona' : 'gruñéndole a otro macho que entró en su zona' : 'recorriendo su zona, en silencio', stalk: '¡acechando una presa, agachado!', pounce: '¡saltando sobre la presa!', eat: 'comiendo lo que cazó' }[c.s] ?? 'en el bosque';
  const ATE = { monkey: 'un mono', sleeping: 'un mono', sloth: 'un perezoso', hanging: 'un perezoso', parrot: 'un loro', toucan: 'un tucán', turtle: 'una tortuga', tortoise: 'una tortuga de tierra', deer: 'un ciervo', boar: 'un jabalí', pig: 'un cerdo', cerdoli: 'un cerdolí', rabbit: 'un conejo', carrion: 'los restos de un animal muerto' };
  const w = grid._w, own = w ? killText(w, c, c.x, c.y, grid.tickNow ?? 0, c.sex === 'F') : '';
  const back = c.s === 'stalk' && c.prey?.S && !c.prey.S.on ? seekText(c.prey.S).toLowerCase() : c.s === 'stalk' && c.prey?.own ? 'volviendo a comer de su presa escondida' : c.s === 'drag' ? 'arrastrando la presa hasta lo tupido del monte, para que no la vean los buitres' : null;
  return `<strong>Jaguar</strong>${back ?? (kin && (c.s === 'walk' || c.s === 'rest') ? kin : c.s === 'eat' && c.ate ? `comiéndose ${ATE[c.ate] ?? 'su presa'}` : doing)}${own ? ` · ${own}` : ''} · El gran felino del bosque: vive solo y caza al atardecer y de noche. Come monos (trepa a buscarlos dormidos), ciervos, jabalíes, conejos y tortugas que salen a la playa. Lo que deja lo aprovechan los buitres`;
}
