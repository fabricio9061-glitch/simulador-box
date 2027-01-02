// Fuera de sí: qué hace el que le hizo caso a la voz que lo enloquece (world/whisper.js). Es la rabia furiosa de verdad: anda sin rumbo, se le tira a lo que se
// le cruce, sea grande o chico y hasta a los suyos, muerde unas pocas veces, lo deja y va por otro, y no le teme a nada. Al rato queda agotado y confundido.
// Cada uno a su manera (style): el valiente busca al más grande, el nervioso se le tira a lo que se mueve cerca y el inquieto anda lejos y ataca lo que encuentra.
// A los chicos de la gente no los toca nadie. Una persona fuera de sí pega sin matar a sus vecinos, y ellos pueden sujetarla (ai/jobs/brawl-jobs.js).
// Los grandes y la gente lo hacen con su tarea (ai/jobs/frenzy-jobs.js); acá está a quién elige cada uno y el cuerpo de los chicos y los insectos.
// Cómo reaccionan los demás: ai/senses.js (le escapan), ai/temper.js (devuelven el golpe o defienden a la cría) y ai/stand.js (los vecinos y los guardias).
import { gnat } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { hash } from '../core/rng.js';
import { floatText, burst } from '../core/fx.js';
import { lifeStage } from '../entities/spawn.js';
import { aName, mindOf } from '../ai/mind.js';
import { mindOfC, die, dozing } from './critter-mind.js';
import { hurtF } from '../ai/fight.js';
import { fighter, pickMove, bout } from '../ai/fight-moves.js?v=928';
import { standsUp, strike } from '../ai/temper.js';
import { halfOf } from './bodies-apart.js';
import { FEET } from './solid.js';
import { opinion } from './social.js';
import { wetAt } from './anywhere.js';
import { hooks, madOf } from './mad.js';

