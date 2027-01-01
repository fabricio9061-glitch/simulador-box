// La comida se defiende. Cuando un cazador está comiendo (o cuida lo que cazó) y otro que no es de los suyos se arrima, no
// comen juntos: pasa lo que pasa en la vida real.
//   1. El que llega mira quién hay. Si el otro es mucho más fuerte, ni se acerca: espera lejos a que deje las sobras.
//   2. Si se anima, se plantan frente a frente: gruñen, muestran los dientes, abren las alas. El que está comiendo deja de
//      comer y se para sobre la presa. Casi siempre se arregla ahí: uno de los dos afloja.
//   3. Si los dos insisten, pelean. A los pocos golpes el que la pasa peor suelta y se va herido (muy rara vez muere alguno).
//   4. El que perdió o no se animó espera a unos pasos, echado, cambiando de lugar; a veces se arrima de más y lo gruñen.
//      Cuando el fuerte se llena y se va, se acerca a comer lo que quedó. Si tarda mucho, se cansa y sale a buscar otra cosa.
// Solo comen juntos los de la misma familia, manada, piara o colonia. Cuánto se anima cada uno sale de su cabeza: la fuerza
// de los dos (y de los que los acompañan), cómo está de herido, su valentía, el hambre, lo que le pasó antes con esa clase
// de animal, y si la presa la cazó él. Vale para todos los que comen de un cuerpo: los grandes (entidades: lobo, zorro, oso,
// serpiente, jabalí, chancho) y las criaturas (jaguar, cocodrilo, águila, búho, buitre, cangrejo). Los tiburones se turnan
// solos alrededor de una ballena (world/critters.js: sharkStep).
//
// La mesa de cada cadáver, las disputas y los que esperan viven en grid.spoils (no se guardan con la partida).
import { deepAt } from '../world/bird-haul.js';
import { fighter, pickBoth, landed, hugging, HUG, bout } from './fight-moves.js?v=869';
import { forceOf } from '../world/mettle.js?v=869';
import { floatText, burst } from '../core/fx.js';
import { SPECIES } from '../data/species.js';
import { lifeStage } from '../entities/spawn.js';
import { mindOf, aName } from './mind.js';
import { mindOfC, dozing } from '../world/critter-mind.js';
import { learnFear, fearOf } from './learning.js';
import { DEFENSE, bodyOf, hurtF } from './fight.js';
import { KEEP, claim, forgetKill } from './larder.js';
import { bodyFood, FEET } from './reach.js';
import { kin } from './herd.js';
import { samePride } from './pride.js';
import { findPath } from './pathfinding.js';
import { calmOf } from '../world/mad.js';

// Cuánto impone cada uno (un lobo solo contra un oso no tiene chance; cuatro lobos, sí).
const HEFT = { camazotz: 260, dragon: 420, lion: 88, dog: 15, cat: 2.5, ratel: 30, polar: 125, bear: 100, jaguar: 75, caiman: 75, boar: 40, wolf: 38, pig: 28, cerdoli: 34, eagle: 11, fox: 10, vulture: 8, snake: 6, viper: 4, cobra: 8, boa: 14, owl: 4, crab: 0.4 };
// Medio cuerpo, para plantarse frente a frente sin encimarse.
const WIDE = { camazotz: 0.9, dragon: 1.1, lion: 0.75, dog: 0.5, cat: 0.3, ratel: 0.42, polar: 0.85, bear: 0.75, jaguar: 0.68, caiman: 0.9, boar: 0.55, wolf: 0.6, pig: 0.52, cerdoli: 0.54, eagle: 0.42, fox: 0.45, vulture: 0.42, snake: 0.35, viper: 0.26, cobra: 0.38, boa: 0.5, owl: 0.25, crab: 0.15 };
const ROAR = { camazotz: '¡SKRIII!', dragon: '¡GROAAAR!', lion: '¡Rroaar!', dog: '¡Grrr!', cat: '¡Jssss!', ratel: '¡Jrrrrak!', polar: '¡GRAAA!', bear: '¡GRAAA!', jaguar: '¡Rrraaar!', caiman: '¡Jjjsss!', boar: '¡Grrr-oinc!', wolf: '¡Grrr!', pig: '¡Grrr-oinc!', cerdoli: '¡Grrr-oinc!', eagle: '¡Kiii!', fox: '¡Grrr!', vulture: '¡Craaa!', snake: '¡Sss!', viper: '¡Sss!', cobra: '¡Sss!', boa: '¡Sss!', owl: '¡Craaa!' };
const COLONY = new Set(['wolf', 'boar', 'pig', 'cerdoli', 'vulture', 'crab']);       // la manada, la piara, la colonia: comen todos juntos
const WAITS = new Set(['lion', 'dog', 'cat', 'wolf', 'fox', 'bear', 'boar', 'pig', 'cerdoli', 'jaguar']);  // los que se quedan cerca esperando las sobras (los que vuelan vuelven solos)
const SEE = 5.5, HOLD = 4;                                                // desde dónde se miden; hasta dónde la presa sigue siendo suya
const COME = 160, TALK = 75, NERVE = 0.5;

let S = null, W0 = null;                                                             // la mesa de esta isla
const fresh = () => ({ at: new Map(), hold: new Map(), feuds: new Map(), who: new Map(), waits: new Map(), shy: new Map(), calm: new Map() });
const tally = (grid, k) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + 1; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const cap = s => s[0].toUpperCase() + s.slice(1);
const isE = x => typeof x === 'number';
const keyOf = x => isE(x) ? x : x.e;
const idOf = (w, x) => isE(x) ? w.get(x, 'Species')?.id : x.k;
const posOf = (w, x) => isE(x) ? w.get(x, 'Position') : x;
const mind = (w, x) => isE(x) ? mindOf(w, x) : mindOfC(x);
const learner = (w, x) => isE(x) ? w.get(x, 'Brain') : x;
const hungerOf = (w, x) => isE(x) ? w.get(x, 'Needs')?.hunger ?? 1 : x.vf ?? 1;
const femOf = (w, x) => (isE(x) ? w.get(x, 'Sex')?.sex : x.sex) === 'F';
const healthOf = (w, x) => { if (!isE(x)) return x.vh ?? 1; const h = w.get(x, 'Health'); return h ? h.hp / h.max : 0; };
const alive = (w, x) => isE(x) ? w.has(x, 'Brain') && !w.has(x, 'Carcass') && (w.get(x, 'Health')?.hp ?? 0) > 0 : !x.gone;
const youngOf = (w, x) => isE(x) ? lifeStage(w, x) === 'young' : !!x.young;

