// Los corales: cada colonia es un individuo, con su mente, su edad, sus padres y su ficha. No camina: todo lo que decide es cómo
// usar el cuerpo que tiene. Cómo son los de verdad (NOAA CoRIS, Flower Garden Banks, Reef Resilience, MEPS 282:161), y qué se tomó:
// · Una colonia son miles de pólipos iguales, cada uno con su boca y sus tentáculos. De noche los estira y atrapa plancton; de día los
//   guarda y vive del sol: adentro tiene unas algas que le dan el color y casi toda la comida. Por eso solo crece en agua bajita y clara.
// · Con varios días de calor seguidos echa a las algas y queda blanco. No está muerto: vive de lo que atrapa. El de ramas aguanta poco; el
//   redondo, mucho más. Si refresca, las algas vuelven de a poco. El frío le hace lo mismo: no vive en la costa nevada. Cuánto calor
//   aguanta cada uno (tol) lo hereda de sus padres.
// · Los de ramas y los de mesa crecen rápido y se quiebran con las tormentas; un pedazo roto puede prender y ser otra colonia, igual a la
//   primera (cl: de qué clon es). Los redondos crecen lento y viven siglos.
// · Se pelean por el lugar: el que siente a otro pegado larga tentáculos barredores, diez veces más largos, y le quema el borde. Entre
//   pedazos de la misma colonia no se pelean.
// · Las algas del mar los tapan. Se limpian con una capa de baba, y los erizos y el pez loro, al comérselas, les hacen lugar.
// · Una noche por año todos sueltan sus huevos. Casi todos son macho y hembra a la vez, pero no se fecundan solos: hace falta otra colonia
//   de su especie cerca. En el coral estrella cada colonia es macho o hembra. De ahí salen crías que nadan (s 'drift'), tantean el fondo y
//   se pegan a algo duro, tibio y sin algas, mejor si hay otros corales. Pegadas, no se mueven más.
// · Cuando muere queda el esqueleto de piedra, que se cubre de algas y el mar gasta. Ahí puede pegarse una cría.
import { being } from './being.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { YEAR, PD, phaseOf, yearOf, hourOf, PHASE_DAYS } from '../core/calendar.js?v=922';
import { hash } from '../core/rng.js';
import { hotNow } from './climate.js';
import { fed } from './vitals.js';
import { algaeOf } from './algae.js';
import { eatPlankton, planktonAt } from './plankton.js';
import { seaAt, seaBy, coldShore } from './cold-shore.js';
import { seaBed, weedAt } from './sea-bed.js';
import { eats, FISH_ID } from '../data/foodweb.js';
import { decide } from '../ai/critter-brain.js';
import { scared, die } from './critter-mind.js';

const DAY = TICKS_PER_DAY, STEP = 20, DEEP = 4;                            // hasta qué hondura le llega sol suficiente
export const RAMAS = 0, MESA = 1, CEREBRO = 2, ESTRELLA = 3;
// r: radio en casillas con tamaño 1 · max: hasta dónde crece · grow: cuánto crece por año con buen sol · heat: calor que aguanta ·
// sting: cuánto quema al vecino · reach: hasta dónde llegan sus barredores · net: qué tan bien pesca plancton
export const CORAL = [
  { name: 'cuerno de ciervo', r: 0.42, max: 1.5, grow: 0.9, heat: 1.15, sting: 0.25, reach: 0.1, net: 1, frail: 0.006 },
  { name: 'mesa', r: 0.5, max: 1.6, grow: 0.65, heat: 1.1, sting: 0.35, reach: 0.12, net: 0.9, frail: 0.003 },
  { name: 'cerebro', r: 0.4, max: 1.5, grow: 0.16, heat: 1.75, sting: 1, reach: 0.4, net: 1.7, frail: 0 },
  { name: 'estrella', r: 0.38, max: 1.5, grow: 0.2, heat: 1.6, sting: 0.8, reach: 0.32, net: 1.8, frail: 0 },
];
export const isCoral = c => c.k === 'coral';
export const fixed = c => c.k === 'coral' && c.s !== 'drift' && c.s !== 'dry';
export const coralR = c => CORAL[c.f].r * (c.sz ?? 1);
const ADULT = 0.4, TINY = 0.3, count = (grid, k, n = 1) => { const E = (grid.eth ??= {}); E[k] = (E[k] ?? 0) + n; };
const r3 = v => Math.round(v * 1000) / 1000;
export function newCoral(f, x, y, rng, extra = {}) {
  return being({ k: 'coral', f, x, y, z: 0, s: 'sun', t: Math.floor(rng() * 200), face: 1, ph: rng() * 6, sex: f === ESTRELLA ? (rng() < 0.5 ? 'M' : 'F') : 'H', sz: 0.8, alg: 0.95, weed: 0, heat: 0, sore: 0, arm: 0, tint: Math.floor(rng() * 3), cl: 1 + Math.floor(rng() * 1e8), tol: r3(0.8 + rng() * 0.4), ...extra });
}