const TPD = TICKS_PER_DAY;
// Cómo se mueve cada uno de los chicos cuando se tira encima: [estado de moverse, casillas por tick]. wet: en el agua; dry: en tierra; air: volando; hop: a los saltos.
// El que no está acá no puede salir a atacar: vive pegado al fondo, enterrado, o es un enjambre entero (el krill).
export const GO = {
  duck: { wet: ['swim', 0.045], dry: ['go', 0.04] }, frog: { wet: ['sit', 0.04], dry: ['hop', 0.05], hop: 0.35 }, turtle: { wet: ['swim', 0.02], dry: ['crawl', 0.007] },
  seal: { wet: ['swim', 0.065], dry: ['crawl', 0.03] }, leopard: { wet: ['swim', 0.07], dry: ['crawl', 0.028] }, penguin: { wet: ['swim', 0.06], dry: ['walk', 0.035] }, caiman: { wet: ['float', 0.035], dry: ['trek', 0.045] }, polar: { wet: ['walk', 0.035], dry: ['walk', 0.075] },
  seaotter: { wet: ['swim', 0.05] }, kraken: { wet: ['swim', 0.045] }, axolotl: { wet: ['swim', 0.03], dry: ['land', 0.006] }, octopus: { wet: ['go', 0.032] }, pfish: { wet: ['swim', 0.045] }, tadpole: { wet: ['swim', 0.012] }, shark: { wet: ['swim', 0.06] }, whale: { wet: ['swim', 0.035] }, orca: { wet: ['swim', 0.07] },
  anteater: { dry: ['walk', 0.035] }, crab: { dry: ['walk', 0.045] }, scorpion: { dry: ['walk', 0.045] }, tortoise: { dry: ['walk', 0.014] }, squirrel: { dry: ['go', 0.06] }, hedgehog: { dry: ['walk', 0.036] }, chameleon: { dry: ['walk', 0.018] }, lizard: { dry: ['walk', 0.05] }, sloth: { dry: ['lost', 0.008] },
  monkey: { dry: ['walk', 0.055] }, jaguar: { dry: ['walk', 0.09] }, mole: { dry: ['walk', 0.03] },
  owl: { air: ['fly', 0.13] }, eagle: { air: ['climb', 0.14] }, vulture: { air: ['climb', 0.11] }, heron: { air: ['fly', 0.09] }, parrot: { air: ['fly', 0.11] }, fairy: { air: ['fly', 0.08] }, toucan: { air: ['fly', 0.08] }, swallow: { air: ['fly', 0.15] }, bat: { air: ['out', 0.14] }, camazotz: { air: ['soar', 0.11] },
  krill: { wet: ['swim', 0.012] }, bee: { air: ['back', 0.13] }, butterfly: { air: ['fly', 0.07] }, fly: { air: ['buzz', 0.12] }, dragonfly: { air: ['fly', 0.13] },
  hopper: { dry: ['hop', 0.07], hop: 0.3 }, cricket: { dry: ['hop', 0.06], hop: 0.2 }, ant: { dry: ['walk', 0.036] }, termite: { dry: ['go', 0.024] }, caterpillar: { dry: ['crawl', 0.007] }, beetle: { dry: ['walk', 0.026] }, spider: { dry: ['walk', 0.036] }, torito: { dry: ['walk', 0.03] }, nymph: { wet: ['creep', 0.02] },
};
// Lo que duele el picotazo o la mordida de un insecto, y lo que pesa entre ellos.
const STING = { bee: 1.2, spider: 0.9, ant: 0.3, torito: 0.3, beetle: 0.25, dragonfly: 0.2, nymph: 0.2 };
const GRIT = { torito: 5, spider: 5, dragonfly: 4, beetle: 4, nymph: 3.5, bee: 3, ant: 3, termite: 2, hopper: 1.5, cricket: 1.5, fly: 1, mosquito: 0.8, wriggler: 0.3, caterpillar: 0.7, butterfly: 0.6, maggot: 0.4, worm: 0.5, isoca: 0.7 };
const NAMES = { bee: 'abeja', spider: 'araña', ant: 'hormiga', torito: 'torito', beetle: 'escarabajo', dragonfly: 'libélula', nymph: 'libélula', termite: 'termita', hopper: 'saltamontes', cricket: 'grillo', fly: 'mosca', caterpillar: 'oruga', butterfly: 'mariposa' };
const REACH = { kraken: 1.7, whale: 1.6, orca: 1.1, shark: 0.6 };                     // la mitad del cuerpo de los que no están en bodies-apart.js
const DEEP = new Set(['kraken', 'pfish', 'shark', 'whale', 'orca', 'octopus', 'axolotl', 'tadpole', 'urchin', 'clam', 'nymph']);   // andan bajo el agua: desde afuera no se los alcanza
const SKIP = new Set(['krill', 'coral', 'ring', 'fish', 'stranded']);
const TUCKED = new Set(['hole', 'hib', 'under', 'den', 'pup', 'belly', 'ride', 'in', 'pupa', 'egg', 'deep', 'split', 'dry', 'climb', 'drift', 'beached', 'wing']);   // metido en su agujero, encima de la madre o a medio salir del capullo
const STILL = new Set(['rest', 'sit', 'perch', 'idle', 'stand', 'bask', 'nest', 'roost', 'sleep', 'hang', 'still', 'float', 'lie']);
export const isBug = x => GRIT[x?.k] != null;
const isE = x => typeof x === 'number';
const holder = (w, x) => (isE(x) ? w.get(x, 'Brain') : x);
const mindX = (w, x) => (isE(x) ? mindOf(w, x) : mindOfC(x));
export const at = (w, x) => (isE(x) ? w.get(x, 'Position') : x);
export const keyOf = x => (isE(x) ? x : x.e);
export const halfX = (w, x) => (isE(x) ? halfOf(w, x) : REACH[x.k] != null ? REACH[x.k] * (x.sz ?? 1) : isBug(x) ? 0.05 : halfOf(w, x));
const tile = (grid, x, y) => { const X = Math.floor(x), Y = Math.floor(y); return grid.inside(X, Y) ? Y * grid.w + X : -1; };
const wet = (grid, x, y) => wetAt(grid, tile(grid, x, y));
export const hidden = c => c.nb || c.lab || c.egg || c.deep || c.inMouth || c.net != null || c.k === 'wriggler' || c.wet && c.k === 'maggot' || (TUCKED.has(c.s) || gnat(c) && c.s === 'float') && !(c.k === 'orca' || c.k === 'eagle' || c.k === 'vulture' || c.k === 'jaguar') || c.k === 'bat' && c.s === 'roost';
// ¿Puede volverse loco? Los que tienen con qué moverse; ni los chicos de la gente ni las crías que van con la madre.
export const canRage = (w, o) => (o.e != null ? !(w.has(o.e, 'Person') && lifeStage(w, o.e) === 'young') : !!GO[o.c.k] && o.c.k !== 'krill' && !o.c.young);