// ¿Son de los suyos? (comen juntos sin pelear)
function friends(w, a, b) {
  const id = idOf(w, a);
  if (id !== idOf(w, b)) return false;
  if (COLONY.has(id)) return true;
  if (isE(a)) return kin(w, a, b) || parents(w, a, b) || (id === 'lion' || id === 'gorilla') && samePride(w, a, b);
  return a.mom === b || b.mom === a || (a.mom && a.mom === b.mom) || a.mate === b || b.mate === a;
}
// ¿Tienen cachorros juntos? (la pareja de zorros)
function parents(w, a, b) {
  for (const o of w.query('Family')) { const f = w.get(o, 'Family'); if ((f.mother === a && f.father === b) || (f.mother === b && f.father === a)) return true; }
  return false;
}
const might = (w, x) => (HEFT[idOf(w, x)] ?? 5) * (isE(x) ? w.get(x, 'Genes')?.size ?? 1 : x.sz ?? 1) * forceOf(w, x) * (0.35 + 0.65 * healthOf(w, x)) * (youngOf(w, x) ? 0.35 : 1);
// La fuerza de él y de los suyos que están en la mesa.
function side(w, x, list) {
  let s = might(w, x);
  for (const o of list) if (o.x !== x && o.d < 5 && friends(w, x, o.x)) s += 0.8 * might(w, o.x);
  return s;
}
// Las ganas de plantarse (0,5: se anima). holds: está parado sobre la presa.
function nerve(w, x, foe, ratio, car, holds, tick) {
  const m = mind(w, x), L = learner(w, x); if (calmOf(L, tick)) return -1;   // en paz: no pelea por la comida, la deja o espera su turno
  return 0.5 + 0.35 * Math.log2(Math.max(0.01, ratio)) + 0.3 * (m.bold - 0.5) + 0.8 * clamp(0.45 - hungerOf(w, x), -0.1, 0.35)
    + (car.own === keyOf(x) ? 0.2 : 0) + (holds ? 0.18 : -0.12) - (L ? 0.3 * fearOf(L, idOf(w, foe), tick) : 0);
}

// ---- quién está en la mesa de cada cadáver ----
// at: 'eat' (con la boca en la presa), 'come' (yendo a comer), 'guard' (cuida lo suyo), 'wait' (esperando su turno).
function tables(w, grid) {
  const T = new Map();
  const add = (ce, x, at) => {
    const car = w.has(ce, 'Carcass') ? w.get(ce, 'Carcass') : null;
    if (!car || car.den != null || car.meat <= 0.5) return;                // (lo que el zorro les dejó a sus cachorros se cuida en la madriguera)
    const q = w.get(ce, 'Position'), p = posOf(w, x), d = Math.hypot(p.x - q.x, p.y - (isE(x) ? 0 : FEET) - q.y);
    let l = T.get(ce); if (!l) T.set(ce, l = []);
    l.push({ x, at, d });
  };
  for (const e of w.query('Brain', 'Species', 'Position')) {
    const b = w.get(e, 'Brain'), j = b.job, id = w.get(e, 'Species').id;
    if (HEFT[id] == null || w.has(e, 'Carcass')) continue;
    if (j?.type === 'Hunt' && j.target != null && w.has(j.target, 'Carcass')) add(j.target, e, j.eat ? 'eat' : 'come');
    else if (j?.type === 'Root' && j.t?.kind === 'carc') add(j.t.e, e, j.ate ? 'eat' : 'come');
    else if (b.kill && w.has(b.kill.e, 'Carcass') && (j?.type === 'Larder' || b.asleep)) add(b.kill.e, e, b.asleep ? 'sleep' : 'guard');
  }
  for (const c of grid.critters ?? []) {
    if (c.gone || HEFT[c.k] == null || (c.young && c.mom)) continue;
    if (c.k === 'vulture') { if (c.carc != null && c.s !== 'climb' && c.s !== 'soar') if (c.s !== 'haul' && c.s !== 'grab') add(c.carc, c, c.s === 'eat' ? 'eat' : c.s === 'wait' ? 'wait' : 'come'); continue; }
    if (c.k === 'crab') { if (c.meal != null && (c.s === 'eat' || c.toMeal)) add(c.meal, c, c.s === 'eat' ? 'eat' : 'come'); continue; }
    if (c.meal != null && (c.s === 'eat' || c.s === 'drag')) add(c.meal, c, 'eat');
    else if (c.k === 'polar' && c.s === 'scav' && c.meal != null) add(c.meal, c, 'come');
    else if (c.k === 'jaguar' && c.s === 'stalk' && c.prey?.kind === 'carrion') add(c.prey.e, c, 'come');
    else if (c.k === 'eagle' && c.s === 'dive' && c.prey?.id === 'carrion') add(c.prey.q, c, 'come');
    else if (c.kill && (c.k === 'jaguar' || c.k === 'polar' || c.k === 'caiman' || c.k === 'owl' || c.k === 'dragon') && w.has(c.kill.e, 'Carcass')) {
      if (c.toKill || c.s === 'cache') add(c.kill.e, c, 'come'); else if ((c.z ?? 0) < 0.3 && c.k !== 'owl') add(c.kill.e, c, dozing(c) ? 'sleep' : 'guard');
    }
  }
  return T;
}
const present = o => o.at === 'eat' ? o.d < HOLD : o.at === 'guard' ? o.d < HOLD : false;

