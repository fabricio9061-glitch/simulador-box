// Las termitas: cada una es un individuo (critter-mind.js), con su carácter, lo que recuerda, su hambre y su edad, esté afuera o adentro de la
// torre. La colonia no es un número: `a.ants` cuenta a los que viven (colony-members.js). Cómo viven, de las africanas que hacen torres
// (Macrotermes; Wikipedia «Termite», «Macrotermes bellicosus» y «Macrotermes natalensis»; Zachariah y otros 2017, sobre cómo reparan):
// · Una reina y un rey viven encerrados abajo, muchos años, y son los padres de todos. Si uno falta, alguna cría crece para reemplazarlo.
// · Las obreras jóvenes se quedan adentro y dan de comer a las crías, a los reyes y a los soldados, que con esas mandíbulas no pueden comer
//   solos. Las mayores salen a cortar pasto seco. Son casi ciegas: se guían por el olor que dejan las que volvieron cargadas.
// · El sol las seca: salen sobre todo de noche y con el fresco. Con lluvia se guardan.
// · Los soldados cuidan las bocas y, si algo rompe la torre, salen primero. Las obreras traen barro amasado con saliva, de a una bolita, y la cierran.
// · Después de una lluvia, al anochecer, salen volando las que nacieron con alas. Bajan, pierden las alas, la hembra llama, el macho la sigue y
//   juntos cavan un termitero nuevo. Casi todas mueren en el intento: se las come medio mundo.
// Nadie les dice qué hacer: cada una pesa sola lo que falta en la casa, el sol, su cansancio, su carácter y el miedo (urges), y lo deja en b.why.
import { being, plain } from './being.js';
import { hourOf } from '../core/calendar.js?v=918';
import { TICKS_PER_DAY as TPD } from '../core/time.js';
import { B } from './biomes.js';
import { bindColony, enter, kill } from './colony-members.js';
import { adopt, die, mindOfC, scared, notices } from './critter-mind.js';
import { packCarried } from './carried.js';
import { remember, bestMemory, dangerAt } from '../ai/mind.js';
import { lineDry } from './ground-path.js';
import { edgeAhead, waitsAtEdge, wayRound } from './dry-steps.js';
import { antSpot, clearing } from './spacing.js';
import { coldTile } from './bug-cold.js';
import { isTermite, TERMITE_GAP } from './savanna.js';
import { newAnthill } from './insects.js';
import { termiteLook, termiteHoles, onTower, FOOT } from './termite-tower.js';

const V = 0.02, HAUL = 0.014, BITE = 0.012, FULL = 40, STORE = 30;         // cuánto camina por tick, lo que trae en cada viaje, el pasto que corta, cuántas entran y cuánta comida
const GROW = 1.2 * TPD, KEEP = 50;                                       // lo que tarda una cría en crecer; cada cuánto piensan las de adentro
const EAT = 0.012;                                                      // comida que gasta un día de hambre
const rnd = Math.random, pick = l => l[Math.floor(rnd() * l.length)];
const tally = (grid, k) => { const e = grid.eth ??= {}; e[k] = (e[k] ?? 0) + 1; };
const ROYAL = new Set(['queen', 'king']);
const LIVES = { queen: [130, 50], king: [130, 50], worker: [12, 6], soldier: [13, 6], alate: [9, 3] };   // en días de juego (el año tiene 8: la reina de verdad pasa los 20 años)
const lifeFor = role => { const [a, b] = LIVES[role] ?? LIVES.worker; return Math.round((a + rnd() * b) * TPD); };
export const alive = b => !(b._H?.hp <= 0) && (!b.gone || b.inside);
export const folkOf = a => (a._m ?? []).filter(alive);

