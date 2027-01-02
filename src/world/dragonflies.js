// Libélulas. Cada una es la misma desde el huevo hasta que se muere: primero cría en el agua ('nymph') y después adulta ('dragonfly').
// Lo que se tomó de las de verdad (nps.gov, animaldiversity.org «Anax junius», hgic.clemson.edu, uwm.edu/field-station «Dot-tailed Whiteface»):
// · La cría vive bajo el agua, sola, entre las plantas de la orilla. Espera quieta y dispara la mandíbula: larvas de mosca, renacuajos, pececitos
//   recién nacidos y crías de libélula más chicas. Si un pez se le viene encima, echa un chorro de agua por la cola y sale disparada.
// · Cuando terminó de crecer, de noche trepa un tallo de la orilla, se le abre la piel y sale la adulta. Se seca las alas unas horas: ahí la
//   agarra cualquiera. La piel vacía queda prendida al tallo.
// · Recién salida se va lejos del agua a comer. Cuando madura, vuelve. Caza en el aire, de día y sin lluvia, y casi nunca falla.
// · El macho maduro se queda con un pedazo de orilla y corre a los otros machos. La hembra elige: si acepta, van unidos a poner los huevos
//   en las plantas de su orilla, y él la cuida mientras pone.
// Se las comen: de crías, los peces y los patos; de adultas, las ranas, las golondrinas y las gallinas (posadas).
import { being, gnat } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { hourOf, HOUR } from '../core/calendar.js?v=912';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die, mindOfC, scared } from './critter-mind.js';
import { ringOf } from './critters.js';
import { spot } from './pond-life.js';
import { squirm } from './mosquitoes.js';
import { coldTile } from './bug-cold.js';
import { shelter, overWater } from './fly-water.js';
import { tileAt, wetAt } from './anywhere.js';
import { padsNear } from './lilies.js';
import { remember, bestMemory, dangerAt } from '../ai/mind.js';
import { tallyMove } from '../ai/moving.js';
import { burst } from '../core/fx.js';
import { hatchable } from './egg-fate.js';

const DAY = TICKS_PER_DAY;
const REACH = 0.55, SENSES = 2.4;                                         // hasta dónde llega la mandíbula, y hasta dónde siente la cría algo que se mueve
const POST = 3;                                                           // radio del pedazo de orilla que defiende un macho
const SEE = 4.5, FAST = 0.24, CRUISE = 0.09;
const MEAL = { mosquito: 0.2, fly: 0.3, butterfly: 0.35, bee: 0.25, termite: 0.15 }, FOOD = { wriggler: 0.18, maggot: 0.18, tadpole: 0.35, pfish: 0.35, nymph: 0.45 };
const NAME = { mosquito: 'un mosquito', wriggler: 'una larva de mosquito', fly: 'una mosca', butterfly: 'una mariposa', bee: 'una abeja', termite: 'una termita con alas', maggot: 'una larva de mosca', tadpole: 'un renacuajo', pfish: 'un pececito', nymph: 'una cría de libélula más chica' };
const sexOf = rng => (rng() < 0.5 ? 'M' : 'F');
const good = L => !!L && !L.sea && L.level > 8;

export const newNymph = (x, y, L, tick, rng, extra = {}) => (being({ k: 'nymph', x, y, z: 0, s: 'lurk', wet: true, L, g: 0, young: true, sex: sexOf(rng), sz: 0.85 + rng() * 0.3,
  born: tick, dies: tick + 20 * DAY, t: Math.floor(rng() * 80), ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, ...extra }));
export const newDragonfly = (x, y, tick, rng, extra = {}) => (being({ k: 'dragonfly', x, y, z: 0.5, s: 'fly', t: 0, sex: sexOf(rng), sz: 0.85 + rng() * 0.3, ripe: tick,
  born: tick, dies: tick + (4.5 + rng() * 2.5) * DAY, ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, ...extra }));

// ---- la cría ----
const inLake = (grid, b, x, y) => { const i = tileAt(grid, x, y); return i >= 0 && !!grid.lakeWet?.[i] && grid.lakeId[i] === b.L; };
function crawl(b, x, y, v) { const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 0.01) b.face = dx > 0 ? 1 : -1; if (d <= v) { b.x = x; b.y = y; return true; } b.x += dx / d * v; b.y += dy / d * v; return false; }
// Quién hay bajo el agua en cada laguna (se arma una vez cada 10 ticks, para todas las crías).
let under = { at: -1, by: new Map() };
function pondOf(grid, L, tick) {
  if (under.at !== tick || under.grid !== grid) {
    const by = new Map(), put = o => { const l = by.get(o.L); if (l) l.push(o); else by.set(o.L, [o]); };
    for (const o of grid.bugs) if (!o.gone && o.wet && (o.k === 'maggot' || o.k === 'wriggler' || o.k === 'nymph')) put(o);
    for (const o of grid.critters ?? []) if (!o.gone && (o.k === 'tadpole' || o.k === 'pfish')) put(o);
    under = { at: tick, grid, by };
  }
  return under.by.get(L) ?? [];
}
const edible = (b, o) => (o.k === 'maggot' || o.k === 'wriggler' ? true : o.k === 'tadpole' ? b.g > 0.25 && (o.age ?? 0) < 1.5 * DAY : o.k === 'pfish' ? b.g > 0.4 && (o.sz ?? 1) < 0.22 : o.g < b.g - 0.3);

