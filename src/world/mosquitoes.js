// Mosquitos: cada uno es un individuo, con su vida entera.
// · La larva (k: 'wriggler') nace en el agua quieta de la orilla. Cuelga cabeza abajo de la superficie, respira por un tubito que tiene en la cola y filtra
//   algas y restos. Si algo se le viene encima, se retuerce para el fondo. Después es pupa: no come, pero también se escapa, a los tumbos.
// · El adulto sale de su piel vacía, que le sirve de bote mientras se le secan las alas. Vuela del atardecer al amanecer; de día y con lluvia descansa a la
//   sombra, entre las plantas. Todos toman néctar y jugo de plantas.
// · Los machos bailan en nubecitas al atardecer y al amanecer; la hembra entra en la nube y se aparea una vez. Solo ella pica: la sangre es para los huevos.
//   Encuentra a los animales y a la gente por el aliento y el calor. Al que está despierto le cuesta más picarlo: la espanta y a veces la mata de un manotazo.
// · Con la sangre adentro se queda quieta mientras maduran los huevos. Después busca agua quieta, la prueba y pone una balsita que flota. Donde ya hay muchas
//   larvas juntas o no hay algas, no: vuela a otro lado.
// Las frena lo mismo que a las de verdad: la comida del agua, que no siempre consiguen picar, y quien se las come (peces, renacuajos, patos y crías de libélula
// en el agua; murciélagos, golondrinas, ranas, libélulas y arañas en el aire). Lo leído: fieldreport.caes.uga.edu/publications/C1155 y mosquito.org/life-cycle.
import { being } from './being.js';
import { hatchTiny } from './tiny-birth.js';
import { TICKS_PER_DAY } from '../core/time.js';
import { fed } from './vitals.js';
import { die, mindOfC } from './critter-mind.js';
import { ringOf } from './critters.js';
import { eatAlgae, algaeOf } from './algae.js';
import { spot } from './pond-life.js';
import { coldTile } from './bug-cold.js';
import { tileAt } from './anywhere.js';
import { settle, takesCover, rainHit, shelter, overWater } from './fly-water.js';
import { move, snap } from './flies.js';
import { hatchable } from './egg-fate.js';
import { settles, shuns, bother } from './swat.js';

const DAY = TICKS_PER_DAY, EVERY = 20;
const BITES = 75, ALGA = 0.0003;                                        // bocados hasta terminar de crecer, y lo que gasta cada uno
const TILE_ROOM = 6, SHARE = 0.45;                                      // larvas que comen tranquilas en una casilla llena de algas; con el doble ya no alcanza (como las de mosca: maggots.js)
const PUPA = 0.35 * DAY, RIPEN = 0.5 * DAY;                             // lo que tarda la pupa, y los huevos adentro de la hembra
const SMELL = 11, FOLK = 18;                                                       // de cuán lejos siente el aliento de un animal
const sexOf = rng => (rng() < 0.5 ? 'M' : 'F');
const good = L => !!L && !L.sea && L.level > 8;
const inLake = (grid, b, x, y) => { const i = tileAt(grid, x, y); return i >= 0 && !!grid.lakeWet?.[i] && grid.lakeId[i] === b.L; };
export const flyTime = h => h >= 18 || h < 7.5, danceTime = h => h >= 18 && h < 21 || h >= 5 && h < 7.5;

// El macho vive una o dos semanas y la hembra de dos a cuatro (terminix.com, «How long do mosquitoes live?»). Acá, lo justo para hacer su vida: bailar una o dos tardes, y ella picar y poner una o dos veces.
const span = (sex, rng) => (sex === 'F' ? 2.5 + rng() * 1.3 : 1.3 + rng() * 0.9) * DAY;
export const newMosquito = (x, y, tick, rng, home = null, extra = {}) => { const sex = extra.sex ?? sexOf(rng); return being({ k: 'mosquito', x, y, z: 0.5, s: 'buzz', t: 0, home, sex, born: tick, dies: tick + span(sex, rng), ph: rng() * 6, ox: 0, oy: 0, oz: 0.5, ...extra }); };
export const newWriggler = (x, y, tick, rng, home, extra = {}) => being({ k: 'wriggler', x, y, z: 0, s: 'hang', wet: true, L: home?.L, home, g: 0, young: true, sex: sexOf(rng), born: tick, dies: tick + 6 * DAY, ph: rng() * 6, face: rng() < 0.5 ? -1 : 1, t: Math.floor(rng() * 40), ...extra });