// ---- quiénes son ----
const one = (a, role, sex, o = {}) => (being({ k: 'termite', role, sex, s: 'in', a, x: a.x + 0.5, y: a.y + 0.5, z: 0, face: 1, ph: rnd() * 6, agemax: lifeFor(role), ...(ROYAL.has(role) ? { core: 1 } : {}), ...o }));
function make(a) {                                                       // la colonia de un mundo nuevo: la pareja, y después unas cuantas obreras por cada soldado
  const m = a._m ?? [];
  if (!m.some(b => b.role === 'queen')) return one(a, 'queen', 'F');
  if (!m.some(b => b.role === 'king')) return one(a, 'king', 'M');
  return one(a, m.length % 6 === 3 ? 'soldier' : 'worker', rnd() < 0.5 ? 'F' : 'M');
}
export function bindTermites(grid, a) {
  if (a._m) return;
  if (a.folk) a.pool = a.folk.map(b => being({ ...b, k: 'termite', a, s: 'in', x: a.x + 0.5, y: a.y + 0.5, z: 0, face: 1, ph: rnd() * 6 }));   // de una partida guardada: las mismas de antes
  const old = !!a.folk, tick = grid.tickNow ?? 0; delete a.folk;
  bindColony(grid, a, 'ants', 'termite', 'a', make);
  if (!old) for (const b of a._m) b.born = tick - Math.round(b.agemax * (b.core ? 0.05 + rnd() * 0.1 : rnd() * 0.7));   // de edades distintas
}
const SAVED = ['e', 'role', 'sex', 'core', 'born', 'agemax', 'age', 'mi', 'vf', 'vh', 've', 'vw', 'fam', 'trips', 'mud', 'free', 'from', 'toll'];
const packOne = b => { const o = {}; for (const k of SAVED) if (b[k] != null) o[k] = typeof b[k] === 'number' ? Math.round(b[k] * 1000) / 1000 : b[k]; if (b.mem) o.mem = JSON.parse(JSON.stringify(b.mem)); return packCarried(b, o); };
// Lo que se guarda: cada termita con lo suyo, y las que andan volando o buscando pareja.
export const packMounds = grid => grid.anthills?.map(a => (a._m ? { ...a, target: null, folk: folkOf(a).map(packOne) } : a));
export const packHives = grid => grid.hives?.map(h => (h._m ? { ...h, folk: folkOf(h).map(packOne) } : h));   // cada abeja, igual
// Al abrir una partida, las abejas y las hormigas del nido son las mismas que se guardaron.
export function unfold(home, body) {
  if (!home.folk || home._m) return;
  home.pool = home.folk.map(b => being({ ...plain(body()), ...b })); delete home.folk;
}
export const packLoose = grid => (grid.looseTermites ?? []).concat((grid.bugs ?? []).filter(b => b.k === 'termite' && !b.a && !b.gone).map(b => ({ ...packOne(b), x: b.x, y: b.y, end: b.end })));
function unpackLoose(grid) {
  for (const o of grid.looseTermites ?? []) (grid.bugs ??= []).push(being({ ...o, k: 'termite', a: null, s: 'court', z: 0, face: 1, ph: rnd() * 6 }));
  grid.looseTermites = null;
}

// ---- lo que se ve de la torre ----
const holes = a => termiteHoles(termiteLook(a));
const door = a => onTower(a, ...pick(holes(a).slice(0, 2)));
const foot = (a, d) => [d[0] + (d[0] < a.x + 0.5 ? -0.12 : 0.12), a.y + FOOT + 0.1, 0];
const atHome = (a, b) => Math.abs(b.x - a.x - 0.5) < 0.75 && Math.abs(b.y - a.y - 0.8) < 0.5;
export const onWall = b => b.k === 'termite' && b.a && b.z > 0.03 && b.s !== 'wing' && !b.aloft;

// Sale una: de las de adentro, por una boca.
function out(grid, a, b, s) {
  a.pool = a.pool.filter(o => o !== b);
  const d = door(a);
  Object.assign(b, { inside: false, pooled: false, gone: false, s, x: d[0], y: d[1], z: d[2], path: [], carry: null, then: null });
  (grid.bugs ??= []).push(b);
  return d;
}
function walk(b, v = V) {                                                // sigue los puntos de su camino; true cuando llegó
  const p = b.path?.[0]; if (!p) return true;
  const dx = p[0] - b.x, dy = p[1] - b.y, dz = p[2] - b.z, d = Math.hypot(dx, dy, dz);
  if (Math.abs(dx) > 0.004) b.face = dx > 0 ? 1 : -1;
  b.up = Math.abs(dz) > Math.abs(dx) ? Math.sign(dz) : 0;
  if (d <= v) { [b.x, b.y, b.z] = p; b.path.shift(); return !b.path.length; }
  b.x += dx / d * v; b.y += dy / d * v; b.z += dz / d * v;
  return false;
}
function goHome(b, why = null) {
  const a = b.a, d = door(a);
  b.s = 'back'; b.hurry = why; b.path = atHome(a, b) ? [d] : [foot(a, d), d];
}