// ---- dónde están: los usan los peces, los erizos y los mismos corales ----
const memo = new WeakMap();
function reef(grid) {                                                     // las colonias pegadas al fondo, por casilla (se rehace cada 100 pasos)
  const t = grid.tickNow ?? 0; let r = memo.get(grid);
  if (r && t >= r.at && t < r.at + 100 && r.of === grid.critterState) return r;
  r = { at: t, of: grid.critterState, list: [], tiles: new Map() };
  for (const c of grid.critters ?? []) if (fixed(c) && !c.gone && !c.aloft) { r.list.push(c); const i = Math.floor(c.y) * grid.w + Math.floor(c.x); (r.tiles.get(i) ?? r.tiles.set(i, []).get(i)).push(c); }
  memo.set(grid, r); return r;
}
const fresh = grid => memo.delete(grid);
export function coralsNear(grid, x, y, d, ok = null) {
  const R = reef(grid), out = []; if (!R.list.length) return out;
  const X = Math.floor(x), Y = Math.floor(y), n = Math.ceil(d);
  for (let j = Y - n; j <= Y + n; j++) for (let i = X - n; i <= X + n; i++) for (const c of (i >= 0 && i < grid.w && R.tiles.get(j * grid.w + i)) || []) if (!c.gone && Math.hypot(c.x - x, c.y - y) < d && (!ok || ok(c))) out.push(c);
  return out;
}
// Un pez chico metido entre las ramas o abajo de una mesa: el grande no entra.
export const reefHides = (grid, o) => coralsNear(grid, o.x, o.y, 1, c => c.f <= MESA && c.sz > 0.45 && Math.hypot(c.x - o.x, c.y - o.y) < coralR(c)).length > 0;

// ---- el lugar ----
const tile = (grid, x, y) => Math.floor(y) * grid.w + Math.floor(x);
const coldAt = (grid, x, y) => { const C = coldShore(grid), i = tile(grid, x, y); return C.far?.[i] <= 9 || C.chill?.[i] <= 9; };
const room = (grid, x, y, r) => { for (let a = 0; a < 8; a++) if (!seaAt(grid, x + Math.cos(a * 0.785) * r, y + Math.sin(a * 0.785) * r)) return false; return true; };
// ¿Puede prenderse ahí? Fondo duro, con luz, tibio, sin algas y sin nadie encima.
export function hardSpot(grid, b, x, y, r = 0.25, list = null) {
  const i = tile(grid, x, y); if (!grid.inside(Math.floor(x), Math.floor(y)) || !(b.far[i] >= 1 && b.far[i] <= DEEP) || b.sand.has(i)) return false;
  if (weedAt(grid, x, y) || !room(grid, x, y, r + 0.2) || coldAt(grid, x, y)) return false;
  const near = list ? list.filter(c => isCoral(c) && c.s !== 'drift' && Math.abs(c.x - x) < 2 && Math.abs(c.y - y) < 2) : coralsNear(grid, x, y, 2);
  return !near.some(c => Math.hypot(c.x - x, c.y - y) < coralR(c) + r + 0.06);
}
// El sol que le llega (0 a 1): la hora, las nubes, lo hondo y la sombra de una mesa más grande.
export function sunOn(grid, c, hour) {
  if (hour < 6 || hour > 18.5) return 0;
  const b = seaBed(grid), far = b?.far[tile(grid, c.x, c.y)] || 1, sky = grid.storm && grid.tickNow >= grid.storm.from ? 0.4 : grid.weather === 'rain' ? 0.5 : 1;
  return Math.sin((hour - 6) / 12.5 * Math.PI) * sky * Math.max(0.3, 1.08 - 0.1 * far) * (c.dim ?? 1);
}
// El vecino con el que se toca, si no es de su mismo clon.
const rivalOf = (grid, c) => { let best = null, bd = 9; for (const o of coralsNear(grid, c.x, c.y, 2.2)) if (o !== c && o.cl !== c.cl) { const d = Math.hypot(o.x - c.x, o.y - c.y) - coralR(o) - coralR(c); if (d < 0.05 + CORAL[c.f].reach * (0.3 + 0.7 * (c.arm ?? 0)) && d < bd) { bd = d; best = o; } } return best; };
export const spawnNight = tick => phaseOf(tick) === 1 && Math.floor(tick / DAY) % PHASE_DAYS === PD[3];
const ripe = c => !c.young && c.alg > 0.5 && (c.vf ?? 0) > 0.45 && (c.vh ?? 1) > 0.6;

