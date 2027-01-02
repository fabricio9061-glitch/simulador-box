// Los poderes del jugador sobre los seres (pestaña Divinidad): la mano que los levanta, el rayo y la lluvia. El tornado está en
// tornado.js, pero a quien levanta lo hace volar este archivo.
// Estar en el aire es un estado, «aloft», que va en Mover (los animales grandes y la gente) o en la criatura misma:
//   { by, z, lz, vx, vy, vz, r, ang, top, back, in, soft }
// by: 'mano' (lo tiene el jugador), el id de un tornado, 'nido' (un pichón que vuelve aleteando), 'nave' (la nave nodriza: lo sube
// y lo baja mothership.js; in: está adentro y no se lo ve; soft: si lo suelta, baja despacio) o null (cae).
// x, y siguen siendo su lugar en el suelo, justo debajo; z es la altura en casillas. Mientras dura, no piensa ni camina: lo
// saltean ai.js, movement.js, flood.js, anywhere.js, bodies-apart.js, critters.js, whales.js e insects.js. Al tocar el suelo
// sigue su vida desde ahí, sea donde sea: del agua sale nadando, de la lava corriendo, los peces coletean.
// La lista grid.aloft no se guarda; al abrir una partida se arma de nuevo con los que quedaron en el aire, y caen.
import { gnat } from './being.js';
import { onesOf } from './kinds.js';
import { SPECIES } from '../data/species.js';
import { cada } from '../data/snake-kinds.js?v=950';
import { FIRST_LAND } from './biomes.js';
import { lifeStage } from '../entities/spawn.js';
import { landedOn, tileAt, wetAt } from './anywhere.js';
import { die, scared } from './critter-mind.js';
import { hooks } from './mad.js';
import { spiderDown } from './spiders.js';
import { remember } from '../ai/mind.js';
import { perchOf } from './critters.js';
import { cliffPerch } from './vultures.js';
import { letGo as offTrunk } from './cat-climb.js';
import { structures, fuelAt, ignite } from './fire.js';
import { singe } from './sear.js';
import { CORE, force } from './tornado.js';
import { onItsFeet, tipOver } from './turtle-hand.js?v=950';
import { burst, floatText } from '../core/fx.js';

export const HAND_Z = 0.95;                                             // a qué altura lo tiene la mano
const G = 0.05, SAFE = 0.36;                                            // gravedad (casillas por tick²) y golpe que no lastima
const BIRDS = new Set(['parrot', 'fairy', 'toucan', 'owl', 'eagle', 'vulture', 'heron', 'swallow']);
const FLIES = new Set([...BIRDS, 'camazotz', 'bat', 'duck', 'dragon']);
const FISH = new Set(['pfish', 'tadpole']);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ---- quién está en el aire ----
// Un ser cualquiera como { e } (animal grande o persona), { c } (criatura) o { b } (insecto).
export const holder = (w, o) => (o.e != null ? w.get(o.e, 'Mover') : o.c ?? o.b);
export const placeOf = (w, o) => (o.e != null ? w.get(o.e, 'Position') : o.c ?? o.b);
export const alive = (w, o) => (o.e != null ? w.has(o.e, 'Mover') && w.has(o.e, 'Health') : !(o.c ?? o.b).gone);
function flying(w, grid) {
  if (grid.aloft) return grid.aloft;
  const l = grid.aloft = [];
  for (const e of w.query('Mover')) if (w.get(e, 'Mover').aloft) l.push({ e });
  for (const c of grid.critters ?? []) if (c.aloft) l.push({ c });
  for (const b of grid.bugs ?? []) if (b.aloft) l.push({ b });
  return l;
}
// Una explosión lo tira para un costado (bombs.js).
export function fling(w, grid, o, vx, vy, vz) { const h = holder(w, o); if (h && h.aloft?.by !== 'mano') rise(w, grid, o, { by: null, vx, vy, vz }); }
export function rise(w, grid, o, air) {
  const h = holder(w, o), list = flying(w, grid);
  if (!h.aloft) list.push(o);
  const c = o.c, z = h.aloft?.z ?? (c ?? o.b)?.z ?? 0;
  h.aloft = { back: c?.young && BIRDS.has(c.k) && (c.nest || c.inNest) ? { s: c.s, x: c.x, y: c.y, z: c.z ?? 0 } : null, ...h.aloft, z, lz: z, vx: 0, vy: 0, vz: 0, ...air };
  if (o.e != null) { h.path.length = 0; h.vx = h.vy = 0; h.swim = 0; h.out = 0; h.run = false; const b = w.get(o.e, 'Brain'); if (b) { b.asleep = false; b.hes = null; } return; }
  if (c?.k === 'jaguar' && c.cp != null) offTrunk(c);                     // se suelta del tronco
  if (c?.kr) { c.kr.act = null; if (c.s !== 'morph') c.s = c.k === 'camazotz' ? 'soar' : 'swim'; }        // el Kraken suelta lo que tenía agarrado
  if (c) { c.climb = false; c.pad = c.toPad = null; c.pose = null; c.ox = c.oy = c.oz = 0; c.swim = 0; c.out = 0; }
}

