// Ciclos de vida de las criaturas chicas. Nadie aparece de la nada: el mundo arranca con algunas (initCritters) y después
// solo nacen de sus padres. Cada rana pone huevos varias veces por año, cuando está bien comida, y los renacuajos salen ranitas (las que caben
// en la orilla). Búhos, águilas y buitres viven en pareja, crían pichones si comieron bien y los jóvenes se van
// a buscar su propio territorio (si no hay lugar, andan errantes y les cuesta más comer). Los tiburones tienen crías, el
// oso hormiguero carga la suya en el lomo, las golondrinas crían en los aleros y cada cueva tiene su colonia de
// murciélagos, que cría una vez por año y pasa hambre si faltan insectos. También mueren de viejos.
// Este módulo también guarda y carga las criaturas con la partida (packCritters / unpackCritters).
import { onesOf } from './kinds.js';
import { being, filled, plain } from './being.js';
import { hatch } from './hatching.js';
import { mapArea } from './area.js';
import { lakesFor, rateLake, rateAt, bornAt, WORTH } from './habitat.js';
import { INCUBATE, atNest, waitsFood } from './brood.js';
import { breedBlockC } from '../ai/vitality.js';
import { packDrink } from './drinking.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { PD, YEAR } from '../core/calendar.js?v=782';
import { hash } from '../core/rng.js';
import { fed } from './vitals.js';
import { onBirth, labor } from './critter-birth.js';
import {
  clamp, coastOf, duckLake, frogLake, duckCap, waterNear, ringOf, waterBeside, pointIn, perchOf, owlHome, eagleHome,
  spawnDucks, liveHills, newAnteater, colony, newBat, OWL_RANGE,
} from './critters.js';
import { cliffHome, cliffPerch } from './vultures.js';
import { settlePair } from './swallows.js';
import { die } from './critter-mind.js';
import { packCarried } from './carried.js';

export { YEAR };
export const newCritterState = () => ({
  init: false, year: -1, said: {}, batOut: {}, trees: 0, treesAt: -1e9, flocks: [],
  south: [],          // patos que se fueron de la isla (partidas viejas): { sex, L (su lago) }
  seaFish: 0.85,      // peces del mar (0 a 1): de eso viven los tiburones
  tad: {},            // renacuajos por lago
  arrived: {}, departed: {}, bred: {}, told: {},
});
export function countTrees(grid, tick, cs) {
  if (cs.init && tick - cs.treesAt < TICKS_PER_DAY) return;
  let n = 0; for (let i = 0; i < grid.tree.length; i++) if (grid.tree[i]) n++;
  cs.trees = n; cs.treesAt = tick;
}
// La colonia de cada cueva (empieza con 4 a 10 y después cambia sola).
export const batsOf = (c, k) => (c.bats ??= colony(c, k));
export const BAT_MAX = 30;
// Los pichones y las crías comen de lo que cazan los padres.
export function feedYoung(grid, p, n) {
  for (const c of onesOf(grid, p.k)) if (c.young && !c.gone && c.k === p.k && (c.mom === p || (c.nest && c.home === p.home))) fed(c, n);
}
// El pichón más hambriento del nido, o la madre que empolla (o null): a él le lleva la presa el padre (una presa alimenta a uno, no a todos).
export function hungriestChick(grid, p, below = 0.85) {
  let best = null;
  for (const c of grid.critters ?? []) if (waitsFood(c, p) && (c.vf ?? 1) < below && (!best || (c.vf ?? 1) < (best.vf ?? 1))) best = c;
  return best;
}
export const hasNestlings = (grid, p) => (grid.critters ?? []).some(c => atNest(c, p));
const homeXY = (grid, i) => [i % grid.w, (i / grid.w) | 0];
const homeDist = (grid, a, b) => Math.hypot(a % grid.w - b % grid.w, ((a / grid.w) | 0) - ((b / grid.w) | 0));