// ¿Le puede dar ahora? El que está en su cueva, su agujero, bajo tierra o colgado sale de ahí a los apurones; el que está por parir, colgado de la madre,
// saliendo del capullo o atrapado no puede, y lo piensa después.
const HOME = new Set(['hole', 'hib', 'under', 'den', 'deep', 'roost']);
export const stuck = c => !(HOME.has(c.s) || c.deep && c.k === 'mole') && !!hidden(c) || !!(c.nb || c.lab || c.inMouth || c.net != null);

// ---- entrar y salir ----
// Cuánto le dura (de 2 a 4 minutos a velocidad normal) y cómo le da sale de su carácter.
export function goMad(w, o, tick) {
  const x = o.e ?? o.c, b = holder(w, x), m = mindX(w, x), roam = (m.curious + m.active) / 2;
  const style = m.bold >= m.nervous && m.bold >= roam ? 'bravo' : m.nervous >= roam ? 'asustado' : 'andariego';
  b.ease = undefined; b.ire = null; b.retreat = null; b.brawl = null; b.stand = null;
  b.mad = { at: tick, until: tick + Math.round(TPD * (0.34 + 0.2 * m.active + 0.1 * hash(keyOf(x), tick, 921))), style, n: 0, hits: 0, foe: null, last: null, next: 0, over: null };
  if (o.e == null) return b.mad;
  b.asleep = b.resting = false; b.nextThink = tick; b.alarm = null; b.aware = null;
  const M = w.get(o.e, 'Mood'); if (M) M.break = null;
  return b.mad;
}
// Se le pasó (solo, porque lo sujetaron o porque la voz lo calmó): queda rendido y con los nervios de punta. soft: lo calmaron, y no queda tan mal.
export function comeRound(w, o, tick, soft = false) {
  const x = o.e ?? o.c, b = holder(w, x), M = b.mad; if (!M || M.over != null || M.z) return;   // (a un zombie no se le pasa: world/zombie.js)
  M.over = tick; M.foe = null;
  if (o.e == null) { b.ve = Math.min(b.ve ?? 1, soft ? 0.5 : 0.25); if (b.vt) b.vt.stress = soft ? 0.1 : Math.max(b.vt.stress ?? 0, 0.6); return; }
  const n = w.get(o.e, 'Needs'), V = w.get(o.e, 'Vital'), S = w.get(o.e, 'Mood');
  if (n) n.energy = Math.min(n.energy, soft ? 0.5 : 0.22);
  if (V) V.stress = soft ? 0.1 : Math.max(V.stress, 0.6);
  if (S) S.stress = soft ? Math.min(S.stress, 0.2) : Math.min(0.7, S.stress + 0.25);
  b.nextThink = tick; if (w.get(o.e, 'Mover')) w.get(o.e, 'Mover').run = false;
}