// Las garras del dragón (dragon.js) y las de Camazotz (camazotz.js): lo agarra y lo lleva colgando debajo de él. unhand: abre las garras, y cae.
const CLAWS = new Set(['dragon', 'camazotz']);
export function seize(w, grid, e, by = 'dragon') {
  const o = { e }; if (!alive(w, o) || holder(w, o).aloft?.by === 'mano') return false;
  rise(w, grid, o, { by }); yelp(w, o, placeOf(w, o)); return true;
}
export function unhand(w, grid, e) { const A = w.get(e, 'Mover')?.aloft; if (CLAWS.has(A?.by)) { A.by = null; A.vx = A.vy = A.vz = 0; } }
const clawsOf = (grid, e, k) => onesOf(grid, k).find(c => c.k === k && c.hold === e && !c.gone && !c.aloft);

// ---- la mano ----
// A quién se agarra al tocar a t: la cría que va a cuestas (o en la boca) viene con su madre. null: no se lo puede agarrar.
export function grabbable(w, grid, t) {
  if (!t) return null;
  if (t.e != null) {
    if (!w.has(t.e, 'Mover') || !w.has(t.e, 'Health') || !w.has(t.e, 'Species')) return null;
    const b = w.get(t.e, 'Brain'); return b?.inDen || b?.inside ? null : { e: t.e };
  }
  if (t.b) return t.b.gone || (t.b.k === 'bee' && t.b.s === 'in') ? null : { b: t.b };
  let c = t.c;
  if (!c || c.gone || c.away || c.k === 'ring' || c.k === 'stranded' || c.k === 'fish') return null;
  if (c.young && c.mom && !c.mom.gone && (c.inMouth || c.s === 'carried' || c.k === 'bat' || ((c.k === 'monkey' || c.k === 'sloth' || c.k === 'anteater') && Math.hypot(c.x - c.mom.x, c.y - c.mom.y) < 0.4))) c = c.mom;
  return { c };
}
export function lift(w, grid, o) {
  rise(w, grid, o, { by: 'mano' });
  const p = placeOf(w, o), tick = grid.tickNow ?? 0;
  if (o.e != null) { const b = w.get(o.e, 'Brain'); if (b) { remember(b, 'danger', p.x, p.y, tick, 0.4); b.label = '¡Algo lo levantó por el aire!'; } }
  else if (o.c?.mi) scared(o.c, p.x, p.y, tick, null, 0.4);
  yelp(w, o, p);
}
// Lo que dice al sentirse en el aire (se oye, no se escribe).
const CRY = { camazotz: '¡SKRIII!', socavon: '¡BRRRUM!', encono: '¡MUUAAARGH!', raigon: '¡KROOOAK!', amasijo: '¡UUUOOOOMM!', engendro: '¡GRAAAH!', lobizon: '¡GRRRAAU!', aracne: '¡KRRRSSS!', sobek: '¡GRRROOOM!', atomo: '¡SKRAAARK!', bigfoot: '¡GRUAAA!', coloso: '¡GRUOOOGH!', dragon: '¡GROAAAR!', lion: '¡Rroaar!', gorilla: '¡Uogh!', dog: '¡Guau!', cat: '¡Miau!', meerkat: '¡Uac, uac!', ratel: '¡Jrrrrak!', otter: '¡Fiii!', aardvark: '¡Mmmrrr!', cow: '¡Muu!', elephant: '¡Pruuuh!', sheep: '¡Bee!', goat: '¡Bee!', pig: '¡Oinc!', cerdoli: '¡Oinc!', boar: '¡Oinc!', deer: '¡Fff!', moose: '¡Bruuf!', unicorn: '¡Hrronk!', chicken: '¡Coo!', rabbit: '¡Iii!', mouse: '¡Ii!', wolf: '¡Grrr!', fox: '¡Grrr!', bear: '¡GRA!', ...cada('¡Sss!'), snake: '¡Sss!', human: '¡Ay!',
  seaotter: '¡Uiii!', seal: '¡Arf!', leopard: '¡Uuurrr!', penguin: '¡Jaaa!', polar: '¡GRAAA!', duck: '¡Cuac!', frog: 'croac', scorpion: '¡Tsss!', chameleon: '¡Jjjj!', lizard: '¡Tss!', fairy: '¡Fiú!', squirrel: '¡Chuc!', hedgehog: '¡Fff!', mole: '¡Iic!', monkey: '¡Kek!', parrot: '¡Raaac!', toucan: '¡Croc!', sloth: '¡Iii!', jaguar: '¡Rrraa!', caiman: '¡Jjjss!', heron: '¡Craaa!', vulture: '¡Craaa!', eagle: '¡Kiii!', owl: '¡Uh-uuh!', bat: '¡Tsii!', swallow: '¡Tsii!', whale: '¡Uuuup!', orca: '¡Iiii!' };