// Cada tick, desde systems/ai.js.
export function spoilsTick(w, grid, rng, tick) {
  S = grid.spoils ??= fresh(); W0 = w;
  for (const F of [...S.feuds.values()]) feudStep(w, grid, rng, tick, F);
  if (tick % 6) return;
  if (tick % 600 === 0) { for (const M of [S.shy, S.calm, S.waits]) for (const [k, v] of M) if ((v.until ?? v) < tick) M.delete(k); for (const ce of S.hold.keys()) if (!w.has(ce, 'Carcass')) S.hold.delete(ce); }
  S.at = tables(w, grid);
  for (const [ce, list] of S.at) {
    if (S.feuds.has(ce)) continue;
    const car = w.get(ce, 'Carcass');
    // El dueño dormido al lado se despierta si otro le come la presa.
    for (const o of list) if (o.at === 'sleep' && o.d < 3.5 && list.some(q => q.at === 'eat' && q.d < 2.5 && !friends(w, o.x, q.x)) && rng() < 0.12) {
      if (isE(o.x)) { const b = w.get(o.x, 'Brain'); b.asleep = false; o.at = 'guard'; } else o.at = 'guard';
    }
    const was = S.hold.get(ce);
    const hold = list.find(o => keyOf(o.x) === was && present(o)) ?? list.find(o => car.own === keyOf(o.x) && present(o)) ?? list.filter(present).sort((a, b) => a.d - b.d)[0];
    if (!hold) { S.hold.delete(ce); continue; }
    S.hold.set(ce, keyOf(hold.x));
    if (list.length < 2) continue;
    for (const o of list) {
      if (o === hold || o.at === 'sleep' || o.d > (o.at === 'guard' ? HOLD : SEE) || friends(w, o.x, hold.x)) continue;
      if (o.at === 'wait' && (tick < (o.x.askAt ?? 0) || !(o.x.askAt = tick + 240))) continue;   // el buitre que espera vuelve a pensarlo cada tanto
      if ((flier(o.x) || flier(hold.x)) && deepAt(grid, w.get(ce, 'Position').x, w.get(ce, 'Position').y)) { if (o.at !== 'wait' && flier(o.x)) yieldFood(w, grid, rng, tick, o.x, ce, hold.x, 'see'); continue; }   // en el agua honda las aves no se plantan a discutir
      const mine = side(w, o.x, list), theirs = side(w, hold.x, list), calm = tick < (S.calm.get(pair(o.x, hold.x)) ?? 0);
      if (calm || nerve(w, o.x, hold.x, mine / theirs, car, false, tick) < NERVE) { if (o.at !== 'wait') yieldFood(w, grid, rng, tick, o.x, ce, hold.x, 'see'); continue; }
      if (nerve(w, hold.x, o.x, theirs / mine, car, true, tick) < 0.12) {   // ni lo discute: el que comía ve venir al grande y se corre
        const p = posOf(w, o.x), id = idOf(w, o.x);
        if (o.d > 3.2) continue;                                           // (cuando lo tiene cerca)
        if (ROAR[id]) floatText(p.x, p.y - 1.2, ROAR[id], '#ffd890');
        tally(grid, 'comidaEcha');
        for (const q of list) if (q.at !== 'wait' && q.x !== o.x && !friends(w, q.x, o.x)) yieldFood(w, grid, rng, tick, q.x, ce, o.x, 'robbed');
        take(w, ce, car, o.x, tick);
        break;
      }
      open(w, grid, rng, tick, ce, o, hold, list);
      break;
    }
  }
}
const flier = x => !isE(x) && (x.k === 'eagle' || x.k === 'vulture' || x.k === 'owl');
const pair = (a, b) => { const i = keyOf(a), j = keyOf(b); return i < j ? `${i}|${j}` : `${j}|${i}`; };