// ---- cada paso ----
export function coralStep(w, grid, rng, c, tick, env) {
  if (c.s === 'drift' && seaAt(grid, c.x, c.y)) return driftStep(grid, rng, c, tick, env);
  if ((tick + (c.e ?? 0)) % STEP) return;
  if (!seaAt(grid, c.x, c.y)) {                                            // afuera del mar los pólipos se secan; en agua dulce, revientan
    if (c.s !== 'dry') { c.s = 'dry'; fresh(grid); }
    c.alg = Math.max(0, c.alg - 0.004); hurt(c, 0.016, grid.lakeWet?.[tile(grid, c.x, c.y)] ? 'agua dulce' : 'fuera del agua'); return;
  }
  if (c.s === 'dry') { if (c.kid) { c.s = 'drift'; return; } c.s = 'hide'; c.t = 160; fresh(grid); }
  const K = CORAL[c.f], hour = env.hour, sun = sunOn(grid, c, hour);
  weather(grid, rng, c, tick, hour, K);
  // la luz: la usan sus algas, y él come de lo que fabrican. Tapado de algas de afuera o encogido, le llega menos.
  const lit = sun * c.alg * (1 - 0.75 * c.weed) * (c.s === 'hide' ? 0.6 : c.s === 'sun' ? 1.1 : 1); c.lit = (c.lit ?? 0) + lit;
  if (lit > 0 && (c.vf ?? 1) < 0.99) fed(c, 0.0029 * lit);
  // las algas de afuera crecen sobre él, más si hay pradera al lado o si está débil
  const green = algaeOf(grid, seaBed(grid)?.sea); c.weed = Math.min(1, c.weed + 0.00026 * green * (weedAt(grid, c.x, c.y) ? 1.7 : 0.7) * (c.alg < 0.3 ? 2 : 1) * (c.sz < TINY ? 12 : 1));   // a los recién pegados las algas los tapan enseguida: de cada diez llegan pocos
  if (c.weed > 0.75) hurt(c, (c.weed - 0.75) * 0.05, 'tapado de algas');
  c.sore = Math.max(0, c.sore - 0.0018);
  if ((tick + (c.e ?? 0)) % 200 < STEP) c.dim = coralsNear(grid, c.x, c.y, 1.6, o => o !== c && o.f === MESA && o.sz > c.sz * 1.15 && Math.hypot(o.x - c.x, o.y - c.y) < coralR(o) * 1.05).length ? 0.45 : 1;   // abajo de una mesa hay sombra
  for (const m of env.divers ?? []) if (Math.hypot(m.x - c.x, m.y - c.y) < coralR(c) + 0.15 && c.s !== 'hide') { coralScare(c, m, tick); break; }
  act(grid, rng, c, tick, K, sun);
  if (c.gone || (c.t -= STEP) > 0) return;
  think(grid, rng, c, tick, hour, sun);
}
// El calor junta de a días y se va de a poco; con mucho, echa a sus algas. El frío, igual.
function weather(grid, rng, c, tick, hour, K) {
  const far = seaBed(grid)?.far[tile(grid, c.x, c.y)] || 1, cold = coldAt(grid, c.x, c.y);
  c.heat = Math.max(0, Math.min(4, c.heat + (hotNow(grid, hour) ? (grid.sun ? 0.034 : 0.024) * (1.2 - 0.1 * far) : 0) - 0.0024));
  c.chill = Math.max(0, Math.min(4, (c.chill ?? 0) + (cold ? 0.006 : -0.01)));
  const over = Math.max(c.heat - K.heat * c.tol, c.chill - 1), was = c.alg;
  if (over > 0) c.alg = Math.max(0, c.alg - 0.003 - 0.012 * Math.min(1, over * 2));
  else if (c.alg < 1) c.alg = Math.min(1, c.alg + 0.0009 + 0.0006 * c.alg);   // en el agua siempre queda alguna para volver a empezar
  if (cold && c.chill > 1.5) hurt(c, 0.007, 'frío');
  if (was >= 0.25 && c.alg < 0.25) { c.pale = tick; count(grid, 'coralBlanco'); }
  if (c.pale && c.alg > 0.7) { c.pale = null; c.healed = (c.healed ?? 0) + 1; count(grid, 'coralSana'); }
  if (K.frail && c.sz > 0.6 && grid.storm && tick >= grid.storm.from && rng() < K.frail) snap(grid, rng, c, tick);   // la tormenta le quiebra una punta
}
function hurt(c, v, cause) { c.vh = Math.max(0, (c.vh ?? 1) - v); if (c.vh <= 0) die(c, cause); }
function act(grid, rng, c, tick, K, sun) {
  if (c.s === 'feed') {                                                    // el plancton sube de noche: de día pesca poco
    if ((c.vf ?? 1) < 0.99 && rng() < (sun > 0.05 ? 0.35 : 1) && eatPlankton(grid, c.x, c.y, 0.0002)) { fed(c, 0.0014 * K.net * (1 - 0.6 * c.weed)); c.got = tick; }
  } else if (c.s === 'clean') { c.weed = Math.max(0, c.weed - 0.0035 * Math.min(1, c.sz * 2.5)); c.vf = Math.max(0, (c.vf ?? 1) - 0.0004); if (c.weed < 0.03) c.t = 0; }
  else if (c.s === 'spar') {
    const o = rivalOf(grid, c); if (!o) { c.t = 0; return; }
    c.arm = Math.min(1, (c.arm ?? 0) + 0.012); c.foe = [r3(o.x), r3(o.y)]; c.vf = Math.max(0, (c.vf ?? 1) - 0.0005);
    if (Math.hypot(o.x - c.x, o.y - c.y) - coralR(o) - coralR(c) > K.reach * c.arm) return;
    o.sz -= 0.0011 * K.sting * c.arm; o.sore = Math.min(1, o.sore + 0.006 * K.sting); o.hitBy = [r3(c.x), r3(c.y)]; o.hitAt = tick;
    if (tick - (c.foeAt ?? -1e9) > DAY) { count(grid, 'coralPelea'); scared(o, c.x, c.y, tick, 'coral', 0.5); }
    c.foeAt = tick; if (o.sz < 0.1) { die(o, 'otro coral'); fresh(grid); }
  }
  if (c.s !== 'spar') c.arm = Math.max(0, (c.arm ?? 0) - 0.0006);            // sin nadie a quien pegarle, se le acortan
}
// Qué hace ahora, según lo que siente: el hambre, el sol, las algas que lo tapan, el que lo toca.
function think(grid, rng, c, tick, hour, sun) {
  const rival = !c.young || c.sz > 0.25 ? rivalOf(grid, c) : null, night = sun < 0.05, plank = planktonAt(grid, c.x, c.y) > 0.03, mine = (c.hitAt ?? -1e9) > tick - DAY / 2;
  const bold = c.mi?.[0] ?? 0.5, active = c.mi?.[4] ?? 0.5, party = spawnNight(tick) && hour > 20 + hash(c.e ?? 0, 5, 9) * 1.6 && hour < 23.5 && (c.spawned ?? -1) !== yearOf(tick) && ripe(c);
  const want = decide(c, tick, rng, { can: ['Eat', 'Bask', 'Rest', 'Hide', 'Clean', 'Spar', 'Spawn'], food: plank ? 1 : 0, night: false,
    add: { Eat: !plank ? -0.4 : night ? 0.45 : -0.25 + (c.alg < 0.35 ? 0.4 : 0) },   // blanco, pesca también de día
    extra: { Bask: sun * (0.35 + 0.45 * c.alg), Clean: c.weed > 0.12 ? c.weed * 1.5 + active * 0.15 : 0, Spar: rival ? 0.3 + bold * 0.4 + (mine ? 0.35 : 0) + (night ? 0.2 : 0) - (c.vf < 0.25 ? 0.5 : 0) : 0, Spawn: party ? 3 : 0 } });
  c.s = { Eat: 'feed', Bask: 'sun', Hide: 'hide', Clean: 'clean', Spar: 'spar', Spawn: 'spawn' }[want] ?? 'rest';
  c.t = 200 + Math.floor(rng() * 400); if (c.s === 'hide') c.t = 200;
  if (c.s === 'spawn') { c.spawned = yearOf(tick); c.sown = tick; c.t = 300; c.vf = Math.max(0.1, c.vf - 0.08); count(grid, 'coralPone'); }
}
export function coralScare(c, from, tick) {                                // algo lo tocó: mete todos los pólipos
  if (c.s === 'drift' || c.s === 'dry' || c.s === 'spawn') return;
  scared(c, from.x, from.y, tick, from.k ?? null, 0.15); c.s = 'hide'; c.t = 160;
}
// Un pedazo que se quiebra: si cae en un lugar bueno, prende y es otra colonia igual.
function snap(grid, rng, c, tick) {
  c.sz -= 0.14; c.sore = Math.min(1, c.sore + 0.3); count(grid, 'coralQuiebra');
  const b = seaBed(grid); if (!b) return;
  for (let n = 0; n < 5; n++) {
    const a = rng() * 6.283, d = coralR(c) + 0.3 + rng() * 1.4, x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d; if (!hardSpot(grid, b, x, y, 0.1)) continue;
    grid.critters.push(newCoral(c.f, x, y, rng, { sz: 0.24, young: true, born: tick, cl: c.cl, tol: c.tol, tint: c.tint, sex: c.sex, alg: c.alg, vf: 0.6, piece: 1, par: [c, c] })); c.pieces = (c.pieces ?? 0) + 1; count(grid, 'coralPedazo'); fresh(grid); return;
  }
}