export function yelp(w, o, p) { const t = CRY[o.e != null ? w.get(o.e, 'Species').id : (o.c ?? o.b).k]; if (t) floatText(p.x, p.y - (o.e != null ? 1 : 0.7), t); }

// La mano está en (x, y) del mapa: el ser cuelga de ella. Va por cuadro de pantalla, no por tick: también con el juego en pausa.
// Queda más abajo cuanto más alto es (LOW): los dedos lo toman del lomo o de la cabeza, sin taparlo.
const LOW = { camazotz: 1.7, dragon: 1.3, kraken: 2.7, axolotl: 0.15, octopus: 0.3, seal: 0.4, leopard: 0.5, seaotter: 0.35, urchin: 0.2, coral: 0.3, clam: 0.15, penguin: 0.5, polar: 0.75, frog: 0.2, tadpole: 0.1, pfish: 0.2, scorpion: 0.2, chameleon: 0.3, lizard: 0.18, fairy: 0.55, squirrel: 0.3, hedgehog: 0.26, mole: 0.22, crab: 0.27, owl: 0.55, eagle: 0.62, vulture: 0.65, heron: 0.9, monkey: 0.65, sloth: 0.55, parrot: 0.5, toucan: 0.5, jaguar: 0.58, anteater: 0.55, whale: 1.3, shark: 0.55, orca: 0.8 };
const lowOf = (w, o) => {
  if (o.b) return 0.15;
  if (o.c) return (LOW[o.c.k] ?? 0.38) * (o.c.young ? 0.6 : 1);
  const sp = w.get(o.e, 'Species').id, young = w.has(o.e, 'Age') && lifeStage(w, o.e) === 'young' ? 0.65 : 1;
  return sp === 'human' ? 0.98 * young - 0.35 : 0.62 * (SPECIES[sp].scale ?? 1) * young - 0.32;   // (sus pies se dibujan 0.35 más abajo)
};
export function carry(w, grid, o, x, y) {
  const h = holder(w, o), p = placeOf(w, o), A = h?.aloft;
  if (!A) return;
  if (o.c?.tip) tipOver(o.c, 0.07);                                       // la tortuga que estaba patas para arriba: la va girando
  const low = lowOf(w, o);
  A.z += (HAND_Z - A.z) * 0.25; A.lz = A.z;
  const nx = clamp(x, 0.5, grid.w - 0.5), ny = clamp(y + HAND_Z + low, 0.5, grid.h - 0.5);
  if (Math.abs(nx - p.x) > 0.04) p.face = nx > p.x ? 1 : -1;
  p.x = nx; p.y = ny;
  if (o.e != null) { h.lx = nx; h.ly = ny; } else p.z = A.z;
}
// Lo suelta: cae. Con el juego en pausa, queda apoyado al momento.
export function letGo(w, grid, o, paused = false) {
  const A = alive(w, o) && holder(w, o)?.aloft;
  if (!A) return;
  A.by = null; A.vx = A.vy = A.vz = 0;
  if (o.c?.tip) onItsFeet(o.c);
  if (paused) { A.z = 0; touchDown(w, grid, o, Math.random, grid.tickNow ?? 0); grid.aloft = flying(w, grid).filter(q => alive(w, q) && holder(w, q).aloft); }
}

// ---- volar y caer ----
export const massOf = (w, o) => (o.e != null ? (SPECIES[w.get(o.e, 'Species').id].scale ?? 1) * (w.has(o.e, 'Age') && lifeStage(w, o.e) === 'young' ? 0.5 : 1) : o.b ? 0.02 : ({ camazotz: 1.8, dragon: 3.4, orca: 3, polar: 1.2, seal: 0.7, leopard: 1.1, seaotter: 0.4, kraken: 3.4, axolotl: 0.05, octopus: 0.15, urchin: 0.05, clam: 0.05, jaguar: 0.9, caiman: 0.9, shark: 1.2, turtle: 0.8, anteater: 0.6 }[o.c.k] ?? 0.25) * (o.c.young ? 0.4 : 1));