// ---- a quién se le tira ----
let N = { w: null, at: -1e9, list: [] };
export function around(w, grid, tick) {
  if (N.w === w && tick >= N.at && tick - N.at < 8) return N.list;
  const list = [];
  for (const e of w.query('Species', 'Position', 'Health')) {
    const b = w.get(e, 'Brain'), M = w.get(e, 'Mover');
    if (w.has(e, 'Carcass') || !b || b.inside || b.inDen || b.inTavern || b.burrow != null || b.canoe != null || b.over || M?.aloft || ['FishBoat', 'WhaleHunt', 'Umiak'].includes(b.job?.type)) continue;
    const person = w.has(e, 'Person'); if (person && lifeStage(w, e) === 'young') continue;
    list.push({ x: e, k: e, id: w.get(e, 'Species').id, p: w.get(e, 'Position'), person, go: !!M?.path?.length });
  }
  for (const c of grid.critters ?? []) if (!c.gone && !c.away && !c.aloft && !SKIP.has(c.k) && c.e != null && !hidden(c)) list.push({ x: c, k: c.e, id: c.k, p: c, go: !STILL.has(c.s) && !dozing(c) });
  for (const b of grid.bugs ?? []) if (!b.gone && !b.aloft && b.e != null && !hidden(b)) list.push({ x: b, k: b.e, id: b.k, p: b, bug: true, go: !STILL.has(b.s) });
  N = { w, at: tick, list };
  return list;
}
const kinOf = (w, x, o) => {                                              // su pareja, sus padres, sus crías
  if (isE(x) !== isE(o)) return false;
  if (!isE(x)) return x.mom === o || o.mom === x || x.mate === o || o.mate === x;
  const f = w.get(x, 'Family'), g = w.get(o, 'Family');
  return f?.partner === o || f?.mother === o || f?.father === o || g?.mother === x || g?.father === x;
};
export const alive = (w, x) => x != null && (isE(x) ? w.has(x, 'Health') && w.has(x, 'Position') && !w.has(x, 'Carcass') && w.get(x, 'Health').hp > 0 : !x.gone && !x.away);
// ¿Lo puede alcanzar con el cuerpo que tiene? K: cómo se mueve (los grandes, por tierra).
export function within(grid, K, o) {
  if (K.air) return !DEEP.has(o.id);
  if ((o.p.z ?? 0) > 0.8 && !(K.wet && wet(grid, o.p.x, o.p.y))) return false;   // volando, o arriba de un árbol
  const w = wet(grid, o.p.x, o.p.y);
  return w ? !!K.wet : !!K.dry;
}
const LAND = { dry: true };
// El que más le tienta ahora, o null. near: hasta dónde lo busca. Los suyos quedan para lo último.
export function pickFoe(w, grid, x, tick, far = 14, K = LAND) {
  const b = holder(w, x), M = b.mad, p = at(w, x), me = keyOf(x), big = halfX(w, x), bug = !isE(x) && isBug(x), person = isE(x) && w.has(x, 'Person');
  const mine = b.job?.home ?? null; let best = null, bs = Infinity;
  for (const o of around(w, grid, tick)) {
    if (o.k === me || !alive(w, o.x)) continue;
    const dx = o.p.x - p.x, dy = o.p.y - p.y; if (dx > far || dx < -far || dy > far || dy < -far) continue;
    const d = Math.hypot(dx, dy); if (d > far || (M.shun?.[o.k] ?? 0) > tick || mine && Math.hypot(o.p.x - mine[0], o.p.y - mine[1]) > far * 1.5 || !within(grid, K, o)) continue;
    let s = d;
    if (o.k === M.last) s += 6;                                           // ya se la dio a ese: va por otro
    if (kinOf(w, x, o.x)) s += 10;
    else if (person && o.person) { const v = opinion(w, x, o.x); s += v > 0 ? v * 7 : v * 5; }
    if (o.bug && !bug) s += 3.5;                                          // un bicho, solo si lo tiene encima
    if (M.style === 'bravo') s -= Math.min(4, 2.5 * halfX(w, o.x) / Math.max(0.1, big));
    else if (M.style === 'asustado') s += o.go ? -2.5 : 2;
    else s += hash(o.k, me, Math.floor(tick / 60)) * 8;
    if (s < bs) { bs = s; best = o.x; }
  }
  M.foe = best == null ? null : keyOf(best); M.hits = 0; M.chase = 0; M.most = 2 + Math.floor(hash(me, tick, 922) * 3);
  return best;
}
export const shun = (M, k, until) => { M.shun = { ...Object.fromEntries(Object.entries(M.shun ?? {}).filter(([, t]) => t > until - 400).slice(-6)), [k]: until }; };
// Ya lo mordió bastante, o no hay cómo llegarle: lo deja.
export function leaveFoe(M, tick, no = false) { if (M.foe != null) { M.last = M.foe; if (no) shun(M, M.foe, tick + 300); } M.foe = null; }

