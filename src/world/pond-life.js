// Vida del agua dulce: cada pez y cada renacuajo es un individuo con su propia mente (critter-mind), su hambre, su edad y
// su familia. Lo que se ve en el lago es lo que hay: la ficha del lago cuenta los mismos peces que nadan.
// · Peces: carpas (chicas: comen larvas y mosquitos del agua, huevos de peces y renacuajos) y, en los lagos grandes,
//   truchas (cazadoras: comen carpas, alevines, renacuajos). Los grandes se comen a los chicos. Crecen si comen.
//   La comida del fondo (algas) sale del propio lago: y se
//   reparte entre todos, así que un lago con demasiados peces pasa hambre y se equilibra solo.
// · Desove: una vez por año cada hembra grande pone sus huevos en el agua baja de la orilla (se ven); a los dos días salen
//   los alevines, hijos de esa madre y de un macho del lago. La carpa pone por tandas mientras el agua está tibia: si en el
//   lago sobra lugar (porque lo pescaron o se los comieron), vuelve a poner hasta mitad de año. La trucha, una vez al año.
// · Renacuajos: de cada puesta de ranas salen renacuajos (uno por uno, que se pueden tocar), que comen la lama del fondo,
//   escapan de los peces y los patos, echan patas y, si sobreviven, salen del agua convertidos en ranitas.
// · Si el lago se seca, mueren los peces y los renacuajos; si se congela un lago bajito, muere una parte.
import { newKind, onesOf } from './kinds.js';
import { being, gnat } from './being.js';
import { hatchTiny, tinyStep, frogEggAt, roeAt } from './tiny-birth.js';
import { breedBlockC } from '../ai/vitality.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { fishCap } from './lakes.js';
import { coldShore, ENOUGH } from './cold-shore.js';
import { PD, YEAR, PHASE_DAYS } from '../core/calendar.js?v=748';
import { floatText } from '../core/fx.js';
import { hash } from '../core/rng.js';
import { frogEggs } from './frog-eggs.js';
import { fed } from './vitals.js';
import { die } from './critter-mind.js';
import { burst } from '../core/fx.js';
import { decide } from '../ai/critter-brain.js';
import { eats, FISH_ID } from '../data/foodweb.js';
import { alarmCue } from '../ai/wild-ethology.js';
import { reefBite, reefHides } from './corals.js?v=748';
import { algaeOf, eatAlgae, algaeDay } from './algae.js';
import { planktonAt, eatPlankton } from './plankton.js';
import { fishEatsKrill } from './krill.js';
import { steer, coast } from './steer.js';
import { afloat, inWater, SOAKS } from './fly-water.js';
import { squirm } from './mosquitoes.js';
import { axoHidden, axoSlips } from './axolotls.js?v=748';
import { leaves, fordStep, fordText, cameText } from './fish-cross.js';
import { piranhaStep, PIRANHA } from './piranhas.js';
import { fishWays, preyOk, eatRoe, roam, bornSex, nests, nestSpot, leaveNest, turnMale, waysText, aboutWays, NEST, LORO, LENGUADO, MERO, GLOBO, SOL, BAGRE } from './fish-ways.js';

const DAY = TICKS_PER_DAY;
export const FISH_SP = [
  { name: 'Carpa', len: 0.7, eats: 'algas del fondo, larvas de mosca, renacuajos, alevines y moscas que caen al agua', pred: false, fry: [6, 6] },
  { name: 'Trucha', len: 1.25, eats: 'carpas, alevines, renacuajos y ranas: caza al acecho entre las plantas de la orilla', pred: true, fry: [2, 1] },
  // los del mar (cerca de la costa): llegan siempre del mar abierto, el mar nunca se queda sin peces
  { name: 'Sardina', len: 0.55, eats: 'plancton, krill y algas: anda en cardumen apretado', pred: false, fry: [9, 6], gap: 5, sea: true },
  { name: 'Caballa', len: 0.95, eats: 'sardinas, krill y alevines: caza en grupo', pred: true, fry: [6, 4], gap: 8, sea: true },
  { name: 'Lisa', len: 1.05, eats: 'algas del fondo de la costa', pred: false, fry: [6, 4], gap: 10, sea: true },
  { name: 'Piraña', len: 0.85, eats: 'animales que se murieron en el agua, peces chicos, renacuajos, bichos y algas', pred: false, fry: [6, 6] },   // lo suyo, en piranhas.js
  // lo suyo de cada uno de estos, en fish-ways.js. gap: días hasta tener otra puesta lista; share: qué parte de los peces de la costa son de esa especie
  { name: 'Pez loro', len: 1.1, eats: 'algas, que raspa de las piedras', pred: false, fry: [5, 4], gap: 9, sea: true },
  { name: 'Pez globo', len: 0.75, eats: 'algas, krill y huevos de otros peces', pred: false, fry: [6, 4], gap: 9, sea: true },
  { name: 'Lenguado', len: 1, eats: 'peces chicos y krill', pred: true, fry: [5, 3], gap: 12, sea: true },
  { name: 'Mero', len: 1.4, eats: 'peces más chicos que él, que caza al acecho', pred: true, fry: [4, 3], gap: 18, sea: true },
  { name: 'Pez sol', len: 0.65, eats: 'larvas de mosca, moscas que caen al agua, renacuajos, alevines, huevos y algas', pred: false, fry: [5, 4], gap: 6 },
  { name: 'Bagre', len: 1.2, eats: 'lo que encuentra en el fondo: animales muertos, algas, huevos, renacuajos y peces chicos', pred: false, fry: [5, 4], gap: 24 },
];
// Cómo se reparten los peces de la costa. warm: no vive en la costa helada. n: de a cuántos llegan.
export const SEA_MIX = { 2: { part: 0.36, n: [4, 4] }, 3: { part: 0.11, n: [3, 3] }, 4: { part: 0.16, n: [3, 3] }, 6: { part: 0.13, n: [3, 2], warm: true }, 7: { part: 0.08, n: [2, 1], warm: true }, 8: { part: 0.08, n: [2, 1] }, 9: { part: 0.08, n: [1, 2], warm: true } };
const HATCH = 2 * DAY;                                                   // de la puesta a los alevines
const KRILL = new Set([2, 3, 7, 8]);                                 // los que comen krill cuando pasa un enjambre
const META = 5 * DAY;                                                    // días de renacuajo hasta salir rana
export const TAD_LEGS = 3 * DAY;                                         // desde acá ya tiene patas
const FOOD_TILE = 0.036;                                                 // comida del fondo que da cada casilla por día
const FOOD_CAP = 0.4;
const BITE = 0.05;
const BATCH = 4 * DAY;                                                   // lo que tarda una carpa en tener lista otra tanda de huevos
export const LEAP = { n: 14, v: 0.065, z: 0.6 };                         // el salto: ticks, casillas por tick y altura (el dibujo sigue la misma curva: render/fish-leap.js)

export const isPond = c => c.k === 'pfish' || c.k === 'tadpole';
export const newPondFish = (L, x, y, sp, sex, rng, extra = {}) => (being({ k: 'pfish', L: L.id, x, y, z: 0, s: 'swim', t: 0, sp, sz: 0.8, sex, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, tx: x, ty: y, ph: rng() * 6, ...extra }));
export const newTadpole = (L, x, y, sex, rng, extra = {}) => (being({ k: 'tadpole', L: L.id, x, y, z: 0, s: 'swim', t: 0, sex, young: true, face: rng() < 0.5 ? -1 : 1, hx: 1, hy: 0, tx: x, ty: y, ph: rng() * 6, ...extra }));
const len = c => c.k === 'tadpole' ? 0.22 : c.k === 'octopus' ? 0.8 * (c.sz ?? 1) : c.k === 'axolotl' ? 0.9 * (c.sz ?? 1) : FISH_SP[c.sp ?? 0].len * (c.sz ?? 1);   // largo del cuerpo (en «tamaños de pez»)