// Un lugar de la orilla de alguna laguna a menos de far: los cercanos, más probables. ok(x, y): si le sirve.
function shoreNear(grid, rng, x, y, far, ok = null) {
  let best = null, bs = 1e9;
  for (const L of grid.lakes ?? []) {
    if (!good(L)) continue; const ring = ringOf(grid, L).tiles; if (!ring.length) continue;
    for (let k = 0; k < 8; k++) { const i = ring[Math.floor(rng() * ring.length)], px = i % grid.w + 0.5, py = ((i / grid.w) | 0) + 0.5, d = Math.hypot(px - x, py - y), s = d * (0.7 + rng() * 0.6); if (d < far && s < bs && !coldTile(grid, px, py) && (!ok || ok(px, py, L))) { bs = s; best = { t: 'shore', L: L.id, x: px, y: py }; } }
  }
  return best;
}

// ---- en el agua ----
export function wrigglerStep(grid, rng, b, tick) {
  if (b.wet == null) {                                                  // recién soltada por el jugador (o la largó un tornado)
    const i = tileAt(grid, b.x, b.y); b.wet = true; b.L = i >= 0 && grid.lakeWet?.[i] && !grid.lakes?.[grid.lakeId[i]]?.sea ? grid.lakeId[i] : undefined; b.home = b.L != null ? { t: 'shore', L: b.L, x: b.x, y: b.y } : null; b.s = b.s === 'pupa' ? 'pupa' : 'hang'; b.z = 0;
  }
  if (!inLake(grid, b, b.x, b.y)) return;                                // el agua bajó y quedó en el barro (se seca: mosquitoLife)
  if (b.s === 'pupa' && !(b.t > 0)) return;
  if (--b.t <= 0) {
    if (b.s === 'pupa') return;
    const far = b.s === 'dive', poor = (b.vf ?? 0.6) < 0.45, a = rng() * 6.283, r = poor ? 0.6 + rng() * 0.8 : 0.15 + rng() * 0.5, home = b.home;   // con hambre nada más lejos: donde nacieron todas juntas no alcanza
    if (far || rng() < 0.45) { b.s = 'hang'; b.t = 40 + Math.floor(rng() * 90); }   // cuelga de la superficie, comiendo
    else {
      let x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r;
      if (home && Math.hypot(x - home.x, y - home.y) > (poor ? 6 : 2.2)) { x = b.x + (home.x - b.x) * 0.3; y = b.y + (home.y - b.y) * 0.3; }   // no se va de la orilla donde nació
      if (inLake(grid, b, x, y)) { b.tx = x; b.ty = y; b.s = 'swim'; b.t = poor ? 150 : 60; } else b.t = 10;
    }
  }
  if (b.s === 'hang') return;
  const dx = (b.tx ?? b.x) - b.x, dy = (b.ty ?? b.y) - b.y, d = Math.hypot(dx, dy), v = b.s === 'swim' ? 0.008 : 0.03;
  if (d <= v) { if (b.s !== 'pupa') b.t = Math.min(b.t, 1); return; }
  const x = b.x + dx / d * v, y = b.y + dy / d * v; if (Math.abs(dx) > 0.01) b.face = dx > 0 ? 1 : -1;
  if (inLake(grid, b, x, y)) { b.x = x; b.y = y; } else b.t = 1;
}
// Una sombra o un pez se le viene encima: a veces lo siente y se retuerce para otro lado. La pupa también, a los tumbos.
export function squirm(b, x, y, rng) {
  if (b.k !== 'wriggler' || rng() > 0.35) return;
  const a = Math.atan2(b.y - y, b.x - x) + (rng() - 0.5) * 1.5; if (b.s !== 'pupa') b.s = 'dive'; b.t = 22; b.tx = b.x + Math.cos(a) * 0.7; b.ty = b.y + Math.sin(a) * 0.7;
}
// Cada 20 ticks: comen (lo que hay se reparte entre las que están juntas), crecen, se hacen pupa y salen volando.
export function wrigglerLife(grid, rng, tick) {
  if (tick % EVERY) return;
  const list = grid.bugs.filter(b => b.k === 'wriggler' && !b.gone && !b.aloft && b.wet != null); if (!list.length) return;
  const crowd = new Map(); for (const b of list) if (b.s !== 'pupa') { const k = tileAt(grid, b.x, b.y); crowd.set(k, (crowd.get(k) ?? 0) + 1); }
  for (const b of list) {
    if (tick > b.dies) { die(b, 'vejez'); continue; }
    if (!inLake(grid, b, b.x, b.y)) { b.off = (b.off ?? 0) + 1; if (b.off > 18) { die(b, 'sequía'); continue; } } else b.off = 0;   // en el barro no dura
    const cold = coldTile(grid, b.x, b.y);
    if (cold) { b.cold = (b.cold ?? 0) + EVERY / 1500; if (b.cold >= 1) die(b, 'frío'); continue; } if (b.cold) b.cold = undefined;
    if (b.s === 'pupa') { if (tick >= b.up && grid.weather !== 'rain') emerge(grid, rng, b, tick); continue; }   // siente las gotas y espera a que pare: con las alas blandas, una la tira al agua
    if (b.off) continue;
    const L = grid.lakes?.[b.L], n = crowd.get(tileAt(grid, b.x, b.y)) ?? 1;
    if ((b.vf ?? 0.6) < 0.98 && rng() < SHARE * TILE_ROOM * Math.min(1, algaeOf(grid, L) * 3) / n && eatAlgae(grid, L, ALGA)) { fed(b, 0.05); b.g = Math.min(1, b.g + 1 / BITES); }
    if (b.g >= 1) { b.s = 'pupa'; b.t = 0; b.up = tick + Math.floor(PUPA * (0.8 + rng() * 0.4)); }
  }
}
// De la pupa sale el mosquito: es el mismo, con su carácter, su familia y lo que aprendió.
function emerge(grid, rng, b, tick) {
  b.gone = true;
  const f = newMosquito(b.x, b.y, tick, rng, b.home ? { t: 'shore', L: b.L, x: b.home.x, y: b.home.y } : null, { sex: b.sex, z: 0 });
  if (b.mi) { f.mi = b.mi; f.mem = b.mem; f.fam = b.fam && [...b.fam]; }
  f.rise = true; grid.bugs.push(hatchTiny(f, tick));                     // parado sobre su piel vacía, que flota: de ahí sube derecho
}