// ---- la cría que nada (plánula): vive de lo que trajo del huevo y busca dónde pegarse ----
function driftStep(grid, rng, c, tick, env) {
  const b = seaBed(grid); if (!b) return;
  if ((c.t -= 1) <= 0 || c.tx == null) {                                   // prueba el agua alrededor y elige: huele a los corales, le escapa a las algas y a lo hondo
    c.t = 140 + Math.floor(rng() * 160); let top = -9; const p = c.mi ?? [], look = 1.5 + (p[1] ?? 0.5) * 3, i0 = tile(grid, c.x, c.y), W = grid.w;
    for (let n = 0; n < 9; n++) {
      const a = rng() * 6.283, d = look * (0.3 + rng() * 0.7), x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d, i = tile(grid, x, y);
      if (!grid.inside(Math.floor(x), Math.floor(y)) || !b.pool[i] || b.pool[i] !== b.pool[i0] || !seaAt(grid, x, y)) continue;
      const v = (b.far[i] <= DEEP ? 1 : -b.far[i] * 0.1) - (b.sand.has(i) ? 0.6 : 0) - (weedAt(grid, x, y) ? 0.7 : 0) + Math.min(0.6, coralsNear(grid, x, y, 2).length * 0.2) + rng() * 0.8; if (v > top) { top = v; c.tx = x; c.ty = y; }
    }
    if (c.tx == null) { c.tx = c.x; c.ty = c.y; }
  }
  const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy), v = 0.0035;
  if (d > 0.05) { const x = c.x + dx / d * v + Math.sin(tick / 90 + c.ph) * 0.001, y = c.y + dy / d * v; if (seaAt(grid, x, y)) { c.x = x; c.y = y; } else c.t = 0; }
  if ((tick + (c.e ?? 0)) % STEP) return;
  const age = tick - (c.born ?? tick);
  for (const o of env.fishBy?.(c) ?? []) if ((o.vf ?? 1) < 0.9 && rng() < 0.08) { fed(o, 0.03); die(c, FISH_ID[o.sp ?? 0]); return; }   // se lo come una sardina
  if (age > 0.7 * DAY && hardSpot(grid, b, c.x, c.y, 0.06)) {
    const like = Math.min(1, 0.35 + coralsNear(grid, c.x, c.y, 2.5).length * 0.2 + (age / DAY - 0.7) * 0.4);   // exigente al principio; cuando se le acaba lo del huevo, donde sea
    if (rng() < like * 0.08) { c.s = 'rest'; c.kid = null; c.t = 100; c.sz = 0.12; c.tx = c.ty = null; c.vf = Math.max(c.vf ?? 0.5, 0.4); c.alg = 0.5; c.set = tick; count(grid, 'coralNace'); fresh(grid); }
  }
}