export function nymphStep(w, grid, rng, b, tick) {
  if (b.wet == null) {                                                    // la soltó el jugador o un tornado: donde cayó
    const i = tileAt(grid, b.x, b.y); b.wet = i >= 0 && !!grid.lakeWet?.[i] && !grid.lakes?.[grid.lakeId[i]]?.sea;
    b.L = b.wet ? grid.lakeId[i] : undefined; b.s = b.wet ? 'lurk' : 'dry'; b.z = 0; b.t = 0; b.to = null;
  }
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (b.s === 'split') { if (tick >= b.up) emerge(grid, rng, b, tick); return; }
  if (b.s === 'climb') {                                                  // sale del agua y trepa el tallo
    if (!crawl(b, b.to[0], b.to[1], 0.012)) return;
    b.z = Math.min(0.3, (b.z ?? 0) + 0.004);
    if (b.z >= 0.3) { b.s = 'split'; b.up = tick + Math.floor((0.05 + rng() * 0.03) * DAY); (grid.bugLife.skins ??= []).push({ x: b.x, y: b.y, f: b.face, sz: b.sz, e: b.e, until: tick + 2.5 * DAY }); }
    return;
  }
  if (b.wet && !inLake(grid, b, b.x, b.y)) { b.wet = false; b.s = 'dry'; b.off = 0; b.to = null; }   // el agua bajó
  if (!b.wet) return ashore(grid, rng, b, tick);
  const cold = coldTile(grid, b.x, b.y);
  if (b.s === 'strike') {                                                 // la mandíbula ya salió
    if (--b.t > 0) return;
    const p = b.prey; b.prey = null;
    if (p && !p.gone && p.L === b.L && Math.hypot(p.x - b.x, p.y - b.y) < REACH * 1.3 && rng() < 0.75) {
      die(p, 'cría de libélula'); fed(b, FOOD[p.k]); b.g = Math.min(1, b.g + FOOD[p.k] * 0.8); b.ate = p.k; b.ateN = (b.ateN ?? 0) + 1; b.s = 'eat'; b.t = 40;
      remember(b, 'food', b.x, b.y, tick, 0.4); tallyMove(grid, 'criaLibelulaCaza');
    } else { if (p?.k === 'wriggler' && !p.gone) squirm(p, b.x, b.y, rng); b.s = 'lurk'; b.t = 30 + Math.floor(rng() * 40); }
    return;
  }
  if (b.s === 'jet') { const x = b.x, y = b.y; if (crawl(b, b.to[0], b.to[1], 0.07) || --b.t <= 0) { b.s = 'lurk'; b.t = 120; } if (!inLake(grid, b, b.x, b.y)) { b.x = x; b.y = y; b.s = 'lurk'; b.t = 60; } return; }
  if ((tick + (b.e ?? 0)) % 10 === 0 && !cold) sense(grid, rng, b, tick);
  if (b.s === 'creep') { const x = b.x, y = b.y; if (crawl(b, b.to[0], b.to[1], 0.007)) { b.s = 'lurk'; b.t = 80 + Math.floor(rng() * 160); } if (!inLake(grid, b, b.x, b.y)) { b.x = x; b.y = y; b.s = 'lurk'; b.t = 40; } return; }
  if (b.s === 'strike' || b.s === 'jet' || --b.t > 0) return;
  if (b.s === 'eat') { b.s = 'lurk'; b.t = 100; return; }
  if (cold) { b.t = 200; return; }                                        // con frío casi no se mueve
  if (b.g >= 1 && climbOut(grid, rng, b, tick)) return;
  const m = (b.vf ?? 1) < 0.5 ? bestMemory(b, 'food', b.x, b.y, 4, tick) : null;   // con hambre prueba donde ya comió; si no, otro rincón entre las plantas
  const p = spot(grid, grid.lakes[b.L], rng, m ? m.x : b.x, m ? m.y : b.y, m ? 0.4 : 0.8 + mindOfC(b).curious, true);
  if (p && dangerAt(b, p[0], p[1], tick) < 0.4) { b.to = p; b.s = 'creep'; } else b.t = 60;
}
// Cuando en la laguna quedan pocas larvas de mosquito deja de buscarlas y solo toma la que le pasa pegada (como los peces: pond-life.js), así no las termina.
// Lo que siente alrededor: un pez encima, algo que le entra en la boca, otra cría demasiado cerca.
function sense(grid, rng, b, tick) {
  let prey = null, pd = SENSES, bad = null, near = null, n = 0;
  const pond = pondOf(grid, b.L, tick - tick % 10); for (const o of pond) if (o.k === 'wriggler' && !o.gone) n++;
  for (const o of pond) {
    if (o === b || o.gone) continue;
    const d = Math.hypot(o.x - b.x, o.y - b.y); if (d > SENSES) continue;
    if (o.k === 'pfish' && (o.sz ?? 1) >= 0.45) { if ((o.prey === b && d < 1.1) || (d < 0.35 && rng() < 0.3)) bad = o; continue; }
    if (o.k === 'nymph' && o.g > b.g + 0.3 && d < 0.7) { bad = o; continue; }
    if (edible(b, o)) { if (o.k === 'wriggler' && n < 20 && d > REACH * 0.6) continue; const q = d * (o.s === 'hang' || o.s === 'pupa' ? 1.3 : 1); if (q < pd) { pd = q; prey = o; } } else if (o.k === 'nymph' && d < 0.9) near = o;
  }
  if (bad && b.s !== 'eat' && rng() < 0.7) {                              // un chorro por la cola y sale disparada para el otro lado
    const a = Math.atan2(b.y - bad.y, b.x - bad.x) + (rng() - 0.5); b.s = 'jet'; b.t = 22; b.to = [b.x + Math.cos(a) * 1.3, b.y + Math.sin(a) * 1.3]; b.prey = null;
    scared(b, bad.x, bad.y, tick, bad.k === 'nymph' ? 'nymph' : 'carpa', 0.4); return;
  }
  if (b.s === 'eat' || b.g >= 1) return;
  if (prey && (b.vf ?? 1) < 0.85) {
    if (pd < REACH) { b.s = 'strike'; b.prey = prey; b.t = 4; b.face = prey.x >= b.x ? 1 : -1; return; }
    if ((b.vf ?? 1) < 0.65 && b.s === 'lurk') { const k = 1 - REACH * 0.7 / Math.max(pd, REACH); b.to = [b.x + (prey.x - b.x) * k, b.y + (prey.y - b.y) * k]; b.s = 'creep'; return; }   // con hambre se le arrima despacito
  }
  if (near && b.s === 'lurk' && rng() < 0.2) { const p = spot(grid, grid.lakes[b.L], rng, b.x + (b.x - near.x) * 1.5, b.y + (b.y - near.y) * 1.5, 0.5, true); if (p) { b.to = p; b.s = 'creep'; } }   // vive sola: se corre
}
// Quedó en seco (o la soltaron en tierra): se arrastra hasta el agua que siente cerca. Fuera del agua no dura.
function ashore(grid, rng, b, tick) {
  b.off = (b.off ?? 0) + 1;
  if (b.off > 500) { die(b, 'sequía'); return; }
  if (b.off % 60 === 1) {
    b.to = null; let bd = 7;
    for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) { const x = Math.floor(b.x) + dx + 0.5, y = Math.floor(b.y) + dy + 0.5, i = tileAt(grid, x, y), d = Math.hypot(x - b.x, y - b.y); if (d < bd && i >= 0 && grid.lakeWet?.[i] && good(grid.lakes[grid.lakeId[i]])) { bd = d; b.to = [x, y]; } }
  }
  if (b.to) crawl(b, b.to[0], b.to[1], 0.015);
  const i = tileAt(grid, b.x, b.y);
  if (i >= 0 && grid.lakeWet?.[i] && !grid.lakes[grid.lakeId[i]].sea) { b.wet = true; b.L = grid.lakeId[i]; b.off = 0; b.s = 'lurk'; b.t = 60; b.to = null; }
}
// Ya creció. Espera a la noche, busca la orilla más cercana y sale.
function climbOut(grid, rng, b, tick) {
  const h = hourOf(tick), L = grid.lakes[b.L]; b.t = 60;
  if ((h > 5 && h < 20.5) || grid.weather === 'rain' || grid.weather === 'snow') return true;
  let best = null, bd = 1e9;
  for (const i of ringOf(grid, L).tiles) { const x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - b.x, y - b.y); if (d < bd) { bd = d; best = [x, y]; } }
  if (!best) return true;
  const n = Math.hypot(b.x - best[0], b.y - best[1]) || 1;
  b.to = [best[0] + (b.x - best[0]) / n * 0.25, best[1] + (b.y - best[1]) / n * 0.25]; b.s = 'climb'; b.wet = false; b.off = 0;
  return true;
}
function emerge(grid, rng, b, tick) {
  Object.assign(b, { k: 'dragonfly', s: 'dry', young: false, wet: false, to: null, prey: null, ate: null, up: null, dryAt: tick + Math.floor((0.08 + rng() * 0.05) * DAY), ripe: tick + (0.8 + rng() * 0.5) * DAY, dies: tick + (4.5 + rng() * 2.5) * DAY });
  if (b.agemax != null) b.agemax = b.dies - b.born + 30;
  tallyMove(grid, 'libelulaSale');
}