const tileI = (grid, x, y) => { const tx = Math.floor(x), ty = Math.floor(y); return grid.inside(tx, ty) ? ty * grid.w + tx : -1; };
export const wetIn = (grid, L, x, y) => { const i = tileI(grid, x, y); return i >= 0 && grid.lakeWet[i] && grid.lakeId[i] === L.id; };
// Un punto de agua del lago cerca de (x, y); shallow: solo el agua baja de la orilla (rank 1-2).
export function spot(grid, L, rng, x, y, r, shallow) {
  for (let k = 0; k < 14; k++) {
    const tx = x + (rng() - 0.5) * 2 * r, ty = y + (rng() - 0.5) * 2 * r, i = tileI(grid, tx, ty);
    if (i < 0 || !grid.lakeWet[i] || grid.lakeId[i] !== L.id) continue;
    if (shallow && rankOf(grid, L, i) > 2 && k < 10) continue;
    return [tx, ty];
  }
  return null;
}
function anyWet(grid, L, rng, shallow, near) {
  if (L.sea) return near ? spot(grid, L, rng, near.x, near.y, 4, shallow) : null;   // el mar es enorme: se quedan en su pedazo de costa
  for (let k = 0; k < 30; k++) {
    const i = L.tiles[Math.floor(rng() * L.tiles.length)];
    if (!grid.lakeWet[i] || (shallow && grid.lakeRank[i] > 2 && k < 20)) continue;
    return [i % grid.w + 0.15 + rng() * 0.7, ((i / grid.w) | 0) + 0.2 + rng() * 0.6];
  }
  return null;
}
// El agua más baja de la orilla, entre las plantas: ahí se esconden los renacuajos y los alevines (los grandes no entran).
const refuge = (grid, o, L = grid.lakes[o.L]) => (L?.sea && reefHides(grid, o)) || rankOf(grid, L, tileI(grid, o.x, o.y)) <= 1 && (o.k === 'tadpole' || ((o.e ?? 0) + (grid.tickNow ?? 0) / 200 | 0) % 3 !== 0);   // el alevín no siempre llega a esconderse
// Nada hacia (tx, ty) sin salirse del agua (steer.js). true si llegó (o si la orilla no lo deja seguir).
const swim = (grid, L, c, tx, ty, v, fast = false) => steer(c, tx, ty, v, { turn: fast ? 0.4 : c.k === 'tadpole' ? 0.2 : 0.07, wet: (x, y) => wetIn(grid, L, x, y), near: 0.1 });
const drift = (grid, L, c) => coast(c, (x, y) => wetIn(grid, L, x, y));
export { swim as swimTo, drift as coastOn };

// Una vez por tick, antes de mover a cada uno: quién está en cada lago (para cazar y para huir).
export function pondTick(grid, list, cs) {
  const by = new Map();
  for (const c of list) {
    if (c.gone) continue;
    if (c.k === 'pfish' || c.k === 'tadpole' || (c.k === 'duck' && !c.flock) || c.k === 'frog' || c.k === 'shark' || c.k === 'orca' || c.k === 'octopus' || c.k === 'axolotl') {
      let p = by.get(c.L); if (!p) by.set(c.L, p = { fish: [], tad: [], ducks: [], sharks: [], frogs: 0 });
      if (c.k === 'octopus') { if (c.s !== 'den' && c.s !== 'brood' && !c.cam && c.s !== 'land' && c.s !== 'leap') (p.octo ??= []).push(c); } else if (c.k === 'axolotl') { if (!axoHidden(c)) (p.axo ??= []).push(c); } else if (c.k === 'frog') p.frogs++; else (c.k === 'shark' || c.k === 'orca' ? p.sharks : c.k === 'pfish' ? p.fish : c.k === 'tadpole' ? p.tad : p.ducks).push(c);
    }
  }
  for (const p of by.values()) { p.hunted = new Map(); for (const o of p.fish) if (o.prey && !p.hunted.has(o.prey)) p.hunted.set(o.prey, o); }   // a quién persigue cada cazador (para que la presa lo note sin mirar a todos)
  for (const L of grid.lakes ?? []) if (!L.sea) L.fish = by.get(L.id)?.fish.length ?? 0;   // la cuenta del lago: los que nadan
  for (const [id, l] of afloat(grid)) { const p = by.get(id); if (p) p.float = l; }   // los bichos que cayeron al agua
  for (const b of grid.bugs ?? []) if ((b.k === 'wriggler' || b.k === 'maggot' || b.k === 'nymph') && b.wet && !b.gone) { const p = by.get(b.L); if (p) (p.grubs ??= []).push(b); }   // las larvas de mosquito (y la de mosca que se cayó)
  cs.food ??= {};
  return by;
}