// ---- la disputa ----
function open(w, grid, rng, tick, ce, o, hold, list) {
  const F = { ce, kid: w.get(ce, 'Carcass').kid, a: o.x, h: hold.x, stage: 'come', t: 0, blows: 0, hurtA: 0, hurtH: 0, hitAt: -99, hit: null, allyA: [], allyH: [], talk: TALK + Math.floor(rng() * 40) };
  const q = bodyFood(w, ce), pa = posOf(w, o.x), ok = (x, y) => grid.terrainPassable(Math.floor(x), Math.floor(y));
  F.side = pa.x >= q.x ? 1 : -1;
  F.hx = q.x + F.side * 0.3; F.hy = q.y + 0.14;                            // el que la tiene, parado sobre la presa (delante, para que se lo vea)
  if (idOf(w, hold.x) === 'caiman' || !ok(F.hx, F.hy)) { const p = posOf(w, hold.x); F.hx = p.x; F.hy = p.y + (isE(hold.x) ? FEET : 0); F.side = pa.x >= F.hx ? 1 : -1; }
  const gap = WIDE[idOf(w, hold.x)] + WIDE[idOf(w, o.x)] + 0.5;
  if (!ok(F.hx + F.side * gap, F.hy)) { if (ok(F.hx - F.side * gap, F.hy)) F.side = -F.side; else F.dy = ok(F.hx, F.hy + 1.3) ? 1.3 : ok(F.hx, F.hy - 1.3) ? -1.3 : 0; }
  for (const c of list) if (c.x !== o.x && c.x !== hold.x && isE(c.x) && c.d < 5 && c.at !== 'sleep') {   // los suyos se paran al lado
    if (friends(w, c.x, o.x) && F.allyA.length < 3) F.allyA.push(c.x); else if (friends(w, c.x, hold.x) && F.allyH.length < 3) F.allyH.push(c.x);
  }
  S.feuds.set(ce, F);
  for (const [x, role] of members(F)) {
    S.who.set(keyOf(x), { F, role }); S.waits.delete(keyOf(x));
    if (isE(x)) { const b = w.get(x, 'Brain'); b.asleep = false; b.resting = false; b.nextThink = tick; b.hes = null; } else x.pose = null;
  }
  tally(grid, 'comidaAmenaza');
}
const members = F => [[F.a, 'a'], [F.h, 'h'], ...F.allyA.map(x => [x, 'a+']), ...F.allyH.map(x => [x, 'h+'])];
function close(w, F, tick) {
  S.feuds.delete(F.ce);
  for (const [x] of members(F)) { S.who.delete(keyOf(x)); if (!isE(x)) x.spo = null; else { const b = w.get(x, 'Brain'); if (b) { b.nextThink = tick; if (b.cooldown) b.cooldown.Hunt = 0; } } }
}
// Dónde se para cada uno (los pies, en el suelo).
function stand(w, F, x, role, tick) {
  const id = idOf(w, x), far = F.stage === 'fight' ? 0.02 : 0.5, gap = F.stage === 'fight' && hugging(F, tick) ? 2 * HUG : WIDE[idOf(w, F.a)] + WIDE[idOf(w, F.h)] + far;   // los osos que se abrazan, más cerca
  const since = tick - F.hitAt, push = since < 8 && !hugging(F, tick) ? (F.hit === (role[0] === 'a' ? 'h' : 'a') ? -0.22 : 0.16) : 0;   // el que pega se tira encima; al que le pegan recula
  if (role === 'h') return [F.hx - F.side * push, F.hy];
  if (role === 'a') return F.dy ? [F.hx, F.hy + F.dy - Math.sign(F.dy) * push] : [F.hx + F.side * (gap + push), F.hy];
  const i = (role === 'a+' ? F.allyA : F.allyH).indexOf(x), s = role === 'a+' ? 1 : -1;
  return [F.hx + F.side * s * ((role === 'a+' ? gap : 0) + 0.45 + 0.25 * i + (WIDE[id] ?? 0.5) * 0.4), F.hy + [0.62, -0.62, 0.95][i]];
}
function feudStep(w, grid, rng, tick, F) {
  const car = w.has(F.ce, 'Carcass') ? w.get(F.ce, 'Carcass') : null, A = F.a, H = F.h;
  if (!car || car.kid !== F.kid || car.meat <= 0.3 || !alive(w, A) || !alive(w, H)) { close(w, F, tick); return; }
  F.t++;
  const pa = posOf(w, A), ph = posOf(w, H), ida = idOf(w, A), idh = idOf(w, H), hi = id => id === 'bear' || id === 'jaguar' || id === 'polar' ? 1.5 : 1;
  for (const x of [A, H]) if (isE(x) && F.t > 45 && w.get(x, 'Brain').job?.type !== 'Contest') {   // lo distrajo algo más urgente (un fuego): se la deja
    settle(w, grid, rng, tick, F, x === A ? H : A, x, false); return;
  }
  if (F.stage === 'come') {
    const [ax, ay] = stand(w, F, A, 'a', tick), off = Math.hypot(pa.x - ax, pa.y + (isE(A) ? FEET : 0) - ay), near = (off < 0.35 || (F.t > 60 && off < 1)) && (pa.z ?? 0) < 0.2;   // (si una mata le tapa el lugar justo, se planta al lado)
    if (F.t === 8 && ROAR[idh]) floatText(ph.x, ph.y - hi(idh), ROAR[idh], '#ffb070');   // el que come lo ve venir y le avisa
    if (near) { F.stage = 'face'; F.t = 0; } else if (F.t > COME) settle(w, grid, rng, tick, F, H, A, false);
    return;
  }
  const list = S.at.get(F.ce) ?? [], sa = strengthOf(w, F, 'a', list), sh = strengthOf(w, F, 'h', list);
  if (F.stage === 'face') {
    if (F.t === 6 && ROAR[ida]) floatText(pa.x, pa.y - hi(ida), ROAR[ida], '#ffd890');
    if (F.t === 44 && ROAR[idh]) floatText(ph.x, ph.y - hi(idh), ROAR[idh], '#ffb070');
    if (F.t < F.talk) return;
    const na = nerve(w, A, H, sa / sh, car, false, tick) + (rng() - 0.5) * 0.14, nh = nerve(w, H, A, sh / sa, car, true, tick) + (rng() - 0.5) * 0.14;   // de cerca se ven bien
    if (na < NERVE && na <= nh) { settle(w, grid, rng, tick, F, H, A, false); return; }
    if (nh < NERVE) { settle(w, grid, rng, tick, F, A, H, false); return; }
    F.stage = 'fight'; F.next = tick + 14; F.mv = pickBoth({ w, rng }, A, H); tally(grid, 'comidaPelea');
    floatText((pa.x + ph.x) / 2, Math.min(pa.y, ph.y) - hi(idh) - 0.2, '¡Se pelean por la comida!', '#ff9a80');
    return;
  }
  if (tick < F.next) return;
  F.next = tick + 20 + Math.floor(rng() * 16);
  const hitsA = rng() < sh / (sa + sh), vic = hitsA ? A : H, att = hitsA ? H : A, D = DEFENSE[idOf(w, att)], q = posOf(w, vic);
  const max = isE(vic) ? w.get(vic, 'Health').max : bodyOf(vic), size = (isE(att) ? w.get(att, 'Genes')?.size ?? 1 : att.sz ?? 1) * forceOf(w, att);
  const dmg = Math.min(max * 0.2, (D?.hit ?? 3) * size * (0.5 + 0.7 * rng()));   // tarascones y zarpazos para echarlo, no para matarlo
  F.did = F.mv; F.mv = pickBoth({ w, rng }, A, H); if (isE(vic)) w.get(vic, 'Brain').reel = tick;
  F.blows++; F.hitAt = tick; F.hit = hitsA ? 'a' : 'h'; if (hitsA) F.hurtA += dmg / max; else F.hurtH += dmg / max;
  burst(q.x, q.y - 0.3, DEFENSE[idOf(w, vic)] && !isE(vic) && (vic.k === 'eagle' || vic.k === 'vulture' || vic.k === 'owl') ? 'feather' : 'dust');
  if (rng() < 0.7) floatText(q.x, q.y - 0.9, ['¡Zas!', '¡Ñam!', '¡Zarpazo!'][Math.floor(rng() * (idOf(w, att) === 'bear' || idOf(w, att) === 'jaguar' ? 3 : 2))], '#ffb070');
  for (const x of [A, H]) if (isE(x)) { const n = w.get(x, 'Needs'); if (n) n.energy = Math.max(0.08, n.energy - 0.006); }
  if (hurtF(w, vic, dmg, idh === ida ? `otro ${SPECIES[idh]?.name?.toLowerCase() ?? aName(idh).replace(/^una? /, '')}` : aName(idOf(w, att)).replace(/^una? /, ''))) { tally(grid, 'comidaMuerte'); settle(w, grid, rng, tick, F, att, vic, true); return; }
  // ¿Aguanta? El valiente y el hambriento, más; el que está peor que el otro, menos.
  const m = mind(w, vic), hurt = hitsA ? F.hurtA : F.hurtH, other = hitsA ? F.hurtH : F.hurtA;
  const lim = 0.14 + 0.24 * m.bold + 0.3 * clamp(0.45 - hungerOf(w, vic), 0, 0.4) + (car.own === keyOf(vic) ? 0.06 : 0);
  if (hurt > lim || healthOf(w, vic) < 0.3 || (F.blows >= 8 && hurt > other)) settle(w, grid, rng, tick, F, att, vic, true);
}
function strengthOf(w, F, r, list) {
  const x = r === 'a' ? F.a : F.h, l = [...list];
  for (const o of r === 'a' ? F.allyA : F.allyH) if (alive(w, o) && !l.some(q => q.x === o)) l.push({ x: o, d: 1 });
  return side(w, x, l);
}
// Se terminó: win se queda con la presa; lose (y los suyos) se la dejan.
function settle(w, grid, rng, tick, F, win, lose, blows) {
  const car = w.get(F.ce, 'Carcass'), al = lose === F.a ? F.allyA : F.allyH, stolen = lose === F.h;
  close(w, F, tick);
  S.calm.set(pair(win, lose), tick + 1500);
  const p = posOf(w, win), idw = idOf(w, win), idl = idOf(w, lose);
  if (alive(w, lose)) { const L = learner(w, lose); if (L) learnFear(L, idw, blows ? 0.2 : 0.07, tick); }
  for (const x of [lose, ...al]) if (alive(w, x)) yieldFood(w, grid, rng, tick, x, F.ce, win, blows && x === lose ? 'beaten' : stolen ? 'robbed' : 'yield');
  if (p) floatText(p.x, p.y - 1.3, stolen ? `¡${cap(aName(idw))} le quitó la presa a ${aName(idl)}!` : blows ? '¡La defendió!' : '¡No se la deja!', '#ffd890');
  tally(grid, stolen ? 'comidaRoba' : 'comidaDefiende');
  const W = learner(w, win); if (W) W.fight = { k: idl, at: tick, role: stolen ? 'took' : 'kept', blows: blows || undefined };
  if (car) take(w, F.ce, car, win, tick);
}
// La presa pasa a ser de quien se la ganó, y vuelve a comer.
function take(w, ce, car, x, tick) {
  car.own = keyOf(x); car.ownK = idOf(w, x); car.ownAt = tick; car.hid = Math.min(car.hid ?? 0, 0.4);
  S.hold.set(ce, keyOf(x)); S.shy.delete(keyOf(x)); S.waits.delete(keyOf(x));
  if (isE(x)) { if (KEEP[car.ownK]) claim(w, ce, w.get(x, 'Brain'), x, car.ownK, tick); return; }   // se acuerda de que es suya: vuelve a comer
  if (x.k === 'jaguar') { x.prey = null; x.meal = ce; x.dragged = true; x.ate ??= 'carrion'; x.s = 'eat'; x.t = Math.max(x.t ?? 0, 400); }
  else if (x.k === 'polar' || x.k === 'dragon') { x.prey = null; x.meal = ce; x.s = 'eat'; x.t = Math.max(x.t ?? 0, 500); }
  else if (x.k === 'caiman') { x.prey = null; x.meal = ce; x.s = 'eat'; x.t = Math.max(x.t ?? 0, 600); x.toKill = false; }
  else if (x.k === 'eagle' && x.s !== 'dive') { x.meal = ce; x.s = 'eat'; x.t = Math.max(x.t ?? 0, 240); }
  else if (x.k === 'owl' && x.s !== 'cache') { x.meal = ce; x.s = 'eat'; x.t = Math.max(x.t ?? 0, 40); }
  else if (x.k === 'vulture') { x.carc = ce; x.s = 'eat'; }
}