// ---- lo que pesa cada una ----
// El sol del mediodía las seca; de noche y con el fresco se anda bien.
export const cool = (grid, tick) => { const h = hourOf(tick); return h >= 19 || h < 7 ? 1 : h >= 17 || h < 9.5 ? 0.6 : grid.weather === 'clear' || !grid.weather ? (h >= 11 && h < 16 ? 0.06 : 0.2) : 0.5; };
const wetNow = grid => grid.weather === 'rain' || grid.weather === 'snow';
export const isYoung = b => (b.age ?? 0) < 0.25 * (b.agemax ?? 1);        // las jóvenes trabajan adentro
function urges(grid, a, b, tick, C) {
  const m = mindOfC(b), tired = Math.max(0, 0.6 - (b.ve ?? 1)) * 2, fear = dangerAt(b, a.x, a.y, tick), air = cool(grid, tick), want = [];
  const care = 0.35 + 0.65 * m.active;
  if (b.role === 'worker') {
    const lack = Math.max(0.12, 1 - a.food / (5 + a.ants * 0.25));
    if (C.wet) want.push(['Stay', 1]);
    else {
      want.push(['Reap', (isYoung(b) && lack < 0.75 ? 0.1 : 1) * lack * air * care * 1.3 - fear * (0.6 - 0.4 * m.bold)]);
      want.push(['Mend', ((a.side ? 1.1 : 0) + (a.wear ?? 0)) * (0.45 + 0.55 * air) * care * (a.alarm > tick ? 0.3 : 1) - C.mending * 0.07]);
    }
    want.push(['Nurse', C.hungry * 0.25 + (isYoung(b) ? 0.35 : 0.1) + m.social * 0.15]);
  } else if (b.role === 'soldier') {
    if (!C.wet || a.side) want.push(['Guard', (0.25 + 0.5 * m.bold + C.out * 0.05 + (a.side ? 0.6 : 0) - fear * 0.2) * (0.4 + 0.6 * air) - C.guards * 0.22]);
    if (a.alarm > tick) want.push(['Fight', 1 + m.bold - m.nervous * 0.4]);
  }
  want.push(['Rest', tired + 0.12 + (1 - m.active) * 0.15]);
  b.why = want.filter(q => q[1] > 0.02).sort((p, q) => q[1] - p[1]).slice(0, 3);
  return b.why[0];
}
// Dónde cortar: lo que ella recuerda, lo que huele (el rastro de las que volvieron cargadas) o, la curiosa, un lugar nuevo.
function reapSpot(grid, a, b, tick) {
  const m = mindOfC(b); let best = null, bs = 0.05;
  const see = (x, y, why, extra) => {
    const i = Math.floor(y) * grid.w + Math.floor(x);
    if (!grid.inside(Math.floor(x), Math.floor(y)) || (grid.grass[i] ?? 0) < 0.08 || !grid.terrainPassable(Math.floor(x), Math.floor(y)) || grid.lakeId?.[i] >= 0) return;
    const s = grid.grass[i] * 0.5 + extra - Math.hypot(x - a.x - 0.5, y - a.y - 0.8) * 0.07 - dangerAt(b, x, y, tick) * 0.6;
    if (s > bs) { bs = s; best = [x, y, why]; }
  };
  for (const t of a.marks ?? []) see(t.x + (rnd() - 0.5) * 0.6, t.y + (rnd() - 0.5) * 0.5, 'trail', t.w * (0.3 + 0.7 * m.social));
  const own = bestMemory(b, 'food', a.x, a.y, 9, tick); if (own) see(own.x + rnd(), own.y + rnd(), 'memory', 0.3);
  for (let k = 0; k < 5; k++) { const ang = rnd() * 6.283, r = 1.2 + rnd() * 5; see(a.x + 0.5 + Math.cos(ang) * r, a.y + 0.8 + Math.sin(ang) * r, 'scout', m.curious * 0.45); }
  return best && lineDry(grid, a.x + 0.5, a.y + 1.05, best[0], best[1]) ? best : null;
}
function leaveMark(a, x, y) {
  const t = (a.marks ??= []).find(q => Math.hypot(q.x - x, q.y - y) < 1);
  if (t) t.w = Math.min(1, t.w + 0.12); else { a.marks.push({ x, y, w: 0.3 }); if (a.marks.length > 5) a.marks.sort((p, q) => q.w - p.w).pop(); }
}