// ---- en el aire ----
// A quién picar: el que respira más cerca. Los grandes largan más aliento. En los fríos, los que están bajo el agua y los de cuero duro no se fija.
const SKIN = { duck: 0.7, monkey: 1.2, fairy: 0.4, squirrel: 0.5, frog: 0.5, sloth: 1, parrot: 0.6, toucan: 0.6, jaguar: 1.5, tortoise: 0.4, caiman: 0.5, heron: 0.8, eagle: 0.6, owl: 0.6, vulture: 0.6 };
function host(w, grid, b, rng, tick) {
  let best = null, bs = 0;
  const see = (o, x, y, big, far = SMELL) => { const d = Math.hypot(x - b.x, y - b.y); if (d > far) return; const s = big / (1.5 + d) * (0.6 + rng() * 0.8); if (s > bs) { bs = s; best = o; } };
  for (const e of w.query('Species', 'Health', 'Position')) { if (w.has(e, 'Carcass')) continue; const p = w.get(e, 'Position'), br = w.get(e, 'Brain'); if (Math.abs(p.x - b.x) > FOLK || br?.inDen || br?.inside || br?.under || shuns(b, e, tick)) continue; see({ e }, p.x, p.y, w.has(e, 'Person') ? 4 : Math.min(4, 1 + w.get(e, 'Health').max / 60), w.has(e, 'Person') ? FOLK : SMELL); }   // la gente le llama tanto como los más grandes: casi sin pelo, y huele fuerte
  for (const c of grid.critters ?? []) if (SKIN[c.k] && !c.gone && Math.abs(c.x - b.x) < SMELL && (c.z ?? 0) < 1 && c.s !== 'under') see({ c }, c.x, c.y, SKIN[c.k]);
  return best;
}
const whereIs = (w, h) => (h?.c ? (h.c.gone ? null : [h.c.x, h.c.y]) : h?.e != null && w.has(h.e, 'Position') && !w.has(h.e, 'Carcass') ? [w.get(h.e, 'Position').x, w.get(h.e, 'Position').y] : null);
const dozes = (w, h) => (h.c ? ['sleep', 'roost', 'rest', 'under'].includes(h.c.s) : !!w.get(h.e, 'Brain')?.asleep);
// Llegó a la piel. Al dormido lo pica tranquila; el animal despierto se sacude y, si es rápido, la aplasta. La gente decide qué hace con ella (swat.js).
function bite(w, b, h, rng, tick) {
  if (h.e != null && w.has(h.e, 'Person')) { if (!dozes(w, h)) bother(h.e, tick, 0.3); }   // ya picó: le arde
  else if (!dozes(w, h)) {
    const r = rng();
    if (r < 0.12) { die(b, 'manotazo'); return; }
    if (r < 0.6) { b.prey = null; b.shy = tick + 120 + Math.floor(rng() * 200); b.t = 0; return; }   // la espantaron: prueba más tarde
  }
  b.blood = tick; fed(b, 0.45); b.prey = null; b.perch = null; b.seekAt = 0;
}
// La flor o la planta con jugo más cercana.
function sweet(grid, b, rng) {
  let best = null, bs = 1e9; const X = Math.floor(b.x), Y = Math.floor(b.y);
  for (let k = 0; k < 30; k++) { const x = X + Math.floor((rng() - 0.5) * 15), y = Y + Math.floor((rng() - 0.5) * 15), i = y * grid.w + x; if (!grid.inside(x, y)) continue; const f = grid.flower?.[i] && grid.nectar[i] >= 1; if (!f && !((grid.grass?.[i] ?? 0) > 0.3)) continue; const s = Math.hypot(x - X, y - Y) + (f ? 0 : 6); if (s < bs) { bs = s; best = [x + 0.5, y + 0.5]; } }
  return best;
}
function sip(grid, b) {
  const i = tileAt(grid, b.x, b.y); if (i < 0) return;
  if (grid.flower?.[i] && grid.nectar[i] >= 1) { grid.nectar[i] -= 1; fed(b, 0.3); } else if ((grid.grass?.[i] ?? 0) > 0.2) { grid.grass[i] -= 0.002; fed(b, 0.12); }
}
export const ripe = (b, tick) => b.sex === 'F' && b.sp && b.blood != null && tick - b.blood >= RIPEN;
// Prueba el agua: ¿hay algas?, ¿cuántas larvas hay ya en este pedacito?
const roomy = (grid, x, y, L) => { let n = 0; for (const o of grid.bugs) if (o.k === 'wriggler' && !o.gone && Math.abs(o.x - x) < 1.6 && Math.abs(o.y - y) < 1.6) n++; for (const e of grid.bugLife?.mosqEggs ?? []) if (Math.abs(e.x - x) < 1.6 && Math.abs(e.y - y) < 1.6) n += e.n; return n < TILE_ROOM * 2.5 * Math.min(1, algaeOf(grid, L) * 3); };