// Un paso de todos los que están en el aire. held: a quién tiene la mano ahora (si el estado dice 'mano' y no es ese, cae).
export function airTick(w, grid, rng, tick, held = null) {
  for (const T of grid.tornados ?? []) suck(w, grid, rng, tick, T);
  const list = flying(w, grid);
  if (!list.length) return;
  for (const o of list) {
    if (!alive(w, o)) continue;
    const h = holder(w, o), A = h.aloft, p = placeOf(w, o);
    if (!A) continue;
    A.lz = A.z;
    if (A.by === 'mano') { if (held && holder(w, held) === h) continue; A.by = null; }
    if (o.e != null) { h.lx = p.x; h.ly = p.y; }
    if (A.by === 'nave') {                                               // en la luz de la nave, o adentro
      if (grid.nave) { if (o.e == null) p.z = A.in ? 0 : A.z; continue; }
      A.by = null; if (A.in) { A.in = false; A.z = A.lz = 0.9; if (o.e != null) w.get(o.e, 'Brain').inDen = false; else o.c.away = undefined; }   // la nave ya no está: aparece en su lugar
    }
    if (A.by === 'puño') { if (A.until >= tick) { if (o.e == null) p.z = A.z; continue; } A.by = null; }   // lo tiene en alto un mutante (ai/encono.js), que le pone el lugar en cada paso
    if (CLAWS.has(A.by)) {                                                // cuelga de las garras: va donde va él
      const D = clawsOf(grid, o.e, A.by);
      if (D) { p.x = clamp(D.x, 0.5, grid.w - 0.5); p.y = clamp(D.y, 0.5, grid.h - 0.5); p.face = D.face ?? 1; A.z = Math.max(0, (D.z ?? 0) + (A.by === 'dragon' ? 0.1 : 0.35) - 0.36 * massOf(w, o)); continue; }
      A.by = null;
    }
    if (A.by === 'nido') {
      A.t = Math.min(1, A.t + 1 / 45);
      p.x = A.sx + (A.back.x - A.sx) * A.t; p.y = A.sy + (A.back.y - A.sy) * A.t; A.z = A.back.z * A.t + Math.sin(A.t * Math.PI) * 0.5; p.z = A.z;
      if (A.t >= 1) { p.s = A.back.s; p.z = A.back.z; p.aloft = null; }
      continue;
    }
    const T = A.by && grid.tornados?.find(q => q.id === A.by);
    if (T) {
      A.ang += 0.5 - A.r * 0.12; A.r += ((0.3 + A.z * 0.3) - A.r) * 0.12; A.z += 0.07 + rng() * 0.05;
      p.x = clamp(T.x + Math.cos(A.ang) * A.r, 0.5, grid.w - 0.5); p.y = clamp(T.y + Math.sin(A.ang) * A.r * 0.45, 0.5, grid.h - 0.5);
      p.face = Math.sin(A.ang) > 0 ? -1 : 1;
      if (A.z >= A.top || force(T, tick) < 0.4) {                         // lo escupe para un costado
        const v = 0.09 + rng() * 0.14; A.by = null; A.vx = -Math.sin(A.ang) * v; A.vy = Math.cos(A.ang) * v * 0.6; A.vz = 0.05 + rng() * 0.12;
      }
    } else {
      if (A.glow && tick % 4 === 0) burst(p.x, p.y - A.z + 0.2, 'spark', rng);   // los que saltaron de la nave nodriza (ship-crew.js)
      A.by = null; A.vz -= G; if (A.soft) A.vz = Math.max(A.vz, -0.14); A.z += A.vz;
      p.x = clamp(p.x + A.vx, 0.5, grid.w - 0.5); p.y = clamp(p.y + A.vy, 0.5, grid.h - 0.5);
      if (A.z <= 0) { A.z = 0; touchDown(w, grid, o, rng, tick); continue; }
    }
    if (o.e == null) p.z = A.z;
  }
  grid.aloft = list.filter(o => alive(w, o) && holder(w, o).aloft);
}

// A quién levanta el tornado: a los que tiene encima, más fácil cuanto más livianos.
function suck(w, grid, rng, tick, T) {
  const f = force(T, tick), R = CORE * f;
  if (f < 0.5) return;
  const grab = (o, p, k) => {
    const d = Math.hypot(p.x - T.x, (p.y - T.y) * 1.4);
    if (d > R || rng() > 0.28 / (0.4 + k)) return;
    rise(w, grid, o, { by: T.id, r: Math.max(0.25, d), ang: Math.atan2((p.y - T.y) * 2, p.x - T.x), top: (1.5 + rng() * 2.1) / (0.75 + k * 0.35) });
    yelp(w, o, p); T.hits++; (T.took ??= new Set()).add(o.e ?? o.c ?? o.b);
  };
  for (const e of w.query('Mover', 'Position', 'Health', 'Species')) {
    const m = w.get(e, 'Mover'), b = w.get(e, 'Brain');
    if (m.aloft || b?.inDen || b?.inside) continue;
    const p = w.get(e, 'Position'); if (Math.abs(p.x - T.x) < 2 && Math.abs(p.y - T.y) < 2) grab({ e }, p, massOf(w, { e }));
  }
  for (const c of grid.critters ?? []) {
    if (Math.abs(c.x - T.x) > 2 || Math.abs(c.y - T.y) > 2 || c.aloft || c.away || c.k === 'whale' || c.k === 'krill' || c.s === 'hib' || c.s === 'hole' || c.s === 'under' || (c.k === 'bat' && c.s === 'roost')) continue;   // la ballena pesa demasiado; los enterrados y los de la cueva no se enteran
    const o = grabbable(w, grid, { c }); if (o?.c === c) grab(o, c, massOf(w, o));
  }
  for (const b of grid.bugs ?? []) if (Math.abs(b.x - T.x) < 2 && Math.abs(b.y - T.y) < 2 && !b.aloft && !b.gone && b.s !== 'in') grab({ b }, b, 0.02);
}