const FELL = { mosquito: 'un mosquito que cayó al agua', fly: 'una mosca que cayó al agua', bee: 'una abeja que cayó al agua', butterfly: 'una mariposa que cayó al agua', dragonfly: 'una libélula que cayó al agua', beetle: 'un escarabajo que cayó al agua', torito: 'un bicho torito que cayó al agua', hopper: 'un saltamontes que cayó al agua', cricket: 'un grillo que cayó al agua', caterpillar: 'una oruga que cayó al agua' };
// El bicho que flota y que este pez siente: el que patalea hace onditas que nota con el costado del cuerpo; el ahogado, solo si lo ve.
function riser(P, c, L) {
  if (!P?.float || L.sea || ((c.sp ?? 0) > 1 && c.sp !== PIRANHA && c.sp !== SOL) || (c.vf ?? 1) >= 1) return null;
  let best = null, bd = 9;
  for (const o of P.float) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (!o.gone && d < (o.dead ? 1.5 : 3) && d < bd) { bd = d; best = o; } }
  return best;
}
// La larva de mosquito más cerca que siente. Las comen la carpa, el pez sol, la piraña y el bagre, y los alevines de cualquiera. Las nota porque se
// mueven: la que cuelga quieta pasa casi siempre de largo. Entre las plantas de la orilla los grandes no entran.
// Cuando quedan pocas en la laguna los peces pierden la costumbre de buscarlas y solo notan las que tienen encima.
const isGrub = p => p.k === 'wriggler' || p.k === 'maggot' || p.k === 'nymph';
const GRUB = new Set([0, PIRANHA, SOL, BAGRE]);
function wriggler(grid, P, c, L, r = 1.6) {
  if (!P?.grubs || L.sea || (c.vf ?? 1) >= 0.97 || (c.k === 'pfish' && len(c) >= 0.45 && !GRUB.has(c.sp ?? 0))) return null;
  let best = null, n = 0; const big = c.k === 'pfish' && len(c) >= 0.45;
  for (const o of P.grubs) if (!o.gone && o.k === 'wriggler') n++;
  const many = n > 20; if (many) r *= 1.6;                                // y cuando hierve de larvas las buscan: miran más lejos y los grandes se arriman a la orilla
  let bd = r;
  for (const o of P.grubs) { if (o.gone) continue; if (o.k === 'nymph' && !big && (o.g ?? 0) > 0.3) continue; const d = Math.hypot(o.x - c.x, o.y - c.y) * (o.s === 'hang' || o.s === 'pupa' ? 1.8 : o.s === 'lurk' || o.s === 'eat' ? 4.5 : 1); if (d >= bd || (big && !many && L.maxRank > 1 && rankOf(grid, L, tileI(grid, o.x, o.y)) <= 1)) continue; bd = d; best = o; }
  return n < 24 && bd > r * 0.4 ? null : best;
}
// ---- cada pez y cada renacuajo ----
export function pondStep(grid, rng, c, tick, env) {
  const L = grid.lakes[c.L];
  if (!L) { die(c, 'sin agua'); return; }
  if (c.s === 'jump') {                                                 // saltó fuera del agua: vuela en arco y cae donde cae
    c.jp = Math.min(1, (c.jp ?? 0) + 1 / LEAP.n); if (c.jp > 0.999) c.jp = 1; c.x += (c.jdx ?? 0) * LEAP.v; c.y += (c.jdy ?? 0) * LEAP.v; c.z = 4 * LEAP.z * c.jp * (1 - c.jp);
    if (c.jp < 1) return;
    c.z = 0; c.jp = 0; c.sv = 0.03; burst(c.x, c.y, 'splash');
    c.s = wetIn(grid, L, c.x, c.y) ? 'swim' : 'flop'; c.t = 0;
    if (c.s === 'flop') floatText(c.x, c.y - 0.6, '¡Cayó en la orilla!', '#d8e0ea');
    return;
  }
  if (c.s === 'ford') { fordStep(grid, c, tick, L, swim, (l, x, y) => wetIn(grid, l, x, y)); return; }   // cruza a otro lago por la crecida (fish-cross.js)
  if (!wetIn(grid, L, c.x, c.y)) {                                       // en tierra (saltó a la orilla o el agua bajó): coletea hasta el agua o se ahoga
    if (c.k === 'pfish') c.s = 'flop';
    c.stuck = (c.stuck ?? 0) + 1;
    if (c.stuck % 16 === 0) {                                           // un coletazo: salta un poquito, hacia el agua si la siente cerca
      const p = spot(grid, L, rng, c.x, c.y, 1.2, false);
      const a = p ? Math.atan2(p[1] - c.y, p[0] - c.x) : rng() * 6.28, d = 0.15 + rng() * 0.2;
      c.x += Math.cos(a) * d; c.y += Math.sin(a) * d; c.face = Math.cos(a) >= 0 ? 1 : -1;
    }
    c.z = (c.stuck % 16) < 5 ? 0.12 : 0;
    if (c.stuck > 360) die(c, L.level <= 0.5 ? 'sequía' : 'fuera del agua');
    return;
  }
  if (c.s === 'flop') { c.s = 'swim'; c.z = 0; c.t = 0; burst(c.x, c.y, 'splash'); }   // ¡volvió al agua!
  c.stuck = 0;
  const P = env.pond?.get(L.id), cold = false, night = env.hour < 5 || env.hour >= 21;
  if (c.em) { const o = P?.hunted?.get(c); if (tinyStep(c, tick, !!o && Math.hypot(o.x - c.x, o.y - c.y) < 0.8)) return; }   // naciendo (tiny-birth.js)
  if (c.k === 'tadpole') return tadStep(grid, rng, c, tick, env, L, P, cold);
  const sp = FISH_SP[c.sp ?? 0], big = len(c);
  if ((c.sp === PIRANHA || c.sp === BAGRE) && piranhaStep(grid, rng, c, tick, L)) return;
  if (fishWays(grid, rng, c, tick, L, P, night)) return;                 // lo propio de su especie
  if (c.s === 'eat') { drift(grid, L, c); if (--c.t <= 0) c.s = 'swim'; return; }
  // los chicos le escapan al grande que se les acerca (si lo ven: de frente o por la vibración del agua)
  if (P && big < 0.6 && c.s !== 'flee') { const o = P.hunted?.get(c);    // (el que lo viene persiguiendo, si hay)
    if (o && o !== c && o.s === 'chase' && o.prey === c && Math.hypot(o.x - c.x, o.y - c.y) < 1.2 && rng() < 0.5) { const a = Math.atan2(c.y - o.y, c.x - o.x) + (rng() - 0.5); c.s = 'flee'; c.tx = c.x + Math.cos(a) * 1.5; c.ty = c.y + Math.sin(a) * 1.5; c.t = 40; }
  }
  if (c.s === 'flee') { if (swim(grid, L, c, c.tx, c.ty, 0.05, true) || --c.t <= 0) c.s = 'swim'; return; }
  if (c.s === 'chase') {
    const p = c.prey;
    if (!p || p.gone || (inWater(p) || p.dead ? !wetIn(grid, L, p.x, p.y) : p.L !== c.L || SOAKS[p.k]) || (p.k === 'frog' && p.s !== 'under') || (p.k === 'axolotl' && axoHidden(p)) || (p.k === 'octopus' && (p.s === 'den' || p.s === 'brood' || p.cam)) || --c.t <= 0) { c.prey = null; c.s = 'swim'; c.t = 30; return; }
    if (big >= 0.45 && p.k !== 'frog' && !SOAKS[p.k] && !isGrub(p) && refuge(grid, p)) { c.prey = null; c.s = 'swim'; c.t = 40; return; }   // se metió entre las plantas de la orilla: ahí el grande no entra
    if (!swim(grid, L, c, p.x, p.y, sp.pred ? 0.05 : 0.03, true) && Math.hypot(p.x - c.x, p.y - c.y) > 0.25) return;
    if (SOAKS[p.k]) {                                                    // la sorbe de la superficie, de un chupón
      if (p.dead) p.gone = true; else die(p, sp.name.toLowerCase());
      fed(c, SOAKS[p.k].food * (p.young ? 0.6 : 1)); burst(p.x, p.y, 'splash'); if (env.rings) env.rings.push([p.x, p.y]);
      c.s = 'eat'; c.t = 15; c.prey = null; c.ate = p.k === 'fly' ? 'mosca' : p.k; c.fx = c.x; c.fy = c.y; c.fAt = tick; return;
    }
    if (isGrub(p)) {                                              // una larva: un bocadito
      die(p, sp.name.toLowerCase()); fed(c, p.k === 'nymph' ? 0.1 : big < 0.45 ? 0.08 : 0.035);
      c.s = 'eat'; c.t = 12; c.prey = null; c.ate = p.k === 'nymph' ? 'ninfa' : p.k === 'maggot' ? 'gusano' : 'larva'; c.fx = c.x; c.fy = c.y; c.fAt = tick; return;
    }
    if (p.k === 'axolotl' && axoSlips(grid, p, c, tick, rng)) { fed(c, 0.05); c.prey = null; c.s = 'eat'; c.t = 30; c.ate = 'axolotl'; return; }   // se quedó con una pata: a él le vuelve a crecer
    if (rng() < (sp.pred ? 0.4 : 0.5)) {                                 // lo atrapó
      die(p, sp.name.toLowerCase()); fed(c, p.k === 'tadpole' ? 0.2 : p.k === 'frog' ? 0.45 : 0.25 + len(p) * 0.8);
      if (p.k === 'frog') floatText(p.x, p.y - 0.6, '¡Una trucha se comió una rana!', '#cfe8ff');
      c.s = 'eat'; c.t = 40; c.prey = null; c.ate = p.k === 'tadpole' ? 'tadpole' : p.k === 'frog' ? 'rana' : p.k === 'octopus' || p.k === 'axolotl' ? p.k : (p.sz ?? 1) > 0.5 ? FISH_ID[p.sp ?? 0] : 'alevín';
      if (env.rings) env.rings.push([c.x, c.y]);
    } else { c.prey = null; c.s = 'swim'; c.t = 60; }                    // se le escapó
    return;
  }
  const bug = (tick + (c.e ?? 0)) % 10 === 0 && !(c.s === 'rest' && c.want === 'Sleep') ? riser(P, c, L) : null;   // algo se mueve en la superficie: lo piensa de nuevo
  if (c.s === 'rest' && !bug && --c.t > 0) { if (rng() < 0.01) c.sv = 0.006; drift(grid, L, c); return; }   // quieto cerca del fondo
  const v = (big < 0.4 ? 0.02 : 0.015) * (cold ? 0.5 : 1) * (c.want === 'Hide' ? 1.8 : 1);
  if (c.s !== 'rest' && !swim(grid, L, c, c.tx, c.ty, v) && !bug && --c.t > 0) return;
  c.s = 'swim'; c.t = 80 + Math.floor(rng() * 160);
  if (leaves(grid, rng, c, tick, L, P)) return;
  // Qué ve: algo más chico para comer, un cazador que se acerca, los de su especie.
  let prey = null, bd = sp.pred ? (L.sea && (c.vf ?? 1) < 0.55 ? 7 : 3.5) : 1.6, threat = 0, kin = 0, kx = 0, ky = 0, kd = 9;
  const top = bug ?? riser(P, c, L);
  if (P) {
    if ((c.vf ?? 1) < 0.95) {
      for (const o of P.tad) { if (big >= 0.45 && refuge(grid, o)) continue; const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; prey = o; } }
      for (const o of P.fish) {
        if (o === c || len(o) * (sp.pred ? 1.6 : c.sp === PIRANHA ? 1.9 : 2.5) > big || (big >= 0.45 && refuge(grid, o)) || !preyOk(c, o)) continue;   // solo los que le caben en la boca
        const d = Math.hypot(o.x - c.x, o.y - c.y) * (sp.pred ? 0.9 : 1.2);
        if (d < bd) { bd = d; prey = o; }
      }
    }
    if ((c.sp === 1 || c.sp === BAGRE) && (c.vf ?? 1) < 0.8) for (const o of P.axo ?? []) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (len(o) * 1.6 < big && d < bd) { bd = d; prey = o; } }   // el ajolotito que no se escondió
    if (c.sp === MERO && (c.vf ?? 1) < 0.7) for (const o of P.octo ?? []) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (len(o) * 1.6 < big && d < bd) { bd = d; prey = o; } }   // el pulpo que anda suelto por el fondo
    if (!prey) { const g = wriggler(grid, P, c, L); if (g) { prey = g; bd = Math.hypot(g.x - c.x, g.y - c.y); } }
    if (top) { prey = top; bd = Math.min(3.5, Math.hypot(top.x - c.x, top.y - c.y)); }   // comida fácil: primero esa
    for (const o of P.fish) {
      if (o === c) continue;
      const d = Math.hypot(o.x - c.x, o.y - c.y);
      if (d < 2.5 && len(o) > big * 1.6 && (FISH_SP[o.sp ?? 0].pred || eats(FISH_ID[o.sp ?? 0], FISH_ID[c.sp ?? 0]) || (c.sz ?? 1) < 0.35)) threat = Math.max(threat, 1 - d / 2.5);   // uno grande que se lo puede comer
      if (o.sp === c.sp && d < 4) {                                       // los del cardumen: se pega más a los que ve ir decididos
        const w = 0.2 + (1 - (o.vf ?? 1)) ** 2 * 2 + len(o) * 0.5 + (o.leadAt && tick - o.leadAt < 300 ? 0.6 : 0);   // (Krause: los hambrientos y los grandes van adelante y el resto los sigue)
        kin += w; kx += o.x * w; ky += o.y * w; kd = Math.min(kd, d);
      }
    }
  }
  if (L.sea && KRILL.has(c.sp) && !c.bury && (c.vf ?? 1) < 0.8 && rng() < 0.3 && fishEatsKrill(grid, c, rng, sp.name.toLowerCase())) { c.fx = c.x; c.fy = c.y; c.fAt = tick; c.s = 'eat'; c.t = 25; c.ate = 'krill'; return; }   // pasó un enjambre de krill
  if (eatRoe(grid, rng, c, tick, L, P)) return;
  const plank = L.sea && c.sp === 2 ? planktonAt(grid, c.x, c.y) : 0;   // la sardina cuela el plancton del agua
  const food = L.sea ? (algaeOf(grid, L) > 0.05 || plank > 0.15 ? 1 : 0) : env.cs.food[L.id] ?? 0, bite = BITE * Math.max(0.3, c.sz ?? 1);   // las algas del fondo (el alevín come poquito)
  const tight = kin && !sp.pred && (c.tight ?? 0) > tick;                // hubo un susto hace un rato: bien juntos
  const want = decide(c, tick, rng, {
    can: sp.pred ? ['Hunt', 'Rest', 'Sleep', 'Explore'] : ['Graze', 'Hunt', 'Rest', 'Sleep', 'Hide', 'Social', 'Explore'],
    night: c.sp === BAGRE ? !night : night, food: food > bite ? 1 : 0, prey: prey ? 1 - bd / 4 : 0, fear: threat, huntBelow: prey && (prey === top || isGrub(prey)) ? 1 : sp.pred ? 0.7 : 0.6,   // un bicho en la superficie no cuesta nada: sube aunque no tenga mucha hambre
    alone: sp.pred || c.sp === GLOBO || c.sp === BAGRE ? 0 : kin ? Math.min(1, kd / 3) : 0.8,                  // las carpas andan en cardumen; la trucha, sola
    extra: food > bite ? {} : { Graze: 0 }, add: tight ? { Social: 0.9 } : prey && prey === top ? { Hunt: 1 } : prey && isGrub(prey) ? { Hunt: 0.7 } : {},
  });
  if (c.sp === LENGUADO && want === 'Explore' && rng() < 0.7) { c.s = 'rest'; c.t = 200 + Math.floor(rng() * 400); return; }   // nada un ratito y se vuelve a enterrar
  if (want === 'Hunt' && prey) { c.s = 'chase'; c.prey = prey; c.t = sp.pred ? 220 : 120; if (prey.k === 'wriggler') squirm(prey, c.x, c.y, rng); else if (big > 0.6 && !gnat(prey) && prey.k !== 'maggot' && prey.k !== 'nymph') alarmCue(grid, P?.fish, prey, c, tick, rng, sp.name.toLowerCase()); return; }   // la presa se asusta y los suyos lo notan
  if (L.sea && (c.sp === LORO || c.sp === GLOBO) && big > 0.5 && want === 'Graze') {   // un arrecife cerca: va, le limpia las algas y lo mordisquea
    const p = reefBite(grid, rng, c, tick, c.sp === LORO);
    if (p === true) { c.fx = c.x; c.fy = c.y; c.fAt = tick; c.s = 'eat'; c.t = 40 + Math.floor(rng() * 40); return; }
    if (p && wetIn(grid, L, p[0], p[1])) { c.s = 'swim'; c.tx = p[0]; c.ty = p[1]; c.t = 90; return; }
  }
  if (want === 'Graze' && food > bite) { c.fx = c.x; c.fy = c.y; c.fAt = tick; if (!(plank > 0.15 && eatPlankton(grid, c.x, c.y, bite * 0.02))) eatAlgae(grid, L, bite); c.ate = null; c.s = 'eat'; c.t = 30 + Math.floor(rng() * 20); return; }
  if (want === 'Rest' || want === 'Sleep') { c.s = 'rest'; c.t = want === 'Sleep' ? 300 + Math.floor(rng() * 300) : 80 + Math.floor(rng() * 80); return; }
  let p = roam(grid, L, c, rng);
  if (want === 'Hide') p = spot(grid, L, rng, c.x, c.y, 2, true);         // al agua más baja, entre las plantas
  else if ((want === 'Social' || want === 'Explore' || want === 'Hunt') && kin && !sp.pred && (c.vf ?? 1) < 0.75) {
    // con hambre no espera al resto: tira para donde comió la última vez (o sale a buscar más lejos) y el cardumen va atrás
    const mem = c.fAt && tick - c.fAt < 3 * TICKS_PER_DAY;
    p = mem ? spot(grid, L, rng, c.fx, c.fy, 1, big < 0.4) : spot(grid, L, rng, c.x, c.y, 2.5, big < 0.4);
    if (p && L.sea && seaDist(grid, L)[tileI(grid, p[0], p[1])] > 5) p = null;
    if (p) c.leadAt = tick;
  }
  if (!p && want === 'Social' && kin) p = spot(grid, L, rng, kx / kin, ky / kin, tight ? 0.35 : 0.8, big < 0.4);   // con el cardumen
  if (!p) {
    p = spot(grid, L, rng, c.x, c.y, big < 0.4 ? 1.5 : 3, big < 0.4) ?? anyWet(grid, L, rng, big < 0.4, c);
    if (p && L.sea && seaDist(grid, L)[tileI(grid, p[0], p[1])] > 5) p = spot(grid, L, rng, c.x, c.y, 2, true);   // en el mar no se van de la costa   // a ver qué hay (los alevines, en el agua baja)
    if (p && big >= 0.45 && refuge(grid, { x: p[0], y: p[1] }, L) && (L.sea || L.maxRank > 1)) p = spot(grid, L, rng, c.x, c.y, 3, false);   // los grandes, más afuera
  }
  if (p) { c.tx = p[0]; c.ty = p[1]; }
}