// ---- el que se la deja ----
// why: 'see' (lo vio y ni se acercó), 'yield' (aflojó en la amenaza), 'beaten' (perdió la pelea), 'robbed' (se la sacaron).
function yieldFood(w, grid, rng, tick, x, ce, foe, why) {
  const k = keyOf(x), id = idOf(w, x), fid = idOf(w, foe), q = w.get(ce, 'Position'), L = learner(w, x), hurt = why === 'beaten';
  const stays = WAITS.has(id) && !hurt && hungerOf(w, x) < 0.9 && !((id === 'boar' || id === 'pig' || id === 'cerdoli') && HEFT[fid] > 30);   // el jabalí no se queda cerca de los que lo cazan a él
  S.shy.set(k, { ce, until: tick + (id === 'crab' ? 240 : id === 'eagle' || id === 'owl' ? 900 : hurt ? 1800 : 1300) });
  tally(grid, stays ? 'comidaEspera' : 'comidaCede');
  if (L?.kill?.e === ce) { forgetKill(L); L.lostKill = { at: tick, k: w.get(ce, 'Carcass')?.id, why: 'gone', to: fid }; }
  if (L && why !== 'see') L.fight = { k: fid, at: tick, role: hurt ? 'beaten' : why === 'robbed' ? 'robbed' : 'yield', stays: stays || undefined };
  if (stays) S.waits.set(k, { ce, foe: fid, from: tick, until: tick + 900 + Math.round(700 * mind(w, x).bold), r: 3.2 + rng() * 1.2, ask: tick + 150, run: why !== 'see' });
  if (isE(x)) {
    const b = L, j = b.job;
    if (j?.type === 'Hunt') { j.target = null; j.giveUpAt = 0; j.eat = false; } else if (j?.type === 'Root') j.t = null;
    b.resting = false; b.nextThink = tick;
    if (!stays) b.retreat = { x: q.x, y: q.y, until: tick + (hurt ? 200 : 60) };
    if (!stays) (b.cooldown ??= {}).Hunt = tick + (hurt ? 300 : 80);
    return;
  }
  const a = Math.atan2(x.y - q.y, x.x - q.x);
  x.meal = null; x.prey = null; x.spo = null;
  if (x.k === 'dragon') { x.s = 'lie'; x.t = 200; }
  else if (x.k === 'polar') { x.s = 'walk'; x.t = 400; x.go = null; const [tx, ty] = away(grid, x, a, hurt ? 9 : 5); x.tx = tx; x.ty = ty; }
  else if (x.k === 'jaguar') { x.dragged = false; x.s = 'walk'; x.t = 120; const [tx, ty] = away(grid, x, a, hurt ? 9 : 4); x.tx = tx; x.ty = ty; }
  else if (x.k === 'caiman') { x.s = 'float'; x.t = 200; x.toKill = false; x.tx = x.x; x.ty = x.y; }   // (si quedó en tierra, vuelve solo al agua)
  else if (x.k === 'eagle') { x.s = 'climb'; if (why !== 'see') burst(x.x, x.y, 'feather'); }
  else if (x.k === 'owl') x.s = 'hunted';
  else if (x.k === 'vulture') { if (hurt) { x.s = 'climb'; x.carc = null; burst(x.x, x.y, 'feather'); } else { x.carc = ce; x.s = 'wait'; x.side = x.x < q.x ? -1 : 1; x.askAt = tick + 300; } }
  else if (x.k === 'crab') { x.toMeal = false; x.s = 'walk'; const [tx, ty] = away(grid, x, a, 1.8); x.tx = tx; x.ty = ty; }
}
function away(grid, c, a, r) {
  for (const k of [0, 0.6, -0.6, 1.2, -1.2, 2, -2]) { const x = c.x + Math.cos(a + k) * r, y = c.y + Math.sin(a + k) * r; if (grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y))) return [x, y]; }
  return [c.x, c.y];
}