// ---- tocar el suelo ----
function touchDown(w, grid, o, rng, tick) {
  const h = holder(w, o), A = h.aloft, p = placeOf(w, o), hit = Math.max(0, -A.vz), i = tileAt(grid, p.x, p.y), wet = wetAt(grid, i);
  if (A.back && !(grid.lava?.[i] > 0.02)) { Object.assign(A, { by: 'nido', t: 0, sx: p.x, sy: p.y, z: 0 }); return; }   // el pichón vuelve aleteando a su nido
  h.aloft = null;
  if (o.e == null) p.z = 0;
  if (wet) burst(p.x, p.y, 'splash'); else if (hit > 0.2 && !o.b) burst(p.x, p.y + 0.3, 'dust');
  // el golpe: del alto de la mano no duele; desde lo alto de un tornado, sí (más al pesado, y casi nada al que vuela o al insecto)
  const wings = o.c && FLIES.has(o.c.k) && !o.c.young, hurt = o.b || wings || (wet && hit < 0.75) || hit <= SAFE ? 0 : (hit - SAFE) * (1.1 + Math.min(1.4, massOf(w, o))) * (0.7 + rng() * 0.6);
  if (o.e != null) {
    const b = w.get(o.e, 'Brain'), H = w.get(o.e, 'Health'), on = landedOn(grid, Math.floor(p.x), Math.floor(p.y));
    h.lx = p.x; h.ly = p.y; h.path.length = 0; h.vx = h.vy = 0; h.dropped = 1; h.from = null; h.offWay = null;   // dropped: larga lo que estaba haciendo (ai.js)
    if (on) h[on === 'water' ? 'swim' : 'out'] = 1;
    if (b) b.nextThink = tick + 4;
    if (hurt) { H.hp -= H.max * hurt; if (H.hp <= 0) H.cause = 'caída'; else yelp(w, o, p); }
    return;
  }
  if (o.b) { bugDown(o.b); return; }
  if (hurt) { p.vh = Math.max(0, (p.vh ?? 1) - hurt); if (p.vh <= 0) { die(p, 'caída'); return; } }
  settle(grid, p, i, wet, tick);
  if (p.k === 'tortoise' && hit > SAFE && !wet && rng() < 0.5) { p.s = 'flip'; p.t = 0; p.tip = 0; p.flipAt = tick; const E = (grid.eth ??= {}); E.tortugaPatasArriba = (E.tortugaPatasArriba ?? 0) + 1; E.tortugaVuela = (E.tortugaVuela ?? 0) + 1; }   // revoleada por un tornado o una explosión: la mitad de las veces cae sobre el lomo
}
const BUGS = new Set(['butterfly', 'fly', 'mosquito', 'wriggler', 'bee', 'ant', 'termite', 'spider', 'torito', 'nymph', 'dragonfly', 'beetle', 'caterpillar', 'hopper', 'cricket']);
hooks.landed = (grid, c, tick) => { if (BUGS.has(c.k)) bugDown(c); else { const i = tileAt(grid, c.x, c.y); settle(grid, c, i, wetAt(grid, i), tick); } };   // el que terminó un viaje (heed-small.js) retoma su vida igual que el que suelta la mano
function bugDown(b) {
  b.z = 0;
  if (b.k === 'butterfly') { b.s = 'fly'; b.f = -1; b.alt = 0.6; b.tx = b.x + 1; b.ty = b.y; b.z = 0.15; }
  else if (b.k === 'wriggler') { b.wet = null; b.home = null; }          // si cae en el agua, sigue desde ahí
  else if (gnat(b)) { b.s = 'buzz'; b.t = 0; b.perch = null; b.z = 0.2; }
  else if (b.k === 'bee') { b.s = 'back'; b.z = 0.15; }
  else if (b.k === 'termite') { b.s = b.a ? 'lost' : 'court'; b.path = []; b.carry = null; b.pellet = false; b.t = 0; }   // si es de una colonia vuelve por el olor (termites.js)
  else if (b.k === 'ant') { b.s = 'lost'; b.sc = null; b.carry = false; }  // vuelve caminando a su hormiguero (insects.js)
  else if (b.k === 'spider') spiderDown(b);
  else if (b.k === 'isoca') { b.hx = b.hy = null; if (b.s !== 'egg' && b.s !== 'pupa') { b.s = 'under'; b.t = 40; } }   // se vuelve a enterrar donde cayó (toritos.js)
  else if (b.k === 'worm') { b.hx = b.x; b.hy = b.y; b.pal = null; b.leaf = false; if (b.s !== 'egg') { b.s = 'under'; b.t = 40; } }
  else if (b.k === 'torito') { b.s = 'still'; b.t = 40; b.to = b.foe = null; b.load = false; }
  else if (b.k === 'nymph') { if (b.s === 'split') return; b.wet = null; b.prey = null; }
  else if (b.k === 'dragonfly') { b.z = 0.3; b.vx = b.vy = 0; b.t = 0; b.to = b.prey = b.foe = b.perch = null; if (b.s !== 'dry') b.s = 'fly'; }   // si era un macho, vuelve a su orilla
  else if (b.k === 'maggot') { if (b.s === 'pupa') return; b.wet = false; b.home = null; }   // cae en el agua o en tierra, y sigue desde ahí (maggots.js)
  else if (b.k === 'beetle') { if (b.s === 'pupa') return; b.s = 'rest'; b.goal = b.prey = null; b.tx = b.ty = undefined; b.t = 20; b.out = 1; }   // se queda un momento quieto y sigue con lo suyo (beetles.js)
  else { b.s = b.k === 'caterpillar' ? 'crawl' : 'sit'; b.p = 0; b.t = 20; b.out = 1; }
}