function tadStep(grid, rng, c, tick, env, L, P, cold) {
  const age = c.age ?? (tick - (c.born ?? tick));
  if (age >= META && !cold) { metamorph(grid, rng, c, L, env); return; }
  if (P && c.s !== 'flee') {                                              // un pez que lo persigue o un pato que mete la cabeza cerca
    let fear = null;
    { const o = P.hunted?.get(c); if (o && o.prey === c && Math.hypot(o.x - c.x, o.y - c.y) < 1) fear = o; }
    if (!fear) for (const o of P.ducks) if (o.s === 'dabble' && Math.hypot(o.x - c.x, o.y - c.y) < 0.8) { fear = o; break; }
    if (fear && rng() < 0.4) { const a = Math.atan2(c.y - fear.y, c.x - fear.x) + (rng() - 0.5); c.s = 'flee'; c.tx = c.x + Math.cos(a); c.ty = c.y + Math.sin(a); c.t = 30; }
  }
  if (c.s === 'flee') { if (swim(grid, L, c, c.tx, c.ty, 0.03, true) || --c.t <= 0) c.s = 'swim'; return; }
  if (c.s === 'nab') {                                                   // atrás de una larva de mosca
    const p = c.prey;
    if (!p || p.gone || p.L !== c.L || --c.t <= 0) { c.prey = null; c.s = 'swim'; c.t = 10; return; }
    if (swim(grid, L, c, p.x, p.y, 0.018, true) || Math.hypot(p.x - c.x, p.y - c.y) < 0.18) { die(p, 'renacuajo'); fed(c, 0.12); c.prey = null; c.s = 'rest'; c.t = 15; c.nabAt = tick; }
    return;
  }
  if (c.s === 'graze') { drift(grid, L, c); if (--c.t <= 0) c.s = 'swim'; return; }
  if (c.s === 'rest') { drift(grid, L, c); if (--c.t > 0) return; c.s = 'swim'; }
  if (!swim(grid, L, c, c.tx, c.ty, cold ? 0.005 : 0.01) && --c.t > 0) return;
  c.t = 40 + Math.floor(rng() * 80);
  { const g = (c.vf ?? 1) < 0.8 && rng() < 0.4 ? wriggler(grid, P, c, L, 1) : null; if (g) { c.s = 'nab'; c.prey = g; c.t = 90; return; } }   // una larva que se retuerce cerca: carne fresca
  let threat = 0, kin = 0, kx = 0, ky = 0, kd = 9;
  for (const o of P?.fish ?? []) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (len(o) > 0.3 && d < 1.6) threat = Math.max(threat, 1 - d / 1.6); }
  for (const o of P?.tad ?? []) { if (o === c) continue; const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < 3) { kin++; kx += o.x; ky += o.y; kd = Math.min(kd, d); } }
  const food = env.cs.food[L.id] ?? 0;
  const want = decide(c, tick, rng, {
    can: ['Graze', 'Hide', 'Social', 'Rest', 'Explore'], night: env.hour < 5 || env.hour >= 21,
    food: food > BITE * 0.4 ? 1 : 0, fear: refuge(grid, c) ? threat * 0.3 : threat, alone: kin ? Math.min(1, kd / 2) : 0.7,
    extra: food > BITE * 0.4 ? {} : { Graze: 0 },
  });
  if (want === 'Graze') { env.cs.food[L.id] = food - BITE * 0.4; c.s = 'graze'; c.t = 40 + Math.floor(rng() * 30); return; }   // raspa la lama verde de las piedras y el fondo
  if (want === 'Rest') { c.s = 'rest'; c.t = 60 + Math.floor(rng() * 80); return; }
  const p = want === 'Hide' ? spot(grid, L, rng, c.x, c.y, 1.5, true) : want === 'Social' && kin ? spot(grid, L, rng, kx / kin, ky / kin, 0.5, true) : spot(grid, L, rng, c.x, c.y, 1, true);   // siempre en el agua baja de la orilla
  if (p) { c.tx = p[0]; c.ty = p[1]; }
}
// Ya tiene las cuatro patas y se le achicó la cola: sale a la orilla convertido en ranita.
function metamorph(grid, rng, c, L, env) {
  const ring = env.ring(L);
  let best = null, bd = 3;
  for (let k = 0; k < 16 && ring.length; k++) {
    const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - c.x, y - c.y);
    if (d < bd) { bd = d; best = [x, y]; }
  }
  if (!best) { c.t = 30; return; }
  const full = env.frogs(L) >= env.room(L);
  c.k = 'frog'; newKind(); c.x = best[0]; c.y = best[1]; c.z = 0; c.young = true; c.s = 'sit'; c.t = full ? 40 : 60 + Math.floor(rng() * 100);
  if (full) c.leave = true;                                              // la orilla ya está llena: se va a buscar otra laguna
  c.voice = c.sex === 'M'; c.face = c.tx >= c.x ? -1 : 1;
  c.agemax = Math.round((3 + hash(c.e ?? 0, 5, 77) * 1.5) * YEAR);      // ahora vive lo que vive una rana
  c.tx = undefined; c.ty = undefined; c.hx = undefined; c.hy = undefined;
  env.cs.metaToday = (env.cs.metaToday ?? 0) + 1; env.cs.metaLake = L.name;
}