// ---- el golpe ----
export { hooks };
const CROSS = { v: 1, fear: 0, why: 'locura' };
// Le pega una vez, con lo que tenga. Lo que hace el otro lo decide el otro.
export function lash(w, grid, rng, tick, x, F) {
  const M = holder(w, x).mad, q = at(w, F), bugX = !isE(x) && isBug(x), bugF = !isE(F) && isBug(F); let dead = false;
  if (bugF) {
    const o = GRIT[F.k], k = bugX ? 0.45 * GRIT[x.k] / (GRIT[x.k] + o) : 0.55;
    burst(q.x, q.y - (F.z ?? 0), 'dust');
    if (rng() < k) die(F, bugX ? NAMES[x.k] ?? x.k : `${aName(isE(x) ? w.get(x, 'Species').id : x.k)} fuera de sí`); dead = !!F.gone;
    if (!isE(x)) x.hitAt = tick;
  } else if (bugX) {
    x.hitAt = tick; const pain = STING[x.k] ?? 0.05;
    if (pain > 0.15) floatText(q.x, q.y - 0.9 - (q.z ?? 0), '¡Ay!', '#ffb070');
    dead = hurtF(w, F, pain * (0.6 + 0.8 * rng()) * (isE(F) ? 1 : 0.4), NAMES[x.k] ?? x.k);
    if (isE(F)) { const b = w.get(F, 'Brain'); if (b && pain > 0.8 && !madOf(b, tick) && mindOf(w, F).nervous > 0.45) { b.retreat = { x: x.x, y: x.y, until: tick + 50 }; b.nextThink = tick; } }   // el nervioso sale corriendo; el otro la espanta
  } else {
    strike(w, grid, rng, tick, x, F, { ...CROSS }); dead = !alive(w, F);
  }
  if (!isE(F) && !dead && !madOf(F, tick) && !F.wrath && !standsUp(w, F, x, tick) && (!bugX || (STING[x.k] ?? 0) > 0.5)) hooks.flee?.(F, { x: at(w, x).x, y: at(w, x).y, k: isE(x) ? w.get(x, 'Species').id : bugX ? null : x.k }, tick);
  M.hits++; if (M.hits === 1) M.n++;
  if (dead || M.hits >= M.most) leaveFoe(M, tick);
  return dead;
}

// Se acuerda de en qué estaba, para volver después, y suelta lo que tenía entre manos.
export function begin(c, M, rng) {
  M.o = { x: c.x, y: c.y, z: c.z ?? 0, s: c.s, cp: c.cp, via: c.via, tx: c.tx, ty: c.ty, land: c.land, climb: c.climb, deep: c.deep, plug: c.plug }; if (c.deep || HOME.has(c.s)) burst(c.x, c.y, 'dust', rng); c.deep = c.plug = false; M.trail = [[c.x, c.y]];
  c.prey = null; c.wrath = null; c.ire = null; c.spo = null; c.clash = null; c.via = null; if (c.cp != null) c.cp = null; if (c.climb) c.climb = false;
}