// ---- territorios ----
// Distancia mínima entre nidos de la misma especie: el búho y el águila defienden su zona; los buitres anidan en colonia.
const SPACE = { owl: 15, eagle: 42, vulture: 2 };   // el águila necesita un territorio grande (superpredador)
export function freeHome(grid, rng, kind, near = null) {
  const homes = onesOf(grid, kind).filter(c => c.k === kind && !c.gone && !c.floater && !c.young && c.home != null).map(c => c.home);
  for (const n of grid.bareNests ?? []) if (kind !== 'vulture' && near && n.by == null && homeDist(grid, near[1] * grid.w + near[0], n.i) < 40 && !homes.some(h => homeDist(grid, h, n.i) < SPACE[kind])) return n.i;   // un nido vacío cerca (bird-homes.js)
  for (let k = 0; k < 24; k++) {
    let i;
    if (kind === 'owl') i = near && k < 16 ? owlHome(grid, rng, near[0], near[1], 26) : owlHome(grid, rng, grid.w / 2, grid.h / 2, Math.max(grid.w, grid.h) / 2);
    else if (kind === 'eagle') i = eagleHome(grid, rng, new Set(homes));
    else i = cliffHome(grid, rng, near && k < 16 ? near : null);
    if (i >= 0 && !homes.some(h => homeDist(grid, h, i) < SPACE[kind])) return i;
  }
  return -1;
}
// Ratones que un búho oiría de noche alrededor de un árbol: los que viven cerca (aunque de día estén en la cueva, de noche
// salen a comer y él los oye).
function miceAround(w, grid, i, R = 16) {
  if (!w) return 0;
  const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
  let n = 0;
  for (const e of w.query('Species', 'Position', 'Health')) {
    if (w.get(e, 'Species').id !== 'mouse' || w.has(e, 'Carcass') || w.has(e, 'Livestock')) continue;
    const p = w.get(e, 'Position');
    if (Math.abs(p.x - x) < R && Math.abs(p.y - y) < R && Math.hypot(p.x - x, p.y - y) < R) n++;
  }
  return n;
}
// Un búho que busca dónde vivir (el joven que deja a sus padres, el que anda errante o uno de paso) prueba árboles
// libres de noche: escucha los ratones que andan cerca y a los búhos que ya cazan por ahí (los oye ulular). Se queda
// donde oye ratones para él también (unos 8 por cada búho que caza en esa zona, contándose a él); si no, sigue buscando.
const OWL_MICE = 8;
function owlSpot(grid, rng, near, me = null) {
  // Donde ningún otro búho ulula en toda la isla, le alcanza con oír unos pocos ratones: no los reparte con nadie.
  const alone = !onesOf(grid, 'owl').some(c => c !== me && c.k === 'owl' && !c.gone && !c.young);
  let best = -1, bs = (alone ? 2 : OWL_MICE) - 0.01;
  for (let k = 0; k < (alone ? 18 : 6); k++) {
    const h = freeHome(grid, rng, 'owl', near && k < 4 ? near : null);
    if (h < 0) continue;
    let owls = 1;
    for (const c of onesOf(grid, 'owl')) if (c !== me && c.k === 'owl' && !c.gone && !c.young && !c.floater && c.home != null && homeDist(grid, c.home, h) < OWL_RANGE) owls++;
    const s = miceAround(grid._w, grid, h) / owls;
    if (s > bs) { bs = s; best = h; }
  }
  return best;
}
// Un ave de presa nueva (búho, águila o buitre) en su nido.
export function raptor(kind, home, sex, grid, rng, born, extra = {}) {
  const [x, y, z] = kind === 'vulture' ? cliffPerch(grid, home, sex === 'F') : perchOf(grid, home, sex === 'F');
  const o = being({ k: kind, home, x, y, z, s: kind === 'owl' ? 'roost' : 'nest', t: 0, face: rng() < 0.5 ? -1 : 1, ph: rng() * 6, sex, born });
  if (kind === 'owl') Object.assign(o, { lag: rng() * 0.6, hootAt: 0 });
  else Object.assign(o, { cx: x, cy: y, a: rng() * 6, fed: 0, day: -1 });
  return Object.assign(o, extra);
}
function pairAt(grid, rng, list, kind, home, born) {
  const m = raptor(kind, home, 'M', grid, rng, born()), f = raptor(kind, home, 'F', grid, rng, born());
  m.mate = f; f.mate = m;
  list.push(m, f);
  return [m, f];
}
export const newFrog = (L, x, y, sex, rng, extra = {}) => (being({ k: 'frog', L: L.id, x, y, z: 0, s: 'sit', t: 30 + Math.floor(rng() * 150), face: 1, sex, voice: sex === 'M', ph: rng() * 6, ...extra }));
export const newShark = (L, x, y, sex, rng, extra = {}) => (being({ k: 'shark', L: L.id, x, y, z: 0, s: 'swim', t: 0, face: 1, ph: rng() * 6, tx: x, ty: y, hx: 1, hy: 0, fedAt: -1e9, sex, ...extra }));
// Cuántas ranas caben en la orilla de un lago (las demás ranitas no prosperan o se van a otra laguna).
// ¿Está lista para poner? La hembra que come bien pone varias veces en el año, como las de las lagunas donde nunca hace frío: un tercio de
// año, por lo menos, para juntar otra tanda de huevos.
export const frogRipe = (f, tick) => (f.vf ?? 0.6) > 0.45 && tick - (f.laidAt ?? -1e9) > YEAR / 3;
export const frogRoom = (grid, L) => clamp(Math.round(ringOf(grid, L).tiles.length / 6), 2, 16);