// Cada tick, cada mosquito.
export function mosquitoStep(w, grid, rng, b, tick, env) {
  if (tick > b.dies) { die(b, 'vejez'); return; }
  if (b.rise) { b.z += 0.05; b.s = 'buzz'; if (b.z < 0.45) return; b.rise = undefined; b.t = 0; b.goal = null; }   // recién salido: despega derecho para arriba
  if (!env.wet) b.rainAt = null;
  if (env.rain) rainHit(b, rng);
  if (b.dryAt > tick) { b.s = 'rest'; b.z = 0.02; return; }
  const heavy = b.blood != null && tick - b.blood < RIPEN;               // llena de sangre: quieta hasta que maduran los huevos
  if ((env.wet && takesCover(b, tick)) || !flyTime(env.hour) || heavy) { b.goal = heavy ? 'digest' : 'sleep'; b.prey = null; settle(grid, b, tick, rng, null, move); return; }
  if (b.s === 'rest' && b.goal !== 'perch') b.s = 'buzz';
  if (b.goal !== 'perch') b.perch = null;
  if ((b.ve ?? 1) < 0.12 && overWater(grid, b)) { if (!b.bank || tick % 40 === 0) b.bank = shelter(grid, b, b.x, b.y, tick, rng, 10); if (b.bank) { move(b, b.bank[0], b.bank[1], 0.35, 0.08); return; } } else b.bank = null;
  if (--b.t <= 0) think(w, grid, rng, b, tick, env);
  const g = b.goal;
  if (g === 'perch') { settle(grid, b, tick, rng, null, move); return; }
  if (g === 'blood') {
    const p = whereIs(w, b.prey); if (!p) { b.t = 0; b.goal = null; return; }
    if (move(b, p[0] + Math.sin(tick * 0.09 + b.ph) * 0.15, p[1] - 0.25, 0.3 + (b.prey.e != null && w.has(b.prey.e, 'Person') ? 0.35 : 0), 0.075)) { if (b.prey.e != null && !dozes(w, b.prey) && !settles(w, b, b.prey.e)) return; bite(w, b, b.prey, rng, tick); if (!b.gone) { b.t = 0; b.goal = null; } }
    return;
  }
  if (g === 'sweet') { if (move(b, b.tx, b.ty, 0.15, 0.065)) { sip(grid, b); if ((b.vf ?? 1) > 0.85) b.t = 0; else if (rng() < 0.02) b.t = 0; } return; }
  if (g === 'lay' && b.lay) { if (move(b, b.lay.x, b.lay.y, 0.35, 0.075)) layHere(grid, rng, b, tick); return; }
  // en la nubecita (o dando vueltas por su orilla): sube y baja sobre el mismo punto
  const h = b.home; if (!h) { move(b, b.tx ?? b.x, b.ty ?? b.y, 0.7, 0.07); return; }
  if (b.ox == null || tick % 9 === (b.e ?? 0) % 9) { const r = danceTime(env.hour) ? 1.3 : 3; b.ox = (rng() - 0.5) * r; b.oy = (rng() - 0.5) * r * 0.6; b.oz = 0.3 + rng() * 0.8; }
  move(b, h.x + b.ox, h.y + b.oy, b.oz, 0.075);
}
// Qué quiere ahora: lo que más le pide el cuerpo.
function think(w, grid, rng, b, tick, env) {
  const vf = b.vf ?? 0.7, m = mindOfC(b); b.t = 80 + Math.floor(rng() * 120); b.prey = b.lay = null; b.sit = undefined;
  if (ripe(b, tick) && tick >= (b.layAt ?? 0)) { const at = shoreNear(grid, rng, b.x, b.y, 60, (x, y, L) => !(b.no && Math.hypot(b.no[0] - x, b.no[1] - y) < 3)); if (at) { b.lay = at; b.goal = 'lay'; b.t = 900; return; } }
  if (vf < 0.55) { const p = sweet(grid, b, rng); if (p) { [b.tx, b.ty] = p; b.goal = 'sweet'; b.t = 260; return; } }
  if (b.sex === 'F' && b.sp && b.blood == null && tick - b.born > DAY * 0.3 && tick >= (b.shy ?? 0)) { const h = host(w, grid, b, rng, tick); if (h) { b.prey = h; b.goal = 'blood'; b.t = 400; return; } if (rng() < 0.4) { const a = rng() * 6.283; b.home = shoreNear(grid, rng, b.x + Math.cos(a) * 8, b.y + Math.sin(a) * 8, 30) ?? b.home; } }   // no siente a nadie: prueba más allá
  if (!b.home || !good(grid.lakes?.[b.home.L])) { b.home = shoreNear(grid, rng, b.x, b.y, 45); if (!b.home) { b.tx = b.x + (rng() - 0.5) * 10; b.ty = b.y + (rng() - 0.5) * 10; } }
  b.goal = danceTime(env.hour) && !(b.sex === 'F' && b.sp) ? 'dance' : b.lone || rng() < 0.45 - m.active * 0.2 ? 'perch' : 'dance';   // si no hay fiesta, casi siempre posado entre el pasto
}
function layHere(grid, rng, b, tick) {
  const at = b.lay, L = grid.lakes?.[at.L]; b.lay = null; b.goal = null; b.t = 0;
  const p = good(L) && spot(grid, L, rng, at.x, at.y, 1.3, true);
  if (!p || !roomy(grid, p[0], p[1], L)) { b.no = [at.x, at.y]; b.layWhy = 'full'; b.layAt = tick + 80; return; }
  b.no = null; b.layWhy = null; b.blood = null; b.laid = (b.laid ?? 0) + 1; b.vf = Math.max(0, (b.vf ?? 0.6) - 0.1); b.home = at;
  (grid.bugLife.mosqEggs ??= []).push({ x: p[0], y: p[1], n: 16 + Math.floor(rng() * 14), L: at.L, at: tick + Math.floor((0.2 + rng() * 0.2) * DAY), par: [snap(b), b.sp?.mi ? b.sp : snap(b)].filter(Boolean) });
}
// Cada 50 ticks: nacen las larvas de las balsitas, las hembras encuentran pareja en la nube, y se nota si hay nubecita o andan sueltos.
export function mosquitoLife(w, grid, rng, tick, env) {
  const bl = grid.bugLife, bugs = grid.bugs; if (!bl) return;
  if (!bl.mosqInit) { bl.mosqInit = true; if (!bugs.some(b => b.k === 'wriggler')) settleIn(grid, rng, tick); }
  const all = bugs.filter(b => b.k === 'mosquito' && !b.gone && b.s !== 'float' && b.net == null), mob = new Map();
  for (const b of all) if (b.home) mob.set(b.home.L, (mob.get(b.home.L) ?? 0) + 1);
  for (const b of all) b.lone = (mob.get(b.home?.L) ?? 0) < 9;
  if (danceTime(env.hour) && !env.wet) for (const b of all) {
    if (b.sex !== 'F' || b.sp || b.s === 'rest' || tick - b.born < DAY * 0.2) continue;
    const dad = all.find(o => o.sex === 'M' && o.s !== 'rest' && Math.abs(o.x - b.x) < 2 && Math.abs(o.y - b.y) < 2);
    if (dad) { b.sp = snap(dad) ?? { e: -1 }; b.t = 0; continue; }
    if (rng() < 0.3) { let to = null, td = 50; for (const o of all) if (o.sex === 'M' && o.home) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < td) { td = d; to = o; } } if (to) b.home = { ...to.home }; }   // oye el zumbido de otra nube y va
  }
  const eggs = bl.mosqEggs ??= [];
  if (!all.length && !eggs.length && !bugs.some(b => b.k === 'wriggler' && !b.gone) && tick - (bl.mosqCame ?? -1e9) > 2 * DAY) {   // no queda ninguno: el viento trae algunos
    bl.mosqCame = tick;
    for (let k = 0; k < 10; k++) { const h = shoreNear(grid, rng, rng() * grid.w, rng() * grid.h, 1e9); if (h) bugs.push(newMosquito(h.x, h.y, tick, rng, h, { sex: k % 2 ? 'M' : 'F' })); }
  }
  for (const e of eggs) {
    if (e.at > tick) continue; e.done = true;
    const L = grid.lakes?.[e.L]; if (!good(L) || coldTile(grid, e.x, e.y)) continue;
    for (let q = 0, n = hatchable(rng, 'mosquito', e.n); q < n; q++) { const p = spot(grid, L, rng, e.x, e.y, 0.7, true); if (!p) break; const m = hatchTiny(newWriggler(p[0], p[1], tick, rng, { t: 'shore', L: e.L, x: e.x, y: e.y }), tick, q); if (e.par?.length) m.par = e.par; bugs.push(m); }   // (si el agua se retiró, se secaron)
  }
  if (eggs.some(e => e.done)) bl.mosqEggs = eggs.filter(e => !e.done);
}
// Al empezar la isla: los que ya vivían en las orillas, y larvas de todas las edades.
function settleIn(grid, rng, tick) {
  for (const L of grid.lakes ?? []) {
    if (!good(L)) continue; const ring = ringOf(grid, L).tiles; if (!ring.length) continue;
    const n = Math.round(ring.length / 6);
    for (let k = 0; k < n; k++) {
      const i = ring[Math.floor(rng() * ring.length)], h = { t: 'shore', L: L.id, x: i % grid.w + 0.5, y: ((i / grid.w) | 0) + 0.5 }; if (coldTile(grid, h.x, h.y)) continue;
      const b = newMosquito(h.x + (rng() - 0.5), h.y + (rng() - 0.5), tick, rng, h); b.dies = tick + (b.dies - tick) * (0.5 + rng() * 0.5); grid.bugs.push(b);   // de edades distintas
      if (b.sex === 'F' && rng() < 0.6) { b.sp = { e: -1 }; if (rng() < 0.6) b.blood = tick - Math.floor(rng() * RIPEN); }   // varias ya se aparearon, y algunas ya picaron
      for (let q = 0; q < 2; q++) { const p = spot(grid, L, rng, h.x, h.y, 1.3, true); if (p) grid.bugs.push(newWriggler(p[0], p[1], tick, rng, h, { g: rng() * 0.95 })); }
    }
  }
}