// ---- una vez por día, a la mañana ----
export function coralDay(grid, rng, list, tick, cs) {
  const b = seaBed(grid); if (!b) return null;
  fresh(grid);
  const all = list.filter(c => isCoral(c) && !c.gone), set = all.filter(fixed);
  for (const c of set) {
    const K = CORAL[c.f], lit = Math.min(1.2, (c.lit ?? 0) / 55); c.lit = 0;
    if ((c.vf ?? 0) > 0.35 && c.alg > 0.35 && c.weed < 0.6 && c.sz < K.max && lit > 0) {   // con sol crece el doble que nublado
      const up = K.grow / (YEAR / DAY) * (0.35 + 0.75 * lit) * (c.young ? 1.8 : 1) * (1 - c.sore * 0.6), r = K.r * (c.sz + up);
      if (room(grid, c.x, c.y, r + 0.12) && !coralsNear(grid, c.x, c.y, 2.2, o => o !== c && Math.hypot(o.x - c.x, o.y - c.y) < coralR(o) + r + 0.01).length) c.sz = Math.min(K.max, c.sz + up);
    }
    if (c.sz >= ADULT) c.young = false;
  }
  let news = null; const sown = set.filter(c => c.sown && tick - c.sown < DAY);
  let born = 0;
  for (const c of sown) {
    if (c.f === ESTRELLA && c.sex !== 'F') continue;
    const m = sown.filter(o => o !== c && o.f === c.f && o.cl !== c.cl && (c.f !== ESTRELLA || o.sex === 'M') && Math.hypot(o.x - c.x, o.y - c.y) < 16); if (!m.length) { count(grid, 'coralSinPareja'); continue; }
    for (let n = 1 + Math.floor(rng() * 2); n > 0; n--) {
      const o = m[Math.floor(rng() * m.length)], x = c.x + (rng() - 0.5) * 0.8, y = c.y + (rng() - 0.5) * 0.8;
      list.push(newCoral(c.f, x, y, rng, { s: 'drift', kid: 1, young: true, born: tick, sz: 0.06, alg: 0.2, vf: 1, par: [c, o], tint: rng() < 0.5 ? c.tint : o.tint, tol: r3(Math.max(0.5, Math.min(1.8, (c.tol + o.tol) / 2 + (rng() + rng() - 1) * 0.12))) })); born++;
    }
  }
  if (sown.length > 3) news = `Anoche los corales largaron sus huevos todos juntos${born ? `: nadan ${born} crías buscando dónde pegarse` : ''}`;
  else if (!spawnNight(tick - DAY) && set.length < 4 && phaseOf(tick) === 2 && cs.coralIn !== yearOf(tick) && homes(grid, b).length > 20) {   // casi no quedan: la corriente trae crías de otras costas
    cs.coralIn = yearOf(tick); const H = homes(grid, b);
    for (let n = 0; n < 6; n++) { const i = H[Math.floor(rng() * H.length)]; list.push(newCoral(Math.floor(rng() * 4), i % grid.w + 0.5, ((i / grid.w) | 0) + 0.5, rng, { s: 'drift', kid: 1, young: true, born: tick, sz: 0.06, alg: 0.2, vf: 1 })); }
  }
  if (cs.coralBones?.length) cs.coralBones = cs.coralBones.filter(q => tick - q[5] < YEAR * (0.4 + 0.5 * q[3]));
  return news;
}
// Queda el esqueleto: [clase, x, y, tamaño, forma de la semilla, cuándo]
export function coralBones(grid, c, tick) {
  if (!grid.critterState || c.s === 'drift' || c.s === 'dry' || c.aloft || c._H?.cause === 'balanza' || (c.sz ?? 0) < 0.18 || !seaAt(grid, c.x, c.y)) return;
  (grid.critterState.coralBones ??= []).push([c.f, r3(c.x), r3(c.y), r3(c.sz), r3(c.ph), tick]); fresh(grid);
}