// ---- una vez por día: comida del fondo, crecer, desovar, nacer y sequía ----
export function pondDay(grid, rng, list, tick, env, cs) {
  const phase = env.phase, sd = env.sd, food = (cs.food ??= {}), roe = (cs.roe ??= {});
  algaeDay(cs);                                                  // el mar recupera sus algas
  let news = null;
  if (cs.metaToday) { news = `${cs.metaToday === 1 ? 'Un renacuajo salió del agua convertido en ranita' : `${cs.metaToday} renacuajos salieron del agua convertidos en ranitas`}${cs.metaLake ? ` (${cs.metaLake})` : ''}`; cs.metaToday = 0; }
  const by = new Map();
  for (const c of list) if (!c.gone && (c.k === 'pfish' || c.k === 'tadpole')) { let l = by.get(c.L); if (!l) by.set(c.L, l = []); l.push(c); }
  for (const L of grid.lakes ?? []) {
    if (L.sea) { news = seaDay(grid, rng, list, tick, cs, L, by.get(L.id) ?? []) ?? news; continue; }
    const here = by.get(L.id) ?? [], wet = Math.max(0, Math.round(L.size * Math.min(1, L.level / 100 + 0.1)));
    if (L.level <= 0.5) {                                                // se secó: no sobrevive nadie del agua
      const nf = here.filter(c => c.k === 'pfish').length;
      for (const c of here) die(c, 'sequía');
      delete roe[L.id]; if (cs.spawn) delete cs.spawn[L.id]; food[L.id] = 0;
      if (nf >= 3 && L.size >= 12) news ??= `Se secó el ${L.name}: murieron sus ${nf} peces`;
      continue;
    }
    food[L.id] = Math.min(wet * FOOD_CAP, (food[L.id] ?? wet * FOOD_CAP * 0.5) + wet * FOOD_TILE);
    for (const c of here) {
      if (c.k === 'pfish') grow(c);
    }
    settleLake(grid, rng, list, cs, L, here);
    const mine = here.filter(c => c.k === 'pfish');
    roomOf(grid, L, mine, cs);
    // Desove: al empezar el año, y las carpas otra vez cada tanto hasta la mitad si hay lugar. Entre todas no ponen más huevos de los que
    // entran en el lago (roomOf): los que ya nadan, los alevines y los huevos que están por nacer cuentan. Los que hacen nido, aparte (nestDay).
    const first = phase === 0 && sd >= PD[1] && sd <= PD[2] && !cs.bred['p' + L.id], again = !first && (phase === 1 || (phase === 0 && sd > PD[2]));
    if (first || again) {
      const adults = mine.filter(c => !c.young && (c.sz ?? 1) >= 0.8 && !NEST[c.sp]);
      let laid = 0;
      for (const m of adults) {
        if (again && (m.sp || tick - (m.laid ?? -1e9) < BATCH)) continue;
        if (m.sex !== 'F' || (m.vf ?? 0.6) < 0.35 || breedBlockC(m)) continue;
        const dad = adults.find(o => o.sex === 'M' && o.sp === m.sp);
        if (!dad) continue;
        const at = spot(grid, L, rng, m.x, m.y, 3, true) ?? anyWet(grid, L, rng, true);
        if (at && layAt(grid, rng, L, m, dad, at[0], at[1], tick)) laid++;
      }
      if (laid) { if (first) cs.bred['p' + L.id] = true; if (first && L.size >= 12) news ??= `Los peces del ${L.name} desovaron: se ven sus huevos en el agua baja de la orilla`; }
    }
    if (phase <= 2) nestDay(grid, rng, L, mine, tick);
    // nacen: los alevines de los huevos de peces y los renacuajos de las puestas de ranas (a los dos días)
    const n = hatch(grid, rng, list, cs, L, tick);
    if (n >= 3 && L.size >= 12) news ??= `Nacieron ${n} alevines en el ${L.name}`;
    const spots = cs.spawn?.[L.id];
    if (spots?.length) {
      let n = 0;
      cs.spawn[L.id] = spots.filter((s, si) => {
        if (s.out || tick - s.at < 2 * DAY) return true;
        for (let k = 0, m = frogEggs(s); k < m; k++) {
          const q = frogEggAt(s, si, L.id, k), p = wetIn(grid, L, q[0], q[1]) ? q : spot(grid, L, rng, s.x, s.y, 0.6, true); if (!p) continue;
          list.push(hatchTiny(newTadpole(L, p[0], p[1], rng() < 0.5 ? 'M' : 'F', rng, { born: tick, par: s.par ?? undefined }), tick, k));   // cada uno sale de su bolita
          n++;
        }
        return false;                                                   // ya salieron: la puesta deja de verse
      });
      if (!cs.spawn[L.id].length) delete cs.spawn[L.id];
      if (n) news ??= `De los huevos de rana del ${L.name} salieron ${n} renacuajos`;
    }
  }
  return news;
}
const grow = c => {
  if ((c.sz ?? 1) < 1) c.sz = Math.min(1, (c.sz ?? 1) + 0.07 * Math.max(0.2, c.vf ?? 0.5));   // crece si come
  if (c.young && c.sz >= 0.75) c.young = false;
};
// Nacen los alevines de los huevos que ya cumplieron, uno por cada huevo que quedó. Los de un nido se quedan unos días al lado del padre.
function hatch(grid, rng, list, cs, L, tick) {
  const roe = cs.roe; let n = 0;
  if (!roe[L.id]?.length) return 0;
  roe[L.id] = roe[L.id].filter(r => {
    if (!(r.n > 0)) return false;
    if (tick - r.at < HATCH) return true;
    const kept = r.sp === SOL || r.sp === BAGRE ? { kx: r.x, ky: r.y, ku: tick + 2 * DAY } : {};
    for (let k = 0; k < r.n; k++) {
      const q = roeAt(r, L.id, k, L.sea), p = wetIn(grid, L, q[0], q[1]) ? q : spot(grid, L, rng, r.x, r.y, 0.6, !L.sea); if (!p) continue;
      list.push(hatchTiny(newPondFish(L, p[0], p[1], r.sp, bornSex(r.sp, rng), rng, { sz: 0.15, young: true, born: tick, par: r.par ?? undefined, ...kept }), tick, k));
      n++;
    }
    return false;
  });
  if (!roe[L.id].length) delete roe[L.id];
  return n;
}
// Cuántos huevos más entran. Un alevín y un huevo cuentan menos que un grande, porque no todos llegan. En el mar, cada especie tiene su parte.
const ROOM = new WeakMap(), KID = 0.75, EGG = 0.7;
export const seaBase = (grid, L) => Math.min(170, seaCoast(grid, L).length * 0.105) * (grid.critterState?.seaFish ?? 0.85);
const seaWant = (grid, L, sp) => (SEA_MIX[sp] ? seaBase(grid, L) * SEA_MIX[sp].part : 0);
const weigh = (fish, roe, sp) => fish.reduce((t, c) => t + (sp != null && c.sp !== sp ? 0 : c.young ? KID : 1), 0) + roe.reduce((t, r) => t + (sp != null && r.sp !== sp ? 0 : Math.max(0, r.n) * EGG), 0);
function roomOf(grid, L, fish, cs) {
  const roe = cs.roe?.[L.id] ?? [], room = {};
  if (L.sea) for (const sp in SEA_MIX) room[sp] = (Math.max(6, seaWant(grid, L, sp) * 1.25) - weigh(fish, roe, +sp)) / EGG;
  else room.all = (fishCap(L) - weigh(fish, roe)) / EGG;
  ROOM.set(L, room);
  return room;
}
const kin = (grid, L, sp, cs) => pondFishOf(grid, L).filter(c => (c.sp ?? 0) === sp).length + (cs.roe?.[L.id] ?? []).reduce((t, r) => t + (r.sp === sp ? r.n : 0), 0);
const rare = (grid, L, sp, cs) => kin(grid, L, sp, cs) < (FISH_SP[sp].pred ? 2 : 5) + 1;
// Una puesta: tantos huevos como puede esa hembra (con hambre, menos) y como lugar quede. true si puso.
export function layAt(grid, rng, L, m, dad, x, y, tick) {
  const cs = grid.critterState, room = ROOM.get(L) ?? roomOf(grid, L, pondFishOf(grid, L), cs), key = L.sea ? m.sp : 'all', [a, b] = FISH_SP[m.sp ?? 0].fry;
  const n = Math.min(Math.round((a + Math.floor(rng() * (b + 1))) * (0.5 + 0.5 * Math.min(1, (m.vf ?? 0.6) * 1.2))), Math.max(Math.floor(room[key] ?? 0), rare(grid, L, m.sp ?? 0, cs) ? 4 : 0));   // (de la que casi no quedan, siempre entra una puesta chica)
  if (!L.sea && FISH_SP[m.sp ?? 0].pred && kin(grid, L, m.sp, cs) >= Math.max(2, Math.ceil(fishCap(L) / 6))) return false;   // en un lago no entran muchas truchas
  m.laid = tick; m.eggAt = tick + (FISH_SP[m.sp ?? 0].gap ?? 4) * DAY;
  if (n < 2) return false;
  room[key] -= n;
  ((cs.roe ??= {})[L.id] ??= []).push({ x, y, at: tick, sp: m.sp ?? 0, n, n0: n, par: [snap(m), snap(dad)] });
  return true;
}
// Los machos que hacen nido (globo, pez sol, bagre) empiezan uno si hay una hembra con quien criar y lugar para más.
function nestDay(grid, rng, L, fish, tick) {
  const room = ROOM.get(L) ?? {};
  for (const c of fish) {
    if (!NEST[c.sp] || c.sex !== 'M' || c.gone || nests(c) || (c.sz ?? 1) < 0.8 || (c.vf ?? 0.6) < 0.4 || tick < (c.laid ?? -1e9) + 3 * DAY || breedBlockC(c)) continue;
    if ((room[L.sea ? c.sp : 'all'] ?? 0) < 4 || !fish.some(o => o.sp === c.sp && o.sex === 'F' && !o.gone && (o.sz ?? 1) >= 0.8 && (o.eggAt ?? 0) < tick + 2 * DAY)) continue;
    if (fish.filter(o => o.sp === c.sp && nests(o)).length >= (L.sea ? 5 : 2)) continue;
    const p = nestSpot(grid, L, rng, c, fish);
    if (p) { c.bx = p[0]; c.by = p[1]; c.bq = 0; c.gd = null; }
  }
}
const snap = o => o?.mi ? { e: o.e, mi: o.mi, gen: o.gen ?? 0 } : null;
export const parSnap = snap;