// ---- la adulta ----
// Vuelo: acelera y frena de verdad. Queda suspendida en el aire, arranca de golpe y dobla en seco.
function fly(b, x, y, z, v, acc = 0.02) {
  const dx = x - b.x, dy = y - b.y, d = Math.hypot(dx, dy), k = d > 0.001 ? Math.min(v, d * 0.35) / d : 0;
  const ax = dx * k - (b.vx ?? 0), ay = dy * k - (b.vy ?? 0), a = Math.hypot(ax, ay), q = a > acc ? acc / a : 1;
  b.vx = (b.vx ?? 0) + ax * q; b.vy = (b.vy ?? 0) + ay * q; b.x += b.vx; b.y += b.vy;
  b.z += Math.max(-0.03, Math.min(0.03, z - b.z));
  if (Math.abs(b.vx) > 0.008) b.face = b.vx > 0 ? 1 : -1;
  return d < 0.15;
}
const paired = b => !!b.mate && !b.mate.gone && b.mate.mate === b && !b.mate.aloft;
function part(b) { const o = b.mate; b.mate = null; b.s = 'fly'; b.t = 0; b.spots = null; if (o && o.mate === b) { o.mate = null; o.s = 'fly'; o.t = 0; o.spots = null; } }
const flying = p => (gnat(p) ? p.s === 'buzz' : p.k === 'butterfly' ? p.s !== 'sit' : p.k === 'bee' ? p.s === 'go' || p.s === 'back' : p.k === 'termite' && p.s === 'wing');
const ready = (b, tick) => tick >= (b.ripe ?? 0) && !b.tired && !b.mate && b.s !== 'rest' && b.s !== 'dry' && b.s !== 'duel';
// Una orilla que siente a lo lejos (las libélulas reconocen el agua por cómo brilla). skip: una de la que se quiere ir.
function shoreFar(grid, rng, b, tick, far, skip) {
  let best = null, bs = -1;
  for (const L of grid.lakes ?? []) {
    if (!good(L)) continue;
    const ring = ringOf(grid, L).tiles; if (ring.length < 6) continue;
    for (let k = 0; k < 5; k++) {
      const i = ring[Math.floor(rng() * ring.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5, d = Math.hypot(x - b.x, y - b.y);
      if (d > far || coldTile(grid, x, y) || (skip && Math.hypot(x - skip.x, y - skip.y) < POST * 2)) continue;
      const s = (0.3 + rng()) / (5 + d) / (1 + dangerAt(b, x, y, tick) * 2);
      if (s > bs) { bs = s; best = { L: L.id, x, y }; }
    }
  }
  return best;
}
// Dónde posarse cerca de (x, y): una hoja de nenúfar o la tierra seca de la orilla.
function perchBy(grid, rng, b, x, y, tick) {
  const pads = padsNear(grid, x, y, 2, tick);
  if (pads.length && rng() < 0.6) { const o = pads[Math.floor(rng() * Math.min(4, pads.length))]; return [o.x, o.y]; }
  return shelter(grid, b, x, y, tick, rng, 2);
}

export function dragonStep(w, grid, rng, b, tick, env) {
  if (tick > b.dies) { if (b.mate) part(b); die(b, 'vejez'); return; }
  if (b.dryAt > tick) { b.s = 'dry'; b.z = 0.3; b.vx = b.vy = 0; return; }
  if (b.s === 'dry') { b.s = 'fly'; b.t = 0; b.dryAt = null; b.to = null; }
  const day = env.hour >= 7.5 && env.hour < 19;
  if (env.wet || !day) {                                                  // de noche y con lluvia: posada, quieta, abajo de unas hojas
    if (b.mate) part(b);
    b.prey = b.foe = null;
    if (b.s === 'rest') { if (overWater(grid, b)) b.s = 'fly'; else return; }
    if (!b.perch || overWater(grid, { x: b.perch[0], y: b.perch[1] })) { if (tick < (b.seekAt ?? 0)) { b.z = Math.max(b.z, 0.4); return; } b.seekAt = tick + 15; b.perch = shelter(grid, b, b.x, b.y, tick, rng, 6) ?? shelter(grid, b, b.x, b.y, tick, rng, 16); if (!b.perch) { b.z = Math.max(b.z, 0.4); return; } }
    const near = Math.hypot(b.perch[0] - b.x, b.perch[1] - b.y) < 0.3; b.s = 'fly';
    if (fly(b, b.perch[0], b.perch[1], near ? 0.05 : 0.6, 0.13) && b.z < 0.1) { b.s = 'rest'; b.vx = b.vy = 0; }
    return;
  }
  if (b.s === 'rest') { b.perch = null; b.s = 'sit'; b.t = 30 + Math.floor(rng() * 90); }   // al amanecer primero se calienta al sol
  b.perch = null;
  if (b.mate) { if (!paired(b)) part(b); else { if (b.lead) couple(grid, rng, b, tick); return; } }
  if (b.s === 'lay') return laying(grid, rng, b, b, tick);
  if (b.s === 'duel') return duel(grid, rng, b, tick);
  if (b.s === 'court') return court(grid, rng, b, tick);
  if (b.s === 'hunt') {
    const p = b.prey;
    if (!p || p.gone || p.net != null || !flying(p) || --b.t <= 0) { b.prey = null; b.s = 'fly'; b.t = 0; return; }
    fly(b, p.x + (p.x - (p._lx ?? p.x)) * 2, p.y, p.z ?? 0.5, FAST, 0.05);   // apunta un poco adelante de donde está
    if (Math.hypot(p.x - b.x, p.y - b.y) > 0.25 || Math.abs((p.z ?? 0) - b.z) > 0.4) return;
    b.prey = null; b.s = 'fly'; b.t = 0;
    if (rng() < 0.93) { die(p, 'libélula'); fed(b, MEAL[p.k]); b.ate = p.k; b.ateAt = tick; b.ateN = (b.ateN ?? 0) + 1; remember(b, 'food', b.x, b.y, tick, 0.35); }
    return;
  }
  if ((tick + (b.e ?? 0)) % 10 === 0 && look(grid, rng, b, tick)) return;
  if (b.s === 'sit') {
    if (--b.t > 0) return;
    b.s = 'fly'; b.t = 0;
  }
  if (b.s === 'land') { if (fly(b, b.to[0], b.to[1], 0.04, CRUISE) && b.z < 0.08) { b.s = 'sit'; b.vx = b.vy = 0; b.t = 60 + Math.floor(rng() * 160 * (1.4 - mindOfC(b).active)); } return; }
  if (b.to && !fly(b, b.to[0], b.to[1], b.tz ?? 0.6, b.far ? 0.15 : CRUISE) && --b.t > -200) return;
  if (b.t > 0) { b.t--; return; }                                         // suspendida en el aire, mirando
  think(grid, rng, b, tick);
}
// Lo que ve: un rival en su orilla, una hembra, algo para comer.
function look(grid, rng, b, tick) {
  const hungry = (b.vf ?? 1), ripe = tick >= (b.ripe ?? 0);
  let prey = null, pd = SEE * (hungry < 0.4 ? 1.3 : 1), foe = null, fd = POST, girl = null, gd = 3.5;
  for (const o of grid.bugs) {
    if (o === b || o.gone || o.aloft || o.net != null) continue;             // (lo pegado en una tela es de la araña)
    const dx = o.x - b.x, dy = o.y - b.y; if (Math.abs(dx) > 6 || Math.abs(dy) > 6) continue;
    const d = Math.hypot(dx, dy);
    if (o.k === 'dragonfly') {
      if (b.sex !== 'M' || !ripe || !ready(o, tick)) continue;
      if (o.sex === 'M') { if (b.post && Math.hypot(o.x - b.post.x, o.y - b.post.y) < POST && d < fd) { fd = d; foe = o; } }
      else if (b.post && tick >= (o.layAt ?? 0) && d < gd) { gd = d; girl = o; }
    } else if (hungry < (gnat(o) ? 0.75 : 0.5) && d < pd && MEAL[o.k] && flying(o)) { pd = d; prey = o; }
  }
  if (foe && hungry > 0.25) {                                             // ¡fuera de mi orilla!
    Object.assign(b, { s: 'duel', foe, t: 35 + Math.floor(rng() * 45), host: true, spin: rng() * 6 }); Object.assign(foe, { s: 'duel', foe: b, t: 999, host: false, prey: null });
    tallyMove(grid, 'libelulaDuelo'); return true;
  }
  if (girl && hungry > 0.35) { b.s = 'court'; b.foe = girl; b.t = 80; return true; }
  if (prey && rng() < 1.15 - hungry * 0.7) { b.s = 'hunt'; b.prey = prey; b.t = 70; return true; }
  return false;
}
// Dos machos: suben dando vueltas uno alrededor del otro, a los choques, hasta que uno afloja.
function duel(grid, rng, b, tick) {
  const o = b.foe;
  if (!o || o.gone || o.aloft || o.foe !== b || o.s !== 'duel') { b.foe = null; b.s = 'fly'; b.t = 0; return; }
  const a = tick * 0.33 + ((b.host ? b.spin : o.spin) ?? 0) + (b.host ? 0 : Math.PI), c = b.host ? b.post : o.post;
  if (!c) { b.foe = o.foe = null; b.s = o.s = 'fly'; b.t = o.t = 0; return; }
  const mx = (b.x + o.x) / 2 * 0.98 + c.x * 0.02, my = (b.y + o.y) / 2 * 0.98 + c.y * 0.02;
  fly(b, mx + Math.cos(a) * 0.5, my + Math.sin(a) * 0.35, 0.8 + 0.4 * Math.sin(tick * 0.05), 0.2, 0.06);
  if (!b.host || --b.t > 0) return;
  const force = (q, own) => (q.sz ?? 1) * 1.6 + (q.vf ?? 0.6) * 0.5 + mindOfC(q).bold * 0.5 + (own ? 0.45 : 0) + rng() * 0.5;   // el dueño de casa, el más grande y el mejor comido suelen ganar
  const won = force(b, true) >= force(o, !!o.post), L = won ? o : b, W = won ? b : o, land = b.post;
  b.foe = o.foe = null; b.s = o.s = 'fly'; b.t = o.t = 0; W.wins = (W.wins ?? 0) + 1;
  if (!won) { W.post = { ...land }; tallyMove(grid, 'libelulaPierdeOrilla'); }
  if (L === b || (L.post && Math.hypot(L.post.x - land.x, L.post.y - land.y) < POST)) L.post = null;
  scared(L, land.x, land.y, tick, 'dragonfly', 0.7); L.lostAt = tick;
  const dx = L.x - land.x, dy = L.y - land.y, d = Math.hypot(dx, dy) || 1;
  L.to = [Math.min(grid.w - 2, Math.max(1, L.x + dx / d * 7)), Math.min(grid.h - 2, Math.max(1, L.y + dy / d * 7))]; L.tz = 0.8; L.far = true; L.t = 1;
}
// Se le acerca a la hembra y ella decide.
function court(grid, rng, b, tick) {
  const f = b.foe;
  if (!f || !ready(f, tick) || --b.t <= 0 || Math.hypot(f.x - b.x, f.y - b.y) > 6) { b.foe = null; b.s = 'fly'; b.t = 0; return; }
  if (!fly(b, f.x, f.y, Math.max(0.15, f.z), 0.2, 0.04) && Math.hypot(f.x - b.x, f.y - b.y) > 0.3) return;
  b.foe = null; b.s = 'fly'; b.t = 0;
  const m = mindOfC(f), yes = 0.35 + ((b.sz ?? 1) - 0.85) * 1.2 + m.bold * 0.2 - m.nervous * 0.15 + Math.min(0.2, (b.wins ?? 0) * 0.05);
  if ((f.vf ?? 1) < 0.35 || rng() > yes) {                                // que no: se va, y por un rato no quiere saber nada
    f.layAt = tick + 250 + Math.floor(rng() * 300); f.no = tick; f.s = 'fly'; f.to = [f.x + (f.x - b.x + rng() - 0.5) * 8, f.y + (f.y - b.y + rng() - 0.5) * 8]; f.tz = 1; f.t = 1; f.far = true; return;
  }
  f.sp = b.mi ? { e: b.e, mi: b.mi, gen: b.gen ?? 0 } : { e: -1 };
  Object.assign(b, { mate: f, lead: true, s: 'wheel', t: 110, prey: null, to: perchBy(grid, rng, b, b.post?.x ?? b.x, b.post?.y ?? b.y, tick) });
  Object.assign(f, { mate: b, lead: false, s: 'wheel', prey: null, vx: 0, vy: 0 });
  tallyMove(grid, 'libelulaPareja');
}
// La pareja: primero posada y unida; después van juntas de planta en planta, y ella moja la cola y deja los huevos.
function follow(b) { const f = b.mate, d = 0.3; f.face = b.face; f.x += (b.x - b.face * d - f.x) * 0.5; f.y += (b.y + 0.02 - f.y) * 0.5; f.z = b.z; }
function couple(grid, rng, b, tick) {
  const f = b.mate;
  if (b.s === 'wheel') {
    if (b.to) { const near = Math.hypot(b.to[0] - b.x, b.to[1] - b.y) < 0.2; fly(b, b.to[0], b.to[1], near ? 0.05 : 0.5, CRUISE); }
    follow(b); if (--b.t > 0) return;
    b.s = f.s = 'tandem'; b.spots = layPlaces(grid, rng, b); b.t = 0;
    if (!b.spots.length) part(b);
    return;
  }
  laying(grid, rng, b, f, tick); if (b.mate) follow(b);
}
const layPlaces = (grid, rng, b) => { const L = grid.lakes?.[b.post?.L]; if (!good(L)) return []; const out = []; for (let k = 0; k < 3; k++) { const p = spot(grid, L, rng, b.post.x, b.post.y, 1.8, true); if (p) out.push(p); } return out; };
function laying(grid, rng, b, f, tick) {
  const p = b.spots?.[0];
  if (!p) { f.layAt = tick + Math.floor((1.1 + rng() * 0.6) * DAY); f.vf = Math.max(0.05, (f.vf ?? 0.6) - 0.15); f.laid = (f.laid ?? 0) + 1; if (b.mate) part(b); else { b.s = 'fly'; b.t = 0; b.spots = null; } f.leave = true; return; }
  const near = Math.hypot(p[0] - b.x, p[1] - b.y) < 0.2;
  fly(b, p[0], p[1], near ? 0.06 : 0.45, near ? 0.03 : CRUISE);
  if (!near) { b.t = 45; return; }
  if (b.t % 15 === 0) burst(f.x, f.y, 'splash');
  if (--b.t > 0) return;
  b.spots.shift();
  const L = grid.lakeId?.[tileAt(grid, p[0], p[1])] ?? -1;
  if (L >= 0) (grid.bugLife.dfEggs ??= []).push({ x: p[0], y: p[1], L, n: 2 + Math.floor(rng() * 2), at: tick + Math.floor((0.9 + rng() * 0.6) * DAY), par: [f.mi ? { e: f.e, mi: f.mi, gen: f.gen ?? 0 } : null, f.sp?.mi ? f.sp : null].filter(Boolean) });
}
// Qué hacer ahora, con lo que siente y lo que recuerda.
function think(grid, rng, b, tick) {
  const m = mindOfC(b), ripe = tick >= (b.ripe ?? 0), hungry = (b.vf ?? 1) < 0.55; b.far = false; b.leave = b.leave && (b.vf ?? 1) < 0.7;
  const go = (x, y, z, far) => { b.to = [Math.min(grid.w - 0.6, Math.max(0.6, x)), Math.min(grid.h - 0.6, Math.max(0.6, y))]; b.tz = z; b.far = far; b.t = far ? 1 : 10 + Math.floor(rng() * 35); };
  if (b.post) { const L = grid.lakes?.[b.post.L]; if (!good(L) || coldTile(grid, b.post.x, b.post.y)) b.post = null; }   // la laguna se secó o se heló
  if (rng() < 0.1 + (1 - (b.ve ?? 1)) * 0.5 - m.active * 0.08) { const p = perchBy(grid, rng, b, b.x, b.y, tick); if (p) { b.to = p; b.s = 'land'; b.why = 'sit'; return; } }
  if (ripe && b.sex === 'M' && !(hungry && !b.post && (b.vf ?? 1) < 0.3)) {
    if (b.post) {                                                         // recorre su pedazo de orilla, de una punta a la otra
      const a = rng() * 6.283, r = Math.sqrt(rng()) * POST * 0.8; b.why = 'guard'; go(b.post.x + Math.cos(a) * r, b.post.y + Math.sin(a) * r * 0.8, 0.35 + rng() * 0.5, Math.hypot(b.x - b.post.x, b.y - b.post.y) > 5); return;
    }
    if (b.want && Math.hypot(b.want.x - b.x, b.want.y - b.y) < 1) { b.post = b.want; b.want = null; return; }   // llegó: esta orilla es suya (si ya tenía dueño, se va a enterar)
    if (tick - (b.lostAt ?? -1e9) > 200 + m.nervous * 400) { b.want = shoreFar(grid, rng, b, tick, 45, null) ?? shoreFar(grid, rng, b, tick, 1e9, null); if (b.want) { b.why = 'seek'; go(b.want.x, b.want.y, 0.8, true); return; } }
  }
  if (ripe && b.sex === 'F' && !hungry && !b.leave && tick >= (b.layAt ?? 0)) {   // le pesan los huevos: a la orilla
    const by = b.want && Math.hypot(b.want.x - b.x, b.want.y - b.y) < 2.5;
    if (by && b.sp && tick - (b.wantAt ?? tick) > 500) {                  // ningún macho la buscó y ya tiene con qué: pone sola
      const p = spot(grid, grid.lakes[b.want.L], rng, b.want.x, b.want.y, 1.8, true); if (p) { b.s = 'lay'; b.spots = [p]; b.want = null; b.to = null; return; }
    }
    if (!by || !good(grid.lakes?.[b.want.L]) || tick - (b.wantAt ?? tick) > 1200) { b.want = shoreFar(grid, rng, b, tick, b.want ? 30 : 60, b.want); b.wantAt = tick; }
    if (b.want) { b.why = 'lay'; const o = by ? 2 : 0.5; go(b.want.x + (rng() - 0.5) * o * 2, b.want.y + (rng() - 0.5) * o * 1.5, 0.5, !by); return; }
  }
  const mem = (b.vf ?? 1) < 0.75 ? bestMemory(b, 'food', b.x, b.y, 25, tick) : null;
  if (mem && rng() < 0.6) { b.why = 'food'; go(mem.x + (rng() - 0.5) * 3, mem.y + (rng() - 0.5) * 2.5, 0.6, Math.hypot(mem.x - b.x, mem.y - b.y) > 5); return; }
  if (hungry && rng() < 0.5) { const s = shoreFar(grid, rng, b, tick, 30, null); if (s) { b.why = 'food'; go(s.x, s.y, 0.6, true); return; } }   // donde hay agua zumban las moscas
  b.why = ripe ? 'roam' : 'young';
  const a = rng() * 6.283, r = 2 + rng() * (4 + m.curious * 6), x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r;
  if (dangerAt(b, x, y, tick) > 0.5 || coldTile(grid, x, y)) { b.t = 5; return; }
  go(x, y, 0.4 + rng() * 0.8, r > 5);
}
// Alguien se le vino encima estando posada: sale disparada.
export function spook(b, from) { b.s = 'fly'; const a = Math.atan2(b.y - from.y, b.x - from.x); b.to = [b.x + Math.cos(a) * 3, b.y + Math.sin(a) * 3]; b.tz = 1; b.t = 1; b.far = true; }

// Cada 50 ticks: nacen las crías de los huevos listos, se caen las pieles vacías y, si no queda ninguna en la isla, llega una pareja volando.
export function dragonLife(grid, rng, tick) {
  const bl = grid.bugLife, bugs = grid.bugs; if (!bl) return;
  const ponds = (grid.lakes ?? []).filter(L => good(L) && ringOf(grid, L).tiles.length >= 8);
  const land = L => { for (let k = 0; k < 10; k++) { const r = ringOf(grid, L).tiles, i = r[Math.floor(rng() * r.length)], x = i % grid.w + 0.5, y = ((i / grid.w) | 0) + 0.5; if (!coldTile(grid, x, y)) return [x, y]; } return null; };
  if (!bl.dfInit) {
    bl.dfInit = true;
    for (const L of ponds) {
      const n = ringOf(grid, L).tiles.length, big = Math.min(4, 1 + Math.floor(n / 20)), kids = Math.min(6, 2 + Math.floor(n / 14));
      for (let k = 0; k < kids; k++) { const h = land(L), p = h && spot(grid, L, rng, h[0], h[1], 1.4, true); if (p) bugs.push(newNymph(p[0], p[1], L.id, tick, rng, { g: rng() * 0.85, born: tick - Math.floor(rng() * 3 * DAY) })); }
      for (let k = 0; k < big; k++) { const p = land(L); if (p) bugs.push(newDragonfly(p[0], p[1], tick, rng, { sex: k % 2 ? 'F' : 'M', dies: tick + (1.2 + rng() * 4) * DAY })); }
    }
  }
  if (bl.skins?.length) bl.skins = bl.skins.filter(q => q.until > tick);
  if (bl.dfEggs?.length) {
    for (const e of bl.dfEggs) {
      const L = grid.lakes?.[e.L], i = tileAt(grid, e.x, e.y);
      if (!L || !grid.lakeWet?.[i]) { e.dry = (e.dry ?? 0) + 1; if (e.dry > 12) e.done = true; continue; }   // el agua se retiró: se secan
      if (e.at > tick) continue;
      e.done = true; if (coldTile(grid, e.x, e.y)) continue;
      for (let k = 0, n = hatchable(rng, 'dragonfly', e.n); k < n; k++) { const p = spot(grid, L, rng, e.x, e.y, 0.6, true); if (!p) break; const b = hatchTiny(newNymph(p[0], p[1], e.L, tick, rng), tick, k); if (e.par?.length) b.par = [e.par[0], e.par[1] ?? e.par[0]]; bugs.push(b); }
    }
    bl.dfEggs = bl.dfEggs.filter(e => !e.done);
  }
  if (tick % 500 === 0 && ponds.length && !bl.dfEggs?.length && tick - (bl.dfCame ?? -1e9) > 3 * DAY && !bugs.some(b => (b.k === 'nymph' || b.k === 'dragonfly') && !b.gone)) {
    bl.dfCame = tick; const p = land(ponds[Math.floor(rng() * ponds.length)]);
    if (p) for (const sex of ['M', 'F', 'F']) bugs.push(newDragonfly(p[0] + rng() - 0.5, p[1] + rng() - 0.5, tick, rng, { sex }));
  }
}

// ---- soltarlas, guardarlas y contarlas ----
export function releaseDragonflies(grid, kind, x, y, tick, rng = Math.random) {
  const bugs = grid.bugs ??= [];
  if (kind === 'nymph') { for (let k = 0; k < 4; k++) bugs.push(newNymph(x + 0.5 + (rng() - 0.5), y + 0.5 + (rng() - 0.5) * 0.8, undefined, tick, rng, { wet: null, g: rng() * 0.3 })); return 'Soltaste crías de libélula: viven bajo el agua dulce y comen larvas de mosca. Cuando crecen, salen de noche y vuelan'; }
  for (let k = 0; k < 4; k++) bugs.push(newDragonfly(x + 0.5 + (rng() - 0.5) * 2, y + 0.5 + (rng() - 0.5) * 2, tick, rng, { sex: k % 2 ? 'F' : 'M' }));
  return 'Soltaste libélulas: cazan moscas en el aire, y cada macho busca un pedazo de orilla para él';
}
const r2 = v => (v == null ? undefined : Math.round(v * 100) / 100), at = p => (p ? { L: p.L, x: r2(p.x), y: r2(p.y) } : undefined);
export const packDragon = b => (b.k === 'nymph'
  ? { g: r2(b.g), s: b.s === 'split' || b.s === 'climb' ? b.s : 'lurk', wet: b.wet, L: b.L, sz: r2(b.sz), up: b.up ?? undefined, z: r2(b.z), to: b.s === 'climb' ? b.to : undefined, ate: b.ate, ateN: b.ateN, off: b.off || undefined }
  : { s: b.dryAt ? 'dry' : 'fly', sz: r2(b.sz), ripe: b.ripe, dryAt: b.dryAt ?? undefined, post: at(b.post), wins: b.wins, lostAt: b.lostAt, sp: b.sp ? { ...b.sp } : undefined, ate: b.ate ?? undefined, ateN: b.ateN });
const hrs = t => { const h = Math.max(1, Math.round(t / HOUR)); return h === 1 ? 'una hora' : `${h} horas`; };
export function dragonText(grid, b, tick) {
  const last = b.ateN ? ` · Ya cazó ${b.ateN}${b.ate ? `; lo último, ${NAME[b.ate]}` : ''}` : '';
  if (b.k === 'nymph') {
    const doing = b.s === 'split' ? `prendida a un tallo: se le abre la piel y en ${hrs(b.up - tick)} sale con alas` : b.s === 'climb' ? 'salió del agua y trepa un tallo para hacerse adulta' : !b.wet ? 'quedó en seco: si no llega al agua, se muere'
      : b.s === 'strike' ? '¡dispara la mandíbula!' : b.s === 'jet' ? '¡sale disparada con un chorro de agua!' : b.s === 'eat' ? `comiendo ${NAME[b.ate] ?? 'algo'}` : b.g >= 1 ? 'ya creció: espera la noche para salir del agua' : b.s === 'creep' ? 'caminando despacio por el fondo' : 'quieta entre las plantas, al acecho';
    return `<strong>Cría de libélula</strong>${doing} · Creció ${Math.round(b.g * 100)}%${last} · Come larvas de mosca, renacuajos y pececitos recién nacidos. Se la comen los peces y los patos`;
  }
  const h = hourOf(tick), wet = grid.weather === 'rain' || grid.weather === 'snow', m = b.sex === 'M';
  const doing = b.s === 'dry' ? `recién salió de su piel vieja: se seca las alas, y en ${hrs(b.dryAt - tick)} puede volar` : b.tired ? 'rendida: descansa hasta recuperarse' : b.s === 'rest' ? (wet ? 'escondida de la lluvia' : 'durmiendo, prendida del pasto')
    : b.s === 'wheel' ? 'en pareja, posadas y unidas' : b.s === 'tandem' ? (m ? 'llevando a la hembra a poner los huevos, sin soltarla' : 'poniendo sus huevos en las plantas del agua') : b.s === 'lay' ? 'poniendo sus huevos sola en el agua' : b.s === 'duel' ? '¡peleando con otro macho por la orilla!' : b.s === 'court' ? 'volando hacia una hembra'
      : b.s === 'hunt' ? `¡persiguiendo ${NAME[b.prey?.k] ?? 'una presa'}!` : b.s === 'sit' ? (h < 9 ? 'calentándose al sol' : 'posada, mirando lo que pasa') : b.s === 'land' ? 'bajando a posarse'
        : { guard: 'recorriendo su pedazo de orilla', seek: 'buscando una orilla para él', lay: 'buscando dónde poner sus huevos', food: 'buscando qué comer', young: 'comiendo lejos del agua hasta madurar' }[b.why] ?? 'volando';
  return `<strong>Libélula ${m ? 'macho' : 'hembra'}</strong>${doing}${m && b.post ? ` · Defiende una orilla del ${grid.lakes?.[b.post.L]?.name ?? 'lago'}${b.wins ? ` y ganó ${b.wins} ${b.wins === 1 ? 'pelea' : 'peleas'}` : ''}` : ''}${last} · Caza moscas, mariposas y abejas en el aire. Se la comen las ranas y las golondrinas`;
}
export function dragonThought(b, tick) {
  if (b.k === 'nymph') {
    if (b.s === 'split') return 'Me aprieta la piel. Se está abriendo por la espalda.'; if (b.s === 'climb') return 'Ya no quepo en el agua: subo a buscar el aire.'; if (!b.wet) return '¡Me quedé sin agua! La busco.';
    if (b.s === 'jet') return '¡Se me viene uno encima! Chorro y me voy.'; if (b.s === 'strike') return '¡Ahora!'; if (b.g >= 1) return 'Algo cambia en mí. Cuando se haga de noche, salgo.';
    if ((b.vf ?? 1) < 0.4) return 'Tengo hambre, y por acá no pasa nadie.'; return b.s === 'creep' ? 'Me cambio de lugar, despacito.' : b.s === 'eat' ? 'Lo agarré.' : 'Quieta. Algo se va a mover.';
  }
  const m = b.sex === 'M';
  if (b.s === 'dry') return 'Tengo las alas blandas: si alguien me ve, no puedo escapar.'; if (b.s === 'rest') return null;
  if (b.s === 'duel') return b.host ? '¡Esta orilla es mía! Afuera.' : '¡A ver quién se queda con esta orilla!'; if (b.s === 'hunt') return 'La veo. Voy adonde va a estar, no adonde está.';
  if (b.s === 'court') return 'Una hembra en mi orilla: a ver si le gusto.'; if (b.s === 'wheel') return m ? 'Me eligió. No la suelto.' : 'Este me gustó.'; if (b.s === 'tandem') return m ? 'La llevo a las mejores plantas y cuido que no se acerque otro.' : 'Acá, entre las plantas, van a estar bien.'; if (b.s === 'lay') return 'Pongo sola: acá no vino ninguno.';
  if (m && tick - (b.lostAt ?? -1e9) < 900 && !b.post) return 'Me sacaron de la orilla. Busco otra.'; if (!m && tick - (b.no ?? -1e9) < 200) return 'Ese no me gustó: me voy.';
  if ((b.vf ?? 1) < 0.35) return 'Tengo hambre: busco algo que vuele.';
  return b.s === 'sit' ? null : { guard: 'Todo tranquilo en mi orilla. Sigo dando vueltas.', seek: 'Necesito una orilla para mí.', lay: 'Tengo huevos: busco agua con plantas.', young: 'Todavía soy joven: como lejos del agua, donde no me corre nadie.' }[b.why] ?? null;
}