// ---- preguntas de los demás módulos ----
// ¿Ese cadáver se lo dejó a otro hace poco? (no lo vuelve a buscar por ahora)
export function blockedFrom(x, ce, tick) { const s = S?.shy.get(keyOf(x)); return !!s && s.ce === ce && (tick == null || tick < s.until); }
// ¿Hay alguien que no es de los suyos comiendo o cuidando ese cadáver? (el que espera su turno). Devuelve qué animal es, o null.
export function crowdedBy(w, x, ce) {
  for (const o of S?.at.get(ce) ?? []) if (o.x !== x && present(o) && alive(w, o.x) && !friends(w, x, o.x) && might(w, o.x) > might(w, x) * 0.5) return idOf(w, o.x);
  if (S?.feuds.has(ce) && S.who.get(keyOf(x))?.F.ce !== ce) return idOf(w, S.feuds.get(ce).h);
  return null;
}
export const contesting = e => S?.who.has(e) ?? false;
export const waiting = e => S?.waits.has(e) ?? false;
// ¿Está mirando feo a uno que se arrimó? (deja de masticar un momento)
export const glaring = (job, tick) => !!job && tick < (job.glare ?? 0);

// ---- los grandes: tareas (systems/ai.js) ----
const goTo = (ctx, e, x, y) => { const p = ctx.w.get(e, 'Position'), m = ctx.w.get(e, 'Mover'), path = findPath(ctx.grid, Math.floor(p.x), Math.floor(p.y), Math.floor(x), Math.floor(y), { maxNodes: 700 }); m.path = path ?? []; return path != null; };
function ease(grid, p, x, y, v) {
  const dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy); if (d < 0.01) return true;
  const k = Math.min(1, v / d), nx = p.x + dx * k, ny = p.y + dy * k;
  if (!grid.passable(Math.floor(nx), Math.floor(ny)) && grid.passable(Math.floor(p.x), Math.floor(p.y))) return true;
  p.x = nx; p.y = ny; return d <= v;
}
export const SPOILS_JOBS = {
  // Frente a otro que quiere la misma presa: gruñe y, si ninguno afloja, pelean.
  Contest: {
    label: 'Defiende la comida',
    start(ctx, e) { ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e, job) {
      const { w, grid, tick } = ctx, r = S?.who.get(e), mv = w.get(e, 'Mover'), p = w.get(e, 'Position');
      if (!r) return 'DONE';
      const F = r.F, [x, fy] = stand(w, F, e, r.role, tick), y = fy - FEET, d = Math.hypot(p.x - x, p.y - y), foe = posOf(w, r.role[0] === 'a' ? F.h : F.a);
      job.stage = F.stage; job.mine = r.role[0] === 'h'; job.hit = tick - F.hitAt < 12 && F.hit !== r.role[0];
      if (r.role.length === 1) { const k = job.mine ? 1 : 0, o = job.mine ? F.a : F.h; job.foe = isE(o) ? o : null; if (fighter(w, e)) { job.next = F.next; job.move = F.mv?.[k]; if (F.did) landed(job, F.hitAt, F.did[k], F.hit !== r.role[0]); } }   // el golpe se ve venir (ai/fight-moves.js)
      job.up = F.stage === 'face' && (tick + (job.mine ? 50 : 0)) % 100 < 46;   // el oso se para en dos patas para verse más grande
      job.label = F.stage === 'fight' ? '¡Pelea por la comida!' : job.mine ? 'Le gruñe al que le quiere sacar la comida' : 'Le gruñe al que está comiendo para que se la deje';
      if (d > 2 && F.stage === 'come') { if (!mv.path.length && tick >= (job.pathAt ?? 0)) { job.pathAt = tick + 25; if (!goTo(ctx, e, x, y)) ease(grid, p, x, y, 0.05); } mv.run = false; return 'RUNNING'; }
      mv.path.length = 0; mv.run = false;
      ease(grid, p, x, y, F.stage === 'fight' ? 0.075 : 0.045);
      if (foe && Math.abs(foe.x - p.x) > 0.08) p.face = foe.x > p.x ? 1 : -1;
      return 'RUNNING';
    },
    end(ctx, e) { ctx.w.get(e, 'Mover').run = false; },
  },
  // Espera las sobras a unos pasos, echado o sentado; cambia de lugar; a veces se arrima de más.
  Scraps: {
    label: 'Espera las sobras',
    start(ctx, e, job) { job.t = 0; job.at = 0; ctx.w.get(e, 'Mover').path.length = 0; },
    step(ctx, e, job) {
      const { w, grid, tick, rng } = ctx, W = S?.waits.get(e), mv = w.get(e, 'Mover'), p = w.get(e, 'Position'), b = w.get(e, 'Brain');
      if (!W) return 'DONE';
      const car = w.has(W.ce, 'Carcass') ? w.get(W.ce, 'Carcass') : null, q = car && w.get(W.ce, 'Position');
      if (!car || car.meat <= 0.8 || tick > W.until || w.get(e, 'Needs').hunger > 0.93) { S.waits.delete(e); if (car) tally(grid, 'comidaSeCansa'); return 'DONE'; }   // no quedó nada, o se cansó
      const foe = crowdedBy(w, e, W.ce), d = Math.hypot(q.x - p.x, q.y - p.y);
      if (foe) { job.free = 0; W.foe = foe; } else if (++job.free > 45) {        // se fue: ahora le toca
        S.waits.delete(e); S.shy.delete(e); if (b.cooldown) b.cooldown.Hunt = b.cooldown.Root = 0; tally(grid, 'comidaSobras');
        b.fight = { k: W.foe, at: tick, role: 'scraps' }; floatText(p.x, p.y - 1, 'Le toca: va a las sobras', '#d8e8b0');
        return 'DONE';
      }
      if (tick >= W.ask && foe) {                                              // ¿se anima ahora? (el hambre aprieta, el otro quedó solo o herido)
        W.ask = tick + 120;
        const l = S.at.get(W.ce) ?? [], h = l.find(o => keyOf(o.x) === S.hold.get(W.ce));
        if (h && tick >= (S.calm.get(pair(e, h.x)) ?? 0) && nerve(w, e, h.x, side(w, e, l) / side(w, h.x, l), car, false, tick) > NERVE + 0.04) {
          S.waits.delete(e); S.shy.delete(e); if (b.cooldown) b.cooldown.Hunt = b.cooldown.Root = 0; return 'DONE';
        }
      }
      if (mv.path.length) { mv.run = !!W.run && d < W.r - 0.6; if (job.close && d < 2.5) growlAt(w, grid, rng, tick, e, W, job); return 'RUNNING'; }
      if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1;               // no le saca los ojos de encima
      job.t++; W.run = false; mv.run = false;
      if (tick < job.at && d > 2.4) return 'RUNNING';
      if (job.close && d < 3) { growlAt(w, grid, rng, tick, e, W, job); return 'RUNNING'; }
      job.close = job.t > 60 && rng() < 0.3; job.lie = !job.close && rng() < 0.65; job.at = tick + 150 + Math.floor(rng() * 220);
      const r = job.close ? 2.1 : W.r, a0 = Math.atan2(p.y - q.y, p.x - q.x);
      for (let k = 0; k < 6; k++) {
        const a = a0 + (rng() - 0.5) * (job.close ? 0.4 : 1.6 + k * 0.5), x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r * 0.85;
        if (grid.inside(Math.floor(x), Math.floor(y)) && grid.passable(Math.floor(x), Math.floor(y)) && goTo(ctx, e, x, y)) break;
      }
      job.label = job.close ? 'Se arrima de a poco a ver si lo dejan comer' : 'Espera lejos a que le dejen las sobras';
      return 'RUNNING';
    },
  },
};
// Se arrimó de más: el que come levanta la cabeza y le gruñe; el otro retrocede.
function growlAt(w, grid, rng, tick, e, W, job) {
  job.close = false; job.lie = false; job.at = 0;
  const l = S.at.get(W.ce) ?? [], h = l.find(o => keyOf(o.x) === S.hold.get(W.ce)); if (!h || !alive(w, h.x)) return;
  const id = idOf(w, h.x), p = posOf(w, h.x), q = posOf(w, e), j = isE(h.x) ? w.get(h.x, 'Brain').job : null;
  if (j) { j.glare = tick + 45; if (Math.abs(q.x - p.x) > 0.1) p.face = q.x > p.x ? 1 : -1; } else if (!isE(h.x)) { h.x.spoGlare = tick + 45; h.x.face = q.x >= h.x.x ? 1 : -1; }
  if (ROAR[id]) floatText(p.x, p.y - (id === 'bear' || id === 'jaguar' ? 1.5 : 1), ROAR[id], '#ffb070');
  const m = w.get(e, 'Mover'); if (m) m.path.length = 0; W.r = Math.min(5, W.r + 0.3);
  tally(grid, 'comidaGrunido');
}