// El mar: los peces de la costa son individuos (con su vida, su carácter y su memoria), pero el mar abierto siempre trae
// más: cada día llegan cardúmenes nuevos hasta llenar lo que la costa puede alimentar (menos si se pescó mucho: seaFish).
const coastCache = new WeakMap(), distCache = new WeakMap();
// Cuántas casillas de agua hay hasta la tierra (en el mar; 255 si está lejos de la costa).
export function seaDist(grid, L) {
  let d = distCache.get(L);
  if (d) return d;
  d = new Uint8Array(grid.w * grid.h).fill(255);
  let q = [];
  for (const i of L.tiles) {
    const x = i % grid.w, y = (i / grid.w) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * grid.w + x + dx; if (grid.inside(x + dx, y + dy) && grid.lakeId[j] !== L.id) { d[i] = 1; q.push(i); break; } }
  }
  for (let r = 2; r <= 8 && q.length; r++) {
    const nq = [];
    for (const i of q) { const x = i % grid.w, y = (i / grid.w) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const j = (y + dy) * grid.w + x + dx; if (grid.inside(x + dx, y + dy) && grid.lakeId[j] === L.id && d[j] === 255) { d[j] = r; nq.push(j); } } }
    q = nq;
  }
  distCache.set(L, d);
  return d;
}
const rankOf = (grid, L, i) => L.sea ? seaDist(grid, L)[i] : grid.lakeRank[i];
function seaCoast(grid, L) {
  let c = coastCache.get(L);
  if (!c) { const d = seaDist(grid, L); c = L.tiles.filter(i => grid.lakeWet[i] && d[i] >= 2 && d[i] <= 4); coastCache.set(L, c); }
  return c;
}
// El mar helado es el más rico: ahí hay más peces (de eso viven las focas y los pingüinos).
const coldFish = (grid, L) => { const c = coldShore(grid); return c.sea === L && c.size >= ENOUGH ? Math.min(56, Math.round(c.size * 0.6)) : 0; };
export const seaTarget = (grid, L) => Math.round(seaBase(grid, L) + coldFish(grid, L));
// Un cardumen que llega: todos de la misma especie, juntos.
function school(grid, rng, list, L, i, sp, k, tick, kids = 0) {
  const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
  for (let j = 0; j < k; j++) {
    const p = spot(grid, L, rng, x, y, 0.8, false) ?? [x, y], kid = rng() < kids, sz = kid ? 0.25 + rng() * 0.45 : 0.78 + rng() * 0.22;
    list.push(newPondFish(L, p[0], p[1], sp, bornSex(sp, rng), rng, { sz, young: kid, born: tick - Math.floor((kid ? 0.1 : 0.4 + rng()) * YEAR), eggAt: tick + Math.floor(rng() * (FISH_SP[sp].gap ?? 5) * DAY) }));
  }
}
function seaDay(grid, rng, list, tick, cs, L, here, fresh = false) {
  const coast = seaCoast(grid, L), fish = here.filter(c => c.k === 'pfish'), roe = (cs.roe ??= {});
  if (!coast.length) return null;
  for (const c of fish) grow(c);
  const born = fresh ? 0 : hatch(grid, rng, list, cs, L, tick), room = roomOf(grid, L, fish, cs), pha = Math.floor(tick / DAY / PHASE_DAYS) % 4;
  turnMale(fish);
  // Desovan: las que nadan en cardumen sueltan sus huevos transparentes en el agua, al lado de un macho. La sardina, casi todo el año.
  if (!fresh) for (const m of fish) {
    if (!SEA_MIX[m.sp] || NEST[m.sp] || m.sex !== 'F' || m.gone || (m.sz ?? 1) < 0.8 || (m.vf ?? 0.6) < 0.4 || (m.eggAt ?? 0) > tick || (pha === 3 && m.sp !== 2) || rng() > 0.45 || breedBlockC(m)) continue;
    const dad = fish.find(o => o.sp === m.sp && o.sex === 'M' && !o.gone && (o.sz ?? 1) >= 0.8 && Math.hypot(o.x - m.x, o.y - m.y) < 14), at = dad && spot(grid, L, rng, m.x, m.y, 0.8, false);
    if (at && wetIn(grid, L, at[0] - 0.6, at[1]) && wetIn(grid, L, at[0] + 0.6, at[1]) && wetIn(grid, L, at[0], at[1] - 0.5) && wetIn(grid, L, at[0], at[1] + 0.5)) layAt(grid, rng, L, m, dad, at[0], at[1], tick);
  }
  if (!fresh && pha < 3) nestDay(grid, rng, L, fish, tick);
  // Del mar abierto llega solo lo que falta: si los de acá crían bien, no viene nadie.
  const { far, land } = coldShore(grid), cold = coldFish(grid, L), warm = cold ? coast.filter(i => far[i] > 14) : coast, icy = cold ? coast.filter(i => far[i] <= 9) : [];
  if (grid.lifeless) return null;                                        // al mundo sin vida no llega nadie: solo los que nacen acá
  let left = fresh ? 1e9 : 20;
  for (const sp of Object.keys(SEA_MIX).map(Number).sort(() => rng() - 0.5)) {
    const M = SEA_MIX[sp], at = M.warm ? warm : coast; if (!at.length) continue;
    let miss = seaWant(grid, L, sp) * (fresh ? 1 : 0.8) - weigh(fish, roe[L.id] ?? [], sp);
    if (fresh && miss < 4) miss = 4;                                      // en una isla nueva, dos parejas de cada una como mínimo
    while (miss >= 1 && left > 0) { const k = Math.min(Math.ceil(miss), M.n[0] + Math.floor(rng() * (M.n[1] + 1))); school(grid, rng, list, L, at[Math.floor(rng() * at.length)], sp, k, tick, fresh ? 0.25 : 0); miss -= k; left -= k; }
  }
  let few = cold ? cold + 6 - fish.filter(c => (c.sp === 2 || c.sp === 3) && far[Math.floor(c.y) * grid.w + Math.floor(c.x)] <= 10).length : 0, more = fresh ? 1e9 : Math.max(14, Math.round(cold * 0.5));   // y la costa helada, siempre llena de sardinas y caballas
  const H = cold ? cs.penguinHome : null, byH = i => Math.hypot(i % grid.w + 0.5 - H.x, ((i / grid.w) | 0) + 0.5 - H.y) < 14, by = H ? icy.filter(byH) : [];   // una parte, en las aguas de la colonia: los pingüinos no pescan lejos del nido
  let lack = by.length ? Math.round(cold * 0.35) - fish.filter(c => (c.sp === 2 || c.sp === 3) && byH(Math.floor(c.y) * grid.w + Math.floor(c.x))).length : 0;
  while (lack > 0 && more > 0) { const k = Math.min(lack, 3 + Math.floor(rng() * 4)); school(grid, rng, list, L, by[Math.floor(rng() * by.length)], rng() < 0.75 ? 2 : 3, k, tick); lack -= k; few -= k; more -= k; }
  while (few > 0 && more > 0 && icy.length) { const k = Math.min(few, 3 + Math.floor(rng() * 4)); school(grid, rng, list, L, icy[Math.floor(rng() * icy.length)], rng() < 0.75 ? 2 : 3, k, tick); few -= k; more -= k; }
  if (fresh) turnMale(list.filter(c => c.k === 'pfish' && c.L === L.id));
  return born >= 6 && !cs.told?.seaFry ? ((cs.told ??= {}).seaFry = 1, `Nacieron ${born} alevines en el mar: nadan juntos en el agua baja de la costa`) : null;
}
export function initSea(grid, rng, list, cs) {
  for (const L of grid.lakes ?? []) if (L.sea) seaDay(grid, rng, list, grid.tickNow ?? 0, cs, L, list.filter(c => c.k === 'pfish' && c.L === L.id && !c.gone), true);
}
// El pez sol y el bagre: dos parejas de cada uno, en los lagos más grandes. En una isla nueva reemplazan a algunas carpas; en una partida
// vieja llegan recién cuando en ese lago queda lugar, así nunca suman peces a un lago lleno.
const homes = (grid) => (grid.lakes ?? []).filter(L => !L.sea && L.size >= 12 && L.spring).sort((a, b) => b.size - a.size);
export function wantsNew(grid, L) {
  const l = homes(grid), k = l.indexOf(L); if (k < 0) return [];
  return L.size >= 60 ? [SOL, BAGRE] : k === 0 ? (l.length < 2 ? [SOL, BAGRE] : [SOL]) : l[0].size >= 60 ? [SOL] : k === 1 ? [BAGRE] : k % 2 ? [BAGRE] : [SOL];
}
function settleLake(grid, rng, list, cs, L, here) {
  const done = (cs.lakeMore ??= {}); if (done[L.id] || grid.lifeless) return;
  const fish = here.filter(c => c.k === 'pfish' && !c.gone), sp = wantsNew(grid, L).find(q => !fish.some(c => c.sp === q));
  if (sp == null) { done[L.id] = 1; return; }
  if (weigh(fish, cs.roe?.[L.id] ?? []) + 4 > fishCap(L)) return;
  addPondFish(grid, L, L.tiles[0] % grid.w, (L.tiles[0] / grid.w) | 0, 4, rng, sp, list);
}
// Mundo nuevo (o partida vieja): los peces que ya tenía cada lago, de edades distintas.
export function initPond(grid, rng, list, cs) {
  for (const L of grid.lakes ?? []) {
    if (L.sea || L.size < 3 || L.level <= 8 || !L.spring) continue;      // en los charcos que se secan no viven peces
    let n = Math.min(30, Math.round(L.size * 0.2));
    if (cs.pondFrom) n = Math.min(n, Math.round(L.fish ?? n));         // partida vieja: no más de los que tenía
    const preds = L.size >= 25 && n >= 5 ? Math.max(1, Math.round(n / 7)) : 0, mix = [];
    for (let k = 0; k < preds; k++) mix.push(1);
    if (!cs.pondFrom) { for (const sp of wantsNew(grid, L)) if (n - mix.length >= 6) for (let k = 0, m = Math.max(4, Math.round(n * 0.2)); k < m; k++) mix.push(sp); (cs.lakeMore ??= {})[L.id] = 1; }
    while (mix.length < n) mix.push(0);
    const count = {};
    for (const sp of mix) {
      const p = anyWet(grid, L, rng, false); if (!p) break;
      const j = count[sp] = (count[sp] ?? 0) + 1, sz = j <= 2 && sp ? 0.85 + rng() * 0.15 : 0.45 + rng() * 0.55;
      list.push(newPondFish(L, p[0], p[1], sp, j % 2 ? 'F' : 'M', rng, { sz, young: sz < 0.75 }));
    }
  }
  cs.tad = {};                                                           // los renacuajos ya no son una cuenta: son individuos
}
// Pescar (aldeanos): se lleva a uno de los peces de verdad, el que anda más cerca del anzuelo (a igual distancia, el más grande).
// reach: desde dónde viene un pez a morder. spare(c): true si lo devuelve al agua (se va, asustado).
export function takePondFish(grid, L, x, y, cause, n = 1, { reach = Infinity, spare = null } = {}) {
  const fish = onesOf(grid, 'pfish').filter(c => c.k === 'pfish' && !c.gone && c.L === L.id && (c.sz ?? 1) >= 0.5 && Math.hypot(c.x - x, c.y - y) < (L.sea ? Math.min(6, reach) : reach));   // en el mar: de los que andan cerca
  const bite = c => Math.hypot(c.x - x, c.y - y) - (c.sz ?? 1);
  fish.sort((a, b) => bite(a) - bite(b));
  let k = 0, tries = 0;
  for (const c of fish) {
    if (tries++ >= n) break;
    if (spare?.(c)) { const a = Math.atan2(c.y - y, c.x - x); c.s = 'flee'; c.prey = null; c.t = 50; c.tx = c.x + Math.cos(a) * 1.5; c.ty = c.y + Math.sin(a) * 1.5; burst(x, y, 'splash'); continue; }
    die(c, cause); k++;
  }
  L.fish = Math.max(0, (L.fish ?? 0) - k);
  if (k) burst(x, y, 'splash');
  return k;
}
export const pondFishOf = (grid, L) => onesOf(grid, 'pfish').filter(c => c.k === 'pfish' && !c.gone && c.L === L.id);
// Soltar peces (herramienta de Vida): carpas adultas (o pirañas), que desovan una vez por año.
export function addPondFish(grid, L, x, y, n, rng, sp = 0, list = grid.critters) {
  for (let k = 0; k < n; k++) {
    const p = spot(grid, L, rng, x, y, 2, false) ?? anyWet(grid, L, rng, false); if (!p) break;
    list.push(newPondFish(L, p[0], p[1], sp, k % 2 ? 'M' : 'F', rng, { sz: 0.8 + rng() * 0.2 }));
  }
  L.fish = (L.fish ?? 0) + n;
}