// ---- los que vienen a comer ----
// El pez loro raspa las algas que lo tapan y a veces se lleva un pedacito de coral; el globo muerde las puntas de los de ramas.
// Devuelve null si no hay nada cerca, [x, y] adónde nadar o true si dio el mordisco.
export function reefBite(grid, rng, c, tick, loro) {
  if (!loro && (c.vf ?? 1) > 0.75) return null;
  let best = null, top = 0;
  for (const o of coralsNear(grid, c.x, c.y, 4)) { const v = (loro ? o.weed * 2 + 0.12 : o.f === RAMAS && o.sz > 0.4 ? 0.5 : 0) - Math.hypot(o.x - c.x, o.y - c.y) * 0.06; if (v > top) { top = v; best = o; } }
  if (!best) return null;
  if (Math.hypot(best.x - c.x, best.y - c.y) > coralR(best) + 0.18) { const a = Math.atan2(c.y - best.y, c.x - best.x); return [best.x + Math.cos(a) * coralR(best), best.y + Math.sin(a) * coralR(best)]; }
  if (loro && best.weed > 0.04) { best.weed = Math.max(0, best.weed - 0.1); c.ate = null; fed(c, 0.05); count(grid, 'loroLimpiaCoral'); if (rng() < 0.75) return true; }
  if (!eats(FISH_ID[c.sp], 'coral') || best.sz < 0.3) return loro ? true : null;
  best.sz -= 0.006; best.sore = Math.min(1, best.sore + 0.12); coralScare(best, c, tick); fed(c, 0.06); c.ate = 'coral'; count(grid, 'muerdeCoral');
  return true;
}
// El erizo que pasa al lado le come las algas de encima. true si comió.
export function urchinClean(grid, o) {
  const c = coralsNear(grid, o.x, o.y, 1.3, q => q.weed > 0.05 && Math.hypot(q.x - o.x, q.y - o.y) < coralR(q) + 0.35)[0]; if (!c) return false;
  if (c.sz < 0.2 && hash(grid.tickNow ?? 0, o.e ?? 0, 3) < 0.05) { die(c, 'erizo de mar'); fresh(grid); return true; }   // al raspar, a veces se lleva una cría recién pegada
  c.weed = Math.max(0, c.weed - 0.06 * (o.sz ?? 1)); count(grid, 'erizoLimpiaCoral'); return true;
}
export const weedyCoral = (grid, x, y) => coralsNear(grid, x, y, 1.6, q => q.weed > 0.12 && Math.hypot(q.x - x, q.y - y) < coralR(q) + 0.4).length > 0;