// ---- el cuerpo de los chicos ---- (critters.js, whales.js, orcas.js e insects.js, antes de su paso de siempre). true: este tick fue de la locura.
export function frenzyStep(w, grid, rng, c, tick) {
  const M = c.mad; if (!M || (M.over != null && !M.o)) return false;
  if (M.z) return hooks.undead?.(w, grid, rng, c, tick) ?? false;
  const K = GO[c.k]; if (!K) return false;
  if (!M.o) {                                                             // recién le da: se acuerda de en qué estaba, para volver
    if (M.over != null || stuck(c)) return false;                         // (metido en su agujero: cuando salga)
    begin(c, M, rng);
  }
  if (M.over != null) return comeHome(grid, c, K, tick);
  c.ve = Math.max(0.05, (c.ve ?? 1) - 0.00015);
  if (!K.air && (c.z ?? 0) > 0.05 && !K.hop) { c.z = Math.max(0, c.z - 0.06); return true; }   // estaba en una rama: se larga
  const far = REACH[c.k] ? 24 : K.air ? 14 : Math.min(12, Math.max(3, (K.dry ?? K.wet)[1] * 260));
  let F = M.foe == null ? null : w.has(M.foe, 'Critter') ? w.get(M.foe, 'Critter') : M.foe;
  if (F != null && (!alive(w, F) || !within(grid, K, { id: isE(F) ? '' : F.k, p: at(w, F) }) || Math.hypot(at(w, F).x - M.o.x, at(w, F).y - M.o.y) > far * 1.6)) { leaveFoe(M, tick); F = null; }
  if (F == null && tick >= (M.next ?? 0)) { M.next = tick + 14; F = pickFoe(w, grid, c, tick, far, K); c.spo = null; M.mv = null; }
  if (F == null) { roam(grid, rng, c, K, M, tick, far); return true; }
  const p = at(w, F), q = isE(F) && !K.air ? { x: p.x, y: p.y + FEET, z: 0 } : { x: p.x, y: p.y, z: isE(F) ? 0.5 : p.z ?? 0 };
  const L = halfX(w, c) + halfX(w, F) + 0.08, side = c.x < q.x ? -1 : 1, d = Math.hypot(q.x - c.x, q.y - c.y);
  const sided = !K.air && !isBug(c) && L > 0.45, gx = sided ? q.x + side * L * 0.9 : q.x, close = sided ? Math.hypot(gx - c.x, q.y - c.y) < (REACH[c.k] ?? 0.25) : d < Math.max(0.16, L * 0.8);
  const claws = fighter(w, c); if (claws && !M.mv) M.mv = pickMove({ w, rng }, c, F);
  if (claws) c.spo = bout(w, c, F, close ? 'fight' : 'come', { hit: tick - (c.hitAt ?? -99) < 12, move: M.mv, next: close ? M.blow : undefined, hitAt: c.hitAt, did: M.did });
  if (K.air) c.z = (c.z ?? 0) + Math.max(-0.08, Math.min(0.08, Math.max(isBug(c) ? 0.15 : 0.35, q.z + 0.15) - (c.z ?? 0)));
  if (!close) {
    if (!move(grid, c, K, gx, q.y, 1, M)) M.stuck = (M.stuck ?? 0) + 1; else M.stuck = 0;
    if (M.stuck > 12 || ++M.chase > 220) { leaveFoe(M, tick, true); M.stuck = 0; }
    M.blow = null; return true;
  }
  if (Math.abs(q.x - c.x) > 0.05) c.face = q.x > c.x ? 1 : -1;
  if (K.hop) c.z = 0;
  M.blow ??= tick + 6;                                                    // toma impulso: el primer golpe se ve venir
  if (tick < M.blow) return true;
  M.blow = tick + 20 + Math.floor(rng() * 12); M.chase = 0;
  lash(w, grid, rng, tick, c, F);
  if (claws) { M.did = M.mv; M.mv = pickMove({ w, rng }, c, F); }
  if (M.foe == null) M.next = tick + 12 + Math.floor(rng() * 20);
  return true;
}
// Sin nadie a mano: va y viene sin rumbo, a los apurones.
function roam(grid, rng, c, K, M, tick, far) {
  if (M.gx == null || tick >= M.turn || Math.hypot(M.gx - c.x, M.gy - c.y) < 0.3) {
    const a = rng() * 6.283, r = Math.min(4, 1 + far * 0.3); M.gx = c.x + Math.cos(a) * r; M.gy = c.y + Math.sin(a) * r * 0.7; M.turn = tick + 20 + Math.floor(rng() * 50);
    if (Math.hypot(M.gx - M.o.x, M.gy - M.o.y) > far) { M.gx = M.o.x; M.gy = M.o.y; }
  }
  if (K.air) c.z = (c.z ?? 0) + Math.max(-0.05, Math.min(0.05, 0.8 - (c.z ?? 0)));
  if (!move(grid, c, K, M.gx, M.gy, 0.8, M)) M.gx = null;
}
// Un paso hacia ahí, por donde su cuerpo puede. false: no hay por dónde.
export function move(grid, c, K, x, y, k, M) {
  if (c.k === 'seaotter') c.prone = true;                                 // apurada, panza abajo
  const here = K.air ? 'air' : K.wet && (!K.dry || wet(grid, c.x, c.y)) ? 'wet' : 'dry', [s, v0] = K[here], v = v0 * k * (c.sk ?? 1), dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy);
  if (d < 0.02) return true;
  const q = Math.min(1, v / d), ok = (a, b) => { const i = tile(grid, a, b); if (i < 0) return false; if (K.air) return true; return wetAt(grid, i) ? !!K.wet : !!K.dry && grid.terrainPassable(Math.floor(a), Math.floor(b)); };
  let nx = c.x + dx * q, ny = c.y + dy * q;
  if (!ok(nx, ny)) { if (Math.abs(dx) > 0.05 && ok(c.x + Math.sign(dx) * v, c.y)) { nx = c.x + Math.sign(dx) * v; ny = c.y; } else if (Math.abs(dy) > 0.05 && ok(c.x, c.y + Math.sign(dy) * v)) { nx = c.x; ny = c.y + Math.sign(dy) * v; } else return false; }
  c.x = nx; c.y = ny; c.hx = dx / d; c.hy = dy / d; if (Math.abs(dx) > d * 0.15) c.face = dx > 0 ? 1 : -1;
  c.s = s; c.tx = x; c.ty = y; c.t = Math.max(c.t ?? 0, 5);
  if (c.k === 'duck') c.land = !wet(grid, nx, ny);
  if (c.k === 'orca' || c.k === 'whale') c.dp = (c.dp ?? 0.2) + (0.08 - (c.dp ?? 0.2)) * 0.05;   // a flor de agua
  if (K.hop && here === 'dry') { M.beat = (M.beat ?? 0) + 0.24; c.z = Math.abs(Math.sin(M.beat)) * K.hop; } else if (!K.air) c.z = 0;
  if (!K.air && M.trail) {                                                 // por dónde vino, sin las vueltas de más: así encuentra cómo volver
    const T = M.trail, z = T[T.length - 1];
    if (M.over == null && Math.hypot(nx - z[0], ny - z[1]) > 0.9) { const i = T.findIndex(t => Math.hypot(nx - t[0], ny - t[1]) < 0.8); if (i >= 0) T.length = i + 1; else T.push([nx, ny]); }
  }
  return true;
}
// Se le pasó: vuelve despacio adonde estaba, y sigue con su vida.
function comeHome(grid, c, K, tick) {
  const M = c.mad, O = M.o; c.spo = null; M.back = (M.back ?? 0) + 1;
  const T = M.trail ?? [], g = !K.air && T.length ? T[T.length - 1] : [O.x, O.y], d = Math.hypot(g[0] - c.x, g[1] - c.y);
  if (K.air) c.z = (c.z ?? 0) + Math.max(-0.06, Math.min(0.06, O.z - (c.z ?? 0)));
  const v = (K.air ?? K.dry ?? K.wet)[1] * 0.6;
  if (d > Math.max(0.05, v)) { if (!move(grid, c, K, g[0], g[1], 0.6, M) && ++M.back) M.back += 20; if (M.back < 2600) return true; }
  if (d <= Math.max(0.05, v) && !K.air && T.length > 1) { T.pop(); return true; }
  if (Math.abs((c.z ?? 0) - O.z) > 0.08 && M.back < 2600) { if (!K.air) c.z = (c.z ?? 0) + Math.max(-0.04, Math.min(0.04, O.z - (c.z ?? 0))); return true; }   // y vuelve a treparse
  Object.assign(c, { x: O.x, y: O.y, z: O.z, s: O.s, tx: O.tx, ty: O.ty, t: Math.max(c.t ?? 0, 20), calmAt: tick + 120 });
  if (O.cp !== undefined) c.cp = O.cp; if (O.climb) c.climb = O.climb; if (O.land !== undefined) c.land = O.land; if (O.deep) c.deep = true; if (O.plug) c.plug = true; if (O.via) c.via = O.via;
  M.o = null; M.trail = null; return true;
}