// ---- el mundo arranca con algunas ----
export function initCritters(grid, rng, list, tick, env, cs) {
  const adult = () => tick - Math.floor(rng() * 2 * YEAR);               // adultos de distintas edades
  // Ranas: unas 10 en todo el mapa al empezar (Anibal), de a pareja en las lagunas más grandes; las demás lagunas las
  // pueblan después las ranitas que nacen y se van a buscar orilla.
  const frogLakes = lakesFor(grid, 'frog', grid.lakes.filter(frogLake)).sort((a, b) => ringOf(grid, b).tiles.length - ringOf(grid, a).tiles.length);
  const frogsAt = new Map(); let left = 10;
  for (let pass = 0; left > 0 && frogLakes.length && pass < 5; pass++) for (const L of frogLakes) { if (left <= 0) break; const k = Math.min(2, left); frogsAt.set(L.id, (frogsAt.get(L.id) ?? 0) + k); left -= k; }
  for (const L of grid.lakes) {
    if (duckLake(L)) {                                                    // patos
      const n = duckCap(L);
      spawnDucks(grid, rng, list, L, n);
    }
    if (frogLake(L)) {                                                    // ranas en la orilla 
      const ring = ringOf(grid, L).tiles, n = frogsAt.get(L.id) ?? 0;
      for (let k = 0; k < n && ring.length; k++) {
        const [x, y] = pointIn(grid, ring[Math.floor(rng() * ring.length)], rng), w = waterBeside(grid, x, y);
        if (w) list.push(newFrog(L, x, y, k % 2 ? 'F' : 'M', rng, { s: 'sit', face: w[0] >= x ? 1 : -1 }));
      }
    }
  }
  const owlPairs = cs.trees >= 60 ? clamp(Math.round(cs.trees / 600), 1, 4) : 0;
  for (let k = 0; k < owlPairs; k++) {                                     // ya vivían acá: cada pareja, donde se oyen ratones
    let h = -1, most = -1;
    for (let q = 0; q < 6; q++) { const i = freeHome(grid, rng, 'owl'), n = i < 0 ? -1 : miceAround(grid._w, grid, i, 24); if (n > most) { most = n; h = i; } }
    if (h >= 0) pairAt(grid, rng, list, 'owl', h, adult);
  }
  const eaglePairs = cs.trees >= 80 ? clamp(Math.round(mapArea(grid.w, grid.h) / 18000), 1, 2) : 0;
  for (let k = 0; k < eaglePairs; k++) { const h = freeHome(grid, rng, 'eagle'); if (h >= 0) pairAt(grid, rng, list, 'eagle', h, adult); }
  let rock = 0; for (let i = 0; i < grid.map.bio.length; i++) if (grid.map.bio[i] === 8) rock++;   // montaña: ahí anidan los buitres
  const vulturePairs = rock >= 40 ? clamp(Math.round(rock / 500), 1, 3) : 0;
  let colonyAt = null;
  for (let k = 0; k < vulturePairs; k++) { const h = freeHome(grid, rng, 'vulture', colonyAt); if (h >= 0) { pairAt(grid, rng, list, 'vulture', h, adult); colonyAt ??= homeXY(grid, h); } }
  // las golondrinas llegan volando el primer día (swallows.js)
  const sea = grid.lakes.find(L => L.sea);
  if (sea) {
    const coast = coastOf(grid, sea).tiles;
    const pairs = coast.length < 60 ? 0 : clamp(Math.round(coast.length / 1800), 1, 2);
    for (let k = 0; k < pairs; k++) {
      const i = coast[Math.floor(rng() * coast.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5;
      for (const sex of ['M', 'F']) { const p = waterNear(grid, sea, x, y, 4, rng) ?? [x, y]; list.push(newShark(sea, p[0], p[1], sex, rng, { born: adult() })); }
    }
  }
  const every = liveHills(grid), own = every.filter(a => rateAt(grid, 'anteater', a.x, a.y) === 'home'), hills = own.length ? own : every;   // en su bioma, donde haya hormigueros
  if (every.length >= 6) {                                                // una pareja de osos hormigueros
    const a = hills[Math.floor(rng() * hills.length)];
    for (const sex of ['M', 'F']) for (let k = 0; k < 20; k++) {
      const x = a.x + Math.round((rng() - 0.5) * 16), y = a.y + Math.round((rng() - 0.5) * 16);
      if (grid.inside(x, y) && grid.passable(x, y) && !grid.built[y * grid.w + x] && (k > 14 || rateAt(grid, 'anteater', x, y) === 'home')) { list.push(newAnteater(grid, rng, x + 0.5, y + 0.6, { sex, born: adult() })); break; }
    }
  }
  (grid.caves ?? []).forEach((c, k) => batsOf(c, k));
}

// ---- una vez por día: crías, pichones, renacuajos, territorios y vejez ----
export function lifeDay(w, grid, rng, list, tick, env, cs) {
  const news = [
    frogDay(grid, rng, list, tick, env, cs),
    raptorDay(grid, rng, list, tick, env, cs, 'owl'),
    raptorDay(grid, rng, list, tick, env, cs, 'eagle'),
    raptorDay(grid, rng, list, tick, env, cs, 'vulture'),
    sharkDay(grid, rng, list, tick, env, cs),
    anteaterDay(grid, rng, list, tick, env),
    arrivals(grid, rng, list, tick, env, cs),
  ].filter(Boolean);
  return news[0] ?? null;
}

// Llegan de afuera: si de una especie quedan menos de dos parejas y la isla todavía le sirve (árboles para el búho,
// hormigueros para el oso hormiguero), cada tanto llega uno nuevo del sexo que falta (volando o caminando desde el monte).
// No aparece de la nada: es un animal de otra zona que viene a ocupar el lugar libre.
function arrivals(grid, rng, list, tick, env, cs) {
  const A = cs.arrived2 ??= {};
  for (const kind of ['owl', 'eagle', 'anteater']) {
    const adults = list.filter(c => c.k === kind && !c.gone && !c.young);
    if (tick - (A[kind] ?? -1e9) < 5 * TICKS_PER_DAY) continue;
    if (kind === 'owl') {                                                // un búho de paso: se queda si encuentra un árbol libre donde de noche oye ratones
      if ((cs.trees ?? 0) < 60) continue;                                // (no sabe cuántos búhos hay en la isla: los árboles de los otros tienen dueño, y
      A.owl = tick;                                                      // donde no se oyen ratones sigue de largo)
      const lone = adults.find(c => !c.mate);                            // una lechuza sola ulula: la oye uno del otro sexo que pasaba
      const best = owlSpot(grid, rng, lone ? homeXY(grid, lone.home) : null);
      if (best < 0) continue;
      const sex = lone ? (lone.sex === 'M' ? 'F' : 'M') : rng() < 0.5 ? 'M' : 'F';
      list.push(raptor('owl', best, sex, grid, rng, tick - 30 * TICKS_PER_DAY, { vf: 0.7 }));
      return `Llegó ${sex === 'M' ? 'un búho' : 'una lechuza hembra'} de otra zona: encontró un árbol libre donde se oyen ratones y no caza otro búho`;
    }
    if (adults.length >= (kind === 'eagle' ? 2 : 4)) continue;
    const males = adults.filter(c => c.sex === 'M').length, sex = males * 2 < adults.length ? 'M' : males * 2 > adults.length ? 'F' : rng() < 0.5 ? 'M' : 'F';
    if (kind === 'eagle') {
      if ((cs.trees ?? 0) < 80) continue;
      const lone = adults.find(c => !c.mate), h = lone ? lone.home : freeHome(grid, rng, kind); if (h < 0 || h == null) continue;
      list.push(raptor(kind, h, sex, grid, rng, tick - 30 * TICKS_PER_DAY, { vf: 0.7 }));
      A[kind] = tick; return `Llegó ${sex === 'M' ? 'un águila macho' : 'un águila hembra'} desde las sierras a ocupar el territorio libre`;
    }
    const hills = (grid.anthills ?? []).filter(a => !a.dead && WORTH[rateAt(grid, 'anteater', a.x, a.y)] >= 2);
    if (hills.length < 3) continue;
    const a = hills[Math.floor(rng() * hills.length)];
    for (let k = 0; k < 20; k++) {
      const r = 6 + rng() * 10, t = rng() * 6.283, x = Math.floor(a.x + Math.cos(t) * r), y = Math.floor(a.y + Math.sin(t) * r);
      if (!grid.inside(x, y) || !grid.terrainPassable(x, y) || grid.lakeId?.[y * grid.w + x] >= 0) continue;
      list.push(newAnteater(grid, rng, x + 0.5, y + 0.5, { sex, born: tick - Math.floor(1.25 * YEAR), vf: 0.7 }));
      A[kind] = tick; return `Llegó ${sex === 'M' ? 'un oso hormiguero' : 'una osa hormiguera'} desde el monte: viene por los hormigueros`;
    }
  }
  // golondrinas: si no queda ninguna llega una pareja nueva a hacer su nido
  if (!list.some(c => c.k === 'swallow' && !c.gone) && tick - (A.swallow ?? -1e9) >= 5 * TICKS_PER_DAY && grid._w) {
    A.swallow = tick;
    if (settlePair(grid, grid._w, rng, list)) return 'Llegó una pareja de golondrinas desde el norte: busca dónde hacer su nido de barro';
  }
  // murciélagos: si no queda ninguno en la isla, llega una colonia chica a una cueva vacía
  if ((grid.caves ?? []).length && !list.some(c => c.k === 'bat' && !c.gone) && tick - (A.bat ?? -1e9) >= 5 * TICKS_PER_DAY) {
    const k = Math.floor(rng() * grid.caves.length), cv = grid.caves[k];
    A.bat = tick; (cs.batInit ??= {})[k] = true;
    for (let q = 0; q < 4; q++) list.push(newBat(grid, k, rng, { sex: q % 2 ? 'M' : 'F', vf: 0.7 }));
    cv.bats = 4;
    return `Llegaron cuatro murciélagos de otra zona y se instalaron en ${cv.name ?? 'una cueva'}`;
  }
  // ranas: una laguna buena sin ranas (ni huevos) recibe una pareja que llega saltando de otro bañado
  if (tick - (A.frog ?? -1e9) >= 4 * TICKS_PER_DAY) for (const L of grid.lakes ?? []) {
    if (L.sea || !frogLake(L) || rateLake(grid, 'frog', L) === 'bad' || list.some(c => (c.k === 'frog' || c.k === 'tadpole') && !c.gone && c.L === L.id) || cs.spawn?.[L.id]?.length) continue;
    const ring = ringOf(grid, L).tiles; if (!ring.length) continue;
    A.frog = tick;
    for (let q = 0; q < 2; q++) { const [x, y] = pointIn(grid, ring[Math.floor(rng() * ring.length)], rng); list.push(newFrog(L, x, y, q ? 'F' : 'M', rng, { vf: 0.7 })); }
    return `Llegaron dos ranas saltando de otro bañado a la orilla del ${L.name}`;
  }
  return null;
}

// Ranas: ponen huevos en el agua, los renacuajos crecen
// (los peces y los patos se comen muchos) y salen ranitas; las que no caben en la orilla buscan otra laguna.
function frogDay(grid, rng, list, tick, env, cs) {
  const byLake = new Map(), ducks = new Map();
  for (const c of list) {
    if (c.gone) continue;
    if (c.k === 'frog') { const l = byLake.get(c.L); if (l) l.push(c); else byLake.set(c.L, [c]); }
    else if (c.k === 'duck' && !c.flock) ducks.set(c.L, (ducks.get(c.L) ?? 0) + 1);
  }
  let news = null;
  for (const L of grid.lakes) {
    if (L.sea) continue;
    const frogs = byLake.get(L.id) ?? [];
    for (const f of frogs) if (f.young && tick - (f.born ?? 0) > YEAR * 0.8) f.young = false;   // las ranitas del año pasado ya son grandes
    if (frogLake(L)) {
      const adults = frogs.filter(f => !f.gone && !f.young && f.s !== 'hib');
      const moms = adults.filter(f => f.sex === 'F' && frogRipe(f, tick));
      // Si el agua ya está llena de renacuajos o de huevos, espera: las de verdad eligen dónde poner, y ahí a los suyos no les alcanzaría la comida.
      const kids = moms.length ? list.reduce((n, c) => n + (c.k === 'tadpole' && !c.gone && c.L === L.id ? 1 : 0), 0) + (cs.spawn?.[L.id]?.length ?? 0) * 8 : 0;
      if (moms.length && kids < 12 && adults.some(f => f.sex === 'M')) {
        const spots = ((cs.spawn ??= {})[L.id] ??= []), ring = ringOf(grid, L).tiles;   // dónde quedó cada puesta: se ve en el agua
        const snap = o => o?.mi ? { e: o.e, mi: o.mi, gen: o.gen ?? 0 } : null;
        for (const m of moms) {
          let at = waterBeside(grid, m.x, m.y);
          for (let k = 0; !at && k < 6 && ring.length; k++) { const [x, y] = pointIn(grid, ring[Math.floor(rng() * ring.length)], rng); at = waterBeside(grid, x, y); }
          const dad = (m.chose && adults.find(f => f.sex === 'M' && f.uid === m.chose)) || adults.find(f => f.sex === 'M');   // el que ella eligió por su canto
          if (!at) continue;
          m.laidAt = tick; m.chose = null; m.vf = Math.max(0.1, (m.vf ?? 0.6) - 0.15);   // los huevos le salen del cuerpo: queda con hambre
          spots.push({ x: at[0] + (rng() - 0.5) * 0.4, y: at[1] + (rng() - 0.5) * 0.3, at: tick, par: [snap(m), snap(dad) ?? snap(m)] });   // los renacuajos salen en pond-life.js
        }
        news ??= `Las ranas del ${L.name} pusieron sus huevos en el agua: en dos días salen los renacuajos`;
      }
    }
    if (cs.spawn?.[L.id] && !frogLake(L)) delete cs.spawn[L.id];          // se secó la laguna: los huevos no sobreviven
  }
  return news;
}
function nearPond(grid, from, list) {
  const [fx, fy] = homeXY(grid, from.tiles[0]);
  let best = null, bd = 40;
  for (const L of grid.lakes) {
    if (L === from || !frogLake(L) || rateLake(grid, 'frog', L) === 'bad') continue;
    const n = list.filter(f => f.k === 'frog' && !f.gone && f.L === L.id).length;
    if (n >= frogRoom(grid, L)) continue;
    const [x, y] = homeXY(grid, L.tiles[0]), d = Math.hypot(x - fx, y - fy);
    if (d < bd) { bd = d; best = L; }
  }
  return best;
}

// Búhos, águilas y buitres: forman pareja, crían una vez por año si comieron bien, los pichones dejan el nido a los pocos días
// y más grandes se van a buscar su propio territorio.
const RAPTOR = {
  owl: { lay: 3, fledge: 0.13, leave: 0.42, max: 3, minFood: 0.35 },   // la lechuza pone más tarde, según lo que cazaron esas noches
  eagle: { lay: 2, fledge: 0.2, leave: 0.46, max: 2, minFood: 0.45 },
  vulture: { lay: 2, fledge: 0.25, leave: 0.5, max: 1, minFood: 0.45 },
};
const CHICKS = {
  owl: n => `Nacieron ${n === 1 ? 'un pichón' : `${n} pichones`} de búho en un nido viejo de ramas: los padres les traen ratones de noche`,
  eagle: n => `Nació ${n === 1 ? 'un aguilucho' : `${n} aguiluchos`} en el nido de las águilas`,
  vulture: () => 'Nació un pichón de buitre en el risco',
};
const LAID = {
  owl: n => `Una hembra de búho puso ${n === 1 ? 'un huevo' : `${n} huevos`} en un nido viejo que dejó otra ave: ella los empolla y el macho le trae la comida`,
  eagle: n => `El águila puso ${n === 1 ? 'un huevo' : `${n} huevos`} en su nido y se echó encima`,
  vulture: () => 'Una pareja de buitres puso su huevo en el risco',
};
const YOUNG_LEAVE = {
  owl: 'Los búhos jóvenes dejaron a sus padres y salieron a buscar su propio territorio',
  eagle: 'El águila joven dejó el nido de sus padres: busca su propio territorio',
  vulture: 'El buitre joven ya vuela solo con la colonia',
};
function raptorDay(grid, rng, list, tick, env, cs, kind) {
  const R = RAPTOR[kind], { phase, sd } = env, birds = list.filter(c => c.k === kind && !c.gone);
  if (!birds.length) return null;
  let news = null;
  if (kind === 'owl') for (const b of birds) if (!b.young) b.caught = Math.round((b.caught ?? 0) * 0.75 * 100) / 100;   // lo que cazó estos días (lo de antes se le va olvidando; el que recién llega no trae nada anotado: cuenta lo que caza acá)
  if (kind === 'owl') for (const b of birds) if (!b.young && !b.gone) {
    b.lean = (b.vf ?? 1) < 0.45 ? (b.lean ?? 0) + 1 : Math.max(0, (b.lean ?? 0) - 1);   // días seguidos con hambre
    if (!b.lean) b.found = null;                                         // en su zona come bien: no piensa en irse
    else if (b.found?.[2] >= 2 && !hasNestlings(grid, b)) {             // en su zona pasa hambre y lejos cazó varias veces: se muda cerca de ahí (con su pareja)
      const h = freeHome(grid, rng, 'owl', [b.found[0], b.found[1]]);
      if (h >= 0) { b.home = h; if (b.mate && !b.mate.gone) b.mate.home = h; b.found = null; b.lean = 0; news ??= 'Un búho pasaba hambre cerca de su árbol: se mudó a donde encontró ratones'; }
    }
    else if (b.lean >= 2 && (b.vf ?? 1) < 0.3 && !hasNestlings(grid, b)) {   // días con hambre, ya buscó lejos y no encontró ratones: se va de la isla
      b.gone = true; b.left = true;                                      // antes de quedarse sin fuerzas (como el búho de verdad cuando escasean)
      news ??= 'Un búho pasaba hambre hace días y no encontraba ratones en ningún lado: se fue volando a buscar otra zona';
    }
  }
  for (const b of birds) if (b.mate && (b.mate.gone || b.mate.mate !== b)) b.mate = null;
  const singles = birds.filter(b => !b.young && !b.mate);                // los solos buscan pareja del otro sexo
  for (const a of singles) {
    if (a.mate) continue;
    let best = null, bd = kind === 'vulture' ? 90 : 60;
    for (const b of singles) if (b !== a && !b.mate && b.sex !== a.sex) { const d = homeDist(grid, a.home, b.home); if (d < bd) { bd = d; best = b; } }
    if (!best) continue;
    const stay = a.floater && !best.floater ? best : best.floater && !a.floater ? a : a.sex === 'M' ? a : best, go = stay === a ? best : a;
    a.mate = best; best.mate = a; go.home = stay.home; go.floater = false; stay.floater = false;
    news ??= kind === 'owl' ? 'Dos búhos formaron pareja: van a compartir el árbol' : kind === 'eagle' ? 'Dos águilas formaron pareja y arreglan su nido' : null;
  }
  for (const b of birds) if (b.floater && !b.mate && !b.young) {        // los errantes siguen buscando un lugar libre
    const h = kind === 'owl' ? owlSpot(grid, rng, homeXY(grid, b.home), b) : freeHome(grid, rng, kind, homeXY(grid, b.home));
    if (h >= 0) { b.home = h; b.floater = false; b.seek = undefined; }
    else if (kind === 'owl' && (b.seek = (b.seek ?? 0) + 1) >= 3) {   // el búho joven: tres días buscando y donde va le contesta un dueño o no oye ratones: se va lejos
      b.gone = true; b.left = true; news ??= 'Un búho joven buscó tres noches un árbol libre donde se oyeran ratones; en todos lados le contestaba un dueño o no se oía nada, así que se fue volando a buscar territorio lejos';
    }
  }
  for (const f of birds) if (f.eggs && tick - f.eggs.at >= INCUBATE - 600) {   // nacen (el cuidado del nido, en brood.js)
    const n = f.eggs.home === f.home ? f.eggs.n : 0;
    for (let k = 0; k < n; k++) list.push(hatch(raptor(kind, f.home, rng() < 0.5 ? 'M' : 'F', grid, rng, tick, { young: true, nest: true, vf: 0.85 }), tick, k));
    f.eggs = null; f.sit = false; if (n) news ??= CHICKS[kind](n);
  }
  if (phase === 0 && sd === PD[R.lay]) for (const f of birds) {
    if (f.sex !== 'F' || f.young || !f.mate || f.floater || f.bredYear === env.year || breedBlockC(f)) continue;
    f.bredYear = env.year;
    const food = ((f.vf ?? 0.6) + (f.mate.vf ?? 0.6)) / 2;
    if (food < R.minFood) continue;                                     // con hambre, este año no crían
    let n = Math.max(1, Math.min(R.max, 1 + (food > 0.65 ? 1 : 0) + (food > 0.85 && rng() < 0.5 ? 1 : 0)));
    if (kind === 'owl') {                                                // el búho pone según cómo le viene yendo de caza a la pareja (como la lechuza de verdad):
      const got = (f.caught ?? 0) + (f.mate.caught ?? 0);                // si casi no encuentran ratones, ponen uno o ninguno
      n = Math.min(n, got < 1.3 ? 0 : got < 2.2 ? 1 : got < 3.2 ? 2 : 3);   // (una pareja que come lo justo caza unos 0,7 por noche)
    }
    if (!n) { news ??= 'Una pareja de búhos no puso huevos este año: casi no encuentran ratones para cazar'; continue; }
    f.eggs = { n, at: tick, home: f.home };
    news ??= LAID[kind](n);
  }
  for (const c of birds) if (c.young && c.nest && tick - (c.born ?? 0) >= R.fledge * YEAR) c.nest = false;   // ya vuelan
  for (const c of birds) if (c.young && !c.nest && tick - (c.born ?? 0) >= R.leave * YEAR) {
    c.young = false;
    const h = kind === 'owl' ? owlSpot(grid, rng, homeXY(grid, c.home), c) : freeHome(grid, rng, kind, homeXY(grid, c.home));
    if (h >= 0) c.home = h;
    else { c.floater = true; c.seek = 0; }                              // sin lugar libre: anda errante, buscando
    news ??= YOUNG_LEAVE[kind];
  }
  if (kind === 'owl') for (const c of birds) {                          // el águila a veces se lleva un pichón de búho
    if (!c.young || !c.nest || rng() > 0.02) continue;
    if (!list.some(e => e.k === 'eagle' && !e.gone && !e.young && homeDist(grid, e.home, c.home) < 25)) continue;
    die(c, 'águila'); news ??= 'Un águila se llevó un pichón de búho del nido';
  }
  return news;
}

// Tiburones: los peces del mar se reponen de a poco (si hay muchos tiburones, escasean y pasan hambre);
// una vez por año, cada hembra bien comida tiene una o dos crías si hay un macho.
function sharkDay(grid, rng, list, tick, env, cs) {
  const f0 = cs.seaFish ?? 0.85;
  cs.seaFish = clamp(f0 + 0.15 * f0 * (1 - f0) + 0.004, 0, 1);
  const sharks = list.filter(c => c.k === 'shark' && !c.gone && c.s !== 'beached');   // el varado no está para criar
  const grown = sharks.filter(c => !c.young), noM = !grown.some(c => c.sex === 'M'), noF = !grown.some(c => c.sex === 'F');
  if ((sharks.length < 2 || ((noM || noF) && grown.length < 4)) && (cs.sharkIn ?? -1e9) < tick - 6 * TICKS_PER_DAY && (cs.seaAlgae ?? 0.8) > 0.2) {   // el mar es abierto: si quedan pocos (o falta macho o hembra), llega uno de afuera siguiendo los cardúmenes
    const L = (grid.lakes ?? []).find(l => l.sea), coast = L ? coastOf(grid, L).tiles : null;
    if (coast?.length) {
      cs.sharkIn = tick;
      const i = coast[Math.floor(rng() * coast.length)], p = waterNear(grid, L, i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, 6, rng);
      if (p) { list.push(newShark(L, p[0], p[1], noF ? 'F' : noM ? 'M' : rng() < 0.5 ? 'M' : 'F', rng, { vf: 0.7 })); return 'Un tiburón llegó desde mar abierto siguiendo a los cardúmenes'; }
    }
  }
  if (!sharks.length) return null;
  if (env.phase === 0 && env.sd === PD[0]) for (const c of sharks) if (c.young && tick - (c.born ?? 0) > YEAR * 0.75) c.young = false;
  if (env.phase !== 0 || env.sd !== PD[2] || !sharks.some(c => c.sex === 'M' && !c.young)) return null;
  for (const f of sharks) {
    if (f.sex !== 'F' || f.young || f.bredYear === env.year) continue;
    f.bredYear = env.year;
    if ((f.vf ?? 0.6) < 0.5 || breedBlockC(f) || rng() < (tick - (f.met ?? -1e9) < 3 * TICKS_PER_DAY ? 0.2 : 0.6)) continue;   // crían despacio: más si se encontraron con el macho estos días
    if (grid.lakes[f.L]) labor(f, tick, 1 + (rng() < 0.5 ? 1 : 0));
  }
  return null;
}
onBirth('shark', (grid, rng, f, tick) => { const L = grid.lakes[f.L]; if (!L) return null; const c = newShark(L, f.x, f.y, rng() < 0.5 ? 'M' : 'F', rng, { young: true, born: tick, vf: 0.8 }); grid.critters.push(c); return c; },
  (grid, rng, f, tick, env) => env.news?.('Nacieron tiburoncitos cerca de la costa'));

// Oso hormiguero: una cría por año, que viaja montada en el lomo de la madre hasta que crece.
function anteaterDay(grid, rng, list, tick, env) {
  const all = list.filter(c => c.k === 'anteater' && !c.gone);
  if (!all.length) return null;
  let news = null;
  if (env.phase === 2 && env.sd >= PD[3]) for (const c of all) if (c.young && c.mom) {
    c.young = false; c.mom = null; c.z = 0; c.s = 'walk'; c.t = 0; c.born ??= tick;
    news ??= 'La cría del oso hormiguero ya es grande: se bajó del lomo de su madre y se fue por su cuenta';
  }
  if (env.phase === 0 && env.sd === PD[3]) for (const f of all) {
    if (f.sex !== 'F' || f.young || f.bredYear === env.year) continue;
    f.bredYear = env.year;
    if ((f.vf ?? 0.6) < 0.45 || breedBlockC(f) || all.some(c => c.mom === f)) continue;
    if (!all.some(m => m.sex === 'M' && !m.young && Math.hypot(m.x - f.x, m.y - f.y) < 90)) continue;
    labor(f, tick);
  }
  return news;
}
onBirth('anteater', (grid, rng, f, tick) => { const c = newAnteater(grid, rng, f.x, f.y, { young: true, mom: f, sex: rng() < 0.5 ? 'M' : 'F', born: tick, vf: 0.8, z: 0.24 }); grid.critters.push(c); return c; },
  (grid, rng, f, tick, env) => env.news?.('Nació un osito hormiguero: viaja montado en el lomo de su madre'));

onBirth('bat', (grid, rng, m, tick) => { const c = newBat(grid, m.cave, rng, { young: true, mom: m, born: tick, par: [snapP(m), snapP(m.mate?.mi ? m.mate : m)], vf: 0.9 }); grid.critters.push(c); return c; }, (grid, rng, m) => { m.mate = null; });
// ---- murciélagos: la colonia de cada cueva, al amanecer ----
// Comen solo lo que atraparon, uno por uno (critters.js). Una vez por año nace una cría por hembra
// sin comer y al despertar faltan algunos (más si llegaron flacos).
const snapP = o => ({ e: o.e, mi: o.mi, gen: o.gen ?? 0 });
export function batDay(grid, rng, env, cs) {
  const caves = grid.caves ?? [];
  if (!caves.length) return null;
  const { phase, sd } = env;
  let news = null;
  const bats = onesOf(grid, 'bat').filter(b => b.k === 'bat' && !b.gone);
  for (const b of bats) if (b.young && phase >= 2) { b.young = false; b.mom = null; }   // la cría ya vuela sola
  caves.forEach((c, k) => {
    const here = bats.filter(b => b.cave === k);
    if (phase === 1 && sd >= PD[1] && !cs.bred['b' + k]) {                    // una vez por año, cada hembra bien comida tiene una cría
      cs.bred['b' + k] = true;
      const dads = here.filter(b => b.sex === 'M' && !b.young);
      let pups = 0;
      for (const m of here) {
        if (m.sex !== 'F' || m.young || (m.vf ?? 0) < 0.5 || breedBlockC(m) || here.length + pups >= BAT_MAX || !dads.length) continue;
        m.mate = dads[Math.floor(rng() * dads.length)]; labor(m, env.tick + Math.floor(rng() * 1500)); pups++;   // cada una a su hora, colgada en la cueva
      }
      if (pups >= 2) news ??= `Nacieron ${pups} murcielaguitos en la ${c.name ?? 'cueva'}`;
    }
  });
  if (phase === 1 && !cs.bred.bmove) {                                  // de una cueva llena se mudan algunos a una vacía (los mismos)
    const count = k => bats.filter(b => b.cave === k).length;
    const fi = caves.findIndex((c, k) => count(k) >= 18), ei = caves.findIndex((c, k) => count(k) === 0);
    if (fi >= 0 && ei >= 0 && Math.hypot(caves[fi].x - caves[ei].x, caves[fi].y - caves[ei].y) < 70) {
      cs.bred.bmove = true;
      bats.filter(b => b.cave === fi && !b.young).slice(0, 4).forEach(b => { b.cave = ei; if (b.s === 'roost') b.s = 'home'; });
      news ??= `Unos murciélagos de la ${caves[fi].name ?? 'cueva'} se mudaron a la ${caves[ei].name ?? 'cueva vacía'}`;
    }
  }
  return news;
}

// ---- guardar y cargar ----
// Lo que apunta a otra criatura (la madre, el de adelante en la fila, la pareja) se guarda como índice; lo que apunta a
// cosas que cambian (la presa, el hormiguero) no se guarda y la criatura vuelve a decidir. Las bandadas en vuelo
// se guardan ya llegadas (o ya en el sur), y los murciélagos que andan afuera vuelven a su colonia.
const DROP = new Set(['_ridge', 'wash', 'cool', 'flock', 'prey', 'preyE', 'hill', 'last', 'skip', 'lick', 'rx', 'ry', 'rz', 'eyes', 'meal', 'slot', 'ox', 'oy', 'oz', '_lx', '_ly', '_lz', '_mt', '_cx', '_cy', '_fish']);
const REFS = ['mom', 'lead', 'mate', 'mate2', 'bride'];
export function packCritters(grid) {
  const cs = grid.critterState;
  if (!cs) return null;
  const all = (grid.critters ?? []).filter(c => !c.gone);
  const south = [...(cs.south ?? [])];
  let swSouth = cs.swSouth ?? 0;
  const keep = [];
  for (const c of all) {
    if (c.k === 'ring' || c.k === 'fish') continue;
    if (c.k === 'bat' && c.s !== 'roost' && c.s !== 'hib') { keep.push(c); continue; }   // (los que estaban afuera vuelven a la cueva al cargar: s se corrige abajo)
    if (c.k === 'duck' && c.flock?.mode === 'out') { south.push({ sex: c.sex ?? 'F', L: c.home ?? c.L }); continue; }
    if (c.k === 'swallow' && c.s === 'leave') { swSouth++; continue; }
    keep.push(c);
  }
  const idx = new Map(keep.map((c, i) => [c, i]));
  const list = keep.map(c => {
    const o = {};
    for (const [k, v] of Object.entries(filled(c))) {
      if (DROP.has(k)) continue;
      if (REFS.includes(k)) { if (v && idx.has(v)) o[k] = idx.get(v); continue; }
      if (v === null || typeof v !== 'object' || (Array.isArray(v) && v.every(n => typeof n === 'number'))) o[k] = v;
    }
    if (c.wrath) { const W = c.wrath; o.x = W.x; o.y = W.y; o.z = W.z; o.s = W.s; }   // estaba corriendo a alguno (ai/temper.js): al cargar, de vuelta en lo suyo
    if (c.mad?.o && !c.mad.z && !c.mad.zed) { const O = c.mad.o; o.x = O.x; o.y = O.y; o.z = O.z; o.s = O.s; if (O.cp != null) o.cp = O.cp; if (O.land !== undefined) o.land = O.land; }   // andaba fuera de sí (frenzy.js): al cargar, desde donde estaba
    if (c.flock) { o.s = 'idle'; o.x = c.flock.tx + (c.slot ?? 0) * 0.3; o.y = c.flock.ty; o.z = 0; o.L = c.flock.L; o.t = 30; }   // ya se posaron
    if (c.k === 'anteater' && c.s === 'dig') { o.s = 'walk'; o.t = 0; }
    if (c.k === 'chameleon') { for (const k of ['with', 'lost', 'got', 'keep', 'goal', 'mate', 'stalk']) delete o[k]; if (!['sleep', 'bask'].includes(c.s) || !(c.at >= 0)) { o.s = c.at >= 0 && c.s !== 'up' ? 'still' : c.z > 0.03 ? 'down' : 'still'; o.t = 20; o.next = null; } }
    if (c.k === 'lizard') { for (const k of ['with', 'lost', 'mate', 'cant']) delete o[k]; if (!['den', 'bask'].includes(c.s)) { o.s = c.z > 0.03 ? 'down' : 'still'; o.t = 20; o.next = null; } }
    if (c.k === 'hedgehog') { delete o.bride; delete o.lost; delete o.huff; if (!['den', 'pup'].includes(c.s)) { o.s = c.mom ? 'pup' : 'still'; o.t = 20; o.next = null; } }
    if (c.k === 'mole') { delete o.stroke; delete o.goal; if (!['nest', 'pup'].includes(c.s)) { o.s = 'still'; o.t = 20; o.next = null; o.deep = true; if (c.shore && (c.s === 'paddle' || c.s === 'dive')) { o.x = c.shore[0]; o.y = c.shore[1]; } } }   // de vuelta en su galería
    if (c.k === 'shark' && (c.s === 'hunt' || c.s === 'boat')) { o.s = 'swim'; o.bt = null; }
    if (c.k === 'orca' && c.s !== 'rest' && c.s !== 'beached') { o.s = 'swim'; o.t = 0; o.z = 0; o.jp = 0; }
    if (o.away && o.s !== 'south') delete o.away;                      // (partidas viejas: «away» solo es para los que migraron)
    if (c.k === 'bat' && o.s !== 'hib') { o.s = 'roost'; o.prey = undefined; }
    if (c.k === 'monkey' && c.via?.length) { o.s = c.z > 0.3 ? 'tree' : 'forage'; o.t = 0; if (c.z <= 0.3) o.z = 0; }   // en camino: el camino no se guarda, lo vuelve a buscar
    if (c.k === 'sloth' && c.via?.length) { o.goal = null; if (c.s === 'down' || c.z < 0.3) { o.s = 'lost'; o.t = 0; o.z = 0; o.climb = false; } else { o.s = 'hang'; o.t = 0; } }
    if (c.k === 'parrot' || c.k === 'toucan') { if (o.s === 'raid' || o.s === 'bug' || o.s === 'bush' || o.next === 'raid' || o.next === 'bug') { o.s = 'fly'; o.next = null; delete o.on; } }   // iba a un nido o a un bicho: lo vuelve a pensar
    if (c.mv) o.mv = JSON.parse(JSON.stringify(c.mv));                    // se estaba mudando (ai/moving.js)
    if (c.kr) o.kr = JSON.parse(JSON.stringify(c.kr));                    // el Kraken: qué era, cómo está cambiando y qué estaba haciendo (kraken.js)
    if (c.calm) o.calm = { ...c.calm };                                  // qué vecinos no le hacen nada (harmless.js)
    if (c.mem) o.mem = JSON.parse(JSON.stringify(c.mem));
    if (c.vt) o.vt = JSON.parse(JSON.stringify(c.vt));
    if (c.dom) o.dom = JSON.parse(JSON.stringify(c.dom));                // con quién se midió en su grupo (ai/rank.js)                  // su cuerpo: estrés, heridas y enfermedades (ai/vitality.js)
    if (c.rel) o.rel = JSON.parse(JSON.stringify(c.rel));               // a quién conoce (pareja, rivales)
    if (c.learn) o.learn = JSON.parse(JSON.stringify(c.learn));
    if (c.dad?.mi) o.dad = JSON.parse(JSON.stringify(c.dad));            // el padre de los huevos que lleva la tortuga de tierra
    if (c.pals) o.pals = { ...c.pals };                                  // a quién espulga más el mono (ai/critter-ethology.js)
    if (c.kith) o.kith = JSON.parse(JSON.stringify(c.kith));            // a quién le debe un favor y a quién no perdona (ai/kith.js)
    if (c.ways) o.ways = JSON.parse(JSON.stringify(c.ways));            // cómo lo dejó lo que vivió (ai/lived.js)
    if (c.drift) o.drift = JSON.parse(JSON.stringify(c.drift));         // lo que le fue cambiando el carácter y por qué (ai/inner.js); hasta la v775 se perdía al guardar
    if (c.folk) o.folk = JSON.parse(JSON.stringify(c.folk));            // a quién se acostumbró y a quién no perdona (ai/temper.js)
    if (c.eggs?.n) o.eggs = { ...c.eggs };                               // los del búho, el águila, el buitre y la garza
    if (c.lost) o.lost = plain(c.lost);                                  // la pata a la que le comieron el nido (va a poner de nuevo)
    if (c.taste) o.taste = JSON.parse(JSON.stringify(c.taste));         // sus gustos (y lo que copió de la madre y de los demás)         // lo que aprendió viviendo                // lo que recuerda (peligros, comida, agua)
    if (c.grudge) o.grudge = { ...c.grudge };                            // el dragón: qué pueblo lo lastimó (dragon.js)
    if (c.aim) o.aim = { ...c.aim };                                     // y adónde echaba fuego
    if (c.reborn) o.reborn = { ...c.reborn };                            // volvió de la muerte (risen.js)
    if (c.soul) o.soul = c.soul;                                         // la ballena muerta: quién era (soul.js)
    packCarried(c, o);                                                   // la suerte y lo que le susurraron
    packDrink(c, o);
    return o;
  });
  const keepCs = ['lily', 'lilyId', 'year', 'seaFish', 'tad', 'arrived', 'departed', 'bred', 'told', 'lostSouth', 'trees', 'swInit', 'shoreInit', 'crabLarvae', 'crabFalls', 'turtleNests', 'turtleYouth', 'spawn', 'troops', 'troopNext', 'jaguarInit', 'food', 'roe', 'pondInit', 'lakeMore', 'relSea', 'relLake', 'caimanInit', 'seaInit', 'seaAlgae', 'sharkIn', 'batInit', 'batSupply', 'arrived2', 'heronInit', 'heronIn', 'jungleInit', 'parrotIn', 'toucanIn', 'slothIn', 'scorpionInit', 'scorpionIn', 'moleInit', 'hedgeInit', 'hedgeIn', 'chamInit', 'chamIn', 'chamNests', 'lizInit', 'lizIn', 'lizNests', 'lizTails', 'moleIn', 'coldInit', 'marinaInit', 'marinaIn', 'coralInit', 'coralIn', 'coralBones', 'marinaNews', 'larvae', 'octoInit', 'octoDens', 'octoDenId', 'octoLarvae', 'octoIn', 'octoNews', 'axoEggs', 'axoEggId', 'axoCones', 'axoNews', 'drift', 'driftAt', 'sealIn', 'penguinIn', 'polarIn', 'bergs', 'bergId', 'bergNew', 'thaw', 'orcaInit', 'orcaPod', 'orcaIn', 'penguinHome', 'penguinNests', 'penguinId', 'piranhaInit', 'tortoiseInit', 'tortNests', 'tortIn', 'whaleInit', 'whaleIn', 'krill', 'plank', 'toldKrill'];
  return { v: 1, list, cs: { ...Object.fromEntries(keepCs.map(k => [k, cs[k]])), south, swSouth } };
}
export function unpackCritters(grid, data) {
  if (!data?.list) return;
  const list = data.list.map(o => being(o));
  for (const c of list) for (const k of REFS) if (typeof c[k] === 'number') c[k] = list[c[k]] ?? null;
  for (const c of list) if (!c.sex && c.k !== 'ring' && c.k !== 'fish') c.sex = Math.random() < 0.5 ? 'M' : 'F';   // partidas viejas: todos con sexo
  grid.critters = list;
  grid.critterState = { ...newCritterState(), ...data.cs, init: true, treesAt: -1e9, said: {}, batOut: {}, flocks: [] };
}