// ---- cada 50 ticks: las de adentro comen, dan de comer, crecen y deciden ----
export function keepTermites(w, grid, tick) {
  if (grid.looseTermites) unpackLoose(grid);
  for (const a of grid.anthills) {
    if (a.sp !== 'termite' || a.dead) continue;
    bindTermites(grid, a);
    for (const b of a._m) if (b.inside && (b.e == null || !b._H)) adopt(w, b, a._m, tick);
    for (const b of a._m) if (b.inside && b._H?.hp <= 0) { a.pool = a.pool.filter(o => o !== b); b.inside = b.pooled = false; b.gone = true; (grid.bugs ??= []).push(b); }   // murió adentro
    const all = folkOf(a), inn = all.filter(b => b.inside), away = all.filter(b => !b.inside), wet = wetNow(grid);
    feed(a, inn);
    for (const b of inn) if (b.role === 'larva' && (b.age ?? 0) > GROW) grow(a, b, all);
    for (const t of a.marks ?? []) t.w *= 0.985;                          // el olor se va
    if (a.marks) a.marks = a.marks.filter(t => t.w > 0.06);
    a.wear = Math.min(1, (a.wear ?? 0.2) + KEEP / TPD * (wet ? 1.6 : 0.3));   // la lluvia y el sol gastan el barro
    const C = { wet, out: away.length, guards: away.filter(b => b.role === 'soldier').length, mending: away.filter(b => b.pellet || b.s === 'mud' || b.s === 'climb').length, hungry: inn.filter(b => (b.vf ?? 1) < 0.6).length };
    const cold = coldTile(grid, a.x, a.y);
    for (const b of inn) {
      if (b.core || b.role === 'larva') { b.why = null; continue; }
      if (b.role === 'alate') { if (flyTime(grid, tick) && rnd() < 0.2 + 0.5 * mindOfC(b).bold) takeOff(grid, a, b, tick); continue; }
      const top = urges(grid, a, b, tick, C);
      if (!top || cold || (b.ve ?? 1) < 0.45 || (b.vf ?? 1) < 0.3) continue;
      const [k, s] = top;
      if (k === 'Fight') { out(grid, a, b, 'swarm'); b.t = 0; C.guards++; }
      else if (rnd() > Math.min(0.5, s * 0.3)) continue;                  // se toma su tiempo
      else if (k === 'Reap') {
        const to = reapSpot(grid, a, b, tick); if (!to) continue;
        const d = out(grid, a, b, 'go'); b.path = [foot(a, d), [to[0], to[1], 0]]; b.by = to[2]; C.out++;
      } else if (k === 'Mend') { const d = out(grid, a, b, 'mud'); b.path = [foot(a, d), [a.x + 0.5 + (rnd() - 0.5) * 1.3, a.y + 1 + rnd() * 0.25, 0]]; b.t = 0; b.pellet = true; b.left = 2 + Math.floor(rnd() * 4); C.mending++; }
      else if (k === 'Guard') { const d = out(grid, a, b, 'guard'); b.path = [foot(a, d), [a.x + 0.5 + (rnd() - 0.5) * 1.5, a.y + 0.98 + rnd() * 0.3, 0]]; b.t = 250 + rnd() * 400; C.guards++; }
    }
  }
}
// Las obreras comen de lo guardado y le dan en la boca a quien no puede solo. Con poca comida, primero la reina, el rey y las crías.
function feed(a, inn) {
  let nurses = inn.filter(b => b.role === 'worker' && (b.vf ?? 1) > 0.15);
  if (!nurses.length) nurses = inn.filter(b => b.core);                   // la pareja que recién fundó cría a las primeras con lo que trae en el cuerpo
  for (const b of inn) {
    b.vf = Math.max(0, (b.vf ?? 0.8) - KEEP / 20 * 0.005); b.ve = Math.min(1, (b.ve ?? 0.8) + 0.03); b.vw = 1;
    b.vh = Math.max(0, Math.min(1, (b.vh ?? 1) + (b.vf < 0.08 ? -0.015 : 0.01)));
    if (b.vh <= 0 && b._H) b._H.cause = 'hambre';
  }
  const need = inn.filter(b => (b.vf ?? 1) < 0.72).sort((p, q) => (q.core ?? (q.role === 'larva' ? 0.5 : 0)) - (p.core ?? (p.role === 'larva' ? 0.5 : 0)) || p.vf - q.vf);
  for (const b of need) {
    const own = b.role === 'worker' || b.role === 'alate', by = own ? b : nurses.length ? pick(nurses) : null;
    if (!by || a.food <= 0) continue;
    const n = Math.min(1 - b.vf, 0.35, a.food / EAT); if (n <= 0) continue;
    b.vf += n; a.food = Math.max(0, a.food - n * EAT);
    if (by !== b) { by.fed = (by.fed ?? 0) + 1; b.fedAt = b.age; }
  }
}
// La cría termina de crecer: lo que llega a ser depende de lo que falta en la casa.
function grow(a, b, all) {
  const n = r => all.filter(o => o.role === r).length;
  b.role = b.heir ?? (a.brood > 0 ? (a.brood--, 'alate') : n('soldier') < (n('worker') + n('soldier')) * 0.17 ? 'soldier' : 'worker');
  if (b.heir) { b.core = 1; a.news = `En el ${a.name} creció ${b.heir === 'queen' ? 'una reina nueva' : 'un rey nuevo'}`; }
  b.young = false; b.agemax = (b.age ?? 0) + lifeFor(b.role); b.heir = undefined;
}
// Una vez por día: la reina pone, y a veces cría a las que van a volar.
export function termiteDay(grid, a, tick) {
  bindTermites(grid, a);
  if (a.side && a.open != null && tick - a.open > 3 * TPD) { a.side = 0; a.open = null; }   // (por si no quedó quién lo cierre)
  const all = folkOf(a), q = all.find(b => b.role === 'queen'), k = all.find(b => b.role === 'king');
  if (!all.length) { a.dead = true; return `El ${a.name} quedó vacío`; }
  for (const [role, sex, has] of [['queen', 'F', q], ['king', 'M', k]]) {   // falta uno: una cría crece para ocupar su lugar
    if (has || all.some(b => b.heir === role)) continue;
    const l = all.find(b => b.role === 'larva' && !b.heir && b.sex === sex) ?? all.find(b => b.role === 'larva' && !b.heir); if (l) { l.heir = role; l.sex = sex; }
  }
  if (q && k && (q.vf ?? 1) > 0.3 && a.food > 0.3 && all.length < FULL) {
    const n = Math.min(FULL - all.length, 2 + Math.round(3 * Math.min(1, a.food / 6)) + (all.length < 14 ? 1 : 0)), par = [q, k].map(o => ({ e: o.e, mi: o.mi, gen: o.gen ?? 0 }));
    for (let i = 0; i < n; i++) { const b = one(a, 'larva', rnd() < 0.5 ? 'F' : 'M', { young: true, born: tick, par, vf: 0.7, inside: true, gone: true, pooled: true }); a._m.push(b); a.pool.push(b); }
  }
  if (all.length >= 24 && a.food >= 4 && !(a.brood > 0) && !all.some(b => b.role === 'alate') && rnd() < 0.16) a.brood = 4 + Math.floor(rnd() * 4);
  const news = a.news; a.news = null; return news ?? null;
}