// ---- las criaturas: antes de su paso de siempre (world/critters.js) ----
// Devuelve true si está en una disputa, mirando feo o esperando: ese tick no hace otra cosa.
export function spoilStep(w, grid, rng, c, tick) {
  if (!S || HEFT[c.k] == null) return false;
  const r = S.who.get(c.e);
  if (r) {
    const F = r.F, [x, y] = stand(w, F, c, r.role, tick), foe = posOf(w, r.role === 'a' ? F.h : F.a), bird = c.k === 'eagle' || c.k === 'vulture' || c.k === 'owl';
    const one = r.role.length === 1 ? r.role === 'h' ? 1 : 0 : -1, blow = { hit: tick - F.hitAt < 12 && F.hit !== r.role };
    if (one >= 0) { blow.next = F.next; blow.move = F.mv?.[one]; if (F.did) landed(blow, F.hitAt, F.did[one], F.hit !== r.role); if (F.hit === r.role) blow.reel = F.hitAt; }
    c.spo = bout(w, c, r.role[0] === 'a' ? F.h : F.a, F.stage, blow);
    if (c.k === 'eagle' || c.k === 'owl') { if (c.s !== 'eat' && Math.hypot(x - c.x, y - c.y) < 1.2) { c.s = 'eat'; c.meal = F.ce; c.t = 200; } }   // se posa
    else if (c.k === 'vulture') { c.s = 'wait'; c.carc = F.ce; }
    if (c.k !== 'caiman' || Math.hypot(x - c.x, y - c.y) > 1.2) {
      const dx = x - c.x, dy = y - c.y, d = Math.hypot(dx, dy), v = bird && (c.z ?? 0) > 0.2 ? 0.1 : F.stage === 'fight' ? 0.07 : 0.035, k = d > 0 ? Math.min(1, v / d) : 0, nx = c.x + dx * k, ny = c.y + dy * k;
      if ((bird && !(deepAt(grid, nx, ny) && !deepAt(grid, c.x, c.y))) || grid.terrainPassable(Math.floor(nx), Math.floor(ny)) || !grid.terrainPassable(Math.floor(c.x), Math.floor(c.y))) { c.x = nx; c.y = ny; }
    }
    if (bird || c.z > 0) c.z = Math.max(0, (c.z ?? 0) - 0.12);
    if (foe && Math.abs(foe.x - c.x) > 0.05) c.face = foe.x > c.x ? 1 : -1;
    return true;
  }
  if (c.spoGlare) { if (tick < c.spoGlare) { c.spo = { st: 'face' }; return true; } c.spoGlare = 0; }
  if (c.spo) c.spo = null;
  const W = S.waits.get(c.e);
  if (!W || c.k !== 'jaguar') return false;
  const car = w.has(W.ce, 'Carcass') ? w.get(W.ce, 'Carcass') : null, q = car && w.get(W.ce, 'Position');   // el jaguar espera agazapado
  if (!car || car.meat <= 1 || tick > W.until || c.vf > 0.93 || c.z > 0.3 || c.cp) { S.waits.delete(c.e); return false; }
  const foe = crowdedBy(w, c, W.ce), d = Math.hypot(q.x - c.x, q.y - c.y);
  if (foe) { W.free = 0; W.foe = foe; } else if ((W.free = (W.free ?? 0) + 1) > 45) {
    S.waits.delete(c.e); S.shy.delete(c.e); c.prey = { e: W.ce, kind: 'carrion' }; c.s = 'stalk'; c.t = 900; c.fight = { k: W.foe, at: tick, role: 'scraps' }; tally(grid, 'comidaSobras'); return false;
  }
  if (tick >= W.ask && foe) {
    W.ask = tick + 120;
    const l = S.at.get(W.ce) ?? [], h = l.find(o => keyOf(o.x) === S.hold.get(W.ce));
    if (h && tick >= (S.calm.get(pair(c, h.x)) ?? 0) && nerve(w, c, h.x, might(w, c) / side(w, h.x, l), car, false, tick) > NERVE + 0.04) { S.waits.delete(c.e); S.shy.delete(c.e); c.prey = { e: W.ce, kind: 'carrion' }; c.s = 'stalk'; c.t = 900; return false; }
  }
  if (W.tx == null || tick > W.move) {
    W.move = tick + 180 + Math.floor(rng() * 240);
    const [x, y] = away(grid, { x: q.x, y: q.y + FEET }, Math.atan2(c.y - q.y - FEET, c.x - q.x) + (rng() - 0.5) * 1.4, W.r + 0.5); W.tx = x; W.ty = y;
  }
  const dx = W.tx - c.x, dy = W.ty - c.y, dd = Math.hypot(dx, dy), v = 0.022;
  if (dd > v) {
    const nx = c.x + dx / dd * v, ny = c.y + dy / dd * v;
    if (!grid.terrainPassable(Math.floor(nx), Math.floor(ny))) { W.tx = c.x; W.ty = c.y; } else { c.x = nx; c.y = ny; c.face = dx >= 0 ? 1 : -1; }
    c.s = 'walk'; c.spo = null;
  } else { c.face = q.x >= c.x ? 1 : -1; c.s = 'walk'; c.t = 10; c.tx = c.x; c.ty = c.y; c.spo = { st: 'wait' }; }
  return true;
}