// El agua más cercana que le sirva: [x, y, lago] o null.
function nearWater(grid, x, y, ok) {
  const cx = Math.floor(x), cy = Math.floor(y), M = Math.max(grid.w, grid.h);
  for (let r = 0; r <= M; r++) {
    let best = null, bd = Infinity;
    const look = (tx, ty) => {
      if (!grid.inside(tx, ty)) return;
      const j = ty * grid.w + tx, L = grid.lakeWet?.[j] ? grid.lakes[grid.lakeId[j]] : null;
      if (!L || !ok(L)) return;
      const d = Math.hypot(tx + 0.5 - x, ty + 0.5 - y); if (d < bd) { bd = d; best = [tx + 0.5, ty + 0.5, L]; }
    };
    for (let k = -r; k <= r; k++) { look(cx + k, cy - r); if (r) { look(cx + k, cy + r); if (k > -r && k < r) { look(cx - r, cy + k); look(cx + r, cy + k); } } }
    if (best) return best;
  }
  return null;
}
// La criatura quedó en un lugar nuevo: qué hace ahora, según quién es. Desde ahí sigue pensando sola.
function settle(grid, c, i, wet, tick) {
  const here = wet ? grid.lakes?.[grid.lakeId?.[i]] ?? null : null, k = c.k;
  c.prey = null; c.preyE = null; c.via = null; c.t = 20; c.tx = c.x; c.ty = c.y; c.stuck = 0; c.shore = null; c.offWay = null;
  if (FISH.has(k)) { if (here) { c.L = here.id; c.s = 'swim'; } else if (k === 'pfish') c.s = 'flop'; c.hide = 0; return; }
  if (c.young && c.mom && !c.mom.gone && k !== 'jaguar' && k !== 'monkey' && k !== 'sloth' && k !== 'polar' && k !== 'seal' && k !== 'leopard' && k !== 'seaotter') { if (k === 'caiman' && c.s !== 'float') c.s = 'float'; c.out = wet ? 0 : 1; return; }   // la cría vuelve sola con su madre
  switch (k) {
    case 'duck': {
      if (c.eggs || (here && !here.sea)) { if (here && !c.eggs) c.L = here.id; c.s = 'idle'; return; }   // con huevos, vuelve a su nido
      const p = nearWater(grid, c.x, c.y, L => !L.sea);
      if (!p) { c.s = 'idle'; return; }
      const d = Math.hypot(p[0] - c.x, p[1] - c.y);
      c.L = p[2].id; Object.assign(c, { s: 'fly', p: 0, sx: c.x, sy: c.y, tx: p[0], ty: p[1], z0: 0, hz: 0.6 + Math.min(1.5, d * 0.05), dur: Math.max(30, Math.round(d * 12)) });
      return;
    }
    case 'frog': { const p = nearWater(grid, c.x, c.y, L => !L.sea); if (p) c.L = p[2].id; c.s = 'sit'; c.out = 1; return; }
    case 'eagle': case 'owl': case 'vulture':
      if (c.home >= 0) [c.tx, c.ty, c.tz] = (k === 'vulture' ? cliffPerch : perchOf)(grid, c.home, c.sex === 'F');
      c.z = 0.1; c.s = 'home'; return;
    case 'parrot': case 'toucan': c.z = 0.1; c.on = null; c.next = null; c.fr = null; if (c.nest) c.s = 'nest'; else c.s = 'fly'; return;
    case 'sloth': c.s = 'lost'; c.goal = null; c.fr = null; c.out = 1; return;
    case 'swallow': c.z = 0.1; c.s = 'home'; return;
    case 'bat': c.z = 0.1; c.s = 'home'; return;
    case 'heron': {
      if (here && !here.sea) { c.L = here.id; c.s = 'wade'; return; }
      const p = nearWater(grid, c.x, c.y, L => !L.sea); if (!p) { c.s = 'wade'; return; }
      c.L = p[2].id; c.s = 'fly'; c.tx = p[0]; c.ty = p[1]; c.tz = 0; c.next = 'wade'; c.z = 0.1; return;
    }
    case 'shark': c.landed = !here?.sea; c.out = 0; c.backUntil = 0; c.fresh = !!here && !here.sea; if (here?.sea) { c.L = here.id; c.s = 'swim'; } return;
    case 'orca': c.wash = false; c.prey = null; c.s = 'swim'; c.dp = 0; c.t = 0; c.out = 0; return;
    case 'whale': c.s = 'swim'; c.dp = 0; c.t = 0; return;
    case 'turtle': {
      if (c.young) { c.s = 'run'; c.goal = null; return; }
      if (here?.sea) { c.s = 'swim'; return; }
      const p = nearWater(grid, c.x, c.y, L => L.sea); if (!p) return;
      c.s = 'back'; c.v = 0.012; c.tx = p[0]; c.ty = p[1]; c.out = 1; return;
    }
    case 'caiman': {
      const p = nearWater(grid, c.x, c.y, L => !L.sea);
      if (!p) { c.L = -1; c.s = 'trek'; c.t = 0; c.out = 1; return; }
      c.L = p[2].id;
      if (here && !here.sea) { c.s = 'float'; c.t = 30; return; }
      c.s = 'trek'; c.tx = p[0]; c.ty = p[1]; c.out = 1; c.face = p[0] >= c.x ? 1 : -1; return;
    }
    case 'scorpion': c.s = 'walk'; c.home = c.site = null; c.next = null; c.mate2 = null; c.out = 1; return;
    case 'chameleon': c.s = 'still'; c.t = 60; c.at = -1; c.goal = c.keep = null; if (c.with) c.with.with = null; c.with = null; c.next = null; c.via = null; c.prey = null; c.out = 1; return;   // busca otra mata
    case 'lizard': c.s = 'still'; c.t = 30; c.z = 0; c.home = c.site = null; if (c.with) c.with.with = null; c.with = null; c.next = null; c.via = null; c.prey = null; c.out = 1; return;   // busca otra grieta
    case 'squirrel': c.s = 'sit'; c.t = 15; c.z = 0; c.on = -1; c.hug = c.fast = false; c.lp = null; c.goal = c.bride = null; c.next = null; c.out = 1; return;   // busca el árbol más cercano
    case 'fairy': c.s = 'hover'; c.t = 20; c.z = Math.max(c.z ?? 0, 0.3); c.who = null; c.ringId = undefined; c.next = null; return;
    case 'hedgehog': c.s = 'curl'; c.t = 90; c.home = c.site = null; c.bride = null; c.next = null; c.via = null; c.prey = null; c.out = 1; return;   // cae hecho una bola
    case 'mole': c.s = 'up'; c.deep = c.stroke = false; c.t = 40; c.home = c.site = null; c.next = null; c.via = null; c.prey = null; c.out = 1; return;   // lo primero, volver a meterse bajo tierra
    case 'crab': c.s = 'home'; c.v = 0.05; c.out = 1; return;
    case 'monkey': c.s = 'forage'; c.out = 1; return;
    case 'seaotter': c.way = null; c.with = null; c.meal = null; c.full = null; c.s = !wet || !here?.sea ? 'land' : c.mom ? 'wait' : 'float'; c.t = wet ? 40 : 0; return;
    case 'axolotl': c.with = c.prey = c.then = c.way = null; c.halt = c.menace = 0; c.cam = false; c.em = null; c.s = here && !here.sea ? 'rest' : 'land'; c.t = here && !here.sea ? 40 : 0; if (here) c.L = here.id; return;
    case 'octopus': c.with = c.meal = c.lp = c.then = null; c.stone = c.halt = c.menace = 0; c.jet = c.cam = false; c.s = here?.sea ? 'still' : 'land'; c.t = here?.sea ? 40 : 0; if (here?.sea) c.L = here.id; return;
    case 'coral': c.s = c.kid ? 'drift' : here?.sea ? 'hide' : 'dry'; c.t = here?.sea ? 160 : 0; c.tx = c.ty = null; return;   // en agua salada vuelve a prenderse
    case 'urchin': case 'clam': c.s = here?.sea ? 'hide' : 'dry'; c.t = here?.sea ? 100 : 0; return;
    case 'leopard': c.go = null; c.dive = false;   // y sigue como la foca
    case 'seal': c.fish = null; c.way = null; c.s = wet ? 'swim' : 'back'; c.t = 0; return;
    case 'penguin': c.fish = null; c.way = null; c.go = null; c.s = wet ? 'swim' : 'stand'; return;
    case 'camazotz': c.s = 'rise'; return;                                  // abre las alas y sigue con lo suyo
    case 'dragon': c.meal = null; c.goal = null; c.s = 'home'; c.z = 0.1; return;   // abre las alas y se vuelve a su guarida
    case 'polar': c.way = null; c.go = null; c.meal = null; c.s = 'walk'; return;
    case 'jaguar': case 'anteater': case 'tortoise': c.s = 'walk'; c.hill = null; c.out = 1; return;
  }
}