// ---- las que vuelan ----
const flyTime = (grid, tick) => { const h = hourOf(tick); return h >= 18 && h < 21 && !wetNow(grid) && (grid.dryDays ?? 9) < 2; };   // después de llover, al anochecer
function takeOff(grid, a, b, tick) {
  const [x, y, z] = onTower(a, ...(holes(a)[2] ?? holes(a)[0]));
  out(grid, a, b, 'wing'); a._m = a._m.filter(o => o !== b);
  const ang = rnd() * 6.283;
  Object.assign(b, { a: null, from: a.name, x, y, z, wings: true, vx: Math.cos(ang) * 0.045, vy: Math.sin(ang) * 0.035, t: 120 + rnd() * 160, end: tick + TPD * 0.7 });
  if (!a.flewAt || tick - a.flewAt > 300) a.news = `Vuelo de termitas: salieron del ${a.name} a buscar pareja`;
  a.flewAt = tick; tally(grid, 'termitaVuela');
}
const dry = (grid, x, y) => grid.inside(Math.floor(x), Math.floor(y)) && grid.terrainPassable(Math.floor(x), Math.floor(y)) && !(grid.lakeId?.[Math.floor(y) * grid.w + Math.floor(x)] >= 0);
const biomeAt = (grid, x, y) => (grid.map.under ?? grid.map.bio)[y * grid.w + x];
const moundsMax = grid => Math.round(grid.w * grid.h / 700);
function siteFor(grid, b, r) {
  if (grid.anthills.length >= moundsMax(grid) && !b.free) return null;
  let best = null, bs = -1e9; const gap = b.free ? 3 : TERMITE_GAP;       // la que soltó quien juega se arregla con lo que hay
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    const x = Math.floor(b.x) + dx, y = Math.floor(b.y) + dy, sav = grid.inside(x, y) && biomeAt(grid, x, y) === B.savanna;
    if ((!sav && !b.free) || !antSpot(grid, x, y) || grid.anthills.some(o => !o.dead && Math.hypot(o.x - x, o.y - y) < gap)) continue;
    const s = (sav ? 4 : 0) + (clearing(grid, x, y) ? 2 : 0) - Math.hypot(dx, dy) * 0.6;
    if (s > bs && lineDry(grid, b.x, b.y, x + 0.5, y + 0.8)) { bs = s; best = [x, y]; }
  }
  return best;
}
function courtStep(grid, b, tick) {
  if (tick > b.end) { die(b, 'sin nido'); return; }
  const mate = b.mate && !b.mate.gone && b.mate.mate === b ? b.mate : (b.mate = null), v = V * 0.8;
  if (!mate) {
    b.site = null; b.t = 0;
    if ((tick + Math.floor(b.ph * 10)) % 20 === 0) {
      let bd = 9; b.to = null;
      for (const o of grid.bugs) if (o.k === 'termite' && !o.a && !o.gone && o.s === 'court' && o.sex !== b.sex && !o.mate) { const d = Math.hypot(o.x - b.x, o.y - b.y); if (d < bd) { bd = d; b.to = o; } }
      if (b.to && bd < 0.3) { b.mate = b.to; b.to.mate = b; tally(grid, 'termitaPareja'); return; }
    }
    if (b.to && !b.to.gone && b.sex === 'M') { b.path = [[b.to.x, b.to.y, 0]]; walk(b, v); }      // ella se queda y llama; él sigue el olor
    else if (b.sex === 'M') wander(grid, b, v);
    return;
  }
  if (b.sex === 'M') {                                                   // en tándem: ella adelante, él pegado atrás
    if (mate.s === 'court' && Math.hypot(mate.x - b.x, mate.y - b.y) > 0.16) { b.path = [[mate.x, mate.y, 0]]; walk(b, v * 1.2); }
    return;
  }
  if (!b.site) { if (tick % 30 === 0) b.site = siteFor(grid, b, b.free ? 8 : 6); if (!b.site) { wander(grid, b, v); return; } b.path = [[b.site[0] + 0.5, b.site[1] + 0.8, 0]]; }
  if (b.path.length && !walk(b, v)) return;
  b.t++; b.digging = mate.digging = true;
  if (b.t < 260) return;
  const [x, y] = b.site;
  if (!antSpot(grid, x, y) || grid.anthills.some(o => !o.dead && Math.hypot(o.x - x, o.y - y) < 3)) { b.site = null; b.t = 0; return; }
  const a = newAnthill(grid, x, y, 0, 1.2, 'termite'); a.wear = 0.6; bindTermites(grid, a);   // traen reservas en el cuerpo para la primera cría
  for (const [o, role] of [[b, 'queen'], [mate, 'king']]) { Object.assign(o, { role, core: 1, a, s: 'in', mate: null, path: [], free: undefined, wings: false, digging: false, agemax: (o.age ?? 0) + lifeFor(role) }); enter(a, o); }
  a.founded = tick; tally(grid, 'termiteroNuevo');
  grid.termiteNews = `Una pareja de termitas fundó el ${a.name}`;
}
function wander(grid, b, v) {
  if (!b.path?.length || walk(b, v)) { const g = (b.hd = (b.hd ?? b.ph) + (rnd() - 0.5) * 1.6), x = b.x + Math.cos(g), y = b.y + Math.sin(g); if (dry(grid, x, y)) b.path = [[x, y, 0]]; else { b.hd += 2; b.path = []; } }
}