// ---- el principio, y soltarlos a mano ----
const homes = (grid, b) => (b.reef ??= b.tiles.filter(i => { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5; return b.far[i] >= 2 && b.far[i] <= DEEP && !b.sand.has(i) && !coldAt(grid, x, y); }));
export function initCorals(grid, rng, list, tick) {
  const b = seaBed(grid); if (!b) return;
  const H = homes(grid, b); if (H.length < 20) return;
  const reefs = [], many = Math.max(2, Math.min(5, Math.round(H.length / 110)));
  for (let n = 0; n < 400 && reefs.length < many; n++) { const i = H[Math.floor(rng() * H.length)], x = i % grid.w, y = (i / grid.w) | 0; if (!reefs.some(r => Math.hypot(r[0] - x, r[1] - y) < 14)) reefs.push([x + 0.5, y + 0.5]); }
  for (const [rx, ry] of reefs) {
    const want = 9 + Math.floor(rng() * 6);
    for (let q = 0, n = 0; q < want && n < want * 20; n++) {
      const a = rng() * 6.283, d = 4.2 * Math.sqrt(rng()), x = rx + Math.cos(a) * d, y = ry + Math.sin(a) * d, u = rng(), f = u < 0.34 ? RAMAS : u < 0.55 ? MESA : u < 0.8 ? CEREBRO : ESTRELLA;
      const young = rng() < 0.2, sz = young ? 0.15 + rng() * 0.2 : 0.5 + rng() * 0.75; if (!hardSpot(grid, b, x, y, CORAL[f].r * sz, list)) continue;
      const years = young ? sz / CORAL[f].grow * 0.7 : sz / CORAL[f].grow * (1 + rng() * 3); q++;
      list.push(newCoral(f, x, y, rng, { sz, young, first: 1, born: tick - Math.floor(years * YEAR), age: Math.floor(years * YEAR), vf: 0.7 + rng() * 0.25, weed: rng() * 0.15 }));
    }
  }
  fresh(grid);
}
export function releaseCoral(grid, x, y, rng, tick) {
  if (!grid.lakes?.some(L => L.sea)) return 'Los corales viven en el mar: en este mapa no hay mar';
  const used = coralsNear(grid, x + 0.5, y + 0.5, 6).map(c => c.f), left = [0, 1, 2, 3].filter(f => !used.includes(f)), f = left.length ? left[Math.floor(rng() * left.length)] : Math.floor(rng() * 4);   // uno por toque, y primero los que faltan ahí
  const c = newCoral(f, x + 0.5, y + 0.5, rng, { sz: 0.55, vf: 0.75, born: tick - Math.floor(YEAR), age: Math.floor(YEAR), t: 0 }), wet = seaAt(grid, c.x, c.y), b = seaBed(grid), far = b?.far[tile(grid, c.x, c.y)] ?? 0;
  if (!wet) c.s = 'dry'; grid.critters.push(c); fresh(grid);
  const the = `Un coral ${CORAL[f].name}`;
  if (!wet) return `${the} fuera del mar: se va a secar si no vuelve al agua salada`;
  if (coldAt(grid, c.x, c.y)) return `${the} en agua helada: si no lo mudás a un lugar tibio, no va a aguantar`;
  return !far || far > DEEP ? `${the} en agua honda: le llega poco sol y va a crecer despacio` : `${the}: de día vive del sol y de noche estira los tentáculos`;
}
// Desde Terreno (nature-small.js): uno de la clase elegida, prendido en el fondo en la casilla tocada o la más cercana donde pueda. Devuelve la casilla, o -1.
export function putCoral(grid, tx, ty, f, reach, rng, tick) {
  const b = seaBed(grid); if (!b) return -1;
  const at = []; for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) if (Math.hypot(dx, dy) <= reach && grid.inside(tx + dx, ty + dy)) at.push([Math.hypot(dx, dy), tx + dx, ty + dy]);
  fresh(grid);
  for (const [, X, Y] of at.sort((p, q) => p[0] - q[0])) for (let n = 0; n < 5; n++) {
    const x = X + 0.5 + (n ? (rng() - 0.5) * 0.7 : 0), y = Y + 0.5 + (n ? (rng() - 0.5) * 0.7 : 0); if (!hardSpot(grid, b, x, y, CORAL[f].r * 0.6)) continue;
    grid.critters.push(newCoral(f, x, y, rng, { sz: 0.55, vf: 0.75, born: tick - Math.floor(YEAR), age: Math.floor(YEAR), t: 0 })); fresh(grid); return Y * grid.w + X;
  }
  return -1;
}
export const coralsSeen = grid => [...(grid.critters ?? []).filter(c => isCoral(c) && !c.gone && !c.aloft && c.s !== 'drift').map(o => ({ o, at: [[o.x, o.y]], r: Math.max(0.5, coralR(o) + 0.1) })), ...(grid.critterState?.coralBones ?? []).map(o => ({ o, at: [[o[1], o[2]]], r: 0.5 }))];
export function cutCoral(grid, o) { if (Array.isArray(o)) grid.critterState.coralBones = grid.critterState.coralBones.filter(q => q !== o); else o.gone = true; fresh(grid); }   // o su esqueleto, si ya murió
export function whyNoCoral(grid, tx, ty) {
  if (!grid.lakes?.some(L => L.sea)) return 'Los corales viven en el mar: en este mapa no hay mar';
  const x = tx + 0.5, y = ty + 0.5, b = seaBed(grid), far = b?.far[ty * grid.w + tx] ?? 0; if (!seaAt(grid, x, y)) return 'Los corales van en el mar: tocá el agua salada cerca de la costa';
  if (coldAt(grid, x, y)) return 'Esa agua es muy fría para un coral: buscá una costa tibia';
  if (!far || far > DEEP) return 'Ahí es muy hondo y no llega el sol: probá más cerca de la costa';
  return b.sand.has(ty * grid.w + tx) ? 'Ahí el fondo es de arena y no tiene de qué agarrarse: probá lejos de la playa' : weedAt(grid, x, y) ? 'Ahí hay algas, que lo taparían: sacalas antes o tocá al lado' : 'Ahí no entra: hace falta un lugar libre, sin otro coral pegado';
}
// ---- la ficha ----
export const paleOf = c => c.alg < 0.25;
export function coralDoing(c, tick) {
  if (c.s === 'drift') return 'nadando con sus pelitos, tanteando el fondo para elegir dónde pegarse';
  const D = { sun: 'con los pólipos guardados, viviendo del sol', feed: 'con los tentáculos estirados, atrapando plancton', rest: 'quieto, con los pólipos a medio abrir', hide: 'algo lo tocó: metió todos los pólipos', clean: 'soltando baba para sacarse las algas de encima', spar: 'peleando por su lugar: le quema el borde al coral de al lado', spawn: '¡largando sus huevos!', dry: 'fuera del mar: se está secando' }[c.s] ?? 'pegado al fondo';
  return `${D}${c.s !== 'dry' && paleOf(c) ? '. Quedó blanco: echó a las algas que le daban color y comida' : ''}`;
}
const ABOUT = [
  'Es el que crece más rápido, pero las tormentas le quiebran las ramas. Un pedazo que cae en un buen lugar prende y forma otra colonia. Entre sus ramas se esconden los peces chicos',
  'Crece a lo ancho, como una mesa, para juntar sol, y les hace sombra a los de abajo. Los peces chicos se esconden debajo',
  'Crece muy lento y puede vivir siglos. Aguanta el calor mejor que los de ramas, y de noche larga tentáculos largos que queman al vecino',
  'Cada estrellita es un pólipo con su boca. Pesca mucho plancton de noche. En esta especie cada colonia es macho o hembra',
];
export function coralInfo(grid, c) {
  const tick = grid.tickNow ?? 0;
  if (c.s === 'drift') return `<strong>Cría de coral ${CORAL[c.f].name}</strong>${coralDoing(c, tick)} · Mide menos que un grano de arroz. Vive unos días de lo que trajo del huevo. Busca un fondo duro, tibio, con sol y sin algas; cuando se pega, no se mueve nunca más. Se la come la sardina`;
  return `<strong>Coral ${CORAL[c.f].name}${c.young ? ' joven' : ''}</strong>${coralDoing(c, tick)} · ${ABOUT[c.f]}. Es un animal: miles de bocas iguales que forman una sola colonia. Las algas que viven adentro le dan el color y casi toda su comida. Los erizos de mar y el pez loro le sacan las algas de encima${c.piece ? '. Nació de un pedazo que se quebró de otro' : ''}`;
}
export const coralTiles = c => c.s === 'drift' ? [] : [
  ['flower', 'Sus algas', c.alg, '#e8b84a', v => v < 0.25 ? 'Blanco' : v < 0.6 ? 'Pálido' : 'Con color'],
  ['plant', 'Limpio', 1 - c.weed, '#8fd45f', v => v < 0.4 ? 'Tapado' : v < 0.8 ? 'Algo tapado' : 'Limpio'],
];
export const CORAL_MEANS = { flower: 'las algas que viven adentro de él. Le dan el color y casi toda la comida. Con varios días de calor las pierde y queda blanco; si refresca, vuelven.', plant: 'cuánto de su cuerpo está libre de las algas del mar. Si lo tapan, no le llega el sol.' };
export function coralSelf(c, tick) {                                        // «Su grupo», en la ficha
  if (c.s === 'drift') return '';
  const out = [`mide ${Math.round(coralR(c) * 2 * 100)} cm de ancho`]; if (c.piece) out.push('es un pedazo de otra colonia, igual a ella');
  if ((c.foeAt ?? -1e9) > tick - DAY) out.push('le quema el borde a un vecino que le quita lugar'); if ((c.hitAt ?? -1e9) > tick - DAY) out.push('un vecino lo está quemando');
  if (c.pieces) out.push(`de sus ramas rotas salieron ${c.pieces} ${c.pieces === 1 ? 'colonia' : 'colonias'}`); if (c.healed) out.push(`se recuperó de quedar blanco ${c.healed === 1 ? 'una vez' : `${c.healed} veces`}`);
  return out.join(' · ');
}
export function coralThought(c, tick) {
  if (c.s === 'drift') return 'Pruebo el fondo. Elijo una sola vez, para siempre.';
  if (c.s === 'dry') return 'Aire... Se me secan todas las bocas.';
  if (c.s === 'spawn') return 'Es esta noche. Lo siento, y los demás también. ¡Ahora!';
  if (c.s === 'hide') return 'Algo me tocó: todos los pólipos adentro.';
  if (c.s === 'spar') return 'Este lugar es mío. Que se corra el de al lado.';
  if (c.s === 'clean') return 'Me tapan las algas. Largo baba y me las saco.';
  if (paleOf(c)) return 'Mis algas se fueron. Tengo que atrapar todo lo que pase.';
  if (c.heat > CORAL[c.f].heat * c.tol * 0.75) return 'El agua está muy caliente. Mis algas me están haciendo mal.';
  if (c.s === 'sun') return 'Sol. Quieto, que mis algas trabajen.';
  if (c.s === 'feed') return tick - (c.got ?? -1e9) < 60 ? 'Algo rozó un tentáculo: adentro.' : 'Estiro los tentáculos y espero que algo los roce.';
  return '';
}