// ---- el rayo ----
// Cae justo donde se tocó: a quien le da de lleno casi siempre lo mata, al de al lado lo quema, y en el agua la corriente
// llega más lejos. Prende lo que pueda arder (con lluvia se apaga enseguida). Devuelve { kind, dead }: qué se prendió y cuántos murieron.
export function strike(w, grid, rng, tick, x, y) {
  const i = tileAt(grid, x, y);
  if (i < 0) return null;
  const wet = wetAt(grid, i), lake = grid.lakeId?.[i] ?? -1, reach = wet ? 2.8 : 1.9;
  grid.bolt = { i, x, y, t: null, wet };                                  // lo dibuja render/weather.js y truena audio/life.js
  grid.boom = { x, y, until: tick + 35 };                                 // los que lo oyeron cerca salen corriendo (tornado.js)
  const harm = (px, py, low) => {                                        // qué parte de la vida le saca
    const d = Math.hypot(px - x, py - y), j = tileAt(grid, px, py);
    if (d > reach || (wet && (!low || !wetAt(grid, j) || (grid.lakeId?.[j] ?? -1) !== lake))) return 0;
    if (d < 0.7) return 0.85 + rng() * 0.6;
    return (wet ? 0.75 : 0.45) * (1 - d / reach) * (0.7 + rng() * 0.6);
  };
  let dead = 0;
  for (const e of w.query('Health', 'Position', 'Species')) {
    const b = w.get(e, 'Brain'); if (b?.inDen || b?.inside || !w.has(e, 'Mover')) continue;
    const p = w.get(e, 'Position'), k = harm(p.x, p.y, true); if (!k) continue;
    const H = w.get(e, 'Health'); H.hp -= H.max * k; singe(H, tick, Math.min(0.9, k), wet ? 0 : 40);
    if (H.hp <= 0) { H.cause = 'rayo'; dead++; } else { if (b) { remember(b, 'danger', x, y, tick, 1); b.asleep = false; b.nextThink = tick; } if (!wet && k > 0.5) w.add(e, 'OnFire', { until: tick + 40 }); }
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || c.away || c.k === 'ring' || c.k === 'stranded' || c.k === 'fish' || c.k === 'krill' || c.s === 'hib' || c.s === 'hole' || (c.k === 'bat' && c.s === 'roost')) continue;
    const k = harm(c.x, c.y - Math.min(1, c.z ?? 0) * 0.5, (c.z ?? 0) < 0.3) * (c.k === 'whale' ? 0.3 : 1); if (!k) continue;
    c.vh = Math.max(0, (c.vh ?? 1) - k); singe(c, tick, Math.min(0.9, k), wet ? 0 : 40);
    if (c.vh <= 0) { die(c, 'rayo'); dead++; } else if (c.mi) scared(c, x, y, tick, null, 1);
  }
  for (const b of grid.bugs ?? []) if (!b.gone && b.s !== 'in' && Math.hypot(b.x - x, b.y - y) < 0.7) die(b, 'rayo');
  if (wet) { for (let k = 0; k < 3; k++) burst(x + (rng() - 0.5) * 0.6, y, k ? 'splash' : 'steam'); return { kind: null, dead }; }
  burst(x, y, 'spark'); burst(x, y, 'spark'); burst(x, y, 'soil'); burst(x, y, 'smoke');
  if (grid.lava?.[i] > 0.02) return { kind: null, dead };
  const kind = fuelAt(grid, i, tick, structures(w, grid)), lit = kind && (kind !== 'stone' || rng() < 0.5) && ignite(grid, i, tick, kind, true);
  if (!lit && !grid.built[i] && grid.map.bio[i] >= FIRST_LAND) {          // la marca negra en el suelo
    if (grid.burnt) grid.burnt[i] = Math.max(grid.burnt[i], 40);
    if (grid.grass) grid.grass[i] = 0;
    if (grid.flower?.[i]) { grid.flower[i] = 0; grid.nectar[i] = 0; }
  }
  return { kind: lit ? kind : null, dead };
}

// ---- la lluvia ----
// Con el cielo limpio empieza a llover (y en la tierra nevada, a nevar); si ya llovía, despeja. Dura hasta la mañana, cuando el tiempo
// se sortea de nuevo (climate.js). Devuelve cómo quedó: 'rain' | 'clear'.
export function toggleRain(grid) {
  const on = grid.weather === 'rain';
  grid.weather = on ? 'clear' : 'rain';
  grid.storm = null; if (!on) { grid.dryDays = 0; grid.sun = null; grid.hot = false; }
  return grid.weather;
}