// ---- cada tick, las que están afuera ----
export function termiteStep(w, grid, rng, b, tick) {
  if (!b.a) {
    if (b.s === 'wing') {
      b.x += b.vx; b.y += b.vy; b.face = b.vx < 0 ? -1 : 1;
      if (--b.t > 0) { b.z = Math.min(1.5, b.z + 0.02); return; }
      b.z -= 0.02;
      if (b.z <= 0) { b.z = 0; b.s = 'court'; b.wings = false; b.path = []; if (!dry(grid, b.x, b.y)) { if (!grid.inside(Math.floor(b.x), Math.floor(b.y))) die(b, 'vuelo nupcial'); else b.out = 1; } }   // las alas se le caen
      return;
    }
    b.s = 'court'; b.z = 0; courtStep(grid, b, tick); return;
  }
  const a = b.a;
  if (a.dead) { die(b, 'sin termitero'); return; }
  { const p = b.path?.[0]; if (p && b.z <= 0.03 && p[2] <= 0.03 && edgeAhead(grid, b, p[0], p[1])) {   // agua en el camino: la rodea, o espera en la orilla a que baje
    if (tick >= (b.viaAt ?? 0)) { b.viaAt = tick + 40; const way = wayRound(grid, b.x, b.y, p[0], p[1]); if (way?.length) b.path.unshift(...way.map(q => [q[0], q[1], 0])); else if (!way && b.s !== 'back') { goHome(b, 'water'); return; } }
    if (edgeAhead(grid, b, b.path[0][0], b.path[0][1]) && waitsAtEdge(b, tick)) return;
  } }
  if (b.s === 'lost' || b.s === 'sit' || b.s === 'in') { b.z = 0; goHome(b); }   // la dejaron lejos: vuelve por el olor
  if (b.s !== 'back' && b.s !== 'swarm' && (wetNow(grid) || (b.ve ?? 1) < 0.22 || (b.vf ?? 1) < 0.15)) goHome(b, wetNow(grid) ? 'rain' : 'tired');
  switch (b.s) {
    case 'go': if (walk(b)) { b.s = 'cut'; b.t = 50 + rng() * 40; } return;
    case 'cut': {
      if (--b.t > 0) return;
      const i = Math.floor(b.y) * grid.w + Math.floor(b.x);
      if ((grid.grass[i] ?? 0) > BITE) { grid.grass[i] -= BITE; b.carry = 'grass'; b.vf = Math.min(1, (b.vf ?? 1) + 0.12); b.fx = b.x; b.fy = b.y; remember(b, 'food', b.x, b.y, tick, 0.4, 'pasto'); }
      goHome(b); return;
    }
    case 'back':
      if (!walk(b, b.hurry === 'fear' ? V * 1.8 : V)) return;
      if (b.carry) { a.food = Math.min(STORE, a.food + HAUL); leaveMark(a, b.fx ?? b.x, b.fy ?? b.y); b.trips = (b.trips ?? 0) + 1; tally(grid, 'termitaTrae'); }
      b.carry = null; b.pellet = false; b.hurry = null; b.s = 'in'; enter(a, b); return;
    case 'mud':                                                          // amasa una bolita de tierra con saliva
      if (b.path.length && !walk(b)) return;
      if (++b.t < 35) return;
      { const H = holes(a), s = a.side ? onTower(a, 14 + a.side * 5 + (rng() - 0.5) * 3, 22 + rng() * 8) : onTower(a, H[2] && rng() < 0.7 ? H[2][0] : 13 + rng() * 3, (H[2]?.[1] ?? 28) + (rng() - 0.4) * 5); b.carry = 'mud'; b.t = 0; b.s = 'climb'; b.path = [[s[0] + (rng() - 0.5) * 0.15, a.y + FOOT + 0.04, 0], s]; }
      return;
    case 'climb':
      if (b.path.length && !walk(b, V * 0.8)) return;
      if (++b.t < 30) return;
      b.carry = null; b.mud = (b.mud ?? 0) + 1; tally(grid, 'termitaBarro');
      if (a.side) { a.hole = (a.hole ?? 1) - 0.035; if (a.hole <= 0) { a.side = 0; a.open = null; a.hole = null; tally(grid, 'termitasCierran'); } } else a.wear = Math.max(0, (a.wear ?? 0) - 0.02);
      if (--b.left > 0 && (a.side || a.wear > 0.04)) { b.s = 'mud'; b.t = 0; b.path = [[b.x, a.y + FOOT + 0.04, 0], [a.x + 0.5 + (rng() - 0.5) * 1.3, a.y + 1 + rng() * 0.25, 0]]; } else goHome(b);
      return;
    case 'guard':
      if (b.path.length && !walk(b)) return;
      if (rng() < 0.004) b.face = -b.face;
      if (rng() < 0.003) b.path = [[a.x + 0.5 + (rng() - 0.5) * 1.6, a.y + 0.98 + rng() * 0.3, 0]];   // recorre las bocas
      if (--b.t <= 0) goHome(b);
      return;
    case 'swarm':
      if (a.alarm <= tick) { goHome(b); return; }
      if (--b.t <= 0) { b.t = 6 + rng() * 14; b.path = [[a.x + 0.5 + (rng() - 0.5) * 1.8, a.y + 0.95 + rng() * 0.6, 0]]; }
      walk(b, V * 1.7); return;
    default: goHome(b);
  }
}
// Cada 10 ticks: siente en el suelo a quien se acerca. La obrera corre a meterse; el soldado se planta. near: animales grandes y gente por casilla.
export function termiteSense(w, grid, b, near, tick, night) {
  if (b.s === 'wing' || b.aloft) return;
  let t = null, td = 0.75;
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) for (const e of near.get((Math.floor(b.y) + dy) * grid.w + Math.floor(b.x) + dx) ?? []) { const p = w.get(e, 'Position'), d = Math.hypot(p.x - b.x, p.y - b.y); if (d < td && notices(w, b, { x: p.x, y: p.y, e }, d, night)) { td = d; t = { x: p.x, y: p.y, k: w.get(e, 'Species').id }; } }
  if (t && b.a) {
    if (tick - (b.scareAt ?? -1e9) > 100) scared(b, t.x, t.y, tick, t.k, 0.3);
    if (b.role === 'soldier' && mindOfC(b).bold > 0.3) { if (b.s === 'guard') b.a.alarm = Math.max(b.a.alarm ?? 0, tick + 60); }
    else if (b.s !== 'back' && b.s !== 'swarm') goHome(b, 'fear');
  }
  if (!b.a || b.z > 0.05) return;
  for (const q of grid.bugs) {                                           // las hormigas son su peor enemigo
    if (q.k !== 'ant' || q.gone || q.s === 'wing' || Math.abs(q.x - b.x) > 0.25 || Math.hypot(q.x - b.x, q.y - b.y) > 0.25) continue;
    if (b.role === 'soldier' ? rnd() < 0.5 : rnd() < 0.1) { die(q, 'termita'); tally(grid, 'termitaMataHormiga'); }
    else if (rnd() < 0.25) { die(b, 'hormiga'); if (q.a) q.a.food = Math.min(30, q.a.food + 0.03); tally(grid, 'hormigaCazaTermita'); }
    return;
  }
}
// Quien juega suelta una pareja recién salida del vuelo: buscan dónde cavar y fundan un termitero.
export function releaseTermites(grid, x, y, tick) {
  for (const [sex, dx] of [['F', 0.3], ['M', 0.8]]) (grid.bugs ??= []).push(being({ k: 'termite', role: 'alate', sex, a: null, s: 'court', x: x + dx, y: y + 0.55, z: 0, face: 1, ph: rnd() * 6, born: tick - TPD, agemax: lifeFor('alate') + TPD, free: 1, out: 1, end: tick + TPD * 2, path: [] }));
}
export { kill };