// ---- soltarlos, guardarlos y contarlos ----
export function releaseMosquitoes(grid, kind, x, y, tick, rng = Math.random) {
  const bugs = grid.bugs ??= [];
  for (let k = 0; k < (kind === 'mosquito' ? 10 : 6); k++) { const a = x + 0.5 + (rng() - 0.5), b = y + 0.5 + (rng() - 0.5) * 0.8; bugs.push(kind === 'mosquito' ? newMosquito(a, b, tick, rng, null, { sex: k % 2 ? 'M' : 'F' }) : newWriggler(a, b, tick, rng, null, { wet: null })); }
  return kind === 'mosquito' ? 'Soltaste mosquitos: de día descansan a la sombra y al atardecer salen. Las hembras pican y ponen los huevos en el agua quieta' : 'Soltaste larvas de mosquito: viven en el agua quieta y comen algas. En unos días salen volando';
}
const r2 = v => Math.round(v * 100) / 100, shoreHome = h => (h?.t === 'shore' ? { t: 'shore', L: h.L, x: r2(h.x), y: r2(h.y) } : undefined);
export const packMosquito = b => (b.k === 'wriggler' ? { g: r2(b.g), s: b.s === 'pupa' ? 'pupa' : 'hang', up: b.up, wet: b.wet, L: b.L, home: shoreHome(b.home) } : { home: shoreHome(b.home), sp: b.sp ? { ...b.sp } : undefined, blood: b.blood ?? undefined, layAt: b.layAt });
// Las partidas de antes: las larvas de mosca que vivían en el agua eran, en realidad, de mosquito. Siguen siendo las mismas.
export function fromOldFlies(data) {
  if (!data?.list || data.life?.mosqInit) return data;
  const L = data.life ?? {}, wet = e => e.home?.t === 'shore';
  return { ...data, list: data.list.map(b => (b.k === 'maggot' && b.wet ? { ...b, k: 'wriggler' } : b.k === 'fly' && b.home?.t === 'shore' && (b.e ?? 0) % 2 ? { ...b, k: 'mosquito' } : b)),
    life: data.life && { ...L, flyEggs: (L.flyEggs ?? []).filter(e => !wet(e)), mosqEggs: (L.flyEggs ?? []).filter(wet).map(e => ({ x: e.x, y: e.y, n: e.n, L: e.home.L, at: e.at, par: e.par })) } };
}
export function mosquitoText(grid, b, tick) {
  if (b.k === 'wriggler') {
    const eaters = 'Se la comen los peces, los renacuajos, los patos y las crías de libélula';
    if (b.s === 'pupa') return `<strong>Pupa de mosquito</strong>${b.t > 0 ? '¡a los tumbos para el fondo!' : (b.up - tick) / DAY < 0.1 ? 'flotando casi quieta: ya está por salir el mosquito' : 'flotando en el agua baja: no come, adentro se está volviendo mosquito'} · ${eaters}`;
    return `<strong>Larva de mosquito</strong>${(b.off ?? 0) > 0 ? 'quedó en seco: si el agua no vuelve, se muere' : b.s === 'dive' ? '¡se retuerce para el fondo, escapando!' : b.s === 'swim' ? 'nadando a los latigazos' : 'colgada cabeza abajo de la superficie: respira por la cola y filtra algas'} · Creció ${Math.round(b.g * 100)}%. ${eaters}`;
  }
  const f = b.sex === 'F', doing = b.s === 'float' ? '¡cayó al agua! Tiene las alas pegadas a la superficie y patalea para llegar a la orilla' : b.dryAt > tick ? 'salió del agua: se está secando las alas'
    : b.goal === 'digest' ? 'llena de sangre: descansa mientras maduran sus huevos' : b.goal === 'sleep' ? (grid.weather === 'rain' ? 'escondido de la lluvia' : b.s === 'rest' ? 'descansando a la sombra hasta que baje el sol' : 'buscando sombra donde pasar el día') : b.goal === 'blood' ? 'siguiendo el aliento de alguien para picarlo'
      : b.goal === 'sweet' ? 'tomando néctar y jugo de las plantas' : b.goal === 'lay' ? 'buscando agua quieta para poner sus huevos' : b.goal === 'perch' ? 'posado entre las plantas' : f ? 'zumbando por la orilla' : 'bailando en la nubecita, esperando a las hembras';
  return `<strong>Mosquito ${f ? 'hembra' : 'macho'}</strong>${f ? doing.replace('escondido', 'escondida').replace('posado', 'posada') : doing} · ${f ? 'Solo pican las hembras: la sangre es para sus huevos' : 'Los machos no pican: viven de néctar'}. Los cazan los murciélagos, las golondrinas, las ranas, las libélulas y las arañas, y la gente los espanta o los mata con las manos`;
}
export function mosquitoThought(b, tick) {
  if (b.k === 'wriggler') return b.s === 'pupa' ? 'Estoy cambiando entero. Cuando salga, voy a volar.' : (b.off ?? 0) > 0 ? '¡Me quedé sin agua!' : b.s === 'dive' ? '¡Una sombra! Me retuerzo para el fondo.' : (b.vf ?? 1) < 0.4 ? 'Somos demasiadas y no alcanzan las algas.' : 'Junto algas y respiro por la cola.';
  if (b.dryAt > tick) return 'Casi me ahogo. Me seco las alas antes de volar.';
  if (b.goal === 'digest') return 'Estoy pesada. Me quedo quieta mientras crecen mis huevos.';
  if (b.goal === 'sleep') return b.rainAt != null ? 'Llueve: una gota me tira al suelo. Me quedo abajo de unas hojas.' : 'Mucho sol: me seco. Espero acá a que oscurezca.';
  if (b.goal === 'blood') return 'Siento un aliento tibio. Por ahí hay alguien.';
  if (b.shy > tick) return '¡Casi me aplasta! Pruebo más tarde.';
  if (b.goal === 'lay') return b.layWhy === 'full' ? 'Esa agua ya está llena de larvas: busco otra.' : 'Mis huevos ya están: busco agua quieta.';
  if (b.goal === 'sweet') return 'Tengo hambre: algo dulce.';
  if (b.goal === 'dance') return b.sex === 'M' ? 'Bailo con los demás. Que venga una hembra.' : b.sp ? null : 'Escucho una nube de machos zumbando.';
  return null;
}