// ---- lo que piensa y lo que dice la ficha ----
const g = (fem, m, f) => fem ? f : m;
export function spoilsThought(x) {
  const w = W0; if (!w) return null;
  const r = S?.who.get(keyOf(x)), fem = femOf(w, x);
  if (r) {
    const F = r.F, mine = r.role[0] === 'h', k = aName(idOf(w, mine ? F.a : F.h)), hung = hungerOf(w, x) < 0.25;
    if (r.role.length > 1) return mine ? `¡${cap(k)} nos quiere sacar la comida! Me paro al lado de los míos.` : `Entre todos le sacamos la comida a ${k}.`;
    if (F.stage === 'fight') return mine ? `¡Esta comida es mía! ¡Fuera, ${k.replace(/^una? /, '')}!` : `¡No aflojo! ${hung ? 'Tengo demasiada hambre para irme.' : 'Esa comida va a ser mía.'}`;
    return mine ? `Se me arrima ${k}. Le muestro los dientes: que ni se le ocurra tocar mi comida.` : `Ahí come ${k}. Le gruño a ver si se achica y me la deja.`;
  }
  const W = S?.waits.get(keyOf(x));
  if (W && (!isE(x) || w.get(x, 'Brain').job?.type === 'Scraps')) return isE(x) && w.get(x, 'Brain').job.close ? `Me arrimo un poquito más... a ver si ${aName(W.foe).replace(/^un /, 'el ').replace(/^una /, 'la ')} no me ve.` : `Come ${aName(W.foe)}, y con ${g(/^una /.test(aName(W.foe)), 'ese', 'esa')} no puedo. Espero ${g(fem, 'echado', 'echada')} acá: cuando se llene, me quedan las sobras.`;
  return null;
}
// Para la ficha de las criaturas: qué está haciendo, o null.
export function spoilsDoing(c) {
  const w = W0; if (!w) return null;
  const r = S?.who.get(c.e);
  if (r) return r.F.stage === 'fight' ? `¡peleando con ${aName(idOf(w, r.role === 'a' ? r.F.h : r.F.a))} por la comida!` : r.role === 'h' ? `defendiendo su comida de ${aName(idOf(w, r.F.a))}` : `amenazando a ${aName(idOf(w, r.F.h))} para sacarle la comida`;
  const W = S?.waits.get(c.e);
  return W ? `esperando lejos a que ${aName(W.foe)} deje las sobras` : null;
}