// ---- en palabras ----
const fem = b => b.sex === 'F';
const ROLE = b => ({ queen: 'Reina de las termitas', king: 'Rey de las termitas', soldier: 'Termita soldado', worker: 'Termita obrera', larva: 'Cría de termita' })[b.role] ?? (fem(b) ? 'Futura reina termita' : 'Futuro rey termita');
export function termiteInfo(grid, b) {
  const a = b.a, tick = grid.tickNow ?? 0;
  const doing = !a ? b.s === 'wing' ? 'volando: busca un lugar donde bajar y encontrar pareja' : b.mate ? b.digging ? 'cavando su termitero, los dos juntos' : fem(b) ? 'buscando dónde cavar, con su compañero atrás' : 'pegado atrás de su compañera' : fem(b) ? 'se le cayeron las alas: llama a un macho con su olor' : 'se le cayeron las alas: busca a una hembra por el olor'
    : b.s === 'go' ? 'yendo a cortar pasto seco' : b.s === 'cut' ? 'cortando una brizna' : b.s === 'mud' ? 'amasando una bolita de barro con saliva' : b.s === 'climb' ? a.side ? 'cerrando el boquete de la torre' : 'poniendo barro en la torre'
      : b.s === 'guard' ? 'cuidando las bocas de la torre' : b.s === 'swarm' ? '¡defendiendo el termitero!' : b.carry === 'grass' ? 'llevando una brizna al termitero' : b.hurry === 'rain' ? 'volviendo: llueve' : b.hurry === 'water' ? 'volviendo: hay agua en el camino' : b.hurry === 'fear' ? '¡corriendo a esconderse!' : 'volviendo adentro';
  const did = [b.trips ? `Trajo pasto ${b.trips === 1 ? 'una vez' : `${b.trips} veces`}` : '', b.mud ? `Puso ${b.mud} ${b.mud === 1 ? 'bolita' : 'bolitas'} de barro` : ''].filter(Boolean).join('. ');
  const what = !a ? 'Las que nacen con alas salen después de la lluvia, al anochecer. Si encuentra pareja y no se la comen antes, van a ser la reina y el rey de un termitero nuevo'
    : b.role === 'soldier' ? 'Tiene la cabeza grande y mandíbulas para pelear. Con esas mandíbulas no puede comer sola: las obreras le dan en la boca'
      : 'Es casi ciega: se guía por el olor y por lo que tiembla el suelo. De joven cuida a las crías adentro; de grande sale a buscar pasto y arregla la torre';
  return `<strong>${ROLE(b)}</strong>${a ? `Del ${a.name}` : b.from ? `Salió del ${b.from}` : 'Sin termitero todavía'} · ${doing} · ${what}${did ? `. ${did}` : ''}`;
}
export function termiteThought(b, tick) {
  if (b.k !== 'termite') return '';
  if (!b.a) return b.s === 'wing' ? '¡Nunca había salido! Vuelo hasta donde me lleve el viento.' : b.mate ? b.digging ? 'Cavamos los dos. Acá abajo va a empezar todo.' : fem(b) ? 'Vení atrás mío: busco buena tierra.' : 'No me despego de ella.' : fem(b) ? 'Me quedo acá y suelto mi olor: alguno me va a encontrar.' : 'Huelo a una hembra por acá...';
  if (b.hurry === 'rain') return 'Llueve: adentro, que se me ablanda todo.';
  if (b.hurry === 'fear') return 'El suelo tiembla: algo grande viene. ¡Adentro!';
  if (b.hurry === 'tired') return 'No doy más: vuelvo a descansar.';
  return { go: b.by === 'trail' ? 'Sigo el olor de las que volvieron cargadas.' : b.by === 'memory' ? 'Voy donde corté la otra vez: ahí había bastante.' : 'Voy para un lado nuevo, a ver si hay pasto.', cut: 'Corto una brizna y me la llevo.', back: b.carry ? 'La llevo a casa, y dejo olor para que me sigan.' : 'Ya está: vuelvo.',
    mud: 'Mojo la tierra con saliva y hago una bolita.', climb: b.a.side ? 'Rompieron la torre: hay que cerrarla.' : 'El barro se gasta: pongo un poco acá.', guard: 'Que nadie se acerque a la boca.', swarm: '¡Tocaron la torre! ¡A morder!' }[b.s] ?? '';
}
const plural = (n, a, b) => `${n} ${n === 1 ? a : b}`;
export function moundDoing(a) {
  const o = folkOf(a).filter(b => !b.inside), n = f => o.filter(f).length, g = n(b => b.s === 'go' || b.s === 'cut' || b.carry === 'grass'), m = n(b => b.s === 'mud' || b.s === 'climb'), s = n(b => b.role === 'soldier');
  return [g ? `${plural(g, 'busca', 'buscan')} pasto` : '', m ? `${plural(m, 'arregla', 'arreglan')} la torre` : '', s ? `${plural(s, 'soldado', 'soldados')} afuera` : ''].filter(Boolean).join(', ') || 'todas adentro';
}
// Quiénes viven en un termitero, para su ficha: [dibujo, quién, qué hace].
export function moundFolk(a) {
  const all = folkOf(a), days = b => Math.floor((b.age ?? 0) / TPD), n = r => all.filter(b => b.role === r).length, q = all.find(b => b.role === 'queen'), k = all.find(b => b.role === 'king'), l = n('larva'), al = n('alate');
  const born = b => { const c = b.fam?.[3] ?? 0; return c ? `. Tuvo ${plural(c, "cría", "crías")} en esta partida` : ""; };
  return [
    q ? ['crown', 'Reina', `${plural(days(q), 'día', 'días')}${born(q)}. Vive encerrada abajo y es la madre de todas`] : all.some(b => b.heir === 'queen') ? ['crown', 'Sin reina', 'Una cría está creciendo para serlo'] : ['crown', 'Sin reina', 'Nadie más va a nacer acá'],
    k ? ['heart', 'Rey', `${plural(days(k), 'día', 'días')}. Se queda siempre al lado de la reina`] : null,
    n('worker') ? ['log', plural(n('worker'), 'obrera', 'obreras'), 'Las jóvenes cuidan a las crías, las grandes salen'] : null,
    n('soldier') ? ['sword', plural(n('soldier'), 'soldado', 'soldados'), 'Defienden la torre y comen de la boca de las obreras'] : null,
    l ? ['egg', plural(l, 'cría', 'crías'), 'Todavía no salieron nunca'] : null,
    al ? ['wind', plural(al, 'con alas', 'con alas'), 'Esperan una lluvia para salir a volar'] : null].filter(Boolean);
}