// Cuántos hay en ese lago (o en el mar): grandes, alevines y huevos, en total y de cada especie.
export function fishTally(grid, L) {
  const by = {}, all = { big: 0, kid: 0, egg: 0 }, of = sp => (by[sp] ??= { big: 0, kid: 0, egg: 0 });
  for (const c of onesOf(grid, 'pfish')) if (c.k === 'pfish' && !c.gone && c.L === L.id) { const k = c.young ? 'kid' : 'big'; of(c.sp ?? 0)[k]++; all[k]++; }
  for (const r of grid.critterState?.roe?.[L.id] ?? []) if (r.n > 0) { of(r.sp ?? 0).egg += r.n; all.egg += r.n; }
  return { ...all, by };
}
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`;
export const tallyText = t => [many(t.big, 'grande', 'grandes'), t.kid ? many(t.kid, 'alevín', 'alevines') : '', t.egg ? many(t.egg, 'huevo', 'huevos') : ''].filter(Boolean).join(', ');
// ---- la ficha ----
export function pondInfo(grid, c) {
  const L = grid.lakes?.[c.L], lake = L?.name ?? 'lago';
  if (c.k === 'tadpole') {
    const age = c.age ?? 0, legs = age >= TAD_LEGS;
    const doing = c.s === 'graze' ? 'raspando la lama verde del fondo con su boquita' : c.s === 'flee' ? '¡escapando de un pez que lo persigue!' : c.s === 'nab' ? 'persiguiendo una larva de mosca' : c.nabAt > (grid.tickNow ?? 0) - 40 ? 'tragándose una larva de mosca' : 'nadando en el agua baja de la orilla, con los demás';
    return `<strong>Renacuajo</strong>${lake} · ${doing} · ${legs ? 'Ya le salieron las patas: en unos días sale a la orilla convertido en ranita.' : 'Salió de un huevo de rana; en unos días le saldrán las patas.'} Se lo comen los peces y los patos: de cada puesta llegan a rana unos pocos`;
  }
  const sp = FISH_SP[c.sp ?? 0], own2 = waysText(c, grid.tickNow ?? 0), T = L && fishTally(grid, L).by[c.sp ?? 0], here = T ? ` · ${L.sea ? 'En el mar' : 'En este lago'} hay de los suyos: ${tallyText(T)}${cameText(grid, c)}` : '';
  if (sp.sea) {
    const ATE2 = { alevín: 'un alevín', coral: 'un pedacito de coral', krill: 'unos krill', huevas: 'un huevo de pez', ...Object.fromEntries(FISH_ID.map((id, k) => [id, `${/a$/.test(FISH_SP[k].name) ? 'una' : 'un'} ${FISH_SP[k].name.toLowerCase()}`])) }, solo = sp.pred && c.sp !== 3 || c.sp === GLOBO;
    const doing = own2 ?? (c.s === 'eat' ? (c.ate ? `tragándose ${ATE2[c.ate] ?? 'algo'}` : 'comiendo algas') : c.s === 'chase' ? `¡persiguiendo ${c.prey ? ((c.prey.sz ?? 1) < 0.5 ? 'un alevín' : ATE2[FISH_ID[c.prey.sp ?? 0]] ?? 'un pez') : 'un pez'}!` : c.s === 'flee' ? '¡escapando de un pez grande!' : c.s === 'rest' ? 'quieto, descansando' : (c.sz ?? 1) < 0.5 ? 'nadando en el agua baja, donde los grandes no llegan' : solo ? 'nadando solo' : 'nadando con su cardumen');
    const who = (c.sz ?? 1) < 0.5 ? `Alevín de ${sp.name.toLowerCase()}` : sp.name, about = aboutWays(c);
    if (about) return `<strong>${who}</strong>pez de mar · ${doing} · Come ${sp.eats}. ${about}${here}`;
    return `<strong>${who}</strong>pez de mar · ${doing} · Come ${sp.eats}${here}. Las hembras sueltan sus huevos transparentes en el agua y a los dos días nacen los alevines. Se los comen los tiburones, las caballas y las águilas, y los pescan los aldeanos. Si quedan pocos, llegan más del mar abierto: si se pesca mucho, por un tiempo llegan menos`;
  }
  const name = (c.sz ?? 1) < 0.5 ? `Alevín de ${sp.name.toLowerCase()}` : sp.name;
  const ATE = { octopus: 'un pulpo', axolotl: 'un ajolotito', huevas: 'un huevo de pez', pezsol: 'un pez sol', trucha: 'una trucha', piranha: 'una piraña', bagre: 'un bagre', tadpole: 'un renacuajo', alevín: 'un alevín', carpa: 'una carpa', mosca: FELL.fly, ...FELL, larva: 'una larva de mosquito', gusano: 'una larva de mosca', ninfa: 'una cría de libélula', carroña: 'un pedacito de carroña', mordisco: 'lo que arrancó de un mordisco' };
  const pir = c.sp === PIRANHA, own = pir ? (c.s === 'pick' ? 'limpiando con las demás un animal que se murió en el agua' : c.s === 'nip' ? (c.why0 === 'nest' ? '¡va a morder al que se acercó a su nido!' : c.why0 === 'low' ? '¡va a morder! El lago está bajo y anda apretada' : '¡va a morder: está muerta de hambre!') : (c.nestBy ?? 0) > (grid.tickNow ?? 0) && c.s === 'swim' ? 'cuidando los huevos de su nido' : null) : own2 ?? (c.s === 'pick' ? 'comiendo de un animal que se murió en el agua' : null);
  const doing = fordText(grid, c) ?? own ?? (c.s === 'eat' ? (c.ate ? `tragándose ${ATE[c.ate] ?? 'algo'}` : 'picando algas del fondo') : c.s === 'chase' ? `${FELL[c.prey?.k] ? '¡subiendo a comer ' : '¡persiguiendo '}${FELL[c.prey?.k] ? FELL[c.prey.k] : c.prey?.k === 'wriggler' ? 'una larva de mosquito' : c.prey?.k === 'maggot' ? 'una larva de mosca' : c.prey?.k === 'nymph' ? 'una cría de libélula' : c.prey?.k === 'tadpole' ? 'un renacuajo' : c.prey?.k === 'octopus' ? 'un pulpo' : c.prey?.k === 'axolotl' ? 'un ajolotito' : 'un pez más chico'}!` : c.s === 'flee' ? '¡escapando de un pez grande!' : c.s === 'rest' ? 'quieto cerca del fondo: de noche descansa' : (c.sz ?? 1) < 0.5 ? 'nadando en el agua baja, donde los grandes no llegan' : pir ? 'nadando con su cardumen' : 'nadando despacio');
  if (pir) return `<strong>${name}</strong>${lake} · ${doing} · Come ${sp.eats}. Anda en cardumen para cuidarse, no para cazar. A alguien vivo casi nunca lo muerde: solo si está muerta de hambre, si el lago baja mucho o si se le acercan al nido, que cuida el macho. Se la comen el cocodrilo, la garza, el águila y la trucha, y la pescan los aldeanos`;
  if (aboutWays(c)) return `<strong>${name}</strong>${lake} · ${doing} · Come ${sp.eats}. ${aboutWays(c)}${here}`;
  return `<strong>${name}</strong>${lake} · ${doing} · Come ${sp.eats}${here}. ${sp.pred ? 'Es la que mantiene a raya a las carpas.' : 'Si hay demasiados peces, la comida del fondo no alcanza y pasan hambre.'} ${sp.pred ? 'Una vez por año las hembras ponen huevos en la orilla' : 'Las hembras ponen huevos en la orilla una vez por año, y otra vez si en el lago sobra lugar'}`;
}

// Para la ficha: cómo va en su cardumen (nadie lo manda: va adelante el que tiene hambre y sabe dónde comer).
export function shoalText(grid, c, tick) {
  if (c.k !== 'pfish' || c.sp == null || FISH_SP[c.sp]?.pred || c.sp === GLOBO || c.sp === BAGRE) return '';
  const near = onesOf(grid, 'pfish').filter(o => o.k === 'pfish' && o !== c && !o.gone && o.sp === c.sp && Math.hypot(o.x - c.x, o.y - c.y) < 4);
  if (!near.length) return '';
  if (c.leadAt && tick - c.leadAt < 900) return `Va adelante del cardumen (${near.length + 1}): tiene hambre y ${c.fAt && tick - c.fAt < 3 * TICKS_PER_DAY ? 'tira para donde comió' : 'sale a buscar comida'}, y los demás lo siguen`;
  const lead = near.filter(o => o.leadAt && tick - o.leadAt < 900).length;
  return lead ? `Va con su cardumen (${near.length + 1}), detrás de ${lead === 1 ? 'uno que tiene hambre y sabe dónde hay comida' : `${lead} que tienen hambre y saben dónde hay comida`}` : `Va con su cardumen (${near.length + 1}); nadie lo manda, se mueven juntos`;
}
